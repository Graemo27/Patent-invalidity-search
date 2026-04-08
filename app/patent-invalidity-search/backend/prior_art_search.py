import asyncio
import re

import httpx

from backend.config import YDC_API_KEY, YDC_AGENT_API_KEY

MAX_CONCURRENT = 8
RETRY_ATTEMPTS = 3
RETRY_BACKOFF = 1.0


async def _retry(coro_fn, *args, **kwargs):
    for attempt in range(RETRY_ATTEMPTS):
        try:
            return await coro_fn(*args, **kwargs)
        except Exception as e:
            if attempt == RETRY_ATTEMPTS - 1:
                return {"error": str(e)}
            await asyncio.sleep(RETRY_BACKOFF * (2**attempt))


async def ydc_search(client: httpx.AsyncClient, query: str, count: int = 20) -> dict:
    resp = await client.get(
        "https://ydc-index.io/v1/search",
        params={"query": query, "count": count},
        headers={"X-API-Key": YDC_API_KEY},
        timeout=30,
    )
    resp.raise_for_status()
    return resp.json()


async def ydc_research(
    client: httpx.AsyncClient, query: str, effort: str = "deep"
) -> dict:
    resp = await client.post(
        "https://api.you.com/v1/research",
        json={"query": query, "research_effort": effort},
        headers={"X-API-Key": YDC_API_KEY},
        timeout=120,
    )
    resp.raise_for_status()
    return resp.json()


async def ydc_contents(client: httpx.AsyncClient, urls: list[str]) -> dict:
    resp = await client.post(
        "https://ydc-index.io/v1/contents",
        json={"urls": urls, "formats": ["markdown", "metadata"]},
        headers={"X-API-Key": YDC_API_KEY},
        timeout=60,
    )
    resp.raise_for_status()
    return resp.json()


async def ydc_agent(client: httpx.AsyncClient, query: str) -> dict:
    resp = await client.post(
        "https://api.you.com/v1/agents/runs",
        json={
            "query": query,
            "agent": "advanced",
            "tools": [{"type": "research"}],
            "stream": False,
            "workflow_config": {"max_workflow_steps": 3},
        },
        headers={"Authorization": f"Bearer {YDC_AGENT_API_KEY}"},
        timeout=180,
    )
    resp.raise_for_status()
    return resp.json()


async def uspto_search(client: httpx.AsyncClient, query: str) -> dict:
    try:
        resp = await client.get(
            "https://data.uspto.gov/apis/patent-file-wrapper/search",
            params={"searchText": query, "start": 0, "rows": 20},
            timeout=30,
        )
        resp.raise_for_status()
        return resp.json()
    except Exception:
        # Fall back to YDC search for USPTO content
        return await ydc_search(client, f"site:patents.google.com {query}")


# Match a WIPO publication number (WO followed by digits) anywhere in a URL path,
# so that e.g. patents.google.com/patent/WO2019123456A1 is classified as pct_wipo.
_WIPO_PATH_RE = re.compile(r"/wo\d", re.IGNORECASE)


def _classify_url(url: str) -> str:
    """Infer which Prior Art Database a URL belongs to."""
    url_lower = url.lower()
    if "wipo.int" in url_lower or _WIPO_PATH_RE.search(url_lower):
        return "pct_wipo"
    if "patents.google.com" in url_lower:
        return "google_patents"
    if "uspto.gov" in url_lower:
        return "uspto"
    return "scholarly"


def _normalize_item(item: dict) -> dict:
    """Coerce a raw API result into a flat {url, title, snippet} dict."""
    if not isinstance(item, dict):
        return {"url": "", "title": "", "snippet": ""}

    snippets = item.get("snippets")
    if isinstance(snippets, list) and snippets:
        snippet = str(snippets[0])
    else:
        snippet = item.get("snippet") or item.get("description") or ""

    return {
        "url": item.get("url") or "",
        "title": item.get("title") or "",
        "snippet": snippet,
    }


def extract_items(response: dict) -> list[dict]:
    """Extract normalized {url, title, snippet} items from a You.com API response.

    Handles the three real response shapes:
      - /v1/search:       {"results": {"web": [...], "news": [...]}, "metadata": {...}}
      - /v1/research:     {"output": {"content": "...", "sources": [{url, title, snippets}, ...]}}
      - /v1/agents/runs:  output-wrapped, same `sources` convention as research
    Plus legacy/flat shapes ({"hits": [...]} or {"results": [...]} as a flat list)
    in case an endpoint returns something older.
    """
    items: list[dict] = []
    if not isinstance(response, dict):
        return items

    # /v1/search shape: results is a dict of named buckets
    results = response.get("results")
    if isinstance(results, dict):
        for bucket in ("web", "news"):
            arr = results.get(bucket)
            if isinstance(arr, list):
                items.extend(_normalize_item(it) for it in arr)
    elif isinstance(results, list):
        # Legacy flat-list shape
        items.extend(_normalize_item(it) for it in results)

    # /v1/research and /v1/agents/runs shape: output.sources
    output = response.get("output")
    if isinstance(output, dict):
        sources = output.get("sources")
        if isinstance(sources, list):
            items.extend(_normalize_item(it) for it in sources)

    # Legacy hits shape
    hits = response.get("hits")
    if isinstance(hits, list):
        items.extend(_normalize_item(it) for it in hits)

    return items


async def _emit_items(response: dict, default_db: str, progress_callback) -> list[dict]:
    """Emit one source event per extracted item from a response."""
    items = extract_items(response)
    for item in items:
        url = item["url"]
        db = _classify_url(url) if url else default_db
        await progress_callback("source", {
            "db": db,
            "title": item["title"],
            "url": url,
            "snippet": item["snippet"],
        })
    return items


async def execute_search(strategy: dict, progress_callback=None) -> dict:
    """Run the full prior-art search.

    Every individual API call is scheduled upfront and drained progressively
    via `asyncio.wait(..., FIRST_COMPLETED)` so that `source` events are emitted
    to the SSE stream the instant each call returns — instead of being batched
    until an entire phase of `asyncio.gather` finishes. Fast calls (search /
    assignee / citation) are scheduled before slow ones (research / agent) so
    they grab the first semaphore slots and the user sees activity within
    seconds rather than after the slowest research call completes.
    """
    results = {
        "ydc_research": [],
        "ydc_search": [],
        "uspto": [],
        "agent": [],
        "contents": [],
    }

    semaphore = asyncio.Semaphore(MAX_CONCURRENT)

    async with httpx.AsyncClient() as client:

        async def bounded(coro):
            async with semaphore:
                return await coro

        # Each scheduled job is (bucket_hint, default_db, task). The bucket
        # hint is where the result will be stored for synthesis; default_db is
        # the fallback DB label for `source` events when the result has no URL
        # to classify.
        jobs: list[tuple[str, str, asyncio.Task]] = []

        def schedule(bucket_hint: str, default_db: str, coro) -> None:
            task = asyncio.create_task(bounded(coro))
            jobs.append((bucket_hint, default_db, task))

        # ---- Fast calls first (so they grab semaphore slots immediately) ----

        # Targeted search queries (Phase 2)
        for sq in strategy.get("search_queries", []):
            if sq.get("target") == "USPTO":
                schedule("uspto", "uspto", _retry(uspto_search, client, sq["query"]))
            else:
                schedule("ydc_search", "google_patents", _retry(ydc_search, client, sq["query"]))

        # Assignee / inventor searches (Phase 3)
        for name in strategy.get("assignee_inventor_searches", []):
            schedule(
                "ydc_search",
                "google_patents",
                _retry(ydc_search, client, f"patent inventor:{name}"),
            )

        # Citation chaining (Phase 5) — was sequential before; now parallel
        for seed in strategy.get("citation_chain_seeds", [])[:5]:
            schedule(
                "ydc_search",
                "google_patents",
                _retry(ydc_search, client, f"patent citations {seed} prior art"),
            )

        # ---- Slow calls last ----

        # Research queries for each concept bucket (Phase 1)
        for bucket in strategy.get("concept_buckets", []):
            query = (
                f"Prior art patents for: {bucket['description']} "
                f"before {bucket.get('priority_date', '2020')}"
            )
            schedule(
                "ydc_research",
                "scholarly",
                _retry(ydc_research, client, query, "standard"),
            )

        # WIPO patentscope search for top concept buckets
        for bucket in strategy.get("concept_buckets", [])[:3]:
            query = (
                f"site:patentscope.wipo.int {bucket['name']} {bucket['description'][:120]}"
            )
            schedule("ydc_search", "pct_wipo", _retry(ydc_search, client, query))

        # Agent research for top concept buckets (Phase 4)
        for bucket in strategy.get("concept_buckets", [])[:3]:
            query = (
                f"Find prior art patents that disclose {bucket['name']}: "
                f"{bucket['description']}. Focus on patents published before the priority date."
            )
            schedule("agent", "scholarly", _retry(ydc_agent, client, query))

        # ---- Drain progressively ----
        meta = {task: (bucket_hint, default_db) for bucket_hint, default_db, task in jobs}
        pending = set(meta.keys())
        while pending:
            done, pending = await asyncio.wait(pending, return_when=asyncio.FIRST_COMPLETED)
            for task in done:
                bucket_hint, default_db = meta[task]
                try:
                    r = task.result()
                except Exception:
                    continue
                if not isinstance(r, dict) or "error" in r:
                    continue

                # uspto_search may fall back to ydc_search internally; if the
                # response has the You.com shape, route it to the ydc bucket.
                if bucket_hint == "uspto" and ("results" in r or "hits" in r):
                    results["ydc_search"].append(r)
                else:
                    results[bucket_hint].append(r)

                if progress_callback:
                    await _emit_items(r, default_db, progress_callback)

    return results

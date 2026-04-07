import asyncio
import httpx
from backend.config import YDC_API_KEY, YDC_AGENT_API_KEY

MAX_CONCURRENT = 5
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


def _classify_url(url: str) -> str:
    """Infer which Prior Art Database a URL belongs to."""
    url_lower = url.lower()
    if "wipo.int" in url_lower or "/patent/wo" in url_lower:
        return "pct_wipo"
    if "patents.google.com" in url_lower:
        return "google_patents"
    if "uspto.gov" in url_lower or "patft.uspto.gov" in url_lower:
        return "uspto"
    return "scholarly"


def _extract_items(response: dict) -> list[dict]:
    """Extract individual result items from a You.com API response."""
    items = []
    for key in ("results", "hits"):
        if key in response and isinstance(response[key], list):
            items.extend(response[key])
            break
    return items


async def _emit_items(response: dict, default_db: str, progress_callback) -> list[dict]:
    """Emit source events for each item in a response and return raw items."""
    items = _extract_items(response)
    if items:
        for item in items:
            url = item.get("url", "")
            db = _classify_url(url) if url else default_db
            await progress_callback("source", {
                "db": db,
                "title": item.get("title", ""),
                "url": url,
                "snippet": item.get("snippet") or item.get("description") or "",
            })
    else:
        # Whole-response result (research/agent) — emit once as scholarly
        await progress_callback("source", {
            "db": default_db,
            "title": response.get("answer", response.get("response", ""))[:80],
            "url": "",
            "snippet": "",
        })
    return items


async def execute_search(strategy: dict, progress_callback=None) -> dict:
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

        # Phase 1: Research queries for each concept bucket
        research_tasks = []
        for bucket in strategy.get("concept_buckets", []):
            query = f"Prior art patents for: {bucket['description']} before {bucket.get('priority_date', '2020')}"
            research_tasks.append(
                bounded(_retry(ydc_research, client, query, "standard"))
            )

        # Phase 2: Targeted search queries
        search_tasks = []
        search_task_targets = []
        for sq in strategy.get("search_queries", []):
            if sq.get("target") == "USPTO":
                search_tasks.append(bounded(_retry(uspto_search, client, sq["query"])))
                search_task_targets.append("uspto")
            else:
                search_tasks.append(bounded(_retry(ydc_search, client, sq["query"])))
                search_task_targets.append("google_patents")

        # Phase 3: Assignee/inventor searches
        for name in strategy.get("assignee_inventor_searches", []):
            search_tasks.append(
                bounded(_retry(ydc_search, client, f"patent inventor:{name}"))
            )
            search_task_targets.append("google_patents")

        # Phase 4: Agent research for complex queries
        agent_tasks = []
        for bucket in strategy.get("concept_buckets", [])[:3]:
            query = (
                f"Find prior art patents that disclose {bucket['name']}: "
                f"{bucket['description']}. Focus on patents published before the priority date."
            )
            agent_tasks.append(bounded(_retry(ydc_agent, client, query)))

        # Execute Phase 1
        research_results = await asyncio.gather(*research_tasks, return_exceptions=True)
        for r in research_results:
            if isinstance(r, dict) and "error" not in r:
                results["ydc_research"].append(r)
                if progress_callback:
                    await _emit_items(r, "scholarly", progress_callback)

        # Execute Phase 2 + 3
        search_results = await asyncio.gather(*search_tasks, return_exceptions=True)
        for r, default_db in zip(search_results, search_task_targets):
            if isinstance(r, dict) and "error" not in r:
                if "results" in r or "hits" in r:
                    results["ydc_search"].append(r)
                else:
                    results["uspto"].append(r)
                if progress_callback:
                    await _emit_items(r, default_db, progress_callback)

        # Execute Phase 4
        agent_results = await asyncio.gather(*agent_tasks, return_exceptions=True)
        for r in agent_results:
            if isinstance(r, dict) and "error" not in r:
                results["agent"].append(r)
                if progress_callback:
                    await _emit_items(r, "scholarly", progress_callback)

        # Phase 5: Citation chaining via YDC
        for seed in strategy.get("citation_chain_seeds", [])[:5]:
            cite_result = await _retry(
                ydc_search, client, f"patent citations {seed} prior art"
            )
            if isinstance(cite_result, dict) and "error" not in cite_result:
                results["ydc_search"].append(cite_result)
                if progress_callback:
                    await _emit_items(cite_result, "google_patents", progress_callback)

    return results

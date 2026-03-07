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
            "workflow_config": {"max_workflow_steps": 5},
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
        if progress_callback:
            await progress_callback("searching", "Searching for prior art...")

        research_tasks = []
        for bucket in strategy.get("concept_buckets", []):
            query = f"Prior art patents for: {bucket['description']} before {bucket.get('priority_date', '2020')}"
            research_tasks.append(
                bounded(_retry(ydc_research, client, query, "exhaustive"))
            )

        # Phase 2: Targeted search queries
        search_tasks = []
        for sq in strategy.get("search_queries", []):
            if sq.get("target") == "USPTO":
                search_tasks.append(bounded(_retry(uspto_search, client, sq["query"])))
            else:
                search_tasks.append(bounded(_retry(ydc_search, client, sq["query"])))

        # Phase 3: Assignee/inventor searches
        for name in strategy.get("assignee_inventor_searches", []):
            search_tasks.append(
                bounded(_retry(ydc_search, client, f"patent inventor:{name}"))
            )

        # Phase 4: Agent research for complex queries
        agent_tasks = []
        for bucket in strategy.get("concept_buckets", [])[:3]:
            query = (
                f"Find prior art patents that disclose {bucket['name']}: "
                f"{bucket['description']}. Focus on patents published before the priority date."
            )
            agent_tasks.append(bounded(_retry(ydc_agent, client, query)))

        # Execute all phases
        research_results = await asyncio.gather(*research_tasks, return_exceptions=True)
        results["ydc_research"] = [
            r for r in research_results if isinstance(r, dict) and "error" not in r
        ]

        if progress_callback:
            await progress_callback("searching", f"Found research results, running targeted searches...")

        search_results = await asyncio.gather(*search_tasks, return_exceptions=True)
        for r in search_results:
            if isinstance(r, dict) and "error" not in r:
                # Classify based on source
                if "results" in r or "hits" in r:
                    results["ydc_search"].append(r)
                else:
                    results["uspto"].append(r)

        if progress_callback:
            total = sum(len(v) for v in results.values())
            await progress_callback("searching", f"Collected {total} result sets, running deep agent research...")

        agent_results = await asyncio.gather(*agent_tasks, return_exceptions=True)
        results["agent"] = [
            r for r in agent_results if isinstance(r, dict) and "error" not in r
        ]

        # Phase 5: Citation chaining via YDC
        for seed in strategy.get("citation_chain_seeds", [])[:5]:
            cite_result = await _retry(
                ydc_search, client, f"patent citations {seed} prior art"
            )
            if isinstance(cite_result, dict) and "error" not in cite_result:
                results["ydc_search"].append(cite_result)

    return results

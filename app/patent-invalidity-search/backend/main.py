import asyncio
import json
import os
import pathlib
import time
import uuid

import mimir
mimir.instrument_anthropic()

from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse, Response
from fastapi.staticfiles import StaticFiles

from backend.config import (
    validate_env,
    UPLOAD_DIR,
    APP_ALLOWED_ORIGINS,
)
from backend.patent_parser import parse_patent
from backend.search_strategy import generate_search_strategy
from backend.prior_art_search import execute_search, ydc_research, extract_items
from backend.synthesis import synthesize_report
from backend.deliverables import generate_csv, generate_markdown

validate_env()

app = FastAPI(title="Patent Invalidity Search API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=APP_ALLOWED_ORIGINS,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for active sessions
sessions: dict[str, dict] = {}

# Per-visitor limits. The app is open to anyone, and a search spends API credits, so each visitor (by IP address)
# gets a few an hour. Kept in memory: a restart clears the counts, which is fine for a demo.
RATE_WINDOW_SECONDS = 60 * 60
RATE_LIMITS = {"search": 5, "upload": 20}
_recent: dict[tuple[str, str], list[float]] = {}


def _visitor(request: Request) -> str:
    # Render sits behind Cloudflare, which sets the caller's address in headers a caller can't forge; X-Forwarded-For
    # (whose first entry a caller can) is the fallback.
    for header in ("cf-connecting-ip", "true-client-ip"):
        if request.headers.get(header):
            return request.headers[header].strip()
    forwarded = request.headers.get("x-forwarded-for", "")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _rate_limit(request: Request, action: str) -> None:
    """Count one `action` for this visitor, or refuse with 429 if they are over the hour's limit."""
    now = time.time()
    key = (action, _visitor(request))
    recent = [t for t in _recent.get(key, []) if now - t < RATE_WINDOW_SECONDS]
    if len(recent) >= RATE_LIMITS[action]:
        _recent[key] = recent
        minutes = max(1, round((RATE_WINDOW_SECONDS - (now - recent[0])) / 60))
        raise HTTPException(
            429,
            f"You've reached the limit of {RATE_LIMITS[action]} per hour for this demo. Try again in about {minutes} min.",
            headers={"Retry-After": str(minutes * 60)},
        )
    recent.append(now)
    _recent[key] = recent
    # Don't let the table grow without bound: drop visitors with nothing recent.
    if len(_recent) > 5000:
        for k in [k for k, v in _recent.items() if not v or now - v[-1] >= RATE_WINDOW_SECONDS]:
            del _recent[k]


@app.get("/api/health")
async def health():
    """Lightweight health check used by the frontend to detect cold starts."""
    return {"status": "ok"}


from pydantic import BaseModel


@app.post("/api/upload")
async def upload_patent(request: Request, file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are accepted")
    _rate_limit(request, "upload")

    session_id = str(uuid.uuid4())
    file_path = os.path.join(UPLOAD_DIR, f"{session_id}.pdf")

    content = await file.read()
    with open(file_path, "wb") as f:
        f.write(content)

    sessions[session_id] = {
        "file_path": file_path,
        "filename": file.filename,
        "status": "uploaded",
    }

    return {"session_id": session_id, "filename": file.filename}


@app.post("/api/analyze/{session_id}")
async def analyze_patent(session_id: str):
    session = sessions.get(session_id)
    if not session:
        raise HTTPException(404, "Session not found")

    try:
        patent_data = await asyncio.to_thread(parse_patent, session["file_path"])
    except Exception as e:
        raise HTTPException(422, f"Failed to parse PDF: {e}")
    session["patent_data"] = patent_data
    session["status"] = "analyzed"

    return {
        "metadata": patent_data["metadata"],
        "claims": patent_data["claims"],
    }


class SearchRequest(BaseModel):
    selected_claims: list[int]
    context: str = ""


@app.post("/api/search/{session_id}")
async def run_search(request: Request, session_id: str, body: SearchRequest):
    """Start search - returns SSE stream of progress updates."""
    selected_claims = body.selected_claims
    context = body.context
    session = sessions.get(session_id)
    if not session or "patent_data" not in session:
        raise HTTPException(404, "Session not found or patent not analyzed")

    patent_data = session["patent_data"]
    all_claims = patent_data["claims"]
    chosen_claims = [c for c in all_claims if c["number"] in selected_claims]

    if not chosen_claims:
        raise HTTPException(400, "No valid claims selected")
    _rate_limit(request, "search")

    session["selected_claims"] = chosen_claims
    session["status"] = "searching"

    async def event_stream():
      with mimir.trace("Patent Invalidity Agent"):
        try:
            import time
            step_start = time.time()

            # Step 1: Domain research via YDC
            yield _sse("step", {"step": "analyzing", "message": "Analyzing patent..."})

            import httpx

            domain_context = ""
            async with httpx.AsyncClient() as client:
                try:
                    from backend.prior_art_search import ydc_research as _ydc_research
                    res = await _ydc_research(
                        client,
                        f"Prior art and technical background for {patent_data['metadata'].get('title', '')}: {patent_data['metadata'].get('abstract', '')[:500]}",
                    )
                    domain_context = json.dumps(res, default=str)[:5000]
                except Exception:
                    domain_context = patent_data["metadata"].get("abstract", "")

            yield _sse("step_done", {"step": "analyzing", "elapsed": round(time.time() - step_start)})
            step_start = time.time()
            yield _sse("step", {"step": "thinking", "message": "Determining search strategy..."})

            # Step 2: Generate search strategy
            strategy_task = asyncio.create_task(
                generate_search_strategy(patent_data, chosen_claims, domain_context)
            )
            while not strategy_task.done():
                await asyncio.sleep(5)
                if not strategy_task.done():
                    yield ": keepalive\n\n"
            strategy = strategy_task.result()
            session["strategy"] = strategy

            yield _sse("step_done", {"step": "thinking", "elapsed": round(time.time() - step_start)})
            step_start = time.time()
            yield _sse("step", {"step": "searching", "message": "Searching for prior art..."})

            # Step 3: Execute searches
            source_queue: asyncio.Queue = asyncio.Queue()

            async def progress_cb(event_type, payload):
                await source_queue.put((event_type, payload))

            search_task = asyncio.create_task(execute_search(strategy, progress_cb))
            last_keepalive = time.time()
            while not search_task.done():
                await asyncio.sleep(0.1)
                # Drain any queued source events
                while not source_queue.empty():
                    event_type, payload = source_queue.get_nowait()
                    if event_type == "source":
                        yield _sse("source", payload)
                # Send keepalive every 5 seconds
                if time.time() - last_keepalive >= 5:
                    yield ": keepalive\n\n"
                    last_keepalive = time.time()
            # Drain remaining events after task completes
            while not source_queue.empty():
                event_type, payload = source_queue.get_nowait()
                if event_type == "source":
                    yield _sse("source", payload)
            search_results = search_task.result()
            session["search_results"] = search_results

            # Count actual extracted source items, not API responses, so this
            # matches what the frontend's per-DB ticker displays (one tick per
            # emitted `source` event = one item from extract_items()).
            total_results = sum(
                len(extract_items(r)) for v in search_results.values() for r in v
            )
            yield _sse("step_done", {"step": "searching", "elapsed": round(time.time() - step_start), "result_count": total_results})
            step_start = time.time()

            # Step 4: Synthesis (3 parallel Claude calls — see synthesis.py)
            yield _sse("step", {"step": "determining", "message": "Determining Section 102 and Section 103 candidates..."})

            synth_queue: asyncio.Queue = asyncio.Queue()

            async def synth_progress_cb(event_type, payload):
                await synth_queue.put((event_type, payload))

            synthesis_task = asyncio.create_task(
                synthesize_report(patent_data, chosen_claims, search_results, strategy, synth_progress_cb)
            )
            last_keepalive = time.time()
            while not synthesis_task.done():
                await asyncio.sleep(0.1)
                # Drain any queued sub-task progress events
                while not synth_queue.empty():
                    event_type, payload = synth_queue.get_nowait()
                    yield _sse(event_type, payload)
                # Send keepalive every 5 seconds
                if time.time() - last_keepalive >= 5:
                    yield ": keepalive\n\n"
                    last_keepalive = time.time()
            # Drain remaining events after task completes
            while not synth_queue.empty():
                event_type, payload = synth_queue.get_nowait()
                yield _sse(event_type, payload)

            report = synthesis_task.result()
            session["report"] = report

            yield _sse("step_done", {"step": "determining", "elapsed": round(time.time() - step_start)})
            yield _sse("step", {"step": "synthesizing", "message": "Synthesizing and responding..."})

            # Step 5: Generate deliverables
            csv_data = generate_csv(report)
            md_data = generate_markdown(report, patent_data.get("metadata"))
            session["csv_data"] = csv_data
            session["md_data"] = md_data
            session["status"] = "complete"

            yield _sse("step_done", {"step": "synthesizing", "elapsed": round(time.time() - step_start)})
            yield _sse("complete", {
                "report": report,
                "strategy": strategy,
            })

        except Exception as e:
            import traceback
            traceback.print_exc()
            yield _sse("error", {"message": str(e)})

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
            "Connection": "keep-alive",
        },
    )


@app.get("/api/download/{session_id}/csv")
async def download_csv(session_id: str):
    session = sessions.get(session_id)
    if not session or "csv_data" not in session:
        raise HTTPException(404, "Report not ready")

    patent_num = session.get("patent_data", {}).get("metadata", {}).get("patent_number", "patent")
    filename = f"Invalidity_Claim_Chart_{patent_num.replace(' ', '_')}.csv"

    return Response(
        content=session["csv_data"],
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/download/{session_id}/md")
async def download_md(session_id: str):
    session = sessions.get(session_id)
    if not session or "md_data" not in session:
        raise HTTPException(404, "Report not ready")

    patent_num = session.get("patent_data", {}).get("metadata", {}).get("patent_number", "patent")
    filename = f"Invalidity_Report_{patent_num.replace(' ', '_')}.md"

    return Response(
        content=session["md_data"],
        media_type="text/markdown",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/report/{session_id}")
async def get_report(session_id: str):
    session = sessions.get(session_id)
    if not session or "report" not in session:
        raise HTTPException(404, "Report not ready")

    return {
        "report": session["report"],
        "strategy": session.get("strategy"),
        "metadata": session.get("patent_data", {}).get("metadata"),
    }


import re

_REF_ID_RE = re.compile(r"^[A-Za-z0-9]+$")
_CITATION_PDF_RE = re.compile(
    r'<meta[^>]+name=["\']citation_pdf_url["\'][^>]+content=["\']([^"\']+)["\']',
    re.IGNORECASE,
)


def _collect_session_ref_ids(session: dict) -> set[str]:
    """Pull all ref_ids referenced anywhere in the session's report."""
    report = session.get("report") or {}
    ref_ids: set[str] = set()
    for claim in report.get("claim_chart") or []:
        for lim in claim.get("limitations") or []:
            for ref in lim.get("references") or []:
                rid = ref.get("ref_id")
                if rid:
                    ref_ids.add(rid)
    for c in report.get("section_102_candidates") or []:
        rid = c.get("reference_number")
        if rid:
            ref_ids.add(rid)
    for c in report.get("section_103_candidates") or []:
        for rid in c.get("references") or []:
            if rid:
                ref_ids.add(rid)
    return ref_ids


@app.get("/api/reference-pdf/{session_id}/{ref_id}")
async def download_reference_pdf(session_id: str, ref_id: str):
    """Fetch the Google Patents PDF for a prior-art reference and stream it back.

    Resolves the patent landing page, parses the `citation_pdf_url` meta tag,
    then streams the PDF bytes through. Only references actually present in
    this session's report are allowed.
    """
    session = sessions.get(session_id)
    if not session or "report" not in session:
        raise HTTPException(404, "Report not ready")

    if not _REF_ID_RE.match(ref_id):
        raise HTTPException(400, "Invalid reference id")

    if ref_id not in _collect_session_ref_ids(session):
        raise HTTPException(404, "Reference not found in this report")

    import httpx

    landing_url = f"https://patents.google.com/patent/{ref_id}/en"
    headers = {
        "User-Agent": (
            "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
            "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36"
        ),
    }

    async with httpx.AsyncClient(timeout=20.0, follow_redirects=True) as client:
        try:
            page = await client.get(landing_url, headers=headers)
        except httpx.HTTPError as e:
            raise HTTPException(502, f"Failed to reach Google Patents: {e}")

        if page.status_code != 200:
            raise HTTPException(404, f"Patent page returned {page.status_code}")

        match = _CITATION_PDF_RE.search(page.text)
        if not match:
            raise HTTPException(404, "PDF not available for this reference")
        pdf_url = match.group(1)

        try:
            pdf_resp = await client.get(pdf_url, headers=headers)
        except httpx.HTTPError as e:
            raise HTTPException(502, f"Failed to download PDF: {e}")

        if pdf_resp.status_code != 200:
            raise HTTPException(502, f"PDF fetch returned {pdf_resp.status_code}")

    return Response(
        content=pdf_resp.content,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{ref_id}.pdf"'},
    )


SAMPLE_DIR = pathlib.Path(__file__).resolve().parent.parent / "sample-patents"


@app.get("/api/sample-patents/{filename}")
async def get_sample_patent(filename: str):
    safe_name = pathlib.Path(filename).name
    file_path = SAMPLE_DIR / safe_name
    if not file_path.is_file() or not safe_name.endswith(".pdf"):
        raise HTTPException(404, "Sample patent not found")
    return FileResponse(file_path, media_type="application/pdf", filename=safe_name)


def _sse(event: str, data: dict) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


# --- Serve built Vite frontend in production ---
FRONTEND_DIR = pathlib.Path(__file__).resolve().parent.parent / "frontend" / "dist"

if FRONTEND_DIR.is_dir():
    app.mount("/assets", StaticFiles(directory=FRONTEND_DIR / "assets"), name="assets")

    @app.get("/{full_path:path}")
    async def serve_spa(full_path: str):
        file_path = FRONTEND_DIR / full_path
        if full_path and file_path.is_file():
            return FileResponse(file_path)
        return FileResponse(FRONTEND_DIR / "index.html")

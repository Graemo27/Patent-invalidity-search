import asyncio
import json
import os
import pathlib
import uuid

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse, Response
from fastapi.staticfiles import StaticFiles

from backend.config import validate_env, UPLOAD_DIR
from backend.patent_parser import parse_patent
from backend.search_strategy import generate_search_strategy
from backend.prior_art_search import execute_search, ydc_research, extract_items
from backend.synthesis import synthesize_report
from backend.deliverables import generate_csv, generate_xlsx

validate_env()

app = FastAPI(title="Patent Invalidity Search API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for active sessions
sessions: dict[str, dict] = {}


@app.get("/api/health")
async def health():
    """Lightweight health check used by the frontend to detect cold starts."""
    return {"status": "ok"}


@app.post("/api/upload")
async def upload_patent(file: UploadFile = File(...)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(400, "Only PDF files are accepted")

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
        patent_data = parse_patent(session["file_path"])
    except Exception as e:
        raise HTTPException(422, f"Failed to parse PDF: {e}")
    session["patent_data"] = patent_data
    session["status"] = "analyzed"

    return {
        "metadata": patent_data["metadata"],
        "claims": patent_data["claims"],
    }


from pydantic import BaseModel


class SearchRequest(BaseModel):
    selected_claims: list[int]
    context: str = ""


@app.post("/api/search/{session_id}")
async def run_search(session_id: str, body: SearchRequest):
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

    session["selected_claims"] = chosen_claims
    session["status"] = "searching"

    async def event_stream():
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
            xlsx_data = generate_xlsx(report)
            session["csv_data"] = csv_data
            session["xlsx_data"] = xlsx_data
            session["status"] = "complete"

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
    filename = f"Invalidity_Report_{patent_num.replace(' ', '_')}.csv"

    return Response(
        content=session["csv_data"],
        media_type="text/csv",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@app.get("/api/download/{session_id}/xlsx")
async def download_xlsx(session_id: str):
    session = sessions.get(session_id)
    if not session or "xlsx_data" not in session:
        raise HTTPException(404, "Report not ready")

    patent_num = session.get("patent_data", {}).get("metadata", {}).get("patent_number", "patent")
    filename = f"Invalidity_Report_{patent_num.replace(' ', '_')}.xlsx"

    return Response(
        content=session["xlsx_data"],
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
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

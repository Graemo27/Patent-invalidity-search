import asyncio
import base64
import hashlib
import hmac
import json
import os
import pathlib
import secrets
import time
import uuid

import mimir
mimir.instrument_anthropic()

from fastapi import FastAPI, UploadFile, File, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, StreamingResponse, Response, JSONResponse
from fastapi.staticfiles import StaticFiles

from backend.config import (
    validate_env,
    UPLOAD_DIR,
    APP_ACCESS_PASSWORD,
    APP_ACCESS_PASSWORD_HASH,
    APP_ALLOWED_ORIGINS,
    APP_COOKIE_SAMESITE,
    APP_COOKIE_SECURE,
    APP_SESSION_COOKIE_NAME,
    APP_SESSION_SECRET,
    APP_SESSION_TTL_SECONDS,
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
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# In-memory store for active sessions
sessions: dict[str, dict] = {}
failed_login_attempts: dict[str, list[float]] = {}

PUBLIC_API_PATHS = {
    "/api/health",
    "/api/auth/login",
    "/api/auth/status",
    "/api/auth/logout",
}
UNSAFE_METHODS = {"POST", "PUT", "PATCH", "DELETE"}
MAX_FAILED_LOGINS = 5
FAILED_LOGIN_WINDOW_SECONDS = 15 * 60


def _b64url_encode(data: bytes) -> str:
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _b64url_decode(data: str) -> bytes:
    padding = "=" * (-len(data) % 4)
    return base64.urlsafe_b64decode(data + padding)


def _sign(value: str) -> str:
    return _b64url_encode(
        hmac.new(APP_SESSION_SECRET.encode("utf-8"), value.encode("utf-8"), hashlib.sha256).digest()
    )


def _make_session_token() -> tuple[str, str]:
    csrf_token = secrets.token_urlsafe(32)
    payload = {
        "exp": int(time.time()) + APP_SESSION_TTL_SECONDS,
        "csrf": csrf_token,
        "nonce": secrets.token_urlsafe(16),
    }
    encoded_payload = _b64url_encode(
        json.dumps(payload, separators=(",", ":")).encode("utf-8")
    )
    return f"{encoded_payload}.{_sign(encoded_payload)}", csrf_token


def _read_session(request: Request) -> dict | None:
    token = request.cookies.get(APP_SESSION_COOKIE_NAME)
    if not token or "." not in token:
        return None
    encoded_payload, signature = token.rsplit(".", 1)
    if not hmac.compare_digest(_sign(encoded_payload), signature):
        return None
    try:
        payload = json.loads(_b64url_decode(encoded_payload))
    except (ValueError, json.JSONDecodeError):
        return None
    if int(payload.get("exp", 0)) < int(time.time()):
        return None
    if not isinstance(payload.get("csrf"), str):
        return None
    return payload


def _cookie_secure(request: Request) -> bool:
    if APP_COOKIE_SECURE == "true":
        return True
    if APP_COOKIE_SECURE == "false":
        return False
    return request.url.scheme == "https" or request.headers.get("x-forwarded-proto") == "https"


def _set_session_cookie(response: Response, request: Request, token: str) -> None:
    response.set_cookie(
        key=APP_SESSION_COOKIE_NAME,
        value=token,
        max_age=APP_SESSION_TTL_SECONDS,
        httponly=True,
        secure=_cookie_secure(request),
        samesite=APP_COOKIE_SAMESITE,
        path="/",
    )


def _clear_session_cookie(response: Response, request: Request) -> None:
    response.delete_cookie(
        key=APP_SESSION_COOKIE_NAME,
        secure=_cookie_secure(request),
        samesite=APP_COOKIE_SAMESITE,
        path="/",
    )


def _verify_password(password: str) -> bool:
    if APP_ACCESS_PASSWORD_HASH:
        try:
            algorithm, iterations, salt, expected_hash = APP_ACCESS_PASSWORD_HASH.split("$", 3)
            if algorithm != "pbkdf2_sha256":
                return False
            derived = hashlib.pbkdf2_hmac(
                "sha256",
                password.encode("utf-8"),
                salt.encode("utf-8"),
                int(iterations),
            )
            return hmac.compare_digest(_b64url_encode(derived), expected_hash)
        except (ValueError, TypeError):
            return False
    if APP_ACCESS_PASSWORD:
        return hmac.compare_digest(password, APP_ACCESS_PASSWORD)
    return False


def _too_many_login_attempts(client_key: str) -> bool:
    now = time.time()
    attempts = [
        attempted_at
        for attempted_at in failed_login_attempts.get(client_key, [])
        if now - attempted_at < FAILED_LOGIN_WINDOW_SECONDS
    ]
    failed_login_attempts[client_key] = attempts
    return len(attempts) >= MAX_FAILED_LOGINS


def _record_failed_login(client_key: str) -> None:
    now = time.time()
    failed_login_attempts.setdefault(client_key, []).append(now)


@app.middleware("http")
async def require_app_access(request: Request, call_next):
    path = request.url.path
    if request.method == "OPTIONS" or not path.startswith("/api/") or path in PUBLIC_API_PATHS:
        return await call_next(request)

    session = _read_session(request)
    if not session:
        return JSONResponse({"detail": "Authentication required"}, status_code=401)

    if request.method in UNSAFE_METHODS:
        csrf_token = request.headers.get("x-csrf-token")
        if not csrf_token or not hmac.compare_digest(csrf_token, session["csrf"]):
            return JSONResponse({"detail": "Invalid CSRF token"}, status_code=403)

    request.state.app_session = session
    return await call_next(request)


@app.get("/api/health")
async def health():
    """Lightweight health check used by the frontend to detect cold starts."""
    return {"status": "ok"}


from pydantic import BaseModel


class LoginRequest(BaseModel):
    password: str


@app.get("/api/auth/status")
async def auth_status(request: Request):
    session = _read_session(request)
    if not session:
        return {"authenticated": False}
    return {"authenticated": True, "csrf_token": session["csrf"]}


@app.post("/api/auth/login")
async def auth_login(request: Request, body: LoginRequest):
    client_key = request.client.host if request.client else "unknown"
    if _too_many_login_attempts(client_key):
        raise HTTPException(429, "Too many attempts. Please try again later.")

    if not _verify_password(body.password):
        _record_failed_login(client_key)
        raise HTTPException(401, "Incorrect password")

    failed_login_attempts.pop(client_key, None)
    session_token, csrf_token = _make_session_token()
    response = JSONResponse({"authenticated": True, "csrf_token": csrf_token})
    _set_session_cookie(response, request, session_token)
    return response


@app.post("/api/auth/logout")
async def auth_logout(request: Request):
    response = JSONResponse({"authenticated": False})
    _clear_session_cookie(response, request)
    return response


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

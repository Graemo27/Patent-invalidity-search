# Patent Invalidity Search

A tool for running patent invalidity searches: parse a target patent, generate prior-art search strategies, retrieve and analyze candidate references, and synthesize an invalidity assessment with exportable deliverables.

## Structure

```
app/patent-invalidity-search/
  backend/    FastAPI service (patent parsing, prior-art search, synthesis)
  frontend/   React + Vite UI
  start.sh    Runs both servers locally
```

## Requirements

- Node.js 18+
- Python 3.11+
- An Anthropic API key (and any other provider keys used by the backend)

## Setup

Install dependencies:

```bash
# Frontend
npm install --prefix app/patent-invalidity-search/frontend

# Backend
pip install -r app/patent-invalidity-search/backend/requirements.txt
```

Create `app/patent-invalidity-search/backend/.env` with the keys referenced in `backend/config.py` (e.g. `ANTHROPIC_API_KEY`).

## Running locally

Run both servers together:

```bash
npm run dev:all
```

Or run them individually:

```bash
npm run dev          # frontend only (http://localhost:5173)
# backend:
python3 -m uvicorn backend.main:app --reload --port 8000 \
  --app-dir app/patent-invalidity-search
```

Stop stray processes:

```bash
npm run kill:all
```

## Build

```bash
npm run build
```

Produces a production frontend bundle in `app/patent-invalidity-search/frontend/dist`.

## Deployment

The repo is configured for Vercel via `vercel.json` at the root.

## Tech

- Frontend: React 19, Vite 7, Tailwind 4, Framer Motion, lucide-react
- Backend: FastAPI, Uvicorn, PyMuPDF, Anthropic SDK, openpyxl, reportlab

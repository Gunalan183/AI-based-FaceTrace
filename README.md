# FaceTrace

Intelligent Missing Person Identification and False Match Analysis Using Deep Learning.

FaceTrace helps families register missing persons and allows authorised volunteers to upload photographs of found persons. The system uses MTCNN for face detection, FaceNet for facial embedding extraction, and cosine-similarity matching to surface **potential** matches for family verification — never automatic identity confirmation.

## Tech Stack

- **Frontend**: React, Vite, TypeScript, Tailwind CSS, Axios, React Router, Recharts, Lucide React
- **Backend**: Python, FastAPI, Uvicorn, Pydantic, SQLAlchemy, SQLite, Alembic
- **ML**: PyTorch, MTCNN, FaceNet, OpenCV, NumPy, scikit-learn

## Project Structure

```
FaceTrace/
├── frontend/          # React + Vite + TypeScript app
├── backend/           # FastAPI app (app/, uploads/, tests/)
├── dataset/           # Datasets for model evaluation
├── documentation/     # Project documentation
└── prompt.md          # Master development prompt (phase-by-phase spec)
```

## Prerequisites

- Node.js 18+
- Python 3.11+

## Setup

### Backend

```bash
cd backend
python -m venv .venv
# Windows:
.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
copy .env.example .env   # then edit .env as needed
uvicorn app.main:app --reload --port 8000
```

API docs (Swagger UI): http://localhost:8000/docs
Health check: `GET http://localhost:8000/api/health`

### Frontend

```bash
cd frontend
npm install
copy .env.example .env   # then edit .env as needed
npm run dev
```

App: http://localhost:5173

## Documentation

- `documentation/INSTALLATION.md` — detailed setup guide
- `documentation/ENVIRONMENT.md` — environment variables reference
- `documentation/API.md` — REST API reference
- `documentation/DATABASE.md` — database schema
- `documentation/ARCHITECTURE.md` — system architecture & design decisions
- `documentation/PROJECT_REPORT.md` — final project report
- `DEVELOPMENT_PROGRESS.md` — phase-by-phase build log & test results

## Status

All 16 phases complete. Backend: 80/80 end-to-end checks pass (`backend/tests/e2e_phase15.py`). Frontend: clean `tsc` + `vite` build; all pages wired to the real API.

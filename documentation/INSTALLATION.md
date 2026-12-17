# FaceTrace — Installation Guide

## Prerequisites

| Requirement | Version | Notes |
|-------------|---------|-------|
| Node.js | 18+ | Frontend build tooling |
| Python | 3.11 – 3.13 recommended | 3.14 works for the current pinned wheels; if `torch`/`facenet-pytorch` fail to install, use 3.12 |
| Git | any | Optional |

> **Note on Python 3.14:** `facenet-pytorch` pins older `numpy`/`torch` versions. The project installs it with `pip install facenet-pytorch --no-deps` plus compatible `torch`/`torchvision`/`numpy`/`opencv-python-headless` (see `requirements.txt`). If you hit wheel errors, create the venv with Python 3.12 instead.

## 1. Clone / open the project

```
AI-Based Missing Person Detection/
├── frontend/     # React + Vite + TypeScript
├── backend/      # FastAPI + SQLAlchemy + ML pipeline
├── dataset/      # (optional) evaluation images
└── documentation/
```

## 2. Backend setup

```bash
cd backend
python -m venv .venv

# Windows
.venv\Scripts\activate
# macOS / Linux
# source .venv/bin/activate

pip install -r requirements.txt
pip install "facenet-pytorch>=2.6" --no-deps   # if not already covered

copy .env.example .env        # Windows
# cp .env.example .env        # macOS/Linux
```

Edit `backend/.env` — at minimum set a strong `SECRET_KEY` for anything beyond local dev.

### Database

SQLite is used by default (`DATABASE_URL=sqlite:///./facetrace.db`). Tables are created automatically on startup **and** managed by Alembic:

```bash
alembic upgrade head
```

### Create an admin account

There is no public admin registration. Create one directly:

```bash
python -c "
from app.database.db import SessionLocal
from app.models import User, Role, UserStatus
from app.core.security import hash_password
db = SessionLocal()
db.add(User(name='Admin', email='admin@facetrace.app',
            password_hash=hash_password('CHANGE_ME'),
            role=Role.admin, status=UserStatus.active))
db.commit()
"
```

### Run the API

```bash
uvicorn app.main:app --reload --port 8000
```

- API base: `http://localhost:8000/api`
- Swagger UI: `http://localhost:8000/docs`
- Health check: `GET /api/health`

The first face upload downloads the FaceNet `vggface2` weights (~130 MB) once; they are cached afterwards.

## 3. Frontend setup

```bash
cd frontend
npm install
copy .env.example .env        # Windows  (cp on macOS/Linux)
npm run dev
```

- App: `http://localhost:5173`
- `VITE_API_URL` must point at the backend (default `http://localhost:8000/api`).

## 4. Verify the install

```bash
curl http://localhost:8000/api/health
# {"status":"ok","app":"FaceTrace","env":"development"}
```

Then register a family account at `/register/family`, log in, and register a missing person with a clear face photo.

## 5. Production notes

- Set `APP_ENV=production`, a random `SECRET_KEY`, and restrictive `CORS_ORIGINS`.
- Configure `SMTP_*` so OTP/reset/notification emails are actually delivered (otherwise OTPs print to the server console — development fallback only).
- The rate limiter is in-memory per process — put a shared store (e.g. Redis) in front for multi-worker deployments.
- Serve `backend/uploads/` only through the authenticated endpoints; never expose the directory publicly.
- Run `alembic upgrade head` on every deploy.

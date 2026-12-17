# FaceTrace — Environment Variables

All configuration is via environment variables (`.env` files). Nothing secret is hardcoded.

## Backend — `backend/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `APP_NAME` | `FaceTrace` | Display name used in docs/responses |
| `APP_ENV` | `development` | `development` / `production` |
| `DEBUG` | `true` | Debug flag |
| `API_PREFIX` | `/api` | Route prefix for all endpoints |
| `CORS_ORIGINS` | `http://localhost:5173` | Comma-separated allowed origins |
| `DATABASE_URL` | `sqlite:///./facetrace.db` | SQLAlchemy URL (SQLite default) |
| `SECRET_KEY` | dev placeholder | **Change in production** — signs JWTs |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `30` | Access-token lifetime |
| `REFRESH_TOKEN_EXPIRE_DAYS` | `7` | Refresh-token lifetime (rotating, server-side tracked) |
| `MATCH_THRESHOLD` | `0.5` | Cosine-similarity cutoff for candidate matches (validated: same-person ≥ ~0.54, different ≤ ~0.30 on FaceNet/vggface2) |
| `MATCH_TOP_K` | `10` | Max candidates returned per report |
| `SMTP_HOST` | *(empty)* | SMTP server — empty disables email (OTP falls back to console in dev) |
| `SMTP_PORT` | `587` | SMTP port |
| `SMTP_USER` / `SMTP_PASSWORD` | *(empty)* | SMTP credentials |
| `SMTP_FROM` | *(empty)* | From address for outgoing mail |
| `SMTP_USE_TLS` | `true` | STARTTLS on connect |
| `SMTP_SSL` | `false` | Implicit SSL (typically port 465) |
| `APP_BASE_URL` | `http://localhost:5173` | Base URL used in email links |
| `UPLOAD_DIR` | `uploads` | Photo storage directory (never public) |
| `MAX_UPLOAD_SIZE_MB` | `5` | Upload size cap |
| `FOUND_DATA_RETENTION_DAYS` | `90` | Terminal found-reports older than this lose photo + embeddings via `POST /api/admin/retention/purge` |

See `backend/.env.example` for a copy-paste template.

## Frontend — `frontend/.env`

| Variable | Default | Description |
|----------|---------|-------------|
| `VITE_API_URL` | `http://localhost:8000/api` | Backend API base URL (inlined at build time) |

## Security notes

- `SECRET_KEY`, `SMTP_PASSWORD`, and `DATABASE_URL` must never be committed — `.env` is git-ignored.
- OTPs are stored hashed (never plaintext) and expire after 10 minutes.
- Passwords are bcrypt-hashed; legacy PBKDF2 hashes still verify.

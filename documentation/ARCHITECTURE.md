# FaceTrace — System Architecture

## Overview

FaceTrace is a privacy-focused, three-role web application for missing-person identification. A React SPA talks to a FastAPI REST API; the API orchestrates a real deep-learning pipeline (MTCNN → FaceNet → cosine similarity) against a SQLAlchemy/SQLite database. Human family verification is mandatory before any personal information is released.

```
┌──────────────────────────┐         ┌──────────────────────────────────┐
│   React + Vite + TS SPA  │  HTTPS  │           FastAPI backend        │
│  (public + 3 dashboards) │ ──────► │  /api/*  +  middleware           │
└──────────────────────────┘         │   ├─ CORS (env origins)          │
                                     │   └─ RateLimitMiddleware (per-IP)│
                                     └───────┬──────────────┬───────────┘
                                             │              │
                              ┌──────────────▼───┐   ┌──────▼───────────┐
                              │  ML pipeline     │   │  Services        │
                              │  MTCNN detection │   │  image validation│
                              │  FaceNet embed   │   │  embedding store │
                              │  cosine ranking  │   │  email (SMTP)    │
                              └──────────────────┘   │  notifications   │
                                                     │  retention purge │
                                                     └──────┬───────────┘
                                                            │
                                              ┌─────────────▼────────────┐
                                              │  SQLite via SQLAlchemy   │
                                              │  13 tables, Alembic      │
                                              └──────────────────────────┘
```

## Layers

### Frontend (`frontend/src`)
- `pages/` — public (landing, auth, OTP, contact) + family/volunteer/admin dashboards
- `components/ui/` — reusable primitives (DataTable, StatusBadge, modals, charts wrappers, AuthImage, Toaster)
- `contexts/AuthContext.tsx` — session state, token persistence, auto-refresh interceptor
- `services/api.ts` — single Axios instance (`VITE_API_URL`), Bearer attach, 401 → refresh → retry
- `routes/` — React Router with `RequireAuth` role guards and role-based nav config

### Backend (`backend/app`)
- `api/` — thin routers per domain (auth, face, family, volunteer, matching, verification, false_matches, notifications, contact, admin)
- `core/` — `config.py` (pydantic-settings), `security.py` (bcrypt, JWT, OTP), `deps.py` (auth + RBAC dependencies, audit logging)
- `models/entities.py` — 13 SQLAlchemy models
- `schemas/` — Pydantic request/response contracts (validation at the boundary)
- `services/` — image_service (content-sniffing upload validation), embedding_service (pipeline glue), email_service/templates (SMTP), notification_service, false_match_service, retention_service
- `ml/` — face_detection (MTCNN), face_embedding (InceptionResnetV1/FaceNet), face_matching (cosine/Euclidean/top-K), image_quality
- `middleware/rate_limit.py` — per-IP fixed-window limiter on sensitive endpoints

## Face-matching pipeline

1. **Upload** — photo validated by content sniffing (JPEG/PNG, ≤5 MB, ≥64 px, random filename) → stored under `uploads/` (never public).
2. **Detection** — MTCNN (`facenet-pytorch`) returns boxes, probabilities, 160×160 crops; image-quality heuristics (blur/brightness/resolution) produce advisory warnings.
3. **Embedding** — FaceNet `InceptionResnetV1` (vggface2 weights) → 512-d L2-normalised vector stored as JSON in `face_embeddings`.
4. **Matching** — `POST /matching/process/{report_id}` compares the report vector against **all** person embeddings (best embedding per person), cosine similarity + Euclidean distance, threshold `MATCH_THRESHOLD` (0.5, env-tunable), top-K cap → `match_results` rows at `Pending Verification`.
5. **Verification** — only the owning family can approve/reject. Approval sets `info_released_at`, which gates the released-info endpoint. Rejection records Feedback + FalseMatchHistory.
6. **Evaluation** — admins label matches `genuine`/`impostor` (ground truth) → precision/recall/F1/FAR/FRR computed only over labelled decided matches.

## Security & privacy model

- **AuthN**: bcrypt passwords, JWT access (30 min) + rotating refresh tokens tracked server-side (revocation, reuse detection).
- **AuthZ**: `require_role`/`require_admin` on every router; owner-scoped queries; volunteers activated via OTP (admin can still suspend).
- **OTP**: hashed storage, 10-min expiry, resend throttle; used for volunteer verification and password reset.
- **Biometrics**: embeddings never appear in any API response; photos served only via authenticated owner-scoped endpoints with unguessable filenames.
- **Information release**: family contact details released to volunteers only after explicit approval (`info_released_at` gate), every access audit-logged.
- **Validation**: Pydantic schemas on all inputs; ORM parameterised queries; generic 500 handler; rate limiting on auth/contact.
- **Retention**: terminal found-reports older than `FOUND_DATA_RETENTION_DAYS` (90) have photo + embeddings purged via admin-triggered job; metadata retained for audit.
- **Consent**: registration requires consent; `consent_at`/`consent_version` recorded; self-service deletion request → admin purge workflow.

## Key design decisions

- **Similarity ≠ identity**: matches are always labelled *potential*; no score auto-confirms.
- **Best-embedding-per-person**: re-uploads replace stale embeddings (deleted before insert) and matching dedupes per person.
- **Idempotent matching**: re-running `process` retains existing candidates and never downgrades status.
- **Honest failures**: model load/detection/inference errors surface as statuses — never fabricated scores.
- **Audit everywhere**: security-relevant and data-access events write `activity_logs`.

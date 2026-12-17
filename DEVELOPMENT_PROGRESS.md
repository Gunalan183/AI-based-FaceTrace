# FaceTrace — Development Progress

## Phase 1 – Project Initialisation and Structure ✅ COMPLETE

- [x] Project directory structure (`frontend/`, `backend/`, `dataset/`, `documentation/`)
- [x] Frontend scaffolded with Vite + React + TypeScript
- [x] Tailwind CSS v4 configured (`@tailwindcss/vite`)
- [x] Dependencies installed: axios, react-router-dom, recharts, lucide-react
- [x] Axios instance configured (`src/services/api.ts`, `VITE_API_URL`)
- [x] FastAPI backend created with CORS and `/api/health` endpoint
- [x] Python deps installed: fastapi, uvicorn, pydantic, pydantic-settings, sqlalchemy, alembic, python-multipart, python-dotenv
- [x] Environment configuration (`.env.example` for both frontend and backend)
- [x] `.gitignore`, `README.md`, git repo initialised

### Test results (Phase 1)

- Backend health check: `GET /api/health` → `{"status":"ok",...}` ✅
- Frontend dev server: `npm run dev` → http://localhost:5173 ✅
- Frontend→backend connectivity verified via Axios health call ✅

### Known limitations

- Python 3.14 in use — PyTorch/MTCNN wheels for this version will be validated in Phases 6–7; a compatible Python 3.11/3.12 may be required for the ML pipeline.

## Phase 2 – Frontend UI ✅ COMPLETE

- [x] Design system: Tailwind v4 theme tokens (primary `#2563EB`, navy `#0F172A`, Inter/Poppins)
- [x] Reusable components: DashboardCard, DataTable, SearchBar, NotificationDropdown, ProfileDropdown, ImageUploader, StatusBadge, ConfirmationModal, LoadingSpinner, EmptyState, Pagination
- [x] Layouts: PublicLayout (navbar/footer), DashboardLayout (dark navy sidebar, topbar, role-based nav, responsive)
- [x] Public pages: Landing, About, How It Works, Contact, Login, Family/Volunteer Registration, Forgot Password, OTP Verification
- [x] Family pages (10): Dashboard, Profile, Register Missing Person, Records, Details, Potential Matches (with approve/reject review modal), Match Verification, Notifications, Verification History, Account Settings
- [x] Volunteer pages (8): Dashboard, Profile, Upload Found Person, Found Reports, AI Matching Results, Match Status, Notifications, Account Settings
- [x] Admin pages (13): Dashboard, User/Family/Volunteer Management, Missing Persons, Found Reports, AI Match Monitoring, False Match History, Feedback Analysis (Recharts), Analytics & Reports, Notifications Management, System Settings, Activity Logs
- [x] Sample data isolated in `src/data/sampleData.ts` (clearly marked UI-dev-only; Phase 14 will rewire to real APIs)
- [x] React Router wired for all routes; `npm run build` (tsc + vite) passes

### Test results (Phase 2)

- `npm run build` → typecheck + production bundle ✅
- All routes render via React Router; dashboards verified by build ✅

### Known limitations

- All data is sample data — no backend wiring yet (Phase 14).
- Forms validate client-side only; submissions are not persisted.
- Auth is simulated (login navigates directly; no JWT yet — Phase 4).

## Phase 3 – Database & Backend ✅ COMPLETE

- [x] 12 SQLAlchemy models: User, FamilyProfile, VolunteerProfile, MissingPerson, FoundPersonReport, FaceEmbedding, MatchResult, FamilyVerification, FalseMatchHistory, Feedback, Notification, ActivityLog
- [x] Relationships: family→persons, volunteer→reports, person/report→embeddings, match→verification (1:1)
- [x] Match statuses enum: Processing, Potential Match, Pending Verification, Approved, Rejected, No Match, Under Review
- [x] Pydantic schemas for all entities
- [x] SQLite + SQLAlchemy session (`app/database/db.py`), `init_db` on startup
- [x] Alelembic configured; initial migration `6f2c500fbad0` creates all 12 tables (`alembic upgrade head` verified)
- [x] Security helpers: PBKDF2 password hashing, JWT access/refresh tokens, OTP hash+expiry, `get_current_user` + `require_role`/`require_admin` dependencies, activity logging
- [x] REST endpoints (all under `/api`):
  - auth: register, login, verify-otp, request-otp, refresh, logout, me
  - family: profile GET/PUT, missing-persons CRUD + photo upload (owner-scoped)
  - volunteer: profile GET/PUT, found-reports create/list + photo upload (authorised-only)
  - matching: process/{report_id} (real cosine-sim path ready for Phase 8; returns 409 until embeddings exist), results, results/{report_id}
  - verification: approve / reject (records FamilyVerification, Feedback, FalseMatchHistory; notifies volunteer; releases info only on approval)
  - false-matches: list, analytics, feedback POST
  - admin: dashboard, users (filter/search/pagination + status), missing-persons, found-reports, matches, analytics, activity-logs, notifications
- [x] Seeded admin account `admin@facetrace.app` (password in dev only — change before demo)

### Test results (Phase 3)

- Register family → login → create/list missing person ✅
- Register volunteer → login blocked until admin authorises ✅
- Admin `PATCH /admin/users/{id}/status` authorises volunteer ✅
- Volunteer creates found report ✅
- `POST /matching/process/1` → 409 "no embedding yet" (correct — no fake scores) ✅
- RBAC: family→volunteer endpoint 403; pending volunteer login 403 ✅
- Admin dashboard stats ✅; Swagger UI at `/docs` ✅
- Alembic `upgrade head` applies all 12 tables ✅

### Known limitations

- OTP printed to server console in dev (SMTP wired in Phase 10)
- `/matching/process` imports `app.ml.face_matching` lazily — implemented in Phase 8
- Volunteer cannot view private person details pre-approval (enforced via "Restricted" name in results)

## Phase 4 – Authentication & OTP Verification ✅ COMPLETE

- [x] Password hashing upgraded to **bcrypt** (PBKDF2 fallback for legacy hashes)
- [x] JWT access tokens (30 min) + **refresh-token rotation** with server-side `refresh_tokens` table (jti tracking, revocation, expiry) — Alembic migration `645764896951`
- [x] Refresh reuse detection: revoked/expired token → 401 ✅ tested
- [x] Logout revokes the presented refresh token ✅ tested
- [x] Volunteer OTP: hashed storage, 10-min expiry, 60s resend throttle; `verify-otp` activates session (issues tokens) for authorised volunteers, returns `pending_authorisation` otherwise ✅ tested
- [x] Password reset flow: `forgot-password` (OTP, no account enumeration) + `reset-password` ✅ tested
- [x] Admin volunteer invitation: `POST /api/admin/users/invite` creates pending volunteer + OTP ✅ tested
- [x] Frontend: `AuthContext` (login/register/logout/me, token persistence), Axios interceptors (Bearer attach + auto-refresh on 401), `RequireAuth` protected routes with role checks, role-based redirects
- [x] Real auth pages: Login (API + error display + role redirect), Register (family/volunteer), OTP Verification (6-digit, resend timer, session activation), Forgot/Reset Password (2-step OTP flow)
- [x] ProfileDropdown uses real user + real logout

### Test results (Phase 4)

- Login → refresh rotation → old refresh rejected (401) ✅
- Logout → refresh token revoked ✅
- Invite → OTP verify → session tokens for authorised volunteer ✅
- Forgot/reset password endpoints ✅
- `npm run build` passes ✅

### Known limitations

- OTPs fall back to console print when SMTP is unconfigured; invitees use forgot-password to set a password
- No email-validator deliverability yet; rate limiting on auth endpoints deferred to Phase 13

## Phase 5 – Missing Person Registration & Image Management ✅ COMPLETE

- [x] `app/services/image_service.py` — Pillow-based **content sniffing** (not just declared MIME), JPEG/PNG only, 5MB limit, min 64px, random unguessable filenames, path-traversal-safe storage under `backend/uploads/`
- [x] Secure photo serving (authenticated, owner-scoped — never public URLs):
  - `GET /family/missing-persons/{id}/photo` (owning family)
  - `GET /volunteer/found-reports/{id}/photo` (owning volunteer)
  - `GET /verification/{match_id}/found-photo` (family reviewing a match)
- [x] `has_photo` flag added to person/report schemas
- [x] Frontend wired to real API: register form (JSON create → photo upload), records list (fetch/search/delete), details page (authenticated `AuthImage`), volunteer upload + reports list
- [x] Loading/error/empty states on all wired pages

### Test results (Phase 5)

- Fake `.jpg` (non-image bytes) → **400 "not a valid image"** ✅
- Valid PNG → stored, `has_photo: true`, served as `image/png` ✅
- Photo without auth → 401; other family's token → 404 ✅
- Delete person → 204 ✅
- `npm run build` passes ✅

### Known limitations

- Facial embedding generation deferred to Phases 6–7 (MTCNN/FaceNet) — photos are stored and validated now, embeddings attach later
- Face-presence validation requires MTCNN (Phase 6)

## Phase 6 – MTCNN Face Detection ✅ COMPLETE

- [x] `app/ml/face_detection.py` — MTCNN via `facenet-pytorch` (PyTorch impl), BGR→RGB conversion, bounding boxes, face crops (160×160), prob scores, singleton detector instance
- [x] `app/ml/image_quality.py` — blur (Laplacian variance), brightness, resolution heuristics → advisory warnings only
- [x] `POST /api/face/detect` — authenticated; validates image content first, returns status/error/faces/boxes/probs/quality
- [x] Error handling: no face, invalid image, detection failure — never crashes, never fabricates
- [x] Deps: torch 2.16+cpu, torchvision, facenet-pytorch, opencv-headless, numpy 2.x, scikit-learn (all cp314-compatible)

### Compatibility note

- `facenet-pytorch` pins `numpy<2` + old torch — installed `--no-deps` on Python 3.14; numpy 2.x works at runtime.
- Legacy checkpoint weights need `torch.load(weights_only=False)` — applied only inside `face_detection.py` for trusted library weights.

### Test results (Phase 6)

- Real face (Olivetti dataset) → `faces_detected: 1`, prob 0.9999 ✅
- Solid-color image → `no_face_detected` + "Blurred image" warning ✅
- Non-image bytes → 400 ✅
- Unauthenticated → 401 ✅

## Phase 7 – FaceNet Feature Extraction  ✅ COMPLETE

### Built

- `backend/app/ml/face_embedding.py` — InceptionResnetV1 (FaceNet) with `vggface2` pretrained weights (facenet-pytorch, MIT; weights downloaded on first use from project's official URLs). 512-d L2-normalised embeddings, inference only. `MODEL_VERSION = "facenet-vggface2-512d"`. Legacy-checkpoint `torch.load(weights_only=False)` workaround applied here too.
- `backend/app/services/embedding_service.py` — pipeline glue: stored photo → `resolve_upload_path` → cv2 decode → MTCNN `detect_faces` → crop → `extract_embedding` → `FaceEmbedding` DB row (embedding JSON, model_version, quality_score = mean face prob). Errors reported, never faked: `no_face_detected`, `multiple_faces_detected`, `image_unreadable`, `model_load_failed`, `inference_failed`, `degenerate_embedding`.
- `POST /api/face/extract-embedding` (auth required) — upload image → detection + embedding; returns `status`, `embedding_dim`, `faces_detected`, `quality_warnings`, `model_version`, `error`. Raw vector never exposed.
- Photo-upload endpoints now auto-generate embeddings: `POST /family/missing-persons/{id}/photo` and `POST /volunteer/found-reports/{id}/photo` run the pipeline after saving; failures are logged to `activity_log` and do not fail the upload.

### Test results (Phase 7)

- `extract-embedding` with real face → `status: ok`, `embedding_dim: 512`, `faces_detected: 1`, `model_version: facenet-vggface2-512d` ✅
- Solid-color image → `status: failed`, `no_face_detected` + blur warning ✅
- No auth → 401 ✅
- Family photo upload (face) → `FaceEmbedding` row created: dim 512, quality 0.9999, linked `missing_person_id` ✅
- Photo upload with no face → upload succeeds, **no** embedding row created ✅

### Notes

- `fixed_image_standardization` moved in facenet-pytorch 2.6.0 — preprocessing inlined as `(x - 127.5) / 128` on a 160×160 float tensor.
- Weights (~130MB) cached after first download; subsequent loads are fast.
- Embeddings stored as JSON arrays in `face_embeddings.embedding`.

## Phase 8 – Intelligent Face Matching  ✅ COMPLETE

### Built

- `backend/app/ml/face_matching.py` — `to_vector` (validates 512-d finite vectors from JSON str / list / ndarray), `cosine_similarity`, `euclidean_distance`, `rank_candidates` (threshold filter → sort desc → top-K).
- `POST /api/matching/process/{report_id}` now runs the real engine: validates the report's embedding (409 if missing/invalid), compares against **all valid** missing-person embeddings, keeps the **best embedding per person** (re-uploads don't duplicate), computes cosine similarity + Euclidean distance, applies `MATCH_THRESHOLD` (env-configurable, default **0.5**), caps at `MATCH_TOP_K` (default 10), persists `MatchResult` rows with `model_version`, `threshold`, `euclidean_distance`, and merged `quality_warnings`. Re-running is idempotent — existing candidates are retained and status is never downgraded to No Match. Zero candidates → report status `No Match`.
- `GET /api/matching/results/{report_id}` — sorted by similarity desc; volunteers see `missing_person_name: "Restricted"` (no private family details).
- `face_embeddings.quality_warnings` column added (Alembic `7ab7c5a63e94`); populated at embedding creation, propagated into match results.
- `MatchResultOut.quality_warnings` field_validator parses stored JSON.

### Threshold validation (Olivetti faces, FaceNet vggface2)

- Same-person pairs (n=12): cosine 0.542–0.821, mean 0.696
- Different-person pairs (n=25): cosine 0.017–0.304, mean 0.195
- Clean separation (gap 0.238). Threshold 0.5 keeps 12/12 genuine pairs, 0/25 impostors; 0.6 would drop one genuine pair. **0.5 chosen** — configurable via `MATCH_THRESHOLD`.

### Test results (Phase 8)

- Same-face report → `Pending Verification`, 1 candidate, similarity **1.0**, euclidean 0.0 ✅
- Different-face report → `No Match`, 0 candidates ✅
- Re-process → idempotent, existing results retained ✅
- Volunteer sees restricted name; family sees full results ✅
- Family calling process → 403 ✅

### Notes

- Scores are labelled potential matches only — never identity confirmations; family verification is Phase 9.
- `euclidean_distance` stored for analytics even though ranking uses cosine similarity.

## Phase 9 – Family Verification System  ✅ COMPLETE

### Built

- **Family notification on match creation** — `process_report` notifies each affected family user ("New potential match found — verification required").
- **`GET /api/verification/{match_id}/released-info`** — controlled release: only the report-owning volunteer (or admin) can view it, only after `status=Approved` AND `info_released_at` set. Returns only permitted fields (candidate name, contact_info, last_seen_location, missing_date, approved_at). Every access writes an `activity_log` entry.
- **`GET /api/matching/results`** now also serves volunteers (own reports only, names still "Restricted"); results include `found_location`, `found_date`, `report_ref`.
- **`/api/notifications`** router — list own notifications, mark read, mark all read.
- **Auto-matching** — volunteer photo upload now runs embedding → matching automatically when a usable embedding exists.
- **Frontend wired to real API**: family Potential Matches (live table, review modal with both photos via `AuthImage`, similarity/distance/warnings, approve/reject with reason), Match Verification, Verification History (real stats), Family Notifications (real, click-to-mark-read); volunteer Dashboard (real counts + monthly match chart), AI Matching Results, Match Status (with **Released info** viewer for approved matches), Notifications, Profile (real user).

### Test results (Phase 9)

- `released-info` before approval → 403 ✅; after family approve → returns contact info ✅
- Approve → volunteer notified, `info_released_at` set, audit logged ✅
- Reject → `Feedback` + `FalseMatchHistory` rows, volunteer notified ✅
- New match → family notified ✅; audit log records all verification actions incl. info access ✅
- Upload → auto embedding → auto match → `Pending Verification` ✅
- `npm run build` passes ✅

### Notes

- Private info is never released at match-generation time — only post-approval via the gated endpoint.
- Similarity scores remain "potential match" labels throughout.

## Phase 10 – Notification System (Email)  ✅ COMPLETE

### Built

- `app/services/email_service.py` — SMTP delivery via smtplib: STARTTLS (`SMTP_USE_TLS`), implicit SSL (`SMTP_SSL`, port 465), or plain SMTP. 15s timeouts, **retry once after 2s** on temporary failures (connect errors, timeouts, disconnects); permanent failures return `failed`. `smtp_configured()` gates everything. New settings: `SMTP_*`, `APP_BASE_URL`.
- `app/services/email_templates.py` — branded HTML + plain-text templates: notification emails (type-labelled subject `FaceTrace — <Label>: <title>`, CTA links to app login — **no sensitive data in emails**) and OTP emails (verify / password-reset variants).
- `notification_service.notify()` — now sends email synchronously and records `email_status` (`sent`/`failed`/`skipped`/`pending`) on the Notification row = status tracking + history. `send_otp_email()` + `email_enabled()` helpers.
- All 8 spec events wired: potential match + verification required (matching.py), match approved/rejected (verification.py), new volunteer report → admins (volunteer.py), volunteer account approved (admin.py), OTP verify + password-reset (auth.py `_deliver_otp` — SMTP when configured, console print fallback in dev), password-updated account notice.

### Test results (Phase 10)

- SMTP unconfigured → OTP still prints to console, `email_status=skipped` ✅
- Live SMTP test (aiosmtpd debug server, plain SMTP) → `send_email` returned **sent** ✅
- Bad/unreachable server → retried once, returned **failed** (no crash) ✅
- Fixed TLS-mode bug found during testing: `smtp_use_tls=false` now correctly means plain SMTP; implicit SSL is `SMTP_SSL=true`.

### Notes

- Emails never contain photos, embeddings, or personal details — only title/message + authenticated app link.
- Notification history = `notifications` table (visible via `/api/notifications`, admin list).

## Phase 11 – False Match History & Feedback Analysis  ✅ COMPLETE

### Built

- `app/services/false_match_service.py` — `record_candidate_rejection` (single source for Feedback + FalseMatchHistory writes; verification.py now uses it), `compute_performance_metrics` (TP/FP/TN/FN, precision, recall, F1, FAR, FRR over **admin-labelled decided matches only**), `similarity_distribution` histogram.
- `match_results.ground_truth` column (Alembic `25c9a86c8a8a`) + `POST /api/false-matches/{match_id}/ground-truth` — admin labels matches genuine/impostor for independent evaluation. Exposed on `MatchResultOut`.
- `/api/false-matches/analytics` expanded: rejection-reason distribution, image-quality issue counts, monthly match activity, **monthly approve/reject decision trend** (by `decided_at`), similarity-score histogram, performance metrics, labelled count.
- `/api/false-matches` list now includes `match_ref` (M-… code).
- **Frontend wired**: admin Missing Persons, Found Reports, AI Match Monitoring (real `/matching/results` + **ground-truth label dropdown** per row), False Match History (real rejected-candidate records incl. reason + quality issues), Feedback Analysis dashboard — all 4 spec'd Recharts (reasons bar, feedback pie, monthly activity, decision trend) + similarity distribution + image-quality pie + honest metrics panel ("no ground-truth labels yet" until admin labels).

### Test results (Phase 11)

- Analytics returns real counts/trends/distributions ✅
- False-match list shows rejected candidate with reason + match ref ✅
- Ground-truth labels set → metrics computed: TP=1 TN=1 → precision/recall/F1 = 1.0, FAR/FRR = 0.0 ✅
- `npm run build` passes ✅

### Notes

- Rejected candidates are **never** auto-classified as false positives — ground truth requires explicit admin labels.
- No automatic retraining from unverified feedback, per spec.

## Phase 12 – Admin Dashboard & Analytics  ✅ COMPLETE

### Built

- `/admin/analytics` expanded to the full dashboard dataset: monthly missing-person registrations, found reports, matches, approve/reject decision trend, match-status distribution, rejection-reason distribution, image-quality issues, similarity histogram — all real DB aggregates.
- **Search/filter/pagination/date-range/status filters** on `/admin/missing-persons`, `/admin/found-reports`, `/admin/matches` (`q`, `status`, `date_from`/`date_to` YYYY-MM-DD, `skip`/`limit`).
- **`GET /admin/export/{dataset}`** — CSV export for users, missing-persons, found-reports, matches, activity-logs (real records, audit-logged).
- **`POST /admin/notifications/broadcast`** — audience-targeted in-app+email notifications (all / families / volunteers / pending volunteers).
- **Frontend wired**: Admin Dashboard (8 real stat cards, monthly activity chart, match-outcomes pie, recent persons/reports/matches tables, real volunteer pending count); Analytics & Reports (merged monthly table with range selector, per-dataset CSV export, real summary stats); Notifications Management (real history + working broadcast form); Activity Logs (real audit trail).

### Test results (Phase 12)

- Analytics returns all series from real records ✅
- `?q=Test&status=Active` filter, `?status=Rejected` match filter ✅
- CSV export returns valid CSV with header ✅
- Broadcast → `{"status":"sent","recipients":2}` ✅
- `npm run build` passes ✅

### Notes

- Every statistic comes from actual DB records — no sample data remains on admin pages.
- System Settings page remains config-display only (env-driven settings documented in `.env.example`).

## Phase 13 – Security and Privacy  ✅ COMPLETE

### Audit of spec requirements (19 items)

| # | Requirement | Status |
|---|-------------|--------|
| 1 | Password hashing | bcrypt (`app/core/security.py`, PBKDF2 legacy fallback) — Phase 4 |
| 2 | JWT authentication | Access (30 min) + rotating refresh tokens w/ server-side revocation — Phase 4 |
| 3 | OTP verification | Hashed OTP, 10-min expiry, resend throttle; verify + password-reset flows — Phase 4 |
| 4 | Role-based access control | `require_role`/`require_admin` on every router; volunteer authorisation gate — Phases 3–4 |
| 5 | Input validation | Pydantic schemas (EmailStr, length/enum/range constraints) on all write endpoints |
| 6–9 | Secure image uploads | Content sniffing via Pillow, JPEG/PNG only, 5 MB cap, min 64 px, random unguessable filenames, path-traversal-safe `uploads/` dir, authenticated owner-scoped serving (no public URLs) — Phase 5 |
| 10 | Rate limiting | `RateLimitMiddleware` — per-IP fixed window on auth endpoints (login 10/min, register 5/min, OTP 5–10/min); 429 + `Retry-After` |
| 11 | CORS | `CORSMiddleware` with `CORS_ORIGINS` env list, credentials allowed |
| 12 | SQL injection protection | SQLAlchemy ORM parameterised queries everywhere; no raw SQL |
| 13 | Access-control checks | Owner-scoped queries (family→own persons, volunteer→own reports); released-info gated on approval |
| 14 | Audit logging | `activity_log` on register/login/OTP/profile changes/uploads/matches/verification/info-access/exports/deletion/retention |
| 15 | Secure error responses | Global exception handler returns generic `{"detail":"Internal server error"}`; no stack traces to clients |
| 16 | Environment variable management | `pydantic-settings` + `.env`/`.env.example`; no hardcoded secrets |
| 17 | Data retention policies | `retention_service.purge_expired_found_data` — terminal reports older than `FOUND_DATA_RETENTION_DAYS` (default 90) lose photo + embeddings; `POST /admin/retention/purge` (admin, audit-logged); admin UI button on System Settings |
| 18 | Account deletion workflow | `POST /auth/request-deletion` flags account + notifies admins; admin `DELETE /admin/users/{id}` purges photos/embeddings/notifications/tokens (refuses 409 when match history must be retained); self-service UI in Account Settings |
| 19 | Consent & lawful processing | `consent` required at registration; `consent_at`/`consent_version` stored on User, surfaced in profile API + Account Settings UI; `deletion_requested` flag exposed to user & admin |

### Privacy protections verified

- Face embeddings are **never** exposed in any API schema/response — server-side matching only.
- Photos served only via authenticated, owner-scoped endpoints; filenames are random.
- Volunteers see `missing_person_name: "Restricted"` until family approval; contact info released only post-approval via gated endpoint.
- `GET /admin/system-settings` exposes only non-secret config (thresholds, retention days, SMTP on/off, CORS origins).

### Built/fixed this phase

- Alembic migration `b8e0d5b1b2b1` — `users.consent_at`, `consent_version`, `deletion_requested` (columns existed in model but had no migration; dev DB was broken until applied).
- `GET /admin/system-settings` endpoint.
- `UserOut.deletion_requested`; profile GETs now return consent + deletion fields.
- `.env.example`: `FOUND_DATA_RETENTION_DAYS` documented.
- Frontend: new shared `components/AccountSettings.tsx` — real profile load/save (PUT `/{role}/profile`), consent record display, danger-zone deletion request with `ConfirmationModal`, pending-deletion state. Wired into family + volunteer Account Settings (replaces mock forms).
- Admin System Settings page: real read-only config from `/admin/system-settings` (replaces fake editable threshold/model/size inputs), working "Run retention purge" button with result summary.
- `AuthContext.register` type now includes `consent` (was a build error).

### Test results (Phase 13)

- Register without consent → **400** "Consent to data processing is required" ✅
- Register with consent → 201; profile shows `consent_at` + `consent_version: 1.0` ✅
- Unauthenticated → 401; family→`/admin/*` → 403 ✅
- `request-deletion` → 200; `deletion_requested: true` in profile + admin user list ✅
- Rate limit: 10 bad logins → 401s, 11th+ → **429** with Retry-After ✅
- `/admin/system-settings` → real config, no secrets ✅
- `/admin/retention/purge` → `{reports_purged: 0, ...}` ✅
- `/matching/results` payload contains **no embedding fields** ✅
- Malformed JSON → 422 (no internals leaked); SQLi-string input → 422 validation, `users` table intact ✅
- `npm run build` passes ✅

### Known limitations

- Rate limiter is in-memory per-process — single-worker dev deployment; use Redis for multi-worker prod.
- OTPs print to console when SMTP unconfigured (documented dev fallback).
- Deletion requires admin action (no self-serve purge) — deliberate, preserves audit trail.
- Admin user-management pages still use sample data — Phase 14 scope.

## Phase 14 – Frontend & Backend Integration  ✅ COMPLETE

### Built/fixed this phase

- **Toast system** — `components/ui/Toaster.tsx` (`ToastProvider` + `useToast`), mounted in `App.tsx`; used for admin user actions, volunteer invite, contact form.
- **NotificationDropdown** — real `/api/notifications`: live unread badge, click-to-mark-read, "Mark all read" (`POST /notifications/read-all`), refresh on open. Removed hardcoded `userId` prop.
- **DashboardLayout** — removed decorative global search input (dead UI); dropdown now auth-scoped.
- **FamilyDashboard** — fully real: persons/matches/notifications from API, stat cards, monthly matching-activity chart computed from real `created_at`, recent matches + notifications lists, empty states.
- **Admin user management** (`ManagementPages.tsx`) — real `/admin/users`: role-filtered tables, server-side `q` search, stat cards, Approve/Suspend/Reactivate via `PATCH /admin/users/{id}/status`, permanent Delete via `DELETE /admin/users/{id}` (self-delete hidden, 409 history-guard surfaced), `deletion_requested` badge, **Invite Volunteer** form → `POST /admin/users/invite`. All actions confirmed via `ConfirmationModal` + toast.
- **Volunteer dashboard** — removed `sampleMonthlyStats` fallback; empty state shown instead.
- **Contact form** — new public `POST /api/contact` (pydantic-validated, rate-limited 5/min, notifies all admins + audit log); ContactPage submits for real with loading/error states.
- **`rejectionReasons`** moved inline into `MatchPages` (legitimate option constants); **`src/data/sampleData.ts` deleted** — zero mock data remains in the app.
- `AuthContext.register` type includes `consent`.

### Test results (Phase 14)

- `npm run build` (tsc + vite) passes ✅
- **Family**: register → `/family/profile`, `/family/missing-persons`, `/matching/results`, `/notifications` all 200 ✅
- **Volunteer**: admin invite → approve (`status=Active`) → forgot/reset password via OTP → login → `/volunteer/profile`, `/volunteer/found-reports`, `/matching/results`, `/notifications` all 200; mark-read + mark-all-read ✅
- **Admin**: login → `/admin/users?role=volunteer` filter ✅, approve pending volunteer ✅, invite ✅, delete user with no history ✅ (409 guard exists for users with match history)
- **Public**: `POST /api/contact` → 201, admin notified ✅
- No `sampleData` imports remain; `grep` clean ✅

### Known limitations

- Admin users table fetches up to 200 rows client-filtered (backend supports `skip`/`limit`/`q`/`role`/`status` if pagination UI is needed later).
- OTP delivery still console-fallback in dev (SMTP-configured in production).

## Phase 15 – Testing & Bug Fixing  ✅ COMPLETE

### Test suite

- `backend/tests/e2e_phase15.py` — standalone E2E suite (FastAPI TestClient, real Olivetti faces through MTCNN + FaceNet): **80/80 checks pass**.

### Bugs found & fixed

1. **`admin.py dashboard` crash** — `db.scalars(select(status, count))` unpacked tuples wrongly → `ValueError` whenever any match rows existed (latent since Phase 12; empty table masked it). Fixed to `db.execute(...)`.
2. **`next_id` UNIQUE collisions** — sessions run `autoflush=False`, so `max(match_id)` couldn't see pending inserts; a report matching ≥2 persons crashed with `UNIQUE constraint failed` and rolled back the whole matching run. Fixed: `db.flush()` inside `next_id` before the max query.
3. **Stale embeddings on photo re-upload** — re-uploading a photo left old `face_embeddings` rows, and matching could use the outdated vector. `generate_embedding_for_photo` now deletes prior embeddings for the same person/report; `_embedding_row` orders by latest id.
4. Test-script fixes (not app bugs): contact `name` min-length, person-1 Olivetti image that MTCNN legitimately rejects → retry loop, cross-family match selection.

### Coverage vs spec

- **Frontend**: `tsc -b && vite build` clean; dev server serves all routes; every page wired to real API (Phase 14); toasts, loading states, error display verified by build + code review.
- **Backend**: register/login/OTP/refresh-rotation/logout/revoke, forgot/reset, consent enforcement, volunteer authorisation gate, invite flow — all pass.
- **DL pipeline**: MTCNN detect (1 face, prob 0.9999), FaceNet 512-d embedding, cosine similarity real score (0.64 same-person), different-person → `No Match`, fake image → 400, multi-face guard, no-face → clean failure (never faked).
- **Workflows**: person register → photo → embedding; report upload → auto embedding → auto match → `Pending Verification`; family approve → `info_released_at` gate → volunteer released-info (minimal fields, audit-logged); reject → Feedback + FalseMatchHistory + analytics; cross-family approve blocked.
- **Security**: 401 unauthenticated, 403 wrong role, 401 tampered/refresh-as-access tokens, refresh reuse → 401, logout revocation, owner-scoped photos (404 cross-family, 401 anon), embeddings never in responses, rate limit 429 after threshold, CSV export, date-filter validation 400, contact spam limit.

### Known limitations

- In-memory rate limiter is per-process (documented; Redis for multi-worker prod).
- Some Olivetti profile shots legitimately fail MTCNN — handled gracefully, no fake results.
- Dev DB accumulates Phase-15 test users/reports (use a fresh DB for demo).

## Phase 16 – Final Project Completion  ✅ COMPLETE

### Finalisation

- **Frontend** — verified clean (`tsc -b && vite build`); zero `sampleData`/mock imports remain anywhere in `src/` (grep-verified).
- **Backend** — all routers/services exercised in Phase 15 suite; generic error handler, audit logging, rate limiting in place.
- **Database** — 13 tables, 5 Alembic migrations, all applied; schema documented.
- **AI integration** — real MTCNN + FaceNet verified end-to-end (detection prob ≈ 1.0, genuine similarity ≈ 0.64, impostor → No Match).
- **Notifications** — in-app + email path verified for matches, verification decisions, broadcasts, contact submissions.
- **All roles & workflows** — family register→match→verify→release, volunteer report→match→released-info, admin manage/export/analytics — verified live.
- **Cleanup** — removed unused `tqdm` dependency; `scikit-learn` retained (test dataset only, annotated in requirements).

### Documentation created

- `README.md` — updated status (Phase 1 → all 16 complete) + documentation index.
- `documentation/INSTALLATION.md` — prerequisites, backend/frontend setup, first-run checklist.
- `documentation/ENVIRONMENT.md` — every env var with defaults and security notes.
- `documentation/API.md` — full endpoint reference grouped by domain.
- `documentation/DATABASE.md` — ER overview + per-table schema + migrations.
- `documentation/ARCHITECTURE.md` — system diagram, layers, pipeline, security model, design decisions.
- `documentation/PROJECT_REPORT.md` — final report: abstract → conclusion + references.

### Known limitations (documented in report)

- SQLite/in-memory rate limiter are dev-grade; production → PostgreSQL + Redis.
- Face-model accuracy bounded by photo quality; quality warnings are advisory.
- Deletion requests and volunteer authorisation require admin action by design.

# FaceTrace — API Reference

Base URL: `http://localhost:8000/api` · Interactive docs: `/docs` (Swagger UI)

Auth: `Authorization: Bearer <access_token>` unless marked **public**.
Roles: `family`, `volunteer`, `admin`. Volunteers are activated by OTP verification — no admin approval required.

## Auth — `/auth`

| Method & Path | Auth | Description |
|---|---|---|
| `POST /auth/register` | public | Register family or volunteer. `consent: true` required. Volunteers get an OTP. Returns token pair. |
| `POST /auth/login` | public | Email+password → access + refresh tokens. Rate-limited. |
| `POST /auth/verify-otp` | public | Verify 6-digit OTP (email verification / activation). |
| `POST /auth/request-otp` | public | Resend OTP (60 s throttle). |
| `POST /auth/refresh` | public | Rotate refresh token → new pair. Reuse of a rotated token → 401. |
| `POST /auth/logout` | user | Revoke the presented refresh token. |
| `POST /auth/forgot-password` | public | Issue password-reset OTP (always 200 — no account enumeration). |
| `POST /auth/reset-password` | public | OTP + new password. |
| `GET /auth/me` | user | Current user profile. |
| `POST /auth/request-deletion` | user | Flag account for deletion; notifies admins. |

## Face pipeline — `/face`

| Method & Path | Auth | Description |
|---|---|---|
| `POST /face/detect` | user | MTCNN face detection on an uploaded image → boxes, probs, quality warnings. |
| `POST /face/extract-embedding` | user | Detection + FaceNet 512-d embedding. Returns status/dim/warnings — **raw vector never exposed**. |

## Family — `/family` (role: family)

| Method & Path | Description |
|---|---|
| `GET /family/profile` · `PUT /family/profile` | Profile read/update (name, phone, address). Response includes consent record + `deletion_requested`. |
| `POST /family/missing-persons` | Register a missing person. |
| `GET /family/missing-persons` · `GET /family/missing-persons/{id}` | List (own only) / detail. |
| `PUT /family/missing-persons/{id}` · `DELETE .../{id}` | Update / delete own record. |
| `POST /family/missing-persons/{id}/photo` | Upload photo (validated); auto-generates facial embedding. |
| `GET /family/missing-persons/{id}/photo` | Authenticated, owner-scoped photo. |

## Volunteer — `/volunteer` (role: volunteer, OTP-verified)

| Method & Path | Description |
|---|---|
| `GET /volunteer/profile` · `PUT /volunteer/profile` | Profile read/update (name, phone, organisation). |
| `POST /volunteer/found-reports` | Create found-person report (notifies admins). |
| `GET /volunteer/found-reports` | Own reports. |
| `POST /volunteer/found-reports/{id}/photo` | Upload photo; auto embedding → **auto-matching**. |
| `GET /volunteer/found-reports/{id}/photo` | Owner-scoped photo. |

## Matching — `/matching`

| Method & Path | Auth | Description |
|---|---|---|
| `POST /matching/process/{report_id}` | volunteer/admin | Real cosine-similarity match vs all person embeddings; threshold `MATCH_THRESHOLD`, top-K `MATCH_TOP_K`; persists candidates, notifies families. Idempotent. |
| `GET /matching/results` | family/volunteer/admin | Scoped results (family→own persons, volunteer→own reports, names `"Restricted"` for volunteers). |
| `GET /matching/results/{report_id}` | owner | Per-report results sorted by similarity. |

## Verification — `/verification`

| Method & Path | Auth | Description |
|---|---|---|
| `GET /verification/{match_id}/found-photo` | owning family | Found-person photo for review. |
| `POST /verification/{match_id}/approve` | owning family | Approve → status `Approved`, records `info_released_at`, notifies volunteer. |
| `POST /verification/{match_id}/reject` | owning family | `{reason, comments?}` → status `Rejected` + Feedback + FalseMatchHistory, notifies volunteer. |
| `GET /verification/{match_id}/released-info` | report-owning volunteer/admin | Permitted contact fields **only after approval**; audit-logged. |

## False-match analytics — `/false-matches` (admin)

| Method & Path | Description |
|---|---|
| `GET /false-matches` | Rejected-candidate records (reason, quality issues, match ref). |
| `GET /false-matches/analytics` | Distributions, monthly trends, similarity histogram, ground-truth performance metrics (precision/recall/F1/FAR/FRR). |
| `POST /false-matches/{match_id}/ground-truth` | Admin labels `genuine`/`impostor` for model evaluation. |
| `POST /false-matches/feedback` | Submit rejection feedback (owning family or admin). |

## Notifications — `/notifications`

| Method & Path | Auth | Description |
|---|---|---|
| `GET /notifications` | user | Own notifications (latest 100). |
| `POST /notifications/{id}/read` | user | Mark one read. |
| `POST /notifications/read-all` | user | Mark all read. |

## Contact — `/contact` (public, rate-limited)

| Method & Path | Description |
|---|---|
| `POST /contact` | `{name, email, subject, message}` → notifies all admins + audit log. |

## Admin — `/admin` (role: admin)

| Method & Path | Description |
|---|---|
| `GET /admin/dashboard` | 8 stat cards from real records. |
| `GET /admin/users` | `?role=&status=&q=&skip=&limit=` user list. |
| `POST /admin/users/invite` | `{name, email}` → pending volunteer + OTP. |
| `PATCH /admin/users/{id}/status?status=Active\|Pending\|Suspended` | Approve/suspend; Active also authorises volunteers. |
| `DELETE /admin/users/{id}` | Permanent delete (photos, embeddings, tokens); 409 if match history must be retained. |
| `GET /admin/missing-persons` · `GET /admin/found-reports` · `GET /admin/matches` | Filtered lists (`q`, `status`, `date_from`, `date_to`, `skip`, `limit`). |
| `GET /admin/analytics` | Full dashboard dataset (monthly series, distributions, decisions). |
| `GET /admin/export/{dataset}` | CSV export: `users`, `missing-persons`, `found-reports`, `matches`, `activity-logs`. Audit-logged. |
| `POST /admin/notifications/broadcast` | `{audience, title, message}` → in-app + email. |
| `GET /admin/system-settings` | Non-secret runtime config only. |
| `POST /admin/retention/purge` | Run biometric retention policy (audit-logged). |
| `GET /admin/activity-logs` · `GET /admin/notifications` | Audit trail / notification history. |

## Conventions & errors

- Success → JSON body; errors → `{"detail": "..."}` with standard HTTP codes (400/401/403/404/409/422/429/500).
- Unhandled exceptions return a generic 500 — internals are never leaked.
- Auth endpoints are rate-limited per IP (login 10/min, register 5/min, OTP 5–10/min, contact 5/min) → `429` + `Retry-After`.

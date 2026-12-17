# FaceTrace — Database Schema

Engine: SQLite (dev) via SQLAlchemy 2.0 + Alembic migrations (`backend/alembic/versions/`).
All timestamps are UTC `DateTime`. Enums stored as strings.

## Entity-relationship overview

```
users ──1:1── family_profiles ──1:N── missing_persons ──1:N── face_embeddings
  │                                          │                     │
  ├──1:N── volunteer_profiles ──1:N── found_person_reports ──1:N── face_embeddings
  │                                          │                     │
  ├──1:N── refresh_tokens                    └──1:N── match_results ──1:1── family_verifications
  ├──1:N── notifications                          │
  └──1:N── activity_logs / feedback            └──1:N── false_match_history
```

## Tables

### `users`
| Column | Type | Notes |
|---|---|---|
| id | int PK | |
| name, email | str | email unique, indexed |
| phone | str? | |
| password_hash | str | bcrypt (PBKDF2 legacy fallback) |
| role | enum | `family` / `volunteer` / `admin` |
| status | enum | `Active` / `Pending` / `Suspended` |
| otp_hash, otp_expires_at | str?, datetime? | hashed OTP, 10-min TTL |
| consent_at, consent_version | datetime?, str? | lawful-processing record |
| deletion_requested | bool | self-service deletion flag |
| created_at | datetime | |

### `family_profiles`
`id`, `user_id` (FK users, unique), `address`.

### `volunteer_profiles`
`id`, `user_id` (FK users, unique), `organisation`, `authorised` (bool — admin gate).

### `missing_persons`
`id`, `person_id` (`MP-YYYY-NNNN`, unique), `full_name`, `age`, `gender`, `last_seen_location`, `missing_date`, `height?`, `identifying_marks?`, `description`, `contact_info`, `photo_path?` (unguessable filename under `uploads/`), `status`, `family_id` (FK family_profiles), `created_at`.

### `found_person_reports`
`id`, `report_id` (`FR-YYYY-NNNN`, unique), `found_location`, `found_date`, `description`, `photo_path?`, `status` (MatchStatus enum: Processing / Potential Match / Pending Verification / Approved / Rejected / No Match / Under Review), `volunteer_id` (FK volunteer_profiles), `created_at`.

### `face_embeddings` — **sensitive biometric data**
`id`, `embedding` (Text — JSON array of 512 floats, L2-normalised), `model_version` (`facenet-vggface2-512d`), `quality_score?`, `quality_warnings?` (JSON), `missing_person_id?` (FK), `found_report_id?` (FK), `created_at`.
Never exposed via API; access restricted to the matching pipeline and owner-scoped deletes.

### `match_results`
`id`, `match_id` (`M-YYYY-NNNN`, unique), `missing_person_id` (FK), `found_report_id` (FK), `similarity` (cosine, 0–1), `euclidean_distance?`, `status` (MatchStatus), `quality_warnings?` (JSON), `model_version`, `threshold`, `ground_truth?` (`genuine`/`impostor` — admin-labelled only), `created_at`.

### `family_verifications`
`id`, `match_id` (FK match_results, unique — 1:1), `decision?` (`approved`/`rejected`), `decided_at?`, `info_released_at?` (gates contact-info release).

### `false_match_history`
`id`, `match_id` (FK), `found_report_id` (FK), `candidate_id` (FK missing_persons), `similarity_score`, `verification_status`, `rejection_reason?`, `image_quality?` (JSON), `created_at`.
Rejected candidates — **not** auto-classified as false positives.

### `feedback`
`id`, `match_id` (FK), `reason`, `comments?`, `submitted_by` (FK users), `created_at`.

### `refresh_tokens`
`id`, `jti` (unique), `user_id` (FK), `expires_at`, `revoked`, `created_at`. Enables rotation + server-side revocation.

### `notifications`
`id`, `user_id` (FK), `title`, `message`, `type`, `read`, `email_status` (`sent`/`failed`/`skipped`/`pending`), `created_at`.

### `activity_logs` — audit trail
`id`, `user_id?` (FK), `action`, `entity`, `entity_id?`, `ip_address?`, `created_at`.
Records logins, OTP events, profile/record changes, uploads, matches, verification decisions, released-info access, exports, broadcasts, deletions, retention purges.

## Migrations

```
backend> alembic upgrade head
```

Revisions: `6f2c500fbad0` initial (12 tables) → `645764896951` refresh_tokens → `7ab7c5a63e94` quality_warnings → `25c9a86c8a8a` ground_truth → `b8e0d5b1b2b1` consent + deletion fields.

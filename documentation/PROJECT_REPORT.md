# FaceTrace — Final Project Report

**Intelligent Missing Person Identification and False Match Analysis Using Deep Learning**

---

## Abstract

FaceTrace is a full-stack web application that assists in identifying missing persons through facial similarity. Families register missing persons and upload photographs; authorised volunteers upload photographs of found persons. A deep-learning pipeline (MTCNN face detection → FaceNet embedding extraction → cosine-similarity ranking) surfaces *potential* matches to the relevant family, which must explicitly approve or reject each candidate. The system records match outcomes, collects structured rejection feedback, and computes false-match analytics — while enforcing strict privacy controls over biometric data and personal information.

## Introduction

Missing-person cases rely heavily on manual photograph comparison and tip-off networks, which are slow and error-prone. FaceTrace automates the initial candidate-generation step with modern face-recognition models, while keeping a human-in-the-loop verification step to prevent automated false identifications. The project demonstrates an end-to-end system spanning frontend UI, REST API, relational database, and ML inference pipeline.

## Problem Statement

- Manually reviewing thousands of found-person photographs against missing-person records is infeasible.
- Automated face recognition alone produces false positives; unguarded release of biometric matches risks privacy violations and harm.
- There is no structured way to learn from rejected matches — failures are discarded instead of analysed.

## Existing System

Traditional approaches include manual police/photo matching, public tip lines, and general-purpose face-search products. These either lack the missing↔found workflow, do not keep a human verification gate before information release, or do not provide false-match analytics tailored to missing-person identification.

## Proposed System

FaceTrace proposes a three-role platform:

1. **Family** — registers missing persons, uploads photos, receives potential-match notifications, reviews candidates, approves or rejects, and controls release of contact information.
2. **Volunteer** — authorised users who report found persons with photos; receive match outcomes and permitted contact details only after family approval.
3. **Admin** — approves volunteers, manages users/records, exports data, labels ground truth, configures retention, and monitors security/audit logs.

## Objectives

- Automate candidate generation with real MTCNN + FaceNet inference.
- Never auto-confirm identity — all matches require human verification.
- Release personal information only after explicit family approval.
- Persist and analyse rejection feedback for false-match evaluation.
- Enforce authentication, authorisation, consent, retention, and audit logging.

## Literature Review

- **MTCNN** (Zhang et al., 2016) — joint face detection and alignment via cascaded CNNs; chosen for robust detection in unconstrained photos.
- **FaceNet** (Schroff et al., 2015) — Inception-ResNet embedding trained with triplet loss; produces 512-d vectors where cosine similarity reflects identity. Implementation via `facenet-pytorch` (VGGFace2-pretrained `InceptionResnetV1`).
- **Cosine similarity** — standard metric for normalised face embeddings; threshold tuned via `MATCH_THRESHOLD` (default 0.5) with top-K ranking.
- **Biometric privacy** — GDPR-style consent records, data minimisation, retention limits, and purpose limitation principles informed the design.

## System Architecture

See `documentation/ARCHITECTURE.md`. Summary: React SPA → FastAPI REST API → ML services → SQLAlchemy/SQLite. Role-based access control on every router; middleware for CORS and per-IP rate limiting; SMTP email with console fallback.

## Module Description

| Module | Responsibility |
|---|---|
| Auth | Registration (consent-gated), login, OTP verification, JWT access + rotating refresh tokens, password reset, deletion requests |
| Face pipeline | MTCNN detection, quality heuristics, FaceNet embedding, vector storage |
| Matching | Cosine/Euclidean similarity vs all person embeddings, threshold + top-K, candidate persistence, family notification |
| Verification | Family approve/reject, feedback capture, false-match history, approval-gated info release |
| Analytics | Rejection distributions, monthly trends, similarity histogram, ground-truth metrics (precision/recall/F1/FAR/FRR) |
| Notifications | In-app + email notifications for matches, decisions, admin actions |
| Admin | User management (approve/suspend/delete/invite), dashboards, CSV export, broadcast, system settings, retention purge |
| Security | bcrypt, JWT, RBAC, rate limiting, upload content-sniffing, audit logs |

## Technology Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, Axios, Recharts, Lucide
- **Backend**: Python 3.11+, FastAPI, Pydantic v2, SQLAlchemy 2, Alembic, SQLite
- **ML**: PyTorch, torchvision, facenet-pytorch (MTCNN + InceptionResnetV1), OpenCV, NumPy
- **Auth/Security**: PyJWT, bcrypt, python-multipart

## Algorithms

1. **Face detection** — MTCNN cascaded CNN; confidence threshold; returns bounding boxes + 160×160 aligned crops.
2. **Embedding extraction** — FaceNet `InceptionResnetV1` (VGGFace2); output L2-normalised 512-d vector.
3. **Image quality** — heuristic checks (blur via Laplacian variance, brightness, resolution) → advisory warnings stored with matches.
4. **Matching** — cosine similarity `s = (a·b)/(|a||b|)` (equivalently dot product of normalised vectors); Euclidean distance as secondary metric; candidates above `MATCH_THRESHOLD`, capped at `MATCH_TOP_K`.
5. **Evaluation metrics** — over admin-labelled decided matches: precision, recall, F1, false-accept rate (FAR), false-reject rate (FRR).

## Database Design

13 tables via SQLAlchemy + Alembic (5 migrations): `users`, `family_profiles`, `volunteer_profiles`, `missing_persons`, `found_person_reports`, `face_embeddings`, `match_results`, `family_verifications`, `false_match_history`, `feedback`, `refresh_tokens`, `notifications`, `activity_logs`. See `documentation/DATABASE.md` for full schema.

## Implementation

- Backend in `backend/app/` (api / core / models / schemas / services / ml / middleware).
- Frontend in `frontend/src/` (pages per role, shared UI primitives, Axios service layer, AuthContext).
- Photos stored under `uploads/` with unguessable names; served only through authenticated owner-scoped endpoints.
- Biometric vectors stored as JSON in `face_embeddings`, never returned by any API.

## Testing

`backend/tests/e2e_phase15.py` — 80-check end-to-end suite (FastAPI TestClient + real MTCNN/FaceNet on Olivetti faces). Covers auth flows, RBAC, OTP, token rotation/reuse, owner scoping, full match→verify→release workflow, false-match analytics, admin operations, rate limiting, and error handling. **80/80 pass.** Frontend verified via `tsc -b && vite build` and dev-server route checks. See `DEVELOPMENT_PROGRESS.md`.

## Results

- Real-face same-person similarity ≈ 0.64; different-person candidates correctly fall below threshold → `No Match`.
- Detection confidence on clean faces ≈ 0.9999; embeddings are true 512-d vectors.
- Approval gate verified: volunteer sees permitted fields only after family approval; access is audit-logged.
- All three roles exercised end-to-end live; security matrix (401/403/404/409/422/429) verified.

## Limitations

- SQLite single-file DB suits development; production would use PostgreSQL + Redis rate limiting.
- In-memory rate limiter is per-process.
- MTCNN/FaceNet accuracy degrades on low-quality, aged, or occluded photos — mitigated by quality warnings, not eliminated.
- Cosine threshold 0.5 is a conservative default; real-world tuning requires labelled data.
- Volunteer authorisation and deletion requests require admin action (deliberate audit-preserving choice).
- SMTP optional — OTPs print to console in development.

## Future Enhancements

- PostgreSQL + object storage (S3) + Redis for horizontal scaling.
- Additional modalities (clothing/landmark description search), age-progression modelling.
- Active learning loop: admin labels feed threshold/metric tuning.
- Push notifications (SMS/WhatsApp) and multi-language support.
- Larger labelled dataset for rigorous FAR/FRR benchmarking.

## Conclusion

FaceTrace demonstrates a complete, privacy-respecting AI-assisted missing-person identification system: real deep-learning inference, mandatory human verification, structured false-match analysis, and enterprise-grade security controls — delivered as a working full-stack application with documentation and an automated end-to-end test suite.

## References

1. Zhang, K., Zhang, Z., Li, Z., Qiao, Y. (2016). *Joint Face Detection and Alignment Using Multitask Cascaded Convolutional Networks*. IEEE SPL.
2. Schroff, F., Kalenichenko, D., Philbin, J. (2015). *FaceNet: A Unified Embedding for Face Recognition and Clustering*. CVPR.
3. Parkhi, O.M., Vedaldi, A., Zisserman, A. (2015). *Deep Face Recognition* (VGGFace). BMVC.
4. FastAPI documentation — https://fastapi.tiangolo.com
5. facenet-pytorch — https://github.com/timesler/facenet-pytorch
6. SQLAlchemy 2.0 documentation — https://docs.sqlalchemy.org
7. React documentation — https://react.dev

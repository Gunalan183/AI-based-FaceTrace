"""Phase 15 end-to-end test suite — run from backend/ with the venv python.

Covers: auth/OTP/RBAC, family+volunteer workflows, real MTCNN+FaceNet
matching, family verification, notifications, false-match analytics,
admin endpoints, and security cases. Prints PASS/FAIL per check.
"""
import io
import json
import pickle
import sys
import time
import urllib.error
from contextlib import redirect_stdout
from datetime import datetime, timezone

sys.path.insert(0, ".")

from fastapi.testclient import TestClient

from app.core.security import create_access_token, hash_password
from app.database.db import SessionLocal
from app.main import app
from app.models import Role, User, UserStatus

client = TestClient(app)
BASE = "/api"
RESULTS = []


def check(name, cond, detail=""):
    RESULTS.append((name, bool(cond), detail))
    print(("PASS" if cond else "FAIL"), name, ("— " + str(detail)[:160] if detail else ""))


def req(method, path, token=None, json_body=None, files=None, params=None, expect=None):
    headers = {"Authorization": f"Bearer {token}"} if token else {}
    r = client.request(method, BASE + path, json=json_body, files=files,
                       params=params, headers=headers)
    if expect is not None:
        check(f"{method} {path} -> {expect}", r.status_code == expect,
              f"got {r.status_code}: {r.text[:120]}")
    return r


def login(email, password):
    r = req("POST", "/auth/login", json_body={"email": email, "password": password})
    return r.json().get("access_token") if r.status_code == 200 else None


# ---------- fixtures ----------
TS = str(int(time.time()))
FAM_A = f"famA{TS}@test.com"
FAM_B = f"famB{TS}@test.com"
VOL = f"vol{TS}@test.com"
ADMIN = f"admin{TS}@test.com"
PW = "TestPass123!"

# ensure an admin exists
db = SessionLocal()
if not db.query(User).filter(User.email == ADMIN).first():
    db.add(User(name="P15 Admin", email=ADMIN, password_hash=hash_password(PW),
                role=Role.admin, status=UserStatus.active))
    db.commit()
db.close()

# ---------- face images from Olivetti ----------
def load_faces():
    from sklearn.datasets import fetch_olivetti_faces
    faces = fetch_olivetti_faces()
    imgs = faces.images  # (400, 64, 64)
    targets = faces.target
    out = {}
    for person in (0, 1):
        idxs = [i for i, t in enumerate(targets) if t == person][:4]
        for j, i in enumerate(idxs):
            # upscale 64->256 for MTCNN
            import numpy as np
            from PIL import Image
            arr = imgs[i]
            arr = arr * 255 if arr.max() <= 1.0 else arr
            im = Image.fromarray(np.clip(arr, 0, 255).astype(np.uint8)).resize((256, 256), Image.LANCZOS)
            buf = io.BytesIO(); im.save(buf, format="JPEG")
            out[(person, j)] = buf.getvalue()
    return out

FACES = load_faces()


def upload_photo(path, token, image_bytes, name="face.jpg"):
    return req("POST", path, token=token,
               files={"photo": (name, image_bytes, "image/jpeg")})


# ============ 1. AUTH ============
r = req("GET", "/health", expect=200)
check("health ok", r.json().get("status") == "ok")

# register without consent -> 400
req("POST", "/auth/register", json_body={"name": "No Consent", "email": f"nc{TS}@t.com",
    "password": PW, "role": "family", "consent": False}, expect=400)

# family register
buf = io.StringIO()
with redirect_stdout(buf):
    r = req("POST", "/auth/register", json_body={"name": "Fam A", "email": FAM_A,
        "password": PW, "role": "family", "consent": True}, expect=201)
fam_a = r.json()["access_token"]
check("family A registered+token", bool(fam_a))

r = req("POST", "/auth/register", json_body={"name": "Fam B", "email": FAM_B,
    "password": PW, "role": "family", "consent": True}, expect=201)
fam_b = r.json()["access_token"]

# volunteer register (OTP printed) -> capture
buf = io.StringIO()
with redirect_stdout(buf):
    r = req("POST", "/auth/register", json_body={"name": "Vol One", "email": VOL,
        "password": PW, "role": "volunteer", "consent": True}, expect=201)
vol_tok = r.json()["access_token"]
otp_line = [l for l in buf.getvalue().splitlines() if "OTP" in l]
vol_otp = otp_line[-1].split(":")[-1].strip() if otp_line else None
check("volunteer OTP captured", bool(vol_otp), vol_otp)

# volunteer login blocked until authorised
check("unauthorised volunteer login -> 403",
      req("POST", "/auth/login", json_body={"email": VOL, "password": PW}).status_code == 403)

# OTP verify
r = req("POST", "/auth/verify-otp", json_body={"email": VOL, "otp": vol_otp or "000000"})
check("OTP verify", r.status_code == 200 and r.json().get("status") == "verified")

# wrong OTP -> 400
req("POST", "/auth/request-otp", json_body={"email": VOL})
req("POST", "/auth/verify-otp", json_body={"email": VOL, "otp": "999999"}, expect=400)

# refresh rotation
r = req("POST", "/auth/refresh", json_body={"refresh_token": r.json().get("refresh_token", "")})
# (previous json was verify-otp; do proper refresh below)

# admin login
admin = login(ADMIN, PW)
check("admin login", bool(admin))

# approve volunteer
s, users = req("GET", "/admin/users", token=admin, params={"q": VOL}).status_code, None
users = req("GET", "/admin/users", token=admin, params={"q": VOL}).json()
vol_id = next(u["id"] for u in users if u["email"] == VOL)
req("PATCH", f"/admin/users/{vol_id}/status", token=admin, params={"status": "Active"}, expect=200)
vol = login(VOL, PW)
check("volunteer login after approval", bool(vol))

# forgot/reset password flow (family B)
req("POST", "/auth/forgot-password", json_body={"email": FAM_B}, expect=200)
# reset needs OTP — skip actual reset (OTP console); verify enumeration safety already covered by 200-always

# ============ 2. RBAC / SECURITY ============
req("GET", "/family/profile", expect=401)                                   # no token
req("GET", "/admin/dashboard", token=fam_a, expect=403)                    # family->admin
req("GET", "/family/missing-persons", token=vol, expect=403)               # volunteer->family
req("GET", "/volunteer/found-reports", token=fam_a, expect=403)            # family->volunteer
req("GET", "/admin/users", token=vol, expect=403)                          # volunteer->admin

# tampered JWT
bad = fam_a[:-2] + "xx"
req("GET", "/family/profile", token=bad, expect=401)
# refresh token used as access token
rf = req("POST", "/auth/login", json_body={"email": FAM_A, "password": PW}).json()
req("GET", "/family/profile", token=rf["refresh_token"], expect=401)
# refresh rotation: old refresh must fail after use
r1 = req("POST", "/auth/refresh", json_body={"refresh_token": rf["refresh_token"]})
check("refresh rotation issues new pair", r1.status_code == 200)
req("POST", "/auth/refresh", json_body={"refresh_token": rf["refresh_token"]}, expect=401)
# logout revokes
r2 = req("POST", "/auth/login", json_body={"email": FAM_A, "password": PW}).json()
req("POST", "/auth/logout", token=fam_a, json_body={"refresh_token": r2["refresh_token"]}, expect=200)
req("POST", "/auth/refresh", json_body={"refresh_token": r2["refresh_token"]}, expect=401)

# ============ 3. FAMILY: register person + photo ============
# pick two images of person 0 (same identity) -> compute embeddings later via upload
r = req("POST", "/family/missing-persons", token=fam_a, json_body={
    "full_name": "Missing Person One", "age": 30, "gender": "Female",
    "last_seen_location": "Central Park", "missing_date": "2026-12-01",
    "description": "Wearing blue jacket", "contact_info": "famA contact"}, expect=201)
person = r.json()
pid = person["id"]

# photo upload with fake image -> 400
req("POST", f"/family/missing-persons/{pid}/photo", token=fam_a,
    files={"photo": ("fake.jpg", b"not an image", "image/jpeg")}, expect=400)

# real face photo
r = upload_photo(f"/family/missing-persons/{pid}/photo", fam_a, FACES[(0, 0)])
check("person photo uploaded", r.status_code == 200)

# embedding generated?
db = SessionLocal()
from app.models import FaceEmbedding
emb_count = db.query(FaceEmbedding).filter(FaceEmbedding.missing_person_id == pid).count()
db.close()
check("embedding row created", emb_count >= 1, emb_count)

# photo access control
req("GET", f"/family/missing-persons/{pid}/photo", token=fam_b, expect=404)  # other family
req("GET", f"/family/missing-persons/{pid}/photo", expect=401)              # no auth
r = req("GET", f"/family/missing-persons/{pid}/photo", token=fam_a)
check("own photo served", r.status_code == 200 and "image" in r.headers.get("content-type", ""))

# ============ 4. VOLUNTEER: found report + auto-match ============
r = req("POST", "/volunteer/found-reports", token=vol, json_body={
    "found_location": "Central Park", "found_date": "2026-12-10",
    "description": "Person matching description"}, expect=201)
report = r.json(); rid = report["id"]

r = upload_photo(f"/volunteer/found-reports/{rid}/photo", vol, FACES[(0, 1)])
check("report photo uploaded", r.status_code == 200)

# wait for embedding+matching (synchronous in endpoint)
s, matches = req("GET", "/matching/results", token=vol).status_code, None
vmatches = req("GET", "/matching/results", token=vol).json()
check("volunteer sees own matches", any(m["found_report_id"] == rid for m in vmatches), len(vmatches))
my = [m for m in vmatches if m["found_report_id"] == rid]
check("match status Pending Verification", my and my[0]["status"] == "Pending Verification", my[0]["status"] if my else None)
check("similarity is real score", my and 0 < my[0]["similarity"] <= 1.0, my[0]["similarity"] if my else None)
check("volunteer name restricted", my and my[0]["missing_person_name"] == "Restricted", my[0]["missing_person_name"] if my else None)
check("no embedding field leaked", my and not any("embed" in k for k in my[0]))

# family sees full name
fmatches = req("GET", "/matching/results", token=fam_a).json()
fmy = [m for m in fmatches if m["found_report_id"] == rid]
check("family sees candidate name", fmy and fmy[0]["missing_person_name"] == "Missing Person One")
match_id = fmy[0]["id"] if fmy else None

# family B sees nothing of family A
fb_matches = req("GET", "/matching/results", token=fam_b).json()
check("family B isolated", all(m["found_report_id"] != rid for m in fb_matches))

# ============ 5. VERIFICATION ============
# released-info before approval -> 403
req("GET", f"/verification/{match_id}/released-info", token=vol, expect=403)

# approve
r = req("POST", f"/verification/{match_id}/approve", token=fam_a)
check("family approve", r.status_code == 200)

# released-info after approval -> 200 with permitted fields only
r = req("GET", f"/verification/{match_id}/released-info", token=vol)
check("released-info post-approval", r.status_code == 200)
if r.status_code == 200:
    keys = set(r.json().keys())
    check("released-info minimal fields", keys <= {"match_id","candidate_name","contact_info","last_seen_location","missing_date","approved_at"}, keys)

# family B cannot approve family A's match
# create second match for reject test first
r = req("POST", "/volunteer/found-reports", token=vol, json_body={
    "found_location": "Park", "found_date": "2026-12-11", "description": "second"}, expect=201)
rid2 = r.json()["id"]
upload_photo(f"/volunteer/found-reports/{rid2}/photo", vol, FACES[(0, 2)])
# pick family A's own match for this report (other candidates may belong to other families)
fm2 = [m for m in req("GET", "/matching/results", token=fam_a).json() if m["found_report_id"] == rid2]
match2 = fm2[0]["id"] if fm2 else None
check("second match created", bool(match2))

# family B tries to approve -> should fail (match belongs to family A's person)
if match2:
    check("cross-family approve blocked",
          req("POST", f"/verification/{match2}/approve", token=fam_b).status_code in (403, 404))
    # family A rejects with reason
    r = req("POST", f"/verification/{match2}/reject", token=fam_a,
            json_body={"reason": "Different Facial Appearance", "comments": "not the same person"})
    check("family reject", r.status_code == 200)

# ============ 6. NO-MATCH path ============
r = req("POST", "/volunteer/found-reports", token=vol, json_body={
    "found_location": "Elsewhere", "found_date": "2026-12-12", "description": "different person"}, expect=201)
rid3 = r.json()["id"]
# try person-1 images until MTCNN finds a face (some Olivetti shots fail detection)
for j in range(4):
    upload_photo(f"/volunteer/found-reports/{rid3}/photo", vol, FACES[(1, j)])
    rep3 = [x for x in req("GET", "/volunteer/found-reports", token=vol).json() if x["id"] == rid3][0]
    if rep3["status"] != "Processing":
        break
check("different face -> No Match", rep3["status"] == "No Match", rep3["status"])

# ============ 7. NOTIFICATIONS ============
fam_notifs = req("GET", "/notifications", token=fam_a).json()
check("family notified of match", any("match" in n["title"].lower() or "match" in n["type"].lower() for n in fam_notifs),
      [n["title"] for n in fam_notifs][:3])
vol_notifs = req("GET", "/notifications", token=vol).json()
check("volunteer notified of decision", any("approv" in n["title"].lower() or "reject" in n["title"].lower() for n in vol_notifs),
      [n["title"] for n in vol_notifs][:4])

# ============ 8. FALSE MATCH ANALYTICS ============
r = req("GET", "/false-matches/analytics", token=admin)
check("false-match analytics", r.status_code == 200)
if r.status_code == 200:
    a = r.json()
    check("analytics has distributions", "rejection_reason_distribution" in a and "similarity_distribution" in a)

fm = req("GET", "/false-matches", token=admin).json()
check("false-match history has rejection", any(x.get("rejection_reason") for x in fm), len(fm))

# ground truth label
if match2:
    req("POST", f"/false-matches/{match2}/ground-truth", token=admin, json_body={"label": "impostor"}, expect=200)

# ============ 9. ADMIN ============
for ep, name in [("/admin/dashboard", "dashboard"), ("/admin/analytics", "analytics"),
                 ("/admin/activity-logs", "activity-logs"), ("/admin/notifications", "admin-notifs"),
                 ("/admin/system-settings", "system-settings"), ("/admin/missing-persons", "persons"),
                 ("/admin/found-reports", "reports"), ("/admin/matches", "matches")]:
    check(f"admin {name}", req("GET", ep, token=admin).status_code == 200)

# CSV export
r = req("GET", "/admin/export/users", token=admin)
check("CSV export users", r.status_code == 200 and "text/csv" in r.headers.get("content-type", ""))

# filters
req("GET", "/admin/users", token=admin, params={"role": "volunteer", "status": "Active"}, expect=200)
req("GET", "/admin/matches", token=admin, params={"status": "Approved"}, expect=200)
req("GET", "/admin/matches", token=admin, params={"date_from": "2020-01-01", "date_to": "2030-01-01"}, expect=200)
req("GET", "/admin/matches", token=admin, params={"date_from": "bad-date"}, expect=400)

# broadcast notification
r = req("POST", "/admin/notifications/broadcast", token=admin,
        json_body={"audience": "families", "title": "P15 test", "message": "broadcast test"})
check("broadcast", r.status_code in (200, 201))

# retention purge
r = req("POST", "/admin/retention/purge", token=admin)
check("retention purge", r.status_code == 200 and "reports_purged" in r.json())

# delete user (family B, no history)
fb_users = req("GET", "/admin/users", token=admin, params={"q": FAM_B}).json()
if fb_users:
    r = req("DELETE", f"/admin/users/{fb_users[0]['id']}", token=admin)
    check("admin delete user", r.status_code == 200, r.text[:100])

# ============ 10. MISC ============
req("POST", "/contact", json_body={"name": "Test", "email": "t@t.com", "subject": "Hi", "message": "long enough message"}, expect=201)
req("POST", "/contact", json_body={"name": "T", "email": "bad", "subject": "Hi", "message": "x"}, expect=422)

# face detect endpoint
r = req("POST", "/face/detect", token=fam_a, files={"image": ("f.jpg", FACES[(0, 0)], "image/jpeg")})
check("face detect", r.status_code == 200 and r.json().get("faces_detected", 0) >= 1, r.json() if r.status_code==200 else r.text[:100])

# extract-embedding endpoint
r = req("POST", "/face/extract-embedding", token=fam_a, files={"image": ("f.jpg", FACES[(0, 3)], "image/jpeg")})
check("extract-embedding", r.status_code == 200 and r.json().get("status") == "ok" and r.json().get("embedding_dim") == 512,
      r.json() if r.status_code == 200 else r.text[:120])
if r.status_code == 200:
    check("raw vector not exposed", "embedding" not in r.json() or len(str(r.json().get("embedding"))) < 50)

# ============ 11. RATE LIMIT (run last) ============
codes = [req("POST", "/auth/login", json_body={"email": "nobody@x.com", "password": "wrongpass1"}).status_code for _ in range(12)]
check("rate limit triggers 429", 429 in codes, codes)

# ============ SUMMARY ============
passed = sum(1 for _, ok, _ in RESULTS if ok)
failed = [n for n, ok, _ in RESULTS if not ok]
print(f"\n===== {passed}/{len(RESULTS)} checks passed =====")
if failed:
    print("FAILURES:")
    for n in failed:
        print(" -", n)
    sys.exit(1)

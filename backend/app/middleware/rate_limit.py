"""Simple in-memory fixed-window rate limiter for sensitive endpoints.

Per-IP sliding window; intended for auth endpoints (login, OTP, password
reset) to blunt brute-force/OTP-guessing. Single-process deployment — for
multi-worker setups swap for a shared store (e.g. Redis).
"""
import time
from collections import defaultdict, deque

from starlette.middleware.base import BaseHTTPMiddleware
from starlette.requests import Request
from starlette.responses import JSONResponse

# path prefix -> (max requests, window seconds)
LIMITS = {
    "/api/auth/login": (10, 60),
    "/api/auth/register": (5, 60),
    "/api/auth/verify-otp": (10, 60),
    "/api/auth/request-otp": (5, 60),
    "/api/auth/forgot-password": (5, 60),
    "/api/auth/reset-password": (10, 60),
    "/api/contact": (5, 60),
}

_hits: dict[str, deque] = defaultdict(deque)


def _client_ip(request: Request) -> str:
    fwd = request.headers.get("x-forwarded-for")
    if fwd:
        return fwd.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


class RateLimitMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        limit = None
        for prefix, cfg in LIMITS.items():
            if request.url.path == prefix or request.url.path.startswith(prefix + "/"):
                limit = cfg
                break
        if limit is None or request.method == "OPTIONS":
            return await call_next(request)

        max_req, window = limit
        key = f"{_client_ip(request)}:{request.url.path}"
        now = time.monotonic()
        hits = _hits[key]
        while hits and now - hits[0] > window:
            hits.popleft()
        if len(hits) >= max_req:
            return JSONResponse(
                {"detail": "Too many requests — please wait and try again."},
                status_code=429,
                headers={"Retry-After": str(window)},
            )
        hits.append(now)
        return await call_next(request)

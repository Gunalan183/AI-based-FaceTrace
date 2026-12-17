from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api import api_router
from app.core.config import settings
from app.database.db import init_db
from app.middleware.rate_limit import RateLimitMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    init_db()
    yield


app = FastAPI(
    title=settings.app_name,
    version="0.2.0",
    description="Intelligent Missing Person Identification and False Match Analysis Using Deep Learning",
    lifespan=lifespan,
)

app.add_middleware(RateLimitMiddleware)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(api_router, prefix=settings.api_prefix)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request, exc):
    """Secure error responses: never leak internals to clients."""
    import logging

    logging.getLogger("facetrace").exception("Unhandled error on %s", request.url.path)
    from fastapi.responses import JSONResponse

    return JSONResponse({"detail": "Internal server error"}, status_code=500)


@app.get(f"{settings.api_prefix}/health")
async def health_check():
    return {"status": "ok", "app": settings.app_name, "env": settings.app_env}

"""
JobTick FastAPI Application
Main application entry point.
"""
import logging

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings
from app.core.rate_limit import limiter

logger = logging.getLogger(__name__)
from app.api.v1 import api_router
from app.db.base import engine, Base, SessionLocal
from app.models.job import Job, JobSource  # selective import needed for _backfill_ai_briefs

try:
    from apscheduler.schedulers.asyncio import AsyncIOScheduler
    _scheduler_available = True
except ImportError:
    _scheduler_available = False

# Import all models so Base.metadata registers them
import app.models.user  # noqa
import app.models.resume  # noqa
import app.models.outcome  # noqa
import app.models.feedback  # noqa
import app.models.ai_usage  # noqa
import app.models.job  # noqa
import app.models.application  # noqa
import app.models.score_audit  # noqa

# Create tables in development only; use Alembic migrations in production
if settings.ENVIRONMENT == "development":
    Base.metadata.create_all(bind=engine)

# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG,
)
app.state.limiter = limiter
app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)

# -- Security headers middleware --
class SecurityHeadersMiddleware(BaseHTTPMiddleware):
    async def dispatch(self, request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Frame-Options"] = "DENY"
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
        response.headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains"
        return response

app.add_middleware(SecurityHeadersMiddleware)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)

# -- Global exception handler (prevent stack trace leaks) --
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled error on %s %s", request.method, request.url.path)
    return JSONResponse(status_code=500, content={"detail": "Internal server error"})

# Include API router
app.include_router(api_router, prefix="/api/v1")


last_sync_time = None  # Tracks when the last sync completed
sync_interval_hours = 1  # How often the sync runs


async def _backfill_ai_briefs():
    """Startup task: generate AI briefs and descriptions for all jobs missing them."""
    from app.services.job_aggregator import generate_ai_brief, generate_ai_description
    from sqlalchemy import or_
    import asyncio
    try:
        # Get IDs of jobs needing backfill (quick query, release DB immediately)
        db = SessionLocal()
        job_ids = [j.id for j in db.query(Job.id).filter(
            Job.is_active == True,
            or_(Job.brief == None, Job.ai_description == None)
        ).all()]
        db.close()
        if not job_ids:
            return
        brief_count = 0
        desc_count = 0
        for job_id in job_ids:
            try:
                db = SessionLocal()
                job = db.query(Job).get(job_id)
                if not job:
                    db.close()
                    continue
                desc = job.description
                needs_brief = not job.brief
                needs_desc = not job.ai_description
                db.close()
                # Make AI calls outside of any DB session
                new_brief = await generate_ai_brief(desc) if needs_brief else None
                new_desc = await generate_ai_description(desc) if needs_desc else None
                # Quick DB write per job
                if new_brief or new_desc:
                    db = SessionLocal()
                    job = db.query(Job).get(job_id)
                    if job:
                        if new_brief:
                            job.brief = new_brief
                            brief_count += 1
                        if new_desc:
                            job.ai_description = new_desc
                            desc_count += 1
                        db.commit()
                    db.close()
                await asyncio.sleep(0.1)  # Yield to event loop
            except Exception:
                logger.warning("Backfill failed for job %s", job_id, exc_info=True)
        logger.info("Backfill complete: %d briefs, %d descriptions", brief_count, desc_count)
    except Exception:
        logger.exception("Backfill task failed")


async def _auto_sync_jobs():
    """Background task: sync jobs from Adzuna every hour."""
    global last_sync_time
    if not settings.ADZUNA_API_ID or not settings.ADZUNA_API_KEY:
        return
    db = SessionLocal()
    try:
        from app.services.job_aggregator import JobAggregatorService
        from datetime import datetime
        aggregator = JobAggregatorService(db)
        result = await aggregator.fetch_and_sync(location="Singapore", country="sg")
        last_sync_time = datetime.utcnow()
    except Exception:
        logger.exception("Auto job sync failed")
    finally:
        db.close()


scheduler = None  # Exposed for sync-status endpoint

if _scheduler_available:
    _scheduler = AsyncIOScheduler()
    scheduler = _scheduler

    @app.on_event("startup")
    async def start_scheduler():
        _scheduler.add_job(_auto_sync_jobs, "interval", hours=1, id="job_sync")
        _scheduler.start()

    @app.on_event("shutdown")
    async def stop_scheduler():
        _scheduler.shutdown(wait=False)


# Run backfill after a short delay so the server starts accepting requests first
@app.on_event("startup")
async def backfill_on_startup():
    import asyncio
    async def _delayed_backfill():
        await asyncio.sleep(5)
        await _backfill_ai_briefs()
    asyncio.create_task(_delayed_backfill())


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "message": f"Welcome to {settings.APP_NAME} API",
        "version": settings.APP_VERSION,
        "docs": "/docs",
    }


@app.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy"}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )

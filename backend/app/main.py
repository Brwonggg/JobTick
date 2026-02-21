"""
JobTailor FastAPI Application
Main application entry point.
"""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1 import api_router
from app.db.base import engine, Base, SessionLocal
from app.models.job import Job, JobSource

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

# Auto-create any missing tables on startup
Base.metadata.create_all(bind=engine)


def purge_bad_jobs():
    """Remove seed/mock jobs and Unknown Company jobs on every startup."""
    db = SessionLocal()
    try:
        from sqlalchemy import or_
        deleted = db.query(Job).filter(
            or_(
                Job.external_id.like("seed-%"),
                Job.company == "Unknown Company",
                Job.source == JobSource.DIRECT,
            )
        ).delete(synchronize_session=False)
        if deleted > 0:
            db.commit()
            print(f"Purged {deleted} seed/invalid jobs from database")
    except Exception as e:
        print(f"Error purging jobs: {e}")
        db.rollback()
    finally:
        db.close()


# Always clean up seed/mock and Unknown Company jobs on startup
purge_bad_jobs()


def fix_intern_job_types():
    """Ensure any job with 'intern' in the title is classified as internship."""
    db = SessionLocal()
    try:
        from app.models.job import JobType
        fixed = db.query(Job).filter(
            Job.title.ilike("%intern%"),
            Job.job_type != JobType.INTERNSHIP,
        ).update(
            {Job.job_type: JobType.INTERNSHIP},
            synchronize_session=False,
        )
        if fixed > 0:
            db.commit()
            print(f"Fixed {fixed} intern jobs to internship type")
    except Exception as e:
        print(f"Error fixing intern job types: {e}")
        db.rollback()
    finally:
        db.close()


fix_intern_job_types()


def ensure_ai_description_column():
    """Add ai_description column if it doesn't exist (SQLite migration)."""
    from sqlalchemy import inspect, text
    inspector = inspect(engine)
    columns = [col['name'] for col in inspector.get_columns('jobs')]
    if 'ai_description' not in columns:
        with engine.connect() as conn:
            conn.execute(text("ALTER TABLE jobs ADD COLUMN ai_description TEXT"))
            conn.commit()
        print("Added ai_description column to jobs table")


ensure_ai_description_column()

# Create FastAPI app
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    debug=settings.DEBUG,
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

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
                pass
        print(f"[Startup] Backfilled {brief_count} briefs, {desc_count} descriptions")
    except Exception as e:
        print(f"[Startup] Backfill error: {e}")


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
        print(f"[Scheduler] Job sync: fetched={result['fetched']}, added={result['added']}, updated={result['updated']}")
    except Exception as e:
        print(f"[Scheduler] Job sync error: {e}")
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
        print("[Scheduler] Job auto-sync started (every 1 hour)")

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

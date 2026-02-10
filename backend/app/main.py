"""
JobTailor FastAPI Application
Main application entry point.
"""
from datetime import datetime, timedelta
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.api.v1 import api_router
from app.db.base import engine, Base, SessionLocal
from app.models.job import Job, JobType, JobSource

# Import all models so Base.metadata registers them
import app.models.user  # noqa
import app.models.resume  # noqa
import app.models.outcome  # noqa
import app.models.feedback  # noqa

# Auto-create any missing tables on startup
Base.metadata.create_all(bind=engine)


def seed_sample_jobs():
    """Create sample jobs if no jobs exist in the database."""
    db = SessionLocal()
    try:
        existing = db.query(Job).count()
        if existing > 0:
            return

        now = datetime.utcnow()
        sample_jobs = [
            Job(
                external_id="seed-1",
                source=JobSource.DIRECT,
                title="Software Engineer",
                company="TechCorp",
                location="Singapore",
                description="Join our engineering team to build scalable web applications using modern technologies. You will work on both frontend and backend systems, collaborate with product managers, and contribute to architectural decisions.",
                brief="Build scalable web applications with modern tech stack",
                job_type=JobType.FULL_TIME,
                salary_range="$4,000-6,000/mo",
                skills=["Python", "React", "PostgreSQL", "AWS", "Docker"],
                applicants=45,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-2",
                source=JobSource.DIRECT,
                title="Marketing Intern",
                company="StartupHub",
                location="Singapore",
                description="Learn digital marketing in a fast-paced startup environment. You will assist with social media campaigns, content creation, and marketing analytics. Great opportunity for students looking to gain real-world experience.",
                brief="Learn digital marketing in a fast-paced startup",
                job_type=JobType.INTERNSHIP,
                salary_range="$1,000-1,500/mo",
                skills=["Social Media", "Content Writing", "Analytics", "Canva"],
                applicants=78,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-3",
                source=JobSource.DIRECT,
                title="Data Analyst",
                company="FinanceCo",
                location="Singapore",
                description="Analyze data to drive business decisions. You will work with large datasets, create visualizations, and present insights to stakeholders. Experience with SQL and Python preferred.",
                brief="Analyze data to drive strategic business decisions",
                job_type=JobType.FULL_TIME,
                salary_range="$3,500-5,000/mo",
                skills=["SQL", "Python", "Tableau", "Excel", "Statistics"],
                applicants=32,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-4",
                source=JobSource.DIRECT,
                title="UX Designer",
                company="DesignStudio",
                location="Remote",
                description="Create beautiful, user-centered designs for web and mobile applications. Collaborate with product teams to understand user needs and translate them into intuitive interfaces.",
                brief="Design intuitive user experiences for web and mobile",
                job_type=JobType.FULL_TIME,
                salary_range="$4,500-6,500/mo",
                skills=["Figma", "User Research", "Prototyping", "UI Design", "Wireframing"],
                applicants=56,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-5",
                source=JobSource.DIRECT,
                title="Finance Intern",
                company="CapitalGroup",
                location="Singapore",
                description="Join our finance team for a comprehensive internship experience. You'll assist with financial analysis, reporting, budgeting, and gain exposure to corporate finance operations.",
                brief="Comprehensive finance internship with hands-on experience",
                job_type=JobType.INTERNSHIP,
                salary_range="$1,200-1,800/mo",
                skills=["Excel", "Financial Analysis", "Accounting", "Data Analysis", "PowerPoint"],
                applicants=89,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-6",
                source=JobSource.DIRECT,
                title="Junior Developer",
                company="WebAgency",
                location="Singapore",
                description="Great opportunity for fresh graduates to learn web development. You will work on client projects using modern frameworks with mentorship from senior developers.",
                brief="Entry-level web development with senior mentorship",
                job_type=JobType.FULL_TIME,
                salary_range="$3,000-4,500/mo",
                skills=["JavaScript", "HTML", "CSS", "React", "Node.js"],
                applicants=67,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-7",
                source=JobSource.DIRECT,
                title="Content Writer",
                company="MediaCo",
                location="Remote",
                description="Create engaging content for various platforms including blogs, social media, and marketing materials. Must have excellent writing skills and ability to adapt tone for different audiences.",
                brief="Create engaging content for blogs and social media",
                job_type=JobType.CONTRACT,
                salary_range="$2,500-4,000/mo",
                skills=["Content Writing", "SEO", "Research", "Editing", "Social Media"],
                applicants=124,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
            Job(
                external_id="seed-8",
                source=JobSource.DIRECT,
                title="Sales Executive",
                company="SalesForce",
                location="Singapore",
                description="Drive revenue growth through B2B sales. You will identify leads, conduct presentations, and close deals. Competitive commission structure.",
                brief="Drive B2B sales with competitive commission structure",
                job_type=JobType.FULL_TIME,
                salary_range="$3,500-5,500/mo",
                skills=["Sales", "Negotiation", "CRM", "Presentation", "Communication"],
                applicants=41,
                posted_at=now,
                expires_at=now + timedelta(days=30),
                is_active=True,
            ),
        ]
        db.add_all(sample_jobs)
        db.commit()
        print(f"Seeded {len(sample_jobs)} sample jobs to database")
    except Exception as e:
        print(f"Error seeding sample jobs: {e}")
        db.rollback()
    finally:
        db.close()


# Seed sample jobs after tables are created
seed_sample_jobs()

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

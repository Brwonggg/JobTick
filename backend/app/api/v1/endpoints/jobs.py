"""
Job management endpoints.
"""
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.job import Job
from app.models.resume import Resume
from app.models.application import Application, ApplicationStatus
from app.models.user import User
from app.schemas.job import Job as JobSchema, JobSearch
from app.api.v1.endpoints.auth import get_current_user, get_current_user_optional
from app.services.job_aggregator import JobAggregatorService
from app.services.company_insights import generate_company_insights

router = APIRouter()


def extract_user_skills(user_id, db: Session) -> List[str]:
    """Extract skills from user's most recent resume."""
    resume = db.query(Resume).filter(
        Resume.user_id == user_id
    ).order_by(Resume.updated_at.desc()).first()

    if not resume or not resume.parsed_data:
        return []

    skills = []
    parsed = resume.parsed_data

    # Extract skills from various possible structures
    if isinstance(parsed.get("skills"), dict):
        for category, skill_list in parsed["skills"].items():
            if isinstance(skill_list, list):
                skills.extend(skill_list)
            elif isinstance(skill_list, str):
                skills.extend([s.strip() for s in skill_list.split(",")])
    elif isinstance(parsed.get("skills"), list):
        skills.extend(parsed["skills"])

    return skills


def calculate_match_score(job_skills: List[str], user_skills: List[str]) -> Optional[float]:
    """Calculate match score (0-100) based on skill overlap."""
    if not job_skills or not user_skills:
        return None

    job_skills_lower = {s.lower() for s in job_skills}
    user_skills_lower = {s.lower() for s in user_skills}

    if not job_skills_lower:
        return None

    matching = len(job_skills_lower & user_skills_lower)
    score = (matching / len(job_skills_lower)) * 100
    return round(score, 1)


def get_matching_skills(job_skills: List[str], user_skills: List[str]) -> List[str]:
    """Get list of job skills that match user's skills."""
    if not job_skills or not user_skills:
        return []
    user_skills_lower = {s.lower() for s in user_skills}
    return [s for s in job_skills if s.lower() in user_skills_lower]


def generate_brief(description: str, max_length: int = 120) -> str:
    """Generate a brief summary from description."""
    if not description:
        return ""
    # Take first sentence or max_length chars
    brief = description.split('.')[0]
    if len(brief) > max_length:
        brief = brief[:max_length-3] + "..."
    return brief


@router.get("/", response_model=List[JobSchema])
async def search_jobs(
    query: str = None,
    job_type: str = None,
    location: str = None,
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Search for jobs with optional match scoring for authenticated users."""
    jobs_query = db.query(Job).filter(Job.is_active == True)

    if query:
        jobs_query = jobs_query.filter(
            Job.title.ilike(f"%{query}%") | Job.description.ilike(f"%{query}%")
        )
    if job_type:
        jobs_query = jobs_query.filter(Job.job_type == job_type)
    if location:
        jobs_query = jobs_query.filter(Job.location.ilike(f"%{location}%"))

    jobs = jobs_query.order_by(Job.posted_at.desc()).offset(skip).limit(limit).all()

    # Get user skills if authenticated
    user_skills = []
    if current_user:
        user_skills = extract_user_skills(current_user.id, db)

    # Enrich jobs with computed fields
    enriched_jobs = []
    for job in jobs:
        job_dict = {
            "id": job.id,
            "external_id": job.external_id,
            "source": job.source,
            "title": job.title,
            "company": job.company,
            "location": job.location,
            "description": job.description,
            "requirements": job.requirements,
            "salary_range": job.salary_range,
            "job_type": job.job_type,
            "min_age": job.min_age,
            "posted_at": job.posted_at,
            "expires_at": job.expires_at,
            "is_active": job.is_active,
            "created_at": job.created_at,
            "updated_at": job.updated_at,
            "company_website": job.company_website,
            "recruiter_email": job.recruiter_email,
            "skills": job.skills or [],
            "apply_url": job.apply_url,
            "source_url": job.source_url,
            # Computed fields
            "brief": job.brief or generate_brief(job.description),
            "applicants": job.applicants or 0,
            "matching_skills": get_matching_skills(job.skills or [], user_skills),
            "match_score": calculate_match_score(job.skills or [], user_skills),
        }
        enriched_jobs.append(job_dict)

    return enriched_jobs


@router.get("/bookmarked", response_model=List[JobSchema])
async def get_bookmarked_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all bookmarked jobs for current user."""
    applications = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.status == ApplicationStatus.SAVED
    ).all()

    job_ids = [app.job_id for app in applications]
    if not job_ids:
        return []

    jobs = db.query(Job).filter(Job.id.in_(job_ids), Job.is_active == True).all()
    return jobs


@router.post("/{job_id}/bookmark", status_code=status.HTTP_201_CREATED)
async def bookmark_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Bookmark/save a job for later."""
    # Check if job exists
    job = db.query(Job).filter(Job.id == job_id, Job.is_active == True).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Check if already bookmarked
    existing = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.job_id == job_id,
        Application.status == ApplicationStatus.SAVED
    ).first()

    if existing:
        return {"message": "Job already bookmarked", "bookmarked": True}

    # Create bookmark
    application = Application(
        user_id=current_user.id,
        job_id=job_id,
        status=ApplicationStatus.SAVED
    )
    db.add(application)
    db.commit()
    return {"message": "Job bookmarked successfully", "bookmarked": True}


@router.delete("/{job_id}/bookmark")
async def unbookmark_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove bookmark from a job."""
    application = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.job_id == job_id,
        Application.status == ApplicationStatus.SAVED
    ).first()

    if not application:
        raise HTTPException(status_code=404, detail="Bookmark not found")

    db.delete(application)
    db.commit()
    return {"message": "Bookmark removed", "bookmarked": False}


@router.post("/sync")
async def sync_jobs(
    query: str = "software engineer",
    location: str = "Singapore",
    country: str = "sg",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Sync jobs from external APIs (Adzuna).
    Fetches jobs matching the query and saves to database.
    """
    aggregator = JobAggregatorService(db)
    result = await aggregator.fetch_and_sync(
        queries=[query],
        location=location,
        country=country
    )
    return {
        "message": "Job sync completed",
        "fetched": result["fetched"],
        "added": result["added"],
        "updated": result["updated"],
        "expired": result["expired"]
    }


@router.get("/{job_id}", response_model=JobSchema)
async def get_job(job_id: str, db: Session = Depends(get_db)):
    """Get a specific job."""
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    return job


@router.get("/{job_id}/match")
async def get_job_match(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get match score for a job based on user's resume skills."""
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    user_skills = extract_user_skills(current_user.id, db)
    match_score = calculate_match_score(job.skills or [], user_skills)

    return {
        "job_id": str(job.id),
        "match_score": match_score,
        "job_skills": job.skills or [],
        "user_skills": user_skills,
        "matching_skills": [
            s for s in (job.skills or [])
            if s.lower() in {u.lower() for u in user_skills}
        ] if user_skills else []
    }


@router.get("/{job_id}/insights")
async def get_job_insights(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get AI-generated insights about the company and role."""
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    insights = await generate_company_insights(job)
    return insights

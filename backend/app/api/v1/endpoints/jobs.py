"""
Job management endpoints.
"""
from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.job import Job
from app.schemas.job import Job as JobSchema, JobSearch

router = APIRouter()


@router.get("/", response_model=List[JobSchema])
async def search_jobs(
    query: str = None,
    job_type: str = None,
    location: str = None,
    skip: int = 0,
    limit: int = 20,
    db: Session = Depends(get_db)
):
    """Search for jobs."""
    jobs_query = db.query(Job).filter(Job.is_active == True)

    if query:
        jobs_query = jobs_query.filter(
            Job.title.ilike(f"%{query}%") | Job.description.ilike(f"%{query}%")
        )
    if job_type:
        jobs_query = jobs_query.filter(Job.job_type == job_type)
    if location:
        jobs_query = jobs_query.filter(Job.location.ilike(f"%{location}%"))

    jobs = jobs_query.offset(skip).limit(limit).all()
    return jobs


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

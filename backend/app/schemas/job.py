"""
Job Pydantic schemas for API validation.
"""
from datetime import datetime
from typing import Optional, List
from uuid import UUID
from pydantic import BaseModel

from app.models.job import JobType, JobSource


class JobBase(BaseModel):
    """Base job schema."""
    title: str
    company: str
    location: Optional[str] = None
    description: str
    requirements: Optional[str] = None
    salary_range: Optional[str] = None
    job_type: JobType
    min_age: int = 0


class JobCreate(JobBase):
    """Schema for creating a job."""
    external_id: Optional[str] = None
    source: JobSource = JobSource.DIRECT
    posted_at: datetime


class JobUpdate(BaseModel):
    """Schema for updating a job."""
    title: Optional[str] = None
    description: Optional[str] = None
    requirements: Optional[str] = None
    salary_range: Optional[str] = None
    is_active: Optional[bool] = None


class JobInDB(JobBase):
    """Schema for job in database."""
    id: UUID
    external_id: Optional[str]
    source: JobSource
    posted_at: datetime
    expires_at: Optional[datetime]
    is_active: bool
    created_at: datetime
    updated_at: datetime
    # New detail fields
    company_website: Optional[str] = None
    recruiter_email: Optional[str] = None
    skills: Optional[List[str]] = []
    apply_url: Optional[str] = None
    source_url: Optional[str] = None

    class Config:
        from_attributes = True


class Job(JobInDB):
    """Schema for job response."""
    match_score: Optional[float] = None  # Calculated at runtime
    matching_skills: Optional[List[str]] = []  # Skills matching user's resume
    brief: Optional[str] = None  # Short summary for card display
    ai_description: Optional[str] = None  # AI-processed detailed description
    applicants: Optional[int] = 0  # Number of applicants


class JobSearch(BaseModel):
    """Schema for job search request."""
    query: Optional[str] = None
    location: Optional[str] = None
    job_type: Optional[JobType] = None
    min_salary: Optional[int] = None
    max_salary: Optional[int] = None
    skip: int = 0
    limit: int = 20

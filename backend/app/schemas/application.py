"""
Application Pydantic schemas for API validation.
"""
from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel

from app.models.application import ApplicationStatus


class ApplicationBase(BaseModel):
    """Base application schema."""
    job_id: UUID


class ApplicationCreate(ApplicationBase):
    """Schema for creating an application."""
    tailored_resume_id: Optional[UUID] = None
    notes: Optional[str] = None


class ApplicationUpdate(BaseModel):
    """Schema for updating an application."""
    status: Optional[ApplicationStatus] = None
    notes: Optional[str] = None
    follow_up_date: Optional[datetime] = None


class ApplicationInDB(ApplicationBase):
    """Schema for application in database."""
    id: UUID
    user_id: UUID
    tailored_resume_id: Optional[UUID]
    status: ApplicationStatus
    applied_at: Optional[datetime]
    notes: Optional[str]
    follow_up_date: Optional[datetime]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class Application(ApplicationInDB):
    """Schema for application response."""
    pass

"""
Resume Pydantic schemas for API validation.
"""
from datetime import datetime
from typing import Optional, Dict, Any
from uuid import UUID
from pydantic import BaseModel


class ResumeBase(BaseModel):
    """Base resume schema."""
    title: str
    is_master: bool = False


class ResumeCreate(ResumeBase):
    """Schema for creating a resume."""
    pass


class ResumeUpdate(BaseModel):
    """Schema for updating a resume."""
    title: Optional[str] = None
    parsed_data: Optional[Dict[str, Any]] = None


class ResumeInDB(ResumeBase):
    """Schema for resume in database."""
    id: UUID
    user_id: UUID
    raw_file_url: Optional[str]
    parsed_data: Dict[str, Any]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class Resume(ResumeInDB):
    """Schema for resume response."""
    pass


class ResumeUpload(BaseModel):
    """Schema for resume upload response."""
    resume_id: UUID
    title: str
    parsed_data: Dict[str, Any]


class TailoringRequest(BaseModel):
    """Schema for resume tailoring request."""
    resume_id: UUID
    job_id: UUID
    tailoring_level: str  # "keyword", "full_rewrite", "coaching"
    save_version: bool = False

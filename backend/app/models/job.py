"""
Job database model.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Integer, Boolean, Text, Enum, JSON, UniqueConstraint
from sqlalchemy.orm import relationship
import enum

from app.db.base import Base
from app.db.types import GUID


class JobType(str, enum.Enum):
    """Job type enum."""
    PART_TIME = "part-time"
    INTERNSHIP = "internship"
    FULL_TIME = "full-time"
    CONTRACT = "contract"
    FREELANCE = "freelance"


class JobSource(str, enum.Enum):
    """Job source enum."""
    ADZUNA = "adzuna"
    INDEED = "indeed"
    LINKEDIN = "linkedin"
    JOBSTREET = "jobstreet"
    MYCAREERSFUTURE = "mycareersfuture"
    GLASSDOOR = "glassdoor"
    DIRECT = "direct"
    OTHER = "other"


class Job(Base):
    """Job model."""
    __tablename__ = "jobs"
    __table_args__ = (
        UniqueConstraint('external_id', 'source', name='unique_job_source'),
    )

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    external_id = Column(String, index=True)  # ID from source platform
    source = Column(Enum(JobSource), nullable=False)
    title = Column(String, nullable=False, index=True)
    company = Column(String, nullable=False, index=True)
    location = Column(String)
    description = Column(Text, nullable=False)
    requirements = Column(Text)
    salary_range = Column(String)
    job_type = Column(Enum(JobType), nullable=False, index=True)
    min_age = Column(Integer, default=0)  # Minimum age requirement
    posted_at = Column(DateTime, nullable=False)
    expires_at = Column(DateTime)
    is_active = Column(Boolean, default=True, nullable=False, index=True)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # New fields for job details
    company_website = Column(String)
    recruiter_email = Column(String)
    skills = Column(JSON, default=list)
    apply_url = Column(String)
    source_url = Column(String)
    brief = Column(String)  # Short summary for card display
    ai_description = Column(Text)  # AI-processed detailed description for modal view
    applicants = Column(Integer, default=0)  # Number of applicants for competition visibility

    # Relationships
    applications = relationship("Application", back_populates="job")

    def __repr__(self):
        return f"<Job {self.title} at {self.company}>"

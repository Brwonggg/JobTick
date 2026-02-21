"""
Application database model.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text, Enum
from sqlalchemy.orm import relationship
import enum

from app.db.base import Base
from app.db.types import GUID


class ApplicationStatus(str, enum.Enum):
    """Application status enum."""
    SAVED = "saved"
    NOT_STARTED = "not_started"
    APPLIED = "applied"
    INTERVIEW_SCHEDULED = "interview_scheduled"
    INTERVIEWED = "interviewed"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    NO_REPLY = "no_reply"


class Application(Base):
    """Application model."""
    __tablename__ = "applications"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    job_id = Column(GUID(), ForeignKey("jobs.id"), nullable=False)
    tailored_resume_id = Column(GUID(), ForeignKey("resumes.id"))
    status = Column(
        Enum(ApplicationStatus),
        default=ApplicationStatus.NOT_STARTED,
        nullable=False,
        index=True
    )
    applied_at = Column(DateTime)
    notes = Column(Text)
    follow_up_date = Column(DateTime)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="applications")
    job = relationship("Job", back_populates="applications")
    tailored_resume = relationship("Resume", back_populates="applications")

    def __repr__(self):
        return f"<Application {self.user_id} -> {self.job_id} ({self.status})>"

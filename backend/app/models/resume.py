"""
Resume database model.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Boolean, DateTime, JSON, ForeignKey
from sqlalchemy.orm import relationship

from app.db.base import Base
from app.db.types import GUID


class Resume(Base):
    """Resume model."""
    __tablename__ = "resumes"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    is_master = Column(Boolean, default=False, nullable=False)
    title = Column(String, nullable=False)
    raw_file_url = Column(String)  # Path to uploaded file
    parsed_data = Column(JSON, default=dict)  # Structured resume data
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    user = relationship("User", back_populates="resumes")
    applications = relationship("Application", back_populates="tailored_resume")

    def __repr__(self):
        return f"<Resume {self.title} (Master: {self.is_master})>"

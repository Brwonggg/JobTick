"""
Outcome tracking database model - tracks application results for learning.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey, Text

from app.db.base import Base
from app.db.types import GUID


class OutcomeTracking(Base):
    """Tracks application outcomes for continuous learning."""
    __tablename__ = "outcome_tracking"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    application_id = Column(GUID(), ForeignKey("applications.id"), nullable=False)
    user_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    resume_version_id = Column(GUID(), ForeignKey("resumes.id"))
    outcome = Column(String, nullable=False)  # "callback", "interview", "rejection", "no_response", "offer"
    score_at_submission = Column(Integer)  # combined score when resume was submitted
    days_since_applied = Column(Integer)
    reported_at = Column(DateTime, default=datetime.utcnow)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<OutcomeTracking {self.application_id} -> {self.outcome}>"

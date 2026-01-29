"""
Resume feedback database model - tracks user responses to AI suggestions.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey, Text

from app.db.base import Base
from app.db.types import GUID


class ResumeFeedback(Base):
    """Tracks user feedback on AI-generated resume suggestions."""
    __tablename__ = "resume_feedback"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    resume_id = Column(GUID(), ForeignKey("resumes.id"), nullable=False)
    suggestion_section = Column(String, nullable=False)  # which section was suggested
    suggestion_text = Column(Text, nullable=False)  # the suggestion content
    original_text = Column(Text)  # what was there before
    action = Column(String, nullable=False)  # "accepted", "rejected", "modified"
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<ResumeFeedback {self.resume_id} [{self.action}] {self.suggestion_section}>"

"""
Score audit log model - records scoring events with demographic proxy features
for bias analysis.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, Integer, DateTime, ForeignKey

from app.db.base import Base
from app.db.types import GUID


class ScoreAuditLog(Base):
    """Logs each scoring event with demographic proxy features for bias analysis."""
    __tablename__ = "score_audit_log"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    resume_id = Column(GUID(), ForeignKey("resumes.id"), nullable=True)
    combined_score = Column(Integer, nullable=False)
    ats_score = Column(Integer, nullable=False)
    readability_score = Column(Integer, nullable=False)
    university_tier = Column(String)  # "top_tier", "mid_tier", "other", "unknown"
    graduation_decade = Column(String)  # "2020s", "2010s", etc.
    region = Column(String)  # "singapore", "north_america", "europe", "asia", "other"
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

    def __repr__(self):
        return f"<ScoreAuditLog {self.combined_score} uni={self.university_tier} region={self.region}>"

"""
AI usage log model - tracks daily AI API usage per user for quota enforcement.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, ForeignKey

from app.db.base import Base
from app.db.types import GUID


class AIUsageLog(Base):
    """Logs each AI API call per user for daily quota enforcement."""
    __tablename__ = "ai_usage_log"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    user_id = Column(GUID(), ForeignKey("users.id"), nullable=False)
    action = Column(String, nullable=False)  # "tailor", "score", "editor", "insights"
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)

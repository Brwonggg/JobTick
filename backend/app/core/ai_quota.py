"""
Daily AI usage quota enforcement for free-tier users.
"""
import uuid
from datetime import datetime
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.models.ai_usage import AIUsageLog
from app.models.user import User


def check_daily_ai_quota(db: Session, user: User, action: str, limit: int):
    """Check if a free-tier user has exceeded their daily quota for an AI action.

    Raises HTTP 429 if the limit is reached. No-op for premium users.
    """
    if user.subscription_tier != "free":
        return

    today_start = datetime.utcnow().replace(hour=0, minute=0, second=0, microsecond=0)
    count = db.query(AIUsageLog).filter(
        AIUsageLog.user_id == user.id,
        AIUsageLog.action == action,
        AIUsageLog.created_at >= today_start,
    ).count()

    if count >= limit:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail=f"Free tier daily limit reached ({limit} {action} requests/day). Upgrade to Pro for unlimited access."
        )


def log_ai_usage(db: Session, user: User, action: str):
    """Log a successful AI API usage event."""
    log_entry = AIUsageLog(
        id=uuid.uuid4(),
        user_id=user.id,
        action=action,
    )
    db.add(log_entry)
    db.commit()

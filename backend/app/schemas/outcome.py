"""
Outcome and feedback Pydantic schemas.
"""
from datetime import datetime
from typing import Optional
from uuid import UUID
from pydantic import BaseModel


# --- Outcome Tracking ---

class OutcomeCreate(BaseModel):
    """Schema for recording an application outcome."""
    application_id: UUID
    outcome: str  # "callback", "interview", "rejection", "no_response", "offer"
    resume_version_id: Optional[UUID] = None
    score_at_submission: Optional[int] = None


class OutcomeResponse(BaseModel):
    """Schema for outcome response."""
    id: UUID
    application_id: UUID
    user_id: UUID
    resume_version_id: Optional[UUID]
    outcome: str
    score_at_submission: Optional[int]
    days_since_applied: Optional[int]
    reported_at: datetime
    created_at: datetime

    class Config:
        from_attributes = True


# --- Resume Feedback ---

class FeedbackCreate(BaseModel):
    """Schema for recording feedback on a suggestion."""
    resume_id: UUID
    suggestion_section: str
    suggestion_text: str
    original_text: Optional[str] = None
    action: str  # "accepted", "rejected", "modified"


class FeedbackResponse(BaseModel):
    """Schema for feedback response."""
    id: UUID
    user_id: UUID
    resume_id: UUID
    suggestion_section: str
    suggestion_text: str
    original_text: Optional[str]
    action: str
    created_at: datetime

    class Config:
        from_attributes = True


# --- Stats ---

class OutcomeStats(BaseModel):
    """Summary statistics for outcomes."""
    total_outcomes: int
    callback_rate: float
    avg_score_callbacks: Optional[float]
    avg_score_rejections: Optional[float]
    outcomes_breakdown: dict

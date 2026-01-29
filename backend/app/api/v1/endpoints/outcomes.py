"""
Outcome tracking and feedback endpoints.
"""
from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import func

from app.db.base import get_db
from app.models.user import User
from app.models.outcome import OutcomeTracking
from app.models.feedback import ResumeFeedback
from app.models.application import Application
from app.schemas.outcome import (
    OutcomeCreate, OutcomeResponse,
    FeedbackCreate, FeedbackResponse,
    OutcomeStats,
)
from app.api.v1.endpoints.auth import get_current_user
from app.services.training_data import get_training_data_stats

router = APIRouter()


@router.post("/", response_model=OutcomeResponse, status_code=status.HTTP_201_CREATED)
async def record_outcome(
    request: OutcomeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Record an outcome for an application."""
    # Verify application belongs to user
    application = db.query(Application).filter(
        Application.id == request.application_id,
        Application.user_id == current_user.id
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    # Calculate days since applied
    days = None
    if application.applied_at:
        days = (datetime.utcnow() - application.applied_at).days

    outcome = OutcomeTracking(
        application_id=request.application_id,
        user_id=current_user.id,
        resume_version_id=request.resume_version_id,
        outcome=request.outcome,
        score_at_submission=request.score_at_submission,
        days_since_applied=days,
    )

    db.add(outcome)
    db.commit()
    db.refresh(outcome)
    return outcome


@router.get("/", response_model=List[OutcomeResponse])
async def list_outcomes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all outcomes for the current user."""
    outcomes = db.query(OutcomeTracking).filter(
        OutcomeTracking.user_id == current_user.id
    ).order_by(OutcomeTracking.created_at.desc()).all()
    return outcomes


@router.post("/feedback", response_model=FeedbackResponse, status_code=status.HTTP_201_CREATED)
async def record_feedback(
    request: FeedbackCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Record user feedback on a resume suggestion (accepted/rejected/modified)."""
    feedback = ResumeFeedback(
        user_id=current_user.id,
        resume_id=request.resume_id,
        suggestion_section=request.suggestion_section,
        suggestion_text=request.suggestion_text,
        original_text=request.original_text,
        action=request.action,
    )

    db.add(feedback)
    db.commit()
    db.refresh(feedback)
    return feedback


@router.get("/feedback", response_model=List[FeedbackResponse])
async def list_feedback(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all feedback for the current user."""
    feedback = db.query(ResumeFeedback).filter(
        ResumeFeedback.user_id == current_user.id
    ).order_by(ResumeFeedback.created_at.desc()).all()
    return feedback


@router.get("/stats")
async def get_outcome_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get outcome statistics: callback rate, avg scores by outcome type."""
    outcomes = db.query(OutcomeTracking).filter(
        OutcomeTracking.user_id == current_user.id
    ).all()

    if not outcomes:
        return {
            "total_outcomes": 0,
            "callback_rate": 0.0,
            "avg_score_callbacks": None,
            "avg_score_rejections": None,
            "outcomes_breakdown": {},
        }

    total = len(outcomes)

    # Count by outcome type
    breakdown = {}
    for o in outcomes:
        breakdown[o.outcome] = breakdown.get(o.outcome, 0) + 1

    # Callback rate (callback + interview + offer vs total)
    positive = sum(
        breakdown.get(k, 0)
        for k in ["callback", "interview", "offer"]
    )
    callback_rate = round(positive / total, 3) if total > 0 else 0.0

    # Avg score for positive vs negative outcomes
    positive_scores = [
        o.score_at_submission for o in outcomes
        if o.outcome in ("callback", "interview", "offer") and o.score_at_submission is not None
    ]
    negative_scores = [
        o.score_at_submission for o in outcomes
        if o.outcome in ("rejection", "no_response") and o.score_at_submission is not None
    ]

    avg_pos = round(sum(positive_scores) / len(positive_scores), 1) if positive_scores else None
    avg_neg = round(sum(negative_scores) / len(negative_scores), 1) if negative_scores else None

    return {
        "total_outcomes": total,
        "callback_rate": callback_rate,
        "avg_score_callbacks": avg_pos,
        "avg_score_rejections": avg_neg,
        "outcomes_breakdown": breakdown,
    }


@router.get("/training-export")
async def get_training_export_stats(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get training data stats. Shows how much data is available for fine-tuning."""
    stats = get_training_data_stats(db)
    return stats

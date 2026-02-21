"""
Application management endpoints.
"""
from typing import List
from datetime import datetime, timedelta
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.user import User
from app.models.application import Application, ApplicationStatus
from app.models.outcome import OutcomeTracking
from app.schemas.application import (
    Application as ApplicationSchema,
    ApplicationCreate,
    ApplicationUpdate
)
from app.api.v1.endpoints.auth import get_current_user

router = APIRouter()


@router.get("/", response_model=List[ApplicationSchema])
async def list_applications(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List applied applications for current user (excludes bookmarks)."""
    applications = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.status != ApplicationStatus.SAVED
    ).all()
    return applications


@router.post("/", response_model=ApplicationSchema, status_code=status.HTTP_201_CREATED)
async def create_application(
    application_data: ApplicationCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new application."""
    application = Application(
        user_id=current_user.id,
        job_id=application_data.job_id,
        tailored_resume_id=application_data.tailored_resume_id,
        notes=application_data.notes,
        status=ApplicationStatus.NOT_STARTED,
    )
    db.add(application)
    db.commit()
    db.refresh(application)
    return application


@router.get("/needs-followup", response_model=List[ApplicationSchema])
async def get_applications_needing_followup(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get applications that are 14+ days old with no outcome recorded."""
    cutoff = datetime.utcnow() - timedelta(days=14)

    # Get application IDs that already have outcomes
    outcome_app_ids = db.query(OutcomeTracking.application_id).filter(
        OutcomeTracking.user_id == current_user.id
    ).subquery()

    applications = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.status != ApplicationStatus.SAVED,
        Application.applied_at <= cutoff,
        Application.applied_at.isnot(None),
        ~Application.id.in_(outcome_app_ids)
    ).limit(3).all()

    return applications


@router.get("/{application_id}", response_model=ApplicationSchema)
async def get_application(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific application."""
    application = db.query(Application).filter(
        Application.id == application_id,
        Application.user_id == current_user.id
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    return application


@router.patch("/{application_id}", response_model=ApplicationSchema)
async def update_application(
    application_id: str,
    application_update: ApplicationUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update an application."""
    application = db.query(Application).filter(
        Application.id == application_id,
        Application.user_id == current_user.id
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    if application_update.status is not None:
        application.status = application_update.status
    if application_update.notes is not None:
        application.notes = application_update.notes
    if application_update.follow_up_date is not None:
        application.follow_up_date = application_update.follow_up_date

    db.commit()
    db.refresh(application)
    return application


@router.delete("/{application_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_application(
    application_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete an application."""
    application = db.query(Application).filter(
        Application.id == application_id,
        Application.user_id == current_user.id
    ).first()

    if not application:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Application not found"
        )

    db.delete(application)
    db.commit()
    return None

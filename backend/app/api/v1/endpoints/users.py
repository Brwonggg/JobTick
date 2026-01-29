"""
User management endpoints.
"""
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.user import User
from app.schemas.user import User as UserSchema, UserUpdate
from app.api.v1.endpoints.auth import get_current_user

router = APIRouter()


@router.get("/me", response_model=UserSchema)
async def get_current_user_profile(current_user: User = Depends(get_current_user)):
    """Get current user profile."""
    return current_user


@router.patch("/me", response_model=UserSchema)
async def update_current_user(
    user_update: UserUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update current user profile."""
    # Update user fields
    if user_update.email is not None:
        current_user.email = user_update.email
    if user_update.user_type is not None:
        current_user.user_type = user_update.user_type
    if user_update.preferences is not None:
        current_user.preferences = user_update.preferences

    db.commit()
    db.refresh(current_user)
    return current_user

"""
User Pydantic schemas for API validation.
"""
from datetime import datetime, date
from typing import Optional, Dict, Any
from uuid import UUID
from pydantic import BaseModel, EmailStr, Field

from app.models.user import UserType, SubscriptionTier


class UserBase(BaseModel):
    """Base user schema."""
    email: EmailStr
    date_of_birth: date
    user_type: UserType


class UserCreate(UserBase):
    """Schema for creating a user."""
    password: str = Field(..., min_length=8, max_length=72, description="Password must be 8-72 characters")


class UserUpdate(BaseModel):
    """Schema for updating a user."""
    email: Optional[EmailStr] = None
    user_type: Optional[UserType] = None
    preferences: Optional[Dict[str, Any]] = None


class UserInDB(UserBase):
    """Schema for user in database."""
    id: UUID
    subscription_tier: SubscriptionTier
    preferences: Dict[str, Any]
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True


class User(UserInDB):
    """Schema for user response."""
    pass


class Token(BaseModel):
    """Schema for authentication token."""
    access_token: str
    token_type: str = "bearer"


class TokenData(BaseModel):
    """Schema for token data."""
    user_id: Optional[UUID] = None

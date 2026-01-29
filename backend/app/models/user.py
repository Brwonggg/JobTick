"""
User database model.
"""
import uuid
from datetime import datetime
from sqlalchemy import Column, String, DateTime, Date, Enum, JSON
from sqlalchemy.orm import relationship
import enum

from app.db.base import Base
from app.db.types import GUID


class UserType(str, enum.Enum):
    """User type enum."""
    TEENAGER = "teenager"
    STUDENT = "student"
    GRADUATE = "graduate"


class SubscriptionTier(str, enum.Enum):
    """Subscription tier enum."""
    FREE = "free"
    PREMIUM = "premium"


class User(Base):
    """User model."""
    __tablename__ = "users"

    id = Column(GUID(), primary_key=True, default=uuid.uuid4)
    email = Column(String, unique=True, index=True, nullable=False)
    password_hash = Column(String, nullable=False)
    date_of_birth = Column(Date, nullable=False)
    user_type = Column(Enum(UserType), nullable=False)
    subscription_tier = Column(
        Enum(SubscriptionTier),
        default=SubscriptionTier.FREE,
        nullable=False
    )
    preferences = Column(JSON, default=dict)
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    resumes = relationship("Resume", back_populates="user", cascade="all, delete-orphan")
    applications = relationship("Application", back_populates="user", cascade="all, delete-orphan")

    def __repr__(self):
        return f"<User {self.email}>"

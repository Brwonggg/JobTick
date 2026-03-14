"""
Scoring Pydantic schemas for resume scoring API.
"""
from typing import Optional, Dict, Any
from uuid import UUID
from pydantic import BaseModel, Field


class ScoringRequest(BaseModel):
    """Request schema for scoring a resume against a job description."""
    resume_id: UUID
    job_description: str = Field(..., max_length=10000)
    weights: Optional[Dict[str, float]] = None


class ScoringResponse(BaseModel):
    """Response schema for resume scoring."""
    combined_score: int
    ats_score: int
    readability_score: int
    ats_details: Dict[str, Any]
    readability_details: Dict[str, Any]
    job_keywords: list
    weights: Dict[str, float]

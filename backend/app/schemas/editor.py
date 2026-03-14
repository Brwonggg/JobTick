"""
Editor Pydantic schemas for the resume editor API.
"""
from typing import Optional, List, Dict, Any
from uuid import UUID
from pydantic import BaseModel, Field


class EditorRequest(BaseModel):
    """Request schema for the resume editor."""
    resume_id: UUID
    job_description: str = Field(..., max_length=10000)
    mode: str = "suggestions"  # "suggestions" or "optimize"
    num_candidates: int = Field(3, ge=1, le=5)  # Only used in optimize mode


class SuggestionItem(BaseModel):
    """A single section suggestion."""
    section: str
    original: str
    suggested: str
    explanation: str
    impact: str


class EditorResponse(BaseModel):
    """Response schema for the editor in suggestions mode."""
    suggestions: List[SuggestionItem]
    score: Optional[Dict[str, Any]] = None


class OptimizeResponse(BaseModel):
    """Response schema for the editor in optimize mode."""
    optimized_resume: Dict[str, Any]
    strategy_used: str
    key_changes: List[str]
    score: Dict[str, Any]
    all_candidates: List[Dict[str, Any]]

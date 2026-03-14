"""
Resume management endpoints.
"""
import re
from typing import List
from pydantic import BaseModel
from fastapi import APIRouter, Depends, HTTPException, Request, status, UploadFile, File, Form
from app.core.rate_limit import limiter
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session

from app.db.base import get_db
from app.models.user import User
from app.models.resume import Resume
from app.models.outcome import OutcomeTracking
from app.models.feedback import ResumeFeedback
from app.schemas.resume import Resume as ResumeSchema, ResumeCreate, ResumeUpdate, TailoringRequest
from app.api.v1.endpoints.auth import get_current_user
from app.services.resume_parser import parse_resume_file
from app.services.resume_tailoring import tailor_resume
from app.services.resume_export import export_resume
from app.services.resume_scoring import score_resume
from app.services.resume_editor import generate_section_suggestions, optimize_with_scoring
from app.services.resume_creator import create_resume_from_form
from app.schemas.scoring import ScoringRequest
from app.schemas.editor import EditorRequest
from app.services.bias_logging import log_score_event
from app.core.ai_quota import check_daily_ai_quota, log_ai_usage

router = APIRouter()


@router.get("/", response_model=List[ResumeSchema])
async def list_resumes(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """List all resumes for current user."""
    resumes = db.query(Resume).filter(Resume.user_id == current_user.id).all()
    return resumes


@router.post("/", response_model=ResumeSchema, status_code=status.HTTP_201_CREATED)
async def create_resume(
    resume_data: ResumeCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Create a new resume."""
    resume = Resume(
        user_id=current_user.id,
        title=resume_data.title,
        is_master=resume_data.is_master,
    )
    db.add(resume)
    db.commit()
    db.refresh(resume)
    return resume


@router.get("/{resume_id}", response_model=ResumeSchema)
async def get_resume(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get a specific resume."""
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    return resume


@router.patch("/{resume_id}", response_model=ResumeSchema)
async def update_resume(
    resume_id: str,
    resume_update: ResumeUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Update a resume."""
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    if resume_update.title is not None:
        resume.title = resume_update.title
    if resume_update.parsed_data is not None:
        resume.parsed_data = resume_update.parsed_data

    db.commit()
    db.refresh(resume)
    return resume


@router.delete("/{resume_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_resume(
    resume_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Delete a resume."""
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    db.delete(resume)
    db.commit()


@router.post("/upload", response_model=ResumeSchema, status_code=status.HTTP_201_CREATED)
@limiter.limit("10/minute")
async def upload_resume(
    request: Request,
    file: UploadFile = File(...),
    title: str = Form("My Resume"),
    is_master: bool = Form(True),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Upload and parse a resume file (PDF, DOC, or DOCX).

    This endpoint:
    1. Validates and saves the uploaded file
    2. Extracts text from the file
    3. Uses AI to parse the text into structured data
    4. Creates a new resume record in the database

    Returns the created resume with parsed data.
    """
    # Enforce daily quota: free tier gets 5 uploads per day
    check_daily_ai_quota(db, current_user, "upload", 5)

    # Parse the resume file
    result = await parse_resume_file(file)

    # Create resume record in database
    resume = Resume(
        user_id=current_user.id,
        title=title,
        is_master=is_master,
        raw_file_url=result["file_path"],
        parsed_data=result["parsed_data"]
    )

    db.add(resume)
    db.commit()
    db.refresh(resume)

    log_ai_usage(db, current_user, "upload")
    return resume


class ResumeCreateFromForm(BaseModel):
    education: str = ""
    experience: str = ""
    projects: str = ""
    skills: str = ""
    title: str = "My Resume"
    personal_info: str = ""


@router.post("/create-from-form", response_model=ResumeSchema, status_code=status.HTTP_201_CREATED)
@limiter.limit("5/minute")
async def create_resume_from_form_endpoint(
    request: Request,
    form_data: ResumeCreateFromForm,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Create a resume from multi-step form text input.
    AI parses the text into structured resume data and saves it.
    """
    # At least one section must have content
    if not any([form_data.education.strip(), form_data.experience.strip(), form_data.projects.strip(), form_data.skills.strip()]):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please provide information in at least one section."
        )

    # Enforce daily quota: free tier gets 5 form-created resumes per day
    check_daily_ai_quota(db, current_user, "create_form", 5)

    parsed_data = await create_resume_from_form(
        education_text=form_data.education,
        experience_text=form_data.experience,
        projects_text=form_data.projects,
        skills_text=form_data.skills,
        personal_info_text=form_data.personal_info,
    )

    resume = Resume(
        user_id=current_user.id,
        title=form_data.title,
        is_master=True,
        parsed_data=parsed_data,
    )

    db.add(resume)
    db.commit()
    db.refresh(resume)
    log_ai_usage(db, current_user, "create_form")
    return resume


@router.post("/tailor")
@limiter.limit("5/minute")
async def tailor_resume_endpoint(
    request: Request,
    tailor_data: TailoringRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Tailor a resume for a specific job posting.

    Three tailoring levels available:
    - **keyword**: Optimize keywords for ATS (uses GPT-3.5-turbo, cost-effective)
    - **rewrite**: Full rewrite to match job requirements (uses GPT-4)
    - **coaching**: Full rewrite + detailed coaching and explanations (uses GPT-4)

    Rate limits apply:
    - Free tier: 5 tailorings per month
    - Premium: Unlimited

    If save_version is True, creates a new resume record with the tailored version.
    """
    # Get the resume
    resume = db.query(Resume).filter(
        Resume.id == tailor_data.resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    if not resume.parsed_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume has no parsed data. Please upload a resume file first."
        )

    # Enforce daily quota: free tier gets 5 tailors per day
    check_daily_ai_quota(db, current_user, "tailor", 5)

    # Build learning context from past outcomes and feedback
    learning_parts = []

    # Get outcome stats
    outcomes = db.query(OutcomeTracking).filter(
        OutcomeTracking.user_id == current_user.id
    ).all()
    if outcomes:
        positive = [o for o in outcomes if o.outcome in ("callback", "interview", "offer")]
        negative = [o for o in outcomes if o.outcome in ("rejection", "no_response")]
        learning_parts.append(f"Past results: {len(positive)} positive outcomes (callbacks/interviews/offers), {len(negative)} rejections/no responses out of {len(outcomes)} tracked applications.")
        if positive:
            avg_pos_score = sum(o.score_at_submission for o in positive if o.score_at_submission) / max(sum(1 for o in positive if o.score_at_submission), 1)
            learning_parts.append(f"Successful applications had an average score of {avg_pos_score:.0f}.")
        if negative:
            avg_neg_score = sum(o.score_at_submission for o in negative if o.score_at_submission) / max(sum(1 for o in negative if o.score_at_submission), 1)
            learning_parts.append(f"Rejected applications had an average score of {avg_neg_score:.0f}.")

    # Get feedback patterns (what suggestions the user liked/disliked)
    feedback = db.query(ResumeFeedback).filter(
        ResumeFeedback.user_id == current_user.id
    ).order_by(ResumeFeedback.created_at.desc()).limit(20).all()
    if feedback:
        accepted = [f for f in feedback if f.action == "accepted"]
        rejected = [f for f in feedback if f.action == "rejected"]
        if accepted:
            accepted_sections = [f.suggestion_section for f in accepted[:5]]
            learning_parts.append(f"User tends to accept suggestions for: {', '.join(accepted_sections)}.")
        if rejected:
            rejected_sections = [f.suggestion_section for f in rejected[:5]]
            learning_parts.append(f"User tends to reject suggestions for: {', '.join(rejected_sections)}.")

    learning_context = "\n".join(learning_parts)

    # Tailor the resume
    result = await tailor_resume(
        resume_data=resume.parsed_data,
        job_description=tailor_data.job_description,
        level=tailor_data.tailoring_level,
        learning_context=learning_context
    )

    # Save as new version if requested
    if tailor_data.save_version:
        tailored_resume = Resume(
            user_id=current_user.id,
            title=f"{resume.title} - Tailored ({tailor_data.tailoring_level})",
            is_master=False,
            raw_file_url=resume.raw_file_url,  # Reference to original
            parsed_data=result.get("tailored_resume", result)
        )
        db.add(tailored_resume)
        db.commit()
        db.refresh(tailored_resume)

        result["saved_resume_id"] = str(tailored_resume.id)

    log_ai_usage(db, current_user, "tailor")
    return result


@router.get("/{resume_id}/export")
async def export_resume_endpoint(
    resume_id: str,
    format: str = "pdf",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Export a resume to PDF, DOCX, or TXT format.

    Formats:
    - **pdf**: Professional PDF format (recommended)
    - **docx**: Microsoft Word format
    - **txt**: Plain text format

    Returns the file for download.
    """
    # Get the resume
    resume = db.query(Resume).filter(
        Resume.id == resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    if not resume.parsed_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume has no parsed data to export"
        )

    # Validate format
    if format not in ["pdf", "docx", "txt"]:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid format. Must be one of: pdf, docx, txt"
        )

    # Export the resume
    try:
        file_buffer = export_resume(resume.parsed_data, format)

        # Set content type based on format
        content_types = {
            "pdf": "application/pdf",
            "docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
            "txt": "text/plain"
        }

        # Generate filename (sanitize to prevent header injection)
        safe_title = re.sub(r'[^\w\-.]', '_', resume.title)
        filename = f"{safe_title}.{format}"

        return StreamingResponse(
            file_buffer,
            media_type=content_types[format],
            headers={"Content-Disposition": f"attachment; filename={filename}"}
        )
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Failed to export resume. Please try again."
        )


@router.post("/score")
@limiter.limit("10/minute")
async def score_resume_endpoint(
    request: Request,
    score_data: ScoringRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Score a resume on ATS compatibility and human readability.

    Returns a combined score (0-100) with detailed breakdowns for both
    ATS keyword matching and human readability metrics.
    """
    resume = db.query(Resume).filter(
        Resume.id == score_data.resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    if not resume.parsed_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume has no parsed data. Please upload a resume file first."
        )

    # Enforce daily quota: free tier gets 10 scores per day
    check_daily_ai_quota(db, current_user, "score", 10)

    result = await score_resume(
        resume_data=resume.parsed_data,
        job_description=score_data.job_description,
        weights=score_data.weights
    )

    log_ai_usage(db, current_user, "score")

    # Log for bias auditing (fire-and-forget)
    log_score_event(
        db=db,
        resume_id=str(resume.id),
        combined_score=result["combined_score"],
        ats_score=result["ats_score"],
        readability_score=result["readability_score"],
        resume_data=resume.parsed_data,
    )

    return result


@router.post("/editor")
@limiter.limit("5/minute")
async def editor_endpoint(
    request: Request,
    editor_data: EditorRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    AI-powered resume editor with two modes:

    - **suggestions**: Returns section-by-section improvement suggestions with explanations
    - **optimize**: Generates multiple versions, scores each, returns the best
    """
    resume = db.query(Resume).filter(
        Resume.id == editor_data.resume_id,
        Resume.user_id == current_user.id
    ).first()

    if not resume:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Resume not found"
        )

    if not resume.parsed_data:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Resume has no parsed data. Please upload a resume file first."
        )

    # Enforce daily quota: free tier gets 5 editor requests per day
    check_daily_ai_quota(db, current_user, "editor", 5)

    if editor_data.mode == "suggestions":
        suggestions = await generate_section_suggestions(
            resume_data=resume.parsed_data,
            job_description=editor_data.job_description
        )
        # Also score the current resume
        current_score = await score_resume(
            resume_data=resume.parsed_data,
            job_description=editor_data.job_description
        )
        log_ai_usage(db, current_user, "editor")
        return {"suggestions": suggestions, "score": current_score}

    elif editor_data.mode == "optimize":
        result = await optimize_with_scoring(
            resume_data=resume.parsed_data,
            job_description=editor_data.job_description,
            num_candidates=editor_data.num_candidates
        )
        log_ai_usage(db, current_user, "editor")
        return result

    else:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid mode. Must be 'suggestions' or 'optimize'."
        )

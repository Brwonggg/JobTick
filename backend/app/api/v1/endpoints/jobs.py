"""
Job management endpoints.
"""
import re
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from sqlalchemy import or_, and_

from app.db.base import get_db
from app.models.job import Job
from app.models.resume import Resume
from app.models.application import Application, ApplicationStatus
from app.models.user import User
from app.schemas.job import Job as JobSchema, JobSearch
from app.api.v1.endpoints.auth import get_current_user, get_current_user_optional
from app.models.job import JobType
from app.services.job_aggregator import JobAggregatorService, clean_title, generate_ai_brief, generate_ai_description, TECH_SKILLS, SOFT_SKILLS
from app.services.company_insights import generate_company_insights

router = APIRouter()

# Cache for company insights to prevent random data generation
_insights_cache = {}

# Cache for company logo lookups (DuckDuckGo results)
_logo_cache: dict = {}


@router.get("/company-logo")
async def get_company_logo(company: str):
    """Fetch company logo URL by searching DuckDuckGo + trying multiple TLDs on Clearbit."""
    if not company:
        return {"logo_url": None}
    cache_key = company.lower().strip()
    if cache_key in _logo_cache:
        return {"logo_url": _logo_cache[cache_key]}

    import httpx
    clean_name = re.sub(r'[^a-z0-9]', '', company.lower().strip())

    async with httpx.AsyncClient(timeout=5.0, follow_redirects=True) as client:
        # Strategy 1: DuckDuckGo Instant Answer
        try:
            params = {"q": f"{company} company", "format": "json", "ia": "about", "no_redirect": "1"}
            resp = await client.get("https://api.duckduckgo.com/", params=params)
            data = resp.json()
            logo_url = data.get("Image") or None
            if logo_url:
                _logo_cache[cache_key] = logo_url
                return {"logo_url": logo_url}
        except Exception:
            pass

        # Strategy 2: Try Clearbit across common TLDs
        for tld in ['.com', '.io', '.ai', '.co', '.app', '.tech', '.org']:
            try:
                resp = await client.head(f"https://logo.clearbit.com/{clean_name}{tld}", timeout=2.0)
                if resp.status_code == 200:
                    logo_url = f"https://logo.clearbit.com/{clean_name}{tld}"
                    _logo_cache[cache_key] = logo_url
                    return {"logo_url": logo_url}
            except Exception:
                continue

    _logo_cache[cache_key] = None
    return {"logo_url": None}


def extract_user_skills(user_id, db: Session) -> List[str]:
    """Extract skills from user's most recent resume."""
    resume = db.query(Resume).filter(
        Resume.user_id == user_id
    ).order_by(Resume.updated_at.desc()).first()

    if not resume or not resume.parsed_data:
        return []

    skills = []
    parsed = resume.parsed_data

    # Extract skills from various possible structures
    if isinstance(parsed.get("skills"), dict):
        for category, skill_list in parsed["skills"].items():
            if isinstance(skill_list, list):
                skills.extend(skill_list)
            elif isinstance(skill_list, str):
                skills.extend([s.strip() for s in skill_list.split(",")])
    elif isinstance(parsed.get("skills"), list):
        skills.extend(parsed["skills"])

    return skills


def calculate_match_score(job_skills: List[str], user_skills: List[str]) -> Optional[float]:
    """Calculate match score (0-100) based on skill overlap."""
    if not job_skills or not user_skills:
        return None

    job_skills_lower = {s.lower() for s in job_skills}
    user_skills_lower = {s.lower() for s in user_skills}

    if not job_skills_lower:
        return None

    matching = len(job_skills_lower & user_skills_lower)
    score = (matching / len(job_skills_lower)) * 100
    return round(score, 1)


def get_matching_skills(job_skills: List[str], user_skills: List[str]) -> List[str]:
    """Get list of job skills that match user's skills."""
    if not job_skills or not user_skills:
        return []
    user_skills_lower = {s.lower() for s in user_skills}
    return [s for s in job_skills if s.lower() in user_skills_lower]


BRIEF_PREFIXES = [
    "job description:", "about the role:", "position overview:", "overview:",
    "about this role:", "role overview:", "the role:", "role description:",
    "about the position:", "position summary:", "summary:", "description:",
    "about us:", "who we are:", "the opportunity:", "job requisition id",
    "we're hiring:", "we are hiring:", "we are looking for", "we're looking for",
    "position overview", "role:",
]

# Patterns to strip from the start of descriptions (location lines, emojis, etc.)
import re
JUNK_PATTERNS = [
    r'^[\U0001F300-\U0001FAFF\u2600-\u27BF\u200d]+\s*',  # Leading emojis
    r'^location:\s*[^\n.]+[.\n]\s*',  # "Location: Singapore\n"
    r'^work\s*mode:\s*[^\n.]+[.\n]\s*',  # "Work Mode: Remote\n"
]

def clean_raw_description(description: str) -> str:
    """Clean raw job description by removing questions, marketing language, and emojis."""
    if not description:
        return ""
    text = description.strip()
    # Strip emojis
    text = re.sub(r'[\U0001F300-\U0001FAFF\u2600-\u27BF\u200d]+', '', text)
    # Remove sentences that are rhetorical questions
    sentences = re.split(r'(?<=[.!?])\s+', text)
    cleaned = [s for s in sentences if not s.strip().endswith('?')]
    text = ' '.join(cleaned).strip()
    # Replace exclamation marks with periods
    text = text.replace('!', '.')
    # Strip common recruitment filler phrases
    filler = [
        r"if so,?\s*we (?:want|invite|encourage)[^.]*\.",
        r"(?:apply|join us|join our team)[^.]*(?:today|now)[^.]*\.",
        r"don'?t miss (?:this|out)[^.]*\.",
        r"what are you waiting for[^.]*\.",
    ]
    for pattern in filler:
        text = re.sub(pattern, '', text, flags=re.IGNORECASE)
    # Clean up extra whitespace
    text = re.sub(r'\n{3,}', '\n\n', text)
    text = re.sub(r' {2,}', ' ', text)
    return text.strip()


def generate_brief(description: str, max_length: int = 150) -> str:
    """Generate a clean brief summary from description."""
    if not description:
        return ""
    brief = description.strip()
    # Remove common prefixes (case-insensitive), repeat to catch stacked prefixes
    for _ in range(3):
        for prefix in BRIEF_PREFIXES:
            if brief.lower().startswith(prefix):
                brief = brief[len(prefix):].strip()
                break
    # Strip junk patterns (emojis, location lines, etc.)
    for pattern in JUNK_PATTERNS:
        brief = re.sub(pattern, '', brief, flags=re.IGNORECASE).strip()
    # Skip past any ID numbers or codes at the start (e.g., "26WD95352")
    words = brief.split()
    while words and (words[0].isdigit() or (len(words[0]) > 4 and any(c.isdigit() for c in words[0]) and words[0].isalnum())):
        words.pop(0)
    brief = ' '.join(words).strip()
    # Take first two sentences for more context
    sentences = re.split(r'(?<=[.!?])\s+', brief)
    brief = ' '.join(sentences[:2]).strip()
    if len(brief) > max_length:
        brief = brief[:max_length - 3] + "..."
    return brief


@router.get("/", response_model=List[JobSchema])
async def search_jobs(
    query: str = None,
    job_type: str = None,
    location: str = None,
    skip: int = 0,
    limit: int = 20,
    current_user: User = Depends(get_current_user_optional),
    db: Session = Depends(get_db)
):
    """Search for jobs with optional match scoring for authenticated users."""
    jobs_query = db.query(Job).filter(Job.is_active == True, Job.company != 'Unknown Company')

    if query:
        jobs_query = jobs_query.filter(
            Job.title.ilike(f"%{query}%") | Job.description.ilike(f"%{query}%")
        )
    if job_type:
        if job_type == "internship":
            # Internship = stored as internship OR title contains "intern"
            jobs_query = jobs_query.filter(
                or_(Job.job_type == job_type, Job.title.ilike("%intern%"))
            )
        elif job_type == "contract":
            # Contract but NOT intern-titled jobs
            jobs_query = jobs_query.filter(
                and_(Job.job_type == job_type, ~Job.title.ilike("%intern%"))
            )
        else:
            jobs_query = jobs_query.filter(Job.job_type == job_type)
    if location:
        jobs_query = jobs_query.filter(Job.location.ilike(f"%{location}%"))

    jobs = jobs_query.order_by(Job.posted_at.desc()).offset(skip).limit(limit).all()

    # Get user skills if authenticated
    user_skills = []
    if current_user:
        user_skills = extract_user_skills(current_user.id, db)

    # Enrich jobs with computed fields
    enriched_jobs = []
    jobs_needing_brief = []
    jobs_needing_description = []
    for job in jobs:
        # Clean title for existing DB records that may still have branding/parentheticals
        cleaned_title, title_skills = clean_title(job.title, company=job.company)
        valid_skills = TECH_SKILLS | SOFT_SKILLS
        title_skills = [s for s in title_skills if s.lower() in valid_skills]
        job_skills = list(dict.fromkeys(title_skills + (job.skills or [])))

        # Override job type if title contains "intern"
        job_type = job.job_type
        if "intern" in (job.title or "").lower():
            job_type = JobType.INTERNSHIP

        # Lazy-generate AI brief/description for jobs missing them
        brief = job.brief
        if not brief:
            jobs_needing_brief.append(job)
        if not job.ai_description:
            jobs_needing_description.append(job)

        job_dict = {
            "id": job.id,
            "external_id": job.external_id,
            "source": job.source,
            "title": cleaned_title,
            "company": job.company,
            "location": job.location,
            "description": job.description,
            "requirements": job.requirements,
            "salary_range": job.salary_range,
            "job_type": job_type,
            "min_age": job.min_age,
            "posted_at": job.posted_at,
            "expires_at": job.expires_at,
            "is_active": job.is_active,
            "created_at": job.created_at,
            "updated_at": job.updated_at,
            "company_website": job.company_website,
            "recruiter_email": job.recruiter_email,
            "skills": job_skills,
            "apply_url": job.apply_url,
            "source_url": job.source_url,
            # Computed fields
            "brief": brief or generate_brief(job.description),
            "ai_description": job.ai_description or clean_raw_description(job.description),
            "applicants": job.applicants or 0,
            "matching_skills": get_matching_skills(job_skills, user_skills),
            "match_score": calculate_match_score(job_skills, user_skills),
        }
        enriched_jobs.append(job_dict)

    # Generate AI briefs/descriptions for jobs missing them (saves to DB for next time)
    needs_commit = False
    if jobs_needing_brief:
        for job in jobs_needing_brief:
            try:
                ai_brief = await generate_ai_brief(job.description)
                if ai_brief:
                    job.brief = ai_brief
                    needs_commit = True
                    for ej in enriched_jobs:
                        if ej["id"] == job.id:
                            ej["brief"] = ai_brief
                            break
            except Exception:
                pass

    if jobs_needing_description:
        for job in jobs_needing_description:
            try:
                ai_desc = await generate_ai_description(job.description)
                if ai_desc:
                    job.ai_description = ai_desc
                    needs_commit = True
                    for ej in enriched_jobs:
                        if ej["id"] == job.id:
                            ej["ai_description"] = ai_desc
                            break
            except Exception:
                pass

    if needs_commit:
        try:
            db.commit()
        except Exception:
            db.rollback()

    return enriched_jobs


@router.get("/bookmarked", response_model=List[JobSchema])
async def get_bookmarked_jobs(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get all bookmarked jobs for current user."""
    applications = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.status == ApplicationStatus.SAVED
    ).all()

    job_ids = [app.job_id for app in applications]
    if not job_ids:
        return []

    jobs = db.query(Job).filter(Job.id.in_(job_ids), Job.is_active == True).all()
    return jobs


@router.post("/{job_id}/bookmark", status_code=status.HTTP_201_CREATED)
async def bookmark_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Bookmark/save a job for later."""
    # Check if job exists
    job = db.query(Job).filter(Job.id == job_id, Job.is_active == True).first()
    if not job:
        raise HTTPException(status_code=404, detail="Job not found")

    # Check if already bookmarked
    existing = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.job_id == job_id,
        Application.status == ApplicationStatus.SAVED
    ).first()

    if existing:
        return {"message": "Job already bookmarked", "bookmarked": True}

    # Create bookmark
    application = Application(
        user_id=current_user.id,
        job_id=job_id,
        status=ApplicationStatus.SAVED
    )
    db.add(application)
    db.commit()
    return {"message": "Job bookmarked successfully", "bookmarked": True}


@router.delete("/{job_id}/bookmark")
async def unbookmark_job(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Remove bookmark from a job."""
    application = db.query(Application).filter(
        Application.user_id == current_user.id,
        Application.job_id == job_id,
        Application.status == ApplicationStatus.SAVED
    ).first()

    if not application:
        raise HTTPException(status_code=404, detail="Bookmark not found")

    db.delete(application)
    db.commit()
    return {"message": "Bookmark removed", "bookmarked": False}


@router.get("/sync-status")
async def get_sync_status():
    """Get the next scheduled Adzuna job sync time."""
    from datetime import datetime, timedelta
    from app.main import scheduler, last_sync_time, sync_interval_hours

    # Try APScheduler first
    if scheduler:
        try:
            job = scheduler.get_job("job_sync")
            if job and job.next_run_time:
                return {
                    "next_sync": job.next_run_time.isoformat() + "Z",
                    "interval_hours": sync_interval_hours,
                }
        except Exception:
            pass

    # Fallback: compute from last sync time
    if last_sync_time:
        next_sync = last_sync_time + timedelta(hours=sync_interval_hours)
        return {
            "next_sync": next_sync.isoformat() + "Z",
            "interval_hours": sync_interval_hours,
        }

    # No sync has happened yet - estimate from now
    return {
        "next_sync": (datetime.utcnow() + timedelta(hours=sync_interval_hours)).isoformat() + "Z",
        "interval_hours": sync_interval_hours,
    }


@router.post("/sync")
async def sync_jobs(
    query: str = "software engineer",
    location: str = "Singapore",
    country: str = "sg",
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """
    Sync jobs from external APIs (Adzuna).
    Fetches jobs matching the query and saves to database.
    """
    aggregator = JobAggregatorService(db)
    result = await aggregator.fetch_and_sync(
        queries=[query],
        location=location,
        country=country
    )
    return {
        "message": "Job sync completed",
        "fetched": result["fetched"],
        "added": result["added"],
        "updated": result["updated"],
        "expired": result["expired"]
    }


@router.post("/regenerate-descriptions")
async def regenerate_descriptions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Regenerate AI briefs and descriptions for jobs missing them."""
    from app.services.job_aggregator import generate_ai_brief, generate_ai_description

    jobs = db.query(Job).filter(
        Job.is_active == True,
        (Job.ai_description == None) | (Job.brief == None)
    ).limit(50).all()

    count = 0
    for job in jobs:
        if not job.brief:
            job.brief = await generate_ai_brief(job.description)
        if not job.ai_description:
            job.ai_description = await generate_ai_description(job.description)
        count += 1

    db.commit()
    return {"message": f"Regenerated descriptions for {count} jobs"}


@router.get("/{job_id}", response_model=JobSchema)
async def get_job(job_id: str, db: Session = Depends(get_db)):
    """Get a specific job."""
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    return job


@router.get("/{job_id}/match")
async def get_job_match(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get match score for a job based on user's resume skills."""
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    user_skills = extract_user_skills(current_user.id, db)
    match_score = calculate_match_score(job.skills or [], user_skills)

    return {
        "job_id": str(job.id),
        "match_score": match_score,
        "job_skills": job.skills or [],
        "user_skills": user_skills,
        "matching_skills": [
            s for s in (job.skills or [])
            if s.lower() in {u.lower() for u in user_skills}
        ] if user_skills else []
    }


@router.get("/{job_id}/insights")
async def get_job_insights(
    job_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Get AI-generated insights about the company and role."""
    job = db.query(Job).filter(Job.id == job_id).first()

    if not job:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Job not found"
        )

    # Extract university from user's master resume for alumni search
    university = None
    master_resume = db.query(Resume).filter(
        Resume.user_id == current_user.id,
        Resume.is_master == True
    ).first()
    if master_resume and master_resume.parsed_data:
        education = master_resume.parsed_data.get("education", [])
        if education:
            university = education[0].get("institution")

    # Check cache first to prevent random data generation
    cache_key = f"{job_id}:{current_user.id}"
    if cache_key in _insights_cache:
        return _insights_cache[cache_key]

    # Generate and cache insights
    insights = await generate_company_insights(job, university=university)

    # Ensure key roles are always present regardless of AI compliance
    key_people = insights.get("key_people", [])
    existing_roles = {p.get("role", "") for p in key_people}
    if "Technical Recruiter" not in existing_roles:
        key_people.append({
            "role": "Technical Recruiter",
            "likely_title": f"Technical Recruiter at {job.company}",
            "linkedin_search": f"{job.company} Technical Recruiter",
            "cold_email_tip": "Reference the specific job listing and mention one technical skill that aligns with the role requirements."
        })
    if "Engineering Manager" not in existing_roles:
        key_people.append({
            "role": "Engineering Manager",
            "likely_title": f"Engineering Manager at {job.company}",
            "linkedin_search": f"{job.company} Engineering Manager",
            "cold_email_tip": "Ask about the engineering culture and what qualities they look for in the team."
        })
    insights["key_people"] = key_people

    _insights_cache[cache_key] = insights
    return insights

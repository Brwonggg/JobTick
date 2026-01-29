"""
Bias logging service - logs demographic proxy features during scoring
for later audit analysis. Does not affect scores.
"""
import re
from typing import Dict, Any, Optional
from sqlalchemy.orm import Session

from app.models.score_audit import ScoreAuditLog

# Known top-tier universities for proxy classification
TOP_UNIVERSITIES = {
    "national university of singapore", "nus", "nanyang technological university", "ntu",
    "stanford", "mit", "harvard", "cambridge", "oxford", "berkeley",
    "carnegie mellon", "caltech", "princeton", "yale", "columbia",
}


def classify_university_tier(institution: str) -> str:
    """Classify university into tier based on name."""
    if not institution:
        return "unknown"
    lower = institution.lower()
    if any(uni in lower for uni in TOP_UNIVERSITIES):
        return "top_tier"
    if any(w in lower for w in ["university", "institute of technology"]):
        return "mid_tier"
    return "other"


def extract_graduation_decade(dates: str) -> str:
    """Extract graduation decade from date string."""
    if not dates:
        return "unknown"
    years = re.findall(r'20\d{2}|19\d{2}', dates)
    if years:
        last_year = int(years[-1])
        decade = (last_year // 10) * 10
        return f"{decade}s"
    return "unknown"


def extract_region(location: str) -> str:
    """Extract broad region from location string."""
    if not location:
        return "unknown"
    lower = location.lower()
    if any(w in lower for w in ["singapore", "sg"]):
        return "singapore"
    if any(w in lower for w in ["us", "usa", "united states", "ca", "ny", "tx"]):
        return "north_america"
    if any(w in lower for w in ["uk", "london", "europe", "germany", "france"]):
        return "europe"
    if any(w in lower for w in ["india", "china", "japan", "korea", "asia"]):
        return "asia"
    return "other"


def log_score_event(
    db: Optional[Session],
    resume_id: Optional[str],
    combined_score: int,
    ats_score: int,
    readability_score: int,
    resume_data: Dict[str, Any]
):
    """
    Log a scoring event with extracted demographic proxy features.
    Fire-and-forget - does not affect the score.
    """
    if db is None:
        return

    try:
        # Extract proxies
        education = resume_data.get("education", [])
        institution = education[0].get("institution", "") if education else ""
        grad_dates = education[0].get("dates", "") if education else ""
        location = resume_data.get("personal_info", {}).get("location", "")

        audit_log = ScoreAuditLog(
            resume_id=resume_id,
            combined_score=combined_score,
            ats_score=ats_score,
            readability_score=readability_score,
            university_tier=classify_university_tier(institution),
            graduation_decade=extract_graduation_decade(grad_dates),
            region=extract_region(location),
        )

        db.add(audit_log)
        db.commit()
    except Exception as e:
        # Never let logging break scoring
        print(f"Bias logging error (non-fatal): {e}")

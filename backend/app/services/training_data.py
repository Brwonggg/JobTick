"""
Training data collection and export service.
Collects preference pairs and outcome data for future fine-tuning.
"""
import json
from typing import List, Dict, Any
from sqlalchemy.orm import Session

from app.models.feedback import ResumeFeedback
from app.models.outcome import OutcomeTracking
from app.models.resume import Resume


def collect_preference_pairs(db: Session) -> List[Dict[str, Any]]:
    """
    Build preference pairs from user feedback on suggestions.
    Accepted suggestions = "chosen", rejected = "rejected".

    Returns list of:
    {
        "prompt": "Improve this resume section for [job context]",
        "chosen": "accepted suggestion text",
        "rejected": "original text (if accepted) or suggestion text (if rejected)"
    }
    """
    pairs = []

    accepted = db.query(ResumeFeedback).filter(
        ResumeFeedback.action == "accepted"
    ).all()

    rejected = db.query(ResumeFeedback).filter(
        ResumeFeedback.action == "rejected"
    ).all()

    for fb in accepted:
        if fb.original_text and fb.suggestion_text:
            pairs.append({
                "prompt": f"Improve the '{fb.suggestion_section}' section of this resume.",
                "chosen": fb.suggestion_text,
                "rejected": fb.original_text,
                "source": "user_feedback",
                "action": "accepted",
            })

    for fb in rejected:
        if fb.original_text and fb.suggestion_text:
            pairs.append({
                "prompt": f"Improve the '{fb.suggestion_section}' section of this resume.",
                "chosen": fb.original_text,  # User preferred original
                "rejected": fb.suggestion_text,
                "source": "user_feedback",
                "action": "rejected",
            })

    return pairs


def collect_outcome_data(db: Session) -> List[Dict[str, Any]]:
    """
    Build outcome-based training pairs.
    Resumes that got callbacks = positive, rejections = negative.

    Returns list of:
    {
        "resume_data": {...},
        "outcome": "callback" or "rejection",
        "score_at_submission": int or None
    }
    """
    outcomes = db.query(OutcomeTracking).filter(
        OutcomeTracking.resume_version_id.isnot(None)
    ).all()

    data = []
    for o in outcomes:
        resume = db.query(Resume).filter(Resume.id == o.resume_version_id).first()
        if resume and resume.parsed_data:
            data.append({
                "resume_data": resume.parsed_data,
                "outcome": o.outcome,
                "score_at_submission": o.score_at_submission,
                "days_since_applied": o.days_since_applied,
                "source": "outcome_tracking",
            })

    return data


def export_jsonl(data: List[Dict[str, Any]], filepath: str) -> int:
    """
    Write data to JSONL format compatible with OpenAI fine-tuning.

    Returns number of records written.
    """
    count = 0
    with open(filepath, 'w', encoding='utf-8') as f:
        for item in data:
            f.write(json.dumps(item, ensure_ascii=False) + '\n')
            count += 1
    return count


def get_training_data_stats(db: Session) -> Dict[str, Any]:
    """Get summary stats of available training data."""
    preference_pairs = collect_preference_pairs(db)
    outcome_data = collect_outcome_data(db)

    positive_outcomes = [d for d in outcome_data if d["outcome"] in ("callback", "interview", "offer")]
    negative_outcomes = [d for d in outcome_data if d["outcome"] in ("rejection", "no_response")]

    return {
        "preference_pairs": len(preference_pairs),
        "outcome_records": len(outcome_data),
        "positive_outcomes": len(positive_outcomes),
        "negative_outcomes": len(negative_outcomes),
        "ready_for_finetuning": len(preference_pairs) >= 50,
        "recommended_threshold": 1000,
    }

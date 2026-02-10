"""
Resume scoring service - dual evaluation for ATS compatibility and human readability.
Returns a single combined score (0-100) with detailed breakdowns.
"""
import json
import re
import math
from typing import Dict, Any, Optional

from app.services.openai_service import openai_service


# Common strong action verbs for resume bullets
ACTION_VERBS = {
    "achieved", "built", "created", "delivered", "designed", "developed",
    "drove", "established", "executed", "generated", "implemented",
    "improved", "increased", "launched", "led", "managed", "optimized",
    "produced", "reduced", "resolved", "spearheaded", "streamlined",
    "transformed", "automated", "analyzed", "coordinated", "engineered",
    "facilitated", "initiated", "mentored", "negotiated", "orchestrated",
    "pioneered", "revamped", "scaled", "supervised", "trained",
}

# Required resume sections
REQUIRED_SECTIONS = ["personal_info", "experience", "education", "skills"]
OPTIONAL_SECTIONS = ["projects", "summary"]


def _extract_text_from_resume(resume_data: Dict[str, Any]) -> str:
    """Flatten resume data into a single text string for analysis."""
    parts = []

    # Personal info
    info = resume_data.get("personal_info", {})
    if info:
        parts.append(f"{info.get('name', '')} {info.get('location', '')}")

    # Experience
    for exp in resume_data.get("experience", []):
        parts.append(exp.get("description", ""))
        for a in exp.get("achievements", []):
            parts.append(a)

    # Education
    for edu in resume_data.get("education", []):
        for a in edu.get("achievements", []):
            parts.append(a)

    # Skills
    skills = resume_data.get("skills", {})
    if isinstance(skills, dict):
        for skill_list in skills.values():
            if isinstance(skill_list, list):
                parts.extend(skill_list)

    # Projects
    for proj in resume_data.get("projects", []):
        parts.append(proj.get("description", ""))
        for a in proj.get("achievements", []):
            parts.append(a)

    return " ".join(p for p in parts if p)


def _count_syllables(word: str) -> int:
    """Estimate syllable count for Flesch-Kincaid calculation."""
    word = word.lower().strip(".,!?;:")
    if len(word) <= 2:
        return 1
    vowels = "aeiouy"
    count = 0
    prev_vowel = False
    for char in word:
        is_vowel = char in vowels
        if is_vowel and not prev_vowel:
            count += 1
        prev_vowel = is_vowel
    if word.endswith("e") and count > 1:
        count -= 1
    return max(1, count)


def _flesch_kincaid_grade(text: str) -> float:
    """Calculate Flesch-Kincaid grade level."""
    sentences = re.split(r'[.!?]+', text)
    sentences = [s.strip() for s in sentences if s.strip()]
    words = text.split()

    if not sentences or not words:
        return 0.0

    total_syllables = sum(_count_syllables(w) for w in words)
    avg_sentence_len = len(words) / len(sentences)
    avg_syllables_per_word = total_syllables / len(words)

    grade = 0.39 * avg_sentence_len + 11.8 * avg_syllables_per_word - 15.59
    return round(max(0, grade), 1)


def _get_bullet_points(resume_data: Dict[str, Any]) -> list:
    """Extract all bullet points (achievements) from resume."""
    bullets = []
    for exp in resume_data.get("experience", []):
        bullets.extend(exp.get("achievements", []))
    for edu in resume_data.get("education", []):
        bullets.extend(edu.get("achievements", []))
    for proj in resume_data.get("projects", []):
        desc = proj.get("description", "")
        if desc:
            bullets.append(desc)
        bullets.extend(proj.get("achievements", []))
    return [b for b in bullets if b]


def score_ats(resume_data: Dict[str, Any], job_keywords: list) -> Dict[str, Any]:
    """
    Score resume on ATS compatibility using rule-based checks.

    Checks:
    - Keyword match ratio (0-40 points)
    - Section completeness (0-25 points)
    - Action verb usage (0-20 points)
    - Formatting compliance (0-15 points)
    """
    score = 0
    details = {}

    # 1. Keyword matching (0-40 points)
    resume_text = _extract_text_from_resume(resume_data).lower()
    matched = [kw for kw in job_keywords if kw.lower() in resume_text]
    missing = [kw for kw in job_keywords if kw.lower() not in resume_text]
    match_ratio = len(matched) / max(len(job_keywords), 1)
    keyword_score = round(match_ratio * 40)
    score += keyword_score
    details["keyword_match"] = {
        "score": keyword_score,
        "max": 40,
        "matched_keywords": matched,
        "missing_keywords": missing,
        "match_ratio": round(match_ratio, 2),
    }

    # 2. Section completeness (0-25 points)
    present_sections = []
    missing_sections = []
    for section in REQUIRED_SECTIONS:
        data = resume_data.get(section)
        if data and (isinstance(data, dict) and any(data.values()) or isinstance(data, list) and len(data) > 0):
            present_sections.append(section)
        else:
            missing_sections.append(section)

    section_score = round((len(present_sections) / len(REQUIRED_SECTIONS)) * 25)
    score += section_score
    details["section_completeness"] = {
        "score": section_score,
        "max": 25,
        "present": present_sections,
        "missing": missing_sections,
    }

    # 3. Action verb usage (0-20 points)
    bullets = _get_bullet_points(resume_data)
    if bullets:
        verb_count = sum(
            1 for b in bullets
            if b.split()[0].lower().rstrip("ed,s,ing") in ACTION_VERBS
            or b.split()[0].lower() in ACTION_VERBS
        )
        verb_ratio = verb_count / len(bullets)
        verb_score = round(verb_ratio * 20)
    else:
        verb_ratio = 0
        verb_score = 0
    score += verb_score
    details["action_verbs"] = {
        "score": verb_score,
        "max": 20,
        "bullets_with_verbs": verb_count if bullets else 0,
        "total_bullets": len(bullets),
    }

    # 4. Formatting compliance (0-15 points)
    format_score = 15  # Start with full marks, deduct for issues
    format_issues = []

    # Check for contact info
    info = resume_data.get("personal_info", {})
    if not info.get("email"):
        format_score -= 5
        format_issues.append("Missing email address")
    if not info.get("phone"):
        format_score -= 3
        format_issues.append("Missing phone number")

    # Check experience has dates
    for exp in resume_data.get("experience", []):
        if not exp.get("dates"):
            format_score -= 2
            format_issues.append(f"Missing dates for: {exp.get('title', 'unknown role')}")
            break  # Only penalize once

    format_score = max(0, format_score)
    score += format_score
    details["formatting"] = {
        "score": format_score,
        "max": 15,
        "issues": format_issues,
    }

    return {"ats_score": min(score, 100), "details": details}


def score_readability(resume_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    Score resume on human readability using heuristic checks.

    Checks:
    - Flesch-Kincaid grade level (0-30 points, target: grade 8-12)
    - Bullet point length (0-30 points, target: 15-25 words)
    - Conciseness (0-20 points)
    - Content depth (0-20 points)
    """
    score = 0
    details = {}
    resume_text = _extract_text_from_resume(resume_data)

    # 1. Flesch-Kincaid grade level (0-30 points, target: 8-12)
    fk_grade = _flesch_kincaid_grade(resume_text)
    if 8 <= fk_grade <= 12:
        fk_score = 30
    elif 6 <= fk_grade <= 14:
        fk_score = 20
    elif 4 <= fk_grade <= 16:
        fk_score = 10
    else:
        fk_score = 5
    score += fk_score
    details["flesch_kincaid"] = {
        "score": fk_score,
        "max": 30,
        "grade_level": fk_grade,
        "target": "8-12",
    }

    # 2. Bullet point length (0-30 points, target: 15-25 words)
    bullets = _get_bullet_points(resume_data)
    if bullets:
        word_counts = [len(b.split()) for b in bullets]
        avg_length = sum(word_counts) / len(word_counts)
        good_length_count = sum(1 for wc in word_counts if 10 <= wc <= 30)
        length_ratio = good_length_count / len(word_counts)
        length_score = round(length_ratio * 30)
    else:
        avg_length = 0
        length_score = 0
    score += length_score
    details["bullet_length"] = {
        "score": length_score,
        "max": 30,
        "avg_words_per_bullet": round(avg_length, 1),
        "target": "10-30 words",
        "total_bullets": len(bullets),
    }

    # 3. Conciseness (0-20 points)
    total_words = len(resume_text.split())
    if 200 <= total_words <= 800:
        concise_score = 20
    elif 150 <= total_words <= 1000:
        concise_score = 15
    elif 100 <= total_words <= 1200:
        concise_score = 10
    else:
        concise_score = 5
    score += concise_score
    details["conciseness"] = {
        "score": concise_score,
        "max": 20,
        "total_words": total_words,
        "target": "200-800 words",
    }

    # 4. Content depth (0-20 points) - checks for quantifiable achievements
    quantified = sum(1 for b in bullets if re.search(r'\d+[%$]?|\$\d+', b))
    if bullets:
        quant_ratio = quantified / len(bullets)
        depth_score = round(min(quant_ratio * 2, 1.0) * 20)  # 50%+ quantified = full marks
    else:
        depth_score = 0
    score += depth_score
    details["content_depth"] = {
        "score": depth_score,
        "max": 20,
        "quantified_bullets": quantified,
        "total_bullets": len(bullets),
    }

    return {"readability_score": min(score, 100), "details": details}


async def extract_job_keywords(job_description: str) -> list:
    """Use GPT-4o Mini to extract key skills and requirements from a job description."""
    messages = [
        {
            "role": "system",
            "content": "You extract key skills, technologies, and requirements from job descriptions. Return only a JSON array of keyword strings."
        },
        {
            "role": "user",
            "content": f"Extract the key skills, technologies, qualifications, and requirements from this job description as a flat JSON array of strings (max 30 keywords):\n\n{job_description}"
        }
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.cheap_model,
        temperature=0.3,
        response_format={"type": "json_object"}
    )

    parsed = json.loads(response)
    # Handle both {"keywords": [...]} and direct array formats
    if isinstance(parsed, dict):
        return parsed.get("keywords", parsed.get("skills", list(parsed.values())[0] if parsed else []))
    return parsed


async def score_resume(
    resume_data: Dict[str, Any],
    job_description: str,
    weights: Optional[Dict[str, float]] = None
) -> Dict[str, Any]:
    """
    Score a resume on both ATS compatibility and human readability.

    Args:
        resume_data: Parsed resume JSON
        job_description: The job posting text
        weights: Optional weights dict, e.g. {"ats": 0.6, "readability": 0.4}

    Returns:
        Combined score with detailed breakdowns
    """
    if weights is None:
        weights = {"ats": 0.6, "readability": 0.4}

    # Extract keywords from job description
    job_keywords = await extract_job_keywords(job_description)

    # Run both scoring systems
    ats_result = score_ats(resume_data, job_keywords)
    readability_result = score_readability(resume_data)

    ats_score = ats_result["ats_score"]
    readability_score = readability_result["readability_score"]

    # Calculate combined score
    combined = round(
        ats_score * weights["ats"] + readability_score * weights["readability"]
    )

    return {
        "combined_score": min(combined, 100),
        "ats_score": ats_score,
        "readability_score": readability_score,
        "ats_details": ats_result["details"],
        "readability_details": readability_result["details"],
        "job_keywords": job_keywords,
        "weights": weights,
    }

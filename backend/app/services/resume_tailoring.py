import json
from typing import Dict, Any, Optional
from fastapi import HTTPException

from app.services.openai_service import openai_service
from app.services.resume_scoring import score_resume as score_resume_fn


async def tailor_resume_keyword_optimization(
    resume_data: Dict[str, Any],
    job_description: str
) -> Dict[str, Any]:
    """
    Level 1: Keyword Optimization
    - Extract keywords from job description
    - Match with resume keywords
    - Suggest additions for ATS optimization
    - Uses GPT-3.5-turbo (cheaper)

    Args:
        resume_data: Parsed resume JSON
        job_description: The job posting text

    Returns:
        dict: Contains 'tailored_resume' and 'insights'
    """
    prompt = f"""You are an ATS (Applicant Tracking System) optimization expert.

Job Description:
{job_description}

Current Resume:
{json.dumps(resume_data, indent=2)}

Task: Optimize this resume for ATS by:
1. Identifying key skills and keywords from the job description
2. Highlighting matching skills in the resume
3. Suggesting where to add relevant keywords naturally
4. Maintaining honesty - don't add false skills

Return JSON with:
{{
  "tailored_resume": {{...updated resume...}},
  "insights": {{
    "matched_keywords": ["keyword1", "keyword2"],
    "suggested_additions": ["where to add keyword1", "where to add keyword2"],
    "ats_score": 85,
    "recommendations": ["recommendation1", "recommendation2"]
  }}
}}"""

    messages = [
        {"role": "system", "content": "You are an expert ATS optimization specialist. Return only valid JSON."},
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.cheap_model,  # Use GPT-3.5 for cost savings
        temperature=0.5,
        response_format={"type": "json_object"}
    )

    return json.loads(response)


async def tailor_resume_full_rewrite(
    resume_data: Dict[str, Any],
    job_description: str
) -> Dict[str, Any]:
    """
    Level 2: Full Rewrite
    - Analyze job requirements deeply
    - Rewrite experience descriptions to match role
    - Emphasize relevant skills
    - Uses GPT-4 for quality

    Args:
        resume_data: Parsed resume JSON
        job_description: The job posting text

    Returns:
        dict: Contains 'tailored_resume' and 'insights'
    """
    prompt = f"""You are an expert resume writer specializing in tailoring resumes for specific jobs.

Job Description:
{job_description}

Current Resume:
{json.dumps(resume_data, indent=2)}

Task: Rewrite this resume to perfectly match the job requirements:
1. Analyze the job's key requirements and qualifications
2. Rewrite experience descriptions to highlight relevant achievements
3. Reorder and emphasize skills that match the job
4. Adjust the professional summary to align with the role
5. Maintain truthfulness - enhance presentation, don't fabricate

Return JSON with:
{{
  "tailored_resume": {{...completely rewritten resume...}},
  "insights": {{
    "key_changes": ["change1", "change2"],
    "match_score": 92,
    "strengths_highlighted": ["strength1", "strength2"],
    "recommendations": ["recommendation1", "recommendation2"]
  }}
}}"""

    messages = [
        {"role": "system", "content": "You are a professional resume writer with expertise in job matching. Return only valid JSON."},
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.default_model,  # Use GPT-4 for quality
        temperature=0.7,
        response_format={"type": "json_object"}
    )

    return json.loads(response)


async def tailor_resume_coaching_mode(
    resume_data: Dict[str, Any],
    job_description: str
) -> Dict[str, Any]:
    """
    Level 3: Coaching Mode
    - Full rewrite + detailed explanations
    - Why each change was made
    - Improvement suggestions
    - Interview preparation tips
    - Skill gap analysis

    Args:
        resume_data: Parsed resume JSON
        job_description: The job posting text

    Returns:
        dict: Contains 'tailored_resume', 'insights', and 'coaching'
    """
    prompt = f"""You are a professional career coach providing personalized resume coaching.

Job Description:
{job_description}

Current Resume:
{json.dumps(resume_data, indent=2)}

Task: Provide comprehensive coaching:
1. Rewrite the resume for maximum impact
2. Explain WHY each change was made
3. Identify skill gaps and how to address them
4. Provide interview preparation tips
5. Suggest career development actions

Return JSON with:
{{
  "tailored_resume": {{...rewritten resume...}},
  "insights": {{
    "match_score": 95,
    "strengths": ["strength1", "strength2"],
    "areas_for_improvement": ["area1", "area2"]
  }},
  "coaching": {{
    "changes_explained": [
      {{"change": "...", "reason": "...", "impact": "..."}},
      {{"change": "...", "reason": "...", "impact": "..."}}
    ],
    "skill_gaps": [
      {{"skill": "...", "importance": "high", "how_to_develop": "..."}}
    ],
    "interview_tips": ["tip1", "tip2", "tip3"],
    "action_items": ["action1", "action2"]
  }}
}}"""

    messages = [
        {"role": "system", "content": "You are a professional career coach and resume expert. Provide detailed, actionable coaching. Return only valid JSON."},
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.default_model,  # Use GPT-4 for quality coaching
        temperature=0.7,
        max_tokens=3000,  # Allow longer response for detailed coaching
        response_format={"type": "json_object"}
    )

    return json.loads(response)


async def tailor_resume(
    resume_data: Dict[str, Any],
    job_description: str,
    level: str = "keyword"
) -> Dict[str, Any]:
    """
    Main function to tailor a resume based on the selected level.

    Args:
        resume_data: Parsed resume JSON
        job_description: The job posting text
        level: One of "keyword", "rewrite", or "coaching"

    Returns:
        dict: Tailored resume and insights

    Raises:
        HTTPException: If level is invalid
    """
    if level == "keyword":
        result = await tailor_resume_keyword_optimization(resume_data, job_description)
    elif level == "rewrite":
        result = await tailor_resume_full_rewrite(resume_data, job_description)
    elif level == "coaching":
        result = await tailor_resume_coaching_mode(resume_data, job_description)
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid tailoring level: {level}. Must be one of: keyword, rewrite, coaching"
        )

    # Score the tailored result
    tailored_data = result.get("tailored_resume", resume_data)
    score = await score_resume_fn(tailored_data, job_description)
    result["score"] = score

    return result

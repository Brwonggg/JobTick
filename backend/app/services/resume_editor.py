"""
Resume editor service - section-by-section suggestions with explanations
and iterative optimization via scoring.
"""
import json
from typing import Dict, Any, List

from app.services.openai_service import openai_service
from app.services.resume_scoring import score_resume


async def generate_section_suggestions(
    resume_data: Dict[str, Any],
    job_description: str
) -> List[Dict[str, str]]:
    """
    Generate per-section improvement suggestions with explanations.

    Returns a list of suggestion items, each with:
    - section: which part of the resume
    - original: the current text
    - suggested: the improved text
    - explanation: WHY the change was made
    - impact: expected impact (e.g. "Improves ATS keyword match")
    """
    prompt = f"""You are an expert resume editor. Analyze this resume against the job description
and provide specific, section-by-section improvement suggestions.

Job Description:
{job_description}

Current Resume:
{json.dumps(resume_data, indent=2)}

For each section that can be improved, provide a suggestion. Focus on:
1. Experience bullet points - make them more impactful and relevant
2. Skills - add missing relevant skills, reorder for relevance
3. Projects - rephrase bullet points to sound relevant to the target role

Return JSON with:
{{
  "suggestions": [
    {{
      "section": "experience_0_achievements",
      "original": "the current text",
      "suggested": "the improved text",
      "explanation": "Why this change improves the resume",
      "impact": "ATS keyword match" or "Readability" or "Relevance" or "Impact"
    }}
  ]
}}

Rules:
- Only suggest changes that genuinely improve the resume for this specific job
- Keep suggestions truthful - enhance presentation, never fabricate
- Provide 3-8 suggestions, prioritized by impact
- Be specific about what changed and why
- Do NOT add explanatory phrases like "demonstrating X" or "aligning with Y" to suggestions
- Do NOT end bullet points with periods
- Do NOT suggest adding a summary or objective section
- Do NOT suggest adding coursework or subjects to education - only GPA or honours if relevant"""

    messages = [
        {
            "role": "system",
            "content": "You are a professional resume editor. Provide specific, actionable suggestions with clear explanations. Return only valid JSON."
        },
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.default_model,
        temperature=0.6,
        max_tokens=3000,
        response_format={"type": "json_object"}
    )

    parsed = json.loads(response)
    suggestions = parsed.get("suggestions", [])
    # Hard-enforce: never suggest summary/objective or education changes
    suggestions = [
        s for s in suggestions
        if not s.get("section", "").startswith("summary")
        and not s.get("section", "").startswith("objective")
        and not s.get("section", "").startswith("education")
    ]
    return suggestions


async def optimize_with_scoring(
    resume_data: Dict[str, Any],
    job_description: str,
    num_candidates: int = 3
) -> Dict[str, Any]:
    """
    Generate multiple resume versions, score each, return the best.

    Creates num_candidates variations using different optimization strategies,
    scores each on ATS + readability, and returns the highest-scoring version.
    """
    strategies = [
        {
            "name": "keyword_focused",
            "instruction": "Maximize ATS keyword matches while maintaining natural language. Prioritize adding missing keywords from the job description into experience descriptions and skills."
        },
        {
            "name": "impact_focused",
            "instruction": "Maximize impact and readability. Rewrite bullet points to lead with strong action verbs, include quantifiable results, and tell a clear story of achievements."
        },
        {
            "name": "balanced",
            "instruction": "Balance ATS optimization with human readability. Add relevant keywords naturally, strengthen bullet points with metrics, and ensure the resume flows well for a human reviewer."
        },
    ]

    candidates = []

    for strategy in strategies[:num_candidates]:
        prompt = f"""You are an expert resume optimizer. Rewrite this resume using the following strategy:

Strategy: {strategy['instruction']}

Job Description:
{job_description}

Current Resume:
{json.dumps(resume_data, indent=2)}

Return JSON with:
{{
  "optimized_resume": {{...the rewritten resume in the same schema...}},
  "strategy_used": "{strategy['name']}",
  "key_changes": ["change1", "change2", "change3"]
}}

Rules:
- Keep the same JSON schema as the input resume
- Be truthful - enhance presentation, never fabricate experience
- Make meaningful changes, not just word swaps"""

        messages = [
            {
                "role": "system",
                "content": "You are a professional resume optimizer. Return only valid JSON."
            },
            {"role": "user", "content": prompt}
        ]

        response = await openai_service.chat_completion(
            messages=messages,
            model=openai_service.default_model,
            temperature=0.7,
            max_tokens=2500,
            response_format={"type": "json_object"}
        )

        parsed = json.loads(response)
        optimized = parsed.get("optimized_resume", resume_data)

        # Score this candidate
        score_result = await score_resume(optimized, job_description)

        candidates.append({
            "resume": optimized,
            "strategy": strategy["name"],
            "key_changes": parsed.get("key_changes", []),
            "score": score_result,
        })

    # Return the best-scoring candidate
    best = max(candidates, key=lambda c: c["score"]["combined_score"])

    return {
        "optimized_resume": best["resume"],
        "strategy_used": best["strategy"],
        "key_changes": best["key_changes"],
        "score": best["score"],
        "all_candidates": [
            {
                "strategy": c["strategy"],
                "combined_score": c["score"]["combined_score"],
                "ats_score": c["score"]["ats_score"],
                "readability_score": c["score"]["readability_score"],
            }
            for c in candidates
        ],
    }

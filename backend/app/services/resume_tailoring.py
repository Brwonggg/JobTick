import json
import re
from typing import Dict, Any, Optional
from fastapi import HTTPException
import httpx

from app.services.openai_service import openai_service
from app.services.resume_scoring import score_resume as score_resume_fn


async def _fetch_web_context(company_name: str, job_title: str) -> str:
    """Fetch live web data about a company's hiring culture and values via Jina."""
    parts = []
    async with httpx.AsyncClient(timeout=10.0) as client:
        # 1. Search for company hiring culture and values
        try:
            query = f"{company_name} hiring culture values engineering team"
            res = await client.get(
                f"https://s.jina.ai/{query}",
                headers={"Accept": "text/plain"},
            )
            if res.status_code == 200:
                parts.append(f"Company Research:\n{res.text[:5000]}")
        except Exception:
            pass

        # 2. Search for role-specific hiring patterns
        try:
            query = f"{company_name} {job_title} interview hiring what they look for"
            res = await client.get(
                f"https://s.jina.ai/{query}",
                headers={"Accept": "text/plain"},
            )
            if res.status_code == 200:
                parts.append(f"Role Hiring Patterns:\n{res.text[:3000]}")
        except Exception:
            pass

    return "\n\n".join(parts)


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
    # Research company and hiring intelligence
    company_context = await _research_company(job_description)
    intelligence_section = ""
    if company_context:
        intelligence_section = f"\nHiring Intelligence:\n{company_context}\n\nUse this intelligence to identify the most critical keywords and avoid red flags.\n"

    prompt = f"""You are an ATS (Applicant Tracking System) optimization expert.

Job Description:
{job_description}
{intelligence_section}
Current Resume:
{json.dumps(resume_data, indent=2)}

Task: Optimize this resume for ATS by:
1. Identifying key skills and keywords from the job description
2. Highlighting matching skills in the resume
3. Suggesting where to add relevant keywords naturally
4. Maintaining honesty - don't add false skills
5. Do NOT append explanatory commentary like "demonstrating X" or "aligning with Y" to bullet points
6. Do NOT end bullet points with a period
7. ENTRY SELECTION: If the resume has MORE than 3 experience entries, select ONLY the TOP 3 most relevant for this job. If MORE than 3 project entries, select ONLY the TOP 3 most relevant. If 3 or fewer, keep all.
8. BULLET SELECTION: Within each selected experience or project entry, select ONLY the TOP 3 most impactful bullet points. If 3 or fewer, keep all. Rephrase selected bullets for ATS relevance.
9. Do NOT add a summary or objective section
10. Do NOT add periods after abbreviated months. Use "Aug" not "Aug.", "Sep" not "Sep.", etc.

Career Development Roadmap (CRITICAL):
Return EXACTLY 3 recommendations — one of each type:
- recommendations[0]: type "project"
- recommendations[1]: type "course"
- recommendations[2]: type "certification"

Each recommendation must be THE SINGLE HIGHEST-LEVERAGE action in its category — the one thing that, if completed, would most dramatically increase the candidate's chances of landing THIS specific role. Think: "If I could only do ONE project/course/cert to get this job, what would it be?"

RULES:
1. ONLY recommend skills the candidate does NOT already have. Check the resume first.
2. Each must be specific and named (exact course name, exact cert name, exact project description with tech stack).
3. For projects: describe EXACTLY what to build. Include the specific app/tool name, its core features (2-3 bullet points), the exact tech stack, and where to deploy/host it. The user should be able to start building TODAY with zero ambiguity. BAD: "Contribute to Meta's open-source projects on GitHub." GOOD: "Build a real-time team chat app with React, Socket.io, and Node.js — implement channels, direct messages, and file sharing — deploy on Vercel + Railway. This directly demonstrates the real-time collaboration skills this role requires."
4. Rationale MUST explain why THIS is the single most impactful action for THIS specific job at THIS company.
5. NEVER recommend something generic.

Return JSON with:
{{
  "tailored_resume": {{...updated resume...}},
  "insights": {{
    "matched_keywords": ["keyword1", "keyword2"],
    "suggested_additions": ["where to add keyword1", "where to add keyword2"],
    "ats_score": 85,
    "recommendations": [
      {{
        "item": "Build a Kubernetes-native microservices app with gRPC service mesh and deploy on GKE",
        "type": "project",
        "importance": "high",
        "rationale": "This SRE role at Google requires Kubernetes and microservices at scale — resume shows neither. This single project covers 4 of 6 listed requirements and produces a portfolio piece directly relevant to their infrastructure.",
        "action_step": "Follow cloud.google.com/kubernetes-engine/docs/tutorials and build a 3-service app with gRPC communication",
        "time_investment": "3-4 weeks",
        "priority": 1
      }},
      {{
        "item": "Complete 'Distributed Systems' on MIT OpenCourseWare (6.824)",
        "type": "course",
        "importance": "high",
        "rationale": "The role explicitly requires 'distributed systems at scale' — this is the gold standard course. Completing it fills the biggest knowledge gap on the resume and signals deep systems understanding.",
        "action_step": "Enroll at ocw.mit.edu/courses/6-824-distributed-computer-systems-engineering",
        "time_investment": "6-8 weeks",
        "priority": 2
      }},
      {{
        "item": "Earn 'Certified Kubernetes Administrator (CKA)' from CNCF",
        "type": "certification",
        "importance": "high",
        "rationale": "Kubernetes is listed as a core requirement and resume has zero K8s experience. CKA is the industry-recognized cert that immediately validates production-level K8s skills to hiring managers.",
        "action_step": "Register at training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka",
        "time_investment": "4-6 weeks",
        "priority": 3
      }}
    ]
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


async def _extract_company_and_title(job_description: str) -> tuple:
    """Quick extraction of company name and job title from a job description."""
    # Try simple regex patterns first before using AI
    company = None
    title = None
    lines = job_description.strip().split("\n")
    for line in lines[:10]:
        line = line.strip()
        if not company and re.search(r'\b(at|@)\s+(.+)', line, re.IGNORECASE):
            match = re.search(r'\b(?:at|@)\s+(.+)', line, re.IGNORECASE)
            if match:
                company = match.group(1).strip().rstrip(".,;:")
        if not title and any(kw in line.lower() for kw in ["engineer", "developer", "manager", "analyst", "designer", "scientist", "lead"]):
            title = line.strip().rstrip(".,;:")
    return company, title


async def _research_company(job_description: str) -> str:
    """
    Extract company name from job description and research its mission,
    values, culture, hiring intelligence, and what makes candidates succeed or fail.
    Uses live web search to ground intelligence in real data.
    Returns a company context string to feed into the tailoring prompt.
    """
    try:
        # Step 1: Extract company name and title for web search
        company_name, job_title = await _extract_company_and_title(job_description)

        # Step 2: Fetch live web data if we have a company name
        web_context = ""
        if company_name:
            web_context = await _fetch_web_context(company_name, job_title or "software engineer")

        web_section = ""
        if web_context:
            web_section = f"""

LIVE WEB RESEARCH (use this as your primary source — it contains real, current data):
{web_context}

Base your response primarily on the web research above. Only fall back on general knowledge for fields not covered by the research."""

        prompt = f"""From this job description, identify the company and provide everything you know about them AND about what makes applications succeed or fail for this type of role.

Job Description:
{job_description}
{web_section}

Return JSON with:
{{
  "company_name": "string or null if not identifiable",
  "industry": "string",
  "mission": "company mission statement or summary",
  "values": ["value1", "value2"],
  "culture": "description of work culture and what they value in employees",
  "tech_stack": ["known technologies they use"],
  "hiring_style": "what they typically look for in candidates based on their reputation",
  "tips": "specific advice for tailoring a resume for this company",
  "ats_keywords_to_include": ["exact keyword phrases that ATS systems for this role would scan for"],
  "common_rejection_reasons": ["why candidates typically get rejected for this type of role at this type of company"],
  "recruiter_priorities": ["what recruiters screening for this role care about most, in priority order"],
  "red_flags_to_avoid": ["resume patterns, phrases, or formatting that would cause filtering or rejection"],
  "differentiators": ["what makes a candidate stand out vs blend in for this role and company"],
  "industry_norms": "what resumes in this industry and role level typically look like, expected length, tone, and conventions"
}}

Use your full knowledge of hiring practices, recruiter preferences, ATS systems, and company reputations. Even if the company is not identifiable, provide thorough hiring intelligence for the role type and industry."""

        messages = [
            {"role": "system", "content": "You are a hiring intelligence expert and career research analyst. You have deep knowledge of companies, ATS systems, recruiter screening patterns, common rejection reasons, and what makes candidates stand out in applications. Return only valid JSON."},
            {"role": "user", "content": prompt}
        ]

        response = await openai_service.chat_completion(
            messages=messages,
            model=openai_service.cheap_model,
            temperature=0.4,
            response_format={"type": "json_object"}
        )

        research = json.loads(response)

        # Build context string
        parts = []
        if research.get("company_name"):
            parts.append(f"Company: {research['company_name']}")
        if research.get("industry"):
            parts.append(f"Industry: {research['industry']}")
        if research.get("mission"):
            parts.append(f"Mission: {research['mission']}")
        if research.get("values"):
            parts.append(f"Values: {', '.join(research['values'])}")
        if research.get("culture"):
            parts.append(f"Culture: {research['culture']}")
        if research.get("hiring_style"):
            parts.append(f"Hiring style: {research['hiring_style']}")
        if research.get("tips"):
            parts.append(f"Tips: {research['tips']}")
        if research.get("ats_keywords_to_include"):
            parts.append(f"Critical ATS keywords: {', '.join(research['ats_keywords_to_include'])}")
        if research.get("common_rejection_reasons"):
            parts.append(f"Common rejection reasons: {', '.join(research['common_rejection_reasons'])}")
        if research.get("recruiter_priorities"):
            parts.append(f"Recruiter priorities: {', '.join(research['recruiter_priorities'])}")
        if research.get("red_flags_to_avoid"):
            parts.append(f"Red flags to avoid: {', '.join(research['red_flags_to_avoid'])}")
        if research.get("differentiators"):
            parts.append(f"What makes candidates stand out: {', '.join(research['differentiators'])}")
        if research.get("industry_norms"):
            parts.append(f"Industry resume norms: {research['industry_norms']}")

        return "\n".join(parts) if parts else ""
    except Exception:
        return ""


async def tailor_resume_full_rewrite(
    resume_data: Dict[str, Any],
    job_description: str,
    learning_context: str = ""
) -> Dict[str, Any]:
    """
    Level 2: Full Rewrite with Company Research
    - Research the company's mission, values, culture
    - Analyze job requirements deeply
    - Rewrite experience descriptions to match role and company
    - Emphasize relevant skills
    - Optimize for both ATS and human reviewers
    - Uses GPT-4 for quality

    Args:
        resume_data: Parsed resume JSON
        job_description: The job posting text

    Returns:
        dict: Contains 'tailored_resume' and 'insights'
    """
    # Step 1: Research the company
    company_context = await _research_company(job_description)

    company_section = ""
    if company_context:
        company_section = f"""
## Company & Hiring Intelligence
{company_context}

Use this intelligence to:
- Mirror exact ATS keywords naturally throughout the resume
- Align language and tone with the company's values and culture
- Emphasize experiences that resonate with their mission
- Avoid patterns listed as red flags or common rejection reasons
- Prioritize what recruiters in this field care about most
- Frame achievements to match what differentiates successful candidates
- Follow industry resume norms and conventions
"""

    learning_section = ""
    if learning_context:
        learning_section = f"""
## Learning from Past Applications
{learning_context}

Use these insights to avoid patterns that led to rejections and emphasize patterns that led to interviews/offers.
"""

    prompt = f"""You are an expert resume writer and career strategist specializing in tailoring resumes for specific jobs and companies.

## Job Description
{job_description}
{company_section}{learning_section}
## Current Resume
{json.dumps(resume_data, indent=2)}

## Task
Rewrite this resume to maximize the candidate's chances of getting an interview:

1. **ATS Optimization**: Ensure key terms from the job description appear naturally in the resume. Mirror the job posting's exact phrasing where the candidate has matching experience.
2. **Company Alignment**: Phrase achievements using language that aligns with the company's values and culture. Show the candidate would be a cultural fit.
3. **Impact-First Bullet Points**: Rewrite every bullet point to lead with measurable impact (numbers, percentages, outcomes). Use strong action verbs.
4. **Skills Reordering**: Put the most relevant skills first. Remove or deprioritize skills not relevant to this role.
5. **Experience Reframing**: Rewrite experience descriptions to emphasize the aspects most relevant to the target role, even if they were secondary responsibilities.
6. **Human Appeal**: Beyond ATS, make the resume compelling for the hiring manager. Tell a coherent career story that leads naturally to this role.
7. **Truthfulness**: Enhance presentation and framing, but never fabricate experiences, skills, or metrics.
8. **Bullet Point Style**: Do NOT append explanatory commentary like "demonstrating X", "aligning with Y", or "showcasing Z" to bullet points. Let achievements speak for themselves — recruiters infer the value.
9. **No Trailing Periods**: Do NOT end bullet points with a period. Resume bullets omit trailing periods.
10. **Entry Selection**: If the resume has MORE than 3 experience entries, select ONLY the TOP 3 most relevant for this role. If MORE than 3 project entries, select ONLY the TOP 3 most relevant. If 3 or fewer, keep all.
11. **Bullet Selection**: Within each selected experience or project entry, select ONLY the TOP 3 most impactful and job-relevant bullet points. If 3 or fewer, keep all. Rephrase the selected bullets to maximize impact.
12. **No Summary**: Do NOT add a summary or objective section. If one exists, remove it.
13. **Date Format**: Do NOT add periods after abbreviated months. Use "Aug" not "Aug.", "Sep" not "Sep.", etc.

## Career Development Roadmap (CRITICAL)
Return EXACTLY 3 recommendations — one of each type:
- recommendations[0]: type "project"
- recommendations[1]: type "course"
- recommendations[2]: type "certification"

Each recommendation must be THE SINGLE HIGHEST-LEVERAGE action in its category — the one thing that, if completed, would most dramatically increase the candidate's chances of landing THIS specific role. Think: "If I could only do ONE project/course/cert to get this job, what would it be?"

RULES:
1. ONLY recommend skills/technologies the candidate does NOT already have. Check the resume first.
2. Each must be specific and named (exact course name, exact cert name, exact project with tech stack).
3. For projects: describe EXACTLY what to build. Include the specific app/tool name, its core features (2-3 bullet points), the exact tech stack, and where to deploy/host it. The user should be able to start building TODAY with zero ambiguity. BAD: "Contribute to Meta's open-source projects on GitHub." GOOD: "Build a real-time team chat app with React, Socket.io, and Node.js — implement channels, direct messages, and file sharing — deploy on Vercel + Railway. This directly demonstrates the real-time collaboration skills this role requires."
4. Rationale MUST explain why THIS is the single most impactful action for THIS specific job at THIS company.
5. NEVER recommend something generic.

## Output Format
The tailored_resume MUST use the exact same JSON structure as the input resume.

Return JSON with:
{{
  "tailored_resume": {{...completely rewritten resume with same structure...}},
  "insights": {{
    "company_name": "identified company name or null",
    "key_changes": ["change1", "change2", "change3"],
    "match_score": 92,
    "strengths": ["strength1", "strength2"],
    "recommendations": [
      {{
        "item": "Build a Kubernetes-native microservices app with gRPC service mesh and deploy on GKE",
        "type": "project",
        "importance": "high",
        "rationale": "This SRE role at Google requires Kubernetes and microservices at scale — resume shows neither. This single project covers 4 of 6 listed requirements and produces a portfolio piece directly relevant to their infrastructure.",
        "action_step": "Follow cloud.google.com/kubernetes-engine/docs/tutorials and build a 3-service app with gRPC communication",
        "time_investment": "3-4 weeks",
        "priority": 1
      }},
      {{
        "item": "Complete 'Distributed Systems' on MIT OpenCourseWare (6.824)",
        "type": "course",
        "importance": "high",
        "rationale": "The role explicitly requires 'distributed systems at scale' — this is the gold standard course. Completing it fills the biggest knowledge gap on the resume and signals deep systems understanding.",
        "action_step": "Enroll at ocw.mit.edu/courses/6-824-distributed-computer-systems-engineering",
        "time_investment": "6-8 weeks",
        "priority": 2
      }},
      {{
        "item": "Earn 'Certified Kubernetes Administrator (CKA)' from CNCF",
        "type": "certification",
        "importance": "high",
        "rationale": "Kubernetes is listed as a core requirement and resume has zero K8s experience. CKA is the industry-recognized cert that immediately validates production-level K8s skills to hiring managers.",
        "action_step": "Register at training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka",
        "time_investment": "4-6 weeks",
        "priority": 3
      }}
    ],
    "ats_keywords_added": ["keyword1", "keyword2"],
    "company_alignment_notes": "how the resume was aligned to the company"
  }}
}}"""

    messages = [
        {"role": "system", "content": "You are a professional resume writer and career strategist with deep expertise in ATS optimization, hiring psychology, and company research. You craft resumes that pass ATS systems AND impress human reviewers. Return only valid JSON."},
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.default_model,
        temperature=0.5,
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
    # Research company and hiring intelligence
    company_context = await _research_company(job_description)
    intelligence_section = ""
    if company_context:
        intelligence_section = f"\nCompany & Hiring Intelligence:\n{company_context}\n"

    prompt = f"""You are a professional career coach providing personalized resume coaching.

Job Description:
{job_description}
{intelligence_section}
Current Resume:
{json.dumps(resume_data, indent=2)}

Task: Provide comprehensive coaching:
1. Rewrite the resume for maximum impact
2. Explain WHY each change was made
3. Identify skill gaps and how to address them
4. Provide interview preparation tips
5. Suggest career development actions
6. Do NOT append explanatory commentary like "demonstrating X" or "aligning with Y" to bullet points
7. Do NOT end bullet points with a period
8. ENTRY SELECTION: If the resume has MORE than 3 experience entries, select ONLY the TOP 3 most relevant for this job. If MORE than 3 project entries, select ONLY the TOP 3 most relevant. If 3 or fewer, keep all.
9. BULLET SELECTION: Within each selected experience or project entry, select ONLY the TOP 3 most impactful bullet points. If 3 or fewer, keep all. Rephrase selected bullets for maximum impact.
10. Do NOT add a summary or objective section
11. Do NOT add periods after abbreviated months. Use "Aug" not "Aug.", "Sep" not "Sep.", etc.

Career Development Roadmap (CRITICAL):
Return EXACTLY 3 recommendations — one of each type:
- recommendations[0]: type "project"
- recommendations[1]: type "course"
- recommendations[2]: type "certification"

Each recommendation must be THE SINGLE HIGHEST-LEVERAGE action in its category — the one thing that, if completed, would most dramatically increase the candidate's chances of landing THIS specific role. Think: "If I could only do ONE project/course/cert to get this job, what would it be?"

RULES:
1. ONLY recommend skills the candidate does NOT already have. Check the resume first.
2. Each must be specific and named (exact course name, exact cert name, exact project with tech stack).
3. For projects: describe EXACTLY what to build. Include the specific app/tool name, its core features (2-3 bullet points), the exact tech stack, and where to deploy/host it. The user should be able to start building TODAY with zero ambiguity. BAD: "Contribute to Meta's open-source projects on GitHub." GOOD: "Build a real-time team chat app with React, Socket.io, and Node.js — implement channels, direct messages, and file sharing — deploy on Vercel + Railway. This directly demonstrates the real-time collaboration skills this role requires."
4. Rationale MUST explain why THIS is the single most impactful action for THIS specific job at THIS company.
5. NEVER recommend something generic.

Return JSON with:
{{
  "tailored_resume": {{...rewritten resume...}},
  "insights": {{
    "match_score": 95,
    "strengths": ["strength1", "strength2"],
    "areas_for_improvement": ["area1", "area2"],
    "recommendations": [
      {{
        "item": "Build a Kubernetes-native microservices app with gRPC service mesh and deploy on GKE",
        "type": "project",
        "importance": "high",
        "rationale": "This SRE role at Google requires Kubernetes and microservices at scale — resume shows neither. This single project covers 4 of 6 listed requirements and produces a portfolio piece directly relevant to their infrastructure.",
        "action_step": "Follow cloud.google.com/kubernetes-engine/docs/tutorials and build a 3-service app with gRPC communication",
        "time_investment": "3-4 weeks",
        "priority": 1
      }},
      {{
        "item": "Complete 'Distributed Systems' on MIT OpenCourseWare (6.824)",
        "type": "course",
        "importance": "high",
        "rationale": "The role explicitly requires 'distributed systems at scale' — this is the gold standard course. Completing it fills the biggest knowledge gap on the resume and signals deep systems understanding.",
        "action_step": "Enroll at ocw.mit.edu/courses/6-824-distributed-computer-systems-engineering",
        "time_investment": "6-8 weeks",
        "priority": 2
      }},
      {{
        "item": "Earn 'Certified Kubernetes Administrator (CKA)' from CNCF",
        "type": "certification",
        "importance": "high",
        "rationale": "Kubernetes is listed as a core requirement and resume has zero K8s experience. CKA is the industry-recognized cert that immediately validates production-level K8s skills to hiring managers.",
        "action_step": "Register at training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka",
        "time_investment": "4-6 weeks",
        "priority": 3
      }}
    ]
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
        temperature=0.5,
        max_tokens=4000,  # Allow longer response for detailed coaching
        response_format={"type": "json_object"}
    )

    return json.loads(response)


async def tailor_resume(
    resume_data: Dict[str, Any],
    job_description: str,
    level: str = "keyword",
    learning_context: str = ""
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
        result = await tailor_resume_full_rewrite(resume_data, job_description, learning_context)
    elif level == "coaching":
        result = await tailor_resume_coaching_mode(resume_data, job_description)
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid tailoring level: {level}. Must be one of: keyword, rewrite, coaching"
        )

    # Hard-enforce: never include summary or objective
    tailored_data = result.get("tailored_resume", resume_data)
    tailored_data.pop("summary", None)
    tailored_data.pop("objective", None)

    # Hard-enforce: validate tailored entries are from the original resume
    # Allow AI to select top 3 entries and top 3 bullets, but prevent fabrication
    for section in ("experience", "projects"):
        originals = resume_data.get(section, [])
        tailored = tailored_data.get(section, [])

        key_field = "company" if section == "experience" else "name"

        # Build set of original entry keys for validation
        original_keys = set()
        for orig_item in originals:
            key = (orig_item.get(key_field, "") or "").strip().lower()
            if key:
                original_keys.add(key)

        # Keep only entries that exist in the original (prevent fabrication)
        validated = []
        for t_item in tailored:
            key = (t_item.get(key_field, "") or "").strip().lower()
            if key in original_keys:
                validated.append(t_item)

        # Cap at 3 entries (safety net for top-3 selection)
        tailored_data[section] = validated[:3]

    # Hard-enforce: never modify education
    tailored_data["education"] = resume_data.get("education", [])

    # Hard-enforce: normalize recommendations to structured objects
    insights = result.get("insights", {})
    recs = insights.get("recommendations", [])
    normalized = []
    for rec in recs:
        if isinstance(rec, str):
            normalized.append({
                "item": rec,
                "type": "skill",
                "importance": "medium",
                "rationale": rec,
                "action_step": "",
                "time_investment": "",
                "priority": len(normalized) + 1
            })
        elif isinstance(rec, dict):
            normalized.append(rec)
    if normalized:
        insights["recommendations"] = normalized

    # Score the tailored result
    score = await score_resume_fn(tailored_data, job_description)
    result["score"] = score

    return result

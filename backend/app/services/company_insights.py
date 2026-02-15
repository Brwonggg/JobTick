"""
Service for generating AI-powered company intelligence.
"""
import json
from app.services.openai_service import openai_service


async def generate_company_insights(job) -> dict:
    """
    Generate structured company intelligence from a job listing.

    Returns org structure, key people, networking strategies —
    information NOT already in the job listing itself.
    """
    job_info = f"""
Job Title: {job.title}
Company: {job.company}
Location: {job.location or 'Not specified'}
Job Type: {job.job_type or 'Not specified'}
Description: {job.description or 'Not provided'}
Requirements: {job.requirements or 'Not provided'}
Skills: {', '.join(job.skills) if job.skills else 'Not specified'}
"""

    messages = [
        {
            "role": "system",
            "content": (
                "You are a company research analyst helping job seekers understand a company's "
                "internal structure, key people, and networking opportunities. "
                "Based on a job listing, infer realistic company intelligence. "
                "Be specific and actionable. Return valid JSON only."
            )
        },
        {
            "role": "user",
            "content": f"""Based on this job listing, generate company intelligence in this exact JSON format.
Infer realistic details based on the company name, role, and industry.

{{
  "company_structure": {{
    "type": "e.g. Startup, SME, Corporate, Agency, etc.",
    "team_size_estimate": "e.g. Small (5-20), Medium (20-100), Large (100+)",
    "reporting_chain": ["Your Role title", "Direct Manager title", "Department Head title", "C-Level title"]
  }},
  "departments": [
    {{
      "name": "Department name",
      "description": "What this department does (1 sentence)",
      "key_roles": ["Role 1", "Role 2", "Role 3"]
    }}
  ],
  "key_people": [
    {{
      "role": "e.g. Hiring Manager",
      "likely_title": "e.g. Engineering Manager",
      "how_to_reach": "Specific LinkedIn search query or approach",
      "cold_email_tip": "1-2 sentence email approach"
    }}
  ],
  "referral_strategy": {{
    "where_to_find": "Where to find people who work here",
    "how_to_approach": "Best way to ask for a referral",
    "message_template": "A short template message to send"
  }},
  "networking_tips": "3-4 specific, actionable networking tips for getting into this company"
}}

Include 3-5 departments and 2-3 key people to reach out to.
The reporting_chain should have 3-4 levels from the applied role up to C-level.

Job Listing:
{job_info}"""
        }
    ]

    try:
        response = await openai_service.chat_completion(
            messages=messages,
            model=openai_service.cheap_model,
            temperature=0.7,
            response_format={"type": "json_object"}
        )
        return json.loads(response)
    except Exception:
        # Fallback: generate mock intelligence from available job data
        return _generate_fallback_insights(job)


def _generate_fallback_insights(job) -> dict:
    """Generate realistic mock company intelligence when AI is unavailable."""
    title = job.title or "Employee"
    company = job.company or "Company"

    return {
        "company_structure": {
            "type": "SME" if "startup" in company.lower() else "Corporate",
            "team_size_estimate": "Medium (20-100)",
            "reporting_chain": [
                title,
                f"Senior {title}",
                f"Head of Department",
                "Chief Executive Officer"
            ]
        },
        "departments": [
            {
                "name": "Engineering",
                "description": f"Builds and maintains {company}'s core products and infrastructure.",
                "key_roles": ["Software Engineer", "Tech Lead", "DevOps Engineer"]
            },
            {
                "name": "Product",
                "description": "Defines product strategy, roadmap, and user experience.",
                "key_roles": ["Product Manager", "UX Designer", "Business Analyst"]
            },
            {
                "name": "People & Culture",
                "description": "Manages recruitment, onboarding, and employee development.",
                "key_roles": ["HR Manager", "Talent Acquisition Specialist", "People Partner"]
            },
            {
                "name": "Marketing",
                "description": "Drives brand awareness, demand generation, and content strategy.",
                "key_roles": ["Marketing Manager", "Content Strategist", "Growth Lead"]
            }
        ],
        "key_people": [
            {
                "role": "Hiring Manager",
                "likely_title": f"Engineering Manager at {company}",
                "how_to_reach": f"Search LinkedIn: \"{company}\" AND \"Engineering Manager\" AND \"{job.location or 'Singapore'}\"",
                "cold_email_tip": f"Mention your interest in the {title} role and ask about team culture and current projects."
            },
            {
                "role": "Recruiter",
                "likely_title": f"Talent Acquisition at {company}",
                "how_to_reach": f"Search LinkedIn: \"{company}\" AND (\"Recruiter\" OR \"Talent Acquisition\")",
                "cold_email_tip": "Keep it brief — express enthusiasm for the role and attach your tailored resume."
            },
            {
                "role": "Team Member",
                "likely_title": f"Senior {title} at {company}",
                "how_to_reach": f"Search LinkedIn: \"{company}\" AND \"{title}\"",
                "cold_email_tip": "Ask about their day-to-day experience and what they enjoy most about working there."
            }
        ],
        "referral_strategy": {
            "where_to_find": f"LinkedIn (search current employees at {company}), tech meetups in {job.location or 'your area'}, alumni networks, and industry Slack/Discord communities.",
            "how_to_approach": "Connect first, engage with their posts for a week, then send a personalized message mentioning a specific project or post of theirs.",
            "message_template": f"Hi [Name], I came across your profile while researching {company}. I'm really interested in the {title} role and would love to hear about your experience on the team. Would you be open to a quick 15-min chat? Happy to work around your schedule!"
        },
        "networking_tips": f"1. Follow {company}'s LinkedIn page and engage with their posts to get noticed. 2. Attend industry meetups and events in {job.location or 'your area'} where employees might be present. 3. Check if {company} has a tech blog or engineering blog — reference specific articles in your outreach. 4. Look for {company} employees in relevant GitHub repos or open-source projects to find natural conversation starters."
    }

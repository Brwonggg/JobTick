"""
Service for generating AI-powered company intelligence.
"""
import json
import httpx
from app.services.openai_service import openai_service
from app.core.config import settings


async def _fetch_apollo_contacts(company_name: str) -> dict:
    """
    Fetch real employee contacts from Apollo.io People Search API.
    Returns {"key_people": [...], "departments": [...], "company_website": str|None}
    or empty dict if unavailable.
    """
    if not settings.APOLLO_API_KEY:
        return {}

    try:
        async with httpx.AsyncClient() as client:
            response = await client.post(
                "https://api.apollo.io/v1/mixed_people/search",
                headers={"x-api-key": settings.APOLLO_API_KEY, "Content-Type": "application/json"},
                json={"q_organization_name": company_name, "per_page": 10},
                timeout=10.0
            )
            response.raise_for_status()
            data = response.json()

        key_people = []
        dept_map = {}
        company_website = None

        for person in data.get("people", []):
            name = f"{person.get('first_name', '')} {person.get('last_name', '')}".strip()
            title = person.get("title", "")
            linkedin = person.get("linkedin_url", "")
            email = person.get("email", "")
            if not name or not title:
                continue

            # Extract company website from org data (no extra API call)
            if not company_website:
                org = person.get("organization", {})
                if org and org.get("website_url"):
                    company_website = org["website_url"]

            key_people.append({
                "role": title,
                "name": name,
                "likely_title": f"{title} at {company_name}",
                "linkedin_url": linkedin or None,
                "email": email or None,
                "linkedin_search": f"{company_name} {title}",
                "cold_email_tip": f"Reach out to {name} directly — mention the role you're applying for and one specific reason you're excited about {company_name}.",
                "is_real": True,
            })

            # Group into departments
            depts = person.get("departments", []) or ["Other"]
            for dept_name in depts:
                dept_map.setdefault(dept_name, []).append({
                    "name": name,
                    "role": title,
                    "linkedin_url": linkedin or None,
                    "linkedin_search": f"{company_name} {title}",
                    "is_real": True,
                })

        departments = [
            {"name": dept_name, "people": people}
            for dept_name, people in dept_map.items()
        ]

        return {
            "key_people": key_people,
            "departments": departments,
            "company_website": company_website,
        }
    except Exception:
        return {}


async def generate_company_insights(job, university=None) -> dict:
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
    if university:
        job_info += f"\nApplicant's University: {university}"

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
      "linkedin_search": "Specific LinkedIn search query to find this person (e.g. 'CompanyName Engineering Manager')",
      "cold_email_tip": "1-2 sentence email approach"
    }}
  ],
  "referral_strategy": {{
    "where_to_find": "Where to find people who work here",
    "how_to_approach": "Best way to ask for a referral",
    "message_template": "A short template message to send"
  }},
  "company_links": {{
    "engineering_blog": "URL of the company's known engineering/tech blog, or null if unknown"
  }},
  "alumni_search": {{
    "university": "The applicant's university if provided, or null",
    "linkedin_query": "LinkedIn search query to find alumni from that university at this company, or null"
  }},
  "networking_tips": "3-4 specific, actionable networking tips for getting into this company"
}}

Include 3-5 departments and 5-6 key people to reach out to.
Always include these roles in key_people: Hiring Manager, Technical Recruiter, Engineering Manager, Team Lead, and Senior Team Member.
The reporting_chain should have 3-4 levels from the applied role up to C-level.
If an applicant's university is provided, include an alumni_search with a LinkedIn query to find alumni from that university at the company.

Job Listing:
{job_info}"""
        }
    ]

    # Fetch real contacts from Apollo.io in parallel with AI generation
    apollo_data = await _fetch_apollo_contacts(job.company or "")

    try:
        response = await openai_service.chat_completion(
            messages=messages,
            model=openai_service.cheap_model,
            temperature=0.7,
            response_format={"type": "json_object"}
        )
        insights = json.loads(response)
    except Exception:
        # Fallback: generate mock intelligence from available job data
        insights = _generate_fallback_insights(job, university=university)

    # Override with real Apollo data if available
    if apollo_data:
        if apollo_data.get("key_people"):
            insights["key_people"] = apollo_data["key_people"]
        if apollo_data.get("departments"):
            insights["departments"] = apollo_data["departments"]
        if apollo_data.get("company_website"):
            insights.setdefault("company_links", {})["website"] = apollo_data["company_website"]

    return insights


def _generate_fallback_insights(job, university=None) -> dict:
    """Generate realistic mock company intelligence when AI is unavailable."""
    title = job.title or "Employee"
    company = job.company or "Company"

    return {
        "company_structure": {
            "type": "SME" if "startup" in company.lower() else "Corporate",
            "team_size_estimate": "Medium (20-100)",
            "hierarchy": {
                "role": "Chief Executive Officer",
                "department": None,
                "children": [
                    {
                        "role": "Chief Technology Officer",
                        "department": "Technology",
                        "children": [
                            {
                                "role": "Engineering Manager",
                                "department": "Engineering",
                                "children": [
                                    {
                                        "role": title,
                                        "department": "Engineering",
                                        "is_you": True,
                                        "children": []
                                    },
                                    {
                                        "role": f"Senior {title}",
                                        "department": "Engineering",
                                        "children": []
                                    }
                                ]
                            },
                            {
                                "role": "Tech Lead",
                                "department": "Engineering",
                                "children": []
                            }
                        ]
                    },
                    {
                        "role": "Chief Product Officer",
                        "department": "Product",
                        "children": [
                            {
                                "role": "Product Manager",
                                "department": "Product",
                                "children": []
                            },
                            {
                                "role": "UX Designer",
                                "department": "Product",
                                "children": []
                            }
                        ]
                    },
                    {
                        "role": "Head of People & Culture",
                        "department": "HR",
                        "children": [
                            {
                                "role": "Talent Acquisition Specialist",
                                "department": "HR",
                                "children": []
                            }
                        ]
                    }
                ]
            }
        },
        "departments": [
            {
                "name": "Engineering",
                "people": [
                    {"name": "Software Engineer", "role": "Software Engineer", "linkedin_search": f"{company} Software Engineer"},
                    {"name": "Tech Lead", "role": "Tech Lead", "linkedin_search": f"{company} Tech Lead"},
                    {"name": "DevOps Engineer", "role": "DevOps Engineer", "linkedin_search": f"{company} DevOps Engineer"}
                ]
            },
            {
                "name": "Data Analytics",
                "people": [
                    {"name": "Data Analyst", "role": "Data Analyst", "linkedin_search": f"{company} Data Analyst"},
                    {"name": "Data Scientist", "role": "Data Scientist", "linkedin_search": f"{company} Data Scientist"},
                    {"name": "Data Engineer", "role": "Data Engineer", "linkedin_search": f"{company} Data Engineer"}
                ]
            },
            {
                "name": "Business Intelligence",
                "people": [
                    {"name": "BI Analyst", "role": "BI Analyst", "linkedin_search": f"{company} BI Analyst"},
                    {"name": "BI Developer", "role": "BI Developer", "linkedin_search": f"{company} BI Developer"},
                    {"name": "BI Manager", "role": "BI Manager", "linkedin_search": f"{company} BI Manager"}
                ]
            },
            {
                "name": "Product",
                "people": [
                    {"name": "Product Manager", "role": "Product Manager", "linkedin_search": f"{company} Product Manager"},
                    {"name": "UX Designer", "role": "UX Designer", "linkedin_search": f"{company} UX Designer"},
                    {"name": "Business Analyst", "role": "Business Analyst", "linkedin_search": f"{company} Business Analyst"}
                ]
            },
            {
                "name": "People & Culture",
                "people": [
                    {"name": "HR Manager", "role": "HR Manager", "linkedin_search": f"{company} HR Manager"},
                    {"name": "Talent Acquisition", "role": "Talent Acquisition", "linkedin_search": f"{company} Talent Acquisition"},
                    {"name": "People Partner", "role": "People Partner", "linkedin_search": f"{company} People Partner"}
                ]
            },
            {
                "name": "Marketing",
                "people": [
                    {"name": "Marketing Manager", "role": "Marketing Manager", "linkedin_search": f"{company} Marketing Manager"},
                    {"name": "Content Strategist", "role": "Content Strategist", "linkedin_search": f"{company} Content Strategist"},
                    {"name": "Growth Lead", "role": "Growth Lead", "linkedin_search": f"{company} Growth Lead"}
                ]
            }
        ],
        "key_people": [
            {
                "role": "Hiring Manager",
                "likely_title": f"Engineering Manager at {company}",
                "linkedin_search": f"{company} Engineering Manager {job.location or 'Singapore'}",
                "cold_email_tip": f"Mention your interest in the {title} role and ask about team culture and current projects."
            },
            {
                "role": "Recruiter",
                "likely_title": f"Talent Acquisition at {company}",
                "linkedin_search": f"{company} Recruiter Talent Acquisition",
                "cold_email_tip": "Keep it brief — express enthusiasm for the role and attach your tailored resume."
            },
            {
                "role": "Technical Recruiter",
                "likely_title": f"Technical Recruiter at {company}",
                "linkedin_search": f"{company} Technical Recruiter {job.location or 'Singapore'}",
                "cold_email_tip": "Reference the specific job listing and mention one technical skill that aligns with the role requirements."
            },
            {
                "role": "Engineering Manager",
                "likely_title": f"Engineering Manager at {company}",
                "linkedin_search": f"{company} Engineering Manager {job.location or 'Singapore'}",
                "cold_email_tip": f"Ask about the engineering culture and what qualities they look for in a {title}."
            },
            {
                "role": "Team Lead",
                "likely_title": f"Team Lead at {company}",
                "linkedin_search": f"{company} Team Lead {title}",
                "cold_email_tip": "Ask about team structure and current projects the team is working on."
            },
            {
                "role": "Team Member",
                "likely_title": f"Senior {title} at {company}",
                "linkedin_search": f"{company} {title}",
                "cold_email_tip": "Ask about their day-to-day experience and what they enjoy most about working there."
            }
        ],
        "referral_strategy": {
            "alumni_search": f"{company} alumni",
            "department_search": f"{company} Engineering",
            "how_to_approach": "Connect first, engage with their posts for a week, then send a personalized message mentioning a specific project or post of theirs.",
            "message_template": f"Hi [Name], I came across your profile while researching {company}. I'm really interested in the {title} role and would love to hear about your experience on the team. Would you be open to a quick 15-min chat? Happy to work around your schedule!"
        },
        "company_links": {
            "engineering_blog": None
        },
        "alumni_search": {
            "university": university,
            "linkedin_query": f"{company} {university} alumni"
        } if university else None,
        "networking_tips": f"1. Follow {company}'s LinkedIn page and engage with their posts to get noticed. 2. Attend industry meetups and events in {job.location or 'your area'} where employees might be present. 3. Check if {company} has a tech blog or engineering blog — reference specific articles in your outreach. 4. Look for {company} employees in relevant GitHub repos or open-source projects to find natural conversation starters."
    }

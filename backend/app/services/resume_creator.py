"""
Resume Creator service - takes free-form text from multi-step form
and uses GPT-4o to structure it into a professional resume.
"""
import json
from fastapi import HTTPException
from app.services.openai_service import openai_service


async def create_resume_from_form(
    education_text: str,
    experience_text: str,
    projects_text: str,
    skills_text: str,
) -> dict:
    """
    Takes plain text from each form section and returns structured resume JSON
    matching the existing parsed_data format.
    """
    prompt = f"""You are a professional resume writer. The user has provided information about their background in four sections. Parse this into a structured, professional resume.

## User Input

### Education
{education_text}

### Experience
{experience_text}

### Projects
{projects_text}

### Technical Skills
{skills_text}

## Instructions
- Extract and structure ALL information provided
- For experience and projects, write strong bullet points that emphasize impact, metrics, and tools used
- Keep bullet points concise (one line each) and start with strong action verbs
- If the user mentions metrics or numbers, always include them
- Identify the discipline (tech, finance, healthcare, etc.) and use appropriate terminology
- For skills, categorize them appropriately (languages, frameworks, tools, libraries, or domain-specific categories)
- If dates are not provided, leave the dates field as an empty string "" — never use "Unknown" or placeholder text
- Return ONLY valid JSON matching the schema below

## Output Schema
{{
    "personal_info": {{
        "name": "string or null",
        "email": "string or null",
        "phone": "string or null",
        "location": "string or null",
        "linkedin": "string or null",
        "github": "string or null"
    }},
    "education": [
        {{
            "institution": "string",
            "degree": "string",
            "field": "string",
            "location": "string",
            "dates": "string",
            "achievements": ["string"]
        }}
    ],
    "experience": [
        {{
            "company": "string",
            "title": "string",
            "location": "string",
            "dates": "string",
            "description": "string",
            "achievements": ["string"]
        }}
    ],
    "projects": [
        {{
            "name": "string",
            "description": "string",
            "technologies": ["string"],
            "dates": "string",
            "achievements": ["string"]
        }}
    ],
    "skills": {{
        "technical": ["string"],
        "frameworks": ["string"],
        "tools": ["string"],
        "libraries": ["string"]
    }}
}}

Return only the JSON, no additional text."""

    messages = [
        {"role": "system", "content": "You are an expert resume writer. Parse user input into structured, professional resume data. Return only valid JSON."},
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.default_model,
        temperature=0.3,
        response_format={"type": "json_object"}
    )

    try:
        parsed_data = json.loads(response)
    except json.JSONDecodeError as e:
        raise HTTPException(
            status_code=500,
            detail="Failed to process resume data. Please try again."
        )

    # Validate response has expected structure
    if not isinstance(parsed_data, dict):
        raise HTTPException(
            status_code=500,
            detail="Invalid resume format returned. Please try again."
        )

    return parsed_data

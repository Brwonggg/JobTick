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
    personal_info_text: str = "",
) -> dict:
    """
    Takes plain text from each form section and returns structured resume JSON
    matching the existing parsed_data format.
    """
    # DEBUG: Log what we receive from frontend
    print("\n=== BACKEND DEBUG: RECEIVED FROM FRONTEND ===")
    print(f"Personal info text: {personal_info_text}")
    print(f"Personal info text length: {len(personal_info_text)}")
    print("=" * 50)

    prompt = f"""You are a professional resume writer. The user has provided information about their background. Parse this into a structured, professional resume.

## User Input

### Personal Information
{personal_info_text if personal_info_text else "Not provided"}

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
- CRITICAL: Extract personal_info from the "Personal Information" section. The name, email, phone, LinkedIn, and GitHub MUST be populated in the personal_info object. This is MANDATORY for every resume
- CRITICAL: PRESERVE ALL USER INPUT - Do NOT truncate, summarize, or remove any sentences or information provided by the user. Include EVERY sentence and detail exactly as written, even if it seems redundant
- CRITICAL: Correct all grammar, spelling, punctuation, and capitalization errors. Ensure the first letter of every sentence is capitalized. If the user writes in broken English, short forms, or informal language, rewrite it in fluent, professional English
- Expand all abbreviations and short forms (e.g., "SWE" → "Software Engineer", "ML" → "Machine Learning", "mgmt" → "management", "dev" → "developed", "inc" → "increased", "rev" → "revenue")
- If descriptions are short or vague, you may paraphrase them into stronger professional bullet points. But if descriptions are already detailed, preserve ALL content without removing any sentences
- For experience and projects, ensure ALL achievements and descriptions provided by the user appear in the output. Do NOT drop the second, third, or any subsequent sentences
- Start every bullet point with a strong past-tense action verb (e.g., Developed, Engineered, Implemented, Optimized, Spearheaded, Architected, Leveraged, Streamlined)
- Keep bullet points concise (one line each) but ensure ALL points from user input are included
- If the user mentions metrics or numbers, always include them. If percentages or figures can be reasonably inferred, include them
- CRITICAL DATE FORMAT: ALL dates must use this exact format: abbreviated month (NO period) + year, separated by en dash (–). Examples: "Aug 2022 – May 2023", "June 2020 – Present", "Jan 2021 – Dec 2021". Use 3-letter abbreviations (Jan, Feb, Mar, Apr, Aug, Sep, Oct, Nov, Dec) and full names for May, June, July. Always use en dash (–) not hyphen (-). Be consistent across ALL date fields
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

    # DEBUG: Log raw OpenAI response
    print("\n=== BACKEND DEBUG: OPENAI RAW RESPONSE ===")
    print(f"Response type: {type(response)}")
    print(f"Response: {response[:500] if isinstance(response, str) else response}")
    print("=" * 50)

    try:
        parsed_data = json.loads(response)

        # DEBUG: Log parsed data and specifically personal_info
        print("\n=== BACKEND DEBUG: PARSED DATA ===")
        print(f"Parsed data keys: {parsed_data.keys() if isinstance(parsed_data, dict) else 'NOT A DICT'}")
        print(f"Personal info: {parsed_data.get('personal_info', 'KEY NOT FOUND')}")
        print("=" * 50)

    except json.JSONDecodeError as e:
        print(f"\n=== BACKEND DEBUG: JSON DECODE ERROR ===")
        print(f"Error: {e}")
        print("=" * 50)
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

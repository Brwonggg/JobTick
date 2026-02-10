import json
from typing import Optional, Dict, Any
from openai import OpenAI
from fastapi import HTTPException

from app.core.config import settings


class OpenAIService:
    """Service for interacting with OpenAI API."""

    def __init__(self):
        """Initialize OpenAI client with lazy validation."""
        self._client = None
        self.default_model = "gpt-4o"
        self.cheap_model = "gpt-4o-mini"

    @property
    def client(self):
        """Lazy initialization of OpenAI client - validates API key on first use."""
        if self._client is None:
            if not settings.OPENAI_API_KEY or settings.OPENAI_API_KEY == "your-openai-api-key-here":
                raise HTTPException(
                    status_code=500,
                    detail="OpenAI API key not configured. Please set OPENAI_API_KEY in your .env file."
                )
            self._client = OpenAI(api_key=settings.OPENAI_API_KEY)
        return self._client

    async def chat_completion(
        self,
        messages: list[Dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        response_format: Optional[Dict[str, str]] = None,
    ) -> str:
        """
        Get a chat completion from OpenAI.

        Args:
            messages: List of message dicts with 'role' and 'content'
            model: Model to use (defaults to gpt-4)
            temperature: Sampling temperature (0-2)
            max_tokens: Maximum tokens in response
            response_format: Optional format specification (e.g., {"type": "json_object"})

        Returns:
            str: The completion text

        Raises:
            HTTPException: If API call fails
        """
        try:
            kwargs = {
                "model": model or self.default_model,
                "messages": messages,
                "temperature": temperature,
            }

            if max_tokens:
                kwargs["max_tokens"] = max_tokens

            if response_format:
                kwargs["response_format"] = response_format

            response = self.client.chat.completions.create(**kwargs)

            content = response.choices[0].message.content
            if not content:
                raise HTTPException(status_code=500, detail="Empty response from OpenAI")

            # Track token usage for cost monitoring
            usage = response.usage
            print(f"OpenAI API call - Model: {kwargs['model']}, "
                  f"Tokens: {usage.total_tokens} (prompt: {usage.prompt_tokens}, "
                  f"completion: {usage.completion_tokens})")

            return content

        except Exception as e:
            if "api_key" in str(e).lower():
                raise HTTPException(
                    status_code=500,
                    detail="Invalid OpenAI API key. Please check your configuration."
                )
            raise HTTPException(
                status_code=500,
                detail=f"OpenAI API error: {str(e)}"
            )

    async def parse_resume(self, resume_text: str) -> Dict[str, Any]:
        """
        Parse resume text into structured JSON using GPT-4.

        Args:
            resume_text: The raw resume text

        Returns:
            dict: Parsed resume data

        Raises:
            HTTPException: If parsing fails
        """
        schema = {
            "personal_info": {
                "name": "string",
                "email": "string",
                "phone": "string",
                "location": "string"
            },
            "education": [{
                "institution": "string",
                "degree": "string",
                "field": "string",
                "dates": "string",
                "achievements": ["string"]
            }],
            "experience": [{
                "company": "string",
                "title": "string",
                "dates": "string",
                "description": "string",
                "achievements": ["string"]
            }],
            "skills": {
                "technical": ["string"],
                "soft": ["string"],
                "certifications": ["string"]
            },
            "projects": [{
                "name": "string",
                "description": "string",
                "technologies": ["string"],
                "achievements": ["string"]
            }]
        }

        prompt = f"""Extract structured information from this resume text into JSON format.

Schema:
{json.dumps(schema, indent=2)}

Resume Text:
{resume_text}

Instructions:
- Return ONLY valid JSON matching the schema
- Use null for missing fields
- Extract all information accurately
- For arrays, include all items found
- Ensure dates are in a consistent format
- Be thorough and extract all relevant details
- CRITICAL: Every bullet point under each experience entry MUST go into that entry's "achievements" array, one string per bullet. The "description" field is only for a brief role summary if present, NOT for bullet points.
- CRITICAL: Every bullet point under each project MUST go into that project's "achievements" array, one string per bullet. The "description" field is only for a brief project summary, NOT for bullet points.
- Do NOT merge multiple bullet points into a single string. Each bullet point must be its own array element.
- Copy bullet point text exactly as written in the resume — do not rephrase, summarize, or omit any.

Return only the JSON, no additional text."""

        messages = [
            {"role": "system", "content": "You are an expert resume parser. Extract information accurately and return only valid JSON."},
            {"role": "user", "content": prompt}
        ]

        try:
            response = await self.chat_completion(
                messages=messages,
                model=self.default_model,
                temperature=0.3,  # Lower temperature for more consistent parsing
                response_format={"type": "json_object"}
            )

            # Parse and validate JSON
            parsed_data = json.loads(response)
            return parsed_data

        except json.JSONDecodeError as e:
            raise HTTPException(
                status_code=500,
                detail=f"Failed to parse OpenAI response as JSON: {str(e)}"
            )


# Singleton instance with lazy initialization
_openai_service_instance = None


def get_openai_service() -> OpenAIService:
    """Get the OpenAI service singleton instance."""
    global _openai_service_instance
    if _openai_service_instance is None:
        _openai_service_instance = OpenAIService()
    return _openai_service_instance


# For backwards compatibility - will be lazily initialized
openai_service = OpenAIService()

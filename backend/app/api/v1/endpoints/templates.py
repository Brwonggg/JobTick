"""
Email template endpoints.
"""
from pydantic import BaseModel, Field
from fastapi import APIRouter, Depends, Request

from app.models.user import User
from app.api.v1.endpoints.auth import get_current_user
from app.services.openai_service import openai_service
from app.core.rate_limit import limiter

router = APIRouter()


class PolishRequest(BaseModel):
    email_text: str = Field(..., max_length=10000)


class PolishResponse(BaseModel):
    polished_text: str


@router.post("/polish", response_model=PolishResponse)
@limiter.limit("10/minute")
async def polish_email(
    request: Request,
    body: PolishRequest,
    current_user: User = Depends(get_current_user),
):
    """Lightly polish a filled-in email template for grammar and flow."""
    polished = await openai_service.chat_completion(
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a copy-editor for job application emails. "
                    "Lightly adjust grammar, verb tense, and phrasing so the email reads naturally and coherently. "
                    "If any field was filled in with a dismissive placeholder like 'nil', 'n/a', 'none', 'N/A', 'x', 'na', '-', or similar, "
                    "remove or rephrase the sentence so the email still makes sense without that detail. "
                    "Do NOT change the overall meaning, structure, or tone beyond what is needed. "
                    "Return ONLY the polished email text, nothing else."
                ),
            },
            {"role": "user", "content": body.email_text},
        ],
        model=openai_service.cheap_model,
        temperature=0.3,
    )
    return PolishResponse(polished_text=polished.strip())

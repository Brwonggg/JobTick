"""
Email template endpoints.
"""
from pydantic import BaseModel
from fastapi import APIRouter, Depends

from app.models.user import User
from app.api.v1.endpoints.auth import get_current_user
from app.services.openai_service import openai_service

router = APIRouter()


class PolishRequest(BaseModel):
    email_text: str


class PolishResponse(BaseModel):
    polished_text: str


@router.post("/polish", response_model=PolishResponse)
async def polish_email(
    request: PolishRequest,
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
            {"role": "user", "content": request.email_text},
        ],
        model=openai_service.cheap_model,
        temperature=0.3,
    )
    return PolishResponse(polished_text=polished.strip())

from typing import Dict, Any
from fastapi import UploadFile, HTTPException

from app.services.storage import save_upload_file, delete_file
from app.services.document_parser import extract_text_from_file, clean_text
from app.services.openai_service import openai_service


async def parse_resume_file(file: UploadFile) -> Dict[str, Any]:
    """
    Parse a resume file (PDF/DOCX) into structured data.

    This function:
    1. Saves the uploaded file
    2. Extracts text from the file
    3. Uses OpenAI to parse the text into structured JSON
    4. Returns the parsed data along with the file path

    Args:
        file: The uploaded resume file

    Returns:
        dict: Contains 'file_path' and 'parsed_data'

    Raises:
        HTTPException: If any step fails
    """
    file_path = None
    try:
        # Step 1: Save the uploaded file
        file_path = await save_upload_file(file)

        # Step 2: Extract text from the file
        raw_text = extract_text_from_file(file_path)
        cleaned_text = clean_text(raw_text)

        if len(cleaned_text) < 50:
            raise HTTPException(
                status_code=400,
                detail="Resume text too short. Please ensure the file contains a complete resume."
            )

        # Step 3: Parse with OpenAI
        parsed_data = await openai_service.parse_resume(cleaned_text)

        # Step 4: Return results
        return {
            "file_path": file_path,
            "parsed_data": parsed_data,
            "raw_text_preview": cleaned_text[:500]  # First 500 chars for verification
        }

    except HTTPException:
        # Clean up file on failure
        if file_path:
            delete_file(file_path)
        raise
    except Exception as e:
        # Clean up file on failure
        if file_path:
            delete_file(file_path)
        raise HTTPException(
            status_code=500,
            detail=f"Failed to parse resume: {str(e)}"
        )

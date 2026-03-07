import os
import uuid
from pathlib import Path
from typing import BinaryIO
from fastapi import UploadFile, HTTPException

# Configuration
UPLOAD_DIR = Path("./uploads")
MAX_FILE_SIZE = 10 * 1024 * 1024  # 10MB in bytes
ALLOWED_EXTENSIONS = {".pdf", ".docx"}


# Expected MIME signatures for allowed file types
ALLOWED_MIME_SIGNATURES = {
    ".pdf": b"%PDF",
    ".docx": b"PK",  # DOCX files are ZIP archives
}


def validate_file(file: UploadFile) -> None:
    """
    Validate uploaded file type and size.

    Args:
        file: The uploaded file to validate

    Raises:
        HTTPException: If file is invalid
    """
    # Check file extension
    file_ext = Path(file.filename).suffix.lower()
    if file_ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid file type. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    # Check file signature (magic bytes) to prevent spoofed extensions
    expected_sig = ALLOWED_MIME_SIGNATURES.get(file_ext)
    if expected_sig:
        header = file.file.read(len(expected_sig))
        file.file.seek(0)  # Reset stream for later reading
        if not header.startswith(expected_sig):
            raise HTTPException(
                status_code=400,
                detail=f"File content does not match {file_ext} format"
            )


async def save_upload_file(file: UploadFile) -> str:
    """
    Save an uploaded file to the uploads directory.

    Args:
        file: The file to save

    Returns:
        str: The relative path to the saved file

    Raises:
        HTTPException: If save fails or file is too large
    """
    # Validate file
    validate_file(file)

    # Generate unique filename
    file_ext = Path(file.filename).suffix.lower()
    unique_filename = f"{uuid.uuid4()}{file_ext}"
    file_path = UPLOAD_DIR / unique_filename

    # Ensure upload directory exists
    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

    # Save file with size checking
    try:
        file_size = 0
        with open(file_path, "wb") as buffer:
            while chunk := await file.read(8192):  # Read in 8KB chunks
                file_size += len(chunk)
                if file_size > MAX_FILE_SIZE:
                    # Clean up partial file
                    buffer.close()
                    os.remove(file_path)
                    raise HTTPException(
                        status_code=400,
                        detail=f"File too large. Maximum size: {MAX_FILE_SIZE // (1024*1024)}MB"
                    )
                buffer.write(chunk)
    except HTTPException:
        raise
    except Exception as e:
        # Clean up on error
        if file_path.exists():
            os.remove(file_path)
        raise HTTPException(status_code=500, detail="Failed to save file. Please try again.")

    # Return relative path from project root
    return str(file_path)


def delete_file(file_path: str) -> bool:
    """
    Delete a file from the uploads directory.

    Args:
        file_path: Path to the file to delete

    Returns:
        bool: True if deleted, False if file doesn't exist
    """
    try:
        path = Path(file_path)
        if path.exists() and path.is_file():
            os.remove(path)
            return True
        return False
    except Exception:
        return False


def get_file_path(filename: str) -> Path:
    """
    Get the full path for a file in the uploads directory.

    Args:
        filename: Name of the file

    Returns:
        Path: Full path to the file
    """
    return UPLOAD_DIR / filename

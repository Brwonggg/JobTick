from pathlib import Path
from typing import Optional
import PyPDF2
from docx import Document
from fastapi import HTTPException


def extract_text_from_pdf(file_path: str) -> str:
    """
    Extract text from a PDF file.

    Args:
        file_path: Path to the PDF file

    Returns:
        str: Extracted text

    Raises:
        HTTPException: If extraction fails
    """
    try:
        text = ""
        with open(file_path, "rb") as file:
            pdf_reader = PyPDF2.PdfReader(file)
            for page in pdf_reader.pages:
                page_text = page.extract_text()
                if page_text:
                    text += page_text + "\n"

        if not text.strip():
            raise HTTPException(
                status_code=400,
                detail="No text could be extracted from the PDF. Please ensure it's not a scanned image."
            )

        return text.strip()
    except PyPDF2.errors.PdfReadError:
        raise HTTPException(status_code=400, detail="Invalid PDF file. Please upload a valid PDF.")
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to parse PDF. Please try a different file.")


def extract_text_from_docx(file_path: str) -> str:
    """
    Extract text from a DOCX file.

    Args:
        file_path: Path to the DOCX file

    Returns:
        str: Extracted text

    Raises:
        HTTPException: If extraction fails
    """
    try:
        doc = Document(file_path)
        text = []

        # Extract text from paragraphs
        for paragraph in doc.paragraphs:
            if paragraph.text.strip():
                text.append(paragraph.text)

        # Extract text from tables
        for table in doc.tables:
            for row in table.rows:
                for cell in row.cells:
                    if cell.text.strip():
                        text.append(cell.text)

        full_text = "\n".join(text)

        if not full_text.strip():
            raise HTTPException(
                status_code=400,
                detail="No text could be extracted from the DOCX file."
            )

        return full_text.strip()
    except HTTPException:
        raise
    except Exception:
        raise HTTPException(status_code=500, detail="Failed to parse DOCX. Please try a different file.")


def extract_text_from_doc(file_path: str) -> str:
    """
    Extract text from a DOC file (older Word format).
    Note: This is a placeholder. DOC parsing requires additional libraries like antiword.

    Args:
        file_path: Path to the DOC file

    Returns:
        str: Extracted text

    Raises:
        HTTPException: Not implemented yet
    """
    raise HTTPException(
        status_code=501,
        detail="DOC format not yet supported. Please convert to DOCX or PDF."
    )


def extract_text_from_file(file_path: str) -> str:
    """
    Auto-detect file type and extract text.

    Args:
        file_path: Path to the file

    Returns:
        str: Extracted text

    Raises:
        HTTPException: If file type is unsupported or extraction fails
    """
    path = Path(file_path)
    file_ext = path.suffix.lower()

    if file_ext == ".pdf":
        return extract_text_from_pdf(file_path)
    elif file_ext == ".docx":
        return extract_text_from_docx(file_path)
    elif file_ext == ".doc":
        return extract_text_from_doc(file_path)
    else:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {file_ext}"
        )


def clean_text(text: str) -> str:
    """
    Clean and normalize extracted text.

    Args:
        text: Raw text

    Returns:
        str: Cleaned text
    """
    # Remove excessive whitespace
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    cleaned = "\n".join(lines)

    # Remove excessive newlines
    while "\n\n\n" in cleaned:
        cleaned = cleaned.replace("\n\n\n", "\n\n")

    return cleaned

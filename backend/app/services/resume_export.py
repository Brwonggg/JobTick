import re
from typing import Dict, Any
from io import BytesIO
from reportlab.lib.pagesizes import letter
from reportlab.lib.styles import getSampleStyleSheet, ParagraphStyle
from reportlab.lib.units import inch
from reportlab.platypus import SimpleDocTemplate, Paragraph, Spacer, Table, TableStyle, HRFlowable
from reportlab.lib import colors
from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH


def export_to_txt(resume_data: Dict[str, Any]) -> str:
    """
    Export resume to plain text format.

    Args:
        resume_data: Parsed resume JSON

    Returns:
        str: Formatted plain text resume
    """
    lines = []

    # Personal Info
    personal = resume_data.get("personal_info", {})
    if personal.get("name"):
        lines.append(personal["name"].upper())
        lines.append("=" * len(personal["name"]))
        lines.append("")

    contact_parts = []
    if personal.get("email"):
        contact_parts.append(f"Email: {personal['email']}")
    if personal.get("phone"):
        contact_parts.append(f"Phone: {personal['phone']}")
    if personal.get("location"):
        contact_parts.append(f"Location: {personal['location']}")

    if contact_parts:
        lines.append(" | ".join(contact_parts))
        lines.append("")
        lines.append("")

    # Experience
    experience = resume_data.get("experience", [])
    if experience:
        lines.append("PROFESSIONAL EXPERIENCE")
        lines.append("-" * 30)
        lines.append("")

        for exp in experience:
            lines.append(f"{exp.get('title', '')} at {exp.get('company', '')}")
            if exp.get("dates"):
                lines.append(exp["dates"])
            if exp.get("description"):
                lines.append(exp["description"])
            if exp.get("achievements"):
                for achievement in exp["achievements"]:
                    lines.append(f"  • {achievement}")
            lines.append("")

    # Education
    education = resume_data.get("education", [])
    if education:
        lines.append("EDUCATION")
        lines.append("-" * 30)
        lines.append("")

        for edu in education:
            lines.append(f"{edu.get('degree', '')} in {edu.get('field', '')}")
            lines.append(edu.get("institution", ""))
            if edu.get("dates"):
                lines.append(edu["dates"])
            if edu.get("achievements"):
                for achievement in edu["achievements"]:
                    lines.append(f"  • {achievement}")
            lines.append("")

    # Skills
    skills = resume_data.get("skills", {})
    if any(skills.values()):
        lines.append("SKILLS")
        lines.append("-" * 30)
        lines.append("")

        if skills.get("technical"):
            lines.append("Technical: " + ", ".join(skills["technical"]))
        if skills.get("soft"):
            lines.append("Soft Skills: " + ", ".join(skills["soft"]))
        if skills.get("certifications"):
            lines.append("Certifications: " + ", ".join(skills["certifications"]))
        lines.append("")

    # Projects
    projects = resume_data.get("projects", [])
    if projects:
        lines.append("PROJECTS")
        lines.append("-" * 30)
        lines.append("")

        for project in projects:
            lines.append(project.get("name", ""))
            if project.get("description"):
                lines.append(project["description"])
            if project.get("technologies"):
                lines.append("Technologies: " + ", ".join(project["technologies"]))
            lines.append("")

    return "\n".join(lines)


def _normalize_date(date_str: str) -> str:
    """Normalize date strings to consistent format: Mon. YYYY – Mon. YYYY"""
    if not date_str or not date_str.strip():
        return date_str

    # Month abbreviation mapping (longer names first to avoid partial matches)
    month_map = {
        'january': 'Jan', 'february': 'Feb', 'march': 'Mar',
        'april': 'Apr', 'may': 'May', 'june': 'June', 'july': 'July',
        'august': 'Aug', 'september': 'Sep', 'october': 'Oct',
        'november': 'Nov', 'december': 'Dec',
        'sept': 'Sep',
        'jan': 'Jan', 'feb': 'Feb', 'mar': 'Mar', 'apr': 'Apr',
        'aug': 'Aug', 'sep': 'Sep',
        'oct': 'Oct', 'nov': 'Nov', 'dec': 'Dec',
    }

    result = date_str

    # Replace hyphens/dashes between date parts with en dash
    result = re.sub(r'\s*[-–—]\s*', ' – ', result)

    # Normalize month names (process longer names first)
    for full, abbr in month_map.items():
        result = re.sub(r'\b' + full + r'\.?(?!\w)', abbr, result, flags=re.IGNORECASE)

    return result.strip()


def _make_two_col_table(left_text, right_text, left_style, right_style, col_widths, left_pad=14):
    """Helper to create a two-column row (left content, right-aligned dates/location)."""
    data = [[Paragraph(left_text, left_style), Paragraph(right_text, right_style)]]
    t = Table(data, colWidths=col_widths)
    t.setStyle(TableStyle([
        ('VALIGN', (0, 0), (-1, -1), 'TOP'),
        ('ALIGN', (1, 0), (1, 0), 'RIGHT'),
        ('LEFTPADDING', (0, 0), (0, 0), left_pad),
        ('LEFTPADDING', (1, 0), (1, 0), 0),
        ('RIGHTPADDING', (0, 0), (-1, -1), 0),
        ('TOPPADDING', (0, 0), (-1, -1), 0),
        ('BOTTOMPADDING', (0, 0), (-1, -1), 0),
    ]))
    return t


def _section_header(title, heading_style):
    """Create a section header with underline, matching Jake Ryan format."""
    return [
        Spacer(1, 10),
        Paragraph(title, heading_style),
        HRFlowable(width="100%", thickness=0.75, color=colors.black, spaceAfter=8, spaceBefore=1),
    ]


def export_to_pdf(resume_data: Dict[str, Any]) -> BytesIO:
    """
    Export resume to PDF matching Jake Ryan LaTeX template exactly.
    All text is black. Name and contact are centered.
    Section headers are uppercase (not bold) with full-width horizontal rule underneath.
    Two-column layout: content left, dates/location right-aligned.
    """
    buffer = BytesIO()
    doc = SimpleDocTemplate(
        buffer,
        pagesize=letter,
        topMargin=0.3 * inch,
        bottomMargin=0.3 * inch,
        leftMargin=0.5 * inch,
        rightMargin=0.5 * inch,
    )

    page_width = letter[0] - 1.0 * inch  # usable width
    left_col = page_width * 0.72
    right_col = page_width * 0.28

    styles = getSampleStyleSheet()

    # --- All styles use black text, Times font family ---

    BODY_INDENT = 8  # body content indented from section headers

    # Name: centered, bold, matching Jake Ryan size
    name_style = ParagraphStyle(
        'ResumeName',
        parent=styles['Normal'],
        fontSize=24,
        fontName='Times-Bold',
        alignment=1,  # center
        spaceAfter=1,
        leading=28,
        textColor=colors.black,
    )

    # Contact line: centered, with gap before first section
    contact_style = ParagraphStyle(
        'ResumeContact',
        parent=styles['Normal'],
        fontSize=10.5,
        fontName='Times-Roman',
        alignment=1,  # center
        spaceAfter=6,
        leading=13,
        textColor=colors.black,
    )

    # Section heading: uppercase, bold, flush left (matches Jake Ryan)
    heading_style = ParagraphStyle(
        'SectionHeading',
        parent=styles['Normal'],
        fontSize=11.5,
        fontName='Times-Roman',
        spaceBefore=0,
        spaceAfter=0,
        leading=14,
        textColor=colors.black,
    )

    # Normal body text (indent handled by table left_pad, not leftIndent)
    body_style = ParagraphStyle(
        'ResumeBody',
        parent=styles['Normal'],
        fontSize=11,
        fontName='Times-Roman',
        leading=13,
        textColor=colors.black,
    )

    # Right-aligned text (dates/locations)
    right_style = ParagraphStyle(
        'ResumeRight',
        parent=styles['Normal'],
        fontSize=11,
        fontName='Times-Roman',
        leading=13,
        alignment=2,  # right
        textColor=colors.black,
    )

    # Skills body text: indented (not in table, so needs explicit leftIndent)
    skills_style = ParagraphStyle(
        'ResumeSkills',
        parent=styles['Normal'],
        fontSize=11,
        fontName='Times-Roman',
        leading=13,
        leftIndent=BODY_INDENT,
        textColor=colors.black,
    )

    # Bullet style: indented from left margin (body indent + bullet indent)
    bullet_style = ParagraphStyle(
        'ResumeBullet',
        parent=styles['Normal'],
        fontSize=11,
        fontName='Times-Roman',
        leading=13,
        leftIndent=14 + 16,
        firstLineIndent=-10,
        spaceBefore=0.5,
        spaceAfter=0.5,
        textColor=colors.black,
    )

    story = []

    # === Name (centered, black, mixed case as entered) ===
    personal = resume_data.get("personal_info", {})
    if personal.get("name"):
        story.append(Paragraph(personal["name"], name_style))

    # === Contact line (centered, black, pipe-separated) ===
    contact_parts = []
    for field in ["phone", "email", "linkedin", "github", "location"]:
        if personal.get(field):
            contact_parts.append(personal[field])

    if contact_parts:
        story.append(Paragraph(" | ".join(contact_parts), contact_style))

    # === Education ===
    education = resume_data.get("education", [])
    if education:
        story.extend(_section_header("EDUCATION", heading_style))
        for i, edu in enumerate(education):
            inst = edu.get('institution', '')
            loc = edu.get('location', '')
            dates = _normalize_date(edu.get('dates', ''))

            # Row 1: Institution (bold, left) | Location (right)
            story.append(_make_two_col_table(
                f"<b>{inst}</b>", loc,
                body_style, right_style, [left_col, right_col]
            ))

            # Row 2: Degree in Field (italic, left) | Dates (italic, right)
            degree_parts = [edu.get('degree', ''), edu.get('field', '')]
            degree_str = ' in '.join(p for p in degree_parts if p)
            if degree_str or dates:
                story.append(_make_two_col_table(
                    f"<i>{degree_str}</i>" if degree_str else "",
                    f"<i>{dates}</i>" if dates else "",
                    body_style, right_style, [left_col, right_col]
                ))

            if edu.get("achievements"):
                for a in edu["achievements"]:
                    story.append(Paragraph(f"\u2022 {a}", bullet_style))

            if i < len(education) - 1:
                story.append(Spacer(1, 2))

    # === Experience ===
    experience = resume_data.get("experience", [])
    if experience:
        story.extend(_section_header("EXPERIENCE", heading_style))
        for i, exp in enumerate(experience):
            title = exp.get('title', '')
            dates = _normalize_date(exp.get('dates', ''))
            company = exp.get('company', '')
            loc = exp.get('location', '')

            # Row 1: Title (bold, left) | Dates (right)
            story.append(_make_two_col_table(
                f"<b>{title}</b>", dates,
                body_style, right_style, [left_col, right_col]
            ))

            # Row 2: Company (italic, left) | Location (italic, right)
            if company or loc:
                story.append(_make_two_col_table(
                    f"<i>{company}</i>", f"<i>{loc}</i>",
                    body_style, right_style, [left_col, right_col]
                ))

            if exp.get("achievements"):
                for a in exp["achievements"]:
                    story.append(Paragraph(f"\u2022 {a}", bullet_style))

            if i < len(experience) - 1:
                story.append(Spacer(1, 3))

    # === Projects ===
    projects = resume_data.get("projects", [])
    if projects:
        story.extend(_section_header("PROJECTS", heading_style))
        for i, proj in enumerate(projects):
            name = proj.get('name', '')
            techs = proj.get('technologies', [])
            dates = _normalize_date(proj.get('dates', ''))

            # Row: Name (bold) | Tech (italic) | Dates (right)
            left = f"<b>{name}</b>"
            if techs:
                left += f" | <i>{', '.join(techs)}</i>"
            story.append(_make_two_col_table(
                left, dates,
                body_style, right_style, [left_col, right_col]
            ))

            if proj.get("achievements"):
                for a in proj["achievements"]:
                    story.append(Paragraph(f"\u2022 {a}", bullet_style))
            elif proj.get("description"):
                story.append(Paragraph(f"\u2022 {proj['description']}", bullet_style))

            if i < len(projects) - 1:
                story.append(Spacer(1, 3))

    # === Technical Skills ===
    skills = resume_data.get("skills", {})
    if skills and any(v for v in skills.values() if v):
        story.extend(_section_header("TECHNICAL SKILLS", heading_style))
        for category, items in skills.items():
            if not items:
                continue
            display_items = ', '.join(items) if isinstance(items, list) else items
            if not display_items:
                continue
            label = category.replace('_', ' ').title()
            story.append(Paragraph(f"<b>{label}:</b> {display_items}", skills_style))

    doc.build(story)
    buffer.seek(0)
    return buffer


def export_to_docx(resume_data: Dict[str, Any]) -> BytesIO:
    """
    Export resume to DOCX format.

    Args:
        resume_data: Parsed resume JSON

    Returns:
        BytesIO: DOCX file as bytes
    """
    doc = Document()

    # Personal Info
    personal = resume_data.get("personal_info", {})
    if personal.get("name"):
        name_para = doc.add_paragraph(personal["name"].upper())
        name_para.runs[0].font.size = Pt(24)
        name_para.runs[0].font.bold = True
        name_para.runs[0].font.color.rgb = RGBColor(30, 64, 175)

    contact_parts = []
    if personal.get("email"):
        contact_parts.append(personal["email"])
    if personal.get("phone"):
        contact_parts.append(personal["phone"])
    if personal.get("location"):
        contact_parts.append(personal["location"])

    if contact_parts:
        doc.add_paragraph(" | ".join(contact_parts))
        doc.add_paragraph()

    # Experience
    experience = resume_data.get("experience", [])
    if experience:
        heading = doc.add_heading("PROFESSIONAL EXPERIENCE", level=1)
        heading.runs[0].font.color.rgb = RGBColor(30, 64, 175)

        for exp in experience:
            job_para = doc.add_paragraph()
            job_run = job_para.add_run(f"{exp.get('title', '')} at {exp.get('company', '')}")
            job_run.bold = True

            if exp.get("dates"):
                doc.add_paragraph(exp["dates"]).italic = True
            if exp.get("description"):
                doc.add_paragraph(exp["description"])
            if exp.get("achievements"):
                for achievement in exp["achievements"]:
                    doc.add_paragraph(achievement, style='List Bullet')
            doc.add_paragraph()

    # Education
    education = resume_data.get("education", [])
    if education:
        heading = doc.add_heading("EDUCATION", level=1)
        heading.runs[0].font.color.rgb = RGBColor(30, 64, 175)

        for edu in education:
            degree_para = doc.add_paragraph()
            degree_run = degree_para.add_run(f"{edu.get('degree', '')} in {edu.get('field', '')}")
            degree_run.bold = True

            doc.add_paragraph(edu.get("institution", ""))
            if edu.get("dates"):
                doc.add_paragraph(edu["dates"]).italic = True
            doc.add_paragraph()

    # Skills
    skills = resume_data.get("skills", {})
    if any(skills.values()):
        heading = doc.add_heading("SKILLS", level=1)
        heading.runs[0].font.color.rgb = RGBColor(30, 64, 175)

        if skills.get("technical"):
            para = doc.add_paragraph()
            para.add_run("Technical: ").bold = True
            para.add_run(", ".join(skills["technical"]))
        if skills.get("soft"):
            para = doc.add_paragraph()
            para.add_run("Soft Skills: ").bold = True
            para.add_run(", ".join(skills["soft"]))
        if skills.get("certifications"):
            para = doc.add_paragraph()
            para.add_run("Certifications: ").bold = True
            para.add_run(", ".join(skills["certifications"]))

    # Projects
    projects = resume_data.get("projects", [])
    if projects:
        heading = doc.add_heading("PROJECTS", level=1)
        heading.runs[0].font.color.rgb = RGBColor(30, 64, 175)

        for project in projects:
            project_para = doc.add_paragraph()
            project_run = project_para.add_run(project.get("name", ""))
            project_run.bold = True

            if project.get("description"):
                doc.add_paragraph(project["description"])
            if project.get("technologies"):
                tech_para = doc.add_paragraph()
                tech_para.add_run("Technologies: ").italic = True
                tech_para.add_run(", ".join(project["technologies"]))
            doc.add_paragraph()

    # Save to buffer
    buffer = BytesIO()
    doc.save(buffer)
    buffer.seek(0)
    return buffer


def export_resume(resume_data: Dict[str, Any], format: str = "pdf") -> BytesIO:
    """
    Export resume to specified format.

    Args:
        resume_data: Parsed resume JSON
        format: One of "pdf", "docx", or "txt"

    Returns:
        BytesIO: File as bytes (or str for txt)

    Raises:
        ValueError: If format is invalid
    """
    if format == "pdf":
        return export_to_pdf(resume_data)
    elif format == "docx":
        return export_to_docx(resume_data)
    elif format == "txt":
        # For txt, return as BytesIO for consistency
        text = export_to_txt(resume_data)
        buffer = BytesIO(text.encode('utf-8'))
        buffer.seek(0)
        return buffer
    else:
        raise ValueError(f"Unsupported format: {format}. Must be one of: pdf, docx, txt")

"""
Test PDF export to verify name header appears
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.services.resume_export import export_resume

# Use the exact data structure returned by AI in previous test
resume_data = {
    "personal_info": {
        "name": "John Smith",
        "email": "john.smith@email.com",
        "phone": "+1 (555) 123-4567",
        "location": None,
        "linkedin": "linkedin.com/in/johnsmith",
        "github": "github.com/johnsmith"
    },
    "education": [
        {
            "institution": "Stanford University",
            "degree": "Bachelor of Science",
            "field": "Computer Science",
            "location": "Palo Alto, CA",
            "dates": "Aug. 2019 - May 2023",
            "achievements": [
                "Dean's List",
                "AI Research Assistant"
            ]
        }
    ],
    "experience": [
        {
            "company": "Meta",
            "title": "Software Engineering Intern",
            "location": "Menlo Park, CA",
            "dates": "June 2022 - Aug. 2022",
            "description": "Contributed to software development projects",
            "achievements": [
                "Developed features using React and GraphQL",
                "Improved application performance by 25%"
            ]
        }
    ],
    "projects": [
        {
            "name": "JobTracker",
            "description": "Developed a full-stack job application tracker",
            "technologies": ["React", "Node.js", "MongoDB", "Docker"],
            "dates": "",
            "achievements": []
        }
    ],
    "skills": {
        "technical": ["Python", "JavaScript", "Java", "SQL"],
        "frameworks": ["React", "Node.js", "Django", "Flask"],
        "tools": ["Git", "Docker", "AWS", "Linux"],
        "libraries": ["PostgreSQL", "MongoDB", "Redis"]
    }
}

print("=" * 80)
print("TESTING PDF EXPORT WITH NAME HEADER")
print("=" * 80)
print("\nPersonal Info Data:")
print(f"  Name: {resume_data['personal_info']['name']}")
print(f"  Email: {resume_data['personal_info']['email']}")
print(f"  Phone: {resume_data['personal_info']['phone']}")
print(f"  LinkedIn: {resume_data['personal_info']['linkedin']}")
print(f"  GitHub: {resume_data['personal_info']['github']}")
print("\nGenerating PDF...")

try:
    pdf_buffer = export_resume(resume_data, format="pdf")

    # Save to test file
    test_file = "test_resume.pdf"
    with open(test_file, "wb") as f:
        f.write(pdf_buffer.getvalue())

    file_size = os.path.getsize(test_file)
    print(f"\n[SUCCESS] PDF generated successfully!")
    print(f"  File: {test_file}")
    print(f"  Size: {file_size} bytes")
    print("\n[INSTRUCTION] Open test_resume.pdf and verify:")
    print("  1. Large centered name 'JOHN SMITH' appears at top")
    print("  2. Contact line appears below name")
    print("  3. Format matches Jake Ryan template")
    print("=" * 80)

except Exception as e:
    print(f"\n[ERROR] PDF generation failed: {e}")
    import traceback
    traceback.print_exc()

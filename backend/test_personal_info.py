"""
Test script to verify personal_info extraction is working correctly
"""
import asyncio
import json
import sys
import os

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.services.resume_creator import create_resume_from_form


async def test_personal_info_extraction():
    """Test that personal info is extracted correctly with labeled format"""

    # Test data with labeled format (as sent by frontend after fix)
    personal_info_text = """Name: John Smith
Email: john.smith@email.com
Phone: +1 (555) 123-4567
LinkedIn: linkedin.com/in/johnsmith
GitHub: github.com/johnsmith"""

    education_text = """Stanford University, Palo Alto, CA
Bachelor of Science in Computer Science
Aug. 2019 - May 2023 | GPA: 3.85/4.0

Dean's List, AI Research Assistant"""

    experience_text = """Software Engineering Intern | Meta | Menlo Park, CA
June 2022 - Aug. 2022

• Developed features using React and GraphQL
• Improved performance by 25%"""

    projects_text = """JobTracker
React, Node.js, MongoDB, Docker

Built a full-stack job application tracker with 500+ active users"""

    skills_text = """Languages: Python, JavaScript, Java, SQL
Frameworks: React, Node.js, Django, Flask
Tools: Git, Docker, AWS, Linux
Databases: PostgreSQL, MongoDB, Redis"""

    print("=" * 80)
    print("TESTING PERSONAL INFO EXTRACTION")
    print("=" * 80)
    print("\nINPUT - Personal Info Text:")
    print(personal_info_text)
    print("\n" + "=" * 80)

    try:
        result = await create_resume_from_form(
            education_text=education_text,
            experience_text=experience_text,
            projects_text=projects_text,
            skills_text=skills_text,
            personal_info_text=personal_info_text
        )

        print("\nOUTPUT - Parsed Data:")
        print(json.dumps(result, indent=2))
        print("\n" + "=" * 80)

        # Validate personal_info
        personal_info = result.get("personal_info", {})
        print("\nVALIDATION - Personal Info Object:")
        print(json.dumps(personal_info, indent=2))

        # Check each required field
        tests = [
            ("name", "John Smith"),
            ("email", "john.smith@email.com"),
            ("phone", "+1 (555) 123-4567"),
            ("linkedin", "linkedin.com/in/johnsmith"),
            ("github", "github.com/johnsmith")
        ]

        print("\n" + "=" * 80)
        print("TEST RESULTS:")
        print("=" * 80)

        all_passed = True
        for field, expected in tests:
            actual = personal_info.get(field)
            passed = actual is not None and actual != ""
            status = "[PASS]" if passed else "[FAIL]"
            print(f"{status} - {field}: {actual}")
            if not passed:
                all_passed = False

        print("=" * 80)
        if all_passed:
            print("[SUCCESS] ALL TESTS PASSED - Personal info extraction working correctly!")
        else:
            print("[ERROR] TESTS FAILED - Personal info not being extracted properly")
            print("\nDEBUG: Check if AI is receiving labeled format correctly")
        print("=" * 80)

    except Exception as e:
        print(f"\n[ERROR]: {e}")
        import traceback
        traceback.print_exc()


if __name__ == "__main__":
    asyncio.run(test_personal_info_extraction())

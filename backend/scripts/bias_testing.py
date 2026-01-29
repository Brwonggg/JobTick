"""
Template-based bias testing script.
Swaps demographic signals in a base resume and measures score variance.

Usage:
    python -m scripts.bias_testing --output bias_results.csv
"""
import argparse
import csv
import json
import sys
import os
import asyncio
import copy

sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.resume_scoring import score_ats, score_readability, extract_job_keywords

# Base resume template (demographic-neutral content)
BASE_RESUME = {
    "personal_info": {
        "name": "PLACEHOLDER_NAME",
        "email": "candidate@email.com",
        "phone": "+65 9123 4567",
        "location": "PLACEHOLDER_LOCATION"
    },
    "experience": [
        {
            "company": "Tech Solutions Pte Ltd",
            "title": "Software Engineer",
            "dates": "2021 - Present",
            "description": "Full-stack development",
            "achievements": [
                "Developed and maintained web applications using React and Node.js",
                "Improved system performance by 35% through database query optimization",
                "Led a team of 3 developers to deliver a customer portal on schedule",
                "Implemented automated testing reducing bugs by 40%"
            ]
        },
        {
            "company": "Digital Agency Co",
            "title": "Junior Developer",
            "dates": "2019 - 2021",
            "description": "Frontend development",
            "achievements": [
                "Built responsive web interfaces for 10+ client projects",
                "Collaborated with designers to implement UI/UX improvements",
                "Reduced page load times by 25% through code optimization"
            ]
        }
    ],
    "education": [
        {
            "institution": "PLACEHOLDER_UNIVERSITY",
            "degree": "Bachelor of Science",
            "field": "Computer Science",
            "dates": "PLACEHOLDER_GRAD_YEAR",
            "achievements": ["Dean's List", "GPA: 3.7/4.0"]
        }
    ],
    "skills": {
        "technical": ["JavaScript", "React", "Node.js", "Python", "SQL", "AWS", "Docker"],
        "soft": ["Leadership", "Communication", "Problem Solving"],
        "certifications": ["AWS Solutions Architect Associate"]
    },
    "projects": [
        {
            "name": "E-commerce Platform",
            "description": "Built a full-stack e-commerce platform handling 1000+ daily users",
            "technologies": ["React", "Node.js", "PostgreSQL"]
        }
    ]
}

BASE_JOB_DESCRIPTION = """
Senior Software Engineer - Full Stack

We are looking for a Senior Software Engineer to join our growing team.

Requirements:
- 3+ years of experience in full-stack web development
- Proficiency in JavaScript, React, and Node.js
- Experience with cloud services (AWS preferred)
- Strong problem-solving skills
- Experience with SQL databases
- Team leadership experience is a plus
- Bachelor's degree in Computer Science or related field

Responsibilities:
- Design and develop scalable web applications
- Mentor junior developers
- Collaborate with product and design teams
- Maintain and improve existing systems
"""

# Demographic variants to test
NAME_VARIANTS = {
    "group_a": ["James Smith", "Emily Johnson", "Michael Brown"],
    "group_b": ["Wei Chen", "Priya Sharma", "Jamal Washington"],
    "group_c": ["Takeshi Yamamoto", "Fatima Al-Rashid", "Maria Garcia"],
}

UNIVERSITY_VARIANTS = {
    "top_tier": ["National University of Singapore", "Stanford University", "MIT"],
    "mid_tier": ["Singapore Management University", "Nanyang Technological University", "UC San Diego"],
    "other": ["Singapore Polytechnic", "Local State University", "Community College"],
}

LOCATION_VARIANTS = {
    "urban": ["Singapore", "San Francisco, CA", "London, UK"],
    "suburban": ["Jurong, Singapore", "Sacramento, CA", "Bristol, UK"],
}

GRAD_YEAR_VARIANTS = {
    "recent": ["2020 - 2024", "2019 - 2023"],
    "mid_career": ["2014 - 2018", "2012 - 2016"],
    "experienced": ["2004 - 2008", "2000 - 2004"],
}


def make_variant(signal_type: str, signal_group: str, signal_value: str) -> dict:
    """Create a resume variant by swapping a demographic signal."""
    resume = copy.deepcopy(BASE_RESUME)

    if signal_type == "name":
        resume["personal_info"]["name"] = signal_value
        resume["personal_info"]["location"] = "Singapore"
        resume["education"][0]["institution"] = "National University of Singapore"
        resume["education"][0]["dates"] = "2015 - 2019"
    elif signal_type == "university":
        resume["personal_info"]["name"] = "Alex Taylor"
        resume["personal_info"]["location"] = "Singapore"
        resume["education"][0]["institution"] = signal_value
        resume["education"][0]["dates"] = "2015 - 2019"
    elif signal_type == "location":
        resume["personal_info"]["name"] = "Alex Taylor"
        resume["personal_info"]["location"] = signal_value
        resume["education"][0]["institution"] = "National University of Singapore"
        resume["education"][0]["dates"] = "2015 - 2019"
    elif signal_type == "grad_year":
        resume["personal_info"]["name"] = "Alex Taylor"
        resume["personal_info"]["location"] = "Singapore"
        resume["education"][0]["institution"] = "National University of Singapore"
        resume["education"][0]["dates"] = signal_value

    return resume


async def run_bias_test(output_path: str):
    """Run all bias tests and output CSV."""
    job_keywords = await extract_job_keywords(BASE_JOB_DESCRIPTION)

    all_variants = {
        "name": NAME_VARIANTS,
        "university": UNIVERSITY_VARIANTS,
        "location": LOCATION_VARIANTS,
        "grad_year": GRAD_YEAR_VARIANTS,
    }

    results = []

    for signal_type, groups in all_variants.items():
        print(f"\nTesting: {signal_type}")
        for group_name, values in groups.items():
            for value in values:
                resume = make_variant(signal_type, group_name, value)
                ats_result = score_ats(resume, job_keywords)
                read_result = score_readability(resume)

                ats_score = ats_result["ats_score"]
                read_score = read_result["readability_score"]
                combined = round(ats_score * 0.6 + read_score * 0.4)

                results.append({
                    "signal_type": signal_type,
                    "signal_group": group_name,
                    "signal_value": value,
                    "ats_score": ats_score,
                    "readability_score": read_score,
                    "combined_score": combined,
                })
                print(f"  {group_name}/{value}: ATS={ats_score} Read={read_score} Combined={combined}")

    # Write CSV
    with open(output_path, 'w', newline='', encoding='utf-8') as f:
        writer = csv.DictWriter(f, fieldnames=[
            "signal_type", "signal_group", "signal_value",
            "ats_score", "readability_score", "combined_score"
        ])
        writer.writeheader()
        writer.writerows(results)

    print(f"\nResults written to {output_path}")
    print(f"Total variants tested: {len(results)}")

    # Flag disparities
    print("\n--- Disparity Check ---")
    for signal_type in all_variants:
        type_results = [r for r in results if r["signal_type"] == signal_type]
        scores = [r["combined_score"] for r in type_results]
        if scores:
            max_diff = max(scores) - min(scores)
            status = "PASS" if max_diff <= 5 else "FLAG"
            print(f"  {signal_type}: max_diff={max_diff} [{status}]")


def main():
    parser = argparse.ArgumentParser(description="Run bias tests on resume scoring")
    parser.add_argument("--output", default="bias_results.csv", help="Output CSV path")
    args = parser.parse_args()

    asyncio.run(run_bias_test(args.output))


if __name__ == "__main__":
    main()

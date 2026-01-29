"""
Generate synthetic resume/job-description training pairs via GPT-4o.

Usage:
    python -m scripts.generate_synthetic_data --num-samples 50 --output synthetic_data.jsonl
"""
import argparse
import json
import sys
import os
import asyncio

# Add parent directory to path
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.services.openai_service import openai_service


INDUSTRIES = [
    "technology", "finance", "healthcare", "marketing",
    "engineering", "education", "consulting", "retail"
]

LEVELS = ["entry-level", "mid-level", "senior"]


async def generate_sample(industry: str, level: str) -> dict:
    """Generate a synthetic resume + job description + good/bad versions."""
    prompt = f"""Generate a realistic training example for a resume optimization AI.

Industry: {industry}
Level: {level}

Return JSON with:
{{
  "job_description": "A realistic job posting (100-200 words)",
  "original_resume": {{
    "personal_info": {{"name": "...", "email": "...", "phone": "...", "location": "..."}},
    "experience": [{{"company": "...", "title": "...", "dates": "...", "description": "...", "achievements": ["..."]}}],
    "education": [{{"institution": "...", "degree": "...", "field": "...", "dates": "..."}}],
    "skills": {{"technical": ["..."], "soft": ["..."], "certifications": []}},
    "projects": []
  }},
  "good_version": {{...same schema, optimized for the job...}},
  "bad_version": {{...same schema, poorly optimized with keyword stuffing or irrelevant changes...}}
}}

Make the examples realistic and diverse. The good version should naturally integrate relevant keywords and quantify achievements. The bad version should demonstrate common mistakes (keyword stuffing, irrelevant skills, fabricated experience)."""

    messages = [
        {
            "role": "system",
            "content": "You generate realistic resume training data. Return only valid JSON."
        },
        {"role": "user", "content": prompt}
    ]

    response = await openai_service.chat_completion(
        messages=messages,
        model=openai_service.default_model,
        temperature=0.9,
        max_tokens=3000,
        response_format={"type": "json_object"}
    )

    parsed = json.loads(response)

    # Format as preference pair
    return {
        "prompt": f"Optimize this resume for the following job:\n\nJob Description:\n{parsed['job_description']}\n\nResume:\n{json.dumps(parsed['original_resume'])}",
        "chosen": json.dumps(parsed["good_version"]),
        "rejected": json.dumps(parsed["bad_version"]),
        "source": "synthetic",
        "industry": industry,
        "level": level,
    }


async def main():
    parser = argparse.ArgumentParser(description="Generate synthetic training data")
    parser.add_argument("--num-samples", type=int, default=50, help="Number of samples to generate")
    parser.add_argument("--output", default="synthetic_data.jsonl", help="Output JSONL file path")
    args = parser.parse_args()

    print(f"Generating {args.num_samples} synthetic training samples...")

    samples = []
    for i in range(args.num_samples):
        industry = INDUSTRIES[i % len(INDUSTRIES)]
        level = LEVELS[i % len(LEVELS)]

        try:
            sample = await generate_sample(industry, level)
            samples.append(sample)
            print(f"  [{i+1}/{args.num_samples}] Generated: {industry} / {level}")
        except Exception as e:
            print(f"  [{i+1}/{args.num_samples}] Failed: {e}")

    # Write to JSONL
    with open(args.output, 'w', encoding='utf-8') as f:
        for sample in samples:
            f.write(json.dumps(sample, ensure_ascii=False) + '\n')

    print(f"\nExported {len(samples)} samples to {args.output}")


if __name__ == "__main__":
    asyncio.run(main())

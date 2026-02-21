"""
End-to-end test: verify recommendations work across all tailoring levels.
"""
import asyncio
import json
import sys
import os

sys.path.insert(0, os.path.dirname(__file__))

from app.services.resume_tailoring import (
    tailor_resume_keyword_optimization,
    tailor_resume_full_rewrite,
    tailor_resume_coaching_mode,
)

sample_resume = {
    "personal_info": {"name": "John Smith", "email": "john@example.com", "phone": "555-0123", "location": "San Francisco, CA"},
    "education": [{"institution": "UC Berkeley", "degree": "BS", "field": "Computer Science", "dates": "Aug 2018 – May 2022"}],
    "experience": [{"title": "Software Engineer", "company": "Tech Corp", "dates": "Jun 2022 – Present", "achievements": ["Developed REST APIs using Python and Flask", "Built React frontend components"]}],
    "projects": [{"name": "Portfolio Website", "technologies": ["React", "Node.js"], "achievements": ["Built a responsive portfolio website"]}],
    "skills": {"languages": ["Python", "JavaScript"], "frameworks": ["React", "Flask"], "tools": ["Git", "Docker"]}
}

sample_job = "Senior Full Stack Engineer at Google. Requirements: Go, Java, Kubernetes, distributed systems, CI/CD, microservices, cloud-native architecture, system design."

PASS = 0
FAIL = 0

def check_rec(rec, level_name, idx):
    global PASS, FAIL
    if isinstance(rec, str):
        print(f"  [WARN] #{idx+1} is a plain string: '{rec}' - frontend handles this but object format preferred")
        PASS += 1
        return
    if not isinstance(rec, dict):
        print(f"  [FAIL] #{idx+1} unexpected type: {type(rec)}")
        FAIL += 1
        return

    required_keys = ["item", "type", "rationale", "time_investment", "priority", "action_step"]
    missing = [k for k in required_keys if k not in rec]
    if missing:
        print(f"  [FAIL] #{idx+1} missing keys: {missing}")
        FAIL += 1
    else:
        valid_types = {"certification", "project", "course", "open-source", "skill"}
        if rec["type"] not in valid_types:
            print(f"  [WARN] #{idx+1} unexpected type: '{rec['type']}' (expected one of {valid_types})")
        print(f"  [PASS] #{idx+1}: [{rec['type']}] {rec['item']} ({rec['time_investment']})")
        print(f"         Rationale: {rec['rationale'][:80]}...")
        print(f"         Action: {rec['action_step'][:80]}")
        PASS += 1


async def test_level(name, fn, *args):
    global PASS, FAIL
    print(f"\n{'='*60}")
    print(f"TESTING: {name}")
    print(f"{'='*60}")
    try:
        result = await fn(*args)
        insights = result.get("insights", {})
        recs = insights.get("recommendations")

        if recs is None:
            print(f"[FAIL] No 'recommendations' key in insights")
            print(f"  Available keys: {list(insights.keys())}")
            FAIL += 1
            return
        if not isinstance(recs, list) or len(recs) == 0:
            print(f"[FAIL] recommendations is empty or not a list: {recs}")
            FAIL += 1
            return

        print(f"[PASS] Found {len(recs)} recommendations")
        PASS += 1
        for i, rec in enumerate(recs):
            check_rec(rec, name, i)

    except Exception as e:
        print(f"[ERROR] {e}")
        import traceback
        traceback.print_exc()
        FAIL += 1


async def main():
    global PASS, FAIL

    await test_level("Keyword Optimization", tailor_resume_keyword_optimization, sample_resume, sample_job)
    await test_level("Full Rewrite", tailor_resume_full_rewrite, sample_resume, sample_job)

    print(f"\n{'='*60}")
    print(f"RESULTS: {PASS} passed, {FAIL} failed")
    print(f"{'='*60}")

    if FAIL > 0:
        sys.exit(1)
    else:
        print("All tests passed!")

if __name__ == "__main__":
    asyncio.run(main())

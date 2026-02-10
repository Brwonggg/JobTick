"""
Job aggregation service for fetching jobs from external APIs.
Uses Adzuna API to aggregate jobs from multiple job boards.
"""
import httpx
import re
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from sqlalchemy.orm import Session
from sqlalchemy.dialects.sqlite import insert as sqlite_insert

from app.core.config import settings
from app.models.job import Job, JobType, JobSource

# Common tech skills to extract from job descriptions
TECH_SKILLS = {
    'python', 'javascript', 'typescript', 'java', 'c++', 'c#', 'ruby', 'go', 'rust', 'php', 'swift', 'kotlin',
    'react', 'angular', 'vue', 'node.js', 'express', 'django', 'flask', 'fastapi', 'spring', 'rails',
    'sql', 'mysql', 'postgresql', 'mongodb', 'redis', 'elasticsearch', 'dynamodb', 'firebase',
    'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'jenkins', 'git', 'ci/cd',
    'html', 'css', 'sass', 'tailwind', 'bootstrap', 'figma', 'sketch',
    'machine learning', 'deep learning', 'tensorflow', 'pytorch', 'pandas', 'numpy', 'scikit-learn',
    'rest api', 'graphql', 'microservices', 'agile', 'scrum', 'jira', 'confluence'
}

SOFT_SKILLS = {
    'communication', 'leadership', 'teamwork', 'problem-solving', 'analytical', 'critical thinking',
    'time management', 'project management', 'presentation', 'negotiation', 'collaboration'
}


def extract_skills_from_text(text: str) -> List[str]:
    """Extract skills mentioned in job description."""
    if not text:
        return []

    text_lower = text.lower()
    found_skills = []

    for skill in TECH_SKILLS | SOFT_SKILLS:
        if skill in text_lower:
            found_skills.append(skill.title())

    return found_skills[:15]  # Limit to 15 skills


def normalize_job_type(adzuna_type: str) -> JobType:
    """Convert Adzuna job type to our JobType enum."""
    type_lower = (adzuna_type or "").lower()

    if "part" in type_lower or "part-time" in type_lower:
        return JobType.PART_TIME
    elif "intern" in type_lower:
        return JobType.INTERNSHIP
    elif "contract" in type_lower or "temporary" in type_lower:
        return JobType.CONTRACT
    elif "freelance" in type_lower:
        return JobType.FREELANCE
    else:
        return JobType.FULL_TIME


def parse_salary_range(salary_min: Optional[float], salary_max: Optional[float]) -> Optional[str]:
    """Format salary range as a string."""
    if not salary_min and not salary_max:
        return None

    if salary_min and salary_max:
        if salary_min == salary_max:
            return f"${int(salary_min):,}/year"
        return f"${int(salary_min):,} - ${int(salary_max):,}/year"
    elif salary_min:
        return f"From ${int(salary_min):,}/year"
    elif salary_max:
        return f"Up to ${int(salary_max):,}/year"
    return None


class JobAggregatorService:
    """Service for aggregating jobs from external APIs."""

    ADZUNA_BASE_URL = "https://api.adzuna.com/v1/api/jobs"

    def __init__(self, db: Session):
        self.db = db
        self.api_id = settings.ADZUNA_API_ID
        self.api_key = settings.ADZUNA_API_KEY

    async def fetch_jobs_from_adzuna(
        self,
        query: str = "software engineer",
        location: str = "Singapore",
        country: str = "sg",
        results_per_page: int = 50
    ) -> List[Dict[str, Any]]:
        """
        Fetch jobs from Adzuna API.

        Args:
            query: Search query (job title, keywords)
            location: Location filter
            country: Country code (sg, gb, us, au, etc.)
            results_per_page: Number of results to fetch

        Returns:
            List of normalized job dictionaries
        """
        if not self.api_id or not self.api_key:
            print("Adzuna API credentials not configured")
            return []

        url = f"{self.ADZUNA_BASE_URL}/{country}/search/1"
        params = {
            "app_id": self.api_id,
            "app_key": self.api_key,
            "results_per_page": results_per_page,
            "what": query,
            "where": location,
            "content-type": "application/json"
        }

        try:
            async with httpx.AsyncClient() as client:
                response = await client.get(url, params=params, timeout=30.0)
                response.raise_for_status()
                data = response.json()

                jobs = []
                for result in data.get("results", []):
                    normalized = self._normalize_adzuna_job(result)
                    if self._validate_job(normalized):
                        jobs.append(normalized)

                return jobs
        except httpx.HTTPError as e:
            print(f"Error fetching jobs from Adzuna: {e}")
            return []

    def _normalize_adzuna_job(self, raw: Dict[str, Any]) -> Dict[str, Any]:
        """Convert Adzuna API response to our Job model format."""
        description = raw.get("description", "")

        # Parse dates
        created_str = raw.get("created")
        posted_at = datetime.utcnow()
        if created_str:
            try:
                posted_at = datetime.fromisoformat(created_str.replace("Z", "+00:00"))
            except:
                pass

        # Default expiration to 30 days from posting
        expires_at = posted_at + timedelta(days=30)

        return {
            "external_id": str(raw.get("id", "")),
            "source": JobSource.ADZUNA,
            "title": raw.get("title", "").strip(),
            "company": raw.get("company", {}).get("display_name", "Unknown Company").strip(),
            "location": raw.get("location", {}).get("display_name", ""),
            "description": description,
            "requirements": None,  # Adzuna doesn't separate requirements
            "salary_range": parse_salary_range(
                raw.get("salary_min"),
                raw.get("salary_max")
            ),
            "job_type": normalize_job_type(raw.get("contract_type", "")),
            "posted_at": posted_at,
            "expires_at": expires_at,
            "is_active": True,
            "company_website": None,  # Not provided by Adzuna
            "recruiter_email": None,  # Not provided by Adzuna
            "skills": extract_skills_from_text(description),
            "apply_url": raw.get("redirect_url", ""),
            "source_url": raw.get("redirect_url", ""),
        }

    def _validate_job(self, job: Dict[str, Any]) -> bool:
        """Validate job data to filter out spam/invalid postings."""
        # Must have required fields
        if not job.get("title") or not job.get("company") or not job.get("description"):
            return False

        # Description must be reasonably long
        if len(job.get("description", "")) < 50:
            return False

        # Title shouldn't be too long (spam indicator)
        if len(job.get("title", "")) > 200:
            return False

        return True

    async def sync_jobs_to_database(self, jobs: List[Dict[str, Any]]) -> Dict[str, int]:
        """
        Upsert jobs to database, avoiding duplicates.

        Returns:
            Dict with counts: {"added": X, "updated": Y}
        """
        added = 0
        updated = 0

        for job_data in jobs:
            external_id = job_data.get("external_id")
            source = job_data.get("source")

            # Check if job already exists
            existing = self.db.query(Job).filter(
                Job.external_id == external_id,
                Job.source == source
            ).first()

            if existing:
                # Update existing job
                for key, value in job_data.items():
                    if key not in ("id", "created_at"):
                        setattr(existing, key, value)
                existing.updated_at = datetime.utcnow()
                updated += 1
            else:
                # Create new job
                new_job = Job(**job_data)
                self.db.add(new_job)
                added += 1

        self.db.commit()
        return {"added": added, "updated": updated}

    def mark_expired_jobs(self) -> int:
        """Mark jobs as inactive if they've expired."""
        now = datetime.utcnow()
        expired = self.db.query(Job).filter(
            Job.expires_at < now,
            Job.is_active == True
        ).all()

        count = 0
        for job in expired:
            job.is_active = False
            count += 1

        self.db.commit()
        return count

    async def fetch_and_sync(
        self,
        queries: List[str] = None,
        location: str = "Singapore",
        country: str = "sg"
    ) -> Dict[str, Any]:
        """
        Fetch jobs from API and sync to database.

        Args:
            queries: List of search queries to run
            location: Location filter
            country: Country code

        Returns:
            Summary of sync results
        """
        if queries is None:
            queries = [
                "software engineer",
                "data analyst",
                "marketing intern",
                "product manager",
                "designer"
            ]

        total_fetched = 0
        total_added = 0
        total_updated = 0

        for query in queries:
            jobs = await self.fetch_jobs_from_adzuna(query, location, country)
            total_fetched += len(jobs)

            if jobs:
                result = await self.sync_jobs_to_database(jobs)
                total_added += result["added"]
                total_updated += result["updated"]

        # Mark expired jobs
        expired_count = self.mark_expired_jobs()

        return {
            "fetched": total_fetched,
            "added": total_added,
            "updated": total_updated,
            "expired": expired_count
        }

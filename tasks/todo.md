# Backend API Enhancement - Job Search Rich Data

## Summary
Enhanced the backend API to return the same rich data as the dashboard for consistency across the app.

## Completed Tasks
- [x] Start backend server (http://localhost:8000)
- [x] Start frontend server (http://localhost:3000)
- [x] Update Job schema with brief, applicants, matching_skills fields
- [x] Enhance job search endpoint to calculate match scores
- [x] Update seed data with brief and applicants

## Changes Made

### 1. Updated Job Schema (`backend/app/schemas/job.py`)
Added new optional fields to the Job response schema:
- `matching_skills: Optional[List[str]]` - Skills matching user's resume
- `brief: Optional[str]` - Short summary for card display
- `applicants: Optional[int]` - Number of applicants

### 2. Enhanced Job Search Endpoint (`backend/app/api/v1/endpoints/jobs.py`)
- Added optional authentication via `get_current_user_optional`
- When user is authenticated, calculates `matching_skills` and `match_score` by comparing job skills with user's resume skills
- Generates `brief` from description if not stored
- Returns `applicants` count for each job

### 3. Added Optional Auth (`backend/app/api/v1/endpoints/auth.py`)
- Added `get_current_user_optional` function that returns user if authenticated, None otherwise
- Allows search endpoint to work for both authenticated and unauthenticated users

### 4. Updated Seed Data (`backend/app/main.py`)
- Added `brief` and `applicants` values to all 8 sample jobs

## API Response Format
Jobs now include:
```json
{
  "title": "Software Engineer",
  "brief": "Build scalable web applications with modern tech stack",
  "skills": ["Python", "React", "PostgreSQL", "AWS", "Docker"],
  "applicants": 45,
  "matching_skills": ["Python", "React"],  // Only when authenticated
  "match_score": 40.0  // Only when authenticated
}
```

---

# Resume Creator Feature

## Plan

Add a "Create" tab to the Profile screen that lets users build a resume from scratch using a multi-step guided form. AI (GPT-4o) formats the input into a clean, professional resume following the Jake Ryan template format.

### User Flow
1. User navigates to Profile > Create tab
2. Steps through 4 form sections: Education, Experience, Projects, Technical Skills
3. Each step has a text area where user describes that section in plain text
4. On submit, AI parses all input and generates a structured resume
5. User sees a preview, can edit each section inline
6. User can export to PDF or save as a base resume for tailoring

### Format (Jake Ryan Template)
- **Education**: Institution, degree, location, dates
- **Experience**: Title, company, location, dates, bullet points with impact + tools
- **Projects**: Name, tech stack, dates, bullet points with metrics
- **Technical Skills**: Languages, Frameworks, Developer Tools, Libraries

### Implementation Tasks

- [ ] 1. Create backend endpoint `POST /resumes/create` that takes structured form data, sends to GPT-4o to format into resume JSON, and saves to DB
- [ ] 2. Create `ResumeCreator.jsx` component with multi-step form (4 steps + preview)
- [ ] 3. Add "Create" tab to ProfileScreen.jsx
- [ ] 4. Add inline editing to the preview step
- [ ] 5. Add PDF export using the Jake Ryan template format
- [ ] 6. Wire up save-to-resumes so created resumes can be tailored

### Key Decisions
- **Location**: New tab on Profile screen
- **Input**: Multi-step form (Education → Experience → Projects → Skills)
- **Output**: View + inline edit + PDF export
- **Integration**: Saves to resumes list for future tailoring
- **AI Model**: GPT-4o for parsing/formatting
- **Discipline agnostic**: Works for tech, finance, healthcare, etc.

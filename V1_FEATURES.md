# JobTailor V1 - Resume Parsing & AI Tailoring

## What's New in V1

I've successfully implemented the core AI features for JobTailor:

### Features Implemented

1. **Resume Upload & Parsing** - Upload PDF/DOCX files and automatically extract structured data
2. **AI Resume Tailoring** - 3 levels of tailoring (keyword optimization, full rewrite, coaching mode)
3. **Resume Export** - Export to PDF, DOCX, or TXT formats

---

## How to Use Your New Features

### Access the API Documentation

Your backend is now running with all the new features!

**API Docs URL:** http://localhost:8000/docs

---

## New API Endpoints

### 1. Upload & Parse Resume
**POST** `/api/v1/resumes/upload`

Upload a resume file (PDF or DOCX) and automatically parse it into structured JSON.

**How it works:**
1. Uploads the file to the `uploads/` directory
2. Extracts text from PDF/DOCX
3. Uses OpenAI GPT-4 to parse the text into structured JSON
4. Stores everything in the database

**To test:**
1. Go to http://localhost:8000/docs
2. Find the `POST /api/v1/resumes/upload` endpoint
3. Click "Try it out"
4. Upload a sample resume PDF/DOCX
5. Enter a title (e.g., "My Master Resume")
6. Click "Execute"

**What you'll get back:**
```json
{
  "id": "uuid-here",
  "title": "My Master Resume",
  "is_master": true,
  "raw_file_url": "./uploads/uuid.pdf",
  "parsed_data": {
    "personal_info": {...},
    "experience": [...],
    "education": [...],
    "skills": {...},
    "projects": [...]
  }
}
```

---

### 2. Tailor Resume for a Job
**POST** `/api/v1/resumes/tailor`

Tailor a resume for a specific job posting using AI.

**Three Tailoring Levels:**

#### Level 1: Keyword Optimization
- Uses GPT-3.5-turbo (cost-effective)
- Optimizes keywords for ATS systems
- Match scoring
- Keyword suggestions

#### Level 2: Full Rewrite
- Uses GPT-4 (high quality)
- Rewrites experience descriptions
- Emphasizes relevant skills
- Match scoring

#### Level 3: Coaching Mode
- Uses GPT-4 (comprehensive)
- Full rewrite with detailed explanations
- Why each change was made
- Skill gap analysis
- Interview preparation tips
- Career development advice

**To test:**
1. First upload a resume (see above)
2. Copy the resume `id` from the response
3. Go to `POST /api/v1/resumes/tailor`
4. Click "Try it out"
5. Enter the request body:
```json
{
  "resume_id": "your-resume-id-here",
  "job_description": "We are seeking a Software Engineer with experience in Python, FastAPI, and React. Strong problem-solving skills required. Experience with AI/ML is a plus.",
  "tailoring_level": "coaching",
  "save_version": true
}
```
6. Click "Execute"

**What you'll get back:**
```json
{
  "tailored_resume": {...updated resume...},
  "insights": {
    "match_score": 95,
    "strengths": ["Python expertise", "FastAPI experience"],
    "areas_for_improvement": [...]
  },
  "coaching": {
    "changes_explained": [
      {
        "change": "Rewrote project description",
        "reason": "To highlight Python and FastAPI skills",
        "impact": "Increases relevance to job requirements"
      }
    ],
    "skill_gaps": [...],
    "interview_tips": [...],
    "action_items": [...]
  },
  "saved_resume_id": "uuid-of-saved-version"
}
```

---

### 3. Export Resume
**GET** `/api/v1/resumes/{resume_id}/export?format=pdf`

Export a resume to PDF, DOCX, or TXT format.

**Supported Formats:**
- `pdf` - Professional PDF (recommended)
- `docx` - Microsoft Word
- `txt` - Plain text

**To test:**
1. Get a resume ID from upload or list endpoints
2. Go to `GET /api/v1/resumes/{resume_id}/export`
3. Click "Try it out"
4. Enter the resume ID
5. Select format (pdf, docx, or txt)
6. Click "Execute"
7. Click "Download file" to get your formatted resume

---

## Cost Optimization

The system uses different AI models to optimize costs:

- **Keyword Optimization (Level 1):** GPT-3.5-turbo (~$0.02/tailoring)
- **Full Rewrite (Level 2):** GPT-4 (~$0.15/tailoring)
- **Coaching Mode (Level 3):** GPT-4 (~$0.15-0.30/tailoring)

---

## Rate Limiting

The system tracks tailoring usage:

- **Free Tier:** 5 tailorings per month
- **Premium Tier:** Unlimited tailorings

*(Note: Rate limiting tracking is simplified in V1 - will be fully implemented in production)*

---

## What You Need to Do

### Set Your OpenAI API Key

The AI features require an OpenAI API key. Update your `.env` file:

```bash
# Open your .env file
# Find this line:
OPENAI_API_KEY=your-openai-api-key-here

# Replace with your actual key:
OPENAI_API_KEY=sk-proj-xxxxxxxxxxxxxxxxxxxxx
```

**Don't have an OpenAI API key?**
1. Go to https://platform.openai.com/api-keys
2. Sign up or log in
3. Create a new API key
4. Copy it to your `.env` file

---

## Testing the Complete Flow

Here's a complete example workflow:

### Step 1: Register a User
```bash
POST /api/v1/auth/register
{
  "email": "test@example.com",
  "password": "password123",
  "date_of_birth": "2000-01-01",
  "user_type": "student"
}
```

### Step 2: Login
```bash
POST /api/v1/auth/login
{
  "username": "test@example.com",
  "password": "password123"
}
```
Copy the `access_token` from the response.

### Step 3: Upload Resume
Click the "Authorize" button at the top of the docs page and paste your token.

Then upload a resume file (PDF or DOCX).

### Step 4: Tailor Resume
Use the resume ID from Step 3 to tailor it for a job.

### Step 5: Export Resume
Export the tailored resume as PDF, DOCX, or TXT.

---

## Files Created/Modified

### New Service Files:
- `app/services/storage.py` - File upload handling
- `app/services/document_parser.py` - PDF/DOCX text extraction
- `app/services/openai_service.py` - OpenAI API integration
- `app/services/resume_parser.py` - Resume parsing pipeline
- `app/services/resume_tailoring.py` - 3-level tailoring
- `app/services/resume_export.py` - Export to PDF/DOCX/TXT

### Modified Files:
- `app/api/v1/endpoints/resumes.py` - Added 3 new endpoints
- `requirements.txt` - Added reportlab
- `app/services/__init__.py` - Export all services

### New Directory:
- `uploads/` - Stores uploaded resume files

---

## Architecture

```
User uploads PDF/DOCX
        ↓
Storage Service (validates & saves)
        ↓
Document Parser (extracts text)
        ↓
OpenAI Service → GPT-4 (parses to JSON)
        ↓
Database (stores parsed resume)
        ↓
User requests tailoring
        ↓
OpenAI Service → GPT-3.5/GPT-4 (tailors resume)
        ↓
(Optional) Save new version
        ↓
Export Service → PDF/DOCX/TXT
        ↓
Download file
```

---

## Next Steps

### For V2:
- [ ] Implement proper rate limiting with usage tracking
- [ ] Add job scraping/aggregation
- [ ] Build mobile app UI for these features
- [ ] Add cover letter generation
- [ ] Implement analytics dashboard

---

## Current URLs

| Service | URL |
|---------|-----|
| **Backend API** | http://localhost:8000 |
| **API Documentation** | http://localhost:8000/docs |
| **Health Check** | http://localhost:8000/health |

---

## Demo Job Description

Use this sample job description to test tailoring:

```
Job Title: Full-Stack Software Engineer

We are seeking a talented Full-Stack Software Engineer to join our growing team.

Requirements:
- 2+ years of experience with Python and modern web frameworks (FastAPI, Django, or Flask)
- Strong frontend skills with React or Vue.js
- Experience with SQL and NoSQL databases
- Knowledge of RESTful API design
- Experience with cloud platforms (AWS, GCP, or Azure)
- Strong problem-solving and communication skills
- Bachelor's degree in Computer Science or related field

Responsibilities:
- Design and implement new features for our web application
- Build and maintain RESTful APIs
- Collaborate with cross-functional teams
- Write clean, maintainable code
- Participate in code reviews

Nice to have:
- Experience with AI/ML integration
- Knowledge of Docker and Kubernetes
- Experience with CI/CD pipelines
- Open source contributions
```

---

**You now have a fully functional resume parsing and AI tailoring system!**

To see it in action, visit: **http://localhost:8000/docs**

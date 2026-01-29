# JobTailor Backend

FastAPI backend for the JobTailor job search and resume tailoring application.

## Tech Stack

- **Framework:** FastAPI
- **Database:** PostgreSQL
- **ORM:** SQLAlchemy
- **Authentication:** JWT with python-jose
- **AI:** OpenAI GPT-4 API
- **Document Processing:** PyPDF2, python-docx

## Project Structure

```
backend/
├── app/
│   ├── api/              # API routes
│   │   └── v1/
│   │       └── endpoints/
│   │           ├── auth.py          # Authentication
│   │           ├── users.py         # User management
│   │           ├── resumes.py       # Resume CRUD
│   │           ├── jobs.py          # Job search
│   │           └── applications.py  # Application tracking
│   ├── core/             # Core utilities
│   │   ├── config.py     # Settings
│   │   └── security.py   # Auth helpers
│   ├── db/               # Database
│   │   └── base.py       # Database setup
│   ├── models/           # SQLAlchemy models
│   │   ├── user.py
│   │   ├── resume.py
│   │   ├── job.py
│   │   └── application.py
│   ├── schemas/          # Pydantic schemas
│   │   ├── user.py
│   │   ├── resume.py
│   │   ├── job.py
│   │   └── application.py
│   ├── services/         # Business logic
│   └── main.py           # FastAPI app
├── .env.example          # Example environment variables
├── requirements.txt      # Python dependencies
└── README.md            # This file
```

## Setup Instructions

### 1. Prerequisites

- Python 3.11 or higher
- PostgreSQL 15 or higher
- pip and virtualenv

### 2. Create Virtual Environment

```bash
cd backend
python -m venv venv

# On Windows
venv\Scripts\activate

# On macOS/Linux
source venv/bin/activate
```

### 3. Install Dependencies

```bash
pip install -r requirements.txt
```

### 4. Set Up Environment Variables

```bash
# Copy example env file
cp .env.example .env

# Edit .env and add your values:
# - DATABASE_URL
# - SECRET_KEY (generate with: openssl rand -hex 32)
# - OPENAI_API_KEY
```

### 5. Set Up Database

```bash
# Create PostgreSQL database
createdb jobtailor_db

# Or via psql
psql -U postgres
CREATE DATABASE jobtailor_db;
```

### 6. Create Database Tables

```python
# Run Python shell
python

# In Python shell:
from app.db.base import engine, Base
from app.models import User, Resume, Job, Application
Base.metadata.create_all(bind=engine)
```

### 7. Run the Server

```bash
# Development mode (with auto-reload)
python app/main.py

# Or with uvicorn directly
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

The API will be available at:
- API: http://localhost:8000
- Interactive docs: http://localhost:8000/docs
- Alternative docs: http://localhost:8000/redoc

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login and get token
- `GET /api/v1/auth/me` - Get current user

### Users
- `GET /api/v1/users/me` - Get current user profile
- `PATCH /api/v1/users/me` - Update current user

### Resumes
- `GET /api/v1/resumes/` - List user's resumes
- `POST /api/v1/resumes/` - Create resume
- `GET /api/v1/resumes/{id}` - Get specific resume
- `PATCH /api/v1/resumes/{id}` - Update resume
- `DELETE /api/v1/resumes/{id}` - Delete resume

### Jobs
- `GET /api/v1/jobs/` - Search jobs (with filters)
- `GET /api/v1/jobs/{id}` - Get specific job

### Applications
- `GET /api/v1/applications/` - List user's applications
- `POST /api/v1/applications/` - Create application
- `GET /api/v1/applications/{id}` - Get specific application
- `PATCH /api/v1/applications/{id}` - Update application

## Development

### Running Tests

```bash
pytest
```

### Database Migrations (TODO)

We'll add Alembic migrations later. For now, we're creating tables directly.

```bash
# Initialize Alembic (later)
alembic init alembic

# Create migration
alembic revision --autogenerate -m "Initial migration"

# Apply migration
alembic upgrade head
```

## Next Steps

1. **Add Services Layer:**
   - Resume parsing service (PDF/DOC → JSON)
   - Resume tailoring service (GPT-4 integration)
   - Job aggregation service
   - AI matching service

2. **Add File Upload:**
   - Resume file upload endpoint
   - File storage (local or S3)

3. **Add AI Integration:**
   - OpenAI service wrapper
   - Resume parsing with GPT-4
   - Resume tailoring with GPT-4

4. **Add Background Jobs:**
   - Celery for job aggregation
   - Redis for caching

5. **Add Rate Limiting:**
   - Protect AI endpoints
   - Enforce freemium limits

## Environment Variables Reference

| Variable | Description | Example |
|----------|-------------|---------|
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://user:pass@localhost/db` |
| `SECRET_KEY` | JWT secret key | Generate with `openssl rand -hex 32` |
| `OPENAI_API_KEY` | OpenAI API key | `sk-...` |
| `SUPABASE_URL` | Supabase project URL (optional) | `https://xxx.supabase.co` |
| `SUPABASE_KEY` | Supabase anon key (optional) | `eyJ...` |

## Troubleshooting

### Database Connection Errors

```bash
# Check PostgreSQL is running
pg_isready

# Test connection
psql -U postgres -d jobtailor_db
```

### Import Errors

```bash
# Make sure virtual environment is activated
# Reinstall dependencies
pip install -r requirements.txt
```

## License

Proprietary - JobTailor

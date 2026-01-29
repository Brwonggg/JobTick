# JobTailor - Getting Started Guide

Complete setup guide for the JobTailor application.

## Overview

JobTailor is a job search application with AI-powered resume tailoring, consisting of:
- **Backend:** FastAPI (Python) - REST API
- **Mobile:** React Native with Expo - iOS & Android app
- **Database:** PostgreSQL
- **AI:** OpenAI GPT-4

## Prerequisites

### Required Software

1. **Python 3.11+**
   - Download: https://www.python.org/downloads/
   - Verify: `python --version`

2. **Node.js 18+**
   - Download: https://nodejs.org/
   - Verify: `node --version` and `npm --version`

3. **PostgreSQL 15+**
   - Download: https://www.postgresql.org/download/
   - Or use Docker: `docker run --name postgres -e POSTGRES_PASSWORD=postgres -p 5432:5432 -d postgres`

4. **Git** (optional but recommended)
   - Download: https://git-scm.com/

### Optional Tools

- **pgAdmin** - PostgreSQL GUI
- **Postman** - API testing
- **VS Code** - Recommended IDE
- **Expo Go** - Mobile app for testing (install on your phone)

## Project Structure

```
jobtailor/
├── backend/          # FastAPI backend
│   ├── app/
│   │   ├── api/      # API endpoints
│   │   ├── models/   # Database models
│   │   ├── schemas/  # Pydantic schemas
│   │   └── main.py   # App entry point
│   ├── .env.example
│   ├── requirements.txt
│   └── README.md
├── mobile/           # React Native app
│   ├── src/
│   │   ├── screens/  # App screens
│   │   ├── navigation/
│   │   └── services/
│   ├── App.tsx
│   ├── package.json
│   └── README.md
└── prd.md           # Product requirements
```

## Step-by-Step Setup

### 1. Backend Setup

#### 1.1 Create Virtual Environment

```bash
cd jobtailor/backend

# Create virtual environment
python -m venv venv

# Activate it
# Windows:
venv\Scripts\activate
# macOS/Linux:
source venv/bin/activate
```

#### 1.2 Install Dependencies

```bash
pip install -r requirements.txt
```

#### 1.3 Set Up Database

```bash
# Create database
createdb jobtailor_db

# Or via psql:
psql -U postgres
CREATE DATABASE jobtailor_db;
\q
```

#### 1.4 Configure Environment Variables

```bash
# Copy example file
cp .env.example .env

# Edit .env file and set:
# - DATABASE_URL=postgresql://postgres:yourpassword@localhost/jobtailor_db
# - SECRET_KEY (generate with: openssl rand -hex 32)
# - OPENAI_API_KEY=your-openai-api-key
```

**Get OpenAI API Key:**
1. Go to https://platform.openai.com/
2. Sign up or log in
3. Navigate to API Keys
4. Create new secret key
5. Copy and paste into `.env`

#### 1.5 Create Database Tables

```python
# Start Python shell
python

# Run this code:
from app.db.base import engine, Base
from app.models import User, Resume, Job, Application
Base.metadata.create_all(bind=engine)
exit()
```

#### 1.6 Run the Backend

```bash
# Start server
python app/main.py

# Or with uvicorn:
uvicorn app.main:app --reload
```

**Verify:** Open http://localhost:8000/docs to see API documentation

### 2. Mobile App Setup

#### 2.1 Install Node.js Dependencies

```bash
cd jobtailor/mobile

# Install packages
npm install

# Install Expo CLI globally
npm install -g expo-cli
```

#### 2.2 Configure API URL

Edit `src/services/api.ts`:

```typescript
// For simulator/emulator:
const API_URL = 'http://localhost:8000/api/v1';

// For physical device (use your computer's IP):
const API_URL = 'http://192.168.x.x:8000/api/v1';
```

**Find your IP:**
- Windows: `ipconfig`
- macOS/Linux: `ifconfig` or `ip addr`

#### 2.3 Start the App

```bash
# Start Expo dev server
npm start
```

This opens Expo DevTools in your browser.

#### 2.4 Run on Device/Simulator

**Option A: Physical Device**
1. Install "Expo Go" app on your phone
2. Scan QR code from terminal/browser
3. App loads on your device

**Option B: iOS Simulator (Mac only)**
```bash
npm run ios
```

**Option C: Android Emulator**
```bash
npm run android
```

**Option D: Web Browser**
```bash
npm run web
```

## Testing the Setup

### 1. Test Backend API

```bash
# Check health endpoint
curl http://localhost:8000/health

# Should return: {"status":"healthy"}
```

Or visit http://localhost:8000/docs in your browser to test endpoints interactively.

### 2. Test Mobile App

1. Open the app on your device/simulator
2. Click "Don't have an account? Sign Up"
3. Fill in registration form:
   - Email: test@example.com
   - Password: testpassword123
   - Date of Birth: 2000-01-01
   - User Type: Student
4. Click "Sign Up"
5. You should be logged in and see the home screen

### 3. Test Full Flow

1. **Register:** Create an account (as above)
2. **Login:** Log out and log back in
3. **Navigate:** Try all bottom tabs (Home, Jobs, Applications, Profile)
4. **Logout:** Use logout button in Profile

## Common Issues & Solutions

### Backend Issues

**Issue: Database connection error**
```
Solution:
- Check PostgreSQL is running: pg_isready
- Verify DATABASE_URL in .env is correct
- Ensure database exists: psql -l
```

**Issue: Import errors**
```
Solution:
- Ensure virtual environment is activated
- Reinstall dependencies: pip install -r requirements.txt
```

**Issue: Port 8000 already in use**
```
Solution:
- Change PORT in .env
- Or kill process: lsof -ti:8000 | xargs kill (Mac/Linux)
```

### Mobile App Issues

**Issue: Cannot connect to API**
```
Solution:
- Ensure backend is running
- Update API_URL to use your local IP (not localhost) for physical devices
- Check both devices are on same WiFi
- Disable firewall temporarily
```

**Issue: Metro bundler errors**
```
Solution:
- Clear cache: expo start -c
- Delete node_modules and reinstall:
  rm -rf node_modules && npm install
```

**Issue: App won't load on physical device**
```
Solution:
- Ensure phone and computer on same network
- Restart Expo dev server
- Clear Expo Go app cache
```

## Development Workflow

### Starting Development

```bash
# Terminal 1: Start backend
cd jobtailor/backend
source venv/bin/activate  # or venv\Scripts\activate on Windows
python app/main.py

# Terminal 2: Start mobile app
cd jobtailor/mobile
npm start
```

### Making Changes

1. **Backend changes:**
   - Edit Python files
   - Server auto-reloads (if using --reload flag)
   - Test in http://localhost:8000/docs

2. **Mobile changes:**
   - Edit TypeScript/TSX files
   - App hot-reloads automatically
   - See changes instantly on device

### Database Changes

When modifying models:
```python
# Drop all tables (WARNING: deletes data)
Base.metadata.drop_all(bind=engine)

# Recreate tables
Base.metadata.create_all(bind=engine)
```

Later we'll add Alembic for proper migrations.

## Next Steps

Now that you have the basic setup running:

1. **Explore the code:**
   - Backend: Check out `app/api/v1/endpoints/` for API routes
   - Mobile: Check out `src/screens/` for app screens

2. **Read the documentation:**
   - [backend/README.md](backend/README.md) - Backend details
   - [mobile/README.md](mobile/README.md) - Mobile app details
   - [prd.md](prd.md) - Product requirements

3. **Start building features:**
   - Phase 1: Resume upload and parsing
   - Phase 2: AI tailoring integration
   - Phase 3: Job aggregation
   - Phase 4: Application tracking

## API Documentation

Once backend is running, visit:
- **Swagger UI:** http://localhost:8000/docs
- **ReDoc:** http://localhost:8000/redoc

## Useful Commands

### Backend
```bash
# Activate venv
source venv/bin/activate  # Mac/Linux
venv\Scripts\activate     # Windows

# Run server
python app/main.py

# Run tests (once added)
pytest

# Format code
black app/

# Type checking
mypy app/
```

### Mobile
```bash
# Start dev server
npm start

# Clear cache
expo start -c

# Run on specific platform
npm run ios
npm run android
npm run web

# Install new package
npm install package-name
```

## Getting Help

- **Backend issues:** Check [backend/README.md](backend/README.md)
- **Mobile issues:** Check [mobile/README.md](mobile/README.md)
- **API questions:** See http://localhost:8000/docs

## Budget-Friendly Tips

Since you're bootstrapping (<$500/month):

1. **Use free tiers:**
   - Supabase: Free PostgreSQL + Auth
   - Railway.app: Free backend hosting
   - Expo: Free mobile builds

2. **Optimize OpenAI costs:**
   - Use GPT-3.5-turbo for simpler tasks
   - Implement caching
   - Rate limit free users strictly

3. **Development:**
   - Use local development (free)
   - Test on Expo Go (free)
   - Deploy to cloud only when ready

## What You've Built

✅ FastAPI backend with:
- User authentication (JWT)
- Database models (User, Resume, Job, Application)
- RESTful API endpoints
- PostgreSQL integration

✅ React Native mobile app with:
- Authentication flow
- Bottom tab navigation
- API integration
- Material Design UI

✅ Development environment:
- Hot reload for both backend and mobile
- API documentation
- Proper project structure

## Ready to Code!

You now have a fully functional development environment. Start building features according to the [prd.md](prd.md) timeline!

Good luck with JobTailor! 🚀

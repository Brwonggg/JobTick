# JobTailor - Quick Start Guide

## ✅ What's Running

### Backend API (FastAPI) - LIVE!

**Base URL:** http://localhost:8000

**Available Endpoints:**
- **Health Check:** http://localhost:8000/health
- **API Documentation (Interactive):** http://localhost:8000/docs
- **Alternative Docs:** http://localhost:8000/redoc

### Test the API

Open your browser and visit:
- http://localhost:8000 - Root endpoint
- http://localhost:8000/docs - **Try out the API interactively!**

## 🔑 Try Creating an Account

### Option 1: Using the Interactive API Docs

1. Open http://localhost:8000/docs in your browser
2. Find the **POST /api/v1/auth/register** endpoint
3. Click **"Try it out"**
4. Fill in the request body:
```json
{
  "email": "test@example.com",
  "password": "testpassword123",
  "date_of_birth": "2000-01-01",
  "user_type": "student"
}
```
5. Click **"Execute"**
6. You should see a success response with your user data!

### Option 2: Using curl (Command Line)

```bash
curl -X POST "http://localhost:8000/api/v1/auth/register" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "testpassword123",
    "date_of_birth": "2000-01-01",
    "user_type": "student"
  }'
```

### Login and Get Token

1. Go to http://localhost:8000/docs
2. Find **POST /api/v1/auth/login**
3. Click **"Try it out"**
4. Enter:
   - username: `test@example.com`
   - password: `testpassword123`
5. Copy the `access_token` from the response

### Use Protected Endpoints

1. In the docs page, click the **"Authorize"** button at the top
2. Paste your token in the format: `Bearer your-token-here`
3. Now you can try protected endpoints like:
   - **GET /api/v1/users/me** - Get your profile
   - **GET /api/v1/resumes/** - List your resumes
   - **GET /api/v1/applications/** - List your applications

## 📁 What's Been Set Up

### Backend Structure
- ✅ FastAPI application running on port 8000
- ✅ SQLite database (jobtailor.db)
- ✅ User authentication with JWT tokens
- ✅ Database models (User, Resume, Job, Application)
- ✅ API endpoints for all core features

### Database Tables Created
- **users** - User accounts and profiles
- **resumes** - Resume storage
- **jobs** - Job listings
- **applications** - Application tracking

## 🚀 Available API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Create new account
- `POST /api/v1/auth/login` - Login and get token
- `GET /api/v1/auth/me` - Get current user

### Users
- `GET /api/v1/users/me` - Get profile
- `PATCH /api/v1/users/me` - Update profile

### Resumes
- `GET /api/v1/resumes/` - List all resumes
- `POST /api/v1/resumes/` - Create new resume
- `GET /api/v1/resumes/{id}` - Get specific resume
- `PATCH /api/v1/resumes/{id}` - Update resume
- `DELETE /api/v1/resumes/{id}` - Delete resume

### Jobs
- `GET /api/v1/jobs/` - Search jobs (with filters)
- `GET /api/v1/jobs/{id}` - Get job details

### Applications
- `GET /api/v1/applications/` - List applications
- `POST /api/v1/applications/` - Create application
- `GET /api/v1/applications/{id}` - Get application
- `PATCH /api/v1/applications/{id}` - Update application

## 🛠️ Managing the Server

### Check if Server is Running
```bash
curl http://localhost:8000/health
```

Should return: `{"status":"healthy"}`

### View Server Logs
The server is running in the background. To see logs:
```bash
cd jobtailor/backend
# Logs are in the task output file
```

### Stop the Server
Use the `/tasks` command in Claude Code or:
```bash
# Find the process
netstat -ano | findstr :8000

# Kill it (Windows)
taskkill /PID <process_id> /F
```

### Restart the Server
```bash
cd jobtailor/backend
venv\Scripts\activate
uvicorn app.main:app --reload --port 8000
```

## 📱 Mobile App (Not Yet Running)

To run the mobile app, you need to:

1. **Install Node.js** (if not installed)
   - Download from: https://nodejs.org/
   - Choose LTS version

2. **Set up mobile app:**
   ```bash
   cd jobtailor/mobile
   npm install
   npm start
   ```

3. **View on device:**
   - Install "Expo Go" app on your phone
   - Scan QR code to view the app

## 🎯 Next Steps

### 1. Explore the API
- Open http://localhost:8000/docs
- Try creating users, resumes, and applications
- Test all endpoints interactively

### 2. Install Node.js for Mobile App
- Download from https://nodejs.org/
- Then run the mobile app setup

### 3. Add Your OpenAI API Key (Optional)
Edit `jobtailor/backend/.env`:
```
OPENAI_API_KEY=your-actual-api-key-here
```

### 4. Build Features
Follow the PRD timeline in `prd.md`:
- Phase 2: Resume parsing
- Phase 3: AI tailoring
- Phase 4: Job aggregation

## 🐛 Troubleshooting

### Backend not responding?
```bash
# Check if running
curl http://localhost:8000/health

# Check what's using port 8000
netstat -ano | findstr :8000
```

### Database errors?
```bash
# Recreate database
cd jobtailor/backend
rm jobtailor.db
venv/Scripts/python.exe init_db.py
```

### Module import errors?
```bash
# Make sure you're in the backend directory
cd jobtailor/backend

# Run with PYTHONPATH
PYTHONPATH=. venv/Scripts/python.exe app/main.py
```

## 📚 Documentation

- **Backend README:** [jobtailor/backend/README.md](backend/README.md)
- **Mobile README:** [jobtailor/mobile/README.md](mobile/README.md)
- **Product Requirements:** [prd.md](prd.md)
- **Full Setup Guide:** [GETTING_STARTED.md](GETTING_STARTED.md)

## 🎉 You're All Set!

Your JobTailor backend is **LIVE** and ready to use!

Visit **http://localhost:8000/docs** to start testing the API.

Happy coding! 🚀

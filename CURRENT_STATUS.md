# JobTailor - Current Status

## Access Links

| Platform | URL | Command |
|----------|-----|---------|
| **Web App** | http://localhost:3003 | `npm run web` |
| **Backend API** | http://localhost:8000 | `npm run backend` |
| **API Docs** | http://localhost:8000/docs | (same as backend) |

---

## Navigation Structure (5 Tabs)

| Tab | Icon | Description |
|-----|------|-------------|
| **Home** | 🏠 | Jobs matching your profile, personalized recommendations |
| **Search** | 🔍 | Job search with filters (salary, experience, location, etc.) |
| **Profile** | 👤 | Personal details, resume upload & tailoring |
| **Analytics** | 📊 | Sankey diagram of applications, conversion rates, metrics |
| **Settings** | ⚙️ | Notifications, privacy, preferences, account |

---

## Quick Start

### 1. Start Backend
```bash
cd c:\Users\Brand\jobtailor
npm run backend
```

### 2. Start Web App
```bash
cd c:\Users\Brand\jobtailor
npm run web
```
Then open: **http://localhost:3003**

---

## What's Built

### Web App Screens

1. **Home** - Personalized job matches based on user profile
2. **Search** - Full job search with filters:
   - Job type (Full-time, Part-time, Internship, Contract)
   - Salary range
   - Experience level
   - Location
   - Remote only toggle
3. **Profile** (3 sub-tabs):
   - Details - Personal information management
   - Resumes - Upload and manage resumes
   - Tailor - AI resume tailoring with 3 levels
4. **Analytics**:
   - Application flow Sankey diagram
   - Conversion rates (Application → Interview → Offer)
   - Advanced metrics (response time, match score, trends)
5. **Settings**:
   - Notifications (email, push, alerts)
   - Privacy settings
   - Preferences (theme, language, currency)
   - Account management

### Backend (FastAPI) - Port 8000
- User registration and authentication (JWT)
- Resume CRUD operations
- AI resume tailoring (3 levels)
- Job listings and search
- Application tracking
- SQLite database
- RESTful API with OpenAPI docs

---

## Project Structure

```
jobtailor/
├── backend/           # FastAPI backend
├── mobile/            # React Native + Expo app
├── mobile-web/        # React + Vite web app
│   └── src/
│       ├── screens/
│       │   ├── HomeScreen.jsx
│       │   ├── SearchScreen.jsx
│       │   ├── ProfileScreen.jsx
│       │   ├── AnalyticsScreen.jsx
│       │   └── SettingsScreen.jsx
│       └── components/
│           └── BottomNav.jsx
├── shared/            # Shared code (types, API, utils)
└── package.json       # Root scripts
```

---

## Commands Reference

| Command | Description |
|---------|-------------|
| `npm run backend` | Start FastAPI backend on port 8000 |
| `npm run web` | Start web app |
| `npm run install:all` | Install dependencies for web and mobile |

---

## Coming Next
- Job aggregation from multiple sources
- Push notifications
- Real-time application status updates
- Interview scheduling

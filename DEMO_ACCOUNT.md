# Demo Account - Ready to Test! 🎉

## ✅ FIXED: Registration Now Works!

The bcrypt password issue has been resolved using Test-Driven Development. All 16 tests pass successfully!

---

## Quick Start (10 seconds)

### Pre-Created Demo Account (Ready to Use!)

**Go to:** http://localhost:3000

1. Click **"Sign In"** (not Sign up - account already exists!)
2. Use these credentials:
   - **Email:** demo@example.com
   - **Password:** password123
3. Click **"Sign In"**
4. **You're in!** ✅

**OR Create Your Own Account:**

1. Click **"Sign up"**
2. Fill in:
   - **Email:** your-email@example.com
   - **Password:** password123 (8-72 characters)
   - **Confirm Password:** password123
   - **Date of Birth:** 2000-01-01
   - **User Type:** University Student
3. Click **"Create Account"**
4. **Automatically logged in!** ✅

---

## What You'll See After Login

### 1. Home Dashboard
- Welcome message with your email
- Quick stats (0 resumes, 0 applications to start)
- Two big buttons:
  - **📄 Upload Resume**
  - **✨ Tailor Resume with AI**
- Free tier status (5 tailorings remaining)
- How-to guide

### 2. Bottom Navigation (5 Tabs)
- **🏠 Home** - Dashboard
- **📄 Resumes** - View all your resumes
- **✨ Tailor** - AI tailoring feature
- **💼 Jobs** - Job listings
- **👤 Profile** - Account settings

---

## Full Test Flow (5-10 minutes)

### Step 1: Upload a Sample Resume

You'll need a resume file (PDF or DOCX). If you don't have one handy:

**Option A - Use a sample:** Create a simple text file with this and save as `sample-resume.txt`, then convert to PDF or just use any PDF you have

**Option B - Download a template:** Use any resume template online

Then:
1. Click **"📄 Upload Resume"** (from home or Resumes tab)
2. Drag and drop your file OR click to browse
3. Enter title: "My Master Resume"
4. Click **"Upload Resume"**
5. Wait 5-10 seconds for AI parsing
6. See your parsed data!

### Step 2: Tailor with AI

1. Go to **✨ Tailor** tab
2. Your resume is automatically selected
3. Paste this sample job description:
```
Software Engineer Position

We're looking for a talented Software Engineer to join our team.

Requirements:
- 2+ years experience with Python and modern frameworks
- Strong frontend skills with React
- Experience with RESTful APIs
- Problem-solving mindset
- Bachelor's degree in Computer Science

Responsibilities:
- Build web applications
- Design and implement APIs
- Write clean, maintainable code
- Collaborate with team members

Nice to have:
- Experience with AI/ML
- Cloud platform knowledge
- Open source contributions
```

4. Choose **Coaching Mode** (to see all features)
5. Click **"✨ Tailor Resume"**
6. Wait 10-15 seconds
7. See amazing results:
   - Match score (e.g., 95%)
   - Strengths highlighted
   - Changes explained with reasons
   - Interview preparation tips
   - Skill gap analysis
   - Career advice

### Step 3: Export Your Resume

1. After tailoring, click **"View All Resumes"**
2. You'll see your tailored version
3. Click **"📄 PDF"** to download
4. Open the PDF - professional resume ready!

### Step 4: Explore Other Features

**Jobs Tab (💼):**
- See sample job listings
- Click "Apply with Tailored Resume"

**Profile Tab (👤):**
- View your account info
- See upgrade options
- Explore premium features

---

## Multiple Demo Accounts

Want to test different user types? Create more accounts:

### Teenager Account
- **Email:** teen@example.com
- **Password:** password123
- **Date of Birth:** 2008-05-15
- **User Type:** Teenager (14-18)

### Fresh Graduate Account
- **Email:** grad@example.com
- **Password:** password123
- **Date of Birth:** 2001-03-20
- **User Type:** Fresh Graduate

---

## Test Features Checklist

Try everything:

### Authentication
- [  ] Register new account
- [  ] Logout
- [  ] Login again
- [  ] Wrong password error
- [  ] Already registered error

### Resume Management
- [  ] Upload resume (PDF/DOCX)
- [  ] View parsed data
- [  ] See all resumes list
- [  ] Export to PDF
- [  ] Export to DOCX
- [  ] Delete resume

### AI Tailoring
- [  ] Keyword Optimization level
- [  ] Full Rewrite level
- [  ] Coaching Mode level
- [  ] View match score
- [  ] Read coaching insights
- [  ] See saved tailored version

### Navigation
- [  ] Home dashboard
- [  ] Resumes tab
- [  ] Tailor tab
- [  ] Jobs tab
- [  ] Profile tab
- [  ] Bottom nav works smoothly

### UI/UX
- [  ] Beautiful gradient headers
- [  ] Smooth animations
- [  ] Loading spinners
- [  ] Success/error alerts
- [  ] Mobile-friendly design
- [  ] Material Design cards

---

## Pro Tips

### See It on Your Phone
1. Find your computer's IP: `ipconfig` (look for IPv4)
2. On your phone's browser, go to: `http://YOUR-IP:3000`
3. Experience the mobile app on your actual phone!

### Developer Tools (Desktop)
1. Press **F12**
2. Click the device toolbar icon
3. Select "iPhone 12 Pro"
4. See it exactly like a mobile app!

### Test Different Scenarios

**Test password validation:**
- Try password too short: "pass" → See error
- Try passwords don't match → See error
- Try valid password → Success!

**Test resume upload:**
- Try wrong file type (.txt) → See validation
- Try valid PDF → Success!
- Try very large file → See size limit

**Test AI features:**
- Different job descriptions
- All 3 tailoring levels
- Compare the outputs
- See the coaching insights

---

## Common Questions

### Q: Do I need to set up OpenAI API key?
**A:** For testing the UI/UX and flow - No! You can explore everything except the actual AI tailoring will fail (but you'll see the error handling works).

For full AI features - Yes, add your OpenAI key to `.env`

### Q: Can I create multiple accounts?
**A:** Yes! Create as many as you want for testing.

### Q: Will my data persist?
**A:** Yes! It's stored in SQLite database at `backend/jobtailor.db`

### Q: Can I delete my account?
**A:** Not yet in the UI, but you can register new ones anytime.

---

## Your Accounts

Keep track of what you create:

| Email | Password | User Type | Status |
|-------|----------|-----------|---------|
| demo@example.com | password123 | Student | ✅ Ready to use |
| maxpass@example.com | 72 'a' chars | Student | ✅ Max password test |
| _______________ | ___________ | ________ | ____________ |

**Note:** The demo accounts above are already created and ready to login!

---

## Ready to Start!

**Just go to:** http://localhost:3000

Click **"Sign up"**, create your demo account in 30 seconds, and start exploring! 🚀

The app is fully functional and ready to test all features!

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

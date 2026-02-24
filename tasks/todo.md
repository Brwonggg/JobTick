# Restore AI-Powered Resume Formatting + PDF Export

## Task 1: Restore AI Formatting (Complete)

**Root cause:** OpenAI formatting prompt was never migrated from Python backend to Convex.

**Fix:** Added `formatFromForm` Convex action + updated ResumeCreator to call it.

- [x] Add `formatFromForm` action to `convex/resumes.ts`
- [x] Update `ResumeCreator.jsx` to call `formatFromForm`
- [x] Deploy and verify

## Task 2: Fix Export PDF — Jake's Resume Template (Complete)

**Root cause:** PDF export was removed during Convex migration. ResumeCreator had a stub ("coming soon"), ResumeViewer fell back to `window.print()`.

**Fix:** Ported the Jake Ryan LaTeX template from `backend/app/services/resume_export.py` (ReportLab) to client-side JavaScript using `jsPDF`.

- [x] Install jsPDF in mobile-web
- [x] Create `src/utils/exportResumePdf.js` — full port of Jake's Resume template
- [x] Update `ResumeCreator.jsx` — call `exportResumePdf(preview.parsed_data, title)`
- [x] Update `ResumeViewer.jsx` — call `exportResumePdf(localData, resume.title)`

## Review

**Files changed:**
- `mobile-web/package.json` — Added `jspdf` dependency
- `mobile-web/src/utils/exportResumePdf.js` — **New file**: Jake Ryan template PDF generator (Times font, centered name, section headers with rules, two-column layout, bullet points)
- `mobile-web/src/components/ResumeCreator.jsx` — Import + use `exportResumePdf`, replaced "coming soon" stub
- `mobile-web/src/components/ResumeViewer.jsx` — Import + use `exportResumePdf`, replaced `window.print()` fallback
- `mobile-web/convex/resumes.ts` — Added `formatFromForm` action
- `mobile-web/src/styles/App.css` — Added `@media print` CSS (may be unused now but harmless)

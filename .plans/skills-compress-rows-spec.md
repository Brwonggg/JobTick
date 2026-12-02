# Spec: Compress technical skills into fewer rows

## Goal
The bottom resume section shows too many rows (Languages, Frameworks, Tools, Databases, Certifications, Honors & Awards, Interests). Collapse the technical skills into **two** rows so the section is shorter and still ATS/recruiter friendly:

> **Languages:** Python, Java, SQL / **Technologies:** React, Docker, Git, PostgreSQL / **Certifications:** … / **Honors & Awards:** … / **Interests:** …

Paths are relative to `mobile-web/`.

## Decisions (from the interview)

| Topic | Decision |
|---|---|
| Layout | Two technical rows: **Languages** and **Technologies** (frameworks, libraries, tools, platforms, databases, cloud). Then Certifications, Honors & Awards, Interests, unchanged and last (order from the previous change). |
| Row label | "Technologies". |
| Step 5 form | Replace the four skill inputs with two required inputs that mirror the rows: "Programming Languages" and "Technologies" (placeholder e.g. `React, Node.js, Docker, Git, PostgreSQL`). Certifications, Honors & Awards, Interests stay as they are. |
| Classification | AI classifies. Update the `formatFromForm` prompt's allowed categories to `languages` and `technologies`; misplaced items (e.g. Python typed into Technologies, SQL) are reclassified. Items in Technologies keep the order the user typed. |
| Old saved resumes | Not migrated. A display-time fold in the shared helper `orderedSkillEntries` (`src/utils/skillSections.js`) merges every technical category other than `languages` into one `technologies` row, in stored order. Used by creator preview, resume viewer, profile screen and PDF, so old, uploaded and AI-parsed resumes all show the short layout. |
| Unknown categories | Also folded into Technologies (Libraries, Cloud, Methodologies, Concepts…). Only Languages, Certifications, Honors & Awards, Interests keep their own row. |
| Inline editing | On the first edit of a skills row in the preview/viewer, normalize the stored skills object to `{languages, technologies, certifications, honors_awards, interests}` and then apply the edit. Untouched resumes stay as stored. Prevents a duplicate `technologies` row. |
| Tailoring | No change. The tailoring prompt keeps the stored keys and reorders within them; the display fold then merges. Relevance order is approximate across the merged row. The subset/no-new-skills rule is untouched. |
| PDF bolding | Bold terms are taken from Languages + Technologies items (same set as today). Certifications, Honors & Awards, Interests are still excluded. |

## Implementation outline (keep the changes minimal)
1. `src/utils/skillSections.js`: in `orderedSkillEntries`, build `languages` (if present), a merged `technologies` (all other non-tail keys, items concatenated, de-duplicated case-insensitively), then `certifications`, `honors_awards`, `interests`. Add `skillLabel('technologies') = 'Technologies'` if the capitalise fallback does not already give it. Export a small `normalizeSkills(skills)` used by edit handlers.
2. `src/components/ResumeCreator.jsx`: STEPS `skills.fields` (replace languages/frameworks/tools/databases with languages + technologies), `formData.skills` initial state, `skillsText` sent to `formatFromForm`, and the preview edit handler (call `normalizeSkills` before applying an edit).
3. `src/components/ResumeViewer.jsx`: same normalize-on-edit in its skills edit path (line ~49).
4. `convex/resumes.ts`: `formatFromForm` prompt: categories become Languages and Technologies (keep the reclassification rule, update the examples); tailoring prompt unchanged.
5. `src/utils/exportResumePdf.js`: bolding uses the folded Languages + Technologies items (should work through `orderedSkillEntries`; verify the tech-term collection loop around line 61).
6. Backfill/autofill: resumes that prefill the form from a master resume's skills (if any) must read the new keys; check `ResumeCreator` prefill code.

## Edge cases
- Resume with only `languages`: no Technologies row. Resume with no `languages` key: only Technologies.
- Empty arrays or strings are skipped; duplicates across merged categories are removed.
- Uploaded resumes with a single "Skills" category: it is folded into Technologies, so Languages won't appear as its own row (accepted limitation).
- Skills stored as a string instead of an array: keep existing handling.
- Backend `resume_export.py` has its own fixed order and is not used by the app's frontend PDF; left alone.

## Verification
- `npm run build`; push backend to Development with `npx convex dev --once`.
- Browser: create a resume with languages + technologies (put Python in Technologies, SQL in either) and confirm reclassification and order; open an old resume with 4+ skill keys and confirm it shows 2 technical rows; edit the Technologies row and check no duplicate row; export a PDF and confirm bolding and row order.
- Deploying to production needs the Convex prod deploy plus the Vercel push.

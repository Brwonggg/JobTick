# Split the Projects step into two pages (Create Resume, Step 4)

## Context
Step 4 currently stacks the GitHub import (URL box, Find repos, repo checklist, Import button) on top of the project form cards. That is a lot on one screen. Split it into two pages inside the same step: page one imports from GitHub, page two edits the project cards (Project Name, Technologies, Dates, Links, What It Does, Impact 1, Impact 2).

File: `mobile-web/src/components/ResumeCreator.jsx` only. No backend or schema change.

## Decisions (from the interview)
- **Step model:** sub-pages of step 4. Progress stays 5 dots and "Step 4 of 5". No new `STEPS` entry. Label shows the sub-page, e.g. "Step 4 of 5: Projects · Import" / "Step 4 of 5: Projects".
- **Page one (Import):** GitHub input (prefilled from Personal Details as today, user must click Find repos; no auto-fetch), repo checklist, error alert. Optional.
- **Page two (Form):** exactly today's project cards, Add Another Project (max 5), delete confirm and validation, minus the import block. No "Import more" link; Back is the way back.
- **Next on page one:**
  - always enabled (page is optional);
  - if repos are ticked, Next runs the import then advances to page two (ticks are never lost);
  - if nothing is ticked, Next advances to page two with the existing empty starter card;
  - on import error, stay on page one and show the error inline.
  - The separate "Import projects" button is removed; Next is the single primary action.
- **After import:** auto-advance to page two with the imported cards shown, ready for Impact 1 / 2.
- **Back:** page two → page one (repo list and ticks preserved, since the `gh*` state already lives in `ResumeCreator`); page one → Education (step 3). Re-importing still skips repos already added and never exceeds 5 projects (existing behaviour in `importGithubProjects`).
- **Guidance panel ("Include:") per page:**
  - Import page: public repos only, pick up to 5, optional, you add your own numbers on the next page.
  - Form page: existing two bullets ("Add all your projects — top 3 most relevant…", "…add your own numbers in Impact 1 and 2").

## Implementation outline
1. Add `const [projectsPage, setProjectsPage] = useState('import')`.
2. `handleNext`: if on projects step and `projectsPage === 'import'` → if `ghPicked.length` await `importGithubProjects()` (must return success/failure so failure keeps the user on the page), then `setProjectsPage('form')`; return. Otherwise existing behaviour.
3. `handleBack`: if on projects step and `projectsPage === 'form'` → `setProjectsPage('import')`; return. Entering the projects step from Education always starts at `'import'`; going Back from Skills etc. into step 4 should land on `'form'` (the user already passed it), so set the page when changing steps.
4. `canProceed`: on projects + import page return `true` (skip the "every project has required fields" check, which only applies to the form page).
5. Render: wrap the import block in `projectsPage === 'import'` and the project cards in `projectsPage === 'form'`. Pick the instructions list from the page (a second `instructions` array on the projects STEPS entry, e.g. `importInstructions`).
6. Step label: append " · Import" on the import page.
7. Progress dot click (`i <= step && setStep(i)`) and the Ctrl+Enter handler: route through the same page logic so Ctrl+Enter on the import page behaves like Next. Clicking the step-4 dot from a later step lands on `'form'`.
8. Keep `importGithubProjects` logic; change it only to return a boolean (and not clear picks on failure).

## Edge cases
- No GitHub handle / user never typed one: page one still shows; Next skips straight to a blank form.
- Find repos returns nothing or errors: inline message, Next still works (skips).
- Import fails (rate limit, network, AI error): stay on page one, show error, ticks preserved.
- Existing typed project cards are never overwritten (unchanged).
- Navigating back to step 4 after generating the preview (`handleBack` from preview sets step to last step) is unaffected; only step 4 gets sub-pages.

## Verification
- `npm run build` in `mobile-web/`.
- Browser: Education → Next lands on import page (label "· Import", import guidance); Next with nothing ticked → blank form page; Back → import page with repo list still there; tick 2 repos + Next → cards prefilled on form page; Back/Forward keeps data; Next on form page validates required fields; dot click and Ctrl+Enter behave.
- Failure case: bad username shows error and Next still skips.
- Real import needs the `GITHUB_TOKEN` already configured in Convex env.

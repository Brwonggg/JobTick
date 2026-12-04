# Compress technical skills into two rows (Languages + Technologies)

Spec: `.plans/skills-compress-rows-spec.md`. Paths are relative to `mobile-web/`. Old resumes are merged at display time; nothing is migrated.

- [x] **Shared helper.** In `src/utils/skillSections.js`, make `orderedSkillEntries` return `languages`, one merged `technologies` row (all other technical categories, de-duplicated), then certifications, honors & awards, interests. Add `normalizeSkills()` for edits.
- [x] **Step 5 form.** In `ResumeCreator.jsx`, replace the four skill inputs with "Programming Languages" and "Technologies"; update initial state and the `skillsText` sent to the AI; check the master-resume prefill.
- [x] **Inline edit.** Call `normalizeSkills` before applying a skills edit in `ResumeCreator.jsx` and `ResumeViewer.jsx` (no duplicate row).
- [x] **AI prompt.** In `convex/resumes.ts` change `formatFromForm` categories to Languages and Technologies (tailoring untouched).
- [x] **PDF.** Confirm bolding in `src/utils/exportResumePdf.js` still uses Languages + Technologies items.
- [x] **Verify.** `npm run build`, `npx convex dev --once`, then check the browser: new resume, old resume with 4+ keys, edit a row, export PDF.

## Review
- **Display:** `orderedSkillEntries` now returns Languages, one merged Technologies row (all other technical categories, de-duplicated, stored order), then Certifications, Honors & Awards, Interests. Old, uploaded and tailored resumes get this without migration.
- **Form:** Step 5 has "Programming Languages" and "Technologies" instead of four inputs; both required.
- **Editing:** the preview and viewer convert the stored skills to the folded shape (`normalizeSkills`) before applying a skills edit, so no duplicate row.
- **AI prompt:** `formatFromForm` now uses only `languages` and `technologies` (plus certifications) and keeps the user's order. Tailoring is untouched.
- **PDF:** bolding reads every skill key, so it still covers Languages and Technologies; no change needed.
- **Verified:** `npm run build` passes, backend pushed to Development, and a quick Node check of the fold looks right.
- **Not verified in the browser** (needs sign-in). Not deployed to production.

---

# Split Projects (Step 4) into an Import page and a Form page

Spec: `.plans/projects-two-page-split-spec.md`. Only `mobile-web/src/components/ResumeCreator.jsx` changes. Step 4 stays one step ("Step 4 of 5") with two sub-pages tracked by a `projectsPage` state.

- [x] **State + navigation.** Add `projectsPage` (`'import'` | `'form'`). `handleNext` on the import page: if repos are ticked, import then advance; else just advance. `handleBack` on the form page returns to the import page. Entering step 4 from Education lands on `'import'`; coming back from a later step or a dot click lands on `'form'`. Ctrl+Enter follows the same logic.
- [x] **Import helper.** Make `importGithubProjects` return success/failure so a failed import keeps the user on page one with the error shown and ticks kept.
- [x] **Validation.** `canProceed` returns true on the import page (it's optional); required-field checks apply on the form page only.
- [x] **Render.** Import block (URL box, Find repos, checklist) only on the import page, with the separate "Import projects" button removed. Project cards and "Add Another Project" only on the form page. Step label gets " · Import" on page one.
- [x] **Guidance.** Add a second instructions list for the import page and pick the list by page.
- [x] **Verify.** `npm run build`, then in the browser walk: Education → Next, skip, Back, import 2 repos, form prefilled, validation, dot click, bad username.

## Review
- **Two pages, one step:** a `projectsPage` state (`import` | `form`) splits step 4. The progress bar still reads "Step 4 of 5" (page one adds " · Import").
- **Import page:** GitHub box, Find repos and the checklist. Next is always enabled. If repos are ticked, Next imports them then moves on; if the import fails it stays here with the error and ticks kept. The separate "Import projects" button is gone.
- **Form page:** the project cards, unchanged. Back returns to the import page and the repo list is kept (it is no longer cleared after an import; ticks are).
- **Entering step 4:** Next from Education lands on the import page; Back from later steps lands on the form page.
- **Guidance:** import page has its own "Include:" bullets (`importInstructions`).
- **Also:** Next and Ctrl+Enter are disabled while an import/lookup is running.
- **Verified:** `npm run build` passes.
- **Not verified in the browser:** the preview needs a signed-in session, so I did not click through the flow. Please try: Education → Next, skip, Back, import repos.

---

# Academic Honours (and GPA) in the Education section

Spec: `.plans/education-honours-spec.md`. Code builds one education bullet, `GPA: … | <honours>`, from exactly what the user typed; the AI never sees GPA or honours. Paths are relative to `mobile-web/`.

- [x] **ResumeCreator.** Add an "Academic Honours (optional)" field per education entry. Stop sending GPA to the AI. After the AI step, set each education entry's `achievements` to the built bullet (only when the entry counts match). Remove Dean's List from the Step 5 placeholder.
- [x] **Tailoring backend.** Copy education `achievements` back from the original resume (by position, same-count guard).
- [x] **Verify.** `npm run build`, push to Convex Development, create a resume with two schools in the browser, export a PDF.

## Review
- **Step 2:** each education entry now has "Academic Honours (optional)" after GPA. I also replaced a leftover, unused `achievements: ''` in the "add education" entry with `honours: ''`.
- **Not sent to the AI:** GPA and honours. After the AI returns, the code sets each school's bullets to one line: `GPA: 3.85/4.0 | First Class Honours, Dean's List (2023, 2024)`.
  - If only one of them is filled in, the bullet shows that part. If neither is, there's no bullet.
  - GPA text that already says "GPA" isn't prefixed again.
  - It only applies when the AI returns the same number of schools as the form.
- **Step 5:** the Honors & Awards placeholder is now `e.g. 1st Place HackMIT 2024, Google Code Jam Finalist` (no Dean's List).
- **Tailoring (`convex/resumes.ts`):** education bullets are copied back from the original resume by position, when the counts match. The tailoring output format had no place for them before, so they could be dropped.
- **Fixes an existing bug:** GPA was collected but never reliably shown. It now always appears in the bullet.
- **Verified:**
  - `npm run build` passes, and the backend is pushed to Convex Development.
  - On localhost I created a resume with two schools:
    - NUS with GPA and honours shows `GPA: 3.85/4.0 | First Class Honours, Dean's List (2023, 2024)` in both the preview and the PDF.
    - Raffles JC with neither has no bullet.
  - The Step 5 placeholder is updated, and there are no console errors.
- **Not verified:** a live tailor run, which needs a job URL and uses a credit.

---

# Add Honors & Awards and Interests to Step 5 (Skills, Awards & Interests)

Spec: `.plans/skills-awards-interests-spec.md`. Store the two new rows inside `skills` as `honors_awards` and `interests`. Code adds them verbatim; the AI never formats them. Paths are relative to `mobile-web/`.

- [x] **Shared helper.** New `src/utils/skillSections.js`: labels, heading rule, ordering (the new rows always last).
- [x] **ResumeCreator.** Rename the step and add two optional fields. Add the rows to the AI result without sending them to the AI. The preview uses the helper.
- [x] **ResumeViewer, PDF, ProfileScreen.** Use the helper for heading, labels and order. The PDF leaves the new rows out of the tech-term bolding.
- [x] **Tailoring backend.** Add a prompt rule (keep the rows and only reorder them). Code restores a row whose items differ from the original.
- [x] **Verify.** `npm run build`, push to Convex Development, create and view a resume in the browser, export a PDF.

## Review
- **New helper:** `src/utils/skillSections.js`, about 30 lines. It holds the labels ("Honors & Awards", "Interests"), the heading rule (Technical Skills / Skills & Awards / Skills & Interests / Skills, Awards & Interests) and the row order (the new rows always last).
- **ResumeCreator:**
  - Step 5 is renamed "Skills, Awards & Interests" and has two optional fields.
  - Their text is never sent to the AI. After the AI returns, the code splits it on commas and adds it as the `honors_awards` and `interests` rows.
  - The preview uses the helper.
- **ResumeViewer, ProfileScreen and the PDF:** now use the helper for the heading, labels and order, in place of the hardcoded "Technical Skills". The PDF leaves the two rows out of the tech-term bolding.
- **Tailoring (`convex/resumes.ts`):**
  - A prompt rule keeps both rows word for word, with reordering allowed.
  - After the AI responds, the code restores either row if its items differ from the original.
- **Existing resumes:** they have no new rows, so they still show "Technical Skills" and look the same. No data migration.
- **Verified:**
  - `npm run build` passes, and the backend is pushed to Convex Development.
  - On localhost I filled all 5 steps and generated a resume:
    - The preview heading is "SKILLS, AWARDS & INTERESTS", with the tech rows, then Honors & Awards, then Interests, exactly as typed.
    - The exported PDF has the same heading, labels and order.
  - The heading rule gives the right result in all four cases.
  - No console errors.
- **Not verified:** I didn't run a live tailor (it needs a real job URL and uses a credit). The restore code is small but untested end to end.
- **Known limit:** an award containing a comma splits into two items. The placeholder steers users to short names.

---

# Remove Daily Actions and Engineering Blogs (Resources page)

Remove both features completely. Keep the `dailyCompletions` and `companyResources` table definitions in `convex/schema.ts` for now, so existing data can't block a deploy. Paths are relative to `mobile-web/`.

- [x] **Daily Actions.** Delete `DailyActionsScreen.jsx`, `lib/dailyTasks.js` and `convex/dailyActions.ts`. Remove the `/daily` route, the sidebar button, the unused bottom-nav icons, the Home clipboard button, the dead hooks in Analytics and the landing-page pricing line. ~~Remove `dailyCompletions` from `deleteUserAndData`~~ (dropped, see Review).
- [x] **Engineering Blogs / Resources page.** Delete `ResourcesScreen.jsx`, `convex/resources.ts`, `convex/resourceActions.ts` and `convex/lib/curatedResources.ts`. Remove the `/resources` route, the sidebar and bottom-nav entries, `canUseCompanyResources` and the landing-page pricing line.
- [x] **CSS.** Remove the `daily-*`, `mobile-daily-btn`, `resources-*`, `top-blog*` and `btn-gradient-pill` rules.
- [x] **Verify.** Search for leftovers, `npm run build`, push to Convex Development and check in the browser.

## Review
- **Removed Daily Actions:** the screen, `lib/dailyTasks.js`, `convex/dailyActions.ts`, the `/daily` route, the sidebar button, the Home clipboard button, three unused bottom-nav icons and the pricing line. Analytics also ran daily-task hooks that rendered nothing; they're gone, along with its `useMutation` import, and Home's now-unused `navigate`.
- **Removed Engineering Blogs (whole Resources page):** `ResourcesScreen.jsx`, `convex/resources.ts`, `convex/resourceActions.ts`, `convex/lib/curatedResources.ts`, the `/resources` route, the sidebar and bottom-nav entries, `canUseCompanyResources` and the pricing line.
- **CSS:** removed 425 lines used only by these features. `.mobile-logout-btn`, `.tailor-tip-*` and `.more-menu*` are kept.
- **Kept:** the `dailyCompletions` and `companyResources` table definitions, so existing data can't block a deploy. The `dailyCompletions` entries in `users.ts` stay with the table.
- **Change from the plan:** I didn't edit `deleteUserAndData`. Removing `dailyCompletions` wouldn't fix it, because `usageTracking`, earlier in the same list, also has no `by_userId` index, and the function isn't called anywhere. That's a separate, pre-existing issue.
- **Verified:** the leftovers search is clean, `npm run build` passes, and the backend is pushed to Convex Development (`<dev-deployment>`). Signed in on localhost:
  - The desktop sidebar shows Dashboard, Analytics, Create, Tailor, Resumes, Email Templates and Interview Prep.
  - The mobile Resources menu shows Email Templates and Interview Prep.
  - Home has no clipboard button.
  - Home, Analytics, Templates, Interview Prep and Profile load.
  - The landing-page pricing lists neither feature.
  - No console errors.
- **Not handled:** the app has no fallback route, so `/daily` and `/resources` now show an empty page next to the sidebar. Nothing is committed or deployed to Production yet.

---

# Fix 5 bugs found in local vs live testing

Every fix is the smallest change that removes the root cause. Paths are relative to `mobile-web/`.

- [x] **1. Failed AI requests use up free credits.** Add `decrementMonthlyUsage` (`convex/lib/usageLimits.ts`) and a `refundUsage` internal mutation (`convex/subscriptions.ts`). In `resumes.tailor`, `interviewPrepActions` and `interviewCoachActions`, refund the credit if anything after the charge throws.
- [x] **2. Raw `[CONVEX …] Server Error` text shown to users.** Add `cleanErrorMessage` in `src/hooks/useErrorToast.jsx`, call it from `getFriendlyMessage`, and use it where `err.message` is shown inline (App.jsx, InterviewPrepScreen, ProfileScreen upload, ResumeCreator).
- [x] **3. Profile/Analytics show "0 resumes" / "No applications yet" while loading.** Keep the raw `useQuery` result for the `loading` check (same pattern as HomeScreen).
- [x] **4. "this month" shown for lifetime limits.** Add a `lifetime` prop to `UpgradePrompt`; pass it for applications (Home) and resume uploads (Profile).
- [x] **5. `Remove "" at from tracker?` for blank rows.** Build the delete message from whatever title/company exist.
- [x] Verify: `npm run build`, push Convex to the **Development** deployment (with your OK), and test each fix on localhost with the dev account.

## Review
- **1. Credits refunded on failure:** new `decrementMonthlyUsage` + `refundUsage`. The 3 AI actions charge as before (so double-clicks can't exceed the limit) and give the credit back if anything after the charge throws. Only code lines were re-indented; the AI prompt text is unchanged.
- **2. Clean error messages:** `cleanErrorMessage` pulls the real message out of Convex's `[CONVEX …] Server Error Uncaught Error: …` wrapper. If production hides the message, it shows "Something went wrong. Please try again." It's used by every toast and by the 7 inline error spots.
- **3. Loading state:** Profile and Analytics keep the raw query result for the loading check, matching HomeScreen. Verified on localhost: Profile shows a spinner, then "My Resumes (3)", with no "0 resumes" flash. Both screens call all their hooks before the early return, so this is safe.
- **4. Lifetime wording:** `UpgradePrompt` has a new `lifetime` prop. Verified: "You've used 4 of 10 free applications." and "You've used 2 of 2 free resume uploads."
- **5. Blank-row delete text:** verified: "Remove this application from tracker?"
- `npm run build` passes.
- **Fixes 1 and 2 verified on dev:** pushed to the Development deployment `<dev-deployment>` with `npx convex dev --once --configure existing --team <team> --project jobtick`. A tailor with a blocked URL now shows "URL points to a restricted address" (no `[CONVEX …]` text), and the tailor count stayed at 2/3. Before the fix, the same test moved it from 0/3 to 1/3.
- **Go-live check (before committing):** build passes. Dev and prod Convex have the same 9 settings. The OpenAI key (the same in dev and prod) answers HTTP 200 for `gpt-4o-mini` and `gpt-4o`. A real tailor on dev with a current LinkedIn job worked in about 30 seconds and the credit count went 2/3 → 3/3. The front-end changes don't depend on the new backend function, so Vercel and Convex can be deployed in either order.
- **Found during the check, not fixed:** (a) an expired LinkedIn job returns LinkedIn's sign-in page, and the app tailors against it without warning. (b) Tailoring scores are copied from the example in the prompt (85/80/90 for every job).
- **Not on live yet:** Production (`<prod-deployment>`) and Vercel still run the old code until you deploy.
- **Not done (by choice):** switching server errors to `ConvexError`, so live users will see the generic message instead of the specific reason.
- Nothing committed.

---

# Run mobile-web locally over plain HTTP (`npm run dev:local`)

## Problem
`npm run dev:local` crashes on first run. `vite.config.js` always loads `vite-plugin-mkcert` and sets `server.https: true`, so even the localhost script tries to install a trusted certificate, which needs `sudo`. The `--host`/`--port` flags in `dev:local` override the host and port but not HTTPS.

## Plan (2 small edits, `jobtick.dev` dev flow unchanged)
- [x] `mobile-web/package.json`: change `dev:local` to `vite --mode localhost --host localhost --port 5173`
- [x] `mobile-web/vite.config.js`: switch to `defineConfig(({ mode }) => ...)`; when `mode === 'localhost'`, skip `mkcert()` and set `https: false`. Every other mode stays exactly as it is now.
- [x] Verify: `npm run dev:local` serves http://localhost:5173, then test the app in the browser and compare it with live jobtick.dev
- [x] Verify: `npm run build` still succeeds (production build doesn't use localhost mode)

## Notes
- `.env.local` is still loaded in every mode, so keys keep working.
- `import.meta.env.DEV` stays `true` (PostHog stays opted out locally). Sentry's `environment` tag would read `localhost` instead of `development`, and only matters if a DSN is set.

## Review
- **Changes:** `dev:local` now runs Vite in `localhost` mode. In that mode `vite.config.js` skips `mkcert()` and serves plain HTTP. All other modes (`npm run dev` on jobtick.dev, `npm run build`) behave exactly as before.
- **Deviation from plan:** the mode is named `localhost`, not `local`. Vite refuses `local` because it clashes with the `.env.local` file suffix.
- **Verified:** `npm run build` succeeds. `npm run dev:local` serves http://localhost:5173 with no console errors. The landing page matches live jobtick.dev (same sections, pricing and FAQ). The login page loads Clerk using development keys.
- **Not verified:** signed-in screens. Local runs use the Clerk dev instance (`pk_test`), so this needs a dev account, separate from live accounts.

---

# Deploy mobile-web to Vercel (Production)

## Context
Deploy the mobile-web React frontend to Vercel for production. The app uses Convex (backend), Clerk (auth), and Polar (payments) — all currently on dev/sandbox. **No code changes needed** — everything is already environment-variable driven.

## Order of Operations

### 1. Clerk → Production
_Dashboard only — no code changes_
- [ ] Switch Clerk app to production (or create a production instance)
- [ ] Note the **production publishable key** (`pk_live_...`)
- [ ] Note the **production JWT issuer domain**
- [ ] Set up webhook endpoint:
  - URL: `https://<prod-convex>.convex.site/clerk-webhook`
  - Events: `user.created`, `user.updated`
  - Save the **signing secret** for step 3

### 2. Polar → Production
_Dashboard only — no code changes_
- [ ] Switch from sandbox to production in Polar dashboard
- [ ] Create production products (premium monthly + quarterly), note their IDs
- [ ] Create webhook endpoint:
  - URL: `https://<prod-convex>.convex.site/polar/events`
  - Events: `subscription.created`, `subscription.updated`, `subscription.active`, `subscription.canceled`, `subscription.revoked`
  - Save the **webhook secret** for step 3
- [ ] Create a production **organization token**

### 3. Convex → Production Deployment
_CLI + dashboard — no code changes_
- [ ] Run `cd mobile-web && npx convex deploy --prod`
- [ ] Set env vars in Convex dashboard (production deployment):
  - `CLERK_JWT_ISSUER_DOMAIN` — from step 1
  - `CLERK_WEBHOOK_SECRET` — from step 1 webhook signing secret
  - `POLAR_ORGANIZATION_TOKEN` — from step 2
  - `POLAR_WEBHOOK_SECRET` — from step 2
  - `POLAR_PRODUCT_PREMIUM_MONTHLY` — from step 2 product ID
  - `POLAR_PRODUCT_PREMIUM_QUARTERLY` — from step 2 product ID
  - `POLAR_SERVER` — `production`
- [ ] Sync Polar products: `CONVEX_DEPLOYMENT=prod:<dev-deployment> npx convex run polar:syncProducts`

### 4. Vercel → Deploy Frontend
_CLI or dashboard — no code changes_
- [ ] Create Vercel project (root directory: `mobile-web/`, framework: Vite)
- [ ] Set env vars in Vercel dashboard (Production):
  - `VITE_CONVEX_URL` — production Convex URL from step 3
  - `VITE_CLERK_PUBLISHABLE_KEY` — `pk_live_...` from step 1
  - `VITE_CONVEX_SITE_URL` — production Convex site URL from step 3
- [ ] Deploy: `npx vercel --prod`

### 5. Verify
- [ ] Visit `jobtick.vercel.app`
- [ ] Sign up via Clerk — confirm user appears in Convex production
- [ ] Load home screen — confirm Convex queries work
- [ ] Test subscription checkout — confirm Polar production flow
- [ ] Check Convex dashboard logs for webhook activity

### When You Add jobtick.dev Later
- Add custom domain in Vercel dashboard
- Update Clerk's allowed origins to include `jobtick.dev`
- No env var or code changes needed

---

# Fix: Domain Access & Cross-Device Data Sync

## Tasks
- [x] Remove `127.0.0.1 jobtick.dev` from Windows hosts file (manual — requires Admin)
- [x] Add email-based account merging in `getOrCreateUser` (`mobile-web/convex/users.ts`)
- [ ] User: Verify Vercel env vars match production Convex deployment

## Review

### Changes Made

**1. Hosts file (manual fix)**
- The Windows hosts file at `C:\Windows\System32\drivers\etc\hosts` had `127.0.0.1 jobtick.dev`, which redirected the domain to localhost on this machine. This caused ERR_CONNECTION_REFUSED since no local server was running. User needs to remove this line manually (requires Administrator).

**2. Email-based account merging — `mobile-web/convex/users.ts`**
- Modified the `getOrCreateUser` mutation to add an email fallback when looking up users.
- Previously: only looked up by `clerkId`. If not found, created a new user — which could create duplicate accounts if the same email signed in via different Clerk methods (email vs Google).
- Now: if `clerkId` lookup fails, checks for an existing user with the same email. If found, updates the existing record's `clerkId` to the current one (merging accounts). If not found at all, creates a new user as before.
- This is a ~10-line addition with no schema changes.

### Still Needed (manual)
- User should verify that `VITE_CONVEX_URL` in Vercel dashboard matches the intended Convex deployment. If local dev was using a different database than production, data saved locally won't appear in production.

---

# Interview Response Coach Feature

## Tasks
- [x] Add interviewScripts table to schema.ts
- [x] Add interview_coach usage limit (3/month free) to usageLimits.ts
- [x] Expose coach usage in subscriptions.ts getSubscriptionStatus
- [x] Add canInterviewCoach helper to useSubscription.js
- [x] Create static question bank (~30 questions) in interviewQuestions.js
- [x] Create interviewScripts.ts CRUD module (list, save, remove)
- [x] Create interviewCoachActions.ts AI assessment action
- [x] Add Coach tab and 4 sub-views to InterviewPrepScreen.jsx
- [x] Add minimal CSS for coach feature

## Review

### What was done
Added an "Interview Response Coach" feature as a new tab in the Interview Prep screen. Users can pick a question, type their answer, get AI assessment with scores and improvement suggestions (using the existing SuggestionCard accept/reject pattern), and save polished scripts to a repository.

### New files (3)
- `mobile-web/src/data/interviewQuestions.js` — Static bank of 30 curated interview questions across 4 categories (behavioral, situational, tough, technical/culture), same shape as generated questions
- `mobile-web/convex/interviewCoachActions.ts` — AI assessment action that uses Jina Search for industry best practices, scores responses on 6 criteria (specificity, framework compliance, relevance, impact, authenticity, conciseness), returns improvement suggestions in SuggestionCard format
- `mobile-web/convex/interviewScripts.ts` — CRUD module for saved scripts (list, save, remove with ownership checks)

### Modified files (5)
- `mobile-web/convex/schema.ts` — Added `interviewScripts` table with userId, question, category, originalResponse, improvedResponse, assessment, jobId, timestamps + indexes
- `mobile-web/convex/lib/usageLimits.ts` — Added `interview_coach: 3` to FREE_LIMITS (separate from interview_prep so they don't block each other)
- `mobile-web/convex/subscriptions.ts` — Added interviewCoach usage data to getSubscriptionStatus query
- `mobile-web/src/hooks/useSubscription.js` — Added `canInterviewCoach` boolean helper to all return paths
- `mobile-web/src/screens/InterviewPrepScreen.jsx` — Added Coach tab with 4 sub-views (question picker, response writer, assessment results with SuggestionCards, saved scripts repository) + ScriptCard sub-component
- `mobile-web/src/styles/App.css` — Added minimal coach-specific CSS class

### Key design decisions
- Coach gets its own usage counter (3/month free) separate from interview prep generation (1/month) so they don't block each other
- SuggestionCard.jsx reused as-is with no modifications
- Pre-built question bank + generated questions merged and deduplicated in the picker
- No changes to existing resume tailoring or interview prep tabs
- Assessment uses gpt-4o-mini + Jina Search for industry context (same pattern as existing features)

---

# Core 3 Features — Polish & Bug Fix Audit

## Tasks
- [x] Fix React Hooks violation in ResumeViewer (hooks after early return)
- [x] Fix OutcomePrompt application.id → application._id (outcome recording broken)
- [x] Remove DOCX from file picker (backend only supports PDF)
- [x] Fix Interview Prep loading spinner never showing
- [x] Sync masterResumeId to DB instead of localStorage only
- [x] Fix duplicate jobs on re-paste (stable URL-based externalId)
- [x] Fix appliedAt set at creation instead of on status change to "applied"
- [x] Fix STAR draft localStorage key collisions on regenerate
- [x] Include interviewed status in Interview Prep job selector
- [x] Remove dead suggestion interstitial blocking resume save
- [x] Add education section to tailored resume preview
- [x] Fix HomeScreen loading check to include applications
- [x] Fix upload overlay text during AI parse phase
- [x] Replace tailor failure alert() with inline error + rate limit message
- [x] Friendly rate limit error messages (HomeScreen + InterviewPrep)
- [x] Fix silent rename/delete failures (now shows toast)
- [x] Add try/catch to PDF export calls
- [x] Fix underscore replacement regex (only replaced first occurrence)
- [x] Fix dropdown drift on scroll (close on scroll)
- [x] Fix conversion popover for mobile/touch (click-to-toggle)
- [x] Add box-sizing to STAR textarea (was overflowing card)
- [x] Add missing .outcome-btn-no_response CSS class
- [x] Dead code cleanup (handleEditStart, Phase 5 stubs)

## Review

### What was done
Comprehensive audit and 23 surgical fixes across the 3 core features (Resume Tailoring, Job Tracker, Interview Prep). All changes are minimal and targeted — no refactors, no new features.

### Phase 1 — Critical Bugs (5 fixes)
- **ResumeViewer.jsx**: Moved useState/useMutation above early return to fix React Hooks violation that crashed when switching between resumes with/without parsedData
- **OutcomePrompt.jsx**: Changed `application.id` → `application._id` — outcome recording was completely broken
- **ProfileScreen.jsx**: Removed `.doc,.docx` from file input accept (backend only supports PDF via pdf-parse)
- **InterviewPrepScreen.jsx**: Separated query result from `?? []` fallback so loading spinner actually fires
- **ProfileScreen.jsx**: Master resume star now writes `isMaster: true/false` to DB via mutation (was localStorage-only, invisible to InterviewPrep and other devices)

### Phase 2 — Data Integrity (4 fixes)
- **jobActions.ts**: Derive `externalId` from URL instead of `Date.now()` — prevents duplicate jobs when same URL is pasted twice
- **jobActions.ts + HomeScreen.jsx**: `appliedAt` no longer set at creation; now set when status changes to "applied"
- **InterviewPrepScreen.jsx**: STAR draft localStorage keys now based on question text instead of array index — drafts survive regeneration
- **InterviewPrepScreen.jsx**: Job selector now includes both `interview_scheduled` and `interviewed` status jobs

### Phase 3 — Workflow Blockers (4 fixes)
- **ProfileScreen.jsx**: Removed dead suggestion review interstitial (suggestions were never populated, forcing an extra click to see the tailored resume)
- **ProfileScreen.jsx**: Added education section to tailored resume preview (was missing between personal info and experience)
- **HomeScreen.jsx**: Loading check now waits for both jobs AND applications queries (was showing empty table flash)
- **ProfileScreen.jsx**: Upload overlay now shows "Extracting your info with AI..." during parse phase instead of "Storing your file..."

### Phase 4 — Error Handling (4 fixes)
- **App.jsx + ProfileScreen.jsx**: Replaced browser `alert()` with `tailorError` state in context, shown as inline card with red border
- **HomeScreen.jsx + InterviewPrepScreen.jsx + App.jsx**: Rate limit errors now show friendly messages instead of raw "Rate limit exceeded for aiCall"
- **ProfileScreen.jsx**: Rename/delete failures now show toast notifications instead of being silently swallowed
- **ResumeViewer.jsx + ResumeCreator.jsx**: PDF export calls wrapped in try/catch with alert on failure

### Phase 5 — Polish (6 fixes)
- **ResumeViewer.jsx + ResumeCreator.jsx**: `.replace('_', ' ')` → `.replace(/_/g, ' ')` so all underscores are replaced (e.g. "machine_learning_tools" → "Machine Learning Tools")
- **HomeScreen.jsx**: Dropdowns now close on scroll (were using position:fixed and drifting away from anchor)
- **HomeScreen.jsx**: Conversion rate popover now click-to-toggle instead of hover-only (was broken on mobile/touch)
- **App.css**: Added `box-sizing: border-box` to `.prep-star-textarea` (was overflowing card by padding width)
- **App.css**: Added missing `.outcome-btn-no_response` CSS class (button was unstyled)
- **ResumeCreator.jsx + resumes.ts**: Removed dead `handleEditStart` function and Phase 5 stub actions (`score`/`editor`) that threw errors

### Files modified (10)
- `mobile-web/src/App.jsx` — TailoringContext: added tailorError state, removed alert()
- `mobile-web/src/screens/ProfileScreen.jsx` — DOCX removal, master resume DB sync, suggestion interstitial removal, education preview, upload overlay text, tailor error display, rename/delete toasts, parsing state
- `mobile-web/src/screens/HomeScreen.jsx` — Loading check, appliedAt on status change, rate limit messages, dropdown scroll close, conversion popover click-to-toggle
- `mobile-web/src/screens/InterviewPrepScreen.jsx` — Loading spinner fix, STAR key collision fix, interviewed status, rate limit messages
- `mobile-web/src/components/ResumeViewer.jsx` — Hooks violation fix, underscore regex, PDF try/catch
- `mobile-web/src/components/ResumeCreator.jsx` — Dead code removal, underscore regex, PDF try/catch
- `mobile-web/src/components/OutcomePrompt.jsx` — application.id → application._id
- `mobile-web/convex/jobActions.ts` — Stable URL-based externalId, removed appliedAt from creation
- `mobile-web/convex/resumes.ts` — Removed Phase 5 stub actions
- `mobile-web/src/styles/App.css` — box-sizing on textarea, outcome button CSS

---

# Remove the FAQ from the homepage

Only `mobile-web/src/screens/LandingPage.jsx` and `mobile-web/src/styles/LandingPage.css` reference it. Nothing else links to `#faq`.

- [x] **LandingPage.jsx.** Delete the FAQ `<section>` (including its FAQPage JSON-LD), the `faqItems` array, the `openFaqs`/`toggleFaq` state, and the now-unused `ChevronIcon`.
- [x] **LandingPage.css.** Delete the `.lp-faq*` rules (desktop block and the two mobile overrides).
- [x] **Verify.** `npm run build` in `mobile-web/`, load the homepage and confirm no FAQ and no console errors.

## Review
- Removed the FAQ section, `faqItems`, FAQ state and the unused `ChevronIcon` from `LandingPage.jsx`, and the `.lp-faq*` rules from `LandingPage.css`. About 180 lines deleted, nothing added.
- This also removes the FAQPage SEO schema.
- `npm run build` passes and no FAQ/Chevron references remain. Not checked: the page in a browser.

---

# Autofill Personal Details and Education from the master resume

Spec: `.plans/resume-autofill-spec.md`. Optional button on Steps 1 and 2; forms start blank. Paths are relative to `mobile-web/`.

- [x] **Save form inputs.** In `src/components/ResumeCreator.jsx`, add `formInputs` (`personal` and `education` only) to the parsed data when a resume is created, so the exact typing is stored with it.
- [x] **Find the master.** Use `api.resumes.list` in `ResumeCreator` to find the resume with `isMaster`. No master means no button.
- [x] **Fill helper.** Add one function: use `formInputs` if present, otherwise fall back to `personal_info` and `education` from the parsed data (links stripped to handles). Fill only empty fields; copy all education entries, max 5.
- [x] **Button and note.** Show "Use details from your master resume" on the personal and education steps, then the note "Filled from <resume title>".
- [x] **Verify.** `npm run build`; test in the browser with a master that has `formInputs`, an uploaded master, and no master. Check no console errors.

## Review
- Only `mobile-web/src/components/ResumeCreator.jsx` changed (about 50 lines added).
- New resumes now store `formInputs` (personal and education as typed). The button "Use details from your master resume" shows on Steps 1 and 2 only when a master exists, and fills only empty fields. Education copies all schools (max 5). Masters without `formInputs` fall back to the parsed resume (no minor, GPA or honours).
- `npm run build` passes. Not verified: the button in a browser (needs a signed-in account with a master resume).

---

# Replace the autofill button with automatic prefill

Spec: `.plans/resume-autoprefill-spec.md`. Paths are relative to `mobile-web/`.

- [x] **Remove the button.** In `src/components/ResumeCreator.jsx`, delete the autofill button block, the `filledFrom` state and its `setFilledFrom` call. In `src/styles/App.css`, delete the `.autofill-chip` rules.
- [x] **Prefill automatically.** Turn `autofillFromMaster` into a one-time effect that runs when the master resume first loads, filling both Personal Details and Education (empty fields only, same data rules as before).
- [x] **Verify.** `npm run build`; in the browser, open Create Resume with a master and confirm Steps 1 and 2 are already filled; with no master, forms are blank; no console errors.

## Review
- `ResumeCreator.jsx`: removed the button, the `filledFrom` state and the click handler. A one-time `useEffect` now fills empty personal and education fields when the master resume first loads (saved form entries first, parsed resume as fallback).
- `App.css`: the `.autofill-chip` styles are gone, so that file is back to its committed state.
- `npm run build` passes. Not verified in a browser (the pane is signed out).

---

# Import projects from GitHub (Projects step)

Spec: `.plans/github-project-import-spec.md`. Paths are relative to `mobile-web/`.

- [x] **Backend.** New `convex/githubActions.ts`: `listRepos` (public, original, non-archived repos, newest-pushed first) and `importRepos` (languages, README, deps, one-line AI summary per repo; max 5; per-user rate limit). Uses a `GITHUB_TOKEN` Convex env var.
- [x] **Form fields.** In `src/components/ResumeCreator.jsx`, replace the project Description with "What it does", "Impact 1", "Impact 2" (impacts optional) and update validation and `projectsText`.
- [x] **Import UI.** Add the GitHub profile box and repo picker at the top of the Projects step; fill name, technologies, links and summary; replace only the empty starter card; cap at 5 projects.
- [x] **Prompt guard.** One line in the `formatFromForm` prompt in `convex/resumes.ts`: the three lines are already the bullets, and impact numbers must never change.
- [x] **Verify.** `npm run build`, push backend to Convex Development, test with a real profile, a bad username and a repo with no README. Needs `GITHUB_TOKEN` set in Convex.

## Review
- **Backend:** new `convex/githubActions.ts` with `listRepos` (public, original, non-archived repos, newest first, rate limited 20/hour per user) and `importRepos` (max 5; languages, README, dependency names; one `gpt-4o-mini` call per repo for the summary and frameworks). Frameworks are only kept if they appear in the repo's dependency list, and the README is treated as untrusted text. Pushed to Convex Development.
- **Form:** project Description is now "What It Does" (required) plus "Impact 1" and "Impact 2" (optional). They are sent as three `- ` lines, and the `formatFromForm` prompt now says never to add or change numbers.
- **Import UI:** "Import from GitHub" box at the top of Step 4 with a repo picker (up to 5). It replaces only the empty starter card, skips repos already added, and caps at 5 projects.
- `npm run build` passes and the backend typechecks. GitHub's repo endpoint returns the expected fields for a real profile.
- **Not verified:** the import end to end in the browser (the pane is signed out), and the AI summary quality. `GITHUB_TOKEN` is not set in Convex Development; without it GitHub allows only 60 requests/hour per IP, so set it with `npx convex env set GITHUB_TOKEN <token>` (a token with no scopes is enough for public repos).

---

# Pill picker for Languages and Technologies (Step 5)

Spec: `.plans/skill-picker-pills-spec.md`. Paths relative to `mobile-web/`. The form data stays a comma-joined string, so the backend, PDF and `canProceed` are untouched.

- [x] **Option lists.** Add `src/data/skillOptions.js` with ~20 languages and ~50 technologies in 5 groups (Frontend, Backend, Data and AI, Cloud and DevOps, Tools).
- [x] **Picker component.** Add `src/components/SkillPicker.jsx`: parses the comma string into an ordered list, toggles list pills, adds custom items (Enter/comma/paste, case-insensitive de-dupe), removes customs, writes back a comma string.
- [x] **Wire into Step 5.** In `ResumeCreator.jsx` give the two skills fields an `options` prop and render `SkillPicker` in `renderField` when present.
- [x] **Styles.** Add pill, selected (accent tint + check icon), group name and custom-input styles to `src/styles/App.css` using existing tokens, 0.96 press scale, hover-capable only, reduced-motion safe.
- [x] **Verify.** `npm run build`, then browser check: empty state, select, custom add, duplicate, remove, Back/Next restore, click order in the final resume, mobile width, keyboard.

## Review
- Added `SkillPicker.jsx` and `skillOptions.js`; Step 5 Languages and Technologies now render pills via an `options` prop in `renderField`. Data stays a comma string, so backend, PDF and validation are unchanged.
- Pills toggle with a check icon, customs add on Enter/comma/blur with a × to remove, duplicates match case-insensitively, order follows clicks, saved text is parsed back into pills.
- Styles use existing tokens, 0.96 press scale, hover-capable only, reduced-motion gated.
- `npm run build` passes. Not verified in the browser (resume creator is behind sign-in); not deployed.

---

# GitHub repo picker redesign (projects import step)

Paths relative to the repo root. Uses `better-ui` and `frontend-design`, with existing app tokens only (no new fonts or colors).

- [x] **Technologies data.** In `convex/githubActions.ts` `listRepos`, also return each repo's `topics` (already in the same GitHub response, so no extra requests).
- [x] **Markup.** In `mobile-web/src/components/ResumeCreator.jsx`, render each repo as a rectangle card showing only the name and technologies (main language plus topics, max 4). Drop descriptions and stars. Keep a real checkbox for keyboard and screen reader use.
- [x] **Max state.** Once 5 are picked, disable and fade the unpicked cards; the counter says the maximum is reached.
- [x] **Styles.** Add `.repo-card` styles to `mobile-web/src/styles/App.css`: 2-column grid (1 on mobile), accent border and tint when selected, check mark, 0.96 press scale, hover only on hover-capable pointers, reduced-motion safe.
- [x] **Verify.** `npm run build`, then check the picker in the browser.

## Review
- `listRepos` now returns each repo's GitHub `topics`.
- Repos render as rectangle cards (name, check box, up to 4 technology tags); descriptions and stars removed.
- At 5 picked, the other cards fade and are disabled, and the counter says the maximum is reached.
- `npm run build` passes. Layout checked on desktop and mobile with sample cards injected into the local page using the real CSS. Not verified: the real picker behind sign-in (clicking, keyboard), backend typecheck.
- Not deployed: topics appear only after the Convex function is pushed.

---

# Prefill Experience from the master resume

- [x] **Prefill.** In `mobile-web/src/components/ResumeCreator.jsx`, extend the existing one-time master prefill so Experience gets one entry per experience in the master (all of them, no trimming to 5). Same rules as Education: only empty fields are filled.
- [x] **Source.** Use the saved form entries if the master has them; otherwise the parsed resume (title, company, location, dates, achievements turned into bullet lines).
- [x] **Save entries.** Add `experience` to the saved `formInputs` so later prefills keep the exact text.
- [x] **Verify.** `npm run build`, plus a check of the mapping with a sample master resume.

## Review
- The one-time master prefill now also fills Experience, one entry per master experience; typed fields are kept.
- New resumes save `experience` in `formInputs`; older masters fall back to the parsed resume.
- `npm run build` passes. The prefill code was run in Node with sample data (7 entries, typed text kept, saved text, no experience, older saved inputs). Not verified in the signed-in app. Not committed.

---

# Resume scoring fix and polish mode

Spec: `.plans/resume-scoring-spec.md`. Paths relative to `mobile-web/`.

- [x] **Scoring maths.** Add `convex/lib/scoring.ts` (evidence check, fit, strength, readability, caps, swaps) and check it in Node.
- [x] **Backend.** In `convex/resumes.ts`: remove the example scores, make job link optional, accept pasted text, extract requirements, judge both versions, detect bad job pages, add free polish mode.
- [x] **Form.** Optional link, paste box, "Polish Resume" state (`ProfileScreen.jsx`, `App.jsx`).
- [x] **Results.** Before/after scores, requirement list, suggestions; remove the 85 fallback; save scores with the resume and show them.
- [x] **Verify.** Build, push to Convex development, compare strong and weak resumes.

## Review
- Cause of the constant 85: the prompt's example scores, plus an `|| 85` fallback in the results screen. Both removed.
- New `convex/lib/scoring.ts` (all maths) and `convex/lib/judge.ts` (AI calls). Original and tailored resumes are both scored; job link is optional, pasted text accepted, free polish mode without a job.
- Results show before/after, missing requirements, swaps and weak bullets with rewrites; scores are saved with the resume.
- Changes from the spec: rewrites are a separate AI call, a fixed seed was added, and code adds the number blank when the model omits it.
- Tested: scoring maths in Node; on Convex Development with made-up resumes, strong scored 100, middling 37 (same on 4 runs), weak 0, a login page was rejected; build passes; results panel rendered with sample data.
- Not verified: the signed-in tailor and polish flows end to end, credit refund, saving and reopening scores, a real job link. Not committed; production not deployed.

---

# Score display: before and after rings

Spec: `.plans/score-rings-redesign-spec.md`. Paths relative to `mobile-web/`. Frontend only.

- [x] **Rings.** In `src/components/ScoreDisplay.jsx`: remove the wording and breakdown row; show two equal rings with an arrow; screen reader label.
- [x] **Motion.** Fill sequence with count-up, off under reduced motion.
- [x] **Saved view.** Single ring with the lists (`ResumeViewer.jsx`).
- [x] **Styles.** Row and arrow in `src/styles/App.css`; delete the unused breakdown rule.
- [x] **Verify.** Build and check in the browser.

## Review
- The score area is now two equal rings with an arrow; wording and breakdown row removed. Saved resumes show one ring. Frontend only.
- Rings fill in sequence with a count-up; skipped under reduced motion.
- `npm run build` passes. Checked with sample scores (gain, drop, unchanged, single) on desktop and phone width, final values correct, no console errors.
- Not verified: reduced-motion setting, the signed-in result and saved views. Not committed.

---

# Remove the application follow-up prompt

Remove the "Any updates on your application?" card from the home screen. Paths relative to `mobile-web/`. Frontend only.

- [x] **Home screen.** In `src/screens/HomeScreen.jsx`: remove the follow-up section, the `OutcomePrompt` import, and the `followupApps` and `recordOutcome` lines.
- [x] **Component.** Delete `src/components/OutcomePrompt.jsx`.
- [x] **Styles.** Delete the OUTCOME PROMPT block in `src/styles/App.css`.
- [x] **Verify.** Run `npm run build`.

Backend (`applications.needsFollowup`, `outcomes.record`, the `outcomeTracking` table) stays, so saved data is untouched.

## Review
- Removed the follow-up card: deleted `OutcomePrompt.jsx`, its section and two data hooks in `HomeScreen.jsx`, and its styles in `App.css`.
- `npm run build` passes and no references remain in `src/`. Not checked in the signed-in app. Not committed.

---

# Clickable project and header links in the resume PDF

Spec: `.plans/clickable-project-links-spec.md`. Paths relative to `mobile-web/`.

- [x] **Link helper.** Add `src/utils/links.js` and check it in Node.
- [x] **Save the link.** `ResumeCreator.jsx`: attach `proj.link` after generating.
- [x] **Tailoring.** `convex/resumes.ts`: copy links back by project name.
- [x] **PDF.** `exportResumePdf.js`: underlined, clickable project names and header items.
- [x] **Previews.** Underline and `↗` in the three previews, plus one CSS rule.
- [x] **Verify.** Build, check a sample PDF.

## Review
- Cause: the AI reply format has no link field, so links were dropped. `ResumeCreator.jsx` now attaches `proj.link` in code.
- New `src/utils/links.js` (pick and clean the URL) and `src/components/LinkArrow.jsx` (↗ in the three previews).
- PDF: project names and header email, LinkedIn and GitHub are underlined and clickable. `convex/resumes.ts` copies links back by name after tailoring.
- Tested: link helper in Node; `npm run build` passes; sample PDF has the four expected link targets and correct underlines.
- Not verified: signed-in generate, tailor and preview screens. Convex change pushed to development (unique-swan-477); production not deployed. Not committed.

---

# Edited resume name is not saved

Root cause: `ResumeCreator.jsx` copies the title into `preview` when the resume is generated (still "My Resume"). The Resume Title box on the preview only updates the separate `title` state, and Save sends the old `preview`.

- [x] **Fix.** `mobile-web/src/components/ResumeCreator.jsx` (`handleSave`): send `{ ...preview, title }`.
- [x] **Verify.** Run `npm run build`.

Resumes already saved as "My Resume" can be renamed from the resumes list.

## Review
- One-line fix: Save now sends the title typed on the preview.
- `npm run build` passes. Not checked in the signed-in app. Not committed.
- Not changed: the Done button shown after saving would create a second copy (read from code, not reproduced).

---

# Bring jobtick.dev up to date with localhost

Cause: jobtick.dev is the Vercel production site and serves `master`. Resume scoring and polish mode (and later changes) are only on `feat/resume-scoring` in open PR 5. The production backend (`youthful-blackbird-884`) is also old: `resumes.tailor` still requires a job link.

- [x] **Commit and push** the resume name fix to PR 5.
- [x] **Backend.** From `mobile-web/`, run `npx convex deploy` to production.
- [x] **Frontend.** Merge PR 5 into `master` so Vercel redeploys.
- [x] **Verify.** Check the live bundle and production function signatures; user still to test polish while signed in.

Localhost uses the development backend, so its accounts and saved resumes stay separate from the live site.

## Review
- Pushed the name fix (`a87f253`), deployed Convex production, merged PR 5 (`04e7366`).
- Live bundle has "Polish Resume" and the project link arrow, no follow-up prompt, and points to production. Production `resumes.tailor` takes an optional `jobUrl`.
- Not verified: signed-in flows on jobtick.dev.

---

# Project links missing on a tailored resume

Cause: the source resume was generated at 13:28 on 4 Dec, before the release merged at 13:35, so no project link was ever saved in it. The copy polished from it at 13:37 had nothing to carry over. Production data confirms neither has a `link` field. Header links work because they come from the contact details, which were always saved.

Proposed fix (add links to saved resumes without regenerating):

- [ ] **Link field.** `mobile-web/src/components/ResumeViewer.jsx`: an editable Link line under each project, saved as `proj.link` through `pickProjectLink`.
- [ ] **Verify.** Build, check a sample PDF.
- [ ] **Release.** Frontend only; needs a merge into `master`.

---

# Prefill skills, awards and interests from the master resume

- [x] **Prefill.** `mobile-web/src/components/ResumeCreator.jsx` (the one-time prefill): fill empty Languages, Technologies, Certifications, Honors & Awards and Interests from the master's `parsedData.skills`. Other technical categories (uploaded resumes) fold into Technologies using `orderedSkillEntries`. Anything already typed is kept.
- [x] **Verify.** Build, run the prefill logic on sample data.

Reads the saved skills directly, so existing master resumes work without regenerating.

## Review
- The one-time master prefill in `ResumeCreator.jsx` now fills the five skills fields. Projects are not prefilled.
- `npm run build` passes. The skills mapping was run in Node with sample data (full, typed text kept with extra categories, no skills). Released to jobtick.dev in PR 6. Not checked in the signed-in app.

---

# Empty bullet sections cannot be edited again

Root causes (both previews are under `mobile-web/src/components/`):
- Bullets are only drawn when there is at least one, so an emptied section leaves nothing to click.
- In `ResumeCreator.jsx`, `startEdit` joins bullets with ", " but saving splits on new lines, so editing merges all bullets into one.

- [x] **Add back.** Show a clickable "+ Add bullet points" line when empty: projects and experience in `ResumeCreator.jsx` and `ResumeViewer.jsx`, education in `ResumeCreator.jsx`.
- [x] **Merged bullets.** `ResumeCreator.jsx` `startEdit`: join achievements with new lines.
- [x] **Verify.** Build, check editing in Node or the browser.

The placeholder is on screen only; the PDF shows no bullet for an empty section.

## Review
- New `AddBullets.jsx` button shows in empty sections in both previews; one CSS rule.
- `ResumeCreator.jsx` now opens bullets one per line, so editing no longer merges them.
- `npm run build` passes. Saved-resume view tested in the browser with sample data (add, reopen, empty, add button returns). The Create Resume preview was not clicked through. Released to jobtick.dev in PR 7.

---

# Bullet textbox cuts off text

Cause: in `ResumeCreator.jsx` the box height counts only line breaks (`rows`), not wrapped lines, so a long single bullet is clipped. History shows the sizing line was not changed recently. The JobTick text is still one saved bullet because of the earlier comma-joining bug; each bullet needs to be on its own line.

- [x] **Fit the text.** `mobile-web/src/components/ResumeCreator.jsx`: size the three bullet textboxes to their content, including wrapped lines.
- [x] **Verify.** Build, check height and three-line parsing.

Keep the one-bullet-per-line change; reverting it would merge bullets again.

## Review
- The three bullet textboxes in the create preview now size to their content.
- `npm run build` passes. Sizing logic tested in the browser on a textbox with the same style: nothing hidden for merged, three-line and empty text. The signed-in preview was not clicked through.

---

# Certifications prefill into Technologies

Cause: the master resume ("Latest", uploaded) stores skill categories with capitals: `Certifications`, `Languages`, `Databases`, `Frameworks`, `Tools`. `orderedSkillEntries` in `mobile-web/src/utils/skillSections.js` matches only lowercase names, so Certifications and Languages are folded into Technologies. The same affects the previews and PDF for that resume.

- [x] **Fix.** In `orderedSkillEntries`, lowercase category names (merging duplicates) before sorting into rows.
- [x] **Verify.** Build, run it in Node on the master's category layout.

## Review
- `orderedSkillEntries` now matches category names in lowercase and merges duplicates.
- `npm run build` passes. Run in Node with the master's category layout: certifications and languages land in their own rows. Not checked signed in.

---

# Separate "Libraries" skills row

Spec: `.plans/skills-libraries-row-spec.md`. Paths are relative to `mobile-web/`. Frontend only; no data migration, no Convex deploy.

- [x] **Library list.** `src/data/skillOptions.js`: add `LIBRARY_OPTIONS` (20 Data/ML names) and a small alias map; rename the "Data and AI" group to "Databases" and remove its five library pills.
- [x] **Row split.** `src/utils/skillSections.js`: add `tidyLibraryNames`; `orderedSkillEntries` returns Languages, Technologies, Libraries, then the tail rows. Known libraries move to Libraries; Technologies pills move out of Libraries.
- [x] **Step 5 form.** `src/components/ResumeCreator.jsx`: add the optional Libraries picker, make Technologies optional, add Libraries to the result without sending it to the AI, and omit the empty "Technologies:" line.
- [x] **Project lines.** Tidy aliases where project technologies are shown: creator preview, `ResumeViewer.jsx`, `ProfileScreen.jsx`, `src/utils/exportResumePdf.js`.
- [x] **Verify.** Node check of the split, `npm run build`, browser check of Step 5, previews, inline edit and PDF.
- [x] **Review.** Add a review section here.

## Review
- **Library list:** `skillOptions.js` has 20 Data/ML names and their aliases. "Data and AI" is now "Databases".
- **Row split:** `orderedSkillEntries` returns Languages, Technologies, Libraries, then the other rows. Old resumes split at display time. Empty rows are left out.
- **Form:** Step 5 has an optional Libraries picker. Technologies is optional. Libraries skip the AI.
- **Project lines:** aliases are tidied in the previews and the PDF. Bullet text is unchanged.
- **Verified:** Node check of the split; `npm run build`; signed in on localhost: Step 5, a generated preview (not saved), an inline edit on a saved resume (not saved); a sample PDF generated from the export code.
- **Not checked:** mobile width, the tailor result screen, and prefill from a master resume that contains libraries. Not deployed.

---

# PDF bolds some tool names inside bullets

Cause: `buildTechRegex` in `mobile-web/src/utils/exportResumePdf.js` bolds exact matches of skill and project technology names, so "OpenCV" is bold but "YOLOv8" is not. Approved: remove the bullet bolding.

- [x] **Remove.** Delete `buildTechRegex` and the bold branch in `drawBullet`.
- [x] **Verify.** Build and check a sample PDF.

## Review
- Removed `buildTechRegex` and the bold branch in `drawBullet`; bullets are now plain text in the PDF. Headings, titles, project names and skill labels stay bold.
- `npm run build` passes; a sample PDF shows no bold words in bullets. Not deployed.

---

# Degree line cannot be edited in a saved resume

Cause: in `mobile-web/src/components/ResumeViewer.jsx` the degree line is a hand-written span. Clicking it starts an edit, but it never draws the input box, unlike the other fields, which use `EditableField`.

- [x] **Fix.** Render the degree line with `EditableField` (saving already handles `degree`).
- [x] **Verify.** Build, then click, edit and cancel the line in the browser.
- [x] **Review.** Add a review section here.

## Review
- The degree line in `ResumeViewer.jsx` now uses `EditableField`, so clicking it opens a text box with Save and Cancel.
- `npm run build` passes. On localhost I opened a saved resume, then edited, cancelled and saved the line on screen. Nothing was saved to the account. Not deployed.

---

# Degree text grows when edited, and typing jumps in saved resumes

Causes (under `mobile-web/src/components/`):
- A degree is shown as `degree in field`. `ResumeCreator.jsx` saves the edited text into `degree` only and keeps the old `field`, so "in <field>" is added again.
- `ResumeViewer.jsx` defines `EditableField` inside the component, so the input box is rebuilt on every keystroke and the cursor jumps to the end.

- [x] **Degree save.** In both files, save the typed text as `degree` and clear `field`.
- [x] **Typing.** In `ResumeViewer.jsx`, call `EditableField` as a plain function so the input box stays in place.
- [x] **Verify.** Build, then type in the middle of the text, one key at a time, in both views.
- [x] **Review.** Add a review section here.

## Review
- Editing the degree line in either view now saves exactly what is typed and clears the old `field`.
- `ResumeViewer.jsx` calls `editableField` as a function, so the input is no longer rebuilt on each keystroke.
- `npm run build` passes. On localhost: typed mid-text one key at a time in a saved resume; saved and reopened the degree twice in the saved resume and in a generated Create preview, with no added text. Nothing was saved to the account. Not deployed.
- A resume already saved with the repeated text needs it deleted once by hand.


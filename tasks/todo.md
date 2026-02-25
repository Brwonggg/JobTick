# Security Hardening Implementation

## Tasks
- [x] Install packages (@convex-dev/rate-limiter, svix)
- [x] Fix Clerk webhook signature verification (http.ts) - CRITICAL
- [x] Create validators helper (lib/validators.ts)
- [x] Update schema.ts with enum unions
- [x] Create rate limiter setup (convex.config.ts + lib/rateLimits.ts)
- [x] Add validation + rate limiting to users.ts
- [x] Add validation + rate limiting to resumes.ts
- [x] Add rate limiting to resumeActions.ts
- [x] Add validation + rate limiting to applications.ts
- [x] Add validation to outcomes.ts
- [x] Add validation + rate limiting to jobs.ts
- [x] Verify build (convex + vite)

## Review

### What was done
Three security hardening areas implemented across the Convex backend:

**1. Rate Limiting** — Added `@convex-dev/rate-limiter` with 4 rules:
- `aiCall`: 10/min token bucket (OpenAI calls in tailor, formatFromForm, uploadAndParse)
- `apiSearch`: 30/min token bucket (TheirStack job search)
- `fileUpload`: 5/min fixed window (resume uploads)
- `createApplication`: 20/min fixed window (application creation)

**2. Input Validation** — Created `lib/validators.ts` with runtime helpers:
- String length limits on all user inputs (titles, descriptions, notes, queries)
- JSON payload size limits on `parsedData` (500KB) and `preferences` (50KB)
- Enum validation via schema unions for `status`, `outcome`, `action` fields
- Number bounds checking on `limit`, `page`, `scoreAtSubmission`

**3. Secure API Keys + Webhook Verification**:
- Rewrote `http.ts` to verify Clerk webhook signatures via Svix (was completely unprotected)
- All env vars confirmed server-side only; no secrets exposed client-side
- `.gitignore` correctly excludes all `.env` files

### Files created (3)
- `convex/convex.config.ts` — Rate limiter component registration
- `convex/lib/rateLimits.ts` — Central rate limit rules
- `convex/lib/validators.ts` — Runtime validation helpers + enum constants

### Files modified (8)
- `convex/http.ts` — Svix webhook signature verification
- `convex/schema.ts` — Enum unions for status/outcome/action
- `convex/users.ts` — Length + size validation
- `convex/resumes.ts` — Length + size validation + rate limiting
- `convex/resumeActions.ts` — Rate limiting + title validation
- `convex/applications.ts` — Length + enum validation + rate limiting
- `convex/outcomes.ts` — Enum + bounds + length validation
- `convex/jobs.ts` — Bounds + length validation + rate limiting

### Manual action required
1. Set `CLERK_WEBHOOK_SECRET` in Convex dashboard (from Clerk Dashboard > Webhooks > Signing Secret)
2. Rotate the OpenAI API key in `backend/.env` (legacy backend, no longer used)

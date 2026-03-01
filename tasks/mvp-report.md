# JobTailor Security Audit Report

**Date:** 2026-03-01
**Scope:** Full codebase (`mobile-web/` — React frontend + Convex backend)
**Classification:** Internal — Executive Summary + Actionable Findings

---

## Executive Summary

JobTailor's security posture is **Adequate** with several notable strengths and a handful of gaps that should be addressed before or shortly after production launch. The application correctly delegates authentication to Clerk (an industry-standard auth provider) and uses Convex's built-in ORM, which eliminates traditional SQL injection risks. Webhook endpoints are protected with cryptographic Svix signature verification, and a rate-limiting layer is in place for expensive AI operations. User data isolation is strong — every query and mutation verifies ownership before returning or modifying data.

However, the audit identified several areas requiring immediate attention. The most critical is a **Server-Side Request Forgery (SSRF)** vector where user-supplied URLs are forwarded to an external API without domain validation. The deployment configuration lacks standard security headers (CSP, HSTS, X-Frame-Options), leaving the application vulnerable to clickjacking and XSS amplification. OpenAI API responses are parsed and stored without schema validation or error handling, meaning a malformed AI response could crash a request or corrupt stored data. Additionally, error messages in multiple locations leak internal system details (environment variable names, stack traces) that could aid an attacker in reconnaissance.

The codebase has a solid foundation. The issues identified are common in early-stage applications and are all fixable with moderate effort. Addressing the critical items below will bring the application to a production-ready security baseline.

---

## 1. Authentication & Access Control

**Posture: Strong**

| Strength | Detail |
|----------|--------|
| Auth provider | Clerk (JWT-based, industry standard) |
| Identity checks | Every Convex mutation/query calls `ctx.auth.getUserIdentity()` |
| User isolation | All data queries filter by `userId`; mutations verify ownership before modifying |
| Webhook auth | Svix HMAC signature verification on Clerk webhook |
| Session management | Fully delegated to Clerk SDK (no manual token storage) |
| Rate limiting | Token-bucket rate limiter on AI calls, file uploads, and application creation |

### Top 3 Findings

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| 1 | **No rate limiting on webhook endpoint** — Clerk webhook at `/clerk-webhook` has no rate limit, allowing an attacker to spam signature-verification attempts | Medium | `convex/http.ts:11-57` |
| 2 | **Webhook failure leaks config state** — Returns "Server configuration error" (500) when `CLERK_WEBHOOK_SECRET` is missing, distinguishing misconfiguration from auth failure | Low | `convex/http.ts:17-19` |
| 3 | **No audit logging** — No logging of authentication events, subscription changes, or data access patterns for forensic analysis | Medium | Codebase-wide |

### Quick Wins (< 1 hour)

- [ ] Change webhook missing-secret response from 500 to generic 401 `"Unauthorized"` — prevents config enumeration
- [ ] Add a webhook-specific rate limit rule to `rateLimits.ts` (e.g., 30 per minute per IP/svixId)

---

## 2. Data Protection

**Posture: Adequate**

| Strength | Detail |
|----------|--------|
| Secrets management | API keys stored as Convex environment variables, not in code |
| Git hygiene | `.env.local` excluded via `.gitignore`; no hardcoded secrets found |
| Data isolation | All user data queries are scoped to the authenticated user's ID |

### Top 3 Findings

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| 1 | **Resume PII stored without field-level encryption** — Full name, email, phone, LinkedIn URL, GitHub URL, employment history stored in plaintext in Convex | Medium | `convex/resumes.ts` (all resume storage) |
| 2 | **No data deletion / GDPR compliance endpoints** — No mechanism for users to export or delete all their data; no documented retention policy | Medium | Codebase-wide |
| 3 | **localStorage stores non-trivial data** — `masterResumeId` and interview prep drafts stored in plaintext localStorage, accessible via XSS | Low | `src/screens/ProfileScreen.jsx:39,187`, `src/screens/InterviewPrepScreen.jsx:363` |

### Quick Wins (< 1 hour)

- [ ] Move `masterResumeId` from localStorage to sessionStorage (survives tab refreshes, clears on close)
- [ ] Document a data retention policy (even a simple one) in a user-facing privacy section

---

## 3. Injection & Input Vulnerabilities

**Posture: Adequate**

| Strength | Detail |
|----------|--------|
| Convex ORM | No raw SQL — eliminates SQL injection entirely |
| Input validators | `assertMaxLength`, `assertInEnum`, `assertNumberBounds`, `assertMaxJsonSize` applied consistently |
| No dangerous patterns | No `eval()`, `dangerouslySetInnerHTML`, or `Function()` constructor usage found |

### Top 3 Findings

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| 1 | **SSRF via Jina API** — User-supplied URLs are passed directly to `https://r.jina.ai/{url}` with no domain allowlist. An attacker could force the server to fetch internal/private URLs or probe infrastructure | **Critical** | `convex/jobActions.ts:40`, `convex/jobActions.ts:151`, `convex/resumes.ts:189` |
| 2 | **Prompt injection risk** — User-controlled data (job titles, descriptions, resume content) is concatenated directly into OpenAI system/user prompts without sanitization. Crafted input could manipulate AI behavior | Medium | `convex/jobActions.ts:62-76`, `convex/interviewPrepActions.ts:75+` |
| 3 | **No file upload type validation** — `generateUploadUrl()` creates unrestricted upload URLs. Users could upload executables or scripts instead of PDFs | Medium | `convex/resumes.ts:152-162` |

### Quick Wins (< 1 hour)

- [ ] Add URL domain allowlist for Jina API calls — only allow known job board domains (linkedin.com, indeed.com, greenhouse.io, lever.co, etc.)
- [ ] Add client-side + server-side MIME type validation for file uploads (allow only `application/pdf`)
- [ ] Wrap `JSON.parse` in `chatCompletionJSON` with try-catch to prevent crashes on malformed AI responses

---

## 4. API Security

**Posture: Adequate**

| Strength | Detail |
|----------|--------|
| No secret keys in frontend | Only Clerk publishable key and Convex public URL exposed (by design) |
| Rate limiting | Applied to AI calls (10/min), file uploads (5/min), app creation (20/min) |
| Typed arguments | Convex `v.string()`, `v.id()` etc. prevent type confusion |

### Top 3 Findings

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| 1 | **No schema validation on OpenAI responses** — AI responses are `JSON.parse`'d and stored directly. Malformed/unexpected responses could corrupt database records | **High** | `convex/jobActions.ts:49-78`, `convex/resumes.ts:205+`, `convex/interviewPrepActions.ts` |
| 2 | **`JSON.parse` crashes unhandled** — `chatCompletionJSON` has no try-catch; a malformed AI response crashes the entire action | High | `convex/lib/openai.ts:46` |
| 3 | **Error messages leak internals** — Error `"OPENAI_API_KEY not set in Convex environment"` tells attackers which env vars exist; webhook errors log full error objects | Medium | `convex/lib/openai.ts:8`, `convex/http.ts:41` |

### Quick Wins (< 1 hour)

- [ ] Add try-catch to `chatCompletionJSON` — return a clear error on parse failure instead of crashing
- [ ] Change `OPENAI_API_KEY not set` error to generic `"Unable to process request"`
- [ ] Sanitize `console.error` calls in webhook handler to not log full error objects in production

---

## 5. Infrastructure & Configuration

**Posture: Weak**

| Strength | Detail |
|----------|--------|
| Convex managed infrastructure | Database, serverless functions, and file storage managed by Convex (reduced attack surface) |
| HTTPS by default | Convex and Vercel enforce HTTPS for their domains |

### Top 3 Findings

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| 1 | **No security headers** — `vercel.json` contains only a rewrite rule. Missing: CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy | **High** | `mobile-web/vercel.json` |
| 2 | **No dependency vulnerability scanning** — No `npm audit` in CI, no Dependabot, no Snyk. Vulnerable transitive dependencies could go undetected | Medium | `package.json` |
| 3 | **`.gitignore` is minimal** — Only excludes `.env` files. Missing exclusions for common sensitive files: `.DS_Store`, `*.pem`, `*.key`, IDE configs, coverage reports | Low | `mobile-web/.gitignore` |

### Quick Wins (< 1 hour)

- [ ] Add security headers to `vercel.json` (see fix below)
- [ ] Run `npm audit` and address any critical/high findings
- [ ] Expand `.gitignore` to cover `*.pem`, `*.key`, `.DS_Store`, `.vscode/`, `coverage/`

**Recommended `vercel.json` security headers:**
```json
{
  "headers": [
    {
      "source": "/(.*)",
      "headers": [
        { "key": "X-Content-Type-Options", "value": "nosniff" },
        { "key": "X-Frame-Options", "value": "DENY" },
        { "key": "X-XSS-Protection", "value": "1; mode=block" },
        { "key": "Referrer-Policy", "value": "strict-origin-when-cross-origin" },
        { "key": "Strict-Transport-Security", "value": "max-age=31536000; includeSubDomains" },
        { "key": "Permissions-Policy", "value": "camera=(), microphone=(), geolocation=()" }
      ]
    }
  ],
  "rewrites": [
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

---

## 6. Operational Security

**Posture: Weak**

| Strength | Detail |
|----------|--------|
| Error boundaries | React ErrorBoundary catches frontend crashes with user-friendly message |
| Graceful degradation | Polar integration disabled when not configured (no crash) |

### Top 3 Findings

| # | Finding | Severity | Location |
|---|---------|----------|----------|
| 1 | **`console.error` leaks data in production** — Full error objects (including stack traces, API responses) logged to browser console and server logs across ~15+ locations | Medium | `src/App.jsx:119`, `src/screens/ProfileScreen.jsx:127`, `convex/http.ts:41`, and others |
| 2 | **No monitoring or alerting** — No error tracking service (Sentry, etc.), no alerts for failed webhooks, no anomaly detection for usage spikes | Medium | Codebase-wide |
| 3 | **Race condition in usage limit increment** — `incrementMonthlyUsage` reads then writes without atomic guarantees. Concurrent requests could bypass free-tier limits | Medium | `convex/lib/usageLimits.ts:49-78` |

### Quick Wins (< 1 hour)

- [ ] Move usage check + increment into `checkAndIncrementUsage` (internal mutation — already exists at `subscriptions.ts:93-112`) for all features to get Convex's transactional guarantees
- [ ] Strip verbose error details from `console.error` calls — log only error messages, not full objects

---

## Priority Matrix

### Critical — Fix Before Production (This Week)

| Issue | Location | Fix Effort |
|-------|----------|------------|
| SSRF via unvalidated URLs to Jina API | `convex/jobActions.ts:40,151` | 30 min — add domain allowlist |
| Missing security headers in Vercel | `vercel.json` | 15 min — add headers block |
| `JSON.parse` crash in `chatCompletionJSON` | `convex/lib/openai.ts:46` | 15 min — add try-catch |

### High Priority — Fix Within 1-2 Weeks

| Issue | Location | Fix Effort |
|-------|----------|------------|
| No schema validation on AI responses | All `chatCompletionJSON` call sites | 2-3 hours — add Zod schemas |
| No file upload type validation | `convex/resumes.ts:152-162` | 30 min — validate MIME type |
| Error messages leak system internals | `openai.ts:8`, `http.ts:18,41` | 30 min — genericize errors |
| Prompt injection risk in AI calls | `jobActions.ts`, `interviewPrepActions.ts` | 1-2 hours — structured prompts |

### Medium Priority — Fix Within 1-2 Months

| Issue | Location | Fix Effort |
|-------|----------|------------|
| No audit logging for sensitive operations | Codebase-wide | 4-6 hours |
| No data export / deletion (GDPR) | New endpoints needed | 6-8 hours |
| Race condition in usage limits | `usageLimits.ts:49-78` | 1-2 hours — use existing `checkAndIncrementUsage` mutation |
| No dependency vulnerability scanning | CI pipeline | 1-2 hours — add `npm audit` + Dependabot |
| No monitoring / error tracking | New integration | 2-3 hours — add Sentry |
| Resume PII stored unencrypted | `convex/resumes.ts` | 4-8 hours — field-level encryption |
| Expand `.gitignore` | `mobile-web/.gitignore` | 15 min |
| Webhook rate limiting | `convex/http.ts` + `rateLimits.ts` | 30 min |
| `console.error` data leaks | ~15 locations | 1 hour — sanitize all |
| localStorage → sessionStorage | `ProfileScreen.jsx`, `InterviewPrepScreen.jsx` | 15 min |

---

## 90-Day Security Roadmap

### Days 1-7: Critical Hardening
- [ ] Add URL domain allowlist for all Jina API fetches
- [ ] Add security headers to `vercel.json`
- [ ] Add try-catch to `chatCompletionJSON`
- [ ] Genericize all error messages that leak internals
- [ ] Add MIME type validation on file uploads
- [ ] Run `npm audit` and fix critical/high findings

### Days 8-21: Validation & Defense in Depth
- [ ] Add Zod schema validation for all OpenAI response types
- [ ] Refactor AI prompts to use structured message format (reduce prompt injection surface)
- [ ] Migrate usage enforcement to transactional `checkAndIncrementUsage` mutation everywhere
- [ ] Add rate limiting to webhook endpoints
- [ ] Integrate Sentry or equivalent for error tracking and alerting
- [ ] Sanitize all `console.error` calls (log message only, not full objects)

### Days 22-45: Compliance & Observability
- [ ] Implement account deletion endpoint (cascade delete all user data)
- [ ] Implement data export endpoint (GDPR right of access)
- [ ] Add audit logging for: login events, data access, subscription changes, admin actions
- [ ] Enable Dependabot or Snyk for automated dependency scanning in CI
- [ ] Document data retention policy and add to privacy page
- [ ] Expand `.gitignore` to cover all sensitive file patterns

### Days 46-90: Advanced Hardening
- [ ] Evaluate field-level encryption for resume PII (emails, phone numbers)
- [ ] Add Content Security Policy (CSP) header with strict nonce-based script policy
- [ ] Implement request logging and anomaly detection for abuse patterns
- [ ] Conduct penetration test (manual or via service)
- [ ] Create incident response runbook
- [ ] Review and rotate all API keys and webhook secrets

---

## Security Strengths (What's Working Well)

1. **Clerk auth delegation** — Eliminates password storage, session management, and MFA implementation burden
2. **Convex ORM** — No raw SQL, no injection risk, typed arguments
3. **User data isolation** — Every query/mutation verifies ownership; no cross-user data access found
4. **Webhook signature verification** — Svix HMAC prevents spoofing
5. **Rate limiting** — Token-bucket limiter on expensive AI operations
6. **Input validators** — Max-length, enum, bounds, and JSON-size checks applied consistently
7. **Subscription tier enforcement** — Premium features gated via internal queries/mutations
8. **No hardcoded secrets** — All API keys loaded from environment variables
9. **No dangerous JS patterns** — No `eval()`, `dangerouslySetInnerHTML`, or `Function()` usage

---

*Report generated by security audit on 2026-03-01. Findings are based on static code analysis of the `mobile-web/` codebase.*

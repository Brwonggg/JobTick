# Resume scoring fix and polish mode

Paths relative to `mobile-web/`.

## Root cause of the constant 85
- `convex/resumes.ts` (`tailor`): the prompt's example JSON contains `"combined_score": 85, "ats_score": 80, "readability_score": 90`. `gpt-4o-mini` copies it. There is no scoring rubric.
- `src/screens/ProfileScreen.jsx`: the score display also falls back to `85` when no score is returned.

## Decisions
| Topic | Decision |
|---|---|
| What is scored | Original and tailored resume, against the same job |
| Method | AI judges each item; code calculates every number |
| Strictness | Recruiter-strict |
| Headline (job given) | 70% requirement fit, 30% bullet strength. Readability shown separately |
| Job input | Link and pasted text both optional. Pasted text wins |
| No job given | Polish mode: strength only, keeps every entry and bullet, free (no tailor credit) |
| Model | `gpt-4o-mini` for all calls |
| Suggestions | Weak bullets, missing requirements, swap advice (advice only) |
| Bullet with no metric | Ask for the number; rewrite has a blank for the user to fill in by hand |
| Accept/reject review | Not built. Score both versions in the same run |
| Saving | Scores are stored with the resume when "Save Tailored Resume" is clicked |

## Scoring rules (new `convex/lib/scoring.ts`)

### Requirements (job given)
1. One call extracts from the job text: `is_job_posting`, and `requirements: [{ id, text, importance: "must" | "nice" }]`.
2. For each resume version, one call marks every requirement `met`, `partial` or `missing` with an exact quote as evidence.
3. Code checks that the quote appears in that resume (ignoring case and spacing). If not, the requirement counts as `missing`.
4. `fit` = weighted share met. must = 3, nice = 1. met = 1, partial = 0.5.

### Bullet strength
- The same judging call returns, per experience and project bullet: `action_verb`, `specific_method`, `outcome`, `metric` (true/false).
- Each true check is worth 25. `strength` = average over all bullets. No bullets = 0.

### Readability (code only)
- Share of bullets that are 180 characters or fewer and do not start with "I" or "My".

### Headline
- Job given: `0.7 * fit + 0.3 * strength`.
- Caps: any must-have missing, maximum 79. Half or more of must-haves missing, maximum 40.
- Polish mode: `0.8 * strength + 0.2 * completeness`. Completeness = share present of: email, phone, education, experience or projects, skills.

### Consistency
- Judging and extraction use temperature 0.
- No number appears in any prompt example, and no score has a fallback value. If judging fails, the run fails with an error.

## Suggestions
- **Weak bullets:** bullets in the final version with fewer than 3 true checks. Show what is missing. For a missing metric, show a question ("How many users?") and a rewrite with a bracketed blank. Rewrites are never applied automatically.
- **Missing requirements:** every `missing` or `partial` requirement in the tailored version, must-haves first.
- **Swaps (code only):** if a requirement has evidence in the original but not in the tailored version because its entry was dropped, advise adding that entry back in place of the included entry in the same section with the least evidence.

## Job input
- `tailor` args: `jobUrl` optional, new `jobDescription` optional (maximum 15,000 characters).
- Neither given: polish mode.
- Link only, and the page fails to load, is not a job posting, or yields fewer than 3 requirements: refund the credit and ask the user to paste the description. Never silently switch to polish mode.

## Polish mode
- Separate prompt: rewrite wording only, same bullet rules, no entry selection, no keyword mirroring, no career roadmap.
- Code check: if the number of entries or bullets differs from the original, keep the original for that entry.
- Free, but still behind `enforceAISecurityGate` (ban, kill switch, rate limit) and cost tracking. Check this server-side from the absence of job input.

## Other changes
- Remove `formInputs` and `scores` from the resume before it is sent to any prompt (`formInputs` now holds untrimmed experience).
- Result screen: before and after headline, fit, strength, readability, requirement list with evidence, suggestions. Polish mode hides job-only parts.
- Form: URL no longer `required`; add the paste box; button reads "Polish Resume" when both are empty; do not block polish when tailor credits are used up.
- Save: put `scores` inside the saved resume's `parsedData` (no schema change) and show them when that resume is opened. Exports ignore it.
- Career Gap Analysis stays as it is in job mode (not discussed for removal).

## Known issue, out of scope
- The unused accept/reject code stays. The "All suggestions reviewed" line on the result screen is untrue and will be reworded.

## Cost
- Job mode: 5 `gpt-4o-mini` calls (extract, tailor, judge twice, rewrite weak bullets). Polish: 4. Judging uses a fixed seed. If the model leaves out the blank in a rewrite, code appends one.

## Verify
- Unit-check `scoring.ts` in Node: caps, fake evidence, no bullets, weights.
- `npm run build`; push to Convex development.
- Same job with a strong-fit and a weak-fit resume gives clearly different scores; weak fit lands at 40 or below when half the must-haves are missing.
- Same input twice gives close scores.
- Login-wall link refunds the credit and asks for paste. Polish run uses no credit.

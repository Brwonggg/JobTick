// Every limit on AI usage lives here

export const DAILY_CREDITS = 30; // per user
export const DAILY_BUDGET_USD = 0.5; // all users together
export const MONTHLY_BUDGET_USD = 5; // all users together

// estimate = money held while the tool runs. Keep it at or above the worst real cost.
export const TOOLS = {
  tailor: { credits: 5, estimate: 0.04 },
  interview_prep: { credits: 5, estimate: 0.01 },
  polish: { credits: 3, estimate: 0.03 },
  interview_coach: { credits: 3, estimate: 0.01 },
  briefing: { credits: 3, estimate: 0.01 },
  pdf_parse: { credits: 3, estimate: 0.01 },
  form_format: { credits: 2, estimate: 0.01 },
  github_import: { credits: 1, estimate: 0.005 }, // per repository
  job_link: { credits: 1, estimate: 0.005 },
  email_polish: { credits: 1, estimate: 0.005 },
} as const;

export type Tool = keyof typeof TOOLS;

const HOUR = 60 * 60 * 1000;
const SG_OFFSET = 8 * HOUR; // Singapore is UTC+8 all year

export const DAY = 24 * HOUR;

/** Midnight Singapore time at the start of the current day, as epoch ms */
export function dayStart(now: number): number {
  return Math.floor((now + SG_OFFSET) / DAY) * DAY - SG_OFFSET;
}

/** Midnight Singapore time on the 1st of the current month, as epoch ms */
export function monthStart(now: number): number {
  const local = new Date(now + SG_OFFSET);
  return Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), 1) - SG_OFFSET;
}

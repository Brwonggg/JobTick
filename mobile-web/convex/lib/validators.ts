/**
 * Runtime input validation helpers for Convex handlers.
 * Convex v.string() doesn't support max length natively,
 * so we validate at the start of each handler.
 */

export function assertMaxLength(
  value: string | undefined,
  maxLen: number,
  fieldName: string
): void {
  if (value !== undefined && value.length > maxLen) {
    throw new Error(
      `${fieldName} exceeds maximum length of ${maxLen} characters`
    );
  }
}

export function assertInEnum(
  value: string | undefined,
  allowed: readonly string[],
  fieldName: string
): void {
  if (value !== undefined && !allowed.includes(value)) {
    throw new Error(
      `Invalid ${fieldName}: must be one of ${allowed.join(", ")}`
    );
  }
}

export function assertNumberBounds(
  value: number | undefined,
  min: number,
  max: number,
  fieldName: string
): void {
  if (value !== undefined && (value < min || value > max)) {
    throw new Error(`${fieldName} must be between ${min} and ${max}`);
  }
}

export function assertMaxJsonSize(
  value: unknown,
  maxBytes: number,
  fieldName: string
): void {
  if (value !== undefined) {
    const size = JSON.stringify(value).length;
    if (size > maxBytes) {
      throw new Error(
        `${fieldName} data is too large (max ${Math.round(maxBytes / 1024)}KB)`
      );
    }
  }
}

/**
 * Validates a URL is safe for server-side fetching (prevents SSRF).
 * Blocks private/internal IPs and restricts to HTTPS job board domains.
 */
const ALLOWED_DOMAINS = [
  "linkedin.com",
  "indeed.com",
  "greenhouse.io",
  "lever.co",
  "workday.com",
  "jobvite.com",
  "smartrecruiters.com",
  "myworkdayjobs.com",
  "ashbyhq.com",
  "jobs.lever.co",
  "boards.greenhouse.io",
  "glassdoor.com",
  "ziprecruiter.com",
  "monster.com",
  "angel.co",
  "wellfound.com",
  "hired.com",
  "dice.com",
  "simplyhired.com",
  "seek.com",
  "jobstreet.com",
  "nodeflair.com",
  "techinasia.com",
  "mycareersfuture.gov.sg",
  "jobsdb.com",
  "glints.com",
  "internsg.com",
  "fastjobs.sg",
];

export function validateExternalUrl(url: string): void {
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error("Invalid URL format");
  }

  // Block non-HTTP(S) schemes
  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    throw new Error("Only HTTP/HTTPS URLs are allowed");
  }

  // Block private/internal IPs
  const hostname = parsed.hostname.toLowerCase();
  const blocked = [
    "localhost",
    "127.0.0.1",
    "0.0.0.0",
    "169.254.169.254",  // AWS metadata
    "[::1]",
    "metadata.google.internal",
  ];
  if (
    blocked.includes(hostname) ||
    hostname.startsWith("10.") ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("172.") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".local")
  ) {
    throw new Error("URL points to a restricted address");
  }

  // Verify domain is in allowlist
  const matchesAllowed = ALLOWED_DOMAINS.some(
    (d) => hostname === d || hostname.endsWith(`.${d}`)
  );
  if (!matchesAllowed) {
    throw new Error(
      "This job board is not yet supported. Please paste the job description directly instead."
    );
  }
}

// Application status enum values (from AnalyticsScreen.jsx STATUS_OPTIONS)
export const APPLICATION_STATUSES = [
  "not_started",
  "applied",
  "interview_scheduled",
  "interviewed",
  "accepted",
  "rejected",
  "no_reply",
] as const;

// Outcome enum values (from OutcomePrompt.jsx + outcomes.ts stats)
export const OUTCOME_VALUES = [
  "callback",
  "interview",
  "no_response",
  "rejection",
  "offer",
] as const;

// Feedback action enum values
export const FEEDBACK_ACTIONS = ["accepted", "rejected"] as const;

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

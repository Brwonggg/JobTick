import { ConvexError } from "convex/values";

/**
 * Runtime input validation helpers for Convex handlers.
 * Convex v.string() doesn't support max length natively,
 * so we validate at the start of each handler.
 */

export const MAX_PROMPT_RESUME = 30_000;

/** A stored resume may be far larger than anything we are willing to send to the AI */
export function assertResumeSize(resume: unknown): void {
  if (JSON.stringify(resume).length > MAX_PROMPT_RESUME) {
    throw new ConvexError("This resume is too long for the AI tools. Shorten it and try again.");
  }
}

export function assertMaxLength(
  value: string | undefined,
  maxLen: number,
  fieldName: string
): void {
  if (value !== undefined && value.length > maxLen) {
    throw new ConvexError(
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
 * Blocks private/internal IPs and non-HTTP(S) schemes.
 */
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

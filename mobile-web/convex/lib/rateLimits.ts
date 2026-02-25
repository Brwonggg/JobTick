import { RateLimiter, MINUTE } from "@convex-dev/rate-limiter";
import { components } from "../_generated/api";

/**
 * Central rate limit definitions.
 * Each handler imports rateLimiter and calls:
 *   await rateLimiter.limit(ctx, "ruleName", { key: userId, throws: true });
 */
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  // AI calls (OpenAI) — most expensive, strictest limit
  aiCall: { kind: "token bucket", rate: 10, period: MINUTE, capacity: 3 },
  // External API searches (TheirStack)
  apiSearch: { kind: "token bucket", rate: 30, period: MINUTE, capacity: 5 },
  // File uploads
  fileUpload: { kind: "fixed window", rate: 5, period: MINUTE },
  // Application creation
  createApplication: { kind: "fixed window", rate: 20, period: MINUTE },
});

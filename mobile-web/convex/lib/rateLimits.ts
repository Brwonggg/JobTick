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
  // File uploads
  fileUpload: { kind: "fixed window", rate: 5, period: MINUTE },
  // GitHub repo listing for project import
  githubList: { kind: "fixed window", rate: 20, period: 60 * MINUTE },
  // Application creation
  createApplication: { kind: "fixed window", rate: 20, period: MINUTE },
});

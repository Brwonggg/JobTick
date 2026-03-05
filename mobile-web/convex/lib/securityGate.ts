import { internal } from "../_generated/api";
import { rateLimiter } from "./rateLimits";

/**
 * Consolidated security check for all AI action handlers.
 * Checks: ban status → killswitch → rate limit (with violation tracking).
 *
 * Call this in place of the old `rateLimiter.limit(ctx, "aiCall", ...)`.
 */
export async function enforceAISecurityGate(
  ctx: { runQuery: Function; runMutation: Function },
  clerkId: string
): Promise<void> {
  // 1. Ban check
  const { isBanned } = await ctx.runQuery(internal.security.checkBanStatus, { clerkId });
  if (isBanned) {
    throw new Error("Your account has been suspended due to policy violations. Contact support if you believe this is an error.");
  }

  // 2. Killswitch check
  const settings = await ctx.runQuery(internal.security.getSettings, {});
  if (settings.killswitch) {
    throw new Error("AI features are temporarily unavailable. Please try again later.");
  }

  // 3. Rate limit check — record violation if exceeded
  try {
    await rateLimiter.limit(ctx, "aiCall", { key: clerkId, throws: true });
  } catch (e) {
    // Record the violation (may trigger auto-ban)
    await ctx.runMutation(internal.security.recordViolation, { clerkId });
    throw e; // Re-throw the original rate limit error
  }
}

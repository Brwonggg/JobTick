import { v } from "convex/values";
import { query, mutation, internalQuery, internalMutation } from "./_generated/server";
import {
  FREE_LIMITS,
  FREE_LIFETIME_LIMITS,
  getMonthlyUsage,
  enforceMonthlyLimit,
  incrementMonthlyUsage,
  decrementMonthlyUsage,
  type MonthlyFeature,
} from "./lib/usageLimits";

// Emails that always have premium access regardless of subscription status.
// Comma-separated list in the PERMANENT_PREMIUM_EMAILS Convex env var (kept out of the repo).
export const PERMANENT_PREMIUM_EMAILS = new Set(
  (process.env.PERMANENT_PREMIUM_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean),
);

export function getEffectiveTier(user: { email?: string; subscriptionTier: string; devTestingFree?: boolean }): string {
  if (user.email && PERMANENT_PREMIUM_EMAILS.has(user.email.toLowerCase())) {
    return user.devTestingFree ? "free" : "premium";
  }
  return user.subscriptionTier;
}

// Returns the current user's subscription info and usage data for the frontend
export const getSubscriptionStatus = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) return null;

    const isPremium = getEffectiveTier(user) === "premium";
    const devToggleAvailable = !!(user.email && PERMANENT_PREMIUM_EMAILS.has(user.email.toLowerCase()));

    // For premium users, no need to compute limits
    if (isPremium) {
      return {
        tier: "premium" as const,
        isPremium: true,
        usage: null, // unlimited
        ...(devToggleAvailable && { devToggleAvailable: true, devTestingFree: false }),
      };
    }

    // Compute usage for free users
    const [tailoring, interviewPrep, interviewCoach] = await Promise.all([
      getMonthlyUsage(ctx, user._id, "resume_tailoring"),
      getMonthlyUsage(ctx, user._id, "interview_prep"),
      getMonthlyUsage(ctx, user._id, "interview_coach"),
    ]);

    // Count lifetime records
    const resumes = await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const applications = await ctx.db
      .query("applications")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    return {
      tier: "free" as const,
      isPremium: false,
      usage: {
        resumeTailoring: tailoring,
        interviewPrep: interviewPrep,
        interviewCoach: interviewCoach,
        resumeUploads: {
          count: resumes.length,
          limit: FREE_LIFETIME_LIMITS.resume_uploads,
          remaining: Math.max(0, FREE_LIFETIME_LIMITS.resume_uploads - resumes.length),
        },
        applications: {
          count: applications.length,
          limit: FREE_LIFETIME_LIMITS.applications,
          remaining: Math.max(0, FREE_LIFETIME_LIMITS.applications - applications.length),
        },
      },
      ...(devToggleAvailable && { devToggleAvailable: true, devTestingFree: true }),
    };
  },
});

// Internal query for actions to check if the current user is premium
export const getUserTier = internalQuery({
  args: { clerkId: v.string() },
  returns: v.any(),
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) return null;
    return { userId: user._id, subscriptionTier: getEffectiveTier(user) };
  },
});

// Internal mutation for actions to check + increment a monthly usage counter
export const checkAndIncrementUsage = internalMutation({
  args: {
    clerkId: v.string(),
    feature: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) throw new Error("User not found");

    // Premium users always pass
    if (getEffectiveTier(user) === "premium") return;

    const feature = args.feature as MonthlyFeature;
    await enforceMonthlyLimit(ctx, user._id, user.subscriptionTier, feature);
    await incrementMonthlyUsage(ctx, user._id, feature);
  },
});

// Gives back one use charged by checkAndIncrementUsage when the request then failed
export const refundUsage = internalMutation({
  args: {
    clerkId: v.string(),
    feature: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) return;

    // Premium users are never charged, so there is nothing to refund
    if (getEffectiveTier(user) === "premium") return;

    await decrementMonthlyUsage(ctx, user._id, args.feature as MonthlyFeature);
  },
});

// Internal mutation to enforce premium-only access (no usage counter)
export const enforcePremiumOnly = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) throw new Error("User not found");
    if (getEffectiveTier(user) !== "premium") {
      throw new Error("This feature requires a Pro subscription. Upgrade to Pro for access.");
    }
  },
});

// Dev-only: toggle between free/premium for testing (restricted to admin emails)
export const devToggleTier = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user || !PERMANENT_PREMIUM_EMAILS.has(user.email.toLowerCase())) {
      throw new Error("Unauthorized");
    }
    await ctx.db.patch(user._id, { devTestingFree: !user.devTestingFree });
  },
});

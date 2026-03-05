import { v } from "convex/values";
import { query, mutation, internalQuery, internalMutation } from "./_generated/server";
import {
  FREE_LIMITS,
  FREE_LIFETIME_LIMITS,
  getMonthlyUsage,
  enforceMonthlyLimit,
  incrementMonthlyUsage,
  type MonthlyFeature,
} from "./lib/usageLimits";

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

    const isPremium = user.subscriptionTier === "premium";

    // For premium users, no need to compute limits
    if (isPremium) {
      return {
        tier: "premium" as const,
        isPremium: true,
        usage: null, // unlimited
      };
    }

    // Compute usage for free users
    const [tailoring, atsScore, interviewPrep, interviewCoach] = await Promise.all([
      getMonthlyUsage(ctx, user._id, "resume_tailoring"),
      getMonthlyUsage(ctx, user._id, "ats_score"),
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
        atsScore: atsScore,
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
    return { userId: user._id, subscriptionTier: user.subscriptionTier };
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
    if (user.subscriptionTier === "premium") return;

    const feature = args.feature as MonthlyFeature;
    await enforceMonthlyLimit(ctx, user._id, user.subscriptionTier, feature);
    await incrementMonthlyUsage(ctx, user._id, feature);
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
    if (user.subscriptionTier !== "premium") {
      throw new Error("This feature requires a Pro subscription. Upgrade to Pro for access.");
    }
  },
});

// --- DEV ONLY: tier override mutation (remove before launch) ---
export const devSetTier = mutation({
  args: { tier: v.union(v.literal("free"), v.literal("premium")) },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    await ctx.db.patch(user._id, { subscriptionTier: args.tier });
  },
});
// --- END DEV ONLY ---

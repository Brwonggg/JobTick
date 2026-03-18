import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import {
  assertInEnum,
  assertMaxLength,
  assertNumberBounds,
  OUTCOME_VALUES,
  FEEDBACK_ACTIONS,
} from "./lib/validators";
import { getEffectiveTier } from "./subscriptions";

export const record = mutation({
  args: {
    applicationId: v.id("applications"),
    outcome: v.string(),
    resumeVersionId: v.optional(v.id("resumes")),
    scoreAtSubmission: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // SECURITY: Input validation
    assertInEnum(args.outcome, [...OUTCOME_VALUES], "outcome");
    assertNumberBounds(args.scoreAtSubmission, 0, 100, "scoreAtSubmission");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const app = await ctx.db.get(args.applicationId);
    if (!app || app.userId !== user._id) throw new Error("Not found");
    const now = Date.now();

    let daysSinceApplied: number | undefined;
    if (app.appliedAt) {
      daysSinceApplied = Math.floor((now - app.appliedAt) / (1000 * 60 * 60 * 24));
    }

    return await ctx.db.insert("outcomeTracking", {
      applicationId: args.applicationId,
      userId: user._id,
      resumeVersionId: args.resumeVersionId,
      outcome: args.outcome,
      scoreAtSubmission: args.scoreAtSubmission,
      daysSinceApplied,
      reportedAt: now,
      createdAt: now,
    });
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];

    return await ctx.db
      .query("outcomeTracking")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const recordFeedback = mutation({
  args: {
    resumeId: v.id("resumes"),
    suggestionSection: v.string(),
    suggestionText: v.string(),
    action: v.string(),
    originalText: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // SECURITY: Input validation
    assertMaxLength(args.suggestionSection, 200, "suggestionSection");
    assertMaxLength(args.suggestionText, 10_000, "suggestionText");
    assertMaxLength(args.originalText, 10_000, "originalText");
    assertInEnum(args.action, [...FEEDBACK_ACTIONS], "action");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.resumeId);
    if (!resume || resume.userId !== user._id) throw new Error("Not found");

    return await ctx.db.insert("resumeFeedback", {
      userId: user._id,
      resumeId: args.resumeId,
      suggestionSection: args.suggestionSection,
      suggestionText: args.suggestionText,
      originalText: args.originalText,
      action: args.action,
      createdAt: Date.now(),
    });
  },
});

export const listFeedback = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];

    return await ctx.db
      .query("resumeFeedback")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const stats = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    // SUBSCRIPTION: Conversion rate stats are premium only
    if (getEffectiveTier(user) !== "premium") return null;

    const outcomes = await ctx.db
      .query("outcomeTracking")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const total = outcomes.length;
    const callbacks = outcomes.filter((o) =>
      ["callback", "interview", "offer"].includes(o.outcome)
    );
    const callbackRate = total > 0 ? callbacks.length / total : 0;

    const callbackScores = callbacks
      .map((o) => o.scoreAtSubmission)
      .filter((s): s is number => s !== undefined);
    const avgScoreCallbacks =
      callbackScores.length > 0
        ? callbackScores.reduce((a, b) => a + b, 0) / callbackScores.length
        : null;

    const rejections = outcomes.filter((o) =>
      ["rejection", "no_response"].includes(o.outcome)
    );
    const rejectionScores = rejections
      .map((o) => o.scoreAtSubmission)
      .filter((s): s is number => s !== undefined);
    const avgScoreRejections =
      rejectionScores.length > 0
        ? rejectionScores.reduce((a, b) => a + b, 0) / rejectionScores.length
        : null;

    const breakdown: Record<string, number> = {};
    for (const o of outcomes) {
      breakdown[o.outcome] = (breakdown[o.outcome] ?? 0) + 1;
    }

    return {
      totalOutcomes: total,
      callbackRate,
      avgScoreCallbacks,
      avgScoreRejections,
      outcomesBreakdown: breakdown,
    };
  },
});

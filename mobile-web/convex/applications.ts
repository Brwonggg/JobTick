import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { assertMaxLength, assertInEnum, APPLICATION_STATUSES } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";
import { enforceLifetimeLimit } from "./lib/usageLimits";
import { getEffectiveTier } from "./subscriptions";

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
      .query("applications")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const getByJobId = query({
  args: { jobId: v.id("jobs") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    return await ctx.db
      .query("applications")
      .withIndex("by_userId_jobId", (q) =>
        q.eq("userId", user._id).eq("jobId", args.jobId)
      )
      .unique();
  },
});

export const needsFollowup = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];

    const fourteenDaysAgo = Date.now() - 14 * 24 * 60 * 60 * 1000;
    const applications = await ctx.db
      .query("applications")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    return applications
      .filter(
        (a) =>
          a.status === "applied" &&
          a.appliedAt &&
          a.appliedAt < fourteenDaysAgo
      )
      .slice(0, 3);
  },
});

export const create = mutation({
  args: {
    jobId: v.id("jobs"),
    tailoredResumeId: v.optional(v.id("resumes")),
    notes: v.optional(v.string()),
    status: v.optional(v.string()),
    appliedAt: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    // SECURITY: Input validation + rate limiting
    assertMaxLength(args.notes, 5_000, "notes");
    assertInEnum(args.status, [...APPLICATION_STATUSES], "status");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await rateLimiter.limit(ctx, "createApplication", { key: identity.subject, throws: true });

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    // SUBSCRIPTION: Free users limited to 10 applications
    await enforceLifetimeLimit(ctx, user._id, getEffectiveTier(user), "applications", "applications");

    const now = Date.now();
    return await ctx.db.insert("applications", {
      userId: user._id,
      jobId: args.jobId,
      tailoredResumeId: args.tailoredResumeId,
      status: args.status ?? "not_started",
      appliedAt: args.appliedAt,
      notes: args.notes,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("applications"),
    status: v.optional(v.string()),
    notes: v.optional(v.string()),
    followUpDate: v.optional(v.number()),
    appliedAt: v.optional(v.number()),
    tailoredResumeId: v.optional(v.id("resumes")),
  },
  handler: async (ctx, args) => {
    // SECURITY: Input validation
    assertMaxLength(args.notes, 5_000, "notes");
    assertInEnum(args.status, [...APPLICATION_STATUSES], "status");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const app = await ctx.db.get(args.id);
    if (!app || app.userId !== user._id) throw new Error("Application not found");

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.status !== undefined) updates.status = args.status;
    if (args.notes !== undefined) updates.notes = args.notes;
    if (args.followUpDate !== undefined) updates.followUpDate = args.followUpDate;
    if (args.appliedAt !== undefined) updates.appliedAt = args.appliedAt;
    if (args.tailoredResumeId !== undefined) updates.tailoredResumeId = args.tailoredResumeId;

    await ctx.db.patch(args.id, updates);
    return await ctx.db.get(args.id);
  },
});

export const remove = mutation({
  args: { id: v.id("applications") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const app = await ctx.db.get(args.id);
    if (!app || app.userId !== user._id) throw new Error("Application not found");

    await ctx.db.delete(args.id);
  },
});

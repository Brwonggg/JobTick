import { v } from "convex/values";
import { query, mutation, internalMutation } from "./_generated/server";

export const getSession = query({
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
    return await ctx.db
      .query("interviewPrepSessions")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .first();
  },
});

export const clearSession = mutation({
  args: {},
  returns: v.null(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");
    const existing = await ctx.db
      .query("interviewPrepSessions")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    for (const session of existing) await ctx.db.delete(session._id);
    return null;
  },
});

export const saveSession = internalMutation({
  args: {
    clerkId: v.string(),
    resumeId: v.optional(v.id("resumes")),
    jobId: v.optional(v.id("jobs")),
    prepData: v.any(),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) return;
    // Upsert: delete all existing (handles duplicates), insert new
    const existing = await ctx.db
      .query("interviewPrepSessions")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    for (const session of existing) await ctx.db.delete(session._id);
    await ctx.db.insert("interviewPrepSessions", {
      userId: user._id,
      resumeId: args.resumeId,
      jobId: args.jobId,
      prepData: args.prepData,
      createdAt: Date.now(),
    });
  },
});

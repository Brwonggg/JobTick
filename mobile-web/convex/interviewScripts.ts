import { v } from "convex/values";
import { mutation, query } from "./_generated/server";

export const list = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];
    return await ctx.db
      .query("interviewScripts")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .order("desc")
      .collect();
  },
});

export const save = mutation({
  args: {
    question: v.string(),
    category: v.string(),
    originalResponse: v.string(),
    improvedResponse: v.optional(v.string()),
    assessment: v.optional(v.any()),
    jobId: v.optional(v.id("jobs")),
  },
  returns: v.id("interviewScripts"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");
    const now = Date.now();
    return await ctx.db.insert("interviewScripts", {
      userId: user._id,
      question: args.question,
      category: args.category,
      originalResponse: args.originalResponse,
      improvedResponse: args.improvedResponse,
      assessment: args.assessment,
      jobId: args.jobId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const remove = mutation({
  args: { id: v.id("interviewScripts") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");
    const script = await ctx.db.get(args.id);
    if (!script || script.userId !== user._id) throw new Error("Not found");
    await ctx.db.delete(args.id);
    return null;
  },
});

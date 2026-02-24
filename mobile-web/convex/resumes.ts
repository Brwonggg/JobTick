import { v } from "convex/values";
import { mutation, query, action } from "./_generated/server";
import { api } from "./_generated/api";

// ---- Queries ----

export const list = query({
  args: {},
  returns: v.array(v.any()),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return [];

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return [];

    return await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const get = query({
  args: { id: v.id("resumes") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.id);
    if (!resume || resume.userId !== user._id) {
      throw new Error("Resume not found");
    }
    return resume;
  },
});

// ---- Mutations ----

export const create = mutation({
  args: {
    title: v.string(),
    isMaster: v.optional(v.boolean()),
    parsedData: v.optional(v.any()),
    rawFileId: v.optional(v.string()),
  },
  returns: v.id("resumes"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const now = Date.now();
    return await ctx.db.insert("resumes", {
      userId: user._id,
      title: args.title,
      isMaster: args.isMaster ?? false,
      parsedData: args.parsedData,
      rawFileId: args.rawFileId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("resumes"),
    title: v.optional(v.string()),
    parsedData: v.optional(v.any()),
    isMaster: v.optional(v.boolean()),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.id);
    if (!resume || resume.userId !== user._id) {
      throw new Error("Resume not found");
    }

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.title !== undefined) updates.title = args.title;
    if (args.parsedData !== undefined) updates.parsedData = args.parsedData;
    if (args.isMaster !== undefined) updates.isMaster = args.isMaster;

    await ctx.db.patch(args.id, updates);
    return await ctx.db.get(args.id);
  },
});

export const remove = mutation({
  args: { id: v.id("resumes") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.id);
    if (!resume || resume.userId !== user._id) {
      throw new Error("Resume not found");
    }

    await ctx.db.delete(args.id);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return await ctx.storage.generateUploadUrl();
  },
});

// ---- Actions (AI-powered, implemented in Phase 5) ----

export const uploadAndParse = action({
  args: {
    storageId: v.string(),
    title: v.optional(v.string()),
    isMaster: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // TODO: Phase 5 - Extract text from uploaded file, call OpenAI to parse
    throw new Error("Not yet implemented - will be completed in Phase 5");
  },
});

export const tailor = action({
  args: {
    resumeId: v.id("resumes"),
    jobDescription: v.string(),
    tailoringLevel: v.string(),
    saveVersion: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // TODO: Phase 5 - Call OpenAI to tailor resume
    throw new Error("Not yet implemented - will be completed in Phase 5");
  },
});

export const score = action({
  args: {
    resumeId: v.id("resumes"),
    jobDescription: v.string(),
    weights: v.optional(v.any()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // TODO: Phase 5 - Call OpenAI to score resume
    throw new Error("Not yet implemented - will be completed in Phase 5");
  },
});

export const editor = action({
  args: {
    resumeId: v.id("resumes"),
    jobDescription: v.string(),
    mode: v.string(),
    numCandidates: v.optional(v.number()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // TODO: Phase 5 - Call OpenAI for editor suggestions
    throw new Error("Not yet implemented - will be completed in Phase 5");
  },
});

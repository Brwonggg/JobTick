import { v } from "convex/values";
import { mutation, query, action } from "./_generated/server";
import { api } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";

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
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const resume = await ctx.runQuery(api.resumes.get, { id: args.resumeId });
    if (!resume) throw new Error("Resume not found");

    if (!resume.parsedData) {
      throw new Error(
        "This resume has no parsed data. Please create a resume using the Create tab first."
      );
    }

    const result = await chatCompletionJSON(
      [
        {
          role: "system",
          content: `You are an expert resume tailoring assistant. Given a resume and a job description, tailor the resume to match the job. Return ONLY valid JSON with this exact structure:
{
  "tailored_resume": {
    "personal_info": { "name": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "" },
    "experience": [{ "title": "", "company": "", "dates": "", "achievements": [] }],
    "projects": [{ "name": "", "technologies": [], "dates": "", "achievements": [] }],
    "skills": { "category_name": ["skill1", "skill2"] },
    "education": [{ "degree": "", "institution": "", "dates": "", "gpa": "" }]
  },
  "insights": {
    "match_score": 85,
    "key_changes": ["change 1", "change 2"],
    "ats_keywords_added": ["keyword1", "keyword2"],
    "recommendations": [{ "type": "course", "item": "", "rationale": "", "time_investment": "", "action_step": "", "priority": 1 }]
  }
}
Keep all personal_info, education, and dates unchanged. Only rewrite experience and project achievements to better match the job. Add relevant ATS keywords. Return only the JSON object, no markdown.`,
        },
        {
          role: "user",
          content: `Resume:\n${JSON.stringify(resume.parsedData, null, 2)}\n\nJob Description:\n${args.jobDescription}`,
        },
      ],
      { model: "gpt-4o-mini", temperature: 0.5 }
    );

    return result;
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

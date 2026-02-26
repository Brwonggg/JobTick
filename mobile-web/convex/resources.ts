import { v } from "convex/values";
import { query, internalMutation } from "./_generated/server";
import { normalizeCompanyName } from "./lib/curatedResources";

// Only show resources for tech/engineering roles where blogs & OSS are relevant
const TECH_ROLE_PATTERN =
  /engineer|developer|software|swe|sde|frontend|backend|fullstack|full-stack|devops|sre|data\s*scientist|machine\s*learning|ml\s|ai\s|architect|platform|infrastructure|cloud|security\s*engineer|cyber|qa\s*engineer|test\s*engineer|embedded|firmware|ios\s*dev|android\s*dev|mobile\s*dev|technical|programmer|coder|it\s*specialist/i;

function isTechRole(title: string): boolean {
  return TECH_ROLE_PATTERN.test(title);
}

export const getCompanies = query({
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

    const applications = await ctx.db
      .query("applications")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const jobIds = [...new Set(applications.map((a) => a.jobId))];
    const jobs = await Promise.all(jobIds.map((id) => ctx.db.get(id)));

    // Deduplicate companies — only include tech/engineering roles
    const companyMap = new Map<string, string>();
    for (const job of jobs) {
      if (!job) continue;
      if (!isTechRole(job.title)) continue;
      const key = normalizeCompanyName(job.company);
      if (!companyMap.has(key)) {
        companyMap.set(key, job.company);
      }
    }

    // Look up cached resources for each company
    const results = [];
    for (const [key, displayName] of companyMap) {
      const resource = await ctx.db
        .query("companyResources")
        .withIndex("by_companyKey", (q) => q.eq("companyKey", key))
        .unique();
      results.push({
        companyKey: key,
        companyName: displayName,
        resources: resource || null,
      });
    }

    return results;
  },
});

// Check if user's master resume indicates tech/engineering background
const TECH_SKILLS_PATTERN =
  /javascript|typescript|python|java|c\+\+|rust|go|ruby|swift|kotlin|react|angular|vue|node|django|flask|spring|docker|kubernetes|aws|azure|gcp|sql|mongodb|git|linux|html|css|graphql|terraform|jenkins|ci\/cd/i;

export const hasTechProfile = query({
  args: {},
  returns: v.boolean(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return false;

    // Check any resume with parsedData (prefer master, fall back to any)
    const resumes = await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const resumesWithData = resumes.filter((r) => r.parsedData);
    if (resumesWithData.length === 0) return false;

    // Check master first, then any resume
    const toCheck = resumesWithData.sort((a, b) =>
      a.isMaster === b.isMaster ? 0 : a.isMaster ? -1 : 1
    );

    for (const resume of toCheck) {
      // Stringify the entire parsedData and check for tech keywords
      const text = JSON.stringify(resume.parsedData);
      if (TECH_SKILLS_PATTERN.test(text)) return true;
      if (TECH_ROLE_PATTERN.test(text)) return true;
    }

    return false;
  },
});

export const getForCompany = query({
  args: { companyKey: v.string() },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("companyResources")
      .withIndex("by_companyKey", (q) => q.eq("companyKey", args.companyKey))
      .unique();
  },
});

export const upsertResource = internalMutation({
  args: {
    companyKey: v.string(),
    companyName: v.string(),
    source: v.union(v.literal("curated"), v.literal("ai")),
    engineeringBlog: v.optional(
      v.object({ url: v.string(), description: v.string() })
    ),
    githubOrg: v.optional(
      v.object({ url: v.string(), description: v.string() })
    ),
    openSourceRepos: v.optional(
      v.array(
        v.object({
          name: v.string(),
          url: v.string(),
          description: v.string(),
        })
      )
    ),
    whyItHelps: v.optional(v.string()),
  },
  returns: v.id("companyResources"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("companyResources")
      .withIndex("by_companyKey", (q) => q.eq("companyKey", args.companyKey))
      .unique();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, createdAt: now });
      return existing._id;
    }
    return await ctx.db.insert("companyResources", { ...args, createdAt: now });
  },
});

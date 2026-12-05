import { v } from "convex/values";
import { mutation, query, action, internalMutation } from "./_generated/server";
import { assertMaxLength, assertNumberBounds } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";
import { enforceStorageLimit } from "./lib/limits";
import { canSee, viewerId } from "./lib/jobAccess";


// ---- Queries ----

export const list = query({
  args: {
    search: v.optional(v.string()),
    jobType: v.optional(v.string()),
    limit: v.optional(v.number()),
  },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    // SECURITY: Input bounds validation
    assertMaxLength(args.search, 200, "search");
    assertNumberBounds(args.limit, 1, 100, "limit");

    // Filtered inside the query, so other people's jobs do not use up the limit
    const userId = await viewerId(ctx);
    const visible = (q: any) =>
      userId
        ? q.or(q.neq(q.field("source"), "manual"), q.eq(q.field("ownerId"), userId))
        : q.neq(q.field("source"), "manual");

    let jobs;

    if (args.search) {
      // Use search index for title or company
      const byTitle = await ctx.db
        .query("jobs")
        .withSearchIndex("search_title", (q) =>
          q.search("title", args.search!)
        )
        .filter(visible)
        .take(args.limit ?? 50);
      const byCompany = await ctx.db
        .query("jobs")
        .withSearchIndex("search_company", (q) =>
          q.search("company", args.search!)
        )
        .filter(visible)
        .take(args.limit ?? 50);
      // Merge and deduplicate
      const seen = new Set<string>();
      jobs = [...byTitle, ...byCompany].filter((j) => {
        if (seen.has(j._id)) return false;
        seen.add(j._id);
        return true;
      });
    } else {
      jobs = await ctx.db
        .query("jobs")
        .withIndex("by_isActive", (q) => q.eq("isActive", true))
        .order("desc")
        .filter(visible)
        .take(args.limit ?? 50);
    }

    if (args.jobType) {
      jobs = jobs.filter((j) => j.jobType === args.jobType);
    }

    return jobs;
  },
});

export const get = query({
  args: { id: v.id("jobs") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const job = await ctx.db.get(args.id);
    return canSee(job, await viewerId(ctx)) ? job : null;
  },
});

export const getBookmarked = query({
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

    const bookmarks = await ctx.db
      .query("bookmarks")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();

    const jobs = await Promise.all(
      bookmarks.map((b) => ctx.db.get(b.jobId))
    );
    return jobs.filter((j) => canSee(j, user._id));
  },
});

export const isBookmarked = query({
  args: { jobId: v.id("jobs") },
  returns: v.boolean(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return false;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return false;

    const bookmark = await ctx.db
      .query("bookmarks")
      .withIndex("by_userId_jobId", (q) =>
        q.eq("userId", user._id).eq("jobId", args.jobId)
      )
      .unique();
    return !!bookmark;
  },
});

// ---- Mutations ----

export const bookmark = mutation({
  args: { jobId: v.id("jobs") },
  returns: v.id("bookmarks"),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    if (!canSee(await ctx.db.get(args.jobId), user._id)) throw new Error("Job not found");

    // Prevent duplicates
    const existing = await ctx.db
      .query("bookmarks")
      .withIndex("by_userId_jobId", (q) =>
        q.eq("userId", user._id).eq("jobId", args.jobId)
      )
      .unique();
    if (existing) return existing._id;

    return await ctx.db.insert("bookmarks", {
      userId: user._id,
      jobId: args.jobId,
      createdAt: Date.now(),
    });
  },
});

export const unbookmark = mutation({
  args: { jobId: v.id("jobs") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const bookmark = await ctx.db
      .query("bookmarks")
      .withIndex("by_userId_jobId", (q) =>
        q.eq("userId", user._id).eq("jobId", args.jobId)
      )
      .unique();
    if (bookmark) await ctx.db.delete(bookmark._id);
  },
});

export const updateJob = mutation({
  args: {
    id: v.id("jobs"),
    jobType: v.optional(v.string()),
    salaryRange: v.optional(v.string()),
    location: v.optional(v.string()),
    title: v.optional(v.string()),
    company: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    // SECURITY: Input length validation (these fields reach AI prompts)
    for (const field of ["jobType", "salaryRange", "location", "title", "company"] as const) {
      assertMaxLength(args[field], 200, field);
    }
    assertMaxLength(args.sourceUrl, 2_000, "sourceUrl");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    // Only allow modifying manual jobs where the user has an application
    const job = await ctx.db.get(args.id);
    if (!job || !canSee(job, user._id)) throw new Error("Job not found");
    if (job.source !== "manual") throw new Error("Cannot modify scraped jobs");

    const app = await ctx.db
      .query("applications")
      .withIndex("by_userId_jobId", (q) =>
        q.eq("userId", user._id).eq("jobId", args.id)
      )
      .unique();
    if (!app) throw new Error("Not authorized to modify this job");

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.jobType !== undefined) updates.jobType = args.jobType;
    if (args.salaryRange !== undefined) updates.salaryRange = args.salaryRange;
    if (args.location !== undefined) updates.location = args.location;
    if (args.title !== undefined) updates.title = args.title;
    if (args.company !== undefined) updates.company = args.company;
    if (args.sourceUrl !== undefined) updates.sourceUrl = args.sourceUrl;

    await ctx.db.patch(args.id, updates);
  },
});

export const createManualJob = mutation({
  args: {},
  returns: v.id("jobs"),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await rateLimiter.limit(ctx, "createApplication", { key: identity.subject, throws: true });
    const ownerId = await viewerId(ctx);
    if (!ownerId) throw new Error("User not found");

    const now = Date.now();
    return await ctx.db.insert("jobs", {
      ownerId: ownerId as any,
      externalId: `manual-${now}-${Math.random().toString(36).slice(2, 8)}`,
      source: "manual",
      title: "",
      company: "",
      description: "",
      jobType: "Full-time",
      postedAt: now,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const createManualJobWithApplication = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    await rateLimiter.limit(ctx, "createApplication", { key: identity.subject, throws: true });
    await enforceStorageLimit(ctx, user._id, "applications");

    const now = Date.now();

    const jobId = await ctx.db.insert("jobs", {
      ownerId: user._id,
      externalId: `manual-${now}-${Math.random().toString(36).slice(2, 8)}`,
      source: "manual",
      title: "",
      company: "",
      description: "",
      jobType: "Full-time",
      postedAt: now,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    await ctx.db.insert("applications", {
      userId: user._id,
      jobId,
      status: "not_started",
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Internal helper used by actions to upsert a job
export const upsertJob = internalMutation({
  args: {
    externalId: v.string(),
    source: v.string(),
    ownerId: v.optional(v.id("users")),
    title: v.string(),
    company: v.string(),
    location: v.optional(v.string()),
    description: v.string(),
    requirements: v.optional(v.string()),
    salaryRange: v.optional(v.string()),
    jobType: v.string(),
    postedAt: v.number(),
    expiresAt: v.optional(v.number()),
    isActive: v.boolean(),
    companyWebsite: v.optional(v.string()),
    skills: v.optional(v.array(v.string())),
    applyUrl: v.optional(v.string()),
    sourceUrl: v.optional(v.string()),
    brief: v.optional(v.string()),
    aiDescription: v.optional(v.string()),
  },
  returns: v.id("jobs"),
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("jobs")
      .withIndex("by_externalId_source", (q) =>
        q.eq("externalId", args.externalId).eq("source", args.source)
      )
      .unique();

    const now = Date.now();
    if (existing) {
      await ctx.db.patch(existing._id, { ...args, updatedAt: now });
      return existing._id;
    } else {
      return await ctx.db.insert("jobs", { ...args, createdAt: now, updatedAt: now });
    }
  },
});

export const markExpiredJobs = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const now = Date.now();
    const activeJobs = await ctx.db
      .query("jobs")
      .withIndex("by_isActive", (q) => q.eq("isActive", true))
      .collect();

    let count = 0;
    for (const job of activeJobs) {
      if (job.expiresAt && job.expiresAt < now) {
        await ctx.db.patch(job._id, { isActive: false, updatedAt: now });
        count++;
      }
    }
    return count;
  },
});

// One-off: fix jobType for existing jobs whose title contains "intern"
export const fixInternJobTypes = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const jobs = await ctx.db.query("jobs").collect();
    let count = 0;
    const now = Date.now();
    for (const job of jobs) {
      if (/intern/i.test(job.title || "") && job.jobType !== "Internship") {
        await ctx.db.patch(job._id, { jobType: "Internship", updatedAt: now });
        count++;
      }
    }
    return count;
  },
});

// One-off: normalize job locations to "Country, City", "Remote", or "Hybrid"
export const fixLocations = internalMutation({
  args: {},
  returns: v.number(),
  handler: async (ctx) => {
    const jobs = await ctx.db.query("jobs").collect();
    let count = 0;
    const now = Date.now();
    for (const job of jobs) {
      const loc = job.location;
      if (!loc) continue;

      let newLoc = loc;
      // Detect hybrid first, then remote
      if (/\bhybrid\b/i.test(loc)) {
        newLoc = "Hybrid";
      } else if (/work from home|wfh|\bremote\b/i.test(loc)) {
        newLoc = "Remote";
      } else {
        // Strip "Islandwide" and normalize
        newLoc = newLoc.replace(/\bislandwide\b/i, "").replace(/^[,\s]+|[,\s]+$/g, "").trim();
        // If only one part remains (no comma), duplicate it
        if (newLoc && !newLoc.includes(",")) {
          newLoc = `${newLoc}, ${newLoc}`;
        }
      }

      if (newLoc !== loc) {
        await ctx.db.patch(job._id, { location: newLoc, updatedAt: now });
        count++;
      }
    }
    return count;
  },
});

// One-off: give manual jobs saved before owners existed to the one user who uses them
export const backfillOwners = internalMutation({
  args: {},
  handler: async (ctx) => {
    const links = [
      ...(await ctx.db.query("applications").collect()),
      ...(await ctx.db.query("bookmarks").collect()),
    ];
    let owned = 0;
    let deactivated = 0;
    for (const job of await ctx.db.query("jobs").collect()) {
      if (job.source !== "manual" || job.ownerId) continue;
      const owners = [...new Set(links.filter((l) => l.jobId === job._id).map((l) => l.userId))];
      if (owners.length === 1 && (await ctx.db.get(owners[0]))) {
        await ctx.db.patch(job._id, { ownerId: owners[0] });
        owned++;
      } else if (job.isActive) {
        await ctx.db.patch(job._id, { isActive: false });
        deactivated++;
      }
    }
    return { owned, deactivated };
  },
});

// ---- Queries (by IDs) ----

export const getByIds = query({
  args: { ids: v.array(v.id("jobs")) },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const userId = await viewerId(ctx);
    const jobs = await Promise.all(args.ids.map((id) => ctx.db.get(id)));
    return jobs.filter((j) => canSee(j, userId));
  },
});

// ---- Actions ----

export const saveBriefing = internalMutation({
  args: {
    jobId: v.id("jobs"),
    companyBriefing: v.object({
      companyValues: v.string(),
      teamPriorities: v.string(),
      roleFit: v.string(),
      recentNews: v.string(),
      generatedAt: v.number(),
      dataFreshness: v.optional(v.union(v.literal("live"), v.literal("ai_knowledge_only"))),
    }),
  },
  handler: async (ctx, args) => {
    await ctx.db.patch(args.jobId, {
      companyBriefing: args.companyBriefing,
      updatedAt: Date.now(),
    });
  },
});

export const getMatch = query({
  args: { jobId: v.id("jobs") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    // Get user's most recent resume and extract skills
    const resumes = await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
    if (!resumes.length) return null;

    const latest = resumes.sort((a, b) => b.updatedAt - a.updatedAt)[0];
    const parsed = latest.parsedData;
    if (!parsed?.skills) return null;

    const userSkills: string[] = [];
    if (Array.isArray(parsed.skills)) {
      userSkills.push(...parsed.skills);
    } else if (typeof parsed.skills === "object") {
      for (const val of Object.values(parsed.skills)) {
        if (Array.isArray(val)) userSkills.push(...val);
        else if (typeof val === "string") userSkills.push(...val.split(",").map((s: string) => s.trim()));
      }
    }

    const job = await ctx.db.get(args.jobId);
    if (!job || !canSee(job, user._id)) return null;

    const jobSkills = job.skills ?? [];
    if (!jobSkills.length || !userSkills.length) {
      return { match_score: null, job_skills: jobSkills, user_skills: userSkills, matching_skills: [] };
    }

    const jobLower = new Set(jobSkills.map((s: string) => s.toLowerCase()));
    const userLower = new Set(userSkills.map((s: string) => s.toLowerCase()));
    const matchingSkills = jobSkills.filter((s: string) => userLower.has(s.toLowerCase()));
    const matchCount = jobSkills.filter((s: string) => userLower.has(s.toLowerCase())).length;
    const score = Math.round((matchCount / jobLower.size) * 1000) / 10;

    return { match_score: score, job_skills: jobSkills, user_skills: userSkills, matching_skills: matchingSkills };
  },
});

export const getCompanyLogo = action({
  args: { company: v.string() },
  returns: v.object({ logoUrl: v.string() }),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    // SECURITY: Input length validation
    assertMaxLength(args.company, 200, "company");
    // Try Clearbit logo API (free, no key needed)
    const domain = args.company
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .replace(/\s+/g, "");
    const logoUrl = `https://logo.clearbit.com/${domain}.com`;
    return { logoUrl };
  },
});

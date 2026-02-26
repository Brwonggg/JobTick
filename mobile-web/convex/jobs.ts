import { v } from "convex/values";
import { mutation, query, action, internalMutation } from "./_generated/server";
import { internal } from "./_generated/api";
import { assertMaxLength, assertNumberBounds } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";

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

    let jobs;

    if (args.search) {
      // Use search index for title or company
      const byTitle = await ctx.db
        .query("jobs")
        .withSearchIndex("search_title", (q) =>
          q.search("title", args.search!)
        )
        .take(args.limit ?? 50);
      const byCompany = await ctx.db
        .query("jobs")
        .withSearchIndex("search_company", (q) =>
          q.search("company", args.search!)
        )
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
    return await ctx.db.get(args.id);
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
    return jobs.filter(Boolean);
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

// Internal helper used by actions to upsert a job
export const upsertJob = internalMutation({
  args: {
    externalId: v.string(),
    source: v.string(),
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

export const markExpiredJobs = mutation({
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
export const fixInternJobTypes = mutation({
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

// ---- Queries (by IDs) ----

export const getByIds = query({
  args: { ids: v.array(v.id("jobs")) },
  returns: v.array(v.any()),
  handler: async (ctx, args) => {
    const jobs = await Promise.all(args.ids.map((id) => ctx.db.get(id)));
    return jobs.filter(Boolean);
  },
});

// ---- Actions ----

export const searchTheirStack = action({
  args: {
    query: v.string(),
    location: v.optional(v.string()),
    page: v.optional(v.number()),
  },
  returns: v.array(v.string()),
  handler: async (ctx, args) => {
    // SECURITY: Input validation + rate limiting
    assertMaxLength(args.query, 200, "query");
    assertMaxLength(args.location, 200, "location");
    assertNumberBounds(args.page, 0, 100, "page");

    const identity = await ctx.auth.getUserIdentity();
    const key = identity?.subject ?? "anonymous";
    await rateLimiter.limit(ctx, "apiSearch", { key, throws: true });

    const apiKey = process.env.THEIRSTACK_API_KEY;

    // --- MOCK MODE: no API key set, return sample data for UI testing ---
    if (!apiKey) {
      const mockJobs = [
        { externalId: "mock-1", title: "Software Engineer (Mock)", company: "Acme Corp", location: "San Francisco, CA (Remote)", description: "Build and maintain web applications using React and Node.js. Work with a small agile team to ship features fast.", salaryRange: "USD 80K - 120K", jobType: "Full-time", skills: ["react", "node.js", "typescript"] },
        { externalId: "mock-2", title: "Product Design Intern (Mock)", company: "Figma", location: "New York, NY", description: "Work alongside senior designers to craft user experiences for our core product. Portfolio and Figma skills required.", salaryRange: "USD 25K - 35K", jobType: "Internship", skills: ["figma", "ui design", "prototyping"] },
        { externalId: "mock-3", title: "Data Analyst (Mock)", company: "Stripe", location: "Remote", description: "Analyse payment data, build dashboards, and surface insights to drive business decisions. SQL and Python required.", salaryRange: "USD 70K - 100K", jobType: "Full-time", skills: ["sql", "python", "tableau"] },
        { externalId: "mock-4", title: "Marketing Coordinator (Mock)", company: "HubSpot", location: "Austin, TX", description: "Support campaign planning, social media scheduling, and performance reporting for the North America growth team.", jobType: "Part-time", skills: ["marketing", "copywriting", "analytics"] },
        { externalId: "mock-5", title: "Backend Engineer (Mock)", company: "Vercel", location: "Remote", description: "Scale our infrastructure and improve developer experience. Go and Kubernetes experience preferred.", salaryRange: "USD 100K - 150K", jobType: "Full-time", skills: ["go", "kubernetes", "aws"] },
      ].filter(j =>
        !args.query ||
        j.title.toLowerCase().includes(args.query.toLowerCase()) ||
        j.company.toLowerCase().includes(args.query.toLowerCase()) ||
        j.skills.some(s => s.includes(args.query.toLowerCase()))
      );

      const ids: string[] = [];
      for (const job of mockJobs) {
        const id = await ctx.runMutation(internal.jobs.upsertJob, {
          externalId: job.externalId,
          source: "theirstack",
          title: job.title,
          company: job.company,
          location: job.location,
          description: job.description,
          salaryRange: job.salaryRange,
          jobType: job.jobType,
          skills: job.skills,
          postedAt: Date.now(),
          isActive: true,
        });
        ids.push(id);
      }
      return ids;
    }
    // --- END MOCK MODE ---

    // Build request body
    const body: Record<string, unknown> = {
      page: args.page ?? 0,
      limit: 25,
      order_by: [{ desc: true, field: "date_posted" }],
      posted_at_max_age_days: 30,
    };

    if (args.query) {
      body.job_title_or = [args.query];
    }
    if (args.location) {
      body.job_location_pattern_or = [args.location];
    }

    const response = await fetch("https://api.theirstack.com/v1/jobs/search", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`TheirStack API error (${response.status}): ${errorText}`);
    }

    const result = await response.json();
    const jobs = result.data ?? [];

    // Upsert each job into Convex and collect IDs
    const ids: string[] = [];
    for (const job of jobs) {
      // Build salary range string
      let salaryRange: string | undefined;
      if (job.min_annual_salary && job.max_annual_salary) {
        const currency = job.salary_currency || "USD";
        const min = Math.round(job.min_annual_salary / 1000);
        const max = Math.round(job.max_annual_salary / 1000);
        salaryRange = `${currency} ${min}K - ${max}K`;
      } else if (job.salary_string) {
        salaryRange = job.salary_string;
      }

      // Map employment status to our jobType
      let jobType = "Full-time";
      const statuses = job.employment_statuses ?? [];
      if (statuses.includes("part_time")) jobType = "Part-time";
      else if (statuses.includes("contract")) jobType = "Contract";
      else if (statuses.includes("internship")) jobType = "Internship";
      if (/intern/i.test(job.job_title || job.title || "")) jobType = "Internship";

      // Build location string
      let location = job.location || job.short_location || "";
      if (job.remote) {
        location = location ? `${location} (Remote)` : "Remote";
      }

      // Extract skills from technology_slugs
      const skills = job.technology_slugs?.length
        ? job.technology_slugs.map((s: string) => s.replace(/-/g, " "))
        : undefined;

      const id = await ctx.runMutation(internal.jobs.upsertJob, {
        externalId: String(job.id),
        source: "theirstack",
        title: job.job_title || job.title || "Untitled",
        company: job.company || "Unknown Company",
        location,
        description: job.description || job.job_description || "",
        salaryRange,
        jobType,
        postedAt: job.date_posted ? new Date(job.date_posted).getTime() : Date.now(),
        isActive: true,
        companyWebsite: job.company_object?.domain || job.company_domain,
        skills,
        applyUrl: job.final_url || job.url,
        sourceUrl: job.url,
      });

      ids.push(id);
    }

    return ids;
  },
});

export const getInsights = action({
  args: { jobId: v.id("jobs") },
  returns: v.null(),
  handler: async (ctx, args) => {
    // TODO: Phase 5 - Call OpenAI for company intelligence
    throw new Error("Not yet implemented - will be completed in Phase 5");
  },
});

export const getMatch = action({
  args: { jobId: v.id("jobs") },
  returns: v.null(),
  handler: async (ctx, args) => {
    // TODO: Phase 5 - Compute match score between user resume and job
    throw new Error("Not yet implemented - will be completed in Phase 5");
  },
});

export const getCompanyLogo = action({
  args: { company: v.string() },
  returns: v.object({ logoUrl: v.string() }),
  handler: async (ctx, args) => {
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

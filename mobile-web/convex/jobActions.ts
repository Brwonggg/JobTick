"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { assertMaxLength, validateExternalUrl } from "./lib/validators";
import { withCredits } from "./lib/gate";
import { BRIEFING, JOB_LINK } from "./lib/shapes";

// Rewrite LinkedIn authenticated URLs to public job view URLs
export function toPublicUrl(url: string): string {
  try {
    const u = new URL(url);
    if (u.hostname.includes("linkedin.com")) {
      // /jobs/collections/...?currentJobId=XXX or /jobs/search/...?currentJobId=XXX
      const jobId = u.searchParams.get("currentJobId");
      if (jobId && /^\d+$/.test(jobId)) {
        return `https://www.linkedin.com/jobs/view/${jobId}`;
      }
    }
  } catch { /* not a valid URL, return as-is */ }
  return url;
}

export const addFromUrl = action({
  args: { url: v.string() },
  handler: async (ctx, args) => {
    assertMaxLength(args.url, 2_000, "url");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    const userId: any = await ctx.runQuery(internal.usage.checkStorage, { table: "applications" });

    const fetchUrl = toPublicUrl(args.url);
    validateExternalUrl(fetchUrl);

    await withCredits(ctx, "job_link", async (meter) => {
    // Use Jina Reader to fetch and render the page as clean text (15s timeout)
    const controller = new AbortController();
    const fetchTimer = setTimeout(() => controller.abort(), 15_000);
    let response: Response;
    try {
      response = await fetch(`https://r.jina.ai/${fetchUrl}`, {
        headers: { "Accept": "text/plain" },
        signal: controller.signal,
      });
    } catch (e: any) {
      if (e.name === "AbortError") throw new Error("URL fetch timed out. Please try again.");
      throw e;
    } finally {
      clearTimeout(fetchTimer);
    }
    if (!response.ok) throw new Error(`Failed to fetch URL (${response.status})`);

    const text = (await response.text()).slice(0, 8_000);

    if (text.length < 50) throw new Error("Could not extract content from this URL");

    const parsed = await chatCompletionJSON<{
      title: string;
      company: string;
      location: string;
      workArrangement: string;
      salaryRange: string;
      jobType: string;
      skills: string[];
      brief: string;
    }>(
      [
        {
          role: "system",
          content: `Extract job details from this job posting text into JSON:
{
  "title": "the core role/position name ONLY. Strip out: job type (Part-time, Full-time, Contract, Internship), location info (city, country names like Singapore), work arrangement (Remote, Work From Home, WFH, Hybrid, On-site), and any parenthetical details. Example: 'Part-time Search Analyst Singapore (Work From Home)' → 'Search Analyst'",
  "company": "company name",
  "location": "The physical location as 'Country, City' (e.g. 'Singapore, Singapore', 'United States, San Francisco'). Use the country and city mentioned in the posting. Empty string if not determinable.",
  "workArrangement": "MUST be exactly one of: 'on-site' if the role requires physical presence (including islandwide), 'remote' if fully remote or work-from-home, or 'hybrid' if the role mixes remote and on-site. Determine this from the job description context, not just the title.",
  "salaryRange": "salary range if mentioned, using compact format with 'k' for thousands: e.g. '3.3k-5.5k/mo', '80k-120k/yr', '25-40/h'. Always use - between min and max, always include /h /mo or /yr suffix. Empty string if not mentioned",
  "jobType": "Full-time, Part-time, Contract, or Internship",
  "skills": ["skill1", "skill2"],
  "brief": "1-2 sentence summary of the role"
}
Return only valid JSON. If a field cannot be determined, use empty string or empty array.`,
        },
        { role: "user", content: text },
      ],
      { model: "gpt-4o-mini", temperature: 0, maxTokens: 1000, meter, shape: JOB_LINK }
    );

    // Post-process: clean title, company, and detect remote
    let cleanTitle = (parsed.title || "Untitled Position")
      .replace(/\b(part[- ]?time|full[- ]?time|contract|internship|remote|hybrid|on[- ]?site)\b/gi, '')
      .replace(/\b(work from home|wfh)\b/gi, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!cleanTitle) cleanTitle = "Untitled Position";

    let cleanCompany = (parsed.company || "Unknown Company")
      .replace(/^[\s.·•\-–—]+/, '')
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase());
    if (!cleanCompany) cleanCompany = "Unknown Company";

    // Determine location: prefer LLM workArrangement, fall back to text keywords
    const arrangement = (parsed.workArrangement || "").toLowerCase().trim();
    let cleanLocation: string;
    if (arrangement === "hybrid" || /\bhybrid\b/i.test(text)) {
      cleanLocation = "Hybrid";
    } else if (arrangement === "remote" || /\bremote\b|work from home|\bwfh\b/i.test(text)) {
      cleanLocation = "Remote";
    } else {
      // On-site: normalize to "Country, City" format
      cleanLocation = (parsed.location || "").replace(/\bislandwide\b/i, "").replace(/^[,\s]+|[,\s]+$/g, "").trim();
      if (cleanLocation && !cleanLocation.includes(",")) {
        cleanLocation = `${cleanLocation}, ${cleanLocation}`;
      }
    }

    // Use a stable key from the URL so re-pasting the same link deduplicates
    const urlKey = args.url.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 100);
    const jobId = await ctx.runMutation(internal.jobs.upsertJob, {
      externalId: `manual-${userId}-${urlKey}`,
      ownerId: userId,
      source: "manual",
      title: cleanTitle,
      company: cleanCompany,
      location: cleanLocation || undefined,
      description: text.slice(0, 5_000),
      salaryRange: parsed.salaryRange || undefined,
      jobType: /intern/i.test(parsed.title || "") ? "Internship" : (parsed.jobType || "Full-time"),
      skills: parsed.skills?.length ? parsed.skills : undefined,
      brief: parsed.brief || undefined,
      sourceUrl: args.url,
      postedAt: Date.now(),
      isActive: true,
    });

    await ctx.runMutation(api.applications.create, {
      jobId,
      status: "not_started",
    });
    });
  },
});

export const getInsights = action({
  args: { jobId: v.id("jobs") },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const job = await ctx.runQuery(api.jobs.get, { id: args.jobId });
    if (!job) throw new Error("Job not found");
    if (job.companyBriefing) return; // Already cached, so free

    const company = job.company.slice(0, 200);
    const title = job.title.slice(0, 200);

    await withCredits(ctx, "briefing", async (meter) => {

    // Gather context from company website (if available)
    let websiteContext = "";
    let hasLiveData = false;
    if (job.companyWebsite) {
      try {
        const wc = new AbortController();
        const wt = setTimeout(() => wc.abort(), 15_000);
        validateExternalUrl(job.companyWebsite);
        const res = await fetch(`https://r.jina.ai/${job.companyWebsite}`, {
          headers: { "Accept": "text/plain" },
          signal: wc.signal,
        });
        clearTimeout(wt);
        if (res.ok) {
          websiteContext = (await res.text()).slice(0, 8_000);
          hasLiveData = true;
        }
      } catch { /* ignore fetch/timeout errors */ }
    }

    // Search for recent news
    let newsContext = "";
    try {
      const searchQuery = `${company} engineering hiring product launch news 2025 2026`;
      const nc = new AbortController();
      const nt = setTimeout(() => nc.abort(), 15_000);
      const res = await fetch(`https://s.jina.ai/${encodeURIComponent(searchQuery)}`, {
        headers: { "Accept": "text/plain" },
        signal: nc.signal,
      });
      clearTimeout(nt);
      if (res.ok) {
        newsContext = (await res.text()).slice(0, 5_000);
        hasLiveData = true;
      }
    } catch { /* ignore search/timeout errors */ }

    const briefing = await chatCompletionJSON<{
      companyValues: string;
      teamPriorities: string;
      roleFit: string;
      recentNews: string;
    }>(
      [
        {
          role: "system",
          content: `You are a career research analyst. Generate a company intelligence briefing for a job candidate preparing for an interview. Return JSON with these 4 fields:

{
  "companyValues": "2-3 paragraphs about the company's core values, culture, and what they stand for. Be specific and cite real values if known.",
  "teamPriorities": "2-3 paragraphs about what this team/department likely focuses on, their key priorities, and what problems they're solving.",
  "roleFit": "2-3 paragraphs about how this specific role fits into the larger company picture — why this role matters, what impact it has, and how it connects to the company's goals.",
  "recentNews": "2-3 paragraphs about recent company news, developments, funding, product launches, or notable events. If no recent news is available from the search results, mention the most notable recent developments you know of."
}

Be factual, specific, and actionable. The candidate should walk away feeling informed and confident. Return valid JSON only.`,
        },
        {
          role: "user",
          content: `Company: ${company}
Role: ${title}
Location: ${(job.location || "Not specified").slice(0, 200)}
Job Description: ${(job.description || "").slice(0, 3_000)}
${websiteContext ? `\nCompany Website Content:\n${websiteContext}` : ""}
${newsContext ? `\nRecent News Search Results:\n${newsContext}` : ""}`,
        },
      ],
      { model: "gpt-4o-mini", temperature: 0.3, meter, shape: BRIEFING }
    );

    await ctx.runMutation(internal.jobs.saveBriefing, {
      jobId: args.jobId,
      companyBriefing: {
        companyValues: briefing.companyValues || "No information available.",
        teamPriorities: briefing.teamPriorities || "No information available.",
        roleFit: briefing.roleFit || "No information available.",
        recentNews: briefing.recentNews || "No information available.",
        generatedAt: Date.now(),
        dataFreshness: hasLiveData ? ("live" as const) : ("ai_knowledge_only" as const),
      },
    });
    });
  },
});

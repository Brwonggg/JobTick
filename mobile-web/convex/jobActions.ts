"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { assertMaxLength } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";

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
    await rateLimiter.limit(ctx, "aiCall", { key: identity.subject, throws: true });

    const fetchUrl = toPublicUrl(args.url);

    // Use Jina Reader to fetch and render the page as clean text
    const response = await fetch(`https://r.jina.ai/${fetchUrl}`, {
      headers: { "Accept": "text/plain" },
    });
    if (!response.ok) throw new Error(`Failed to fetch URL (${response.status})`);

    const text = (await response.text()).slice(0, 15_000);

    if (text.length < 50) throw new Error("Could not extract content from this URL");

    const parsed = await chatCompletionJSON<{
      title: string;
      company: string;
      location: string;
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
  "title": "clean role name only (no job type descriptors like Part-time, Full-time, Contract, Remote, Internship)",
  "company": "company name",
  "location": "city and state/country if on-site, or 'Remote' if the role is remote or work-from-home",
  "salaryRange": "salary range if mentioned, or empty string",
  "jobType": "Full-time, Part-time, Contract, or Internship",
  "skills": ["skill1", "skill2"],
  "brief": "1-2 sentence summary of the role"
}
Return only valid JSON. If a field cannot be determined, use empty string or empty array.`,
        },
        { role: "user", content: text },
      ],
      { model: "gpt-4o-mini", temperature: 0 }
    );

    const jobId = await ctx.runMutation(internal.jobs.upsertJob, {
      externalId: `manual-${Date.now()}`,
      source: "manual",
      title: parsed.title || "Untitled Position",
      company: parsed.company || "Unknown Company",
      location: parsed.location || undefined,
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
      appliedAt: Date.now(),
    });
  },
});

"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { assertMaxLength } from "./lib/validators";
import { enforceAISecurityGate } from "./lib/securityGate";
import {
  CURATED_RESOURCES,
  normalizeCompanyName,
} from "./lib/curatedResources";

export const generate = action({
  args: { companyName: v.string() },
  handler: async (ctx, args) => {
    assertMaxLength(args.companyName, 200, "companyName");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await enforceAISecurityGate(ctx, identity.subject);

    // SUBSCRIPTION: Per-company resources is premium only
    await ctx.runQuery(internal.subscriptions.enforcePremiumOnly, { clerkId: identity.subject });

    const companyKey = normalizeCompanyName(args.companyName);

    // Check curated list first (no AI cost)
    const curated = CURATED_RESOURCES[companyKey];
    if (curated) {
      await ctx.runMutation(internal.resources.upsertResource, {
        companyKey,
        companyName: curated.companyName,
        source: "curated",
        engineeringBlog: curated.engineeringBlog,
        githubOrg: curated.githubOrg,
        openSourceRepos: curated.openSourceRepos,
        whyItHelps: curated.whyItHelps,
      });
      return;
    }

    // AI fallback for unknown companies
    const result = await chatCompletionJSON<{
      engineeringBlog: { url: string; description: string } | null;
      githubOrg: { url: string; description: string } | null;
      openSourceRepos: { name: string; url: string; description: string }[];
      whyItHelps: string;
    }>(
      [
        {
          role: "system",
          content: `You are a career advisor. Given a company name, find any useful resources for a job applicant — engineering blog, company blog, career page, GitHub/open source presence, documentation, or any other helpful websites. Return JSON:
{
  "engineeringBlog": { "url": "...", "description": "..." } or null if unknown (can be any company blog, not just engineering),
  "githubOrg": { "url": "...", "description": "..." } or null if unknown,
  "openSourceRepos": [{ "name": "...", "url": "...", "description": "..." }] (as many notable ones as you can find, empty array if none known),
  "whyItHelps": "1-2 sentences on why these resources help a candidate preparing to apply or interview at this company"
}
Only include URLs you are confident exist. Return valid JSON only.`,
        },
        { role: "user", content: `Company: ${args.companyName}` },
      ],
      { model: "gpt-4o-mini", temperature: 0, costCtx: ctx }
    );

    await ctx.runMutation(internal.resources.upsertResource, {
      companyKey,
      companyName: args.companyName,
      source: "ai",
      engineeringBlog: result.engineeringBlog || undefined,
      githubOrg: result.githubOrg || undefined,
      openSourceRepos: result.openSourceRepos?.length
        ? result.openSourceRepos
        : undefined,
      whyItHelps: result.whyItHelps || undefined,
    });
  },
});

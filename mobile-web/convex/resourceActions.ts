"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { assertMaxLength } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";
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
    await rateLimiter.limit(ctx, "aiCall", {
      key: identity.subject,
      throws: true,
    });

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
          content: `You are a tech career advisor. Given a company name, find their engineering blog and open source presence. Return JSON:
{
  "engineeringBlog": { "url": "...", "description": "..." } or null if unknown,
  "githubOrg": { "url": "...", "description": "..." } or null if unknown,
  "openSourceRepos": [{ "name": "...", "url": "...", "description": "..." }] (up to 3, empty array if none known),
  "whyItHelps": "1-2 sentences on why reading their blog or contributing to their OSS helps get noticed by this company"
}
Only include URLs you are confident exist. Return valid JSON only.`,
        },
        { role: "user", content: `Company: ${args.companyName}` },
      ],
      { model: "gpt-4o-mini", temperature: 0 }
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

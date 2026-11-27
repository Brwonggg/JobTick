"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { enforceAISecurityGate } from "./lib/securityGate";

const ASSESS_SYSTEM_PROMPT = `You are an expert interview coach and recruiter. Assess a candidate's interview response and provide specific, actionable improvement suggestions.

You will receive:
- The interview question
- The candidate's draft response
- Industry context from web research (if available)
- The candidate's resume context (if available)

Return JSON with this exact structure:
{
  "overall_score": <number 1-10>,
  "word_count": <number>,
  "estimated_duration_seconds": <number>,
  "framework_detected": "STAR" | "CAR" | "SOAR" | "none",
  "criteria_scores": {
    "specificity": { "score": <1-10>, "feedback": "brief feedback" },
    "framework_compliance": { "score": <1-10>, "feedback": "brief feedback" },
    "relevance": { "score": <1-10>, "feedback": "brief feedback" },
    "impact": { "score": <1-10>, "feedback": "brief feedback" },
    "authenticity": { "score": <1-10>, "feedback": "brief feedback" },
    "conciseness": { "score": <1-10>, "feedback": "brief feedback" }
  },
  "red_flags": [
    "specific issue found in the response"
  ],
  "suggestions": [
    {
      "section": "label for what this fixes (e.g. 'Opening', 'Specificity', 'Result/Impact')",
      "original": "the problematic part from their response",
      "suggested": "the improved version",
      "explanation": "why this change improves the response",
      "impact": "Specificity" | "Framework" | "Impact" | "Conciseness"
    }
  ],
  "improved_full_response": "the complete improved response incorporating all suggestions"
}

ASSESSMENT RULES:
- Score each criterion honestly from 1-10 using this rubric:
  * 1-3 = Poor: vague, no specific examples, no structure, rambling or off-topic
  * 4-6 = Average: some structure but weak impact, generic examples, missing measurable results
  * 7-8 = Strong: clear STAR/framework structure, specific examples, measurable results, good conciseness
  * 9-10 = Exceptional: compelling narrative, specific metrics, clear takeaway, authentic voice, perfect length
- Ideal length is 150-225 words (60-90 seconds speaking time)
- Flag these common failures: too vague/generic, negativity about past employers, no measurable results, too long/rambling, only "I" without team context, not answering the actual question, no clear takeaway
- Generate 2-4 specific suggestions as original vs improved pairs
- The "original" field must be an EXACT quote from their response — copy the text character-for-character including any typos, grammatical errors, or awkward phrasing. Do NOT clean up or fix the original text.
- The "suggested" field must be a drop-in replacement
- The improved_full_response should be the full rewritten answer incorporating all suggestions
- If industry context is provided, tailor advice to that industry's norms
- Be encouraging but honest. Don't sugarcoat.
- Return only valid JSON.`;

export const assessResponse = action({
  args: {
    question: v.string(),
    response: v.string(),
    category: v.optional(v.string()),
    resumeId: v.optional(v.id("resumes")),
    jobId: v.optional(v.id("jobs")),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    await enforceAISecurityGate(ctx, identity.subject);

    // SUBSCRIPTION: Free users limited to 3 coach assessments/month
    await ctx.runMutation(internal.subscriptions.checkAndIncrementUsage, {
      clerkId: identity.subject,
      feature: "interview_coach",
    });

    try {
      // Gather optional resume context
      let resumeContext = "";
      if (args.resumeId) {
        const resume = await ctx.runQuery(api.resumes.get, { id: args.resumeId });
        if (resume?.parsedData) {
          resumeContext = `\n\nCandidate's Resume:\n${JSON.stringify(resume.parsedData, null, 2).slice(0, 3000)}`;
        }
      }

      // Gather optional job context
      let jobContext = "";
      if (args.jobId) {
        const job = await ctx.runQuery(api.jobs.get, { id: args.jobId });
        if (job) {
          jobContext = `\n\nTarget Job:\nTitle: ${job.title}\nCompany: ${job.company}\nDescription: ${(job.description || "").slice(0, 2000)}`;
        }
      }

      // Jina Search for industry best practices on this question
      // Extract question theme for better search results instead of using the full literal question
      let researchContext = "";
      try {
        const category = args.category || "behavioral";
        const questionTheme = args.question.slice(0, 40).replace(/['"]/g, "");
        const searchQuery = `${category} interview question "${questionTheme}" best STAR answer example`;
        const res = await fetch(`https://s.jina.ai/${encodeURIComponent(searchQuery)}`, {
          headers: { Accept: "text/plain" },
        });
        if (res.ok) {
          researchContext = `\n\nIndustry Research (best practice examples):\n${(await res.text()).slice(0, 4000)}`;
        }
      } catch {
        // Search is optional — assessment still works without it
      }

      const result = await chatCompletionJSON(
        [
          { role: "system", content: ASSESS_SYSTEM_PROMPT },
          {
            role: "user",
            content: `Question: ${args.question}\nCategory: ${args.category || "general"}\n\nCandidate's Response:\n${args.response}${resumeContext}${jobContext}${researchContext}`,
          },
        ],
        { model: "gpt-4o-mini", temperature: 0.4, costCtx: ctx }
      );

      return result;
    } catch (err) {
      // Give the credit back so a failed request does not use up the free quota
      await ctx.runMutation(internal.subscriptions.refundUsage, {
        clerkId: identity.subject,
        feature: "interview_coach",
      });
      throw err;
    }
  },
});

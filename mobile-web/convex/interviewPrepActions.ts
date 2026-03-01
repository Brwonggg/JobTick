"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { rateLimiter } from "./lib/rateLimits";

const SYSTEM_PROMPT = `You are an expert interview coach. Given a candidate's resume (and optionally a target job), generate personalized interview preparation material. Return JSON with this exact structure:

{
  "resume_red_flags": [
    {
      "flag": "description of the red flag",
      "severity": "low|medium|high",
      "suggested_response": "how to address this in an interview"
    }
  ],
  "personalized_questions": [
    {
      "category": "behavioral|situational|tough|technical_culture",
      "question": "the interview question",
      "why_they_ask": "why an interviewer asks this given YOUR background",
      "star_hint": "a brief STAR framework hint referencing their actual experience"
    }
  ],
  "questions_to_ask": [
    {
      "category": "general|role_specific|company_specific",
      "question": "question to ask the interviewer",
      "why_its_good": "why this question impresses interviewers"
    }
  ]
}

RULES:
- For resume_red_flags: analyze employment gaps (compare end/start dates between roles), career pivots, short tenures (<1 year), missing common skills for their field, unconventional education paths. Only include REAL red flags found in the resume. If there are none, return an empty array.
- Generate 8-12 personalized_questions total, spread across categories:
  * behavioral (3-4): Based on their actual experience/projects. Reference specific companies or projects from their resume.
  * situational (2-3): Based on the target job requirements or their career level.
  * tough (2-3): Address any red flags, weaknesses, salary expectations, "why should we hire you".
  * technical_culture (1-2): How they stay current, workflow preferences, based on their tech stack.
- The star_hint should reference SPECIFIC experiences from their resume that they could use to answer the question.
- Generate 6-8 questions_to_ask, mixing general, role_specific (based on job description if provided), and company_specific.
- If a target job is provided, heavily tailor questions toward that role and company.
- Return only valid JSON.`;

export const generate = action({
  args: {
    resumeId: v.id("resumes"),
    jobId: v.optional(v.id("jobs")),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await rateLimiter.limit(ctx, "aiCall", {
      key: identity.subject,
      throws: true,
    });

    // SUBSCRIPTION: Free users limited to 1 interview prep/month
    await ctx.runMutation(internal.subscriptions.checkAndIncrementUsage, {
      clerkId: identity.subject,
      feature: "interview_prep",
    });

    const resume = await ctx.runQuery(api.resumes.get, { id: args.resumeId });
    if (!resume?.parsedData) throw new Error("Resume has no parsed data. Please upload or create a resume first.");

    let jobContext = "";
    if (args.jobId) {
      const job = await ctx.runQuery(api.jobs.get, { id: args.jobId });
      if (job) {
        jobContext = `\n\nTarget Job:\nTitle: ${job.title}\nCompany: ${job.company}\nDescription: ${(job.description || "").slice(0, 3000)}\nSkills: ${job.skills?.join(", ") || "N/A"}`;
      }
    }

    const result = await chatCompletionJSON(
      [
        { role: "system", content: SYSTEM_PROMPT },
        {
          role: "user",
          content: `Resume:\n${JSON.stringify(resume.parsedData, null, 2)}${jobContext}`,
        },
      ],
      { model: "gpt-4o-mini", temperature: 0.4 }
    );

    return result;
  },
});

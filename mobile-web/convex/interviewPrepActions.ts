"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { enforceAISecurityGate } from "./lib/securityGate";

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
      "difficulty": "warm-up|moderate|challenging",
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
- Generate EXACTLY 10 personalized_questions total, spread across categories:
  * behavioral (3-4): Based on their actual experience/projects. Reference specific companies or projects from their resume.
  * situational (2-3): Based on the target job requirements or their career level.
  * tough (2-3): Address any red flags, weaknesses, salary expectations, "why should we hire you".
  * technical_culture (1-2): How they stay current, workflow preferences, based on their tech stack.
- Each question must include a "difficulty" field: "warm-up" | "moderate" | "challenging". Order questions from warm-up to challenging within each category.
- The star_hint should reference SPECIFIC experiences from their resume that they could use to answer the question.
- Calibrate question difficulty and style to the company's known interview culture. For example: FAANG/big tech = structured behavioral with strict STAR, startups = conversational culture-fit, consulting = case-based situational.
- Generate EXACTLY 6 questions_to_ask, mixing general, role_specific (based on job description if provided), and company_specific.
- NEVER generate generic low-effort questions like "What does a typical day look like?", "What technologies does the team use?", "How does this position contribute to the team?", or "What are the next steps in the hiring process?" — these signal the candidate hasn't done their research and isn't committed to the role.
- Instead, generate high-impact questions that demonstrate ambition and commitment, e.g. "If I were to start this role, what would success look like after the first year?", "What separates a good performer from a great one in this role?", "What's the biggest challenge the team is trying to solve right now?"
- If a target job is provided, heavily tailor questions toward that role and company.
- If industry research is provided below, use it to generate questions that reflect REAL interview patterns at this company.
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
    await enforceAISecurityGate(ctx, identity.subject);

    // SUBSCRIPTION: Free users limited to 1 interview prep/month
    await ctx.runMutation(internal.subscriptions.checkAndIncrementUsage, {
      clerkId: identity.subject,
      feature: "interview_prep",
    });

    try {
      const resume = await ctx.runQuery(api.resumes.get, { id: args.resumeId });
      if (!resume?.parsedData) throw new Error("Resume has no parsed data. Please upload or create a resume first.");

      let jobContext = "";
      let company = "";
      let title = "";
      if (args.jobId) {
        const job = await ctx.runQuery(api.jobs.get, { id: args.jobId });
        if (job) {
          company = job.company || "";
          title = job.title || "";
          jobContext = `\n\nTarget Job:\nTitle: ${job.title}\nCompany: ${job.company}\nDescription: ${(job.description || "").slice(0, 3000)}\nSkills: ${job.skills?.join(", ") || "N/A"}`;
        }
      }

      // Web research for real interview patterns at this company
      let researchContext = "";
      if (company) {
        try {
          const searchQuery = `${company} ${title || "software engineer"} interview questions experience glassdoor`;
          const res = await fetch(`https://s.jina.ai/${encodeURIComponent(searchQuery)}`, {
            headers: { Accept: "text/plain" },
          });
          if (res.ok) {
            researchContext = `\n\nIndustry Research (real interview patterns at this company):\n${(await res.text()).slice(0, 4000)}`;
          }
        } catch {
          // Search is optional
        }
      }

      const result = await chatCompletionJSON(
        [
          { role: "system", content: SYSTEM_PROMPT },
          {
            role: "user",
            content: `Resume:\n${JSON.stringify(resume.parsedData)}${jobContext}${researchContext}`,
          },
        ],
        { model: "gpt-4o-mini", temperature: 0.4, costCtx: ctx }
      );

      // Persist prep session for cross-device access
      await ctx.runMutation(internal.interviewPrepSessions.saveSession, {
        clerkId: identity.subject,
        resumeId: args.resumeId,
        jobId: args.jobId,
        prepData: result,
      });

      return result;
    } catch (err) {
      // Give the credit back so a failed request does not use up the free quota
      await ctx.runMutation(internal.subscriptions.refundUsage, {
        clerkId: identity.subject,
        feature: "interview_prep",
      });
      throw err;
    }
  },
});

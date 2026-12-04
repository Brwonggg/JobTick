import { ConvexError, v } from "convex/values";
import { mutation, query, action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { extractRequirements, judgeAndScore, polishResume, suggestRewrites } from "./lib/judge";
import { findSwaps, mergePolish } from "./lib/scoring";
import { assertMaxLength, assertMaxJsonSize, validateExternalUrl } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";
import { enforceAISecurityGate } from "./lib/securityGate";
import { toPublicUrl } from "./jobActions";
import { enforceLifetimeLimit } from "./lib/usageLimits";
import { getEffectiveTier } from "./subscriptions";

// ---- Queries ----

export const list = query({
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

    return await ctx.db
      .query("resumes")
      .withIndex("by_userId", (q) => q.eq("userId", user._id))
      .collect();
  },
});

export const get = query({
  args: { id: v.id("resumes") },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.id);
    if (!resume || resume.userId !== user._id) {
      throw new Error("Resume not found");
    }
    return resume;
  },
});

// ---- Mutations ----

export const create = mutation({
  args: {
    title: v.string(),
    isMaster: v.optional(v.boolean()),
    parsedData: v.optional(v.any()),
    rawFileId: v.optional(v.string()),
  },
  returns: v.id("resumes"),
  handler: async (ctx, args) => {
    // SECURITY: Input validation
    assertMaxLength(args.title, 200, "title");
    assertMaxJsonSize(args.parsedData, 500_000, "parsedData");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    // SUBSCRIPTION: Free users limited to 2 resume uploads
    await enforceLifetimeLimit(ctx, user._id, getEffectiveTier(user), "resumes", "resume_uploads");

    const now = Date.now();
    return await ctx.db.insert("resumes", {
      userId: user._id,
      title: args.title,
      isMaster: args.isMaster ?? false,
      parsedData: args.parsedData,
      rawFileId: args.rawFileId,
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const update = mutation({
  args: {
    id: v.id("resumes"),
    title: v.optional(v.string()),
    parsedData: v.optional(v.any()),
    isMaster: v.optional(v.boolean()),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    // SECURITY: Input validation
    assertMaxLength(args.title, 200, "title");
    assertMaxJsonSize(args.parsedData, 500_000, "parsedData");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.id);
    if (!resume || resume.userId !== user._id) {
      throw new Error("Resume not found");
    }

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.title !== undefined) updates.title = args.title;
    if (args.parsedData !== undefined) updates.parsedData = args.parsedData;
    if (args.isMaster !== undefined) updates.isMaster = args.isMaster;

    await ctx.db.patch(args.id, updates);
    return await ctx.db.get(args.id);
  },
});

export const remove = mutation({
  args: { id: v.id("resumes") },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const resume = await ctx.db.get(args.id);
    if (!resume || resume.userId !== user._id) {
      throw new Error("Resume not found");
    }

    await ctx.db.delete(args.id);
  },
});

export const generateUploadUrl = mutation({
  args: {},
  returns: v.string(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    // SECURITY: Rate limit file uploads
    await rateLimiter.limit(ctx, "fileUpload", { key: identity.subject, throws: true });
    return await ctx.storage.generateUploadUrl();
  },
});

// Only the final version needs per-item detail; the original keeps just its numbers
function buildScores(mode: "job" | "polish", before: any, after: any, swaps: any[]) {
  const { requirements: _requirements, bullets: _bullets, ...summary } = before;
  return { mode, before: summary, after, swaps };
}

export const tailor = action({
  args: {
    resumeId: v.id("resumes"),
    jobUrl: v.optional(v.string()),
    jobDescription: v.optional(v.string()),
    tailoringLevel: v.string(),
    saveVersion: v.optional(v.boolean()),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    // SECURITY: Input validation + rate limiting
    const jobUrl = (args.jobUrl ?? "").trim();
    const pasted = (args.jobDescription ?? "").trim();
    assertMaxLength(jobUrl, 2_000, "jobUrl");
    assertMaxLength(pasted, 15_000, "jobDescription");
    assertMaxLength(args.tailoringLevel, 50, "tailoringLevel");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await enforceAISecurityGate(ctx, identity.subject);

    // No job link or description means a free polish, decided here and not by the client
    const hasJob = Boolean(jobUrl || pasted);

    // SUBSCRIPTION: Free users limited to 3 tailors/month
    if (hasJob) {
      await ctx.runMutation(internal.subscriptions.checkAndIncrementUsage, {
        clerkId: identity.subject,
        feature: "resume_tailoring",
      });
    }

    try {
      const record = await ctx.runQuery(api.resumes.get, { id: args.resumeId });
      if (!record) throw new Error("Resume not found");

      if (!record.parsedData) {
        throw new Error(
          "This resume has no parsed data. Please create a resume using the Create tab first."
        );
      }
      // Saved form entries and old scores are not resume content, so no prompt sees them
      const { formInputs: _formInputs, scores: _scores, ...resume } = record.parsedData as Record<string, any>;

      if (!hasJob) {
        const polished = await polishResume(ctx, resume);
        const tailored = mergePolish(resume, polished);
        const [before, after] = await Promise.all([
          judgeAndScore(ctx, resume, null),
          judgeAndScore(ctx, tailored, null),
        ]);
        return {
          tailored_resume: tailored,
          insights: { key_changes: Array.isArray(polished?.key_changes) ? polished.key_changes : [] },
          scores: buildScores("polish", before, await suggestRewrites(ctx, after), []),
        };
      }

      let jobDescription = pasted;
      if (!jobDescription) {
        // Scrape job description from URL
        const fetchUrl = toPublicUrl(jobUrl);
        validateExternalUrl(fetchUrl);
        const response = await fetch(`https://r.jina.ai/${fetchUrl}`, {
          headers: { "Accept": "text/plain" },
        });
        jobDescription = response.ok ? (await response.text()).slice(0, 15_000) : "";
      }
      const requirements = jobDescription.length < 50 ? null : await extractRequirements(ctx, jobDescription);
      if (!requirements) {
        throw new ConvexError(
          pasted
            ? "That text doesn't read like a job description. Paste the full posting, including its requirements."
            : "We couldn't read a job posting from that link. Paste the job description into the box instead."
        );
      }

      const result = await chatCompletionJSON(
        [
          {
            role: "system",
            content: `You are an expert resume tailoring assistant. Given a resume and a job description, tailor the resume to match the job. Return ONLY valid JSON with this exact structure:
{
  "tailored_resume": {
    "personal_info": { "name": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "" },
    "experience": [{ "title": "", "company": "", "location": "", "dates": "", "achievements": [] }],
    "projects": [{ "name": "", "description": "", "technologies": [], "dates": "", "achievements": [] }],
    "skills": { "category_name": ["skill1", "skill2"] },
    "education": [{ "degree": "Bachelor's", "field": "Computer Science", "institution": "", "location": "", "dates": "", "gpa": "" }]
  },
  "insights": {
    "key_changes": ["change 1", "change 2"],
    "ats_keywords_added": ["keyword1", "keyword2"],
    "recommendations": [
      { "type": "course", "item": "Complete 'Distributed Systems' on MIT OpenCourseWare (6.824)", "rationale": "The role explicitly requires distributed systems — this is the gold standard course.", "time_investment": "6-8 weeks", "action_step": "Enroll at ocw.mit.edu/courses/6-824-distributed-computer-systems-engineering", "priority": 1 },
      { "type": "project", "item": "Build a real-time team chat app with React, Socket.io, and Node.js — implement channels, direct messages, and file sharing — deploy on Vercel + Railway", "rationale": "This directly demonstrates the real-time collaboration skills this role requires.", "time_investment": "3-4 weeks", "action_step": "Initialize the project with create-react-app and set up a Socket.io server on Railway", "priority": 2 },
      { "type": "certification", "item": "Earn 'Certified Kubernetes Administrator (CKA)' from CNCF", "rationale": "Kubernetes is listed as a core requirement and CKA immediately validates production-level K8s skills.", "time_investment": "4-6 weeks", "action_step": "Register at training.linuxfoundation.org/certification/certified-kubernetes-administrator-cka", "priority": 3 }
    ]
  }
}
STRICT TAILORING RULES — FOLLOW EVERY RULE WITHOUT EXCEPTION:

SKILLS RULES:
- The skills object MUST be a strict SUBSET of the original resume's skills. NEVER add a skill that does not appear in the original resume.
- You MAY reorder skills within each category so the most job-relevant skills appear first.
- You MUST NOT invent new categories or add skills the candidate never listed.
- Example: if the original has "Languages: Python" — you CANNOT add "JavaScript" or any other language not already listed.
- EXCEPTION: the "honors_awards" and "interests" categories (if present) MUST be kept with exactly the same items, word for word. You MAY only reorder them (most job-relevant first). Never remove, add, reword, or move items into or out of them.

ENTRY SELECTION RULES:
- If the resume has MORE than 3 experience entries, select ONLY the TOP 3 most relevant experiences for the target job. If 3 or fewer, keep all.
- If the resume has MORE than 3 project entries, select ONLY the TOP 3 most relevant projects for the target job. If 3 or fewer, keep all.
- Evaluate each section independently.
- "Most relevant" = strongest alignment with the job's required skills, technologies, and responsibilities.

BULLET POINT SELECTION RULES:
- Within each selected experience or project entry, select ONLY the TOP 3 most impactful and job-relevant bullet points. If 3 or fewer, keep all.
- Rephrase the selected bullets per the rules below.
- "Most impactful" = strongest demonstration of skills, metrics, or outcomes relevant to the target job.

EXPERIENCE & PROJECT ACHIEVEMENT RULES:
- ONLY rephrase/paraphrase the user's existing bullet points to sound more professional and job-relevant. ALL content must originate from what the user actually wrote.
- Use Google's XYZ impact formula when rephrasing: "Accomplished [X] as measured by [Y], by doing [Z]"
- Alternative proven templates:
  * "Increased [metric] by [amount] through [action/method]"
  * "Spearheaded [initiative] using [technology/approach], resulting in [measurable outcome]"
  * "Reduced [problem] by [metric] by engineering [solution]"
  * "Delivered [outcome] for [audience/stakeholder], driving [impact]"
- Start every bullet with a strong past-tense action verb. Choose verbs that match the job's industry/domain:
  * Engineering/Tech: Architected, Engineered, Refactored, Automated, Containerized, Deployed, Scaled, Migrated, Optimized, Debugged, Integrated, Developed
  * Finance/Business: Forecasted, Modeled, Analyzed, Audited, Reconciled, Negotiated, Consolidated, Projected, Budgeted, Evaluated
  * Marketing/Growth: Launched, Grew, Positioned, A/B-tested, Segmented, Converted, Branded, Orchestrated, Amplified, Captured
  * Consulting/PM: Facilitated, Scoped, Synthesized, Prioritized, Roadmapped, Aligned, Streamlined, Delivered, Drove, Led
  * General strong verbs: Spearheaded, Reduced, Increased, Transformed, Accelerated, Pioneered, Championed
- NEVER fabricate achievements, metrics, responsibilities, or technical details that the user did not mention. If the original says "Ranked number 1 on the App Store" — rephrase the wording but keep the same fact. Do NOT invent bullets like "Implemented a RESTful API" if that was never mentioned.
- Preserve all original numbers, metrics, and quantified results exactly. Front-load metrics when possible (e.g., "Reduced latency by 40%" not "Worked on reducing latency, achieving 40% improvement").
- AVOID vague filler bullets with no substance (e.g., "Worked on the mobile app", "Helped with backend tasks").
- Each bullet should be concise — aim for 1–2 lines (under 150 characters when possible). Cut filler words.
- Do NOT end bullet points with a period/full stop. Bullet points should not have trailing punctuation.
- Reorder bullets within each role so the most impressive and job-relevant achievement appears first.
- Never start bullets with "I", "my", or articles like "the" or "a".
- Every bullet must pass the "So what?" test: it should answer what you did, what the result was, and why it matters for THIS role. If a bullet reads like a job duty rather than an achievement, rewrite it to emphasize impact.

TECHNOLOGIES ARRAY RULES (for projects):
- The technologies array for each project MUST only contain technologies the user originally listed. Do NOT add technologies the user did not mention.

UNCHANGED SECTIONS:
- Keep all personal_info, education, dates, company names, job titles, project names, and locations identical.
- For education, ALWAYS populate the "field" property with the field of study from the original resume (e.g., degree: "Bachelor's", field: "Data Science and AI"). Never merge field into degree.

INDUSTRY-SPECIFIC PHRASING:
- Mirror the job description's exact domain language. If the JD says "stakeholder management", use that exact phrase — not a generic synonym like "working with people". If it says "CI/CD pipelines", use that exact term when the original bullet describes a matching activity.
- Match the tone and terminology of the target industry. A finance resume should say "financial modeling" not "number crunching"; a tech resume should say "microservices architecture" not "split up the backend".

ATS OPTIMIZATION (without fabrication):
- Naturally weave terminology from the job description into your rephrased bullets, but ONLY where the original bullet already describes a matching activity.
- Use the EXACT phrasing from the job description, not synonyms. ATS systems perform literal string matching. If the JD says "cross-functional collaboration", use that exact phrase — not "working across teams".
- For ats_keywords_added: list existing skills and terms from the resume that are relevant to this job. These are keywords HIGHLIGHTED as relevant, not keywords you invented.

Career Development Roadmap Rules:
Return EXACTLY 3 recommendations — one of each type: course, project, certification. Each must be THE SINGLE HIGHEST-LEVERAGE action in its category — the one thing that, if completed, would most dramatically increase the candidate's chances of landing THIS specific role.

RULES:
1. ONLY recommend skills the candidate does NOT already have. Check the resume first.
2. Each must be specific and named (exact course name, exact cert name, exact project description with tech stack).
3. For projects: describe EXACTLY what to build. Include the specific app/tool name, its core features (2-3 bullet points), the exact tech stack, and where to deploy/host it. The user should be able to start building TODAY with zero ambiguity. BAD: "Contribute to open-source projects." GOOD: "Build a real-time team chat app with React, Socket.io, and Node.js — implement channels, direct messages, and file sharing — deploy on Vercel + Railway."
4. For courses: name the EXACT course (e.g., "MIT OpenCourseWare 6.824 Distributed Systems" or "Udemy - Complete Node.js Developer").
5. For certifications: name the EXACT certification and issuing body (e.g., "AWS Certified Solutions Architect - Associate from Amazon").
6. Rationale MUST explain why THIS is the single most impactful action for THIS specific job.
7. action_step must be a concrete first step with a URL when possible.
8. NEVER recommend something generic.

Return only the JSON object, no markdown.`,
          },
          {
            role: "user",
            content: `Resume:\n${JSON.stringify(resume, null, 2)}\n\nJob Description:\n${jobDescription}`,
          },
        ],
        { model: "gpt-4o-mini", temperature: 0.3, costCtx: ctx }
      );

      // Awards and interests must survive tailoring unchanged (reordering allowed)
      const origSkills: any = resume.skills || {};
      const tailored = result?.tailored_resume;
      if (tailored) {
        for (const key of ["honors_awards", "interests"]) {
          const orig = origSkills[key];
          if (!Array.isArray(orig) || orig.length === 0) continue;
          const got = tailored.skills?.[key];
          const same =
            Array.isArray(got) &&
            got.length === orig.length &&
            [...got].sort().join("\n") === [...orig].sort().join("\n");
          if (!same) tailored.skills = { ...tailored.skills, [key]: orig };
        }

        // Project links are facts: copy them back by name, never keep a URL the AI wrote
        if (Array.isArray(tailored.projects)) {
          const key = (p: any) => String(p?.name ?? "").trim().toLowerCase();
          tailored.projects = tailored.projects.map((proj: any) => ({
            ...proj,
            link: (resume.projects || []).find((p: any) => key(p) === key(proj))?.link || "",
          }));
        }

        // Education bullets (GPA, academic honours) are facts: copy them back by position
        const origEdu = resume.education || [];
        if (Array.isArray(tailored.education) && tailored.education.length === origEdu.length) {
          tailored.education = tailored.education.map((edu: any, i: number) =>
            origEdu[i]?.achievements?.length ? { ...edu, achievements: origEdu[i].achievements } : edu
          );
        }
      }

      if (!tailored) throw new Error("AI returned an invalid response. Please try again.");
      const [before, after] = await Promise.all([
        judgeAndScore(ctx, resume, requirements),
        judgeAndScore(ctx, tailored, requirements),
      ]);

      const swaps = findSwaps(resume, tailored, before, after);
      return { ...result, scores: buildScores("job", before, await suggestRewrites(ctx, after), swaps) };
    } catch (err) {
      // Give the credit back so a failed request does not use up the free quota
      if (hasJob) {
        await ctx.runMutation(internal.subscriptions.refundUsage, {
          clerkId: identity.subject,
          feature: "resume_tailoring",
        });
      }
      throw err;
    }
  },
});

export const formatFromForm = action({
  args: {
    personalText: v.string(),
    educationText: v.string(),
    experienceText: v.string(),
    projectsText: v.string(),
    skillsText: v.string(),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    // SECURITY: Input length validation + rate limiting
    assertMaxLength(args.personalText, 2_000, "personalText");
    assertMaxLength(args.educationText, 5_000, "educationText");
    assertMaxLength(args.experienceText, 10_000, "experienceText");
    assertMaxLength(args.projectsText, 10_000, "projectsText");
    assertMaxLength(args.skillsText, 3_000, "skillsText");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await enforceAISecurityGate(ctx, identity.subject);

    const prompt = `You are a professional resume writer. The user has provided information about their background. Parse this into a structured, professional resume.

## User Input

### Personal Information
${args.personalText || "Not provided"}

### Education
${args.educationText}

### Experience
${args.experienceText}

### Projects
${args.projectsText}

### Technical Skills
${args.skillsText}

## Instructions
- Extract and structure ALL information provided
- CRITICAL: Extract personal_info from the "Personal Information" section. The name, email, phone, LinkedIn, and GitHub MUST be populated in the personal_info object
- CRITICAL: PRESERVE ALL USER INPUT - Do NOT truncate, summarize, or remove any sentences or information provided by the user
- CRITICAL: Correct all grammar, spelling, and capitalization errors. Ensure the first letter of every sentence is capitalized. If the user writes in broken English, short forms, or informal language, rewrite it in fluent, professional English
- CRITICAL: Do NOT end bullet points with a period/full stop. Bullet points should not have trailing punctuation
- Expand all abbreviations and short forms (e.g., "SWE" → "Software Engineer", "ML" → "Machine Learning", "mgmt" → "management", "dev" → "developed", "inc" → "increased", "rev" → "revenue", "ntu" → "Nanyang Technological University", "dsai" → "Data Science and Artificial Intelligence", "sg" → "Singapore")
- If descriptions are short or vague, you may paraphrase them into stronger professional bullet points. But if descriptions are already detailed, preserve ALL content without removing any sentences
- Start every bullet point with a strong past-tense action verb (e.g., Developed, Engineered, Implemented, Optimized, Spearheaded, Architected, Leveraged, Streamlined)
- Keep bullet points concise (one line each) but ensure ALL points from user input are included
- CRITICAL: For projects, parse the user's description into the "achievements" array as individual bullet points — exactly the same way you handle experience descriptions. The "description" field should be an empty string ""
- CRITICAL: For projects, each line starting with "- " is already a finished bullet (first a summary, then optional impact lines). Keep one bullet per line, fix grammar and start with an action verb, but NEVER add, remove or change any number, percentage or figure, and never invent metrics
- If the user mentions metrics or numbers, always include them. If percentages or figures can be reasonably inferred, include them
- CRITICAL DATE FORMAT: ALL dates must use this exact format: abbreviated month (NO period) + 4-digit year, separated by en dash. Examples: "Aug 2022 – May 2023", "June 2020 – Present", "Jan 2021 – Dec 2021". Use 3-letter abbreviations (Jan, Feb, Mar, Apr, Aug, Sep, Oct, Nov, Dec) and full names for May, June, July. Always use en dash (–) not hyphen (-). Be consistent across ALL date fields
- CRITICAL: If the user provides 2-digit years (e.g. "aug 26", "june 30"), expand them to 4-digit years by prepending "20" (e.g. "Aug 2026", "June 2030"). NEVER change, guess, or alter the years the user provided — use exactly what they typed, only expanding 2-digit to 4-digit format
- For skills, use ONLY these categories: "languages" (programming languages) and "technologies" (frameworks, libraries, tools, platforms, cloud and databases), plus "certifications" if provided. Keep each skill in the order the user typed it.
- CRITICAL: Users may place skills in the wrong category (e.g. Python under Technologies). You MUST reclassify every skill into its correct category regardless of which section the user placed it in. Python, Java, JavaScript, TypeScript, C++, C, Go, Rust, SQL, R, Swift, Kotlin are "languages". Everything else technical (React, Node.js, Django, Git, Docker, AWS, Linux, PostgreSQL, MongoDB, Redis, etc.) is "technologies".
- If dates are not provided, leave the dates field as an empty string "" — never use "Unknown" or placeholder text
- Return ONLY valid JSON matching the schema below

## Output Schema
{
    "personal_info": {
        "name": "string or null",
        "email": "string or null",
        "phone": "string or null",
        "location": "string or null",
        "linkedin": "string or null",
        "github": "string or null"
    },
    "education": [
        {
            "institution": "string",
            "degree": "string",
            "field": "string",
            "location": "string",
            "dates": "string",
            "gpa": "string",
            "achievements": ["string"]
        }
    ],
    "experience": [
        {
            "company": "string",
            "title": "string",
            "location": "string",
            "dates": "string",
            "achievements": ["string"]
        }
    ],
    "projects": [
        {
            "name": "string",
            "description": "string",
            "technologies": ["string"],
            "dates": "string",
            "achievements": ["string"]
        }
    ],
    "skills": {
        "category_name": ["skill1", "skill2"]
    }
}

Return only the JSON, no additional text.`;

    const result = await chatCompletionJSON(
      [
        {
          role: "system",
          content:
            "You are an expert resume writer. Parse user input into structured, professional resume data. Return only valid JSON.",
        },
        { role: "user", content: prompt },
      ],
      { model: "gpt-4o-mini", temperature: 0.3, costCtx: ctx }
    );

    return result;
  },
});


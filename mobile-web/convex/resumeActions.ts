"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { assertMaxLength } from "./lib/validators";
import { rateLimiter } from "./lib/rateLimits";

export const uploadAndParse = action({
  args: {
    storageId: v.string(),
    title: v.optional(v.string()),
    isMaster: v.optional(v.boolean()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    // SECURITY: Input validation + rate limiting
    assertMaxLength(args.title, 200, "title");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await rateLimiter.limit(ctx, "aiCall", { key: identity.subject, throws: true });

    // SUBSCRIPTION: AI PDF parsing is premium only
    await ctx.runQuery(internal.subscriptions.enforcePremiumOnly, { clerkId: identity.subject });

    // Fetch the uploaded file from Convex storage
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fileUrl = await ctx.storage.getUrl(args.storageId as any);
    if (!fileUrl) throw new Error("File not found in storage");

    const fileResponse = await fetch(fileUrl);
    const fileBuffer = await fileResponse.arrayBuffer();

    // Extract text from PDF using pdf-parse
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require("pdf-parse/lib/pdf-parse") as (buf: Buffer) => Promise<{ text: string }>;
    let resumeText = "";
    try {
      const pdfData = await pdfParse(Buffer.from(fileBuffer));
      resumeText = pdfData.text;
    } catch {
      throw new Error("Could not read this PDF. Please use the Create tab to enter your resume manually.");
    }

    if (!resumeText.trim()) {
      throw new Error("No text found in this PDF. Please use the Create tab instead.");
    }

    // Parse resume text into structured JSON using OpenAI
    const parsedData = await chatCompletionJSON(
      [
        {
          role: "system",
          content: `Parse this resume text into this exact JSON structure. Extract ALL entries accurately:
{
  "personal_info": { "name": "", "email": "", "phone": "", "location": "", "linkedin": "", "github": "" },
  "education": [{ "degree": "", "institution": "", "location": "", "dates": "", "gpa": "", "achievements": [] }],
  "experience": [{ "title": "", "company": "", "location": "", "dates": "", "achievements": [] }],
  "projects": [{ "name": "", "technologies": [], "dates": "", "achievements": [] }],
  "skills": { "Languages": [], "Frameworks": [], "Tools": [] }
}
Return only valid JSON. achievements should be arrays of strings.`,
        },
        { role: "user", content: resumeText },
      ],
      { model: "gpt-4o-mini", temperature: 0 }
    );

    // Save resume with parsed data
    await ctx.runMutation(api.resumes.create, {
      title: args.title || "Uploaded Resume",
      isMaster: args.isMaster ?? false,
      parsedData,
      rawFileId: args.storageId,
    });

    return null;
  },
});

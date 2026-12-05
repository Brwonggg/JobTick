"use node";

import { ConvexError, v } from "convex/values";
import { action } from "./_generated/server";
import { api, internal } from "./_generated/api";
import { chatCompletionJSON } from "./lib/openai";
import { assertMaxLength } from "./lib/validators";
import { withCredits } from "./lib/gate";
import { RESUME } from "./lib/shapes";

const MAX_PDF_BYTES = 5 * 1024 * 1024;
const MAX_PDF_TEXT = 20_000;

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
    await ctx.runQuery(internal.usage.checkStorage, { table: "resumes" });

    return await withCredits(ctx, "pdf_parse", async (meter) => {
    // Fetch the uploaded file from Convex storage
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const fileUrl = await ctx.storage.getUrl(args.storageId as any);
    if (!fileUrl) throw new Error("File not found in storage");

    const fileResponse = await fetch(fileUrl);
    const fileBuffer = await fileResponse.arrayBuffer();
    if (fileBuffer.byteLength > MAX_PDF_BYTES) throw new ConvexError("That PDF is larger than 5 MB. Please upload a smaller file.");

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

    if (resumeText.length > MAX_PDF_TEXT) throw new ConvexError("That PDF has too much text for a resume. Please upload a shorter one.");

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
      { model: "gpt-4o-mini", temperature: 0, maxTokens: 8_000, meter, shape: RESUME }
    );

    // Save resume with parsed data
    await ctx.runMutation(api.resumes.create, {
      title: args.title || "Uploaded Resume",
      isMaster: args.isMaster ?? false,
      parsedData,
      rawFileId: args.storageId,
    });

    return null;
    });
  },
});

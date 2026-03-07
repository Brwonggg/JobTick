"use node";

import { v } from "convex/values";
import { action } from "./_generated/server";
import { chatCompletion } from "./lib/openai";
import { assertMaxLength } from "./lib/validators";
import { enforceAISecurityGate } from "./lib/securityGate";

export const polishEmail = action({
  args: { emailText: v.string() },
  returns: v.object({ polished_text: v.string() }),
  handler: async (ctx, args) => {
    assertMaxLength(args.emailText, 10_000, "emailText");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    await enforceAISecurityGate(ctx, identity.subject);

    const polished = await chatCompletion(
      [
        {
          role: "system",
          content:
            "You are a copy-editor for job application emails. " +
            "Lightly adjust grammar, verb tense, and phrasing so the email reads naturally and coherently. " +
            "If any field was filled in with a dismissive placeholder like 'nil', 'n/a', 'none', 'N/A', 'x', 'na', '-', or similar, " +
            "remove or rephrase the sentence so the email still makes sense without that detail. " +
            "Do NOT change the overall meaning, structure, or tone beyond what is needed. " +
            "Return ONLY the polished email text, nothing else.",
        },
        { role: "user", content: args.emailText },
      ],
      { model: "gpt-4o-mini", temperature: 0.3, costCtx: ctx }
    );

    return { polished_text: polished.trim() };
  },
});

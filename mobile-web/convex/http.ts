import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { Webhook } from "svix";

const http = httpRouter();

// Clerk webhook — syncs user creation/updates to Convex
// SECURITY: Verifies Svix webhook signature to prevent unauthorized access
http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    // Verify webhook signature
    const webhookSecret = process.env.CLERK_WEBHOOK_SECRET;
    if (!webhookSecret) {
      return new Response("Unauthorized", { status: 401 });
    }

    const svixId = request.headers.get("svix-id");
    const svixTimestamp = request.headers.get("svix-timestamp");
    const svixSignature = request.headers.get("svix-signature");

    if (!svixId || !svixTimestamp || !svixSignature) {
      return new Response("Missing webhook signature headers", { status: 400 });
    }

    const body = await request.text();

    let payload: { type: string; data: Record<string, unknown> };
    try {
      const wh = new Webhook(webhookSecret);
      payload = wh.verify(body, {
        "svix-id": svixId,
        "svix-timestamp": svixTimestamp,
        "svix-signature": svixSignature,
      }) as typeof payload;
    } catch {
      return new Response("Invalid webhook signature", { status: 401 });
    }

    // Process verified payload
    const { type, data } = payload;

    if (type === "user.created" || type === "user.updated") {
      const clerkId = data.id as string;
      const emailAddresses = data.email_addresses as
        | Array<{ id: string; email_address: string; verification?: { status?: string } | null }>
        | undefined;
      // SECURITY: only a verified primary email may be used to match accounts
      const primary = emailAddresses?.find((e) => e.id === data.primary_email_address_id);
      const email = primary?.verification?.status === "verified" ? primary.email_address : "";

      await ctx.runMutation(internal.users.getOrCreateUserInternal, { clerkId, email });
    }

    return new Response(null, { status: 200 });
  }),
});

export default http;

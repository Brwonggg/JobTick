import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { Webhook } from "svix";
import { polar } from "./polar";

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
      const emailAddresses = data.email_addresses as Array<{ email_address: string }> | undefined;
      const email = emailAddresses?.[0]?.email_address ?? "";

      await ctx.runMutation(internal.users.getOrCreateUserInternal, { clerkId, email });
    }

    return new Response(null, { status: 200 });
  }),
});

// Polar webhooks — handles subscription and product events
// Only register if Polar is configured (requires POLAR_ORGANIZATION_TOKEN env var)
if (polar) {
  // Shared handler: map Polar subscription status to tier and update user
  const syncSubscriptionTier = async (ctx: any, event: any) => {
    const email = event.data.customer?.email;
    if (!email) return;

    const status = event.data.status;
    const tier = (status === "active" || status === "trialing") ? "premium" : "free";
    await ctx.runMutation(internal.users.updateSubscriptionTier, {
      email,
      subscriptionTier: tier,
    });
  };

  polar.registerRoutes(http, {
    path: "/polar/events",
    events: {
      "subscription.created": syncSubscriptionTier,
      "subscription.updated": syncSubscriptionTier,
      "subscription.active": syncSubscriptionTier,
      "subscription.canceled": syncSubscriptionTier,
      "subscription.revoked": syncSubscriptionTier,
    },
  });
}

export default http;

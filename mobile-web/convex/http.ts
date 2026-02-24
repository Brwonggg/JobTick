import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { api } from "./_generated/api";

const http = httpRouter();

// Clerk webhook — syncs user creation/updates to Convex
http.route({
  path: "/clerk-webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const payload = await request.json();
    const { type, data } = payload;

    if (type === "user.created" || type === "user.updated") {
      const clerkId = data.id as string;
      const email =
        (data.email_addresses?.[0]?.email_address as string) ?? "";

      await ctx.runMutation(api.users.getOrCreateUser, {
        email,
      });
    }

    return new Response(null, { status: 200 });
  }),
});

export default http;

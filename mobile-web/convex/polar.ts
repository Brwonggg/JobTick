import { query, action } from "./_generated/server";

// Polar integration is disabled until POLAR_ORGANIZATION_TOKEN is configured
// in the Convex dashboard. The @convex-dev/polar SDK crashes at module load
// time without it, so we export stub functions instead.

export const polar = null;

export const getConfiguredProducts = query({
  args: {},
  handler: async () => null,
});

export const generateCheckoutLink = action({
  args: {},
  handler: async () => ({ url: null }),
});

export const generateCustomerPortalUrl = action({
  args: {},
  handler: async (ctx) => {
    const token = process.env.POLAR_ACCESS_TOKEN;
    if (!token) {
      console.error("POLAR_ACCESS_TOKEN not configured in Convex environment");
      return { url: null };
    }

    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email) return { url: null };

    const headers = {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };

    // Find the Polar customer by email
    const listRes = await fetch(
      `https://api.polar.sh/v1/customers/?email=${encodeURIComponent(identity.email)}`,
      { headers }
    );
    if (!listRes.ok) {
      console.error("Polar customer lookup failed:", listRes.status);
      return { url: null };
    }
    const listData = await listRes.json();
    const customerId = listData.items?.[0]?.id;
    if (!customerId) {
      console.error("No Polar customer found for email:", identity.email);
      return { url: null };
    }

    // Create a customer portal session
    const sessionRes = await fetch("https://api.polar.sh/v1/customer-sessions", {
      method: "POST",
      headers,
      body: JSON.stringify({ customer_id: customerId }),
    });
    if (!sessionRes.ok) {
      console.error("Polar session creation failed:", sessionRes.status);
      return { url: null };
    }
    const session = await sessionRes.json();
    return { url: session.customer_portal_url ?? null };
  },
});

export const changeCurrentSubscription = action({
  args: {},
  handler: async () => null,
});

export const cancelCurrentSubscription = action({
  args: {},
  handler: async () => null,
});

export const listAllProducts = query({
  args: {},
  handler: async () => [],
});

export const listAllSubscriptions = query({
  args: {},
  handler: async () => [],
});

import { Polar } from "@convex-dev/polar";
import { customersList } from "@polar-sh/sdk/funcs/customersList.js";
import { customerSessionsCreate } from "@polar-sh/sdk/funcs/customerSessionsCreate.js";
import { action } from "./_generated/server";
import { components } from "./_generated/api";

// Requires these Convex environment variables:
//   POLAR_ORGANIZATION_TOKEN  — Polar org access token
//   POLAR_WEBHOOK_SECRET      — Polar webhook signing secret
//   POLAR_PRODUCT_PREMIUM_MONTHLY — Polar product ID for premium monthly plan
//   POLAR_PRODUCT_PREMIUM_QUARTERLY  — Polar product ID for premium quarterly plan
//   POLAR_SERVER (optional)   — "sandbox" or "production" (defaults to "sandbox")

export const polar = new Polar(components.polar, {
  server: (process.env.POLAR_SERVER as "sandbox" | "production") ?? "sandbox",
  products: {
    premiumMonthly: process.env.POLAR_PRODUCT_PREMIUM_MONTHLY ?? "",
    premiumQuarterly: process.env.POLAR_PRODUCT_PREMIUM_QUARTERLY ?? "",
  },
  getUserInfo: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");
    return {
      userId: identity.subject,
      email: identity.email ?? "",
    };
  },
});

const polarApi = polar.api();

export const getConfiguredProducts = polarApi.getConfiguredProducts;
export const generateCheckoutLink = polarApi.generateCheckoutLink;
// Custom portal URL action per Polar docs — looks up customer by email directly
export const generateCustomerPortalUrl = action({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity?.email) throw new Error("Not authenticated");

    const customers = await customersList(polar.polar, {
      email: identity.email,
      limit: 1,
    });
    if (!customers.ok) throw new Error("Failed to look up customer");

    const customerId = customers.value.result.items[0]?.id;
    if (!customerId) throw new Error("No Polar customer found for this email");

    const session = await customerSessionsCreate(polar.polar, { customerId });
    if (!session.ok) throw new Error("Failed to create portal session");

    return { url: session.value.customerPortalUrl };
  },
});
export const changeCurrentSubscription = polarApi.changeCurrentSubscription;
export const cancelCurrentSubscription = polarApi.cancelCurrentSubscription;
export const listAllProducts = polarApi.listAllProducts;
export const listAllSubscriptions = polarApi.listAllSubscriptions;

// One-time sync: run `npx convex run polar:syncProducts` to populate product DB
export const syncProducts = action({
  args: {},
  handler: async (ctx) => {
    await polar.syncProducts(ctx);
  },
});

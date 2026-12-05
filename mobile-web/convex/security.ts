import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { isAdmin } from "./lib/identity";
import { DAILY_BUDGET_USD, MONTHLY_BUDGET_USD, dayStart, monthStart } from "./lib/credits";

// --- Admin Mutations ---

export const adminUpdateSettings = mutation({
  args: {
    killswitch: v.optional(v.boolean()),
    killswitchReason: v.optional(v.string()),
    monthlyBudgetCap: v.optional(v.number()),
    dailyBudgetCap: v.optional(v.number()),
    resetMonthlySpend: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    if (!isAdmin(identity)) throw new Error("Unauthorized: admin only");

    const doc = await ctx.db.query("systemSettings").first();
    const patch: Record<string, any> = {};

    if (args.killswitch !== undefined) patch.killswitch = args.killswitch;
    if (args.killswitchReason !== undefined) patch.killswitchReason = args.killswitchReason;
    if (args.monthlyBudgetCap !== undefined) patch.monthlyBudgetCap = args.monthlyBudgetCap;
    if (args.dailyBudgetCap !== undefined) patch.dailyBudgetCap = args.dailyBudgetCap;
    if (args.resetMonthlySpend) {
      patch.currentMonthSpend = 0;
      patch.currentMonthStart = monthStart(Date.now());
    }

    if (!doc) {
      await ctx.db.insert("systemSettings", {
        killswitch: args.killswitch ?? false,
        killswitchReason: args.killswitchReason,
        monthlyBudgetCap: args.monthlyBudgetCap ?? MONTHLY_BUDGET_USD,
        dailyBudgetCap: args.dailyBudgetCap,
        currentMonthSpend: 0,
        currentMonthStart: monthStart(Date.now()),
      });
    } else {
      if (Object.keys(patch).length > 0) {
        await ctx.db.patch(doc._id, patch);
      }
    }
  },
});

export const adminUnbanUser = mutation({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    if (!isAdmin(identity)) throw new Error("Unauthorized: admin only");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q: any) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) throw new Error("User not found");

    await ctx.db.patch(user._id, { bannedAt: undefined, rateLimitViolations: 0, violationsSince: undefined });
  },
});

// --- Admin Queries ---

export const adminGetSpendStatus = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    if (!isAdmin(identity)) throw new Error("Unauthorized: admin only");

    const doc = await ctx.db.query("systemSettings").first();
    const cap = doc?.monthlyBudgetCap ?? MONTHLY_BUDGET_USD;
    const spend = doc && doc.currentMonthStart >= monthStart(Date.now()) ? doc.currentMonthSpend : 0;
    return {
      currentDaySpend: doc?.currentDayStart === dayStart(Date.now()) ? (doc?.currentDaySpend ?? 0) : 0,
      dailyBudgetCap: doc?.dailyBudgetCap ?? DAILY_BUDGET_USD,
      currentMonthSpend: spend,
      monthlyBudgetCap: cap,
      percentUsed: cap > 0 ? Math.round((spend / cap) * 100) : 0,
      killswitch: doc?.killswitch ?? false,
      killswitchReason: doc?.killswitchReason,
    };
  },
});

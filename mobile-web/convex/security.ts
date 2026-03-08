import { v } from "convex/values";
import { internalQuery, internalMutation, mutation, query } from "./_generated/server";

const AUTO_BAN_THRESHOLD = 10; // violations before auto-ban

// --- Internal Queries ---

export const checkBanStatus = internalQuery({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q: any) => q.eq("clerkId", args.clerkId))
      .unique();
    return { isBanned: !!(user?.bannedAt) };
  },
});

export const getSettings = internalQuery({
  args: {},
  handler: async (ctx) => {
    const doc = await ctx.db.query("systemSettings").first();
    if (!doc) {
      return {
        killswitch: false,
        killswitchReason: undefined,
        monthlyBudgetCap: 5,
        currentMonthSpend: 0,
        currentMonthStart: getCurrentMonthStart(),
      };
    }
    return doc;
  },
});

// --- Internal Mutations ---

export const recordViolation = internalMutation({
  args: { clerkId: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q: any) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) return;

    const violations = (user.rateLimitViolations ?? 0) + 1;
    const patch: Record<string, any> = { rateLimitViolations: violations };

    if (violations >= AUTO_BAN_THRESHOLD) {
      patch.bannedAt = Date.now();
    }

    await ctx.db.patch(user._id, patch);
  },
});

export const recordCost = internalMutation({
  args: { estimatedCost: v.number() },
  handler: async (ctx, args) => {
    const monthStart = getCurrentMonthStart();
    const doc = await ctx.db.query("systemSettings").first();

    if (!doc) {
      // Create the singleton with defaults
      await ctx.db.insert("systemSettings", {
        killswitch: false,
        monthlyBudgetCap: 5,
        currentMonthSpend: args.estimatedCost,
        currentMonthStart: monthStart,
      });
      return;
    }

    // Auto-reset if new month
    const spend = doc.currentMonthStart < monthStart
      ? args.estimatedCost
      : doc.currentMonthSpend + args.estimatedCost;

    const patch: Record<string, any> = {
      currentMonthSpend: spend,
      currentMonthStart: monthStart,
    };

    // Auto-trigger killswitch if over budget
    if (spend >= doc.monthlyBudgetCap) {
      patch.killswitch = true;
      patch.killswitchReason = `Monthly budget cap of $${doc.monthlyBudgetCap} exceeded (spent: $${spend.toFixed(4)})`;
    }

    await ctx.db.patch(doc._id, patch);
  },
});

// --- Admin Mutations ---

export const adminUpdateSettings = mutation({
  args: {
    killswitch: v.optional(v.boolean()),
    killswitchReason: v.optional(v.string()),
    monthlyBudgetCap: v.optional(v.number()),
    resetMonthlySpend: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    // Admin check via env var
    const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
    const userEmail = identity.email?.toLowerCase();
    if (!userEmail || !adminEmails.includes(userEmail)) {
      throw new Error("Unauthorized: admin only");
    }

    const doc = await ctx.db.query("systemSettings").first();
    const patch: Record<string, any> = {};

    if (args.killswitch !== undefined) patch.killswitch = args.killswitch;
    if (args.killswitchReason !== undefined) patch.killswitchReason = args.killswitchReason;
    if (args.monthlyBudgetCap !== undefined) patch.monthlyBudgetCap = args.monthlyBudgetCap;
    if (args.resetMonthlySpend) {
      patch.currentMonthSpend = 0;
      patch.currentMonthStart = getCurrentMonthStart();
    }

    if (!doc) {
      await ctx.db.insert("systemSettings", {
        killswitch: args.killswitch ?? false,
        killswitchReason: args.killswitchReason,
        monthlyBudgetCap: args.monthlyBudgetCap ?? 5,
        currentMonthSpend: 0,
        currentMonthStart: getCurrentMonthStart(),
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

    const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
    const userEmail = identity.email?.toLowerCase();
    if (!userEmail || !adminEmails.includes(userEmail)) {
      throw new Error("Unauthorized: admin only");
    }

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q: any) => q.eq("clerkId", args.clerkId))
      .unique();
    if (!user) throw new Error("User not found");

    await ctx.db.patch(user._id, { bannedAt: undefined, rateLimitViolations: 0 });
  },
});

// --- Admin Queries ---

export const adminGetSpendStatus = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const adminEmails = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim().toLowerCase());
    const userEmail = identity.email?.toLowerCase();
    if (!userEmail || !adminEmails.includes(userEmail)) {
      throw new Error("Unauthorized: admin only");
    }

    const doc = await ctx.db.query("systemSettings").first();
    const cap = doc?.monthlyBudgetCap ?? 5;
    const spend = doc?.currentMonthSpend ?? 0;
    return {
      currentMonthSpend: spend,
      monthlyBudgetCap: cap,
      percentUsed: cap > 0 ? Math.round((spend / cap) * 100) : 0,
      killswitch: doc?.killswitch ?? false,
      killswitchReason: doc?.killswitchReason,
    };
  },
});

// --- Helpers ---

function getCurrentMonthStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

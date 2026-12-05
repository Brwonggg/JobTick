import { v } from "convex/values";
import { internalMutation, internalQuery, query } from "./_generated/server";
import { rateLimiter } from "./lib/rateLimits";
import { isAdmin } from "./lib/identity";
import { enforceStorageLimit } from "./lib/limits";
import { DAILY_BUDGET_USD, DAILY_CREDITS, DAY, MONTHLY_BUDGET_USD, TOOLS, dayStart, monthStart, type Tool } from "./lib/credits";

const AUTO_BAN_THRESHOLD = 10; // rate limit violations within 24 hours

async function currentUser(ctx: any) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) throw new Error("Not authenticated");
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q: any) => q.eq("clerkId", identity.subject))
    .unique();
  if (!user) throw new Error("User not found");
  return { identity, user };
}

async function getSettings(ctx: any, now: number) {
  let doc = await ctx.db.query("systemSettings").first();
  if (!doc) {
    const id = await ctx.db.insert("systemSettings", {
      killswitch: false,
      monthlyBudgetCap: MONTHLY_BUDGET_USD,
      currentMonthSpend: 0,
      currentMonthStart: monthStart(now),
    });
    doc = await ctx.db.get(id);
  }
  // Totals from an earlier day or month no longer count
  return {
    ...doc,
    daySpend: doc.currentDayStart === dayStart(now) ? (doc.currentDaySpend ?? 0) : 0,
    monthSpend: doc.currentMonthStart >= monthStart(now) ? doc.currentMonthSpend : 0,
  };
}

const getCredits = (ctx: any, userId: any) =>
  ctx.db.query("aiCredits").withIndex("by_userId", (q: any) => q.eq("userId", userId)).first();

// One transaction: every check and every deduction happens together, so parallel requests cannot slip past.
// Refusals are returned, not thrown, so that a recorded violation is not rolled back.
export const reserve = internalMutation({
  args: { tool: v.string(), units: v.number() },
  handler: async (ctx, args) => {
    const { identity, user } = await currentUser(ctx);
    const now = Date.now();
    const today = dayStart(now);
    const refuse = (message: string) => ({ ok: false as const, message });

    if (user.bannedAt && now < user.bannedAt + DAY) {
      const hours = Math.ceil((user.bannedAt + DAY - now) / (60 * 60 * 1000));
      return refuse(`AI tools are locked on your account after repeated rapid requests. They unlock in about ${hours} hour(s).`);
    }

    const settings = await getSettings(ctx, now);
    if (settings.killswitch) return refuse("AI tools are paused for now. Please try again later.");

    const limit = await rateLimiter.limit(ctx, "aiCall", { key: identity.subject });
    if (!limit.ok) {
      const fresh = !user.violationsSince || now - user.violationsSince > DAY;
      const violations = fresh ? 1 : (user.rateLimitViolations ?? 0) + 1;
      const ban = violations >= AUTO_BAN_THRESHOLD;
      await ctx.db.patch(user._id, {
        rateLimitViolations: ban ? 0 : violations,
        violationsSince: ban ? undefined : fresh ? now : user.violationsSince,
        ...(ban && { bannedAt: now }),
      });
      return refuse("Too many requests. Please wait a moment and try again.");
    }

    const tool = TOOLS[args.tool as Tool];
    if (!tool) throw new Error("Unknown tool");
    const credits = tool.credits * args.units;
    const estimate = tool.estimate * args.units;

    const record = await getCredits(ctx, user._id);
    const used = record?.dayStart === today ? record.used : 0;
    const admin = isAdmin(identity);
    if (!admin && used + credits > DAILY_CREDITS) {
      const left = Math.max(0, DAILY_CREDITS - used);
      return refuse(
        left === 0
          ? "You're out of credits for today. They reset at midnight (Singapore time)."
          : `This needs ${credits} credits and you have ${left} left today. Credits reset at midnight (Singapore time).`
      );
    }
    if (settings.daySpend + estimate > (settings.dailyBudgetCap ?? DAILY_BUDGET_USD)) {
      return refuse("AI tools are paused until midnight (Singapore time). Today's shared limit has been reached.");
    }
    if (settings.monthSpend + estimate > settings.monthlyBudgetCap) {
      return refuse("AI tools are paused until next month. This month's shared limit has been reached.");
    }

    const charged = admin ? 0 : credits;
    if (record) await ctx.db.patch(record._id, { dayStart: today, used: used + charged });
    else await ctx.db.insert("aiCredits", { userId: user._id, dayStart: today, used: charged });
    await ctx.db.patch(settings._id, {
      currentDayStart: today,
      currentDaySpend: settings.daySpend + estimate,
      currentMonthStart: monthStart(now),
      currentMonthSpend: settings.monthSpend + estimate,
    });

    return {
      ok: true as const,
      reservation: { userId: user._id, credits: charged, estimate, day: today, month: monthStart(now) },
    };
  },
});

// Swaps the held estimate for what OpenAI actually billed. Credits come back only if nothing was billed.
export const settle = internalMutation({
  args: {
    userId: v.id("users"),
    credits: v.number(),
    estimate: v.number(),
    day: v.number(),
    month: v.number(),
    billed: v.number(),
    failed: v.boolean(),
  },
  handler: async (ctx, args) => {
    const settings = await ctx.db.query("systemSettings").first();
    if (settings) {
      const change = args.billed - args.estimate;
      await ctx.db.patch(settings._id, {
        ...(settings.currentDayStart === args.day && {
          currentDaySpend: Math.max(0, (settings.currentDaySpend ?? 0) + change),
        }),
        ...(settings.currentMonthStart === args.month && {
          currentMonthSpend: Math.max(0, settings.currentMonthSpend + change),
        }),
      });
    }
    if (args.failed && args.billed === 0) {
      const record = await getCredits(ctx, args.userId);
      if (record?.dayStart === args.day) {
        await ctx.db.patch(record._id, { used: Math.max(0, record.used - args.credits) });
      }
    }
  },
});

// Lets an action refuse before paying for AI work whose result could not be saved
export const checkStorage = internalQuery({
  args: { table: v.union(v.literal("resumes"), v.literal("applications")) },
  handler: async (ctx, args) => {
    const { user } = await currentUser(ctx);
    await enforceStorageLimit(ctx, user._id, args.table);
    return user._id;
  },
});

// What the app shows about limits. `hour` only makes the client ask again as time passes.
export const getStatus = query({
  args: { hour: v.number() },
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    const now = Date.now();
    const record = await getCredits(ctx, user._id);
    const used = record?.dayStart === dayStart(now) ? record.used : 0;
    const left = Math.max(0, DAILY_CREDITS - used);
    const unlimited = isAdmin(identity);
    const settings = await ctx.db.query("systemSettings").first();
    const daySpend = settings?.currentDayStart === dayStart(now) ? (settings.currentDaySpend ?? 0) : 0;
    const monthSpend = settings && settings.currentMonthStart >= monthStart(now) ? settings.currentMonthSpend : 0;
    const smallest = Math.min(...Object.values(TOOLS).map((t) => t.estimate));

    // Why AI tools cannot be used right now, if they cannot. Spend figures are never sent.
    let notice: string | null = null;
    if (user.bannedAt && now < user.bannedAt + DAY) {
      const hours = Math.ceil((user.bannedAt + DAY - now) / (60 * 60 * 1000));
      notice = `AI tools are locked on your account. They unlock in about ${hours} hour(s).`;
    } else if (settings?.killswitch) {
      notice = "AI tools are paused for now.";
    } else if (settings && monthSpend + smallest > settings.monthlyBudgetCap) {
      notice = "AI tools are paused until next month. This month's shared limit has been reached.";
    } else if (daySpend + smallest > (settings?.dailyBudgetCap ?? DAILY_BUDGET_USD)) {
      notice = "AI tools are paused until midnight (Singapore time). Today's shared limit has been reached.";
    } else if (!unlimited && left === 0) {
      notice = "You're out of AI credits for today. They reset at midnight (Singapore time).";
    }
    return { left, limit: DAILY_CREDITS, unlimited, notice };
  },
});

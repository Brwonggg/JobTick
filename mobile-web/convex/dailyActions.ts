import { v } from "convex/values";
import { query, mutation } from "./_generated/server";

export const getDailyCompletion = query({
  args: { date: v.string() },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return null;

    const record = await ctx.db
      .query("dailyCompletions")
      .withIndex("by_userId_date", (q) =>
        q.eq("userId", user._id).eq("date", args.date)
      )
      .unique();

    return record ? { completedTaskIds: record.completedTaskIds } : null;
  },
});

export const toggleTaskCompletion = mutation({
  args: {
    date: v.string(),
    taskId: v.number(),
    todayTaskIds: v.array(v.number()),
  },
  returns: v.any(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) throw new Error("User not found");

    const existing = await ctx.db
      .query("dailyCompletions")
      .withIndex("by_userId_date", (q) =>
        q.eq("userId", user._id).eq("date", args.date)
      )
      .unique();

    let completedTaskIds: number[];
    if (existing) {
      const isCompleted = existing.completedTaskIds.includes(args.taskId);
      completedTaskIds = isCompleted
        ? existing.completedTaskIds.filter((id) => id !== args.taskId)
        : [...existing.completedTaskIds, args.taskId];

      const allCompleted =
        args.todayTaskIds.length > 0 &&
        args.todayTaskIds.every((id) => completedTaskIds.includes(id));

      await ctx.db.patch(existing._id, { completedTaskIds, allCompleted });
    } else {
      completedTaskIds = [args.taskId];
      await ctx.db.insert("dailyCompletions", {
        userId: user._id,
        date: args.date,
        completedTaskIds,
        allCompleted: args.todayTaskIds.length === 1,
      });
    }

    return { completedTaskIds };
  },
});

export const getStreakStats = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return { currentStreak: 0, totalPerfectDays: 0 };

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (!user) return { currentStreak: 0, totalPerfectDays: 0 };

    const records = await ctx.db
      .query("dailyCompletions")
      .withIndex("by_userId_date", (q) => q.eq("userId", user._id))
      .collect();

    const perfectDates = new Set(
      records.filter((r) => r.allCompleted).map((r) => r.date)
    );

    const totalPerfectDays = perfectDates.size;

    // Calculate current streak: consecutive days backward from today/yesterday
    let currentStreak = 0;
    const today = new Date();
    const checkDate = new Date(today);

    // If today is already perfect, include it; otherwise start from yesterday
    const todayStr = today.toLocaleDateString("en-CA");
    if (!perfectDates.has(todayStr)) {
      checkDate.setDate(checkDate.getDate() - 1);
    }

    while (true) {
      const dateStr = checkDate.toLocaleDateString("en-CA");
      if (perfectDates.has(dateStr)) {
        currentStreak++;
        checkDate.setDate(checkDate.getDate() - 1);
      } else {
        break;
      }
    }

    return { currentStreak, totalPerfectDays };
  },
});

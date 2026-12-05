import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { assertMaxLength, assertMaxJsonSize } from "./lib/validators";
import { verifiedEmail } from "./lib/identity";

export const getOrCreateUser = mutation({
  args: {
    dateOfBirth: v.optional(v.string()),
    userType: v.optional(
      v.union(
        v.literal("teenager"),
        v.literal("student"),
        v.literal("graduate")
      )
    ),
  },
  returns: v.id("users"),
  handler: async (ctx, args) => {
    // SECURITY: Input length validation
    assertMaxLength(args.dateOfBirth, 10, "dateOfBirth");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const clerkId = identity.subject;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .unique();

    // SECURITY: never take the email from the browser, it decides which account you get
    const email = verifiedEmail(identity);
    const byEmail = email
      ? await ctx.db
          .query("users")
          .withIndex("by_email", (q) => q.eq("email", email))
          .first()
      : null;

    if (existing) {
      if (email && existing.email !== email && !byEmail) {
        await ctx.db.patch(existing._id, { email, updatedAt: Date.now() });
      }
      return existing._id;
    }

    // Same verified email under a different clerkId (e.g. email vs Google sign-in): same person
    if (email) {
      if (byEmail) {
        await ctx.db.patch(byEmail._id, { clerkId, updatedAt: Date.now() });
        return byEmail._id;
      }
    }

    const now = Date.now();
    return await ctx.db.insert("users", {
      clerkId,
      email,
      dateOfBirth: args.dateOfBirth,
      userType: args.userType ?? "student",
      preferences: {},
      createdAt: now,
      updatedAt: now,
    });
  },
});

// Internal version for Clerk webhook (no auth context available in httpAction)
export const getOrCreateUserInternal = internalMutation({
  args: {
    clerkId: v.string(),
    email: v.string(),
  },
  handler: async (ctx, args) => {
    const clerkId = args.clerkId;
    const email = args.email.toLowerCase().trim();

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .unique();

    if (existing) {
      if (existing.email !== email && email) {
        await ctx.db.patch(existing._id, { email, updatedAt: Date.now() });
      }
      return existing._id;
    }

    if (email) {
      const byEmail = await ctx.db
        .query("users")
        .withIndex("by_email", (q) => q.eq("email", email))
        .unique();
      if (byEmail) {
        await ctx.db.patch(byEmail._id, { clerkId, updatedAt: Date.now() });
        return byEmail._id;
      }
    }

    const now = Date.now();
    return await ctx.db.insert("users", {
      clerkId,
      email,
      userType: "student",
      preferences: {},
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getCurrentUser = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});

// One-off: clear the old plan fields. Once run everywhere, remove them from the schema.
export const clearPlanFields = internalMutation({
  args: {},
  handler: async (ctx) => {
    const users = await ctx.db.query("users").collect();
    for (const user of users) {
      await ctx.db.patch(user._id, { subscriptionTier: undefined, devTestingFree: undefined });
    }
    return users.length;
  },
});

// Cascade delete: removes a user and all their related data
export const deleteUserAndData = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const tables = [
      "resumes", "applications", "bookmarks", "outcomeTracking",
      "resumeFeedback", "interviewScripts", "dailyCompletions",
      "interviewPrepSessions", "aiCredits",
    ] as const;

    for (const table of tables) {
      const records = await ctx.db
        .query(table)
        .withIndex("by_userId", (q: any) => q.eq("userId", args.userId))
        .collect();
      for (const record of records) {
        await ctx.db.delete(record._id);
      }
    }

    const ownJobs = await ctx.db
      .query("jobs")
      .withIndex("by_ownerId", (q) => q.eq("ownerId", args.userId))
      .collect();
    for (const job of ownJobs) await ctx.db.delete(job._id);

    await ctx.db.delete(args.userId);
  },
});

// One-time migration: find and merge duplicate users with the same email (case-insensitive).
// Run via: npx convex run users:mergeDuplicateUsers --internal
export const mergeDuplicateUsers = internalMutation({
  args: {},
  handler: async (ctx) => {
    const allUsers = await ctx.db.query("users").collect();

    const byEmail = new Map<string, typeof allUsers>();
    for (const user of allUsers) {
      const key = user.email.toLowerCase().trim();
      if (!key) continue;
      const group = byEmail.get(key) || [];
      group.push(user);
      byEmail.set(key, group);
    }

    // Tables with by_userId index
    const BY_USER_ID = [
      "resumes", "applications", "bookmarks", "outcomeTracking",
      "resumeFeedback", "interviewScripts", "interviewPrepSessions",
    ] as const;
    // Tables with compound indexes (first field is still userId)
    const COMPOUND_INDEXES: Array<{ table: string; index: string }> = [
      { table: "dailyCompletions", index: "by_userId_date" },
    ];

    let mergedCount = 0;

    for (const [normalizedEmail, users] of byEmail) {
      if (users.length <= 1) continue;

      // Keep the earliest-created user as survivor
      users.sort((a, b) => a.createdAt - b.createdAt);
      const survivor = users[0];
      const duplicates = users.slice(1);

      for (const dup of duplicates) {
        for (const table of BY_USER_ID) {
          const records = await ctx.db
            .query(table)
            .withIndex("by_userId", (q: any) => q.eq("userId", dup._id))
            .collect();
          for (const record of records) {
            await ctx.db.patch(record._id, { userId: survivor._id } as any);
          }
        }
        for (const { table, index } of COMPOUND_INDEXES) {
          const records = await ctx.db
            .query(table as any)
            .withIndex(index as any, (q: any) => q.eq("userId", dup._id))
            .collect();
          for (const record of records) {
            await ctx.db.patch(record._id, { userId: survivor._id } as any);
          }
        }
        const jobs = await ctx.db
          .query("jobs")
          .withIndex("by_ownerId", (q) => q.eq("ownerId", dup._id))
          .collect();
        for (const job of jobs) await ctx.db.patch(job._id, { ownerId: survivor._id });
        await ctx.db.delete(dup._id);
        mergedCount++;
      }

      // Ensure survivor email is normalized
      if (survivor.email !== normalizedEmail) {
        await ctx.db.patch(survivor._id, { email: normalizedEmail, updatedAt: Date.now() });
      }
    }

    console.log(`Merged ${mergedCount} duplicate user(s)`);
  },
});

export const updateUser = mutation({
  args: {
    userType: v.optional(
      v.union(
        v.literal("teenager"),
        v.literal("student"),
        v.literal("graduate")
      )
    ),
    preferences: v.optional(v.record(v.string(), v.union(v.string(), v.boolean(), v.number()))),
    dateOfBirth: v.optional(v.string()),
  },
  returns: v.null(),
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const user = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();

    if (!user) throw new Error("User not found");

    // SECURITY: Input validation
    assertMaxLength(args.dateOfBirth, 10, "dateOfBirth");
    assertMaxJsonSize(args.preferences, 50_000, "preferences");

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.userType !== undefined) updates.userType = args.userType;
    if (args.preferences !== undefined) updates.preferences = args.preferences;
    if (args.dateOfBirth !== undefined) updates.dateOfBirth = args.dateOfBirth;

    await ctx.db.patch(user._id, updates);
  },
});

import { v } from "convex/values";
import { mutation, query, internalMutation } from "./_generated/server";
import { assertMaxLength, assertMaxJsonSize } from "./lib/validators";

export const getOrCreateUser = mutation({
  args: {
    email: v.string(),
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
    assertMaxLength(args.email, 320, "email");
    assertMaxLength(args.dateOfBirth, 10, "dateOfBirth");

    const identity = await ctx.auth.getUserIdentity();
    if (!identity) throw new Error("Not authenticated");

    const clerkId = identity.subject;

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", clerkId))
      .unique();

    if (existing) return existing._id;

    const now = Date.now();
    return await ctx.db.insert("users", {
      clerkId,
      email: args.email || identity.email || "",
      dateOfBirth: args.dateOfBirth,
      userType: args.userType ?? "student",
      subscriptionTier: "free",
      preferences: {},
      createdAt: now,
      updatedAt: now,
    });
  },
});

export const getCurrentUser = query({
  args: {},
  returns: v.any(),
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;

    return await ctx.db
      .query("users")
      .withIndex("by_clerkId", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});

// Internal mutation called from Polar webhook to update subscription tier
export const updateSubscriptionTier = internalMutation({
  args: {
    email: v.string(),
    subscriptionTier: v.union(v.literal("free"), v.literal("premium")),
  },
  handler: async (ctx, args) => {
    const user = await ctx.db
      .query("users")
      .withIndex("by_email", (q) => q.eq("email", args.email))
      .unique();

    if (!user) {
      console.error(`User not found for email: ${args.email}`);
      return;
    }

    await ctx.db.patch(user._id, {
      subscriptionTier: args.subscriptionTier,
      updatedAt: Date.now(),
    });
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
    preferences: v.optional(v.any()),
    dateOfBirth: v.optional(v.string()),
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

    // SECURITY: Input validation
    assertMaxLength(args.dateOfBirth, 10, "dateOfBirth");
    assertMaxJsonSize(args.preferences, 50_000, "preferences");

    const updates: Record<string, unknown> = { updatedAt: Date.now() };
    if (args.userType !== undefined) updates.userType = args.userType;
    if (args.preferences !== undefined) updates.preferences = args.preferences;
    if (args.dateOfBirth !== undefined) updates.dateOfBirth = args.dateOfBirth;

    await ctx.db.patch(user._id, updates);
    return await ctx.db.get(user._id);
  },
});

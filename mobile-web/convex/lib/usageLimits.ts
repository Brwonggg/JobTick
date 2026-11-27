import { Id } from "../_generated/dataModel";

// Free tier monthly limits
export const FREE_LIMITS = {
  resume_tailoring: 3,
  interview_prep: 1,
  interview_coach: 3,
} as const;

// Free tier lifetime limits
export const FREE_LIFETIME_LIMITS = {
  applications: 10,
  resume_uploads: 2,
} as const;

export type MonthlyFeature = keyof typeof FREE_LIMITS;

/** Get the start of the current month as epoch ms */
function getCurrentMonthStart(): number {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1).getTime();
}

/** Check if usage is within the free limit for a monthly feature. Returns remaining uses. */
export async function getMonthlyUsage(
  ctx: { db: any },
  userId: Id<"users">,
  feature: MonthlyFeature
): Promise<{ count: number; limit: number; remaining: number }> {
  const limit = FREE_LIMITS[feature];
  const monthStart = getCurrentMonthStart();

  const record = await ctx.db
    .query("usageTracking")
    .withIndex("by_userId_feature", (q: any) =>
      q.eq("userId", userId).eq("feature", feature)
    )
    .unique();

  // If no record or record is from a previous month, usage is 0
  if (!record || record.periodStart < monthStart) {
    return { count: 0, limit, remaining: limit };
  }

  return { count: record.count, limit, remaining: Math.max(0, limit - record.count) };
}

/** Increment usage for a monthly feature. Throws if limit exceeded for free users. */
export async function incrementMonthlyUsage(
  ctx: { db: any },
  userId: Id<"users">,
  feature: MonthlyFeature
): Promise<void> {
  const monthStart = getCurrentMonthStart();

  const record = await ctx.db
    .query("usageTracking")
    .withIndex("by_userId_feature", (q: any) =>
      q.eq("userId", userId).eq("feature", feature)
    )
    .unique();

  if (!record || record.periodStart < monthStart) {
    // New month or first use — reset/create
    if (record) {
      await ctx.db.patch(record._id, { count: 1, periodStart: monthStart });
    } else {
      await ctx.db.insert("usageTracking", {
        userId,
        feature,
        count: 1,
        periodStart: monthStart,
      });
    }
  } else {
    await ctx.db.patch(record._id, { count: record.count + 1 });
  }
}

/** Undo one use of a monthly feature (e.g. when the AI request failed). Never goes below 0. */
export async function decrementMonthlyUsage(
  ctx: { db: any },
  userId: Id<"users">,
  feature: MonthlyFeature
): Promise<void> {
  const record = await ctx.db
    .query("usageTracking")
    .withIndex("by_userId_feature", (q: any) =>
      q.eq("userId", userId).eq("feature", feature)
    )
    .unique();

  if (record && record.periodStart >= getCurrentMonthStart() && record.count > 0) {
    await ctx.db.patch(record._id, { count: record.count - 1 });
  }
}

/** Check a free user's usage and throw if they've hit the monthly limit. Premium users always pass. */
export async function enforceMonthlyLimit(
  ctx: { db: any },
  userId: Id<"users">,
  subscriptionTier: string,
  feature: MonthlyFeature
): Promise<void> {
  if (subscriptionTier === "premium") return;

  const { remaining } = await getMonthlyUsage(ctx, userId, feature);
  if (remaining <= 0) {
    const featureLabel = feature.replace(/_/g, " ");
    throw new Error(
      `Free plan limit reached for ${featureLabel}. Upgrade to Pro for unlimited access.`
    );
  }
}

/** Check lifetime count limits for free users. Premium users always pass. */
export async function enforceLifetimeLimit(
  ctx: { db: any },
  userId: Id<"users">,
  subscriptionTier: string,
  table: "applications" | "resumes",
  limitKey: keyof typeof FREE_LIFETIME_LIMITS
): Promise<void> {
  if (subscriptionTier === "premium") return;

  const limit = FREE_LIFETIME_LIMITS[limitKey];
  const records = await ctx.db
    .query(table)
    .withIndex("by_userId", (q: any) => q.eq("userId", userId))
    .collect();

  if (records.length >= limit) {
    const label = limitKey.replace(/_/g, " ");
    throw new Error(
      `Free plan limit reached for ${label} (${limit} max). Upgrade to Pro for unlimited access.`
    );
  }
}

/** Check if user is premium. Simple helper for boolean gates. */
export function isPremium(subscriptionTier: string): boolean {
  return subscriptionTier === "premium";
}

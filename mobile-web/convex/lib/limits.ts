import { ConvexError } from "convex/values";

// Safety ceilings so scripts cannot fill the database. Real users should never reach them.
export const STORAGE_LIMITS = { resumes: 50, applications: 500 } as const;

export async function enforceStorageLimit(ctx: { db: any }, userId: string, table: keyof typeof STORAGE_LIMITS) {
  const limit = STORAGE_LIMITS[table];
  const records = await ctx.db
    .query(table)
    .withIndex("by_userId", (q: any) => q.eq("userId", userId))
    .take(limit);
  if (records.length >= limit) {
    throw new ConvexError(`You've reached the limit of ${limit} ${table}. Delete some to add more.`);
  }
}

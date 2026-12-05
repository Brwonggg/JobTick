// Scraped jobs are shared. Jobs a user typed or pasted in belong to that user alone.

export function canSee(job: { source: string; ownerId?: string } | null | undefined, userId?: string): boolean {
  if (!job) return false;
  return job.source !== "manual" || (Boolean(userId) && job.ownerId === userId);
}

export async function viewerId(ctx: any): Promise<string | undefined> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return undefined;
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerkId", (q: any) => q.eq("clerkId", identity.subject))
    .unique();
  return user?._id;
}

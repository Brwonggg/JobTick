import { ConvexError } from "convex/values";
import { internal } from "../_generated/api";
import { newMeter, type Meter } from "./openai";
import type { Tool } from "./credits";

/**
 * Every AI action runs its work through this: reserve credits and budget, run, then settle.
 */
export async function withCredits<T>(
  ctx: any,
  tool: Tool,
  work: (meter: Meter) => Promise<T>,
  units = 1
): Promise<T> {
  const reserved: any = await ctx.runMutation(internal.usage.reserve, { tool, units });
  if (!reserved.ok) throw new ConvexError(reserved.message);

  const meter = newMeter();
  let failed = true;
  try {
    const result = await work(meter);
    failed = false;
    return result;
  } finally {
    // A call still in flight will be billed, so wait for it before settling
    await Promise.allSettled(meter.calls);
    await ctx.runMutation(internal.usage.settle, { ...reserved.reservation, billed: meter.cost, failed });
  }
}

/** Like Promise.all, but lets every task finish before reporting a failure */
export async function allDone<T extends unknown[]>(tasks: { [K in keyof T]: Promise<T[K]> }): Promise<T> {
  await Promise.allSettled(tasks);
  return (await Promise.all(tasks)) as T;
}

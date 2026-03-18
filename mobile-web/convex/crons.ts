import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

// Mark expired jobs as inactive every day at 3:00 AM UTC
crons.daily("mark expired jobs", { hourUTC: 3, minuteUTC: 0 }, internal.jobs.markExpiredJobs);

export default crons;

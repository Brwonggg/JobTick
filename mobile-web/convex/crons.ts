import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.interval(
  "fetch simplify listings",
  { hours: 12 },
  internal.simplifyJobs.fetchSimplifyListings
);

export default crons;

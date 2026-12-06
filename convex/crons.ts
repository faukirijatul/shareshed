import { cronJobs } from "convex/server";
import { internal } from "./_generated/api";

const crons = cronJobs();

crons.cron(
  "transition loans",
  "0 6 * * *",
  internal.automation.transitionLoans,
  {},
);

export default crons;

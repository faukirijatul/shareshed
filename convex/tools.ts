import { v } from "convex/values";

import { query } from "./_generated/server";

const DEFAULT_LIMIT = 12;
const MAX_LIMIT = 50;

/**
 * Public, read-only list of available tools. Returns only the fields the
 * landing page needs (name and category) — never owner details. See
 * docs/PRD.md and docs/DATABASE.md.
 */
export const listAvailable = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(
      Math.max(Math.trunc(args.limit ?? DEFAULT_LIMIT), 1),
      MAX_LIMIT,
    );

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_status", (q) => q.eq("status", "available"))
      .order("desc")
      .take(limit);

    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
    }));
  },
});

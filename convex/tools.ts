import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { isToolCategory, isToolCondition, LIMITS } from "./constants";
import { requireIdentity, requireUser, writeAudit } from "./lib";

const DEFAULT_LIMIT = 12;

/**
 * Public, read-only list of available tools. Returns only the fields the
 * landing page needs (name and category) — never owner details.
 */
export const listAvailable = query({
  args: { limit: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const limit = Math.min(
      Math.max(Math.trunc(args.limit ?? DEFAULT_LIMIT), 1),
      LIMITS.listPage,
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

/** All tools for signed-in users, optionally filtered by category. */
export const listAll = query({
  args: { category: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireIdentity(ctx);

    const query = args.category
      ? ctx.db
          .query("tools")
          .withIndex("by_category", (q) => q.eq("category", args.category!))
      : ctx.db.query("tools");

    const tools = await query.order("desc").take(LIMITS.listPage);

    return tools.map((tool) => ({
      _id: tool._id,
      name: tool.name,
      category: tool.category,
      condition: tool.condition,
      description: tool.description,
      status: tool.status,
      ownerId: tool.ownerId,
    }));
  },
});

/** Tools owned by the current user. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    return await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .take(LIMITS.listPage);
  },
});

/** List a tool. Server-side validation is the security boundary. */
export const create = mutation({
  args: {
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const name = args.name.trim();
    const description = args.description.trim();

    if (
      name.length < LIMITS.toolName.min ||
      name.length > LIMITS.toolName.max
    ) {
      throw new Error("Name must be 2–80 characters");
    }
    if (
      description.length < LIMITS.toolDescription.min ||
      description.length > LIMITS.toolDescription.max
    ) {
      throw new Error("Description must be 1–500 characters");
    }
    if (!isToolCategory(args.category)) {
      throw new Error("Invalid category");
    }
    if (!isToolCondition(args.condition)) {
      throw new Error("Invalid condition");
    }

    const toolId = await ctx.db.insert("tools", {
      ownerId: user._id,
      name,
      category: args.category,
      condition: args.condition,
      description,
      status: "available",
      createdAt: Date.now(),
    });

    await writeAudit(ctx, user._id, "tool.create", "tools", toolId);
    return toolId;
  },
});

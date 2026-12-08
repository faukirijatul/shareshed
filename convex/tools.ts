import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { isToolCategory, isToolCondition, LIMITS } from "./constants";
import { requireIdentity, requireUser, writeAudit } from "./lib";

const DEFAULT_LIMIT = 12;

type ToolInput = {
  name: string;
  category: string;
  condition: string;
  description: string;
};

function validateToolInput(args: ToolInput) {
  const name = args.name.trim();
  const description = args.description.trim();

  if (name.length < LIMITS.toolName.min || name.length > LIMITS.toolName.max) {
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

  return { name, description };
}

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

    return await Promise.all(
      tools.map(async (tool) => {
        const owner = await ctx.db.get(tool.ownerId);
        return {
          _id: tool._id,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          status: tool.status,
          ownerId: tool.ownerId,
          ownerTrusted: owner?.trustedLender ?? false,
          imageKey: tool.imageKey ?? null,
        };
      }),
    );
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
    imageKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const { name, description } = validateToolInput(args);

    const toolId = await ctx.db.insert("tools", {
      ownerId: user._id,
      name,
      category: args.category,
      condition: args.condition,
      description,
      status: "available",
      imageKey: args.imageKey,
      createdAt: Date.now(),
    });

    await writeAudit(ctx, user._id, "tool.create", "tools", toolId);
    return toolId;
  },
});

/** Edit one of your own listings. */
export const update = mutation({
  args: {
    toolId: v.id("tools"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    imageKey: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
    }
    if (tool.ownerId !== user._id) {
      throw new Error("You can only edit your own tools");
    }

    const { name, description } = validateToolInput(args);
    await ctx.db.patch(tool._id, {
      name,
      category: args.category,
      condition: args.condition,
      description,
      ...(args.imageKey === undefined ? {} : { imageKey: args.imageKey }),
    });
    await writeAudit(ctx, user._id, "tool.update", "tools", tool._id);
  },
});

/** Delete one of your own listings. Refuses while a loan is open. */
export const remove = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
    }
    if (tool.ownerId !== user._id) {
      throw new Error("You can only delete your own tools");
    }

    const loans = await ctx.db
      .query("loans")
      .withIndex("by_tool", (q) => q.eq("toolId", args.toolId))
      .take(LIMITS.listPage);
    if (loans.some((loan) => loan.status !== "returned")) {
      throw new Error("This tool has an open loan");
    }

    const requests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_tool", (q) => q.eq("toolId", args.toolId))
      .take(LIMITS.listPage);
    for (const request of requests) {
      await ctx.db.delete(request._id);
    }

    await ctx.db.delete(tool._id);
    await writeAudit(ctx, user._id, "tool.remove", "tools", tool._id);
  },
});

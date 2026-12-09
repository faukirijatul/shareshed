import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";

import type { MutationCtx, QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import { LIMITS } from "./constants";
import { requireUser, writeAudit } from "./lib";

const DAY_MS = 24 * 60 * 60 * 1000;

/** Enforce docs/DATABASE.md rule 2: no overlap with an open loan. */
async function assertNoOverlap(
  ctx: MutationCtx,
  toolId: Doc<"tools">["_id"],
  startDate: number,
  endDate: number,
) {
  const loans = await ctx.db
    .query("loans")
    .withIndex("by_tool", (q) => q.eq("toolId", toolId))
    .take(LIMITS.listPage);

  for (const loan of loans) {
    if (loan.status === "returned") {
      continue;
    }
    if (startDate < loan.dueDate && endDate > loan.startDate) {
      throw new Error("Those dates overlap an existing loan for this tool");
    }
  }
}


async function hydrate(ctx: QueryCtx, requests: Doc<"borrowRequests">[]) {
  return await Promise.all(
    requests.map(async (request) => {
      const tool = await ctx.db.get(request.toolId);
      const borrower = await ctx.db.get(request.borrowerId);
      const loan = await ctx.db
        .query("loans")
        .withIndex("by_request", (q) => q.eq("requestId", request._id))
        .unique();

      return {
        _id: request._id,
        toolName: tool?.name ?? "Unknown tool",
        borrowerName: borrower?.name ?? "Unknown neighbour",
        startDate: request.startDate,
        endDate: request.endDate,
        status: request.status,
        createdAt: request.createdAt,
        loan: loan
          ? {
              _id: loan._id,
              status: loan.status,
              dueDate: loan.dueDate,
              recentActivity: await (async () => {
                const activity = await ctx.db
                  .query("loanActivity")
                  .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
                  .order("desc")
                  .take(5);
                return activity.map((a) => ({
                  type: a.type,
                  message: a.message,
                  actor: a.actor,
                  createdAt: a.createdAt,
                }));
              })(),
            }
          : null,
      };
    }),
  );
}

/** Request to borrow a tool for a date range. */
export const create = mutation({
  args: {
    toolId: v.id("tools"),
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
    }
    if (tool.ownerId === user._id) {
      throw new Error("You cannot borrow your own tool");
    }
    if (tool.status !== "available") {
      throw new Error("Tool is not available");
    }

    const now = Date.now();
    if (args.startDate < now - DAY_MS) {
      throw new Error("Start date is in the past");
    }
    if (args.endDate <= args.startDate) {
      throw new Error("End date must be after the start date");
    }

    await assertNoOverlap(ctx, args.toolId, args.startDate, args.endDate);

    const requestId = await ctx.db.insert("borrowRequests", {
      toolId: args.toolId,
      borrowerId: user._id,
      ownerId: tool.ownerId,
      startDate: args.startDate,
      endDate: args.endDate,
      status: "pending",
      createdAt: now,
    });

    await writeAudit(
      ctx,
      user._id,
      "request.create",
      "borrowRequests",
      requestId,
    );
    try {
      const owner = await ctx.db.get(tool.ownerId);
      if (owner) {
        await ctx.scheduler.runAfter(0, internal.notify.handleEvent, {
          event: "request.created",
          requestId,
          toolName: tool.name,
          ownerEmail: owner.email,
          borrowerEmail: user.email,
          startDate: args.startDate,
          endDate: args.endDate,
        });
      }
    } catch {
      // Non-critical
    }
    return requestId;
  },
});

/** Owner approves a pending request, creating the loan. */
export const approve = mutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const request = await ctx.db.get(args.requestId);
    if (!request) {
      throw new Error("Request not found");
    }
    if (request.ownerId !== user._id) {
      throw new Error("Only the owner can approve this request");
    }
    if (request.status !== "pending") {
      throw new Error("Request is no longer pending");
    }

    await assertNoOverlap(
      ctx,
      request.toolId,
      request.startDate,
      request.endDate,
    );

    const now = Date.now();
    const startsInFuture = request.startDate > now;
    const loanId = await ctx.db.insert("loans", {
      requestId: request._id,
      toolId: request.toolId,
      borrowerId: request.borrowerId,
      ownerId: request.ownerId,
      startDate: request.startDate,
      dueDate: request.endDate,
      status: startsInFuture ? "scheduled" : "active",
    });

    await ctx.db.patch(request.toolId, {
      status: startsInFuture ? "reserved" : "on_loan",
    });
    await ctx.db.patch(request._id, { status: "approved", decidedAt: now });
    await writeAudit(
      ctx,
      user._id,
      "request.approve",
      "borrowRequests",
      request._id,
    );
    try {
      const tool = await ctx.db.get(request.toolId);
      const borrower = await ctx.db.get(request.borrowerId);
      if (tool && borrower) {
        await ctx.scheduler.runAfter(0, internal.notify.handleEvent, {
          event: "request.approved",
          requestId: request._id,
          toolName: tool.name,
          ownerEmail: user.email,
          borrowerEmail: borrower.email,
          startDate: request.startDate,
          endDate: request.endDate,
        });
      }
    } catch {
      // Non-critical
    }
    return loanId;
  },
});

/** Owner declines a pending request. */
export const decline = mutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const request = await ctx.db.get(args.requestId);
    if (!request) {
      throw new Error("Request not found");
    }
    if (request.ownerId !== user._id) {
      throw new Error("Only the owner can decline this request");
    }
    if (request.status !== "pending") {
      throw new Error("Request is no longer pending");
    }

    await ctx.db.patch(request._id, {
      status: "declined",
      decidedAt: Date.now(),
    });
    await writeAudit(
      ctx,
      user._id,
      "request.decline",
      "borrowRequests",
      request._id,
    );
    try {
      const tool = await ctx.db.get(request.toolId);
      const borrower = await ctx.db.get(request.borrowerId);
      if (tool && borrower) {
        await ctx.scheduler.runAfter(0, internal.notify.handleEvent, {
          event: "request.declined",
          requestId: request._id,
          toolName: tool.name,
          ownerEmail: user.email,
          borrowerEmail: borrower.email,
          startDate: request.startDate,
          endDate: request.endDate,
        });
      }
    } catch {
      // Non-critical
    }
  },
});

/** Requests the current user made. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const requests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(LIMITS.listPage);
    return await hydrate(ctx, requests);
  },
});

/** Requests on the current user's tools. */
export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const requests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_owner_status", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .take(LIMITS.listPage);
    return await hydrate(ctx, requests);
  },
});

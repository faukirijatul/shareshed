import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";

import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { LIMITS } from "./constants";
import { requireUser, writeAudit } from "./lib";

type LoanWithActivity = {
  _id: string;
  toolName: string;
  borrowerName: string;
  ownerName: string;
  startDate: number;
  dueDate: number;
  status: "scheduled" | "active" | "overdue" | "returned";
  returnedAt: number | null;
  recentActivity: Array<{
    type: string;
    message: string;
    actor: string;
    createdAt: number;
  }>;
};

async function hydrate(
  ctx: QueryCtx,
  loans: Doc<"loans">[],
): Promise<LoanWithActivity[]> {
  return await Promise.all(
    loans.map(async (loan) => {
      const tool = await ctx.db.get(loan.toolId);
      const borrower = await ctx.db.get(loan.borrowerId);
      const owner = await ctx.db.get(loan.ownerId);
      const activity = await ctx.db
        .query("loanActivity")
        .withIndex("by_loan", (q) => q.eq("loanId", loan._id))
        .order("desc")
        .take(5);
      return {
        _id: loan._id,
        toolName: tool?.name ?? "Unknown tool",
        borrowerName: borrower?.name ?? "Unknown neighbour",
        ownerName: owner?.name ?? "Unknown neighbour",
        startDate: loan.startDate,
        dueDate: loan.dueDate,
        status: loan.status,
        returnedAt: loan.returnedAt ?? null,
        recentActivity: activity.map((a) => ({
          type: a.type,
          message: a.message,
          actor: a.actor,
          createdAt: a.createdAt,
        })),
      };
    }),
  );
}

/** Recent automation activity for a single loan, newest first. Bounded read. */
export const loanActivity = {
  list: query({
    args: { loanId: v.id("loans"), limit: v.optional(v.number()) },
    handler: async (ctx, args) => {
      const limit = Math.min(Math.max(Math.trunc(args.limit ?? 5), 1), 20);
      return await ctx.db
        .query("loanActivity")
        .withIndex("by_loan", (q) => q.eq("loanId", args.loanId))
        .order("desc")
        .take(limit);
    },
  }),
};

/** Owner or borrower marks a loan returned; the tool becomes available. */
export const markReturned = mutation({
  args: { loanId: v.id("loans") },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);

    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new Error("Loan not found");
    }
    if (loan.ownerId !== user._id && loan.borrowerId !== user._id) {
      throw new Error("Only the owner or borrower can mark this loan returned");
    }
    if (loan.status === "returned") {
      throw new Error("Loan is already returned");
    }

    await ctx.db.patch(loan._id, {
      status: "returned",
      returnedAt: Date.now(),
    });
    await ctx.db.patch(loan.toolId, { status: "available" });
    await writeAudit(ctx, user._id, "loan.return", "loans", loan._id);
  },
});

/** Loans where the current user is the borrower. */
export const listMine = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .take(LIMITS.listPage);
    return await hydrate(ctx, loans);
  },
});

/** Loans on the current user's tools. */
export const listIncoming = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);
    const loans = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .take(LIMITS.listPage);
    return await hydrate(ctx, loans);
  },
});

import type { Doc } from "./_generated/dataModel";
import { v } from "convex/values";

import type { QueryCtx } from "./_generated/server";
import { mutation, query } from "./_generated/server";
import { LIMITS } from "./constants";
import { requireUser, writeAudit } from "./lib";

async function hydrate(ctx: QueryCtx, loans: Doc<"loans">[]) {
  return await Promise.all(
    loans.map(async (loan) => {
      const tool = await ctx.db.get(loan.toolId);
      const borrower = await ctx.db.get(loan.borrowerId);
      const owner = await ctx.db.get(loan.ownerId);
      return {
        _id: loan._id,
        toolName: tool?.name ?? "Unknown tool",
        borrowerName: borrower?.name ?? "Unknown neighbour",
        ownerName: owner?.name ?? "Unknown neighbour",
        startDate: loan.startDate,
        dueDate: loan.dueDate,
        status: loan.status,
        returnedAt: loan.returnedAt ?? null,
      };
    }),
  );
}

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

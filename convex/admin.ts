import { v } from "convex/values";

import { mutation, query } from "./_generated/server";
import { LIMITS } from "./constants";
import { requireAdmin, writeAudit } from "./lib";

type LoanWithActivity = {
  _id: string;
  toolName: string;
  borrowerName: string;
  ownerName: string;
  startDate: number;
  dueDate: number;
  status: "scheduled" | "active" | "overdue" | "returned";
  recentActivity: Array<{
    type: string;
    message: string;
    actor: string;
    createdAt: number;
  }>;
};

/** All users, for the admin panel. */
export const listUsers = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const users = await ctx.db
      .query("users")
      .order("desc")
      .take(LIMITS.listPage);
    return users.map((user) => ({
      _id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      trustedLender: user.trustedLender,
    }));
  },
});

/** All loans across the board, for the admin panel. */
export const listLoans = query({
  args: {},
  handler: async (ctx): Promise<LoanWithActivity[]> => {
    await requireAdmin(ctx);
    const loans = await ctx.db
      .query("loans")
      .order("desc")
      .take(LIMITS.listPage);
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
          toolName: tool?.name ?? "Removed tool",
          borrowerName: borrower?.name ?? "Unknown neighbour",
          ownerName: owner?.name ?? "Unknown neighbour",
          startDate: loan.startDate,
          dueDate: loan.dueDate,
          status: loan.status,
          recentActivity: activity.map((a) => ({
            type: a.type,
            message: a.message,
            actor: a.actor,
            createdAt: a.createdAt,
          })),
        };
      }),
    );
  },
});

/** Mark or unmark a lender as Trusted Lender. Admin only. */
export const setTrustedLender = mutation({
  args: { userId: v.id("users"), trusted: v.boolean() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const user = await ctx.db.get(args.userId);
    if (!user) {
      throw new Error("User not found");
    }
    await ctx.db.patch(user._id, { trustedLender: args.trusted });
    await writeAudit(
      ctx,
      admin._id,
      args.trusted ? "user.trust" : "user.untrust",
      "users",
      user._id,
    );
  },
});

/** Remove any listing. Admin only; refuses while a loan is open. */
export const removeTool = mutation({
  args: { toolId: v.id("tools") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const tool = await ctx.db.get(args.toolId);
    if (!tool) {
      throw new Error("Tool not found");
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
    await writeAudit(ctx, admin._id, "tool.adminDelete", "tools", tool._id);
  },
});

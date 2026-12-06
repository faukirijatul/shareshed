import { v } from "convex/values";

import { internalMutation, internalQuery } from "./_generated/server";

// ---- Overdue loans (called by n8n) ----

export const listOverdueLoans = internalQuery({
  args: {
    limit: v.number(),
    cursor: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const takeLimit = args.limit + 1;
    const raw = await ctx.db
      .query("loans")
      .withIndex("by_status_due", (q) => q.eq("status", "overdue"))
      .order("asc")
      .take(takeLimit);

    let start = 0;
    if (args.cursor) {
      while (start < raw.length && raw[start]._id !== args.cursor) {
        start++;
      }
      start++;
    }

    const page = raw.slice(start, start + args.limit);
    const hasMore = start + args.limit < raw.length;

    const loans = await Promise.all(
      page.map(async (loan) => {
        const tool = await ctx.db.get(loan.toolId);
        const borrower = await ctx.db.get(loan.borrowerId);
        return {
          loanId: loan._id,
          borrowerEmail: borrower?.email ?? "",
          toolName: tool?.name ?? "Unknown",
          dueDate: loan.dueDate,
        };
      }),
    );

    return {
      loans,
      nextCursor: hasMore ? page[page.length - 1]._id : null,
    };
  },
});

// ---- Idempotent reminder write-back (called by n8n) ----

export const recordReminder = internalMutation({
  args: {
    loanId: v.id("loans"),
    sentAt: v.number(),
    idempotencyKey: v.string(),
  },
  handler: async (ctx, args) => {
    const loan = await ctx.db.get(args.loanId);
    if (!loan) {
      throw new Error("Loan not found");
    }

    const today = new Date(args.sentAt);
    const todayStart = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
      0,
      0,
      0,
      0,
    ).getTime();

    if (loan.lastReminderAt && loan.lastReminderAt >= todayStart) {
      return;
    }

    await ctx.db.patch(loan._id, { lastReminderAt: args.sentAt });
    await ctx.db.insert("loanActivity", {
      loanId: loan._id,
      type: "reminder_sent",
      message: `Reminder sent for "${args.idempotencyKey}"`,
      actor: "system",
      createdAt: Date.now(),
    });
  },
});

// ---- Loan state transitions (called by cron) ----

export const transitionLoans = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const maxItems = 100;

    const scheduled = await ctx.db
      .query("loans")
      .withIndex("by_status_due", (q) =>
        q.eq("status", "scheduled").lte("dueDate", now),
      )
      .take(maxItems);

    for (const loan of scheduled) {
      await ctx.db.patch(loan._id, { status: "active" });
      await ctx.db.patch(loan.toolId, { status: "on_loan" });
      await ctx.db.insert("loanActivity", {
        loanId: loan._id,
        type: "loan_started",
        message: "Loan started (scheduled → active)",
        actor: "system",
        createdAt: Date.now(),
      });
    }

    const active = await ctx.db
      .query("loans")
      .withIndex("by_status_due", (q) =>
        q.eq("status", "active").lte("dueDate", now),
      )
      .take(maxItems);

    for (const loan of active) {
      await ctx.db.patch(loan._id, { status: "overdue" });
      await ctx.db.insert("loanActivity", {
        loanId: loan._id,
        type: "loan_overdue",
        message: "Loan became overdue",
        actor: "system",
        createdAt: Date.now(),
      });
    }
  },
});

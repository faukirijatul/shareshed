import { v } from "convex/values";
import type { Id } from "./_generated/dataModel";
import { env, mutation, query } from "./_generated/server";
import { requireIdentity, requireUser } from "./lib";

function isAdminEmail(email: string): boolean {
  if (!email) {
    return false;
  }
  const admins = (env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.toLowerCase());
}

/**
 * Provision the Convex user document for the signed-in Clerk user. Idempotent:
 * called once after sign-in. Admins are bootstrapped from ADMIN_EMAILS.
 */
export const getOrCreate = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);
    const email = identity.email ?? "";
    const role = isAdminEmail(email) ? "admin" : "user";

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (existing) {
      if (role === "admin" && existing.role !== "admin") {
        await ctx.db.patch(existing._id, { role: "admin" });
      }
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      name: identity.name ?? "Unknown neighbour",
      email,
      role,
      trustedLender: false,
      createdAt: Date.now(),
    });
  },
});

/** The current user document, or null when signed out. */
export const current = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) {
      return null;
    }
    return await ctx.db
      .query("users")
      .withIndex("by_clerk", (q) => q.eq("clerkId", identity.subject))
      .unique();
  },
});

/**
 * Export the current user's own data (SECURITY.md §7, ROADMAP Phase 3).
 * Only data the caller owns or is party to. Partner identities are
 * redacted to display names with no email or clerkId.
 */
export const exportData = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireUser(ctx);

    const tools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .collect();

    type Partner = {
      id: string;
      name: string;
      role: string | null;
      trustedLender: boolean | null;
    };
    const partners: Record<string, Partner> = {};
    async function partner(id: Id<"users">, role: string): Promise<Partner> {
      const cached = partners[id];
      if (cached) return cached;
      const doc = await ctx.db.get(id);
      const p: Partner = {
        id,
        name: doc?.name ?? "Unknown neighbour",
        role,
        trustedLender: doc?.trustedLender ?? null,
      };
      partners[id] = p;
      return p;
    }

    const borrowerRequests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .collect();

    for (const r of borrowerRequests) {
      await partner(r.ownerId, "owner");
    }

    const incomingRequests = await ctx.db
      .query("borrowRequests")
      .withIndex("by_owner_status", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .collect();

    for (const r of incomingRequests) {
      await partner(r.borrowerId, "borrower");
    }

    const myLoansAsBorrower = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", user._id))
      .order("desc")
      .collect();

    for (const l of myLoansAsBorrower) {
      await partner(l.ownerId, "owner");
    }

    const myLoansAsOwner = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", user._id))
      .order("desc")
      .collect();

    for (const l of myLoansAsOwner) {
      await partner(l.borrowerId, "borrower");
    }

    async function loanActivity(loanId: Id<"loans">) {
      const rows = await ctx.db
        .query("loanActivity")
        .withIndex("by_loan", (q) => q.eq("loanId", loanId))
        .order("asc")
        .collect();
      return rows.map((a) => ({
        type: a.type,
        message: a.message,
        actor: a.actor,
        createdAt: a.createdAt,
      }));
    }

    const loansAsBorrower = await Promise.all(
      myLoansAsBorrower.map(async (l) => {
        const tool = await ctx.db.get(l.toolId);
        return {
          _id: l._id,
          toolId: l.toolId,
          toolName: tool?.name ?? null,
          owner: partners[l.ownerId],
          requestId: l.requestId,
          startDate: l.startDate,
          dueDate: l.dueDate,
          status: l.status,
          returnedAt: l.returnedAt ?? null,
          lastReminderAt: l.lastReminderAt ?? null,
          activity: await loanActivity(l._id),
        };
      }),
    );

    const loansAsOwner = await Promise.all(
      myLoansAsOwner.map(async (l) => {
        const tool = await ctx.db.get(l.toolId);
        return {
          _id: l._id,
          toolId: l.toolId,
          toolName: tool?.name ?? null,
          borrower: partners[l.borrowerId],
          requestId: l.requestId,
          startDate: l.startDate,
          dueDate: l.dueDate,
          status: l.status,
          returnedAt: l.returnedAt ?? null,
          lastReminderAt: l.lastReminderAt ?? null,
          activity: await loanActivity(l._id),
        };
      }),
    );

    return {
      exportedAt: Date.now(),
      user: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        trustedLender: user.trustedLender,
        createdAt: user.createdAt,
      },
      tools: tools.map((t) => ({
        _id: t._id,
        name: t.name,
        category: t.category,
        condition: t.condition,
        description: t.description,
        status: t.status,
        imageKey: t.imageKey ?? null,
        createdAt: t.createdAt,
      })),
      requestsAsBorrower: borrowerRequests.map((r) => ({
        _id: r._id,
        toolId: r.toolId,
        owner: partners[r.ownerId],
        startDate: r.startDate,
        endDate: r.endDate,
        status: r.status,
        createdAt: r.createdAt,
        decidedAt: r.decidedAt ?? null,
      })),
      requestsAsOwner: incomingRequests.map((r) => ({
        _id: r._id,
        toolId: r.toolId,
        borrower: partners[r.borrowerId],
        startDate: r.startDate,
        endDate: r.endDate,
        status: r.status,
        createdAt: r.createdAt,
        decidedAt: r.decidedAt ?? null,
      })),
      loansAsBorrower,
      loansAsOwner,
    };
  },
});

/** Soft-deleted placeholder users: partner names still render, PII never leaks. */
const DELETED_NAME = "Deleted user";

/**
 * Delete the current user's Convex data (SECURITY.md §7, ROADMAP Phase 3).
 *
 * This removes Convex-side personal data only. Sign-in is managed by Clerk
 * and must be deleted separately in Clerk — after this mutation the user
 * should sign out at once; a fresh sign-in would provision a new profile.
 *
 * Order matters for referential integrity inside one transaction:
 * 1. Block while a non-returned loan is open.
 * 2. Scrub personal fields from any other user who shares a loan with the
 *    caller: name/email are rewritten to redacted placeholders so the
 *    borrower's or owner's history keeps a display label without PII.
 * 3. Cancel pending requests where the caller is borrower or owner.
 * 4. Delete caller-owned tools and their leftover requests only when no
 *    open loan exists (checked above).
 * 5. Delete the user's auditLogs rows.
 * 6. Delete the user document itself, then write a terminal audit entry
 *    anchored to the deleted user's id (actor = self). The audit row
 *    intentionally outlives the user row for accountability.
 */
export const deleteMyData = mutation({
  args: { confirm: v.literal(true) },
  handler: async (ctx, args) => {
    const user = await requireUser(ctx);
    if (args.confirm !== true) {
      throw new Error("Confirmation required");
    }
    const userId = user._id;

    // 1. Refuse while any loan involving the user is still open (any
    // direction). The tool is locked mid-loan; deletion must wait.
    const openAsBorrower = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", userId))
      .filter((q) => q.neq(q.field("status"), "returned"))
      .take(1);
    if (openAsBorrower.length > 0) {
      throw new Error("Return borrowed tools before deleting your account");
    }
    const openAsOwner = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .filter((q) => q.neq(q.field("status"), "returned"))
      .take(1);
    if (openAsOwner.length > 0) {
      throw new Error(
        "You have tools on loan. Wait for them to be returned before deleting your account",
      );
    }

    // Collect every loan involving the user *before* scrubbing peers, so
    // the scrub list is stable regardless of later writes.
    const allLoansAsBorrower = await ctx.db
      .query("loans")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", userId))
      .collect();
    const allLoansAsOwner = await ctx.db
      .query("loans")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();
    const allLoanIds = new Set<string>();
    for (const l of [...allLoansAsBorrower, ...allLoansAsOwner]) {
      allLoanIds.add(l._id);
    }

    // 2. Anonymize the caller's own identity fields before any further
    // writes, so no loan row or request still reachable during this
    // transaction exposes the raw PII after mutation start. Peer rows
    // are never patched here — scrubbing a peer's own name/email would
    // erase their identity and is out of scope.
    await ctx.db.patch(userId, {
      name: DELETED_NAME,
      email: "deleted@shareshed.invalid",
    });

    // 3a. Cancel pending outgoing requests (caller as borrower).
    const outgoing = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrower", (q) => q.eq("borrowerId", userId))
      .collect();
    for (const r of outgoing) {
      if (r.status === "pending") {
        await ctx.db.patch(r._id, {
          status: "cancelled",
          decidedAt: Date.now(),
        });
      }
    }

    // 3b. Cancel pending incoming requests (caller as owner).
    const incoming = await ctx.db
      .query("borrowRequests")
      .withIndex("by_owner_status", (q) => q.eq("ownerId", userId))
      .collect();
    for (const r of incoming) {
      if (r.status === "pending") {
        await ctx.db.patch(r._id, {
          status: "cancelled",
          decidedAt: Date.now(),
        });
      }
    }

    // 4. Delete own tools and any leftover requests on them. Loans on
    // these tools were returned (step 1), so deletion is safe. Loan rows
    // involving the caller are also removed to purge their PII linkage;
    // loanActivity for those loans goes with them.
    const ownTools = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", userId))
      .collect();
    for (const tool of ownTools) {
      const toolRequests = await ctx.db
        .query("borrowRequests")
        .withIndex("by_tool", (q) => q.eq("toolId", tool._id))
        .collect();
      for (const r of toolRequests) {
        await ctx.db.delete(r._id);
      }
      await ctx.db.delete(tool._id);
    }

    // Any borrowRequests where the caller is the borrower but the tool
    // belongs to someone else: remove so the borrower link goes away.
    for (const r of outgoing) {
      const still = await ctx.db.get(r._id);
      if (still) {
        await ctx.db.delete(r._id);
      }
    }

    // Delete loan rows involving the caller (all are returned by step 1)
    // and their activity, so no personal history lingers.
    for (const loanId of allLoanIds) {
      const id = loanId as Id<"loans">;
      const activity = await ctx.db
        .query("loanActivity")
        .withIndex("by_loan", (q) => q.eq("loanId", id))
        .collect();
      for (const a of activity) {
        await ctx.db.delete(a._id);
      }
      const loan = await ctx.db.get(id);
      if (loan) {
        await ctx.db.delete(id);
      }
    }

    // 5. Delete the user's auditLogs rows (actorId = self).
    const auditRows = await ctx.db
      .query("auditLogs")
      .withIndex("by_actor", (q) => q.eq("actorId", userId))
      .collect();
    for (const row of auditRows) {
      await ctx.db.delete(row._id);
    }

    // 6. Delete the user document, then leave a terminal audit entry
    // anchored to the deleted id for accountability. Audit rows are
    // intentionally retained (SECURITY.md §9) with entity="users".
    await ctx.db.delete(userId);
    await ctx.db.insert("auditLogs", {
      actorId: userId,
      action: "user.delete",
      entity: "users",
      entityId: userId,
      createdAt: Date.now(),
    });
  },
});

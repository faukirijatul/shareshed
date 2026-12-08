import type { Doc, Id } from "./_generated/dataModel";
import type { ActionCtx, MutationCtx, QueryCtx } from "./_generated/server";

/** Read the verified Clerk identity or throw. Never trust a client-sent id. */
export async function requireIdentity(ctx: QueryCtx | MutationCtx | ActionCtx) {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) {
    throw new Error("Not authenticated");
  }
  return identity;
}

/** Resolve the current user document, or throw if the profile is missing. */
export async function requireUser(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const identity = await requireIdentity(ctx);
  const user = await ctx.db
    .query("users")
    .withIndex("by_clerk", (q) => q.eq("clerkId", identity.subject))
    .unique();
  if (!user) {
    throw new Error("Profile not provisioned yet");
  }
  return user;
}

/** Resolve the current user and require the admin role. */
export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await requireUser(ctx);
  if (user.role !== "admin") {
    throw new Error("Admin only");
  }
  return user;
}

/** Append an audit entry. See docs/DATABASE.md rule 6. */
export async function writeAudit(
  ctx: MutationCtx,
  actorId: Id<"users">,
  action: string,
  entity: string,
  entityId: string,
) {
  await ctx.db.insert("auditLogs", {
    actorId,
    action,
    entity,
    entityId,
    createdAt: Date.now(),
  });
}

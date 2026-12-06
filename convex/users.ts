import { env, mutation, query } from "./_generated/server";
import { requireIdentity } from "./lib";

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

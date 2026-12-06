import { mutation, query } from "./_generated/server";
import { requireIdentity } from "./lib";

/**
 * Provision the Convex user document for the signed-in Clerk user. Idempotent:
 * called once after sign-in. See docs/DATABASE.md section 2.1.
 */
export const getOrCreate = mutation({
  args: {},
  handler: async (ctx) => {
    const identity = await requireIdentity(ctx);

    const existing = await ctx.db
      .query("users")
      .withIndex("by_clerk", (q) => q.eq("clerkId", identity.subject))
      .unique();
    if (existing) {
      return existing._id;
    }

    return await ctx.db.insert("users", {
      clerkId: identity.subject,
      name: identity.name ?? "Unknown neighbour",
      email: identity.email ?? "",
      role: "user",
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

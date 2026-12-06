import { internalMutation } from "./_generated/server";

// Demo data for exercising the app + automation. Idempotent: safe to re-run.
// Run with: npx convex run seed:demo
const DEMO_OWNER_CLERK_ID = "seed|demo-neighbor";

const DEMO_TOOLS = [
  {
    name: "Cordless Drill",
    category: "power tools",
    condition: "good",
    description: "18V cordless drill with two batteries and a bit set.",
  },
  {
    name: "Push Lawn Mower",
    category: "garden",
    condition: "fair",
    description: "Reliable push mower, sharpened blades last season.",
  },
  {
    name: "4-Person Tent",
    category: "camping",
    condition: "like-new",
    description: "Waterproof 4-person tent, used twice.",
  },
];

export const demo = internalMutation({
  args: {},
  handler: async (ctx) => {
    const existingOwner = await ctx.db
      .query("users")
      .withIndex("by_clerk", (q) => q.eq("clerkId", DEMO_OWNER_CLERK_ID))
      .unique();

    const ownerId =
      existingOwner?._id ??
      (await ctx.db.insert("users", {
        clerkId: DEMO_OWNER_CLERK_ID,
        name: "Demo Neighbor",
        email: "demo.neighbor@example.com",
        role: "user",
        trustedLender: true,
        createdAt: Date.now(),
      }));

    const owned = await ctx.db
      .query("tools")
      .withIndex("by_owner", (q) => q.eq("ownerId", ownerId))
      .collect();
    const names = new Set(owned.map((tool) => tool.name));

    for (const tool of DEMO_TOOLS) {
      if (!names.has(tool.name)) {
        await ctx.db.insert("tools", {
          ownerId,
          name: tool.name,
          category: tool.category,
          condition: tool.condition,
          description: tool.description,
          status: "available",
          createdAt: Date.now(),
        });
      }
    }

    return { ownerId, tools: DEMO_TOOLS.map((t) => t.name) };
  },
});

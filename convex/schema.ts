import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

// See docs/DATABASE.md.
export default defineSchema({
  users: defineTable({
    clerkId: v.string(),
    name: v.string(),
    email: v.string(),
    role: v.union(v.literal("user"), v.literal("admin")),
    trustedLender: v.boolean(),
    createdAt: v.number(),
  })
    .index("by_clerk", ["clerkId"])
    .index("by_role", ["role"]),

  tools: defineTable({
    ownerId: v.id("users"),
    name: v.string(),
    category: v.string(),
    condition: v.string(),
    description: v.string(),
    status: v.union(
      v.literal("available"),
      v.literal("reserved"),
      v.literal("on_loan"),
    ),
    imageKey: v.optional(v.string()),
    createdAt: v.number(),
  })
    .index("by_owner", ["ownerId"])
    .index("by_category", ["category"])
    .index("by_status", ["status"]),

  borrowRequests: defineTable({
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    ownerId: v.id("users"),
    startDate: v.number(),
    endDate: v.number(),
    status: v.union(
      v.literal("pending"),
      v.literal("approved"),
      v.literal("declined"),
      v.literal("cancelled"),
    ),
    createdAt: v.number(),
    decidedAt: v.optional(v.number()),
  })
    .index("by_owner_status", ["ownerId", "status"])
    .index("by_borrower", ["borrowerId"])
    .index("by_tool", ["toolId"]),

  loans: defineTable({
    requestId: v.id("borrowRequests"),
    toolId: v.id("tools"),
    borrowerId: v.id("users"),
    ownerId: v.id("users"),
    startDate: v.number(),
    dueDate: v.number(),
    status: v.union(
      v.literal("scheduled"),
      v.literal("active"),
      v.literal("overdue"),
      v.literal("returned"),
    ),
    returnedAt: v.optional(v.number()),
    lastReminderAt: v.optional(v.number()),
  })
    .index("by_owner", ["ownerId"])
    .index("by_borrower", ["borrowerId"])
    .index("by_tool", ["toolId"])
    .index("by_request", ["requestId"])
    .index("by_status_due", ["status", "dueDate"]),

  loanActivity: defineTable({
    loanId: v.id("loans"),
    type: v.string(),
    message: v.string(),
    actor: v.string(),
    createdAt: v.number(),
  }).index("by_loan", ["loanId", "createdAt"]),

  auditLogs: defineTable({
    actorId: v.id("users"),
    action: v.string(),
    entity: v.string(),
    entityId: v.string(),
    meta: v.optional(v.any()),
    createdAt: v.number(),
  })
    .index("by_actor", ["actorId"])
    .index("by_entity", ["entity", "entityId"]),
});

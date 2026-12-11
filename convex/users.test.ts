// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");

const ME = { subject: "clerk_me", email: "me@example.com", name: "Me User" };
const PEER = {
  subject: "clerk_peer",
  email: "peer@example.com",
  name: "Peer User",
};

async function seedUser(
  t: ReturnType<typeof convexTest>,
  clerkId: string,
  name: string,
  email: string,
) {
  return t.run(async (ctx) => {
    return ctx.db.insert("users", {
      clerkId,
      name,
      email,
      role: "user",
      trustedLender: false,
      createdAt: Date.now(),
    });
  });
}

async function seedTool(
  t: ReturnType<typeof convexTest>,
  ownerId: string,
  overrides: {
    name?: string;
    status?: "available" | "reserved" | "on_loan";
  } = {},
) {
  return t.run(async (ctx) => {
    return ctx.db.insert("tools", {
      ownerId: ownerId as never,
      name: overrides.name ?? "Cordless Drill",
      category: "power",
      condition: "good",
      description: "A handy drill",
      status: overrides.status ?? "available",
      createdAt: Date.now(),
    });
  });
}

describe("users exportData", () => {
  it("exports own profile and tools without leaking partner email", async () => {
    const t = convexTest(schema, modules);
    const meId = await seedUser(t, ME.subject, ME.name, ME.email);
    const peerId = await seedUser(t, PEER.subject, PEER.name, PEER.email);
    const toolId = await seedTool(t, meId, { name: "Hammer" });
    await t.run(async (ctx) => {
      await ctx.db.insert("borrowRequests", {
        toolId,
        borrowerId: peerId,
        ownerId: meId,
        startDate: Date.now(),
        endDate: Date.now() + 86_400_000,
        status: "pending",
        createdAt: Date.now(),
      });
    });

    const data = await t.withIdentity(ME).query(api.users.exportData);
    expect(data.user.name).toBe("Me User");
    expect(data.tools).toHaveLength(1);
    expect(data.tools[0].name).toBe("Hammer");
    expect(data.requestsAsOwner).toHaveLength(1);
    expect(data.requestsAsOwner[0].borrower.name).toBe("Peer User");
    // Partner email and clerkId must never appear in the export payload.
    const serialized = JSON.stringify(data);
    expect(serialized).not.toContain("peer@example.com");
    expect(serialized).not.toContain("clerk_peer");
  });

  it("throws when unauthenticated", async () => {
    const t = convexTest(schema, modules);
    await expect(t.query(api.users.exportData)).rejects.toThrow();
  });
});

describe("users deleteMyData", () => {
  it("deletes user, own tools, requests and audit rows; keeps terminal audit", async () => {
    const t = convexTest(schema, modules);
    const meId = await seedUser(t, ME.subject, ME.name, ME.email);
    await seedTool(t, meId, { name: "Ladder" });
    await t.run(async (ctx) => {
      await ctx.db.insert("auditLogs", {
        actorId: meId,
        action: "tool.create",
        entity: "tools",
        entityId: "fake",
        createdAt: Date.now(),
      });
    });

    await t
      .withIdentity(ME)
      .mutation(api.users.deleteMyData, { confirm: true });

    const remaining = await t.run(async (ctx) => ctx.db.get(meId));
    expect(remaining).toBeNull();

    const audits = await t.run(async (ctx) =>
      ctx.db.query("auditLogs").collect(),
    );
    expect(audits.some((a) => a.action === "user.delete")).toBe(true);
    // Earlier audit rows for this actor are gone.
    expect(audits.some((a) => a.action === "tool.create")).toBe(false);
  });

  it("refuses deletion while a borrowed tool is still on loan", async () => {
    const t = convexTest(schema, modules);
    const meId = await seedUser(t, ME.subject, ME.name, ME.email);
    const peerId = await seedUser(t, PEER.subject, PEER.name, PEER.email);
    const toolId = await seedTool(t, peerId, {
      name: "Saw",
      status: "on_loan",
    });
    await t.run(async (ctx) => {
      const requestId = await ctx.db.insert("borrowRequests", {
        toolId,
        borrowerId: meId,
        ownerId: peerId,
        startDate: Date.now(),
        endDate: Date.now() + 86_400_000,
        status: "approved",
        createdAt: Date.now(),
      });
      await ctx.db.insert("loans", {
        requestId,
        toolId,
        borrowerId: meId,
        ownerId: peerId,
        startDate: Date.now(),
        dueDate: Date.now() + 86_400_000,
        status: "active",
      });
    });

    await expect(
      t.withIdentity(ME).mutation(api.users.deleteMyData, { confirm: true }),
    ).rejects.toThrow(/Return borrowed tools/);
  });

  it("refuses deletion while own tools are still on loan", async () => {
    const t = convexTest(schema, modules);
    const meId = await seedUser(t, ME.subject, ME.name, ME.email);
    const peerId = await seedUser(t, PEER.subject, PEER.name, PEER.email);
    const toolId = await seedTool(t, meId, {
      name: "Drill",
      status: "on_loan",
    });
    await t.run(async (ctx) => {
      const requestId = await ctx.db.insert("borrowRequests", {
        toolId,
        borrowerId: peerId,
        ownerId: meId,
        startDate: Date.now(),
        endDate: Date.now() + 86_400_000,
        status: "approved",
        createdAt: Date.now(),
      });
      await ctx.db.insert("loans", {
        requestId,
        toolId,
        borrowerId: peerId,
        ownerId: meId,
        startDate: Date.now(),
        dueDate: Date.now() + 86_400_000,
        status: "active",
      });
    });

    await expect(
      t.withIdentity(ME).mutation(api.users.deleteMyData, { confirm: true }),
    ).rejects.toThrow(/tools on loan/);
  });
});

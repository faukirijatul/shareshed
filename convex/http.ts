import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { verifyWebhookRequest } from "./notify";
import type { Id } from "./_generated/dataModel";

const http = httpRouter();

// ---- GET /automation/overdueLoans ----
http.route({
  path: "/automation/overdueLoans",
  method: "GET",
  handler: httpAction(async (ctx, req) => {
    const timestamp = req.headers.get("x-shareshed-timestamp");
    const signature = req.headers.get("x-shareshed-signature");

    if (!(await verifyWebhookRequest(timestamp, signature, ""))) {
      return new Response("Unauthorized", { status: 401 });
    }

    const url = new URL(req.url);
    const limit = Math.min(
      Math.max(parseInt(url.searchParams.get("limit") ?? "100", 10), 1),
      500,
    );
    const cursor = url.searchParams.get("cursor");

    const result = await ctx.runQuery(internal.automation.listOverdueLoans, {
      limit,
      cursor: cursor ?? undefined,
    });

    return Response.json(result, { status: 200 });
  }),
});

// ---- POST /automation/recordReminder ----
http.route({
  path: "/automation/recordReminder",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const bodyText = await req.text();
    const timestamp = req.headers.get("x-shareshed-timestamp");
    const signature = req.headers.get("x-shareshed-signature");

    if (!(await verifyWebhookRequest(timestamp, signature, bodyText))) {
      return new Response("Unauthorized", { status: 401 });
    }

    let body: { loanId: string; sentAt: number; idempotencyKey: string };
    try {
      body = JSON.parse(bodyText);
      if (
        typeof body.loanId !== "string" ||
        typeof body.sentAt !== "number" ||
        typeof body.idempotencyKey !== "string"
      ) {
        return new Response("Bad request", { status: 400 });
      }
    } catch {
      return new Response("Bad request", { status: 400 });
    }

    const loanId = body.loanId as Id<"loans">;
    await ctx.runMutation(internal.automation.recordReminder, {
      loanId,
      sentAt: body.sentAt,
      idempotencyKey: body.idempotencyKey,
    });

    return new Response("OK", { status: 200 });
  }),
});

export default http;

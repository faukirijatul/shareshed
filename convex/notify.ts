import { v } from "convex/values";
import { env, internalMutation } from "./_generated/server";
import { signPayload, timingSafeEqual } from "./crypto";

const FIVE_MINUTES_S = 5 * 60;

/**
 * Scheduled mutation that POSTs a request-notification to the n8n webhook.
 * Catches errors so the scheduling mutation never rolls back.
 * Silently skips when SHARESHED_N8N_BASE_URL is not configured.
 */
export const handleEvent = internalMutation({
  args: {
    event: v.string(),
    requestId: v.string(),
    toolName: v.string(),
    ownerEmail: v.string(),
    borrowerEmail: v.string(),
    startDate: v.number(),
    endDate: v.number(),
  },
  handler: async (_ctx, args) => {
    const baseUrl = env.SHARESHED_N8N_BASE_URL;
    const secret = env.SHARESHED_WEBHOOK_SECRET;
    if (!baseUrl || !secret) {
      return;
    }

    const timestamp = Math.floor(Date.now() / 1000).toString();
    const payload = {
      event: args.event,
      requestId: args.requestId,
      toolName: args.toolName,
      ownerEmail: args.ownerEmail,
      borrowerEmail: args.borrowerEmail,
      startDate: args.startDate,
      endDate: args.endDate,
    };
    const rawBody = JSON.stringify(payload);

    try {
      const signature = await signPayload(secret, timestamp, rawBody);
      const response = await fetch(`${baseUrl}/webhook/shareshed/request`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-shareshed-timestamp": timestamp,
          "x-shareshed-signature": signature,
        },
        body: rawBody,
      });
      if (!response.ok) {
        console.error(
          `Workflow returned ${response.status} for event ${args.event}`,
        );
      }
    } catch (error) {
      console.error("Failed to notify workflow:", error);
    }
  },
});

/**
 * Verify an HMAC-signed request.
 * Returns true when the signature is valid and the timestamp is fresh (< 5 min).
 */
export async function verifyWebhookRequest(
  timestampHeader: string | null,
  signatureHeader: string | null,
  rawBody: string,
): Promise<boolean> {
  const secret = env.SHARESHED_WEBHOOK_SECRET;
  if (!secret || !timestampHeader || !signatureHeader) {
    return false;
  }

  const ts = parseInt(timestampHeader, 10);
  if (Number.isNaN(ts)) {
    return false;
  }

  const now = Math.floor(Date.now() / 1000);
  if (Math.abs(now - ts) > FIVE_MINUTES_S) {
    return false;
  }

  const expected = await signPayload(secret, timestampHeader, rawBody);
  return timingSafeEqual(expected, signatureHeader);
}

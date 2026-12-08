import { v } from "convex/values";

import { env } from "./_generated/server";
import { action } from "./_generated/server";
import { signPayload } from "./crypto";
import { requireIdentity } from "./lib";

type AssistResult = { category: string; description: string };
type PresignResult = { uploadUrl: string; key: string; expiresIn: number };

/**
 * Sign and POST to the AWS Lambda (API Gateway). Uses the same canonical HMAC
 * scheme as the n8n integration, with a separate secret. See docs/API.md §7.
 */
async function callLambda<T>(
  path: string,
  body: Record<string, unknown>,
): Promise<T> {
  const baseUrl = env.SHARESHED_AWS_API_URL;
  const secret = env.SHARESHED_LAMBDA_SECRET;
  if (!baseUrl || !secret) {
    throw new Error("The AWS integration is not configured");
  }

  const timestamp = Math.floor(Date.now() / 1000).toString();
  const rawBody = JSON.stringify(body);
  const signature = await signPayload(secret, timestamp, rawBody);

  const response = await fetch(`${baseUrl}${path}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-shareshed-timestamp": timestamp,
      "x-shareshed-signature": signature,
    },
    body: rawBody,
  });

  const text = await response.text();
  let data: unknown = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = {};
  }

  if (!response.ok) {
    const message =
      (data as { error?: { message?: string } })?.error?.message ??
      `AWS request failed (${response.status})`;
    throw new Error(message);
  }
  return data as T;
}

/** Suggest a category and a short description from a note (Bedrock). */
export const suggest = action({
  args: { note: v.string() },
  handler: async (ctx, args): Promise<AssistResult> => {
    await requireIdentity(ctx);
    return await callLambda<AssistResult>("/ai/assist", { note: args.note });
  },
});

/** Get a short-lived presigned PUT URL for a tool image. */
export const presignUpload = action({
  args: { contentType: v.string() },
  handler: async (ctx, args): Promise<PresignResult> => {
    await requireIdentity(ctx);
    return await callLambda<PresignResult>("/images/presign", {
      contentType: args.contentType,
    });
  },
});

import type {
  APIGatewayProxyEventV2,
  APIGatewayProxyStructuredResultV2,
} from "aws-lambda";

import { activity } from "./activity";
import { assist } from "./assist";
import { error } from "./http";
import { presign } from "./presign";
import { getHmacSecret } from "./secret";
import { verifySignature } from "./verify";

/**
 * Single Lambda behind the HTTP API. Every route is HMAC-protected: Convex
 * actions sign with SHARESHED_LAMBDA_SECRET (the same canonical formula as the
 * n8n integration), so the Lambda has no public, unauthenticated surface.
 */
export async function handler(
  event: APIGatewayProxyEventV2,
): Promise<APIGatewayProxyStructuredResultV2> {
  const method = event.requestContext?.http?.method ?? "";
  const path = event.rawPath ?? "";
  const headers = (event.headers ?? {}) as Record<string, string | undefined>;
  const rawBody = event.isBase64Encoded
    ? Buffer.from(event.body ?? "", "base64").toString("utf8")
    : (event.body ?? "");

  if (method !== "POST") {
    return error(405, "METHOD_NOT_ALLOWED", "Only POST is supported");
  }

  const secret = await getHmacSecret();
  const authorized = verifySignature(
    secret,
    headers["x-shareshed-timestamp"],
    headers["x-shareshed-signature"],
    rawBody,
  );
  if (!authorized) {
    return error(401, "UNAUTHENTICATED", "Invalid or stale signature");
  }

  try {
    switch (path) {
      case "/ai/assist":
        return await assist(rawBody);
      case "/images/presign":
        return await presign(rawBody);
      case "/activity":
        return await activity(rawBody);
      default:
        return error(404, "NOT_FOUND", "Unknown route");
    }
  } catch (err) {
    // Log without PII: route and message only.
    console.error("handler_error", { path, message: (err as Error).message });
    return error(500, "INTERNAL", "Internal error");
  }
}

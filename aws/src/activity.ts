import { DynamoDBClient } from "@aws-sdk/client-dynamodb";
import { DynamoDBDocumentClient, PutCommand } from "@aws-sdk/lib-dynamodb";

import { error, json } from "./http";

const TTL_DAYS = 90;
const MAX_KEY_LENGTH = 200;

const doc = DynamoDBDocumentClient.from(new DynamoDBClient({}));

/**
 * POST /activity — idempotent write of automation activity.
 * Idempotency comes from the compound key: a repeated pk + sk is rejected by
 * the condition, so retries never create a duplicate row.
 */
export async function activity(rawBody: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return error(400, "VALIDATION", "Body must be JSON");
  }

  const { loanId, type, eventKey } = (parsed ?? {}) as {
    loanId?: unknown;
    type?: unknown;
    eventKey?: unknown;
  };

  if (typeof loanId !== "string" || loanId.length === 0) {
    return error(400, "VALIDATION", "loanId is required");
  }
  if (typeof type !== "string" || type.length === 0) {
    return error(400, "VALIDATION", "type is required");
  }
  if (
    typeof eventKey !== "string" ||
    eventKey.length === 0 ||
    eventKey.length > MAX_KEY_LENGTH
  ) {
    return error(400, "VALIDATION", "eventKey is required");
  }

  const table = process.env.ACTIVITY_TABLE;
  if (!table) {
    throw new Error("ACTIVITY_TABLE is not set");
  }

  const now = Date.now();
  const item = {
    pk: `LOAN#${loanId}`,
    sk: eventKey,
    type,
    createdAt: new Date(now).toISOString(),
    ttl: Math.floor(now / 1000) + TTL_DAYS * 24 * 60 * 60,
  };

  try {
    await doc.send(
      new PutCommand({
        TableName: table,
        Item: item,
        ConditionExpression: "attribute_not_exists(pk)",
      }),
    );
    return json(200, { ok: true, duplicate: false });
  } catch (err) {
    if ((err as { name?: string }).name === "ConditionalCheckFailedException") {
      return json(200, { ok: true, duplicate: true });
    }
    throw err;
  }
}

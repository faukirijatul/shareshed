import type { APIGatewayProxyStructuredResultV2 } from "aws-lambda";

/** JSON response helper for API Gateway HTTP API (payload v2). */
export function json(
  statusCode: number,
  body: unknown,
): APIGatewayProxyStructuredResultV2 {
  return {
    statusCode,
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  };
}

/** Stable error shape, matching docs/API.md section 8. */
export function error(
  statusCode: number,
  code: string,
  message: string,
): APIGatewayProxyStructuredResultV2 {
  return json(statusCode, { error: { code, message } });
}

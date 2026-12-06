const encoder = new TextEncoder();

/** HMAC-SHA256 returning a lowercase hex string. Uses Web Crypto (works in default runtime). */
export async function hmacSha256Hex(
  secret: string,
  data: string,
): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    encoder.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    { name: "HMAC", hash: "SHA-256" },
    key,
    encoder.encode(data),
  );
  return hex(new Uint8Array(signature));
}

/**
 * Build the canonical header value per AUTOMATION.md §4:
 *   signature = HMAC_SHA256(secret, timestamp + "." + rawBody)
 *   header    = "sha256=" + hex(signature)
 */
export async function signPayload(
  secret: string,
  timestamp: string,
  rawBody: string,
): Promise<string> {
  const sig = await hmacSha256Hex(secret, timestamp + "." + rawBody);
  return "sha256=" + sig;
}

/** Constant-time string comparison to prevent timing attacks. */
export function timingSafeEqual(a: string, b: string): boolean {
  let result = a.length ^ b.length;
  for (let i = 0; i < (a.length < b.length ? a.length : b.length); i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

function hex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

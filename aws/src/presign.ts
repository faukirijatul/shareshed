import { randomUUID } from "node:crypto";

import { PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { error, json } from "./http";

const CONTENT_TYPES: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const EXPIRES_IN_SECONDS = 300;

/** POST /images/presign — short-lived presigned PUT URL for a tool image. */
export async function presign(rawBody: string) {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawBody);
  } catch {
    return error(400, "VALIDATION", "Body must be JSON");
  }

  const contentType = (parsed as { contentType?: unknown })?.contentType;
  if (typeof contentType !== "string" || !(contentType in CONTENT_TYPES)) {
    return error(
      400,
      "VALIDATION",
      "contentType must be image/jpeg, image/png, or image/webp",
    );
  }

  const bucket = process.env.IMAGE_BUCKET;
  if (!bucket) {
    throw new Error("IMAGE_BUCKET is not set");
  }
  const prefix = process.env.IMAGE_PREFIX ?? "tools/";

  const key = `${prefix}${randomUUID()}.${CONTENT_TYPES[contentType]}`;
  const client = new S3Client({});
  const uploadUrl = await getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
    }),
    { expiresIn: EXPIRES_IN_SECONDS },
  );

  return json(200, { uploadUrl, key, expiresIn: EXPIRES_IN_SECONDS });
}

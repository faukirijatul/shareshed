import { SSMClient, GetParameterCommand } from "@aws-sdk/client-ssm";

let cachedSecret: string | undefined;

/** Read (and cache) the HMAC secret from SSM Parameter Store. */
export async function getHmacSecret(): Promise<string> {
  if (cachedSecret !== undefined) {
    return cachedSecret;
  }
  const name = process.env.SSM_SECRET_PARAM;
  if (!name) {
    throw new Error("SSM_SECRET_PARAM is not set");
  }
  const client = new SSMClient({});
  const result = await client.send(
    new GetParameterCommand({ Name: name, WithDecryption: true }),
  );
  cachedSecret = result.Parameter?.Value ?? "";
  return cachedSecret;
}

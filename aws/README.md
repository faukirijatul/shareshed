# AWS Lambda — ShareShed AI/image/activity API

A single Lambda behind an API Gateway HTTP API. It handles three HMAC-protected
routes and has no public, unauthenticated surface.

| Method | Path | Handler |
|---|---|---|
| POST | `/ai/assist` | `src/assist.ts` — guardrailed Bedrock suggestion |
| POST | `/images/presign` | `src/presign.ts` — presigned S3 PUT URL |
| POST | `/activity` | `src/activity.ts` — idempotent DynamoDB write |

## How it is secured

Every request must carry `x-shareshed-timestamp` and `x-shareshed-signature`.
The signature is the canonical HMAC-SHA256 over `timestamp + "." + rawBody`
(docs/AUTOMATION.md §5), using the secret stored in SSM Parameter Store. Convex
actions sign with the same secret, so only the backend can call the Lambda.

## Build

```bash
pnpm build:lambda      # bundles src into dist/index.mjs with esbuild
pnpm typecheck:lambda  # tsc -p aws/tsconfig.json
```

Terraform zips `aws/dist/` (see `../infra/lambda.tf`), so build before
`terraform plan`/`apply`.

## Guardrails

- `/ai/assist`: note is required, 1–280 chars; Bedrock call has an 8s client
  timeout; the model must return JSON; the category is validated against the
  app's enum (falls back to `other`); the description is capped at 300 chars;
  logs contain sizes only, never content.
- `/images/presign`: only `image/jpeg`, `image/png`, `image/webp`; keys are
  server-generated UUIDs under the configured prefix; URLs expire in 5 minutes.
- `/activity`: idempotent by `pk` + `sk` (`LOAN#<loanId>` / `<eventKey>`); a
  duplicate write is rejected by the condition and reported, never duplicated.

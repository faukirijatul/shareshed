# Roadmap — ShareShed

Version: 1.0 · Status: Draft

This roadmap is written for a single developer. Each phase ends with a shippable
increment. The first phase doubles as a take-home assignment deliverable.

## 1. Phase 0 — Foundations

- [x] Create the repository and Next.js (App Router) + TypeScript + Tailwind scaffold.
- [x] Initialize Convex and commit the generated client.
- [x] Integrate Clerk and protect the authenticated area.
- [x] Add Zod validation helpers in `lib/`.
- [x] Add CI: lint, typecheck, and tests on every pull request.
- [x] Add Sentry to the frontend and to Convex actions.
- [x] Add `.env.example` and document every variable.

**Done when:** a signed-in user can reach an empty protected page, CI is green,
and errors appear in Sentry.

## 2. Phase 1 — MVP (assignment deliverable)

### 2.1 Public experience
- [x] Landing page with the tagline "Borrow what you need. Lend what you don't."
- [x] Read-only list of available tools (name and category only, no owner details).
- [x] "Sign in to lend or borrow" button wired to Clerk.

### 2.2 Authenticated experience
- [x] List a tool: name, category, condition, short description.
- [x] Request to borrow a tool for a date range.
- [x] Approve or decline requests on your own tools.
- [x] Mark a loan as returned.
- [x] Views: all tools (filter by category), My listings, My requests, Incoming requests.

### 2.3 Roles and rules
- [x] `admin`: remove any listing, view all loans, mark a lender as Trusted Lender.
- [x] `user`: create, edit, and delete only their own listings; act only on requests
      involving their own tools or their own borrowing.
- [x] Enforce all of the above in Convex functions, not only in the UI.

### 2.4 Automation
- [x] n8n workflow: request notification on create/status change (Convex calls a webhook).
- [x] n8n workflow: daily overdue reminders from a Convex HTTP endpoint, with write-back.
- [x] HMAC-sign webhook payloads and verify on receipt.
- [x] Idempotent write-backs so retries do not duplicate records.
- [x] Retries and an error workflow so failures are visible.

**Process (full guide in [AUTOMATION.md](./docs/AUTOMATION.md) §6):**

1. Set the Convex deployment env vars: `SHARESHED_WEBHOOK_SECRET` and
   `SHARESHED_N8N_BASE_URL` (`npx convex env set ...`).
2. Run n8n from `automation/docker-compose.yml` and expose it over HTTPS —
   Cloudflare Tunnel for local development, or an Oracle/GCP Always-Free VM for
   an always-on host.
3. Import the three JSON files from `automation/workflows/` into n8n and activate
   them. The compose file already sets `NODE_FUNCTION_ALLOW_BUILTIN=crypto` and
   `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` (both required by the Code nodes).
4. Verify the webhook contract (HMAC + freshness):
   - valid signature → `200 {"ok":true}`
   - bad signature → `401 Signature mismatch`
   - stale timestamp → `401 Stale timestamp`
5. Verify overdue reminders by running the schedule workflow: it signs a `GET`
   to `/automation/overdueLoans`, signs a `POST` per loan to
   `/automation/recordReminder`, and the write-back is idempotent per day.
6. Verify visibility: the Error handler workflow records any failure (it caught
   the pre-fix crypto error during the first run, proving the path works).

**Verified end to end** on the dev deployment: valid/invalid/stale webhooks and
both workflows (request notification and overdue reminders).

### 2.5 Deliverables
- [x] GitHub repository with source code.
- [x] Exported n8n workflow JSON files under `automation/`.
- [x] README covering setup, env vars, architecture, and security/data-minimization.
- [x] A short note on what would change for production.

**Done when:** all acceptance criteria in PRD.md section 7 pass, and the two
workflows run end to end.

## 3. Phase 2 — AWS layer (portfolio extension)

- [x] S3 bucket + CloudFront distribution for tool images.
- [x] Lambda + API Gateway (HTTP API) for the AI-assist endpoint.
- [x] AWS Bedrock (Nova Micro/Lite) with input validation, timeouts, and logging.
- [x] DynamoDB table for automation activity and idempotency keys.
- [x] Secrets in SSM Parameter Store (never in code).
- [x] Terraform for every resource above; `terraform plan` in CI.
- [x] CloudWatch log groups and a budget alert.

**Process (full guide in [infra/README.md](./infra/README.md)):**

1. `pnpm build:lambda` — bundles the Lambda with esbuild into `aws/dist/`.
2. `cd infra && cp terraform.tfvars.example terraform.tfvars` — set `budget_email`
   and the CORS origins.
3. `terraform init && terraform plan && terraform apply`.
4. Wire the outputs into Convex (server-side HMAC):
   `npx convex env set SHARESHED_LAMBDA_SECRET "$(terraform output -raw lambda_hmac_secret)"`
   and `npx convex env set SHARESHED_AWS_API_URL "$(terraform output -raw api_endpoint)"`.
5. Frontend flags (`.env.local`): `NEXT_PUBLIC_AWS_ENABLED=true` and
   `NEXT_PUBLIC_CLOUDFRONT_DOMAIN=<cloudfront_domain>`.

**Verified here:** `terraform init`/`validate`/`fmt -check`, `tsc` on the Lambda
(`pnpm typecheck:lambda`), and the app typecheck/lint/test. `terraform apply`
and enabling the Bedrock model run in the AWS account; CI validates always and
runs `terraform plan` when the `TF_PLAN` repo variable and AWS secrets are set.

**Done when:** images are served from CloudFront, the AI endpoint returns a
guarded suggestion, and `terraform apply` provisions everything from scratch.

## 4. Phase 3 — Polish and portfolio

- [x] Apply DESIGN_SYSTEM.md consistently: token-only colours (including the pill
      and badge tints), shared `components/ui` primitives (`Button`, `Card`,
      `Field`, `EmptyState`, `Toast`, `Container`), `ToolCard` / `RequestRow` /
      `CategoryBadge` / `StatusPill` / `DateRangePicker`, Inter + JetBrains Mono
      via `next/font`, the 1120px container, visible focus rings, labelled inputs,
      and local-timezone dates. See DESIGN_SYSTEM.md §5 for the component map.
- [x] Show recent automation activity on each loan ("Reminder sent 2 days ago").
      Implemented in `components/dashboard/loan-activity.tsx` (PR #43, `3b45d97`).
- [x] Data export and deletion path for users (see SECURITY.md §7).
- [ ] Write the case study: problem, architecture, security decisions, outcome.
- [ ] Deploy production and add the project to fauki.com.

## 5. Phase 4 — Stretch

- [ ] Cognito as an alternative admin auth to demonstrate AWS auth.
- [ ] Datadog dashboards (job lists it as a plus).
- [ ] Trusted Lender badge and its effect on request ranking.

## 6. Cost Discipline

| Resource | Plan | Expected cost |
|---|---|---|
| Frontend hosting | Vercel Hobby | $0 |
| Convex | Free tier | $0 |
| Clerk | Free tier | $0 |
| n8n | Oracle Cloud Always Free VM | $0 |
| Sentry | Free tier | $0 |
| AWS (S3, CloudFront, Lambda, API Gateway, DynamoDB, SSM, CloudWatch) | Free tier | $0* |
| Bedrock | Nova Micro/Lite | Cents |
| Domain | `shareshed.fauki.com` | $0 |

\* Verify the AWS free-tier window (some services are 12 months from account creation).
Never provision a NAT Gateway or an RDS instance for this project.

## 7. Definition of Done (per feature)

1. Code merged with review.
2. Validation on the server (Convex function or Lambda), not only the client.
3. Tests for the happy path and one failure path.
4. Documented in the relevant doc.
5. No new errors in Sentry for 24 hours after deploy.

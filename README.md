# ShareShed

A neighborhood tool-lending board. Neighbors list the tools they are willing to
lend, request to borrow from each other, and receive automated notifications and
reminders.

> "Borrow what you need. Lend what you don't."

> "ShareShed" is a working name. Replace the name, logo, and domain before
> launch, and make sure it does not conflict with a trademark registered with
> DJKI (Indonesia's IP office).

This project is developed by one person, Fauki Rijatul H.

**Status:** Phase 1 (MVP) is complete — public tool list, Clerk auth, list /
borrow / approve / return flows, RBAC enforced in Convex, and the n8n automation
(request notifications + daily overdue reminders) running end to end. The AWS
layer (Phase 2) is planned. See [ROADMAP.md](./ROADMAP.md).

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS v4 |
| Data + backend | Convex (schema, queries, mutations, actions, HTTP actions, crons) |
| Auth | Clerk |
| Validation | Zod |
| Automation | n8n (self-hosted) |
| Observability | Sentry |
| Tooling | pnpm, Vitest, ESLint, Prettier, GitHub Actions |

## Documents

| Document | Contents | Primary audience |
|---|---|---|
| [docs/PRD.md](./docs/PRD.md) | Product goals, personas, features, user flows, acceptance criteria, priorities | Product, stakeholders |
| [docs/DESIGN_SYSTEM.md](./docs/DESIGN_SYSTEM.md) | Colors, typography, spacing, components, accessibility | Design, frontend |
| [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) | System architecture, tech stack, infrastructure, non-functional requirements, repository layout | Engineering, DevOps |
| [docs/DATABASE.md](./docs/DATABASE.md) | Data schema, entities, relations, indexes, availability and loan rules | Backend, data |
| [docs/API.md](./docs/API.md) | Convex functions, HTTP endpoints, Lambda endpoints, n8n webhook contract | Frontend, backend, automation |
| [docs/AUTOMATION.md](./docs/AUTOMATION.md) | n8n workflows, signing, idempotency, retries, secrets, self-hosting | Backend, automation |
| [docs/SECURITY.md](./docs/SECURITY.md) | Auth, RBAC, OWASP mapping, secrets, encryption, privacy, auditability | Engineering, security |
| [docs/BRANCHING.md](./docs/BRANCHING.md) | Branch model, feature and hotfix flow, PR rules, branch protection | Engineering |
| [ROADMAP.md](./ROADMAP.md) | Phases, milestones, solo development plan, Definition of Done | Owner, product |

## Recommended Reading Order

1. PRD.md to understand what is being built and for whom.
2. ARCHITECTURE.md to understand how the system is organized.
3. DATABASE.md and API.md as the technical contracts.
4. AUTOMATION.md before building the n8n workflows.
5. SECURITY.md before shipping anything to production.
6. DESIGN_SYSTEM.md when building UI components.
7. ROADMAP.md for planning.
8. BRANCHING.md before opening your first pull request.

## Getting Started

### Prerequisites

- Node.js 22+ and `pnpm`
- A [Clerk](https://dashboard.clerk.com) application (free tier)
- Docker, for the optional n8n automation host

### 1. Install and configure

```bash
pnpm install
cp .env.example .env.local      # then fill in the values (see Environment Variables)
```

### 2. Auth (Clerk)

Create an application in the Clerk dashboard and copy the publishable and secret
keys into `.env.local`. The app uses the Next.js `proxy.ts` middleware and the
`<Show when="signed-in">` component (Clerk Core 3).

### 3. Backend (Convex)

```bash
npx convex dev                  # creates the deployment, generates convex/_generated, syncs functions
```

Set the Convex deployment environment variables (these live on the deployment,
not in `.env.local`):

```bash
npx convex env set CLERK_JWT_ISSUER_DOMAIN https://<your-app>.clerk.accounts.dev
npx convex env set ADMIN_EMAILS you@example.com
```

Create the Clerk JWT template named `convex` (Clerk → JWT Templates, or the
"Activate Convex integration" shortcut) so Convex can verify session tokens.

### 4. Observability (Sentry, optional)

Add the DSN(s) to `.env.local`. `SENTRY_ORG`, `SENTRY_PROJECT`, and
`SENTRY_AUTH_TOKEN` are only needed to upload source maps on a production build.

### 5. Run

```bash
pnpm dev                        # http://localhost:3000
```

### 6. Seed demo data (optional)

```bash
npx convex run seed:demo        # idempotent: a demo neighbor + three tools
```

### 7. Automation (optional, n8n)

```bash
brew install cloudflared
cd automation
cp .env.example .env            # fill in the values
cloudflared tunnel --url http://localhost:5678   # copy the URL into SHARESHED_N8N_BASE_URL
docker compose up -d
```

Then, in Convex: `npx convex env set SHARESHED_N8N_BASE_URL <tunnel-url>` and
`npx convex env set SHARESHED_WEBHOOK_SECRET <secret>`. Import the three
workflows from `automation/workflows/` into n8n and activate them. The full
guide is in [docs/AUTOMATION.md](./docs/AUTOMATION.md) §6.

### 8. AWS layer (optional)

Adds S3 + CloudFront (tool images), a Lambda + HTTP API (AI assist, image
presign, activity), DynamoDB, SSM, and CloudWatch, all via Terraform.

```bash
pnpm build:lambda                       # bundle the Lambda (required before apply)
cd infra
cp terraform.tfvars.example terraform.tfvars   # set budget_email and CORS origins
terraform init && terraform plan && terraform apply

# Wire the outputs into Convex and the frontend
npx convex env set SHARESHED_LAMBDA_SECRET "$(terraform output -raw lambda_hmac_secret)"
npx convex env set SHARESHED_AWS_API_URL "$(terraform output -raw api_endpoint)"
```

Then set `NEXT_PUBLIC_AWS_ENABLED=true` and
`NEXT_PUBLIC_CLOUDFRONT_DOMAIN=<cloudfront_domain>` in `.env.local`. Full guide:
[infra/README.md](./infra/README.md). Everything stays on the AWS free tier;
never provision a NAT Gateway or RDS.

## Environment Variables

Variables live in three places. Group them correctly — a value in the wrong
place silently disables the feature.

### `.env.local` (the Next.js app)

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | yes | Clerk publishable key |
| `CLERK_SECRET_KEY` | yes | Clerk secret key |
| `NEXT_PUBLIC_CLERK_SIGN_IN_URL` | no | defaults to `/sign-in` |
| `NEXT_PUBLIC_CLERK_SIGN_UP_URL` | no | defaults to `/sign-up` |
| `NEXT_PUBLIC_CONVEX_URL` | yes | written by `npx convex dev` |
| `CONVEX_DEPLOYMENT` | yes (dev) | written by `npx convex dev` |
| `NEXT_PUBLIC_SENTRY_DSN` / `SENTRY_DSN` | no | Sentry DSN (usually the same) |
| `SENTRY_ORG` / `SENTRY_PROJECT` / `SENTRY_AUTH_TOKEN` | no | source-map upload only |
| `NEXT_PUBLIC_AWS_ENABLED` | no | `"true"` shows the AI-assist and image-upload UI |
| `NEXT_PUBLIC_CLOUDFRONT_DOMAIN` | no | CloudFront domain for tool images |

### Convex deployment (`npx convex env set KEY VALUE`)

| Variable | Required | Notes |
|---|---|---|
| `CLERK_JWT_ISSUER_DOMAIN` | yes | Clerk Frontend API URL, for token verification |
| `ADMIN_EMAILS` | no | comma-separated emails granted the `admin` role on first sign-in |
| `SHARESHED_WEBHOOK_SECRET` | automation | shared HMAC secret (must match n8n) |
| `SHARESHED_N8N_BASE_URL` | automation | public HTTPS URL of the n8n host |
| `SHARESHED_LAMBDA_SECRET` | AWS | shared HMAC secret for the Lambda (from `terraform output`) |
| `SHARESHED_AWS_API_URL` | AWS | HTTP API base URL (from `terraform output`) |

### `automation/.env` (the n8n host)

| Variable | Required | Notes |
|---|---|---|
| `N8N_ENCRYPTION_KEY` | yes | `openssl rand -hex 32` |
| `SHARESHED_WEBHOOK_SECRET` | yes | same value as the Convex deployment |
| `SHARESHED_CONVEX_URL` | yes | the deployment's **`.convex.site`** URL (HTTP-actions host) |
| `SHARESHED_N8N_BASE_URL` | yes | the public tunnel URL |

## Architecture

ShareShed is a single Next.js application. Convex provides the database and all
backend logic (with RBAC), Clerk provides authentication, and n8n provides the
automation. The whole backend is type-safe, and every authorization rule is
enforced in Convex functions — never only in the UI. The planned AWS layer adds
S3 + CloudFront for images, a Lambda + API Gateway AI endpoint over Bedrock, and
DynamoDB for automation activity.

```mermaid
flowchart LR
  U[User / Admin] -->|HTTPS| FE[Next.js App Router]
  FE -->|session| CLERK[Clerk]
  FE -->|queries/mutations| CVX[(Convex: data + logic + RBAC)]
  CVX -->|signed webhook| N8N[n8n]
  N8N -->|scheduled, signed| CVX
  CVX --> SENTRY[Sentry]
```

Full design, data flow, and non-functional targets: [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md).

## Security and Data Minimization

- **Authorization is server-side only.** Every Convex function resolves the
  caller from the verified Clerk identity and checks ownership/role. Client
  checks are convenience, not a security boundary.
- **Least data.** The public tool list exposes only name and category — never
  owner details. The overdue-reminder endpoint returns only the fields a
  reminder needs.
- **Signed integrations.** Webhooks are HMAC-SHA256 signed over a timestamp plus
  the raw body, verified with a constant-time comparison, and stale timestamps
  (older than 5 minutes) are rejected.
- **Idempotency.** Reminder write-backs are idempotent per loan per day, so n8n
  retries never duplicate records.
- **Auditability.** Every state change that matters writes an `auditLogs` entry;
  per-loan automation events are recorded in `loanActivity`.
- **Secrets never live in code or exported workflow JSON.** They live in
  `.env.local` (git-ignored), the Convex deployment, and the n8n host
  environment.

Full model, OWASP Top 10 mapping, and privacy rules: [docs/SECURITY.md](./docs/SECURITY.md).

## Scripts

| Command | Purpose |
|---|---|
| `pnpm dev` | Start the Next.js dev server |
| `pnpm build` / `pnpm start` | Production build / serve |
| `pnpm lint` | ESLint |
| `pnpm typecheck` | `next typegen && tsc --noEmit` |
| `pnpm test` | Vitest (run once) |
| `pnpm format` / `pnpm format:check` | Prettier write / check |
| `pnpm convex:dev` / `pnpm convex:deploy` | Convex dev / deploy |
| `pnpm build:lambda` | Bundle the AWS Lambda with esbuild (`aws/dist/`) |
| `pnpm typecheck:lambda` | Typecheck the Lambda (`tsc -p aws/tsconfig.json`) |

CI runs `lint`, `typecheck`, `test`, and `pnpm audit` on every pull request;
that check is required before merge.

## Repository Layout

```
shareshed/
├── app/                 # Next.js App Router (public + authenticated UI)
├── components/          # UI components
├── convex/              # Convex schema, queries, mutations, actions, HTTP actions, crons
├── lib/                 # helpers, clients, validation (Zod)
├── automation/          # n8n workflow JSON exports + docker-compose
├── aws/                 # Lambda functions (AI assist, image presign, activity)
├── infra/               # Terraform for the AWS layer
├── docs/                # this documentation
└── public/              # static assets
```

## Environments

| Environment | Frontend | Backend (Convex) | Purpose |
|---|---|---|---|
| local | `http://localhost:3000` | Convex dev deployment | Development |
| dev | Vercel branch URL | Convex dev deployment | Daily integration |
| staging | Vercel staging URL | Convex staging deployment | Acceptance testing |
| production | `https://shareshed.fauki.com` | Convex production deployment | Live service |

Each environment maps to a branch: `dev`, `staging`, and `main`. Feature and fix
branches get Vercel preview deployments. See [docs/BRANCHING.md](./docs/BRANCHING.md).

## Conventions

- Branching and pull request flow: see [docs/BRANCHING.md](./docs/BRANCHING.md).
- Document language: English. User-facing UI copy is in Bahasa Indonesia.
- Dates are stored as UTC; display in `Asia/Jakarta` (WIB, UTC+7).
- Feature priorities: **P0** required for the first release, **P1** within 1 month, **P2** later.
- Secrets never live in code or exported workflow JSON. See SECURITY.md.

## Scope Summary

- Public, read-only list of available tools (name and category only).
- Authentication with Clerk; roles: `user` and `admin`.
- Authenticated users list tools, request to borrow, approve/decline, and mark returns.
- Role-based access control enforced in Convex functions, not only in the UI.
- Two n8n workflows: request notifications and daily overdue reminders, with signed
  webhooks, idempotent write-backs, retries, and an error workflow.
- Portfolio extension: AWS Lambda + API Gateway + Bedrock for an AI-assist feature,
  S3 + CloudFront for images, DynamoDB for automation activity, SSM for secrets.
- Observability with Sentry and CloudWatch.

## Notes for Production

What changes when this moves from the free-tier demo to a live service:

- **Automation host.** Replace the quick Cloudflare Tunnel (and the laptop that
  must stay awake) with an always-on host — e.g. an Oracle/GCP Always-Free VM —
  or a named Cloudflare Tunnel with a stable hostname, behind TLS.
- **Notifications.** Replace the mock `console.log` notification node with a real
  Email / Slack / Discord provider.
- **Secrets.** Move the shared secret and any API keys to a managed store
  (SSM Parameter Store) and rotate them on a schedule; keep them out of the
  repository and exported JSON.
- **Idempotency store.** Move reminder idempotency from the temporary
  `loans.lastReminderAt` field to the DynamoDB `shareshed_activity` table
  (`pk` + `sk`) as part of the AWS layer.
- **AWS layer (Phase 2).** Provision S3 + CloudFront (images), Lambda + API
  Gateway + Bedrock (AI assist), DynamoDB, SSM, and CloudWatch with Terraform;
  run `terraform plan` in CI. Never provision a NAT Gateway or RDS instance.
- **Deploy pipeline.** Add automated CD for Vercel production and the Convex
  production deployment, behind manual approval; deploy to production only from
  `main`.
- **Process.** Raise the required PR approvals from 0 to 1 when a second engineer
  joins, and enforce branch protection on `main` for administrators.
- **Privacy operations.** Implement the user data export and deletion path
  (SECURITY.md §7 / ROADMAP Phase 3) before handling real personal data.
- **Ops.** Add CloudWatch log groups and a budget alert, limit log retention,
  and set a cost alarm so the AWS bill stays at zero.

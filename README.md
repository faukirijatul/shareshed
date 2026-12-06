# ShareShed — Project Documentation

Documentation for building **ShareShed**, a neighborhood tool-lending board where
neighbors list tools they are willing to lend, request to borrow from each other,
and receive automated notifications and reminders.

> "ShareShed" is a working name. Replace the name, logo, and domain before launch,
> and make sure it does not conflict with a trademark registered with DJKI
> (Indonesia's IP office).

This project is developed by one person, Fauki Rijatul H.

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

## Repository Layout

```
shareshed/
├── app/                 # Next.js App Router (public + authenticated UI)
├── components/          # UI components
├── convex/              # Convex schema, queries, mutations, actions, HTTP actions
├── lib/                 # helpers, clients, validation (Zod)
├── aws/                 # Lambda functions and shared AWS code
├── infra/               # Terraform for AWS resources
├── automation/          # n8n workflow JSON exports + docker-compose
├── docs/                # this documentation
└── public/              # static assets
```

## Getting Started

Requires Node.js 22+ and pnpm.

```bash
pnpm install
cp .env.example .env.local     # fill in Clerk and Convex keys
npx convex dev                 # generates convex/_generated and syncs functions
pnpm dev                       # http://localhost:3000
```

Run n8n locally for the automation workflows:

```bash
docker compose -f automation/docker-compose.yml up -d
```

## Environments

| Environment | Frontend | Backend (Convex) | Purpose |
|---|---|---|---|
| local | `http://localhost:3000` | Convex dev deployment | Development |
| dev | Vercel branch URL | Convex dev deployment | Daily integration |
| staging | Vercel staging URL | Convex staging deployment | Acceptance testing |
| production | `https://shareshed.fauki.com` | Convex production deployment | Live service |

Each environment maps to a branch: `dev`, `staging`, and `main`. Feature and fix branches get Vercel preview deployments. See [docs/BRANCHING.md](./docs/BRANCHING.md).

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

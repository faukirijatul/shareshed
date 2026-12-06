# System Architecture — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Describes how ShareShed is organized: components, technology, data flows,
infrastructure, and non-functional requirements.

## 2. Overview

ShareShed is a single Next.js application. Convex provides the database and
backend logic, Clerk provides authentication, and n8n provides automation. An
optional AWS layer adds object storage, a serverless AI endpoint, and an
activity store. The design keeps the core small and the security boundary on the
server.

## 3. High-Level Diagram

```mermaid
flowchart TD
  U[User / Admin] -->|HTTPS| EDGE[CDN + WAF]
  EDGE --> FE[Next.js App Router]
  FE -->|session| CLERK[Clerk]
  FE -->|queries/mutations| CVX[(Convex: data + logic + RBAC)]
  FE -->|images| S3[(S3)] --> CDN[CloudFront]
  FE -->|AI assist| LAMBDA[Lambda + API Gateway]
  LAMBDA --> BEDROCK[Bedrock Nova]
  LAMBDA --> DDB[(DynamoDB activity)]
  CVX -->|signed webhook| N8N[n8n self-hosted]
  N8N -->|scheduled overdue| CVXHTTP[Convex HTTP endpoint]
  N8N --> NOTIF[Email / Slack / mock]
  CVX --> SENTRY[Sentry]
  LAMBDA --> CW[CloudWatch]
  SSM[SSM Parameter Store] -.-> LAMBDA
```

## 4. Tech Stack

| Layer | Primary choice | Alternative | Reason |
|---|---|---|---|
| Framework | Next.js (App Router), TypeScript | Remix | SSR and route handlers, matches the target role |
| Styling | Tailwind CSS | CSS Modules | Fast, token-driven |
| UI components | Radix UI / shadcn | Headless UI | Accessible primitives |
| Auth | Clerk | Cognito | Fast to integrate; Cognito optional for admin |
| Data + backend | Convex | DynamoDB + Lambda | Typed functions and RBAC in one place |
| Automation | n8n (self-hosted) | Zapier | Required by the assignment; runs on a free VM |
| Object storage | S3 + CloudFront | Cloudflare R2 | Demonstrates AWS production skills |
| AI | Lambda + Bedrock (Nova) | Any LLM API | Matches the job's AWS Bedrock preference |
| Activity store | DynamoDB (on-demand) | Convex table | Cheap, serverless, good idempotency keys |
| Secrets | SSM Parameter Store | Env vars only | No secrets in code |
| Observability | Sentry + CloudWatch | Datadog | Free tiers, fast setup |
| CI/CD | GitHub Actions + Vercel | — | Simple, free for this project |
| IaC | Terraform | AWS CDK | Already familiar from other projects |

## 5. Data Flow

### 5.1 Borrow request
1. Borrower submits a request via a Convex mutation.
2. The mutation validates the date range and availability, writes the request,
   then calls the n8n webhook with an HMAC signature.
3. n8n notifies the owner and logs the result.

### 5.2 Approval
1. Owner approves via a Convex mutation.
2. The mutation checks ownership, creates a loan with a due date, and triggers
   the notification workflow.

### 5.3 Overdue reminder
1. A daily n8n schedule calls a Convex HTTP action that returns overdue loans.
2. For each loan, n8n sends a reminder and writes back the reminder status with
   an idempotency key.

## 6. Non-Functional Requirements

| Area | Target |
|---|---|
| Availability | 99.5% (single region) |
| p95 API latency | < 400 ms |
| Data retention | Loans and activity kept 24 months |
| Security | All authorization server-side; secrets in SSM; TLS everywhere |
| Observability | Errors in Sentry, logs in CloudWatch, no PII in logs |
| Cost | $0/month on free tiers except Bedrock usage (cents) |

## 7. Deployment

Code is promoted through four environments: `local` → `dev` → `staging` → `production`. Each of `dev`, `staging`, and `main` maps to a branch and an environment (see [BRANCHING.md](./BRANCHING.md)).

- Frontend: Vercel. `dev` and `staging` use branch/staging deployments; production is `shareshed.fauki.com`.
- Convex: separate dev, staging, and production deployments.
- n8n: Docker on an Oracle Cloud Always Free VM, behind a TLS reverse proxy.
- AWS: provisioned with Terraform under `infra/`.

## 8. Repository Layout

```
shareshed/
├── app/
├── components/
├── convex/
├── lib/
├── aws/
├── infra/
├── automation/
├── docs/
└── public/
```

## 9. Key Decisions

| ID | Decision | Reason |
|---|---|---|
| ADR-001 | Convex for data and logic | RBAC and schema live next to the code |
| ADR-002 | Server-side authorization only | Client checks are not a security boundary |
| ADR-003 | HMAC-signed webhooks | Prevent forged automation triggers |
| ADR-004 | Idempotent write-backs | Safe retries in n8n |
| ADR-005 | No NAT Gateway / no RDS | Keep the AWS bill at zero |
| ADR-006 | DynamoDB for activity, not Convex | Separate concerns and demonstrate AWS |

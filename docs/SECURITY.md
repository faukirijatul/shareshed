# Security — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Defines the security model, the OWASP mapping, and the privacy decisions. This
project deliberately handles data the way a compliance-heavy (e.g. healthcare)
product would, because the target role values that mindset.

## 2. Authentication

- Clerk handles sign-in, sessions, and token rotation.
- The backend never trusts client-supplied identity; it resolves the caller from
  the verified Clerk identity in every Convex function and Lambda handler.

## 3. Authorization (RBAC)

| Role | Can |
|---|---|
| `user` | Manage own listings; act only on requests involving their own tools or borrowing |
| `admin` | Remove any listing, view all loans, mark Trusted Lender |

- All rules are enforced in Convex functions, never only in the UI.
- Every sensitive action writes an `auditLogs` entry.

## 4. OWASP Top 10 Mapping

| Risk | Mitigation |
|---|---|
| A01 Broken Access Control | Server-side RBAC on every function; deny by default |
| A02 Cryptographic Failures | TLS everywhere; secrets in SSM; no secrets in code |
| A03 Injection | Typed Convex validators and Zod; no string-built queries |
| A04 Insecure Design | Threat model in this doc; least privilege; minimal fields |
| A05 Security Misconfiguration | IaC-managed resources; no public buckets; least-privilege IAM |
| A06 Vulnerable Components | Dependabot and `pnpm audit` in CI |
| A07 Auth Failures | Delegated to Clerk; short-lived tokens |
| A08 Data Integrity Failures | HMAC-signed webhooks; idempotency keys |
| A09 Logging Failures | Sentry + CloudWatch; no PII in logs |
| A10 SSRF | Lambda makes no outbound calls to user-supplied URLs |

## 5. Secrets Management

- Local: `.env.local` (git-ignored).
- AWS: SSM Parameter Store (standard parameters are free); referenced by Lambda.
- n8n: n8n credentials, encrypted with `N8N_ENCRYPTION_KEY`.
- Never commit secrets; CI fails if a secret pattern is detected.

## 6. Encryption

- In transit: TLS 1.2+ for all traffic (Vercel, Convex, n8n, AWS).
- At rest: Convex and DynamoDB encrypt at rest by default; S3 uses SSE.

## 7. Data Minimization and Privacy

- The public list exposes only name and category.
- The overdue endpoint returns only the fields a reminder needs.
- Logs and audit entries never contain full email addresses or free text.
- Data export and deletion are built (ROADMAP.md Phase 3): `users.exportData`
  returns the caller's own profile, tools, requests, and loans as JSON with
  partner identities redacted to display names (no email or `clerkId`).
  `users.deleteMyData` removes Convex-side personal data in one transaction —
  it refuses while a non-returned loan involving the user is open, cancels
  pending requests, deletes own tools and loan history, deletes the user's
  `auditLogs` rows, and leaves a single terminal `user.delete` audit entry.
  Clerk sign-in must still be deleted separately in Clerk.
- Because the domain is not healthcare, no special-category data is processed,
  but the same minimization rules apply as a demonstration.

## 8. Webhook Security

- HMAC-SHA256 signatures over the raw body plus a timestamp (canonical formula
  in AUTOMATION.md §4).
- Reject stale timestamps (> 5 minutes) to prevent replay.
- Constant-time signature comparison.

## 9. Auditability

- `auditLogs` records actor, action, entity, and time for every state change.
- `loanActivity` records automation events per loan.

## 10. Threat Model (brief)

| Asset | Threat | Control |
|---|---|---|
| Listings | Unauthorized edit/delete | RBAC + ownership checks |
| Loan records | Tampering | Server-side mutations + audit log |
| Automation | Forged webhook | HMAC + timestamp |
| Secrets | Leak | SSM / credentials / no code |
| Availability | Abuse of AI endpoint | Auth, rate limit, input caps |

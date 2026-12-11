# API — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Defines the interfaces between the frontend, Convex functions, the Lambda
endpoint, and the n8n webhook contract.

## 2. Conventions

- All Convex functions validate input with Zod-compatible validators.
- Every function resolves the caller from the Clerk identity and enforces RBAC
  server-side.
- Errors use stable codes: `UNAUTHENTICATED`, `FORBIDDEN`, `NOT_FOUND`,
  `CONFLICT`, `VALIDATION`.

## 3. Convex Queries

| Function | Args | Returns | Auth |
|---|---|---|---|---|
| `tools.listAvailable` | `{ limit? }` | name, category only | none |
| `tools.listAll` | `{ category? }` | tools with status + ownerTrusted | signed-in |
| `tools.listMine` | `{}` | own tools | signed-in |
| `users.current` | `{}` | current user or null | signed-in |
| `users.exportData` | `{}` | own profile/tools/requests/loans JSON; partner identities redacted to display names | signed-in |
| `requests.listMine` | `{}` | own borrow requests | signed-in |
| `requests.listIncoming` | `{}` | requests on own tools | signed-in |
| `loans.listMine` | `{}` | own loans as borrower | signed-in |
| `loans.listIncoming` | `{}` | loans on own tools | signed-in |
| `loans.loanActivity.list` | `{ loanId, limit? }` | recent activity for a loan | signed-in |
| `admin.listUsers` | `{}` | all users | admin |
| `admin.listLoans` | `{}` | all loans | admin |

## 4. Convex Mutations

| Function | Args | Rules |
|---|---|---|
| `users.getOrCreate` | `{}` | signed-in; provisions user document |
| `users.deleteMyData` | `{ confirm: true }` | signed-in; refuses while any non-returned loan involves the caller; cancels pending requests; deletes own tools, loan history, and audit rows; leaves one terminal `user.delete` audit entry. Clerk sign-in is *not* deleted here (manage in Clerk) |
| `tools.create` | name, category, condition, description | signed-in |
| `tools.update` | toolId, name, category, condition, description | owner only |
| `tools.remove` | toolId | owner or admin |
| `requests.create` | toolId, startDate, endDate | signed-in; no overlap |
| `requests.approve` | requestId | owner only; pending only |
| `requests.decline` | requestId | owner only; pending only |
| `loans.markReturned` | loanId | owner or borrower |
| `admin.setTrustedLender` | userId, trusted | admin only |
| `admin.removeTool` | toolId | admin only |

Each mutation writes an `auditLogs` entry. Mutations on `requests.create`,
`requests.approve`, and `requests.decline` also schedule a notification via
`notify.handleEvent` (internalMutation → n8n webhook).

## 5. Convex HTTP Actions

| Endpoint | Method | Purpose |
|---|---|---|
| `/automation/overdueLoans` | GET | Return overdue loans (batched); requires HMAC signature |
| `/automation/recordReminder` | POST | Idempotent write-back of reminder status |

Both endpoints verify the HMAC signature in the HTTP handler and then delegate
to internal queries/mutations (`automation.listOverdueLoans`,
`automation.recordReminder`).

### 5.1 `GET /automation/overdueLoans`
- Auth: HMAC signature headers `x-shareshed-timestamp` and
  `x-shareshed-signature`, using the canonical formula in AUTOMATION.md §4
  (for a `GET` request `rawBody` is the empty string).
- Query: `limit` (default 100, max 500) and an optional `cursor`.
- Response: `{ loans: [{ loanId, borrowerEmail, toolName, dueDate }], nextCursor? }`
  — minimal fields only (data minimization). The workflow pages with `cursor`
  until `nextCursor` is absent.

### 5.2 `POST /automation/recordReminder`
- Body: `{ loanId, sentAt, idempotencyKey }`.
- Verifies the HMAC signature (canonical formula in AUTOMATION.md §4, over the
  exact request body bytes), then writes to `loanActivity` and updates
  `loans.lastReminderAt`. If the loan already has a `lastReminderAt` for today,
  the write is skipped (idempotent).

## 6. n8n Webhook Contract

### 6.1 Request notification (Convex → n8n)
```
POST /webhook/shareshed/request
Headers:
  x-shareshed-signature: sha256=<hmac>
  x-shareshed-timestamp: <unix seconds>
Body:
  { event: "request.created" | "request.approved" | "request.declined",
    requestId, toolName, ownerEmail, borrowerEmail, startDate, endDate }
```
n8n verifies the signature, rejects stale timestamps (> 5 minutes), and notifies
only the relevant recipient with the minimal fields it needs.

### 6.2 Overdue reminder (n8n → Convex)
The scheduled workflow calls `GET /automation/overdueLoans`, sends reminders, and
posts results to `POST /automation/recordReminder`.

## 7. AWS Lambda Endpoints (Phase 2)

The Lambda sits behind an API Gateway HTTP API and is called by Convex actions.
Every route is HMAC-protected with the canonical formula (AUTOMATION.md §5),
using `SHARESHED_LAMBDA_SECRET`, so the Lambda has no unauthenticated surface.
Provisioned by Terraform under `infra/`; code under `aws/`.

| Method | Path | Purpose | Called by |
|---|---|---|---|
| `POST` | `/ai/assist` | Suggest a category and draft a description (Bedrock) | `aws.suggest` action |
| `POST` | `/images/presign` | Presigned S3 PUT URL for a tool image | `aws.presignUpload` action |
| `POST` | `/activity` | Idempotent automation activity write (DynamoDB) | n8n / Convex |

### 7.1 `POST /ai/assist`
- Request: `{ note: string }` (1–280 chars).
- Response: `{ category: string, description: string }`.
- Guardrails: length limit, 8s Bedrock client timeout, output capped at 300
  characters, `category` validated against the app enum (falls back to `other`),
  and logs contain sizes only (no PII).

### 7.2 `POST /images/presign`
- Request: `{ contentType: "image/jpeg" | "image/png" | "image/webp" }`.
- Response: `{ uploadUrl: string, key: string, expiresIn: number }`.
- The browser PUTs the file to `uploadUrl`, then stores `key` on the tool.
  Images are served from `https://<cloudfront_domain>/<key>`.

### 7.3 `POST /activity`
- Request: `{ loanId, type, eventKey }`.
- Writes to DynamoDB with `pk = LOAN#<loanId>`, `sk = <eventKey>`. A duplicate
  write is rejected by the condition and reported, never duplicated (idempotent).

## 8. Error Handling

- Convex throws typed errors; the UI maps codes to messages.
- The Lambda returns `{ error: { code, message } }` with correct HTTP status.
- n8n retries on failure and routes to the error workflow (see AUTOMATION.md).

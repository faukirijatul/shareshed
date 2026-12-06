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
|---|---|---|---|
| `tools.listPublic` | `{ category? }` | name, category only | none |
| `tools.listAvailable` | `{ category? }` | tools with status | signed-in |
| `tools.myListings` | `{}` | own tools | signed-in |
| `requests.myRequests` | `{}` | own borrow requests | signed-in |
| `requests.incoming` | `{}` | requests on own tools | signed-in |
| `loans.listActive` | `{}` | own/related loans | signed-in |
| `loans.listAll` | `{}` | all loans | admin |
| `activity.byLoan` | `{ loanId }` | recent activity | owner/borrower/admin |

## 4. Convex Mutations

| Function | Args | Rules |
|---|---|---|
| `tools.create` | name, category, condition, description | signed-in |
| `tools.update` | toolId, fields | owner only |
| `tools.remove` | toolId | owner or admin |
| `requests.create` | toolId, startDate, endDate | signed-in; no overlap |
| `requests.decide` | requestId, decision | owner only; pending only |
| `loans.markReturned` | loanId | owner or borrower |
| `admin.trustLender` | userId, value | admin only |

Each mutation writes an `auditLogs` entry and, where relevant, calls
`notifyWorkflow`.

## 5. Convex Actions / HTTP Actions

| Function | Type | Purpose |
|---|---|---|
| `notifyWorkflow` | action | Sign and POST to the n8n request-notification webhook |
| `automation.overdueLoans` | HTTP action (GET) | Return overdue loans (batched); requires HMAC signature |
| `automation.recordReminder` | HTTP action (POST) | Idempotent write-back of reminder status |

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
  exact request body bytes), then writes to `loanActivity` and DynamoDB with
  the idempotency key. Repeating the same call has no additional effect.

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

## 7. Lambda Endpoints

| Method | Path | Purpose |
|---|---|---|
| `POST` | `/ai/assist` | Suggest a category and draft a description |

Request: `{ note: string }` (max 280 chars). Response:
`{ category: string, description: string }`. Guardrails: length limit, timeout,
output length cap, and logging without PII. Authenticated with a Clerk bearer
token, verified server-side in the Lambda handler.

## 8. Error Handling

- Convex throws typed errors; the UI maps codes to messages.
- The Lambda returns `{ error: { code, message } }` with correct HTTP status.
- n8n retries on failure and routes to the error workflow (see AUTOMATION.md).

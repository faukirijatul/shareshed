# Database — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Defines the data model. Primary storage is Convex; DynamoDB stores automation
activity and idempotency keys.

## 2. Convex Tables

### 2.1 users
| Field | Type | Notes |
|---|---|---|
| `_id` | Id | Convex document id |
| `clerkId` | string | From Clerk; unique |
| `name` | string | |
| `email` | string | Not shown publicly |
| `role` | `"user" \| "admin"` | Default `user` |
| `trustedLender` | boolean | Set by admin |
| `createdAt` | number | Epoch ms |

Indexes: `by_clerk` (clerkId), `by_role` (role).

### 2.2 tools
| Field | Type | Notes |
|---|---|---|
| `_id` | Id | |
| `ownerId` | Id<users> | |
| `name` | string | Public |
| `category` | string | Enum, see DESIGN_SYSTEM |
| `condition` | string | Enum |
| `description` | string | Visible to signed-in users |
| `status` | `"available" \| "reserved" \| "on_loan"` | Derived/maintained |
| `imageKey` | string? | S3 object key |
| `createdAt` | number | |

Indexes: `by_owner` (ownerId), `by_category` (category), `by_status` (status).

### 2.3 borrowRequests
| Field | Type | Notes |
|---|---|---|
| `_id` | Id | |
| `toolId` | Id<tools> | |
| `borrowerId` | Id<users> | |
| `ownerId` | Id<users> | Denormalized for fast queries |
| `startDate` | number | Epoch ms |
| `endDate` | number | Epoch ms |
| `status` | `"pending" \| "approved" \| "declined" \| "cancelled"` | |
| `createdAt` | number | |
| `decidedAt` | number? | |

Indexes: `by_owner_status` (ownerId, status), `by_borrower` (borrowerId),
`by_tool` (toolId).

### 2.4 loans
| Field | Type | Notes |
|---|---|---|
| `_id` | Id | |
| `requestId` | Id<borrowRequests> | |
| `toolId` | Id<tools> | |
| `borrowerId` | Id<users> | |
| `ownerId` | Id<users> | |
| `startDate` | number | Epoch ms |
| `dueDate` | number | Epoch ms |
| `status` | `"scheduled" \| "active" \| "overdue" \| "returned"` | |
| `returnedAt` | number? | |
| `lastReminderAt` | number? | Set by the overdue workflow |

Indexes: `by_owner` (ownerId), `by_borrower` (borrowerId), `by_tool` (toolId),
`by_request` (requestId), `by_status_due` (status, dueDate).

### 2.5 loanActivity
| Field | Type | Notes |
|---|---|---|
| `_id` | Id | |
| `loanId` | Id<loans> | |
| `type` | string | e.g. `reminder_sent`, `returned` |
| `message` | string | Human-readable |
| `actor` | string | `system` or a user id |
| `createdAt` | number | |

Indexes: `by_loan` (loanId, createdAt).

### 2.6 auditLogs
| Field | Type | Notes |
|---|---|---|
| `_id` | Id | |
| `actorId` | Id<users> | |
| `action` | string | e.g. `tool.remove`, `lender.trust` |
| `entity` | string | Table name |
| `entityId` | string | |
| `meta` | object? | No PII |
| `createdAt` | number | |

Indexes: `by_actor` (actorId), `by_entity` (entity, entityId).

## 3. DynamoDB Table (Phase 2 — AWS layer)

Provisioned by Terraform (`infra/dynamodb.tf`) as `<project>-<env>-activity`
(on-demand billing). Written by the Lambda `POST /activity` endpoint
(HMAC-protected; see API.md §7.3). Idempotency is by `pk` + `sk`: the item is
rejected if it already exists, so retries never duplicate.

`shareshed_activity`:

| Attribute | Type | Notes |
|---|---|---|
| `pk` | string | `LOAN#<loanId>` |
| `sk` | string | `REMINDER#<yyyy-mm-dd>` or `IDEMPOTENCY#<key>` |
| `type` | string | Activity type |
| `payload` | map | Minimal fields |
| `createdAt` | string | ISO 8601 |
| `ttl` | number | Expiry for idempotency keys |

Using `pk` + `sk` makes writes naturally idempotent: repeating the same write
overwrites the same item instead of creating a duplicate.

## 4. Rules and Invariants

1. A tool has at most one open loan (scheduled, active, or overdue) at a time.
2. A request's date range must not overlap an existing scheduled or active loan
   for the tool.
3. Only the owner can approve or decline a request for their tool.
4. Only the owner or the borrower can mark a loan returned.
5. Only an admin can remove another user's listing or set `trustedLender`.
6. Every state change that matters writes an `auditLogs` entry.

## 5. Consistency

- Approval creates the loan in one mutation:
  - If `startDate` is in the future, the loan is `scheduled` and
    `tools.status = "reserved"`.
  - If `startDate` is today or in the past, the loan is `active` and
    `tools.status = "on_loan"`.
- A scheduled loan becomes `active` (and the tool `reserved` → `on_loan`) when
  its `startDate` arrives; the daily workflow performs this transition.
- Return sets `loans.status = "returned"` and `tools.status = "available"` in one mutation.
- Reminder write-backs are idempotent by `pk` + `sk`.

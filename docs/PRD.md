# Product Requirements — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Defines what ShareShed is, who it serves, and the acceptance criteria for the
first release.

## 2. Problem

Neighbors own tools they use a few times a year, and need tools they do not own.
Informal borrowing (chat groups, phone calls) is disorganized: no record of who
has what, no reminders, and no accountability.

## 3. Goals

- Make it trivial to list a tool and request to borrow one.
- Keep a reliable record of active loans and due dates.
- Automate notifications and reminders so no one has to chase manually.
- Demonstrate a secure, well-documented, full-stack system.

## 4. Non-Goals (first release)

- Payments, deposits, or insurance.
- Delivery or logistics.
- Chat between users.
- Multi-neighborhood tenancy.

## 5. Personas

| Persona | Description | Needs |
|---|---|---|
| Neighbor (borrower) | Wants a tool for a few days | Find tools, request a date range, get reminders |
| Lender | Owns tools and is willing to lend | List tools, approve/decline, track returns |
| Admin | Maintains the board | Remove listings, view all loans, mark Trusted Lenders |

## 6. Features

### P0 — required

| # | Feature | Notes |
|---|---|---|
| F1 | Public tool list | Name + category only, no owner details |
| F2 | Sign in / sign out | Clerk |
| F3 | Create, edit, delete own listing | name, category, condition, description |
| F4 | Request to borrow | date range; cannot overlap an active loan |
| F5 | Approve / decline request | owner only |
| F6 | Mark loan returned | owner or borrower |
| F7 | Views: all tools, My listings, My requests, Incoming requests | filter by category |
| F8 | RBAC (`user`, `admin`) enforced server-side | Convex functions |
| F9 | Request notification workflow | n8n, signed webhook |
| F10 | Daily overdue reminder workflow | n8n, scheduled, idempotent write-back |

### P1 — within 1 month

| # | Feature | Notes |
|---|---|---|
| F11 | Trusted Lender badge (admin) | shown on listings |
| F12 | Automation activity on each loan | "Reminder sent 2 days ago" |
| F13 | AI-assist: suggest category + draft description | Lambda + Bedrock |

### P2 — later

| # | Feature | Notes |
|---|---|---|
| F14 | Tool images via S3 + CloudFront | |
| F15 | Search and sort | |
| F16 | Email digest | |

## 7. User Flows and Acceptance Criteria

### 7.1 List a tool
1. Signed-in user opens "My listings" and selects "List a tool".
2. Fills name, category, condition, description and saves.
**Acceptance:** the tool appears in "My listings" and in the public list; a
signed-out visitor sees only its name and category.

### 7.2 Request to borrow
1. User opens a tool and picks a start and end date.
2. Submits the request.
**Acceptance:** the request appears in the borrower's "My requests" and the
owner's "Incoming requests"; an n8n notification is triggered.

### 7.3 Approve or decline
1. Owner opens "Incoming requests".
2. Approves or declines.
**Acceptance:** the request status changes; on approval a loan is created with a
due date; the borrower is notified by n8n.

### 7.4 Mark returned
1. Owner or borrower opens the loan and marks it returned.
**Acceptance:** the loan status becomes `returned`; the tool becomes available
again.

### 7.5 Overdue reminder
1. The daily workflow runs.
2. It fetches loans past their due date and sends a reminder per borrower.
3. It writes the reminder status back.
**Acceptance:** each overdue loan gets exactly one reminder per day, even if the
workflow retries.

### 7.6 Admin actions
**Acceptance:** an admin can remove any listing, view all loans, and mark a
lender as Trusted Lender; a normal user receives an authorization error when
attempting any of these.

## 8. Success Metrics

- A new user can list a tool and request a borrow in under 2 minutes.
- 100% of overdue loans trigger exactly one reminder per day.
- Zero client-only authorization paths (every rule enforced server-side).

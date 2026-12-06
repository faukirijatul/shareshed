# Automation — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Describes the n8n workflows, the security of the integration in both directions,
and how the automation is hosted.

## 2. Workflows

### 2.1 Request notification
- Trigger: Webhook `POST /webhook/shareshed/request`.
- Steps:
  1. Verify HMAC signature and timestamp freshness.
  2. Switch on `event`.
  3. Notify the relevant recipient (email, Slack, Discord, or a logged mock).
  4. Return `200`.
- Uses only the fields it needs; no extra personal data is read.

### 2.2 Overdue reminders (scheduled)
- Trigger: Schedule, daily at 08:00 `Asia/Jakarta`.
- Steps:
  1. `GET /automation/overdueLoans` with an HMAC-signed request, paging with
     `cursor` until `nextCursor` is absent.
  2. For each loan: send a reminder to the borrower.
  3. `POST /automation/recordReminder` with an idempotency key of
     `REMINDER#<loanId>#<yyyy-mm-dd>`.
- Idempotent: reruns on the same day do not send duplicate reminders.

### 2.3 Error workflow
- Trigger: Error Trigger from the other two workflows.
- Steps: log the failure, notify the owner (email or Slack), and stop.
- Guarantees failures are visible and never silent.

## 3. Security of the Integration

| Direction | Protection |
|---|---|
| Convex → n8n | HMAC-SHA256 over the raw body + timestamp; reject if older than 5 minutes |
| n8n → Convex | HMAC-SHA256 signature (same canonical formula as Convex → n8n), verified in the HTTP action |
| Secrets | Stored in n8n credentials and environment variables, never in code or exported JSON |
| Idempotency | DynamoDB `pk` + `sk` keys make write-backs repeat-safe |
| Failures | Retries with backoff + error workflow |

## 4. Signing (canonical)

This is the single canonical signing scheme; API.md §5.1, §5.2, and §6.1 refer
here.

```
signature = HMAC_SHA256(secret, timestamp + "." + rawBody)
header    = "sha256=" + hex(signature)
```

- `timestamp` is Unix seconds, sent as `x-shareshed-timestamp`.
- `rawBody` is the exact request body bytes; for a `GET` request it is the empty
  string, so `signature = HMAC_SHA256(secret, timestamp + ".")`.
- Both sides compare using a constant-time comparison.

## 5. Local Setup

`automation/docker-compose.yml` runs n8n with a persistent volume:

```yaml
services:
  n8n:
    image: docker.n8n.io/n8nio/n8n
    ports: ["5678:5678"]
    environment:
      - N8N_ENCRYPTION_KEY=${N8N_ENCRYPTION_KEY}
      - SHARESHED_WEBHOOK_SECRET=${SHARESHED_WEBHOOK_SECRET}
    volumes:
      - n8n_data:/home/node/.n8n
volumes:
  n8n_data:
```

Exported workflows live in `automation/workflows/*.json` and contain **no secrets**.

## 6. Hosting (free tier)

- Run n8n on an Oracle Cloud Always Free VM behind a TLS reverse proxy.
- Point the Convex webhook URL at the public n8n hostname.
- Store `N8N_ENCRYPTION_KEY` and the shared secret in the VM's environment,
  not in the exported JSON.

## 7. Operational Notes

- Keep an error workflow attached to every workflow.
- Limit log retention to control cost.
- Rotate the shared secret by updating both sides together.

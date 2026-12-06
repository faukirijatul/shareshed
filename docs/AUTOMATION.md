# Automation — ShareShed

Version: 1.0 · Status: Draft

## 1. Purpose

Describes the n8n workflows, the Convex HTTP endpoints, the security of the
integration in both directions, and the step-by-step hosting setup.

## 2. Components

### 2.1 Convex

| File | Purpose |
|---|---|
| `convex/crons.ts` | Daily cron (06:00 UTC) that transitions `scheduled` → `active` and `active` → `overdue` loans |
| `convex/http.ts` | HTTP endpoints `/automation/overdueLoans` (GET) and `/automation/recordReminder` (POST), each verifying HMAC-SHA256 before delegating to internal functions |
| `convex/automation.ts` | Internal query `listOverdueLoans` (cursor-paginated), internal mutation `recordReminder` (idempotent write-back), and `transitionLoans` (called by cron) |
| `convex/notify.ts` | Internal mutation `handleEvent` scheduled by `requests.create/approve/decline` — POSTs HMAC-signed payload to n8n webhook |
| `convex/crypto.ts` | HMAC-SHA256 signing and constant-time comparison helpers |

### 2.2 n8n

| Workflow | File |
|---|---|
| Request notification | `automation/workflows/request-notification.json` |
| Overdue reminders | `automation/workflows/overdue-reminders.json` |
| Error handler | `automation/workflows/error-handler.json` |

## 3. Workflows

### 3.1 Request notification
- **Trigger:** Webhook `POST /webhook/shareshed/request` (called by Convex `notify.handleEvent`).
- **Steps:**
  1. Verify HMAC signature and timestamp freshness.
  2. Switch on `event` to route the notification to the relevant recipient.
  3. Return `200`.
- Uses only the fields it needs; no extra personal data is read.

### 3.2 Overdue reminders (scheduled)
- **Trigger:** Schedule, daily at 08:00 `Asia/Jakarta`.
- **Steps:**
  1. `GET /automation/overdueLoans` with an HMAC-signed request.
  2. For each loan: send a reminder to the borrower.
  3. `POST /automation/recordReminder` with an idempotency key of `REMINDER#<loanId>#<yyyy-mm-dd>`.
- **Idempotent:** reruns on the same day do not send duplicate reminders because the Convex endpoint checks `loans.lastReminderAt` before writing.

### 3.3 Error workflow
- **Trigger:** Error Trigger from the other two workflows.
- **Steps:** log the failure, notify the owner (email or Slack), and stop.
- Guarantees failures are visible and never silent.

## 4. Security of the Integration

| Direction | Protection |
|---|---|
| Convex → n8n | HMAC-SHA256 over the raw body + timestamp; reject if older than 5 minutes |
| n8n → Convex | HMAC-SHA256 signature (same canonical formula), verified in the HTTP action |
| Secrets | Stored in n8n environment variables and Convex deployment env vars, never in code or exported JSON |
| Idempotency | `loans.lastReminderAt` field prevents same-day duplicate reminders |
| Failures | Retries with backoff + error workflow |

## 5. Signing (canonical)

```
signature = HMAC_SHA256(secret, timestamp + "." + rawBody)
header    = "sha256=" + hex(signature)
```

- `timestamp` is Unix seconds, sent as `x-shareshed-timestamp`.
- `rawBody` is the exact request body bytes; for a `GET` request it is the empty string, so `signature = HMAC_SHA256(secret, timestamp + ".")`.
- Both sides compare using a constant-time comparison.

## 6. Hosting Setup — Cloudflare Tunnel (free)

n8n runs locally in Docker and is exposed to the internet through a Cloudflare
Tunnel, so Convex can reach the webhook without opening a router port. **The
machine running n8n must be online when a workflow runs** (notably the 08:00 WIB
overdue reminder).

### 6.1 Start n8n

```bash
brew install cloudflared            # one-time
cd automation
cp .env.example .env                # then fill in the values
docker compose up -d
docker compose logs -f n8n
```

`automation/.env` must contain:

```
N8N_ENCRYPTION_KEY=<openssl rand -hex 32>
SHARESHED_WEBHOOK_SECRET=<same value set in Convex>
SHARESHED_CONVEX_URL=https://<deployment>.convex.site
SHARESHED_N8N_BASE_URL=https://n8n.shareshed.fauki.com
```

`docker-compose.yml` also sets `N8N_BLOCK_ENV_ACCESS_IN_NODE=false` (allow `$env`
in Code nodes) and `NODE_FUNCTION_ALLOW_BUILTIN=crypto` (allow HMAC in Code
nodes). Both are required by the workflows; without them the Code nodes fail
with "Module 'crypto' is disallowed" / `$env` is undefined.

### 6.2 Expose it

**Quick tunnel (random URL, for a first test):**

```bash
cloudflared tunnel --url http://localhost:5678
# → https://random-words.trycloudflare.com
```

Set `SHARESHED_N8N_BASE_URL` (both in `automation/.env` and via
`npx convex env set`) to that URL. It changes on every restart.

**Named tunnel (fixed URL, recommended):** requires the domain to be on
Cloudflare (free plan).

```bash
cloudflared tunnel login
cloudflared tunnel create shareshed-n8n      # note the UUID
cloudflared tunnel route dns shareshed-n8n n8n.shareshed.fauki.com
```

`~/.cloudflared/config.yml`:

```yaml
tunnel: <TUNNEL_UUID>
credentials-file: /Users/fauki/.cloudflared/<TUNNEL_UUID>.json
ingress:
  - hostname: n8n.shareshed.fauki.com
    service: http://localhost:5678
  - service: http_status:404
```

```bash
cloudflared tunnel run shareshed-n8n
sudo cloudflared service install     # optional: run on boot
```

### 6.3 Point Convex at the tunnel

```bash
npx convex env set SHARESHED_N8N_BASE_URL https://n8n.shareshed.fauki.com
```

### 6.4 Configure n8n

1. Open the tunnel URL and create the owner account.
2. Workflows → **Import from File** → the three files in
   `automation/workflows/`.
3. Activate each workflow (toggle, top-right).
4. The Code nodes read `$env.SHARESHED_WEBHOOK_SECRET` and
   `$env.SHARESHED_CONVEX_URL`, which `docker-compose.yml` passes via `env_file`.

### 6.5 Alternative: self-hosted VM

Oracle Cloud Always Free (`VM.Standard.A1.Flex`, ARM) or GCP Always Free
(`e2-micro`) work the same way: install Docker, run `docker compose up -d`, and
reverse-proxy port 5678 with Caddy for TLS. Use this when the machine must be
online 24/7. Keep it out of scope until Phase 2 hosting.

### 6.6 Verify

1. **Request notification:** sign in → request to borrow a tool → watch
   `docker compose logs -f n8n` for the `POST /webhook/shareshed/request`.
2. **Overdue reminder:** in the Convex dashboard set a loan's `status` to
   `overdue`, then run the n8n workflow manually. Confirm one `loanActivity`
   `reminder_sent` row and a populated `loans.lastReminderAt`; running it again
   the same day writes nothing.
3. **Cron:** the Convex cron `transitionLoans` runs daily at 06:00 UTC and
   advances `scheduled` → `active` → `overdue`.

## 7. Required Environment Variables

### Convex (`npx convex env set`)

| Variable | Status |
|---|---|
| `SHARESHED_WEBHOOK_SECRET` | set |
| `SHARESHED_N8N_BASE_URL` | set once the tunnel is live |

### `automation/.env`

| Variable | Value |
|---|---|
| `N8N_ENCRYPTION_KEY` | `openssl rand -hex 32` |
| `SHARESHED_WEBHOOK_SECRET` | same as Convex |
| `SHARESHED_CONVEX_URL` | the deployment's **`.convex.site`** URL (HTTP-actions host); same value as `NEXT_PUBLIC_CONVEX_SITE_URL` in `.env.local` |
| `SHARESHED_N8N_BASE_URL` | the tunnel URL |

## 8. Operational Notes

- Keep an error workflow attached to every workflow.
- Limit log retention to control cost.
- Rotate the shared secret by updating both sides together (Convex + n8n).
- A laptop-hosted n8n only fires reminders while it is awake.
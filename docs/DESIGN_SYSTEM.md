# Design System — ShareShed

Version: 1.0 · Status: Draft

## 1. Principles

- Minimal and calm: the board should feel like a friendly noticeboard.
- Clarity over decoration: availability and status must be obvious.
- Accessible by default: WCAG 2.1 AA contrast and keyboard support.

## 2. Colors

| Token | Value | Use |
|---|---|---|
| `--background` | `#F8FAF9` | Page background |
| `--surface` | `#FFFFFF` | Cards, panels |
| `--foreground` | `#0F1B14` | Primary text |
| `--muted` | `#5B6B62` | Secondary text |
| `--primary` | `#1F7A4D` | Primary actions (shed green) |
| `--primary-foreground` | `#FFFFFF` | Text on primary |
| `--accent` | `#E8A33D` | Highlights, Trusted Lender badge |
| `--danger` | `#B3261E` | Decline, delete, overdue |
| `--success` | `#1F7A4D` | Available, returned |
| `--border` | `#E2E8E4` | Dividers, inputs |

Status colors — tool status:

| Status | Color | Meaning |
|---|---|---|
| available | success | No open loan |
| reserved | accent | Approved for a future date range |
| on loan | muted | Currently borrowed |

Status colors — loan status:

| Status | Color | Meaning |
|---|---|---|
| scheduled | accent | Approved, starts in the future |
| active | muted | Currently borrowed |
| overdue | danger | Past due date |
| returned | success | Returned |

## 3. Typography

| Role | Font | Size / weight |
|---|---|---|
| Display | Inter | 32–40px / 700 |
| Heading | Inter | 20–24px / 600 |
| Body | Inter | 14–16px / 400 |
| Label | Inter | 12–13px / 500 |
| Mono | JetBrains Mono | 12–14px / 400 |

## 4. Spacing

4px base scale: `4, 8, 12, 16, 24, 32, 48, 64`. Layout container max width 1120px.

## 5. Components

- **ToolCard**: name, category badge, condition, availability status.
- **CategoryBadge**: color-coded per category.
- **StatusPill**: tool status (available / reserved / on loan) and loan status
  (scheduled / active / overdue / returned), rendered from the matching token.
- **DateRangePicker**: start and end date, blocks past dates.
- **RequestRow**: borrower, date range, status, approve/decline actions.
- **EmptyState**: friendly message and primary action.
- **Toast**: success and error feedback.

## 6. Categories

`power tools`, `garden`, `kitchen`, `camping`, `cleaning`, `automotive`,
`electronics`, `other`.

## 7. Conditions

`new`, `like-new`, `good`, `fair`, `worn`.

## 8. Accessibility

- Every interactive element reachable by keyboard with a visible focus ring.
- Color is never the only signal; status also has text.
- Form inputs have labels and error text tied by `aria-describedby`.
- Minimum contrast 4.5:1 for body text.

## 9. Content

- Buttons use verbs: "List a tool", "Request to borrow", "Mark returned".
- Empty states explain the next step.
- Dates display as `12 Jun 2026` in the user's timezone.

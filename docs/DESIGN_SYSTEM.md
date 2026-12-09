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
| `--accent-strong` | `#8C5B10` | Text and icons on the amber tint |
| `--danger` | `#B3261E` | Decline, delete, overdue |
| `--success` | `#1F7A4D` | Available, returned |
| `--border` | `#E2E8E4` | Dividers, inputs |
| `--success-tint` | `#E7F4EC` | Available / returned pill and toast fill |
| `--accent-tint` | `#FDF1DC` | Reserved / pending pill fill |
| `--muted-tint` | `#EEF1EF` | On loan / active pill fill, neutral badge fill |
| `--danger-tint` | `#FBE9E8` | Overdue / declined pill and error toast fill |

Every token pair below is measured against its own background and passes WCAG AA
(4.5:1) for small text; see the `tint` rows above for the measured combinations.
Fills stay light and the text stays dark, so the same pair works in light mode
and inside cards.

Status colors — tool status:

| Status | Colour pair | Meaning |
|---|---|---|
| available | `bg-success-tint` / `text-success` | No open loan |
| reserved | `bg-accent-tint` / `text-accent-strong` | Approved for a future date range |
| on loan | `bg-muted-tint` / `text-muted` | Currently borrowed |

Status colors — loan status:

| Status | Colour pair | Meaning |
|---|---|---|
| scheduled | `bg-accent-tint` / `text-accent-strong` | Approved, starts in the future |
| active | `bg-muted-tint` / `text-muted` | Currently borrowed |
| overdue | `bg-danger-tint` / `text-danger` | Past due date |
| returned | `bg-success-tint` / `text-success` | Returned |

Status colors — request status:

| Status | Colour pair | Meaning |
|---|---|---|
| pending | `bg-accent-tint` / `text-accent-strong` | Waiting on the owner |
| approved | `bg-success-tint` / `text-success` | Accepted, loan created |
| declined | `bg-danger-tint` / `text-danger` | Refused by the owner |
| cancelled | `bg-muted-tint` / `text-muted` | Withdrawn or expired |

Pills also carry a dot in `currentColor` and the status in words, so the colour is
never the only signal. Class names must be written out in full (`bg-success-tint`);
Tailwind cannot see interpolated strings such as `bg-${tone}`.

## 3. Typography

| Role | Font | Size / weight |
|---|---|---|
| Display | Inter | 32–40px / 700 |
| Heading | Inter | 20–24px / 600 |
| Body | Inter | 14–16px / 400 |
| Label | Inter | 12–13px / 500 |
| Mono | JetBrains Mono | 12–14px / 400 |

Both families load through `next/font/google` in `app/layout.tsx` and are exposed
as `--font-inter` and `--font-jetbrains-mono`, bound to `font-sans` / `font-mono`.
Use `text-4xl` for page titles, `text-2xl` for the dashboard title, and
`text-xl font-semibold` for section headings (`h2`).

## 4. Spacing

4px base scale: `4, 8, 12, 16, 24, 32, 48, 64`. Layout container max width 1120px.

- Container: `components/ui/container.tsx` → `max-w-layout px-6`, where the
  `--container-layout` theme token is 1120px. Wrap every page in it.
- Radius: cards `rounded-xl` (12px), controls `rounded-lg` (8px), badges
  `rounded-md` (6px), pills `rounded-full`.

## 5. Components

Shared primitives live in `components/ui/`; domain components live in
`components/dashboard/`. Import them instead of re-writing classes.

| Component | File | Notes |
|---|---|---|
| `Button` / `buttonClass` | `components/ui/button.tsx` | Variants `primary`, `secondary`, `danger`, `ghost`; sizes `sm`, `md`. `buttonClass` styles links that must look like buttons. |
| `Card` / `cardClass` | `components/ui/card.tsx` | Surface + border + radius; `cardClass` for `<li>` rows. |
| `Field` / `inputClass` | `components/ui/field.tsx` | Renders the label, wires `aria-describedby` to the hint and error, and sets `aria-invalid`. Children receive `{ id, "aria-describedby", "aria-invalid" }`. |
| `Container` | `components/ui/container.tsx` | 1120px page container. |
| `EmptyState` | `components/ui/empty-state.tsx` | Friendly message plus optional primary action. |
| `Toast` | `components/ui/toast.tsx` | `success`, `error`, `info`; errors use `role="alert"`. |
| `ToolCard` | `components/dashboard/tool-card.tsx` | name, category badge, condition, availability status, optional description/image/trusted badge, `actions` in the header, children in the footer. |
| `CategoryBadge` | `components/dashboard/category-badge.tsx` | Colour-coded per category (see §6). |
| `StatusPill` | `components/dashboard/status-pill.tsx` | Tool status (available / reserved / on loan), loan status (scheduled / active / overdue / returned), and request status (pending / approved / declined / cancelled). |
| `DateRangePicker` | `components/dashboard/date-range-picker.tsx` | Labelled start and end date, `min` blocks past dates and the end never precedes the start. Server-side validation still applies. |
| `RequestRow` | `components/dashboard/request-row.tsx` | Tool, request status, date range or borrower detail, loan status plus activity, and the approve/decline/mark-returned actions as children. |

## 6. Categories

`power tools`, `garden`, `kitchen`, `camping`, `cleaning`, `automotive`,
`electronics`, `other`.

Category tints (the label always names the category, so the colour is a hint):

| Category | Tone |
|---|---|
| power tools, kitchen | `bg-accent-tint` / `text-accent-strong` |
| garden, camping | `bg-success-tint` / `text-success` |
| automotive | `bg-danger-tint` / `text-danger` |
| cleaning, electronics, other | `bg-muted-tint` / `text-muted` |

Unknown categories fall back to the muted tone.


## 7. Conditions

`new`, `like-new`, `good`, `fair`, `worn`.

## 8. Accessibility

- Every interactive element reachable by keyboard with a visible focus ring: use
  the shared `focusRing` from `components/ui/styles.ts` (or `Button` / `inputClass`,
  which already include it) rather than a bare `focus:outline-none`.
- Color is never the only signal; status also has text.
- Form inputs have labels and error text tied by `aria-describedby`; use `Field`.
- Minimum contrast 4.5:1 for body text. Verified pairs live in §2 — in particular
  `text-accent` on any light fill fails, so amber text uses `text-accent-strong`.
- Mutation feedback goes through `Toast` (`role="alert"` for errors).

## 9. Content

- Buttons use verbs: "List a tool", "Request to borrow", "Mark returned".
- Empty states explain the next step.
- Dates display as `12 Jun 2026` in the user's timezone via
  `formatDate` / `formatRange` in `components/dashboard/format.ts`, which use
  `Intl.DateTimeFormat`. Never format dates with `toISOString()`, which uses UTC
  and shifts the calendar day west of Greenwich.


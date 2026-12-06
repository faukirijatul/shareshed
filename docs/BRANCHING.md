# Branching Strategy

This document describes how code moves from a developer's machine to production. It follows the promotion pipeline `local` → `dev` → `staging` → `production` described in [ARCHITECTURE.md](./ARCHITECTURE.md) (section 7).

## Branches

| Branch | Environment | Purpose | Direct push |
|---|---|---|---|
| `main` | `production` | Code that is live or ready to go live | Not allowed |
| `staging` | `staging` | Acceptance testing (QA) and load testing | Not allowed |
| `dev` | `dev` | Daily integration | Not allowed |
| `feature/<name>` | `local` | One task | Allowed |
| `fix/<name>` | `local` | Non-urgent bug fix | Allowed |
| `hotfix/<name>` | `local` | Urgent production bug fix | Allowed |

`main`, `staging`, and `dev` are protected. Changes reach them only through a pull request (PR).

## Feature Flow

```
feature/a ──PR (squash)──┐
feature/b ──PR (squash)──┴─▶ dev ──PR (merge)──▶ staging ──PR (merge)──▶ main
                            (integration)      (QA, load test)       (production)
                                                                         │
                       staging ◀──sync PR (merge)── main ◀──────────────┘
                       dev     ◀──sync PR (merge)── staging
```

Every task is one branch and one PR into `dev`. Promotion to `staging` and `main` happens per release batch, not per task.

### Step 1: Start a branch from the latest `dev`

```bash
git checkout dev
git pull --ff-only origin dev
git switch -c feature/<short-name>
```

- Always branch from `dev`, not `main`. `dev` holds the latest work.
- Use the prefix that matches the work: `feature/` for new functionality, `fix/` for non-urgent bugs, `hotfix/` for urgent production bugs.
- Use lowercase words separated by hyphens, for example `feature/borrow-request-flow`.

### Step 2: Commit and push

```bash
git add <files>
git commit -m "feat: create borrow request with date-range validation"
git push -u origin feature/<short-name>
```

- Commit messages use conventional commit prefixes: `feat:`, `fix:`, `chore:`, `ci:`, `docs:`, `refactor:`, `test:`.
- Keep each commit focused. Several small commits are fine because the PR will be squashed.

### Step 3: Open a PR into `dev`

```bash
gh pr create --base dev --title "feat: create borrow request with date-range validation" --body "What changed, why, and how it was tested."
```

- Keep the PR small and focused on one task.
- If the change affects the API contract or the n8n webhook contract, update [API.md](./API.md) in the same PR.
- If the change affects a data rule, update [DATABASE.md](./DATABASE.md) in the same PR.

### Step 4: Wait for CI, then merge with squash

```bash
PR=$(gh pr list --head feature/<short-name> --json number -q '.[0].number')
gh pr checks "$PR" --watch
gh pr merge "$PR" --squash --delete-branch
```

- `--watch` waits until CI finishes. Merging before the required check passes is blocked by branch protection.
- `--squash` turns the branch into one clean commit on `dev`.
- `--delete-branch` removes the feature branch after merge. It is safe here because the feature branch is the head, not `dev`.

### Step 5: Promote `dev` to `staging` (per release batch)

```bash
gh pr create --base staging --head dev --title "release: promote dev to staging" --body "List of features in this batch."
PR=$(gh pr list --base staging --head dev --json number -q '.[0].number')
gh pr checks "$PR" --watch
gh pr merge "$PR" --merge
```

- Use `--merge`, not `--squash`, so the commits in `dev` are kept in `staging` with the same history.
- **Never add `--delete-branch` here.** For this PR, `dev` is the head branch, and deleting it would remove the integration branch.
- QA and product test in `staging`. If a bug is found, fix it in a new `fix/` branch from `dev` and promote again. Do not commit fixes directly to `staging`.

### Step 6: Release `staging` to `main`

```bash
gh pr create --base main --head staging --title "release: promote staging to main" --body "Release notes for this batch."
PR=$(gh pr list --base main --head staging --json number -q '.[0].number')
gh pr checks "$PR" --watch
gh pr merge "$PR" --merge
```

- Deploy to production happens after this merge (Vercel production and the Convex production deployment), and requires manual approval once CD is in place.
- Same rule as step 5: use `--merge` and never `--delete-branch`.

### Step 7: Sync `staging` and `dev` with `main` (after every release)

A merge into `main` creates a merge commit that does not exist in `staging` or `dev`. Sync them back so the three branches stay identical:

```bash
# 1. staging gets main's merge commit (fast-forward)
gh pr create --base staging --head main --title "chore: sync staging with main" --body "Sync after release."
PR=$(gh pr list --base staging --head main --json number -q '.[0].number')
gh pr checks "$PR" --watch
gh pr merge "$PR" --merge

# 2. dev gets everything from staging
gh pr create --base dev --head staging --title "chore: sync dev with staging" --body "Sync after release."
PR=$(gh pr list --base dev --head staging --json number -q '.[0].number')
gh pr checks "$PR" --watch
gh pr merge "$PR" --merge
```

Verify that both commands print nothing:

```bash
git fetch origin
git log --oneline origin/dev..origin/main
git log --oneline origin/staging..origin/main
```

Order matters: sync `staging` first, then `dev`.

### Troubleshooting

- **"base branch policy prohibits the merge"**: the required CI check has not finished yet. Run `gh pr checks <number> --watch`, then merge.
- **"ambiguous argument '#'"** in zsh: do not paste comments (`# ...`) into the command line. zsh treats them as arguments.
- **Local branch is behind origin**: run `git pull --ff-only` before creating a new branch.

## Hotfix Flow

For a critical bug in production. Hotfixes skip `dev` and `staging`, so they must be brought back afterwards.

### Step 1: Branch from `main`

```bash
git checkout main
git pull --ff-only origin main
git switch -c hotfix/<short-name>
```

### Step 2: Fix, commit, and merge into `main`

```bash
git push -u origin hotfix/<short-name>
gh pr create --base main --title "fix: <what is fixed>" --body "Root cause, fix, and how it was verified."
PR=$(gh pr list --head hotfix/<short-name> --json number -q '.[0].number')
gh pr checks "$PR" --watch
gh pr merge "$PR" --squash --delete-branch
```

Deploy to production after the merge.

### Step 3: Bring the fix into `staging` and `dev`

Use the sync steps in [Step 7](#step-7-sync-staging-and-dev-with-main-after-every-release): PR `main → staging`, then `staging → dev`. Do not copy the fix by hand, because the sync keeps the history clean.

## Pull Request Rules

- One task per PR. Keep PRs small enough to review in one sitting.
- CI (`Lint, typecheck, and test`) must pass before merge. Branch protection enforces this.
- Approvals are currently 0 because the repository has a single maintainer. Raise the count to 1 once a second engineer joins (see [Branch Protection](#branch-protection)).
- If the change affects the API or webhook contract, update [API.md](./API.md) in the same PR.
- Feature and fix PRs into `dev` use `--squash`. Promotion and sync PRs use `--merge`. Never use `--delete-branch` on a PR whose head is `dev`, `staging`, or `main`.
- Commit messages follow conventional commits: `feat:`, `fix:`, `chore:`, `ci:`, `docs:`, `refactor:`, `test:`.

## Branch Protection

Set up on GitHub for `main`, `staging`, and `dev`:

- Require a pull request before merging, with 0 approving reviews (single maintainer). Change this to 1 when a second engineer joins.
- Require the `Lint, typecheck, and test` status check to pass before merging.
- Block force pushes and branch deletion.
- Administrators are not enforced (`enforce_admins: false`), so the owner can still push in an emergency.

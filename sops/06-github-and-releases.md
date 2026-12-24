# SOP-06 · GitHub Maintenance, Security & Release Management

**Goal:** Keep `itsyourpriyansu-cloud/friday-v1-zero` automatically tested on every commit, protected against accidental breakage, and effortless for a solo founder to operate.

---

## 1. One-Time GitHub Settings Setup (5 Minutes in GitHub UI)
Do these once on `https://github.com/itsyourpriyansu-cloud/friday-v1-zero/settings`:

1. **Make the Repo Private** before the first real seller, key or customer detail (it is public today, by choice): `Settings → General → Danger Zone → Change visibility → Make private`.
2. **Turn On Security Alerts:** `Settings → Code security` → enable:
   - **Dependabot alerts** & **Dependabot security updates**
   - **Secret scanning** & **Push protection** (blocks accidental `.env` / AWS / Cashfree key pushes)
   - **Free plan limit:** [branch protection](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-protected-branches/about-protected-branches) works on public repositories only, and [secret scanning](https://docs.github.com/code-security/secret-scanning/about-secret-scanning) is free on public ones only. Once private, the green CI tick still shows, but GitHub will not block a bad merge or a pushed key unless you pay.
3. **Solo-Safe Branch Protection on `main`:** `Settings → Branches → Add branch ruleset (or protection rule)` for `main`:
   - ✅ **Require a pull request before merging** — set **Required approvals = `0`** (so you never lock yourself out as a solo founder!).
   - ✅ **Require status checks to pass before merging** → select **`check-and-test`** (from `.github/workflows/ci.yml`).
   - ✅ **Block force pushes** and **Restrict deletions**.

---

## 2. Daily Git Workflow (Trunk-Based Development)
Keep `main` always green and deployable:

```bash
# 1. Start a short-lived branch (<24 hours)
git checkout main && git pull
git checkout -b feat/salon-chair-filter

# 2. Make small, focused edits + verify locally
npm run check
npm test

# 3. Commit with Conventional Commits
git add -A
git commit -m "feat(salon): allow buyer to pick preferred stylist"

# 4. Push & open a PR → wait for green CI → Squash & Merge → Delete branch
git push -u origin feat/salon-chair-filter
```

### Conventional Commit Prefixes (Keep History Scannable)
- `feat:` — new user-facing capability
- `fix:` — bug fix
- `docs:` — documentation, SOPs, ADRs, blueprint updates
- `design:` — CSS tokens, layout polish, Brilliant ledger updates
- `ml:` — AI training data, model weights, or eval changes
- `test:` — new or improved tests
- `chore:` — CI, dependencies, tooling

---

## 3. Automated CI & Dependency Hygiene (Already Wired in `.github/`)
- **[.github/workflows/ci.yml](../.github/workflows/ci.yml):** Runs on every push to `main` and every PR with least-privilege permissions (`contents: read`), SHA-pinned actions, Node 24, and PostgreSQL 18 (`npm run check` + `npm test`).
- **[.github/dependabot.yml](../.github/dependabot.yml):** Checks `npm` and `github-actions` weekly for security patches. Since runtime dependencies are just `pg`, maintenance takes ~2 minutes/week.
- **[.github/PULL_REQUEST_TEMPLATE.md](../.github/PULL_REQUEST_TEMPLATE.md):** Quick 6-item self-review checklist before merging.

---

## 4. Releases, Tags & Rollbacks
Whenever you reach a demo milestone or deploy to live sellers:
1. Move completed items from `[Unreleased]` into a version heading in [CHANGELOG.md](../CHANGELOG.md) (e.g., `v0.2.0`).
2. Tag `main` so you always have an instant rollback anchor:
   ```bash
   git tag -a v0.2.0 -m "Pilot ready: 6 shop types + Cashfree sandbox"
   git push origin v0.2.0
   ```
3. To roll back a bad release cleanly without rewriting history:
   ```bash
   git revert <bad-commit-sha>
   ```

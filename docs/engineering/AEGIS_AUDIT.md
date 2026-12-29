# Project Aegis Audit — CreatorX

Author: Praveen Kumar Jayswal. Base: main `e69638c`, 29 Dec 2026. Static forensic audit (security, backend, frontend in parallel); runtime tests not re-run in the audit environment — see the handover report for the exact verification boundary.

## Verdict: CONDITIONALLY READY
No confirmed P0 in the default SQLite/no-Redis configuration. Public registration is the largest live risk: no email verification/CAPTCHA, own-workspace admin for every registrant, and platform-credential fallbacks (LLM/mail/scraping) can be spent by strangers if those server keys are configured. Until quotas + verification exist, prefer invite-only (`ALLOW_PUBLIC_REGISTRATION=false`) or a restricted new-account tier.

## Fixed in the Aegis patch
OAuth-callback HTML escaping; Google `returnTo` protocol-relative redirect; scheduled-publish global tick restricted to platform admin; soft-deleted workspaces stop resolving; contact mailbox must belong to the same workspace; auth email normalization/validation + password/name length caps; LLM cache async Redis handling + full-request SHA-256 key (system prompt included); skip-link no longer breaks HashRouter; BYOK header only on AI routes; login docs corrected for public mode.

## Top remaining risks (registry summary)
P0/P1: Redis LLM cache (fixed above); duplicate outreach on send/retry reset; cross-workspace mailbox (fixed at write, re-check in worker still advised); email claim stranded in `sending` on throw; agent-run insert/execute race; SQLite FKs off + global transaction collisions; discovery_results missing workspace_id; job-queue delayed-job wake + BullMQ semantics; scheduler enqueue-failure stranding; detached setTimeout work lost on restart; safeFetch body buffered before cap + DNS-rebinding gap; OAuth state not session-bound; Ghost/WordPress/SMTP SSRF; platform SMTP credential capture via blank mailbox fields; reset-link Origin poisoning + sessions not revoked; webhook replay/idempotency; unverified-email pre-hijacking (Google link, invite auto-join, bootstrap promotion).
Frontend: workspace-header first-load race; invisible-but-tabbable mobile sidebar; mouse-only WorkspaceSwitcher; unvalidated external URLs in href/window.open; toast-only load failures; test gaps (App routing, contexts, api/client, auth pages; e2e not in CI).
Legal: `LICENSE`/`NOTICE.md` are 1-byte files while package.json declares MIT — restore licence text + required attribution before any originality claim. Owner decision, not code.

## Public-registration containment checklist
Email verification + CAPTCHA; per-account/IP/workspace quotas and global spend circuit breaker; BYOK-only AI for new accounts; no platform mail identity for new workspaces; SSRF egress allowlist; monitor Users page; one-env rollback to invite-only.

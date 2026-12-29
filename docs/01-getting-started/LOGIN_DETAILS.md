# Login Details

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


> No passwords, API keys or secrets are recorded here. Credentials live only in the deployment environment / Secure Vault.

## URLs (Verified, `client/src/App.jsx` hash routes)
- Live app: https://creatorx-m1zk.onrender.com/
- Login: https://creatorx-m1zk.onrender.com/#/login (also `/#/auth`)
- Invite-code signup: `/#/signup` · Accept email invite: `/#/accept-invite`
- Forgot password: `/#/forgot-password` · Reset: `/#/reset-password`
- Admin pages: `/#/users`, `/#/invite-codes`, `/#/apify-runs`
- Connections / BYOK: `/#/connections` · Analytics: `/#/analytics`

## Admin account
- **Admin login email:** `praveenjayswal625@gmail.com`
- **Password:** not documented — held by the owner / Secure Vault only.
- Bootstrap is controlled by env names `ADMIN_EMAIL`, `ADMIN_NAME`, `ADMIN_PASSWORD` (values set in Render, never in repo). The admin is recreated idempotently on boot (`.env.example`), so it survives redeploys; durable data needs `DATABASE_URL` (Supabase Postgres in production) or a persistent SQLite volume.

## Access flow
1. Fresh deployment with zero users → first account created becomes admin.
2. Registration mode is controlled by `ALLOW_PUBLIC_REGISTRATION`. Production was switched to **public signup** on 29 Dec 2026 (`true`); new users get only their own workspace, never platform admin. Public mode has no email verification/CAPTCHA yet — monitor spam and platform-quota abuse, and set it back to `false` to return to invite-only.
3. Admin creates invite codes at `/#/invite-codes` (choose role carefully — Admin grants workspace admin; default max uses 1) or per-email invites accepted at `/#/accept-invite`.
4. Sessions use HttpOnly cookie + CSRF; bearer token remains for API clients (`server/auth.js`).

## Roles (`server/rbac.js`)
| Role | Access |
|---|---|
| `admin` | Everything: users, invites, deletes, mailbox/connection credentials, system |
| `editor` (legacy `member`) | Create/edit campaigns, KOLs, contacts, content; send outreach; run agents; export. No deletes |
| `viewer` | Read-only |
Role is workspace-scoped: admin in one workspace can be viewer in another (`server/workspace-middleware.js`).

## If login breaks
Cold start (~50s on Render free) can delay setup-status; the UI retries and offers Retry — do not recreate accounts during wake-up. If “Create admin account” reappears, check persistence (`DATABASE_URL`) first: ephemeral SQLite wipes users on redeploy. Never share the admin password in chat or docs; rotate via deployment env + Secure Vault.

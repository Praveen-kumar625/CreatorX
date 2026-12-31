# Features (evidence-based)

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


| Feature | State | Evidence |
|---|---|---|
| Campaigns, pipeline, contacts, KOL DB | Implemented | `client/src/pages/*`, `server/index.js` |
| Analytics/ROI in ₹ | Implemented, live-verified | `client/src/utils/currency.js`, AnalyticsPage |
| BYOK 10 AI providers (incl. Nebius Token Factory) | Implemented, Gemini live-tested; Nebius not live-tested (needs a user key) | `client/src/api/byok.js`, `server/llm/index.js`, `server/__tests__/llm-byok.test.js` |
| Invite-only auth, RBAC | Implemented | `server/auth.js`, `server/rbac.js` |
| Supabase/Postgres persistence | Implemented, live-verified | `DATABASE_URL`, `server/migrations.js` |
| Discovery (YouTube/X/Reddit/TikTok/Instagram) | Implemented, needs keys/opt-in | `server/*-discovery.js` |
| Marketplace | Partial — sample data | `server/marketplace.js`, MarketplacePage |
| Email outreach (Gmail/Resend/SMTP) | Implemented, needs setup | `server/email.js`, `server/mailbox-oauth-gmail.js` |
| Publishing/social ops | Implemented, needs OAuth | `server/publish/oauth.js`, `packages/social-ops/` |

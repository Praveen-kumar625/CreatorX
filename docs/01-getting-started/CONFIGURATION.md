# Configuration

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.


Source of truth: `.env.example`. Names only — never commit values.

| Variable | Purpose | Required |
|---|---|---|
| `DATABASE_URL` | PostgreSQL; omit for SQLite | Production persistence |
| `SQLITE_DB_PATH` | SQLite file on persistent volume | If SQLite in prod |
| `MAILBOX_ENCRYPTION_KEY` | Encrypt OAuth/mailbox credentials (32-byte base64) | **Production boot fails without it** |
| `ADMIN_EMAIL` / `ADMIN_NAME` / `ADMIN_PASSWORD` | Bootstrap admin, recreated idempotently on boot | Recommended prod |
| `ALLOW_PUBLIC_REGISTRATION` | `false` = invite-only | Set explicitly |
| `MAX_PUBLIC_REGISTRATIONS_PER_DAY` | Public-signup abuse cap per rolling 24h (default 50; first-admin setup never capped). Disposable-email domains and honeypot submissions are rejected; signups limited to 5/hour/IP | Optional |
| `CORS_ORIGINS` | Production CORS allowlist | Prod |
| `ANTHROPIC_API_KEY` / `OPENAI_API_KEY` / `GOOGLE_AI_API_KEY` / `OPENROUTER_API_KEY` / `GROQ_API_KEY` / `DEEPSEEK_API_KEY` / `OLLAMA_API_KEY` / `NEBIUS_API_KEY` (+ `LLM_DEFAULT_PROVIDER`, `<PROVIDER>_MODEL` e.g. `NEBIUS_MODEL`) | Server LLM fallback (BYOK preferred; Nebius Token Factory is OpenAI-compatible at `https://api.tokenfactory.nebius.com/v1/`) | Optional |
| `YOUTUBE_API_KEY`, `HUNTER_API_KEY`, `APIFY_TOKEN` | Discovery/enrichment | Optional |
| `RESEND_API_KEY`, `SMTP_*`, `GMAIL_OAUTH_*` | Email sending | Optional |
| `GOOGLE_OAUTH_*`, `OAUTH_CALLBACK_BASE` | Google sign-in/OAuth callbacks | Optional |
| `SCRAPING_ENABLED` | Opt-in creator-data collection | Off default |
| `REDIS_URL` | BullMQ/cache/rate-limit; in-process fallback otherwise | Optional |
| `SENTRY_DSN`, `OTEL_EXPORTER_OTLP_ENDPOINT` | Observability, no-op unset | Optional |
| `VITE_API_BASE`, `VITE_USD_INR_RATE`, `VITE_SENTRY_*` | Client build-time | Optional |

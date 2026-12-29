# Database

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

SQLite (`better-sqlite3`) default; PostgreSQL (`pg`) via `DATABASE_URL`; migrations in `server/migrations.js` (24 applied in production Supabase, Verified). Workspace-scoped tables; credentials encrypted at rest (`server/encryption.js`, legacy plaintext migrated at boot). Exact table catalogue: read `server/database.js` + `server/migrations.js` — do not infer relationships beyond schema-contract tests (`server/__tests__/schema-contract.test.js`). Backup: provider backups for Postgres; file copy for SQLite volume.

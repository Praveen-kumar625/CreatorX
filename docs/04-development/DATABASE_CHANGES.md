# Database Changes

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Add migration in `server/migrations.js` supporting both SQLite and Postgres; keep workspace_id scoping; test migration concurrency + schema contract; never edit applied migrations.

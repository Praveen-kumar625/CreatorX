# First Run

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Fresh deployment: sign-in page offers **Create the first admin account**; that account becomes admin, then registration is invite-only unless `ALLOW_PUBLIC_REGISTRATION=true` (README, `client/src/hooks/useSetupStatus.js`). With `ADMIN_*` env set, bootstrap admin is ensured on every boot. Verify setup status shows registration closed after admin exists.

# Authentication Flow

> Author: Praveen Kumar Jayswal. Evidence: repository main `2c75507`, inspected 29 Dec 2026. Claims marked Verified / Inferred / Unknown.

Login `POST /api/auth/login`; session HttpOnly cookie + CSRF double-submit; bearer for API clients; Google sign-in optional (`server/auth-google.js`); invite-code and per-email invite flows; forgot/reset password pages. See [Login details](../01-getting-started/LOGIN_DETAILS.md).

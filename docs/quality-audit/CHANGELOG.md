Author: Praveen Kumar Jayswal

Audit date: 29 December 2026. Base: `76b83c9` on branch `operation-omega-audit`. Local isolated tests only; no production operation, push, secret, or paid service was used.

# Changelog

- Bound OAuth state to the initiating browser session.
- Added DNS resolve-and-pin and streaming response caps.
- Made invite redemption transactional.
- Added pagination caps, explicit SQLite foreign keys and BASE_PATH-aware SPA fallback.
- Fixed Content Studio, Agents, Conductor and context race/error handling.
- Improved accessibility semantics and unsafe-link handling.
- Aligned Docker/compose BASE_PATH, slimmed runtime image and strengthened CI/e2e/docs checks.

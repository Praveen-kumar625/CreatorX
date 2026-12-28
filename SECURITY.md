<!-- Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. -->
# Security Policy

## Supported use

CreatorX is currently a development and learning codebase derived from
InfluenceX. Do not deploy it publicly until authentication, OAuth-token
storage, dependency, and production-configuration reviews are complete.

## Reporting a vulnerability

Report suspected vulnerabilities privately to the repository owner. Do not
publish credentials, tokens, personal data, or exploit details in a public
issue.

Include:

- Affected version or commit
- Reproduction steps using test data
- Expected and actual behaviour
- Potential impact
- Suggested mitigation, if known

## Secret handling

- Never commit `.env`, API keys, OAuth tokens, passwords, or private keys.
- Rotate a secret immediately if it appears in Git history, logs, screenshots,
  or a public message.
- Use unique secrets for development, staging, and production.
- Encrypt OAuth tokens at rest with a managed, rotatable key.
- Keep database and Redis services on private networks.

## Production requirements

- HTTPS only
- `HttpOnly`, `Secure`, `SameSite` session cookies
- CSRF protection for cookie-authenticated state-changing requests
- Restrictive CORS allowlist
- Rate limiting and audit logging
- Verified backups and restore procedure
- Dependency and secret scanning in CI

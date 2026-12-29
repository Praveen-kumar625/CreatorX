/* Author: Praveen Kumar Jayswal */
/**
 * Client-facing view of a mailbox_accounts row.
 *
 * GET /api/mailboxes is a data.read route, so viewers and editors can list
 * sending identities. The credential *hints* (SMTP host/port/username,
 * whether an API key / password / refresh token is stored, the linked Gmail
 * identity) are a different class: they describe how to reach the credential
 * and are only needed by the mailbox.manage edit form. They are therefore
 * disclosed only when the caller holds mailbox.manage in the current
 * workspace (`includeCredentialHints`), and redacted — same shape, null /
 * false values — for everyone else. Secure by default: omitting the option
 * redacts.
 *
 * last_error is redacted with the hints: SMTP verify errors are raw driver
 * text and routinely embed the host and username being authenticated.
 */

const secrets = require('./secrets');

const REDACTED_CREDENTIALS = Object.freeze({
  has_api_key: false,
  smtp_host: null,
  smtp_port: null,
  smtp_user: null,
  has_smtp_pass: false,
  has_refresh_token: false,
  gmail_user_email: null,
});

function sanitizeMailbox(row, { includeCredentialHints = false } = {}) {
  if (!row) return row;
  const { credentials_encrypted, ...safe } = row;
  if (!includeCredentialHints) {
    return { ...safe, last_error: null, credentials: { ...REDACTED_CREDENTIALS } };
  }
  let creds = {};
  if (credentials_encrypted) {
    try { creds = secrets.decrypt(credentials_encrypted) || {}; }
    catch { creds = {}; }
  }
  return {
    ...safe,
    // Only expose non-secret hints to the client — never the secrets.
    credentials: {
      has_api_key: !!creds.api_key,
      smtp_host: creds.smtp_host || null,
      smtp_port: creds.smtp_port || null,
      smtp_user: creds.smtp_user || null,
      has_smtp_pass: !!creds.smtp_pass,
      has_refresh_token: !!creds.refresh_token,
      gmail_user_email: creds.gmail_user_email || null,
    },
  };
}

/**
 * Deployment-level env mail fallback, as shown next to the mailbox list.
 * The configured booleans are harmless UI state; fromEmail falls back to
 * SMTP_USER, i.e. a credential username, so it follows the same
 * mailbox.manage gate as the per-mailbox hints.
 */
function mailboxEnvFallback(env = process.env, { includeCredentialHints = false } = {}) {
  return {
    hasResend: !!env.RESEND_API_KEY,
    hasSmtp: !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS),
    fromEmail: includeCredentialHints
      ? (env.RESEND_FROM_EMAIL || env.SMTP_USER || null)
      : null,
  };
}

module.exports = { sanitizeMailbox, mailboxEnvFallback };

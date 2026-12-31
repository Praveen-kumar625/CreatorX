/* Author: Praveen Kumar Jayswal */
/**
 * Public-registration abuse guard.
 *
 * Pure helpers used by POST /api/auth/register. Kept separate from
 * server/index.js so the rules are unit-testable without booting Express.
 * These are friction controls, not identity proof: they slow bulk fake
 * signups while keeping genuine registration one step.
 */

const DISPOSABLE_EMAIL_DOMAINS = new Set([
  'mailinator.com',
  'guerrillamail.com',
  '10minutemail.com',
  'tempmail.com',
  'temp-mail.org',
  'yopmail.com',
  'throwawaymail.com',
  'getnada.com',
  'sharklasers.com',
  'dispostable.com',
]);

function emailDomain(email) {
  if (typeof email !== 'string') return '';
  const at = email.lastIndexOf('@');
  if (at < 0) return '';
  return email.slice(at + 1).trim().toLowerCase();
}

function isDisposableEmail(email) {
  return DISPOSABLE_EMAIL_DOMAINS.has(emailDomain(email));
}

/**
 * Honeypot: the signup form carries a hidden `website` field that humans
 * never see or fill. Any non-empty value means a bot filled every field.
 */
function honeypotTripped(body) {
  if (!body || typeof body !== 'object') return false;
  const value = body.website;
  return typeof value === 'string' && value.trim().length > 0;
}

function dailyCap(env = process.env) {
  const parsed = parseInt(env.MAX_PUBLIC_REGISTRATIONS_PER_DAY, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 50;
}

/**
 * @param {Object} opts
 * @param {boolean} opts.setupRequired  First-admin bootstrap; never capped.
 * @param {number}  opts.registeredToday Accounts created in the last 24h.
 * @param {number}  [opts.cap]          Override for tests.
 */
function dailyCapReached({ setupRequired, registeredToday, cap } = {}) {
  if (setupRequired) return false;
  const limit = Number.isFinite(cap) && cap > 0 ? cap : dailyCap();
  return (registeredToday || 0) >= limit;
}

module.exports = {
  DISPOSABLE_EMAIL_DOMAINS,
  emailDomain,
  isDisposableEmail,
  honeypotTripped,
  dailyCap,
  dailyCapReached,
};

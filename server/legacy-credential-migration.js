/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

/**
 * Encrypt legacy plaintext credential rows at boot.
 *
 * Platform OAuth tokens and mailbox credentials are written encrypted by
 * current code, but rows created before that change can still be plaintext.
 * Reads pass plaintext through for compatibility, so without this sweep a
 * dormant connection would stay plaintext indefinitely. Idempotent: values
 * already carrying an encryption prefix are left untouched.
 */

const encryption = require('./encryption');

async function migrateLegacyCredentials({ query, exec }) {
  let platformRows = 0;
  let mailboxRows = 0;

  const conns = await query('SELECT id, access_token, refresh_token, metadata FROM platform_connections');
  for (const row of conns.rows || []) {
    const fields = ['access_token', 'refresh_token', 'metadata'];
    const updates = fields.filter((f) => row[f] && !encryption.isEncrypted(row[f]));
    if (!updates.length) continue;
    const set = updates.map((f) => `${f} = ?`).join(', ');
    await exec(
      `UPDATE platform_connections SET ${set} WHERE id = ?`,
      [...updates.map((f) => encryption.encrypt(String(row[f]))), row.id]
    );
    platformRows += 1;
  }

  const boxes = await query('SELECT id, credentials_encrypted FROM mailbox_accounts');
  for (const row of boxes.rows || []) {
    const value = row.credentials_encrypted;
    if (!value || encryption.isEncrypted(value)) continue;
    await exec(
      'UPDATE mailbox_accounts SET credentials_encrypted = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [encryption.encrypt(String(value)), row.id]
    );
    mailboxRows += 1;
  }

  return { platformRows, mailboxRows };
}

module.exports = { migrateLegacyCredentials };

/* Author: Praveen Kumar Jayswal */
/**
 * BYOK OAuth client credentials, per workspace.
 *
 * A workspace admin can paste their own OAuth app Client ID + Client
 * Secret for a platform (X, LinkedIn, Meta, Google, ...) in Connections.
 * Values are encrypted at rest with the same enc:v1 envelope as platform
 * tokens (server/encryption.js), are never returned by any API (only a
 * masked client-id hint), and are never logged. Workspace credentials
 * take precedence over deployment env vars (see publish/oauth.js
 * resolveCredentials), so every workspace controls its own app, quota
 * and consent screen — no server env change or redeploy needed.
 */
const { encrypt, decrypt } = require('./encryption');
const publishOauth = require('./publish/oauth');

const MAX_LEN = 512;

function validateCredentials(input) {
  const clientId = String(input?.client_id ?? input?.clientId ?? '').trim();
  const clientSecret = String(input?.client_secret ?? input?.clientSecret ?? '').trim();
  if (!clientId) return { error: 'Client ID is required' };
  if (!clientSecret) return { error: 'Client Secret is required' };
  if (clientId.length > MAX_LEN || clientSecret.length > MAX_LEN) {
    return { error: 'Client ID / Secret is too long' };
  }
  if (/\s/.test(clientId) || /\s/.test(clientSecret)) {
    return { error: 'Client ID / Secret must not contain spaces — copy the exact value from the provider console' };
  }
  return { clientId, clientSecret };
}

function maskClientId(clientId) {
  const v = String(clientId || '');
  return v.length <= 4 ? '••••' : `••••${v.slice(-4)}`;
}

/** Decrypted credentials for one provider in one workspace, or null. */
async function getWorkspaceCredentials(queryOne, workspaceId, providerName) {
  const key = publishOauth.credKeyFor(providerName);
  if (!key) return null;
  const row = await queryOne(
    'SELECT client_id_enc, client_secret_enc FROM oauth_client_credentials WHERE workspace_id = ? AND cred_key = ?',
    [workspaceId, key]
  );
  if (!row) return null;
  try {
    const clientId = decrypt(row.client_id_enc);
    const clientSecret = decrypt(row.client_secret_enc);
    return clientId && clientSecret ? { clientId, clientSecret } : null;
  } catch {
    return null; // rotated key etc. — treat as not configured, never throw secrets around
  }
}

/** Set of credKeys configured for a workspace (no values loaded). */
async function configuredCredKeys(query, workspaceId) {
  const r = await query(
    'SELECT cred_key FROM oauth_client_credentials WHERE workspace_id = ?',
    [workspaceId]
  );
  return new Set((r.rows || []).map(row => row.cred_key));
}

/** Masked hints per credKey for display: { meta: '••••ab12' }. */
async function maskedHints(query, workspaceId) {
  const r = await query(
    'SELECT cred_key, client_id_enc FROM oauth_client_credentials WHERE workspace_id = ?',
    [workspaceId]
  );
  const hints = {};
  for (const row of r.rows || []) {
    try { hints[row.cred_key] = maskClientId(decrypt(row.client_id_enc)); } catch { hints[row.cred_key] = '••••'; }
  }
  return hints;
}

async function saveWorkspaceCredentials(exec, queryOne, { workspaceId, providerName, clientId, clientSecret, userId, uuid }) {
  const key = publishOauth.credKeyFor(providerName);
  if (!key) throw new Error(`Unknown provider: ${providerName}`);
  const existing = await queryOne(
    'SELECT id FROM oauth_client_credentials WHERE workspace_id = ? AND cred_key = ?',
    [workspaceId, key]
  );
  if (existing) {
    await exec(
      'UPDATE oauth_client_credentials SET client_id_enc = ?, client_secret_enc = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [encrypt(clientId), encrypt(clientSecret), userId || null, existing.id]
    );
  } else {
    await exec(
      'INSERT INTO oauth_client_credentials (id, workspace_id, cred_key, client_id_enc, client_secret_enc, updated_by) VALUES (?, ?, ?, ?, ?, ?)',
      [uuid(), workspaceId, key, encrypt(clientId), encrypt(clientSecret), userId || null]
    );
  }
  return { credKey: key, client_id_hint: maskClientId(clientId) };
}

async function deleteWorkspaceCredentials(exec, workspaceId, providerName) {
  const key = publishOauth.credKeyFor(providerName);
  if (!key) return 0;
  const r = await exec(
    'DELETE FROM oauth_client_credentials WHERE workspace_id = ? AND cred_key = ?',
    [workspaceId, key]
  );
  return r.rowCount || 0;
}


// --- Single-secret data API keys (e.g. YouTube Data API v3 key) --------
// Stored in the same encrypted table under a fixed cred_key; the key lives
// in client_secret_enc and only a masked hint is ever returned.
const DATA_API_KEYS = {
  youtube: { credKey: 'youtube_api_key', envVar: 'YOUTUBE_API_KEY', label: 'YouTube Data API key' },
};

function validateDataApiKey(raw) {
  const key = String(raw || '').trim();
  if (!key) return { error: 'API key is required' };
  if (key.length > MAX_LEN) return { error: 'API key is too long' };
  if (/\s/.test(key)) return { error: 'API key must not contain spaces — copy the exact value from Google Cloud Console' };
  return { key };
}

async function getDataApiKey(queryOne, workspaceId, name) {
  const def = DATA_API_KEYS[name];
  if (!def) return null;
  if (workspaceId) {
    const row = await queryOne(
      'SELECT client_secret_enc FROM oauth_client_credentials WHERE workspace_id = ? AND cred_key = ?',
      [workspaceId, def.credKey]
    ).catch(() => null);
    if (row) {
      try {
        const key = decrypt(row.client_secret_enc);
        if (key) return { key, source: 'workspace' };
      } catch { /* fall through to env */ }
    }
  }
  const envKey = process.env[def.envVar];
  return envKey ? { key: envKey, source: 'env' } : null;
}

async function saveDataApiKey(exec, queryOne, { workspaceId, name, key, userId, uuid }) {
  const def = DATA_API_KEYS[name];
  if (!def) throw new Error(`Unknown data API key: ${name}`);
  const existing = await queryOne(
    'SELECT id FROM oauth_client_credentials WHERE workspace_id = ? AND cred_key = ?',
    [workspaceId, def.credKey]
  );
  if (existing) {
    await exec(
      'UPDATE oauth_client_credentials SET client_id_enc = ?, client_secret_enc = ?, updated_by = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?',
      [encrypt(maskClientId(key)), encrypt(key), userId || null, existing.id]
    );
  } else {
    await exec(
      'INSERT INTO oauth_client_credentials (id, workspace_id, cred_key, client_id_enc, client_secret_enc, updated_by) VALUES (?, ?, ?, ?, ?, ?)',
      [uuid(), workspaceId, def.credKey, encrypt(maskClientId(key)), encrypt(key), userId || null]
    );
  }
  return { hint: maskClientId(key) };
}

async function deleteDataApiKey(exec, workspaceId, name) {
  const def = DATA_API_KEYS[name];
  if (!def) return 0;
  const r = await exec(
    'DELETE FROM oauth_client_credentials WHERE workspace_id = ? AND cred_key = ?',
    [workspaceId, def.credKey]
  );
  return r.rowCount || 0;
}

module.exports = {
  DATA_API_KEYS,
  validateDataApiKey,
  getDataApiKey,
  saveDataApiKey,
  deleteDataApiKey,
  validateCredentials,
  maskClientId,
  getWorkspaceCredentials,
  configuredCredKeys,
  maskedHints,
  saveWorkspaceCredentials,
  deleteWorkspaceCredentials,
};

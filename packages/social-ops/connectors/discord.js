/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const { PLATFORMS } = require('../capabilities');
const { ok, fail, httpFailure, readJson, resolveDeps } = require('../result');

const API = 'https://discord.com/api/v10';
const WEBHOOK_RE = /^https:\/\/(discord|discordapp)\.com\/api\/webhooks\/\d+\/[A-Za-z0-9_-]+/;

function validate(payload = {}) {
  const errors = [];
  const t = PLATFORMS.discord.text;
  const hasContent = Boolean((payload.text || '').trim() || payload.embed || (payload.mediaUrls && payload.mediaUrls.length));
  if (!hasContent) errors.push('text, embed, or media is required');
  if ((payload.text || '').length > t.maxLength) errors.push(`text exceeds ${t.maxLength} characters`);
  return errors;
}

async function publish(credentials, payload = {}, depsIn) {
  const deps = resolveDeps(depsIn);
  const creds = credentials || {};
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });

  const body = {
    content: payload.text || '',
    allowed_mentions: { parse: [] },
  };
  if (payload.embed) body.embeds = [payload.embed];

  if (creds.webhookUrl) {
    if (!WEBHOOK_RE.test(String(creds.webhookUrl))) {
      return fail('discord: invalid webhookUrl (must be https://discord.com/api/webhooks/...)', { kind: 'auth' });
    }
    const sep = creds.webhookUrl.includes('?') ? '&' : '?';
    const res = await deps.fetch(`${creds.webhookUrl}${sep}wait=true`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    if (!res.ok) return httpFailure('Discord webhook', res);
    const j = await readJson(res);
    return ok({ externalId: (j && j.id) || null, url: null, mode: 'webhook', status: 'published' });
  }

  if (!creds.botToken || !creds.channelId) {
    return fail('discord: botToken + channelId (or webhookUrl) is required', { kind: 'auth' });
  }

  const res = await deps.fetch(`${API}/channels/${encodeURIComponent(creds.channelId)}/messages`, {
    method: 'POST',
    headers: { Authorization: `Bot ${creds.botToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  if (!res.ok) return httpFailure('Discord message', res);
  const j = await readJson(res);
  const msgId = (j && j.id) || null;
  const guildId = j && j.guild_id;
  return ok({
    externalId: msgId,
    url: guildId && msgId ? `https://discord.com/channels/${guildId}/${creds.channelId}/${msgId}` : null,
    mode: 'bot',
    status: 'published',
  });
}

async function fetchMetrics(credentials, externalId, depsIn) {
  const deps = resolveDeps(depsIn);
  const creds = credentials || {};
  if (creds.webhookUrl && !creds.botToken) {
    return { available: false, reason: 'webhooks cannot read message metrics' };
  }
  if (!creds.botToken || !creds.channelId) return { available: false, reason: 'botToken and channelId are required' };
  if (!externalId) return { available: false, reason: 'externalId is required' };
  const res = await deps.fetch(`${API}/channels/${encodeURIComponent(creds.channelId)}/messages/${encodeURIComponent(externalId)}`, {
    headers: { Authorization: `Bot ${creds.botToken}` },
  });
  if (!res.ok) return { available: false, reason: (await httpFailure('Discord message', res)).error, status: res.status };
  const j = await readJson(res);
  const reactions = ((j && j.reactions) || []).reduce((sum, r) => sum + (r.count || 0), 0);
  return { available: true, metrics: { impressions: null, views: null, likes: reactions, comments: null, shares: null, saves: null, raw: j } };
}

module.exports = { platform: 'discord', capabilities: PLATFORMS.discord, validate, publish, fetchMetrics };

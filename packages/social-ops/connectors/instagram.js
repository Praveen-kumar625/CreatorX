/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const { PLATFORMS } = require('../capabilities');
const { ok, fail, httpFailure, readJson, resolveDeps } = require('../result');

const GRAPH = `https://graph.facebook.com/${PLATFORMS.instagram.apiVersion}`;

function extractHashtags(text) {
  return (String(text || '').match(/#[\p{L}\p{N}_]+/gu) || []).map((t) => t.slice(1));
}

function validate(payload = {}) {
  const errors = [];
  const t = PLATFORMS.instagram.text;
  const hasMedia = Boolean(payload.imageUrl || payload.videoUrl || (payload.mediaUrls && payload.mediaUrls.length));
  if (!hasMedia) errors.push('image_url or video_url is required');
  if ((payload.text || '').length > t.maxLength) errors.push(`caption exceeds ${t.maxLength} characters`);
  if (extractHashtags(payload.text).length > t.maxHashtags) errors.push(`more than ${t.maxHashtags} hashtags`);
  return errors;
}

async function publish(credentials, payload = {}, depsIn) {
  const deps = resolveDeps(depsIn);
  const creds = credentials || {};
  if (!creds.accessToken) return fail('instagram: accessToken is required', { kind: 'auth' });
  if (!creds.igUserId) return fail('instagram: ig_user_id is required', { kind: 'auth' });
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });

  const mediaUrl = payload.videoUrl || payload.imageUrl || (payload.mediaUrls && payload.mediaUrls[0]);
  const isVideo = Boolean(payload.videoUrl) || /\.(mp4|mov|webm)(\?|$)/i.test(String(mediaUrl || ''));

  const createParams = new URLSearchParams({
    access_token: creds.accessToken,
  });
  if (payload.text) createParams.set('caption', payload.text);
  if (isVideo) {
    createParams.set('media_type', 'REELS');
    createParams.set('video_url', mediaUrl);
  } else {
    createParams.set('image_url', mediaUrl);
  }
  if (payload.aiGenerated === true) {
    createParams.set('is_ai_generated', 'true');
  }

  const cRes = await deps.fetch(`${GRAPH}/${encodeURIComponent(creds.igUserId)}/media`, {
    method: 'POST',
    body: createParams,
  });
  if (!cRes.ok) return httpFailure('Instagram create', cRes);
  const cJson = await readJson(cRes);
  const creationId = cJson && cJson.id;
  if (!creationId) return fail('Instagram create returned no container id');

  if (isVideo) {
    for (let i = 0; i < 20; i++) {
      const stRes = await deps.fetch(`${GRAPH}/${encodeURIComponent(creationId)}?fields=status_code&access_token=${encodeURIComponent(creds.accessToken)}`);
      if (!stRes.ok) return httpFailure('Instagram status', stRes);
      const stJson = await readJson(stRes);
      const code = stJson && stJson.status_code;
      if (code === 'FINISHED') break;
      if (code === 'ERROR' || code === 'EXPIRED') return fail(`Instagram container failed (${code})`);
      await deps.sleep(1000);
    }
  }

  const pubParams = new URLSearchParams({
    creation_id: creationId,
    access_token: creds.accessToken,
  });
  const pRes = await deps.fetch(`${GRAPH}/${encodeURIComponent(creds.igUserId)}/media_publish`, {
    method: 'POST',
    body: pubParams,
  });
  if (!pRes.ok) return httpFailure('Instagram publish', pRes);
  const pJson = await readJson(pRes);
  const mediaId = pJson && pJson.id;

  let permalink = null;
  if (mediaId && payload.resolveUrl !== false) {
    const uRes = await deps.fetch(`${GRAPH}/${encodeURIComponent(mediaId)}?fields=permalink&access_token=${encodeURIComponent(creds.accessToken)}`);
    if (uRes.ok) {
      const uJson = await readJson(uRes);
      permalink = (uJson && uJson.permalink) || null;
    }
  }

  return ok({ externalId: mediaId || null, url: permalink, status: 'published' });
}

async function fetchPublishingLimit(credentials, depsIn) {
  const deps = resolveDeps(depsIn);
  const creds = credentials || {};
  if (!creds.accessToken || !creds.igUserId) {
    return fail('instagram: accessToken and ig_user_id are required', { kind: 'auth' });
  }
  const url = `${GRAPH}/${encodeURIComponent(creds.igUserId)}/content_publishing_limit?fields=config,quota_usage&access_token=${encodeURIComponent(creds.accessToken)}`;
  const res = await deps.fetch(url);
  if (!res.ok) return httpFailure('Instagram limit', res);
  const j = await readJson(res);
  const entry = (j && Array.isArray(j.data)) ? j.data[0] : j;
  if (!entry || entry.quota_usage == null) {
    return fail('Instagram content_publishing_limit returned no quota_usage');
  }
  const used = Number(entry.quota_usage);
  const cfg = entry.config || null;
  const total = cfg && cfg.quota_total != null ? Number(cfg.quota_total) : null;
  const windowSeconds = cfg && cfg.quota_duration != null ? Number(cfg.quota_duration) : null;
  const remaining = total != null ? Math.max(0, total - used) : null;
  return ok({ used, total, windowSeconds, remaining });
}

async function fetchMetrics(credentials, externalId, depsIn) {
  const deps = resolveDeps(depsIn);
  const creds = credentials || {};
  if (!creds.accessToken) return { available: false, reason: 'accessToken is required' };
  if (!externalId) return { available: false, reason: 'externalId is required' };
  const res = await deps.fetch(`${GRAPH}/${encodeURIComponent(externalId)}/insights?metric=impressions,reach,likes,comments,shares,saved&access_token=${encodeURIComponent(creds.accessToken)}`);
  if (!res.ok) return { available: false, reason: (await httpFailure('Instagram insights', res)).error, status: res.status };
  const j = await readJson(res);
  const byName = Object.fromEntries(((j && j.data) || []).map((m) => [m.name, m.values && m.values[0] && m.values[0].value]));
  return {
    available: true,
    metrics: {
      impressions: byName.impressions ?? null,
      views: byName.reach ?? null,
      likes: byName.likes ?? null,
      comments: byName.comments ?? null,
      shares: byName.shares ?? null,
      saves: byName.saved ?? null,
      raw: j,
    },
  };
}

module.exports = { platform: 'instagram', capabilities: PLATFORMS.instagram, validate, publish, fetchPublishingLimit, fetchMetrics };

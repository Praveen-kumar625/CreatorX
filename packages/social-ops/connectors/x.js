/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const { PLATFORMS } = require('../capabilities');
const { ok, fail, httpFailure, readJson, resolveDeps, fetchBinary } = require('../result');

const API = 'https://api.x.com/2';
const CHUNK_BYTES = 4 * 1024 * 1024;

function validate(payload = {}) {
  const errors = [];
  const t = PLATFORMS.x.text;
  const media = payload.mediaUrls || (payload.imageUrl ? [payload.imageUrl] : payload.videoUrl ? [payload.videoUrl] : []);
  if (!(payload.text || '').trim() && !media.length) errors.push('text or media is required');
  if ((payload.text || '').length > t.maxLength) errors.push(`text exceeds ${t.maxLength} characters`);
  if (media.length > PLATFORMS.x.media.maxImages) errors.push(`at most ${PLATFORMS.x.media.maxImages} media items`);
  return errors;
}

async function uploadMediaV2(accessToken, url, deps) {
  const bin = await fetchBinary(url, deps);
  if (bin.error) return { error: bin.error };
  const isVideo = (bin.contentType && bin.contentType.startsWith('video/')) || /\.(mp4|mov|webm)(\?|$)/i.test(url);
  const mediaCategory = isVideo ? 'tweet_video' : 'tweet_image';

  const initRes = await deps.fetch(`${API}/media/upload/initialize`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      media_type: bin.contentType || (isVideo ? 'video/mp4' : 'image/jpeg'),
      total_bytes: bin.buffer.length,
      media_category: mediaCategory,
    }),
  });
  if (!initRes.ok) return { failure: await httpFailure('X media initialize', initRes) };
  const initJson = await readJson(initRes);
  const mediaId = initJson && initJson.data && initJson.data.id;
  if (!mediaId) return { failure: fail('X media initialize returned no media id') };

  let idx = 0;
  for (let offset = 0; offset < bin.buffer.length; offset += CHUNK_BYTES) {
    const chunk = bin.buffer.subarray(offset, offset + CHUNK_BYTES);
    const form = new FormData();
    form.set('media', new Blob([chunk], { type: bin.contentType }), isVideo ? 'video.mp4' : 'image.jpg');
    form.set('segment_index', String(idx++));
    const appRes = await deps.fetch(`${API}/media/upload/${encodeURIComponent(mediaId)}/append`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${accessToken}` },
      body: form,
    });
    if (!appRes.ok) return { failure: await httpFailure('X media append', appRes) };
  }

  const finRes = await deps.fetch(`${API}/media/upload/${encodeURIComponent(mediaId)}/finalize`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  if (!finRes.ok) return { failure: await httpFailure('X media finalize', finRes) };
  let finJson = await readJson(finRes);
  let proc = finJson && finJson.data && finJson.data.processing_info;
  for (let attempts = 0; proc && (proc.state === 'pending' || proc.state === 'in_progress') && attempts < 20; attempts++) {
    await deps.sleep((proc.check_after_secs || 1) * 1000);
    const stRes = await deps.fetch(`${API}/media/upload?command=STATUS&media_id=${encodeURIComponent(mediaId)}`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!stRes.ok) return { failure: await httpFailure('X media status', stRes) };
    const stJson = await readJson(stRes);
    proc = stJson && stJson.data && stJson.data.processing_info;
    if (proc && proc.state === 'failed') {
      return { failure: fail(`X media processing failed: ${(proc.error && proc.error.message) || 'unknown'}`) };
    }
  }
  return { mediaId };
}

async function publish(credentials, payload = {}, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return fail('x: accessToken is required', { kind: 'auth' });
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });

  const mediaUrls = payload.mediaUrls || (payload.imageUrl ? [payload.imageUrl] : payload.videoUrl ? [payload.videoUrl] : []);
  const mediaIds = [];
  for (const url of mediaUrls) {
    const up = await uploadMediaV2(credentials.accessToken, url, deps);
    if (up.error) return fail(up.error, { kind: 'client' });
    if (up.failure) return up.failure;
    mediaIds.push(up.mediaId);
  }

  const headBody = { text: payload.text || '' };
  if (mediaIds.length) headBody.media = { media_ids: mediaIds };
  const headRes = await deps.fetch(`${API}/tweets`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${credentials.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify(headBody),
  });
  if (!headRes.ok) return httpFailure('X tweet', headRes);
  const headJson = await readJson(headRes);
  const headId = headJson && headJson.data && headJson.data.id;
  const threadIds = headId ? [headId] : [];

  let prevId = headId;
  for (const part of payload.threadParts || []) {
    const repRes = await deps.fetch(`${API}/tweets`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${credentials.accessToken}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: part, reply: { in_reply_to_tweet_id: prevId } }),
    });
    if (!repRes.ok) return httpFailure('X thread reply', repRes);
    const repJson = await readJson(repRes);
    const repId = repJson && repJson.data && repJson.data.id;
    if (repId) {
      threadIds.push(repId);
      prevId = repId;
    }
  }

  return ok({
    externalId: headId || null,
    url: headId ? `https://x.com/i/status/${headId}` : null,
    status: 'published',
    threadIds: threadIds.length > 1 ? threadIds : undefined,
  });
}

async function fetchMetrics(credentials, externalId, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return { available: false, reason: 'accessToken is required' };
  if (!externalId) return { available: false, reason: 'externalId is required' };
  const res = await deps.fetch(`${API}/tweets/${encodeURIComponent(externalId)}?tweet.fields=public_metrics`, {
    headers: { Authorization: `Bearer ${credentials.accessToken}` },
  });
  if (res.status === 403 || res.status === 401) {
    return { available: false, reason: 'X API tier does not permit reading tweet metrics', status: res.status };
  }
  if (!res.ok) return { available: false, reason: (await httpFailure('X metrics', res)).error, status: res.status };
  const j = await readJson(res);
  const m = (j && j.data && j.data.public_metrics) || {};
  return {
    available: true,
    metrics: {
      impressions: m.impression_count ?? null,
      views: m.impression_count ?? null,
      likes: m.like_count ?? null,
      comments: m.reply_count ?? null,
      shares: ((m.retweet_count || 0) + (m.quote_count || 0)),
      saves: m.bookmark_count ?? null,
      raw: j,
    },
  };
}

module.exports = { platform: 'x', capabilities: PLATFORMS.x, validate, publish, fetchMetrics };

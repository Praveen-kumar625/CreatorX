/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const { PLATFORMS } = require('../capabilities');
const { ok, fail, httpFailure, readJson, resolveDeps, fetchBinary } = require('../result');

const UPLOAD_API = 'https://www.googleapis.com/upload/youtube/v3/videos';
const DATA_API = 'https://www.googleapis.com/youtube/v3';

function validate(payload = {}) {
  const errors = [];
  const t = PLATFORMS.youtube.text;
  if (!payload.videoUrl) errors.push('video_url is required');
  if (!payload.title) errors.push('title is required');
  if ((payload.title || '').length > t.titleMaxLength) errors.push(`title exceeds ${t.titleMaxLength} characters`);
  if ((payload.text || '').length > t.maxLength) errors.push(`description exceeds ${t.maxLength} characters`);
  return errors;
}

async function publish(credentials, payload = {}, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return fail('youtube: accessToken is required', { kind: 'auth' });
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });

  const bin = await fetchBinary(payload.videoUrl, deps);
  if (bin.error) return fail(bin.error, { kind: 'client' });

  const status = {
    privacyStatus: payload.publishAt ? 'private' : (payload.privacyStatus || 'private'),
  };
  if (payload.publishAt) status.publishAt = payload.publishAt;
  if (payload.aiGenerated === true) status.containsSyntheticMedia = true;

  const metadata = {
    snippet: {
      title: payload.title,
      description: payload.text || '',
      tags: payload.tags || [],
    },
    status,
  };

  const initRes = await deps.fetch(`${UPLOAD_API}?uploadType=resumable&part=snippet,status`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
      'X-Upload-Content-Length': String(bin.buffer.length),
      'X-Upload-Content-Type': bin.contentType || 'video/mp4',
    },
    body: JSON.stringify(metadata),
  });
  if (!initRes.ok) return httpFailure('YouTube upload init', initRes);
  const uploadUrl = initRes.headers && typeof initRes.headers.get === 'function' ? initRes.headers.get('location') : null;
  if (!uploadUrl) return fail('YouTube upload init returned no Location header');

  const putRes = await deps.fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': bin.contentType || 'video/mp4',
      'Content-Length': String(bin.buffer.length),
    },
    body: bin.buffer,
  });
  if (!putRes.ok) return httpFailure('YouTube upload', putRes);
  const j = await readJson(putRes);
  const videoId = (j && j.id) || null;
  const lim = PLATFORMS.youtube.limits;
  return ok({
    externalId: videoId,
    url: videoId ? `https://www.youtube.com/watch?v=${videoId}` : null,
    status: payload.publishAt ? 'scheduled' : 'published',
    quotaBucket: lim.uploadQuotaBucket,
    quotaUnits: lim.quotaUnitsPerUpload,
  });
}

async function fetchMetrics(credentials, externalId, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return { available: false, reason: 'accessToken is required' };
  if (!externalId) return { available: false, reason: 'externalId is required' };
  const res = await deps.fetch(`${DATA_API}/videos?part=statistics&id=${encodeURIComponent(externalId)}`, {
    headers: { Authorization: `Bearer ${credentials.accessToken}` },
  });
  if (!res.ok) return { available: false, reason: (await httpFailure('YouTube stats', res)).error, status: res.status };
  const j = await readJson(res);
  const st = j && j.items && j.items[0] && j.items[0].statistics;
  if (!st) return { available: false, reason: 'video not found' };
  return {
    available: true,
    metrics: {
      impressions: null,
      views: st.viewCount != null ? Number(st.viewCount) : null,
      likes: st.likeCount != null ? Number(st.likeCount) : null,
      comments: st.commentCount != null ? Number(st.commentCount) : null,
      shares: null,
      saves: null,
      raw: st,
    },
  };
}

module.exports = { platform: 'youtube', capabilities: PLATFORMS.youtube, validate, publish, fetchMetrics };

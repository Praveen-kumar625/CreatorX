/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

const { PLATFORMS } = require('../capabilities');
const { ok, fail, httpFailure, readJson, resolveDeps } = require('../result');

const API = 'https://open.tiktokapis.com/v2';

function validate(payload = {}) {
  const errors = [];
  if (!payload.videoUrl) errors.push('video_url is required');
  if ((payload.text || '').length > PLATFORMS.tiktok.text.maxLength) {
    errors.push(`caption exceeds ${PLATFORMS.tiktok.text.maxLength} characters`);
  }
  return errors;
}

async function publish(credentials, payload = {}, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return fail('tiktok: accessToken is required', { kind: 'auth' });
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });

  const privacyLevel = payload.privacyLevel || 'SELF_ONLY';
  const postInfo = {
    title: payload.text || '',
    privacy_level: privacyLevel,
  };
  if (payload.aiGenerated === true) postInfo.is_aigc = true;

  const res = await deps.fetch(`${API}/post/publish/video/init/`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${credentials.accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      post_info: postInfo,
      source_info: {
        source: 'PULL_FROM_URL',
        video_url: payload.videoUrl,
      },
    }),
  });
  if (!res.ok) return httpFailure('TikTok publish', res);
  const j = await readJson(res);
  if (j && j.error && j.error.code && j.error.code !== 'ok') {
    const code = j.error.code;
    const auth = code === 'access_token_invalid' || code === 'scope_not_authorized';
    return fail(`TikTok ${code}: ${j.error.message || ''}`, { kind: auth ? 'auth' : 'client', errcode: code });
  }
  const publishId = (j && j.data && j.data.publish_id) || null;
  const isDraft = privacyLevel === 'SELF_ONLY';
  return ok({
    externalId: publishId,
    url: null,
    status: isDraft ? 'draft' : 'pending_review',
    requiresHumanFinalStep: isDraft,
  });
}

async function fetchMetrics(credentials, externalId, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return { available: false, reason: 'accessToken is required' };
  if (!externalId) return { available: false, reason: 'externalId is required' };
  const res = await deps.fetch(`${API}/video/query/?fields=id,like_count,comment_count,share_count,view_count`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${credentials.accessToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ filters: { video_ids: [externalId] } }),
  });
  if (!res.ok) return { available: false, reason: (await httpFailure('TikTok metrics', res)).error, status: res.status };
  const j = await readJson(res);
  const v = j && j.data && j.data.videos && j.data.videos[0];
  if (!v) return { available: false, reason: 'video not found' };
  return {
    available: true,
    metrics: {
      impressions: null,
      views: v.view_count ?? null,
      likes: v.like_count ?? null,
      comments: v.comment_count ?? null,
      shares: v.share_count ?? null,
      saves: null,
      raw: v,
    },
  };
}

module.exports = { platform: 'tiktok', capabilities: PLATFORMS.tiktok, validate, publish, fetchMetrics };

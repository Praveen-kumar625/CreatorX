/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

/**
 * Reddit connector — manual package by default; API submit / comment / rules
 * / metrics kept for hosts that hold an approved Reddit app.
 *
 * payload: { subreddit, title, text? | link?, flairId?, flairText?, nsfw?, spoiler?, sendReplies? }
 *
 * publish(_credentials, payload) — NO network, NO credentials. Reddit's Data
 * API is closing to apps without an approval or a written agreement: new
 * OAuth access needs approval since the 2025-11 Responsible Builder Policy,
 * unregistered apps lose access from 2027-01-12 and the remaining public
 * access ends March 2027 (r/redditdev announcement). So, like Xiaohongshu / WeChat Channels,
 * publish() returns a paste-ready package (status 'packaged') with a
 * deterministic id the host reconciles against the URL the operator pastes
 * back.
 *
 * submit(credentials, payload, deps) — the direct POST /api/submit, only for
 * hosts that still hold an approved app (credentials: { accessToken }).
 *
 * Reddit is community-governed either way: whether a post SHOULD go out is
 * decided by community/playbook (contribution ratio, subreddit rules,
 * disclosure). Every API request carries a descriptive User-Agent — Reddit
 * blocks the default one.
 */

const crypto = require('crypto');
const { PLATFORMS } = require('../capabilities');
const { ok, fail, httpFailure, readJson, resolveDeps } = require('../result');

const OAUTH = 'https://oauth.reddit.com';

function headers(accessToken, deps, extra = {}) {
  return { Authorization: `Bearer ${accessToken}`, 'User-Agent': deps.userAgent, ...extra };
}

function normalizeSubreddit(s) {
  return String(s || '').replace(/^\/?r\//i, '').trim();
}

function validate(payload = {}) {
  const errors = [];
  const t = PLATFORMS.reddit.text;
  if (!normalizeSubreddit(payload.subreddit)) errors.push('subreddit is required');
  if (!payload.title) errors.push('title is required');
  if ((payload.title || '').length > t.titleMaxLength) errors.push(`title exceeds ${t.titleMaxLength} characters`);
  if ((payload.text || '').length > t.maxLength) errors.push(`text exceeds ${t.maxLength} characters`);
  if (payload.text && payload.link) errors.push('supply either text or link, not both');
  return errors;
}

function packageId(payload) {
  const sub = normalizeSubreddit(payload.subreddit);
  const h = crypto.createHash('sha256').update(JSON.stringify({
    sr: sub.toLowerCase(),
    t: payload.title || '',
    b: payload.text || '',
    l: payload.link || '',
  })).digest('hex');
  return `reddit:${h.slice(0, 16)}`;
}

async function publish(_credentials, payload = {}) {
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });
  const subreddit = normalizeSubreddit(payload.subreddit);
  const kind = payload.link ? 'link' : 'self';
  return ok({
    externalId: packageId(payload),
    url: null,
    status: 'packaged',
    requiresHumanFinalStep: true,
    package: {
      platform: 'reddit',
      subreddit,
      submitUrl: `https://www.reddit.com/r/${encodeURIComponent(subreddit)}/submit`,
      kind,
      title: payload.title,
      body: kind === 'link' ? null : (payload.text || ''),
      link: payload.link || null,
      steps: [
        `Ensure >= 7:1 contribution-to-promotion ratio and verify r/${subreddit} rules`,
        `Open https://www.reddit.com/r/${subreddit}/submit and select ${kind === 'link' ? 'Link' : 'Text'} post`,
        'Paste title and body/link with disclosure included',
        'After submitting, paste the post URL back into the dashboard to reconcile',
      ],
    },
  });
}

async function submit(credentials, payload = {}, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return fail('reddit: accessToken is required', { kind: 'auth' });
  const errors = validate(payload);
  if (errors.length) return fail(errors.join('; '), { kind: 'client' });

  const sr = normalizeSubreddit(payload.subreddit);
  const kind = payload.link ? 'link' : 'self';
  const form = new URLSearchParams({
    api_type: 'json',
    sr,
    kind,
    title: payload.title,
    sendreplies: payload.sendReplies === false ? 'false' : 'true',
  });
  if (kind === 'link') form.set('url', payload.link);
  else form.set('text', payload.text || '');
  if (payload.flairId) form.set('flair_id', payload.flairId);
  if (payload.flairText) form.set('flair_text', payload.flairText);
  if (payload.nsfw) form.set('nsfw', 'true');
  if (payload.spoiler) form.set('spoiler', 'true');

  const res = await deps.fetch(`${OAUTH}/api/submit`, {
    method: 'POST',
    headers: headers(credentials.accessToken, deps, { 'Content-Type': 'application/x-www-form-urlencoded' }),
    body: form.toString(),
  });
  if (!res.ok) return httpFailure('Reddit submit', res);
  const j = await readJson(res);
  const errs = j && j.json && j.json.errors;
  if (Array.isArray(errs) && errs.length > 0) {
    const first = errs[0];
    const code = Array.isArray(first) ? first[0] : String(first);
    const msg = Array.isArray(first) ? first.slice(0, 2).join(': ') : String(first);
    const retryable = code === 'RATELIMIT';
    return fail(`Reddit submit ${msg}`, { kind: retryable ? 'rate_limit' : 'client', retryable });
  }
  const data = (j && j.json && j.json.data) || {};
  return ok({
    externalId: data.id || null,
    fullname: data.name || null,
    url: data.url || null,
    status: 'published',
  });
}

async function fetchSubredditRules(credentials, subreddit, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return fail('reddit: accessToken is required', { kind: 'auth' });
  const sr = normalizeSubreddit(subreddit);
  const res = await deps.fetch(`${OAUTH}/r/${encodeURIComponent(sr)}/about/rules`, {
    headers: headers(credentials.accessToken, deps),
  });
  if (!res.ok) return httpFailure('Reddit rules', res);
  const j = await readJson(res);
  const rules = ((j && j.rules) || []).map((r) => ({
    shortName: r.short_name || r.shortName || '',
    description: r.description || '',
    kind: r.kind || 'all',
  }));
  return ok({ rules });
}

async function fetchMetrics(credentials, externalId, depsIn) {
  const deps = resolveDeps(depsIn);
  if (!credentials || !credentials.accessToken) return { available: false, reason: 'accessToken is required' };
  if (!externalId) return { available: false, reason: 'externalId is required' };
  const id = String(externalId).startsWith('t3_') ? externalId : `t3_${externalId}`;
  const res = await deps.fetch(`${OAUTH}/api/info?id=${encodeURIComponent(id)}`, {
    headers: headers(credentials.accessToken, deps),
  });
  if (!res.ok) return { available: false, reason: (await httpFailure('Reddit info', res)).error, status: res.status };
  const j = await readJson(res);
  const post = j && j.data && j.data.children && j.data.children[0] && j.data.children[0].data;
  if (!post) return { available: false, reason: 'post not found' };
  return {
    available: true,
    metrics: {
      impressions: null,
      views: null,
      likes: post.ups ?? null,
      comments: post.num_comments ?? null,
      shares: null,
      saves: null,
      raw: post,
    },
  };
}

module.exports = {
  platform: 'reddit',
  capabilities: PLATFORMS.reddit,
  validate,
  publish,
  submit,
  fetchSubredditRules,
  fetchMetrics,
};

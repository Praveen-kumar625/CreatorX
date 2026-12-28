/* Author: Praveen Kumar Jayswal (CreatorX adaptations). Derived from the MIT-licensed InfluenceX project — see LICENSE and NOTICE.md. */
'use strict';

/**
 * The platform capability matrix — the single place that answers "what can we
 * do on platform P, through which door, under which limits".
 *
 * Every number here is PUBLIC information and platforms change these often.
 * X, Instagram, YouTube, TikTok and Reddit were re-checked against the
 * official developer docs on 2026-11-17; the other platforms still carry the
 * 2026-09 figures. Anything only third-party sources support is marked
 * UNVERIFIED in a comment next to it. `endpointsVerified` records whether the connector's request
 * shapes were exercised against the live API by this repo's maintainers;
 * `false` means "implemented from published docs, verify before issuing
 * credentials". `requiresPlatformAudit` means the platform reviews the app
 * before the write scope works at all (TikTok video.publish, Douyin/Kuaishou/Bilibili
 * open-platform posting permissions).
 *
 * publishMode:
 *   api_direct     — the connector can create the public post itself
 *   api_draft      — the connector can only land content in a draft box /
 *                    private state; a human presses publish in the native app
 *   manual_package — no third-party write API exists; the layer produces a
 *                    limit-checked paste package for the operator
 */

const PUBLISH_MODES = Object.freeze({
  API_DIRECT: 'api_direct',
  API_DRAFT: 'api_draft',
  MANUAL_PACKAGE: 'manual_package',
});

const PLATFORMS = Object.freeze({
  x: {
    id: 'x',
    label: 'X',
    aliases: ['twitter'],
    region: 'global',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2_pkce', scopes: ['tweet.read', 'tweet.write', 'users.read', 'offline.access', 'media.write'] },
    text: { maxLength: 280, titleMaxLength: null, supportsThread: true, hashtagsInText: true },
    media: { image: true, video: true, maxImages: 4, minVideoSeconds: 0.5, maxVideoSeconds: 1200, maxVideoBytes: 8 * 1024 ** 3, premiumMaxVideoSeconds: 7500, premiumMaxVideoBytes: 16 * 1024 ** 3, videoUploadMode: 'chunked' },
    metrics: { readsOwn: 'pay_per_use', note: 'Reading your own posts is billed per resource (see pricing.perOwnedRead)' },
    limits: { perDay: 50, perHour: 10, note: 'Host cap, kept far under the platform rate limit (POST /2/tweets: 100 per 15 min per user, 10,000 per 24 h per app) because every post is billed' },
    pricing: { model: 'pay_per_use', currency: 'USD', perPost: 0.015, perPostWithUrl: 0.2, perOwnedRead: 0.001, docs: 'https://docs.x.com/x-api/getting-started/pricing' },
    requiresPlatformAudit: false,
    endpointsVerified: true,
    notes: ['Media upload uses the dedicated v2 endpoints (docs, 2026-11-17); not yet exercised live'],
    docs: 'https://docs.x.com/x-api/posts/creation-of-a-post',
    credentialShape: ['accessToken'],
  },
  instagram: {
    id: 'instagram',
    label: 'Instagram (Business/Creator)',
    aliases: ['ig'],
    region: 'global',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2', scopes: ['instagram_basic', 'instagram_content_publish', 'pages_show_list', 'pages_read_engagement', 'instagram_manage_insights', 'business_management'] },
    apiVersion: 'v26.0',
    text: { maxLength: 2200, titleMaxLength: null, supportsThread: false, hashtagsInText: true, maxHashtags: 30 },
    media: { image: true, video: true, requiresMedia: true, maxImages: 10, minVideoSeconds: 3, maxVideoSeconds: 900, maxVideoBytes: 300 * 1024 * 1024, videoKind: 'reels' },
    metrics: { readsOwn: 'yes', note: 'Insights API on published media' },
    limits: { perDay: 50, perHour: 10, runtimeLimit: 'content_publishing_limit', note: 'Docs say both 100 and 50 API-published posts per 24 h; read content_publishing_limit at runtime' },
    aiLabel: 'is_ai_generated',
    requiresPlatformAudit: false,
    endpointsVerified: true,
    docs: 'https://developers.facebook.com/docs/instagram-platform/content-publishing',
    credentialShape: ['accessToken', 'igUserId'],
  },
  discord: {
    id: 'discord',
    label: 'Discord',
    aliases: [],
    region: 'global',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'bot_token_or_webhook', scopes: ['bot'] },
    text: { maxLength: 2000, titleMaxLength: 256, supportsThread: true, hashtagsInText: false, embedDescriptionMax: 4096 },
    media: { image: true, video: true, maxAttachments: 10, maxAttachmentBytes: 10 * 1024 * 1024 },
    metrics: { readsOwn: 'bot_only', note: 'Reactions / reply counts via bot; webhooks cannot read' },
    limits: { perDay: 200, perHour: 30, note: 'Global 50 req/s; per-channel slowmode must be honoured' },
    requiresPlatformAudit: false,
    endpointsVerified: true,
    docs: 'https://discord.com/developers/docs/resources/message#create-message',
    credentialShape: ['botToken', 'channelId', 'webhookUrl'],
  },
  reddit: {
    id: 'reddit',
    label: 'Reddit',
    aliases: [],
    region: 'global',
    publishMode: PUBLISH_MODES.MANUAL_PACKAGE,
    auth: { kind: 'oauth2', scopes: ['identity', 'submit', 'read'] },
    text: { maxLength: 40000, titleMaxLength: 300, supportsThread: false, hashtagsInText: false },
    media: { image: true, video: true },
    metrics: { readsOwn: 'scoped', note: 'Requires an approved Reddit app' },
    limits: { perDay: 3, perHour: 1 },
    requiresPlatformAudit: true,
    endpointsVerified: true,
    docs: 'https://www.reddit.com/dev/api/',
    credentialShape: [],
  },
  youtube: {
    id: 'youtube',
    label: 'YouTube',
    aliases: ['yt'],
    region: 'global',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2', scopes: ['https://www.googleapis.com/auth/youtube.upload', 'https://www.googleapis.com/auth/youtube.readonly'] },
    text: { maxLength: 5000, titleMaxLength: 100, supportsThread: false, hashtagsInText: false },
    media: { image: false, video: true, requiresMedia: true },
    metrics: { readsOwn: 'yes' },
    limits: { perDay: 6, perHour: 2, uploadQuotaBucket: 'video_uploads', projectUploadsPerDay: 100, quotaUnitsPerUpload: 1 },
    aiLabel: 'status.containsSyntheticMedia',
    requiresPlatformAudit: false,
    endpointsVerified: true,
    docs: 'https://developers.google.com/youtube/v3/docs/videos/insert',
    credentialShape: ['accessToken'],
  },
  tiktok: {
    id: 'tiktok',
    label: 'TikTok',
    aliases: ['tt'],
    region: 'global',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2_pkce', scopes: ['user.info.basic', 'video.publish', 'video.list'] },
    tokens: { accessTokenSeconds: 7200, refreshTokenSeconds: 180 * 86400, refreshTokenRotates: true },
    text: { maxLength: 2200, titleMaxLength: null, supportsThread: false, hashtagsInText: true },
    media: { image: true, video: true, requiresMedia: true },
    metrics: { readsOwn: 'scoped', note: 'video.list scope' },
    limits: { perDay: 15, perHour: 5 },
    aiLabel: 'post_info.is_aigc',
    requiresPlatformAudit: true,
    publishModeBeforeAudit: PUBLISH_MODES.API_DRAFT,
    auditNote: 'Before the Content Posting audit: every post is SELF_ONLY, the posting account itself must be set to private, and at most 5 users can post in 24 h. Audit unlocks public posting',
    endpointsVerified: true,
    docs: 'https://developers.tiktok.com/doc/content-posting-api-reference-direct-post',
    credentialShape: ['accessToken'],
  },
  xiaohongshu: {
    id: 'xiaohongshu',
    label: 'Xiaohongshu (RedNote)',
    aliases: ['xhs', 'rednote'],
    region: 'cn',
    publishMode: PUBLISH_MODES.MANUAL_PACKAGE,
    auth: { kind: 'none', scopes: [] },
    text: { maxLength: 1000, titleMaxLength: 20, supportsThread: false, hashtagsInText: true, maxHashtags: 10 },
    media: { image: true, video: true, maxImages: 18, maxVideoSeconds: 900, recommendedImageRatio: '3:4' },
    metrics: { readsOwn: 'no', note: 'No third-party read API; use tracked links' },
    limits: { perDay: 3, perHour: 1 },
    requiresPlatformAudit: false,
    endpointsVerified: false,
    docs: 'https://creator.xiaohongshu.com/',
    notes: ['No public posting API for third-party apps; Pugongying / Juguang are ads-side products, not publishing APIs', 'Limits above are the creator-app limits at time of writing'],
    credentialShape: [],
  },
  wechat_channels: {
    id: 'wechat_channels',
    label: 'WeChat Channels',
    aliases: ['channels', 'shipinhao'],
    region: 'cn',
    publishMode: PUBLISH_MODES.MANUAL_PACKAGE,
    auth: { kind: 'none', scopes: [] },
    text: { maxLength: 1000, titleMaxLength: null, supportsThread: false, hashtagsInText: true },
    media: { image: true, video: true, maxVideoSeconds: 3600, recommendedCover: '1080x1260' },
    metrics: { readsOwn: 'no', note: 'No third-party read API' },
    limits: { perDay: 3, perHour: 1 },
    requiresPlatformAudit: false,
    endpointsVerified: false,
    docs: 'https://channels.weixin.qq.com/',
    notes: ['No third-party publishing API (Channels Assistant is a web console, not an API)'],
    credentialShape: [],
  },
  wechat_mp: {
    id: 'wechat_mp',
    label: 'WeChat Official Account',
    aliases: ['wechat', 'weixin', 'mp'],
    region: 'cn',
    publishMode: PUBLISH_MODES.API_DRAFT,
    auth: { kind: 'app_credential', scopes: ['draft', 'freepublish', 'material'], ipAllowlist: true },
    text: { maxLength: 20000, titleMaxLength: 64, digestMaxLength: 120, authorMaxLength: 8, supportsThread: false, hashtagsInText: false, bodyFormat: 'inline_html' },
    media: { image: true, video: false, coverRatio: '2.35:1', coverRecommended: '2960x1260', bodyImagesMustBeUploaded: true },
    metrics: { readsOwn: 'yes', note: 'datacube/getarticletotal after publish' },
    limits: { perDay: 1, perHour: 1, note: 'Subscription accounts: 1 broadcast/day; Service accounts: 4 broadcasts/month; drafts unlimited' },
    requiresPlatformAudit: false,
    auditNote: 'freepublish requires a verified account; unverified accounts can only draft',
    endpointsVerified: true,
    docs: 'https://developers.weixin.qq.com/doc/offiaccount/Publish/Publish.html',
    notes: ['AppSecret is a server credential: callers must be on the API IP allowlist', 'Draft-first by design: freepublish/submit is the irreversible step and is a separate call'],
    credentialShape: ['appId', 'appSecret'],
  },
  bilibili: {
    id: 'bilibili',
    label: 'Bilibili',
    aliases: ['bili'],
    region: 'cn',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2_signed', scopes: ['ARC_BASE', 'USER_INFO'] },
    text: { maxLength: 2000, titleMaxLength: 80, supportsThread: false, hashtagsInText: false, maxTags: 10, tagMaxLength: 20 },
    media: { image: false, video: true, requiresMedia: true, coverRequired: true, recommendedCover: '1280x720' },
    metrics: { readsOwn: 'scoped', note: 'archive view data via open-platform data API (scope-gated)' },
    limits: { perDay: 3, perHour: 1 },
    requiresPlatformAudit: true,
    auditNote: 'Open-platform video submission requires an approved application; requests are HMAC-signed with the app secret',
    endpointsVerified: false,
    docs: 'https://openhome.bilibili.com/doc/4/',
    credentialShape: ['accessToken', 'clientId', 'clientSecret'],
  },
  douyin: {
    id: 'douyin',
    label: 'Douyin',
    aliases: ['dy'],
    region: 'cn',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2', scopes: ['video.create', 'video.data', 'user_info'] },
    text: { maxLength: 1000, titleMaxLength: null, supportsThread: false, hashtagsInText: true, hashtagSyntax: '#tag ' },
    media: { image: true, video: true, requiresMedia: true, maxVideoSeconds: 900, imagePosts: true },
    metrics: { readsOwn: 'scoped', note: 'video.data scope -> /api/douyin/v1/video/video_data/' },
    limits: { perDay: 5, perHour: 2 },
    requiresPlatformAudit: true,
    auditNote: 'video.create is granted per app after Douyin Open Platform review; enterprise account required for most brands',
    endpointsVerified: false,
    docs: 'https://developer.open-douyin.com/docs/resource/zh-CN/dop/develop/openapi/video-management/douyin/create-video/create-video',
    credentialShape: ['accessToken', 'openId'],
  },
  kuaishou: {
    id: 'kuaishou',
    label: 'Kuaishou',
    aliases: ['ks'],
    region: 'cn',
    publishMode: PUBLISH_MODES.API_DIRECT,
    auth: { kind: 'oauth2', scopes: ['user_info', 'user_video_publish', 'user_video_info'] },
    text: { maxLength: 1000, titleMaxLength: null, supportsThread: false, hashtagsInText: true, hashtagSyntax: '#tag ' },
    media: { image: false, video: true, requiresMedia: true, maxVideoSeconds: 900 },
    metrics: { readsOwn: 'scoped', note: 'user_video_info scope -> /openapi/photo/list' },
    limits: { perDay: 5, perHour: 2 },
    requiresPlatformAudit: true,
    auditNote: 'user_video_publish is granted per app after Kuaishou Open Platform review',
    endpointsVerified: false,
    docs: 'https://open.kuaishou.com/platform/openApi?menu=17',
    credentialShape: ['accessToken', 'appId'],
  },
});

const PLATFORM_IDS = Object.freeze(Object.keys(PLATFORMS));

const ALIAS_INDEX = (() => {
  const idx = new Map();
  for (const p of Object.values(PLATFORMS)) {
    idx.set(p.id, p.id);
    for (const a of p.aliases || []) idx.set(a, p.id);
  }
  return idx;
})();

/** Resolve an id or alias ("twitter" -> "x") to the canonical platform id, or null. */
function resolvePlatformId(idOrAlias) {
  if (!idOrAlias) return null;
  return ALIAS_INDEX.get(String(idOrAlias).toLowerCase()) || null;
}

function getPlatform(idOrAlias) {
  const id = resolvePlatformId(idOrAlias);
  return id ? PLATFORMS[id] : null;
}

function listPlatforms() {
  return Object.values(PLATFORMS);
}

function platformsByMode(mode) {
  return listPlatforms().filter((p) => p.publishMode === mode);
}

function hasWriteApi(idOrAlias) {
  const p = getPlatform(idOrAlias);
  return !!p && p.publishMode !== PUBLISH_MODES.MANUAL_PACKAGE;
}

module.exports = {
  PUBLISH_MODES,
  PLATFORMS,
  PLATFORM_IDS,
  resolvePlatformId,
  getPlatform,
  listPlatforms,
  platformsByMode,
  hasWriteApi,
};

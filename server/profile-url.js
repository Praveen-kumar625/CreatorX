/* Author: Praveen Kumar Jayswal */
/**
 * Creator profile URL validation — runs BEFORE any pipeline/KOL job is
 * created, so a typo or unsupported link fails fast with a clear message
 * instead of becoming an error job after scraping.
 */
const PLATFORM_DOMAINS = [
  ['tiktok', ['tiktok.com']],
  ['youtube', ['youtube.com', 'youtu.be']],
  ['instagram', ['instagram.com']],
  ['twitch', ['twitch.tv']],
  ['x', ['twitter.com', 'x.com']],
];

const SUPPORTED = 'YouTube, Instagram, TikTok, Twitch or X';

function detectPlatform(host) {
  for (const [platform, domains] of PLATFORM_DOMAINS) {
    if (domains.some(d => host === d || host.endsWith('.' + d))) return platform;
  }
  return null;
}

function extractUsername(u, platform) {
  const segments = u.pathname.split('/').filter(Boolean).map(s => {
    try { return decodeURIComponent(s); } catch { return s; }
  });
  if (!segments.length) return null;
  if (platform === 'youtube') {
    if (segments[0].startsWith('@')) return segments[0].slice(1);
    if (['c', 'channel', 'user'].includes(segments[0]) && segments[1]) return segments[1];
    return null; // e.g. youtube.com/watch?v=... is a video, not a channel
  }
  const first = segments[0];
  if (['explore', 'reels', 'p', 'stories', 'direct', 'accounts'].includes(first)) return null;
  return first.startsWith('@') ? first.slice(1) : first;
}

/**
 * Returns { ok:true, url, platform, username } or { ok:false, error }.
 * Accepts bare domains (youtube.com/@name) by adding https://.
 */
function validateProfileUrl(raw) {
  const input = String(raw || '').trim();
  if (!input) return { ok: false, error: 'Profile URL is required' };
  if (/\s/.test(input)) return { ok: false, error: 'Profile URL must not contain spaces' };
  const withScheme = /^https?:\/\//i.test(input) ? input : `https://${input}`;
  let u;
  try { u = new URL(withScheme); } catch {
    return { ok: false, error: `That is not a valid URL. Paste a creator profile link, e.g. https://www.youtube.com/@channelname` };
  }
  if (!['http:', 'https:'].includes(u.protocol)) {
    return { ok: false, error: 'Profile URL must start with https://' };
  }
  if (u.username || u.password) {
    return { ok: false, error: 'Profile URL must not contain a username or password' };
  }
  const host = u.hostname.toLowerCase().replace(/^www\./, '');
  const platform = detectPlatform(host);
  if (!platform) {
    return { ok: false, error: `Unsupported site "${host}". Paste a ${SUPPORTED} creator profile link.` };
  }
  const username = extractUsername(u, platform);
  if (!username || !/^[A-Za-z0-9._-]{1,100}$/.test(username)) {
    return {
      ok: false,
      error: platform === 'youtube'
        ? 'That looks like a video or page link, not a channel. Paste the channel URL, e.g. https://www.youtube.com/@channelname'
        : `Could not find a creator username in that ${platform} link. Paste the profile URL, e.g. https://www.instagram.com/username`,
    };
  }
  u.protocol = 'https:';
  u.hash = '';
  return { ok: true, url: u.toString(), platform, username };
}

module.exports = { validateProfileUrl, PLATFORM_DOMAINS };

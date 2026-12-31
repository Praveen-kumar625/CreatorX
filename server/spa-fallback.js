/* Author: Praveen Kumar Jayswal */
/**
 * SPA fallback path classification.
 *
 * Express `req.path` is the full request pathname even inside a mounted
 * middleware, so with BASE_PATH=/CreatorX the checks
 * `req.path.startsWith('/assets/')` / `startsWith('/api')` never matched:
 * missing assets and unknown API routes under the base path were answered
 * with index.html (200 text/html) instead of a 404. Strip the base path
 * (on a segment boundary) before classifying.
 */

function classifySpaPath(reqPath, basePath) {
  let p = String(reqPath || '/');
  const base = String(basePath || '').replace(/\/+$/, '');
  if (base && (p === base || p.startsWith(`${base}/`))) {
    p = p.slice(base.length) || '/';
  }
  if (p === '/api' || p.startsWith('/api/')) return 'api';
  if (p.startsWith('/assets/')) return 'asset';
  // File-like paths (robots.txt, favicon.ico, /.env, /.git/config) are not
  // SPA navigations: answering them with index.html 200 masks real 404s
  // and feeds crawlers HTML for robots.txt.
  const last = p.split('/').pop() || '';
  if (/\.(txt|xml|ico|json|png|jpe?g|svg|webp|gif|css|js|map|pdf|zip|env|ya?ml|toml|lock)$/i.test(last)) return 'file';
  if (last.startsWith('.')) return 'file';
  if (p.split('/').some(seg => seg.startsWith('.'))) return 'file';
  return 'spa';
}

module.exports = { classifySpaPath };

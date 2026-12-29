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
  return 'spa';
}

module.exports = { classifySpaPath };

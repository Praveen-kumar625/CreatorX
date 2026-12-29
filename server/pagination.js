/* Author: Praveen Kumar Jayswal */
/**
 * Shared limit/offset parsing for list endpoints.
 *
 * The ad-hoc pattern `Math.min(parseInt(req.query.limit) || 50, 200)` had
 * two holes: a negative limit survived the clamp (SQLite treats
 * `LIMIT -1` as "no limit", Postgres errors), and a negative/huge offset
 * went straight into SQL. Every list route now funnels through here so
 * the bounds live in exactly one place.
 */

const MAX_OFFSET = 100000;

function clampLimit(value, defaultLimit, maxLimit) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n < 1) return defaultLimit;
  return Math.min(n, maxLimit);
}

function clampOffset(value) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.min(n, MAX_OFFSET);
}

/**
 * @param {Object} query  req.query (or any {limit, offset} bag)
 * @param {Object} [opts]
 * @param {number} [opts.defaultLimit=100]
 * @param {number} [opts.maxLimit=500]
 * @returns {{limit: number, offset: number}}
 */
function parsePagination(query = {}, { defaultLimit = 100, maxLimit = 500 } = {}) {
  return {
    limit: clampLimit(query?.limit, defaultLimit, maxLimit),
    offset: clampOffset(query?.offset),
  };
}

module.exports = { parsePagination, clampLimit, clampOffset, MAX_OFFSET };

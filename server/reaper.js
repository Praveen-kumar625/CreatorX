/* Author: Praveen Kumar Jayswal */
/**
 * Stranded-work reaper. Deploy/restart/crash mid-work used to leave rows in
 * 'running'/'building' forever (a stranded conductor plan could never be
 * re-run: its claim CAS requires pending_approval). Boot + interval sweep
 * marks stale rows error/timeout — never auto-retries side-effecting work.
 * Cutoffs use CURRENT_TIMESTAMP text format ('YYYY-MM-DD HH:MM:SS') so the
 * comparison is correct on SQLite as well as Postgres.
 */
function cutoff(minutesAgo) {
  return new Date(Date.now() - minutesAgo * 60 * 1000).toISOString().slice(0, 19).replace('T', ' ');
}

const JOBS = [
  {
    name: 'agent_runs',
    sql: `UPDATE agent_runs SET status='error', error='Reaped: run did not finish (server restart or timeout)', completed_at=CURRENT_TIMESTAMP
          WHERE status='running' AND started_at < ?`,
    minutes: 30,
  },
  {
    name: 'conductor_plans',
    sql: `UPDATE conductor_plans SET status='error', completed_at=CURRENT_TIMESTAMP
          WHERE status IN ('building','running') AND created_at < ?`,
    minutes: 60,
  },
  {
    name: 'discovery_jobs',
    sql: `UPDATE discovery_jobs SET status='failed', completed_at=CURRENT_TIMESTAMP
          WHERE status='running' AND created_at < ?`,
    minutes: 60,
  },
  {
    // Ambiguous outcome (may have posted): mark failed for human review,
    // never silently re-queue a direct publish.
    name: 'scheduled_publishes',
    sql: `UPDATE scheduled_publishes SET status='failed', result='Reaped: publish outcome unknown after restart — verify before retrying', completed_at=CURRENT_TIMESTAMP
          WHERE status='running' AND last_attempt_at IS NOT NULL AND last_attempt_at < ?`,
    minutes: 30,
  },
];

async function reapStranded({ exec }) {
  const out = {};
  for (const job of JOBS) {
    try {
      const r = await exec(job.sql, [cutoff(job.minutes)]);
      out[job.name] = r?.rowCount || 0;
    } catch (e) {
      out[job.name] = 0; // table may not exist yet on a fresh DB
    }
  }
  const total = Object.values(out).reduce((a, b) => a + b, 0);
  if (total > 0) console.log('[reaper] cleared stranded rows:', out);
  return out;
}

function start({ exec }) {
  reapStranded({ exec }).catch(() => {});
  const timer = setInterval(() => reapStranded({ exec }).catch(() => {}), 10 * 60 * 1000);
  timer.unref?.();
  return timer;
}

module.exports = { reapStranded, start, cutoff, JOBS };

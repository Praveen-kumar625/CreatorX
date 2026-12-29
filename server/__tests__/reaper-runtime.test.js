/* Author: Praveen Kumar Jayswal */
const { test } = require('node:test');
const assert = require('node:assert');
const reaper = require('../reaper');
const runtime = require('../agent-runtime');

test('reaper cutoff uses CURRENT_TIMESTAMP text format', () => {
  assert.match(reaper.cutoff(30), /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/);
});

test('reaper sweeps every stranded table conditionally', async () => {
  const calls = [];
  const out = await reaper.reapStranded({
    exec: async (sql, params) => { calls.push({ sql, params }); return { rowCount: 1 }; },
  });
  assert.equal(calls.length, 4);
  for (const c of calls) assert.match(c.sql, /status.*(running|building)/);
  assert.equal(Object.values(out).reduce((a, b) => a + b, 0), 4);
});

test('runtime: deferred start emits nothing until start(), terminal once', async () => {
  runtime.registerAgent({
    id: 'test-fast-agent',
    run: async () => ({ ok: true }),
  });
  const { stream, start } = runtime.createRun('test-fast-agent', {}, { autoStart: false, runId: 'fixed-id' });
  const events = [];
  stream.on('event', e => events.push(e.type));
  await new Promise(r => setTimeout(r, 30));
  assert.deepEqual(events, []);
  start();
  await new Promise(r => setTimeout(r, 250));
  assert.equal(events.filter(t => t === 'complete').length, 1);
  assert.ok(events.includes('closed'));
});

test('runtime: undefined output still emits terminal complete', async () => {
  runtime.registerAgent({ id: 'test-void-agent', run: async () => undefined });
  const { stream } = runtime.createRun('test-void-agent', {});
  const events = [];
  stream.on('event', e => events.push(e.type));
  await new Promise(r => setTimeout(r, 250));
  assert.ok(events.includes('complete'));
});

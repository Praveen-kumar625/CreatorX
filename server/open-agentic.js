// Open Agentic Web enhancement: public discovery + bounded runtime.
// Only CreatorX's trained Influencer Intel operations are exposed; no
// workspace data, secrets, arbitrary code, or LLM key handling.
const intel = require('./ml/influencer-intel');
const ORIGIN = process.env.PUBLIC_ORIGIN || 'https://creatorx-m1zk.onrender.com';
function manifest(origin = ORIGIN) {
  return {
    schemaVersion: '0.3', name: 'CreatorX Influencer Intel Agent',
    description: 'Predict creator engagement and allocate an INR campaign budget with a team-trained model and conformal intervals.',
    homepage: origin, network: `${origin}/.network.json`,
    runtime: { type: 'http', endpoint: `${origin}/api/open-agentic/run`, method: 'POST' },
    capabilities: ['influencer-intel.predict', 'influencer-intel.allocate'],
    authentication: { type: 'none', note: 'Bounded public demo operations; workspace data is never exposed.' },
  };
}
function network(origin = ORIGIN) {
  return {
    schemaVersion: '0.3', name: 'CreatorX Agent Network',
    agents: [{ id: 'creatorx-influencer-intel', manifest: `${origin}/agent-manifest.json`,
      endpoint: `${origin}/api/open-agentic/run`,
      tools: [
        { name: 'predict', description: 'Predict weighted engagement with 90% interval', input: { followers: 'number', caption: 'string?' } },
        { name: 'allocate', description: 'Allocate INR budget across creators by predicted engagement', input: { budgetInr: 'number', creators: 'array<=50' } },
      ] }],
  };
}
const num = (v, max) => Math.min(max, Math.max(0, Number(v) || 0));
function run(body = {}) {
  if (body.tool === 'predict') {
    const i = body.input || {};
    return { tool: 'predict', result: intel.predictEngagement({
      followers: num(i.followers, 1e9), following: num(i.following, 1e9),
      numPosts: num(i.numPosts, 1e6), caption: String(i.caption || '').slice(0, 2200),
      category: String(i.category || '').slice(0, 80),
      historyEngagement: Array.isArray(i.historyEngagement) ? i.historyEngagement.slice(0, 50).map(x => num(x, 1e12)) : [],
    }) };
  }
  if (body.tool === 'allocate') {
    const i = body.input || {};
    const creators = (Array.isArray(i.creators) ? i.creators.slice(0, 50) : []).map(c => ({
      followers: num(c.followers, 1e9), costInr: num(c.costInr, 1e9),
      caption: String(c.caption || '').slice(0, 2200), category: String(c.category || '').slice(0, 80),
    }));
    return { tool: 'allocate', result: intel.allocateBudget(creators, num(i.budgetInr, 1e9)) };
  }
  const e = new Error('Unknown tool. Use predict or allocate.'); e.status = 400; throw e;
}
function register(app, base = '') {
  const corsPublic = (req, res, next) => { res.setHeader('Access-Control-Allow-Origin', '*'); next(); };
  app.get(`${base}/agent-manifest.json`, corsPublic, (req, res) => res.json(manifest()));
  app.get(`${base}/.network.json`, corsPublic, (req, res) => res.json(network()));
  app.post(`${base}/api/open-agentic/run`, corsPublic, (req, res) => {
    try { res.json(run(req.body || {})); }
    catch (e) { res.status(e.status || 500).json({ error: e.message }); }
  });
}
module.exports = { manifest, network, run, register };

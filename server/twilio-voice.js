// Twilio Voice extension: signed webhook -> TwiML voice agent for
// Influencer Intel. No number is provisioned/claimed by CreatorX; the
// operator connects their own Twilio number to this webhook.
const crypto = require('crypto');
const intel = require('./ml/influencer-intel');
const esc = s => String(s).replace(/[<>&'"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' }[c]));
function configured(env = process.env) {
  return Boolean(env.TWILIO_AUTH_TOKEN && env.TWILIO_WEBHOOK_URL);
}
function validSignature({ url, params = {}, signature, authToken }) {
  if (!url || !signature || !authToken) return false;
  const data = url + Object.keys(params).sort().map(k => k + params[k]).join('');
  const expected = crypto.createHmac('sha1', authToken).update(data).digest('base64');
  const a = Buffer.from(expected), b = Buffer.from(String(signature));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function parseFollowers(text = '') {
  const t = String(text).toLowerCase().replace(/,/g, '');
  const m = t.match(/([\d.]+)\s*(crore|cr|lakh|lac|million|m|thousand|k)?/);
  if (!m) return 0;
  const mult = { crore: 1e7, cr: 1e7, lakh: 1e5, lac: 1e5, million: 1e6, m: 1e6, thousand: 1e3, k: 1e3 }[m[2]] || 1;
  return Math.round(parseFloat(m[1]) * mult);
}
function twiml(body = {}, env = process.env) {
  const gather = prompt => `<?xml version="1.0" encoding="UTF-8"?><Response><Gather input="speech dtmf" action="/api/twilio/voice" method="POST" speechTimeout="auto"><Say>${esc(prompt)}</Say></Gather><Say>Thank you for calling CreatorX.</Say></Response>`;
  const speech = body.SpeechResult || body.Digits || '';
  if (!speech) return gather('Welcome to CreatorX Influencer Intel. Say a creator follower count, for example, five lakh followers.');
  const followers = parseFollowers(speech);
  if (!followers) return gather('I could not understand the follower count. Please say it again, for example, two lakh.');
  const p = intel.predictEngagement({ followers });
  return `<?xml version="1.0" encoding="UTF-8"?><Response><Say>For ${followers} followers, CreatorX predicts about ${p.predictedEngagement} weighted engagement, with a ninety percent range from ${p.interval90.low} to ${p.interval90.high}. This is a model estimate, not a guarantee.</Say></Response>`;
}
function register(app, base = '') {
  app.get(`${base}/api/twilio/status`, (req, res) => res.json({
    configured: configured(), webhookPath: '/api/twilio/voice',
    note: 'Connect your own Twilio number; CreatorX does not provision numbers.',
  }));
  app.post(`${base}/api/twilio/voice`, (req, res) => {
    res.type('text/xml');
    if (!configured()) return res.status(503).send('<?xml version="1.0" encoding="UTF-8"?><Response><Say>CreatorX voice is not configured yet.</Say></Response>');
    const ok = validSignature({ url: process.env.TWILIO_WEBHOOK_URL, params: req.body || {},
      signature: req.get('x-twilio-signature'), authToken: process.env.TWILIO_AUTH_TOKEN });
    if (!ok) return res.status(403).send('<?xml version="1.0" encoding="UTF-8"?><Response><Say>Request could not be verified.</Say></Response>');
    return res.send(twiml(req.body || {}));
  });
}
module.exports = { configured, validSignature, parseFollowers, twiml, register };

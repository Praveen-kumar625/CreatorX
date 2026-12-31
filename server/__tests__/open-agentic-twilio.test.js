const test = require('node:test'); const assert = require('node:assert/strict');
const crypto = require('crypto');
const oa = require('../open-agentic'); const tv = require('../twilio-voice');
test('open agentic manifest/network/run predict+allocate', () => {
  assert.match(oa.manifest().network, /\.network\.json$/);
  assert.equal(oa.network().agents[0].tools.length, 2);
  assert.ok(oa.run({ tool: 'predict', input: { followers: 500000 } }).result.predictedEngagement > 0);
  const a = oa.run({ tool: 'allocate', input: { budgetInr: 100000, creators: [{ followers: 500000, costInr: 50000 }] } });
  assert.ok(a.result.spentInr <= 100000);
  assert.throws(() => oa.run({ tool: 'evil' }), /Unknown tool/);
});
test('twilio signature, lakh parsing, TwiML prediction, unconfigured status', () => {
  const url = 'https://example.com/api/twilio/voice'; const params = { SpeechResult: '5 lakh' };
  const sig = crypto.createHmac('sha1', 'token').update(url + 'SpeechResult5 lakh').digest('base64');
  assert.equal(tv.validSignature({ url, params, signature: sig, authToken: 'token' }), true);
  assert.equal(tv.validSignature({ url, params, signature: 'bad', authToken: 'token' }), false);
  assert.equal(tv.parseFollowers('5 lakh followers'), 500000);
  assert.match(tv.twiml(params), /weighted engagement/);
  assert.equal(tv.configured({}), false);
});

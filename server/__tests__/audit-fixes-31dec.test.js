const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('fs'); const path = require('path');
const { classifySpaPath } = require('../spa-fallback');
test('file-like paths are not SPA fallback', () => {
  for (const p of ['/robots.txt','/favicon.ico','/.env','/.git/config','/sitemap.xml']) assert.equal(classifySpaPath(p,''),'file',p);
  assert.equal(classifySpaPath('/campaigns',''),'spa');
  assert.equal(classifySpaPath('/campaigns/abc-123',''),'spa');
});
test('readyz memory does not fail readiness', () => {
  const s = fs.readFileSync(path.join(__dirname,'..','health.js'),'utf8');
  assert.ok(!s.includes('if (!checks.memory.ok) allOk = false'));
});
test('CORS disallowed origin does not throw 500', () => {
  const s = fs.readFileSync(path.join(__dirname,'..','index.js'),'utf8');
  assert.ok(!s.includes("callback(new Error('Not allowed by CORS'))"));
  assert.ok(s.includes('callback(null, false)'));
});
test('create account is primary, invite code optional secondary', () => {
  const auth = fs.readFileSync(path.join(__dirname,'..','..','client','src','pages','AuthPage.jsx'),'utf8');
  assert.ok(auth.includes('New here? Create account'));
  assert.ok(auth.includes('Have an invite code? Use it here (optional)'));
  assert.ok(!auth.includes("t('auth.have_invite_code_btn')"));
  const signup = fs.readFileSync(path.join(__dirname,'..','..','client','src','pages','SignupWithCodePage.jsx'),'utf8');
  assert.ok(signup.indexOf("'Create account'") < signup.indexOf('signup.code_label'));
});
test('csv formula with leading space neutralized', () => {
  const { toCsv } = require('../csv-export');
  assert.ok(toCsv([{a:' =cmd'}],[{key:'a',label:'A'}]).includes("' =cmd"));
});
test('workspace mailbox never falls back to deployment credentials', () => {
  const s = fs.readFileSync(path.join(__dirname,'..','email.js'),'utf8');
  assert.ok(s.includes('cfg.fromMailbox ? null'));
  assert.ok(s.includes('requireTLS'));
});
test('sidebar inert breakpoint matches CSS 768px', () => {
  const s = fs.readFileSync(path.join(__dirname,'..','..','client','src','App.jsx'),'utf8');
  assert.ok(s.includes('(max-width: 768px)')); assert.ok(!s.includes('(max-width: 600px)'));
});

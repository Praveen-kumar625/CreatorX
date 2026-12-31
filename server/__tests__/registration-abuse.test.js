/* Author: Praveen Kumar Jayswal */
const { test } = require('node:test');
const assert = require('node:assert/strict');
const {
  isDisposableEmail,
  honeypotTripped,
  dailyCap,
  dailyCapReached,
} = require('../registration-guard');

test('disposable email domains are blocked, normal domains pass', () => {
  assert.equal(isDisposableEmail('bot@mailinator.com'), true);
  assert.equal(isDisposableEmail('Bot@YOPMAIL.com'), true);
  assert.equal(isDisposableEmail('praveen@gmail.com'), false);
  assert.equal(isDisposableEmail('not-an-email'), false);
  assert.equal(isDisposableEmail(undefined), false);
});

test('honeypot trips only on a filled hidden field', () => {
  assert.equal(honeypotTripped({ website: 'http://spam.example' }), true);
  assert.equal(honeypotTripped({ website: '' }), false);
  assert.equal(honeypotTripped({ website: '   ' }), false);
  assert.equal(honeypotTripped({}), false);
  assert.equal(honeypotTripped(null), false);
});

test('daily cap defaults to 50 and honours env override', () => {
  assert.equal(dailyCap({}), 50);
  assert.equal(dailyCap({ MAX_PUBLIC_REGISTRATIONS_PER_DAY: '5' }), 5);
  assert.equal(dailyCap({ MAX_PUBLIC_REGISTRATIONS_PER_DAY: 'junk' }), 50);
  assert.equal(dailyCap({ MAX_PUBLIC_REGISTRATIONS_PER_DAY: '0' }), 50);
});

test('daily cap blocks at the limit but never blocks first-admin setup', () => {
  assert.equal(dailyCapReached({ setupRequired: false, registeredToday: 49, cap: 50 }), false);
  assert.equal(dailyCapReached({ setupRequired: false, registeredToday: 50, cap: 50 }), true);
  assert.equal(dailyCapReached({ setupRequired: true, registeredToday: 999, cap: 50 }), false);
});

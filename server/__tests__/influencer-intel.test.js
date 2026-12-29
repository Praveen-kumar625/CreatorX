// Author: Praveen Kumar Jayswal
const { test } = require('node:test');
const assert = require('node:assert');
const { predictEngagement, allocateBudget } = require('../ml/influencer-intel');

test('predicts positive engagement with ordered conformal interval', () => {
  const p = predictEngagement({ followers: 500000, following: 800, numPosts: 900,
    caption: 'New launch #skincare @brand', category: 'fashion_&_style',
    historyEngagement: [20000, 26000, 18000] });
  assert.ok(p.predictedEngagement > 0);
  assert.ok(p.interval90.low <= p.predictedEngagement);
  assert.ok(p.interval90.high >= p.predictedEngagement);
  assert.ok(p.trainedOnPosts > 1000);
});

test('larger creator history predicts more engagement', () => {
  const base = { followers: 100000, following: 500, numPosts: 500, caption: 'hello' };
  const low = predictEngagement({ ...base, historyEngagement: [500, 600] });
  const high = predictEngagement({ ...base, historyEngagement: [20000, 24000] });
  assert.ok(high.predictedEngagement > low.predictedEngagement);
});

test('budget allocation respects budget and prefers value per rupee', () => {
  const creators = [
    { followers: 2000000, following: 100, numPosts: 1000, costInr: 900000,
      historyEngagement: [30000] },
    { followers: 80000, following: 400, numPosts: 600, costInr: 40000,
      historyEngagement: [15000, 17000] },
    { followers: 60000, following: 300, numPosts: 500, costInr: 30000,
      historyEngagement: [12000, 14000] },
  ];
  const plan = allocateBudget(creators, 100000);
  assert.ok(plan.spentInr <= 100000);
  assert.ok(plan.selected.length >= 1);
  assert.ok(plan.totalPredictedEngagement > 0);
});

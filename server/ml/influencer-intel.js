// Author: Praveen Kumar Jayswal
// Influencer Intel: team-trained gradient-boosting model (see
// ml/influencer_intel/train.py). Inference is pure JS over the exported
// tree ensemble — no LLM prompting involved in the prediction itself.
const fs = require('fs');
const path = require('path');

let cached = null;
function loadModel() {
  if (!cached) {
    cached = JSON.parse(fs.readFileSync(
      path.join(__dirname, 'influencer-intel-model.json'), 'utf8'));
  }
  return cached;
}

function buildFeatures(model, input = {}) {
  const followers = Math.max(0, Number(input.followers) || 0);
  const following = Math.max(0, Number(input.following) || 0);
  const caption = String(input.caption || '');
  const hour = Number.isFinite(Number(input.hour)) ? Number(input.hour) : 18;
  const dow = Number.isFinite(Number(input.dayOfWeek)) ? Number(input.dayOfWeek) : 3;
  const history = Array.isArray(input.historyEngagement)
    ? input.historyEngagement.filter((x) => Number.isFinite(Number(x)) && Number(x) >= 0)
    : [];
  const histMean = history.length
    ? history.reduce((s, x) => s + Math.log1p(Number(x)), 0) / history.length
    : model.global_mean_log_engagement;
  const f = [
    Math.log1p(followers), Math.log1p(following),
    Math.log1p(Math.max(0, Number(input.numPosts) || 0)),
    followers / Math.max(1, following),
    input.isBusiness ? 1 : 0,
    Number(input.postType) || 1,
    Math.sin(2 * Math.PI * hour / 24), Math.cos(2 * Math.PI * hour / 24),
    Math.sin(2 * Math.PI * dow / 7), Math.cos(2 * Math.PI * dow / 7),
    Math.log1p(caption.length),
    (caption.match(/#/g) || []).length,
    (caption.match(/@/g) || []).length,
    (caption.match(/[\u{1F300}-\u{1FAFF}☀-➿]/gu) || []).length,
    Number(input.descriptionGrade) || 0.35,
    Number(input.imageGrade) || 3.0,
    histMean, Math.log1p(history.length), history.length ? 1 : 0,
  ];
  for (const c of model.categories) f.push(input.category === c ? 1 : 0);
  return f;
}

function predictLog(model, features) {
  let sum = model.init;
  for (const tree of model.trees) {
    let node = 0;
    while (tree.children_left[node] !== -1) {
      node = features[tree.feature[node]] <= tree.threshold[node]
        ? tree.children_left[node] : tree.children_right[node];
    }
    sum += model.learning_rate * tree.value[node];
  }
  return sum;
}

// Returns predicted weighted engagement (likes + 5*comments) with a
// split-conformal 90% interval calibrated on held-out later posts.
function predictEngagement(input = {}) {
  const model = loadModel();
  const logPred = predictLog(model, buildFeatures(model, input));
  const q = model.conformal_qhat_log;
  return {
    predictedEngagement: Math.round(Math.expm1(logPred)),
    interval90: {
      low: Math.max(0, Math.round(Math.expm1(logPred - q))),
      high: Math.round(Math.expm1(logPred + q)),
    },
    model: 'gradient-boosting (team-trained)',
    trainedOnPosts: model.trained_on_posts,
    target: model.target,
    heldOutMetrics: model.metrics,
  };
}

// Budget allocation: rank creators by predicted engagement per rupee.
// Changing predictions changes the plan (EnCode requirement).
function allocateBudget(creators = [], budgetInr = 0) {
  const scored = creators.map((c, i) => {
    const pred = predictEngagement(c);
    const cost = Math.max(1, Number(c.costInr) || 0);
    return { index: i, costInr: cost, ...pred,
             valuePerRupee: pred.predictedEngagement / cost };
  }).sort((a, b) => b.valuePerRupee - a.valuePerRupee);
  // Exact knapsack (DP over ₹100 units) maximising predicted engagement.
  const units = Math.floor(budgetInr / 100);
  const dp = new Array(units + 1).fill(0);
  const keep = [];
  for (const c of scored) {
    const w = Math.max(1, Math.round(c.costInr / 100));
    const row = new Array(units + 1).fill(false);
    for (let u = units; u >= w; u--) {
      if (dp[u - w] + c.predictedEngagement > dp[u]) {
        dp[u] = dp[u - w] + c.predictedEngagement; row[u] = true;
      }
    }
    keep.push(row);
  }
  const selected = [];
  let u = units;
  for (let i = scored.length - 1; i >= 0; i--) {
    if (keep[i][u]) { selected.push(scored[i]); u -= Math.max(1, Math.round(scored[i].costInr / 100)); }
  }
  const spent = selected.reduce((s, c) => s + c.costInr, 0);
  return { selected, spentInr: spent, budgetInr,
           totalPredictedEngagement: selected.reduce((s, c) => s + c.predictedEngagement, 0) };
}

module.exports = { predictEngagement, allocateBudget, loadModel, buildFeatures, predictLog };

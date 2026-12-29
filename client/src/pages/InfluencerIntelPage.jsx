/* Author: Praveen Kumar Jayswal */
import React, { useState } from 'react';
import { api, toastApiError } from '../api/client';
import { useToast } from '../components/Toast';
import { useI18n } from '../i18n';
import { formatINR, formatIndianNumber } from '../utils/currency';

// Influencer Intel: team-trained gradient-boosting model (EnCode Spend It
// Right). Prediction + conformal 90% interval + rupee budget allocation.
export default function InfluencerIntelPage() {
  const { t } = useI18n();
  const toast = useToast();
  const [form, setForm] = useState({ followers: 500000, following: 800, numPosts: 900,
    caption: 'New launch #skincare', category: 'fashion_&_style', history: '20000,26000,18000' });
  const [budget, setBudget] = useState(1000000);
  const [pred, setPred] = useState(null);
  const [plan, setPlan] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function runPredict() {
    setBusy(true);
    try {
      const historyEngagement = form.history.split(',').map((x) => Number(x.trim())).filter(Number.isFinite);
      setPred(await api.predictIntel({ ...form, followers: Number(form.followers),
        following: Number(form.following), numPosts: Number(form.numPosts), historyEngagement }));
    } catch (e) { toastApiError(e, toast, t); } finally { setBusy(false); }
  }

  async function runAllocate() {
    setBusy(true);
    try {
      const creators = [
        { followers: 2000000, following: 100, numPosts: 1000, costInr: 600000, historyEngagement: [30000, 34000] },
        { followers: 500000, following: 800, numPosts: 900, costInr: 180000, historyEngagement: [22000, 26000] },
        { followers: 120000, following: 400, numPosts: 600, costInr: 60000, historyEngagement: [15000, 17000] },
        { followers: 80000, following: 300, numPosts: 500, costInr: 40000, historyEngagement: [12000, 14000] },
        { followers: 45000, following: 250, numPosts: 420, costInr: 25000, historyEngagement: [9000, 11000] },
      ];
      setPlan(await api.allocateIntel({ creators, budgetInr: Number(budget) }));
    } catch (e) { toastApiError(e, toast, t); } finally { setBusy(false); }
  }

  const field = (id, label, props) => (
    <div>
      <label htmlFor={id}>{label}</label>
      <input id={id} className="input" {...props} />
    </div>
  );

  return (
    <div className="page-container fade-in">
      <div className="page-header">
        <h2>Influencer Intel</h2>
        <p>Team-trained model on real posts. Predicted engagement with a calibrated 90% range — then a rupee budget plan that changes when predictions change.</p>
      </div>
      <div className="card" style={{ display: 'grid', gap: 12, maxWidth: 720 }}>
        {field('intel-followers', 'Followers', { type: 'number', value: form.followers, onChange: set('followers') })}
        {field('intel-following', 'Following', { type: 'number', value: form.following, onChange: set('following') })}
        {field('intel-posts', 'Total posts', { type: 'number', value: form.numPosts, onChange: set('numPosts') })}
        {field('intel-caption', 'Planned caption', { value: form.caption, onChange: set('caption') })}
        {field('intel-history', 'Recent post engagement (comma separated)', { value: form.history, onChange: set('history') })}
        <button className="btn btn-primary" onClick={runPredict} disabled={busy}>Predict engagement</button>
        {pred && (
          <p aria-live="polite">
            Predicted engagement <strong>{formatIndianNumber(pred.predictedEngagement)}</strong>
            {' '}(90% range {formatIndianNumber(pred.interval90.low)}–{formatIndianNumber(pred.interval90.high)}).
            Trained on {formatIndianNumber(pred.trainedOnPosts)} posts; held-out Spearman {pred.heldOutMetrics?.spearman}.
          </p>
        )}
      </div>
      <div className="card" style={{ display: 'grid', gap: 12, maxWidth: 720, marginTop: 16 }}>
        {field('intel-budget', 'Campaign budget (₹)', { type: 'number', value: budget, onChange: (e) => setBudget(e.target.value) })}
        <button className="btn btn-primary" onClick={runAllocate} disabled={busy}>Build budget plan</button>
        {plan && (
          <p aria-live="polite">
            Selected {plan.selected.length} creators for {formatINR(plan.spentInr)} of {formatINR(plan.budgetInr)};
            total predicted engagement {formatIndianNumber(plan.totalPredictedEngagement)}.
          </p>
        )}
      </div>
    </div>
  );
}

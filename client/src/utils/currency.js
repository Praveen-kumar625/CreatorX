/* Author: Praveen Kumar Jayswal */
// CreatorX money is shown in Indian Rupees everywhere. Campaign budgets,
// payments and CPM values are entered/stored as rupee amounts. Provider
// usage is the one exception: providers bill in USD cents, so those values
// are converted for display at an indicative rate (override at build time
// with VITE_USD_INR_RATE when the rate moves).
export const USD_TO_INR_RATE = Number(import.meta.env?.VITE_USD_INR_RATE) || 93.67;

const inr = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const inrWhole = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  minimumFractionDigits: 0,
  maximumFractionDigits: 0,
});

const inrCompact = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  notation: 'compact',
  maximumFractionDigits: 2,
});

const indianNumber = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });

// Full Indian grouping: ₹1,23,456.78. Whole rupees drop the paise.
export function formatINR(value, { compact = false } = {}) {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  if (!Number.isFinite(n)) return '—';
  if (compact && Math.abs(n) >= 100000) return inrCompact.format(n);
  return Number.isInteger(n) ? inrWhole.format(n) : inr.format(n);
}

// Compact Indian units for axes/cards: ₹1.23L, ₹1.23Cr.
export function formatINRCompact(value) {
  return formatINR(value, { compact: true });
}

// Provider-billed USD cents -> rupees for display.
export function usdCentsToINR(cents) {
  if (cents === null || cents === undefined) return null;
  const n = Number(cents);
  if (!Number.isFinite(n)) return null;
  return (n / 100) * USD_TO_INR_RATE;
}

export function formatUsdCentsAsINR(cents, options) {
  const rupees = usdCentsToINR(cents);
  return rupees === null ? '—' : formatINR(rupees, options);
}

// Plain Indian-grouped number (counts, tokens, views): 1,23,456.
export function formatIndianNumber(value) {
  if (value === null || value === undefined || value === '') return '—';
  const n = Number(value);
  return Number.isFinite(n) ? indianNumber.format(n) : '—';
}

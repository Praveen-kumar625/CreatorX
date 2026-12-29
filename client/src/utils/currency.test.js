/* Author: Praveen Kumar Jayswal */
import { describe, expect, it } from 'vitest';
import { formatINR, formatINRCompact, formatIndianNumber, formatUsdCentsAsINR } from './currency';

describe('Indian Rupee formatting', () => {
  it('uses Indian lakh/crore grouping', () => {
    expect(formatINR(123456)).toBe('₹1,23,456');
    expect(formatINR(12345678.5)).toBe('₹1,23,45,678.50');
    expect(formatIndianNumber(1234567)).toBe('12,34,567');
  });

  it('uses compact lakh/crore units for large amounts', () => {
    expect(formatINRCompact(123456)).toBe('₹1.23L');
    expect(formatINRCompact(12345678)).toBe('₹1.23Cr');
  });

  it('converts provider USD cents to rupees', () => {
    // 180 cents = $1.80; at the indicative ₹93.67/$ rate that is ₹168.61.
    expect(formatUsdCentsAsINR(180)).toBe('₹168.61');
    expect(formatUsdCentsAsINR(null)).toBe('—');
  });
});

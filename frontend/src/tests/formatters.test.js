import { describe, it, expect } from 'vitest';
import { formatCurrencyINR, formatDate, formatNumber } from '../utilities/formatters.js';

describe('Locale-aware formatters', () => {
  it('formats INR currency across regional languages', () => {
    const enVal = formatCurrencyINR(125000, 'en');
    const hiVal = formatCurrencyINR(125000, 'hi');
    expect(enVal).toContain('₹');
    expect(hiVal).toContain('₹');
  });

  it('handles invalid dates gracefully', () => {
    expect(formatDate(null, 'en')).toBe('—');
    expect(formatDate('not-a-date', 'hi')).toBe('—');
    expect(formatNumber(42.567, 'kn', 1)).toBeTruthy();
  });
});

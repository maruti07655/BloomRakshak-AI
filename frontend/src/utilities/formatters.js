import { getBcp47ForLang } from '../locales/index.js';

export function formatDateTime(value, lang = 'en') {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(getBcp47ForLang(lang), {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return date.toLocaleString();
  }
}

export function formatDate(value, lang = 'en') {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  try {
    return new Intl.DateTimeFormat(getBcp47ForLang(lang), {
      dateStyle: 'medium',
    }).format(date);
  } catch {
    return date.toLocaleDateString();
  }
}

export function formatNumber(num, lang = 'en', maxDecimals = 1) {
  if (typeof num !== 'number' || Number.isNaN(num)) return '—';
  try {
    return new Intl.NumberFormat(getBcp47ForLang(lang), {
      maximumFractionDigits: maxDecimals,
    }).format(num);
  } catch {
    return String(num);
  }
}

export function formatCurrencyINR(amount, lang = 'en') {
  if (typeof amount !== 'number' || Number.isNaN(amount)) return '₹0';
  try {
    return new Intl.NumberFormat(getBcp47ForLang(lang), {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `₹${Math.round(amount).toLocaleString('en-IN')}`;
  }
}

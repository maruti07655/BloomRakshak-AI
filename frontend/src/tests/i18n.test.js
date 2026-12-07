import { describe, it, expect } from 'vitest';
import en from '../locales/en.json';
import hi from '../locales/hi.json';
import kn from '../locales/kn.json';
import mr from '../locales/mr.json';
import ta from '../locales/ta.json';
import te from '../locales/te.json';
import kok from '../locales/kok.json';
import i18n, { SUPPORTED_LANGUAGES } from '../locales/index.js';

function flattenKeys(obj, prefix = '') {
  const keys = [];
  for (const [k, v] of Object.entries(obj)) {
    const path = prefix ? `${prefix}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) {
      keys.push(...flattenKeys(v, path));
    } else {
      keys.push(path);
    }
  }
  return keys;
}

function getValueAtPath(obj, path) {
  return path.split('.').reduce((acc, part) => (acc ? acc[part] : undefined), obj);
}

const LOCALES = { en, hi, kn, mr, ta, te, kok };

describe('7-Language Internationalization Completeness', () => {
  const enKeys = flattenKeys(en);

  it('supports exactly the 7 specified languages with native script labels', () => {
    const expected = {
      en: 'English',
      hi: 'हिन्दी',
      kn: 'ಕನ್ನಡ',
      mr: 'मराठी',
      ta: 'தமிழ்',
      te: 'తెలుగు',
      kok: 'कोंकणी',
    };
    expect(SUPPORTED_LANGUAGES.map((l) => l.code)).toEqual(Object.keys(expected));
    for (const lang of SUPPORTED_LANGUAGES) {
      expect(lang.nativeName).toBe(expected[lang.code]);
    }
  });

  for (const [code, resource] of Object.entries(LOCALES)) {
    it(`has 100% key parity and non-empty values for locale "${code}"`, () => {
      const missing = [];
      const empty = [];
      for (const key of enKeys) {
        const val = getValueAtPath(resource, key);
        if (val === undefined) {
          missing.push(key);
        } else if (typeof val === 'string' && val.trim().length === 0) {
          empty.push(key);
        } else if (Array.isArray(val) && val.length === 0) {
          empty.push(key);
        }
      }
      expect(missing).toEqual([]);
      expect(empty).toEqual([]);
    });

    it(`preserves exact brand name "BloomRakshak AI" in locale "${code}"`, () => {
      expect(resource.brand.name).toBe('BloomRakshak AI');
    });
  }

  it('switches active i18next language dynamically without fallback errors', async () => {
    for (const lang of SUPPORTED_LANGUAGES) {
      await i18n.changeLanguage(lang.code);
      expect(i18n.language).toBe(lang.code);
      expect(i18n.t('landing.heroTitle').length).toBeGreaterThan(3);
      expect(i18n.t('brand.name')).toBe('BloomRakshak AI');
    }
    await i18n.changeLanguage('en');
  });
});

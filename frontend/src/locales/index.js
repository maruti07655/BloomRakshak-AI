import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';

import en from './en.json';
import hi from './hi.json';
import kn from './kn.json';
import mr from './mr.json';
import ta from './ta.json';
import te from './te.json';
import kok from './kok.json';

export const SUPPORTED_LANGUAGES = [
  { code: 'en', nativeName: 'English', bcp47: 'en-IN', speechSupportedHint: true },
  { code: 'hi', nativeName: 'हिन्दी', bcp47: 'hi-IN', speechSupportedHint: true },
  { code: 'kn', nativeName: 'ಕನ್ನಡ', bcp47: 'kn-IN', speechSupportedHint: true },
  { code: 'mr', nativeName: 'मराठी', bcp47: 'mr-IN', speechSupportedHint: true },
  { code: 'ta', nativeName: 'தமிழ்', bcp47: 'ta-IN', speechSupportedHint: true },
  { code: 'te', nativeName: 'తెలుగు', bcp47: 'te-IN', speechSupportedHint: true },
  { code: 'kok', nativeName: 'कोंकणी', bcp47: 'kok-IN', speechSupportedHint: false },
];

export const LANG_STORAGE_KEY = 'bloomrakshak_lang';

const savedLang = (() => {
  try {
    const val = window.localStorage.getItem(LANG_STORAGE_KEY);
    return SUPPORTED_LANGUAGES.some((l) => l.code === val) ? val : 'en';
  } catch {
    return 'en';
  }
})();

i18n.use(initReactI18next).init({
  resources: {
    en: { translation: en },
    hi: { translation: hi },
    kn: { translation: kn },
    mr: { translation: mr },
    ta: { translation: ta },
    te: { translation: te },
    kok: { translation: kok },
  },
  lng: savedLang,
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
  returnEmptyString: false,
});

i18n.on('languageChanged', (lng) => {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lng);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lng;
    }
  } catch {
    // Ignore storage unavailability in non-browser tests
  }
});

export function getBcp47ForLang(code) {
  return SUPPORTED_LANGUAGES.find((l) => l.code === code)?.bcp47 || 'en-IN';
}

export default i18n;

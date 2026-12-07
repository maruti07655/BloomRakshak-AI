import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../locales/index.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { api } from '../services/api.js';

export function useLanguage() {
  const { i18n } = useTranslation();
  const { user, isDemoMode, updateLocalUserLanguage } = useAuth();

  const currentLanguage = SUPPORTED_LANGUAGES.some((l) => l.code === i18n.language)
    ? i18n.language
    : 'en';

  const changeLanguage = useCallback(
    async (langCode) => {
      if (!SUPPORTED_LANGUAGES.some((l) => l.code === langCode)) return;
      await i18n.changeLanguage(langCode);
      updateLocalUserLanguage(langCode);

      if (user && !isDemoMode) {
        try {
          await api.patch('/users/profile', { preferredLanguage: langCode });
        } catch {
          // Local persistence keeps selected language even if network momentarily fails
        }
      }
    },
    [i18n, user, isDemoMode, updateLocalUserLanguage]
  );

  return {
    currentLanguage,
    supportedLanguages: SUPPORTED_LANGUAGES,
    changeLanguage,
  };
}

import React from 'react';
import { Globe } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage.js';

export function LanguageSelector({ compact = false, id = 'language-selector', className = '' }) {
  const { t } = useTranslation();
  const { currentLanguage, supportedLanguages, changeLanguage } = useLanguage();

  return (
    <div className={`inline-flex items-center gap-1.5 ${className}`}>
      <label htmlFor={id} className="sr-only">
        {t('languages.label')}
      </label>
      <Globe className="w-4 h-4 text-[#27865B] shrink-0" aria-hidden="true" />
      <select
        id={id}
        value={currentLanguage}
        onChange={(e) => changeLanguage(e.target.value)}
        aria-label={t('languages.label')}
        className={`rounded-lg border border-[#123D2B]/20 bg-white/95 text-[#182521] font-medium focus:border-[#27865B] focus:outline-none cursor-pointer ${
          compact ? 'px-2 py-1 text-xs' : 'px-2.5 py-1.5 text-sm'
        }`}
      >
        {supportedLanguages.map((lang) => (
          <option key={lang.code} value={lang.code}>
            {lang.nativeName}
          </option>
        ))}
      </select>
    </div>
  );
}

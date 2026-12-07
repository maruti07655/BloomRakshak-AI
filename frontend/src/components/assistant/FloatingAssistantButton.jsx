import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { BotanicalMascot } from '../brand/BotanicalMascot.jsx';

export function FloatingAssistantButton() {
  const { t } = useTranslation();
  const { pathname } = useLocation();
  if (pathname === '/assistant') return null;

  return (
    <Link
      to="/assistant"
      className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30 inline-flex items-center gap-2 rounded-full bg-[#123D2B] text-white pl-2 pr-4 py-1.5 shadow-lg border border-[#D9AE65]/50 hover:bg-[#1a523b] transition-transform hover:scale-[1.03] no-print"
      aria-label={t('assistant.floatingLabel')}
    >
      <BotanicalMascot size={36} animate={false} />
      <span className="text-xs sm:text-sm font-semibold">{t('assistant.floatingLabel')}</span>
    </Link>
  );
}

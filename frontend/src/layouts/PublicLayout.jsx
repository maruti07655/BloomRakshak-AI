import React, { useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { Menu, X, Sparkles, ArrowRight } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../components/brand/BrandLogo.jsx';
import { LanguageSelector } from '../components/common/LanguageSelector.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';

export function PublicLayout() {
  const { t } = useTranslation();
  const { isAuthenticated, isDemoMode, enterDemoWorkspace } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const handleDemo = async () => {
    await enterDemoWorkspace();
    setMobileOpen(false);
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8F2] text-[#182521] botanical-surface">
      <header className="sticky top-0 z-40 border-b border-[#123D2B]/10 bg-[#F7F8F2]/95 backdrop-blur-sm no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link to="/" className="shrink-0" aria-label={t('brand.name')}>
            <BrandLogo size="md" />
          </Link>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-medium text-[#182521]/85" aria-label="Main navigation">
            <NavLink
              to="/knowledge"
              className={({ isActive }) =>
                `hover:text-[#123D2B] transition-colors ${isActive ? 'text-[#123D2B] font-semibold' : ''}`
              }
            >
              {t('nav.knowledge')}
            </NavLink>
            <NavLink
              to="/map"
              className={({ isActive }) =>
                `hover:text-[#123D2B] transition-colors ${isActive ? 'text-[#123D2B] font-semibold' : ''}`
              }
            >
              {t('nav.regionalMap')}
            </NavLink>
            <NavLink
              to="/status"
              className={({ isActive }) =>
                `hover:text-[#123D2B] transition-colors ${isActive ? 'text-[#123D2B] font-semibold' : ''}`
              }
            >
              {t('nav.status')}
            </NavLink>
          </nav>

          <div className="hidden md:flex items-center gap-2.5">
            <LanguageSelector compact id="public-lang-selector" />
            <button
              type="button"
              onClick={handleDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D9AE65] bg-[#D9AE65]/15 px-3 py-1.5 text-xs font-semibold text-[#123D2B] hover:bg-[#D9AE65]/25 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#123D2B]" />
              {t('nav.exploreDemo')}
            </button>
            {isAuthenticated ? (
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#1a523b] transition-colors"
              >
                {isDemoMode ? t('common.demoBadge') : t('nav.dashboard')}
                <ArrowRight className="w-4 h-4" />
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-xl px-3 py-1.5 text-sm font-semibold text-[#123D2B] hover:bg-[#123D2B]/5 transition-colors"
                >
                  {t('nav.login')}
                </Link>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-sm font-semibold hover:bg-[#1a523b] transition-colors"
                >
                  {t('nav.getStarted')}
                </Link>
              </>
            )}
          </div>

          <div className="flex md:hidden items-center gap-2">
            <LanguageSelector compact id="public-mobile-lang" />
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="p-2 rounded-lg border border-[#123D2B]/15 text-[#123D2B]"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-t border-[#123D2B]/10 bg-white px-4 py-4 space-y-3">
            <div className="flex flex-col gap-2 text-sm font-medium">
              <Link to="/knowledge" onClick={() => setMobileOpen(false)} className="py-1.5">
                {t('nav.knowledge')}
              </Link>
              <Link to="/map" onClick={() => setMobileOpen(false)} className="py-1.5">
                {t('nav.regionalMap')}
              </Link>
              <Link to="/status" onClick={() => setMobileOpen(false)} className="py-1.5">
                {t('nav.status')}
              </Link>
            </div>
            <div className="pt-2 border-t border-[#123D2B]/10 flex flex-col gap-2">
              <button
                type="button"
                onClick={handleDemo}
                className="w-full rounded-xl border border-[#D9AE65] bg-[#D9AE65]/15 px-4 py-2.5 text-sm font-semibold text-[#123D2B]"
              >
                {t('nav.exploreDemo')}
              </button>
              {isAuthenticated ? (
                <Link
                  to="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="w-full text-center rounded-xl bg-[#123D2B] text-white px-4 py-2.5 text-sm font-semibold"
                >
                  {t('nav.dashboard')}
                </Link>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="text-center rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm font-semibold text-[#123D2B]"
                  >
                    {t('nav.login')}
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="text-center rounded-xl bg-[#123D2B] text-white px-3 py-2.5 text-sm font-semibold"
                  >
                    {t('nav.getStarted')}
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[#123D2B]/10 bg-[#123D2B] text-white no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <BrandLogo size="md" showTagline tagline={t('brand.tagline')} light />
            <p className="text-sm text-white/80 leading-relaxed">{t('footer.mission')}</p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-[#D9AE65]">{t('scanner.limitationsTitle')}</p>
            <p className="text-white/80 leading-relaxed">{t('footer.disclaimer')}</p>
          </div>
          <div className="space-y-2 text-sm">
            <p className="font-semibold text-[#D9AE65]">{t('nav.knowledge')}</p>
            <div className="flex flex-col gap-1.5 text-white/85">
              <Link to="/knowledge" className="hover:underline">
                {t('nav.knowledge')}
              </Link>
              <Link to="/status" className="hover:underline">
                {t('nav.status')}
              </Link>
              <Link to="/map" className="hover:underline">
                {t('nav.regionalMap')}
              </Link>
              <p className="text-xs text-white/65 pt-2">{t('footer.attributionLink')}</p>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

import React, { useState } from 'react';
import { NavLink, Outlet, Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Camera,
  MessageSquareHeart,
  CloudSunRain,
  MapPin,
  Sprout,
  History,
  Calculator,
  Bell,
  ShieldCheck,
  BookOpen,
  Settings,
  Activity,
  Presentation,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandLogo } from '../components/brand/BrandLogo.jsx';
import { LanguageSelector } from '../components/common/LanguageSelector.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { FloatingAssistantButton } from '../components/assistant/FloatingAssistantButton.jsx';

export function DashboardLayout() {
  const { t } = useTranslation();
  const { user, isDemoMode, exitDemoWorkspace, logout } = useAuth();
  const [collapsed, setCollapsed] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const navigate = useNavigate();

  const navItems = [
    { to: '/dashboard', icon: LayoutDashboard, label: t('nav.dashboard') },
    { to: '/scanner', icon: Camera, label: t('nav.scanner') },
    { to: '/assistant', icon: MessageSquareHeart, label: t('nav.assistant') },
    { to: '/weather-risk', icon: CloudSunRain, label: t('nav.weatherRisk') },
    { to: '/map', icon: MapPin, label: t('nav.regionalMap') },
    { to: '/crops', icon: Sprout, label: t('nav.crops') },
    { to: '/history', icon: History, label: t('nav.history') },
    { to: '/economic', icon: Calculator, label: t('nav.economic') },
    { to: '/notifications', icon: Bell, label: t('nav.notifications') },
    { to: '/expert-review', icon: ShieldCheck, label: t('nav.expert') },
    { to: '/knowledge', icon: BookOpen, label: t('nav.knowledge') },
    ...(isDemoMode ? [{ to: '/presentation', icon: Presentation, label: t('nav.presentation') }] : []),
    { to: '/status', icon: Activity, label: t('nav.status') },
    { to: '/settings', icon: Settings, label: t('nav.settings') },
  ];

  const handleLeave = async () => {
    if (isDemoMode) {
      exitDemoWorkspace();
      navigate('/');
    } else {
      await logout();
      navigate('/login');
    }
  };

  return (
    <div className="min-h-screen flex bg-[#F7F8F2] text-[#182521]">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden md:flex flex-col border-r border-[#123D2B]/10 bg-white transition-all duration-200 shrink-0 no-print ${
          collapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-[#123D2B]/10">
          {collapsed ? (
            <Link to="/" aria-label={t('brand.name')} className="mx-auto">
              <div className="w-8 h-8 rounded-lg bg-[#123D2B] text-[#D9AE65] font-bold flex items-center justify-center text-sm">
                BR
              </div>
            </Link>
          ) : (
            <Link to="/" aria-label={t('brand.name')}>
              <BrandLogo size="sm" />
            </Link>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto p-2.5 space-y-1" aria-label="Workspace navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                title={collapsed ? item.label : undefined}
                className={({ isActive }) =>
                  `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[#123D2B] text-white shadow-sm'
                      : 'text-[#182521]/80 hover:bg-[#123D2B]/6 hover:text-[#123D2B]'
                  }`
                }
              >
                <Icon className="w-4 h-4 shrink-0" />
                {!collapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            );
          })}
        </nav>

        <div className="p-2.5 border-t border-[#123D2B]/10 space-y-1">
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-semibold text-[#182521]/70 hover:bg-[#123D2B]/6 cursor-pointer"
            aria-label={collapsed ? t('nav.expandSidebar') : t('nav.collapseSidebar')}
          >
            {collapsed ? <ChevronRight className="w-4 h-4 mx-auto" /> : <ChevronLeft className="w-4 h-4" />}
            {!collapsed && <span>{t('nav.collapseSidebar')}</span>}
          </button>
          <button
            type="button"
            onClick={handleLeave}
            className="w-full flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!collapsed && <span>{isDemoMode ? t('common.exitDemo') : t('nav.logout')}</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {isDemoMode && (
          <div className="bg-[#D9AE65]/25 border-b border-[#D9AE65]/60 px-4 py-2 text-xs sm:text-sm text-[#123D2B] flex flex-wrap items-center justify-between gap-2 no-print">
            <div className="flex items-center gap-2 font-medium">
              <Sparkles className="w-4 h-4 shrink-0" />
              <span>
                <strong>{t('common.demoBadge')}:</strong> {t('common.demoNotice')}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Link
                to="/presentation"
                className="rounded-lg bg-[#123D2B] text-white px-2.5 py-1 text-xs font-semibold hover:bg-[#1a523b]"
              >
                {t('nav.presentation')}
              </Link>
              <button
                type="button"
                onClick={handleLeave}
                className="rounded-lg border border-[#123D2B]/30 px-2.5 py-1 text-xs font-semibold hover:bg-white/60 cursor-pointer"
              >
                {t('common.exitDemo')}
              </button>
            </div>
          </div>
        )}

        <header className="sticky top-0 z-30 h-16 border-b border-[#123D2B]/10 bg-white/95 backdrop-blur-sm px-4 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="md:hidden p-2 rounded-lg border border-[#123D2B]/15 text-[#123D2B]"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <Link to="/" className="md:hidden truncate">
              <BrandLogo size="sm" />
            </Link>
            <div className="hidden md:block truncate">
              <p className="text-sm font-semibold text-[#123D2B] truncate">
                {user?.fullName || t('common.demoBadge')}
              </p>
              <p className="text-xs text-[#182521]/65 truncate">
                {user?.villageOrDistrict || ''}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <LanguageSelector compact id="workspace-lang-selector" />
            <Link
              to="/notifications"
              className="p-2 rounded-xl border border-[#123D2B]/15 text-[#123D2B] hover:bg-[#F7F8F2]"
              aria-label={t('nav.notifications')}
            >
              <Bell className="w-4 h-4" />
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 md:pb-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div className="fixed inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
          <div className="relative w-72 max-w-[85vw] bg-white h-full flex flex-col shadow-xl z-10">
            <div className="h-16 px-4 flex items-center justify-between border-b border-[#123D2B]/10">
              <BrandLogo size="sm" />
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="p-1.5 rounded-lg text-[#182521]/70"
                aria-label={t('common.close')}
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    onClick={() => setDrawerOpen(false)}
                    className={({ isActive }) =>
                      `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium ${
                        isActive ? 'bg-[#123D2B] text-white' : 'text-[#182521]/85 hover:bg-[#F7F8F2]'
                      }`
                    }
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>
            <div className="p-3 border-t border-[#123D2B]/10">
              <button
                type="button"
                onClick={handleLeave}
                className="w-full flex items-center justify-center gap-2 rounded-xl bg-red-50 text-red-700 py-2.5 text-sm font-semibold"
              >
                <LogOut className="w-4 h-4" />
                {isDemoMode ? t('common.exitDemo') : t('nav.logout')}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-[#123D2B]/15 px-2 py-1.5 flex items-center justify-around no-print"
        aria-label="Mobile quick navigation"
      >
        <NavLink
          to="/dashboard"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#123D2B]' : 'text-[#182521]/65'
            }`
          }
        >
          <LayoutDashboard className="w-5 h-5" />
          <span className="truncate max-w-[60px]">{t('nav.dashboard')}</span>
        </NavLink>

        <NavLink
          to="/weather-risk"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#123D2B]' : 'text-[#182521]/65'
            }`
          }
        >
          <CloudSunRain className="w-5 h-5" />
          <span className="truncate max-w-[60px]">{t('nav.weatherRisk')}</span>
        </NavLink>

        <NavLink
          to="/scanner"
          className="flex flex-col items-center -mt-5"
          aria-label={t('nav.scanner')}
        >
          <div className="w-13 h-13 rounded-full bg-[#123D2B] text-white border-4 border-[#F7F8F2] shadow-lg flex items-center justify-center">
            <Camera className="w-6 h-6 text-[#D9AE65]" />
          </div>
        </NavLink>

        <NavLink
          to="/crops"
          className={({ isActive }) =>
            `flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium ${
              isActive ? 'text-[#123D2B]' : 'text-[#182521]/65'
            }`
          }
        >
          <Sprout className="w-5 h-5" />
          <span className="truncate max-w-[60px]">{t('nav.crops')}</span>
        </NavLink>

        <button
          type="button"
          onClick={() => setDrawerOpen(true)}
          className="flex flex-col items-center gap-0.5 px-2 py-1 text-[11px] font-medium text-[#182521]/65"
        >
          <Menu className="w-5 h-5" />
          <span>{t('common.all')}</span>
        </button>
      </nav>

      <FloatingAssistantButton />
    </div>
  );
}

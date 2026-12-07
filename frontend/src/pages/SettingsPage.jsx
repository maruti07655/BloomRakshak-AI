import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save, Download, Trash2, Lock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../locales/index.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useTheme } from '../contexts/ThemeContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, extractApiError } from '../services/api.js';

export function SettingsPage() {
  const { t } = useTranslation();
  const { user, realUser, preferences, setUser, setPreferences, isDemoMode, logout } = useAuth();
  const { uiPrefs, updateUiPrefs } = useTheme();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [villageOrDistrict, setVillageOrDistrict] = useState(user?.villageOrDistrict || '');
  const [shareRegional, setShareRegional] = useState(
    preferences?.privacy?.shareAggregatedRegionalReports ?? true
  );
  const [assistantContext, setAssistantContext] = useState(
    preferences?.privacy?.allowAssistantScanContext ?? true
  );

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [deletePassword, setDeletePassword] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (isDemoMode) {
      showToast(t('common.demoNotice'), 'info');
      return;
    }
    setSaving(true);
    try {
      const [profResp, prefResp] = await Promise.all([
        api.patch('/users/profile', {
          fullName,
          villageOrDistrict,
          preferredLanguage: currentLanguage,
        }),
        api.patch('/users/preferences', {
          preferredLanguage: currentLanguage,
          theme: uiPrefs.theme,
          accessibility: {
            reducedMotion: uiPrefs.reducedMotion,
            highContrast: uiPrefs.highContrast,
            largeText: uiPrefs.largeText,
          },
          privacy: {
            shareAggregatedRegionalReports: shareRegional,
            allowAssistantScanContext: assistantContext,
          },
        }),
      ]);
      setUser(profResp.data.data.user);
      setPreferences(prefResp.data.data.preferences);
      showToast(t('messages.PROFILE_UPDATED'), 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (isDemoMode) return;
    try {
      await api.post('/users/change-password', { currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      showToast(t('messages.AUTH_PASSWORD_UPDATED'), 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    }
  };

  const handleExportData = async () => {
    if (isDemoMode) {
      showToast(t('common.demoNotice'), 'info');
      return;
    }
    try {
      const resp = await api.get('/users/export');
      const blob = new Blob([JSON.stringify(resp.data.data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bloomrakshak-export-${Date.now()}.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const handleDeleteAccount = async (e) => {
    e.preventDefault();
    if (isDemoMode || !deletePassword) return;
    try {
      await api.delete('/users/account', { data: { password: deletePassword } });
      await logout();
      navigate('/');
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('settings.title')}</h1>
        <p className="text-sm text-[#182521]/75 mt-1">{t('settings.subtitle')}</p>
      </div>

      <form onSubmit={handleSaveProfile} className="space-y-5">
        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('settings.profileSection')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-name" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('auth.fullName')}
              </label>
              <input
                id="set-name"
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isDemoMode}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2 text-sm disabled:bg-[#F7F8F2]"
              />
            </div>
            <div>
              <label htmlFor="set-loc" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('auth.villageOrDistrict')}
              </label>
              <input
                id="set-loc"
                type="text"
                value={villageOrDistrict}
                onChange={(e) => setVillageOrDistrict(e.target.value)}
                disabled={isDemoMode}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2 text-sm disabled:bg-[#F7F8F2]"
              />
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('settings.preferencesSection')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="set-lang" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('auth.preferredLanguage')}
              </label>
              <select
                id="set-lang"
                value={currentLanguage}
                onChange={(e) => changeLanguage(e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2 text-sm bg-white"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>{l.nativeName}</option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="set-theme" className="block text-sm font-medium text-[#123D2B] mb-1">
                Theme
              </label>
              <select
                id="set-theme"
                value={uiPrefs.theme}
                onChange={(e) => updateUiPrefs({ theme: e.target.value })}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2 text-sm bg-white"
              >
                <option value="light">{t('settings.themeLight')}</option>
                <option value="forest_dark">{t('settings.themeDark')}</option>
              </select>
            </div>
          </div>
        </div>

        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('settings.accessibilitySection')}</h2>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={uiPrefs.reducedMotion}
              onChange={(e) => updateUiPrefs({ reducedMotion: e.target.checked })}
            />
            {t('settings.reducedMotion')}
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={uiPrefs.highContrast}
              onChange={(e) => updateUiPrefs({ highContrast: e.target.checked })}
            />
            {t('settings.highContrast')}
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={uiPrefs.largeText}
              onChange={(e) => updateUiPrefs({ largeText: e.target.checked })}
            />
            {t('settings.largeText')}
          </label>
        </div>

        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-3">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('settings.privacySection')}</h2>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={shareRegional}
              onChange={(e) => setShareRegional(e.target.checked)}
            />
            {t('settings.shareRegional')}
          </label>
          <label className="flex items-center gap-2.5 text-sm cursor-pointer">
            <input
              type="checkbox"
              checked={assistantContext}
              onChange={(e) => setAssistantContext(e.target.checked)}
            />
            {t('settings.assistantContext')}
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 rounded-xl bg-[#123D2B] text-white px-6 py-3 text-sm font-semibold hover:bg-[#1a523b] cursor-pointer"
        >
          <Save className="w-4 h-4 text-[#D9AE65]" />
          {saving ? t('common.saving') : t('common.save')}
        </button>
      </form>

      {/* Security & Data Portability (Real accounts only) */}
      {realUser && !isDemoMode && (
        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-6">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('settings.securitySection')}</h2>
          <form onSubmit={handleChangePassword} className="grid grid-cols-1 sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-medium mb-1">{t('settings.currentPassword')}</label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">{t('settings.newPassword')}</label>
              <input
                type="password"
                required
                minLength={8}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#123D2B]/25 px-4 py-2 text-sm font-semibold text-[#123D2B] cursor-pointer"
            >
              <Lock className="w-4 h-4" />
              {t('settings.changePasswordBtn')}
            </button>
          </form>

          <div className="pt-4 border-t border-[#123D2B]/10 flex flex-wrap gap-4 items-center justify-between">
            <button
              type="button"
              onClick={handleExportData}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/25 px-4 py-2 text-sm font-semibold text-[#123D2B] cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t('settings.exportBtn')}
            </button>

            <form onSubmit={handleDeleteAccount} className="flex flex-wrap items-center gap-2">
              <input
                type="password"
                required
                placeholder={t('auth.password')}
                value={deletePassword}
                onChange={(e) => setDeletePassword(e.target.value)}
                className="rounded-xl border border-red-200 px-3 py-2 text-xs"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1.5 rounded-xl bg-red-700 text-white px-4 py-2 text-xs font-semibold cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                {t('settings.deleteAccountBtn')}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

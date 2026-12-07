import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, UserPlus, Sparkles } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { SUPPORTED_LANGUAGES } from '../locales/index.js';
import { api, extractApiError } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { BotanicalMascot } from '../components/brand/BotanicalMascot.jsx';

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.string().trim().email(),
  password: z.string().min(8).max(128),
  villageOrDistrict: z.string().trim().min(2).max(140),
  preferredLanguage: z.enum(['en', 'hi', 'kn', 'mr', 'ta', 'te', 'kok']),
});

export function RegisterPage() {
  const { t } = useTranslation();
  const { currentLanguage, changeLanguage } = useLanguage();
  const { setSessionFromAuth, enterDemoWorkspace } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      villageOrDistrict: '',
      preferredLanguage: currentLanguage,
    },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const resp = await api.post('/auth/register', values);
      await setSessionFromAuth(resp.data.data, false);
      showToast(t('messages.AUTH_REGISTER_SUCCESS'), 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const parsed = extractApiError(err);
      const translated = t(`messages.${parsed.code}`, { defaultValue: parsed.message });
      showToast(translated, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-10 space-y-6">
      <div className="rounded-3xl border border-[#123D2B]/15 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <BotanicalMascot size={50} />
          <div>
            <h1 className="text-2xl font-semibold text-[#123D2B]">{t('auth.registerTitle')}</h1>
            <p className="text-sm text-[#182521]/75">{t('auth.registerSubtitle')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="reg-name" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('auth.fullName')}
            </label>
            <input
              id="reg-name"
              type="text"
              {...register('fullName')}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm focus:border-[#27865B] focus:outline-none"
            />
            {errors.fullName && (
              <p className="text-xs text-red-700 mt-1">{t('messages.VALIDATION_ERROR')}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('auth.email')}
            </label>
            <input
              id="reg-email"
              type="email"
              {...register('email')}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm focus:border-[#27865B] focus:outline-none"
            />
            {errors.email && (
              <p className="text-xs text-red-700 mt-1">{t('messages.VALIDATION_ERROR')}</p>
            )}
          </div>

          <div>
            <label htmlFor="reg-password" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('auth.password')}
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPwd ? 'text' : 'password'}
                {...register('password')}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 pr-10 text-sm focus:border-[#27865B] focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-2.5 top-2.5 p-1 text-[#182521]/60 hover:text-[#123D2B]"
                aria-label={showPwd ? t('auth.hidePassword') : t('auth.showPassword')}
              >
                {showPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="text-xs text-red-700 mt-1">{t('messages.VALIDATION_ERROR')}</p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="reg-village" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('auth.villageOrDistrict')}
              </label>
              <input
                id="reg-village"
                type="text"
                {...register('villageOrDistrict')}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm focus:border-[#27865B] focus:outline-none"
              />
              {errors.villageOrDistrict && (
                <p className="text-xs text-red-700 mt-1">{t('messages.VALIDATION_ERROR')}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-lang" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('auth.preferredLanguage')}
              </label>
              <select
                id="reg-lang"
                {...register('preferredLanguage', {
                  onChange: (e) => changeLanguage(e.target.value),
                })}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm bg-white focus:border-[#27865B] focus:outline-none"
              >
                {SUPPORTED_LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.nativeName}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D2B] text-white py-3 text-sm font-semibold hover:bg-[#1a523b] disabled:opacity-60 cursor-pointer"
          >
            <UserPlus className="w-4 h-4" />
            {submitting ? t('common.loading') : t('auth.registerBtn')}
          </button>
        </form>

        <p className="text-sm text-center text-[#182521]/75">
          {t('auth.hasAccount')}{' '}
          <Link to="/login" className="font-semibold text-[#27865B] hover:underline">
            {t('nav.login')}
          </Link>
        </p>
      </div>

      <div className="rounded-2xl border border-[#D9AE65] bg-[#D9AE65]/15 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs sm:text-sm text-[#123D2B] font-medium">{t('auth.demoAccessCard')}</p>
        <button
          type="button"
          onClick={async () => {
            await enterDemoWorkspace();
            navigate('/dashboard');
          }}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#D9AE65]" />
          {t('nav.exploreDemo')}
        </button>
      </div>
    </div>
  );
}

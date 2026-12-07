import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Sparkles, LogIn } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api, extractApiError } from '../services/api.js';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { BotanicalMascot } from '../components/brand/BotanicalMascot.jsx';

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
  rememberMe: z.boolean().optional(),
});

export function LoginPage() {
  const { t } = useTranslation();
  const { setSessionFromAuth, enterDemoWorkspace } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPwd, setShowPwd] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '', rememberMe: true },
  });

  const onSubmit = async (values) => {
    setSubmitting(true);
    try {
      const resp = await api.post('/auth/login', values);
      await setSessionFromAuth(resp.data.data, Boolean(values.rememberMe));
      showToast(t('messages.AUTH_LOGIN_SUCCESS'), 'success');
      const target = location.state?.from?.pathname || '/dashboard';
      navigate(target, { replace: true });
    } catch (err) {
      const parsed = extractApiError(err);
      const translated = t(`messages.${parsed.code}`, { defaultValue: parsed.message });
      showToast(translated, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async () => {
    await enterDemoWorkspace();
    navigate('/dashboard');
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12 space-y-6">
      <div className="rounded-3xl border border-[#123D2B]/15 bg-white p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex items-center gap-3">
          <BotanicalMascot size={50} />
          <div>
            <h1 className="text-2xl font-semibold text-[#123D2B]">{t('auth.loginTitle')}</h1>
            <p className="text-sm text-[#182521]/75">{t('auth.loginSubtitle')}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('auth.email')}
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              {...register('email')}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm focus:border-[#27865B] focus:outline-none"
            />
            {errors.email && (
              <p className="text-xs text-red-700 mt-1">{t('messages.VALIDATION_ERROR')}</p>
            )}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="login-password" className="text-sm font-medium text-[#123D2B]">
                {t('auth.password')}
              </label>
              <Link to="/forgot-password" className="text-xs font-semibold text-[#27865B] hover:underline">
                {t('auth.forgotLink')}
              </Link>
            </div>
            <div className="relative">
              <input
                id="login-password"
                type={showPwd ? 'text' : 'password'}
                autoComplete="current-password"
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

          <label className="inline-flex items-center gap-2 text-sm text-[#182521]/80 cursor-pointer">
            <input
              type="checkbox"
              {...register('rememberMe')}
              className="rounded border-[#123D2B]/30 text-[#123D2B]"
            />
            {t('auth.rememberMe')}
          </label>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D2B] text-white py-3 text-sm font-semibold hover:bg-[#1a523b] disabled:opacity-60 cursor-pointer"
          >
            <LogIn className="w-4 h-4" />
            {submitting ? t('common.loading') : t('auth.signInBtn')}
          </button>
        </form>

        <p className="text-sm text-center text-[#182521]/75">
          {t('auth.noAccount')}{' '}
          <Link to="/register" className="font-semibold text-[#27865B] hover:underline">
            {t('nav.getStarted')}
          </Link>
        </p>
      </div>

      {/* Isolated Demo Access for Judges */}
      <div className="rounded-2xl border border-[#D9AE65] bg-[#D9AE65]/15 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-xs sm:text-sm text-[#123D2B] font-medium">{t('auth.demoAccessCard')}</p>
        <button
          type="button"
          onClick={handleDemo}
          className="shrink-0 inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs sm:text-sm font-semibold hover:bg-[#1a523b] cursor-pointer"
        >
          <Sparkles className="w-4 h-4 text-[#D9AE65]" />
          {t('nav.exploreDemo')}
        </button>
      </div>
    </div>
  );
}

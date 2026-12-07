import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { api, extractApiError } from '../services/api.js';
import { KeyRound, ArrowLeft } from 'lucide-react';

export function ForgotPasswordPage() {
  const { t } = useTranslation();
  const [email, setEmail] = useState('');
  const [resultMsg, setResultMsg] = useState('');
  const [loading, setLoading] = useState(false);

  const handleCheck = async (e) => {
    e.preventDefault();
    setLoading(true);
    setResultMsg('');
    try {
      const resp = await api.post('/auth/forgot-password', { email });
      setResultMsg(resp.data.message);
    } catch (err) {
      setResultMsg(extractApiError(err).message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-3xl border border-[#123D2B]/15 bg-white p-7 space-y-5 shadow-sm">
        <div className="w-11 h-11 rounded-2xl bg-[#123D2B]/10 text-[#123D2B] flex items-center justify-center">
          <KeyRound className="w-5 h-5" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold text-[#123D2B]">{t('auth.forgotTitle')}</h1>
          <p className="text-sm text-[#182521]/75 mt-1">{t('auth.forgotSubtitle')}</p>
        </div>
        <form onSubmit={handleCheck} className="space-y-4">
          <div>
            <label htmlFor="reset-email" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('auth.email')}
            </label>
            <input
              id="reset-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#123D2B] text-white py-2.5 text-sm font-semibold hover:bg-[#1a523b]"
          >
            {loading ? t('common.loading') : t('auth.sendResetBtn')}
          </button>
        </form>
        {resultMsg && (
          <div className="rounded-xl bg-amber-50 border border-amber-200 p-3 text-xs sm:text-sm text-amber-900">
            {resultMsg}
          </div>
        )}
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#27865B] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          {t('nav.login')}
        </Link>
      </div>
    </div>
  );
}

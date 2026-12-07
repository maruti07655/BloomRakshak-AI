import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  CloudSunRain,
  Sprout,
  AlertTriangle,
  Bell,
  Calculator,
  MessageSquareHeart,
  MapPin,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { api, resolveMediaUrl } from '../services/api.js';
import { formatDateTime, formatNumber } from '../utilities/formatters.js';
import { SkeletonCard, EmptyState } from '../components/common/SkeletonLoader.jsx';

export function DashboardPage() {
  const { t } = useTranslation();
  const { user, isDemoMode, demoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const [summary, setSummary] = useState(null);
  const [weather, setWeather] = useState(null);
  const [weatherMissing, setWeatherMissing] = useState(false);
  const [regionalCount, setRegionalCount] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      setLoading(true);
      if (isDemoMode && demoData) {
        const scans = demoData.scans || [];
        const crops = demoData.crops || [];
        const notifications = demoData.notifications || [];
        const cropMap = new Map();
        for (const s of scans) {
          cropMap.set(s.crop, (cropMap.get(s.crop) || 0) + 1);
        }
        const trendMap = new Map();
        for (const s of scans) {
          const day = String(s.generatedAt || '').slice(0, 10) || 'Today';
          const row = trendMap.get(day) || { date: day, healthy: 0, suspected: 0, uncertain: 0 };
          if (s.screeningStatus === 'healthy_looking') row.healthy += 1;
          else if (s.screeningStatus === 'suspected_issue') row.suspected += 1;
          else row.uncertain += 1;
          trendMap.set(day, row);
        }

        if (active) {
          setSummary({
            stats: {
              farmsCount: (demoData.farms || []).length,
              registeredCropsCount: crops.length,
              totalScans: scans.length,
              suspectedAlerts: scans.filter((s) => s.screeningStatus === 'suspected_issue').length,
              unreadNotifications: notifications.filter((n) => !n.read).length,
            },
            activeCrops: crops,
            recentScans: scans.slice(0, 4),
            charts: {
              scanTrend: Array.from(trendMap.values()),
              cropDistribution: Array.from(cropMap.entries()).map(([crop, count]) => ({ crop, count })),
            },
          });
          setWeather(demoData.demoWeatherScenario || null);
          setRegionalCount((demoData.regionalDemoReports || []).length);
          setLoading(false);
        }
        return;
      }

      try {
        const [dashResp, regionalResp] = await Promise.allSettled([
          api.get('/scans/dashboard/summary'),
          api.get('/reports/regional'),
        ]);
        if (active && dashResp.status === 'fulfilled') {
          setSummary(dashResp.value.data.data);
        }
        if (active && regionalResp.status === 'fulfilled') {
          setRegionalCount(regionalResp.value.data.data.total || 0);
        }

        if (user?.villageOrDistrict) {
          try {
            const wResp = await api.get('/weather', {
              params: { q: user.villageOrDistrict, lang: currentLanguage },
            });
            if (active) {
              setWeather(wResp.data.data);
              setWeatherMissing(false);
            }
          } catch {
            if (active) setWeatherMissing(true);
          }
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, [isDemoMode, demoData, user?.villageOrDistrict, currentLanguage]);

  if (loading) {
    return (
      <div className="space-y-6">
        <SkeletonCard lines={2} />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
          <SkeletonCard lines={2} />
        </div>
      </div>
    );
  }

  const stats = summary?.stats || {
    registeredCropsCount: 0,
    totalScans: 0,
    suspectedAlerts: 0,
    unreadNotifications: 0,
  };

  return (
    <div className="space-y-6">
      {/* Greeting Header */}
      <div className="rounded-3xl bg-[#123D2B] text-white p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-semibold">
            {t('dashboard.greeting', { name: user?.fullName || '' })}
          </h1>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1 text-xs sm:text-sm text-white/80">
            <span>
              <strong>{t('dashboard.locationLabel')}:</strong> {user?.villageOrDistrict || '—'}
            </span>
            <span>
              <strong>{t('dashboard.localTimeLabel')}:</strong>{' '}
              {formatDateTime(new Date(), currentLanguage)}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/scanner"
            className="inline-flex items-center gap-2 rounded-xl bg-[#D9AE65] text-[#123D2B] px-4 py-2.5 text-sm font-bold hover:bg-[#e1bc79]"
          >
            <Camera className="w-4 h-4" />
            {t('dashboard.newScan')}
          </Link>
          <Link
            to="/assistant"
            className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 text-white px-4 py-2.5 text-sm font-semibold hover:bg-white/15"
          >
            <MessageSquareHeart className="w-4 h-4" />
            {t('dashboard.askAssistant')}
          </Link>
        </div>
      </div>

      {/* KPI Cards strictly from real stored counts */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-[#27865B]">
            <span className="text-xs font-semibold uppercase tracking-wide">
              {t('dashboard.registeredCrops')}
            </span>
            <Sprout className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#123D2B]">
            {formatNumber(stats.registeredCropsCount, currentLanguage, 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-[#27865B]">
            <span className="text-xs font-semibold uppercase tracking-wide">
              {t('dashboard.totalScans')}
            </span>
            <Camera className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#123D2B]">
            {formatNumber(stats.totalScans, currentLanguage, 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-amber-500/30 bg-white p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-amber-700">
            <span className="text-xs font-semibold uppercase tracking-wide">
              {t('dashboard.suspectedAlerts')}
            </span>
            <AlertTriangle className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-amber-800">
            {formatNumber(stats.suspectedAlerts, currentLanguage, 0)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 sm:p-5 space-y-1">
          <div className="flex items-center justify-between text-[#123D2B]">
            <span className="text-xs font-semibold uppercase tracking-wide">
              {t('dashboard.unreadAlerts')}
            </span>
            <Bell className="w-4 h-4" />
          </div>
          <p className="text-2xl sm:text-3xl font-bold text-[#123D2B]">
            {formatNumber(stats.unreadNotifications, currentLanguage, 0)}
          </p>
        </div>
      </div>

      {/* Weather + Quick Actions + Regional Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#123D2B]">
              {t('dashboard.weatherSummary')}
            </h2>
            <CloudSunRain className="w-5 h-5 text-[#27865B]" />
          </div>
          {weather ? (
            <div className="space-y-2">
              <div className="flex items-baseline justify-between">
                <span className="text-3xl font-bold text-[#123D2B]">
                  {formatNumber(weather.current.temperatureC, currentLanguage, 1)}°C
                </span>
                <span className="text-xs font-semibold text-[#27865B] capitalize">
                  {weather.current.condition}
                </span>
              </div>
              <p className="text-xs text-[#182521]/75">
                {weather.locationName} • {t('weather.humidity')}: {weather.current.humidity}%
              </p>
              <p className="text-[11px] text-[#182521]/60">{weather.source}</p>
            </div>
          ) : (
            <p className="text-sm text-[#182521]/70">
              {weatherMissing
                ? t('messages.SERVICE_WEATHER_NOT_CONFIGURED')
                : t('weather.disclaimer')}
            </p>
          )}
          <Link
            to="/weather-risk"
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#27865B] hover:underline"
          >
            {t('dashboard.checkWeather')} <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#123D2B]">{t('dashboard.quickActions')}</h2>
          <div className="grid grid-cols-2 gap-2.5">
            <Link
              to="/scanner"
              className="rounded-xl border border-[#123D2B]/15 p-3 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] flex items-center gap-2"
            >
              <Camera className="w-4 h-4 text-[#27865B]" />
              {t('dashboard.newScan')}
            </Link>
            <Link
              to="/crops"
              className="rounded-xl border border-[#123D2B]/15 p-3 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] flex items-center gap-2"
            >
              <Sprout className="w-4 h-4 text-[#27865B]" />
              {t('nav.crops')}
            </Link>
            <Link
              to="/economic"
              className="rounded-xl border border-[#123D2B]/15 p-3 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] flex items-center gap-2"
            >
              <Calculator className="w-4 h-4 text-[#27865B]" />
              {t('dashboard.estimateLoss')}
            </Link>
            <Link
              to="/map"
              className="rounded-xl border border-[#123D2B]/15 p-3 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] flex items-center gap-2"
            >
              <MapPin className="w-4 h-4 text-[#27865B]" />
              {t('nav.regionalMap')}
            </Link>
          </div>
        </div>

        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#123D2B]">
              {t('dashboard.nextStepsTitle')}
            </h2>
            <CheckCircle2 className="w-5 h-5 text-[#27865B]" />
          </div>
          <ul className="space-y-2 text-xs sm:text-sm text-[#182521]/80 list-disc pl-4">
            {stats.registeredCropsCount === 0 && <li>{t('dashboard.nextStepNoCrops')}</li>}
            {stats.totalScans === 0 && <li>{t('dashboard.nextStepNoScans')}</li>}
            <li>{t('dashboard.nextStepAlerts')}</li>
          </ul>
          <div className="pt-1 border-t border-[#123D2B]/10 flex items-center justify-between text-xs">
            <span className="text-[#182521]/70">
              {t('dashboard.regionalSummary')}: <strong>{regionalCount}</strong>
            </span>
            <Link to="/map" className="font-semibold text-[#27865B] hover:underline">
              {t('common.viewDetails')}
            </Link>
          </div>
        </div>
      </div>

      {/* Charts & Recent Scans */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div className="lg:col-span-6 rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
          <h2 className="text-base font-semibold text-[#123D2B]">{t('dashboard.scanTrendTitle')}</h2>
          {summary?.charts?.scanTrend?.length ? (
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.charts.scanTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="healthy" name={t('scanner.statuses.healthy_looking')} fill="#27865B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="suspected" name={t('scanner.statuses.suspected_issue')} fill="#D97706" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="uncertain" name={t('scanner.statuses.uncertain')} fill="#6B7280" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          ) : (
            <EmptyState
              icon={Camera}
              title={t('common.noRecords')}
              description={t('dashboard.nextStepNoScans')}
            />
          )}
        </div>

        <div className="lg:col-span-6 rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#123D2B]">{t('dashboard.recentScans')}</h2>
            <Link to="/history" className="text-xs font-semibold text-[#27865B] hover:underline">
              {t('nav.history')}
            </Link>
          </div>
          {summary?.recentScans?.length ? (
            <div className="space-y-2.5">
              {summary.recentScans.map((scan) => (
                <Link
                  key={scan.scanId}
                  to={`/history/${scan.scanId}`}
                  className="flex items-center gap-3 rounded-xl border border-[#123D2B]/10 p-2.5 hover:bg-[#F7F8F2] transition-colors"
                >
                  {scan.image?.url ? (
                    <img
                      src={resolveMediaUrl(scan.image.url)}
                      alt={scan.crop}
                      className="w-12 h-12 rounded-lg object-cover shrink-0 bg-[#F7F8F2]"
                    />
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-[#F7F8F2] flex items-center justify-center shrink-0">
                      <Camera className="w-5 h-5 text-[#27865B]" />
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-[#123D2B] truncate">
                      {scan.suspectedCondition}
                    </p>
                    <p className="text-xs text-[#182521]/70 truncate">
                      {t(`crops.${scan.crop}`, { defaultValue: scan.crop })} •{' '}
                      {formatDateTime(scan.generatedAt, currentLanguage)}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      scan.screeningStatus === 'healthy_looking'
                        ? 'bg-emerald-100 text-emerald-900'
                        : scan.screeningStatus === 'suspected_issue'
                          ? 'bg-amber-100 text-amber-900'
                          : 'bg-stone-100 text-stone-800'
                    }`}
                  >
                    {t(`scanner.statuses.${scan.screeningStatus}`)}
                  </span>
                </Link>
              ))}
            </div>
          ) : (
            <EmptyState
              icon={Sprout}
              title={t('history.emptyTitle')}
              description={t('history.emptyDesc')}
            />
          )}
        </div>
      </div>
    </div>
  );
}

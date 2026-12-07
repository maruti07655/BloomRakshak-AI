import React, { useState, useEffect, useCallback } from 'react';
import {
  CloudSunRain,
  Search,
  MapPin,
  RefreshCw,
  Droplets,
  Wind,
  Gauge,
  Sunrise,
  Sunset,
  AlertTriangle,
  ShieldAlert,
  CheckCircle2,
  HelpCircle,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, extractApiError } from '../services/api.js';
import { formatDateTime, formatDate, formatNumber } from '../utilities/formatters.js';

const CROPS = ['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other'];
const STAGES = ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'];

export function WeatherRiskPage() {
  const { t } = useTranslation();
  const { user, isDemoMode, demoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const { requestLocation, loading: gpsLoading } = useGeolocation();
  const { showToast } = useToast();

  const [locationQuery, setLocationQuery] = useState(user?.villageOrDistrict || 'Nashik');
  const [coords, setCoords] = useState(null);
  const [crop, setCrop] = useState('tomato');
  const [floweringStage, setFloweringStage] = useState('full_bloom');
  const [recentScanStatus, setRecentScanStatus] = useState('none');

  const [weather, setWeather] = useState(null);
  const [assessment, setAssessment] = useState(null);
  const [weatherError, setWeatherError] = useState('');
  const [loading, setLoading] = useState(false);

  const loadAssessment = useCallback(
    async ({ lat, lng, q } = {}) => {
      setLoading(true);
      setWeatherError('');

      try {
        const params = {
          crop,
          floweringStage,
          recentScanStatus,
          lang: currentLanguage,
        };
        if (typeof lat === 'number' && typeof lng === 'number') {
          params.lat = lat;
          params.lng = lng;
        } else if (q) {
          params.q = q;
        }

        const resp = await api.get('/risk/assess', { params });
        const { assessment: riskRes, weather: wRes, weatherError: wErr } = resp.data.data;

        if (wRes) {
          setWeather(wRes);
          setAssessment(riskRes);
        } else if (isDemoMode && demoData?.demoWeatherScenario) {
          setWeather(demoData.demoWeatherScenario);
          setAssessment(demoData.demoRiskAssessments?.[crop] || riskRes);
          if (wErr?.message) setWeatherError(t('messages.SERVICE_WEATHER_NOT_CONFIGURED'));
        } else {
          setWeather(null);
          setAssessment(riskRes);
          if (wErr) {
            setWeatherError(
              t(`messages.${wErr.code}`, { defaultValue: wErr.message })
            );
          }
        }
      } catch (err) {
        if (isDemoMode && demoData?.demoWeatherScenario) {
          setWeather(demoData.demoWeatherScenario);
          setAssessment(demoData.demoRiskAssessments?.[crop] || null);
        } else {
          const parsed = extractApiError(err);
          setWeatherError(t(`messages.${parsed.code}`, { defaultValue: parsed.message }));
        }
      } finally {
        setLoading(false);
      }
    },
    [crop, floweringStage, recentScanStatus, currentLanguage, isDemoMode, demoData, t]
  );

  useEffect(() => {
    loadAssessment(coords ? coords : { q: locationQuery });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [crop, floweringStage, recentScanStatus, currentLanguage]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    setCoords(null);
    loadAssessment({ q: locationQuery });
  };

  const handleUseGps = async () => {
    const pos = await requestLocation();
    if (!pos) {
      showToast(t('weather.gpsDenied'), 'warning');
      return;
    }
    setCoords({ lat: pos.lat, lng: pos.lng });
    loadAssessment({ lat: pos.lat, lng: pos.lng });
  };

  const riskBadgeStyle =
    assessment?.riskCategory === 'high'
      ? 'bg-red-100 text-red-900 border-red-300'
      : assessment?.riskCategory === 'moderate'
        ? 'bg-amber-100 text-amber-900 border-amber-300'
        : assessment?.riskCategory === 'low'
          ? 'bg-emerald-100 text-emerald-900 border-emerald-300'
          : 'bg-stone-100 text-stone-800 border-stone-300';

  const RiskIcon =
    assessment?.riskCategory === 'high'
      ? ShieldAlert
      : assessment?.riskCategory === 'moderate'
        ? AlertTriangle
        : assessment?.riskCategory === 'low'
          ? CheckCircle2
          : HelpCircle;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('weather.title')}</h1>
        <p className="text-sm text-[#182521]/75 mt-1">{t('weather.subtitle')}</p>
      </div>

      {/* Location & Crop Controls */}
      <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-5 space-y-4 shadow-xs">
        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#182521]/50 absolute left-3.5 top-3" />
            <input
              type="text"
              value={locationQuery}
              onChange={(e) => setLocationQuery(e.target.value)}
              placeholder={t('weather.searchPlaceholder')}
              className="w-full rounded-xl border border-[#123D2B]/20 pl-10 pr-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-[#123D2B] text-white px-5 py-2.5 text-sm font-semibold hover:bg-[#1a523b] cursor-pointer"
          >
            {t('weather.searchBtn')}
          </button>
          <button
            type="button"
            onClick={handleUseGps}
            disabled={gpsLoading || loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[#123D2B]/20 px-4 py-2.5 text-sm font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#27865B]" />
            {t('weather.useGps')}
          </button>
          <button
            type="button"
            onClick={() => loadAssessment(coords ? coords : { q: locationQuery })}
            disabled={loading}
            aria-label={t('common.refresh')}
            className="inline-flex items-center justify-center rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label htmlFor="risk-crop" className="block text-xs font-semibold text-[#123D2B] mb-1">
              {t('risk.selectCrop')}
            </label>
            <select
              id="risk-crop"
              value={crop}
              onChange={(e) => setCrop(e.target.value)}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {CROPS.map((c) => (
                <option key={c} value={c}>
                  {t(`crops.${c}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="risk-stage" className="block text-xs font-semibold text-[#123D2B] mb-1">
              {t('risk.selectStage')}
            </label>
            <select
              id="risk-stage"
              value={floweringStage}
              onChange={(e) => setFloweringStage(e.target.value)}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {STAGES.map((s) => (
                <option key={s} value={s}>
                  {t(`crops.stages.${s}`)}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="risk-scan" className="block text-xs font-semibold text-[#123D2B] mb-1">
              {t('risk.currentScanStatus')}
            </label>
            <select
              id="risk-scan"
              value={recentScanStatus}
              onChange={(e) => setRecentScanStatus(e.target.value)}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              <option value="none">{t('expert.statusLabels.none')}</option>
              <option value="healthy_looking">{t('scanner.statuses.healthy_looking')}</option>
              <option value="suspected_issue">{t('scanner.statuses.suspected_issue')}</option>
              <option value="uncertain">{t('scanner.statuses.uncertain')}</option>
            </select>
          </div>
        </div>
      </div>

      {weatherError && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t('common.configurationRequired')}</p>
            <p>{weatherError}</p>
          </div>
        </div>
      )}

      {/* Live Weather Panel */}
      {weather && (
        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#123D2B]/10">
            <div>
              <h2 className="text-xl font-semibold text-[#123D2B] flex items-center gap-2">
                <CloudSunRain className="w-5 h-5 text-[#27865B]" />
                {weather.locationName}
              </h2>
              <p className="text-xs text-[#182521]/65 mt-0.5">
                {t('weather.sourceLabel')}: {weather.source} •{' '}
                {t('common.lastUpdated')}: {formatDateTime(weather.lastUpdatedAt, currentLanguage)}
              </p>
            </div>
            <span className="rounded-full bg-[#27865B]/12 text-[#123D2B] px-3 py-1 text-xs font-semibold">
              {t(`weather.freshnessStates.${weather.freshness}`)}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65">{t('weather.temperature')}</p>
              <p className="text-xl font-bold text-[#123D2B]">
                {formatNumber(weather.current.temperatureC, currentLanguage, 1)}°C
              </p>
              <p className="text-[11px] text-[#182521]/65">
                {t('weather.feelsLike')}: {formatNumber(weather.current.feelsLikeC, currentLanguage, 1)}°C
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65 flex items-center gap-1">
                <Droplets className="w-3.5 h-3.5 text-[#27865B]" />
                {t('weather.humidity')}
              </p>
              <p className="text-xl font-bold text-[#123D2B]">{weather.current.humidity}%</p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65 flex items-center gap-1">
                <Wind className="w-3.5 h-3.5 text-[#27865B]" />
                {t('weather.wind')}
              </p>
              <p className="text-lg font-bold text-[#123D2B]">
                {weather.current.windSpeedMs ?? '—'} m/s
              </p>
              <p className="text-[11px] text-[#182521]/65">
                {weather.current.windDirectionDeg ?? '—'}°
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65 flex items-center gap-1">
                <Gauge className="w-3.5 h-3.5 text-[#27865B]" />
                {t('weather.pressure')}
              </p>
              <p className="text-lg font-bold text-[#123D2B]">
                {weather.current.pressureHpa ?? '—'} hPa
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65">{t('weather.rainfall')}</p>
              <p className="text-lg font-bold text-[#123D2B]">
                {weather.current.rainfallMm1h ?? 0} mm
              </p>
              <p className="text-[11px] text-[#182521]/65">
                {t('weather.precipProb')}: {weather.current.precipitationProbabilityPercent ?? '—'}%
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65 flex items-center gap-1">
                <Sunrise className="w-3.5 h-3.5 text-[#D9AE65]" />
                {t('weather.sunrise')}
              </p>
              <p className="text-xs font-semibold text-[#123D2B] mt-1">
                {weather.current.sunriseIso ? formatDateTime(weather.current.sunriseIso, currentLanguage).split(',').pop() : '—'}
              </p>
            </div>
            <div className="rounded-2xl bg-[#F7F8F2] p-3">
              <p className="text-[11px] text-[#182521]/65 flex items-center gap-1">
                <Sunset className="w-3.5 h-3.5 text-[#D9AE65]" />
                {t('weather.sunset')}
              </p>
              <p className="text-xs font-semibold text-[#123D2B] mt-1">
                {weather.current.sunsetIso ? formatDateTime(weather.current.sunsetIso, currentLanguage).split(',').pop() : '—'}
              </p>
            </div>
          </div>

          {/* Hourly Chart & Daily Forecast */}
          {weather.hourly?.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
              <div className="lg:col-span-7 space-y-2">
                <h3 className="text-sm font-semibold text-[#123D2B]">{t('weather.hourlyTitle')}</h3>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart
                      data={weather.hourly.map((h) => ({
                        time: new Date(h.dtIso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                        temp: h.temperatureC,
                        humidity: h.humidity,
                      }))}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                      <XAxis dataKey="time" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Area type="monotone" dataKey="humidity" name={t('weather.humidity')} stroke="#27865B" fill="#27865B" fillOpacity={0.15} />
                      <Area type="monotone" dataKey="temp" name={t('weather.temperature')} stroke="#D9AE65" fill="#D9AE65" fillOpacity={0.2} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 space-y-2">
                <h3 className="text-sm font-semibold text-[#123D2B]">{t('weather.dailyTitle')}</h3>
                <div className="space-y-2">
                  {(weather.daily || []).map((day) => (
                    <div
                      key={day.date}
                      className="flex items-center justify-between rounded-xl bg-[#F7F8F2] px-3 py-2 text-xs"
                    >
                      <span className="font-semibold text-[#123D2B]">
                        {formatDate(day.date, currentLanguage)}
                      </span>
                      <span className="text-[#182521]/75">
                        {day.minTempC}° / {day.maxTempC}°C
                      </span>
                      <span className="text-[#27865B] font-medium">
                        RH {day.avgHumidity ?? '—'}% • {day.totalRainfallMm}mm
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <p className="text-xs text-[#182521]/65">{t('weather.disclaimer')}</p>
        </div>
      )}

      {/* Predictive Disease Risk Engine */}
      {assessment && (
        <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-semibold text-[#123D2B]">{t('risk.title')}</h2>
              <p className="text-sm text-[#182521]/75">{t('risk.subtitle')}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded-full bg-[#123D2B]/8 px-3 py-1 text-xs font-semibold text-[#123D2B]">
                {assessment.isExperimentalRule ? t('risk.experimentalBadge') : t('risk.pilotBadge')}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold ${riskBadgeStyle}`}
              >
                <RiskIcon className="w-4 h-4" />
                {t(`risk.levels.${assessment.riskCategory}`)}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-[#123D2B]">{t('risk.factorsTitle')}</h3>
              <div className="space-y-2">
                {(assessment.contributingFactors || []).map((f, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-[#123D2B]/10 bg-[#F7F8F2] p-3 text-xs flex items-center justify-between gap-3"
                  >
                    <span className="font-semibold text-[#123D2B]">
                      {f.label || f.code}
                    </span>
                    <span className="text-[#27865B] font-medium">
                      {f.value ? `${f.value} (${f.threshold})` : f.impact}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-[#123D2B]">{t('risk.actionsTitle')}</h3>
              <ul className="list-disc pl-5 text-sm text-[#182521]/85 space-y-1.5">
                {(assessment.preventiveObservations || []).map((code) => (
                  <li key={code}>{t(`risk.actions.${code}`, { defaultValue: code })}</li>
                ))}
              </ul>
              <div className="rounded-xl bg-[#F7F8F2] p-3 text-xs text-[#182521]/80 space-y-1">
                <p>
                  <strong>{t('risk.windowTitle')}:</strong> {assessment.forecastWindow}
                </p>
                <p>
                  <strong>{t('risk.inspectionTitle')}:</strong> {assessment.recommendedInspectionTiming}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-xs text-amber-950 space-y-1.5">
            <p className="font-semibold">{t('risk.limitationsTitle')}</p>
            <p>{assessment.limitations}</p>
            <p className="pt-1 text-amber-900/85">
              <strong>{t('risk.sourcesTitle')}:</strong> {(assessment.sources || []).join(' | ')}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useState, useCallback } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { Activity, CheckCircle2, AlertTriangle, XCircle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../services/api.js';
import { SkeletonCard } from '../components/common/SkeletonLoader.jsx';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
let statusMapsOptionsApplied = false;

function getBadgeVisual(status) {
  switch (status) {
    case 'connected':
    case 'operational':
      return {
        cls: 'bg-emerald-100 text-emerald-900',
        Icon: CheckCircle2,
      };
    case 'fallback_active':
      return {
        cls: 'bg-sky-100 text-sky-900',
        Icon: CheckCircle2,
      };
    case 'connection_failed':
      return {
        cls: 'bg-red-100 text-red-900',
        Icon: XCircle,
      };
    default:
      return {
        cls: 'bg-amber-100 text-amber-900',
        Icon: AlertTriangle,
      };
  }
}

export function ServiceStatusPage() {
  const { t } = useTranslation();
  const [services, setServices] = useState(null);
  const [mapsStatus, setMapsStatus] = useState({
    name: 'Google Maps / Map Fallback',
    status: MAPS_API_KEY ? 'unavailable' : 'fallback_active',
    detail: MAPS_API_KEY
      ? 'Verifying Google Maps JavaScript API...'
      : 'VITE_GOOGLE_MAPS_API_KEY absent; OpenStreetMap (Leaflet) fallback active',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const verifyMapsClient = useCallback(async () => {
    if (!MAPS_API_KEY) {
      setMapsStatus({
        name: 'Google Maps / Map Fallback',
        status: 'fallback_active',
        detail: 'VITE_GOOGLE_MAPS_API_KEY absent; OpenStreetMap (Leaflet) fallback active',
      });
      return;
    }

    let authFailed = false;
    const prevAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      authFailed = true;
      setMapsStatus({
        name: 'Google Maps / Map Fallback',
        status: 'fallback_active',
        detail: 'Google Maps key restricted or billing disabled; OpenStreetMap (Leaflet) fallback active',
      });
    };

    try {
      if (!statusMapsOptionsApplied) {
        setOptions({ key: MAPS_API_KEY, v: 'weekly', region: 'IN' });
        statusMapsOptionsApplied = true;
      }
      await importLibrary('maps');
      if (!authFailed) {
        setMapsStatus({
          name: 'Google Maps / Map Fallback',
          status: 'operational',
          detail: 'Google Maps JavaScript API library loaded (Leaflet fallback ready)',
        });
      }
    } catch {
      setMapsStatus({
        name: 'Google Maps / Map Fallback',
        status: 'fallback_active',
        detail: 'Google Maps failed to load; OpenStreetMap (Leaflet) fallback active',
      });
    } finally {
      setTimeout(() => {
        window.gm_authFailure = prevAuthFailure;
      }, 1000);
    }
  }, []);

  const loadStatus = useCallback(
    async (manual = false) => {
      setLoading(true);
      setError('');
      try {
        const [resp] = await Promise.all([
          api.get('/system/status', { params: manual ? { refresh: '1' } : undefined }),
          verifyMapsClient(),
        ]);
        setServices(resp.data.data?.services || {});
      } catch {
        setError('Backend API server is currently unreachable.');
        setServices({
          backend: {
            name: 'Backend Server',
            status: 'connection_failed',
            detail: 'Unable to reach backend API server',
          },
        });
      } finally {
        setLoading(false);
      }
    },
    [verifyMapsClient]
  );

  useEffect(() => {
    loadStatus(false);
  }, [loadStatus]);

  const orderedCards = services
    ? [
        ...(services.backend ? [['backend', services.backend]] : []),
        ...(services.database ? [['database', services.database]] : []),
        ...(services.auth ? [['auth', services.auth]] : []),
        ...(services.gemini ? [['gemini', services.gemini]] : []),
        ...(services.weather ? [['weather', services.weather]] : []),
        ['maps', mapsStatus],
        ...(services.geocoding ? [['geocoding', services.geocoding]] : []),
        ...(services.storage ? [['storage', services.storage]] : []),
      ]
    : [];

  return (
    <div className="space-y-6 max-w-4xl mx-auto px-4 py-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B] flex items-center gap-2">
            <Activity className="w-6 h-6 text-[#27865B]" />
            {t('status.title')}
          </h1>
          <p className="text-sm text-[#182521]/75 mt-1">{t('status.subtitle')}</p>
        </div>
        <button
          type="button"
          onClick={() => loadStatus(true)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#123D2B] cursor-pointer"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          {t('status.recheck')}
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-red-300 bg-red-50 p-4 text-sm text-red-900">
          {error}
        </div>
      )}

      {loading ? (
        <SkeletonCard lines={4} />
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {orderedCards.map(([key, item]) => {
            const { cls, Icon } = getBadgeVisual(item.status);
            const statusLabel = t(`common.statuses.${item.status}`, {
              defaultValue: item.status,
            });
            return (
              <div key={key} className="rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-[#123D2B]">{item.name}</h2>
                  <span
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${cls}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                    {statusLabel}
                  </span>
                </div>
                <p className="text-xs text-[#182521]/75">
                  {item.detail || item.provider || item.modelIdentifier || item.status}
                </p>
                {item.modelIdentifier && (
                  <p className="text-[11px] font-medium text-[#27865B]">
                    Model: {item.modelIdentifier}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-[#123D2B]/10 bg-white p-4 text-xs sm:text-sm text-[#182521]/80">
        {t('status.setupLink')}
      </div>
    </div>
  );
}

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { setOptions, importLibrary } from '@googlemaps/js-api-loader';
import { MarkerClusterer } from '@googlemaps/markerclusterer';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  MapPin,
  List,
  Map as MapIcon,
  Shield,
  AlertTriangle,
  PlusCircle,
  LocateFixed,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, extractApiError } from '../services/api.js';
import { formatDateTime } from '../utilities/formatters.js';
import { EmptyState } from '../components/common/SkeletonLoader.jsx';

const MAPS_API_KEY = (import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '').trim();
let mapsOptionsApplied = false;

const TYPE_COLORS = {
  expert_verified: '#991B1B',
  ai_suspected: '#D97706',
  farmer_reported: '#123D2B',
  weather_risk_zone: '#2563EB',
};

export function RegionalMapPage() {
  const { t } = useTranslation();
  const { isDemoMode, demoData, isAuthenticated } = useAuth();
  const { currentLanguage } = useLanguage();
  const { requestLocation, loading: gpsLoading } = useGeolocation();
  const { showToast } = useToast();

  const mapContainerRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const clustererRef = useRef(null);
  const circlesRef = useRef([]);

  const leafletContainerRef = useRef(null);
  const leafletMapRef = useRef(null);
  const leafletLayerRef = useRef(null);

  const viewportRef = useRef({ center: { lat: 19.75, lng: 75.71 }, zoom: 6 });

  const [viewMode, setViewMode] = useState('map');
  const [reports, setReports] = useState([]);
  const [selectedReport, setSelectedReport] = useState(null);
  const [mapsError, setMapsError] = useState('');
  const [mapEngine, setMapEngine] = useState(MAPS_API_KEY ? 'google' : 'leaflet');
  const [loading, setLoading] = useState(true);

  const [cropFilter, setCropFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [riskFilter, setRiskFilter] = useState('all');
  const [daysFilter, setDaysFilter] = useState('30');

  const [showReportForm, setShowReportForm] = useState(false);
  const [newObs, setNewObs] = useState({
    crop: 'tomato',
    suspectedCondition: '',
    causalCategory: 'uncertain',
    riskCategory: 'moderate',
    locationName: '',
    lat: 19.99,
    lng: 73.79,
  });

  const showReportFormRef = useRef(showReportForm);
  useEffect(() => {
    showReportFormRef.current = showReportForm;
  }, [showReportForm]);

  const fetchReports = useCallback(async () => {
    setLoading(true);
    try {
      if (isDemoMode && demoData?.regionalDemoReports) {
        const filtered = demoData.regionalDemoReports.filter((r) => {
          if (cropFilter !== 'all' && r.crop !== cropFilter) return false;
          if (typeFilter !== 'all' && r.reportType !== typeFilter) return false;
          if (categoryFilter !== 'all' && r.causalCategory !== categoryFilter) return false;
          if (riskFilter !== 'all' && r.riskCategory !== riskFilter) return false;
          return true;
        });
        setReports(filtered);
        setLoading(false);
        return;
      }

      const resp = await api.get('/reports/regional', {
        params: {
          crop: cropFilter,
          reportType: typeFilter,
          causalCategory: categoryFilter,
          riskCategory: riskFilter,
          days: daysFilter,
        },
      });
      setReports(resp.data.data?.reports || []);
    } catch {
      setReports([]);
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, demoData, cropFilter, typeFilter, categoryFilter, riskFilter, daysFilter]);

  useEffect(() => {
    fetchReports();
  }, [fetchReports]);

  // Google Maps Engine Effect (with clean Map -> List -> Map lifecycle and auth error fallback)
  useEffect(() => {
    if (viewMode !== 'map' || mapEngine !== 'google' || !MAPS_API_KEY || !mapContainerRef.current) {
      if (mapInstanceRef.current) {
        const center = mapInstanceRef.current.getCenter();
        const zoom = mapInstanceRef.current.getZoom();
        if (center && typeof zoom === 'number') {
          viewportRef.current = {
            center: { lat: center.lat(), lng: center.lng() },
            zoom,
          };
        }
      }
      if (clustererRef.current) {
        clustererRef.current.clearMarkers();
        clustererRef.current = null;
      }
      circlesRef.current.forEach((c) => c.setMap(null));
      circlesRef.current = [];
      mapInstanceRef.current = null;
      return;
    }

    let cancelled = false;
    const previousAuthFailure = window.gm_authFailure;
    window.gm_authFailure = () => {
      if (!cancelled) {
        setMapsError(
          'Google Maps authentication or billing restriction encountered. Switched to OpenStreetMap (Leaflet) fallback.'
        );
        setMapEngine('leaflet');
      }
    };

    async function renderGoogleMap() {
      try {
        if (!mapsOptionsApplied) {
          setOptions({
            key: MAPS_API_KEY,
            v: 'weekly',
            language: currentLanguage === 'kok' ? 'mr' : currentLanguage,
            region: 'IN',
          });
          mapsOptionsApplied = true;
        }

        const { Map } = await importLibrary('maps');
        const { AdvancedMarkerElement, PinElement } = await importLibrary('marker');

        if (cancelled || !mapContainerRef.current) return;

        if (
          !mapInstanceRef.current ||
          mapInstanceRef.current.getDiv?.() !== mapContainerRef.current
        ) {
          const mapInst = new Map(mapContainerRef.current, {
            center: viewportRef.current.center,
            zoom: viewportRef.current.zoom,
            mapId: 'DEMO_MAP_ID',
            streetViewControl: false,
          });
          mapInst.addListener('click', (evt) => {
            if (showReportFormRef.current && evt.latLng) {
              const lat = Number(evt.latLng.lat().toFixed(4));
              const lng = Number(evt.latLng.lng().toFixed(4));
              setNewObs((prev) => ({ ...prev, lat, lng }));
            }
          });
          mapInstanceRef.current = mapInst;
        }

        const map = mapInstanceRef.current;

        if (clustererRef.current) {
          clustererRef.current.clearMarkers();
          clustererRef.current = null;
        }
        circlesRef.current.forEach((c) => c.setMap(null));
        circlesRef.current = [];

        const markers = reports
          .filter((r) => typeof r.publicLocation?.lat === 'number' && typeof r.publicLocation?.lng === 'number')
          .map((r) => {
            const color = TYPE_COLORS[r.reportType] || '#123D2B';
            const pin = new PinElement({
              background: color,
              borderColor: '#FFFFFF',
              glyphColor: '#FFFFFF',
            });
            const marker = new AdvancedMarkerElement({
              position: { lat: r.publicLocation.lat, lng: r.publicLocation.lng },
              title: r.suspectedCondition,
              content: pin.element,
            });
            marker.addListener('click', () => setSelectedReport(r));

            const circle = new window.google.maps.Circle({
              map,
              center: { lat: r.publicLocation.lat, lng: r.publicLocation.lng },
              radius: r.riskCategory === 'high' ? 14000 : r.riskCategory === 'moderate' ? 9000 : 5000,
              fillColor: color,
              fillOpacity: 0.14,
              strokeColor: color,
              strokeOpacity: 0.4,
              strokeWeight: 1,
            });
            circlesRef.current.push(circle);
            return marker;
          });

        clustererRef.current = new MarkerClusterer({ map, markers });
      } catch (err) {
        if (!cancelled) {
          setMapsError(
            `${err?.message || 'Unable to load Google Maps API.'} Using OpenStreetMap (Leaflet) fallback.`
          );
          setMapEngine('leaflet');
        }
      }
    }

    renderGoogleMap();
    return () => {
      cancelled = true;
      window.gm_authFailure = previousAuthFailure;
    };
  }, [viewMode, mapEngine, reports, currentLanguage]);

  // Leaflet + OpenStreetMap Fallback Engine Effect
  useEffect(() => {
    if (viewMode !== 'map' || mapEngine !== 'leaflet' || !leafletContainerRef.current) {
      if (leafletMapRef.current) {
        const c = leafletMapRef.current.getCenter();
        viewportRef.current = {
          center: { lat: c.lat, lng: c.lng },
          zoom: leafletMapRef.current.getZoom(),
        };
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
        leafletLayerRef.current = null;
      }
      return;
    }

    if (!leafletMapRef.current) {
      const map = L.map(leafletContainerRef.current, {
        center: [viewportRef.current.center.lat, viewportRef.current.center.lng],
        zoom: viewportRef.current.zoom,
      });

      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18,
      }).addTo(map);

      map.on('click', (evt) => {
        if (showReportFormRef.current && evt.latlng) {
          const lat = Number(evt.latlng.lat.toFixed(4));
          const lng = Number(evt.latlng.lng.toFixed(4));
          setNewObs((prev) => ({ ...prev, lat, lng }));
        }
      });

      leafletLayerRef.current = L.layerGroup().addTo(map);
      leafletMapRef.current = map;
    }

    const layerGroup = leafletLayerRef.current;
    layerGroup.clearLayers();

    reports
      .filter((r) => typeof r.publicLocation?.lat === 'number' && typeof r.publicLocation?.lng === 'number')
      .forEach((r) => {
        const color = TYPE_COLORS[r.reportType] || '#123D2B';
        const radiusMeters = r.riskCategory === 'high' ? 14000 : r.riskCategory === 'moderate' ? 9000 : 5000;

        L.circle([r.publicLocation.lat, r.publicLocation.lng], {
          radius: radiusMeters,
          color,
          weight: 1,
          opacity: 0.45,
          fillColor: color,
          fillOpacity: 0.14,
        }).addTo(layerGroup);

        const marker = L.circleMarker([r.publicLocation.lat, r.publicLocation.lng], {
          radius: 8,
          color: '#FFFFFF',
          weight: 2,
          fillColor: color,
          fillOpacity: 0.95,
        }).addTo(layerGroup);

        marker.on('click', () => setSelectedReport(r));
        marker.bindTooltip(r.suspectedCondition || r.crop);
      });
  }, [viewMode, mapEngine, reports]);

  useEffect(() => {
    return () => {
      if (leafletMapRef.current) {
        leafletMapRef.current.remove();
        leafletMapRef.current = null;
      }
    };
  }, []);

  const handleCenterOnMe = async () => {
    const pos = await requestLocation();
    if (!pos) {
      showToast(t('weather.gpsDenied'), 'warning');
      return;
    }
    viewportRef.current = { center: { lat: pos.lat, lng: pos.lng }, zoom: 10 };
    if (showReportForm) {
      setNewObs((prev) => ({
        ...prev,
        lat: Number(pos.lat.toFixed(4)),
        lng: Number(pos.lng.toFixed(4)),
      }));
    }
    if (mapEngine === 'google' && mapInstanceRef.current) {
      mapInstanceRef.current.panTo({ lat: pos.lat, lng: pos.lng });
      mapInstanceRef.current.setZoom(10);
    } else if (mapEngine === 'leaflet' && leafletMapRef.current) {
      leafletMapRef.current.setView([pos.lat, pos.lng], 10);
    }
  };

  const handleCreateObservation = async (e) => {
    e.preventDefault();
    if (isDemoMode) {
      showToast(t('common.demoNotice'), 'info');
      setShowReportForm(false);
      return;
    }
    try {
      await api.post('/reports/regional', {
        ...newObs,
        lat: Number(newObs.lat),
        lng: Number(newObs.lng),
      });
      showToast(t('common.save'), 'success');
      setShowReportForm(false);
      fetchReports();
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('map.title')}</h1>
          <p className="text-sm text-[#182521]/75 mt-1">{t('map.subtitle')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-[#123D2B]/20 bg-white p-1">
            <button
              type="button"
              onClick={() => setViewMode('map')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === 'map' ? 'bg-[#123D2B] text-white' : 'text-[#123D2B]'
              }`}
            >
              <MapIcon className="w-3.5 h-3.5" />
              {t('map.mapView')}
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                viewMode === 'list' ? 'bg-[#123D2B] text-white' : 'text-[#123D2B]'
              }`}
            >
              <List className="w-3.5 h-3.5" />
              {t('map.listView')}
            </button>
          </div>
          {isAuthenticated && (
            <button
              type="button"
              onClick={() => setShowReportForm((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-3.5 py-2 text-xs font-semibold cursor-pointer"
            >
              <PlusCircle className="w-4 h-4 text-[#D9AE65]" />
              {t('map.submitObservation')}
            </button>
          )}
        </div>
      </div>

      {/* Privacy & Localization Banner */}
      <div className="rounded-2xl border border-[#27865B]/25 bg-white px-4 py-3 text-xs text-[#123D2B] flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-2 font-medium">
          <Shield className="w-4 h-4 text-[#27865B] shrink-0" />
          {t('map.privacyBanner')}
        </span>
        <span className="text-[#182521]/65">
          {mapEngine === 'google' ? t('map.localizationNote') : 'OpenStreetMap (Leaflet)'}
        </span>
      </div>

      {mapsError && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0" />
          <span>{mapsError}</span>
        </div>
      )}

      {/* Optional Farmer Observation Form with Manual/Map/GPS Location Selection */}
      {showReportForm && (
        <form
          onSubmit={handleCreateObservation}
          className="rounded-2xl border border-[#123D2B]/15 bg-white p-5 space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-semibold text-[#123D2B]">{t('map.submitObservation')}</h2>
            <button
              type="button"
              onClick={handleCenterOnMe}
              disabled={gpsLoading}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 px-3 py-1.5 text-xs font-semibold text-[#123D2B] cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5 text-[#27865B]" />
              {t('weather.useGps')}
            </button>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={newObs.crop}
              onChange={(e) => setNewObs({ ...newObs, crop: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other'].map((c) => (
                <option key={c} value={c}>
                  {t(`crops.${c}`)}
                </option>
              ))}
            </select>
            <input
              type="text"
              required
              value={newObs.locationName}
              onChange={(e) => setNewObs({ ...newObs, locationName: e.target.value })}
              placeholder={t('crops.villageOrDistrict')}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              value={newObs.suspectedCondition}
              onChange={(e) => setNewObs({ ...newObs, suspectedCondition: e.target.value })}
              placeholder={t('scanner.observationsPlaceholder')}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
            <select
              value={newObs.causalCategory}
              onChange={(e) => setNewObs({ ...newObs, causalCategory: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {['fungal', 'bacterial', 'viral', 'pest', 'environmental_stress', 'uncertain'].map((cat) => (
                <option key={cat} value={cat}>{t(`scanner.categories.${cat}`)}</option>
              ))}
            </select>
            <select
              value={newObs.riskCategory}
              onChange={(e) => setNewObs({ ...newObs, riskCategory: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {['low', 'moderate', 'high'].map((rk) => (
                <option key={rk} value={rk}>{t(`risk.levels.${rk}`)}</option>
              ))}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                step="0.0001"
                required
                aria-label="Latitude"
                value={newObs.lat}
                onChange={(e) => setNewObs({ ...newObs, lat: e.target.value })}
                className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
              />
              <input
                type="number"
                step="0.0001"
                required
                aria-label="Longitude"
                value={newObs.lng}
                onChange={(e) => setNewObs({ ...newObs, lng: e.target.value })}
                className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowReportForm(false)}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#182521]/70 cursor-pointer"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#123D2B] text-white px-4 py-1.5 text-xs font-semibold cursor-pointer"
            >
              {t('common.submit')}
            </button>
          </div>
        </form>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 grid grid-cols-2 sm:grid-cols-5 gap-3">
        <select
          aria-label={t('map.filterCrop')}
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-xs sm:text-sm bg-white"
        >
          <option value="all">{t('map.filterCrop')}: {t('common.all')}</option>
          {['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine'].map((c) => (
            <option key={c} value={c}>{t(`crops.${c}`)}</option>
          ))}
        </select>

        <select
          aria-label={t('map.filterType')}
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-xs sm:text-sm bg-white"
        >
          <option value="all">{t('map.filterType')}: {t('common.all')}</option>
          {['farmer_reported', 'ai_suspected', 'expert_verified', 'weather_risk_zone'].map((tp) => (
            <option key={tp} value={tp}>{t(`map.types.${tp}`)}</option>
          ))}
        </select>

        <select
          aria-label={t('map.filterCategory')}
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-xs sm:text-sm bg-white"
        >
          <option value="all">{t('map.filterCategory')}: {t('common.all')}</option>
          {['fungal', 'bacterial', 'viral', 'pest', 'environmental_stress', 'uncertain'].map((cat) => (
            <option key={cat} value={cat}>{t(`scanner.categories.${cat}`)}</option>
          ))}
        </select>

        <select
          aria-label={t('map.filterRisk')}
          value={riskFilter}
          onChange={(e) => setRiskFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-xs sm:text-sm bg-white"
        >
          <option value="all">{t('map.filterRisk')}: {t('common.all')}</option>
          {['low', 'moderate', 'high'].map((rk) => (
            <option key={rk} value={rk}>{t(`risk.levels.${rk}`)}</option>
          ))}
        </select>

        <select
          aria-label={t('map.filterDate')}
          value={daysFilter}
          onChange={(e) => setDaysFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-xs sm:text-sm bg-white col-span-2 sm:col-span-1"
        >
          <option value="7">7d</option>
          <option value="30">30d</option>
          <option value="90">90d</option>
        </select>
      </div>

      {/* Legend */}
      <div className="flex flex-wrap items-center gap-4 text-xs">
        <span className="font-semibold text-[#123D2B]">{t('map.legendTitle')}:</span>
        {Object.entries(TYPE_COLORS).map(([key, color]) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: color }} />
            {t(`map.types.${key}`)}
          </span>
        ))}
      </div>

      {/* Map Surface (Google Maps primary with Leaflet + OpenStreetMap fallback) */}
      {viewMode === 'map' && (
        <div className="rounded-3xl border border-[#123D2B]/15 bg-white overflow-hidden shadow-xs relative">
          <div className="relative">
            {mapEngine === 'google' ? (
              <div ref={mapContainerRef} className="w-full h-[340px] sm:h-[440px]" />
            ) : (
              <div ref={leafletContainerRef} className="w-full h-[340px] sm:h-[440px] z-0" />
            )}
            <button
              type="button"
              onClick={handleCenterOnMe}
              className="absolute top-3 right-3 z-[400] rounded-xl bg-white shadow-md border border-[#123D2B]/15 px-3 py-2 text-xs font-semibold text-[#123D2B] inline-flex items-center gap-1.5 cursor-pointer"
            >
              <LocateFixed className="w-4 h-4 text-[#27865B]" />
              {t('weather.useGps')}
            </button>
          </div>
        </div>
      )}

      {/* Selected Marker Detail */}
      {selectedReport && (
        <div className="rounded-2xl border border-[#27865B] bg-white p-4 flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="text-xs font-bold uppercase text-[#27865B]">
              {t(`map.types.${selectedReport.reportType}`)}
              {selectedReport.isDemo ? ` • ${t('common.demoBadge')}` : ''}
            </span>
            <h3 className="text-base font-semibold text-[#123D2B]">
              {selectedReport.suspectedCondition}
            </h3>
            <p className="text-xs text-[#182521]/75">
              {t(`crops.${selectedReport.crop}`, { defaultValue: selectedReport.crop })} •{' '}
              {selectedReport.publicLocation?.locationName} •{' '}
              {formatDateTime(selectedReport.reportedAt, currentLanguage)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setSelectedReport(null)}
            className="text-xs font-semibold text-[#123D2B] underline cursor-pointer"
          >
            {t('common.close')}
          </button>
        </div>
      )}

      {/* Report List / Honest Empty State */}
      {loading ? (
        <p className="text-sm text-[#182521]/70">{t('common.loading')}</p>
      ) : reports.length === 0 ? (
        <EmptyState
          icon={MapPin}
          title={t('map.emptyTitle')}
          description={t('map.emptyDesc')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reports.map((rep) => (
            <div
              key={rep.id}
              onClick={() => setSelectedReport(rep)}
              className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 space-y-2 hover:border-[#27865B] cursor-pointer transition-colors"
            >
              <div className="flex items-center justify-between gap-2">
                <span
                  className="inline-flex items-center gap-1.5 text-xs font-bold"
                  style={{ color: TYPE_COLORS[rep.reportType] || '#123D2B' }}
                >
                  <span
                    className="w-2.5 h-2.5 rounded-full"
                    style={{ backgroundColor: TYPE_COLORS[rep.reportType] || '#123D2B' }}
                  />
                  {t(`map.types.${rep.reportType}`)}
                </span>
                <span className="text-[11px] rounded-full bg-[#F7F8F2] px-2.5 py-0.5 font-medium text-[#123D2B]">
                  {t(`crops.${rep.crop}`, { defaultValue: rep.crop })}
                </span>
              </div>
              <p className="text-sm font-semibold text-[#123D2B]">{rep.suspectedCondition}</p>
              <p className="text-xs text-[#182521]/70">
                {rep.publicLocation?.locationName} ({rep.publicLocation?.precisionLevel}) •{' '}
                {formatDateTime(rep.reportedAt, currentLanguage)}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

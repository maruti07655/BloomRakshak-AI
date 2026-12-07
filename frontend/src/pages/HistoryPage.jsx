import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { History, Search, Trash2, GitCompare, Eye } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, resolveMediaUrl, extractApiError } from '../services/api.js';
import { formatDateTime } from '../utilities/formatters.js';
import { EmptyState } from '../components/common/SkeletonLoader.jsx';

export function HistoryPage() {
  const { t } = useTranslation();
  const { isDemoMode, demoData, setDemoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const { showToast } = useToast();

  const [scans, setScans] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 300);
  const [cropFilter, setCropFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [compareIds, setCompareIds] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadScans = useCallback(async () => {
    setLoading(true);
    if (isDemoMode && demoData?.scans) {
      const filtered = demoData.scans.filter((s) => {
        if (cropFilter !== 'all' && s.crop !== cropFilter) return false;
        if (statusFilter !== 'all' && s.screeningStatus !== statusFilter) return false;
        if (debouncedSearch) {
          const q = debouncedSearch.toLowerCase();
          return (
            s.scanId.toLowerCase().includes(q) ||
            s.suspectedCondition.toLowerCase().includes(q) ||
            (s.cropVariety || '').toLowerCase().includes(q)
          );
        }
        return true;
      });
      setScans(filtered);
      setLoading(false);
      return;
    }

    try {
      const resp = await api.get('/scans', {
        params: {
          q: debouncedSearch || undefined,
          crop: cropFilter,
          status: statusFilter,
        },
      });
      setScans(resp.data.data?.scans || []);
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, demoData, debouncedSearch, cropFilter, statusFilter, showToast]);

  useEffect(() => {
    loadScans();
  }, [loadScans]);

  const toggleCompare = (scanId) => {
    setCompareIds((prev) => {
      if (prev.includes(scanId)) return prev.filter((id) => id !== scanId);
      if (prev.length >= 2) return [prev[1], scanId];
      return [...prev, scanId];
    });
  };

  const handleDelete = async (scanId) => {
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        scans: (prev?.scans || []).filter((s) => s.scanId !== scanId),
      }));
      showToast(t('messages.SCAN_DELETED'), 'success');
      return;
    }
    try {
      await api.delete(`/scans/${scanId}`);
      showToast(t('messages.SCAN_DELETED'), 'success');
      loadScans();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const comparedScans = scans.filter((s) => compareIds.includes(s.scanId));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('history.title')}</h1>
        <p className="text-sm text-[#182521]/75 mt-1">{t('history.subtitle')}</p>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 grid grid-cols-1 sm:grid-cols-4 gap-3">
        <div className="relative sm:col-span-2">
          <Search className="w-4 h-4 text-[#182521]/45 absolute left-3 top-3" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={t('history.searchPlaceholder')}
            className="w-full rounded-xl border border-[#123D2B]/20 pl-9 pr-3 py-2 text-sm"
          />
        </div>
        <select
          value={cropFilter}
          onChange={(e) => setCropFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
        >
          <option value="all">{t('map.filterCrop')}: {t('common.all')}</option>
          {['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other'].map((c) => (
            <option key={c} value={c}>{t(`crops.${c}`)}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
        >
          <option value="all">{t('common.all')}</option>
          {['healthy_looking', 'suspected_issue', 'uncertain', 'retake_needed'].map((st) => (
            <option key={st} value={st}>{t(`scanner.statuses.${st}`)}</option>
          ))}
        </select>
      </div>

      <p className="text-xs text-[#182521]/70 flex items-center gap-1.5">
        <GitCompare className="w-4 h-4 text-[#27865B]" />
        {t('history.selectToCompare')}
      </p>

      {/* Side-by-side comparison */}
      {comparedScans.length === 2 && (
        <div className="rounded-3xl border border-[#27865B] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[#123D2B]">{t('history.compareBtn')}</h2>
            <button
              type="button"
              onClick={() => setCompareIds([])}
              className="text-xs font-semibold text-[#123D2B] underline"
            >
              {t('common.close')}
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {comparedScans.map((sc) => (
              <div key={sc.scanId} className="rounded-2xl bg-[#F7F8F2] p-4 space-y-2 text-xs">
                <p className="font-bold text-[#123D2B]">{sc.scanId}</p>
                <p className="text-sm font-semibold">{sc.suspectedCondition}</p>
                <p>{t('scanner.severityLabel')}: {t(`scanner.severities.${sc.estimatedVisibleSeverity}`)}</p>
                <p>{t('scanner.uncertaintyLabel')}: {t(`scanner.uncertainties.${sc.uncertaintyLevel}`)}</p>
                <p>{formatDateTime(sc.generatedAt, currentLanguage)}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-[#182521]/70">{t('common.loading')}</p>
      ) : scans.length === 0 ? (
        <EmptyState
          icon={History}
          title={t('history.emptyTitle')}
          description={t('history.emptyDesc')}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {scans.map((scan) => {
            const isSelected = compareIds.includes(scan.scanId);
            return (
              <div
                key={scan.scanId}
                className={`rounded-2xl border bg-white p-4 flex gap-4 items-start transition-colors ${
                  isSelected ? 'border-[#27865B] ring-2 ring-[#27865B]/15' : 'border-[#123D2B]/12'
                }`}
              >
                {scan.image?.url ? (
                  <img
                    src={resolveMediaUrl(scan.image.url)}
                    alt={scan.crop}
                    className="w-20 h-20 rounded-xl object-cover shrink-0 bg-[#F7F8F2]"
                  />
                ) : (
                  <div className="w-20 h-20 rounded-xl bg-[#F7F8F2] flex items-center justify-center shrink-0">
                    <History className="w-6 h-6 text-[#27865B]" />
                  </div>
                )}
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[11px] font-bold text-[#27865B]">{scan.scanId}</span>
                    <span className="rounded-full bg-[#F7F8F2] px-2 py-0.5 text-[11px] font-semibold text-[#123D2B]">
                      {t(`scanner.statuses.${scan.screeningStatus}`)}
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold text-[#123D2B] line-clamp-2">
                    {scan.suspectedCondition}
                  </h3>
                  <p className="text-xs text-[#182521]/70">
                    {t(`crops.${scan.crop}`)} • {formatDateTime(scan.generatedAt, currentLanguage)}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 pt-1">
                    <Link
                      to={`/history/${scan.scanId}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-[#123D2B] text-white px-2.5 py-1 text-xs font-semibold"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      {t('common.viewDetails')}
                    </Link>
                    <button
                      type="button"
                      onClick={() => toggleCompare(scan.scanId)}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold cursor-pointer ${
                        isSelected ? 'border-[#27865B] bg-[#27865B]/10 text-[#123D2B]' : 'border-[#123D2B]/20 text-[#123D2B]'
                      }`}
                    >
                      <GitCompare className="w-3.5 h-3.5" />
                      {t('history.compareBtn')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(scan.scanId)}
                      aria-label={t('common.delete')}
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg ml-auto cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

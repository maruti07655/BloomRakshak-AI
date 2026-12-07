import React, { useEffect, useState, useCallback } from 'react';
import { ShieldCheck, CheckCircle2, Clock } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, resolveMediaUrl, extractApiError } from '../services/api.js';
import { formatDateTime } from '../utilities/formatters.js';
import { EmptyState } from '../components/common/SkeletonLoader.jsx';

export function ExpertReviewPage() {
  const { t } = useTranslation();
  const { user, isDemoMode, demoData, setDemoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const { showToast } = useToast();

  const isReviewer = user?.role === 'reviewer' || user?.role === 'admin';
  const [tab, setTab] = useState(isReviewer ? 'queue' : 'my');
  const [myReviews, setMyReviews] = useState([]);
  const [queue, setQueue] = useState([]);
  const [scans, setScans] = useState([]);
  const [selectedScanId, setSelectedScanId] = useState('');
  const [farmerNote, setFarmerNote] = useState('');
  const [decisionMap, setDecisionMap] = useState({});

  const loadReviews = useCallback(async () => {
    if (isDemoMode && demoData?.scans) {
      const demoRevs = demoData.scans
        .filter((s) => s.expertVerificationStatus && s.expertVerificationStatus !== 'none')
        .map((s) => ({
          _id: `rev-${s.scanId}`,
          scan: s,
          status: s.expertVerificationStatus,
          farmerNote: s.farmerObservations,
          reviewerObservations:
            s.expertVerificationStatus === 'confirmed'
              ? 'Demo reference verified against Wikimedia Botrytis specimen.'
              : '',
          updatedAt: s.generatedAt,
          isDemo: true,
        }));
      setMyReviews(demoRevs);
      setScans(demoData.scans.filter((s) => s.expertVerificationStatus === 'none'));
      return;
    }

    try {
      const [myResp, scansResp] = await Promise.all([
        api.get('/reviews/my'),
        api.get('/scans', { params: { limit: 25 } }),
      ]);
      setMyReviews(myResp.data.data?.reviews || []);
      setScans((scansResp.data.data?.scans || []).filter((s) => s.expertVerificationStatus === 'none'));

      if (isReviewer) {
        const qResp = await api.get('/reviews/queue');
        setQueue(qResp.data.data?.reviews || []);
      }
    } catch {
      // ignore if DB unavailable
    }
  }, [isDemoMode, demoData, isReviewer]);

  useEffect(() => {
    loadReviews();
  }, [loadReviews]);

  const handleSubmitRequest = async (e) => {
    e.preventDefault();
    if (!selectedScanId) return;
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        scans: (prev?.scans || []).map((s) =>
          s.scanId === selectedScanId ? { ...s, expertVerificationStatus: 'pending' } : s
        ),
      }));
      setSelectedScanId('');
      setFarmerNote('');
      showToast(t('messages.REVIEW_SUBMITTED'), 'success');
      return;
    }

    try {
      await api.post('/reviews', { scanId: selectedScanId, farmerNote });
      showToast(t('messages.REVIEW_SUBMITTED'), 'success');
      setSelectedScanId('');
      setFarmerNote('');
      loadReviews();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const handleReviewerSave = async (reviewId) => {
    const draft = decisionMap[reviewId];
    if (!draft?.reviewerObservations) return;
    try {
      await api.patch(`/reviews/${reviewId}`, {
        status: draft.status || 'confirmed',
        reviewerObservations: draft.reviewerObservations,
        revisedCondition: draft.revisedCondition || '',
      });
      showToast(t('messages.REVIEW_UPDATED'), 'success');
      loadReviews();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('expert.title')}</h1>
        <p className="text-sm text-[#182521]/75 mt-1">{t('expert.subtitle')}</p>
      </div>

      {isReviewer && (
        <div className="flex gap-2 border-b border-[#123D2B]/10 pb-2">
          <button
            type="button"
            onClick={() => setTab('queue')}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'queue' ? 'bg-[#123D2B] text-white' : 'text-[#123D2B]'
            }`}
          >
            {t('expert.reviewerTab')}
          </button>
          <button
            type="button"
            onClick={() => setTab('my')}
            className={`rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer ${
              tab === 'my' ? 'bg-[#123D2B] text-white' : 'text-[#123D2B]'
            }`}
          >
            {t('expert.farmerTab')}
          </button>
        </div>
      )}

      {tab === 'my' && (
        <div className="space-y-6">
          <form
            onSubmit={handleSubmitRequest}
            className="rounded-3xl border border-[#123D2B]/12 bg-white p-5 space-y-4 shadow-xs"
          >
            <h2 className="text-base font-semibold text-[#123D2B]">{t('expert.submitTitle')}</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <select
                value={selectedScanId}
                onChange={(e) => setSelectedScanId(e.target.value)}
                required
                className="rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm bg-white"
              >
                <option value="">{t('scanner.scanId')}...</option>
                {scans.map((s) => (
                  <option key={s.scanId} value={s.scanId}>
                    {s.scanId} — {t(`crops.${s.crop}`)} ({t(`scanner.statuses.${s.screeningStatus}`)})
                  </option>
                ))}
              </select>
              <input
                type="text"
                value={farmerNote}
                onChange={(e) => setFarmerNote(e.target.value)}
                placeholder={t('expert.notePlaceholder')}
                className="rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={!selectedScanId}
              className="rounded-xl bg-[#123D2B] text-white px-5 py-2.5 text-sm font-semibold disabled:opacity-50 cursor-pointer"
            >
              {t('common.submit')}
            </button>
          </form>

          {myReviews.length === 0 ? (
            <EmptyState icon={ShieldCheck} title={t('expert.noPending')} />
          ) : (
            <div className="space-y-3">
              {myReviews.map((rev) => (
                <div key={rev._id} className="rounded-2xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <span className="text-xs font-bold text-[#27865B]">{rev.scan?.scanId}</span>
                      <h3 className="text-base font-semibold text-[#123D2B]">
                        {rev.scan?.suspectedCondition}
                      </h3>
                    </div>
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F7F8F2] border border-[#123D2B]/15 px-3 py-1 text-xs font-semibold text-[#123D2B]">
                      {rev.status === 'confirmed' ? (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                      ) : (
                        <Clock className="w-3.5 h-3.5 text-amber-700" />
                      )}
                      {t(`expert.statusLabels.${rev.status}`)}
                    </span>
                  </div>
                  <p className="text-xs text-[#182521]/70">
                    {t('expert.aiVsHuman')}: {formatDateTime(rev.updatedAt, currentLanguage)}
                  </p>
                  {rev.reviewerObservations && (
                    <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-3 text-xs sm:text-sm text-emerald-950">
                      <strong>{t('expert.observationsLabel')}:</strong> {rev.reviewerObservations}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {tab === 'queue' && isReviewer && (
        <div className="space-y-4">
          {queue.length === 0 ? (
            <EmptyState icon={ShieldCheck} title={t('expert.noPending')} />
          ) : (
            queue.map((item) => {
              const draft = decisionMap[item._id] || {
                status: item.status === 'pending' ? 'confirmed' : item.status,
                reviewerObservations: item.reviewerObservations || '',
                revisedCondition: item.revisedCondition || '',
              };
              return (
                <div key={item._id} className="rounded-2xl border border-[#123D2B]/15 bg-white p-5 space-y-4">
                  <div className="flex flex-wrap gap-4 items-start">
                    {item.scan?.image?.url && (
                      <img
                        src={resolveMediaUrl(item.scan.image.url)}
                        alt={item.scan?.crop}
                        className="w-24 h-24 rounded-xl object-cover"
                      />
                    )}
                    <div className="flex-1 min-w-0 space-y-1">
                      <p className="text-xs font-bold text-[#27865B]">
                        {item.scan?.scanId} • {item.farmer?.fullName} ({item.farmer?.villageOrDistrict})
                      </p>
                      <h3 className="text-base font-semibold text-[#123D2B]">
                        {item.scan?.suspectedCondition}
                      </h3>
                      <p className="text-xs text-[#182521]/75">{item.farmerNote}</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <select
                      value={draft.status}
                      onChange={(e) =>
                        setDecisionMap((p) => ({ ...p, [item._id]: { ...draft, status: e.target.value } }))
                      }
                      className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
                    >
                      {['under_review', 'confirmed', 'revised', 'rejected', 'needs_info'].map((st) => (
                        <option key={st} value={st}>{t(`expert.statusLabels.${st}`)}</option>
                      ))}
                    </select>
                    <input
                      type="text"
                      placeholder={t('expert.revisedConditionLabel')}
                      value={draft.revisedCondition}
                      onChange={(e) =>
                        setDecisionMap((p) => ({
                          ...p,
                          [item._id]: { ...draft, revisedCondition: e.target.value },
                        }))
                      }
                      className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
                    />
                  </div>
                  <textarea
                    rows={2}
                    placeholder={t('expert.observationsLabel')}
                    value={draft.reviewerObservations}
                    onChange={(e) =>
                      setDecisionMap((p) => ({
                        ...p,
                        [item._id]: { ...draft, reviewerObservations: e.target.value },
                      }))
                    }
                    className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => handleReviewerSave(item._id)}
                    className="rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    {t('expert.saveDecision')}
                  </button>
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

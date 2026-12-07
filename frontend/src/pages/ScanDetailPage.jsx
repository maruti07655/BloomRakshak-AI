import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, extractApiError } from '../services/api.js';
import { ScanReportView } from '../components/scanner/ScanReportView.jsx';
import { SkeletonCard } from '../components/common/SkeletonLoader.jsx';

export function ScanDetailPage() {
  const { scanId } = useParams();
  const { t } = useTranslation();
  const { isDemoMode, demoData, setDemoData } = useAuth();
  const { showToast } = useToast();
  const [scan, setScan] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      if (isDemoMode && demoData?.scans) {
        const found = demoData.scans.find((s) => s.scanId === scanId) || null;
        if (active) {
          setScan(found);
          setLoading(false);
        }
        return;
      }
      try {
        const resp = await api.get(`/scans/${scanId}`);
        if (active) setScan(resp.data.data?.scan || null);
      } catch (err) {
        if (active) showToast(extractApiError(err).message, 'error');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [scanId, isDemoMode, demoData, showToast]);

  const handleSubmitExpertReview = async (id, note) => {
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        scans: (prev?.scans || []).map((s) =>
          s.scanId === id ? { ...s, expertVerificationStatus: 'pending' } : s
        ),
      }));
      setScan((prev) => (prev ? { ...prev, expertVerificationStatus: 'pending' } : prev));
      showToast(t('messages.REVIEW_SUBMITTED'), 'success');
      return;
    }
    try {
      await api.post('/reviews', { scanId: id, farmerNote: note });
      setScan((prev) => (prev ? { ...prev, expertVerificationStatus: 'pending' } : prev));
      showToast(t('messages.REVIEW_SUBMITTED'), 'success');
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  return (
    <div className="space-y-4">
      <Link
        to="/history"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123D2B] hover:underline no-print"
      >
        <ArrowLeft className="w-4 h-4" />
        {t('common.back')}
      </Link>

      {loading ? (
        <SkeletonCard lines={6} />
      ) : scan ? (
        <ScanReportView
          scan={scan}
          onScanUpdated={setScan}
          onSubmitExpertReview={handleSubmitExpertReview}
        />
      ) : (
        <p className="text-sm text-[#182521]/75">{t('messages.SCAN_NOT_FOUND')}</p>
      )}
    </div>
  );
}

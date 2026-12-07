import React, { useRef, useState } from 'react';
import {
  Download,
  ShieldCheck,
  AlertTriangle,
  CheckCircle2,
  HelpCircle,
  Clock,
  Cpu,
  Languages,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../hooks/useLanguage.js';
import { useAuth } from '../../contexts/AuthContext.jsx';
import { useToast } from '../../contexts/ToastContext.jsx';
import { api, resolveMediaUrl, extractApiError } from '../../services/api.js';
import { formatDateTime } from '../../utilities/formatters.js';

export function ScanReportView({ scan, onScanUpdated, onSubmitExpertReview }) {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();
  const { isDemoMode } = useAuth();
  const { showToast } = useToast();
  const reportRef = useRef(null);
  const [downloading, setDownloading] = useState(false);
  const [translating, setTranslating] = useState(false);
  const [expertNote, setExpertNote] = useState('');
  const [showExpertBox, setShowExpertBox] = useState(false);
  const [submittingExpert, setSubmittingExpert] = useState(false);

  if (!scan) return null;

  // Use translated narrative if cached for currentLanguage; keep scientific findings untouched
  const activeNarrative =
    scan.language === currentLanguage
      ? scan
      : scan.translations?.[currentLanguage]
        ? { ...scan, ...scan.translations[currentLanguage] }
        : scan;

  const needsBackendTranslation =
    !isDemoMode &&
    !scan.isDemo &&
    scan.language !== currentLanguage &&
    !scan.translations?.[currentLanguage];

  const handleTranslateNarrative = async () => {
    setTranslating(true);
    try {
      const resp = await api.post(`/scans/${scan.scanId}/translate`, {
        targetLanguage: currentLanguage,
      });
      if (onScanUpdated && resp.data.data?.scan) {
        onScanUpdated(resp.data.data.scan);
      }
      showToast(t('messages.SCAN_TRANSLATED'), 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    } finally {
      setTranslating(false);
    }
  };

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const { exportReportElementToPdf } = await import('../../services/pdfService.js');
      await exportReportElementToPdf(reportRef.current, `${scan.scanId || 'bloomrakshak-report'}.pdf`);
    } catch {
      window.print();
    } finally {
      setDownloading(false);
    }
  };

  const handleExpertSubmit = async (e) => {
    e.preventDefault();
    if (!onSubmitExpertReview) return;
    setSubmittingExpert(true);
    try {
      await onSubmitExpertReview(scan.scanId, expertNote);
      setShowExpertBox(false);
      setExpertNote('');
    } finally {
      setSubmittingExpert(false);
    }
  };

  const statusTone =
    scan.screeningStatus === 'healthy_looking'
      ? 'border-emerald-300 bg-emerald-50 text-emerald-950'
      : scan.screeningStatus === 'suspected_issue'
        ? 'border-amber-300 bg-amber-50 text-amber-950'
        : 'border-stone-300 bg-stone-100 text-stone-900';

  const StatusIcon =
    scan.screeningStatus === 'healthy_looking'
      ? CheckCircle2
      : scan.screeningStatus === 'suspected_issue'
        ? AlertTriangle
        : HelpCircle;

  return (
    <div className="space-y-4">
      {/* Action Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-2">
          {needsBackendTranslation && (
            <button
              type="button"
              onClick={handleTranslateNarrative}
              disabled={translating}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#27865B] bg-white px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
            >
              <Languages className="w-4 h-4 text-[#27865B]" />
              {translating
                ? t('scanner.translatingReport', { lang: t(`languages.${currentLanguage}`) })
                : `${t('common.refresh')} (${t(`languages.${currentLanguage}`)})`}
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSubmitExpertReview && scan.expertVerificationStatus === 'none' && (
            <button
              type="button"
              onClick={() => setShowExpertBox((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/25 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4 text-[#27865B]" />
              {t('scanner.submitExpert')}
            </button>
          )}
          <button
            type="button"
            onClick={handleDownloadPdf}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs sm:text-sm font-semibold hover:bg-[#1a523b] cursor-pointer"
          >
            <Download className="w-4 h-4 text-[#D9AE65]" />
            {downloading ? t('common.loading') : t('scanner.downloadPdf')}
          </button>
        </div>
      </div>

      {showExpertBox && (
        <form
          onSubmit={handleExpertSubmit}
          className="rounded-2xl border border-[#27865B]/30 bg-white p-4 space-y-3 no-print"
        >
          <label htmlFor="expert-req-note" className="block text-sm font-semibold text-[#123D2B]">
            {t('expert.noteLabel')}
          </label>
          <textarea
            id="expert-req-note"
            rows={2}
            value={expertNote}
            onChange={(e) => setExpertNote(e.target.value)}
            placeholder={t('expert.notePlaceholder')}
            className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
          />
          <div className="flex gap-2 justify-end">
            <button
              type="button"
              onClick={() => setShowExpertBox(false)}
              className="rounded-xl px-3 py-1.5 text-xs font-semibold text-[#182521]/70"
            >
              {t('common.cancel')}
            </button>
            <button
              type="submit"
              disabled={submittingExpert}
              className="rounded-xl bg-[#123D2B] text-white px-4 py-1.5 text-xs font-semibold"
            >
              {submittingExpert ? t('common.saving') : t('common.submit')}
            </button>
          </div>
        </form>
      )}

      {/* Printable & PDF Report Surface */}
      <div
        ref={reportRef}
        className="rounded-3xl border border-[#123D2B]/15 bg-white p-5 sm:p-8 shadow-sm space-y-6"
      >
        {/* Header Banner */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#123D2B]/10">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#27865B]">
              {t('brand.name')} — {t('scanner.reportTitle')}
            </p>
            <h2 className="text-xl sm:text-2xl font-semibold text-[#123D2B] mt-1">
              {activeNarrative.suspectedCondition}
            </h2>
            {scan.scientificNameIfKnown && (
              <p className="text-sm italic text-[#182521]/70">{scan.scientificNameIfKnown}</p>
            )}
          </div>
          <div className={`inline-flex items-center gap-2 rounded-2xl border px-4 py-2.5 text-sm font-semibold ${statusTone}`}>
            <StatusIcon className="w-5 h-5 shrink-0" />
            <span>{t(`scanner.statuses.${scan.screeningStatus}`)}</span>
          </div>
        </div>

        {/* Image + Core Badges */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          <div className="md:col-span-5 space-y-2">
            {scan.image?.url && (
              <img
                src={resolveMediaUrl(scan.image.url)}
                alt={activeNarrative.suspectedCondition}
                crossOrigin="anonymous"
                className="w-full h-64 object-cover rounded-2xl border border-[#123D2B]/15 bg-[#F7F8F2]"
              />
            )}
            <div className="flex flex-wrap gap-1.5 text-[11px] text-[#182521]/75">
              <span className="rounded-md bg-[#F7F8F2] px-2 py-1 border border-[#123D2B]/10">
                {t('scanner.scanId')}: <strong>{scan.scanId}</strong>
              </span>
              <span className="rounded-md bg-[#F7F8F2] px-2 py-1 border border-[#123D2B]/10">
                {t(`crops.${scan.crop}`, { defaultValue: scan.crop })}
              </span>
              <span className="rounded-md bg-[#F7F8F2] px-2 py-1 border border-[#123D2B]/10">
                {scan.coverageTier === 'pilot_validated'
                  ? t('common.pilotValidated')
                  : t('common.exploratoryCrop')}
              </span>
            </div>
          </div>

          <div className="md:col-span-7 space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-[#F7F8F2] p-3 border border-[#123D2B]/10">
                <p className="text-[11px] text-[#182521]/65">{t('map.filterCategory')}</p>
                <p className="text-sm font-semibold text-[#123D2B] mt-0.5">
                  {t(`scanner.categories.${scan.causalCategory}`, { defaultValue: scan.causalCategory })}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8F2] p-3 border border-[#123D2B]/10">
                <p className="text-[11px] text-[#182521]/65">{t('scanner.severityLabel')}</p>
                <p className="text-sm font-semibold text-[#123D2B] mt-0.5">
                  {t(`scanner.severities.${scan.estimatedVisibleSeverity}`)}
                </p>
              </div>
              <div className="rounded-xl bg-[#F7F8F2] p-3 border border-[#123D2B]/10 col-span-2 sm:col-span-1">
                <p className="text-[11px] text-[#182521]/65">{t('scanner.uncertaintyLabel')}</p>
                <p className="text-sm font-semibold text-[#123D2B] mt-0.5">
                  {t(`scanner.uncertainties.${scan.uncertaintyLevel}`)}
                </p>
              </div>
            </div>

            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#123D2B]">
                {t('scanner.observedSymptoms')}
              </h3>
              <ul className="list-disc pl-5 text-sm text-[#182521]/85 space-y-1">
                {(activeNarrative.observedSymptoms || []).map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#123D2B]">
                  {t('scanner.possibleCauses')}
                </h3>
                <ul className="list-disc pl-5 text-sm text-[#182521]/85 space-y-1">
                  {(activeNarrative.possibleCauses || []).map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
              <div className="space-y-1.5">
                <h3 className="text-sm font-semibold text-[#123D2B]">
                  {t('scanner.alternativeExplanations')}
                </h3>
                <ul className="list-disc pl-5 text-sm text-[#182521]/85 space-y-1">
                  {(activeNarrative.alternativeExplanations || []).map((item, i) => (
                    <li key={i}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </div>

        {/* Weather Context & Guidance */}
        <div className="rounded-2xl border border-[#27865B]/20 bg-[#F7F8F2] p-4 space-y-1">
          <h3 className="text-sm font-semibold text-[#123D2B]">{t('scanner.weatherContext')}</h3>
          <p className="text-sm text-[#182521]/85">{activeNarrative.weatherRiskContext}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="rounded-2xl border border-[#123D2B]/12 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-[#123D2B]">{t('scanner.immediateActions')}</h3>
            <ul className="list-disc pl-5 text-sm text-[#182521]/85 space-y-1.5">
              {(activeNarrative.immediateSafeActions || []).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-[#123D2B]/12 p-4 space-y-2">
            <h3 className="text-sm font-semibold text-[#123D2B]">{t('scanner.preventiveGuidance')}</h3>
            <ul className="list-disc pl-5 text-sm text-[#182521]/85 space-y-1.5">
              {(activeNarrative.preventiveGuidance || []).map((item, i) => (
                <li key={i}>{item}</li>
              ))}
            </ul>
          </div>
        </div>

        {(activeNarrative.followUpQuestions || []).length > 0 && (
          <div className="space-y-1.5">
            <h3 className="text-sm font-semibold text-[#123D2B]">{t('scanner.followUpQuestions')}</h3>
            <ul className="list-disc pl-5 text-sm text-[#182521]/80 space-y-1">
              {activeNarrative.followUpQuestions.map((q, i) => (
                <li key={i}>{q}</li>
              ))}
            </ul>
          </div>
        )}

        {/* Expert Recommendation & Limitations */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-[#123D2B]/10">
          <div className="rounded-2xl bg-[#123D2B]/5 p-4 space-y-1">
            <p className="text-xs font-bold uppercase text-[#123D2B]">{t('scanner.expertVerdict')}</p>
            <p className="text-sm text-[#182521]/85">
              {scan.expertVerificationRecommended
                ? t('scanner.expertRecommendedYes')
                : t('scanner.expertRecommendedNo')}
            </p>
            {scan.expertVerificationStatus && scan.expertVerificationStatus !== 'none' && (
              <p className="text-xs font-semibold text-[#27865B] pt-1">
                {t(`expert.statusLabels.${scan.expertVerificationStatus}`)}
              </p>
            )}
          </div>

          <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 space-y-1">
            <p className="text-xs font-bold uppercase text-amber-900">
              {t('scanner.limitationsTitle')}
            </p>
            <p className="text-xs sm:text-sm text-amber-950/90 leading-relaxed">
              {activeNarrative.analysisLimitations}
            </p>
          </div>
        </div>

        {/* Metadata footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#182521]/60 pt-2 border-t border-[#123D2B]/10">
          <span className="inline-flex items-center gap-1">
            <Clock className="w-3.5 h-3.5" />
            {formatDateTime(scan.generatedAt, currentLanguage)}
            {scan.elapsedMs ? ` (${(scan.elapsedMs / 1000).toFixed(1)}s)` : ''}
          </span>
          <span className="inline-flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5" />
            {scan.modelIdentifier} • {t(`scanner.qualities.${scan.imageQuality}`)}
          </span>
        </div>
      </div>
    </div>
  );
}

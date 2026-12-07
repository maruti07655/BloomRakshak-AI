import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  Upload,
  X,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  MapPin,
  Loader2,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useToast } from '../contexts/ToastContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useGeolocation } from '../hooks/useGeolocation.js';
import { api, extractApiError } from '../services/api.js';
import { analyzeAndCompressFlowerImage } from '../utilities/imageCompression.js';
import { ScanReportView } from '../components/scanner/ScanReportView.jsx';

const SAMPLE_CASES = [
  {
    id: 'demo-scan-1',
    crop: 'tomato',
    url: '/demo-samples/hero-tomato-blossom.jpg',
    labelKey: 'crops.tomato',
    attribution: 'Wikimedia Commons: Solanum_lycopersicum_flower.jpg (Serena from Europe, CC BY-SA 2.0)',
  },
  {
    id: 'demo-scan-2',
    crop: 'strawberry',
    url: '/demo-samples/strawberry-botrytis.jpg',
    labelKey: 'crops.strawberry',
    attribution: 'Wikimedia Commons: Aardbei_Lambada_vruchtrot_Botrytis_cinerea.jpg (Rasbak, CC BY-SA 3.0)',
  },
  {
    id: 'demo-scan-3',
    crop: 'tomato',
    url: '/demo-samples/tomato-botrytis.jpg',
    labelKey: 'crops.tomato',
    attribution: 'Wikimedia Commons: TomateFruchtGrauschimmelBotrytiscinereaGeisterflecken.jpg (Goldlocki, CC BY-SA 3.0)',
  },
];

const CROPS = ['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other'];
const STAGES = ['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'];

export function ScannerPage() {
  const { t } = useTranslation();
  const { user, isDemoMode, demoData, setDemoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const { showToast } = useToast();
  const { requestLocation } = useGeolocation();

  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);
  const abortRef = useRef(null);

  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [qualityChecking, setQualityChecking] = useState(false);
  const [qualityReport, setQualityReport] = useState(null);
  const [selectedSampleMeta, setSelectedSampleMeta] = useState(null);

  const [crop, setCrop] = useState('tomato');
  const [cropVariety, setCropVariety] = useState('');
  const [floweringStage, setFloweringStage] = useState('early_bloom');
  const [symptomDuration, setSymptomDuration] = useState('');
  const [farmerObservations, setFarmerObservations] = useState('');
  const [locationName, setLocationName] = useState(user?.villageOrDistrict || '');
  const [coords, setCoords] = useState(null);
  const [shareToRegionalMap, setShareToRegionalMap] = useState(false);

  const [processingStage, setProcessingStage] = useState('');
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [analyzing, setAnalyzing] = useState(false);
  const [configError, setConfigError] = useState('');
  const [activeScan, setActiveScan] = useState(null);

  useEffect(() => {
    if (!analyzing) return undefined;
    const interval = setInterval(() => {
      setElapsedSeconds((s) => s + 1);
    }, 1000);
    return () => clearInterval(interval);
  }, [analyzing]);

  const handleSelectedFile = async (rawFile) => {
    if (!rawFile) return;
    setConfigError('');
    setSelectedSampleMeta(null);

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(rawFile.type) || rawFile.size > 8 * 1024 * 1024) {
      showToast(t('messages.INVALID_IMAGE_FILE'), 'error');
      return;
    }

    setQualityChecking(true);
    try {
      const { file, qualityReport: qRep } = await analyzeAndCompressFlowerImage(rawFile);
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
      setSelectedFile(file);
      setPreviewUrl(URL.createObjectURL(file));
      setQualityReport(qRep);
    } catch {
      showToast(t('messages.INVALID_IMAGE_FILE'), 'error');
    } finally {
      setQualityChecking(false);
    }
  };

  const handleLoadSample = async (sample) => {
    setConfigError('');
    setCrop(sample.crop);
    setSelectedSampleMeta(sample);
    setPreviewUrl(sample.url);
    setQualityReport({ status: 'pass', warnings: [] });

    if (isDemoMode) {
      const match = (demoData?.scans || []).find((s) => s._id === sample.id);
      if (match) {
        setActiveScan(match);
      }
      return;
    }

    try {
      const resp = await fetch(sample.url);
      const blob = await resp.blob();
      const file = new File([blob], `${sample.id}.jpg`, { type: 'image/jpeg' });
      setSelectedFile(file);
    } catch {
      showToast(t('messages.INVALID_IMAGE_FILE'), 'error');
    }
  };

  const handleClearImage = () => {
    if (previewUrl && previewUrl.startsWith('blob:')) {
      URL.revokeObjectURL(previewUrl);
    }
    setSelectedFile(null);
    setPreviewUrl('');
    setQualityReport(null);
    setSelectedSampleMeta(null);
  };

  const handleCancelRequest = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    setAnalyzing(false);
    setProcessingStage('');
  };

  const handleAnalyze = async (e) => {
    e.preventDefault();
    if (analyzing) return;

    if (isDemoMode) {
      const matched =
        (demoData?.scans || []).find((s) => s._id === selectedSampleMeta?.id) ||
        (demoData?.scans || []).find((s) => s.crop === crop) ||
        demoData?.scans?.[0];
      if (matched) {
        setActiveScan(matched);
        showToast(t('common.demoNotice'), 'info');
      }
      return;
    }

    if (!selectedFile) {
      showToast(t('messages.INVALID_IMAGE_FILE'), 'warning');
      return;
    }

    setAnalyzing(true);
    setElapsedSeconds(0);
    setConfigError('');
    setProcessingStage('preparing');

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const formData = new FormData();
      formData.append('image', selectedFile);
      formData.append('crop', crop);
      formData.append('cropVariety', cropVariety);
      formData.append('floweringStage', floweringStage);
      formData.append('symptomDuration', symptomDuration);
      formData.append('farmerObservations', farmerObservations);
      formData.append('locationName', locationName);
      formData.append('language', currentLanguage);
      formData.append('shareToRegionalMap', String(shareToRegionalMap));
      if (coords) {
        formData.append('lat', String(coords.lat));
        formData.append('lng', String(coords.lng));
      }

      setProcessingStage('sending');
      const stageTimer = setTimeout(() => setProcessingStage('waiting'), 700);

      const resp = await api.post('/scans/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        timeout: 45000,
        signal: controller.signal,
      });

      clearTimeout(stageTimer);
      setProcessingStage('validating');
      setActiveScan(resp.data.data.scan);
      setProcessingStage('ready');
      showToast(t('messages.SCAN_COMPLETED'), 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      if (parsed.code === 'SERVICE_GEMINI_NOT_CONFIGURED' || parsed.code === 'SERVICE_DATABASE_UNAVAILABLE') {
        setConfigError(t(`messages.${parsed.code}`, { defaultValue: parsed.message }));
      } else if (parsed.code !== 'REQUEST_CANCELLED') {
        showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
      }
    } finally {
      setAnalyzing(false);
      abortRef.current = null;
    }
  };

  const handleSubmitExpertReview = async (scanId, note) => {
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        scans: (prev?.scans || []).map((s) =>
          s.scanId === scanId ? { ...s, expertVerificationStatus: 'pending' } : s
        ),
      }));
      setActiveScan((prev) => (prev ? { ...prev, expertVerificationStatus: 'pending' } : prev));
      showToast(t('messages.REVIEW_SUBMITTED'), 'success');
      return;
    }
    try {
      await api.post('/reviews', { scanId, farmerNote: note });
      setActiveScan((prev) => (prev ? { ...prev, expertVerificationStatus: 'pending' } : prev));
      showToast(t('messages.REVIEW_SUBMITTED'), 'success');
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('scanner.title')}</h1>
        <p className="text-sm text-[#182521]/75 mt-1">{t('scanner.subtitle')}</p>
      </div>

      {configError && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 flex items-start gap-3 text-sm text-amber-950">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div>
            <p className="font-semibold">{t('common.configurationRequired')}</p>
            <p className="mt-0.5">{configError}</p>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Upload & Preview Column */}
        <div className="lg:col-span-5 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleSelectedFile(e.dataTransfer.files?.[0]);
            }}
            className="rounded-3xl border-2 border-dashed border-[#123D2B]/25 bg-white p-5 text-center space-y-4"
          >
            {previewUrl ? (
              <div className="space-y-3">
                <div className="relative rounded-2xl overflow-hidden bg-[#F7F8F2]">
                  <img
                    src={previewUrl}
                    alt="Selected flower preview"
                    className="w-full h-64 object-cover"
                  />
                  {analyzing && (
                    <div className="absolute inset-0 bg-[#123D2B]/45 backdrop-blur-[1px] flex flex-col items-center justify-center text-white p-4">
                      <Loader2 className="w-8 h-8 animate-spin text-[#D9AE65]" />
                      <p className="text-sm font-semibold mt-2">
                        {t(`scanner.stages.${processingStage || 'waiting'}`)}
                      </p>
                      <p className="text-xs text-white/80 mt-1">
                        {t('scanner.elapsed', { seconds: elapsedSeconds })}
                      </p>
                    </div>
                  )}
                </div>

                {selectedSampleMeta && (
                  <p className="text-[11px] text-[#182521]/65 text-left">
                    {selectedSampleMeta.attribution}
                  </p>
                )}

                {qualityChecking ? (
                  <p className="text-xs text-[#27865B] font-medium">{t('scanner.qualityChecking')}</p>
                ) : qualityReport ? (
                  <div
                    className={`rounded-xl px-3 py-2 text-xs font-medium flex items-center gap-2 text-left ${
                      qualityReport.status === 'pass'
                        ? 'bg-emerald-50 text-emerald-900'
                        : 'bg-amber-50 text-amber-900'
                    }`}
                  >
                    {qualityReport.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {qualityReport.status === 'pass'
                        ? t('scanner.qualityPass')
                        : t('scanner.qualityWarn')}
                    </span>
                  </div>
                ) : null}

                <div className="flex gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={analyzing}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 px-3 py-1.5 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    {t('scanner.replaceBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={handleClearImage}
                    disabled={analyzing}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3 py-1.5 text-xs font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
                  >
                    <X className="w-3.5 h-3.5" />
                    {t('scanner.removeBtn')}
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-6 space-y-4">
                <div className="mx-auto w-14 h-14 rounded-2xl bg-[#27865B]/10 text-[#123D2B] flex items-center justify-center">
                  <Camera className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-semibold text-[#123D2B]">
                    {t('scanner.dropzoneTitle')}
                  </p>
                  <p className="text-xs text-[#182521]/70 max-w-xs mx-auto">
                    {t('scanner.dropzoneHint')}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2 justify-center">
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs font-semibold cursor-pointer"
                  >
                    <Camera className="w-4 h-4 text-[#D9AE65]" />
                    {t('scanner.cameraBtn')}
                  </button>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/25 px-4 py-2 text-xs font-semibold text-[#123D2B] cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    {t('scanner.galleryBtn')}
                  </button>
                </div>
              </div>
            )}

            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => handleSelectedFile(e.target.files?.[0])}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={(e) => handleSelectedFile(e.target.files?.[0])}
              className="hidden"
            />
          </div>

          {/* Sample Reference Picker */}
          <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 space-y-2.5">
            <p className="text-xs font-semibold text-[#123D2B] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#D9AE65]" />
              {t('scanner.sampleHeading')}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {SAMPLE_CASES.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => handleLoadSample(s)}
                  className="group text-left rounded-xl border border-[#123D2B]/15 overflow-hidden hover:border-[#27865B] cursor-pointer"
                >
                  <img src={s.url} alt={t(s.labelKey)} className="w-full h-16 object-cover" />
                  <p className="text-[11px] font-semibold text-[#123D2B] p-1.5 truncate">
                    {t(s.labelKey)}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Metadata Form Column */}
        <form
          onSubmit={handleAnalyze}
          className="lg:col-span-7 rounded-3xl border border-[#123D2B]/12 bg-white p-5 sm:p-6 space-y-4 shadow-xs"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="scan-crop" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('scanner.cropLabel')}
              </label>
              <select
                id="scan-crop"
                value={crop}
                onChange={(e) => setCrop(e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm bg-white"
              >
                {CROPS.map((c) => (
                  <option key={c} value={c}>
                    {t(`crops.${c}`)}{' '}
                    {c === 'tomato' || c === 'strawberry'
                      ? `(${t('common.pilotValidated')})`
                      : `(${t('common.exploratoryCrop')})`}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="scan-stage" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('scanner.stageLabel')}
              </label>
              <select
                id="scan-stage"
                value={floweringStage}
                onChange={(e) => setFloweringStage(e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm bg-white"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {t(`crops.stages.${st}`)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="scan-variety" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('scanner.varietyLabel')} ({t('common.optional')})
              </label>
              <input
                id="scan-variety"
                type="text"
                value={cropVariety}
                onChange={(e) => setCropVariety(e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm"
              />
            </div>

            <div>
              <label htmlFor="scan-duration" className="block text-sm font-medium text-[#123D2B] mb-1">
                {t('scanner.durationLabel')} ({t('common.optional')})
              </label>
              <input
                id="scan-duration"
                type="text"
                value={symptomDuration}
                onChange={(e) => setSymptomDuration(e.target.value)}
                placeholder={t('scanner.durationPlaceholder')}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm"
              />
            </div>
          </div>

          <div>
            <label htmlFor="scan-loc" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('scanner.locationLabel')} ({t('common.optional')})
            </label>
            <div className="flex gap-2">
              <input
                id="scan-loc"
                type="text"
                value={locationName}
                onChange={(e) => setLocationName(e.target.value)}
                className="flex-1 rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  const pos = await requestLocation();
                  if (pos) {
                    setCoords(pos);
                    showToast(`${pos.lat.toFixed(3)}, ${pos.lng.toFixed(3)}`, 'success');
                  } else {
                    showToast(t('weather.gpsDenied'), 'warning');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 px-3 py-2 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
              >
                <MapPin className="w-4 h-4 text-[#27865B]" />
                GPS
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="scan-obs" className="block text-sm font-medium text-[#123D2B] mb-1">
              {t('scanner.observationsLabel')} ({t('common.optional')})
            </label>
            <textarea
              id="scan-obs"
              rows={3}
              value={farmerObservations}
              onChange={(e) => setFarmerObservations(e.target.value)}
              placeholder={t('scanner.observationsPlaceholder')}
              className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2.5 text-sm"
            />
          </div>

          <label className="flex items-start gap-2.5 text-xs sm:text-sm text-[#182521]/80 cursor-pointer">
            <input
              type="checkbox"
              checked={shareToRegionalMap}
              onChange={(e) => setShareToRegionalMap(e.target.checked)}
              className="mt-0.5 rounded border-[#123D2B]/30"
            />
            <span>{t('scanner.shareMapLabel')}</span>
          </label>

          {analyzing && elapsedSeconds >= 10 && (
            <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3 py-2">
              {t('scanner.longWaitHint')}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <button
              type="submit"
              disabled={analyzing}
              className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 rounded-xl bg-[#123D2B] text-white px-6 py-3 text-sm font-semibold hover:bg-[#1a523b] disabled:opacity-60 cursor-pointer"
            >
              {analyzing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-[#D9AE65]" />}
              {analyzing
                ? t(`scanner.stages.${processingStage || 'waiting'}`)
                : t('scanner.analyzeBtn')}
            </button>

            {analyzing && (
              <button
                type="button"
                onClick={handleCancelRequest}
                className="rounded-xl border border-red-300 px-4 py-3 text-sm font-semibold text-red-700 hover:bg-red-50 cursor-pointer"
              >
                {t('scanner.cancelBtn')}
              </button>
            )}
          </div>
        </form>
      </div>

      {activeScan && (
        <ScanReportView
          scan={activeScan}
          onScanUpdated={setActiveScan}
          onSubmitExpertReview={handleSubmitExpertReview}
        />
      )}
    </div>
  );
}

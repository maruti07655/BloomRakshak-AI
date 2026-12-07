import React, { useState, useEffect, useCallback } from 'react';
import { Sprout, Plus, MapPin, Trash2, Archive, MessageSquarePlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { useToast } from '../contexts/ToastContext.jsx';
import { api, extractApiError } from '../services/api.js';
import { formatDate } from '../utilities/formatters.js';
import { EmptyState } from '../components/common/SkeletonLoader.jsx';
import tomatoImg from '../assets/images/tomato-healthy.jpg';
import strawberryImg from '../assets/images/strawberry-healthy.jpg';
import heroImg from '../assets/images/hero-tomato-blossom.jpg';

const CROP_IMAGES = {
  tomato: tomatoImg,
  strawberry: strawberryImg,
};

export function CropsPage() {
  const { t } = useTranslation();
  const { isDemoMode, demoData, setDemoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const { showToast } = useToast();

  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [tab, setTab] = useState('active');
  const [loading, setLoading] = useState(true);

  const [showFarmModal, setShowFarmModal] = useState(false);
  const [farmForm, setFarmForm] = useState({
    name: '',
    villageOrDistrict: '',
    state: '',
    areaAcres: 1,
    polyhouse: false,
    irrigationType: 'drip',
  });

  const [showCropModal, setShowCropModal] = useState(false);
  const [cropForm, setCropForm] = useState({
    farm: '',
    cropType: 'tomato',
    variety: '',
    floweringStage: 'early_bloom',
    cultivationAreaAcres: 0.5,
    plantingDate: '',
    initialObservation: '',
  });

  const [obsInputs, setObsInputs] = useState({});

  const loadData = useCallback(async () => {
    setLoading(true);
    if (isDemoMode && demoData) {
      setFarms(demoData.farms || []);
      setCrops((demoData.crops || []).filter((c) => (tab === 'archived' ? c.status === 'archived' : c.status !== 'archived')));
      setLoading(false);
      return;
    }

    try {
      const [farmsResp, cropsResp] = await Promise.all([
        api.get('/farms'),
        api.get('/crops', { params: { status: tab } }),
      ]);
      setFarms(farmsResp.data.data?.farms || []);
      setCrops(cropsResp.data.data?.crops || []);
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    } finally {
      setLoading(false);
    }
  }, [isDemoMode, demoData, tab, showToast, t]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleAddFarm = async (e) => {
    e.preventDefault();
    if (isDemoMode) {
      const newFarm = { ...farmForm, _id: `demo-farm-${Date.now()}`, isDemo: true };
      setDemoData((prev) => ({ ...prev, farms: [newFarm, ...(prev?.farms || [])] }));
      setShowFarmModal(false);
      showToast(t('messages.FARM_CREATED'), 'success');
      return;
    }
    try {
      await api.post('/farms', farmForm);
      showToast(t('messages.FARM_CREATED'), 'success');
      setShowFarmModal(false);
      setFarmForm({ name: '', villageOrDistrict: '', state: '', areaAcres: 1, polyhouse: false, irrigationType: 'drip' });
      loadData();
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    }
  };

  const handleDeleteFarm = async (farmId) => {
    if (isDemoMode) {
      setDemoData((prev) => ({ ...prev, farms: (prev?.farms || []).filter((f) => f._id !== farmId) }));
      showToast(t('messages.FARM_DELETED'), 'success');
      return;
    }
    try {
      await api.delete(`/farms/${farmId}`);
      showToast(t('messages.FARM_DELETED'), 'success');
      loadData();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const handleAddCrop = async (e) => {
    e.preventDefault();
    if (isDemoMode) {
      const newCrop = {
        _id: `demo-crop-${Date.now()}`,
        ...cropForm,
        coverageTier: ['tomato', 'strawberry'].includes(cropForm.cropType) ? 'pilot_validated' : 'exploratory',
        status: 'active',
        observations: cropForm.initialObservation
          ? [{ _id: `obs-${Date.now()}`, note: cropForm.initialObservation, observedAt: new Date().toISOString() }]
          : [],
        scanCount: 0,
        isDemo: true,
      };
      setDemoData((prev) => ({ ...prev, crops: [newCrop, ...(prev?.crops || [])] }));
      setShowCropModal(false);
      showToast(t('messages.CROP_CREATED'), 'success');
      return;
    }
    try {
      await api.post('/crops', {
        ...cropForm,
        farm: cropForm.farm || null,
        plantingDate: cropForm.plantingDate || null,
      });
      showToast(t('messages.CROP_CREATED'), 'success');
      setShowCropModal(false);
      setCropForm({
        farm: '',
        cropType: 'tomato',
        variety: '',
        floweringStage: 'early_bloom',
        cultivationAreaAcres: 0.5,
        plantingDate: '',
        initialObservation: '',
      });
      loadData();
    } catch (err) {
      const parsed = extractApiError(err);
      showToast(t(`messages.${parsed.code}`, { defaultValue: parsed.message }), 'error');
    }
  };

  const handleAddObservation = async (cropId) => {
    const note = (obsInputs[cropId] || '').trim();
    if (!note) return;
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        crops: (prev?.crops || []).map((c) =>
          c._id === cropId
            ? {
                ...c,
                observations: [
                  { _id: `obs-${Date.now()}`, note, observedAt: new Date().toISOString() },
                  ...(c.observations || []),
                ],
              }
            : c
        ),
      }));
      setObsInputs((prev) => ({ ...prev, [cropId]: '' }));
      showToast(t('messages.CROP_UPDATED'), 'success');
      return;
    }
    try {
      await api.post(`/crops/${cropId}/observations`, { note });
      setObsInputs((prev) => ({ ...prev, [cropId]: '' }));
      showToast(t('messages.CROP_UPDATED'), 'success');
      loadData();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  const handleArchiveCrop = async (cropId) => {
    if (isDemoMode) {
      setDemoData((prev) => ({
        ...prev,
        crops: (prev?.crops || []).map((c) => (c._id === cropId ? { ...c, status: 'archived' } : c)),
      }));
      showToast(t('messages.CROP_ARCHIVED'), 'success');
      return;
    }
    try {
      await api.delete(`/crops/${cropId}`);
      showToast(t('messages.CROP_ARCHIVED'), 'success');
      loadData();
    } catch (err) {
      showToast(extractApiError(err).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('crops.pageTitle')}</h1>
          <p className="text-sm text-[#182521]/75 mt-1">{t('crops.pageSubtitle')}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setShowFarmModal((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/25 bg-white px-4 py-2 text-xs sm:text-sm font-semibold text-[#123D2B] cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            {t('crops.addFarm')}
          </button>
          <button
            type="button"
            onClick={() => setShowCropModal((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs sm:text-sm font-semibold cursor-pointer"
          >
            <Plus className="w-4 h-4 text-[#D9AE65]" />
            {t('crops.addCrop')}
          </button>
        </div>
      </div>

      {/* Add Farm Form */}
      {showFarmModal && (
        <form onSubmit={handleAddFarm} className="rounded-3xl border border-[#123D2B]/15 bg-white p-5 space-y-4">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('crops.addFarm')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              required
              placeholder={t('crops.farmName')}
              value={farmForm.name}
              onChange={(e) => setFarmForm({ ...farmForm, name: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
            <input
              type="text"
              required
              placeholder={t('crops.villageOrDistrict')}
              value={farmForm.villageOrDistrict}
              onChange={(e) => setFarmForm({ ...farmForm, villageOrDistrict: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.1"
              min="0.05"
              placeholder={t('crops.areaAcres')}
              value={farmForm.areaAcres}
              onChange={(e) => setFarmForm({ ...farmForm, areaAcres: Number(e.target.value) })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label className="inline-flex items-center gap-2 text-sm cursor-pointer">
              <input
                type="checkbox"
                checked={farmForm.polyhouse}
                onChange={(e) => setFarmForm({ ...farmForm, polyhouse: e.target.checked })}
              />
              {t('crops.polyhouse')}
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setShowFarmModal(false)} className="px-3 py-1.5 text-xs font-semibold">
                {t('common.cancel')}
              </button>
              <button type="submit" className="rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs font-semibold">
                {t('common.save')}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Add Crop Form */}
      {showCropModal && (
        <form onSubmit={handleAddCrop} className="rounded-3xl border border-[#123D2B]/15 bg-white p-5 space-y-4">
          <h2 className="text-lg font-semibold text-[#123D2B]">{t('crops.addCrop')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <select
              value={cropForm.cropType}
              onChange={(e) => setCropForm({ ...cropForm, cropType: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {['tomato', 'strawberry', 'marigold', 'rose', 'chili', 'jasmine', 'other'].map((c) => (
                <option key={c} value={c}>{t(`crops.${c}`)}</option>
              ))}
            </select>
            <input
              type="text"
              placeholder={t('crops.variety')}
              value={cropForm.variety}
              onChange={(e) => setCropForm({ ...cropForm, variety: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
            <select
              value={cropForm.floweringStage}
              onChange={(e) => setCropForm({ ...cropForm, floweringStage: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              {['bud_initiation', 'early_bloom', 'full_bloom', 'petal_fall'].map((st) => (
                <option key={st} value={st}>{t(`crops.stages.${st}`)}</option>
              ))}
            </select>
            <select
              value={cropForm.farm}
              onChange={(e) => setCropForm({ ...cropForm, farm: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm bg-white"
            >
              <option value="">{t('crops.farmName')} ({t('common.optional')})</option>
              {farms.map((f) => (
                <option key={f._id} value={f._id}>{f.name}</option>
              ))}
            </select>
            <input
              type="date"
              value={cropForm.plantingDate}
              onChange={(e) => setCropForm({ ...cropForm, plantingDate: e.target.value })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
            <input
              type="number"
              step="0.1"
              min="0.05"
              value={cropForm.cultivationAreaAcres}
              onChange={(e) => setCropForm({ ...cropForm, cultivationAreaAcres: Number(e.target.value) })}
              className="rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
            />
          </div>
          <input
            type="text"
            placeholder={t('crops.observationPlaceholder')}
            value={cropForm.initialObservation}
            onChange={(e) => setCropForm({ ...cropForm, initialObservation: e.target.value })}
            className="w-full rounded-xl border border-[#123D2B]/20 px-3 py-2 text-sm"
          />
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowCropModal(false)} className="px-3 py-1.5 text-xs font-semibold">
              {t('common.cancel')}
            </button>
            <button type="submit" className="rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs font-semibold">
              {t('common.save')}
            </button>
          </div>
        </form>
      )}

      {/* Farms Grid */}
      <div className="space-y-3">
        {farms.length === 0 && !loading ? (
          <EmptyState icon={MapPin} title={t('crops.noFarms')} />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {farms.map((farm) => (
              <div key={farm._id} className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold text-[#123D2B]">{farm.name}</h3>
                    <p className="text-xs text-[#182521]/70">{farm.villageOrDistrict}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteFarm(farm._id)}
                    aria-label={t('common.delete')}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 text-[11px] text-[#27865B] font-semibold">
                  <span>{farm.areaAcres} ac</span>
                  <span>• {t(`crops.irrigationTypes.${farm.irrigationType || 'drip'}`)}</span>
                  {farm.polyhouse && <span>• {t('crops.polyhouse')}</span>}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Crop Tabs */}
      <div className="flex items-center gap-2 border-b border-[#123D2B]/10 pb-2">
        <button
          type="button"
          onClick={() => setTab('active')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer ${
            tab === 'active' ? 'bg-[#123D2B] text-white' : 'text-[#123D2B]'
          }`}
        >
          {t('crops.activeTab')}
        </button>
        <button
          type="button"
          onClick={() => setTab('archived')}
          className={`rounded-xl px-4 py-1.5 text-xs font-semibold cursor-pointer ${
            tab === 'archived' ? 'bg-[#123D2B] text-white' : 'text-[#123D2B]'
          }`}
        >
          {t('crops.archivedTab')}
        </button>
      </div>

      {loading ? (
        <p className="text-sm text-[#182521]/70">{t('common.loading')}</p>
      ) : crops.length === 0 ? (
        <EmptyState icon={Sprout} title={t('crops.noCrops')} />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {crops.map((crop) => (
            <div key={crop._id} className="rounded-3xl border border-[#123D2B]/12 bg-white overflow-hidden shadow-xs flex flex-col">
              <div className="flex items-center gap-4 p-4 border-b border-[#123D2B]/10">
                <img
                  src={CROP_IMAGES[crop.cropType] || heroImg}
                  alt={t(`crops.${crop.cropType}`)}
                  className="w-16 h-16 rounded-2xl object-cover shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-base font-semibold text-[#123D2B] truncate">
                      {t(`crops.${crop.cropType}`)} {crop.variety ? `— ${crop.variety}` : ''}
                    </h3>
                    {crop.status === 'active' && (
                      <button
                        type="button"
                        onClick={() => handleArchiveCrop(crop._id)}
                        aria-label={t('crops.archive')}
                        className="p-1.5 text-[#182521]/60 hover:text-amber-700 rounded-lg cursor-pointer"
                      >
                        <Archive className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <p className="text-xs text-[#27865B] font-medium">
                    {t(`crops.stages.${crop.floweringStage}`)} • {crop.cultivationAreaAcres} ac •{' '}
                    {t('crops.scansLinked')}: {crop.scanCount ?? 0}
                  </p>
                  {crop.plantingDate && (
                    <p className="text-[11px] text-[#182521]/65">
                      {t('crops.plantingDate')}: {formatDate(crop.plantingDate, currentLanguage)}
                    </p>
                  )}
                </div>
              </div>

              <div className="p-4 space-y-3 flex-1 flex flex-col justify-between">
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {(crop.observations || []).slice(0, 3).map((obs) => (
                    <div key={obs._id} className="rounded-xl bg-[#F7F8F2] px-3 py-2 text-xs text-[#182521]/85">
                      <p>{obs.note}</p>
                      <p className="text-[10px] text-[#182521]/55 mt-0.5">
                        {formatDate(obs.observedAt, currentLanguage)}
                      </p>
                    </div>
                  ))}
                </div>

                {crop.status === 'active' && (
                  <div className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={obsInputs[crop._id] || ''}
                      onChange={(e) => setObsInputs((prev) => ({ ...prev, [crop._id]: e.target.value }))}
                      placeholder={t('crops.observationPlaceholder')}
                      className="flex-1 rounded-xl border border-[#123D2B]/20 px-3 py-1.5 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleAddObservation(crop._id)}
                      className="inline-flex items-center gap-1 rounded-xl bg-[#123D2B] text-white px-3 py-1.5 text-xs font-semibold cursor-pointer"
                    >
                      <MessageSquarePlus className="w-3.5 h-3.5" />
                      {t('common.save')}
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

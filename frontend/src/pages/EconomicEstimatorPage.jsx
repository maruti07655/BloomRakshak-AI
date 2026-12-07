import React, { useState } from 'react';
import { Calculator, AlertCircle } from 'lucide-react';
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
import { useLanguage } from '../hooks/useLanguage.js';
import { calculateEconomicLoss, buildLossScenarios } from '../utilities/economicMath.js';
import { formatCurrencyINR } from '../utilities/formatters.js';

export function EconomicEstimatorPage() {
  const { t } = useTranslation();
  const { currentLanguage } = useLanguage();

  const [inputs, setInputs] = useState({
    areaAcres: 2,
    expectedYieldPerAcre: 140,
    marketPricePerQuintal: 1800,
    estimatedLossPercent: 20,
    interventionCostINR: 3500,
  });

  const result = calculateEconomicLoss(inputs);
  const scenarios = buildLossScenarios(inputs);

  const updateField = (key, value) => {
    setInputs((prev) => ({ ...prev, [key]: Number(value) }));
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B]">{t('economic.title')}</h1>
        <p className="text-sm text-[#182521]/75 mt-1">{t('economic.subtitle')}</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Inputs */}
        <div className="lg:col-span-5 rounded-3xl border border-[#123D2B]/12 bg-white p-5 sm:p-6 space-y-4 shadow-xs">
          <div className="flex items-center gap-2 text-[#123D2B] font-semibold">
            <Calculator className="w-5 h-5 text-[#27865B]" />
            <span>INR Planning Parameters</span>
          </div>

          {[
            { key: 'areaAcres', label: t('economic.areaLabel'), step: 0.5, min: 0.1 },
            { key: 'expectedYieldPerAcre', label: t('economic.yieldLabel'), step: 5, min: 1 },
            { key: 'marketPricePerQuintal', label: t('economic.priceLabel'), step: 100, min: 100 },
            { key: 'interventionCostINR', label: t('economic.interventionLabel'), step: 250, min: 0 },
          ].map((f) => (
            <div key={f.key}>
              <label htmlFor={`econ-${f.key}`} className="block text-sm font-medium text-[#123D2B] mb-1">
                {f.label}
              </label>
              <input
                id={`econ-${f.key}`}
                type="number"
                step={f.step}
                min={f.min}
                value={inputs[f.key]}
                onChange={(e) => updateField(f.key, e.target.value)}
                className="w-full rounded-xl border border-[#123D2B]/20 px-3.5 py-2 text-sm"
              />
            </div>
          ))}

          <div>
            <div className="flex justify-between text-sm font-medium text-[#123D2B] mb-1">
              <label htmlFor="econ-loss">{t('economic.lossPctLabel')}</label>
              <span className="font-bold text-amber-800">{inputs.estimatedLossPercent}%</span>
            </div>
            <input
              id="econ-loss"
              type="range"
              min="0"
              max="100"
              value={inputs.estimatedLossPercent}
              onChange={(e) => updateField('estimatedLossPercent', e.target.value)}
              className="w-full accent-[#123D2B]"
            />
          </div>
        </div>

        {/* Outputs & Chart */}
        <div className="lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-4 space-y-1">
              <p className="text-xs text-[#182521]/70">{t('economic.grossRevenue')}</p>
              <p className="text-xl font-bold text-[#123D2B]">
                {formatCurrencyINR(result.grossRevenue, currentLanguage)}
              </p>
            </div>
            <div className="rounded-2xl border border-amber-300 bg-amber-50 p-4 space-y-1">
              <p className="text-xs text-amber-900">{t('economic.potentialLoss')}</p>
              <p className="text-xl font-bold text-amber-900">
                {formatCurrencyINR(result.potentialLoss, currentLanguage)}
              </p>
            </div>
            <div className="rounded-2xl border border-[#27865B]/30 bg-emerald-50 p-4 space-y-1">
              <p className="text-xs text-emerald-950">{t('economic.remainingRevenue')}</p>
              <p className="text-xl font-bold text-[#123D2B]">
                {formatCurrencyINR(result.remainingRevenue, currentLanguage)}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-5 space-y-3">
            <h2 className="text-base font-semibold text-[#123D2B]">{t('economic.scenarioTitle')}</h2>
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={scenarios}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="label" tick={{ fontSize: 12 }} />
                  <YAxis tick={{ fontSize: 11 }} />
                  <Tooltip formatter={(val) => formatCurrencyINR(Number(val), currentLanguage)} />
                  <Bar dataKey="remainingRevenue" name={t('economic.remainingRevenue')} fill="#27865B" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="potentialLoss" name={t('economic.potentialLoss')} fill="#D97706" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 flex items-start gap-2.5 text-xs text-amber-950">
            <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
            <p>{t('economic.disclaimer')}</p>
          </div>
        </div>
      </div>
    </div>
  );
}

import React, { useState } from 'react';
import { BookOpen, Camera, Search, ShieldAlert, Sprout } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import tomatoHealthyImg from '../assets/images/tomato-healthy.jpg';
import strawberryHealthyImg from '../assets/images/strawberry-healthy.jpg';
import strawberryBotrytisImg from '../assets/images/strawberry-botrytis.jpg';
import tomatoBotrytisImg from '../assets/images/tomato-botrytis.jpg';

export function KnowledgeCenterPage() {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');

  const captureTips = t('knowledge.captureTips', { returnObjects: true }) || [];

  const cards = [
    {
      id: 'tomato',
      title: `${t('crops.tomato')} — ${t('common.pilotValidated')}`,
      img: tomatoHealthyImg,
      body: t('landing.step1Desc'),
      tag: t('scanner.categories.healthy'),
    },
    {
      id: 'strawberry',
      title: `${t('crops.strawberry')} — ${t('common.pilotValidated')}`,
      img: strawberryHealthyImg,
      body: t('risk.actions.IMPROVE_CANOPY_AIRFLOW'),
      tag: t('scanner.categories.healthy'),
    },
    {
      id: 'botrytis-strawberry',
      title: `${t('crops.strawberry')} — ${t('scanner.categories.fungal')}`,
      img: strawberryBotrytisImg,
      body: t('risk.actions.PREVENT_OVERHEAD_IRRIGATION'),
      tag: t('scanner.categories.fungal'),
    },
    {
      id: 'botrytis-tomato',
      title: `${t('crops.tomato')} — ${t('scanner.categories.environmental_stress')}`,
      img: tomatoBotrytisImg,
      body: t('risk.actions.ROUTINE_BLOSSOM_INSPECTION'),
      tag: t('scanner.categories.fungal'),
    },
  ].filter((c) => {
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      c.title.toLowerCase().includes(q) ||
      c.body.toLowerCase().includes(q) ||
      c.tag.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-8 max-w-6xl mx-auto px-4 py-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B] flex items-center gap-2.5">
            <BookOpen className="w-7 h-7 text-[#27865B]" />
            {t('knowledge.title')}
          </h1>
          <p className="text-sm text-[#182521]/75 mt-1">{t('knowledge.subtitle')}</p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 text-[#182521]/45 absolute left-3 top-3" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('knowledge.searchPlaceholder')}
            className="w-full rounded-xl border border-[#123D2B]/20 bg-white pl-9 pr-3 py-2 text-sm"
          />
        </div>
      </div>

      {/* Image Capture Guidance */}
      <div className="rounded-3xl border border-[#27865B]/25 bg-white p-6 space-y-4">
        <div className="flex items-center gap-2 text-[#123D2B] font-semibold text-lg">
          <Camera className="w-5 h-5 text-[#27865B]" />
          <h2>{t('knowledge.captureTitle')}</h2>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {Array.isArray(captureTips) &&
            captureTips.map((tip, i) => (
              <div key={i} className="rounded-2xl bg-[#F7F8F2] p-4 flex gap-3 items-start text-sm">
                <span className="w-6 h-6 rounded-full bg-[#123D2B] text-[#D9AE65] text-xs font-bold flex items-center justify-center shrink-0">
                  {i + 1}
                </span>
                <p className="text-[#182521]/85">{tip}</p>
              </div>
            ))}
        </div>
      </div>

      {/* Botanical Reference Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        {cards.map((card) => (
          <div key={card.id} className="rounded-2xl border border-[#123D2B]/12 bg-white overflow-hidden shadow-xs">
            <img src={card.img} alt={card.title} className="w-full h-40 object-cover" loading="lazy" />
            <div className="p-4 space-y-2">
              <span className="inline-block rounded-full bg-[#27865B]/12 text-[#123D2B] px-2.5 py-0.5 text-[11px] font-semibold">
                {card.tag}
              </span>
              <h3 className="text-sm font-semibold text-[#123D2B]">{card.title}</h3>
              <p className="text-xs text-[#182521]/75 leading-relaxed">{card.body}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Responsible AI & Prevention */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-2xl border border-[#123D2B]/12 bg-white p-6 space-y-2">
          <h2 className="text-lg font-semibold text-[#123D2B] flex items-center gap-2">
            <Sprout className="w-5 h-5 text-[#27865B]" />
            {t('risk.actionsTitle')}
          </h2>
          <ul className="list-disc pl-5 text-sm text-[#182521]/80 space-y-1.5">
            <li>{t('risk.actions.PREVENT_OVERHEAD_IRRIGATION')}</li>
            <li>{t('risk.actions.IMPROVE_CANOPY_AIRFLOW')}</li>
            <li>{t('risk.actions.SHADE_AND_MORNING_HYDRATION')}</li>
            <li>{t('risk.actions.FROST_PROTECTION_COVER')}</li>
          </ul>
        </div>

        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 space-y-2">
          <h2 className="text-lg font-semibold text-[#123D2B] flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-amber-700" />
            {t('landing.responsibleTitle')}
          </h2>
          <p className="text-sm text-[#182521]/85 leading-relaxed">{t('landing.responsibleDesc')}</p>
          <p className="text-xs text-[#182521]/75 pt-2 border-t border-amber-200">
            <strong>{t('knowledge.referencesTitle')}:</strong> {t('knowledge.referencesNote')}
          </p>
        </div>
      </div>
    </div>
  );
}

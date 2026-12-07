import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Camera,
  Languages,
  CloudSunRain,
  MapPin,
  Calculator,
  Cpu,
  ShieldAlert,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';
import { LanguageSelector } from '../components/common/LanguageSelector.jsx';
import { BotanicalMascot } from '../components/brand/BotanicalMascot.jsx';
import heroBlossomImg from '../assets/images/hero-tomato-blossom.jpg';
import strawberryBotrytisImg from '../assets/images/strawberry-botrytis.jpg';
import { formatCurrencyINR } from '../utilities/formatters.js';
import { calculateEconomicLoss } from '../utilities/economicMath.js';

export function PresentationModePage() {
  const { t } = useTranslation();
  const { demoData } = useAuth();
  const { currentLanguage } = useLanguage();
  const [slideIdx, setSlideIdx] = useState(0);

  const demoEcon = calculateEconomicLoss({
    areaAcres: 2,
    expectedYieldPerAcre: 140,
    marketPricePerQuintal: 1800,
    estimatedLossPercent: 20,
    interventionCostINR: 3500,
  });

  const slides = [
    {
      icon: ShieldAlert,
      title: t('landing.problemTitle'),
      body: t('landing.problemDesc'),
      image: heroBlossomImg,
      meta: t('landing.heroTitle'),
      link: '/scanner',
      cta: t('landing.ctaPrimary'),
    },
    {
      icon: Camera,
      title: t('landing.feature1Title'),
      body: t('landing.feature1Desc'),
      image: strawberryBotrytisImg,
      meta: demoData?.scans?.[1]?.suspectedCondition || t('scanner.statuses.suspected_issue'),
      link: '/scanner',
      cta: t('nav.scanner'),
    },
    {
      icon: Languages,
      title: t('landing.multilingualTitle'),
      body: t('landing.multilingualDesc'),
      image: null,
      meta: t('brand.mascotGreeting'),
      link: '/settings',
      cta: t('nav.settings'),
    },
    {
      icon: CloudSunRain,
      title: t('weather.title'),
      body: t('risk.subtitle'),
      image: null,
      meta: demoData?.demoWeatherScenario
        ? `${demoData.demoWeatherScenario.locationName}: ${demoData.demoWeatherScenario.current.temperatureC}°C, ${demoData.demoWeatherScenario.current.humidity}% RH`
        : t('risk.levels.high'),
      link: '/weather-risk',
      cta: t('nav.weatherRisk'),
    },
    {
      icon: MapPin,
      title: t('map.title'),
      body: t('map.privacyBanner'),
      image: null,
      meta: `${(demoData?.regionalDemoReports || []).length} ${t('common.demoBadge')}`,
      link: '/map',
      cta: t('nav.regionalMap'),
    },
    {
      icon: Calculator,
      title: t('economic.title'),
      body: t('economic.disclaimer'),
      image: null,
      meta: `${t('economic.potentialLoss')}: ${formatCurrencyINR(demoEcon.potentialLoss, currentLanguage)}`,
      link: '/economic',
      cta: t('nav.economic'),
    },
    {
      icon: Cpu,
      title: t('landing.responsibleTitle'),
      body: t('landing.responsibleDesc'),
      image: null,
      meta: 'React + Vite + Tailwind | Express + MongoDB Atlas | Gemini Multimodal + OpenWeatherMap + Google Maps',
      link: '/status',
      cta: t('nav.status'),
    },
  ];

  const current = slides[slideIdx];
  const Icon = current.icon;

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#D9AE65]/25 px-3 py-1 text-xs font-bold text-[#123D2B]">
            <Sparkles className="w-3.5 h-3.5" />
            {t('presentation.demoLabel')}
          </span>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#123D2B] mt-2">
            {t('presentation.title')}
          </h1>
        </div>
        <LanguageSelector id="presentation-lang" />
      </div>

      {/* Auditorium Slide Card */}
      <div className="rounded-[2rem] border border-[#123D2B]/15 bg-white p-6 sm:p-10 shadow-md space-y-6 min-h-[380px] flex flex-col justify-between">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
          <div className={`${current.image ? 'md:col-span-7' : 'md:col-span-12'} space-y-4`}>
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-[#123D2B] text-[#D9AE65] flex items-center justify-center shrink-0">
                <Icon className="w-6 h-6" />
              </div>
              <span className="text-xs font-bold uppercase tracking-wider text-[#27865B]">
                {t('presentation.slideOf', { current: slideIdx + 1, total: slides.length })}
              </span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-semibold text-[#123D2B] leading-tight">
              {current.title}
            </h2>
            <p className="text-base sm:text-lg text-[#182521]/80 leading-relaxed">{current.body}</p>
            <div className="rounded-2xl bg-[#F7F8F2] border border-[#123D2B]/10 p-4 flex items-center gap-3">
              <BotanicalMascot size={42} animate={false} />
              <p className="text-sm font-semibold text-[#123D2B]">{current.meta}</p>
            </div>
          </div>

          {current.image && (
            <div className="md:col-span-5">
              <img
                src={current.image}
                alt={current.title}
                className="w-full h-64 sm:h-72 object-cover rounded-3xl border border-[#123D2B]/15"
              />
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#123D2B]/10">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.max(0, i - 1))}
              disabled={slideIdx === 0}
              className="inline-flex items-center gap-1 rounded-xl border border-[#123D2B]/20 px-4 py-2 text-sm font-semibold text-[#123D2B] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              {t('presentation.prevSlide')}
            </button>
            <button
              type="button"
              onClick={() => setSlideIdx((i) => Math.min(slides.length - 1, i + 1))}
              disabled={slideIdx === slides.length - 1}
              className="inline-flex items-center gap-1 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-sm font-semibold disabled:opacity-40 cursor-pointer"
            >
              {t('presentation.nextSlide')}
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          <Link
            to={current.link}
            className="text-sm font-semibold text-[#27865B] hover:underline"
          >
            {current.cta} →
          </Link>
        </div>
      </div>
    </div>
  );
}

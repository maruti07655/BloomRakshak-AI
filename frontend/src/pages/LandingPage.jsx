import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  Camera,
  CloudSunRain,
  ShieldCheck,
  Languages,
  MapPin,
  Sparkles,
  Leaf,
  AlertCircle,
  CheckCircle2,
  ChevronDown,
  ArrowRight,
  Microscope,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import heroBlossomImg from '../assets/images/hero-tomato-blossom.jpg';
import tomatoHealthyImg from '../assets/images/tomato-healthy.jpg';
import strawberryHealthyImg from '../assets/images/strawberry-healthy.jpg';
import { BotanicalMascot } from '../components/brand/BotanicalMascot.jsx';
import { useAuth } from '../contexts/AuthContext.jsx';
import { useLanguage } from '../hooks/useLanguage.js';

export function LandingPage() {
  const { t } = useTranslation();
  const { enterDemoWorkspace } = useAuth();
  const { currentLanguage, supportedLanguages, changeLanguage } = useLanguage();
  const [activePipelineStep, setActivePipelineStep] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);
  const navigate = useNavigate();

  const pipelineSteps = [
    { icon: Camera, title: t('landing.step1Title'), desc: t('landing.step1Desc') },
    { icon: Microscope, title: t('landing.step2Title'), desc: t('landing.step2Desc') },
    { icon: CloudSunRain, title: t('landing.step3Title'), desc: t('landing.step3Desc') },
    { icon: ShieldCheck, title: t('landing.step4Title'), desc: t('landing.step4Desc') },
  ];

  const faqs = [
    { q: t('landing.faq1Q'), a: t('landing.faq1A') },
    { q: t('landing.faq2Q'), a: t('landing.faq2A') },
    { q: t('landing.faq3Q'), a: t('landing.faq3A') },
    { q: t('landing.faq4Q'), a: t('landing.faq4A') },
  ];

  const handleExploreDemo = async () => {
    await enterDemoWorkspace();
    navigate('/dashboard');
  };

  return (
    <div className="overflow-x-hidden">
      {/* Asymmetric Editorial Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16 lg:pt-14 lg:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-7 space-y-6"
          >
            <div className="inline-flex items-center gap-2 rounded-full border border-[#27865B]/25 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#123D2B] shadow-xs">
              <Leaf className="w-3.5 h-3.5 text-[#27865B]" />
              <span>{t('landing.heroEyebrow')}</span>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.08] tracking-tight text-[#123D2B]">
              {t('landing.heroTitle')}
            </h1>

            <p className="text-base sm:text-lg text-[#182521]/80 leading-relaxed max-w-2xl">
              {t('landing.heroSubtitle')}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/scanner"
                className="inline-flex items-center gap-2 rounded-2xl bg-[#123D2B] text-white px-6 py-3.5 text-sm sm:text-base font-semibold shadow-sm hover:bg-[#1a523b] transition-colors"
              >
                <Camera className="w-4 h-4 text-[#D9AE65]" />
                {t('landing.ctaPrimary')}
              </Link>
              <a
                href="#technology"
                className="inline-flex items-center gap-2 rounded-2xl border border-[#123D2B]/25 bg-white text-[#123D2B] px-5 py-3.5 text-sm sm:text-base font-semibold hover:bg-[#123D2B]/5 transition-colors"
              >
                {t('landing.ctaSecondary')}
              </a>
              <button
                type="button"
                onClick={handleExploreDemo}
                className="inline-flex items-center gap-2 rounded-2xl border border-[#D9AE65] bg-[#D9AE65]/18 text-[#123D2B] px-5 py-3.5 text-sm sm:text-base font-semibold hover:bg-[#D9AE65]/30 transition-colors cursor-pointer"
              >
                <Sparkles className="w-4 h-4" />
                {t('landing.ctaDemo')}
              </button>
            </div>

            {/* Mascot greeting card */}
            <div className="pt-2">
              <div className="inline-flex items-center gap-3 rounded-2xl border border-[#123D2B]/12 bg-white/90 px-4 py-3 shadow-xs max-w-xl">
                <BotanicalMascot size={46} mood="calm" />
                <div className="text-xs sm:text-sm">
                  <p className="font-bold text-[#123D2B]">{t('brand.mascotName')}</p>
                  <p className="text-[#182521]/80">{t('brand.mascotGreeting')}</p>
                </div>
              </div>
            </div>
          </motion.div>

          {/* Right Botanical Macro Visual */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.5, delay: 0.08 }}
            className="lg:col-span-5 relative"
          >
            <div className="relative rounded-[2rem] overflow-hidden border border-[#123D2B]/15 bg-white shadow-xl">
              <img
                src={heroBlossomImg}
                alt="Healthy tomato blossom with morning dew"
                className="w-full h-[340px] sm:h-[420px] object-cover"
              />
              {/* Subtle reticle overlay indicating optical flower screening */}
              <div
                aria-hidden="true"
                className="absolute inset-6 border border-[#D9AE65]/45 rounded-2xl pointer-events-none"
              />
              <div className="absolute bottom-4 inset-x-4 rounded-2xl bg-[#123D2B]/92 text-white p-4 backdrop-blur-xs border border-[#D9AE65]/30">
                <div className="flex items-center justify-between gap-2 text-xs text-[#D9AE65] font-semibold">
                  <span>Solanum lycopersicum</span>
                  <span>{t('common.pilotValidated')}</span>
                </div>
                <p className="text-sm font-medium mt-1">
                  {t('landing.visualDemoCaption')}
                </p>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Problem & Solution */}
      <section className="bg-white border-y border-[#123D2B]/10 py-14 sm:py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-2 gap-8">
          <div className="rounded-3xl border border-[#123D2B]/12 bg-[#F7F8F2] p-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-800">
              <AlertCircle className="w-4 h-4" />
              01
            </span>
            <h2 className="text-2xl font-semibold text-[#123D2B]">{t('landing.problemTitle')}</h2>
            <p className="text-sm sm:text-base text-[#182521]/80 leading-relaxed">
              {t('landing.problemDesc')}
            </p>
          </div>
          <div className="rounded-3xl border border-[#27865B]/25 bg-[#123D2B] text-white p-7 space-y-3">
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#D9AE65]">
              <CheckCircle2 className="w-4 h-4" />
              02
            </span>
            <h2 className="text-2xl font-semibold text-white">{t('landing.solutionTitle')}</h2>
            <p className="text-sm sm:text-base text-white/85 leading-relaxed">
              {t('landing.solutionDesc')}
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Screening Technology & How It Works */}
      <section id="technology" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-10">
        <div className="max-w-2xl space-y-2">
          <h2 className="text-3xl font-semibold text-[#123D2B]">{t('landing.howItWorksTitle')}</h2>
          <p className="text-sm sm:text-base text-[#182521]/75">{t('landing.visualDemoCaption')}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-4">
            {pipelineSteps.map((step, idx) => {
              const Icon = step.icon;
              const active = activePipelineStep === idx;
              return (
                <button
                  key={step.title}
                  type="button"
                  onClick={() => setActivePipelineStep(idx)}
                  className={`text-left rounded-2xl border p-5 transition-all cursor-pointer ${
                    active
                      ? 'border-[#27865B] bg-white shadow-md ring-2 ring-[#27865B]/20'
                      : 'border-[#123D2B]/12 bg-white/75 hover:bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl flex items-center justify-center ${
                        active ? 'bg-[#123D2B] text-[#D9AE65]' : 'bg-[#27865B]/10 text-[#123D2B]'
                      }`}
                    >
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-bold text-[#27865B]">0{idx + 1}</span>
                  </div>
                  <h3 className="text-base font-semibold text-[#123D2B]">{step.title}</h3>
                  <p className="text-sm text-[#182521]/75 mt-1.5 leading-relaxed">{step.desc}</p>
                </button>
              );
            })}
          </div>

          <div className="lg:col-span-5 rounded-3xl border border-[#123D2B]/15 bg-white p-6 space-y-4 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-[#27865B]">
              <span>0{activePipelineStep + 1} / 04</span>
              <span>{t('brand.name')}</span>
            </div>
            <h3 className="text-xl font-semibold text-[#123D2B]">
              {pipelineSteps[activePipelineStep].title}
            </h3>
            <p className="text-sm text-[#182521]/80 leading-relaxed">
              {pipelineSteps[activePipelineStep].desc}
            </p>
            <div className="pt-2 border-t border-[#123D2B]/10 flex flex-wrap gap-2">
              <Link
                to="/scanner"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#123D2B] text-white px-4 py-2 text-xs font-semibold hover:bg-[#1a523b]"
              >
                {t('landing.ctaPrimary')}
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={handleExploreDemo}
                className="inline-flex items-center gap-1.5 rounded-xl border border-[#123D2B]/20 px-4 py-2 text-xs font-semibold text-[#123D2B] hover:bg-[#F7F8F2] cursor-pointer"
              >
                {t('nav.exploreDemo')}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Core Capabilities */}
      <section className="bg-white border-y border-[#123D2B]/10 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <h2 className="text-3xl font-semibold text-[#123D2B]">{t('landing.featuresTitle')}</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {[
              { icon: Camera, title: t('landing.feature1Title'), desc: t('landing.feature1Desc') },
              { icon: Languages, title: t('landing.feature2Title'), desc: t('landing.feature2Desc') },
              { icon: CloudSunRain, title: t('landing.feature3Title'), desc: t('landing.feature3Desc') },
              { icon: MapPin, title: t('landing.feature4Title'), desc: t('landing.feature4Desc') },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="rounded-2xl border border-[#123D2B]/12 bg-[#F7F8F2]/80 p-5 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#123D2B] text-[#D9AE65] flex items-center justify-center">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#123D2B]">{item.title}</h3>
                  <p className="text-sm text-[#182521]/75 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Pilot Crops & Weather/Map Previews */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-center">
          <div className="space-y-4">
            <h2 className="text-3xl font-semibold text-[#123D2B]">
              {t('landing.supportedCropsTitle')}
            </h2>
            <p className="text-sm sm:text-base text-[#182521]/80 leading-relaxed">
              {t('landing.supportedCropsDesc')}
            </p>
            <div className="flex flex-wrap gap-2 pt-1">
              <span className="rounded-full bg-[#123D2B] text-white px-3 py-1 text-xs font-semibold">
                {t('crops.tomato')} — {t('common.pilotValidated')}
              </span>
              <span className="rounded-full bg-[#123D2B] text-white px-3 py-1 text-xs font-semibold">
                {t('crops.strawberry')} — {t('common.pilotValidated')}
              </span>
              {['marigold', 'rose', 'chili', 'jasmine'].map((c) => (
                <span
                  key={c}
                  className="rounded-full border border-[#123D2B]/20 bg-white px-3 py-1 text-xs font-medium text-[#182521]/80"
                >
                  {t(`crops.${c}`)} ({t('common.exploratoryCrop')})
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl overflow-hidden border border-[#123D2B]/12 bg-white shadow-xs">
              <img
                src={tomatoHealthyImg}
                alt="Healthy tomato flower"
                className="w-full h-44 object-cover"
                loading="lazy"
              />
              <div className="p-3">
                <p className="text-sm font-semibold text-[#123D2B]">{t('crops.tomato')}</p>
                <p className="text-xs text-[#27865B] italic">Solanum lycopersicum</p>
              </div>
            </div>
            <div className="rounded-2xl overflow-hidden border border-[#123D2B]/12 bg-white shadow-xs">
              <img
                src={strawberryHealthyImg}
                alt="Healthy strawberry flower"
                className="w-full h-44 object-cover"
                loading="lazy"
              />
              <div className="p-3">
                <p className="text-sm font-semibold text-[#123D2B]">{t('crops.strawberry')}</p>
                <p className="text-xs text-[#27865B] italic">Fragaria × ananassa</p>
              </div>
            </div>
          </div>
        </div>

        {/* Weather & Regional Map Previews */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#27865B] font-semibold text-sm">
              <CloudSunRain className="w-5 h-5" />
              <span>{t('landing.weatherPreviewTitle')}</span>
            </div>
            <p className="text-sm text-[#182521]/80">{t('landing.weatherPreviewDesc')}</p>
            <Link
              to="/weather-risk"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123D2B] hover:underline"
            >
              {t('nav.weatherRisk')} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
          <div className="rounded-3xl border border-[#123D2B]/12 bg-white p-6 space-y-3">
            <div className="flex items-center gap-2 text-[#27865B] font-semibold text-sm">
              <MapPin className="w-5 h-5" />
              <span>{t('landing.mapPreviewTitle')}</span>
            </div>
            <p className="text-sm text-[#182521]/80">{t('landing.mapPreviewDesc')}</p>
            <Link
              to="/map"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#123D2B] hover:underline"
            >
              {t('nav.regionalMap')} <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* Interactive 7-Language Showcase */}
      <section className="bg-[#123D2B] text-white py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl font-semibold">{t('landing.multilingualTitle')}</h2>
            <p className="text-sm sm:text-base text-white/80">{t('landing.multilingualDesc')}</p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {supportedLanguages.map((lang) => {
              const selected = currentLanguage === lang.code;
              return (
                <button
                  key={lang.code}
                  type="button"
                  onClick={() => changeLanguage(lang.code)}
                  className={`rounded-full px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                    selected
                      ? 'bg-[#D9AE65] text-[#123D2B] shadow-sm'
                      : 'bg-white/10 text-white hover:bg-white/20 border border-white/15'
                  }`}
                >
                  {lang.nativeName}
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Responsible AI & Sustainability */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="rounded-3xl border border-amber-700/20 bg-amber-50/70 p-7 space-y-2.5">
          <h2 className="text-2xl font-semibold text-[#123D2B]">{t('landing.responsibleTitle')}</h2>
          <p className="text-sm sm:text-base text-[#182521]/85 leading-relaxed">
            {t('landing.responsibleDesc')}
          </p>
        </div>
        <div className="rounded-3xl border border-[#27865B]/20 bg-white p-7 space-y-2.5">
          <h2 className="text-2xl font-semibold text-[#123D2B]">{t('landing.impactTitle')}</h2>
          <p className="text-sm sm:text-base text-[#182521]/85 leading-relaxed">
            {t('landing.impactDesc')}
          </p>
        </div>
      </section>

      {/* FAQ */}
      <section className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 pb-20 space-y-6">
        <h2 className="text-3xl font-semibold text-[#123D2B] text-center">{t('landing.faqTitle')}</h2>
        <div className="space-y-3">
          {faqs.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div
                key={item.q}
                className="rounded-2xl border border-[#123D2B]/12 bg-white overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                  className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-[#123D2B] cursor-pointer"
                  aria-expanded={isOpen}
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`}
                  />
                </button>
                {isOpen && (
                  <div className="px-5 pb-4 text-sm text-[#182521]/80 leading-relaxed">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

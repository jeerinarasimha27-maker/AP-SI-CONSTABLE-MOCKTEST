import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  FileUp,
  History,
  Pause,
  Play,
  Swords,
  Trophy,
} from 'lucide-react';
import type { ExamCategory } from '../types/exam';
import type { AstraTab } from '../types/astra';
import type { PaperTestTypeFilter } from './ExamCategoryPageView';
import heroExamPortal from '../assets/images/hero_exam_portal_1798008002289.jpg';
import heroTgPolice from '../assets/images/hero_tg_police_seamless_1798008062214.jpg';
import heroStudyAnalytics from '../assets/images/hero_study_analytics_1798007844485.jpg';
import astraHeroBanner from '../assets/images/astra_hero_banner_1798727625300.jpg';

const SLIDE_INTERVAL_MS = 6500;

interface HeroCarouselProps {
  totalPapers: number;
  totalQuestions: number;
  tgPaperCount: number;
  apConstableCount: number;
  attemptedCount: number;
  onOpenExamPage: (category: ExamCategory, testType: PaperTestTypeFilter) => void;
  onExtractAttachedPdf: () => void;
  onOpenAttempted: () => void;
  onOpenRanks: () => void;
  onOpenAstra?: (tab: AstraTab) => void;
}

interface SlideConfig {
  id: string;
  indexLabel: string;
  shortLabel: string;
  mobileLabel?: string;
  kicker: string;
  kickerColor: string;
  headline: string;
  description: string;
  imageSrc: string;
  imageAlt: string;
  fallbackGradient: string;
  scrimClass: string;
  objectPositionClass: string;
  primaryLabel: string;
  primaryClass: string;
  primaryIcon: 'arrow' | 'trophy' | 'swords';
  onPrimary: () => void;
  secondaryLabel: string;
  secondaryIcon: 'upload' | 'arrow' | 'history';
  onSecondary: () => void;
}

function usePrefersReducedMotion(): boolean {
  const [prefersReduced, setPrefersReduced] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handler = (event: MediaQueryListEvent) => setPrefersReduced(event.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);

  return prefersReduced;
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({
  totalPapers,
  totalQuestions,
  tgPaperCount,
  apConstableCount,
  attemptedCount,
  onOpenExamPage,
  onExtractAttachedPdf,
  onOpenAttempted,
  onOpenRanks,
  onOpenAstra,
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocusedInside, setIsFocusedInside] = useState(false);
  const [userPaused, setUserPaused] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [progressKey, setProgressKey] = useState(0);
  const touchStartX = useRef<number | null>(null);
  const prefersReducedMotion = usePrefersReducedMotion();

  const slides: SlideConfig[] = useMemo(
    () => [
      {
        id: 'mock-portal',
        indexLabel: '01',
        shortLabel: 'Mock Portal',
        kicker: 'AP & TG Police · 200 Questions · 180 min',
        kickerColor: 'text-blue-300',
        headline: 'Full-length police prelims tests built for exam day',
        description: `Practice ${totalPapers} complete papers and ${totalQuestions.toLocaleString()} questions across AP SI, AP Constable, and TG Police in a timed CBT simulator.`,
        imageSrc: heroExamPortal,
        imageAlt: 'Calm modern examination hall with desks and laptops in morning light',
        fallbackGradient: 'from-slate-900 via-blue-950 to-slate-950',
        scrimClass: 'bg-gradient-to-r from-slate-950/95 via-slate-950/80 to-slate-950/25',
        objectPositionClass: 'object-center',
        primaryLabel: 'Open AP SI Tests',
        primaryClass: 'bg-blue-600 hover:bg-blue-500 text-white focus-visible:ring-blue-400',
        primaryIcon: 'arrow',
        onPrimary: () => onOpenExamPage('ap-si', 'all'),
        secondaryLabel: 'Import PDF Paper',
        secondaryIcon: 'upload',
        onSecondary: onExtractAttachedPdf,
      },
      {
        id: 'tg-police-2026',
        indexLabel: '02',
        shortLabel: 'TG Police 2026',
        kicker: 'Telangana Police · Set Q & Set ET-B · +1 / −0.20',
        kickerColor: 'text-emerald-300',
        headline: 'TG SI Prelims & Constable 2026 papers are live',
        description:
          tgPaperCount > 0
            ? `Attempt ${tgPaperCount} complete Telangana Police ${tgPaperCount === 1 ? 'paper' : 'papers'} with official negative marking, vector diagrams, and step-by-step explanations.`
            : 'Open the dedicated Telangana Police section for full mocks, sectional drills, chapter tests, and PYQs.',
        imageSrc: heroTgPolice,
        imageAlt: 'Hyderabad skyline with illuminated Charminar monument at twilight',
        fallbackGradient: 'from-slate-950 via-emerald-950 to-slate-900',
        scrimClass: 'bg-gradient-to-r from-slate-950/95 via-emerald-950/75 to-slate-950/20',
        objectPositionClass: 'object-center',
        primaryLabel: 'Open TG Police Tests',
        primaryClass: 'bg-emerald-600 hover:bg-emerald-500 text-white focus-visible:ring-emerald-400',
        primaryIcon: 'arrow',
        onPrimary: () => onOpenExamPage('tg-police', 'all'),
        secondaryLabel: apConstableCount > 0 ? 'AP Constable Tests' : 'Explore Exams',
        secondaryIcon: 'arrow',
        onSecondary: () => onOpenExamPage('ap-constable', 'all'),
      },
      {
        id: 'review-ranks',
        indexLabel: '03',
        shortLabel: 'Review & Ranks',
        kicker: 'Sectional Drills · Solutions · Standings',
        kickerColor: 'text-sky-300',
        headline: 'Turn every attempt into a sharper score',
        description:
          attemptedCount > 0
            ? `Review your ${attemptedCount} completed ${attemptedCount === 1 ? 'attempt' : 'attempts'}, inspect verified explanations, and compare your rank on every full mock.`
            : 'Take subject-wise sectional tests, unlock verified answer keys after submission, and track your rank against every attempt.',
        imageSrc: heroStudyAnalytics,
        imageAlt: 'Focused preparation desk with dark slate stone, brass pen, notebook, and tablet',
        fallbackGradient: 'from-slate-950 via-indigo-950 to-slate-900',
        scrimClass: 'bg-gradient-to-r from-slate-950/95 via-slate-950/78 to-slate-950/22',
        objectPositionClass: 'object-center',
        primaryLabel: 'View Ranks',
        primaryClass: 'bg-white hover:bg-slate-100 text-slate-950 focus-visible:ring-white',
        primaryIcon: 'trophy',
        onPrimary: onOpenRanks,
        secondaryLabel: attemptedCount > 0 ? `Attempted (${attemptedCount})` : 'Attempted Exams',
        secondaryIcon: 'history',
        onSecondary: onOpenAttempted,
      },
      {
        id: 'rise-of-astra',
        indexLabel: '04',
        shortLabel: 'Rise of Astra',
        mobileLabel: 'Astra',
        kicker: 'Rise of Astra · 12 Levels · 275,000 XP Journey',
        kickerColor: 'text-[#F5C451]',
        headline: 'Master mock tests to unlock divine astras',
        description:
          'Every attempt and Archer’s Range round earns XP across 12 warrior ranks up to 275,000 XP — unlocking Vijaya Bow at Level 5 right after Gandiva, up to Kodanda and Pinaka.',
        imageSrc: astraHeroBanner,
        imageAlt: 'Golden warrior chariot poised atop a misty mountain cliff beneath a midnight cosmic sky',
        fallbackGradient: 'from-[#0B1026] via-[#1C1447] to-[#0B1026]',
        scrimClass: 'bg-gradient-to-r from-[#080C1E]/92 via-[#12123B]/72 to-[#080C1E]/18',
        objectPositionClass: 'object-right sm:object-center',
        primaryLabel: 'Open Warrior Journey',
        primaryClass: 'bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] focus-visible:ring-[#F5C451]',
        primaryIcon: 'swords',
        onPrimary: () => (onOpenAstra ? onOpenAstra('journey') : onOpenRanks()),
        secondaryLabel: 'Inspect Weapon Vault',
        secondaryIcon: 'arrow',
        onSecondary: () => (onOpenAstra ? onOpenAstra('vault') : onOpenRanks()),
      },
    ],
    [
      totalPapers,
      totalQuestions,
      tgPaperCount,
      apConstableCount,
      attemptedCount,
      onOpenExamPage,
      onExtractAttachedPdf,
      onOpenAttempted,
      onOpenRanks,
      onOpenAstra,
    ],
  );

  const slideCount = slides.length;
  const isAutoPlaying = !userPaused && !isHovered && !isFocusedInside && !prefersReducedMotion;

  const goToSlide = useCallback(
    (nextIndex: number) => {
      setActiveIndex(((nextIndex % slideCount) + slideCount) % slideCount);
      setProgressKey((k) => k + 1);
    },
    [slideCount],
  );

  const handlePrev = useCallback(() => {
    goToSlide(activeIndex - 1);
  }, [activeIndex, goToSlide]);

  const handleNext = useCallback(() => {
    goToSlide(activeIndex + 1);
  }, [activeIndex, goToSlide]);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const timer = window.setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % slideCount);
      setProgressKey((k) => k + 1);
    }, SLIDE_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isAutoPlaying, slideCount]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    }
  };

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    touchStartX.current = e.touches[0]?.clientX ?? null;
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    if (touchStartX.current === null) return;
    const endX = e.changedTouches[0]?.clientX;
    if (typeof endX === 'number') {
      const delta = endX - touchStartX.current;
      if (Math.abs(delta) > 48) {
        if (delta < 0) handleNext();
        else handlePrev();
      }
    }
    touchStartX.current = null;
  };

  const renderPrimaryIcon = (kind: SlideConfig['primaryIcon']) => {
    if (kind === 'trophy') {
      return <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />;
    }
    if (kind === 'swords') {
      return <Swords className="w-4 h-4 shrink-0" aria-hidden="true" />;
    }
    return <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />;
  };

  const renderSecondaryIcon = (kind: SlideConfig['secondaryIcon']) => {
    if (kind === 'upload') return <FileUp className="w-4 h-4 shrink-0" aria-hidden="true" />;
    if (kind === 'history') return <History className="w-4 h-4 shrink-0" aria-hidden="true" />;
    return <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />;
  };

  return (
    <section
      aria-roledescription="carousel"
      aria-label="ExamBench highlights"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onFocus={() => setIsFocusedInside(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
          setIsFocusedInside(false);
        }
      }}
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative overflow-hidden rounded-2xl bg-slate-950 text-white shadow-sm ring-1 ring-slate-900/10"
    >
      {/* Stacked Slides */}
      <div className="relative min-h-[420px] sm:min-h-[388px] lg:min-h-[404px] flex flex-col">
        {slides.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const isImgFailed = Boolean(failedImages[slide.id]);

          return (
            <div
              key={slide.id}
              role="group"
              aria-roledescription="slide"
              aria-label={`${idx + 1} of ${slideCount}: ${slide.shortLabel}`}
              aria-hidden={!isActive}
              className={`absolute inset-0 flex flex-col justify-center transition-[opacity,transform] duration-500 ease-out motion-reduce:transition-none ${
                isActive
                  ? 'opacity-100 translate-x-0 z-10 pointer-events-auto'
                  : idx < activeIndex
                    ? 'opacity-0 -translate-x-4 z-0 pointer-events-none'
                    : 'opacity-0 translate-x-4 z-0 pointer-events-none'
              }`}
            >
              {/* Backdrop Visual */}
              <div
                className={`absolute inset-0 bg-gradient-to-br ${slide.fallbackGradient}`}
                aria-hidden="true"
              >
                {!isImgFailed && (
                  <img
                    src={slide.imageSrc}
                    alt={slide.imageAlt}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [slide.id]: true,
                      }))
                    }
                    className={`w-full h-full object-cover ${slide.objectPositionClass} transition-transform duration-[6500ms] ease-out motion-reduce:transition-none ${
                      isActive && !prefersReducedMotion ? 'scale-[1.03]' : 'scale-100'
                    }`}
                  />
                )}
                {/* Measured Scrim for WCAG AA contrast on left-aligned copy */}
                <div className={`absolute inset-0 ${slide.scrimClass}`} />
                <div className="absolute inset-0 bg-slate-950/35 sm:hidden" />
                <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-slate-950/75 to-transparent" />
              </div>

              {/* Slide Copy & Actions */}
              <div className="relative z-10 px-5 sm:px-10 lg:px-12 pt-7 sm:pt-8 pb-24 sm:pb-24 max-w-[680px]">
                <p
                  className={`text-xs font-semibold uppercase tracking-[0.14em] ${slide.kickerColor}`}
                >
                  {slide.kicker}
                </p>

                {idx === 0 ? (
                  <h1 className="mt-3 text-[clamp(1.5rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-white text-balance">
                    {slide.headline}
                  </h1>
                ) : (
                  <h2 className="mt-3 text-[clamp(1.5rem,3.4vw,2.75rem)] font-bold leading-[1.12] tracking-tight text-white text-balance">
                    {slide.headline}
                  </h2>
                )}

                <p className="mt-3.5 text-sm sm:text-[15px] leading-relaxed text-slate-200 max-w-[54ch]">
                  {slide.description}
                </p>

                <div className="mt-5 sm:mt-6 flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    tabIndex={isActive ? 0 : -1}
                    onClick={slide.onPrimary}
                    className={`inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-normal sm:whitespace-nowrap text-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950 ${slide.primaryClass}`}
                  >
                    {slide.primaryLabel}
                    {renderPrimaryIcon(slide.primaryIcon)}
                  </button>

                  <button
                    type="button"
                    tabIndex={isActive ? 0 : -1}
                    onClick={slide.onSecondary}
                    className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 ring-1 ring-white/25 rounded-lg transition-colors whitespace-normal sm:whitespace-nowrap text-center shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-white/80 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-950"
                  >
                    {renderSecondaryIcon(slide.secondaryIcon)}
                    {slide.secondaryLabel}
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Bottom Editorial Selector & Controls Bar */}
        <div className="relative z-20 mt-auto border-t border-white/15 bg-slate-950/65 backdrop-blur-sm">
          <div className="flex items-stretch justify-between gap-1.5 sm:gap-2 px-3 sm:px-8 lg:px-10">
            {/* Slide Selector Tabs */}
            <div
              role="tablist"
              aria-label="Choose slide"
              className="flex flex-1 items-stretch gap-1.5 sm:gap-6 min-w-0"
            >
              {slides.map((slide, idx) => {
                const isActive = idx === activeIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => goToSlide(idx)}
                    className={`group relative flex-1 sm:flex-none py-3.5 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white/70 ${
                      isActive ? 'text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {/* Top Hairline Progress Indicator */}
                    <span
                      className="absolute inset-x-0 top-0 h-[2px] bg-white/15 overflow-hidden"
                      aria-hidden="true"
                    >
                      {isActive && (
                        <span
                          key={`${slide.id}-${progressKey}-${isAutoPlaying ? 'run' : 'hold'}`}
                          className={`block h-full w-full bg-white origin-left ${
                            isAutoPlaying ? 'hero-progress-run' : 'scale-x-100'
                          }`}
                        />
                      )}
                    </span>

                    <span className="flex items-baseline gap-1.5 sm:gap-2 whitespace-nowrap">
                      <span
                        className={`text-[11px] font-semibold font-mono tabular-nums ${
                          isActive ? 'text-white' : 'text-slate-500 group-hover:text-slate-300'
                        }`}
                      >
                        {slide.indexLabel}
                      </span>
                      <span className="hidden sm:inline text-xs font-medium tracking-wide">
                        {slide.shortLabel}
                      </span>
                      <span className="sm:hidden text-[11px] font-medium truncate">
                        {slide.mobileLabel ?? slide.shortLabel.split(' ')[0]}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Playback & Prev/Next Controls */}
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 py-2">
              {!prefersReducedMotion && (
                <button
                  type="button"
                  onClick={() => setUserPaused((p) => !p)}
                  aria-label={userPaused ? 'Resume auto-advance' : 'Pause auto-advance'}
                  className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
                >
                  {userPaused ? (
                    <Play className="w-3.5 h-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              )}

              <button
                type="button"
                onClick={handlePrev}
                aria-label="Previous slide"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="Next slide"
                className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-white/70"
              >
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

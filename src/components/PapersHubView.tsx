import React, { useMemo } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  FileText,
  History,
  Landmark,
  LayoutGrid,
  Play,
  Shield,
} from 'lucide-react';
import type {
  ActiveSession,
  ExamCategory,
  ExamPaper,
  ExamTestType,
} from '../types/exam';
import {
  formatDuration,
  getPaperCategory,
  getPaperTestType,
} from '../lib/storage';
import {
  EXAM_CATEGORY_LABELS,
  EXAM_TEST_TYPE_LIST,
} from '../data/blueprintPaper';
import type { PaperTestTypeFilter } from './ExamCategoryPageView';

import { HeroCarousel } from './HeroCarousel';
import { AstraDashboardStrip } from './AstraDashboardStrip';
import type {
  AstraAchievementProgress,
  AstraMissionProgress,
  AstraTab,
  WarriorProfile,
} from '../types/astra';

export type PaperSectionFilter = ExamCategory;
export type { PaperTestTypeFilter };

interface PapersHubViewProps {
  papers: ExamPaper[];
  activeSession: ActiveSession | null;
  attemptedCount?: number;
  onOpenExamPage: (category: ExamCategory, testType: PaperTestTypeFilter) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onExtractAttachedPdf: () => void;
  onOpenAttempted?: () => void;
  onOpenRanks?: () => void;
  warriorProfile?: WarriorProfile;
  dailyMissions?: AstraMissionProgress[];
  achievements?: AstraAchievementProgress[];
  onOpenAstra?: (tab: AstraTab) => void;
}

const TEST_TYPE_ICONS: Record<ExamTestType, React.ComponentType<{ className?: string }>> = {
  'full-mock': FileText,
  sectional: LayoutGrid,
  chapter: BookOpen,
  pyq: History,
};

export const PapersHubView: React.FC<PapersHubViewProps> = ({
  papers,
  activeSession,
  attemptedCount = 0,
  onOpenExamPage,
  onResumeSession,
  onDiscardSession,
  onExtractAttachedPdf,
  onOpenAttempted,
  onOpenRanks,
  warriorProfile,
  dailyMissions = [],
  achievements = [],
  onOpenAstra,
}) => {
  const totalQuestions = useMemo(
    () => papers.reduce((sum, p) => sum + p.questions.length, 0),
    [papers],
  );

  const countsByCategory = useMemo(() => {
    const emptyCounts = (): Record<ExamTestType, number> => ({
      'full-mock': 0,
      sectional: 0,
      chapter: 0,
      pyq: 0,
    });
    const result: Record<ExamCategory, { total: number; byType: Record<ExamTestType, number> }> = {
      'ap-si': { total: 0, byType: emptyCounts() },
      'ap-constable': { total: 0, byType: emptyCounts() },
      'tg-police': { total: 0, byType: emptyCounts() },
    };

    for (const p of papers) {
      const cat = getPaperCategory(p);
      const t = getPaperTestType(p);
      result[cat].total += 1;
      result[cat].byType[t] += 1;
    }

    return result;
  }, [papers]);

  const realSectionCountByCategory = useMemo(() => {
    const counts: Record<ExamCategory, number> = { 'ap-si': 0, 'ap-constable': 0, 'tg-police': 0 };
    for (const cat of ['ap-si', 'ap-constable', 'tg-police'] as ExamCategory[]) {
      const full = papers.find((p) => getPaperCategory(p) === cat && p.questions.length >= 20);
      if (full) {
        counts[cat] = new Set(full.questions.map((q) => q.section)).size;
      }
    }
    return counts;
  }, [papers]);

  const activeSessionCategory: ExamCategory | null = useMemo(() => {
    if (!activeSession) return null;
    const found = papers.find((p) => p.id === activeSession.paperId);
    return found ? getPaperCategory(found) : null;
  }, [activeSession, papers]);

  const examBoxes: Array<{
    id: ExamCategory;
    title: string;
    subtitle: string;
    description: string;
    ctaLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    accentBg: string;
    accentText: string;
    accentBorder: string;
    hoverBorder: string;
    ctaClass: string;
  }> = [
    {
      id: 'ap-si',
      title: EXAM_CATEGORY_LABELS['ap-si'],
      subtitle: '8 Sections · 200 Qs · 180 min · +1 / 0',
      description:
        'Open the dedicated AP SI Prelims page with full mocks (Mock Test - 7, 8, 9 & 10), 8 real subject sectional tests, chapter practice, and PYQs.',
      ctaLabel: 'Open AP SI Tests',
      icon: Award,
      accentBg: 'bg-blue-50',
      accentText: 'text-blue-700',
      accentBorder: 'border-blue-200',
      hoverBorder: 'hover:border-blue-400',
      ctaClass: 'bg-blue-700 hover:bg-blue-800 text-white',
    },
    {
      id: 'ap-constable',
      title: EXAM_CATEGORY_LABELS['ap-constable'],
      subtitle: '9 Sections · 200 Qs · 180 min · +1 / 0',
      description:
        'Open the dedicated AP Police Constable page with MT-10 & MT-11 full mocks (200 Qs each), 9 subject sectional tests, chapter drills, and PYQs.',
      ctaLabel: 'Open AP Constable Tests',
      icon: Shield,
      accentBg: 'bg-slate-100',
      accentText: 'text-slate-800',
      accentBorder: 'border-slate-300',
      hoverBorder: 'hover:border-slate-500',
      ctaClass: 'bg-slate-900 hover:bg-slate-800 text-white',
    },
    {
      id: 'tg-police',
      title: EXAM_CATEGORY_LABELS['tg-police'],
      subtitle: '8 Sections · 200 Qs · 180 min · +1 / −0.20',
      description:
        'Open the dedicated Telangana Police page with TG SI PRELIMS 2026 & TG CONSTABLE 2026 (200 Qs each), 8 subject sectional tests, chapter drills, and PYQs.',
      ctaLabel: 'Open TG Police Tests',
      icon: Landmark,
      accentBg: 'bg-emerald-50',
      accentText: 'text-emerald-700',
      accentBorder: 'border-emerald-200',
      hoverBorder: 'hover:border-emerald-400',
      ctaClass: 'bg-emerald-700 hover:bg-emerald-800 text-white',
    },
  ];

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      {/* Four-Slide Editorial Hero Carousel */}
      <HeroCarousel
        totalPapers={papers.length}
        totalQuestions={totalQuestions}
        tgPaperCount={countsByCategory['tg-police'].total}
        apConstableCount={countsByCategory['ap-constable'].total}
        attemptedCount={attemptedCount}
        onOpenExamPage={onOpenExamPage}
        onExtractAttachedPdf={onExtractAttachedPdf}
        onOpenAttempted={() =>
          onOpenAttempted ? onOpenAttempted() : onOpenExamPage('ap-constable', 'all')
        }
        onOpenRanks={() => (onOpenRanks ? onOpenRanks() : onOpenExamPage('ap-si', 'all'))}
        onOpenAstra={onOpenAstra}
      />

      {/* Resume Active Session Banner */}
      {activeSession && (
        <div className="mt-6 bg-amber-50 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
              <Play className="w-4 h-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-semibold text-amber-950">
                Unfinished test: {activeSession.paperTitle}
              </p>
              <p className="text-xs text-amber-800 mt-0.5 font-mono tabular-nums">
                {activeSessionCategory
                  ? `${EXAM_CATEGORY_LABELS[activeSessionCategory]} · `
                  : ''}
                {formatDuration(activeSession.remainingSeconds)} remaining ·{' '}
                {
                  Object.values(activeSession.responses).filter(
                    (r) => r.selectedOptionIndex !== null,
                  ).length
                }
                /{activeSession.questionOrder.length} answered
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 shrink-0 w-full sm:w-auto">
            <button
              onClick={onDiscardSession}
              className="px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 rounded-lg transition-colors"
            >
              Discard
            </button>
            <button
              onClick={onResumeSession}
              className="inline-flex items-center gap-1.5 px-4 py-1.5 text-xs font-semibold text-white bg-amber-700 hover:bg-amber-800 rounded-lg transition-colors"
            >
              Resume Test
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}

      {/* Rise of Astra Progression Strip */}
      {warriorProfile && onOpenAstra && (
        <AstraDashboardStrip
          profile={warriorProfile}
          completedTests={Math.max(attemptedCount, warriorProfile.completedTests)}
          dailyMissions={dailyMissions}
          achievements={achievements}
          onOpenAstra={onOpenAstra}
        />
      )}

      {/* Three Dedicated Exam Boxes */}
      <section aria-label="Exam sections" className="mt-7 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {examBoxes.map((box) => {
          const Icon = box.icon;
          const catStats = countsByCategory[box.id];
          const realSectionCount = realSectionCountByCategory[box.id];

          return (
            <div
              key={box.id}
              onClick={() => onOpenExamPage(box.id, 'all')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onOpenExamPage(box.id, 'all');
                }
              }}
              role="button"
              tabIndex={0}
              className={`group text-left bg-white border ${box.accentBorder} ${box.hoverBorder} rounded-2xl p-4 sm:p-6 transition-all cursor-pointer flex flex-col justify-between gap-5 sm:gap-6 focus:outline-none focus:ring-2 focus:ring-blue-600 focus:ring-offset-2`}
            >
              <div>
                <div className="flex items-start justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${box.accentBg} ${box.accentText}`}
                    >
                      <Icon className="w-6 h-6" aria-hidden="true" />
                    </div>
                    <div className="min-w-0">
                      <h2 className="text-xl font-bold text-slate-900 group-hover:text-blue-700 transition-colors">
                        {box.title}
                      </h2>
                      <p className="text-xs font-medium text-slate-500 mt-0.5">{box.subtitle}</p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-2xl font-bold text-slate-900 font-mono tabular-nums leading-none">
                      {catStats.total}
                    </p>
                    <p className="text-[11px] font-medium text-slate-500 mt-1">
                      {catStats.total === 1 ? 'paper' : 'papers'}
                    </p>
                  </div>
                </div>

                <p className="mt-4 text-sm text-slate-600 leading-relaxed">{box.description}</p>

                {/* 4 Clickable Sub-Section Mini-Cards */}
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {EXAM_TEST_TYPE_LIST.map((item) => {
                    const t = item.id;
                    const SubIcon = TEST_TYPE_ICONS[t];
                    const savedCount = catStats.byType[t];
                    const displayCount =
                      t === 'sectional' && savedCount === 0 && realSectionCount > 0
                        ? realSectionCount
                        : savedCount;
                    const helperLabel =
                      t === 'sectional' && savedCount === 0 && realSectionCount > 0
                        ? 'ready'
                        : savedCount === 1
                          ? 'paper'
                          : 'papers';

                    return (
                      <button
                        key={t}
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onOpenExamPage(box.id, t);
                        }}
                        className="text-left rounded-xl border border-slate-200 bg-slate-50/70 hover:bg-white hover:border-blue-400 p-3 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-1.5">
                          <SubIcon className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                          <span className="text-sm font-bold text-slate-900 font-mono tabular-nums">
                            {displayCount}
                          </span>
                        </div>
                        <p className="mt-2 text-xs font-semibold text-slate-800 truncate">
                          {item.short}
                        </p>
                        <p className="text-[11px] text-slate-500 leading-tight mt-0.5">
                          {helperLabel}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <span className="text-xs font-medium text-slate-500">
                  Dedicated {box.title} workspace
                </span>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenExamPage(box.id, 'all');
                  }}
                  className={`inline-flex items-center justify-center gap-2 w-full sm:w-auto px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors ${box.ctaClass}`}
                >
                  {box.ctaLabel}
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          );
        })}
      </section>

      {/* Summary Strip */}
      <section className="mt-7 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Saved Papers</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {papers.length}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">AP SI Papers</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {countsByCategory['ap-si'].total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">AP Constable Papers</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {countsByCategory['ap-constable'].total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">TG Police Papers</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {countsByCategory['tg-police'].total}
          </p>
        </div>
        <div className="col-span-2 sm:col-span-1 bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Question Bank Total</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {totalQuestions}
          </p>
        </div>
      </section>
    </main>
  );
};

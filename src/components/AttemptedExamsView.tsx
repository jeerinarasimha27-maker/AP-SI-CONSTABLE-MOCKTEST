import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  ClipboardCheck,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type {
  CompletedAttempt,
  ExamCategory,
  ExamPaper,
  ExamTestType,
} from '../types/exam';
import { computeAttemptAnalytics } from '../lib/analytics';
import {
  formatCompactTime,
  getAttemptCategory,
  getAttemptTestType,
} from '../lib/storage';
import { EXAM_CATEGORY_LABELS } from '../data/blueprintPaper';

export type AttemptTypeFilter = 'all' | ExamTestType | 'drill';
export type AttemptCategoryFilter = 'all' | ExamCategory;

interface AttemptedExamsViewProps {
  papers: ExamPaper[];
  attempts: CompletedAttempt[];
  initialCategory?: AttemptCategoryFilter;
  onBackToExams: () => void;
  onViewAttempt: (attempt: CompletedAttempt) => void;
  onViewSolutions: (attempt: CompletedAttempt) => void;
  onRetakeMistakes: (attempt: CompletedAttempt) => void;
  onDeleteAttempt: (attemptId: string) => void;
}

const TYPE_LABELS: Record<AttemptTypeFilter, string> = {
  all: 'All Attempts',
  'full-mock': 'Full Mock',
  sectional: 'Sectional',
  chapter: 'Chapter',
  pyq: 'PYQ',
  drill: 'Missed Drill',
};

export const AttemptedExamsView: React.FC<AttemptedExamsViewProps> = ({
  papers,
  attempts,
  initialCategory = 'all',
  onBackToExams,
  onViewAttempt,
  onViewSolutions,
  onRetakeMistakes,
  onDeleteAttempt,
}) => {
  const [categoryFilter, setCategoryFilter] = useState<AttemptCategoryFilter>(initialCategory);
  const [typeFilter, setTypeFilter] = useState<AttemptTypeFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const enriched = useMemo(
    () =>
      attempts.map((attempt) => ({
        attempt,
        category: getAttemptCategory(attempt, papers),
        testType: getAttemptTestType(attempt, papers),
        stats: computeAttemptAnalytics(attempt),
      })),
    [attempts, papers],
  );

  const summary = useMemo(() => {
    const fullCount = enriched.filter((e) => e.testType === 'full-mock').length;
    const sectionalCount = enriched.filter((e) => e.testType === 'sectional').length;
    const avgAccuracy =
      enriched.length === 0
        ? null
        : Math.round(
            enriched.reduce((sum, e) => sum + e.stats.accuracy, 0) / enriched.length,
          );
    return { total: enriched.length, fullCount, sectionalCount, avgAccuracy };
  }, [enriched]);

  const typeCounts = useMemo(() => {
    const byCat =
      categoryFilter === 'all'
        ? enriched
        : enriched.filter((e) => e.category === categoryFilter);
    const counts: Record<AttemptTypeFilter, number> = {
      all: byCat.length,
      'full-mock': 0,
      sectional: 0,
      chapter: 0,
      pyq: 0,
      drill: 0,
    };
    for (const item of byCat) {
      counts[item.testType] += 1;
    }
    return counts;
  }, [enriched, categoryFilter]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return enriched.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (typeFilter !== 'all' && item.testType !== typeFilter) return false;
      if (q) {
        const hay = `${item.attempt.paperTitle} ${item.attempt.candidateName ?? ''} ${item.attempt.subjectTag ?? ''} ${EXAM_CATEGORY_LABELS[item.category]} ${TYPE_LABELS[item.testType]}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [enriched, categoryFilter, typeFilter, searchQuery]);

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      {/* Header */}
      <div className="pb-6 border-b border-slate-200">
        <button
          type="button"
          onClick={onBackToExams}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700 transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to All Exams
        </button>

        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
              <ClipboardCheck className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Attempted Exams
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Every completed Full Mock, Sectional Test, Chapter Test, PYQ, and Retry Drill is
                stored here with full analytics and solutions.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Summary Strip */}
      <section className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Total Completed</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.total}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Full Mock Tests</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.fullCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Sectional Tests</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.sectionalCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <p className="text-xs font-medium text-slate-500">Average Accuracy</p>
          <p className="mt-1 text-2xl font-bold text-slate-900 font-mono tabular-nums">
            {summary.avgAccuracy === null ? '—' : `${summary.avgAccuracy}%`}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="mt-6 flex flex-col gap-4 pb-5 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto w-fit">
            {(
              [
                ['all', 'All Exams'],
                ['ap-si', 'AP SI'],
                ['ap-constable', 'AP Constable'],
                ['tg-police', 'TG Police'],
              ] as const
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCategoryFilter(id)}
                className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  categoryFilter === id
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="relative">
            <Search
              className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exam, subject, or name…"
              className="pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(
            ['all', 'full-mock', 'sectional', 'chapter', 'pyq', 'drill'] as const
          ).map((t) => {
            const active = typeFilter === t;
            const count = typeCounts[t];
            if (t !== 'all' && t !== 'full-mock' && t !== 'sectional' && count === 0) {
              return null;
            }
            return (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  active
                    ? 'border-blue-700 bg-blue-700 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                }`}
              >
                <span>{TYPE_LABELS[t]}</span>
                <span
                  className={`font-mono tabular-nums ${
                    active ? 'text-blue-100' : 'text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Attempts List */}
      <section className="mt-6">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-10 text-center">
            <p className="text-sm font-semibold text-slate-800">
              {attempts.length === 0
                ? 'No attempted exams yet'
                : 'No attempts match your filter'}
            </p>
            <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
              {attempts.length === 0
                ? 'Complete any AP SI or AP Constable mock test or sectional test. Its full analytics report and solutions will be saved here automatically.'
                : 'Try switching the exam filter or test type tab above to see more completed attempts.'}
            </p>
            {attempts.length === 0 && (
              <button
                type="button"
                onClick={onBackToExams}
                className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
              >
                Go to Exam Boxes
              </button>
            )}
          </div>
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[680px] text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <th className="py-3 px-4">Exam / Paper</th>
                    <th className="py-3 px-4">Category &amp; Type</th>
                    <th className="py-3 px-4">Score</th>
                    <th className="py-3 px-4">Accuracy</th>
                    <th className="py-3 px-4">C / W / S</th>
                    <th className="py-3 px-4">Time</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {filtered.map(({ attempt, category, testType, stats }) => {
                    const dateStr = new Date(attempt.completedAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    });
                    return (
                      <tr key={attempt.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-medium text-slate-900">{attempt.paperTitle}</div>
                          <div className="text-xs text-slate-500 mt-0.5">
                            {attempt.candidateName ? `${attempt.candidateName} · ` : ''}
                            {dateStr}
                          </div>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600">
                          <div className="font-medium text-slate-800">
                            {EXAM_CATEGORY_LABELS[category]}
                          </div>
                          <div>{TYPE_LABELS[testType]}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums font-semibold text-slate-900 whitespace-nowrap">
                          {stats.netScore} / {stats.maxScore}
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-slate-700 whitespace-nowrap">
                          {Math.round(stats.accuracy)}%
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs whitespace-nowrap">
                          <span className="text-emerald-700 font-medium">{stats.correct}</span>
                          {' / '}
                          <span className="text-rose-700 font-medium">{stats.incorrect}</span>
                          {' / '}
                          <span className="text-slate-500">{stats.unattempted}</span>
                        </td>
                        <td className="py-3.5 px-4 font-mono tabular-nums text-xs text-slate-600 whitespace-nowrap">
                          {formatCompactTime(attempt.timeTakenSeconds)}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onViewAttempt(attempt)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors"
                            >
                              <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                              Analysis
                            </button>
                            <button
                              type="button"
                              onClick={() => onViewSolutions(attempt)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-md transition-colors"
                            >
                              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                              Solutions
                            </button>
                            {stats.incorrect + stats.unattempted > 0 && (
                              <button
                                type="button"
                                onClick={() => onRetakeMistakes(attempt)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md transition-colors"
                                title="Retry incorrect and skipped questions"
                              >
                                <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                                Retry
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => onDeleteAttempt(attempt.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors"
                              aria-label="Delete attempt"
                            >
                              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>
    </main>
  );
};

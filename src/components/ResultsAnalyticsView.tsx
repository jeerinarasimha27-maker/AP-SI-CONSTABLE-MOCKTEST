import React, { useEffect, useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Download,
  Lightbulb,
  Loader2,
  MinusCircle,
  Printer,
  RotateCcw,
  Search,
  TrendingUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import type {
  CompletedAttempt,
  DetailedExplanation,
  LeaderboardEntry,
  PerformanceBand,
  Question,
} from '../types/exam';
import { buildScorecardCsv, computeAttemptAnalytics, round2 } from '../lib/analytics';
import { subscribeLeaderboard } from '../lib/db';
import { formatCompactTime } from '../lib/storage';
import { QuestionDiagram } from './QuestionDiagram';
import type { AstraTab, XpBreakdown } from '../types/astra';
import { calculateXpBreakdown, formatXp, summarizeAttemptForXp } from '../lib/astraEngine';
import { Sparkles } from 'lucide-react';

interface ResultsAnalyticsViewProps {
  attempt: CompletedAttempt;
  allAttempts: CompletedAttempt[];
  currentUserId?: string | null;
  authReady?: boolean;
  onViewLeaderboard?: (paperId: string) => void;
  onViewSolutions?: (paperId: string) => void;
  onSelectAttempt: (att: CompletedAttempt) => void;
  onRetakeMistakes: (att: CompletedAttempt) => void;
  onRetakeFullPaper: (paperId: string) => void;
  onBackToPapers: () => void;
  xpBreakdown?: XpBreakdown | null;
  onOpenAstra?: (tab: AstraTab) => void;
}

type ResultTab = 'scorecard' | 'strengths' | 'mistakes';
type MistakeFilter = 'all' | 'incorrect' | 'unattempted' | 'correct' | 'marked' | 'slow';

const OPT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function bandTextClass(band: PerformanceBand): string {
  switch (band) {
    case 'Strong':
      return 'text-emerald-700 font-semibold';
    case 'Moderate':
      return 'text-amber-700 font-semibold';
    case 'Weak':
      return 'text-red-700 font-semibold';
    default:
      return 'text-slate-500 font-medium';
  }
}

export const ResultsAnalyticsView: React.FC<ResultsAnalyticsViewProps> = ({
  attempt,
  allAttempts,
  currentUserId = null,
  authReady = false,
  onViewLeaderboard,
  onViewSolutions,
  onSelectAttempt,
  onRetakeMistakes,
  onRetakeFullPaper,
  onBackToPapers,
  xpBreakdown,
  onOpenAstra,
}) => {
  const [activeTab, setActiveTab] = useState<ResultTab>('scorecard');
  const [mistakeFilter, setMistakeFilter] = useState<MistakeFilter>('incorrect');
  const [sectionFilter, setSectionFilter] = useState<string>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [deepExplanations, setDeepExplanations] = useState<Record<string, DetailedExplanation>>({});
  const [loadingExplainId, setLoadingExplainId] = useState<string | null>(null);
  const [explainErrors, setExplainErrors] = useState<Record<string, string>>({});
  const [leaderboardEntries, setLeaderboardEntries] = useState<LeaderboardEntry[]>([]);

  const analytics = useMemo(() => computeAttemptAnalytics(attempt), [attempt]);

  const effectiveXp = useMemo<XpBreakdown>(() => {
    if (xpBreakdown) return xpBreakdown;
    const s = summarizeAttemptForXp(attempt);
    return calculateXpBreakdown({
      correct: s.correct,
      incorrect: s.incorrect,
      unattempted: s.unattempted,
      accuracy: s.accuracy,
      consecutiveBlocks: s.consecutiveBlocks,
      bestConsecutiveCorrect: s.bestConsecutiveCorrect,
      awardSevenDayStreak: false,
      isMockCompletion: true,
    });
  }, [xpBreakdown, attempt]);

  useEffect(() => {
    if (!authReady || !currentUserId || attempt.isMistakeDrill) {
      setLeaderboardEntries([]);
      return;
    }
    const unsub = subscribeLeaderboard(attempt.paperId, (entries) => {
      setLeaderboardEntries(entries);
    });
    return unsub;
  }, [authReady, currentUserId, attempt.paperId, attempt.isMistakeDrill]);

  const rankSummary = useMemo(() => {
    if (leaderboardEntries.length === 0) return null;
    const idx = leaderboardEntries.findIndex((e) => e.id === attempt.id);
    if (idx < 0) return { rank: null as number | null, total: leaderboardEntries.length, percentile: null as number | null };
    const total = leaderboardEntries.length;
    const rank = idx + 1;
    const percentile = total > 1 ? Math.round(((total - rank) / (total - 1)) * 1000) / 10 : 100;
    return { rank, total, percentile };
  }, [leaderboardEntries, attempt.id]);

  const outcomeData = useMemo(
    () => [
      { name: 'Correct', value: analytics.correct, color: '#047857' },
      { name: 'Incorrect', value: analytics.incorrect, color: '#b91c1c' },
      { name: 'Unattempted', value: analytics.unattempted, color: '#94a3b8' },
    ],
    [analytics.correct, analytics.incorrect, analytics.unattempted],
  );

  const sectionChartData = useMemo(
    () =>
      analytics.sections.map((s) => ({
        name: s.section.length > 16 ? `${s.section.slice(0, 15)}…` : s.section,
        fullName: s.section,
        accuracy: s.accuracy,
        netScore: s.netScore,
        maxScore: s.maxScore,
        fill:
          s.band === 'Strong'
            ? '#047857'
            : s.band === 'Moderate'
              ? '#b45309'
              : s.band === 'Weak'
                ? '#b91c1c'
                : '#94a3b8',
      })),
    [analytics.sections],
  );

  const filteredQuestions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const slowThreshold = Math.max(25, analytics.avgTimePerQuestion * 1.25);

    return attempt.questionsSnapshot.filter((q) => {
      if (sectionFilter !== 'ALL' && q.section !== sectionFilter) return false;
      const resp = attempt.responses[q.id];
      const sel = resp?.selectedOptionIndex ?? null;
      const isCorrect = sel === q.correctOptionIndex;
      const isIncorrect = sel !== null && !isCorrect;
      const isUnattempted = sel === null;
      const isMarked = Boolean(resp?.markedForReview);
      const isSlow = (resp?.timeSpentSeconds ?? 0) > slowThreshold;

      if (mistakeFilter === 'incorrect' && !isIncorrect) return false;
      if (mistakeFilter === 'unattempted' && !isUnattempted) return false;
      if (mistakeFilter === 'correct' && !isCorrect) return false;
      if (mistakeFilter === 'marked' && !isMarked) return false;
      if (mistakeFilter === 'slow' && !isSlow) return false;

      if (query) {
        const hay = `${q.questionNumber} ${q.section} ${q.topic} ${q.text}`.toLowerCase();
        if (!hay.includes(query)) return false;
      }
      return true;
    });
  }, [attempt, sectionFilter, mistakeFilter, searchQuery, analytics.avgTimePerQuestion]);

  const handleDownloadCsv = () => {
    const csv = buildScorecardCsv(attempt, analytics);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const safeName = attempt.paperTitle.replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    a.download = `${safeName}-scorecard.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRequestDeepExplanation = async (q: Question) => {
    setLoadingExplainId(q.id);
    setExplainErrors((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const resp = attempt.responses[q.id];
      const res = await fetch('/api/explain-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: q.text,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          selectedOptionIndex: resp?.selectedOptionIndex ?? null,
          section: q.section,
          topic: q.topic,
        }),
      });
      const data = (await res.json()) as DetailedExplanation & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Could not generate detailed explanation.');
      }
      setDeepExplanations((prev) => ({ ...prev, [q.id]: data }));
    } catch (err) {
      setExplainErrors((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Explanation request failed.',
      }));
    } finally {
      setLoadingExplainId(null);
    }
  };

  const completedDate = new Date(attempt.completedAt).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  const missedTotal = analytics.incorrect + analytics.unattempted;

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <button
            onClick={onBackToPapers}
            className="no-print inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            Back to Attempted Exams
          </button>
          <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
            <span>{attempt.isBlueprintSample ? 'Demo Blueprint Report' : 'Mock Test Report'}</span>
            {attempt.candidateName && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-semibold text-slate-800">{attempt.candidateName}</span>
              </>
            )}
            {attempt.rollNumber && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">{attempt.rollNumber}</span>
              </>
            )}
            {attempt.isMistakeDrill && (
              <>
                <span aria-hidden="true">·</span>
                <span>Targeted Mistake Drill</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span>{completedDate}</span>
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {attempt.paperTitle}
          </h1>
          {rankSummary && rankSummary.rank !== null && (
            <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs">
              <span className="inline-flex items-center gap-1.5 font-semibold text-blue-700 font-mono tabular-nums">
                <Trophy className="w-3.5 h-3.5" aria-hidden="true" />
                Rank #{rankSummary.rank} of {rankSummary.total}
              </span>
              <span className="text-slate-600 font-mono tabular-nums">
                {rankSummary.percentile}% percentile
              </span>
              {onViewLeaderboard && (
                <button
                  type="button"
                  onClick={() => onViewLeaderboard(attempt.paperId)}
                  className="no-print text-blue-700 font-semibold hover:underline"
                >
                  View Full Leaderboard
                </button>
              )}
            </div>
          )}
        </div>

        <div className="no-print flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          {allAttempts.length > 1 && (
            <select
              value={attempt.id}
              onChange={(e) => {
                const found = allAttempts.find((a) => a.id === e.target.value);
                if (found) onSelectAttempt(found);
              }}
              aria-label="Switch attempt"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white w-full sm:w-auto sm:max-w-[200px] truncate"
            >
              {allAttempts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.paperTitle} ({computeAttemptAnalytics(a).netScore} pts)
                </option>
              ))}
            </select>
          )}
          <button
            onClick={handleDownloadCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            CSV
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            Print
          </button>
          {onViewSolutions && (
            <button
              type="button"
              onClick={() => onViewSolutions(attempt.paperId)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 rounded-lg whitespace-nowrap transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
              View Solutions
            </button>
          )}
          {missedTotal > 0 && (
            <button
              onClick={() => onRetakeMistakes(attempt)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              Retake {missedTotal} Missed
            </button>
          )}
        </div>
      </div>

      {/* Executive KPI Strip */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4 sm:gap-6 py-5 sm:py-7 border-b border-slate-200">
        <div>
          <span className="text-xs font-medium text-slate-500">Net Score</span>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.netScore}
            <span className="text-sm font-normal text-slate-500"> / {analytics.maxScore}</span>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-600">
            {analytics.percentage}% overall
          </span>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Positive / Penalty</span>
          <div className="mt-1 text-xl font-bold font-mono tabular-nums">
            <span className="text-emerald-700">+{analytics.positiveMarks}</span>
            <span className="mx-1.5 text-slate-300">/</span>
            <span className="text-red-700">−{analytics.negativeMarks}</span>
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            +{attempt.pattern.marksPerCorrect} / −{Math.abs(attempt.pattern.negativeMarks)} rule
          </span>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Accuracy</span>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.accuracy}%
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {analytics.correct} of {analytics.attempted} attempted
          </span>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Attempt Rate</span>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.attemptRate}%
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {analytics.unattempted} skipped
          </span>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Time Taken</span>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {formatCompactTime(analytics.timeTakenSeconds)}
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            of {formatCompactTime(analytics.durationAllottedSeconds)}
          </span>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Avg Time / Q</span>
          <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {analytics.avgTimePerQuestion}s
          </div>
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {analytics.avgTimePerAttempted}s on attempted
          </span>
        </div>
      </section>

      {/* Rise of Astra XP Earned Strip */}
      <section
        aria-label="XP earned breakdown"
        className="mt-5 rounded-xl border border-[#2D2A5E] bg-gradient-to-r from-[#0B1026] via-[#17163E] to-[#27154B] text-slate-100 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
      >
        <div>
          <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C451]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Rise of Astra XP Breakdown
          </p>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-white">
            {formatXp(effectiveXp.totalXpDelta)}
          </p>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-xs font-mono tabular-nums text-slate-300">
            <span className="text-emerald-400">
              {effectiveXp.correct} right (+{effectiveXp.correctXp})
            </span>
            <span className="text-rose-400">
              {effectiveXp.incorrect} wrong ({effectiveXp.wrongXp})
            </span>
            <span>Completion (+{effectiveXp.completionBonus})</span>
            {effectiveXp.accuracyBonus > 0 && (
              <span className="text-[#38BDF8]">
                Accuracy bonus (+{effectiveXp.accuracyBonus})
              </span>
            )}
            {effectiveXp.consecutiveBonus > 0 && (
              <span className="text-[#C084FC]">
                5-streak ×{effectiveXp.consecutiveBlocks} (+{effectiveXp.consecutiveBonus})
              </span>
            )}
            {effectiveXp.sevenDayStreakBonus > 0 && (
              <span className="text-[#F5C451]">
                7-day streak (+{effectiveXp.sevenDayStreakBonus})
              </span>
            )}
          </div>
        </div>
        {onOpenAstra && (
          <button
            type="button"
            onClick={() => onOpenAstra('journey')}
            className="no-print px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] transition-colors shrink-0 w-fit"
          >
            View Warrior Journey
          </button>
        )}
      </section>

      {/* Tabs */}
      <div className="no-print mt-6 flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto w-fit">
        {(
          [
            { id: 'scorecard', label: 'Subject Scorecard' },
            {
              id: 'strengths',
              label: `Strong & Weak (${analytics.weakAreas.length} Weak)`,
            },
            {
              id: 'mistakes',
              label: `Mistake Analysis (${missedTotal})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-semibold rounded-md transition-colors whitespace-nowrap ${
              activeTab === tab.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: SUBJECT SCORECARD */}
      {activeTab === 'scorecard' && (
        <div className="mt-8 space-y-8">
          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            <div className="lg:col-span-8 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="text-base font-semibold text-slate-900">
                Subject-wise Accuracy (%)
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Green ≥ 75% (Strong) · Amber 50–74% (Moderate) · Red &lt; 50% (Weak)
              </p>
              <div className="mt-4 h-[290px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={sectionChartData}
                    margin={{ top: 8, right: 16, left: 0, bottom: 42 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                    <XAxis
                      dataKey="name"
                      tick={{ fontSize: 11, fill: '#475569' }}
                      angle={-25}
                      textAnchor="end"
                      interval={0}
                      height={56}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: '#475569' }}
                      tickFormatter={(v) => `${v}%`}
                    />
                    <Tooltip
                      formatter={(val, _name, props) => [
                        `${val}% (Score: ${props.payload.netScore}/${props.payload.maxScore})`,
                        props.payload.fullName,
                      ]}
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="accuracy" radius={[4, 4, 0, 0]} maxBarSize={44}>
                      {sectionChartData.map((entry, idx) => (
                        <Cell key={idx} fill={entry.fill} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-base font-semibold text-slate-900">Response Breakdown</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Distribution across {analytics.totalQuestions} total questions
                </p>
              </div>
              <div className="h-[190px] w-full mt-2">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={outcomeData.filter((d) => d.value > 0)}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={52}
                      outerRadius={78}
                      paddingAngle={2}
                    >
                      {outcomeData
                        .filter((d) => d.value > 0)
                        .map((entry, idx) => (
                          <Cell key={idx} fill={entry.color} />
                        ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-3 border-t border-slate-100 text-center text-xs">
                <div>
                  <span className="text-emerald-700 font-semibold block">Correct</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums text-sm">
                    {analytics.correct}
                  </span>
                </div>
                <div>
                  <span className="text-red-700 font-semibold block">Wrong</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums text-sm">
                    {analytics.incorrect}
                  </span>
                </div>
                <div>
                  <span className="text-slate-600 font-semibold block">Skipped</span>
                  <span className="font-mono font-bold text-slate-900 tabular-nums text-sm">
                    {analytics.unattempted}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Subject Scorecard Table */}
          <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
            <div className="px-4 sm:px-6 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Subject-wise Detailed Scorecard
                </h2>
                <p className="text-xs text-slate-500">
                  Click any subject row to inspect its questions in Mistake Analysis.
                </p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[700px] text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Subject / Section</th>
                    <th className="px-3 py-3 text-right">Qs</th>
                    <th className="px-3 py-3 text-right">Correct</th>
                    <th className="px-3 py-3 text-right">Wrong</th>
                    <th className="px-3 py-3 text-right">Skipped</th>
                    <th className="px-3 py-3 text-right">Positive</th>
                    <th className="px-3 py-3 text-right">Penalty</th>
                    <th className="px-3 py-3 text-right">Net Score</th>
                    <th className="px-3 py-3 text-right">Accuracy</th>
                    <th className="px-3 py-3 text-right">Avg Time</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {analytics.sections.map((s) => (
                    <tr
                      key={s.section}
                      onClick={() => {
                        setSectionFilter(s.section);
                        setMistakeFilter('all');
                        setActiveTab('mistakes');
                      }}
                      className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                    >
                      <td className="px-4 py-3 font-medium text-slate-900">{s.section}</td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-700">
                        {s.total}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700 font-medium">
                        {s.correct}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-red-700 font-medium">
                        {s.incorrect}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-500">
                        {s.unattempted}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700">
                        +{s.positiveMarks}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-red-700">
                        −{s.negativeMarks}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {s.netScore}/{s.maxScore}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800">
                        {s.attempted > 0 ? `${s.accuracy}%` : '—'}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                        {s.avgTimePerQuestion}s
                      </td>
                      <td className={`px-4 py-3 text-xs whitespace-nowrap ${bandTextClass(s.band)}`}>
                        {s.band}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-300 bg-slate-50 font-semibold text-sm">
                  <tr>
                    <td className="px-4 py-3 text-slate-900">Total</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {analytics.totalQuestions}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700">
                      {analytics.correct}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-red-700">
                      {analytics.incorrect}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-600">
                      {analytics.unattempted}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-emerald-700">
                      +{analytics.positiveMarks}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-red-700">
                      −{analytics.negativeMarks}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-900">
                      {analytics.netScore}/{analytics.maxScore}
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {analytics.accuracy}%
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums">
                      {analytics.avgTimePerQuestion}s
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600">{analytics.percentage}%</td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: STRONG & WEAK AREAS */}
      {activeTab === 'strengths' && (
        <div className="mt-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
            {/* Strong Areas */}
            <section className="rounded-xl border border-emerald-200 bg-white p-4 sm:p-6">
              <div className="flex items-center gap-2 text-emerald-800">
                <TrendingUp className="w-5 h-5" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  Strong Areas ({analytics.strongAreas.length})
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Topics with 75% or higher accuracy on attempted questions.
              </p>

              {analytics.strongAreas.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No topic reached 75% accuracy yet. Review missed concepts to build strongholds.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {analytics.strongAreas.map((t) => (
                    <li
                      key={`${t.section}-${t.topic}`}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{t.topic}</p>
                        <p className="text-xs text-slate-500 truncate">{t.section}</p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <span className="text-sm font-semibold text-emerald-700 block">
                          {t.accuracy}%
                        </span>
                        <span className="text-[11px] text-slate-500">
                          {t.correct}/{t.total} · {t.avgTimeSeconds}s
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Weak Areas */}
            <section className="rounded-xl border border-red-200 bg-white p-4 sm:p-6">
              <div className="flex items-center gap-2 text-red-800">
                <AlertTriangle className="w-5 h-5" aria-hidden="true" />
                <h2 className="text-base font-bold">
                  Weak & Unattempted Areas ({analytics.weakAreas.length})
                </h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Topics below 50% accuracy or skipped completely, sorted by recoverable marks.
              </p>

              {analytics.weakAreas.length === 0 ? (
                <p className="mt-4 text-sm text-emerald-700 font-medium">
                  No weak topics detected on this attempt.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {analytics.weakAreas.map((t) => (
                    <li
                      key={`${t.section}-${t.topic}`}
                      className="py-3 flex items-center justify-between gap-4"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{t.topic}</p>
                        <p className="text-xs text-slate-500 truncate">
                          {t.section} · {t.band}
                        </p>
                      </div>
                      <div className="text-right font-mono tabular-nums shrink-0">
                        <span className="text-sm font-semibold text-red-700 block">
                          {t.attempted > 0 ? `${t.accuracy}%` : 'Skipped'}
                        </span>
                        <span className="text-[11px] text-slate-500">
                          +{t.recoverableMarks} marks recoverable
                        </span>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Priority Fix Table + Time Traps */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <section className="lg:col-span-7 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">
                Highest-Impact Revision Priorities
              </h2>
              <p className="mt-1 text-xs text-slate-600">
                Includes both missed marks and negative penalties you recover by fixing these
                topics first.
              </p>
              <div className="mt-4 overflow-x-auto">
                <table className="w-full min-w-[440px] text-left text-sm">
                  <thead className="border-b border-slate-200 text-xs font-semibold text-slate-500">
                    <tr>
                      <th className="py-2 pr-3">Topic</th>
                      <th className="py-2 px-2 text-right">Wrong</th>
                      <th className="py-2 px-2 text-right">Skipped</th>
                      <th className="py-2 pl-2 text-right">Marks Recoverable</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {analytics.priorityFixes.map((t) => (
                      <tr key={`${t.section}-${t.topic}`}>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-slate-900">{t.topic}</div>
                          <div className="text-xs text-slate-500">{t.section}</div>
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-red-700">
                          {t.incorrect}
                        </td>
                        <td className="py-2.5 px-2 text-right font-mono tabular-nums text-slate-600">
                          {t.unattempted}
                        </td>
                        <td className="py-2.5 pl-2 text-right font-mono tabular-nums font-semibold text-blue-700">
                          +{t.recoverableMarks}
                        </td>
                      </tr>
                    ))}
                    {analytics.priorityFixes.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-6 text-center text-emerald-700 font-medium">
                          Perfect score — zero recoverable marks left.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="lg:col-span-5 rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <div className="flex items-center gap-2 text-amber-800">
                <Clock className="w-4 h-4" aria-hidden="true" />
                <h2 className="text-base font-bold text-slate-900">Time Traps</h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Topics where you spent above-average time and still lost marks or skipped.
              </p>

              {analytics.timeTraps.length === 0 ? (
                <p className="mt-4 text-sm text-slate-500">
                  No major time traps flagged on this attempt.
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-slate-100">
                  {analytics.timeTraps.map((t) => (
                    <li
                      key={`${t.section}-${t.topic}`}
                      className="py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{t.topic}</p>
                        <p className="text-xs text-slate-500 truncate">{t.section}</p>
                      </div>
                      <span className="font-mono tabular-nums text-xs font-semibold text-amber-800 shrink-0">
                        {t.avgTimeSeconds}s / Q
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              {analytics.moderateAreas.length > 0 && (
                <div className="mt-6 pt-5 border-t border-slate-200">
                  <h3 className="text-xs font-semibold text-slate-700">
                    Developing Areas (50–74% accuracy)
                  </h3>
                  <div className="mt-2 space-y-1.5 text-xs text-slate-600">
                    {analytics.moderateAreas.map((t) => (
                      <div
                        key={`${t.section}-${t.topic}`}
                        className="flex items-center justify-between gap-2"
                      >
                        <span className="truncate">{t.topic}</span>
                        <span className="font-mono tabular-nums text-amber-700 shrink-0">
                          {t.accuracy}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: MISTAKE ANALYSIS */}
      {activeTab === 'mistakes' && (
        <div className="mt-8">
          {/* Filter Controls */}
          <div className="no-print flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto">
              {(
                [
                  { id: 'incorrect', label: `Wrong (${analytics.incorrect})` },
                  { id: 'unattempted', label: `Skipped (${analytics.unattempted})` },
                  { id: 'correct', label: `Correct (${analytics.correct})` },
                  { id: 'marked', label: `Marked (${analytics.markedCount})` },
                  { id: 'slow', label: 'Slow' },
                  { id: 'all', label: `All (${analytics.totalQuestions})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setMistakeFilter(f.id)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    mistakeFilter === f.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
              <select
                value={sectionFilter}
                onChange={(e) => setSectionFilter(e.target.value)}
                aria-label="Filter mistakes by section"
                className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white w-full sm:w-auto max-w-full"
              >
                <option value="ALL">All Sections</option>
                {analytics.sections.map((s) => (
                  <option key={s.section} value={s.section}>
                    {s.section}
                  </option>
                ))}
              </select>

              <div className="relative w-full sm:w-auto">
                <Search
                  className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search question or topic…"
                  className="pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white w-full sm:w-52 focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
          </div>

          {filteredQuestions.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
              No questions match this filter combination.
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              {filteredQuestions.map((q) => {
                const resp = attempt.responses[q.id];
                const sel = resp?.selectedOptionIndex ?? null;
                const isCorrect = sel === q.correctOptionIndex;
                const isUnattempted = sel === null;
                const marksImpact = isUnattempted
                  ? 0
                  : isCorrect
                    ? attempt.pattern.marksPerCorrect
                    : -Math.abs(attempt.pattern.negativeMarks);
                const deepExp = deepExplanations[q.id];
                const isLoadingExp = loadingExplainId === q.id;
                const expErr = explainErrors[q.id];

                return (
                  <article
                    key={q.id}
                    className="print-break-inside-avoid rounded-xl border border-slate-200 bg-white p-4 sm:p-6"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-mono font-bold text-slate-900">
                          Q{q.questionNumber}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>{q.section}</span>
                        <span aria-hidden="true">·</span>
                        <span>{q.topic}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {resp?.timeSpentSeconds ?? 0}s spent
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        {isUnattempted ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-600">
                            <MinusCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Unattempted
                          </span>
                        ) : isCorrect ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Correct
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 font-semibold text-red-700">
                            <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            Incorrect
                          </span>
                        )}
                        <span
                          className={`font-mono font-semibold tabular-nums ${
                            marksImpact > 0
                              ? 'text-emerald-700'
                              : marksImpact < 0
                                ? 'text-red-700'
                                : 'text-slate-500'
                          }`}
                        >
                          {marksImpact > 0 ? `+${round2(marksImpact)}` : round2(marksImpact)}
                        </span>
                      </div>
                    </div>

                    <p className="mt-4 text-[15px] leading-relaxed text-slate-900 whitespace-pre-line break-words">
                      {q.text}
                    </p>

                    {q.hasDiagram && (
                      <div className="max-w-full overflow-x-auto">
                        <QuestionDiagram questionId={q.id} questionNumber={q.questionNumber} />
                      </div>
                    )}

                    <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {q.options.map((opt, idx) => {
                        const isRight = idx === q.correctOptionIndex;
                        const isChosen = idx === sel;
                        let cls = 'border-slate-200 bg-white text-slate-700';
                        let tag = '';
                        if (isRight) {
                          cls = 'border-emerald-300 bg-emerald-50 text-emerald-950 font-medium';
                          tag = isChosen ? 'Your Answer · Correct' : 'Correct Answer';
                        } else if (isChosen) {
                          cls = 'border-red-300 bg-red-50 text-red-950 font-medium';
                          tag = 'Your Answer';
                        }
                        return (
                          <div
                            key={idx}
                            className={`px-3.5 py-2.5 rounded-lg border text-sm flex flex-wrap sm:flex-nowrap items-start justify-between gap-2 ${cls}`}
                          >
                            <span className="min-w-0 break-words">
                              <span className="font-mono font-semibold mr-2">
                                {OPT_LABELS[idx]}.
                              </span>
                              {opt}
                            </span>
                            {tag && (
                              <span className="text-[11px] font-semibold whitespace-nowrap shrink-0 pt-0.5">
                                {tag}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {q.explanation && (
                      <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
                        <span className="text-xs font-semibold text-slate-900 block mb-1">
                          Explanation
                        </span>
                        {q.explanation}
                      </div>
                    )}

                    {/* Optional Step-by-Step Mentor Breakdown */}
                    {deepExp ? (
                      <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-2.5 text-sm text-slate-800">
                        <div>
                          <span className="text-xs font-semibold text-blue-900 block mb-1">
                            Step-by-Step Derivation
                          </span>
                          <ol className="list-decimal list-inside space-y-1">
                            {deepExp.steps.map((step, i) => (
                              <li key={i}>{step}</li>
                            ))}
                          </ol>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-blue-200/70 text-xs">
                          <div>
                            <strong className="text-blue-950 block">Core Concept</strong>
                            <span className="text-slate-700">{deepExp.coreConcept}</span>
                          </div>
                          <div>
                            <strong className="text-red-900 block">Common Trap</strong>
                            <span className="text-slate-700">{deepExp.commonMistake}</span>
                          </div>
                          <div>
                            <strong className="text-emerald-900 block">Faster Shortcut</strong>
                            <span className="text-slate-700">{deepExp.shortcut}</span>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="no-print mt-4 flex flex-wrap items-center gap-3">
                        <button
                          onClick={() => handleRequestDeepExplanation(q)}
                          disabled={isLoadingExp}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-60"
                        >
                          {isLoadingExp ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                          ) : (
                            <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                          )}
                          {isLoadingExp
                            ? 'Generating detailed walkthrough…'
                            : 'Show Step-by-Step Solution & Shortcut'}
                        </button>
                        {expErr && <span className="text-xs text-red-700">{expErr}</span>}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}

          {/* Bottom Retake Bar */}
          <div className="no-print mt-8 pt-6 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              onClick={() => onRetakeFullPaper(attempt.paperId)}
              className="px-4 py-2 text-sm font-semibold text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
            >
              Retake Full Paper
            </button>
            {missedTotal > 0 && (
              <button
                onClick={() => onRetakeMistakes(attempt)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                Practice Only Missed Questions ({missedTotal})
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useEffect, useMemo, useState } from 'react';
import { Award, BarChart3, Lock, Search, Trophy, X } from 'lucide-react';
import type { ExamPaper, LeaderboardEntry, PerformanceBand } from '../types/exam';
import { subscribeLeaderboard } from '../lib/db';
import { formatCompactTime } from '../lib/storage';

interface LeaderboardViewProps {
  papers: ExamPaper[];
  selectedPaperId: string;
  onSelectPaperId: (paperId: string) => void;
  currentUserId: string | null;
  authReady: boolean;
  onOpenAuth: () => void;
  onStartExam: (paper: ExamPaper) => void;
}

function bandClass(band: PerformanceBand): string {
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

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({
  papers,
  selectedPaperId,
  onSelectPaperId,
  currentUserId,
  authReady,
  onOpenAuth,
  onStartExam,
}) => {
  const activePaperId = selectedPaperId || papers[0]?.id || '';
  const activePaper = papers.find((p) => p.id === activePaperId) ?? papers[0] ?? null;

  const [rawEntries, setRawEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'best' | 'all'>('best');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedEntry, setInspectedEntry] = useState<{
    entry: LeaderboardEntry;
    rank: number;
  } | null>(null);

  useEffect(() => {
    if (!authReady || !currentUserId || !activePaperId) {
      setRawEntries([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    const unsub = subscribeLeaderboard(
      activePaperId,
      (entries) => {
        setRawEntries(entries);
        setLoading(false);
      },
      () => {
        setErrorMsg('Unable to load mock test rankings right now.');
        setLoading(false);
      },
    );
    return unsub;
  }, [authReady, currentUserId, activePaperId]);

  const rankedEntries = useMemo(() => {
    const source =
      viewMode === 'best'
        ? (() => {
            const seen = new Set<string>();
            const deduped: LeaderboardEntry[] = [];
            for (const entry of rawEntries) {
              if (!seen.has(entry.userId)) {
                seen.add(entry.userId);
                deduped.push(entry);
              }
            }
            return deduped;
          })()
        : rawEntries;

    return source.map((entry, idx) => ({ entry, rank: idx + 1 }));
  }, [rawEntries, viewMode]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return rankedEntries;
    return rankedEntries.filter(({ entry }) => {
      const hay = `${entry.candidateName} ${entry.rollNumber}`.toLowerCase();
      return hay.includes(q);
    });
  }, [rankedEntries, searchQuery]);

  const stats = useMemo(() => {
    if (rankedEntries.length === 0) {
      return { total: 0, highest: null as number | null, avg: null as number | null, myRank: null as number | null };
    }
    const total = rankedEntries.length;
    const highest = rankedEntries[0].entry.netScore;
    const avg =
      Math.round(
        (rankedEntries.reduce((sum, r) => sum + r.entry.netScore, 0) / total) * 10,
      ) / 10;
    const myRow = currentUserId
      ? rankedEntries.find((r) => r.entry.userId === currentUserId)
      : undefined;
    return { total, highest, avg, myRank: myRow ? myRow.rank : null };
  }, [rankedEntries, currentUserId]);

  if (!authReady) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-16 sm:py-20 text-center text-sm text-slate-500">
        Loading rankings…
      </div>
    );
  }

  if (!currentUserId) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 sm:py-16">
        <div className="max-w-lg mx-auto rounded-xl border border-slate-200 bg-white p-6 sm:p-8 text-center">
          <Lock className="w-7 h-7 text-blue-700 mx-auto" aria-hidden="true" />
          <h1 className="mt-3 text-xl font-bold text-slate-900">Sign in to view mock test ranks</h1>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Register or sign in with your account to see candidate rankings, percentiles, and
            subject-wise scorecards across every completed exam.
          </p>
          <button
            type="button"
            onClick={onOpenAuth}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
          >
            Login / Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-6 sm:py-10">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          <p className="text-xs font-semibold text-blue-700 uppercase tracking-wide">
            Live Merit List
          </p>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Ranks &amp; Candidate Scorecards
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Ranked by highest score, then accuracy, then fastest completion time. Click any
            candidate to open their subject-wise scorecard.
          </p>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 sm:gap-3 w-full md:w-auto shrink-0">
          {papers.length > 1 && (
            <select
              value={activePaperId}
              onChange={(e) => onSelectPaperId(e.target.value)}
              aria-label="Select mock test paper"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white w-full sm:w-auto sm:max-w-[260px] truncate"
            >
              {papers.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title}
                </option>
              ))}
            </select>
          )}
          {activePaper && (
            <button
              type="button"
              onClick={() => onStartExam(activePaper)}
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg whitespace-nowrap"
            >
              Take Mock Test
            </button>
          )}
        </div>
      </div>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 py-5 sm:py-7 border-b border-slate-200">
        <div>
          <span className="text-xs font-medium text-slate-500">
            {viewMode === 'best' ? 'Ranked Candidates' : 'Total Attempts'}
          </span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.total}
          </p>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Highest Score</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {stats.highest !== null ? stats.highest : '—'}
          </p>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Average Score</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-slate-900">
            {stats.avg !== null ? stats.avg : '—'}
          </p>
        </div>
        <div>
          <span className="text-xs font-medium text-slate-500">Your Best Rank</span>
          <p className="mt-1 text-2xl font-bold font-mono tabular-nums text-blue-700">
            {stats.myRank !== null ? `#${stats.myRank}` : 'Not ranked'}
          </p>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg max-w-full overflow-x-auto w-fit">
          <button
            type="button"
            onClick={() => setViewMode('best')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              viewMode === 'best'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Best per Candidate
          </button>
          <button
            type="button"
            onClick={() => setViewMode('all')}
            className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors ${
              viewMode === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All Attempts
          </button>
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
            placeholder="Search name or roll number…"
            className="pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Table */}
      <div className="mt-5 rounded-xl border border-slate-200 bg-white overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-sm text-slate-500">Loading ranked candidates…</div>
        ) : errorMsg ? (
          <div className="p-12 text-center text-sm text-red-700">{errorMsg}</div>
        ) : filteredEntries.length === 0 ? (
          <div className="p-12 text-center">
            <Trophy className="w-7 h-7 text-slate-300 mx-auto" aria-hidden="true" />
            <h2 className="mt-3 text-sm font-semibold text-slate-900">
              {rankedEntries.length === 0
                ? 'No candidates ranked for this paper yet'
                : 'No matching candidates found'}
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              {rankedEntries.length === 0
                ? 'Complete the mock test to claim Rank #1 on the scorecard leaderboard.'
                : 'Try clearing your search filter.'}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-3 w-20">Rank</th>
                  <th className="px-4 py-3">Candidate</th>
                  <th className="px-3 py-3 text-right">Net Score</th>
                  <th className="px-3 py-3 text-right">Accuracy</th>
                  <th className="px-3 py-3 text-right">Correct / Wrong</th>
                  <th className="px-3 py-3 text-right">Time</th>
                  <th className="px-3 py-3 text-right">Date</th>
                  <th className="px-4 py-3 text-right">Scorecard</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredEntries.map(({ entry, rank }) => {
                  const isMe = entry.userId === currentUserId;
                  const dateLabel = new Date(entry.submittedAt).toLocaleDateString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                  });
                  return (
                    <tr
                      key={entry.id}
                      className={`transition-colors ${
                        isMe ? 'bg-blue-50/60 hover:bg-blue-50' : 'hover:bg-slate-50/70'
                      }`}
                    >
                      <td className="px-4 py-3 font-mono font-bold tabular-nums">
                        <span
                          className={
                            rank === 1
                              ? 'text-amber-700 inline-flex items-center gap-1'
                              : rank === 2
                                ? 'text-slate-700'
                                : rank === 3
                                  ? 'text-orange-800'
                                  : 'text-slate-600'
                          }
                        >
                          {rank === 1 && <Award className="w-3.5 h-3.5" aria-hidden="true" />}
                          #{rank}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {entry.candidateName}
                          {isMe && (
                            <span className="ml-2 text-[11px] font-semibold text-blue-700">
                              (You)
                            </span>
                          )}
                        </div>
                        {entry.rollNumber && (
                          <div className="text-xs font-mono text-slate-500">
                            {entry.rollNumber}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {entry.netScore}
                        <span className="text-xs font-normal text-slate-500">
                          /{entry.maxScore}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-slate-800">
                        {entry.accuracy}%
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs">
                        <span className="text-emerald-700 font-semibold">{entry.correct}</span>
                        <span className="mx-1 text-slate-300">/</span>
                        <span className="text-red-700 font-semibold">{entry.incorrect}</span>
                      </td>
                      <td className="px-3 py-3 text-right font-mono tabular-nums text-xs text-slate-600">
                        {formatCompactTime(entry.timeTakenSeconds)}
                      </td>
                      <td className="px-3 py-3 text-right text-xs text-slate-500 whitespace-nowrap">
                        {dateLabel}
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => setInspectedEntry({ entry, rank })}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100/70 rounded-md transition-colors whitespace-nowrap"
                        >
                          <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                          View
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Candidate Subject-wise Scorecard Modal */}
      {inspectedEntry && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="scorecard-modal-title"
          onClick={() => setInspectedEntry(null)}
        >
          <div
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 sm:p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
              <div>
                <p className="text-xs font-semibold text-blue-700 font-mono">
                  RANK #{inspectedEntry.rank} OF {rankedEntries.length}
                </p>
                <h2 id="scorecard-modal-title" className="mt-1 text-xl font-bold text-slate-900">
                  {inspectedEntry.entry.candidateName}
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {inspectedEntry.entry.paperTitle}
                  {inspectedEntry.entry.rollNumber && (
                    <span className="ml-2 font-mono">· {inspectedEntry.entry.rollNumber}</span>
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setInspectedEntry(null)}
                aria-label="Close scorecard"
                className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-md"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-5 border-b border-slate-100">
              <div>
                <span className="text-xs text-slate-500 block">Net Score</span>
                <span className="font-mono font-bold tabular-nums text-lg text-slate-900">
                  {inspectedEntry.entry.netScore}/{inspectedEntry.entry.maxScore}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Accuracy</span>
                <span className="font-mono font-bold tabular-nums text-lg text-slate-900">
                  {inspectedEntry.entry.accuracy}%
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Correct / Wrong</span>
                <span className="font-mono font-bold tabular-nums text-lg">
                  <span className="text-emerald-700">{inspectedEntry.entry.correct}</span>
                  <span className="mx-1 text-slate-300">/</span>
                  <span className="text-red-700">{inspectedEntry.entry.incorrect}</span>
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">Time Taken</span>
                <span className="font-mono font-bold tabular-nums text-lg text-slate-900">
                  {formatCompactTime(inspectedEntry.entry.timeTakenSeconds)}
                </span>
              </div>
            </div>

            <div className="mt-5">
              <h3 className="text-sm font-semibold text-slate-900 mb-3">
                Subject-wise Scorecard
              </h3>
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full min-w-[460px] text-left text-xs">
                  <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                    <tr>
                      <th className="px-3 py-2.5">Subject</th>
                      <th className="px-2 py-2.5 text-right">Correct</th>
                      <th className="px-2 py-2.5 text-right">Wrong</th>
                      <th className="px-2 py-2.5 text-right">Skipped</th>
                      <th className="px-2 py-2.5 text-right">Score</th>
                      <th className="px-2 py-2.5 text-right">Accuracy</th>
                      <th className="px-3 py-2.5">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {Object.values(inspectedEntry.entry.sectionScores).map((sec) => (
                      <tr key={sec.section}>
                        <td className="px-3 py-2.5 font-medium text-slate-900">{sec.section}</td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-emerald-700">
                          {sec.correct}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-red-700">
                          {sec.incorrect}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-500">
                          {sec.unattempted}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums font-semibold text-slate-900">
                          {sec.netScore}/{sec.maxScore}
                        </td>
                        <td className="px-2 py-2.5 text-right font-mono tabular-nums text-slate-700">
                          {sec.attempted > 0 ? `${sec.accuracy}%` : '—'}
                        </td>
                        <td className={`px-3 py-2.5 ${bandClass(sec.band)}`}>{sec.band}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

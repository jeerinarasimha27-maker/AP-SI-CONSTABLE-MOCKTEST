import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ExternalLink,
  Lightbulb,
  Loader2,
  Lock,
  Play,
  Search,
} from 'lucide-react';
import type { DetailedExplanation, ExamPaper, Question } from '../types/exam';
import { QuestionDiagram } from './QuestionDiagram';

interface SolutionsPageViewProps {
  papers: ExamPaper[];
  unlockedPaperIds: string[];
  selectedPaperId: string;
  onSelectPaperId: (id: string) => void;
  onStartExam: (paper: ExamPaper) => void;
  onBackToResults?: () => void;
}

const OPT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export const SolutionsPageView: React.FC<SolutionsPageViewProps> = ({
  papers,
  unlockedPaperIds,
  selectedPaperId,
  onSelectPaperId,
  onStartExam,
  onBackToResults,
}) => {
  const unlockedSet = useMemo(() => new Set(unlockedPaperIds), [unlockedPaperIds]);
  const unlockedPapers = useMemo(
    () => papers.filter((p) => unlockedSet.has(p.id)),
    [papers, unlockedSet],
  );
  const paper =
    papers.find((p) => p.id === selectedPaperId) ?? unlockedPapers[0] ?? papers[0] ?? null;
  const isPaperUnlocked = paper ? unlockedSet.has(paper.id) : false;

  const [sectionFilter, setSectionFilter] = useState('ALL');
  const [difficultyFilter, setDifficultyFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [deepExplanations, setDeepExplanations] = useState<
    Record<string, DetailedExplanation>
  >({});
  const [loadingId, setLoadingId] = useState<string | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const sections = useMemo(() => {
    if (!paper) return [];
    return Array.from(new Set(paper.questions.map((q) => q.section)));
  }, [paper]);

  const filtered = useMemo(() => {
    if (!paper) return [];
    const qLower = searchQuery.trim().toLowerCase();
    return paper.questions.filter((q) => {
      if (sectionFilter !== 'ALL' && q.section !== sectionFilter) return false;
      if (difficultyFilter !== 'ALL' && q.difficulty !== difficultyFilter)
        return false;
      if (qLower) {
        const hay = `${q.questionNumber} ${q.section} ${q.topic} ${q.text}`.toLowerCase();
        if (!hay.includes(qLower)) return false;
      }
      return true;
    });
  }, [paper, sectionFilter, difficultyFilter, searchQuery]);

  const handleLoadWalkthrough = async (q: Question) => {
    setLoadingId(q.id);
    setErrors((prev) => ({ ...prev, [q.id]: '' }));
    try {
      const res = await fetch('/api/explain-question', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questionText: q.text,
          options: q.options,
          correctOptionIndex: q.correctOptionIndex,
          selectedOptionIndex: null,
          section: q.section,
          topic: q.topic,
        }),
      });
      const data = (await res.json()) as DetailedExplanation & { error?: string };
      if (!res.ok) throw new Error(data.error || 'Could not generate walkthrough.');
      setDeepExplanations((prev) => ({ ...prev, [q.id]: data }));
    } catch (err) {
      setErrors((prev) => ({
        ...prev,
        [q.id]: err instanceof Error ? err.message : 'Request failed.',
      }));
    } finally {
      setLoadingId(null);
    }
  };

  if (!paper) {
    return (
      <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-12 sm:py-16 text-center text-sm text-slate-600">
        No question papers available yet.
      </div>
    );
  }

  if (!isPaperUnlocked) {
    return (
      <div className="mx-auto max-w-[760px] px-4 sm:px-6 py-12 sm:py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-10 text-center">
          <div className="mx-auto w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center">
            <Lock className="w-5 h-5" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl sm:text-2xl font-bold text-slate-900">
            Solutions unlock after completing this exam
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Write and submit <span className="font-semibold text-slate-800">{paper.title}</span>{' '}
            first. Once your results appear, the full answer key and step-by-step solutions will
            unlock here.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onStartExam(paper)}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Start This Exam
            </button>
            {unlockedPapers.length > 0 && (
              <button
                type="button"
                onClick={() => onSelectPaperId(unlockedPapers[0].id)}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors"
              >
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                View Unlocked Solutions ({unlockedPapers.length})
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-slate-200">
        <div>
          {onBackToResults && (
            <button
              type="button"
              onClick={onBackToResults}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 mb-3"
            >
              <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
              Back to Results
            </button>
          )}
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Solutions & Answer Key</span>
            {paper.setCode && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono">Set {paper.setCode}</span>
              </>
            )}
            <span aria-hidden="true">·</span>
            <span className="font-mono tabular-nums">
              {paper.questions.length} questions
            </span>
          </div>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            {paper.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse verified answers, topic tags, explanations, and on-demand step-by-step shortcuts.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto shrink-0">
          {paper.isPdfBacked && paper.pdfAssetUrl && (
            <a
              href={paper.pdfAssetUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap"
            >
              Open Booklet PDF
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          )}
          {papers.length > 1 && (
            <select
              value={paper.id}
              onChange={(e) => {
                onSelectPaperId(e.target.value);
                setSectionFilter('ALL');
                setSearchQuery('');
              }}
              aria-label="Choose paper"
              className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white w-full sm:w-auto sm:max-w-[260px] truncate"
            >
              {papers.map((p) => {
                const unlocked = unlockedSet.has(p.id);
                return (
                  <option key={p.id} value={p.id}>
                    {unlocked ? '' : 'Locked — '}
                    {p.title} ({p.questions.length} Qs)
                  </option>
                );
              })}
            </select>
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-slate-200">
        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2">
          <select
            value={sectionFilter}
            onChange={(e) => setSectionFilter(e.target.value)}
            aria-label="Filter by section"
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white w-full sm:w-auto max-w-full"
          >
            <option value="ALL">All Sections ({paper.questions.length})</option>
            {sections.map((s) => (
              <option key={s} value={s}>
                {s} ({paper.questions.filter((q) => q.section === s).length})
              </option>
            ))}
          </select>

          <select
            value={difficultyFilter}
            onChange={(e) => setDifficultyFilter(e.target.value)}
            aria-label="Filter by difficulty"
            className="px-3 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-white w-full sm:w-auto max-w-full"
          >
            <option value="ALL">All Difficulties</option>
            <option value="Easy">Easy</option>
            <option value="Medium">Medium</option>
            <option value="Hard">Hard</option>
          </select>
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
            placeholder="Search question, topic, or Q number…"
            className="pl-8 pr-3 py-2 text-xs rounded-lg border border-slate-300 bg-white w-full sm:w-64 focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {/* Quick Answer Key Matrix */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <BookOpen className="w-4 h-4 text-blue-700" aria-hidden="true" />
          Quick Answer Key ({filtered.length} shown)
        </div>
        <div className="mt-3 grid grid-cols-4 sm:grid-cols-8 md:grid-cols-10 gap-2">
          {filtered.map((q) => (
            <a
              key={q.id}
              href={`#sol-q-${q.questionNumber}`}
              className="flex items-center justify-between px-2.5 py-1.5 rounded-md border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 text-xs font-mono tabular-nums transition-colors"
            >
              <span className="text-slate-500">{q.questionNumber}.</span>
              <span className="font-bold text-emerald-700">
                {OPT_LABELS[q.correctOptionIndex] ?? q.correctOptionIndex + 1}
              </span>
            </a>
          ))}
        </div>
      </section>

      {/* Detailed Solutions List */}
      <div className="mt-6 space-y-5">
        {filtered.map((q) => {
          const deep = deepExplanations[q.id];
          const isLoading = loadingId === q.id;
          const err = errors[q.id];
          return (
            <article
              key={q.id}
              id={`sol-q-${q.questionNumber}`}
              className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 scroll-mt-20"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 text-xs text-slate-500">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono font-bold text-slate-900 text-sm">
                    Q{q.questionNumber}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{q.section}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.topic}</span>
                  <span aria-hidden="true">·</span>
                  <span>{q.difficulty}</span>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  {paper.isPdfBacked && paper.pdfAssetUrl && q.pdfPage && (
                    <a
                      href={`${paper.pdfAssetUrl}#page=${q.pdfPage}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:text-blue-800 hover:underline"
                    >
                      View Page {q.pdfPage}
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                  )}
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Answer: {OPT_LABELS[q.correctOptionIndex] ?? q.correctOptionIndex + 1}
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
                  const isCorrect = idx === q.correctOptionIndex;
                  return (
                    <div
                      key={idx}
                      className={`px-3.5 py-2.5 rounded-lg border text-sm break-words ${
                        isCorrect
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-950 font-medium'
                          : 'border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <span className="font-mono font-semibold mr-2">
                        {OPT_LABELS[idx]}.
                      </span>
                      {opt}
                    </div>
                  );
                })}
              </div>

              {q.explanation && (
                <div className="mt-4 pt-4 border-t border-slate-100 text-sm text-slate-700 leading-relaxed">
                  <span className="text-xs font-semibold text-slate-900 block mb-1">
                    Solution
                  </span>
                  {q.explanation}
                </div>
              )}

              {!paper.isPdfBacked && (deep ? (
                <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50/50 p-4 space-y-2.5 text-sm text-slate-800">
                  <div>
                    <span className="text-xs font-semibold text-blue-900 block mb-1">
                      Step-by-Step Walkthrough
                    </span>
                    <ol className="list-decimal list-inside space-y-1">
                      {deep.steps.map((step, i) => (
                        <li key={i}>{step}</li>
                      ))}
                    </ol>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 border-t border-blue-200/70 text-xs">
                    <div>
                      <strong className="text-blue-950 block">Core Concept</strong>
                      <span>{deep.coreConcept}</span>
                    </div>
                    <div>
                      <strong className="text-red-900 block">Common Trap</strong>
                      <span>{deep.commonMistake}</span>
                    </div>
                    <div>
                      <strong className="text-emerald-900 block">Exam Shortcut</strong>
                      <span>{deep.shortcut}</span>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="mt-4 flex flex-wrap items-center gap-3">
                  <button
                    onClick={() => handleLoadWalkthrough(q)}
                    disabled={isLoading}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 disabled:opacity-60"
                  >
                    {isLoading ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                    ) : (
                      <Lightbulb className="w-3.5 h-3.5" aria-hidden="true" />
                    )}
                    {isLoading
                      ? 'Generating walkthrough…'
                      : 'Expand Step-by-Step Solution & Shortcut'}
                  </button>
                  {err && <span className="text-xs text-red-700">{err}</span>}
                </div>
              ))}
            </article>
          );
        })}
      </div>
    </div>
  );
};

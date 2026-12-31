import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  Flag,
  Grid,
  HelpCircle,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  ActiveSession,
  ExamPaper,
  Question,
  QuestionResponse,
  QuestionVisitStatus,
} from '../types/exam';
import { formatDuration } from '../lib/storage';
import { QuestionDiagram } from './QuestionDiagram';

interface ExamSimulatorViewProps {
  paper: ExamPaper;
  session: ActiveSession;
  onUpdateSession: (next: ActiveSession) => void;
  onSubmitExam: (finalSession: ActiveSession) => void;
  onExitWithoutSubmit: () => void;
}

const OPT_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

function getQuestionStatus(resp: QuestionResponse | undefined): QuestionVisitStatus {
  if (!resp || !resp.visited) return 'not_visited';
  const hasAnswer = resp.selectedOptionIndex !== null && resp.selectedOptionIndex !== undefined;
  if (hasAnswer && resp.markedForReview) return 'answered_marked';
  if (resp.markedForReview) return 'marked';
  if (hasAnswer) return 'answered';
  return 'not_answered';
}

function getPaletteCellClass(status: QuestionVisitStatus, isCurrent: boolean): string {
  const ring = isCurrent ? 'ring-2 ring-offset-1 ring-blue-700' : '';
  switch (status) {
    case 'answered':
      return `bg-emerald-700 text-white border-emerald-700 ${ring}`;
    case 'marked':
      return `bg-violet-700 text-white border-violet-700 ${ring}`;
    case 'answered_marked':
      return `bg-violet-700 text-white border-emerald-400 border-2 ${ring}`;
    case 'not_answered':
      return `bg-red-50 text-red-800 border-red-300 ${ring}`;
    default:
      return `bg-white text-slate-700 border-slate-300 hover:bg-slate-50 ${ring}`;
  }
}

export const ExamSimulatorView: React.FC<ExamSimulatorViewProps> = ({
  paper,
  session,
  onUpdateSession,
  onSubmitExam,
  onExitWithoutSubmit,
}) => {
  const [showPaletteMobile, setShowPaletteMobile] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showInstructions, setShowInstructions] = useState(false);
  const [paletteScope, setPaletteScope] = useState<'section' | 'all'>('all');
  const [showPdfViewer, setShowPdfViewer] = useState(true);

  const orderedQuestions = useMemo(() => {
    const qMap = new Map<string, Question>();
    for (const q of paper.questions) qMap.set(q.id, q);
    return session.questionOrder
      .map((id) => qMap.get(id))
      .filter((q): q is Question => Boolean(q));
  }, [paper.questions, session.questionOrder]);

  const currentIdx = Math.max(0, Math.min(orderedQuestions.length - 1, session.currentIndex));
  const currentQuestion = orderedQuestions[currentIdx];

  const sections = useMemo(() => {
    const list: string[] = [];
    for (const q of orderedQuestions) {
      if (!list.includes(q.section)) list.push(q.section);
    }
    return list;
  }, [orderedQuestions]);

  // Display order of options (respects optional option shuffling)
  const optionOrder = useMemo(() => {
    if (!currentQuestion) return [];
    const mapped = session.optionMaps?.[currentQuestion.id];
    if (mapped && mapped.length === currentQuestion.options.length) return mapped;
    return currentQuestion.options.map((_, i) => i);
  }, [currentQuestion, session.optionMaps]);

  // Mark current question visited on arrival
  useEffect(() => {
    if (!currentQuestion) return;
    const prev = session.responses[currentQuestion.id];
    if (prev?.visited) return;
    onUpdateSession({
      ...session,
      responses: {
        ...session.responses,
        [currentQuestion.id]: {
          selectedOptionIndex: prev?.selectedOptionIndex ?? null,
          markedForReview: prev?.markedForReview ?? false,
          visited: true,
          timeSpentSeconds: prev?.timeSpentSeconds ?? 0,
        },
      },
      lastSavedAt: new Date().toISOString(),
    });
  }, [currentQuestion, session, onUpdateSession]);

  // Timer tick (counts down remainingSeconds and increments per-question elapsed time)
  useEffect(() => {
    if (session.isPaused || showSubmitModal || !currentQuestion) return;
    const timer = window.setInterval(() => {
      if (session.remainingSeconds <= 1) {
        onSubmitExam({
          ...session,
          remainingSeconds: 0,
          lastSavedAt: new Date().toISOString(),
        });
        return;
      }
      const prevResp = session.responses[currentQuestion.id] ?? {
        selectedOptionIndex: null,
        markedForReview: false,
        visited: true,
        timeSpentSeconds: 0,
      };
      onUpdateSession({
        ...session,
        remainingSeconds: session.remainingSeconds - 1,
        responses: {
          ...session.responses,
          [currentQuestion.id]: {
            ...prevResp,
            visited: true,
            timeSpentSeconds: prevResp.timeSpentSeconds + 1,
          },
        },
        lastSavedAt: new Date().toISOString(),
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [session, showSubmitModal, currentQuestion, onUpdateSession, onSubmitExam]);

  const counts = useMemo(() => {
    let answered = 0;
    let notAnswered = 0;
    let marked = 0;
    let answeredMarked = 0;
    let notVisited = 0;
    for (const q of orderedQuestions) {
      const status = getQuestionStatus(session.responses[q.id]);
      if (status === 'answered') answered++;
      else if (status === 'not_answered') notAnswered++;
      else if (status === 'marked') marked++;
      else if (status === 'answered_marked') answeredMarked++;
      else notVisited++;
    }
    return { answered, notAnswered, marked, answeredMarked, notVisited };
  }, [orderedQuestions, session.responses]);

  const goToIndex = useCallback(
    (nextIdx: number) => {
      const clamped = Math.max(0, Math.min(orderedQuestions.length - 1, nextIdx));
      const target = orderedQuestions[clamped];
      if (!target) return;
      const prev = session.responses[target.id];
      onUpdateSession({
        ...session,
        currentIndex: clamped,
        responses: {
          ...session.responses,
          [target.id]: {
            selectedOptionIndex: prev?.selectedOptionIndex ?? null,
            markedForReview: prev?.markedForReview ?? false,
            visited: true,
            timeSpentSeconds: prev?.timeSpentSeconds ?? 0,
          },
        },
        lastSavedAt: new Date().toISOString(),
      });
      setShowPaletteMobile(false);
    },
    [orderedQuestions, session, onUpdateSession],
  );

  const selectOption = useCallback(
    (originalOptionIdx: number) => {
      if (!currentQuestion || session.isPaused) return;
      const prev = session.responses[currentQuestion.id];
      onUpdateSession({
        ...session,
        responses: {
          ...session.responses,
          [currentQuestion.id]: {
            selectedOptionIndex: originalOptionIdx,
            markedForReview: prev?.markedForReview ?? false,
            visited: true,
            timeSpentSeconds: prev?.timeSpentSeconds ?? 0,
          },
        },
        lastSavedAt: new Date().toISOString(),
      });
    },
    [currentQuestion, session, onUpdateSession],
  );

  const clearResponse = useCallback(() => {
    if (!currentQuestion || session.isPaused) return;
    const prev = session.responses[currentQuestion.id];
    onUpdateSession({
      ...session,
      responses: {
        ...session.responses,
        [currentQuestion.id]: {
          selectedOptionIndex: null,
          markedForReview: prev?.markedForReview ?? false,
          visited: true,
          timeSpentSeconds: prev?.timeSpentSeconds ?? 0,
        },
      },
      lastSavedAt: new Date().toISOString(),
    });
  }, [currentQuestion, session, onUpdateSession]);

  const toggleMarkAndNext = useCallback(() => {
    if (!currentQuestion || session.isPaused) return;
    const prev = session.responses[currentQuestion.id];
    const nextMarked = !(prev?.markedForReview ?? false);
    const updatedResponses = {
      ...session.responses,
      [currentQuestion.id]: {
        selectedOptionIndex: prev?.selectedOptionIndex ?? null,
        markedForReview: nextMarked,
        visited: true,
        timeSpentSeconds: prev?.timeSpentSeconds ?? 0,
      },
    };
    const nextIdx =
      currentIdx < orderedQuestions.length - 1 ? currentIdx + 1 : currentIdx;
    const nextQ = orderedQuestions[nextIdx];
    if (nextQ && nextIdx !== currentIdx) {
      const nPrev = updatedResponses[nextQ.id];
      updatedResponses[nextQ.id] = {
        selectedOptionIndex: nPrev?.selectedOptionIndex ?? null,
        markedForReview: nPrev?.markedForReview ?? false,
        visited: true,
        timeSpentSeconds: nPrev?.timeSpentSeconds ?? 0,
      };
    }
    onUpdateSession({
      ...session,
      currentIndex: nextIdx,
      responses: updatedResponses,
      lastSavedAt: new Date().toISOString(),
    });
  }, [currentQuestion, currentIdx, orderedQuestions, session, onUpdateSession]);

  const togglePause = () => {
    onUpdateSession({
      ...session,
      isPaused: !session.isPaused,
      lastSavedAt: new Date().toISOString(),
    });
  };

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (showSubmitModal || showInstructions || session.isPaused) return;
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      const key = e.key.toLowerCase();
      if (e.key === 'ArrowRight') {
        e.preventDefault();
        goToIndex(currentIdx + 1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        goToIndex(currentIdx - 1);
      } else if (key === 'm') {
        e.preventDefault();
        toggleMarkAndNext();
      } else if (key === 'c') {
        e.preventDefault();
        clearResponse();
      } else if (['a', 'b', 'c', 'd', 'e'].includes(key) && key !== 'c') {
        // Note: 'c' clears above, handle options 1-5 and a-e (if using C for clear, use 1-5 or handle carefully!)
        const idx = key.charCodeAt(0) - 97;
        const origIdx = optionOrder[idx];
        if (origIdx !== undefined) selectOption(origIdx);
      } else if (['1', '2', '3', '4', '5'].includes(key)) {
        const idx = Number(key) - 1;
        const origIdx = optionOrder[idx];
        if (origIdx !== undefined) selectOption(origIdx);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    showSubmitModal,
    showInstructions,
    session.isPaused,
    currentIdx,
    optionOrder,
    goToIndex,
    selectOption,
    clearResponse,
    toggleMarkAndNext,
  ]);

  if (!currentQuestion) {
    return (
      <div className="p-10 text-center">
        <p className="text-sm text-slate-600">This paper has no questions.</p>
        <button
          onClick={onExitWithoutSubmit}
          className="mt-4 px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg"
        >
          Back to Papers
        </button>
      </div>
    );
  }

  const currentResp = session.responses[currentQuestion.id];
  const timerUrgent = session.remainingSeconds <= 120;
  const timerWarn = !timerUrgent && session.remainingSeconds <= 600;

  const paletteItems = orderedQuestions
    .map((q, idx) => ({ q, idx }))
    .filter(({ q }) =>
      paletteScope === 'all' ? true : q.section === currentQuestion.section,
    );

  const renderPaletteContent = () => (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-slate-200">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Question Palette</h2>
          <button
            onClick={() => setShowPaletteMobile(false)}
            className="lg:hidden p-1 text-slate-500 hover:text-slate-900"
            aria-label="Close palette"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-x-3 gap-y-2 text-xs text-slate-700">
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-emerald-700 text-white font-mono text-[11px] flex items-center justify-center tabular-nums">
              {counts.answered}
            </span>
            <span>Answered</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-red-50 text-red-800 border border-red-300 font-mono text-[11px] flex items-center justify-center tabular-nums">
              {counts.notAnswered}
            </span>
            <span>Not Answered</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-violet-700 text-white font-mono text-[11px] flex items-center justify-center tabular-nums">
              {counts.marked}
            </span>
            <span>Marked</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-5 h-5 rounded bg-violet-700 text-white border-2 border-emerald-400 font-mono text-[11px] flex items-center justify-center tabular-nums">
              {counts.answeredMarked}
            </span>
            <span>Ans & Marked</span>
          </div>
          <div className="flex items-center gap-2 col-span-2">
            <span className="w-5 h-5 rounded bg-white text-slate-700 border border-slate-300 font-mono text-[11px] flex items-center justify-center tabular-nums">
              {counts.notVisited}
            </span>
            <span>Not Visited</span>
          </div>
        </div>

        <div className="mt-4 flex gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            onClick={() => setPaletteScope('section')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              paletteScope === 'section'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            This Section
          </button>
          <button
            onClick={() => setPaletteScope('all')}
            className={`flex-1 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              paletteScope === 'all'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            All ({orderedQuestions.length})
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div className="grid grid-cols-5 gap-2">
          {paletteItems.map(({ q, idx }) => {
            const status = getQuestionStatus(session.responses[q.id]);
            return (
              <button
                key={q.id}
                onClick={() => goToIndex(idx)}
                className={`h-9 rounded-md border text-xs font-mono font-semibold tabular-nums transition-colors ${getPaletteCellClass(
                  status,
                  idx === currentIdx,
                )}`}
                aria-label={`Go to question ${idx + 1}, status ${status.replace('_', ' ')}`}
              >
                {idx + 1}
              </button>
            );
          })}
        </div>
      </div>

      <div className="p-4 border-t border-slate-200 space-y-2">
        <button
          onClick={() => setShowSubmitModal(true)}
          className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
        >
          Submit Test
        </button>
        <button
          onClick={onExitWithoutSubmit}
          className="w-full py-2 px-4 text-xs font-medium text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors whitespace-nowrap"
        >
          Save & Exit Later
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-dvh flex flex-col bg-[#F7F8FA]">
      {/* Compact Top Exam Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-3 sm:px-4 lg:px-6 h-14 flex items-center justify-between gap-2 sm:gap-4">
        <div className="min-w-0 flex items-center gap-2 sm:gap-3">
          <button
            onClick={onExitWithoutSubmit}
            className="text-sm font-bold text-slate-900 tracking-tight whitespace-nowrap shrink-0 hover:text-blue-700"
          >
            ExamBench
          </button>
          <span className="hidden sm:inline text-slate-300" aria-hidden="true">
            |
          </span>
          <h1 className="hidden sm:block text-sm font-medium text-slate-700 truncate max-w-[300px]">
            {session.paperTitle}
          </h1>
          {session.candidateName && (
            <span className="hidden md:inline text-xs font-semibold text-blue-700 truncate max-w-[160px]">
              · {session.candidateName}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
          <div
            className={`inline-flex items-center gap-1 sm:gap-1.5 px-2 sm:px-2.5 py-1 rounded-md font-mono text-xs sm:text-sm font-semibold tabular-nums border ${
              timerUrgent
                ? 'bg-red-50 text-red-800 border-red-300'
                : timerWarn
                  ? 'bg-amber-50 text-amber-800 border-amber-300'
                  : 'bg-slate-50 text-slate-900 border-slate-200'
            }`}
            aria-live="polite"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{formatDuration(session.remainingSeconds)}</span>
            {timerUrgent && <span className="hidden sm:inline text-[11px] font-sans">Low</span>}
          </div>

          <button
            onClick={togglePause}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap"
          >
            {session.isPaused ? (
              <>
                <Play className="w-3.5 h-3.5" aria-hidden="true" />
                Resume
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">Pause</span>
              </>
            )}
          </button>

          <button
            onClick={() => setShowInstructions(true)}
            className="p-1.5 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md"
            aria-label="Exam instructions"
            title="Instructions"
          >
            <HelpCircle className="w-4 h-4" />
          </button>

          <button
            onClick={() => setShowPaletteMobile(true)}
            className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md"
          >
            <Grid className="w-3.5 h-3.5" aria-hidden="true" />
            Palette
          </button>

          <button
            onClick={() => setShowSubmitModal(true)}
            className="hidden sm:inline-flex items-center px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap"
          >
            Submit
          </button>
        </div>
      </header>

      {/* Section Tabs Bar */}
      <nav
        aria-label="Exam sections"
        className="bg-white border-b border-slate-200 px-3 sm:px-4 lg:px-6 overflow-x-auto"
      >
        <div className="flex items-center gap-1 py-2">
          {sections.map((sec) => {
            const secQs = orderedQuestions.filter((q) => q.section === sec);
            const answeredInSec = secQs.filter(
              (q) => session.responses[q.id]?.selectedOptionIndex !== null &&
                session.responses[q.id]?.selectedOptionIndex !== undefined,
            ).length;
            const isActive = currentQuestion.section === sec;
            const firstIdx = orderedQuestions.findIndex((q) => q.section === sec);
            return (
              <button
                key={sec}
                onClick={() => goToIndex(firstIdx)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-blue-50 text-blue-800 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
                }`}
              >
                <span>{sec}</span>
                <span className="font-mono tabular-nums text-[11px] opacity-80">
                  {answeredInSec}/{secQs.length}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Split Workspace */}
      <div className="flex-1 flex min-h-0">
        {/* Left Question Sheet */}
        <main className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 overflow-y-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6">
            {session.isPaused ? (
              <div className="max-w-lg mx-auto mt-10 sm:mt-16 rounded-xl border border-slate-200 bg-white p-6 sm:p-8 text-center">
                <Pause className="w-7 h-7 text-slate-400 mx-auto" aria-hidden="true" />
                <h2 className="mt-3 text-lg font-bold text-slate-900">Exam paused</h2>
                <p className="mt-2 text-sm text-slate-600">
                  Question text is hidden while the timer is paused. Your responses and elapsed
                  time are safely saved.
                </p>
                <button
                  onClick={togglePause}
                  className="mt-6 inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
                >
                  <Play className="w-4 h-4" aria-hidden="true" />
                  Resume Exam
                </button>
              </div>
            ) : (
              <div className="mx-auto max-w-[780px] rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:p-8">
                {/* Metadata Header */}
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-slate-200">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-900 text-sm tabular-nums">
                      Question {currentIdx + 1} of {orderedQuestions.length}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Paper Q{currentQuestion.questionNumber}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.section}</span>
                    <span aria-hidden="true">·</span>
                    <span>{currentQuestion.topic}</span>
                  </div>

                  <div className="flex items-center gap-3 text-xs font-mono tabular-nums">
                    <span className="text-emerald-700 font-medium">
                      +{paper.pattern.marksPerCorrect}
                    </span>
                    <span className="text-red-700 font-medium">
                      −{Math.abs(paper.pattern.negativeMarks)}
                    </span>
                    <span className="text-slate-400">·</span>
                    <span className="text-slate-500">
                      {currentResp?.timeSpentSeconds ?? 0}s on Q
                    </span>
                  </div>
                </div>

                {/* Question Stem */}
                <div className="mt-5 sm:mt-6 text-[15px] sm:text-[17px] leading-[1.7] text-slate-900 whitespace-pre-line break-words font-normal">
                  {currentQuestion.text}
                </div>

                {/* Embedded PDF Booklet Viewer for PDF-backed mock tests */}
                {paper.isPdfBacked && paper.pdfAssetUrl && (
                  <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 overflow-hidden">
                    <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-slate-100/90 border-b border-slate-200">
                      <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                        <FileText className="w-3.5 h-3.5 text-blue-700 shrink-0" aria-hidden="true" />
                        <span>
                          Booklet PDF · Page {currentQuestion.pdfPage ?? 1}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setShowPdfViewer((v) => !v)}
                          className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors"
                        >
                          {showPdfViewer ? 'Hide PDF' : 'Show PDF'}
                        </button>
                        <a
                          href={`${paper.pdfAssetUrl}#page=${currentQuestion.pdfPage ?? 1}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 hover:bg-blue-100 rounded-md transition-colors"
                        >
                          Open Page {currentQuestion.pdfPage ?? 1}
                          <ExternalLink className="w-3 h-3" aria-hidden="true" />
                        </a>
                      </div>
                    </div>
                    {showPdfViewer && (
                      <iframe
                        key={`${paper.id}-p-${currentQuestion.pdfPage ?? 1}`}
                        src={`${paper.pdfAssetUrl}#page=${currentQuestion.pdfPage ?? 1}`}
                        title={`${paper.title} — Page ${currentQuestion.pdfPage ?? 1}`}
                        className="w-full h-[420px] sm:h-[520px] bg-white border-0"
                      />
                    )}
                  </div>
                )}

                {currentQuestion.hasDiagram && (
                  <div className="max-w-full overflow-x-auto">
                    <QuestionDiagram
                      questionId={currentQuestion.id}
                      questionNumber={currentQuestion.questionNumber}
                    />
                  </div>
                )}

                {currentQuestion.diagramNote && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                    {currentQuestion.diagramNote}
                  </div>
                )}

                {/* Options List */}
                <div className="mt-7 space-y-3" role="radiogroup" aria-label="Answer options">
                  {optionOrder.map((origIdx, displayIdx) => {
                    const isSelected = currentResp?.selectedOptionIndex === origIdx;
                    const optText = currentQuestion.options[origIdx] ?? '';
                    return (
                      <button
                        key={origIdx}
                        type="button"
                        role="radio"
                        aria-checked={isSelected}
                        onClick={() => selectOption(origIdx)}
                        className={`w-full text-left flex items-start gap-3.5 px-4 py-3.5 rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700 ${
                          isSelected
                            ? 'border-blue-700 bg-blue-50/70 text-slate-900'
                            : 'border-slate-200 bg-white hover:bg-slate-50 hover:border-slate-300 text-slate-800'
                        }`}
                      >
                        <span
                          className={`mt-0.5 w-7 h-7 rounded-md flex items-center justify-center text-xs font-mono font-semibold shrink-0 border ${
                            isSelected
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-slate-50 text-slate-600 border-slate-300'
                          }`}
                        >
                          {isSelected ? <Check className="w-4 h-4" /> : OPT_LABELS[displayIdx]}
                        </span>
                        <span className="text-[14px] sm:text-[15px] leading-relaxed pt-0.5 break-words min-w-0 flex-1">{optText}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Keyboard shortcuts hint */}
                <p className="hidden sm:block mt-6 text-xs text-slate-400">
                  Shortcuts: Keys <span className="font-mono">1–4</span> select option ·{' '}
                  <span className="font-mono">← / →</span> navigate ·{' '}
                  <span className="font-mono">M</span> mark & next ·{' '}
                  <span className="font-mono">C</span> clear
                </p>
              </div>
            )}
          </div>

          {/* Bottom Exam Action Bar */}
          <footer className="sticky bottom-0 z-20 bg-white border-t border-slate-200 px-3 sm:px-8 py-2.5 sm:py-3 pb-[max(0.625rem,env(safe-area-inset-bottom))] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 sm:gap-3">
            <div className="flex items-center gap-2">
              <button
                onClick={toggleMarkAndNext}
                disabled={session.isPaused}
                className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 text-xs sm:text-sm font-medium text-violet-800 bg-violet-50 border border-violet-200 hover:bg-violet-100 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                <Flag className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span className="sm:hidden">
                  {currentResp?.markedForReview ? 'Unmark & Next' : 'Mark & Next'}
                </span>
                <span className="hidden sm:inline">
                  {currentResp?.markedForReview ? 'Unmark & Next' : 'Mark for Review & Next'}
                </span>
              </button>
              <button
                onClick={clearResponse}
                disabled={
                  session.isPaused ||
                  currentResp?.selectedOptionIndex === null ||
                  currentResp?.selectedOptionIndex === undefined
                }
                className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                Clear
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => goToIndex(currentIdx - 1)}
                disabled={currentIdx === 0 || session.isPaused}
                className="inline-flex items-center justify-center gap-1 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-40 rounded-lg transition-colors whitespace-nowrap"
              >
                <ChevronLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
                Previous
              </button>
              {currentIdx < orderedQuestions.length - 1 ? (
                <button
                  onClick={() => goToIndex(currentIdx + 1)}
                  disabled={session.isPaused}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  Save & Next
                  <ChevronRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              ) : (
                <button
                  onClick={() => setShowSubmitModal(true)}
                  className="flex-1 sm:flex-none inline-flex items-center justify-center gap-1 px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                >
                  Review & Submit
                </button>
              )}
            </div>
          </footer>
        </main>

        {/* Right Desktop Palette */}
        <aside className="hidden lg:flex w-[300px] shrink-0 bg-white border-l border-slate-200 flex-col">
          {renderPaletteContent()}
        </aside>
      </div>

      {/* Mobile Palette Overlay */}
      {showPaletteMobile && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex justify-end bg-slate-900/40"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowPaletteMobile(false);
          }}
        >
          <div className="w-[300px] max-w-[90vw] bg-white h-dvh pb-[env(safe-area-inset-bottom)] shadow-xl">
            {renderPaletteContent()}
          </div>
        </div>
      )}

      {/* Submit Confirmation Modal */}
      {showSubmitModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="submit-modal-title"
            className="w-full max-w-md max-h-[90dvh] overflow-y-auto rounded-xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl"
          >
            <h2 id="submit-modal-title" className="text-lg font-bold text-slate-900">
              Submit mock test?
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              Once submitted, your scorecard, subject breakdown, and mistake analysis will be
              generated immediately.
            </p>

            <div className="mt-5 grid grid-cols-2 gap-3 text-sm">
              <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
                <span className="text-xs text-emerald-800 block">Answered</span>
                <span className="font-mono font-bold text-lg text-emerald-900 tabular-nums">
                  {counts.answered + counts.answeredMarked}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-xs text-slate-600 block">Unanswered</span>
                <span className="font-mono font-bold text-lg text-slate-900 tabular-nums">
                  {counts.notAnswered + counts.marked + counts.notVisited}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-violet-50 border border-violet-200">
                <span className="text-xs text-violet-800 block">Marked for Review</span>
                <span className="font-mono font-bold text-lg text-violet-900 tabular-nums">
                  {counts.marked + counts.answeredMarked}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200">
                <span className="text-xs text-amber-800 block">Time Remaining</span>
                <span className="font-mono font-bold text-lg text-amber-900 tabular-nums">
                  {formatDuration(session.remainingSeconds)}
                </span>
              </div>
            </div>

            <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-2">
              <button
                onClick={() => setShowSubmitModal(false)}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg"
              >
                Continue Test
              </button>
              <button
                onClick={() => {
                  setShowSubmitModal(false);
                  onSubmitExam(session);
                }}
                className="w-full sm:w-auto px-4 py-2.5 sm:py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                Confirm Submit
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Instructions Modal */}
      {showInstructions && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50">
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-lg max-h-[90dvh] overflow-y-auto rounded-xl bg-white border border-slate-200 p-5 sm:p-6 shadow-xl"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-slate-900">Exam Pattern & Instructions</h2>
              <button
                onClick={() => setShowInstructions(false)}
                className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md"
                aria-label="Close instructions"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-sm text-slate-700 leading-relaxed">
              <p>{paper.pattern.instructions}</p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 sm:gap-3 pt-2 font-mono text-xs tabular-nums">
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 font-sans block">Duration</span>
                  <span className="text-slate-900 font-semibold">{paper.pattern.durationMinutes} min</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 font-sans block">Correct</span>
                  <span className="text-emerald-700 font-semibold">+{paper.pattern.marksPerCorrect}</span>
                </div>
                <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="text-slate-500 font-sans block">Penalty</span>
                  <span className="text-red-700 font-semibold">−{Math.abs(paper.pattern.negativeMarks)}</span>
                </div>
              </div>
              <p className="text-xs text-slate-500 pt-1">
                Note: Questions marked for review with a selected option ARE evaluated in final
                scoring, matching standard CBT exam rules.
              </p>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                onClick={() => setShowInstructions(false)}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

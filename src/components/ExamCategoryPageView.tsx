import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BarChart3,
  BookOpen,
  Download,
  Edit3,
  FileText,
  FileUp,
  History,
  Landmark,
  Layers,
  LayoutGrid,
  Play,
  Plus,
  Shield,
  Trash2,
} from 'lucide-react';
import type {
  ActiveSession,
  CompletedAttempt,
  ExamCategory,
  ExamPaper,
  ExamTestType,
} from '../types/exam';
import { computeAttemptAnalytics } from '../lib/analytics';
import {
  formatDuration,
  getPaperCategory,
  getPaperTestType,
} from '../lib/storage';
import {
  AP_CONSTABLE_SECTION_BLUEPRINT,
  AP_CONSTABLE_SUBJECTS,
  AP_SI_SECTION_BLUEPRINT,
  AP_SI_SUBJECTS,
  EXAM_CATEGORY_LABELS,
  EXAM_TEST_TYPE_LABELS,
  EXAM_TEST_TYPE_LIST,
  EXAM_TEST_TYPE_SHORT,
  TG_POLICE_SECTION_BLUEPRINT,
  TG_POLICE_SUBJECTS,
} from '../data/blueprintPaper';
import { AP_CONSTABLE_MT10_SECTION_BLUEPRINT } from '../data/buildApConstablePaper';
import { TG_SI_2026_SECTION_BLUEPRINT } from '../data/buildTgSi2026Paper';
import {
  TG_CONSTABLE_2026_PAPER_ID,
  TG_CONSTABLE_2026_SECTION_BLUEPRINT,
} from '../data/buildTgConstable2026Paper';

export type PaperTestTypeFilter = 'all' | ExamTestType;

interface ExamCategoryPageViewProps {
  category: ExamCategory;
  selectedTestType: PaperTestTypeFilter;
  papers: ExamPaper[];
  attempts: CompletedAttempt[];
  activeSession: ActiveSession | null;
  onBackToExams: () => void;
  onSwitchCategory: (category: ExamCategory) => void;
  onSelectTestType: (testType: PaperTestTypeFilter) => void;
  onChangePaperClassification: (
    paperId: string,
    patch: { examCategory?: ExamCategory; testType?: ExamTestType; subjectTag?: string },
  ) => void;
  onStartExam: (paper: ExamPaper) => void;
  onStartSectionalTest: (sourcePaper: ExamPaper, sectionName: string) => void;
  onResumeSession: () => void;
  onDiscardSession: () => void;
  onOpenImport: (category: ExamCategory, testType: ExamTestType, subjectTag?: string) => void;
  onEditPaper: (paper: ExamPaper) => void;
  onDeletePaper: (paperId: string) => void;
  onExportPaper: (paper: ExamPaper) => void;
  onOpenAttemptedExams: (category: ExamCategory) => void;
}

const TEST_TYPE_ICONS: Record<ExamTestType, React.ComponentType<{ className?: string }>> = {
  'full-mock': FileText,
  sectional: LayoutGrid,
  chapter: BookOpen,
  pyq: History,
};

export const ExamCategoryPageView: React.FC<ExamCategoryPageViewProps> = ({
  category,
  selectedTestType,
  papers,
  attempts,
  activeSession,
  onBackToExams,
  onSwitchCategory,
  onSelectTestType,
  onChangePaperClassification,
  onStartExam,
  onStartSectionalTest,
  onResumeSession,
  onDiscardSession,
  onOpenImport,
  onEditPaper,
  onDeletePaper,
  onExportPaper,
  onOpenAttemptedExams,
}) => {
  const [selectedSubject, setSelectedSubject] = useState<string>('ALL');
  const [selectedSectionalPaperId, setSelectedSectionalPaperId] = useState<string>('');

  const otherCategories = (['ap-si', 'ap-constable', 'tg-police'] as ExamCategory[]).filter(
    (c) => c !== category,
  );
  const CategoryIcon =
    category === 'ap-si' ? Award : category === 'tg-police' ? Landmark : Shield;

  const examPapers = useMemo(
    () => papers.filter((p) => getPaperCategory(p) === category),
    [papers, category],
  );

  const attemptByPaper = useMemo(() => {
    const map = new Map<string, CompletedAttempt>();
    for (const att of attempts) {
      if (!map.has(att.paperId)) {
        map.set(att.paperId, att);
      }
    }
    return map;
  }, [attempts]);

  const counts = useMemo(() => {
    const result: { total: number } & Record<ExamTestType, number> = {
      total: 0,
      'full-mock': 0,
      sectional: 0,
      chapter: 0,
      pyq: 0,
    };
    for (const p of examPapers) {
      const t = getPaperTestType(p);
      result.total += 1;
      result[t] += 1;
    }
    return result;
  }, [examPapers]);

  const fullBuiltInPapers = useMemo(
    () => examPapers.filter((p) => p.questions.length >= 200 && !p.isBlueprintSample),
    [examPapers],
  );

  const fullBuiltInPaper = useMemo(
    () =>
      fullBuiltInPapers.find((p) => p.id === selectedSectionalPaperId) ??
      fullBuiltInPapers[0] ??
      null,
    [fullBuiltInPapers, selectedSectionalPaperId],
  );

  const realSections = useMemo(() => {
    if (!fullBuiltInPaper) return [];
    const countsMap = new Map<string, number>();
    for (const q of fullBuiltInPaper.questions) {
      countsMap.set(q.section, (countsMap.get(q.section) ?? 0) + 1);
    }
    const blueprint =
      fullBuiltInPaper.id === TG_CONSTABLE_2026_PAPER_ID
        ? TG_CONSTABLE_2026_SECTION_BLUEPRINT
        : category === 'ap-constable'
          ? AP_CONSTABLE_MT10_SECTION_BLUEPRINT
          : category === 'tg-police'
            ? TG_SI_2026_SECTION_BLUEPRINT
            : AP_SI_SECTION_BLUEPRINT;
    return blueprint.map((sec) => ({
      section: sec.section,
      range: sec.range,
      count: countsMap.get(sec.section) ?? sec.count,
    }));
  }, [fullBuiltInPaper, category]);

  const filteredPapers = useMemo(() => {
    let list = examPapers;
    if (selectedTestType !== 'all') {
      list = list.filter((p) => getPaperTestType(p) === selectedTestType);
    }
    if (
      (selectedTestType === 'sectional' || selectedTestType === 'chapter') &&
      selectedSubject !== 'ALL'
    ) {
      list = list.filter(
        (p) =>
          p.subjectTag === selectedSubject ||
          p.questions.some((q) => q.section === selectedSubject),
      );
    }
    return list;
  }, [examPapers, selectedTestType, selectedSubject]);

  const examAttempts = useMemo(() => {
    const paperIds = new Set(examPapers.map((p) => p.id));
    return attempts.filter((a) => {
      if (paperIds.has(a.paperId)) return true;
      const lower = a.paperTitle.toLowerCase();
      if (category === 'tg-police') {
        return (
          lower.includes('tg ') ||
          lower.includes('tg-') ||
          lower.includes('telangana') ||
          lower.includes('tslprb') ||
          lower.includes('tgprb') ||
          a.paperId.startsWith('sectional-tg-')
        );
      }
      if (category === 'ap-constable') {
        return lower.includes('constable') || a.paperId.startsWith('sectional-ap-constable');
      }
      return lower.includes('ap si') || a.paperId.startsWith('sectional-ap-si');
    });
  }, [attempts, examPapers, category]);

  const subjectList =
    category === 'ap-constable'
      ? AP_CONSTABLE_SUBJECTS
      : category === 'tg-police'
        ? TG_POLICE_SUBJECTS
        : AP_SI_SUBJECTS;
  const activeAddType: ExamTestType = selectedTestType === 'all' ? 'full-mock' : selectedTestType;

  const heading =
    selectedTestType === 'all'
      ? `All ${EXAM_CATEGORY_LABELS[category]} Tests`
      : `${EXAM_CATEGORY_LABELS[category]} — ${EXAM_TEST_TYPE_LABELS[selectedTestType]}`;

  const subheading =
    selectedTestType === 'sectional'
      ? 'Practice individual subjects under timed conditions or add new sectional papers.'
      : selectedTestType === 'chapter'
        ? 'Add and practice focused chapter-wise and topic-wise tests.'
        : selectedTestType === 'pyq'
          ? 'Store and attempt previous year question papers (PYQs).'
          : selectedTestType === 'full-mock'
            ? 'Full-length timed mock test papers matching the official exam pattern.'
            : `Full Mock Tests, Sectional Tests, Chapter Tests, and PYQs for ${EXAM_CATEGORY_LABELS[category]}.`;

  const showActiveSession =
    activeSession &&
    examPapers.some((p) => p.id === activeSession.paperId);

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      {/* Breadcrumb & Quick Switch Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
        <button
          type="button"
          onClick={onBackToExams}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-blue-700 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to All Exams
        </button>

        <div className="flex flex-wrap items-center gap-2">
          {otherCategories.map((other) => (
            <button
              key={other}
              type="button"
              onClick={() => {
                setSelectedSubject('ALL');
                onSwitchCategory(other);
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 hover:text-blue-800 bg-blue-50 hover:bg-blue-100 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap"
            >
              Open {EXAM_CATEGORY_LABELS[other]} Page
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          ))}
        </div>
      </div>

      {/* Dedicated Exam Page Header */}
      <section className="py-5 sm:py-7 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-5 sm:gap-6">
        <div className="flex items-start gap-4">
          <div className={`w-12 h-12 rounded-xl text-white flex items-center justify-center shrink-0 ${category === 'tg-police' ? 'bg-emerald-700' : 'bg-blue-700'}`}>
            <CategoryIcon className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-500">
              <span>{EXAM_CATEGORY_LABELS[category]} Prelims</span>
              <span aria-hidden="true">·</span>
              <span>
                {category === 'ap-si'
                  ? '8 Sections · 200 Qs · 180 min · +1 / 0'
                  : category === 'tg-police'
                    ? '8 Sections · 200 Qs · 180 min · +1 / −0.20'
                    : '9 Sections · 200 Qs · 180 min · +1 / 0'}
              </span>
            </div>
            <h1 className="mt-1 text-[clamp(1.6rem,3vw,2.25rem)] font-bold tracking-tight text-slate-900 leading-tight">
              {EXAM_CATEGORY_LABELS[category]} Mock Test Portal
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 max-w-[60ch]">
              {category === 'ap-si'
                ? 'Choose a Full Mock Test, Sectional Test, Chapter Test, or PYQ below to begin writing your timed AP SI exam.'
                : category === 'tg-police'
                  ? 'Organize and attempt TG Police (TSLPRB) SI & Constable Full Mock Tests, Sectional Tests, Chapter Tests, and PYQs.'
                  : 'Choose a Full Mock Test, Sectional Test, Chapter Test, or PYQ below to begin writing your timed AP Constable exam.'}
            </p>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 shrink-0">
          {fullBuiltInPaper && (
            <button
              type="button"
              onClick={() => onStartExam(fullBuiltInPaper)}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 sm:py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Play className="w-4 h-4" aria-hidden="true" />
              Start Full Mock (200 Qs)
            </button>
          )}
          <button
            type="button"
            onClick={() =>
              onOpenImport(
                category,
                activeAddType,
                selectedSubject !== 'ALL' ? selectedSubject : undefined,
              )
            }
            className={`inline-flex items-center justify-center gap-1.5 px-4 py-2.5 sm:py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
              fullBuiltInPaper
                ? 'text-blue-700 bg-blue-50 hover:bg-blue-100'
                : 'text-white bg-blue-700 hover:bg-blue-800'
            }`}
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            Add {EXAM_CATEGORY_LABELS[category]} Paper
          </button>
        </div>
      </section>

      {/* Resume in-progress test banner */}
      {showActiveSession && activeSession && (
        <section className="mt-6 rounded-xl border border-blue-200 bg-blue-50/70 p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-blue-800">Unfinished mock test saved</p>
            <h2 className="mt-1 text-base font-semibold text-slate-900">
              {activeSession.paperTitle}
            </h2>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-600 font-mono tabular-nums">
              <span>
                {Object.values(activeSession.responses).filter((r) => r.selectedOptionIndex !== null).length}{' '}
                / {activeSession.questionOrder.length} answered
              </span>
              <span aria-hidden="true">·</span>
              <span>{formatDuration(activeSession.remainingSeconds)} remaining</span>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2 w-full sm:w-auto shrink-0">
            <button
              onClick={onDiscardSession}
              className="px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
            >
              Discard
            </button>
            <button
              onClick={onResumeSession}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              Resume Test
            </button>
          </div>
        </section>
      )}

      {/* Main Split: Left-Side Sub-Sections + Right Content */}
      <section className="mt-6 lg:mt-8 grid grid-cols-1 lg:grid-cols-[248px_1fr] gap-6 lg:gap-8 items-start">
        <aside className="lg:sticky lg:top-24 rounded-xl border border-slate-200 bg-white overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-700">
              {EXAM_CATEGORY_LABELS[category]} Sections
            </h2>
            <span className="font-mono tabular-nums text-[11px] font-semibold text-slate-500">
              {counts.total}
            </span>
          </div>

          <nav
            aria-label={`${EXAM_CATEGORY_LABELS[category]} test sections`}
            className="flex lg:flex-col overflow-x-auto lg:overflow-visible divide-x lg:divide-x-0 lg:divide-y divide-slate-100"
          >
            <button
              type="button"
              onClick={() => {
                onSelectTestType('all');
                setSelectedSubject('ALL');
              }}
              className={`flex-1 lg:flex-none flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors whitespace-nowrap lg:whitespace-normal border-b-2 lg:border-b-0 lg:border-l-[3px] ${
                selectedTestType === 'all'
                  ? 'bg-blue-50/70 border-blue-700 text-blue-900'
                  : 'bg-white border-transparent text-slate-700 hover:bg-slate-50'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Layers
                  className={`w-4 h-4 shrink-0 ${
                    selectedTestType === 'all' ? 'text-blue-700' : 'text-slate-400'
                  }`}
                />
                <span className="text-sm font-semibold">All Tests</span>
              </span>
              <span className="font-mono tabular-nums text-xs font-semibold text-slate-500">
                {counts.total}
              </span>
            </button>

            {EXAM_TEST_TYPE_LIST.map((item) => {
              const Icon = TEST_TYPE_ICONS[item.id];
              const active = selectedTestType === item.id;
              const badgeCount =
                item.id === 'sectional' &&
                counts.sectional === 0 &&
                fullBuiltInPaper
                  ? realSections.length
                  : counts[item.id];

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectTestType(item.id);
                    setSelectedSubject('ALL');
                  }}
                  className={`flex-1 lg:flex-none flex items-center justify-between gap-3 px-4 py-3 text-left transition-colors whitespace-nowrap lg:whitespace-normal border-b-2 lg:border-b-0 lg:border-l-[3px] ${
                    active
                      ? 'bg-blue-50/70 border-blue-700 text-blue-900'
                      : 'bg-white border-transparent text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        active ? 'text-blue-700' : 'text-slate-400'
                      }`}
                    />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold leading-tight">
                        {item.label}
                      </span>
                      <span className="hidden lg:block mt-0.5 text-[11px] text-slate-500">
                        {item.desc}
                      </span>
                    </span>
                  </span>
                  <span
                    className={`font-mono tabular-nums text-xs font-semibold shrink-0 ${
                      active ? 'text-blue-700' : 'text-slate-500'
                    }`}
                  >
                    {badgeCount}
                  </span>
                </button>
              );
            })}
          </nav>

          <div className="p-3 sm:p-3.5 border-t border-slate-100 bg-slate-50/50">
            <p className="text-[11px] font-medium text-slate-500 px-1 mb-2">
              Add to {EXAM_CATEGORY_LABELS[category]}:
            </p>
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              {EXAM_TEST_TYPE_LIST.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onOpenImport(
                      category,
                      item.id,
                      selectedSubject !== 'ALL' ? selectedSubject : undefined,
                    )
                  }
                  className="w-full inline-flex items-center justify-between gap-2 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:border-blue-300 hover:text-blue-700 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
                    <Plus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span className="truncate">Add {item.short}</span>
                  </span>
                  <ArrowRight className="w-3 h-3 text-slate-400 shrink-0" aria-hidden="true" />
                </button>
              ))}
            </div>
          </div>
        </aside>

        {/* Right-Hand Content Area */}
        <div className="min-w-0 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight">{heading}</h2>
              <p className="mt-1 text-sm text-slate-600">{subheading}</p>
            </div>
            <button
              onClick={() =>
                onOpenImport(
                  category,
                  activeAddType,
                  selectedSubject !== 'ALL' ? selectedSubject : undefined,
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Add {EXAM_TEST_TYPE_SHORT[activeAddType]} Paper
            </button>
          </div>

          {/* Subject Filter Chips for Sectional & Chapter Tests */}
          {(selectedTestType === 'sectional' || selectedTestType === 'chapter') && (
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedSubject('ALL')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                  selectedSubject === 'ALL'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                All Subjects
              </button>
              {subjectList.map((subj) => (
                <button
                  key={subj}
                  type="button"
                  onClick={() => setSelectedSubject(subj)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    selectedSubject === subj
                      ? 'bg-blue-700 border-blue-700 text-white'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-700'
                  }`}
                >
                  {subj}
                </button>
              ))}
            </div>
          )}

          {/* Built-in Subject Sectional Tests */}
          {(selectedTestType === 'sectional' || selectedTestType === 'all') &&
            fullBuiltInPaper &&
            realSections.length > 0 && (
              <div className="rounded-xl border border-slate-200 bg-white overflow-hidden">
                <div className="px-4 sm:px-5 py-3.5 border-b border-slate-100 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900">
                      {fullBuiltInPaper.title.replace(/\s*\(Full 200 Qs\)\s*/i, '')} — Subject Sectional Tests
                    </h3>
                    <p className="text-xs text-slate-500">
                      Click Start to write any subject immediately with the real questions from Set{' '}
                      {fullBuiltInPaper.setCode ?? 'Paper'}.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0 max-w-full">
                    {fullBuiltInPapers.length > 1 && (
                      <select
                        value={fullBuiltInPaper.id}
                        aria-label="Select source full mock paper for sectional tests"
                        onChange={(e) => {
                          setSelectedSectionalPaperId(e.target.value);
                          setSelectedSubject('ALL');
                        }}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600 max-w-full min-w-0 flex-1 sm:flex-none"
                      >
                        {fullBuiltInPapers.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title.replace(/\s*\(Full 200 Qs\)\s*/i, '')}
                          </option>
                        ))}
                      </select>
                    )}
                    <span className="font-mono tabular-nums text-xs text-slate-500 whitespace-nowrap">
                      {realSections.length} sections
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 divide-slate-100">
                  {realSections
                    .filter((sec) => selectedSubject === 'ALL' || sec.section === selectedSubject)
                    .map((sec) => (
                      <div
                        key={sec.section}
                        className="p-4 flex items-center justify-between gap-3 border-b border-slate-100 sm:odd:border-r"
                      >
                        <div className="min-w-0">
                          <h4 className="text-sm font-semibold text-slate-900 truncate">
                            {sec.section}
                          </h4>
                          <p className="mt-0.5 text-xs text-slate-500 font-mono tabular-nums">
                            {sec.range} · {sec.count} Qs · {Math.max(10, Math.round(sec.count * 0.9))} min
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onStartSectionalTest(fullBuiltInPaper, sec.section)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors whitespace-nowrap shrink-0"
                        >
                          <Play className="w-3 h-3" aria-hidden="true" />
                          Start
                        </button>
                      </div>
                    ))}
                </div>
              </div>
            )}

          {/* Saved Papers for This Exam */}
          {filteredPapers.length === 0 ? (
            !(selectedTestType === 'sectional' && fullBuiltInPaper) && (
              <div className="rounded-xl border border-dashed border-slate-300 bg-white p-6 sm:p-10 text-center">
                <div className="w-10 h-10 rounded-lg bg-slate-100 text-slate-600 mx-auto flex items-center justify-center">
                  {selectedTestType === 'chapter' ? (
                    <BookOpen className="w-5 h-5" />
                  ) : selectedTestType === 'pyq' ? (
                    <History className="w-5 h-5" />
                  ) : selectedTestType === 'sectional' ? (
                    <LayoutGrid className="w-5 h-5" />
                  ) : (
                    <CategoryIcon className="w-5 h-5" />
                  )}
                </div>
                <h3 className="mt-3 text-base font-semibold text-slate-900">
                  No {EXAM_CATEGORY_LABELS[category]}{' '}
                  {selectedTestType === 'all'
                    ? 'papers'
                    : EXAM_TEST_TYPE_LABELS[selectedTestType].toLowerCase()}{' '}
                  yet
                </h3>
                <p className="mt-1.5 text-sm text-slate-600 max-w-md mx-auto">
                  Upload a PDF, paste text/JSON, or create a new paper directly inside{' '}
                  <strong>
                    {EXAM_CATEGORY_LABELS[category]} →{' '}
                    {selectedTestType === 'all'
                      ? 'Full Mock Tests'
                      : EXAM_TEST_TYPE_LABELS[selectedTestType]}
                  </strong>
                  .
                </p>

                {(category === 'ap-constable' || category === 'tg-police') &&
                  selectedTestType === 'all' && (
                    <div className="mt-5 max-w-md mx-auto text-left rounded-lg border border-slate-200 bg-slate-50/70 p-4 text-xs divide-y divide-slate-200/70">
                      {(category === 'tg-police'
                        ? TG_POLICE_SECTION_BLUEPRINT
                        : AP_CONSTABLE_SECTION_BLUEPRINT
                      ).map((item) => (
                        <div
                          key={item.section}
                          className="py-1.5 flex items-center justify-between gap-3"
                        >
                          <span className="font-medium text-slate-900">{item.section}</span>
                          <span className="text-slate-500 text-right">{item.detail}</span>
                        </div>
                      ))}
                    </div>
                  )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    onClick={() =>
                      onOpenImport(
                        category,
                        activeAddType,
                        selectedSubject !== 'ALL' ? selectedSubject : undefined,
                      )
                    }
                    className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap"
                  >
                    <FileUp className="w-4 h-4" aria-hidden="true" />
                    Add {EXAM_CATEGORY_LABELS[category]} {EXAM_TEST_TYPE_SHORT[activeAddType]}
                  </button>
                </div>
              </div>
            )
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
              {filteredPapers.map((paper) => {
                const sections = Array.from(new Set(paper.questions.map((q) => q.section)));
                const maxMarks = paper.questions.length * paper.pattern.marksPerCorrect;
                const latest = attemptByPaper.get(paper.id);
                const latestStats = latest ? computeAttemptAnalytics(latest) : null;
                const paperCategory = getPaperCategory(paper);
                const paperTestType = getPaperTestType(paper);

                return (
                  <article
                    key={paper.id}
                    className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6 flex flex-col justify-between transition-colors hover:border-slate-300"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-blue-700">
                          {EXAM_CATEGORY_LABELS[paperCategory]}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-slate-800">
                          {EXAM_TEST_TYPE_SHORT[paperTestType]}
                        </span>
                        {paper.subjectTag && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{paper.subjectTag}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{paper.questions.length} Qs</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{sections.length} sec</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {paper.pattern.durationMinutes} min
                        </span>
                      </div>

                      <h3 className="mt-2.5 text-lg font-semibold text-slate-900 leading-snug">
                        {paper.title}
                      </h3>
                      <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2">
                        {paper.description || 'Custom mock test paper configured in ExamBench.'}
                      </p>

                      <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-3 gap-2 sm:gap-4 text-xs">
                        <div>
                          <span className="text-slate-500 block">Marking</span>
                          <span className="mt-0.5 block font-mono tabular-nums font-medium text-slate-900">
                            +{paper.pattern.marksPerCorrect} / -{Math.abs(paper.pattern.negativeMarks)}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Max Marks</span>
                          <span className="mt-0.5 block font-mono tabular-nums font-medium text-slate-900">
                            {maxMarks}
                          </span>
                        </div>
                        <div>
                          <span className="text-slate-500 block">Latest Score</span>
                          <span className="mt-0.5 block font-mono tabular-nums font-medium text-slate-900">
                            {latestStats ? `${latestStats.netScore} / ${latestStats.maxScore}` : 'Not taken'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-5 pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <button
                          onClick={() => onStartExam(paper)}
                          disabled={paper.questions.length === 0}
                          className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
                        >
                          <Play className="w-3.5 h-3.5" aria-hidden="true" />
                          Start Mock Test
                        </button>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => onEditPaper(paper)}
                            title="Edit paper & pattern"
                            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            aria-label={`Edit ${paper.title}`}
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onExportPaper(paper)}
                            title="Export JSON"
                            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors"
                            aria-label={`Export ${paper.title} as JSON`}
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDeletePaper(paper.id)}
                            title="Delete paper"
                            className="p-2 text-slate-500 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                            aria-label={`Delete ${paper.title}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={paperCategory}
                          aria-label={`Exam section for ${paper.title}`}
                          onChange={(e) =>
                            onChangePaperClassification(paper.id, {
                              examCategory: e.target.value as ExamCategory,
                            })
                          }
                          className="flex-1 min-w-[115px] px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          <option value="ap-si">AP SI</option>
                          <option value="ap-constable">AP Constable</option>
                          <option value="tg-police">TG Police</option>
                        </select>
                        <select
                          value={paperTestType}
                          aria-label={`Test type for ${paper.title}`}
                          onChange={(e) =>
                            onChangePaperClassification(paper.id, {
                              testType: e.target.value as ExamTestType,
                            })
                          }
                          className="flex-1 min-w-[125px] px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:border-slate-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-600"
                        >
                          <option value="full-mock">Full Mock Test</option>
                          <option value="sectional">Sectional Test</option>
                          <option value="chapter">Chapter Test</option>
                          <option value="pyq">PYQ</option>
                        </select>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Link to Attempted Exams Box */}
          {examAttempts.length > 0 && (
            <div className="pt-2">
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">
                    {examAttempts.length} Completed {EXAM_CATEGORY_LABELS[category]}{' '}
                    {examAttempts.length === 1 ? 'Attempt' : 'Attempts'} Stored
                  </h3>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Open Attempted Exams to inspect full mock and sectional test analytics and
                    solutions.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onOpenAttemptedExams(category)}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap shrink-0"
                >
                  <BarChart3 className="w-3.5 h-3.5" aria-hidden="true" />
                  Open Attempted Exams
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};

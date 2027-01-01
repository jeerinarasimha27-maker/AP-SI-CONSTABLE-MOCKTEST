import type { ActiveSession, CompletedAttempt, ExamCategory, ExamPaper, ExamTestType } from '../types/exam';
import { AP_SI_FULL_PAPER, AP_SI_FULL_PAPER_ID } from '../data/buildApSiPaper';
import { AP_SI_MT8_FULL_PAPER, AP_SI_MT8_PAPER_ID } from '../data/buildApSiMt8Paper';
import { AP_SI_MT9_FULL_PAPER, AP_SI_MT9_PAPER_ID } from '../data/buildApSiMt9Paper';
import { AP_SI_MT10_FULL_PAPER, AP_SI_MT10_PAPER_ID } from '../data/buildApSiMt10Paper';
import {
  AP_CONSTABLE_FULL_PAPER,
  AP_CONSTABLE_FULL_PAPER_ID,
} from '../data/buildApConstablePaper';
import {
  AP_CONSTABLE_MT11_FULL_PAPER,
  AP_CONSTABLE_MT11_PAPER_ID,
} from '../data/buildApConstableMt11Paper';
import {
  TG_SI_2026_FULL_PAPER,
  TG_SI_2026_PAPER_ID,
} from '../data/buildTgSi2026Paper';
import {
  TG_CONSTABLE_2026_FULL_PAPER,
  TG_CONSTABLE_2026_PAPER_ID,
} from '../data/buildTgConstable2026Paper';

const PAPERS_KEY = 'exambench_papers_v1';
const ATTEMPTS_KEY = 'exambench_attempts_v1';
const ACTIVE_SESSION_KEY = 'exambench_active_session_v1';

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadPapers(): ExamPaper[] {
  const stored = safeParse<ExamPaper[]>(localStorage.getItem(PAPERS_KEY), []);
  if (stored.length === 0) {
    return [
      AP_SI_FULL_PAPER,
      AP_SI_MT8_FULL_PAPER,
      AP_SI_MT9_FULL_PAPER,
      AP_SI_MT10_FULL_PAPER,
      AP_CONSTABLE_FULL_PAPER,
      AP_CONSTABLE_MT11_FULL_PAPER,
      TG_SI_2026_FULL_PAPER,
      TG_CONSTABLE_2026_FULL_PAPER,
    ];
  }
  let list = stored.filter((p) => !p.isBlueprintSample);
  let changed = false;

  const hasSi = list.some((p) => p.id === AP_SI_FULL_PAPER_ID);
  if (!hasSi) {
    list = [AP_SI_FULL_PAPER, ...list];
    changed = true;
  } else {
    list = list.map((p) => (p.id === AP_SI_FULL_PAPER_ID ? AP_SI_FULL_PAPER : p));
  }

  const hasSiMt8 = list.some((p) => p.id === AP_SI_MT8_PAPER_ID);
  if (!hasSiMt8) {
    const siIdx = list.findIndex((p) => p.id === AP_SI_FULL_PAPER_ID);
    const insertAt = siIdx >= 0 ? siIdx + 1 : 0;
    list = [...list.slice(0, insertAt), AP_SI_MT8_FULL_PAPER, ...list.slice(insertAt)];
    changed = true;
  } else {
    list = list.map((p) => (p.id === AP_SI_MT8_PAPER_ID ? AP_SI_MT8_FULL_PAPER : p));
  }

  const hasSiMt9 = list.some((p) => p.id === AP_SI_MT9_PAPER_ID);
  if (!hasSiMt9) {
    const siMt8Idx = list.findIndex((p) => p.id === AP_SI_MT8_PAPER_ID);
    const insertAt = siMt8Idx >= 0 ? siMt8Idx + 1 : 0;
    list = [...list.slice(0, insertAt), AP_SI_MT9_FULL_PAPER, ...list.slice(insertAt)];
    changed = true;
  } else {
    list = list.map((p) => (p.id === AP_SI_MT9_PAPER_ID ? AP_SI_MT9_FULL_PAPER : p));
  }

  const hasSiMt10 = list.some((p) => p.id === AP_SI_MT10_PAPER_ID);
  if (!hasSiMt10) {
    const siMt9Idx = list.findIndex((p) => p.id === AP_SI_MT9_PAPER_ID);
    const insertAt = siMt9Idx >= 0 ? siMt9Idx + 1 : 0;
    list = [...list.slice(0, insertAt), AP_SI_MT10_FULL_PAPER, ...list.slice(insertAt)];
    changed = true;
  } else {
    const existingMt10 = list.find((p) => p.id === AP_SI_MT10_PAPER_ID);
    if (
      existingMt10 &&
      (existingMt10.updatedAt !== AP_SI_MT10_FULL_PAPER.updatedAt || existingMt10.isPdfBacked)
    ) {
      changed = true;
    }
    list = list.map((p) => (p.id === AP_SI_MT10_PAPER_ID ? AP_SI_MT10_FULL_PAPER : p));
  }

  const hasConstable = list.some((p) => p.id === AP_CONSTABLE_FULL_PAPER_ID);
  if (!hasConstable) {
    const siMt10Idx = list.findIndex((p) => p.id === AP_SI_MT10_PAPER_ID);
    const insertAt = siMt10Idx >= 0 ? siMt10Idx + 1 : Math.min(1, list.length);
    list = [...list.slice(0, insertAt), AP_CONSTABLE_FULL_PAPER, ...list.slice(insertAt)];
    changed = true;
  } else {
    list = list.map((p) =>
      p.id === AP_CONSTABLE_FULL_PAPER_ID ? AP_CONSTABLE_FULL_PAPER : p,
    );
  }

  const hasConstableMt11 = list.some((p) => p.id === AP_CONSTABLE_MT11_PAPER_ID);
  if (!hasConstableMt11) {
    const constableIdx = list.findIndex((p) => p.id === AP_CONSTABLE_FULL_PAPER_ID);
    const insertAt = constableIdx >= 0 ? constableIdx + 1 : Math.min(2, list.length);
    list = [
      ...list.slice(0, insertAt),
      AP_CONSTABLE_MT11_FULL_PAPER,
      ...list.slice(insertAt),
    ];
    changed = true;
  } else {
    list = list.map((p) =>
      p.id === AP_CONSTABLE_MT11_PAPER_ID ? AP_CONSTABLE_MT11_FULL_PAPER : p,
    );
  }

  const hasTgSi2026 = list.some((p) => p.id === TG_SI_2026_PAPER_ID);
  if (!hasTgSi2026) {
    const constableIdx = list.findIndex((p) => p.id === AP_CONSTABLE_MT11_PAPER_ID);
    const insertAt = constableIdx >= 0 ? constableIdx + 1 : list.length;
    list = [...list.slice(0, insertAt), TG_SI_2026_FULL_PAPER, ...list.slice(insertAt)];
    changed = true;
  } else {
    list = list.map((p) =>
      p.id === TG_SI_2026_PAPER_ID ? TG_SI_2026_FULL_PAPER : p,
    );
  }

  const hasTgConstable2026 = list.some((p) => p.id === TG_CONSTABLE_2026_PAPER_ID);
  if (!hasTgConstable2026) {
    const tgSiIdx = list.findIndex((p) => p.id === TG_SI_2026_PAPER_ID);
    const insertAt = tgSiIdx >= 0 ? tgSiIdx + 1 : list.length;
    list = [...list.slice(0, insertAt), TG_CONSTABLE_2026_FULL_PAPER, ...list.slice(insertAt)];
    changed = true;
  } else {
    list = list.map((p) =>
      p.id === TG_CONSTABLE_2026_PAPER_ID ? TG_CONSTABLE_2026_FULL_PAPER : p,
    );
  }

  if (changed) {
    localStorage.setItem(PAPERS_KEY, JSON.stringify(list));
  }
  return list;
}

export function savePapers(papers: ExamPaper[]): void {
  localStorage.setItem(PAPERS_KEY, JSON.stringify(papers));
}

export function upsertPaper(paper: ExamPaper): ExamPaper[] {
  const current = loadPapers();
  const idx = current.findIndex((p) => p.id === paper.id);
  const updated =
    idx >= 0
      ? current.map((p) => (p.id === paper.id ? paper : p))
      : [paper, ...current];
  savePapers(updated);
  return updated;
}

export function getPaperCategory(paper: Pick<ExamPaper, 'examCategory' | 'title' | 'description'>): ExamCategory {
  if (
    paper.examCategory === 'ap-si' ||
    paper.examCategory === 'ap-constable' ||
    paper.examCategory === 'tg-police'
  ) {
    return paper.examCategory;
  }
  const haystack = `${paper.title} ${paper.description}`.toLowerCase();
  if (
    haystack.includes('tg ') ||
    haystack.includes('tg-') ||
    haystack.includes('telangana') ||
    haystack.includes('tslprb') ||
    haystack.includes('tgprb')
  ) {
    return 'tg-police';
  }
  if (haystack.includes('constable') || haystack.includes('pc ')) {
    return 'ap-constable';
  }
  return 'ap-si';
}

export function getPaperTestType(
  paper: Pick<ExamPaper, 'testType' | 'title' | 'description'>,
): ExamTestType {
  if (
    paper.testType === 'full-mock' ||
    paper.testType === 'sectional' ||
    paper.testType === 'chapter' ||
    paper.testType === 'pyq'
  ) {
    return paper.testType;
  }
  const haystack = `${paper.title} ${paper.description}`.toLowerCase();
  if (haystack.includes('pyq') || haystack.includes('previous year')) return 'pyq';
  if (haystack.includes('chapter') || haystack.includes('topic test')) return 'chapter';
  if (haystack.includes('sectional') || haystack.includes('section test')) return 'sectional';
  return 'full-mock';
}

export function slugifySectionName(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
}

/**
 * Rebuilds a dynamically generated sectional test paper from its parent paper
 * using its deterministic id format: `sectional-${sourcePaperId}-${sectionSlug}`.
 */
export function resolveSectionalPaperFromId(
  paperId: string,
  papers: ExamPaper[],
): ExamPaper | null {
  if (!paperId.startsWith('sectional-')) return null;
  const rest = paperId.slice('sectional-'.length);
  for (const source of papers) {
    const prefix = `${source.id}-`;
    if (!rest.startsWith(prefix)) continue;
    const slug = rest.slice(prefix.length);
    const matchingSection = Array.from(new Set(source.questions.map((q) => q.section))).find(
      (sec) => slugifySectionName(sec) === slug,
    );
    if (!matchingSection) continue;
    const sectionQs = source.questions.filter((q) => q.section === matchingSection);
    if (sectionQs.length === 0) continue;
    const mins = Math.max(10, Math.round(sectionQs.length * 0.9));
    return {
      id: paperId,
      title: `${matchingSection} Sectional Test (${
        source.setCode
          ? `Set ${source.setCode}`
          : getPaperCategory(source) === 'ap-constable'
            ? 'AP Constable'
            : getPaperCategory(source) === 'tg-police'
              ? 'TG Police'
              : 'AP SI'
      })`,
      description: `${sectionQs.length} ${matchingSection} questions from ${source.title}.`,
      examCategory: getPaperCategory(source),
      testType: 'sectional',
      subjectTag: matchingSection,
      createdAt: source.createdAt,
      updatedAt: source.updatedAt,
      pattern: {
        ...source.pattern,
        durationMinutes: mins,
        shuffleQuestions: false,
        shuffleOptions: false,
        instructions: `${matchingSection} sectional test: ${sectionQs.length} questions in ${mins} minutes (+${source.pattern.marksPerCorrect} / -${Math.abs(source.pattern.negativeMarks)}).`,
      },
      questions: sectionQs,
    };
  }
  return null;
}

export function getAttemptCategory(attempt: CompletedAttempt, papers: ExamPaper[]): ExamCategory {
  if (
    attempt.examCategory === 'ap-si' ||
    attempt.examCategory === 'ap-constable' ||
    attempt.examCategory === 'tg-police'
  ) {
    return attempt.examCategory;
  }
  const direct = papers.find((p) => p.id === attempt.paperId);
  if (direct) return getPaperCategory(direct);
  const sectional = resolveSectionalPaperFromId(attempt.paperId, papers);
  if (sectional?.examCategory) return sectional.examCategory;
  const hay = attempt.paperTitle.toLowerCase();
  if (
    hay.includes('tg ') ||
    hay.includes('tg-') ||
    hay.includes('telangana') ||
    hay.includes('tslprb') ||
    hay.includes('tgprb')
  ) {
    return 'tg-police';
  }
  if (hay.includes('constable') || hay.includes('pc ')) return 'ap-constable';
  return 'ap-si';
}

export function getAttemptTestType(
  attempt: CompletedAttempt,
  papers: ExamPaper[],
): ExamTestType | 'drill' {
  if (attempt.paperId.startsWith('sectional-')) return 'sectional';
  if (
    attempt.testType === 'full-mock' ||
    attempt.testType === 'sectional' ||
    attempt.testType === 'chapter' ||
    attempt.testType === 'pyq'
  ) {
    return attempt.testType;
  }
  const direct = papers.find((p) => p.id === attempt.paperId);
  if (direct) return getPaperTestType(direct);
  const hay = attempt.paperTitle.toLowerCase();
  if (hay.includes('missed questions') || attempt.paperId.startsWith('drill-')) return 'drill';
  if (hay.includes('sectional') || hay.includes('section test')) return 'sectional';
  if (hay.includes('chapter') || hay.includes('topic test')) return 'chapter';
  if (hay.includes('pyq') || hay.includes('previous year')) return 'pyq';
  return attempt.isMistakeDrill ? 'drill' : 'full-mock';
}

export function deletePaperById(id: string): ExamPaper[] {
  const current = loadPapers().filter((p) => p.id !== id);
  savePapers(current);
  return current;
}

export function updatePaperCategory(id: string, examCategory: ExamCategory): ExamPaper[] {
  return updatePaperClassification(id, { examCategory });
}

export function updatePaperClassification(
  id: string,
  patch: { examCategory?: ExamCategory; testType?: ExamTestType; subjectTag?: string },
): ExamPaper[] {
  const current = loadPapers().map((p) =>
    p.id === id ? { ...p, ...patch, updatedAt: new Date().toISOString() } : p,
  );
  savePapers(current);
  return current;
}

export function loadAttempts(): CompletedAttempt[] {
  return safeParse<CompletedAttempt[]>(localStorage.getItem(ATTEMPTS_KEY), []);
}

export function saveAttempt(attempt: CompletedAttempt): CompletedAttempt[] {
  const current = loadAttempts();
  const updated = [attempt, ...current];
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  return updated;
}

export function deleteAttemptById(id: string): CompletedAttempt[] {
  const updated = loadAttempts().filter((a) => a.id !== id);
  localStorage.setItem(ATTEMPTS_KEY, JSON.stringify(updated));
  return updated;
}

export function loadActiveSession(): ActiveSession | null {
  return safeParse<ActiveSession | null>(localStorage.getItem(ACTIVE_SESSION_KEY), null);
}

export function saveActiveSession(session: ActiveSession | null): void {
  if (!session) {
    localStorage.removeItem(ACTIVE_SESSION_KEY);
  } else {
    localStorage.setItem(ACTIVE_SESSION_KEY, JSON.stringify(session));
  }
}

export function formatDuration(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatCompactTime(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  if (clamped < 60) return `${clamped}s`;
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  if (mins < 60) return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
  const hrs = Math.floor(mins / 60);
  const remMins = mins % 60;
  return `${hrs}h ${remMins}m`;
}

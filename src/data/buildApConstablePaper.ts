import type { ExamPaper } from '../types/exam';
import { AP_CONSTABLE_MT10_PART1 } from './apConstableMt10Part1';
import { AP_CONSTABLE_MT10_PART2 } from './apConstableMt10Part2';

export const ATTACHED_CONSTABLE_PDF_PATH = '/assets/aistudio/constble_mocktest_1_d1de9a23.pdf';

export const AP_CONSTABLE_MT10_SECTION_BLUEPRINT = [
  { section: 'English', range: 'Q1–Q30', count: 30 },
  { section: 'Arithmetic', range: 'Q31–Q52', count: 22 },
  { section: 'Reasoning & Mental Ability', range: 'Q53–Q75', count: 23 },
  { section: 'General Science', range: 'Q76–Q105', count: 30 },
  { section: 'Geography', range: 'Q106–Q120', count: 15 },
  { section: 'Indian Polity', range: 'Q121–Q135', count: 15 },
  { section: 'History & Indian Culture', range: 'Q136–Q165', count: 30 },
  { section: 'Indian Economy', range: 'Q166–Q175', count: 10 },
  { section: 'Current Affairs', range: 'Q176–Q200', count: 25 },
] as const;

export const AP_CONSTABLE_FULL_PAPER_ID = 'ap-constable-prelims-mt-10-full-200';

export const AP_CONSTABLE_FULL_PAPER: ExamPaper = {
  id: AP_CONSTABLE_FULL_PAPER_ID,
  title: 'AP Constable Prelims MT - 10 (Full 200 Qs)',
  description:
    'Complete 200-question AP Constable Prelims Mock Test - 10 (Set C-1, Booklet C) across all 9 exact booklet sections: English (30), Arithmetic (22), Reasoning & Mental Ability (23), General Science (30), Geography (15), Indian Polity (15), History & Indian Culture (30), Indian Economy (10), and Current Affairs (25). Includes original diagrams for Q56, Q63, Q64, and Q65 plus verified solutions.',
  examCategory: 'ap-constable',
  testType: 'full-mock',
  createdAt: '2026-12-21T00:00:00.000Z',
  updatedAt: '2026-12-21T00:00:00.000Z',
  isBlueprintSample: false,
  setCode: 'C-1',
  bookletCode: 'C',
  pdfAssetUrl: ATTACHED_CONSTABLE_PDF_PATH,
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'AP Constable Prelims MT - 10 (Set C-1, Booklet C): 200 questions in 180 minutes. One mark is awarded for every correct answer. There are NO negative marks. All sections match the exact booklet order (Q1–Q200). If any ambiguity arises between translations in the original booklet, the English text is treated as final.',
  },
  questions: [...AP_CONSTABLE_MT10_PART1, ...AP_CONSTABLE_MT10_PART2],
};

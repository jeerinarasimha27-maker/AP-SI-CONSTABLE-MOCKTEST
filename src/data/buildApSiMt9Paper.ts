import type { ExamPaper, Question } from '../types/exam';
import { AP_SI_MT9_PART1 } from './apSiMt9Part1';
import { AP_SI_MT9_PART2 } from './apSiMt9Part2';

export const ATTACHED_SI_MT9_PDF_PATH = '/assets/aistudio/SI_MOCKTEST_3_1494ecf5.pdf';

export const AP_SI_MT9_PAPER_ID = 'ap-si-prelims-mock-9-full-200';

const ALL_MT9_QUESTIONS: Question[] = [...AP_SI_MT9_PART1, ...AP_SI_MT9_PART2];

export const AP_SI_MT9_FULL_PAPER: ExamPaper = {
  id: AP_SI_MT9_PAPER_ID,
  title: 'AP SI Prelims Mock Test - 9 (Full 200 Qs)',
  description:
    'Complete 200-question AP SI Prelims Mock Test - 9 (Set B-1, Booklet B): Arithmetic (50), Reasoning (50), General Science (20), Geography (15), Indian Polity (15), History (20), Indian Economy (10), and Current Affairs (20) — with verified step-by-step solutions and embedded booklet diagrams.',
  examCategory: 'ap-si',
  testType: 'full-mock',
  setCode: 'B-1',
  bookletCode: 'B',
  pdfAssetUrl: ATTACHED_SI_MT9_PDF_PATH,
  createdAt: '2026-12-30T19:15:00.000Z',
  updatedAt: '2026-12-30T19:15:00.000Z',
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'This booklet contains 200 questions to be answered in 180 minutes. Each correct answer awards 1 mark. There are NO negative marks.',
  },
  questions: ALL_MT9_QUESTIONS,
};

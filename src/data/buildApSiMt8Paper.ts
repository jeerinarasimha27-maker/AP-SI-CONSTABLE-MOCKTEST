import type { ExamPaper } from '../types/exam';
import { AP_SI_MT8_PART1 } from './apSiMt8Part1';
import { AP_SI_MT8_PART2 } from './apSiMt8Part2';

export const ATTACHED_SI_MT8_PDF_PATH = '/assets/aistudio/SI_mocktest_2_103116fa.pdf';

export const AP_SI_MT8_PAPER_ID = 'ap-si-prelims-mock-8-full-200';

export const AP_SI_MT8_FULL_PAPER: ExamPaper = {
  id: AP_SI_MT8_PAPER_ID,
  title: 'AP SI Prelims Mock Test - 8 (Full 200 Qs)',
  description:
    'Complete 200-question AP SI Prelims Mock Test - 8 (Set B-1, Booklet B) across all 8 exact booklet sections: Arithmetic (50), Reasoning (50), General Science (20), Geography (15), Indian Polity (15), History (20), Indian Economy (10), and Current Affairs (20). Includes original diagrams for Q64, Q65, Q92, Q96, and Q98 plus verified solutions.',
  examCategory: 'ap-si',
  testType: 'full-mock',
  createdAt: '2026-12-22T00:00:00.000Z',
  updatedAt: '2026-12-22T00:00:00.000Z',
  isBlueprintSample: false,
  setCode: 'B-1',
  bookletCode: 'B',
  pdfAssetUrl: ATTACHED_SI_MT8_PDF_PATH,
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'AP SI Prelims Mock Test - 8 (Set B-1, Booklet B): 200 questions in 180 minutes. One mark is awarded for every correct answer. There are NO negative marks. All sections match the exact booklet order (Q1–Q200). If any ambiguity arises between translations in the original booklet, the English text is treated as final.',
  },
  questions: [...AP_SI_MT8_PART1, ...AP_SI_MT8_PART2],
};

import type { ExamPaper } from '../types/exam';
import { TG_CONSTABLE_2026_PART1 } from './tgConstable2026Part1';
import { TG_CONSTABLE_2026_PART2 } from './tgConstable2026Part2';

export const TG_CONSTABLE_2026_SECTION_BLUEPRINT = [
  { section: 'English', range: 'Q1–Q25', count: 25 },
  { section: 'Arithmetic', range: 'Q26–Q50', count: 25 },
  { section: 'General Science', range: 'Q51–Q75', count: 25 },
  { section: 'History', range: 'Q76–Q100', count: 25 },
  { section: 'Geography, Polity & Economy', range: 'Q101–Q115', count: 15 },
  { section: 'Current Affairs', range: 'Q116–Q150', count: 35 },
  { section: 'Reasoning & Mental Ability', range: 'Q151–Q175', count: 25 },
  { section: 'Telangana Movement & State Formation', range: 'Q176–Q200', count: 25 },
] as const;

export const TG_CONSTABLE_2026_PAPER_ID = 'tg-constable-2026-full-200';

export const TG_CONSTABLE_2026_FULL_PAPER: ExamPaper = {
  id: TG_CONSTABLE_2026_PAPER_ID,
  title: 'TG CONSTABLE 2026',
  description:
    'Complete 200-question Telangana Police Constable 2026 paper (Paper Set ET-B) across all 8 official sections: English (25), Arithmetic (25), General Science (25), History (25), Geography, Polity & Economy (15), Current Affairs (35), Reasoning & Mental Ability (25), and Telangana Movement & State Formation (25). Includes crisp vector diagrams for Q157, Q159, Q161, Q168, Q172, and Q173 plus Smart Approach & Detailed Explanations.',
  examCategory: 'tg-police',
  testType: 'full-mock',
  createdAt: '2026-12-22T00:00:00.000Z',
  updatedAt: '2026-12-22T00:00:00.000Z',
  isBlueprintSample: false,
  setCode: 'ET-B',
  bookletCode: 'B',
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0.2,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'TG CONSTABLE 2026 (Set ET-B, Booklet B): 200 questions in 180 minutes. Each correct answer carries +1 mark. Unattempted questions carry 0 marks. Each incorrect answer attracts a negative mark of 20% (−0.20 mark). If any ambiguity arises between translations, the English version is treated as final.',
  },
  questions: [...TG_CONSTABLE_2026_PART1, ...TG_CONSTABLE_2026_PART2],
};

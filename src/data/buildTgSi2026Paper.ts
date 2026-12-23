import type { ExamPaper } from '../types/exam';
import { TG_SI_2026_PART1 } from './tgSi2026Part1';
import { TG_SI_2026_PART2 } from './tgSi2026Part2';

export const TG_SI_2026_SECTION_BLUEPRINT = [
  { section: 'Arithmetic', range: 'Q1–Q50', count: 50 },
  { section: 'Reasoning & Mental Ability', range: 'Q51–Q100', count: 50 },
  { section: 'General Science', range: 'Q101–Q115', count: 15 },
  { section: 'Current Affairs', range: 'Q116–Q135', count: 20 },
  { section: 'History', range: 'Q136–Q155', count: 20 },
  { section: 'Geography', range: 'Q156–Q170', count: 15 },
  { section: 'Indian Polity & Economy', range: 'Q171–Q185', count: 15 },
  { section: 'Telangana Movement', range: 'Q186–Q200', count: 15 },
] as const;

export const TG_SI_2026_PAPER_ID = 'tg-si-prelims-2026-full-200';

export const TG_SI_2026_FULL_PAPER: ExamPaper = {
  id: TG_SI_2026_PAPER_ID,
  title: 'TG SI PRELIMS 2026',
  description:
    'Complete 200-question Telangana Police SI Prelims 2026 paper (Set Code Q, Booklet Code D) across all 8 official sections: Arithmetic (50), Reasoning & Mental Ability (50), General Science (15), Current Affairs (20), History (20), Geography (15), Indian Polity & Economy (15), and Telangana Movement (15). Includes crisp vector diagrams for Q55, Q65, Q67, Q68, Q69, Q84, Q91, and Q99 plus verified solutions.',
  examCategory: 'tg-police',
  testType: 'full-mock',
  createdAt: '2026-12-22T00:00:00.000Z',
  updatedAt: '2026-12-22T00:00:00.000Z',
  isBlueprintSample: false,
  setCode: 'Q',
  bookletCode: 'D',
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0.2,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'TG SI PRELIMS 2026 (Set Code Q, Booklet Code D): 200 questions in 180 minutes. Each correct answer carries +1 mark. Unattempted questions carry 0 marks. Each incorrect answer attracts a negative mark of 20% (−0.20 mark). If any ambiguity arises between translations, the English version is treated as final.',
  },
  questions: [...TG_SI_2026_PART1, ...TG_SI_2026_PART2],
};

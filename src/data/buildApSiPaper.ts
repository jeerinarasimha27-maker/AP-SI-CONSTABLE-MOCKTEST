import type { ExamPaper, Question } from '../types/exam';
import rawData from './apSiRaw.json';
import { AP_SI_ANSWER_KEY } from './apSiAnswerKey';
import { ATTACHED_SI_PDF_PATH } from './blueprintPaper';

interface RawQuestion {
  num: number;
  p: number;
  text: string;
  options: string[];
}

interface RawDirection {
  from: number;
  to: number;
  p: number;
  text: string;
}

const RAW = rawData as {
  directions: RawDirection[];
  questions: RawQuestion[];
};

function sectionForNumber(n: number): string {
  if (n <= 50) return 'Arithmetic';
  if (n <= 100) return 'Reasoning';
  if (n <= 120) return 'General Science';
  if (n <= 135) return 'Geography';
  if (n <= 150) return 'Indian Polity';
  if (n <= 170) return 'History';
  if (n <= 180) return 'Indian Economy';
  return 'Current Affairs';
}

/** Clean up stacked fractions, exponents, and legacy PUA symbols from PDF text extraction. */
const MATH_TEXT_FIXES: Record<number, { text?: string; options?: string[] }> = {
  2: {
    options: ['29 years', '20 years', '23 years', '27 years'],
  },
  3: {
    text: 'If 2x + 2/x = 5, then the value of (x³ + 1/x³ + 2) will be:',
    options: ['71/8', '81/11', '81/7', '81/8'],
  },
  8: {
    options: ['3', '2', '5', '4'],
  },
  9: {
    text: 'If x is the largest and y is the lowest value among ⁴√6, √2 and ³√4, then the value of (x³ + y²) / (x³ − y²) will be:',
    options: ['3', '3/2', '2/3', '1/3'],
  },
  11: {
    text: 'The co-ordinates of a point, which internally divides the line segment joining the points (−1, 9) and (11, 1) in the ratio of 3:1 are as follows:',
    options: ['(5, 5)', '(13/2, 4)', '(2, 7)', '(8, 3)'],
  },
  14: {
    text: 'The horizontal distance between two towers is 40√3 m. The angle of depression of the top of the first tower when seen from the top of the second tower is 30°. If the height of the second tower is 130 m, find the height of the first tower.',
  },
  16: {
    options: ['Rs. 38,250', 'Rs. 39,490', 'Rs. 36,450', 'Rs. 30,000'],
  },
  17: {
    text: 'If the LCM of x×√y and y×√x is l, then the LCM of 4×x³×√y⁶ and y³×√(4×x⁶) is:',
    options: ['4l³', '8l²', 'l²', '2l²'],
  },
  21: {
    text: 'A circular racing track has been developed in a field. If the difference between the outer circumference and the inner circumference of the racing track is 33 m, then find the width of the track (in m). (Use π = 22/7)',
    options: ['5 1/5', '4 3/4', '5 3/4', '5 1/4'],
  },
  22: {
    text: 'A car manufacturing company is sponsoring a basketball match by painting its logo on the basketball at the rate of Rs. 3/cm². There are two identical basketballs of diameter 14 cm which are to be painted. What will be the total cost of painting the balls for the company? (π = 22/7)',
  },
  23: {
    options: ['3784 m²', '4737 m²', '2730 m²', '2340 m²'],
  },
  24: {
    options: ['4√3 : 3', '3√3 : 4', '3 : 3√4', '1 : 12√4'],
  },
  27: {
    text: 'How many factors of 2⁷ × 3⁸ × 5⁹ × 7¹⁰ are perfect squares?',
    options: ['500', '400', '450', '600'],
  },
  28: {
    text: 'If two natural numbers a and b are such that a² − b² = 17, a > b, then a possible value of a² + b² − ab will be:',
  },
  32: {
    text: 'If due to a 10% decrease in the price of sugar, Ram can buy 5 kg more sugar for Rs. 100, then the actual price of sugar (in Rs.) per kg is:',
    options: ['Rs. 2.5 per kg', 'Rs. 2 2/9 per kg', 'Rs. 3 per kg', 'Rs. 3 2/9 per kg'],
  },
  35: {
    text: 'If the polynomial 6x⁴ + 8x³ + 17x² + 21x + 7 is divided by another polynomial 3x² + 4x + 1, then remainder comes out to be ax + b. Find a and b.',
  },
  36: {
    text: 'In a single throw of two dice, the probability of getting 6 as a product of two numbers obtained is:',
    options: ['4/9', '2/9', '1/9', '5/9'],
  },
  42: {
    text: 'Find the value:\n1/(1×4) + 1/(4×7) + 1/(7×10) + 1/(10×13) + 1/(13×16) = ?',
    options: ['3/16', '5/16', '7/16', '9/16'],
  },
  44: {
    text: 'If (0.064) × (0.4)⁷ = (0.4)ˣ × (0.0256)², then the value of (x⁻¹ − 1) / (x − 1) is:',
    options: ['−1/2', '2', '−3', '−1/3'],
  },
  48: {
    text: 'Find the value of the given expression:\n[cos A / (1 − tan A)] + [sin²A / (sin A − cos A)] + 2sin A − cos A',
  },
  66: {
    text: 'Select the option which has the set of symbols that can sequentially replace the blanks of the given series to complete the series.\n8 _ & ? $ 6  8 # & ? $ _  8 # & ? _ 6  8 # _ ? $ 6  8 # _ ? $ 6  8 # & _ $ 6',
    options: ['$ 8 # ? 6 &', '# 6 $ & & ?', '? 6 8 # & $', '? # ? 6 & #'],
  },
  77: {
    options: ['× and +', '+ and −', '+ and #', 'Either A or C'],
  },
  83: {
    text: 'Refer to the following number and symbol series and answer the question. Counting to be done from left to right only. (All numbers are single-digit numbers.)\n(Left) 8 * 7 ? 5 £ + Ω 1 2 6 $ = @ & 3 ~ 4 # 9 % (Right)\nHow many such symbols are there, each of which is immediately preceded by an even number but not immediately followed by an odd number?',
  },
  106: {
    options: [
      'A-2, B-4, C-1, D-3',
      'A-1, B-2, C-3, D-4',
      'A-2, B-1, C-4, D-3',
      'A-4, B-3, C-2, D-1',
    ],
  },
  112: {
    text: 'Match the Chemical Reactions:\nA) Combination Reaction   1. 2H₂ + O₂ → 2H₂O\nB) Decomposition Reaction   2. CaCO₃ → CaO + CO₂\nC) Displacement Reaction   3. Zn + CuSO₄ → ZnSO₄ + Cu\nD) Double Decomposition Reaction   4. AgNO₃ + NaCl → AgCl + NaNO₃',
  },
};

const DIAGRAM_NOTES: Record<number, string> = {
  60: 'Refer to the 3×3 matrix figure above (rows: 59 | 76 | 43; 84 | 60 | 36; 26 | 34 | ?).',
  62: 'Refer to the polygon diagram above and count every distinct triangle.',
  67: 'Refer to the Venn diagram above showing followers of Dhoni, Virat, and AB de Villiers.',
};

function getDirectionForQuestion(num: number): string | null {
  const dir = RAW.directions.find((d) => num >= d.from && num <= d.to);
  return dir ? dir.text.trim() : null;
}

function buildQuestions(): Question[] {
  return RAW.questions.map((raw) => {
    const meta = AP_SI_ANSWER_KEY[raw.num];
    const patch = MATH_TEXT_FIXES[raw.num];
    const direction = getDirectionForQuestion(raw.num);
    let text = (patch?.text ?? raw.text).replace(/\uF057/g, 'Ω').trim();
    if (direction) {
      text = `${direction}\n\n${text}`;
    }
    const options = (patch?.options ?? raw.options).map((o) =>
      o.replace(/\uF057/g, 'Ω').replace(/\s+/g, ' ').trim(),
    );

    return {
      id: `ap-si-7-q${raw.num}`,
      questionNumber: raw.num,
      section: sectionForNumber(raw.num),
      topic: meta?.topic ?? sectionForNumber(raw.num),
      difficulty: meta?.difficulty ?? 'Medium',
      text,
      options,
      correctOptionIndex: meta?.ans ?? 0,
      answerSource: 'solved',
      explanation: meta?.explanation ?? '',
      hasDiagram: Boolean(DIAGRAM_NOTES[raw.num]),
      diagramNote: DIAGRAM_NOTES[raw.num],
    };
  });
}

export const AP_SI_FULL_PAPER_ID = 'ap-si-prelims-mock-7-full-200';

export const AP_SI_FULL_PAPER: ExamPaper = {
  id: AP_SI_FULL_PAPER_ID,
  title: 'AP SI Prelims Mock Test - 7 (Full 200 Qs)',
  description:
    'Complete 200-question AP SI Prelims Mock Test - 7 (Set B-1, Booklet B) across all 8 sections: Arithmetic (50), Reasoning (50), General Science (20), Geography (15), Indian Polity (15), History (20), Indian Economy (10), and Current Affairs (20). Includes original diagrams for Q60, Q62, and Q67 plus verified solutions.',
  examCategory: 'ap-si',
  testType: 'full-mock',
  createdAt: '2026-12-21T00:00:00.000Z',
  updatedAt: '2026-12-21T00:00:00.000Z',
  isBlueprintSample: false,
  setCode: 'B-1',
  bookletCode: 'B',
  pdfAssetUrl: ATTACHED_SI_PDF_PATH,
  pattern: {
    durationMinutes: 180,
    marksPerCorrect: 1,
    negativeMarks: 0,
    shuffleQuestions: false,
    shuffleOptions: false,
    instructions:
      'AP SI Prelims Mock Test - 7 (Set B-1, Booklet B): 200 questions in 180 minutes. One mark is awarded for every correct answer. There are NO negative marks. All 8 sections match the exact booklet order (Q1–Q200). If any ambiguity arises between translations in the original booklet, the English text is treated as final.',
  },
  questions: buildQuestions(),
};

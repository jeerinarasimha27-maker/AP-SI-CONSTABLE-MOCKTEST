import type { Question } from '../types/exam';

const LETTER_TO_INDEX: Record<string, number> = {
  A: 0,
  B: 1,
  C: 2,
  D: 3,
  E: 4,
  F: 5,
};

/**
 * Parses pasted answer keys such as:
 * "1-A, 2-C, 3-B" or "1. (D)\n2. (B)" or "1: 3, 2: 1" (1-based index).
 */
export function parseAnswerKeyText(raw: string): Map<number, number> {
  const result = new Map<number, number>();
  const pattern = /(\d{1,4})\s*[-:.=)]?\s*\(?([A-Fa-f1-6])\)?(?=\s|,|;|$|\n)/g;
  let match: RegExpExecArray | null;
  while ((match = pattern.exec(raw)) !== null) {
    const qNum = Number.parseInt(match[1], 10);
    const token = match[2].toUpperCase();
    let idx: number | undefined;
    if (token in LETTER_TO_INDEX) {
      idx = LETTER_TO_INDEX[token];
    } else {
      const numeric = Number.parseInt(token, 10);
      if (numeric >= 1 && numeric <= 6) {
        idx = numeric - 1;
      }
    }
    if (Number.isFinite(qNum) && qNum > 0 && idx !== undefined) {
      result.set(qNum, idx);
    }
  }
  return result;
}

export function applyAnswerKey(
  questions: Question[],
  keyMap: Map<number, number>,
): { updated: Question[]; matchedCount: number } {
  let matchedCount = 0;
  const updated = questions.map((q) => {
    const mapped = keyMap.get(q.questionNumber);
    if (mapped !== undefined && mapped < q.options.length) {
      matchedCount++;
      return {
        ...q,
        correctOptionIndex: mapped,
        answerSource: 'key' as const,
      };
    }
    return q;
  });
  return { updated, matchedCount };
}

import type { Difficulty, ExamPaper, Question } from '../types/exam';
import type {
  ArcheryCoreSection,
  ArcheryDifficultyFilter,
  ArcheryDistance,
  ArcheryDistanceMode,
  ArcheryQuestionItem,
  ArcherySection,
  ArcheryWindMode,
} from '../types/archery';

export function classifyArcherySection(q: Question): ArcheryCoreSection {
  const sec = `${q.section} ${q.topic}`.toLowerCase();

  if (
    /english|grammar|vocab|synonym|antonym|idiom|sentence|comprehension|error spotting|preposition|tense|voice|narration|spelling|cloze|phrase/.test(
      sec,
    )
  ) {
    return 'English';
  }

  if (
    /reasoning|mental ability|logical|puzzle|coding|decoding|blood relation|syllogism|seating|direction|mirror|water image|series|analogy|odd one|calendar|clock|venn|dice|cube|ranking|statement|assumption|conclusion|data sufficiency|non-verbal|verbal/.test(
      sec,
    )
  ) {
    return 'Reasoning';
  }

  if (
    /arithmetic|math|quant|algebra|geometry|trigonometry|mensuration|percentage|ratio|proportion|profit|loss|interest|discount|average|time and work|pipe|cistern|speed|distance|boat|stream|train|mixture|alligation|number system|hcf|lcm|probability|statistics|permutation|combination|data interpretation|simplification|age|partnership/.test(
      sec,
    )
  ) {
    return 'Maths';
  }

  return 'GK';
}

export function extractArcheryQuestionBank(papers: ExamPaper[]): ArcheryQuestionItem[] {
  const seenText = new Set<string>();
  const bank: ArcheryQuestionItem[] = [];

  for (const paper of papers) {
    for (const q of paper.questions || []) {
      if (!q || !q.text || !Array.isArray(q.options) || q.options.length !== 4) continue;
      if (q.correctOptionIndex < 0 || q.correctOptionIndex > 3) continue;
      // Skip questions that strictly rely on an external unrendered diagram image or booklet stub text
      const textClean = q.text.trim();
      if (textClean.length < 8) continue;
      if (/attached booklet pdf|see attached|read question \d+ in/i.test(textClean)) continue;
      const optClean = q.options.map((o) => String(o ?? '').trim());
      if (optClean.some((o) => o.length === 0)) continue;
      if (optClean.every((o) => /^option\s*[1-4]\s*\([a-d]\)$/i.test(o))) continue;
      if (optClean.every((o) => /^figure\s*[1-4]$/i.test(o))) continue;
      if (q.hasDiagram && /figure\s*[1-4]|shown in the figure/i.test(textClean + ' ' + optClean.join(' '))) continue;

      const normKey = `${textClean.toLowerCase().replace(/\s+/g, ' ').slice(0, 140)}|${optClean[0].toLowerCase()}`;
      if (seenText.has(normKey)) continue;
      seenText.add(normKey);

      const difficulty: Difficulty =
        q.difficulty === 'Easy' || q.difficulty === 'Medium' || q.difficulty === 'Hard'
          ? q.difficulty
          : 'Medium';

      bank.push({
        id: `${paper.id}__${q.id}`,
        paperId: paper.id,
        paperTitle: paper.title,
        section: classifyArcherySection(q),
        originalSection: q.section || 'General',
        topic: q.topic || 'General',
        difficulty,
        text: textClean,
        options: [optClean[0], optClean[1], optClean[2], optClean[3]],
        correctOptionIndex: q.correctOptionIndex as 0 | 1 | 2 | 3,
        explanation:
          q.explanation?.trim() ||
          `The correct answer is Option ${['A', 'B', 'C', 'D'][q.correctOptionIndex]} (${optClean[q.correctOptionIndex]}).`,
      });
    }
  }

  return bank;
}

export function getArcherySectionCounts(
  bank: ArcheryQuestionItem[],
  difficultyFilter: ArcheryDifficultyFilter,
): Record<ArcherySection, number> {
  const filtered =
    difficultyFilter === 'All' ? bank : bank.filter((q) => q.difficulty === difficultyFilter);

  const counts: Record<ArcherySection, number> = {
    Mixed: filtered.length,
    Maths: 0,
    Reasoning: 0,
    GK: 0,
    English: 0,
  };

  for (const item of filtered) {
    counts[item.section] += 1;
  }
  return counts;
}

export function buildArcheryRoundQueue(
  bank: ArcheryQuestionItem[],
  section: ArcherySection,
  difficultyFilter: ArcheryDifficultyFilter,
  count: number,
): ArcheryQuestionItem[] {
  const pool = bank.filter((q) => {
    if (section !== 'Mixed' && q.section !== section) return false;
    if (difficultyFilter !== 'All' && q.difficulty !== difficultyFilter) return false;
    return true;
  });

  // Fisher-Yates shuffle
  const arr = [...pool];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }

  const capped = Math.max(1, Math.min(50, Math.min(count, arr.length)));
  return arr.slice(0, capped);
}

const DISTANCE_CYCLE: ArcheryDistance[] = [30, 50, 70, 90];

export function resolveDistanceForQuestion(
  mode: ArcheryDistanceMode,
  questionIndex: number,
): ArcheryDistance {
  if (mode === 'mixed') {
    return DISTANCE_CYCLE[questionIndex % DISTANCE_CYCLE.length];
  }
  const num = Number(mode);
  if (num === 30 || num === 50 || num === 70 || num === 90) return num;
  return 50;
}

export function rollWindForQuestion(mode: ArcheryWindMode): {
  speedMs: number;
  direction: -1 | 0 | 1;
} {
  if (mode === 'calm') {
    return { speedMs: 0, direction: 0 };
  }
  const direction: -1 | 1 = Math.random() < 0.5 ? -1 : 1;
  if (mode === 'breezy') {
    const speedMs = Math.round((1 + Math.random() * 3) * 10) / 10; // 1.0 - 4.0 m/s
    return { speedMs, direction };
  }
  const speedMs = Math.round((5 + Math.random() * 4) * 10) / 10; // 5.0 - 9.0 m/s
  return { speedMs, direction };
}

export function getDistanceScaleProfile(distance: ArcheryDistance): {
  scale: number;
  targetTopPct: number;
  dropPx: number;
  flightMs: number;
} {
  switch (distance) {
    case 30:
      return { scale: 1.08, targetTopPct: 50, dropPx: 6, flightMs: 360 };
    case 50:
      return { scale: 0.96, targetTopPct: 48, dropPx: 14, flightMs: 440 };
    case 70:
      return { scale: 0.84, targetTopPct: 46, dropPx: 26, flightMs: 530 };
    case 90:
      return { scale: 0.74, targetTopPct: 44, dropPx: 40, flightMs: 620 };
  }
}

export function getWeaponGlowPalette(weaponId: string): {
  stringCore: string;
  stringGlow: string;
  arrowGlow: string;
  fletchColor: string;
  bowAura: string;
} {
  switch (weaponId) {
    case 'training-bow':
      return {
        stringCore: '#E0F2FE',
        stringGlow: '#38BDF8',
        arrowGlow: '#7DD3FC',
        fletchColor: '#38BDF8',
        bowAura: 'rgba(56, 189, 248, 0.35)',
      };
    case 'warriors-quiver':
      return {
        stringCore: '#DBEAFE',
        stringGlow: '#60A5FA',
        arrowGlow: '#93C5FD',
        fletchColor: '#60A5FA',
        bowAura: 'rgba(96, 165, 250, 0.4)',
      };
    case 'divine-arrow':
      return {
        stringCore: '#FEF9C3',
        stringGlow: '#38BDF8',
        arrowGlow: '#FDE68A',
        fletchColor: '#38BDF8',
        bowAura: 'rgba(56, 189, 248, 0.5)',
      };
    case 'gandiva':
      return {
        stringCore: '#FEF3C7',
        stringGlow: '#F5C451',
        arrowGlow: '#FDE047',
        fletchColor: '#F59E0B',
        bowAura: 'rgba(245, 196, 81, 0.55)',
      };
    case 'vijaya-bow':
      return {
        stringCore: '#F3E8FF',
        stringGlow: '#A855F7',
        arrowGlow: '#FDE68A',
        fletchColor: '#C084FC',
        bowAura: 'rgba(168, 85, 247, 0.55)',
      };
    case 'agneyastra':
      return {
        stringCore: '#FEF3C7',
        stringGlow: '#F97316',
        arrowGlow: '#FB923C',
        fletchColor: '#EF4444',
        bowAura: 'rgba(249, 115, 22, 0.6)',
      };
    case 'varunastra':
      return {
        stringCore: '#ECFEFF',
        stringGlow: '#06B6D4',
        arrowGlow: '#22D3EE',
        fletchColor: '#0EA5E9',
        bowAura: 'rgba(34, 211, 238, 0.6)',
      };
    case 'vayavyastra':
      return {
        stringCore: '#F5F3FF',
        stringGlow: '#C084FC',
        arrowGlow: '#A78BFA',
        fletchColor: '#38BDF8',
        bowAura: 'rgba(192, 132, 252, 0.55)',
      };
    case 'brahmastra':
      return {
        stringCore: '#FFFBEB',
        stringGlow: '#F5C451',
        arrowGlow: '#FEF08A',
        fletchColor: '#F5C451',
        bowAura: 'rgba(245, 196, 81, 0.72)',
      };
    case 'pashupatastra':
      return {
        stringCore: '#FAF5FF',
        stringGlow: '#D946EF',
        arrowGlow: '#E879F9',
        fletchColor: '#A855F7',
        bowAura: 'rgba(217, 70, 239, 0.7)',
      };
    case 'kodanda':
      return {
        stringCore: '#ECFDF5',
        stringGlow: '#34D399',
        arrowGlow: '#FDE68A',
        fletchColor: '#10B981',
        bowAura: 'rgba(52, 211, 153, 0.68)',
      };
    case 'pinaka':
      return {
        stringCore: '#F0F9FF',
        stringGlow: '#22D3EE',
        arrowGlow: '#C084FC',
        fletchColor: '#38BDF8',
        bowAura: 'rgba(34, 211, 238, 0.75)',
      };
    default:
      return {
        stringCore: '#FEF3C7',
        stringGlow: '#F5C451',
        arrowGlow: '#FDE68A',
        fletchColor: '#F5C451',
        bowAura: 'rgba(245, 196, 81, 0.45)',
      };
  }
}

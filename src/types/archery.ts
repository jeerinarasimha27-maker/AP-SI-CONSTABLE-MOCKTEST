import type { Difficulty } from './exam';
import type { AstraWeaponId } from './astra';

export type ArcherySection = 'Mixed' | 'Maths' | 'Reasoning' | 'GK' | 'English';

export type ArcheryCoreSection = 'Maths' | 'Reasoning' | 'GK' | 'English';

export type ArcheryDistance = 30 | 50 | 70 | 90;

export type ArcheryDistanceMode = '30' | '50' | '70' | '90' | 'mixed';

export type ArcheryWindMode = 'calm' | 'breezy' | 'gusty';

export type ArcheryDifficultyFilter = 'All' | Difficulty;

export interface ArcheryQuestionItem {
  id: string;
  paperId: string;
  paperTitle: string;
  section: ArcheryCoreSection;
  originalSection: string;
  topic: string;
  difficulty: Difficulty;
  text: string;
  options: [string, string, string, string];
  correctOptionIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface ArcheryConfig {
  section: ArcherySection;
  questionCount: number;
  distanceMode: ArcheryDistanceMode;
  timerSeconds: number; // 0 = untimed
  windMode: ArcheryWindMode;
  difficultyFilter: ArcheryDifficultyFilter;
}

export interface ArcheryShotRecord {
  questionIndex: number;
  questionId: string;
  section: ArcheryCoreSection;
  distance: ArcheryDistance;
  questionText: string;
  options: [string, string, string, string];
  correctOptionIndex: 0 | 1 | 2 | 3;
  chosenOptionIndex: number | null; // null = timed out
  outcome: 'bullseye' | 'correct' | 'wrong' | 'timeout';
  xpDelta: number;
  explanation: string;
  timeSpentSeconds: number;
  windSpeedMs: number;
  windDirection: -1 | 0 | 1;
  retriesOnMiss: number;
}

export interface ArcherySessionResult {
  sessionId: string;
  config: ArcheryConfig;
  shots: ArcheryShotRecord[];
  correctCount: number;
  wrongCount: number;
  timeoutCount: number;
  bullseyeCount: number;
  netXpDelta: number;
  accuracy: number;
  bestStreak: number;
  totalTimeSeconds: number;
  equippedWeaponId: AstraWeaponId;
  completedAt: string;
}

export type TargetColorKey = 'cyan' | 'gold' | 'amber' | 'purple';

export const TARGET_LETTERS: ReadonlyArray<'A' | 'B' | 'C' | 'D'> = ['A', 'B', 'C', 'D'];
export const TARGET_COLORS: ReadonlyArray<TargetColorKey> = ['cyan', 'gold', 'amber', 'purple'];

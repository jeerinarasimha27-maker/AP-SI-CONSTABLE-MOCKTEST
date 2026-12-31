import type { CompletedAttempt } from '../types/exam';
import type {
  AstraAchievementProgress,
  AstraLevelDef,
  AstraMissionProgress,
  LevelProgressSnapshot,
  WarriorProfile,
  XpBreakdown,
  XpTransaction,
} from '../types/astra';
import {
  ASTRA_ACHIEVEMENTS,
  ASTRA_LEVELS,
  ASTRA_MISSIONS,
  XP_RULES,
} from '../data/astraConfig.ts';

export function getLocalDayKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const utc = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil(((utc.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function daysBetweenDayKeys(a: string, b: string): number {
  if (!a || !b) return 9999;
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  if (!ay || !am || !ad || !by || !bm || !bd) return 9999;
  const ta = Date.UTC(ay, am - 1, ad);
  const tb = Date.UTC(by, bm - 1, bd);
  return Math.round((tb - ta) / 86400000);
}

export function getLevelForXp(totalXp: number): AstraLevelDef {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  let matched = ASTRA_LEVELS[0];
  for (const levelDef of ASTRA_LEVELS) {
    if (safeXp >= levelDef.xpRequired) {
      matched = levelDef;
    } else {
      break;
    }
  }
  return matched;
}

export function getLevelProgress(totalXp: number): LevelProgressSnapshot {
  const safeXp = Math.max(0, Math.floor(Number.isFinite(totalXp) ? totalXp : 0));
  const currentLevel = getLevelForXp(safeXp);
  const nextIndex = ASTRA_LEVELS.findIndex((l) => l.level === currentLevel.level) + 1;
  const nextLevel = nextIndex < ASTRA_LEVELS.length ? ASTRA_LEVELS[nextIndex] : null;

  if (!nextLevel) {
    return {
      currentLevel,
      nextLevel: null,
      currentXp: safeXp,
      xpIntoLevel: safeXp - currentLevel.xpRequired,
      xpNeededForNext: 0,
      progressPercent: 100,
      remainingXp: 0,
    };
  }

  const span = Math.max(1, nextLevel.xpRequired - currentLevel.xpRequired);
  const into = Math.max(0, safeXp - currentLevel.xpRequired);
  const pct = Math.min(100, Math.round((into / span) * 100));
  return {
    currentLevel,
    nextLevel,
    currentXp: safeXp,
    xpIntoLevel: into,
    xpNeededForNext: span,
    progressPercent: pct,
    remainingXp: Math.max(0, nextLevel.xpRequired - safeXp),
  };
}

export function computeBestConsecutiveCorrect(attempt: CompletedAttempt): {
  bestStreak: number;
  consecutiveBlocks: number;
} {
  let current = 0;
  let best = 0;
  let blocks = 0;

  const sorted = [...attempt.questionsSnapshot].sort(
    (a, b) => (a.questionNumber ?? 0) - (b.questionNumber ?? 0),
  );

  for (const q of sorted) {
    const resp = attempt.responses[q.id];
    const isCorrect =
      resp &&
      resp.selectedOptionIndex !== null &&
      resp.selectedOptionIndex === q.correctOptionIndex;

    if (isCorrect) {
      current += 1;
      if (current > best) best = current;
      if (current % 5 === 0) {
        blocks += 1;
      }
    } else {
      current = 0;
    }
  }

  return { bestStreak: best, consecutiveBlocks: blocks };
}

export function summarizeAttemptForXp(attempt: CompletedAttempt): {
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  bestConsecutiveCorrect: number;
  consecutiveBlocks: number;
} {
  let correct = 0;
  let incorrect = 0;
  let unattempted = 0;

  for (const q of attempt.questionsSnapshot) {
    const resp = attempt.responses[q.id];
    if (!resp || resp.selectedOptionIndex === null) {
      unattempted += 1;
    } else if (resp.selectedOptionIndex === q.correctOptionIndex) {
      correct += 1;
    } else {
      incorrect += 1;
    }
  }

  const attempted = correct + incorrect;
  const accuracy = attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : 0;
  const { bestStreak, consecutiveBlocks } = computeBestConsecutiveCorrect(attempt);

  return {
    correct,
    incorrect,
    unattempted,
    accuracy,
    bestConsecutiveCorrect: bestStreak,
    consecutiveBlocks,
  };
}

export function computeNextStreak(
  lastStudyDate: string,
  currentStreak: number,
  longestStreak: number,
  todayKey: string = getLocalDayKey(),
): {
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string;
  isSevenDayMilestone: boolean;
} {
  const safeCurrent = Math.max(0, Math.floor(currentStreak || 0));
  const safeLongest = Math.max(safeCurrent, Math.floor(longestStreak || 0));

  if (!lastStudyDate) {
    return {
      currentStreak: 1,
      longestStreak: Math.max(1, safeLongest),
      lastStudyDate: todayKey,
      isSevenDayMilestone: false,
    };
  }

  const diff = daysBetweenDayKeys(lastStudyDate, todayKey);
  if (diff === 0) {
    return {
      currentStreak: Math.max(1, safeCurrent),
      longestStreak: Math.max(1, safeLongest),
      lastStudyDate: todayKey,
      isSevenDayMilestone: false,
    };
  }

  if (diff === 1) {
    const next = safeCurrent + 1;
    return {
      currentStreak: next,
      longestStreak: Math.max(next, safeLongest),
      lastStudyDate: todayKey,
      isSevenDayMilestone: next > 0 && next % 7 === 0,
    };
  }

  return {
    currentStreak: 1,
    longestStreak: Math.max(1, safeLongest),
    lastStudyDate: todayKey,
    isSevenDayMilestone: false,
  };
}

export function calculateXpBreakdown(input: {
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  consecutiveBlocks: number;
  bestConsecutiveCorrect: number;
  awardSevenDayStreak: boolean;
  isMockCompletion?: boolean;
}): XpBreakdown {
  const correct = Math.max(0, Math.min(250, Math.floor(input.correct || 0)));
  const incorrect = Math.max(0, Math.min(250, Math.floor(input.incorrect || 0)));
  const unattempted = Math.max(0, Math.min(250, Math.floor(input.unattempted || 0)));
  const attempted = correct + incorrect;
  const accuracy =
    attempted > 0 ? Math.round((correct / attempted) * 1000) / 10 : Math.max(0, Math.min(100, input.accuracy || 0));
  const maxPossibleBlocks = Math.floor(correct / 5);
  const consecutiveBlocks = Math.max(
    0,
    Math.min(maxPossibleBlocks, Math.floor(input.consecutiveBlocks || 0)),
  );
  const bestConsecutiveCorrect = Math.max(
    consecutiveBlocks * 5,
    Math.min(correct, Math.floor(input.bestConsecutiveCorrect || 0)),
  );

  const correctXp = correct * XP_RULES.CORRECT;
  const wrongXp = incorrect * XP_RULES.WRONG;
  const unattemptedXp = unattempted * XP_RULES.UNANSWERED;
  const completionBonus = input.isMockCompletion === false ? 0 : XP_RULES.COMPLETE_MOCK;

  let accuracyBonus = 0;
  if (attempted > 0) {
    if (accuracy >= 100) {
      accuracyBonus = XP_RULES.ACCURACY_100;
    } else if (accuracy >= 90) {
      accuracyBonus = XP_RULES.ACCURACY_90_99;
    } else if (accuracy >= 80) {
      accuracyBonus = XP_RULES.ACCURACY_80_89;
    }
  }

  const consecutiveBonus = consecutiveBlocks * XP_RULES.FIVE_CONSECUTIVE;
  const sevenDayStreakBonus = input.awardSevenDayStreak ? XP_RULES.SEVEN_DAY_STREAK : 0;

  const totalXpDelta =
    correctXp +
    wrongXp +
    unattemptedXp +
    completionBonus +
    accuracyBonus +
    consecutiveBonus +
    sevenDayStreakBonus;

  return {
    correct,
    incorrect,
    unattempted,
    accuracy,
    bestConsecutiveCorrect,
    consecutiveBlocks,
    correctXp,
    wrongXp,
    unattemptedXp,
    completionBonus,
    accuracyBonus,
    consecutiveBonus,
    sevenDayStreakBonus,
    totalXpDelta,
    isSevenDayMilestone: Boolean(input.awardSevenDayStreak),
  };
}

export function createInitialWarriorProfile(
  uid: string,
  displayName: string,
  now: Date = new Date(),
): WarriorProfile {
  const level1 = ASTRA_LEVELS[0];
  return {
    uid,
    displayName: displayName.trim().slice(0, 80) || 'Warrior',
    totalXp: 0,
    level: level1.level,
    title: level1.title,
    equippedWeaponId: level1.weaponId,
    currentStreak: 0,
    longestStreak: 0,
    lastStudyDate: '',
    completedTests: 0,
    dailyXp: 0,
    weeklyXp: 0,
    dayKey: getLocalDayKey(now),
    weekKey: getIsoWeekKey(now),
    claimedMissionIds: [],
    unlockedAchievementIds: [],
    updatedAt: now.toISOString(),
  };
}

export function evaluateMissions(
  profile: WarriorProfile,
  attempts: CompletedAttempt[],
  transactions: XpTransaction[],
  now: Date = new Date(),
): AstraMissionProgress[] {
  const todayKey = getLocalDayKey(now);
  const weekKey = getIsoWeekKey(now);

  const todayAttempts = attempts.filter((a) => getLocalDayKey(new Date(a.completedAt)) === todayKey);
  const weekAttempts = attempts.filter((a) => getIsoWeekKey(new Date(a.completedAt)) === weekKey);

  const todaySummaries = todayAttempts.map(summarizeAttemptForXp);
  const weekSummaries = weekAttempts.map(summarizeAttemptForXp);

  const todayCorrect = todaySummaries.reduce((sum, s) => sum + s.correct, 0);
  const todayHighAcc = todaySummaries.filter((s) => s.accuracy >= 80 && s.correct + s.incorrect > 0).length;
  const weekAnswered = weekSummaries.reduce((sum, s) => sum + s.correct + s.incorrect, 0);

  const txWeeklyXp = transactions
    .filter((tx) => tx.xpDelta > 0 && getIsoWeekKey(new Date(tx.createdAt)) === weekKey)
    .reduce((sum, tx) => sum + tx.xpDelta, 0);
  const effectiveWeeklyXp = Math.max(profile.weekKey === weekKey ? profile.weeklyXp : 0, txWeeklyXp);

  return ASTRA_MISSIONS.map((m) => {
    let progress = 0;
    if (m.cadence === 'daily') {
      if (m.metric === 'tests_count') progress = todayAttempts.length;
      else if (m.metric === 'correct_answers') progress = todayCorrect;
      else if (m.metric === 'high_accuracy_test') progress = todayHighAcc;
      else if (m.metric === 'streak_days') progress = profile.currentStreak;
    } else {
      if (m.metric === 'tests_count') progress = weekAttempts.length;
      else if (m.metric === 'questions_answered') progress = weekAnswered;
      else if (m.metric === 'xp_earned') progress = effectiveWeeklyXp;
      else if (m.metric === 'streak_days') progress = profile.currentStreak;
    }

    const periodKey = m.cadence === 'daily' ? todayKey : weekKey;
    const claimKey = `${m.id}__${periodKey}`;
    const completed = progress >= m.target;
    const claimed = profile.claimedMissionIds.includes(claimKey);

    return {
      ...m,
      progress: Math.min(progress, m.target),
      completed,
      claimed,
      claimKey,
    };
  });
}

export function evaluateAchievements(
  profile: WarriorProfile,
  attempts: CompletedAttempt[],
): AstraAchievementProgress[] {
  const summaries = attempts.map(summarizeAttemptForXp);
  const totalCorrect = summaries.reduce((sum, s) => sum + s.correct, 0);
  const bestAccuracy = summaries.reduce((max, s) => Math.max(max, s.accuracy), 0);
  const perfectTests = summaries.filter((s) => s.correct + s.incorrect > 0 && s.accuracy >= 100).length;
  const bestConsecutive = summaries.reduce(
    (max, s) => Math.max(max, s.bestConsecutiveCorrect),
    0,
  );
  const completedTests = Math.max(profile.completedTests, attempts.length);

  return ASTRA_ACHIEVEMENTS.map((ach) => {
    let progress = 0;
    if (ach.metric === 'completed_tests') progress = completedTests;
    else if (ach.metric === 'total_correct') progress = totalCorrect;
    else if (ach.metric === 'best_accuracy') progress = Math.floor(bestAccuracy);
    else if (ach.metric === 'perfect_test') progress = perfectTests;
    else if (ach.metric === 'longest_streak') progress = profile.longestStreak;
    else if (ach.metric === 'level') progress = profile.level;
    else if (ach.metric === 'best_consecutive') progress = bestConsecutive;

    const unlocked = progress >= ach.target;
    const claimed = profile.unlockedAchievementIds.includes(ach.id);

    return {
      ...ach,
      progress: Math.min(progress, ach.target),
      unlocked,
      claimed,
    };
  });
}

export function formatXp(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${Math.round(value).toLocaleString()} XP`;
}

export function getDisplayDailyXp(entry: { dailyXp: number; dayKey: string }, todayKey: string): number {
  return entry.dayKey === todayKey ? Math.max(0, entry.dailyXp) : 0;
}

export function getDisplayWeeklyXp(entry: { weeklyXp: number; weekKey: string }, weekKey: string): number {
  return entry.weekKey === weekKey ? Math.max(0, entry.weeklyXp) : 0;
}

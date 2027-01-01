export type AstraTab = 'journey' | 'vault' | 'missions' | 'achievements' | 'leaderboard';

export type AstraWeaponId =
  | 'training-bow'
  | 'warriors-quiver'
  | 'vijaya-bow'
  | 'divine-arrow'
  | 'gandiva'
  | 'agneyastra'
  | 'varunastra'
  | 'vayavyastra'
  | 'brahmastra'
  | 'pashupatastra'
  | 'kodanda'
  | 'pinaka';

export type AstraRarity = 'Novice' | 'Warrior' | 'Heroic' | 'Divine' | 'Celestial' | 'Mythic';

export interface AstraWeaponDef {
  id: AstraWeaponId;
  name: string;
  levelRequired: number;
  rarity: AstraRarity;
  element: string;
  tagline: string;
  lore: string;
  accentHex: string;
  hasGeneratedArt: boolean;
}

export interface AstraLevelDef {
  level: number;
  title: string;
  sanskritLabel: string;
  weaponId: AstraWeaponId;
  xpRequired: number;
  milestoneSummary: string;
}

export interface XpBreakdown {
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  bestConsecutiveCorrect: number;
  consecutiveBlocks: number;
  correctXp: number;
  wrongXp: number;
  unattemptedXp: number;
  completionBonus: number;
  accuracyBonus: number;
  consecutiveBonus: number;
  sevenDayStreakBonus: number;
  totalXpDelta: number;
  isSevenDayMilestone: boolean;
}

export type XpSourceType = 'mock_test' | 'drill' | 'mission' | 'achievement' | 'streak' | 'archery';

export interface XpTransaction {
  id: string;
  userId: string;
  sourceType: XpSourceType;
  sourceId: string;
  label: string;
  xpDelta: number;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  bestStreak: number;
  completionBonus: number;
  accuracyBonus: number;
  consecutiveBonus: number;
  sevenDayStreakBonus: number;
  createdAt: string;
}

export interface WarriorProfile {
  uid: string;
  displayName: string;
  totalXp: number;
  level: number;
  title: string;
  equippedWeaponId: AstraWeaponId;
  currentStreak: number;
  longestStreak: number;
  lastStudyDate: string;
  completedTests: number;
  dailyXp: number;
  weeklyXp: number;
  dayKey: string;
  weekKey: string;
  claimedMissionIds: string[];
  unlockedAchievementIds: string[];
  updatedAt: string;
}

export interface AstraLeaderboardEntry {
  userId: string;
  displayName: string;
  level: number;
  title: string;
  equippedWeaponId: AstraWeaponId;
  totalXp: number;
  dailyXp: number;
  weeklyXp: number;
  dayKey: string;
  weekKey: string;
  currentStreak: number;
  completedTests: number;
  updatedAt: string;
}

export type MissionCadence = 'daily' | 'weekly';

export interface AstraMissionDef {
  id: string;
  cadence: MissionCadence;
  title: string;
  description: string;
  target: number;
  xpReward: number;
  metric:
    | 'tests_count'
    | 'correct_answers'
    | 'questions_answered'
    | 'high_accuracy_test'
    | 'streak_days'
    | 'xp_earned';
}

export interface AstraMissionProgress extends AstraMissionDef {
  progress: number;
  completed: boolean;
  claimed: boolean;
  claimKey: string;
}

export interface AstraAchievementDef {
  id: string;
  title: string;
  description: string;
  category: 'Tests' | 'Accuracy' | 'Streak' | 'Mastery';
  target: number;
  xpReward: number;
  metric:
    | 'completed_tests'
    | 'total_correct'
    | 'best_accuracy'
    | 'perfect_test'
    | 'longest_streak'
    | 'level'
    | 'best_consecutive';
}

export interface AstraAchievementProgress extends AstraAchievementDef {
  progress: number;
  unlocked: boolean;
  claimed: boolean;
}

export interface LevelProgressSnapshot {
  currentLevel: AstraLevelDef;
  nextLevel: AstraLevelDef | null;
  currentXp: number;
  xpIntoLevel: number;
  xpNeededForNext: number;
  progressPercent: number;
  remainingXp: number;
}

export interface LevelUpEvent {
  previousLevel: AstraLevelDef;
  newLevel: AstraLevelDef;
  unlockedWeapon: AstraWeaponDef;
  xpEarned: number;
  breakdown?: XpBreakdown;
}

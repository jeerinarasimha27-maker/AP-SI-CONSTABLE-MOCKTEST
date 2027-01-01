import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase';
import { sanitizeId, sanitizeName, NAME_MIN } from './db';
import type { CompletedAttempt } from '../types/exam';
import type {
  AstraLeaderboardEntry,
  AstraWeaponId,
  LevelUpEvent,
  WarriorProfile,
  XpBreakdown,
  XpTransaction,
} from '../types/astra';
import { ASTRA_LEVELS, ASTRA_WEAPONS_BY_ID } from '../data/astraConfig';
import {
  calculateXpBreakdown,
  computeNextStreak,
  createInitialWarriorProfile,
  getIsoWeekKey,
  getLevelForXp,
  getLocalDayKey,
  summarizeAttemptForXp,
} from './astraEngine';

const LOCAL_ASTRA_KEY = 'exambench_astra_state_v1';

interface LocalAstraState {
  profile: WarriorProfile;
  transactions: XpTransaction[];
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.length > 0) return val;
  return new Date().toISOString();
}

function safeDisplayName(raw: string | null | undefined): string {
  const cleaned = sanitizeName(raw || 'Warrior');
  return cleaned.length >= NAME_MIN ? cleaned : 'Warrior';
}

function normalizeProfileForCurrentCurve(profile: WarriorProfile): WarriorProfile {
  const safeXp = Math.max(0, Number(profile.totalXp ?? 0));
  const derivedLevel = getLevelForXp(safeXp);
  const currentWeapon = ASTRA_WEAPONS_BY_ID[profile.equippedWeaponId];
  const equippedWeaponId =
    currentWeapon && currentWeapon.levelRequired <= derivedLevel.level
      ? currentWeapon.id
      : derivedLevel.weaponId;
  return {
    ...profile,
    totalXp: safeXp,
    level: derivedLevel.level,
    title: derivedLevel.title,
    equippedWeaponId,
  };
}

export function loadLocalAstraState(uid = 'local-guest', displayName = 'Warrior'): LocalAstraState {
  try {
    const raw = localStorage.getItem(LOCAL_ASTRA_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<LocalAstraState>;
      if (parsed.profile && Array.isArray(parsed.transactions)) {
        return {
          profile: normalizeProfileForCurrentCurve({
            ...createInitialWarriorProfile(uid, displayName),
            ...parsed.profile,
          }),
          transactions: parsed.transactions,
        };
      }
    }
  } catch {
    // Ignore storage read failure
  }
  return {
    profile: createInitialWarriorProfile(uid, displayName),
    transactions: [],
  };
}

export function saveLocalAstraState(profile: WarriorProfile, transactions: XpTransaction[]): void {
  try {
    localStorage.setItem(
      LOCAL_ASTRA_KEY,
      JSON.stringify({
        profile,
        transactions: transactions.slice(0, 120),
      }),
    );
  } catch {
    // Ignore storage quota failure
  }
}

export async function fetchWarriorProfileCloud(
  uid: string,
  displayName: string,
): Promise<WarriorProfile> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/astraProfile/current`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid, 'astraProfile', 'current'));
    if (!snap.exists()) {
      return createInitialWarriorProfile(safeUid, safeDisplayName(displayName));
    }
    const d = snap.data();
    return normalizeProfileForCurrentCurve({
      uid: String(d.uid ?? safeUid),
      displayName: String(d.displayName ?? safeDisplayName(displayName)),
      totalXp: Math.max(0, Number(d.totalXp ?? 0)),
      level: Math.max(1, Math.min(12, Math.floor(Number(d.level ?? 1)))),
      title: String(d.title ?? ASTRA_LEVELS[0].title),
      equippedWeaponId: (d.equippedWeaponId as AstraWeaponId) ?? ASTRA_LEVELS[0].weaponId,
      currentStreak: Math.max(0, Math.floor(Number(d.currentStreak ?? 0))),
      longestStreak: Math.max(0, Math.floor(Number(d.longestStreak ?? 0))),
      lastStudyDate: String(d.lastStudyDate ?? ''),
      completedTests: Math.max(0, Math.floor(Number(d.completedTests ?? 0))),
      dailyXp: Math.max(0, Math.floor(Number(d.dailyXp ?? 0))),
      weeklyXp: Math.max(0, Math.floor(Number(d.weeklyXp ?? 0))),
      dayKey: String(d.dayKey ?? getLocalDayKey()),
      weekKey: String(d.weekKey ?? getIsoWeekKey()),
      claimedMissionIds: Array.isArray(d.claimedMissionIds) ? d.claimedMissionIds.map(String) : [],
      unlockedAchievementIds: Array.isArray(d.unlockedAchievementIds)
        ? d.unlockedAchievementIds.map(String)
        : [],
      updatedAt: timestampToIso(d.updatedAt),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchXpTransactionsCloud(uid: string): Promise<XpTransaction[]> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}/xpTransactions`;
  try {
    const q = query(
      collection(db, 'users', safeUid, 'xpTransactions'),
      where('userId', '==', safeUid),
      limit(100),
    );
    const snap = await getDocs(q);
    const rows: XpTransaction[] = snap.docs.map((dSnap) => {
      const d = dSnap.data();
      return {
        id: String(d.id ?? dSnap.id),
        userId: String(d.userId ?? safeUid),
        sourceType: (d.sourceType as XpTransaction['sourceType']) ?? 'mock_test',
        sourceId: String(d.sourceId ?? dSnap.id),
        label: String(d.label ?? 'XP Reward'),
        xpDelta: Number(d.xpDelta ?? 0),
        correct: Number(d.correct ?? 0),
        incorrect: Number(d.incorrect ?? 0),
        unattempted: Number(d.unattempted ?? 0),
        accuracy: Number(d.accuracy ?? 0),
        bestStreak: Number(d.bestStreak ?? 0),
        completionBonus: Number(d.completionBonus ?? 0),
        accuracyBonus: Number(d.accuracyBonus ?? 0),
        consecutiveBonus: Number(d.consecutiveBonus ?? 0),
        sevenDayStreakBonus: Number(d.sevenDayStreakBonus ?? 0),
        createdAt: timestampToIso(d.createdAt),
      };
    });
    rows.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return rows;
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

async function requestServerXpCalculation(payload: {
  correct: number;
  incorrect: number;
  unattempted: number;
  consecutiveBlocks: number;
  bestConsecutiveCorrect: number;
  previousTotalXp: number;
  lastStudyDate: string;
  currentStreak: number;
  longestStreak: number;
  isMockCompletion: boolean;
}): Promise<{
  breakdown: XpBreakdown;
  streak: {
    currentStreak: number;
    longestStreak: number;
    lastStudyDate: string;
    isSevenDayMilestone: boolean;
  };
} | null> {
  const user = auth.currentUser;
  if (!user) return null;
  try {
    const token = await user.getIdToken();
    const res = await fetch('/api/astra/calculate-xp', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(payload),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as {
      breakdown?: XpBreakdown;
      streak?: {
        currentStreak: number;
        longestStreak: number;
        lastStudyDate: string;
        isSevenDayMilestone: boolean;
      };
    };
    if (!data.breakdown || !data.streak) return null;
    return { breakdown: data.breakdown, streak: data.streak };
  } catch {
    return null;
  }
}

function buildProfilePayload(profile: WarriorProfile, includeServerTimestamp: boolean) {
  return {
    uid: sanitizeId(profile.uid),
    displayName: safeDisplayName(profile.displayName),
    totalXp: Math.max(0, Math.min(1000000, Math.round(profile.totalXp))),
    level: Math.max(1, Math.min(12, Math.floor(profile.level))),
    title: profile.title,
    equippedWeaponId: profile.equippedWeaponId,
    currentStreak: Math.max(0, Math.min(3650, Math.floor(profile.currentStreak))),
    longestStreak: Math.max(0, Math.min(3650, Math.floor(profile.longestStreak))),
    lastStudyDate: profile.lastStudyDate.slice(0, 10),
    completedTests: Math.max(0, Math.min(5000, Math.floor(profile.completedTests))),
    dailyXp: Math.max(0, Math.min(200000, Math.round(profile.dailyXp))),
    weeklyXp: Math.max(0, Math.min(200000, Math.round(profile.weeklyXp))),
    dayKey: profile.dayKey,
    weekKey: profile.weekKey,
    claimedMissionIds: profile.claimedMissionIds.slice(-500),
    unlockedAchievementIds: profile.unlockedAchievementIds.slice(-100),
    updatedAt: includeServerTimestamp ? serverTimestamp() : profile.updatedAt,
  };
}

function buildLeaderboardPayload(profile: WarriorProfile) {
  return {
    userId: sanitizeId(profile.uid),
    displayName: safeDisplayName(profile.displayName),
    level: Math.max(1, Math.min(12, Math.floor(profile.level))),
    title: profile.title,
    equippedWeaponId: profile.equippedWeaponId,
    totalXp: Math.max(0, Math.min(1000000, Math.round(profile.totalXp))),
    dailyXp: Math.max(0, Math.min(200000, Math.round(profile.dailyXp))),
    weeklyXp: Math.max(0, Math.min(200000, Math.round(profile.weeklyXp))),
    dayKey: profile.dayKey,
    weekKey: profile.weekKey,
    currentStreak: Math.max(0, Math.min(3650, Math.floor(profile.currentStreak))),
    completedTests: Math.max(0, Math.min(5000, Math.floor(profile.completedTests))),
    updatedAt: serverTimestamp(),
  };
}

export async function awardAttemptXp(params: {
  uid: string | null;
  displayName: string;
  attempt: CompletedAttempt;
  currentProfile: WarriorProfile;
  existingTransactions: XpTransaction[];
}): Promise<{
  alreadyAwarded: boolean;
  profile: WarriorProfile;
  transaction: XpTransaction | null;
  breakdown: XpBreakdown;
  levelUpEvent: LevelUpEvent | null;
}> {
  const txId = sanitizeId(params.attempt.id);
  const summary = summarizeAttemptForXp(params.attempt);
  const now = new Date();
  const todayKey = getLocalDayKey(now);
  const weekKey = getIsoWeekKey(now);

  // Duplicate guard (local)
  if (params.existingTransactions.some((t) => t.id === txId)) {
    const emptyBreakdown = calculateXpBreakdown({
      correct: summary.correct,
      incorrect: summary.incorrect,
      unattempted: summary.unattempted,
      accuracy: summary.accuracy,
      consecutiveBlocks: summary.consecutiveBlocks,
      bestConsecutiveCorrect: summary.bestConsecutiveCorrect,
      awardSevenDayStreak: false,
      isMockCompletion: !params.attempt.isMistakeDrill,
    });
    return {
      alreadyAwarded: true,
      profile: params.currentProfile,
      transaction: null,
      breakdown: emptyBreakdown,
      levelUpEvent: null,
    };
  }

  // Duplicate guard (cloud immutable ledger ID)
  if (params.uid && auth.currentUser) {
    const safeUid = sanitizeId(params.uid);
    const txPath = `users/${safeUid}/xpTransactions/${txId}`;
    try {
      const existingTxSnap = await getDoc(doc(db, 'users', safeUid, 'xpTransactions', txId));
      if (existingTxSnap.exists()) {
        const emptyBreakdown = calculateXpBreakdown({
          correct: summary.correct,
          incorrect: summary.incorrect,
          unattempted: summary.unattempted,
          accuracy: summary.accuracy,
          consecutiveBlocks: summary.consecutiveBlocks,
          bestConsecutiveCorrect: summary.bestConsecutiveCorrect,
          awardSevenDayStreak: false,
          isMockCompletion: !params.attempt.isMistakeDrill,
        });
        return {
          alreadyAwarded: true,
          profile: params.currentProfile,
          transaction: null,
          breakdown: emptyBreakdown,
          levelUpEvent: null,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, txPath);
    }
  }

  const serverResult = await requestServerXpCalculation({
    correct: summary.correct,
    incorrect: summary.incorrect,
    unattempted: summary.unattempted,
    consecutiveBlocks: summary.consecutiveBlocks,
    bestConsecutiveCorrect: summary.bestConsecutiveCorrect,
    previousTotalXp: params.currentProfile.totalXp,
    lastStudyDate: params.currentProfile.lastStudyDate,
    currentStreak: params.currentProfile.currentStreak,
    longestStreak: params.currentProfile.longestStreak,
    isMockCompletion: true,
  });

  const streak =
    serverResult?.streak ??
    computeNextStreak(
      params.currentProfile.lastStudyDate,
      params.currentProfile.currentStreak,
      params.currentProfile.longestStreak,
      todayKey,
    );

  const breakdown =
    serverResult?.breakdown ??
    calculateXpBreakdown({
      correct: summary.correct,
      incorrect: summary.incorrect,
      unattempted: summary.unattempted,
      accuracy: summary.accuracy,
      consecutiveBlocks: summary.consecutiveBlocks,
      bestConsecutiveCorrect: summary.bestConsecutiveCorrect,
      awardSevenDayStreak: streak.isSevenDayMilestone,
      isMockCompletion: true,
    });

  const prevLevel = getLevelForXp(params.currentProfile.totalXp);
  const nextTotalXp = Math.max(0, Math.min(1000000, params.currentProfile.totalXp + breakdown.totalXpDelta));
  const nextLevel = getLevelForXp(nextTotalXp);
  const positiveGain = Math.max(0, breakdown.totalXpDelta);

  const baseDailyXp = params.currentProfile.dayKey === todayKey ? params.currentProfile.dailyXp : 0;
  const baseWeeklyXp = params.currentProfile.weekKey === weekKey ? params.currentProfile.weeklyXp : 0;

  const updatedProfile: WarriorProfile = {
    ...params.currentProfile,
    uid: params.uid ? sanitizeId(params.uid) : params.currentProfile.uid,
    displayName: safeDisplayName(params.displayName || params.currentProfile.displayName),
    totalXp: nextTotalXp,
    level: nextLevel.level,
    title: nextLevel.title,
    equippedWeaponId:
      nextLevel.level > prevLevel.level
        ? nextLevel.weaponId
        : params.currentProfile.equippedWeaponId,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    lastStudyDate: streak.lastStudyDate,
    completedTests: Math.min(5000, params.currentProfile.completedTests + 1),
    dailyXp: Math.min(200000, baseDailyXp + positiveGain),
    weeklyXp: Math.min(200000, baseWeeklyXp + positiveGain),
    dayKey: todayKey,
    weekKey,
    updatedAt: now.toISOString(),
  };

  const tx: XpTransaction = {
    id: txId,
    userId: updatedProfile.uid,
    sourceType: params.attempt.isMistakeDrill ? 'drill' : 'mock_test',
    sourceId: txId,
    label: params.attempt.paperTitle.slice(0, 140),
    xpDelta: breakdown.totalXpDelta,
    correct: breakdown.correct,
    incorrect: breakdown.incorrect,
    unattempted: breakdown.unattempted,
    accuracy: breakdown.accuracy,
    bestStreak: breakdown.bestConsecutiveCorrect,
    completionBonus: breakdown.completionBonus,
    accuracyBonus: breakdown.accuracyBonus,
    consecutiveBonus: breakdown.consecutiveBonus,
    sevenDayStreakBonus: breakdown.sevenDayStreakBonus,
    createdAt: now.toISOString(),
  };

  if (params.uid && auth.currentUser) {
    const safeUid = sanitizeId(params.uid);
    const path = `users/${safeUid}/astraProfile/current`;
    try {
      const batch = writeBatch(db);
      const profileRef = doc(db, 'users', safeUid, 'astraProfile', 'current');
      const txRef = doc(db, 'users', safeUid, 'xpTransactions', txId);
      const rankRef = doc(db, 'astraLeaderboard', safeUid);

      batch.set(profileRef, buildProfilePayload(updatedProfile, true));
      batch.set(txRef, {
        id: tx.id,
        userId: safeUid,
        sourceType: tx.sourceType,
        sourceId: tx.sourceId,
        label: tx.label,
        xpDelta: tx.xpDelta,
        correct: tx.correct,
        incorrect: tx.incorrect,
        unattempted: tx.unattempted,
        accuracy: tx.accuracy,
        bestStreak: tx.bestStreak,
        completionBonus: tx.completionBonus,
        accuracyBonus: tx.accuracyBonus,
        consecutiveBonus: tx.consecutiveBonus,
        sevenDayStreakBonus: tx.sevenDayStreakBonus,
        createdAt: serverTimestamp(),
      });
      batch.set(rankRef, buildLeaderboardPayload(updatedProfile));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  saveLocalAstraState(updatedProfile, [tx, ...params.existingTransactions]);

  const levelUpEvent: LevelUpEvent | null =
    nextLevel.level > prevLevel.level
      ? {
          previousLevel: prevLevel,
          newLevel: nextLevel,
          unlockedWeapon: ASTRA_WEAPONS_BY_ID[nextLevel.weaponId],
          xpEarned: breakdown.totalXpDelta,
          breakdown,
        }
      : null;

  return {
    alreadyAwarded: false,
    profile: updatedProfile,
    transaction: tx,
    breakdown,
    levelUpEvent,
  };
}

export async function claimBonusXp(params: {
  uid: string | null;
  currentProfile: WarriorProfile;
  existingTransactions: XpTransaction[];
  txId: string;
  sourceType: 'mission' | 'achievement';
  sourceId: string;
  label: string;
  xpReward: number;
  claimMissionKey?: string;
  unlockAchievementId?: string;
}): Promise<{
  profile: WarriorProfile;
  transaction: XpTransaction;
  levelUpEvent: LevelUpEvent | null;
}> {
  const safeTxId = sanitizeId(params.txId);
  const now = new Date();
  const todayKey = getLocalDayKey(now);
  const weekKey = getIsoWeekKey(now);
  const safeReward = Math.max(0, Math.min(500, Math.floor(params.xpReward)));

  const prevLevel = getLevelForXp(params.currentProfile.totalXp);
  const nextTotalXp = Math.max(0, Math.min(1000000, params.currentProfile.totalXp + safeReward));
  const nextLevel = getLevelForXp(nextTotalXp);

  const baseDailyXp = params.currentProfile.dayKey === todayKey ? params.currentProfile.dailyXp : 0;
  const baseWeeklyXp = params.currentProfile.weekKey === weekKey ? params.currentProfile.weeklyXp : 0;

  const claimedMissionIds = params.claimMissionKey
    ? Array.from(new Set([...params.currentProfile.claimedMissionIds, params.claimMissionKey]))
    : params.currentProfile.claimedMissionIds;

  const unlockedAchievementIds = params.unlockAchievementId
    ? Array.from(new Set([...params.currentProfile.unlockedAchievementIds, params.unlockAchievementId]))
    : params.currentProfile.unlockedAchievementIds;

  const updatedProfile: WarriorProfile = {
    ...params.currentProfile,
    uid: params.uid ? sanitizeId(params.uid) : params.currentProfile.uid,
    totalXp: nextTotalXp,
    level: nextLevel.level,
    title: nextLevel.title,
    equippedWeaponId:
      nextLevel.level > prevLevel.level
        ? nextLevel.weaponId
        : params.currentProfile.equippedWeaponId,
    dailyXp: Math.min(200000, baseDailyXp + safeReward),
    weeklyXp: Math.min(200000, baseWeeklyXp + safeReward),
    dayKey: todayKey,
    weekKey,
    claimedMissionIds,
    unlockedAchievementIds,
    updatedAt: now.toISOString(),
  };

  const tx: XpTransaction = {
    id: safeTxId,
    userId: updatedProfile.uid,
    sourceType: params.sourceType,
    sourceId: sanitizeId(params.sourceId),
    label: params.label.slice(0, 140),
    xpDelta: safeReward,
    correct: 0,
    incorrect: 0,
    unattempted: 0,
    accuracy: 0,
    bestStreak: 0,
    completionBonus: 0,
    accuracyBonus: 0,
    consecutiveBonus: 0,
    sevenDayStreakBonus: 0,
    createdAt: now.toISOString(),
  };

  if (params.uid && auth.currentUser) {
    const safeUid = sanitizeId(params.uid);
    const path = `users/${safeUid}/astraProfile/current`;
    try {
      const batch = writeBatch(db);
      const profileRef = doc(db, 'users', safeUid, 'astraProfile', 'current');
      const txRef = doc(db, 'users', safeUid, 'xpTransactions', safeTxId);
      const rankRef = doc(db, 'astraLeaderboard', safeUid);

      batch.set(profileRef, buildProfilePayload(updatedProfile, true));
      batch.set(txRef, {
        id: tx.id,
        userId: safeUid,
        sourceType: tx.sourceType,
        sourceId: tx.sourceId,
        label: tx.label,
        xpDelta: tx.xpDelta,
        correct: 0,
        incorrect: 0,
        unattempted: 0,
        accuracy: 0,
        bestStreak: 0,
        completionBonus: 0,
        accuracyBonus: 0,
        consecutiveBonus: 0,
        sevenDayStreakBonus: 0,
        createdAt: serverTimestamp(),
      });
      batch.set(rankRef, buildLeaderboardPayload(updatedProfile));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  saveLocalAstraState(updatedProfile, [tx, ...params.existingTransactions]);

  const levelUpEvent: LevelUpEvent | null =
    nextLevel.level > prevLevel.level
      ? {
          previousLevel: prevLevel,
          newLevel: nextLevel,
          unlockedWeapon: ASTRA_WEAPONS_BY_ID[nextLevel.weaponId],
          xpEarned: safeReward,
        }
      : null;

  return { profile: updatedProfile, transaction: tx, levelUpEvent };
}

export async function equipWeapon(params: {
  uid: string | null;
  currentProfile: WarriorProfile;
  existingTransactions: XpTransaction[];
  weaponId: AstraWeaponId;
}): Promise<WarriorProfile> {
  const weapon = ASTRA_WEAPONS_BY_ID[params.weaponId];
  if (!weapon || weapon.levelRequired > params.currentProfile.level) {
    return params.currentProfile;
  }

  const updatedProfile: WarriorProfile = {
    ...params.currentProfile,
    equippedWeaponId: params.weaponId,
    updatedAt: new Date().toISOString(),
  };

  if (params.uid && auth.currentUser) {
    const safeUid = sanitizeId(params.uid);
    const path = `users/${safeUid}/astraProfile/current`;
    try {
      const batch = writeBatch(db);
      const profileRef = doc(db, 'users', safeUid, 'astraProfile', 'current');
      const rankRef = doc(db, 'astraLeaderboard', safeUid);
      batch.set(profileRef, buildProfilePayload(updatedProfile, true));
      batch.set(rankRef, buildLeaderboardPayload(updatedProfile));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  saveLocalAstraState(updatedProfile, params.existingTransactions);
  return updatedProfile;
}

export async function awardArcheryXp(params: {
  uid: string | null;
  displayName: string;
  sessionId: string;
  label: string;
  correct: number;
  incorrect: number;
  unattempted: number;
  accuracy: number;
  bestStreak: number;
  netXpDelta: number;
  currentProfile: WarriorProfile;
  existingTransactions: XpTransaction[];
}): Promise<{
  alreadyAwarded: boolean;
  profile: WarriorProfile;
  transaction: XpTransaction | null;
  levelUpEvent: LevelUpEvent | null;
}> {
  const txId = sanitizeId(`archery-${params.sessionId}`);
  const now = new Date();
  const todayKey = getLocalDayKey(now);
  const weekKey = getIsoWeekKey(now);

  // Duplicate guard (local)
  if (params.existingTransactions.some((t) => t.id === txId)) {
    return {
      alreadyAwarded: true,
      profile: params.currentProfile,
      transaction: null,
      levelUpEvent: null,
    };
  }

  // Duplicate guard (cloud immutable ledger ID)
  if (params.uid && auth.currentUser) {
    const safeUid = sanitizeId(params.uid);
    const txPath = `users/${safeUid}/xpTransactions/${txId}`;
    try {
      const existingTxSnap = await getDoc(doc(db, 'users', safeUid, 'xpTransactions', txId));
      if (existingTxSnap.exists()) {
        return {
          alreadyAwarded: true,
          profile: params.currentProfile,
          transaction: null,
          levelUpEvent: null,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, txPath);
    }
  }

  const safeCorrect = Math.max(0, Math.min(50, Math.floor(params.correct)));
  const safeIncorrect = Math.max(0, Math.min(50, Math.floor(params.incorrect)));
  const safeUnattempted = Math.max(0, Math.min(50, Math.floor(params.unattempted)));
  const safeAccuracy = Math.max(0, Math.min(100, Number(params.accuracy) || 0));
  const safeBestStreak = Math.max(0, Math.min(50, Math.floor(params.bestStreak)));
  const expectedDelta = safeCorrect * 10 - safeIncorrect * 5;
  const clampedDelta = Math.max(-1250, Math.min(4000, Math.round(params.netXpDelta === expectedDelta ? params.netXpDelta : expectedDelta)));

  const streak = computeNextStreak(
    params.currentProfile.lastStudyDate,
    params.currentProfile.currentStreak,
    params.currentProfile.longestStreak,
    todayKey,
  );

  const prevLevel = getLevelForXp(params.currentProfile.totalXp);
  const nextTotalXp = Math.max(0, Math.min(1000000, params.currentProfile.totalXp + clampedDelta));
  const nextLevel = getLevelForXp(nextTotalXp);
  const positiveGain = Math.max(0, clampedDelta);

  const baseDailyXp = params.currentProfile.dayKey === todayKey ? params.currentProfile.dailyXp : 0;
  const baseWeeklyXp = params.currentProfile.weekKey === weekKey ? params.currentProfile.weeklyXp : 0;

  // IMPORTANT: Do NOT increment completedTests for Archer's Range sessions
  const updatedProfile: WarriorProfile = {
    ...params.currentProfile,
    uid: params.uid ? sanitizeId(params.uid) : params.currentProfile.uid,
    displayName: safeDisplayName(params.displayName || params.currentProfile.displayName),
    totalXp: nextTotalXp,
    level: nextLevel.level,
    title: nextLevel.title,
    equippedWeaponId:
      nextLevel.level > prevLevel.level
        ? nextLevel.weaponId
        : params.currentProfile.equippedWeaponId,
    currentStreak: streak.currentStreak,
    longestStreak: streak.longestStreak,
    lastStudyDate: streak.lastStudyDate,
    dailyXp: Math.min(200000, baseDailyXp + positiveGain),
    weeklyXp: Math.min(200000, baseWeeklyXp + positiveGain),
    dayKey: todayKey,
    weekKey,
    updatedAt: now.toISOString(),
  };

  const tx: XpTransaction = {
    id: txId,
    userId: updatedProfile.uid,
    sourceType: 'archery',
    sourceId: txId,
    label: params.label.slice(0, 140),
    xpDelta: clampedDelta,
    correct: safeCorrect,
    incorrect: safeIncorrect,
    unattempted: safeUnattempted,
    accuracy: safeAccuracy,
    bestStreak: safeBestStreak,
    completionBonus: 0,
    accuracyBonus: 0,
    consecutiveBonus: 0,
    sevenDayStreakBonus: 0,
    createdAt: now.toISOString(),
  };

  if (params.uid && auth.currentUser) {
    const safeUid = sanitizeId(params.uid);
    const path = `users/${safeUid}/astraProfile/current`;
    try {
      const batch = writeBatch(db);
      const profileRef = doc(db, 'users', safeUid, 'astraProfile', 'current');
      const txRef = doc(db, 'users', safeUid, 'xpTransactions', txId);
      const rankRef = doc(db, 'astraLeaderboard', safeUid);

      batch.set(profileRef, buildProfilePayload(updatedProfile, true));
      batch.set(txRef, {
        id: tx.id,
        userId: safeUid,
        sourceType: tx.sourceType,
        sourceId: tx.sourceId,
        label: tx.label,
        xpDelta: tx.xpDelta,
        correct: tx.correct,
        incorrect: tx.incorrect,
        unattempted: tx.unattempted,
        accuracy: tx.accuracy,
        bestStreak: tx.bestStreak,
        completionBonus: 0,
        accuracyBonus: 0,
        consecutiveBonus: 0,
        sevenDayStreakBonus: 0,
        createdAt: serverTimestamp(),
      });
      batch.set(rankRef, buildLeaderboardPayload(updatedProfile));
      await batch.commit();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    }
  }

  saveLocalAstraState(updatedProfile, [tx, ...params.existingTransactions]);

  const levelUpEvent: LevelUpEvent | null =
    nextLevel.level > prevLevel.level
      ? {
          previousLevel: prevLevel,
          newLevel: nextLevel,
          unlockedWeapon: ASTRA_WEAPONS_BY_ID[nextLevel.weaponId],
          xpEarned: clampedDelta,
        }
      : null;

  return {
    alreadyAwarded: false,
    profile: updatedProfile,
    transaction: tx,
    levelUpEvent,
  };
}

export function subscribeAstraLeaderboard(
  onData: (entries: AstraLeaderboardEntry[]) => void,
  onError?: (err: unknown) => void,
): Unsubscribe {
  const path = 'astraLeaderboard';
  const q = query(collection(db, path), where('totalXp', '>=', 0), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: AstraLeaderboardEntry[] = snapshot.docs.map((dSnap) => {
        const d = dSnap.data();
        return {
          userId: String(d.userId ?? dSnap.id),
          displayName: String(d.displayName ?? 'Warrior'),
          level: Math.max(1, Math.min(12, Math.floor(Number(d.level ?? 1)))),
          title: String(d.title ?? ASTRA_LEVELS[0].title),
          equippedWeaponId: (d.equippedWeaponId as AstraWeaponId) ?? ASTRA_LEVELS[0].weaponId,
          totalXp: Math.max(0, Number(d.totalXp ?? 0)),
          dailyXp: Math.max(0, Number(d.dailyXp ?? 0)),
          weeklyXp: Math.max(0, Number(d.weeklyXp ?? 0)),
          dayKey: String(d.dayKey ?? ''),
          weekKey: String(d.weekKey ?? ''),
          currentStreak: Math.max(0, Math.floor(Number(d.currentStreak ?? 0))),
          completedTests: Math.max(0, Math.floor(Number(d.completedTests ?? 0))),
          updatedAt: timestampToIso(d.updatedAt),
        };
      });
      onData(rows);
    },
    (error) => {
      if (onError) onError(error);
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch {
        // Logged via handleFirestoreError
      }
    },
  );
}

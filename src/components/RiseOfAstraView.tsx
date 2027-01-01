import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Compass,
  Crown,
  Flame,
  Lock,
  ScrollText,
  Sparkles,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import type {
  AstraAchievementProgress,
  AstraLeaderboardEntry,
  AstraMissionProgress,
  AstraTab,
  AstraWeaponId,
  WarriorProfile,
  XpTransaction,
} from '../types/astra';
import {
  ASTRA_LEVELS,
  ASTRA_WEAPONS,
  ASTRA_WEAPONS_BY_ID,
  XP_RULES,
} from '../data/astraConfig';
import {
  formatXp,
  getDisplayDailyXp,
  getDisplayWeeklyXp,
  getIsoWeekKey,
  getLevelProgress,
  getLocalDayKey,
} from '../lib/astraEngine';
import { subscribeAstraLeaderboard } from '../lib/astraDb';
import { ASTRA_HERO_BANNER_SRC, AstraWeaponEmblem } from './AstraWeaponEmblem';

interface RiseOfAstraViewProps {
  activeTab: AstraTab;
  onSelectTab: (tab: AstraTab) => void;
  profile: WarriorProfile;
  transactions: XpTransaction[];
  missions: AstraMissionProgress[];
  achievements: AstraAchievementProgress[];
  currentUserId: string | null;
  authReady: boolean;
  onBackHome: () => void;
  onOpenAuth: () => void;
  onEquipWeapon: (weaponId: AstraWeaponId) => Promise<void>;
  onClaimMission: (mission: AstraMissionProgress) => Promise<void>;
  onClaimAchievement: (achievement: AstraAchievementProgress) => Promise<void>;
  onStartPractice: () => void;
}

type LeaderboardWindow = 'daily' | 'weekly' | 'all';

const TABS: Array<{ id: AstraTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'journey', label: 'Journey Map', icon: Compass },
  { id: 'vault', label: 'Weapon Vault', icon: Swords },
  { id: 'missions', label: 'Missions', icon: Target },
  { id: 'achievements', label: 'Achievements', icon: Award },
  { id: 'leaderboard', label: 'XP Leaderboard', icon: Trophy },
];

export const RiseOfAstraView: React.FC<RiseOfAstraViewProps> = ({
  activeTab,
  onSelectTab,
  profile,
  transactions,
  missions,
  achievements,
  currentUserId,
  authReady,
  onBackHome,
  onOpenAuth,
  onEquipWeapon,
  onClaimMission,
  onClaimAchievement,
  onStartPractice,
}) => {
  const [selectedWeaponId, setSelectedWeaponId] = useState<AstraWeaponId>(profile.equippedWeaponId);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [rankWindow, setRankWindow] = useState<LeaderboardWindow>('all');
  const [leaderboardRows, setLeaderboardRows] = useState<AstraLeaderboardEntry[]>([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState<string | null>(null);

  const progress = useMemo(() => getLevelProgress(profile.totalXp), [profile.totalXp]);
  const equippedWeapon =
    ASTRA_WEAPONS_BY_ID[profile.equippedWeaponId] ?? ASTRA_WEAPONS_BY_ID['training-bow'];
  const inspectedWeapon =
    ASTRA_WEAPONS_BY_ID[selectedWeaponId] ?? equippedWeapon;

  const todayKey = useMemo(() => getLocalDayKey(), []);
  const weekKey = useMemo(() => getIsoWeekKey(), []);

  useEffect(() => {
    setSelectedWeaponId(profile.equippedWeaponId);
  }, [profile.equippedWeaponId]);

  useEffect(() => {
    if (activeTab !== 'leaderboard' || !authReady || !currentUserId) {
      setLeaderboardRows([]);
      setLeaderboardLoading(false);
      return;
    }
    setLeaderboardLoading(true);
    setLeaderboardError(null);
    const unsub = subscribeAstraLeaderboard(
      (rows) => {
        setLeaderboardRows(rows);
        setLeaderboardLoading(false);
      },
      () => {
        setLeaderboardError('Could not load live XP rankings right now. Please retry shortly.');
        setLeaderboardLoading(false);
      },
    );
    return unsub;
  }, [activeTab, authReady, currentUserId]);

  const sortedLeaderboard = useMemo(() => {
    const mapped = leaderboardRows.map((row) => ({
      ...row,
      score:
        rankWindow === 'daily'
          ? getDisplayDailyXp(row, todayKey)
          : rankWindow === 'weekly'
            ? getDisplayWeeklyXp(row, weekKey)
            : row.totalXp,
    }));
    const filtered = rankWindow === 'all' ? mapped : mapped.filter((r) => r.score > 0);
    return filtered.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.totalXp !== a.totalXp) return b.totalXp - a.totalXp;
      return b.completedTests - a.completedTests;
    });
  }, [leaderboardRows, rankWindow, todayKey, weekKey]);

  const dailyMissions = useMemo(() => missions.filter((m) => m.cadence === 'daily'), [missions]);
  const weeklyMissions = useMemo(() => missions.filter((m) => m.cadence === 'weekly'), [missions]);

  const handleEquip = async (weaponId: AstraWeaponId) => {
    setBusyId(`equip-${weaponId}`);
    try {
      await onEquipWeapon(weaponId);
    } finally {
      setBusyId(null);
    }
  };

  const handleMissionClaim = async (m: AstraMissionProgress) => {
    setBusyId(m.claimKey);
    try {
      await onClaimMission(m);
    } finally {
      setBusyId(null);
    }
  };

  const handleAchievementClaim = async (a: AstraAchievementProgress) => {
    setBusyId(a.id);
    try {
      await onClaimAchievement(a);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-5 sm:py-8">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Exams Home
        </button>
        {!currentUserId && authReady && (
          <button
            type="button"
            onClick={onOpenAuth}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800"
          >
            Sign in to sync XP &amp; rankings
          </button>
        )}
      </div>

      {/* Epic Midnight-Blue Hero Header */}
      <section className="relative rounded-2xl overflow-hidden border border-[#2E2662] bg-[#0B1026] text-slate-100">
        <img
          src={ASTRA_HERO_BANNER_SRC}
          alt="Celestial warrior chariot beneath midnight stars"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-right opacity-55"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#0B1026]/95 via-[#13133A]/85 to-[#27154B]/55" />

        <div className="relative z-10 p-5 sm:p-7 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="max-w-xl">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#F5C451]">
              Rise of Astra · The Warrior&apos;s Journey
            </p>
            <h1 className="mt-1.5 text-2xl sm:text-3xl font-bold text-white tracking-tight">
              {profile.displayName} — {progress.currentLevel.title}
            </h1>
            <p className="mt-1 text-sm text-slate-200">
              Level {progress.currentLevel.level} · {progress.currentLevel.sanskritLabel} · Wielding{' '}
              <span className="text-[#38BDF8] font-medium">{equippedWeapon.name}</span>
            </p>

            <div className="mt-4 max-w-md">
              <div className="flex items-center justify-between text-xs font-mono tabular-nums mb-1.5">
                <span className="text-[#F5C451] font-semibold">
                  {profile.totalXp.toLocaleString()} XP
                </span>
                <span className="text-slate-300">
                  {progress.nextLevel
                    ? `Next: ${progress.nextLevel.title} (${progress.nextLevel.xpRequired.toLocaleString()} XP)`
                    : 'Supreme Tier Reached'}
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#F5C451] transition-all duration-500"
                  style={{ width: `${Math.max(4, progress.progressPercent)}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 sm:gap-4 shrink-0">
            <div className="rounded-xl bg-[#0B1026]/80 border border-white/15 px-3.5 py-3 text-center">
              <p className="text-[11px] text-slate-300">Level</p>
              <p className="mt-0.5 text-xl sm:text-2xl font-bold text-[#F5C451] font-mono tabular-nums">
                {progress.currentLevel.level}/12
              </p>
            </div>
            <div className="rounded-xl bg-[#0B1026]/80 border border-white/15 px-3.5 py-3 text-center">
              <p className="text-[11px] text-slate-300">Streak</p>
              <p className="mt-0.5 text-xl sm:text-2xl font-bold text-[#38BDF8] font-mono tabular-nums">
                {profile.currentStreak}d
              </p>
            </div>
            <div className="rounded-xl bg-[#0B1026]/80 border border-white/15 px-3.5 py-3 text-center">
              <p className="text-[11px] text-slate-300">Tests</p>
              <p className="mt-0.5 text-xl sm:text-2xl font-bold text-white font-mono tabular-nums">
                {profile.completedTests}
              </p>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Rise of Astra sections"
          className="relative z-10 px-4 sm:px-6 border-t border-white/10 bg-[#0B1026]/75 flex items-center gap-1 overflow-x-auto"
        >
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={isActive}
                onClick={() => onSelectTab(tab.id)}
                className={`inline-flex items-center gap-2 px-3.5 py-3 text-xs sm:text-sm font-medium whitespace-nowrap border-b-2 transition-colors ${
                  isActive
                    ? 'border-[#F5C451] text-[#F5C451]'
                    : 'border-transparent text-slate-300 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" aria-hidden="true" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Dark Fantasy Panel Body */}
      <div className="mt-6 rounded-2xl border border-[#25204F] bg-[#0B1026] text-slate-100 p-5 sm:p-6">
        {/* TAB 1: WARRIOR JOURNEY MAP */}
        {activeTab === 'journey' && (
          <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 pb-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold text-white">Twelve-Level Warrior Journey</h2>
                <p className="text-sm text-slate-300 mt-1">
                  Advance from Shishya to Pinakapani by completing mock tests and Archer&apos;s Range trials with sharp accuracy and steady daily streaks.
                </p>
              </div>
              <button
                type="button"
                onClick={onStartPractice}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] transition-colors shrink-0"
              >
                <Sparkles className="w-4 h-4" aria-hidden="true" />
                Earn XP in Mock Test
              </button>
            </div>

            {/* XP Formula Reference Strip */}
            <div className="rounded-xl bg-[#13193A] border border-white/10 p-4">
              <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
                XP Rules · Calculated on Every Submission
              </p>
              <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-2 text-xs text-slate-200 font-mono tabular-nums">
                <span>Correct: <strong className="text-emerald-400">+{XP_RULES.CORRECT}</strong></span>
                <span>Wrong: <strong className="text-rose-400">{XP_RULES.WRONG}</strong></span>
                <span>Skipped: <strong className="text-slate-400">0</strong></span>
                <span>Completion: <strong className="text-[#F5C451]">+{XP_RULES.COMPLETE_MOCK}</strong></span>
                <span>80–89% acc: <strong className="text-[#38BDF8]">+{XP_RULES.ACCURACY_80_89}</strong></span>
                <span>90–99% acc: <strong className="text-[#38BDF8]">+{XP_RULES.ACCURACY_90_99}</strong></span>
                <span>100% acc: <strong className="text-[#F5C451]">+{XP_RULES.ACCURACY_100}</strong></span>
                <span>5 in a row: <strong className="text-[#C084FC]">+{XP_RULES.FIVE_CONSECUTIVE}</strong></span>
                <span>7-day streak: <strong className="text-[#F5C451]">+{XP_RULES.SEVEN_DAY_STREAK}</strong></span>
              </div>
            </div>

            {/* 12-Stage Progression Grid */}
            <ol className="relative space-y-3 sm:space-y-4">
              {ASTRA_LEVELS.map((lvl) => {
                const weapon = ASTRA_WEAPONS_BY_ID[lvl.weaponId];
                const unlocked = profile.totalXp >= lvl.xpRequired || profile.level >= lvl.level;
                const isCurrent = progress.currentLevel.level === lvl.level;
                const xpRemaining = Math.max(0, lvl.xpRequired - profile.totalXp);

                return (
                  <li
                    key={lvl.level}
                    className={`rounded-xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 transition-colors ${
                      isCurrent
                        ? 'border-[#F5C451]/70 bg-gradient-to-r from-[#24164D] to-[#13193A]'
                        : unlocked
                          ? 'border-[#38BDF8]/30 bg-[#121836]'
                          : 'border-white/10 bg-white/[0.02]'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0 flex-1">
                      <div
                        className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-xl overflow-hidden shrink-0 border ${
                          unlocked ? 'border-[#F5C451]/50' : 'border-white/10'
                        }`}
                      >
                        <AstraWeaponEmblem
                          weaponId={weapon.id}
                          alt={weapon.name}
                          locked={!unlocked}
                          className="w-full h-full object-cover"
                        />
                        {!unlocked && (
                          <div className="absolute inset-0 flex items-center justify-center bg-[#0B1026]/55">
                            <Lock className="w-4 h-4 text-slate-300" aria-hidden="true" />
                          </div>
                        )}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5">
                          <span className="text-xs font-mono font-semibold text-[#F5C451] tabular-nums">
                            LVL {lvl.level}
                          </span>
                          <h3 className={`text-base sm:text-lg font-bold ${unlocked ? 'text-white' : 'text-slate-400'}`}>
                            {lvl.title}
                          </h3>
                          <span className="text-xs text-slate-400">{lvl.sanskritLabel}</span>
                        </div>
                        <p className="text-xs sm:text-sm text-[#38BDF8] font-medium mt-0.5">
                          Unlocks {weapon.name} · {weapon.element}
                        </p>
                        <p className="text-xs text-slate-300 mt-1">{lvl.milestoneSummary}</p>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0 pt-2 sm:pt-0 border-t sm:border-t-0 border-white/10">
                      <span className="text-xs font-mono tabular-nums text-slate-300">
                        {lvl.xpRequired.toLocaleString()} XP
                      </span>
                      {isCurrent ? (
                        <span className="text-xs font-semibold text-[#F5C451]">Current Rank</span>
                      ) : unlocked ? (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-400">
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          Unlocked
                        </span>
                      ) : (
                        <span className="text-xs text-slate-400 font-mono tabular-nums">
                          {xpRemaining.toLocaleString()} XP needed
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>

            {/* Recent XP Transaction Ledger */}
            <div className="pt-4 border-t border-white/10">
              <div className="flex items-center gap-2 mb-3">
                <ScrollText className="w-4 h-4 text-[#F5C451]" aria-hidden="true" />
                <h3 className="text-base font-bold text-white">Recent XP Activity</h3>
              </div>
              {transactions.length === 0 ? (
                <p className="text-sm text-slate-400 py-4">
                  No XP transactions yet. Complete a mock test to record your first reward.
                </p>
              ) : (
                <div className="overflow-x-auto rounded-xl border border-white/10">
                  <table className="w-full text-left text-xs sm:text-sm">
                    <thead className="bg-white/[0.04] text-slate-300">
                      <tr>
                        <th className="px-4 py-2.5 font-medium">Source</th>
                        <th className="px-4 py-2.5 font-medium">Activity</th>
                        <th className="px-4 py-2.5 font-medium text-right">XP</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {transactions.slice(0, 10).map((tx) => (
                        <tr key={tx.id} className="hover:bg-white/[0.03]">
                          <td className="px-4 py-2.5 text-slate-400 capitalize whitespace-nowrap">
                            {tx.sourceType.replace('_', ' ')}
                          </td>
                          <td className="px-4 py-2.5 text-slate-100">{tx.label}</td>
                          <td
                            className={`px-4 py-2.5 font-mono tabular-nums font-semibold text-right whitespace-nowrap ${
                              tx.xpDelta >= 0 ? 'text-emerald-400' : 'text-rose-400'
                            }`}
                          >
                            {formatXp(tx.xpDelta)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: DIVINE WEAPON VAULT */}
        {activeTab === 'vault' && (
          <div className="space-y-6">
            <div className="pb-4 border-b border-white/10">
              <h2 className="text-xl font-bold text-white">Divine Weapon Vault</h2>
              <p className="text-sm text-slate-300 mt-1">
                Inspect all twelve Mahabharata-inspired bows and divine astras. Equip any unlocked weapon to showcase it on your dashboard, leaderboard, and Archer&apos;s Range bow glow.
              </p>
            </div>

            {/* Selected Weapon Spotlight */}
            <div className="rounded-xl border border-[#F5C451]/35 bg-gradient-to-br from-[#191442] to-[#0E1531] p-5 flex flex-col md:flex-row items-center gap-6">
              <div className="w-44 h-44 sm:w-52 sm:h-52 rounded-2xl overflow-hidden border border-[#F5C451]/50 shrink-0 bg-[#0B1026]">
                <AstraWeaponEmblem
                  weaponId={inspectedWeapon.id}
                  alt={inspectedWeapon.name}
                  locked={inspectedWeapon.levelRequired > profile.level}
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="flex-1 text-center md:text-left">
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#F5C451]">
                  {inspectedWeapon.rarity} · {inspectedWeapon.element} · Level {inspectedWeapon.levelRequired}
                </p>
                <h3 className="mt-1 text-2xl sm:text-3xl font-bold text-white">
                  {inspectedWeapon.name}
                </h3>
                <p className="mt-1 text-sm text-[#38BDF8] font-medium">{inspectedWeapon.tagline}</p>
                <p className="mt-3 text-sm text-slate-200 leading-relaxed max-w-xl">
                  {inspectedWeapon.lore}
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center md:justify-start gap-3">
                  {inspectedWeapon.levelRequired > profile.level ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400">
                      <Lock className="w-4 h-4" aria-hidden="true" />
                      Unlocks at Level {inspectedWeapon.levelRequired} (
                      {ASTRA_LEVELS[inspectedWeapon.levelRequired - 1]?.xpRequired.toLocaleString()} XP)
                    </span>
                  ) : profile.equippedWeaponId === inspectedWeapon.id ? (
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                      Currently Equipped
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busyId === `equip-${inspectedWeapon.id}`}
                      onClick={() => void handleEquip(inspectedWeapon.id)}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] disabled:opacity-60 text-[#0B1026] transition-colors"
                    >
                      <Swords className="w-4 h-4" aria-hidden="true" />
                      {busyId === `equip-${inspectedWeapon.id}` ? 'Equipping…' : 'Equip Weapon'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* All 12 Weapons Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 sm:gap-4">
              {ASTRA_WEAPONS.map((w) => {
                const locked = w.levelRequired > profile.level;
                const isEquipped = profile.equippedWeaponId === w.id;
                const isSelected = inspectedWeapon.id === w.id;

                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => setSelectedWeaponId(w.id)}
                    className={`text-left rounded-xl overflow-hidden border transition-all bg-[#121836] ${
                      isSelected
                        ? 'border-[#F5C451] ring-1 ring-[#F5C451]/60'
                        : locked
                          ? 'border-white/10 hover:border-white/25'
                          : 'border-[#38BDF8]/30 hover:border-[#38BDF8]'
                    }`}
                  >
                    <div className="relative aspect-square w-full overflow-hidden bg-[#0B1026]">
                      <AstraWeaponEmblem
                        weaponId={w.id}
                        alt={w.name}
                        locked={locked}
                        className="w-full h-full object-cover"
                      />
                      {locked && (
                        <div className="absolute inset-0 flex items-center justify-center bg-[#0B1026]/50">
                          <Lock className="w-5 h-5 text-slate-300" aria-hidden="true" />
                        </div>
                      )}
                    </div>
                    <div className="p-3">
                      <p className="text-[11px] font-mono text-slate-400">
                        LVL {w.levelRequired} · {w.rarity}
                      </p>
                      <p className={`text-xs sm:text-sm font-bold truncate mt-0.5 ${locked ? 'text-slate-400' : 'text-white'}`}>
                        {w.name}
                      </p>
                      <p className="text-[11px] mt-1 font-medium">
                        {isEquipped ? (
                          <span className="text-[#F5C451]">Equipped</span>
                        ) : locked ? (
                          <span className="text-slate-500">Locked</span>
                        ) : (
                          <span className="text-[#38BDF8]">Unlocked</span>
                        )}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 3: DAILY & WEEKLY MISSIONS */}
        {activeTab === 'missions' && (
          <div className="space-y-7">
            <div>
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-white/10">
                <div>
                  <h2 className="text-xl font-bold text-white">Daily Missions</h2>
                  <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                    Tracked automatically from your completed tests today ({todayKey}).
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono tabular-nums text-[#F5C451]">
                  <Flame className="w-4 h-4" aria-hidden="true" />
                  {profile.currentStreak} day streak
                </span>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                {dailyMissions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                        m.claimed
                          ? 'border-emerald-500/30 bg-emerald-950/20'
                          : m.completed
                            ? 'border-[#F5C451]/60 bg-[#1D1745]'
                            : 'border-white/10 bg-[#121836]'
                      }`}
                    >
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#38BDF8]">
                          Daily · +{m.xpReward} XP
                        </p>
                        <h3 className="mt-1 text-base font-bold text-white">{m.title}</h3>
                        <p className="mt-1 text-xs text-slate-300 leading-relaxed">{m.description}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-300 mb-1.5">
                          <span>
                            {m.progress} / {m.target}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#F5C451] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-3">
                          {m.claimed ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              Claimed
                            </span>
                          ) : m.completed ? (
                            <button
                              type="button"
                              disabled={busyId === m.claimKey}
                              onClick={() => void handleMissionClaim(m)}
                              className="w-full py-2 text-xs font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] disabled:opacity-60 text-[#0B1026] transition-colors"
                            >
                              {busyId === m.claimKey ? 'Claiming…' : `Claim +${m.xpReward} XP`}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onStartPractice}
                              className="w-full py-2 text-xs font-medium rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-200 transition-colors"
                            >
                              Practice Now
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="pb-3 border-b border-white/10">
                <h2 className="text-xl font-bold text-white">Weekly Missions</h2>
                <p className="text-xs sm:text-sm text-slate-300 mt-0.5">
                  Cumulative progress for week {weekKey}. Rewards can be claimed once per week.
                </p>
              </div>
              <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
                {weeklyMissions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / Math.max(1, m.target)) * 100));
                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                        m.claimed
                          ? 'border-emerald-500/30 bg-emerald-950/20'
                          : m.completed
                            ? 'border-[#F5C451]/60 bg-[#1D1745]'
                            : 'border-white/10 bg-[#121836]'
                      }`}
                    >
                      <div>
                        <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#C084FC]">
                          Weekly · +{m.xpReward} XP
                        </p>
                        <h3 className="mt-1 text-base font-bold text-white">{m.title}</h3>
                        <p className="mt-1 text-xs text-slate-300 leading-relaxed">{m.description}</p>
                      </div>

                      <div>
                        <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-300 mb-1.5">
                          <span>
                            {m.progress} / {m.target}
                          </span>
                          <span>{pct}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-gradient-to-r from-[#A855F7] to-[#F5C451] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="mt-3">
                          {m.claimed ? (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                              Claimed
                            </span>
                          ) : m.completed ? (
                            <button
                              type="button"
                              disabled={busyId === m.claimKey}
                              onClick={() => void handleMissionClaim(m)}
                              className="w-full py-2 text-xs font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] disabled:opacity-60 text-[#0B1026] transition-colors"
                            >
                              {busyId === m.claimKey ? 'Claiming…' : `Claim +${m.xpReward} XP`}
                            </button>
                          ) : (
                            <span className="block text-center py-2 text-xs text-slate-400">
                              In progress
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {/* TAB 4: ACHIEVEMENTS */}
        {activeTab === 'achievements' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-2 pb-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold text-white">Achievements &amp; Honours</h2>
                <p className="text-sm text-slate-300 mt-1">
                  Unlock permanent badges from real test milestones and claim one-time XP rewards.
                </p>
              </div>
              <p className="text-sm font-mono tabular-nums text-[#F5C451]">
                {achievements.filter((a) => a.unlocked).length} / {achievements.length} unlocked
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {achievements.map((a) => {
                const pct = Math.min(100, Math.round((a.progress / Math.max(1, a.target)) * 100));
                return (
                  <div
                    key={a.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 ${
                      a.claimed
                        ? 'border-emerald-500/35 bg-emerald-950/20'
                        : a.unlocked
                          ? 'border-[#F5C451]/60 bg-[#1C1642]'
                          : 'border-white/10 bg-[#121836]'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center shrink-0 ${
                          a.unlocked ? 'bg-[#F5C451]/15 text-[#F5C451]' : 'bg-white/5 text-slate-500'
                        }`}
                      >
                        <Award className="w-5 h-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-[11px] font-medium text-slate-400">
                          {a.category} · +{a.xpReward} XP
                        </p>
                        <h3 className={`text-sm sm:text-base font-bold mt-0.5 ${a.unlocked ? 'text-white' : 'text-slate-300'}`}>
                          {a.title}
                        </h3>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{a.description}</p>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center justify-between text-xs font-mono tabular-nums text-slate-400 mb-1.5">
                        <span>
                          {a.progress} / {a.target}
                        </span>
                        <span>{pct}%</span>
                      </div>
                      <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] to-[#F5C451]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="mt-3">
                        {a.claimed ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                            Earned
                          </span>
                        ) : a.unlocked ? (
                          <button
                            type="button"
                            disabled={busyId === a.id}
                            onClick={() => void handleAchievementClaim(a)}
                            className="w-full py-2 text-xs font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] disabled:opacity-60 text-[#0B1026] transition-colors"
                          >
                            {busyId === a.id ? 'Claiming…' : `Claim +${a.xpReward} XP`}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            Locked
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 5: DAILY / WEEKLY / ALL-TIME XP LEADERBOARD */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-white/10">
              <div>
                <h2 className="text-xl font-bold text-white">Rise of Astra XP Leaderboard</h2>
                <p className="text-sm text-slate-300 mt-1">
                  Live rankings synced from verified warrior profiles. Mock-test paper scoreboards remain in the main Leaderboard page.
                </p>
              </div>
              <div className="inline-flex rounded-lg border border-white/15 bg-white/5 p-1 shrink-0">
                {(
                  [
                    { id: 'daily', label: 'Daily' },
                    { id: 'weekly', label: 'Weekly' },
                    { id: 'all', label: 'All Time' },
                  ] as Array<{ id: LeaderboardWindow; label: string }>
                ).map((win) => (
                  <button
                    key={win.id}
                    type="button"
                    onClick={() => setRankWindow(win.id)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors ${
                      rankWindow === win.id
                        ? 'bg-[#F5C451] text-[#0B1026]'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    {win.label}
                  </button>
                ))}
              </div>
            </div>

            {!currentUserId ? (
              <div className="rounded-xl border border-white/10 bg-[#121836] p-8 text-center">
                <Crown className="w-8 h-8 text-[#F5C451] mx-auto" aria-hidden="true" />
                <h3 className="mt-3 text-lg font-bold text-white">Sign in to view live XP rankings</h3>
                <p className="mt-1.5 text-sm text-slate-300 max-w-md mx-auto">
                  Global daily, weekly, and all-time standings are synced across real signed-in candidates.
                </p>
                <button
                  type="button"
                  onClick={onOpenAuth}
                  className="mt-5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] transition-colors"
                >
                  Login / Register
                </button>
              </div>
            ) : leaderboardLoading ? (
              <p className="text-sm text-slate-300 py-8 text-center">Loading live XP standings…</p>
            ) : leaderboardError ? (
              <p className="text-sm text-rose-300 py-8 text-center">{leaderboardError}</p>
            ) : sortedLeaderboard.length === 0 ? (
              <div className="rounded-xl border border-white/10 bg-[#121836] p-8 text-center">
                <Trophy className="w-8 h-8 text-[#38BDF8] mx-auto" aria-hidden="true" />
                <h3 className="mt-3 text-base font-bold text-white">No entries for this period yet</h3>
                <p className="mt-1 text-sm text-slate-300">
                  Complete a mock test to claim the top rank on this board.
                </p>
                <button
                  type="button"
                  onClick={onStartPractice}
                  className="mt-4 px-5 py-2 text-xs font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026]"
                >
                  Start a Mock Test
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-white/10">
                <table className="w-full text-left text-xs sm:text-sm">
                  <thead className="bg-white/[0.04] text-slate-300">
                    <tr>
                      <th className="px-4 py-3 font-medium">Rank</th>
                      <th className="px-4 py-3 font-medium">Warrior</th>
                      <th className="px-4 py-3 font-medium">Equipped Astra</th>
                      <th className="px-4 py-3 font-medium text-right">Streak</th>
                      <th className="px-4 py-3 font-medium text-right">
                        {rankWindow === 'daily'
                          ? 'Today XP'
                          : rankWindow === 'weekly'
                            ? 'Week XP'
                            : 'Total XP'}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/10">
                    {sortedLeaderboard.map((entry, idx) => {
                      const rank = idx + 1;
                      const isMe = entry.userId === currentUserId;
                      const w = ASTRA_WEAPONS_BY_ID[entry.equippedWeaponId];
                      return (
                        <tr
                          key={entry.userId}
                          className={isMe ? 'bg-[#261A54]/70' : 'hover:bg-white/[0.03]'}
                        >
                          <td className="px-4 py-3 font-mono tabular-nums font-bold whitespace-nowrap">
                            {rank === 1 ? (
                              <span className="text-[#F5C451]">#1</span>
                            ) : rank === 2 ? (
                              <span className="text-slate-200">#2</span>
                            ) : rank === 3 ? (
                              <span className="text-amber-500">#3</span>
                            ) : (
                              <span className="text-slate-400">#{rank}</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <p className="font-semibold text-white">
                              {entry.displayName}
                              {isMe && (
                                <span className="ml-2 text-[11px] font-medium text-[#38BDF8]">
                                  (You)
                                </span>
                              )}
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Level {entry.level} · {entry.title}
                            </p>
                          </td>
                          <td className="px-4 py-3 text-slate-200 whitespace-nowrap">
                            {w ? w.name : 'Training Bow'}
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums text-[#38BDF8] whitespace-nowrap">
                            {entry.currentStreak}d
                          </td>
                          <td className="px-4 py-3 text-right font-mono tabular-nums font-bold text-[#F5C451] whitespace-nowrap">
                            {entry.score.toLocaleString()} XP
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>
    </main>
  );
};

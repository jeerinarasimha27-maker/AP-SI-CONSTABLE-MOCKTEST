import React from 'react';
import {
  ArrowRight,
  Award,
  Flame,
  Shield,
  Sparkles,
  Swords,
  Target,
  Trophy,
} from 'lucide-react';
import type {
  AstraAchievementProgress,
  AstraMissionProgress,
  AstraTab,
  WarriorProfile,
} from '../types/astra';
import { ASTRA_WEAPONS_BY_ID } from '../data/astraConfig';
import { getLevelProgress } from '../lib/astraEngine';
import { AstraWeaponEmblem } from './AstraWeaponEmblem';

interface AstraDashboardStripProps {
  profile: WarriorProfile;
  completedTests: number;
  dailyMissions: AstraMissionProgress[];
  achievements: AstraAchievementProgress[];
  onOpenAstra: (tab: AstraTab) => void;
}

export const AstraDashboardStrip: React.FC<AstraDashboardStripProps> = ({
  profile,
  completedTests,
  dailyMissions,
  achievements,
  onOpenAstra,
}) => {
  const progress = getLevelProgress(profile.totalXp);
  const equippedWeapon =
    ASTRA_WEAPONS_BY_ID[profile.equippedWeaponId] ?? ASTRA_WEAPONS_BY_ID['training-bow'];

  const dailyDoneCount = dailyMissions.filter((m) => m.completed).length;
  const claimableMissions = dailyMissions.filter((m) => m.completed && !m.claimed).length;
  const unlockedAchievements = achievements.filter((a) => a.unlocked);
  const recentAchievement = unlockedAchievements[unlockedAchievements.length - 1] ?? null;
  const nextMission = dailyMissions.find((m) => !m.claimed) ?? dailyMissions[0] ?? null;

  return (
    <section
      aria-label="Rise of Astra warrior progression"
      className="mt-7 rounded-2xl overflow-hidden border border-[#2D2A5E] bg-[#0B1026] text-slate-100 shadow-sm"
    >
      <div className="relative bg-gradient-to-br from-[#0B1026] via-[#17163E] to-[#27154B] p-5 sm:p-6">
        {/* Top Row: Weapon Emblem + Warrior Identity + Quick Nav */}
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={() => onOpenAstra('vault')}
              className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-[#F5C451]/45 shrink-0 bg-[#111633] focus:outline-none focus:ring-2 focus:ring-[#38BDF8] group"
              title={`Open Weapon Vault (${equippedWeapon.name})`}
            >
              <AstraWeaponEmblem
                weaponId={equippedWeapon.id}
                alt={equippedWeapon.name}
                className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
            </button>

            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#F5C451]">
                Rise of Astra · Level {progress.currentLevel.level}
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                  {progress.currentLevel.title}
                </h2>
                <span className="text-xs sm:text-sm text-[#38BDF8] font-medium">
                  Equipped: {equippedWeapon.name}
                </span>
              </div>
              <p className="mt-1 text-xs text-slate-300 font-mono tabular-nums">
                {profile.totalXp.toLocaleString()} XP total
                {progress.nextLevel
                  ? ` · ${progress.remainingXp.toLocaleString()} XP to ${progress.nextLevel.title}`
                  : ' · Maximum warrior rank achieved'}
              </p>

              {/* XP Progress Bar */}
              <div className="mt-3 max-w-md">
                <div className="h-2 w-full rounded-full bg-white/10 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#38BDF8] via-[#A855F7] to-[#F5C451] transition-all duration-500"
                    style={{ width: `${Math.max(4, progress.progressPercent)}%` }}
                  />
                </div>
                <div className="mt-1 flex items-center justify-between text-[11px] text-slate-400 font-mono tabular-nums">
                  <span>{progress.progressPercent}%</span>
                  <span>
                    {progress.nextLevel
                      ? `${progress.xpIntoLevel.toLocaleString()} / ${progress.xpNeededForNext.toLocaleString()} XP`
                      : 'Max Rank'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onOpenAstra('journey')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] transition-colors"
            >
              <Sparkles className="w-4 h-4" aria-hidden="true" />
              Warrior Journey
              <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => onOpenAstra('vault')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 transition-colors"
            >
              <Swords className="w-4 h-4 text-[#38BDF8]" aria-hidden="true" />
              Vault
            </button>
            <button
              type="button"
              onClick={() => onOpenAstra('leaderboard')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium rounded-lg border border-white/15 bg-white/5 hover:bg-white/10 text-slate-100 transition-colors"
            >
              <Trophy className="w-4 h-4 text-[#F5C451]" aria-hidden="true" />
              XP Ranks
            </button>
          </div>
        </div>

        {/* Bottom 4-Stat Integration Strip */}
        <div className="mt-5 pt-4 border-t border-white/10 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          <button
            type="button"
            onClick={() => onOpenAstra('journey')}
            className="text-left rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-3.5 py-3 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Shield className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              Completed Mock Tests
            </div>
            <p className="mt-1 text-lg font-bold text-white font-mono tabular-nums">
              {completedTests}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              Best streak: {profile.longestStreak} day{profile.longestStreak === 1 ? '' : 's'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenAstra('missions')}
            className="text-left rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-3.5 py-3 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Flame className="w-3.5 h-3.5 text-[#F5C451]" aria-hidden="true" />
              Daily Streak
            </div>
            <p className="mt-1 text-lg font-bold text-white font-mono tabular-nums">
              {profile.currentStreak} day{profile.currentStreak === 1 ? '' : 's'}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {profile.currentStreak > 0
                ? `${7 - (profile.currentStreak % 7 || 7)}d to +100 XP bonus`
                : 'Finish a test to ignite streak'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenAstra('missions')}
            className="text-left rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-3.5 py-3 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Target className="w-3.5 h-3.5 text-[#C084FC]" aria-hidden="true" />
              Today&apos;s Missions
            </div>
            <p className="mt-1 text-lg font-bold text-white font-mono tabular-nums">
              {dailyDoneCount}/{dailyMissions.length}
              {claimableMissions > 0 && (
                <span className="ml-2 text-xs font-sans font-semibold text-[#F5C451]">
                  {claimableMissions} ready
                </span>
              )}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {nextMission ? nextMission.title : 'View daily & weekly goals'}
            </p>
          </button>

          <button
            type="button"
            onClick={() => onOpenAstra('achievements')}
            className="text-left rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 px-3.5 py-3 transition-colors"
          >
            <div className="flex items-center gap-1.5 text-[11px] font-medium text-slate-300">
              <Award className="w-3.5 h-3.5 text-[#38BDF8]" aria-hidden="true" />
              Recent Achievement
            </div>
            <p className="mt-1 text-lg font-bold text-white font-mono tabular-nums">
              {unlockedAchievements.length}/{achievements.length}
            </p>
            <p className="text-[11px] text-slate-400 mt-0.5 truncate">
              {recentAchievement ? recentAchievement.title : 'Complete a test to unlock'}
            </p>
          </button>
        </div>
      </div>
    </section>
  );
};

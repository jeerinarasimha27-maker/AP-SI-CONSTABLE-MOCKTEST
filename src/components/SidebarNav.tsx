import React from 'react';
import {
  Award,
  BookOpen,
  ClipboardCheck,
  Compass,
  Crosshair,
  FileUp,
  Home,
  Landmark,
  MessageSquare,
  PlaySquare,
  Shield,
  Swords,
  Target,
  Trophy,
  UserCircle2,
  X,
} from 'lucide-react';
import type { AppView, ExamCategory } from '../types/exam';
import type { AstraTab } from '../types/astra';

interface SidebarNavProps {
  view: AppView;
  selectedPaperCategory: ExamCategory;
  attemptedCount: number;
  hasUnlockedSolutions: boolean;
  isSignedIn: boolean;
  accountLabel: string | null;
  rollNumber?: string;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onGoHome: () => void;
  onOpenExamPage: (category: ExamCategory) => void;
  onOpenAttempted: () => void;
  onOpenSolutions: () => void;
  onOpenRanks: () => void;
  onOpenGroups: () => void;
  onOpenVideos: () => void;
  onOpenImport: () => void;
  onOpenAuth: () => void;
  activeAstraTab?: AstraTab;
  warriorLevel?: number;
  onOpenAstra?: (tab: AstraTab) => void;
  onOpenArchery?: () => void;
}

interface NavItemProps {
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  active: boolean;
  badge?: number;
  onClick: () => void;
}

const NavItem: React.FC<NavItemProps> = ({ label, icon: Icon, active, badge, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 lg:py-2 rounded-lg text-sm transition-colors text-left ${
      active
        ? 'bg-blue-50 text-blue-700 font-semibold'
        : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-medium'
    }`}
  >
    <span className="flex items-center gap-2.5 min-w-0">
      <Icon
        className={`w-4 h-4 shrink-0 ${active ? 'text-blue-700' : 'text-slate-500'}`}
        aria-hidden="true"
      />
      <span className="truncate">{label}</span>
    </span>
    {typeof badge === 'number' && badge > 0 && (
      <span
        className={`text-[11px] font-mono tabular-nums px-1.5 py-0.5 rounded-md ${
          active ? 'bg-blue-100 text-blue-800' : 'bg-slate-100 text-slate-600'
        }`}
      >
        {badge}
      </span>
    )}
  </button>
);

export const SidebarNav: React.FC<SidebarNavProps> = ({
  view,
  selectedPaperCategory,
  attemptedCount,
  hasUnlockedSolutions,
  isSignedIn,
  accountLabel,
  rollNumber,
  mobileOpen,
  onCloseMobile,
  onGoHome,
  onOpenExamPage,
  onOpenAttempted,
  onOpenSolutions,
  onOpenRanks,
  onOpenGroups,
  onOpenVideos,
  onOpenImport,
  onOpenAuth,
  activeAstraTab = 'journey',
  warriorLevel,
  onOpenAstra,
  onOpenArchery,
}) => {
  const wrap = (fn: () => void) => () => {
    fn();
    onCloseMobile();
  };

  const content = (
    <div className="flex flex-col h-full bg-white border-r border-slate-200">
      {/* Brand header */}
      <div className="h-16 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
        <button
          type="button"
          onClick={wrap(onGoHome)}
          className="text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          ExamBench
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close menu"
          className="lg:hidden p-2 -mr-1 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg"
        >
          <X className="w-5 h-5" aria-hidden="true" />
        </button>
      </div>

      {/* Navigation groups */}
      <nav aria-label="Main navigation" className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Menu
          </p>
          <div className="space-y-0.5">
            <NavItem
              label="Exams Home"
              icon={Home}
              active={view === 'papers'}
              onClick={wrap(onGoHome)}
            />
            <NavItem
              label="Attempted Exams"
              icon={ClipboardCheck}
              active={view === 'attempted' || view === 'results'}
              badge={attemptedCount}
              onClick={wrap(onOpenAttempted)}
            />
            {hasUnlockedSolutions && (
              <NavItem
                label="Solutions"
                icon={BookOpen}
                active={view === 'solutions'}
                onClick={wrap(onOpenSolutions)}
              />
            )}
            <NavItem
              label="Leaderboard"
              icon={Trophy}
              active={view === 'ranks'}
              onClick={wrap(onOpenRanks)}
            />
            <NavItem
              label="Study Groups"
              icon={MessageSquare}
              active={view === 'groups'}
              onClick={wrap(onOpenGroups)}
            />
            <NavItem
              label="Video Lessons"
              icon={PlaySquare}
              active={view === 'videos'}
              onClick={wrap(onOpenVideos)}
            />
          </div>
        </div>

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Exam Sections
          </p>
          <div className="space-y-0.5">
            <NavItem
              label="AP SI"
              icon={Award}
              active={view === 'exam-page' && selectedPaperCategory === 'ap-si'}
              onClick={wrap(() => onOpenExamPage('ap-si'))}
            />
            <NavItem
              label="AP Constable"
              icon={Shield}
              active={view === 'exam-page' && selectedPaperCategory === 'ap-constable'}
              onClick={wrap(() => onOpenExamPage('ap-constable'))}
            />
            <NavItem
              label="TG Police"
              icon={Landmark}
              active={view === 'exam-page' && selectedPaperCategory === 'tg-police'}
              onClick={wrap(() => onOpenExamPage('tg-police'))}
            />
          </div>
        </div>

        {onOpenAstra && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-indigo-600">
              Rise of Astra
            </p>
            <div className="space-y-0.5">
              <NavItem
                label="Warrior Journey"
                icon={Compass}
                badge={warriorLevel}
                active={view === 'astra' && activeAstraTab === 'journey'}
                onClick={wrap(() => onOpenAstra('journey'))}
              />
              <NavItem
                label="Weapon Vault"
                icon={Swords}
                active={view === 'astra' && activeAstraTab === 'vault'}
                onClick={wrap(() => onOpenAstra('vault'))}
              />
              <NavItem
                label="Missions & Badges"
                icon={Target}
                active={
                  view === 'astra' &&
                  (activeAstraTab === 'missions' || activeAstraTab === 'achievements')
                }
                onClick={wrap(() => onOpenAstra('missions'))}
              />
              <NavItem
                label="XP Leaderboard"
                icon={Trophy}
                active={view === 'astra' && activeAstraTab === 'leaderboard'}
                onClick={wrap(() => onOpenAstra('leaderboard'))}
              />
            </div>
          </div>
        )}

        {onOpenArchery && (
          <div>
            <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-amber-600">
              Quiz Games
            </p>
            <div className="space-y-0.5">
              <NavItem
                label="Archer's Range"
                icon={Crosshair}
                active={view === 'archery'}
                onClick={wrap(onOpenArchery)}
              />
            </div>
          </div>
        )}

        <div>
          <p className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Resources
          </p>
          <div className="space-y-0.5">
            <NavItem
              label="Import Paper"
              icon={FileUp}
              active={view === 'import'}
              onClick={wrap(onOpenImport)}
            />
          </div>
        </div>
      </nav>

      {/* Bottom account section */}
      <div className="p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] border-t border-slate-100 shrink-0">
        {isSignedIn ? (
          <button
            type="button"
            onClick={wrap(onOpenAuth)}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 transition-colors text-left"
          >
            <UserCircle2 className="w-5 h-5 text-blue-700 shrink-0" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-slate-900 truncate">
                {accountLabel || 'Candidate'}
              </p>
              <p className="text-[11px] text-slate-500 truncate">
                {rollNumber ? `Roll: ${rollNumber}` : 'Manage profile'}
              </p>
            </div>
          </button>
        ) : (
          <button
            type="button"
            onClick={wrap(onOpenAuth)}
            className="w-full px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors"
          >
            Login / Register
          </button>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside className="no-print hidden lg:block w-[240px] shrink-0 sticky top-0 h-dvh">
        {content}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-900/40"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[82vw] h-dvh shadow-xl">
            {content}
          </aside>
        </div>
      )}
    </>
  );
};

import React, { useEffect } from 'react';
import { ArrowRight, Sparkles, X } from 'lucide-react';
import type { LevelUpEvent } from '../types/astra';
import { AstraWeaponEmblem } from './AstraWeaponEmblem';

interface LevelUpModalProps {
  event: LevelUpEvent;
  onClose: () => void;
  onOpenVault: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  event,
  onClose,
  onOpenVault,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="astra-levelup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#060917]/85 backdrop-blur-sm"
    >
      <div className="relative w-full max-w-md rounded-2xl overflow-hidden border border-[#F5C451]/50 bg-gradient-to-b from-[#1A1342] via-[#0F1533] to-[#0B1026] text-slate-100 shadow-2xl transform transition-all duration-300 motion-reduce:transition-none animate-[astraPop_380ms_cubic-bezier(0.16,1,0.3,1)]">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close level-up celebration"
          className="absolute top-3 right-3 p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
        >
          <X className="w-4 h-4" aria-hidden="true" />
        </button>

        <div className="p-6 sm:p-7 text-center">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.16em] text-[#F5C451]">
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            Level Up · Rise of Astra
          </div>

          <h2 id="astra-levelup-title" className="mt-2 text-2xl sm:text-3xl font-bold text-white tracking-tight">
            {event.newLevel.title}
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#38BDF8] font-mono tabular-nums">
            Level {event.previousLevel.level} → Level {event.newLevel.level} · +
            {event.xpEarned.toLocaleString()} XP earned
          </p>

          <div className="mt-5 mx-auto w-36 h-36 sm:w-44 sm:h-44 rounded-2xl overflow-hidden border border-[#F5C451]/60 bg-[#0B1026] shadow-lg shadow-[#7C3AED]/25">
            <AstraWeaponEmblem
              weaponId={event.unlockedWeapon.id}
              alt={event.unlockedWeapon.name}
              className="w-full h-full object-cover"
            />
          </div>

          <p className="mt-4 text-xs uppercase tracking-[0.14em] text-[#C084FC] font-semibold">
            New Weapon Unlocked · {event.unlockedWeapon.rarity}
          </p>
          <h3 className="mt-1 text-xl font-bold text-white">{event.unlockedWeapon.name}</h3>
          <p className="mt-1.5 text-sm text-slate-300 leading-relaxed max-w-xs mx-auto">
            {event.unlockedWeapon.lore}
          </p>

          <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenVault}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-4 py-2.5 text-sm font-semibold rounded-lg border border-white/20 bg-white/10 hover:bg-white/15 text-white transition-colors"
            >
              Inspect Vault
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold rounded-lg bg-[#F5C451] hover:bg-[#EAB308] text-[#0B1026] transition-colors"
            >
              Continue Journey
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

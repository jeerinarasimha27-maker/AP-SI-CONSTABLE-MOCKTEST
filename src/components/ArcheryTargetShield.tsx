import React from 'react';
import type { TargetColorKey } from '../types/archery';

interface ArcheryTargetShieldProps {
  letter: 'A' | 'B' | 'C' | 'D';
  colorKey: TargetColorKey;
  optionText: string;
  aimLocked: boolean;
  revealState: 'idle' | 'correct' | 'bullseye' | 'wrong' | 'dim';
  disabled?: boolean;
  shieldRef?: React.Ref<HTMLDivElement>;
  scale?: number;
}

const COLOR_STYLES: Record<
  TargetColorKey,
  {
    outerStroke: string;
    outerFill: string;
    midRing: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    glow: string;
  }
> = {
  cyan: {
    outerStroke: '#22D3EE',
    outerFill: '#0E3A4A',
    midRing: '#06B6D4',
    badgeBg: 'bg-cyan-950/90',
    badgeBorder: 'border-cyan-400/80',
    badgeText: 'text-cyan-200',
    glow: 'drop-shadow-[0_0_16px_rgba(34,211,238,0.55)]',
  },
  gold: {
    outerStroke: '#F5C451',
    outerFill: '#4A3310',
    midRing: '#EAB308',
    badgeBg: 'bg-amber-950/90',
    badgeBorder: 'border-amber-300/85',
    badgeText: 'text-amber-200',
    glow: 'drop-shadow-[0_0_16px_rgba(245,196,81,0.55)]',
  },
  amber: {
    outerStroke: '#F59E0B',
    outerFill: '#4B280E',
    midRing: '#D97706',
    badgeBg: 'bg-orange-950/90',
    badgeBorder: 'border-orange-400/80',
    badgeText: 'text-orange-200',
    glow: 'drop-shadow-[0_0_16px_rgba(245,158,11,0.55)]',
  },
  purple: {
    outerStroke: '#A855F7',
    outerFill: '#331A4F',
    midRing: '#9333EA',
    badgeBg: 'bg-purple-950/90',
    badgeBorder: 'border-purple-400/80',
    badgeText: 'text-purple-200',
    glow: 'drop-shadow-[0_0_16px_rgba(168,85,247,0.55)]',
  },
};

export const ArcheryTargetShield: React.FC<ArcheryTargetShieldProps> = ({
  letter,
  colorKey,
  optionText,
  aimLocked,
  revealState,
  shieldRef,
  scale = 1,
}) => {
  const s = COLOR_STYLES[colorKey];

  const isCorrect = revealState === 'correct' || revealState === 'bullseye';
  const isWrong = revealState === 'wrong';
  const isDim = revealState === 'dim';

  return (
    <div
      className={`relative flex flex-col items-center select-none transition-opacity duration-200 ${
        isDim ? 'opacity-45' : 'opacity-100'
      }`}
      style={{ transform: `scale(${scale})`, transformOrigin: 'top center' }}
    >
      {/* Bold letter badge above shield */}
      <div
        className={`mb-1 px-2.5 py-0.5 rounded-md border text-xs sm:text-sm font-bold tracking-wider shadow-md ${
          isCorrect
            ? 'bg-emerald-900/95 border-emerald-300 text-emerald-100'
            : isWrong
              ? 'bg-rose-950/95 border-rose-400 text-rose-200'
              : `${s.badgeBg} ${s.badgeBorder} ${s.badgeText}`
        }`}
      >
        {letter}
      </div>

      {/* Shield + Tripod Assembly */}
      <div className="relative flex flex-col items-center">
        {/* Hit-zone element measured by getBoundingClientRect() for exact radial depth hit detection */}
        <div
          ref={shieldRef}
          className={`relative w-[92px] h-[92px] sm:w-[116px] sm:h-[116px] lg:w-[132px] lg:h-[132px] transition-transform duration-150 ${
            aimLocked ? 'scale-[1.06]' : 'scale-100'
          } ${isCorrect ? 'drop-shadow-[0_0_24px_rgba(52,211,153,0.9)]' : isWrong ? 'drop-shadow-[0_0_20px_rgba(244,63,94,0.8)]' : aimLocked ? s.glow : 'drop-shadow-[0_10px_14px_rgba(15,10,5,0.45)]'}`}
        >
          <svg viewBox="0 0 140 140" className="w-full h-full overflow-visible" aria-hidden="true">
            <defs>
              <radialGradient id={`shield-gold-${letter}`} cx="38%" cy="32%" r="65%">
                <stop offset="0%" stopColor="#FFF7D6" />
                <stop offset="45%" stopColor="#F5C451" />
                <stop offset="100%" stopColor="#92400E" />
              </radialGradient>
              <radialGradient id={`shield-stone-${letter}`} cx="40%" cy="35%" r="65%">
                <stop offset="0%" stopColor="#F5E6C8" />
                <stop offset="70%" stopColor="#D6B98C" />
                <stop offset="100%" stopColor="#8C6A3E" />
              </radialGradient>
              <radialGradient id={`bullseye-core-${letter}`} cx="40%" cy="36%" r="60%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="38%" stopColor="#FEF08A" />
                <stop offset="78%" stopColor="#F59E0B" />
                <stop offset="100%" stopColor="#92400E" />
              </radialGradient>
            </defs>

            {/* Aim-lock reticle pulse ring (only on aim lock) */}
            {aimLocked && (
              <circle
                cx="70"
                cy="70"
                r="67"
                fill="none"
                stroke={s.outerStroke}
                strokeWidth="2.5"
                strokeDasharray="10 6"
                opacity="0.95"
              />
            )}

            {/* Outer bronze mythic rim */}
            <circle
              cx="70"
              cy="70"
              r="62"
              fill={s.outerFill}
              stroke={`url(#shield-gold-${letter})`}
              strokeWidth="6"
            />
            {/* Color-coded outer accent band */}
            <circle
              cx="70"
              cy="70"
              r="55"
              fill="none"
              stroke={isCorrect ? '#34D399' : isWrong ? '#F43F5E' : s.outerStroke}
              strokeWidth="5"
              opacity="0.92"
            />
            {/* Carved sandstone ring */}
            <circle
              cx="70"
              cy="70"
              r="45"
              fill={`url(#shield-stone-${letter})`}
              stroke="#6B4F2B"
              strokeWidth="2"
            />
            {/* Decorative carved bronze studs around outer rim */}
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const cx = 70 + Math.cos(rad) * 59;
              const cy = 70 + Math.sin(rad) * 59;
              return (
                <circle key={deg} cx={cx} cy={cy} r="2.2" fill="#FEF3C7" stroke="#78350F" strokeWidth="0.6" />
              );
            })}
            {/* Inner colored scoring ring */}
            <circle
              cx="70"
              cy="70"
              r="34"
              fill={isCorrect ? '#065F46' : isWrong ? '#881337' : s.midRing}
              stroke="#FFF3C7"
              strokeWidth="2"
            />
            {/* Inner ivory separator ring */}
            <circle
              cx="70"
              cy="70"
              r="25"
              fill="#FEF3C7"
              stroke="#78350F"
              strokeWidth="1.2"
            />
            {/* Exact ~36% radius Bullseye golden core */}
            <circle
              cx="70"
              cy="70"
              r="18"
              fill={`url(#bullseye-core-${letter})`}
              stroke="#B45309"
              strokeWidth="1.8"
            />
            <circle cx="70" cy="70" r="6" fill="#78350F" opacity="0.28" />

            {/* Subtle top bevel highlight */}
            <path
              d="M28 48 A48 48 0 0 1 112 48"
              fill="none"
              stroke="#FFFFFF"
              strokeOpacity="0.28"
              strokeWidth="3"
              strokeLinecap="round"
            />
          </svg>

          {/* Golden spark bursts when bullseye or correct */}
          {revealState === 'bullseye' && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center" aria-hidden="true">
              {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
                <span
                  key={deg}
                  className="absolute w-1.5 h-5 rounded-full bg-gradient-to-t from-amber-500 to-yellow-100 animate-ping"
                  style={{
                    transform: `rotate(${deg}deg) translateY(-42px)`,
                    animationDuration: '0.65s',
                  }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Wooden & bronze tripod easel legs directly beneath shield */}
        <svg
          viewBox="0 0 110 34"
          className="w-[74px] h-[22px] sm:w-[92px] sm:h-[26px] -mt-2 pointer-events-none"
          aria-hidden="true"
        >
          <path d="M55 0 L18 32" stroke="#4B2E19" strokeWidth="6" strokeLinecap="round" />
          <path d="M55 0 L92 32" stroke="#3D2412" strokeWidth="6" strokeLinecap="round" />
          <path d="M55 0 L55 30" stroke="#2D190C" strokeWidth="5" strokeLinecap="round" />
          <path d="M55 2 L19 31" stroke="#925A2C" strokeWidth="2" strokeLinecap="round" />
          <path d="M55 2 L91 31" stroke="#7A4922" strokeWidth="2" strokeLinecap="round" />
          <rect x="44" y="2" width="22" height="5" rx="2" fill="#D4A34A" stroke="#6B4A12" strokeWidth="1" />
        </svg>
      </div>

      {/* High-contrast crisp answer plaque attached directly below tripod stand */}
      <div
        className={`-mt-1 w-[138px] sm:w-[168px] lg:w-[196px] rounded-lg border px-2 py-1.5 sm:px-2.5 sm:py-2 text-center shadow-lg backdrop-blur-sm transition-colors ${
          isCorrect
            ? 'bg-emerald-950/95 border-emerald-400 text-emerald-50'
            : isWrong
              ? 'bg-rose-950/95 border-rose-400 text-rose-50'
              : aimLocked
                ? 'bg-[#12162A]/95 border-[#F5C451] text-white'
                : 'bg-[#121422]/90 border-[#B89246]/75 text-slate-50'
        }`}
      >
        <p className="text-[10.5px] sm:text-[11.5px] lg:text-xs font-semibold leading-snug line-clamp-3">
          {optionText}
        </p>
      </div>
    </div>
  );
};

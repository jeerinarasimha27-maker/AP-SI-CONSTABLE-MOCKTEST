import React from 'react';
import { getWeaponGlowPalette } from '../lib/archeryQuestions';
import type { AstraWeaponId } from '../types/astra';

interface ArcheryBowRigProps {
  weaponId: AstraWeaponId;
  drawPower: number; // 0 to 1
  aimXNorm: number; // -1 to 1 (left to right)
  aimYNorm: number; // -1 to 1 (up to down)
  isDrawing: boolean;
  isArrowLoaded: boolean;
  stringSnapPhase: number; // 0 = rest, >0 = vibrating snap offset in px
}

export const ArcheryBowRig: React.FC<ArcheryBowRigProps> = ({
  weaponId,
  drawPower,
  aimXNorm,
  aimYNorm,
  isDrawing,
  isArrowLoaded,
  stringSnapPhase,
}) => {
  const glow = getWeaponGlowPalette(weaponId);

  // Perspective cant & tracking based on aim vector (direct straight-shot feel)
  const translateX = aimXNorm * 42;
  const translateY = aimYNorm * 14 + drawPower * 6;
  const rotateDeg = aimXNorm * 9;

  // Bowstring flex under draw tension
  const flexPx = drawPower * 18;
  const leftTipX = 68 + flexPx * 0.45;
  const rightTipX = 432 - flexPx * 0.45;
  const tipY = 128 + flexPx * 0.7;

  // Arrow nock pull-back point & string vibration snap
  const nockX = 250 - aimXNorm * 14 + stringSnapPhase * 0.2;
  const nockY = 148 + drawPower * 48 + stringSnapPhase;

  // Slight tilt so arrow visibly aims straight toward crosshair
  const arrowTipX = 250 + aimXNorm * 44;
  const arrowTipY = 26 + aimYNorm * 14 + drawPower * 16;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-20 flex flex-col items-center justify-end overflow-hidden">
      {/* Compact Draw Tension % bar while holding */}
      <div
        className={`mb-1 flex items-center gap-2 rounded-full bg-[#111526]/85 border border-[#C99B3F]/60 px-3 py-1 backdrop-blur-sm transition-opacity duration-150 ${
          isDrawing ? 'opacity-100' : 'opacity-0'
        }`}
        aria-hidden="true"
      >
        <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200">
          Draw
        </span>
        <div className="w-24 sm:w-28 h-2 rounded-full bg-white/15 overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-75"
            style={{
              width: `${Math.round(drawPower * 100)}%`,
              background: `linear-gradient(90deg, ${glow.stringGlow}, #FDE047)`,
            }}
          />
        </div>
        <span className="text-[11px] font-mono tabular-nums font-bold text-white w-8 text-right">
          {Math.round(drawPower * 100)}%
        </span>
      </div>

      {/* Wide canted foreground recurve bow + radiant bowstring + arrow + hands SVG */}
      <div
        className="w-[460px] sm:w-[580px] lg:w-[680px] max-w-[118vw] h-[168px] sm:h-[205px] lg:h-[228px] transition-transform duration-75 ease-out"
        style={{
          transform: `translate3d(${translateX}px, ${translateY}px, 0) rotate(${rotateDeg}deg) scale(${1 + drawPower * 0.04})`,
          transformOrigin: '50% 90%',
          filter: `drop-shadow(0 0 ${14 + drawPower * 16}px ${glow.bowAura})`,
        }}
      >
        <svg viewBox="0 0 500 220" className="w-full h-full overflow-visible" aria-hidden="true">
          <defs>
            <linearGradient id="bowWood" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#3E210F" />
              <stop offset="25%" stopColor="#7C441E" />
              <stop offset="50%" stopColor="#A6602A" />
              <stop offset="75%" stopColor="#6E3B19" />
              <stop offset="100%" stopColor="#341B0B" />
            </linearGradient>
            <linearGradient id="bowGold" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="45%" stopColor="#D9A438" />
              <stop offset="100%" stopColor="#784C0E" />
            </linearGradient>
            <linearGradient id="skinHand" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#E6B389" />
              <stop offset="55%" stopColor="#C4895D" />
              <stop offset="100%" stopColor="#8C5937" />
            </linearGradient>
            <linearGradient id="leatherTab" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#713F12" />
              <stop offset="100%" stopColor="#3B1D08" />
            </linearGradient>
            <filter id="stringEnergyGlow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Radiant Energy Bowstring (glowing aura + white-hot core) */}
          <g filter="url(#stringEnergyGlow)">
            <polyline
              points={`${leftTipX},${tipY} ${nockX},${nockY} ${rightTipX},${tipY}`}
              fill="none"
              stroke={glow.stringGlow}
              strokeWidth={4 + drawPower * 2}
              strokeLinejoin="round"
              strokeLinecap="round"
              opacity={0.78 + drawPower * 0.22}
            />
            <polyline
              points={`${leftTipX},${tipY} ${nockX},${nockY} ${rightTipX},${tipY}`}
              fill="none"
              stroke={glow.stringCore}
              strokeWidth="1.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          </g>

          {/* Recurve Bow Limbs — sculpted hardwood with gold filigree bands */}
          <path
            d={`M ${leftTipX} ${tipY} C ${leftTipX + 26} ${tipY - 34}, 152 84, 212 90 L 288 90 C 348 84, ${rightTipX - 26} ${tipY - 34}, ${rightTipX} ${tipY}`}
            fill="none"
            stroke="url(#bowWood)"
            strokeWidth="16"
            strokeLinecap="round"
          />
          {/* Specular carved ridge along top edge of bow limbs */}
          <path
            d={`M ${leftTipX + 4} ${tipY - 3} C ${leftTipX + 28} ${tipY - 35}, 152 82, 212 87 L 288 87 C 348 82, ${rightTipX - 28} ${tipY - 35}, ${rightTipX - 4} ${tipY - 3}`}
            fill="none"
            stroke="#FDE68A"
            strokeOpacity="0.45"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          {/* Golden filigree inlays & ornate limb collars */}
          <path
            d="M 146 95 L 158 92 M 166 91 L 176 89 M 342 92 L 354 95 M 324 89 L 334 91"
            stroke="url(#bowGold)"
            strokeWidth="5"
            strokeLinecap="round"
          />
          {/* Bronze tip caps */}
          <circle cx={leftTipX} cy={tipY} r="7" fill="url(#bowGold)" stroke="#5C3A0B" strokeWidth="1.2" />
          <circle cx={rightTipX} cy={tipY} r="7" fill="url(#bowGold)" stroke="#5C3A0B" strokeWidth="1.2" />

          {/* Ornate central riser grip */}
          <rect x="210" y="80" width="80" height="22" rx="9" fill="#3B1D0A" stroke="url(#bowGold)" strokeWidth="2.8" />
          <path d="M222 81 L222 101 M236 81 L236 101 M264 81 L264 101 M278 81 L278 101" stroke="#B88228" strokeWidth="1.4" opacity="0.8" />
          <circle cx="250" cy="91" r="5" fill={glow.stringGlow} opacity="0.9" />

          {/* Luminous Feathered Arrow loaded on string */}
          {isArrowLoaded && (
            <g filter="url(#stringEnergyGlow)">
              {/* Shaft pointing toward crosshair */}
              <line
                x1={nockX}
                y1={nockY}
                x2={arrowTipX}
                y2={arrowTipY}
                stroke="#3A2312"
                strokeWidth="4.6"
                strokeLinecap="round"
              />
              <line
                x1={nockX}
                y1={nockY}
                x2={arrowTipX}
                y2={arrowTipY}
                stroke={glow.arrowGlow}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {/* Fletching feathers near nock */}
              <path
                d={`M ${nockX - 10} ${nockY - 4} L ${nockX} ${nockY - 18} L ${nockX + 10} ${nockY - 4} Z`}
                fill={glow.fletchColor}
                opacity="0.92"
              />
              {/* Razor glowing arrowhead */}
              <polygon
                points={`${arrowTipX},${arrowTipY - 12} ${arrowTipX - 6},${arrowTipY + 4} ${arrowTipX},${arrowTipY + 1} ${arrowTipX + 6},${arrowTipY + 4}`}
                fill={glow.stringCore}
                stroke={glow.stringGlow}
                strokeWidth="1.4"
              />
            </g>
          )}

          {/* Left gripping hand wrapped around central riser */}
          <g transform="translate(226, 86)">
            <ellipse cx="22" cy="18" rx="22" ry="15" fill="url(#skinHand)" stroke="#5E391F" strokeWidth="1.2" />
            <path d="M8 10 C8 2, 16 0, 20 8" fill="#D59A6E" stroke="#5E391F" strokeWidth="1" />
            <path d="M18 9 C18 1, 26 -1, 30 8" fill="#D59A6E" stroke="#5E391F" strokeWidth="1" />
            <path d="M28 10 C28 2, 36 1, 39 9" fill="#C98D61" stroke="#5E391F" strokeWidth="1" />
            {/* Wrist bracer */}
            <path d="M4 28 L42 28 L46 68 L0 68 Z" fill="#2A180D" stroke="url(#bowGold)" strokeWidth="2" />
            <path d="M10 38 L36 38 M8 50 L38 50" stroke="#C99B3F" strokeWidth="1.5" opacity="0.8" />
          </g>

          {/* Right drawing hand with leather shooting tab pulling arrow nock */}
          <g
            transform={`translate(${nockX - 18}, ${nockY - 6})`}
            className="transition-transform duration-75"
          >
            {/* Leather shooting tab */}
            <path d="M8 0 L30 0 L28 18 L10 18 Z" fill="url(#leatherTab)" stroke="#C99B3F" strokeWidth="1.2" />
            {/* Knuckles & fingers gripping bowstring */}
            <ellipse cx="19" cy="20" rx="18" ry="14" fill="url(#skinHand)" stroke="#5E391F" strokeWidth="1.2" />
            <path d="M7 10 C7 3, 14 2, 17 10" fill="#DEA77C" stroke="#5E391F" strokeWidth="1" />
            <path d="M17 10 C17 3, 24 2, 27 10" fill="#D4986A" stroke="#5E391F" strokeWidth="1" />
            <path d="M26 11 C26 5, 32 4, 34 12" fill="#C48658" stroke="#5E391F" strokeWidth="1" />
            {/* Forearm descending bottom edge */}
            <path d="M4 30 L36 30 L42 96 L-2 96 Z" fill="#3B2415" stroke="url(#bowGold)" strokeWidth="1.8" />
          </g>
        </svg>
      </div>
    </div>
  );
};

import React, { useState } from 'react';
import type { AstraWeaponId } from '../types/astra';
import heroBannerImg from '../assets/images/astra_hero_banner_1798727625300.jpg';
import gandivaImg from '../assets/images/weapon_gandiva_1798727627347.jpg';
import vijayaBowImg from '../assets/images/weapon_vijaya_bow_final_1798729789446.jpg';
import agneyastraImg from '../assets/images/weapon_agneyastra_1798727628085.jpg';
import varunastraImg from '../assets/images/weapon_varunastra_1798727627200.jpg';
import brahmastraImg from '../assets/images/weapon_brahmastra_1798727628019.jpg';
import pashupatastraImg from '../assets/images/weapon_pashupatastra_1798727630122.jpg';
import kodandaImg from '../assets/images/weapon_kodanda_1798791759378.jpg';
import pinakaImg from '../assets/images/weapon_pinaka_1798791750314.jpg';

export const ASTRA_HERO_BANNER_SRC = heroBannerImg;

const GENERATED_WEAPON_IMAGES: Partial<Record<AstraWeaponId, string>> = {
  gandiva: gandivaImg,
  'vijaya-bow': vijayaBowImg,
  agneyastra: agneyastraImg,
  varunastra: varunastraImg,
  brahmastra: brahmastraImg,
  pashupatastra: pashupatastraImg,
  kodanda: kodandaImg,
  pinaka: pinakaImg,
};

interface AstraWeaponEmblemProps {
  weaponId: AstraWeaponId;
  alt: string;
  locked?: boolean;
  className?: string;
}

const WeaponFallbackSvg: React.FC<{ weaponId: AstraWeaponId; className?: string }> = ({
  weaponId,
  className = 'w-full h-full',
}) => {
  switch (weaponId) {
    case 'training-bow':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="tbGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="52" fill="url(#tbGlow)" />
          <path d="M40 22 C82 32, 82 88, 40 98" stroke="#F5C451" strokeWidth="6" strokeLinecap="round" />
          <line x1="40" y1="22" x2="40" y2="98" stroke="#38BDF8" strokeWidth="2.2" />
          <line x1="22" y1="60" x2="94" y2="60" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" />
          <polygon points="99,60 87,53 87,67" fill="#38BDF8" />
          <path d="M24 54 L18 60 L24 66" stroke="#F5C451" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    case 'warriors-quiver':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="wqGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#60A5FA" stopOpacity="0.32" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="52" fill="url(#wqGlow)" />
          <line x1="56" y1="22" x2="48" y2="56" stroke="#38BDF8" strokeWidth="3" />
          <line x1="66" y1="18" x2="58" y2="56" stroke="#F5C451" strokeWidth="3" />
          <line x1="76" y1="24" x2="66" y2="56" stroke="#C084FC" strokeWidth="3" />
          <polygon points="56,16 51,25 61,25" fill="#38BDF8" />
          <polygon points="66,12 61,21 71,21" fill="#F5C451" />
          <polygon points="76,18 71,27 81,27" fill="#C084FC" />
          <path d="M40 48 L78 52 L66 102 C64 108, 48 108, 45 101 Z" fill="#1E2952" stroke="#F5C451" strokeWidth="3" />
          <path d="M44 64 L74 68" stroke="#F5C451" strokeWidth="2.5" />
          <path d="M46 80 L70 84" stroke="#38BDF8" strokeWidth="2" />
        </svg>
      );
    case 'vijaya-bow':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="vbGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.45" />
              <stop offset="55%" stopColor="#F5C451" stopOpacity="0.18" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="vbLimb" x1="20" y1="20" x2="96" y2="100" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FDE68A" />
              <stop offset="50%" stopColor="#F5C451" />
              <stop offset="100%" stopColor="#92400E" />
            </linearGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="54" fill="url(#vbGlow)" />
          <circle cx="60" cy="60" r="28" stroke="#F5C451" strokeOpacity="0.35" strokeWidth="1.4" />
          <line x1="24" y1="90" x2="92" y2="22" stroke="#C084FC" strokeWidth="2.4" strokeLinecap="round" />
          <line x1="24" y1="90" x2="92" y2="22" stroke="#FDE68A" strokeWidth="1" strokeLinecap="round" />
          <path
            d="M24 90 C54 96, 62 72, 69 65 C76 58, 98 52, 92 22"
            stroke="url(#vbLimb)"
            strokeWidth="6.5"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d="M24 90 C20 96, 17 97, 15 95 M92 22 C96 16, 101 16, 103 19"
            stroke="#FDE68A"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="69" cy="65" r="4" fill="#FDE68A" stroke="#7C3AED" strokeWidth="1.5" />
        </svg>
      );
    case 'divine-arrow':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="daGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="52" fill="url(#daGlow)" />
          <line x1="26" y1="94" x2="88" y2="32" stroke="#F5C451" strokeWidth="4" strokeLinecap="round" />
          <line x1="26" y1="94" x2="88" y2="32" stroke="#38BDF8" strokeWidth="1.6" strokeLinecap="round" />
          <polygon points="99,21 77,26 94,43" fill="#38BDF8" stroke="#FDE68A" strokeWidth="1.5" />
          <path d="M22 98 L20 82 L32 94 Z" fill="#A78BFA" />
          <path d="M22 98 L38 100 L26 88 Z" fill="#38BDF8" />
          <circle cx="60" cy="60" r="24" stroke="#38BDF8" strokeOpacity="0.3" strokeWidth="1.5" />
        </svg>
      );
    case 'vayavyastra':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="vyGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#C084FC" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="54" fill="url(#vyGlow)" />
          <path d="M18 46 C44 26, 76 26, 98 46" stroke="#38BDF8" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.7" />
          <path d="M20 74 C44 94, 76 94, 98 74" stroke="#C084FC" strokeWidth="2.5" strokeLinecap="round" strokeOpacity="0.75" />
          <path d="M30 60 C48 44, 72 76, 90 60" stroke="#F5C451" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
          <line x1="20" y1="60" x2="90" y2="60" stroke="#E0E7FF" strokeWidth="3.5" strokeLinecap="round" />
          <polygon points="104,60 84,48 89,60 84,72" fill="#38BDF8" stroke="#F5C451" strokeWidth="1.5" />
          <path d="M24 60 L14 48 L34 56 Z" fill="#C084FC" />
          <path d="M24 60 L14 72 L34 64 Z" fill="#38BDF8" />
        </svg>
      );
    case 'kodanda':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="kdGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#34D399" stopOpacity="0.4" />
              <stop offset="55%" stopColor="#F5C451" stopOpacity="0.2" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="54" fill="url(#kdGlow)" />
          <circle cx="60" cy="60" r="30" stroke="#F5C451" strokeOpacity="0.45" strokeWidth="1.5" />
          <line x1="28" y1="92" x2="92" y2="28" stroke="#FDE68A" strokeWidth="2.4" />
          <path d="M28 92 C58 88, 60 66, 68 58 C76 50, 96 48, 92 28" stroke="#34D399" strokeWidth="5.5" strokeLinecap="round" fill="none" />
          <path d="M28 92 C58 88, 60 66, 68 58 C76 50, 96 48, 92 28" stroke="#FDE68A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );
    case 'pinaka':
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <defs>
            <radialGradient id="pkGlow" cx="50%" cy="50%" r="55%">
              <stop offset="0%" stopColor="#38BDF8" stopOpacity="0.48" />
              <stop offset="55%" stopColor="#A855F7" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0B1026" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="54" fill="url(#pkGlow)" />
          <line x1="24" y1="92" x2="94" y2="24" stroke="#38BDF8" strokeWidth="2.5" />
          <path d="M24 92 C54 96, 62 70, 68 62 C76 54, 98 48, 94 24" stroke="#F5C451" strokeWidth="6" strokeLinecap="round" fill="none" />
          <path d="M88 18 L94 24 L100 18 M94 14 L94 24" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M18 98 L24 92 L18 86 M14 92 L24 92" stroke="#E0F2FE" strokeWidth="2.2" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 120 120" fill="none" className={className} aria-hidden="true">
          <rect width="120" height="120" fill="#0B1026" />
          <circle cx="60" cy="60" r="36" stroke="#F5C451" strokeOpacity="0.5" strokeWidth="2" />
          <polygon points="60,18 68,52 102,60 68,68 60,102 52,68 18,60 52,52" fill="#F5C451" fillOpacity="0.85" />
          <circle cx="60" cy="60" r="10" fill="#38BDF8" />
        </svg>
      );
  }
};

export const AstraWeaponEmblem: React.FC<AstraWeaponEmblemProps> = ({
  weaponId,
  alt,
  locked = false,
  className = 'w-full h-full object-cover',
}) => {
  const [imgError, setImgError] = useState(false);
  const src = GENERATED_WEAPON_IMAGES[weaponId];

  if (src && !imgError) {
    return (
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setImgError(true)}
        className={`${className} ${locked ? 'grayscale opacity-45 contrast-75' : ''}`}
      />
    );
  }

  return (
    <div className={`${className} ${locked ? 'grayscale opacity-45' : ''}`}>
      <WeaponFallbackSvg weaponId={weaponId} className="w-full h-full" />
    </div>
  );
};

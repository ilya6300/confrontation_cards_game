import React from 'react';
import { CardSide } from '../types/game';
import { CardStyleTier } from '../data/cosmetics';

interface CardVisualFxOverlayProps {
  side: CardSide;
  tier: CardStyleTier;
  muted?: boolean;
}

/**
 * High-contrast, silhouette-changing visual grade overlays for card Levels 2-4:
 * - Tier 1/2 (Ур. 2 · Титан): Bright brushed silver rim + 4 metallic corner armor brackets + bottom plaque "II".
 * - Tier 3 (Ур. 3 · Неон): Faction-colored neon double frame + outer aura + lit corner clamps + holographic sheen + plaque "III".
 * - Tier 4 (Ур. 4 · Элита): Forged multi-layer gold frame + outer golden aura + ornate corners + top elite crown crest + gold sheen + plaque "★ IV".
 */
export const CardVisualFxOverlay: React.FC<CardVisualFxOverlayProps> = ({
  side,
  tier,
  muted = false,
}) => {
  if (muted || tier <= 0) return null;

  const isDark = side === 'dark_side';
  const isCyber = side === 'cyber_aliens';

  // Faction neon palette for Tier 3
  const neonPrimary = isDark
    ? '#fb7185'
    : isCyber
    ? '#34d399'
    : '#38bdf8';
  const neonLight = isDark
    ? '#fecdd3'
    : isCyber
    ? '#a7f3d0'
    : '#bae6fd';
  const neonGlow = isDark
    ? 'rgba(244, 63, 94, 0.58)'
    : isCyber
    ? 'rgba(52, 211, 153, 0.56)'
    : 'rgba(56, 189, 248, 0.58)';
  const neonBg = isDark ? '#2a0912' : isCyber ? '#06261b' : '#082032';

  // Tier 1 & 2 -> Level 2 (Silver / Titanium Armor Rim)
  if (tier <= 2) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[7.5%/5.3%] z-[12]"
      >
        {/* Outer bright silver rim + crisp inner contrast hairline */}
        <div
          className="absolute inset-0 rounded-[7.5%/5.3%]"
          style={{
            border: '2.5px solid #dce8f3',
            boxShadow:
              '0 0 10px rgba(203, 224, 240, 0.42), inset 0 0 0 1px rgba(15, 23, 34, 0.85), inset 0 0 10px rgba(226, 238, 248, 0.35)',
          }}
        />

        {/* 4 Metallic Corner Armor Brackets */}
        <CornerBracket pos="tl" color="#eef5fb" shadowColor="rgba(148,184,214,0.65)" />
        <CornerBracket pos="tr" color="#eef5fb" shadowColor="rgba(148,184,214,0.65)" />
        <CornerBracket pos="bl" color="#eef5fb" shadowColor="rgba(148,184,214,0.65)" />
        <CornerBracket pos="br" color="#eef5fb" shadowColor="rgba(148,184,214,0.65)" />

        {/* Bottom-Center Titanium Grade Plaque */}
        <div
          className="absolute bottom-[0.4%] left-1/2 -translate-x-1/2 flex items-center justify-center rounded-[3px] px-[4.5%] py-[0.8%] font-led font-extrabold tracking-[0.08em] leading-none"
          style={{
            fontSize: '4.6cqw',
            color: '#f1f7fc',
            background: 'linear-gradient(180deg, #334354 0%, #151e28 100%)',
            border: '1.5px solid #dce8f3',
            boxShadow: '0 2px 6px rgba(0,0,0,0.92), 0 0 6px rgba(203,224,240,0.45)',
          }}
        >
          ◆ II
        </div>
      </div>
    );
  }

  // Tier 3 -> Level 3 (Faction Plasma / Neon Double Frame + Aura)
  if (tier === 3) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-[7.5%/5.3%] z-[12]"
      >
        {/* Outer strong neon aura + double beveled energy border */}
        <div
          className="absolute inset-0 rounded-[7.5%/5.3%]"
          style={{
            border: `2.5px solid ${neonPrimary}`,
            boxShadow: `0 0 15px ${neonGlow}, 0 0 4px ${neonLight}, inset 0 0 0 1.5px rgba(8,12,18,0.9), inset 0 0 16px ${neonGlow}`,
          }}
        />

        {/* Subtle periodic holographic sheen clipped strictly to card shape */}
        <div className="absolute inset-[2px] rounded-[7.5%/5.3%] overflow-hidden">
          <div
            className="animate-card-grade-sheen absolute inset-y-0 w-[44%]"
            style={{
              background: `linear-gradient(90deg, transparent 0%, ${neonLight}36 50%, transparent 100%)`,
            }}
          />
        </div>

        {/* 4 Lit Energy Corner Clamps */}
        <CornerBracket pos="tl" color={neonLight} coreColor={neonPrimary} shadowColor={neonGlow} heavy />
        <CornerBracket pos="tr" color={neonLight} coreColor={neonPrimary} shadowColor={neonGlow} heavy />
        <CornerBracket pos="bl" color={neonLight} coreColor={neonPrimary} shadowColor={neonGlow} heavy />
        <CornerBracket pos="br" color={neonLight} coreColor={neonPrimary} shadowColor={neonGlow} heavy />

        {/* Bottom-Center Neon Grade Plaque */}
        <div
          className="absolute bottom-[0.3%] left-1/2 -translate-x-1/2 flex items-center justify-center rounded-[3px] px-[5%] py-[0.9%] font-led font-extrabold tracking-[0.06em] leading-none"
          style={{
            fontSize: '4.8cqw',
            color: neonLight,
            background: `linear-gradient(180deg, ${neonBg} 0%, #070b10 100%)`,
            border: `1.5px solid ${neonPrimary}`,
            boxShadow: `0 2px 8px rgba(0,0,0,0.95), 0 0 10px ${neonGlow}`,
          }}
        >
          ◆◆ III
        </div>
      </div>
    );
  }

  // Tier 4 -> Level 4 (Forged Gold Elite Frame + Top Crown + Golden Aura)
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 rounded-[7.5%/5.3%] z-[12]"
    >
      {/* Forged Multi-Layer Gold Rim + Outer Golden Aura */}
      <div
        className="absolute inset-0 rounded-[7.5%/5.3%]"
        style={{
          border: '3px solid #fbbf24',
          boxShadow:
            '0 0 18px rgba(245, 158, 11, 0.65), 0 0 5px rgba(254, 240, 138, 0.85), inset 0 0 0 1.5px rgba(32, 18, 4, 0.92), inset 0 0 20px rgba(245, 158, 11, 0.42)',
        }}
      />

      {/* Inner gold hairline inside dark bevel */}
      <div
        className="absolute inset-[4px] rounded-[7%/5%]"
        style={{
          border: '1px solid rgba(253, 224, 71, 0.55)',
        }}
      />

      {/* Periodic Diagonal Golden Foil Sheen */}
      <div className="absolute inset-[2px] rounded-[7.5%/5.3%] overflow-hidden">
        <div
          className="animate-card-grade-sheen absolute inset-y-0 w-[48%]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, rgba(254, 240, 138, 0.34) 50%, transparent 100%)',
          }}
        />
      </div>

      {/* Ornate Gold Corner Plates */}
      <CornerBracket pos="tl" color="#fef08a" coreColor="#f59e0b" shadowColor="rgba(245,158,11,0.85)" heavy />
      <CornerBracket pos="tr" color="#fef08a" coreColor="#f59e0b" shadowColor="rgba(245,158,11,0.85)" heavy />
      <CornerBracket pos="bl" color="#fef08a" coreColor="#f59e0b" shadowColor="rgba(245,158,11,0.85)" heavy />
      <CornerBracket pos="br" color="#fef08a" coreColor="#f59e0b" shadowColor="rgba(245,158,11,0.85)" heavy />

      {/* Top-Center Forged Gold Elite Crown Crest */}
      <div
        className="absolute -top-[1.6%] left-1/2 -translate-x-1/2 flex items-center justify-center"
        style={{
          width: '24%',
          filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.95)) drop-shadow(0 0 7px rgba(251,191,36,0.8))',
        }}
      >
        <svg viewBox="0 0 80 22" className="w-full h-auto block" fill="none">
          <path
            d="M4 19L16 6L29 14L40 2L51 14L64 6L76 19H4Z"
            fill="url(#goldCrestGrad)"
            stroke="#fef08a"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <circle cx="40" cy="13" r="3" fill="#fffbeb" />
          <defs>
            <linearGradient id="goldCrestGrad" x1="40" y1="2" x2="40" y2="19" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#f59e0b" />
              <stop offset="100%" stopColor="#92400e" />
            </linearGradient>
          </defs>
        </svg>
      </div>

      {/* Bottom-Center Forged Gold Elite Plaque */}
      <div
        className="absolute bottom-[0.3%] left-1/2 -translate-x-1/2 flex items-center justify-center rounded-[3px] px-[5.5%] py-[0.9%] font-led font-extrabold tracking-[0.06em] leading-none"
        style={{
          fontSize: '5.1cqw',
          color: '#fef08a',
          background: 'linear-gradient(180deg, #5c3a0b 0%, #1c1003 100%)',
          border: '1.5px solid #fbbf24',
          boxShadow:
            '0 2px 8px rgba(0,0,0,0.95), 0 0 12px rgba(245, 158, 11, 0.78)',
        }}
      >
        ★ IV
      </div>
    </div>
  );
};

interface CornerBracketProps {
  pos: 'tl' | 'tr' | 'bl' | 'br';
  color: string;
  coreColor?: string;
  shadowColor: string;
  heavy?: boolean;
}

const CornerBracket: React.FC<CornerBracketProps> = ({
  pos,
  color,
  coreColor,
  shadowColor,
  heavy = false,
}) => {
  const posClass =
    pos === 'tl'
      ? 'top-[-1px] left-[-1px]'
      : pos === 'tr'
      ? 'top-[-1px] right-[-1px] scale-x-[-1]'
      : pos === 'bl'
      ? 'bottom-[-1px] left-[-1px] scale-y-[-1]'
      : 'bottom-[-1px] right-[-1px] scale-x-[-1] scale-y-[-1]';

  return (
    <svg
      viewBox="0 0 28 28"
      className={`absolute ${posClass} pointer-events-none`}
      style={{
        width: heavy ? '15.5%' : '13.5%',
        height: 'auto',
        filter: `drop-shadow(0 0 4px ${shadowColor})`,
      }}
      fill="none"
    >
      <path
        d={
          heavy
            ? 'M2 24V7.5C2 4.46 4.46 2 7.5 2H24L20 7.5H9.5C8.4 7.5 7.5 8.4 7.5 9.5V20L2 24Z'
            : 'M2 21V7C2 4.24 4.24 2 7 2H21L18 6.5H8.5C7.4 6.5 6.5 7.4 6.5 8.5V18L2 21Z'
        }
        fill={coreColor ?? color}
        stroke={color}
        strokeWidth="1.5"
        strokeLinejoin="round"
      />
    </svg>
  );
};

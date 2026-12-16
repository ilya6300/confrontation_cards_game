import React from 'react';

export type ComicVfxPreset =
  | 'artillery_target'
  | 'artillery_salvo'
  | 'artillery_citadel_strike'
  | 'portal_breach'
  | 'demon_invasion'
  | 'victory_triumph'
  | 'global_blackout'
  | 'reserve_march'
  | 'survivors_shadow'
  | 'reinforcement_drop'
  | 'enemy_ambush'
  | 'tactical_briefing';

export type ComicSfxTone =
  | 'fire'
  | 'electric'
  | 'arcane'
  | 'impact'
  | 'alert'
  | 'emerald';

interface ComicVfxLayerProps {
  preset?: ComicVfxPreset;
  sfxText?: string;
  sfxTone?: ComicSfxTone;
  sfxPosition?: 'top-left' | 'top-right' | 'bottom-right';
}

const SFX_COLOR_CLASSES: Record<ComicSfxTone, string> = {
  fire: 'text-[#ffbe3b]',
  electric: 'text-[#67e8f9]',
  arcane: 'text-[#e879f9]',
  impact: 'text-[#ff5946]',
  alert: 'text-[#ff453a]',
  emerald: 'text-[#4ade80]',
};

export const ComicVfxLayer: React.FC<ComicVfxLayerProps> = ({
  preset,
  sfxText,
  sfxTone = 'fire',
  sfxPosition = 'top-right',
}) => {
  const sfxPosClass =
    sfxPosition === 'top-left'
      ? 'top-2.5 left-3 -rotate-6'
      : sfxPosition === 'bottom-right'
      ? 'bottom-3 right-3 -rotate-3'
      : 'top-2.5 right-3 rotate-6';

  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden z-10">
      {/* Subtle comic halftone dot-matrix paper texture */}
      <div className="absolute inset-0 comic-halftone-dark opacity-45 mix-blend-overlay" />

      {/* 1. Artillery Laser Targeting (Artillerist calling coordinates) */}
      {preset === 'artillery_target' && (
        <>
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            {/* Tactical targeting crosshair */}
            <g stroke="#ef4444" strokeWidth="1.6" fill="none" opacity="0.88">
              <circle cx="235" cy="118" r="34" strokeDasharray="8 5" />
              <circle cx="235" cy="118" r="14" />
              <line x1="185" y1="118" x2="285" y2="118" />
              <line x1="235" y1="68" x2="235" y2="168" />
            </g>
            {/* Laser beam trajectory */}
            <line
              x1="60"
              y1="230"
              x2="235"
              y2="118"
              stroke="#ff3b30"
              strokeWidth="2.5"
              strokeDasharray="6 4"
              opacity="0.85"
            />
          </svg>
          <div className="absolute left-[58.75%] top-[45.4%] -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 border-[#ff4d42] animate-comic-ring" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_59%_45%,rgba(239,68,68,0.22)_0%,transparent_55%)]" />
        </>
      )}

      {/* 2. Artillery Salvo in Sky (Arcing glowing shells & speed lines) */}
      {preset === 'artillery_salvo' && (
        <>
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(249,115,22,0.2)_0%,rgba(12,14,18,0.1)_55%,rgba(239,68,68,0.22)_100%)]" />
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            {/* Diagonal comic speed lines */}
            <g stroke="#fed7aa" strokeOpacity="0.28" strokeWidth="1.4">
              <line x1="-20" y1="10" x2="210" y2="230" />
              <line x1="40" y1="-20" x2="310" y2="240" />
              <line x1="110" y1="-20" x2="390" y2="250" />
              <line x1="180" y1="-10" x2="430" y2="210" />
            </g>
          </svg>
          {/* Flying shells */}
          {[
            { left: '22%', top: '28%', delay: '0s' },
            { left: '46%', top: '22%', delay: '0.28s' },
            { left: '68%', top: '34%', delay: '0.52s' },
            { left: '35%', top: '48%', delay: '0.75s' },
          ].map((shell, idx) => (
            <div
              key={idx}
              style={{ left: shell.left, top: shell.top, animationDelay: shell.delay }}
              className="absolute animate-comic-shell"
            >
              <div className="w-16 h-2 rounded-full rotate-[42deg] bg-gradient-to-r from-transparent via-[#fb923c] to-[#fef08a] shadow-[0_0_16px_rgba(251,146,60,0.95)]" />
            </div>
          ))}
        </>
      )}

      {/* 3. Artillery Impact on Citadel (Explosions, shockwaves, flying embers, flash) */}
      {preset === 'artillery_citadel_strike' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_55%,rgba(251,146,60,0.34)_0%,rgba(220,38,38,0.18)_48%,transparent_80%)]" />
          <div className="absolute inset-0 bg-[#fff3d6] animate-comic-flash" />
          {/* Multiple blast shockwaves */}
          {[
            { x: '28%', y: '44%', delay: '0s', size: 'w-20 h-20' },
            { x: '54%', y: '38%', delay: '0.35s', size: 'w-28 h-28' },
            { x: '72%', y: '52%', delay: '0.7s', size: 'w-24 h-24' },
          ].map((blast, idx) => (
            <div
              key={idx}
              style={{ left: blast.x, top: blast.y, animationDelay: blast.delay }}
              className={`absolute -translate-x-1/2 -translate-y-1/2 ${blast.size} rounded-full border-[3px] border-[#fde047] shadow-[0_0_24px_rgba(249,115,22,0.95)] animate-comic-ring`}
            />
          ))}
          {/* Comic star-burst explosion SVG */}
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <polygon
              points="215,65 232,102 272,88 248,120 288,136 244,148 262,186 222,162 198,198 192,156 150,170 176,136 140,112 184,108 178,68 206,96"
              fill="#fb923c"
              fillOpacity="0.28"
              stroke="#fef08a"
              strokeWidth="2"
            />
            {/* Rising fiery embers */}
            <g fill="#fde047" opacity="0.85">
              <circle cx="92" cy="180" r="2.5" />
              <circle cx="145" cy="120" r="3" />
              <circle cx="285" cy="95" r="2.5" />
              <circle cx="328" cy="155" r="3" />
              <circle cx="230" cy="70" r="2" />
            </g>
          </svg>
        </>
      )}

      {/* 4. Global Blackout / Anomalous Lightning */}
      {preset === 'global_blackout' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_20%,rgba(56,189,248,0.22)_0%,transparent_68%)]" />
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full animate-comic-lightning"
          >
            <polyline
              points="85,0 105,52 78,86 122,148 96,210"
              fill="none"
              stroke="#7dd3fc"
              strokeWidth="3"
              strokeLinejoin="round"
            />
            <polyline
              points="85,0 105,52 78,86 122,148 96,210"
              fill="none"
              stroke="#ffffff"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />
            <polyline
              points="302,0 278,48 310,92 268,156 292,225"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="2.8"
              strokeLinejoin="round"
            />
            <polyline
              points="210,12 195,58 225,84 198,136"
              fill="none"
              stroke="#e0f2fe"
              strokeWidth="2"
              strokeLinejoin="round"
            />
          </svg>
        </>
      )}

      {/* 5. Portal Breach / Abyssal Rift */}
      {preset === 'portal_breach' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(168,85,247,0.32)_0%,rgba(185,28,28,0.16)_52%,transparent_80%)]" />
          <div className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-36 h-36 rounded-full border-2 border-[#d946ef]/70 animate-comic-ring" />
          <div
            style={{ animationDelay: '0.6s' }}
            className="absolute left-1/2 top-[45%] -translate-x-1/2 -translate-y-1/2 w-24 h-24 rounded-full border-2 border-[#f43f5e]/75 animate-comic-ring"
          />
        </>
      )}

      {/* 6. Demon Invasion / Clash */}
      {preset === 'demon_invasion' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_45%,rgba(220,38,38,0.28)_0%,transparent_72%)]" />
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <g stroke="#fca5a5" strokeOpacity="0.22" strokeWidth="2">
              <line x1="0" y1="260" x2="170" y2="90" />
              <line x1="400" y1="260" x2="230" y2="90" />
              <line x1="20" y1="0" x2="155" y2="115" />
              <line x1="380" y1="0" x2="245" y2="115" />
            </g>
          </svg>
        </>
      )}

      {/* 7. Victory Triumph */}
      {preset === 'victory_triumph' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_20%,rgba(251,191,36,0.26)_0%,rgba(16,185,129,0.14)_48%,transparent_78%)]" />
          <div className="absolute left-1/2 top-[24%] -translate-x-1/2 -translate-y-1/2 w-40 h-40 rounded-full border-2 border-[#fde68a]/65 animate-comic-ring" />
        </>
      )}

      {/* 8. Reserve March / Kinetic Speed Lines */}
      {preset === 'reserve_march' && (
        <svg
          viewBox="0 0 400 260"
          preserveAspectRatio="none"
          className="absolute inset-0 w-full h-full"
        >
          <g stroke="#fca5a5" strokeOpacity="0.24" strokeWidth="1.5">
            <line x1="-10" y1="35" x2="110" y2="35" />
            <line x1="290" y1="55" x2="410" y2="55" />
            <line x1="-10" y1="195" x2="135" y2="195" />
            <line x1="265" y1="215" x2="410" y2="215" />
          </g>
        </svg>
      )}

      {/* 9. Survivors Shadow */}
      {preset === 'survivors_shadow' && (
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(190,24,93,0.18)_0%,rgba(5,7,10,0.45)_85%)]" />
      )}

      {/* 10. Reinforcement Drop (Heroic arrival) */}
      {preset === 'reinforcement_drop' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(52,211,153,0.24)_0%,transparent_72%)]" />
          <svg
            viewBox="0 0 400 260"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full"
          >
            <g stroke="#6ee7b7" strokeOpacity="0.34" strokeWidth="1.8">
              <line x1="200" y1="130" x2="10" y2="15" />
              <line x1="200" y1="130" x2="390" y2="15" />
              <line x1="200" y1="130" x2="10" y2="245" />
              <line x1="200" y1="130" x2="390" y2="245" />
              <line x1="200" y1="130" x2="200" y2="0" />
            </g>
          </svg>
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-[#34d399]/80 animate-comic-ring" />
        </>
      )}

      {/* 11. Enemy Ambush Alert */}
      {preset === 'enemy_ambush' && (
        <>
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(239,68,68,0.28)_0%,transparent_74%)]" />
          <div className="absolute inset-0 bg-[#ef4444]/35 animate-comic-flash" />
          <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-28 h-28 rounded-full border-2 border-[#f87171]/85 animate-comic-ring" />
        </>
      )}

      {/* Comic Onomatopoeia SFX Stamp */}
      {sfxText && (
        <div
          className={`absolute ${sfxPosClass} z-20 animate-comic-sfx select-none`}
        >
          <span
            className={`font-display italic font-black uppercase tracking-[0.06em] text-xl sm:text-3xl landscape-sm:text-lg ${SFX_COLOR_CLASSES[sfxTone]} comic-sfx-text`}
          >
            {sfxText}
          </span>
        </div>
      )}
    </div>
  );
};

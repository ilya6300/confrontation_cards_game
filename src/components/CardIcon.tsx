import React from 'react';

interface CardIconProps {
  name: string;
  className?: string;
  color?: string;
}

export const CardIcon: React.FC<CardIconProps> = ({ name, className = 'w-16 h-16', color = 'currentColor' }) => {
  switch (name) {
    case 'disaster':
    case 'natural_disaster':
      // Stylized tornado/vortex exactly like in the user's picture "Стихийное бедствие"
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M12 24 C 28 20, 72 20, 88 24 C 74 27, 26 27, 12 24 Z" />
          <path d="M18 33 C 32 30, 68 30, 82 33 C 70 36, 30 36, 18 33 Z" />
          <path d="M25 43 C 36 40, 64 40, 75 43 C 65 46, 35 46, 25 43 Z" />
          <path d="M31 53 C 40 51, 60 51, 69 53 C 62 56, 38 56, 31 53 Z" />
          <path d="M38 63 C 44 61, 56 61, 62 63 C 57 66, 43 66, 38 63 Z" />
          <path d="M44 73 C 48 72, 52 72, 56 73 C 53 76, 47 76, 44 73 Z" />
          <path d="M47 82 L 53 82 L 50 88 Z" />
        </svg>
      );

    case 'war_robots':
      // Bipedal combat mech walker matching the user's "Боевые роботы" image
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Main torso */}
          <polygon points="32,28 68,28 76,46 62,56 38,56 24,46" />
          {/* Cockpit visor */}
          <polygon points="40,36 60,36 56,44 44,44" fill="#ef4444" />
          {/* Left cannon arm */}
          <polygon points="18,40 26,42 22,62 14,60" />
          <rect x="12" y="60" width="8" height="14" rx="2" />
          {/* Right weapon arm */}
          <polygon points="82,40 74,42 78,62 86,60" />
          <rect x="80" y="60" width="8" height="14" rx="2" />
          {/* Left leg hydraulic */}
          <polygon points="34,56 42,56 32,74 22,70" />
          <polygon points="32,74 44,88 28,94 18,88" />
          {/* Right leg hydraulic */}
          <polygon points="66,56 58,56 68,74 78,70" />
          <polygon points="68,74 56,88 72,94 82,88" />
        </svg>
      );

    case 'army':
      // 3 rifle rounds / cartridges on military crest
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Left bullet */}
          <path d="M28 20 C 31 10, 35 10, 38 20 L 38 72 L 28 72 Z" />
          <rect x="27" y="74" width="12" height="4" rx="1" />
          {/* Center bullet */}
          <path d="M45 14 C 48 4, 52 4, 55 14 L 55 72 L 45 72 Z" />
          <rect x="44" y="74" width="12" height="4" rx="1" />
          {/* Right bullet */}
          <path d="M62 20 C 65 10, 69 10, 72 20 L 72 72 L 62 72 Z" />
          <rect x="61" y="74" width="12" height="4" rx="1" />
          {/* Chevron base */}
          <polygon points="20,84 50,94 80,84 80,88 50,98 20,88" />
        </svg>
      );

    case 'church':
    case 'battle_church':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Fortified Gothic Cathedral Cross */}
          <polygon points="50,12 36,36 44,36 44,48 24,48 24,56 44,56 44,90 56,90 56,56 76,56 76,48 56,48 56,36 64,36" />
          <circle cx="50" cy="52" r="16" fill="none" stroke={color} strokeWidth="4" />
        </svg>
      );

    case 'tank':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Heavy main battle tank */}
          <polygon points="15,48 50,38 75,48 85,60 10,60" />
          <rect x="45" y="30" width="48" height="6" rx="2" />
          {/* Treads */}
          <rect x="12" y="62" width="76" height="20" rx="8" />
          <circle cx="24" cy="72" r="6" fill="#1e293b" />
          <circle cx="40" cy="72" r="6" fill="#1e293b" />
          <circle cx="60" cy="72" r="6" fill="#1e293b" />
          <circle cx="76" cy="72" r="6" fill="#1e293b" />
        </svg>
      );

    case 'engineer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Massive tactical gear & wrench */}
          <path d="M50 20 L55 28 L65 26 L68 36 L78 38 L76 48 L84 54 L78 62 L82 72 L72 76 L70 86 L60 84 L54 92 L46 92 L40 84 L30 86 L28 76 L18 72 L22 62 L16 54 L24 48 L22 38 L32 36 L35 26 L45 28 Z" fill="none" stroke={color} strokeWidth="5" />
          <circle cx="50" cy="56" r="14" fill="none" stroke={color} strokeWidth="5" />
          <polygon points="35,15 45,25 65,15 55,5" fill="#f59e0b" />
        </svg>
      );

    case 'evacuation':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Evacuation shield & upward extraction arrow */}
          <path d="M50 12 C 75 12, 85 24, 85 52 C 85 76, 50 90, 50 90 C 50 90, 15 76, 15 52 C 15 24, 25 12, 50 12 Z" fill="none" stroke={color} strokeWidth="4" />
          <polygon points="50,24 68,46 56,46 56,72 44,72 44,46 32,46" fill="#0ea5e9" />
        </svg>
      );

    case 'medicine':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Medical Red Cross within shield */}
          <path d="M50 12 C 75 12, 85 24, 85 52 C 85 76, 50 90, 50 90 C 50 90, 15 76, 15 52 C 15 24, 25 12, 50 12 Z" fill="none" stroke={color} strokeWidth="4" />
          <rect x="44" y="30" width="12" height="40" rx="2" fill="#ef4444" />
          <rect x="30" y="44" width="40" height="12" rx="2" fill="#ef4444" />
        </svg>
      );

    case 'policeman':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* 7-point tactical star badge */}
          <polygon points="50,15 58,32 76,28 72,46 88,56 74,68 80,86 62,82 50,96 38,82 20,86 26,68 12,56 28,46 24,28 42,32" />
          <circle cx="50" cy="56" r="14" fill="#0f172a" />
        </svg>
      );

    case 'science':
    case 'progressive_science':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Atomic orbital rings */}
          <ellipse cx="50" cy="50" rx="42" ry="16" fill="none" stroke={color} strokeWidth="4" transform="rotate(0 50 50)" />
          <ellipse cx="50" cy="50" rx="42" ry="16" fill="none" stroke={color} strokeWidth="4" transform="rotate(60 50 50)" />
          <ellipse cx="50" cy="50" rx="42" ry="16" fill="none" stroke={color} strokeWidth="4" transform="rotate(120 50 50)" />
          <circle cx="50" cy="50" r="10" fill="#38bdf8" />
        </svg>
      );

    case 'priest':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Holy radiating halo & cross */}
          <line x1="50" y1="12" x2="50" y2="88" stroke={color} strokeWidth="8" strokeLinecap="round" />
          <line x1="22" y1="38" x2="78" y2="38" stroke={color} strokeWidth="8" strokeLinecap="round" />
          <circle cx="50" cy="38" r="28" fill="none" stroke="#f59e0b" strokeWidth="3" strokeDasharray="6,4" />
        </svg>
      );

    case 'sniper':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Sniper target reticle with bullet mark */}
          <circle cx="50" cy="50" r="38" fill="none" stroke="#ef4444" strokeWidth="4" />
          <circle cx="50" cy="50" r="24" fill="none" stroke="#ef4444" strokeWidth="2" />
          <circle cx="50" cy="50" r="10" fill="none" stroke="#ef4444" strokeWidth="2" />
          <line x1="50" y1="6" x2="50" y2="94" stroke="#ef4444" strokeWidth="3" />
          <line x1="6" y1="50" x2="94" y2="50" stroke="#ef4444" strokeWidth="3" />
          <circle cx="50" cy="50" r="4" fill="#ef4444" />
        </svg>
      );

    case 'scientist':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Laboratory flask with bubbling compound */}
          <path d="M42 16 L58 16 L58 36 L78 74 C 82 82, 76 90, 68 90 L32 90 C 24 90, 18 82, 22 74 L42 36 Z" fill="none" stroke={color} strokeWidth="4" />
          <path d="M26 78 C 34 72, 48 76, 56 70 C 64 66, 72 74, 74 78 L70 84 L30 84 Z" fill="#10b981" />
          <circle cx="44" cy="62" r="3" fill="#10b981" />
          <circle cx="56" cy="54" r="4" fill="#10b981" />
        </svg>
      );

    case 'artillerist':
    case 'seer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Heavy Artillery officer crest with binoculars & shell */}
          <circle cx="50" cy="50" r="36" fill="none" stroke="#ea580c" strokeWidth="4" />
          <path d="M26 68 L42 34 L58 34 L74 68 Z" fill={color} />
          <circle cx="38" cy="46" r="6" fill="#38bdf8" />
          <circle cx="62" cy="46" r="6" fill="#38bdf8" />
          <rect x="44" y="44" width="12" height="4" fill="#ea580c" />
          <line x1="50" y1="14" x2="50" y2="28" stroke="#ef4444" strokeWidth="3" />
        </svg>
      );

    case 'artillery':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Massive artillery cannon barrage with explosive blast */}
          <polygon points="18,78 38,78 32,86 14,86" fill={color} />
          <circle cx="28" cy="82" r="8" fill="none" stroke={color} strokeWidth="3" />
          <polygon points="26,76 72,32 78,38 32,82" fill="#ef4444" />
          <rect x="68" y="26" width="16" height="8" transform="rotate(-45 76 30)" fill="#f97316" />
          {/* Explosion / barrage fire */}
          <path d="M72 24 C 84 12, 94 28, 88 38 C 96 46, 82 56, 76 48 Z" fill="#fbbf24" />
        </svg>
      );

    case 'lightning':
    case 'abnormal_lightning':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Violent lightning strike */}
          <polygon points="56,8 24,52 48,52 38,94 76,44 52,44" fill="#c084fc" />
          <polygon points="52,14 28,50 46,50 38,86 70,44 50,44" fill="#ffffff" />
        </svg>
      );

    case 'dogs':
    case 'rabid_dogs':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Snarling rabid beast / wolf jaws */}
          <path d="M20 32 L36 20 L50 36 L68 18 L76 34 L88 44 L80 62 L88 78 L72 88 L60 76 L40 76 L26 86 L14 74 L24 58 Z" />
          {/* Eyes */}
          <polygon points="38,42 46,44 40,48" fill="#ef4444" />
          <polygon points="62,42 54,44 60,48" fill="#ef4444" />
          {/* Fangs */}
          <polygon points="42,66 48,66 45,76" fill="#ffffff" />
          <polygon points="52,66 58,66 55,76" fill="#ffffff" />
        </svg>
      );

    case 'vampire':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Vampire bat skull / wing mantle */}
          <path d="M50 20 C 58 35, 80 20, 92 38 C 84 56, 70 52, 66 70 C 60 76, 50 92, 50 92 C 50 92, 40 76, 34 70 C 30 52, 16 56, 8 38 C 20 20, 42 35, 50 20 Z" />
          <circle cx="42" cy="48" r="4" fill="#ef4444" />
          <circle cx="58" cy="48" r="4" fill="#ef4444" />
          <polygon points="44,60 47,60 45,68" fill="#ffffff" />
          <polygon points="53,60 56,60 55,68" fill="#ffffff" />
        </svg>
      );

    case 'demon':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Horned demonic skull */}
          <path d="M22 18 C 30 32, 28 46, 34 52 C 34 72, 44 86, 50 90 C 56 86, 66 72, 66 52 C 72 46, 70 32, 78 18 C 66 22, 58 36, 50 36 C 42 36, 34 22, 22 18 Z" />
          <circle cx="40" cy="52" r="5" fill="#f97316" />
          <circle cx="60" cy="52" r="5" fill="#f97316" />
        </svg>
      );

    case 'zombie':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Rotting undead skull with cracks */}
          <path d="M28 40 C 28 22, 72 22, 72 40 C 72 58, 66 72, 62 82 L38 82 C 34 72, 28 58, 28 40 Z" />
          <circle cx="40" cy="46" r="6" fill="#1e293b" />
          <circle cx="60" cy="48" r="4" fill="#22c55e" />
          <polygon points="46,58 54,58 50,66" fill="#1e293b" />
        </svg>
      );

    case 'necromancer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Necromancy skull-staff with green soul flames */}
          <circle cx="50" cy="34" r="18" fill="none" stroke={color} strokeWidth="5" />
          <circle cx="44" cy="32" r="3" fill="#22c55e" />
          <circle cx="56" cy="32" r="3" fill="#22c55e" />
          <rect x="46" y="52" width="8" height="42" rx="2" fill={color} />
          <path d="M30 30 C 26 18, 38 12, 38 22 C 38 14, 46 10, 44 24" fill="none" stroke="#22c55e" strokeWidth="3" />
        </svg>
      );

    case 'ghost':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Ethereal flowing phantom */}
          <path d="M50 14 C 28 14, 24 38, 24 58 C 24 74, 18 84, 28 86 C 36 88, 40 78, 48 86 C 54 92, 60 84, 68 86 C 76 88, 76 74, 76 58 C 76 38, 72 14, 50 14 Z" />
          <circle cx="42" cy="40" r="5" fill="#0f172a" />
          <circle cx="58" cy="40" r="5" fill="#0f172a" />
        </svg>
      );

    case 'virus':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Spiked virion particle */}
          <circle cx="50" cy="50" r="22" />
          <line x1="50" y1="12" x2="50" y2="88" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <line x1="12" y1="50" x2="88" y2="50" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <line x1="23" y1="23" x2="77" y2="77" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <line x1="23" y1="77" x2="77" y2="23" stroke={color} strokeWidth="5" strokeLinecap="round" />
        </svg>
      );

    case 'wizard':
    case 'old_wizard':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Ancient hooded sorcerer silhouette */}
          <polygon points="50,10 32,46 68,46" />
          <path d="M26 50 C 38 48, 62 48, 74 50 L 82 90 L 18 90 Z" />
          <circle cx="50" cy="52" r="4" fill="#a855f7" />
          {/* Time hourglass emblem */}
          <polygon points="46,64 54,64 46,76 54,76" fill="#facc15" />
        </svg>
      );

    case 'disease':
    case 'terrible_disease':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Bubbling toxic droplet / corruption */}
          <path d="M50 12 C 50 12, 22 52, 22 68 C 22 84, 34 92, 50 92 C 66 92, 78 84, 78 68 C 78 52, 50 12, 50 12 Z" />
          <circle cx="42" cy="62" r="5" fill="#84cc16" />
          <circle cx="56" cy="74" r="7" fill="#84cc16" />
        </svg>
      );

    case 'plague':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Medieval Plague Doctor Beak Mask */}
          <path d="M60 22 C 40 22, 34 36, 34 50 C 34 62, 10 74, 10 74 C 28 78, 50 78, 66 74 C 78 70, 84 56, 84 46 C 84 32, 76 22, 60 22 Z" />
          <circle cx="58" cy="42" r="8" fill="#ef4444" stroke="#ffffff" strokeWidth="2" />
        </svg>
      );

    case 'drone_squad':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <rect x="40" y="42" width="20" height="16" rx="4" />
          <line x1="22" y1="30" x2="78" y2="70" stroke={color} strokeWidth="5" />
          <line x1="78" y1="30" x2="22" y2="70" stroke={color} strokeWidth="5" />
          <circle cx="22" cy="30" r="10" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="78" cy="30" r="10" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="22" cy="70" r="10" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="78" cy="70" r="10" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <circle cx="50" cy="50" r="4" fill="#ef4444" />
        </svg>
      );

    case 'reserves':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,14 82,28 82,58 50,86 18,58 18,28" fill="none" stroke={color} strokeWidth="5" />
          <polygon points="32,46 50,32 68,46 68,56 50,42 32,56" fill="#38bdf8" />
          <polygon points="32,60 50,46 68,60 68,70 50,56 32,70" fill="#38bdf8" />
        </svg>
      );

    case 'call_reserves':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <rect x="44" y="48" width="12" height="38" rx="3" />
          <circle cx="50" cy="38" r="8" fill="#38bdf8" />
          <path d="M32 28 C 22 36, 22 50, 32 58" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <path d="M68 28 C 78 36, 78 50, 68 58" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <path d="M22 20 C 10 32, 10 54, 22 66" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
          <path d="M78 20 C 90 32, 90 54, 78 66" fill="none" stroke="#f59e0b" strokeWidth="3" strokeLinecap="round" />
        </svg>
      );

    case 'cold_calculation':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="34" fill="none" stroke="#38bdf8" strokeWidth="4" />
          <polygon points="50,22 64,46 50,42 36,46" fill="#38bdf8" />
          <path d="M28 62 L50 76 L72 62" fill="none" stroke={color} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="50" cy="50" r="5" fill="#e0f2fe" />
        </svg>
      );

    case 'medic':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 12 C 75 12, 85 24, 85 52 C 85 76, 50 90, 50 90 C 50 90, 15 76, 15 52 C 15 24, 25 12, 50 12 Z" fill="none" stroke={color} strokeWidth="4" />
          <rect x="44" y="30" width="12" height="40" rx="2" fill="#10b981" />
          <rect x="30" y="44" width="40" height="12" rx="2" fill="#10b981" />
        </svg>
      );

    case 'prayer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="40" r="22" fill="none" stroke="#fbbf24" strokeWidth="4" />
          <line x1="50" y1="10" x2="50" y2="88" stroke="#fef08a" strokeWidth="6" strokeLinecap="round" />
          <line x1="26" y1="40" x2="74" y2="40" stroke="#fef08a" strokeWidth="6" strokeLinecap="round" />
        </svg>
      );

    case 'parasite':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <ellipse cx="50" cy="50" rx="22" ry="28" />
          <path d="M28 40 L12 28 M28 52 L10 52 M28 64 L14 78 M72 40 L88 28 M72 52 L90 52 M72 64 L86 78" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <circle cx="42" cy="40" r="4" fill="#ef4444" />
          <circle cx="58" cy="40" r="4" fill="#ef4444" />
          <circle cx="50" cy="32" r="3" fill="#84cc16" />
        </svg>
      );

    case 'imp':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M26 24 L38 40 L62 40 L74 24 L70 52 C 70 72, 58 84, 50 88 C 42 84, 30 72, 30 52 Z" />
          <polygon points="38,52 46,56 38,60" fill="#f97316" />
          <polygon points="62,52 54,56 62,60" fill="#f97316" />
        </svg>
      );

    case 'evil_spirit':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 14 C 30 14, 22 36, 26 58 C 28 72, 20 82, 34 86 C 44 88, 52 76, 62 84 C 74 90, 78 72, 74 54 C 72 34, 68 14, 50 14 Z" />
          <circle cx="40" cy="42" r="5" fill="#ec4899" />
          <circle cx="60" cy="42" r="5" fill="#ec4899" />
          <path d="M40 58 Q 50 68, 60 58" fill="none" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'conjurer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="34" fill="none" stroke="#a855f7" strokeWidth="4" strokeDasharray="8 5" />
          <polygon points="50,18 68,52 50,82 32,52" fill="none" stroke={color} strokeWidth="4" />
          <circle cx="50" cy="50" r="10" fill="#ec4899" />
        </svg>
      );

    case 'dark_sapper':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="48" cy="58" r="24" />
          <rect x="42" y="26" width="12" height="12" rx="2" />
          <path d="M54 28 C 66 22, 72 16, 78 22" fill="none" stroke="#f97316" strokeWidth="4" strokeLinecap="round" />
          <circle cx="80" cy="24" r="6" fill="#ef4444" />
        </svg>
      );

    case 'ball_lightning':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="24" fill="#a855f7" />
          <circle cx="50" cy="50" r="12" fill="#f3e8ff" />
          <path d="M50 10 L46 24 M50 90 L54 76 M10 50 L24 46 M90 50 L76 54 M20 20 L32 32 M80 80 L68 68 M80 20 L68 32 M20 80 L32 68" stroke="#ec4899" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'gargoyle':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 32 L14 18 L24 54 L40 50 L50 86 L60 50 L76 54 L86 18 Z" />
          <circle cx="44" cy="44" r="3.5" fill="#ef4444" />
          <circle cx="56" cy="44" r="3.5" fill="#ef4444" />
        </svg>
      );

    case 'pickup_truck':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Armored pickup silhouette with roof machine gun */}
          <path d="M12 62 L16 48 L36 46 L46 34 L66 34 L72 48 L88 50 L88 66 L12 66 Z" />
          <rect x="52" y="20" width="32" height="5" rx="2" fill="#f97316" />
          <rect x="46" y="24" width="12" height="10" rx="2" />
          <circle cx="28" cy="70" r="10" fill="#0f172a" stroke={color} strokeWidth="4" />
          <circle cx="72" cy="70" r="10" fill="#0f172a" stroke={color} strokeWidth="4" />
        </svg>
      );

    case 'jammer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Electro-trap emitter & lightning capture arcs */}
          <path d="M36 74 L50 48 L64 74 Z" />
          <circle cx="50" cy="42" r="8" fill="#38bdf8" />
          <path d="M32 28 C 22 38, 22 52, 32 62" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <path d="M68 28 C 78 38, 78 52, 68 62" fill="none" stroke="#38bdf8" strokeWidth="4" strokeLinecap="round" />
          <path d="M22 18 C 8 34, 8 56, 22 72" fill="none" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />
          <path d="M78 18 C 92 34, 92 56, 78 72" fill="none" stroke="#06b6d4" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'stone_golem':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Massive obsidian stone golem silhouette with molten core cracks */}
          <polygon points="36,16 64,16 68,30 32,30" />
          <polygon points="14,34 86,34 78,66 64,74 36,74 22,66" />
          <polygon points="10,44 22,38 20,76 8,72" />
          <polygon points="90,44 78,38 80,76 92,72" />
          <polygon points="34,74 46,74 44,92 30,92" />
          <polygon points="54,74 66,74 70,92 56,92" />
          <polygon points="42,42 58,42 52,60 48,60" fill="#f97316" />
          <rect x="40" y="21" width="6" height="4" fill="#ef4444" />
          <rect x="54" y="21" width="6" height="4" fill="#ef4444" />
        </svg>
      );

    case 'jet_aviation':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Supersonic strike jet */}
          <polygon points="50,10 58,36 88,58 88,68 58,56 56,78 68,88 68,94 50,86 32,94 32,88 44,78 42,56 12,68 12,58 42,36" />
          <polygon points="50,22 54,38 46,38" fill="#38bdf8" />
        </svg>
      );

    case 'heli_aviation':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Attack helicopter with top rotor */}
          <rect x="12" y="22" width="76" height="5" rx="2" fill="#38bdf8" />
          <rect x="47" y="26" width="6" height="12" />
          <path d="M26 48 C 26 36, 68 36, 76 48 L 84 58 L 28 60 Z" />
          <polygon points="10,44 28,50 28,56 14,56" />
          <polygon points="48,42 66,42 72,50 48,50" fill="#0f172a" />
          <line x1="30" y1="68" x2="72" y2="68" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <line x1="38" y1="60" x2="36" y2="68" stroke={color} strokeWidth="4" />
          <line x1="62" y1="60" x2="64" y2="68" stroke={color} strokeWidth="4" />
        </svg>
      );

    case 'witch':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Witch brimmed hat & arcane invisibility crescent */}
          <polygon points="50,12 30,52 70,52" />
          <ellipse cx="50" cy="54" rx="36" ry="7" />
          <path d="M34 64 C 34 78, 66 78, 66 64" fill="none" stroke="#c084fc" strokeWidth="4" strokeLinecap="round" />
          <circle cx="50" cy="80" r="6" fill="#a855f7" />
        </svg>
      );

    case 'dark_veil':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 12 C 74 16, 84 32, 82 56 C 80 76, 50 90, 50 90 C 50 90, 20 76, 18 56 C 16 32, 26 16, 50 12 Z" fill="none" stroke="#a855f7" strokeWidth="5" />
          <path d="M30 44 Q 50 28, 70 44 Q 50 62, 30 44 Z" fill="#c084fc" />
          <line x1="26" y1="70" x2="74" y2="26" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'energy_storm':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,14 78,28 74,60 50,86 26,60 22,28" fill="none" stroke="#f97316" strokeWidth="4" strokeDasharray="8 5" />
          <polygon points="56,18 32,52 50,52 42,84 72,44 54,44" fill="#ef4444" />
        </svg>
      );

    case 'hypnosis':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="36" fill="none" stroke="#c084fc" strokeWidth="4" />
          <circle cx="50" cy="50" r="24" fill="none" stroke="#ec4899" strokeWidth="4" strokeDasharray="10 6" />
          <circle cx="50" cy="50" r="10" fill="#ef4444" />
        </svg>
      );

    case 'great_terror':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M24 38 C 28 16, 72 16, 76 38 C 82 58, 68 82, 50 88 C 32 82, 18 58, 24 38 Z" />
          <polygon points="34,42 46,48 36,52" fill="#ef4444" />
          <polygon points="66,42 54,48 64,52" fill="#ef4444" />
          <path d="M36 66 Q 50 56, 64 66" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'flashbang':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <rect x="38" y="30" width="24" height="44" rx="5" />
          <path d="M44 20 H64 V28 H44 Z" fill="#38bdf8" />
          <line x1="14" y1="50" x2="28" y2="50" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          <line x1="72" y1="50" x2="86" y2="50" stroke="#38bdf8" strokeWidth="5" strokeLinecap="round" />
          <line x1="22" y1="26" x2="32" y2="36" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
          <line x1="78" y1="26" x2="68" y2="36" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
          <line x1="22" y1="74" x2="32" y2="64" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
          <line x1="78" y1="74" x2="68" y2="64" stroke="#fbbf24" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'exo_squad':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Stealth tactical exosuit helmet with glowing cyan visor & hex cloak */}
          <path d="M50 14 L72 26 L78 52 L66 84 L34 84 L22 52 L28 26 Z" opacity="0.88" />
          <polygon points="32,42 68,42 62,52 38,52" fill="#38bdf8" />
          <polygon points="54,20 74,30 72,44 58,34" fill="#06b6d4" opacity="0.6" />
          <line x1="26" y1="64" x2="74" y2="64" stroke="#38bdf8" strokeWidth="3" strokeDasharray="5 4" />
        </svg>
      );

    case 'astral_hunter':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          {/* Hooded silhouette & glowing astral bow */}
          <path d="M36 18 L52 34 L48 74 L24 84 L28 42 Z" />
          <path d="M56 14 C 84 32, 84 68, 56 86" fill="none" stroke="#c084fc" strokeWidth="5" strokeLinecap="round" />
          <line x1="56" y1="16" x2="56" y2="84" stroke="#f0abfc" strokeWidth="2" />
          <line x1="36" y1="50" x2="84" y2="50" stroke="#e879f9" strokeWidth="4" strokeLinecap="round" />
          <polygon points="88,50 76,43 76,57" fill="#f5d0fe" />
        </svg>
      );

    case 'orbital_knight':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 10 L76 24 L80 54 C 78 74, 50 90, 50 90 C 50 90, 22 74, 20 54 L24 24 Z" opacity="0.92" />
          <polygon points="32,38 68,38 60,49 40,49" fill="#064e3b" />
          <polygon points="36,41 64,41 59,46 41,46" fill="#34d399" />
          <line x1="50" y1="54" x2="50" y2="82" stroke="#5ce6b0" strokeWidth="4" strokeLinecap="round" />
          <line x1="34" y1="64" x2="66" y2="64" stroke="#5ce6b0" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'shuttle_dreadnought':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,8 66,34 90,54 84,72 62,64 56,84 44,84 38,64 16,72 10,54 34,34" />
          <polygon points="50,22 57,42 43,42" fill="#064e3b" />
          <circle cx="32" cy="76" r="5" fill="#34d399" />
          <circle cx="68" cy="76" r="5" fill="#34d399" />
          <rect x="46" y="48" width="8" height="24" rx="2" fill="#5ce6b0" />
        </svg>
      );

    case 'cyber_commander':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,10 62,24 78,24 72,48 50,88 28,48 22,24 38,24" />
          <polygon points="34,38 66,38 58,48 42,48" fill="#042f2e" />
          <circle cx="43" cy="43" r="3" fill="#34d399" />
          <circle cx="57" cy="43" r="3" fill="#34d399" />
          <polygon points="50,54 60,64 50,74 40,64" fill="#5ce6b0" />
        </svg>
      );

    case 'mechanical_scarab':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <ellipse cx="50" cy="54" rx="22" ry="28" />
          <circle cx="50" cy="24" r="10" />
          <path d="M28 40 L12 28 M26 54 L10 54 M28 68 L14 82 M72 40 L88 28 M74 54 L90 54 M72 68 L86 82" stroke={color} strokeWidth="5" strokeLinecap="round" />
          <line x1="50" y1="32" x2="50" y2="78" stroke="#064e3b" strokeWidth="3" />
          <circle cx="50" cy="50" r="6" fill="#34d399" />
        </svg>
      );

    case 'steel_arachnid':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="48" r="14" />
          <circle cx="50" cy="68" r="9" />
          <path d="M36 42 L14 20 L10 38 M34 50 L10 50 L12 68 M38 58 L18 76 L24 88 M64 42 L86 20 L90 38 M66 50 L90 50 L88 68 M62 58 L82 76 L76 88" fill="none" stroke={color} strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="45" cy="46" r="2.5" fill="#34d399" />
          <circle cx="55" cy="46" r="2.5" fill="#34d399" />
        </svg>
      );

    case 'heavy_automaton':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <rect x="26" y="24" width="48" height="36" rx="6" />
          <rect x="12" y="32" width="12" height="34" rx="3" />
          <rect x="76" y="32" width="12" height="34" rx="3" />
          <rect x="30" y="64" width="15" height="24" rx="3" />
          <rect x="55" y="64" width="15" height="24" rx="3" />
          <rect x="34" y="34" width="32" height="8" rx="2" fill="#064e3b" />
          <circle cx="42" cy="38" r="2.5" fill="#34d399" />
          <circle cx="58" cy="38" r="2.5" fill="#34d399" />
        </svg>
      );

    case 'siege_drone':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,14 78,42 68,62 32,62 22,42" fill="none" stroke={color} strokeWidth="5" />
          <circle cx="50" cy="42" r="11" fill="#34d399" />
          <polygon points="44,62 56,62 50,88" fill="#5ce6b0" />
          <line x1="20" y1="68" x2="36" y2="54" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          <line x1="80" y1="68" x2="64" y2="54" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'synthetic_infiltrator':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 12 L72 28 L66 72 L50 88 L34 72 L28 28 Z" opacity="0.88" />
          <path d="M36 42 L64 42" stroke="#064e3b" strokeWidth="7" strokeLinecap="round" />
          <circle cx="42" cy="42" r="3" fill="#34d399" />
          <circle cx="58" cy="42" r="3" fill="#34d399" />
          <path d="M32 62 L50 54 L68 62" fill="none" stroke="#5ce6b0" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'plasma_turret':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <rect x="24" y="68" width="52" height="14" rx="4" />
          <polygon points="32,68 42,40 58,40 68,68" />
          <rect x="44" y="14" width="12" height="32" rx="3" fill="#34d399" />
          <circle cx="50" cy="14" r="6" fill="#a7f3d0" />
          <line x1="28" y1="54" x2="72" y2="54" stroke="#064e3b" strokeWidth="3" />
        </svg>
      );

    case 'recovery_core':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="34" fill="none" stroke={color} strokeWidth="4" strokeDasharray="12 6" />
          <circle cx="50" cy="50" r="20" fill="none" stroke="#34d399" strokeWidth="4" />
          <rect x="46" y="34" width="8" height="32" rx="2" fill="#a7f3d0" />
          <rect x="34" y="46" width="32" height="8" rx="2" fill="#a7f3d0" />
        </svg>
      );

    case 'scanner_hunter':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="34" fill="none" stroke={color} strokeWidth="4" />
          <circle cx="50" cy="50" r="20" fill="none" stroke="#34d399" strokeWidth="2.5" strokeDasharray="6 4" />
          <line x1="50" y1="10" x2="50" y2="90" stroke="#5ce6b0" strokeWidth="2.5" />
          <line x1="10" y1="50" x2="90" y2="50" stroke="#5ce6b0" strokeWidth="2.5" />
          <polygon points="50,36 62,50 50,64 38,50" fill="#34d399" />
        </svg>
      );

    case 'neuro_jammer':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,16 64,44 36,44" />
          <rect x="45" y="44" width="10" height="40" rx="2" />
          <path d="M28 24 C 14 38, 14 58, 28 72" fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          <path d="M72 24 C 86 38, 86 58, 72 72" fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
          <line x1="22" y1="78" x2="78" y2="22" stroke="#a7f3d0" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );

    case 'phase_scout':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,12 76,48 58,86 42,86 24,48" opacity="0.65" />
          <polygon points="58,18 82,50 64,82 52,82 40,50" fill="none" stroke="#5ce6b0" strokeWidth="3.5" />
          <circle cx="50" cy="44" r="7" fill="#a7f3d0" />
        </svg>
      );

    case 'drop_beacon':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,14 68,46 58,46 58,86 42,86 42,46 32,46" transform="rotate(180 50 50)" />
          <circle cx="50" cy="24" r="7" fill="#a7f3d0" />
          <path d="M26 24 C 16 32, 16 44, 26 52 M74 24 C 84 32, 84 44, 74 52" fill="none" stroke="#34d399" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'magnetic_anomaly':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M28 24 V54 C 28 72, 72 72, 72 54 V24" fill="none" stroke={color} strokeWidth="10" strokeLinecap="round" />
          <rect x="21" y="18" width="14" height="10" rx="2" fill="#a7f3d0" />
          <rect x="65" y="18" width="14" height="10" rx="2" fill="#a7f3d0" />
          <circle cx="50" cy="42" r="8" fill="#34d399" />
          <circle cx="50" cy="42" r="16" fill="none" stroke="#5ce6b0" strokeWidth="2.5" strokeDasharray="4 4" />
        </svg>
      );

    case 'orbital_laser':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <rect x="43" y="10" width="14" height="66" rx="3" fill="#34d399" />
          <rect x="47" y="10" width="6" height="66" fill="#ecfdf5" />
          <ellipse cx="50" cy="80" rx="30" ry="9" fill="none" stroke="#5ce6b0" strokeWidth="4" />
          <ellipse cx="50" cy="80" rx="16" ry="5" fill="#a7f3d0" />
        </svg>
      );

    case 'gravity_pulse':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="12" fill="#a7f3d0" />
          <circle cx="50" cy="50" r="24" fill="none" stroke="#34d399" strokeWidth="4" />
          <circle cx="50" cy="50" r="37" fill="none" stroke={color} strokeWidth="3.5" strokeDasharray="9 5" />
          <polygon points="50,8 44,20 56,20" fill="#5ce6b0" />
          <polygon points="50,92 44,80 56,80" fill="#5ce6b0" />
        </svg>
      );

    case 'emp_storm':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="36" fill="none" stroke={color} strokeWidth="3.5" strokeDasharray="10 6" />
          <circle cx="50" cy="50" r="24" fill="none" stroke="#34d399" strokeWidth="3" strokeDasharray="6 5" />
          <path d="M50 25 L68 34 V51 C68 64 59 73 50 77 C41 73 32 64 32 51 V34 Z" fill="none" stroke="#ecfdf5" strokeWidth="3.5" />
          <circle cx="50" cy="50" r="7" fill="#34d399" />
        </svg>
      );

    case 'spatial_shift':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,12 82,50 50,88 18,50" fill="none" stroke={color} strokeWidth="4.5" />
          <path d="M36 42 H64 L56 34 M64 58 H36 L44 66" fill="none" stroke="#a7f3d0" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'quantum_constructor':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,12 84,31 84,69 50,88 16,69 16,31" fill="none" stroke={color} strokeWidth="4.5" />
          <polygon points="50,26 70,38 70,62 50,74 30,62 30,38" fill="none" stroke="#34d399" strokeWidth="3.5" />
          <circle cx="50" cy="50" r="9" fill="#a7f3d0" />
        </svg>
      );

    case 'cascade_breach':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="24,18 76,18 62,42 38,42" fill="#34d399" />
          <polygon points="34,46 66,46 56,66 44,66" fill="#5ce6b0" />
          <polygon points="42,70 58,70 50,90" fill="#ecfdf5" />
        </svg>
      );

    case 'giant_hunter':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,10 60,40 88,50 60,60 50,90 40,60 12,50 40,40" fill="none" stroke={color} strokeWidth="4.5" />
          <circle cx="50" cy="50" r="12" fill="#34d399" />
          <line x1="22" y1="22" x2="78" y2="78" stroke="#a7f3d0" strokeWidth="4" strokeLinecap="round" />
        </svg>
      );

    case 'combat_drones':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,18 66,34 50,50 34,34" />
          <polygon points="28,54 44,70 28,86 12,70" />
          <polygon points="72,54 88,70 72,86 56,70" />
          <circle cx="50" cy="34" r="4" fill="#34d399" />
          <circle cx="28" cy="70" r="4" fill="#34d399" />
          <circle cx="72" cy="70" r="4" fill="#34d399" />
        </svg>
      );

    case 'sapper_drone':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <path d="M50 18 L76 32 L72 64 L50 86 L28 64 L24 32 Z" fill="none" stroke={color} strokeWidth="5" />
          <polygon points="36,36 64,64" stroke="#34d399" strokeWidth="6" strokeLinecap="round" />
          <polygon points="64,36 36,64" stroke="#34d399" strokeWidth="6" strokeLinecap="round" />
          <circle cx="50" cy="50" r="8" fill="#a7f3d0" />
        </svg>
      );

    case 'stealth_probe':
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <polygon points="50,12 74,56 50,46 26,56" />
          <ellipse cx="50" cy="64" rx="22" ry="10" fill="none" stroke="#34d399" strokeWidth="3.5" strokeDasharray="6 4" />
          <circle cx="50" cy="36" r="5" fill="#a7f3d0" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 100 100" className={className} fill={color}>
          <circle cx="50" cy="50" r="36" />
        </svg>
      );
  }
};

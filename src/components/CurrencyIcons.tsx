import React from 'react';

interface CurrencyIconProps {
  className?: string;
}

/**
 * Holographic cyan-blue rectangular credit chip matching the game's glowing steel/rift frames.
 */
export const CreditHoloIcon: React.FC<CurrencyIconProps> = ({
  className = 'w-4 h-3',
}) => (
  <svg
    viewBox="0 0 36 24"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`shrink-0 drop-shadow-[0_0_6px_rgba(103,211,245,0.55)] ${className}`}
  >
    <defs>
      <linearGradient id="creditHoloBody" x1="2" y1="2" x2="34" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#164e63" />
        <stop offset="45%" stopColor="#0f293a" />
        <stop offset="100%" stopColor="#091a26" />
      </linearGradient>
      <linearGradient id="creditHoloRim" x1="1" y1="1" x2="35" y2="23" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#b8f1ff" />
        <stop offset="50%" stopColor="#5cc8eb" />
        <stop offset="100%" stopColor="#267999" />
      </linearGradient>
      <linearGradient id="creditHoloSheen" x1="4" y1="2" x2="24" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#8be5ff" stopOpacity="0.45" />
        <stop offset="55%" stopColor="#38bdf8" stopOpacity="0.08" />
        <stop offset="100%" stopColor="#a5f3fc" stopOpacity="0.28" />
      </linearGradient>
    </defs>

    {/* Outer chamfered rectangular credit card */}
    <path
      d="M4.5 1.5H31.5L34.5 4.5V19.5L31.5 22.5H4.5L1.5 19.5V4.5L4.5 1.5Z"
      fill="url(#creditHoloBody)"
      stroke="url(#creditHoloRim)"
      strokeWidth="1.6"
    />

    {/* Holographic diagonal glass sheen */}
    <path
      d="M5 3H18L11 21H3.2L3 4.8L5 3Z"
      fill="url(#creditHoloSheen)"
    />

    {/* Inner hairline tactical frame */}
    <path
      d="M5.5 3.8H30.5L32.2 5.5V18.5L30.5 20.2H5.5L3.8 18.5V5.5L5.5 3.8Z"
      stroke="#7fd0ea"
      strokeOpacity="0.4"
      strokeWidth="0.8"
    />

    {/* Left holographic chip contact */}
    <rect
      x="6.2"
      y="8"
      width="7.2"
      height="8"
      rx="1.2"
      fill="#103647"
      stroke="#8ae3ff"
      strokeWidth="1"
    />
    <path
      d="M6.5 10.7H13.1M6.5 13.3H13.1M9.8 8.3V15.7"
      stroke="#8ae3ff"
      strokeOpacity="0.7"
      strokeWidth="0.75"
    />

    {/* Right credit bars & core node */}
    <path
      d="M16.5 8.5H29.2M16.5 12H26.2M16.5 15.5H29.2"
      stroke="#a5f3fc"
      strokeWidth="1.4"
      strokeLinecap="round"
    />
    <circle cx="29.1" cy="12" r="1.2" fill="#7fd0ea" />
  </svg>
);

/**
 * Faceted Amethyst mineral crystal icon for the second (premium) currency.
 */
export const AmethystIcon: React.FC<CurrencyIconProps> = ({
  className = 'w-4 h-4',
}) => (
  <svg
    viewBox="0 0 28 28"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    aria-hidden="true"
    className={`shrink-0 drop-shadow-[0_0_7px_rgba(192,132,252,0.58)] ${className}`}
  >
    <defs>
      <linearGradient id="amethystTop" x1="6" y1="2" x2="22" y2="24" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#f5d0fe" />
        <stop offset="45%" stopColor="#c084fc" />
        <stop offset="100%" stopColor="#6b21a8" />
      </linearGradient>
      <linearGradient id="amethystCore" x1="8" y1="6" x2="20" y2="22" gradientUnits="userSpaceOnUse">
        <stop offset="0%" stopColor="#e879f9" />
        <stop offset="55%" stopColor="#9333ea" />
        <stop offset="100%" stopColor="#3b0764" />
      </linearGradient>
    </defs>

    {/* Main crystal silhouette */}
    <path
      d="M14 2L22.5 8.2L20.5 21.5L14 26L7.5 21.5L5.5 8.2L14 2Z"
      fill="url(#amethystCore)"
      stroke="#e9d5ff"
      strokeWidth="1.35"
      strokeLinejoin="round"
    />

    {/* Facet planes for mineral crystal depth */}
    <path d="M14 2L14 11.2L5.5 8.2L14 2Z" fill="#f5d0fe" fillOpacity="0.65" />
    <path d="M14 2L22.5 8.2L14 11.2V2Z" fill="#d8b4fe" fillOpacity="0.35" />
    <path d="M5.5 8.2L14 11.2L10 19.5L7.5 21.5L5.5 8.2Z" fill="#a855f7" fillOpacity="0.55" />
    <path d="M22.5 8.2L20.5 21.5L18 19.5L14 11.2L22.5 8.2Z" fill="#581c87" fillOpacity="0.7" />
    <path d="M14 11.2L18 19.5L14 26L10 19.5L14 11.2Z" fill="url(#amethystTop)" fillOpacity="0.82" />
    <path
      d="M10 19.5L14 11.2L18 19.5M14 2V11.2M5.5 8.2L14 11.2L22.5 8.2"
      stroke="#fae8ff"
      strokeOpacity="0.55"
      strokeWidth="0.75"
    />
  </svg>
);

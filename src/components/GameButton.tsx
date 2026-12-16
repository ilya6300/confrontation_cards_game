import React from 'react';

export type GameButtonVariant = 'primary' | 'crimson' | 'emerald' | 'secondary';
export type GameButtonSize = 'xs' | 'sm' | 'md' | 'lg';

interface GameButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: GameButtonVariant;
  size?: GameButtonSize;
  fullWidth?: boolean;
  withOrnaments?: boolean;
  children: React.ReactNode;
}

const FRAME_GRADIENTS: Record<GameButtonVariant, string> = {
  // Forged bronze-amber plate matching the primary "В БОЙ" CTA in the menu
  primary:
    'from-[#f0be82] via-[#b86d35] to-[#4a260f] group-hover:from-[#f8cfa0] group-hover:via-[#ce7e41] group-hover:to-[#5a2f12]',
  // Charred crimson forged steel for Dark Side / cancel / destructive actions
  crimson:
    'from-[#df8888] via-[#8f242b] to-[#320b0e] group-hover:from-[#eca1a1] group-hover:via-[#ab2d35] group-hover:to-[#421014]',
  // Tactical ice-cyan armored steel for Confirm / Continue / Active
  emerald:
    'from-[#9ce0f5] via-[#3c8ea8] to-[#133340] group-hover:from-[#b8ecfc] group-hover:via-[#4ca6c2] group-hover:to-[#184354]',
  // Cool brushed gunmetal plate matching header & secondary controls
  secondary:
    'from-[#7891a8] via-[#3d4d5e] to-[#141c24] group-hover:from-[#9eb8d0] group-hover:via-[#51667c] group-hover:to-[#1c2733]',
};

const FACE_STYLES: Record<GameButtonVariant, string> = {
  primary:
    'bg-gradient-to-b from-[#b4652f] via-[#87441c] to-[#52240c] text-[#fbf1e4] group-hover:from-[#c7743a] group-hover:via-[#995022] group-hover:to-[#632c10]',
  crimson:
    'bg-gradient-to-b from-[#96232a] via-[#6e161d] to-[#410b10] text-[#f7e9e7] group-hover:from-[#ad2b33] group-hover:via-[#821c24] group-hover:to-[#520f15]',
  emerald:
    'bg-gradient-to-b from-[#256a82] via-[#194c5e] to-[#0f2f3b] text-[#eaf7fc] group-hover:from-[#2f7f9b] group-hover:via-[#205d73] group-hover:to-[#133b4a]',
  secondary:
    'bg-gradient-to-b from-[#263240] via-[#19222c] to-[#10161d] text-[#d5e1ec] group-hover:from-[#304052] group-hover:via-[#212d3a] group-hover:to-[#151d26] group-hover:text-[#f2f7fc]',
};

const WRAPPER_GLOW: Record<GameButtonVariant, string> = {
  primary:
    'drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)] hover:drop-shadow-[0_5px_16px_rgba(224,132,64,0.42)]',
  crimson:
    'drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)] hover:drop-shadow-[0_5px_16px_rgba(194,45,54,0.4)]',
  emerald:
    'drop-shadow-[0_4px_12px_rgba(0,0,0,0.75)] hover:drop-shadow-[0_5px_16px_rgba(92,198,232,0.38)]',
  secondary:
    'drop-shadow-[0_3px_8px_rgba(0,0,0,0.7)] hover:drop-shadow-[0_4px_12px_rgba(120,165,205,0.22)]',
};

const SIZE_CLASSES: Record<GameButtonSize, string> = {
  xs: 'px-2.5 py-1 text-[11px] sm:text-xs tracking-[0.07em]',
  sm: 'px-3 sm:px-3.5 py-1.5 text-xs tracking-[0.08em]',
  md: 'px-4 sm:px-6 py-2 text-xs sm:text-[13px] tracking-[0.1em]',
  lg: 'px-6 sm:px-8 py-2.5 sm:py-3 text-[13px] sm:text-sm tracking-[0.12em]',
};

export const GameButton: React.FC<GameButtonProps> = ({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  withOrnaments = false,
  disabled = false,
  className = '',
  children,
  ...rest
}) => {
  const chamferClass = size === 'xs' || size === 'sm' ? 'btn-chamfer-sm' : 'btn-chamfer';

  return (
    <button
      disabled={disabled}
      className={`group relative inline-flex items-center justify-center transition-all duration-150 select-none whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#76cae3]/75 focus-visible:ring-offset-1 focus-visible:ring-offset-[#0c0e11] ${
        fullWidth ? 'w-full' : ''
      } ${
        disabled
          ? 'opacity-45 cursor-not-allowed'
          : `cursor-pointer hover:-translate-y-[1px] active:translate-y-[1px] active:scale-[0.985] ${WRAPPER_GLOW[variant]}`
      } ${className}`}
      {...rest}
    >
      {/* Chamfered Forged Steel Outer Bevel */}
      <span
        className={`${chamferClass} p-[1.5px] bg-gradient-to-b ${
          disabled
            ? 'from-[#464e57] via-[#2d333a] to-[#16191d]'
            : FRAME_GRADIENTS[variant]
        } ${fullWidth ? 'w-full' : ''} block transition-colors duration-150`}
      >
        {/* Chamfered Brushed Metal Inner Plate */}
        <span
          className={`${chamferClass} relative flex items-center justify-center font-display font-semibold uppercase ${
            SIZE_CLASSES[size]
          } ${
            disabled
              ? 'bg-gradient-to-b from-[#202429] via-[#171a1e] to-[#0f1215] text-[#6d7681]'
              : FACE_STYLES[variant]
          } ${fullWidth ? 'w-full' : ''} overflow-hidden transition-all duration-150`}
        >
          {/* Top Brushed Specular Edge */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 top-0 h-px bg-[#f5ebe0]/25"
          />

          {/* Bottom Machined Shadow Seam */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2.5 bottom-0 h-px bg-black/55"
          />

          {/* Subtle Brushed Steel Sheen on Hover */}
          {!disabled && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-500 bg-gradient-to-r from-transparent via-white/15 to-transparent skew-x-[-18deg]"
            />
          )}

          {/* Flanking Machined Metallic Rivets */}
          {withOrnaments && (
            <span
              aria-hidden="true"
              className="relative z-10 w-1.5 h-1.5 rotate-45 rounded-[1px] bg-current opacity-65 shadow-[inset_0_1px_1px_rgba(0,0,0,0.8)] mr-2.5 shrink-0"
            />
          )}

          <span className="relative z-10 inline-flex items-center justify-center gap-1.5 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]">
            {children}
          </span>

          {withOrnaments && (
            <span
              aria-hidden="true"
              className="relative z-10 w-1.5 h-1.5 rotate-45 rounded-[1px] bg-current opacity-65 shadow-[inset_0_1px_1px_rgba(0,0,0,0.8)] ml-2.5 shrink-0"
            />
          )}
        </span>
      </span>
    </button>
  );
};

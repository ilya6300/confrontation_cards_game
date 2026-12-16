import React from 'react';
import { START_MENU_BACKGROUND } from '../data/backgrounds';
import { useGameSettings } from '../utils/settings';

interface MenuBackgroundProps {
  /**
   * 'bright' — vivid brightened start menu backdrop
   * 'dim' — medium atmospheric scrim for faction select
   * 'catalog' — deeper tactical scrim so card artwork pops cleanly
   */
  tone?: 'bright' | 'dim' | 'catalog';
}

export const MenuBackground: React.FC<MenuBackgroundProps> = ({
  tone = 'bright',
}) => {
  const { graphicsPreset } = useGameSettings();
  const animateDrift = graphicsPreset !== 'eco';

  const imgToneClass =
    tone === 'bright'
      ? 'brightness-[1.14] contrast-[1.04]'
      : tone === 'dim'
      ? 'brightness-[1.04] contrast-[1.03]'
      : 'brightness-[0.9] contrast-[1.04]';

  return (
    <>
      {/* 3-axis coprime sinusoidal GPU drift (X, Y, subtle breathing zoom) with zero corner stops */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute ${
          animateDrift ? '-inset-6' : 'inset-0'
        } overflow-hidden select-none`}
      >
        <div className={`w-full h-full ${animateDrift ? 'animate-menu-bg-x' : ''}`}>
          <div className={`w-full h-full ${animateDrift ? 'animate-menu-bg-y' : ''}`}>
            <img
              src={START_MENU_BACKGROUND}
              alt=""
              referrerPolicy="no-referrer"
              draggable={false}
              className={`w-full h-full object-cover object-center block select-none ${
                animateDrift ? 'animate-menu-bg-scale' : ''
              } ${imgToneClass}`}
            />
          </div>
        </div>
      </div>

      {tone === 'bright' && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(12,24,36,0.24)_0%,rgba(8,16,24,0.56)_62%,rgba(5,9,14,0.82)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#081018]/72 via-[#091520]/20 to-[#060a10]/84"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_72%_28%,rgba(74,166,204,0.16)_0%,transparent_48%),radial-gradient(circle_at_24%_36%,rgba(196,104,52,0.12)_0%,transparent_44%)]"
          />
        </>
      )}

      {tone === 'dim' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(10,16,24,0.5)_0%,rgba(6,10,16,0.74)_72%,rgba(4,7,11,0.88)_100%)]"
        />
      )}

      {tone === 'catalog' && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(9,14,21,0.66)_0%,rgba(6,10,15,0.84)_68%,rgba(4,7,11,0.94)_100%)]"
        />
      )}
    </>
  );
};

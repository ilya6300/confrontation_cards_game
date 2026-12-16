import React, { useEffect, useState } from 'react';
import { getPetById } from '../data/cosmetics';
import { HoloPodium3D } from './HoloPodium3D';
import resScoutDroneImg from '../assets/images/pet_res_scout_drone_cutout.png';
import resAttackHeliImg from '../assets/images/pet_res_attack_heli_cutout.png';
import darkImpFamiliarImg from '../assets/images/pet_dark_imp_familiar_cutout.png';
import darkFireIfritImg from '../assets/images/pet_dark_fire_ifrit_cutout.png';
import cyberScarabBotImg from '../assets/images/pet_cyber_scarab_bot_cutout.png';
import cyberStrikeDroneImg from '../assets/images/pet_cyber_strike_drone_cutout.png';

export type PetVisualState = 'idle' | 'happy' | 'attack';

export const PET_ARTWORK_MAP: Record<string, string> = {
  res_scout_drone: resScoutDroneImg,
  res_attack_heli: resAttackHeliImg,
  dark_imp_familiar: darkImpFamiliarImg,
  dark_fire_ifrit: darkFireIfritImg,
  cyber_scarab_bot: cyberScarabBotImg,
  cyber_strike_drone: cyberStrikeDroneImg,
};

interface PetAvatarProps {
  petId: string;
  size?: 'xs' | 'sm' | 'battle' | 'md' | 'lg' | 'menu';
  isHologram?: boolean;
  visualState?: PetVisualState;
  hideAmbientOrb?: boolean;
  className?: string;
}

const SIZE_MAP: Record<NonNullable<PetAvatarProps['size']>, string> = {
  xs: 'w-10 h-10',
  sm: 'w-14 h-14',
  battle: 'w-14 h-14 sm:w-16 sm:h-16 landscape-sm:w-11 landscape-sm:h-11',
  md: 'w-20 h-20',
  lg: 'w-28 h-28',
  menu: 'w-28 h-28 sm:w-36 sm:h-36 landscape-sm:w-24 landscape-sm:h-24',
};

export const PetAvatar: React.FC<PetAvatarProps> = ({
  petId,
  size = 'md',
  isHologram = false,
  visualState = 'idle',
  hideAmbientOrb = false,
  className = '',
}) => {
  const pet = getPetById(petId);
  const artwork = PET_ARTWORK_MAP[petId] ?? cyberStrikeDroneImg;
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    setReloadNonce(0);
  }, [petId, artwork]);

  const stateTransform =
    visualState === 'happy'
      ? '-translate-y-2 scale-110'
      : visualState === 'attack'
      ? 'scale-115 -rotate-3'
      : '';

  const accentHex = isHologram ? '#38bdf8' : pet?.accentHex ?? '#7fd0ea';
  const imgSrc = reloadNonce > 0 ? `${artwork}${artwork.includes('?') ? '&' : '?'}r=${reloadNonce}` : artwork;

  return (
    <div
      className={`relative flex items-center justify-center select-none pointer-events-none transition-transform duration-200 ${SIZE_MAP[size]} ${stateTransform} ${
        isHologram ? 'pet-hologram-shell' : ''
      } ${className}`}
    >
      {/* Ambient soft aura behind unit (omitted in clean floating battle mode) */}
      {!hideAmbientOrb && (
        <div
          aria-hidden="true"
          className="absolute inset-2 rounded-full blur-xl opacity-35"
          style={{ backgroundColor: accentHex }}
        />
      )}

      {/* Transparent cutout sprite — crisp opaque armor with natural drop shadow */}
      <div className="relative z-10 w-full h-full animate-pet-hover flex items-center justify-center">
        <img
          src={imgSrc}
          alt={pet?.name ?? 'Боевой питомец'}
          draggable={false}
          loading="eager"
          decoding="async"
          onError={() => {
            if (reloadNonce < 2) {
              setTimeout(() => setReloadNonce((n) => n + 1), 160);
            }
          }}
          className="w-full h-full object-contain select-none pointer-events-none"
          style={{
            filter: isHologram
              ? 'contrast(1.18) brightness(1.08) saturate(0.32) sepia(0.85) hue-rotate(155deg) drop-shadow(0 0 10px rgba(56,189,248,0.65))'
              : `drop-shadow(0 6px 12px rgba(0,0,0,0.68)) drop-shadow(0 0 8px ${accentHex}44)`,
          }}
        />

        {/* Silhouette-masked cyan scanline shimmer when previewing an unowned pet */}
        {isHologram && (
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-40"
            style={{
              WebkitMaskImage: `url(${artwork})`,
              maskImage: `url(${artwork})`,
              WebkitMaskSize: 'contain',
              maskSize: 'contain',
              WebkitMaskRepeat: 'no-repeat',
              maskRepeat: 'no-repeat',
              WebkitMaskPosition: 'center',
              maskPosition: 'center',
              backgroundImage:
                'repeating-linear-gradient(0deg, rgba(186,230,253,0.75) 0px, rgba(186,230,253,0.75) 1px, transparent 1px, transparent 4px)',
            }}
          />
        )}
      </div>
    </div>
  );
};

interface PetHoloPodiumProps {
  petId: string;
  size?: 'lg' | 'menu';
  isHologram?: boolean;
  visualState?: PetVisualState;
  compact?: boolean;
  className?: string;
}

/**
 * Open, frameless 3D Three.js holographic emitter podium with levitating transparent pet.
 */
export const PetHoloPodium: React.FC<PetHoloPodiumProps> = ({
  petId,
  size = 'menu',
  isHologram = false,
  visualState = 'idle',
  compact = false,
  className = '',
}) => {
  const pet = getPetById(petId);
  const beamColor = isHologram ? '#38bdf8' : pet?.accentHex ?? '#7fd0ea';

  return (
    <div
      className={`relative flex flex-col items-center justify-end select-none ${
        compact ? 'pt-0.5 pb-0.5' : 'pt-1 pb-1'
      } ${className}`}
    >
      {/* Levitating Pet Artwork */}
      <div className="relative z-10 -mb-7 sm:-mb-9 landscape-sm:-mb-6">
        <PetAvatar
          petId={petId}
          size={size}
          isHologram={isHologram}
          visualState={visualState}
        />
      </div>

      {/* Real-time 3D WebGL Hologram Emitter Podium */}
      <div className="relative z-0 -mt-1">
        <HoloPodium3D
          beamColor={beamColor}
          isHologram={isHologram}
          visualState={visualState}
          compact={compact}
        />
      </div>
    </div>
  );
};

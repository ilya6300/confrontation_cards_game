import React from 'react';
import {
  ProfileAvatarId,
  ProfileFrameId,
  getAvatarById,
  getFrameById,
} from '../utils/profile';

interface ProfileFrameAvatarProps {
  avatarId: ProfileAvatarId;
  frameId: ProfileFrameId;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'w-11 h-11 sm:w-12 sm:h-12',
  md: 'w-16 h-16 sm:w-20 sm:h-20',
  lg: 'w-24 h-24 sm:w-28 sm:h-28',
};

export const ProfileFrameAvatar: React.FC<ProfileFrameAvatarProps> = ({
  avatarId,
  frameId,
  size = 'sm',
  className = '',
}) => {
  const avatar = getAvatarById(avatarId);
  const frame = getFrameById(frameId);

  return (
    <div
      className={`relative shrink-0 ${SIZE_CLASSES[size]} ${frame.glow} ${className}`}
    >
      {/* Chamfered outer metallic frame */}
      <div
        className={`relative btn-chamfer-sm w-full h-full p-[2.5px] bg-gradient-to-b ${frame.outerGradient} overflow-hidden`}
      >
        {frame.animated && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -inset-1/2 animate-[spin_6s_linear_infinite] opacity-70"
            style={{
              background:
                frame.id === 'prism_gold'
                  ? 'conic-gradient(from 0deg, transparent 0deg, rgba(254,240,138,0.95) 60deg, transparent 130deg, rgba(245,158,11,0.8) 230deg, transparent 360deg)'
                  : 'conic-gradient(from 0deg, transparent 0deg, rgba(125,211,252,0.95) 60deg, transparent 130deg, rgba(56,189,248,0.75) 230deg, transparent 360deg)',
            }}
          />
        )}
        <div
          className={`btn-chamfer-sm relative z-10 w-full h-full overflow-hidden bg-[#0a1017] border ${frame.innerBorder}`}
        >
          <img
            src={avatar.image}
            alt={avatar.name}
            referrerPolicy="no-referrer"
            draggable={false}
            className="w-full h-full object-cover object-top block select-none"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#070b10]/55 via-transparent to-white/10"
          />
        </div>
      </div>

      {/* Tactical corner notch accents */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -top-0.5 left-1/2 -translate-x-1/2 w-3 h-[2px] bg-white/45 rounded-full z-20"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-0.5 left-1/2 -translate-x-1/2 w-3 h-[2px] bg-white/30 rounded-full z-20"
      />
    </div>
  );
};

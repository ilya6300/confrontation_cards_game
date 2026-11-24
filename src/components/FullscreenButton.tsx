import React, { useEffect, useState } from 'react';
import { Maximize2, Minimize2 } from 'lucide-react';
import { GameButton } from './GameButton';
import {
  isFullscreenActive,
  isFullscreenSupported,
  subscribeFullscreenChange,
  toggleFullscreen,
} from '../utils/fullscreen';
import { sound } from '../utils/sound';

interface FullscreenButtonProps {
  showLabel?: boolean;
  className?: string;
}

export const FullscreenButton: React.FC<FullscreenButtonProps> = ({
  showLabel = false,
  className = '',
}) => {
  const [isActive, setIsActive] = useState<boolean>(() => isFullscreenActive());
  const supported = isFullscreenSupported();

  useEffect(() => {
    return subscribeFullscreenChange(setIsActive);
  }, []);

  if (!supported) {
    return null;
  }

  return (
    <GameButton
      variant="secondary"
      size="xs"
      data-fullscreen-toggle="true"
      onClick={() => {
        sound.playUiClick();
        void toggleFullscreen();
      }}
      title={isActive ? 'Выйти из полноэкранного режима' : 'На весь экран'}
      aria-label={isActive ? 'Выйти из полноэкранного режима' : 'На весь экран'}
      aria-pressed={isActive}
      className={className}
    >
      {isActive ? (
        <Minimize2 className="w-3.5 h-3.5 text-[#f09e6c]" />
      ) : (
        <Maximize2 className="w-3.5 h-3.5 text-[#84d2ea]" />
      )}
      {showLabel && (
        <span className="hidden sm:inline">
          {isActive ? 'Окно' : 'Полный экран'}
        </span>
      )}
    </GameButton>
  );
};

import React, { useEffect } from 'react';
import { Gift, ShoppingBag, Wrench, X } from 'lucide-react';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { sound } from '../utils/sound';

export type UnderDevFeature = 'shop' | 'rewards' | null;

interface UnderDevelopmentModalProps {
  feature: UnderDevFeature;
  onClose: () => void;
}

export const UnderDevelopmentModal: React.FC<UnderDevelopmentModalProps> = ({
  feature,
  onClose,
}) => {
  useEffect(() => {
    if (!feature) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [feature, onClose]);

  if (!feature) return null;

  const isShop = feature === 'shop';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isShop ? 'Магазин' : 'Награды'}
      onClick={onClose}
      className="fixed inset-0 z-[75] bg-[#04070c]/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-sm sm:max-w-md steel-plate rounded-[6px] border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        <header className="px-3.5 sm:px-5 py-2.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {isShop ? (
              <ShoppingBag className="w-4 h-4 sm:w-5 sm:h-5 text-[#7fd0ea] shrink-0" />
            ) : (
              <Gift className="w-4 h-4 sm:w-5 sm:h-5 text-[#f0ba73] shrink-0" />
            )}
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              {isShop ? 'Магазин' : 'Награды'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onClose();
            }}
            aria-label="Закрыть"
            className="w-9 h-9 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-5 flex flex-col items-center text-center space-y-3.5">
          <div className="w-14 h-14 btn-chamfer-sm steel-recessed border-[#3c546b] flex items-center justify-center">
            <Wrench className="w-7 h-7 text-[#7fd0ea]" />
          </div>

          <div className="space-y-1">
            <h3 className="font-display text-lg font-bold uppercase tracking-[0.06em] text-[#f3f8fc]">
              В разработке
            </h3>
            <p className="text-xs text-[#9cb2c5]">
              Раздел откроется в следующем обновлении
            </p>
          </div>

          <RiftDivider className="w-full" />

          <GameButton
            variant="emerald"
            size="md"
            withOrnaments
            onClick={() => {
              sound.playUiClick();
              onClose();
            }}
            className="w-full sm:w-auto sm:min-w-[160px]"
          >
            Понятно
          </GameButton>
        </div>
      </div>
    </div>
  );
};

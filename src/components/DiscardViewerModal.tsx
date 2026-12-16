import React from 'react';
import { CardDefinition } from '../types/game';
import { CardView } from './CardView';
import { CornerRivets, LedCounter } from './TacticalChrome';
import { X, Skull } from 'lucide-react';
import { sound } from '../utils/sound';

interface DiscardViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  cards: CardDefinition[];
  onInspectCard?: (card: CardDefinition) => void;
}

export const DiscardViewerModal: React.FC<DiscardViewerModalProps> = ({
  isOpen,
  onClose,
  title,
  cards,
  onInspectCard,
}) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={onClose}
      className="fixed inset-0 z-50 bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-[85dvh] sm:max-w-2xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        <header className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Skull className="w-4 h-4 text-[#e3655b] shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-bold text-[#eef5fb] uppercase tracking-[0.06em] truncate">
              {title}
            </h2>
            <LedCounter value={cards.length} size="xs" minDigits={2} />
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onClose();
            }}
            aria-label="Закрыть"
            className="w-9 h-9 landscape-sm:w-7 landscape-sm:h-7 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        <div className="p-2.5 sm:p-4 flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="steel-recessed steel-scrollbar rounded-[4px] overflow-y-auto flex-1 p-3 sm:p-4">
            {cards.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#90a6ba]">
                Потерь нет
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 justify-items-center">
                {cards.map((card, idx) => (
                  <CardView
                    key={`${card.id}-${idx}`}
                    card={card}
                    size="sm"
                    onClick={onInspectCard ? () => onInspectCard(card) : undefined}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

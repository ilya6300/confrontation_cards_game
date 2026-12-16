import React from 'react';
import { CardDefinition } from '../types/game';
import { CardView } from './CardView';
import { GameButton } from './GameButton';
import { CornerRivets } from './TacticalChrome';
import { Sparkles, ArrowRightLeft } from 'lucide-react';

interface CardSwapModalProps {
  isOpen: boolean;
  title: string;
  description: string;
  cards: CardDefinition[];
  onSelectCard: (card?: CardDefinition) => void;
  skipButtonText?: string;
}

export const CardSwapModal: React.FC<CardSwapModalProps> = ({
  isOpen,
  title,
  description,
  cards,
  onSelectCard,
  skipButtonText = 'Пропустить',
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden">
      <div className="relative w-full h-dvh sm:h-auto sm:max-h-[90dvh] sm:max-w-2xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#45647c] overflow-hidden flex flex-col">
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 sm:w-5 sm:h-5 text-[#84d2ea] shrink-0" />
            <div className="min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold text-[#eef5fb] uppercase tracking-[0.06em] truncate">
                {title}
              </h2>
              {description && (
                <p className="text-[11px] text-[#9bb2c7] truncate">{description}</p>
              )}
            </div>
          </div>
          <span className="font-led text-xs text-[#84d2ea] tabular-nums shrink-0">
            {cards.length}
          </span>
        </header>

        {/* Scrollable Multi-Row Cards Grid */}
        <div className="flex-1 min-h-0 p-2.5 sm:p-4 flex flex-col overflow-hidden">
          <div className="steel-recessed border-[#2a3a4a] steel-scrollbar rounded-[4px] flex-1 min-h-0 overflow-y-auto p-3 sm:p-4">
            {cards.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[#90a6ba]">
                Нет доступных карт
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 justify-items-center">
                {cards.map((card) => (
                  <div
                    key={card.id}
                    className="transform hover:scale-[1.03] transition-transform"
                  >
                    <CardView
                      card={card}
                      size="sm"
                      onClick={() => onSelectCard(card)}
                    />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Fixed Thumb-Zone Footer */}
        <footer className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex justify-center">
          <GameButton
            variant="secondary"
            size="md"
            onClick={() => onSelectCard(undefined)}
            className="w-full sm:w-auto sm:min-w-[220px]"
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>{skipButtonText}</span>
          </GameButton>
        </footer>
      </div>
    </div>
  );
};

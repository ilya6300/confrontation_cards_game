import React, { useEffect } from 'react';
import { getCardById } from '../data/cards';
import { cardLevelToStyleTier } from '../data/cosmetics';
import { LevelUpRewardSummary } from '../utils/economy';
import { CardView } from './CardView';
import { AmethystIcon, CreditHoloIcon } from './CurrencyIcons';
import { GameButton } from './GameButton';
import { CornerRivets } from './TacticalChrome';
import { ArrowRight, Award, Sparkles, X } from 'lucide-react';
import { sound } from '../utils/sound';

interface LevelUpModalProps {
  reward: LevelUpRewardSummary | null;
  onClose: () => void;
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({ reward, onClose }) => {
  useEffect(() => {
    if (!reward) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [reward, onClose]);

  if (!reward) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Новый уровень командира"
      onClick={onClose}
      className="fixed inset-0 z-[95] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:max-w-xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#d6a34c]/80 overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-4 py-1.5 bg-gradient-to-b from-[#2b2416] via-[#1a1813] to-[#11151b] border-b border-[#5e4724] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-4 h-4 sm:w-5 sm:h-5 text-[#f4c27a] shrink-0" />
            <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.06em] text-[#fdf2d9] truncate">
              Новый уровень
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onClose();
            }}
            aria-label="Закрыть"
            className="w-8 h-8 landscape-sm:w-7 landscape-sm:h-7 rounded-[4px] bg-[#1b1812] hover:bg-[#2a2319] border border-[#5e4724] hover:border-[#f4c27a] flex items-center justify-center text-[#f7e7c8] transition-colors cursor-pointer shrink-0 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </header>

        {/* Compact Unboxed Level & Resource Strip (Non-scrolling) */}
        <div className="shrink-0 px-3 sm:px-4 py-2 landscape-sm:py-1.5 border-b border-[#253545] bg-[#0a1017]/80 flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5">
          <div className="inline-flex items-center gap-1.5 font-led tabular-nums">
            <span className="text-sm sm:text-base font-bold text-[#9cb4c8]">
              LVL {reward.previousLevel}
            </span>
            <ArrowRight className="w-3.5 h-3.5 text-[#f4c27a]" />
            <span className="text-base sm:text-lg font-extrabold text-[#f7ce76]">
              LVL {reward.newLevel}
            </span>
          </div>

          <div className="flex items-center gap-4 font-led text-sm sm:text-base font-bold tabular-nums">
            <span className="inline-flex items-center gap-1.5 text-[#9de6fc]">
              <CreditHoloIcon className="w-4 h-3 shrink-0" />
              <span>+{reward.totalCredits.toLocaleString('ru-RU')}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 text-[#e9d5ff]">
              <AmethystIcon className="w-3.5 h-3.5 shrink-0" />
              <span>+{reward.totalAmethysts.toLocaleString('ru-RU')}</span>
            </span>
          </div>
        </div>

        {/* Scrollable Cards Grid (only scrolls when >1 row) */}
        <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar px-3 sm:px-4 py-2.5 landscape-sm:py-2 text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.08em] text-[#f4c27a]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Карты · {reward.cards.length}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 justify-items-center">
            {reward.cards.map((drop, idx) => {
              const card = getCardById(drop.cardId);
              if (!card) return null;
              return (
                <div
                  key={`${drop.cardId}-${idx}`}
                  className="w-full max-w-[138px] flex flex-col items-center gap-1"
                >
                  <CardView
                    card={card}
                    size="sm"
                    overrideTier={cardLevelToStyleTier(drop.newLevel)}
                  />
                  <div className="w-full font-display text-[11px] font-semibold text-[#eef5fb] truncate leading-tight">
                    {card.name}
                  </div>
                  <div
                    className={`text-[10px] font-led tabular-nums leading-tight ${
                      drop.unlockedNewCard
                        ? 'text-[#5ce6b0]'
                        : drop.wasMaxLevel
                        ? 'text-[#f4c27a]'
                        : 'text-[#7fd0ea]'
                    }`}
                  >
                    {drop.unlockedNewCard
                      ? 'Новая'
                      : drop.wasMaxLevel
                      ? `Макс. +${drop.bonusCredits}`
                      : `+1 (${drop.copiesAfter}/${drop.requiredForNext ?? 0})`}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Fixed Thumb-Zone Footer */}
        <footer className="shrink-0 px-3 sm:px-4 py-2 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex justify-center">
          <GameButton
            variant="emerald"
            size="md"
            withOrnaments
            onClick={() => {
              sound.playSelect();
              onClose();
            }}
            className="w-full sm:w-auto sm:min-w-[220px]"
          >
            <span>Забрать</span>
          </GameButton>
        </footer>
      </div>
    </div>
  );
};

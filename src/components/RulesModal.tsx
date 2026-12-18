import React, { useState } from 'react';
import { X, ShieldAlert, Swords, Zap, RefreshCw, Skull, Shield } from 'lucide-react';
import { CARD_TYPE_NAMES } from '../data/cards';
import { CardType } from '../types/game';
import { GameButton } from './GameButton';
import { CornerRivets } from './TacticalChrome';
import { sound } from '../utils/sound';

interface RulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

type RulesTabId = 'basics' | 'stats' | 'mechanics';

const CARD_TYPE_HINTS: Record<CardType, string> = {
  creature: 'Люди, техника, духи и монстры',
  magic: 'Заклинания и приказы (обычно 1 раз)',
  virus: 'Игнорирует защиту от магии и броню',
};

export const RulesContent: React.FC<{ className?: string }> = ({
  className = '',
}) => {
  const [activeTab, setActiveTab] = useState<RulesTabId>('basics');

  return (
    <div className={`flex-1 min-h-0 flex flex-col overflow-hidden ${className}`}>
      {/* Fixed 3-Tab Navigation */}
      <nav className="shrink-0 px-3 sm:px-5 py-2 bg-[#0b1219] border-b border-[#243444] grid grid-cols-3 gap-1.5">
        {[
          { id: 'basics' as const, label: 'Основы', icon: Swords },
          { id: 'stats' as const, label: 'Параметры', icon: Shield },
          { id: 'mechanics' as const, label: 'Механики', icon: RefreshCw },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveTab(tab.id);
              }}
              className={`h-9 sm:h-10 landscape-sm:h-8 px-2 rounded-[4px] border flex items-center justify-center gap-1.5 font-display text-[11px] sm:text-xs font-bold uppercase tracking-[0.05em] transition-all cursor-pointer ${
                active
                  ? 'bg-gradient-to-b from-[#173647] to-[#0f232e] border-[#66e6d6] text-[#eefaff] shadow-[0_0_12px_rgba(77,226,207,0.2)]'
                  : 'bg-[#0e151d] border-[#293847] text-[#9bb2c7] hover:text-[#eef5fb]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{tab.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-3 sm:p-5 space-y-3.5 text-xs sm:text-sm text-[#c3d5e3] leading-relaxed font-sans">
        {activeTab === 'basics' && (
          <>
            <div className="p-3 sm:p-4 rounded-[5px] bg-[#191114] border border-[#542c32] space-y-2">
              <h3 className="font-display font-semibold text-[#f27c74] text-xs sm:text-sm uppercase tracking-[0.06em] flex items-center gap-2">
                <Skull className="w-4 h-4 text-[#eb5757]" />
                <span>Условия победы</span>
              </h3>
              <p className="text-[#dce5ee]">
                Игрок проигрывает, если в начале хода у него не осталось карт в руке. Лимит боя — 12 ходов (побеждает сторона с большим числом карт в руке и на столе).
              </p>
              <div className="pt-2 border-t border-[#422328] grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                <div>
                  <strong className="text-[#8ad1ea]">Битва:</strong> колода из 15 карт (без дублей).
                </div>
                <div>
                  <strong className="text-[#f0ba73]">Куча-мала:</strong> все карты выбранной расы.
                </div>
              </div>
            </div>

            <div className="p-3 sm:p-4 rounded-[5px] steel-recessed space-y-2">
              <h3 className="font-display font-semibold text-[#eef5fb] text-xs sm:text-sm uppercase tracking-[0.06em] flex items-center gap-2">
                <Swords className="w-4 h-4 text-[#e08552]" />
                <span>Порядок хода</span>
              </h3>
              <ol className="list-decimal list-inside space-y-1.5 text-[#c3d5e3]">
                <li>Оба игрока тайно ставят до <strong className="text-[#f3f8fc]">3 карт</strong>.</li>
                <li>Карты вскрываются и ходят по <strong className="text-[#ff6459]">инициативе ⚡</strong> сверху вниз.</li>
                <li><strong className="text-[#f0736b]">Уничтоженная</strong> карта уходит в сброс и не бьёт.</li>
                <li><strong className="text-[#eba05e]">Отключённая</strong> пропускает ход и теряет уворот.</li>
                <li>Выжившие существа возвращаются в руку с накопленной усталостью и текущим состоянием брони.</li>
                <li>Одноразовые заклинания после хода уходят в сброс.</li>
              </ol>
            </div>
          </>
        )}

        {activeTab === 'stats' && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {(Object.entries(CARD_TYPE_NAMES) as [CardType, string][]).map(
                ([typeKey, ruName]) => (
                  <div
                    key={typeKey}
                    className="p-2.5 rounded-[4px] steel-recessed flex flex-col justify-between gap-1"
                  >
                    <span className="font-display font-semibold text-[#eef5fb] uppercase">
                      {ruName}
                    </span>
                    <span className="text-[11px] text-[#9cb2c7] leading-snug">
                      {CARD_TYPE_HINTS[typeKey]}
                    </span>
                  </div>
                )
              )}
            </div>

            <div className="p-3 rounded-[4px] bg-[#1a1610] border border-[#6e5229] space-y-1">
              <div className="font-display font-semibold text-[#f7dca8] uppercase text-xs">
                Броня (переносится между боями)
              </div>
              <p className="text-[11px] sm:text-xs text-[#d6c9b4]">
                Армия, Полицейский, Танк, Боевая церковь, Экзо-отряд, Боевые роботы, Каменный голем, Горгулья, Демон и тяжёлые кибер-юниты имеют броню (1). Обычный удар снимает 1 единицу брони до конца боя; при 0 цель добивается. Заклинания урона и бронебойные карты игнорируют броню.
              </p>
            </div>

            <div className="p-3 rounded-[4px] bg-[#181224] border border-[#5b3d85] space-y-1">
              <div className="font-display font-semibold text-[#e9d5ff] uppercase text-xs">
                Уворот
              </div>
              <p className="text-[11px] sm:text-xs text-[#d2c3eb]">
                Призрак и Злой дух — 85%, Экзо-отряд — 75%. Инквизитор, Молитва, Боевая церковь, Астральный охотник и заклинания Тёмной стороны бьют без промаха. Электро-ловушка снимает уворот.
              </p>
            </div>

            <div className="p-3 rounded-[4px] steel-recessed border-[#634c29] space-y-1">
              <div className="font-display font-semibold text-[#fbbf24] uppercase text-xs flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5" />
                <span>Усталость</span>
              </div>
              <p className="text-[11px] sm:text-xs text-[#c3d5e3]">
                Выход подряд без отдыха даёт −1 к рангу, −15 к инициативе и −15% к увороту за каждый лишний бой. Отдых 1 ход в руке полностью снимает усталость.
              </p>
            </div>
          </>
        )}

        {activeTab === 'mechanics' && (
          <div className="p-3 sm:p-4 rounded-[5px] steel-recessed">
            <ul className="space-y-2.5 text-xs text-[#c3d5e3]">
              <li>
                <strong className="text-[#f0c06c]">Выбор целей:</strong>{' '}
                Инициатива ≥ 200 и точечные карты бьют 1 цель; базовые отряды ниже 200 — до 2 целей по наивысшему рангу. Карты без промаха в приоритете бьют по целям с уворотом.
              </li>
              <li>
                <strong className="text-[#f0c06c]">Ауры и блокировки:</strong>{' '}
                Защита от магии (Инженер, Учёный, Ведьма) и блокировка способности (Снайпер, Боевая церковь, Паразит) спадают сразу после гибели наложившего существа.
              </li>
              <li>
                <strong className="text-[#e68e55]">Артиллерист:</strong> на своём ходу превращается в «Артиллерию» и уничтожает всех существ на столе (своих и вражеских), игнорируя броню и защиту.
              </li>
              <li>
                <strong className="text-[#7ccce6]">Подмена и призыв:</strong>{' '}
                «Вызвать резервы» призывает существо «Резервы» (ранг 5); «Холодный расчёт» и «Пространственный Сдвиг» меняют себя на существо из руки; «Заклинатель» призывает Беса или Злого духа.
              </li>
              <li>
                <strong className="text-[#5ce6b0]">Киберпришельцы:</strong>{' '}
                «Ядро Восстановления» снимает усталость и штрафы ранга/инициативы со всех союзников в текущем бою; «Фазовая маскировка» даёт союзнику 50% уворота.
              </li>
            </ul>
          </div>
        )}
      </div>
    </div>
  );
};

export const RulesModal: React.FC<RulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Правила игры"
      onClick={onClose}
      className="fixed inset-0 z-[85] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-[88dvh] sm:max-w-2xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <ShieldAlert className="w-4 h-4 sm:w-5 sm:h-5 text-[#e3655b] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg font-bold text-[#eef5fb] tracking-[0.06em] uppercase truncate">
              Правила
            </h2>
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

        <RulesContent />

        {/* Fixed Thumb-Zone Footer */}
        <footer className="shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex justify-end">
          <GameButton
            variant="primary"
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
        </footer>
      </div>
    </div>
  );
};

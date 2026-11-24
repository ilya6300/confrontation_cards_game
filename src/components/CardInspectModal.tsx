import React, { useEffect } from 'react';
import { CardDefinition, CardType } from '../types/game';
import { getCardById } from '../data/cards';
import { GameButton } from './GameButton';
import { CornerRivets, LedCounter } from './TacticalChrome';
import { CardArtSyncOverlay } from './CardArtSyncOverlay';
import {
  Check,
  X,
  Shield,
  ShieldAlert,
  Wind,
  ZapOff,
  Ban,
  Skull,
  LogOut,
  ArrowDown,
  BrainCircuit,
  Plus,
  Minus,
} from 'lucide-react';

export interface InspectBattleStatus {
  currentRank: number;
  currentInitiative?: number;
  currentArmor?: number;
  currentDodge?: number;
  isDestroyed: boolean;
  isDisabled: boolean;
  isCancelled: boolean;
  isHypnotized?: boolean;
  isEvacuated?: boolean;
  protectedAgainst: CardType[];
}

export interface CardInspectModalState {
  card: CardDefinition;
  mode: 'hand_select' | 'inspect';
  ownerId?: 'player1' | 'player2';
  ownerLabel?: string;
  battleStatus?: InspectBattleStatus;
  showRuleDetails?: boolean;
}

export interface CardInspectDeckAction {
  isInDeck: boolean;
  isDeckFull: boolean;
  deckCount: number;
  maxDeckSize: number;
  onToggle: () => void;
}

interface CardInspectModalProps {
  inspectState: CardInspectModalState | null;
  isSelected?: boolean;
  selectedCount?: number;
  maxSelectable?: number;
  deckAction?: CardInspectDeckAction;
  onConfirmSelect?: () => void;
  onClose: () => void;
}

const THREAT_LABELS: Record<CardType, string> = {
  magic: 'Заклинаний',
  virus: 'Вируса',
  creature: 'Существ',
};

const TYPE_LABELS_SINGULAR: Record<CardType, string> = {
  magic: 'Заклинание',
  virus: 'Вирус',
  creature: 'Существо',
};

export const CardInspectModal: React.FC<CardInspectModalProps> = ({
  inspectState,
  isSelected = false,
  selectedCount = 0,
  maxSelectable = 3,
  deckAction,
  onConfirmSelect,
  onClose,
}) => {
  useEffect(() => {
    if (!inspectState) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [inspectState, onClose]);

  if (!inspectState) return null;

  const { card, mode, ownerLabel, battleStatus, showRuleDetails } = inspectState;
  const canonicalCard = getCardById(card.id) ?? card;
  const frontImage = canonicalCard.image ?? card.image;
  const isHandSelect = mode === 'hand_select';
  const limitReached = !isSelected && selectedCount >= maxSelectable;
  const isRankReduced =
    battleStatus !== undefined && battleStatus.currentRank < canonicalCard.rank;
  const isInitiativeReduced =
    battleStatus?.currentInitiative !== undefined &&
    battleStatus.currentInitiative < canonicalCard.initiative;

  const canonicalArmor = canonicalCard.armor ?? 0;
  const liveArmor =
    battleStatus?.currentArmor !== undefined
      ? battleStatus.currentArmor
      : card.armor ?? 0;
  const isArmorTemporarilyStripped =
    canonicalArmor > 0 && liveArmor === 0 && (card.armor ?? 0) > 0;
  const isArmorDamaged = canonicalArmor > 0 && liveArmor < canonicalArmor;
  const showArmorBadge = canonicalArmor > 0 || liveArmor > 0;

  const canonicalDodge = canonicalCard.dodge ?? 0;
  const liveDodge =
    battleStatus?.currentDodge !== undefined
      ? battleStatus.currentDodge
      : card.dodge ?? 0;
  const isDodgeStripped = canonicalDodge > 0 && liveDodge <= 0;
  const showDodgeBadge = canonicalDodge > 0 || liveDodge > 0;

  const hasBattleBadges = Boolean(
    showArmorBadge ||
      showDodgeBadge ||
      (battleStatus &&
        (isRankReduced ||
          isInitiativeReduced ||
          battleStatus.protectedAgainst.length > 0 ||
          battleStatus.isHypnotized ||
          battleStatus.isDisabled ||
          battleStatus.isCancelled ||
          battleStatus.isDestroyed ||
          battleStatus.isEvacuated))
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
      onClick={onClose}
      className="fixed inset-0 z-[60] bg-[#06080b]/90 backdrop-blur-md flex flex-col items-center justify-center p-3 sm:p-5 gap-3 sm:gap-4"
    >
      {/* Top-right Quick Close Button */}
      <div className="fixed top-3 right-3 sm:top-5 sm:right-5 z-20">
        <GameButton
          variant="secondary"
          size="sm"
          onClick={onClose}
          title="Закрыть просмотр"
        >
          <X className="w-4 h-4" />
        </GameButton>
      </div>

      {/* Main Content Container (stops backdrop click propagation) */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center justify-center gap-3 sm:gap-4 max-w-full max-h-full animate-card-inspect landscape-inspect-layout"
      >
        {/* Owner & Live Battlefield Status Strip */}
        {(ownerLabel || hasBattleBadges) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 max-w-[92vw] text-xs">
            {ownerLabel && (
              <span className="px-3 py-1 rounded-[3px] steel-bar font-display font-semibold uppercase tracking-[0.08em] text-[11px] sm:text-xs text-[#ece2d3]">
                {ownerLabel}
              </span>
            )}
            {showArmorBadge && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] border text-[11px] font-semibold ${
                  liveArmor === 0
                    ? 'bg-[#281012]/95 border-[#d64a42] text-[#fca5a5]'
                    : isArmorDamaged
                    ? 'bg-[#2a1a0d]/95 border-[#e5923e] text-[#fde68a]'
                    : 'bg-[#1a1812]/95 border-[#d49a45] text-[#f7dca8]'
                }`}
              >
                {isArmorDamaged ? (
                  <ShieldAlert className="w-3 h-3" />
                ) : (
                  <Shield className="w-3 h-3" />
                )}
                {liveArmor === 0
                  ? isArmorTemporarilyStripped
                    ? `Броня снята до конца боя (0/${canonicalArmor})`
                    : `Броня полностью пробита (0/${canonicalArmor})`
                  : isArmorDamaged
                  ? `Броня: ${liveArmor}/${canonicalArmor}`
                  : `Броня: ${liveArmor}`}
              </span>
            )}
            {showDodgeBadge && (
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] border text-[11px] font-semibold ${
                  isDodgeStripped
                    ? 'bg-[#1e1816]/95 border-[#756861] text-[#b8aca4]'
                    : 'bg-[#1d142c]/95 border-[#9f75e8] text-[#e9d5ff]'
                }`}
              >
                <Wind className="w-3 h-3" />
                {isDodgeStripped ? 'Уворот снят (0%)' : `Уворот: ${liveDodge}%`}
              </span>
            )}
            {battleStatus && isRankReduced && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] led-readout border-[#ff5247] font-led text-[11px] font-bold">
                <ArrowDown className="w-3 h-3" />
                Ранг снижен: {battleStatus.currentRank} (был {canonicalCard.rank})
              </span>
            )}
            {battleStatus && isInitiativeReduced && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#2a121b]/95 border border-[#fb7185] text-[#fecdd3] font-led text-[11px] font-bold">
                <ArrowDown className="w-3 h-3" />
                Инициатива снижена: {battleStatus.currentInitiative} (была {canonicalCard.initiative})
              </span>
            )}
            {battleStatus?.protectedAgainst.map((threat, idx) => (
              <span
                key={`${threat}-${idx}`}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#0e2228]/95 border border-[#5cb9c7] text-[#d2eff3] text-[11px] font-semibold"
              >
                <Shield className="w-3 h-3 text-[#7ad4e2]" />
                Защита от {THREAT_LABELS[threat]}
              </span>
            ))}
            {battleStatus?.isHypnotized && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#340d1b]/95 border border-[#f43f5e] text-[#ffd9e2] text-[11px] font-semibold">
                <BrainCircuit className="w-3 h-3 text-[#fb7185]" />
                Под гипнозом — атакует союзников
              </span>
            )}
            {battleStatus?.isDisabled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#271810]/95 border border-[#d67a3e] text-[#f0d5be] text-[11px] font-semibold">
                <ZapOff className="w-3 h-3 text-[#e89458]" />
                Отключена (уворот не действует)
              </span>
            )}
            {battleStatus?.isCancelled && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#221229]/95 border border-[#b464d6] text-[#ead5f2] text-[11px] font-semibold">
                <Ban className="w-3 h-3 text-[#cc82eb]" />
                Способность заблокирована
              </span>
            )}
            {battleStatus?.isDestroyed && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#1d0a0c]/95 border border-[#c9383b] text-[#f0b4b0] font-display font-semibold uppercase tracking-[0.1em] text-[11px]">
                <Skull className="w-3.5 h-3.5 text-[#eb5757]" />
                Уничтожено
              </span>
            )}
            {battleStatus && !battleStatus.isDestroyed && battleStatus.isEvacuated && (
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[3px] bg-[#0d1f29]/95 border border-[#5cb9d6] text-[#cdeef8] font-display font-semibold uppercase tracking-[0.1em] text-[11px]">
                <LogOut className="w-3.5 h-3.5 text-[#7cd0eb]" />
                Эвакуирована
              </span>
            )}
          </div>
        )}

        {/* Full-Screen Card Artwork (exact native proportions, zero distortion) */}
        <div
          className={`relative card-art-container flex items-center justify-center shrink-0 ${
            isHandSelect
              ? 'inspect-card-select'
              : showRuleDetails
              ? 'inspect-card-rules'
              : 'inspect-card-full'
          }`}
        >
          <img
            src={frontImage}
            alt={canonicalCard.name}
            referrerPolicy="no-referrer"
            draggable={false}
            className={`w-full h-full object-contain block select-none pointer-events-none rounded-[7.5%/5.3%] ${
              isHandSelect && isSelected
                ? 'drop-shadow-[0_0_26px_rgba(92,199,212,0.75)]'
                : 'drop-shadow-[0_24px_50px_rgba(0,0,0,0.95)]'
            }`}
          />
          <CardArtSyncOverlay card={canonicalCard} />
          {isHandSelect && isSelected && (
            <div className="absolute -top-2.5 -left-2.5 z-10 btn-chamfer-sm bg-gradient-to-b from-[#2f7d87] to-[#17424a] text-[#effbfc] font-bold w-8 h-8 flex items-center justify-center text-sm shadow-xl border border-[#8ad8e3]">
              ✓
            </div>
          )}
        </div>

        {/* Bottom / Side Prompt, Rule Details & Action Buttons — Bolted Gunmetal Console */}
        <div className="flex flex-col items-center gap-2.5 landscape-sm:max-w-sm">
        {(ownerLabel || hasBattleBadges) && (
          <div className="hidden landscape-sm:flex flex-wrap items-center justify-center gap-1.5 text-xs">
            {ownerLabel && (
              <span className="px-2.5 py-0.5 rounded-[3px] steel-bar font-display font-semibold uppercase tracking-[0.08em] text-[11px] text-[#ece2d3]">
                {ownerLabel}
              </span>
            )}
          </div>
        )}
        {isHandSelect ? (
          <div className="relative w-full max-w-md px-5 py-3.5 landscape-sm:p-3.5 rounded-[6px] steel-plate flex flex-col items-center gap-2.5 text-center">
            <CornerRivets inset="sm" />
            <div className="space-y-1">
              <div className="font-display text-base sm:text-lg landscape-sm:text-sm font-semibold uppercase text-[#efe5d7] tracking-[0.07em]">
                {isSelected ? 'Убрать эту карту из выбора?' : 'Выбрать эту карту?'}
              </div>
              {limitReached && (
                <div className="text-[11px] sm:text-xs text-[#e89c6a]">
                  Уже выбрано максимум карт ({selectedCount}/{maxSelectable}). Сначала отмените одну из выбранных.
                </div>
              )}
              {isSelected && (
                <div className="flex items-center justify-center gap-2 text-[11px] text-[#9eb0bc]">
                  <span className="uppercase tracking-wider font-display">Выбрано карт</span>
                  <LedCounter value={`${selectedCount}/${maxSelectable}`} size="xs" />
                </div>
              )}
            </div>

            <div className="flex items-center justify-center gap-3 w-full pt-0.5">
              <GameButton
                variant={isSelected ? 'crimson' : 'emerald'}
                size="lg"
                withOrnaments
                disabled={limitReached}
                onClick={onConfirmSelect}
                className="flex-1 max-w-[195px]"
              >
                <Check className="w-4 h-4" />
                <span>Подтвердить</span>
              </GameButton>

              <GameButton
                variant="secondary"
                size="lg"
                onClick={onClose}
                className="flex-1 max-w-[145px]"
              >
                <X className="w-4 h-4" />
                <span>Нет</span>
              </GameButton>
            </div>
          </div>
        ) : showRuleDetails ? (
          <div className="relative w-full max-w-md px-4 py-3 landscape-sm:p-3 rounded-[6px] steel-plate flex flex-col items-center gap-2 text-center">
            <CornerRivets inset="sm" />
            <div className="font-led text-[11px] text-[#9eb0bd] uppercase tracking-[0.08em]">
              {TYPE_LABELS_SINGULAR[canonicalCard.type]} · Ранг {canonicalCard.rank} · ⚡{canonicalCard.initiative}
              {canonicalArmor > 0 ? ` · Броня ${canonicalArmor}` : ''}
              {canonicalDodge > 0 ? ` · Уворот ${canonicalDodge}%` : ''}
              {canonicalCard.isSingleUse ? ' · Одноразовая' : ''}
              {canonicalCard.isHiddenSpell ? ' · Скрытая' : ''}
            </div>
            <p className="text-xs sm:text-sm text-[#e5ddd1] leading-snug">
              {canonicalCard.description}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2 pt-0.5 w-full">
              {deckAction && (
                <GameButton
                  variant={deckAction.isInDeck ? 'crimson' : 'emerald'}
                  size="sm"
                  withOrnaments
                  disabled={!deckAction.isInDeck && deckAction.isDeckFull}
                  onClick={() => {
                    deckAction.onToggle();
                    onClose();
                  }}
                >
                  {deckAction.isInDeck ? (
                    <>
                      <Minus className="w-3.5 h-3.5" />
                      <span>
                        Убрать из колоды ({deckAction.deckCount}/{deckAction.maxDeckSize})
                      </span>
                    </>
                  ) : deckAction.isDeckFull ? (
                    <span>
                      Колода полная ({deckAction.deckCount}/{deckAction.maxDeckSize})
                    </span>
                  ) : (
                    <>
                      <Plus className="w-3.5 h-3.5" />
                      <span>
                        Добавить в колоду ({deckAction.deckCount}/{deckAction.maxDeckSize})
                      </span>
                    </>
                  )}
                </GameButton>
              )}
              <GameButton variant="secondary" size="sm" onClick={onClose}>
                <X className="w-3.5 h-3.5" />
                <span>Закрыть</span>
              </GameButton>
            </div>
          </div>
        ) : (
          <GameButton variant="secondary" size="md" onClick={onClose}>
            <X className="w-4 h-4" />
            <span>Закрыть</span>
          </GameButton>
        )}
        </div>
      </div>
    </div>
  );
};

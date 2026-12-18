import React, { useEffect, useState } from 'react';
import { CardDefinition, CardType } from '../types/game';
import { getCardById, getCardInitiativeForTier } from '../data/cards';
import { GameButton } from './GameButton';
import { CornerRivets, LedCounter } from './TacticalChrome';
import { CardArtSyncOverlay, getCardFrameStyle } from './CardArtSyncOverlay';
import { CardVisualFxOverlay } from './CardVisualFxOverlay';
import { CardSkinCarousel } from './CardSkinCarousel';
import { useGameSettings } from '../utils/settings';
import { getCardBackBySide } from '../data/cardBacks';
import {
  CARD_STYLE_TIERS,
  CardLevel,
  CardStyleTier,
  cardLevelToStyleTier,
  getCardBackSkinById,
  getCardSkinById,
} from '../data/cosmetics';
import {
  getCardStyleState,
  getCardUpgradeCheck,
  getUnlockSourceLabel,
  isCardUnlocked,
  upgradeCardStyleTier,
  useEconomy,
} from '../utils/economy';
import { AmethystIcon, CreditHoloIcon } from './CurrencyIcons';
import { sound } from '../utils/sound';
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
  Flame,
  Lock,
  Sparkles,
} from 'lucide-react';

export interface InspectBattleStatus {
  currentRank: number;
  currentInitiative?: number;
  currentArmor?: number;
  currentDodge?: number;
  fatigueLevel?: number;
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
  trainingLockNote?: string;
  overrideTier?: CardStyleTier;
  overrideSkinId?: string;
  isFaceDown?: boolean;
  overrideBackSkinId?: string;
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
  zIndexClassName?: string;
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
  zIndexClassName = 'z-[60]',
  onConfirmSelect,
  onClose,
}) => {
  const { showStatHints } = useGameSettings();
  const economy = useEconomy();
  const [focusedSkinId, setFocusedSkinId] = useState<string>('base');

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

  useEffect(() => {
    if (!inspectState) return;
    const canonical = getCardById(inspectState.card.id) ?? inspectState.card;
    const st = getCardStyleState(economy, canonical.id);
    setFocusedSkinId(
      inspectState.ownerId === 'player2' ? 'base' : st.equippedSkinId
    );
    // Sync focused skin only when the inspected card or owner changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inspectState?.card.id, inspectState?.ownerId]);

  if (!inspectState) return null;

  const {
    card,
    mode,
    ownerId,
    ownerLabel,
    battleStatus,
    showRuleDetails,
    trainingLockNote,
  } = inspectState;
  const canonicalCard = getCardById(card.id) ?? card;
  const isEnemyInspect = ownerId === 'player2';
  const isUnlockedCard = isEnemyInspect
    ? true
    : isCardUnlocked(economy, canonicalCard.id);
  const unlockSourceLabel = getUnlockSourceLabel(canonicalCard.id);
  const styleState = getCardStyleState(economy, canonicalCard.id);
  const effectiveTier: CardStyleTier =
    inspectState.overrideTier !== undefined
      ? inspectState.overrideTier
      : isEnemyInspect
      ? 0
      : styleState.tier;
  const isHandSelect = mode === 'hand_select';
  const isSkinWardrobeMode = !isEnemyInspect && !isHandSelect && Boolean(showRuleDetails);
  const isFaceDownInspect = Boolean(inspectState.isFaceDown);
  const backImage =
    (inspectState.overrideBackSkinId
      ? getCardBackSkinById(inspectState.overrideBackSkinId)?.image
      : undefined) ?? getCardBackBySide(canonicalCard.side);

  const previewSkin = getCardSkinById(
    canonicalCard.id,
    isEnemyInspect
      ? 'base'
      : isSkinWardrobeMode
      ? focusedSkinId
      : inspectState.overrideSkinId ?? styleState.equippedSkinId,
    canonicalCard.side
  );
  const useAltArt = Boolean(previewSkin.usesBlankAltFrame);
  const frontImage = previewSkin.image ?? canonicalCard.image ?? card.image;
  const isPreviewEquipped = previewSkin.id === styleState.equippedSkinId;

  const tierInfo = CARD_STYLE_TIERS[effectiveTier];
  const upgradeCheck = isEnemyInspect
    ? null
    : getCardUpgradeCheck(economy, canonicalCard.id);
  const requiredCopies = upgradeCheck?.requiredCopies ?? null;
  const requiredCredits = upgradeCheck?.requiredCredits ?? null;
  const canUpgradeCopies = Boolean(upgradeCheck?.canUpgrade);
  const upgradedInitiative = getCardInitiativeForTier(
    canonicalCard,
    effectiveTier
  );
  const nextInitiative =
    !isEnemyInspect && styleState.level < 4
      ? getCardInitiativeForTier(
          canonicalCard,
          cardLevelToStyleTier((styleState.level + 1) as CardLevel)
        )
      : null;
  const liveDisplayInitiative = battleStatus?.currentInitiative ?? upgradedInitiative;
  const limitReached = !isSelected && selectedCount >= maxSelectable;
  const isRankReduced =
    battleStatus !== undefined && battleStatus.currentRank < canonicalCard.rank;
  const isInitiativeReduced =
    battleStatus?.currentInitiative !== undefined &&
    battleStatus.currentInitiative < upgradedInitiative;

  const canonicalArmor = canonicalCard.armor ?? 0;
  const liveArmor =
    battleStatus?.currentArmor !== undefined
      ? battleStatus.currentArmor
      : card.armor ?? 0;
  const isArmorDamaged = canonicalArmor > 0 && liveArmor < canonicalArmor;
  const showArmorBadge = canonicalArmor > 0 || liveArmor > 0;

  const canonicalDodge = canonicalCard.dodge ?? 0;
  const liveDodge =
    battleStatus?.currentDodge !== undefined
      ? battleStatus.currentDodge
      : card.dodge ?? 0;
  const isDodgeStripped = canonicalDodge > 0 && liveDodge <= 0;
  const isDodgeReduced =
    canonicalDodge > 0 && liveDodge > 0 && liveDodge < canonicalDodge;
  const showDodgeBadge = canonicalDodge > 0 || liveDodge > 0;

  const liveFatigue = !canonicalCard.isSingleUse
    ? Math.max(0, battleStatus?.fatigueLevel ?? 0)
    : 0;

  const hasBattleBadges = Boolean(
    showArmorBadge ||
      (showStatHints &&
        (showDodgeBadge ||
          liveFatigue > 0 ||
          (battleStatus && (isRankReduced || isInitiativeReduced)))) ||
      (battleStatus &&
        (battleStatus.protectedAgainst.length > 0 ||
          battleStatus.isHypnotized ||
          battleStatus.isDisabled ||
          battleStatus.isCancelled ||
          battleStatus.isDestroyed ||
          battleStatus.isEvacuated))
  );

  // Mobile-Legends-inspired 2-column Skin Studio (Left fixed card preview + Right horizontal skin carousel)
  if (isSkinWardrobeMode) {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-label={card.name}
        onClick={onClose}
        className={`fixed inset-0 ${zIndexClassName} bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden`}
      >
        <div
          onClick={(e) => e.stopPropagation()}
          className="relative w-full h-dvh sm:h-[640px] sm:max-h-[92dvh] sm:max-w-4xl sm:rounded-[8px] steel-plate border-0 sm:border sm:border-[#34495e] flex flex-col overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.95)] animate-card-inspect"
        >
          {/* Compact Top Bar: Card Name + Balances + Square Close */}
          <header className="shrink-0 h-11 sm:h-12 px-3 sm:px-4 border-b border-[#263849] bg-[#0a1118]/95 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="font-display text-sm sm:text-base font-bold uppercase tracking-[0.06em] text-[#f2f7fc] truncate">
                {canonicalCard.name}
              </h2>
              <span className="hidden xs:inline font-led text-[10px] px-1.5 py-0.5 rounded-[3px] bg-[#101a24] border border-[#2a3d50] text-[#8db2cc] uppercase shrink-0">
                {TYPE_LABELS_SINGULAR[canonicalCard.type]}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <div className="flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#0d1620] border border-[#293d50] text-xs font-led font-bold text-[#c9ecfb] tabular-nums">
                <CreditHoloIcon className="w-3.5 h-2.5" />
                <span>{economy.credits.toLocaleString('ru-RU')}</span>
              </div>
              <div className="flex items-center gap-1 px-2 py-1 rounded-[4px] bg-[#160f24] border border-[#5b388a] text-xs font-led font-bold text-[#eedcff] tabular-nums">
                <AmethystIcon className="w-3.5 h-3.5" />
                <span>{economy.amethysts.toLocaleString('ru-RU')}</span>
              </div>
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  onClose();
                }}
                aria-label="Закрыть"
                className="w-8 h-8 rounded-[4px] bg-[#141e29]/95 hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </header>

          {/* 2-Column Body: Fixed Non-Scrolling Card Preview (Left) + Controls & Carousel (Right) */}
          <div className="flex-1 min-h-0 grid grid-cols-[42%_58%] sm:grid-cols-[40%_60%] overflow-hidden">
            {/* LEFT: Non-Scrolling Active Style Card Preview */}
            <div className="h-full min-h-0 overflow-hidden bg-[#060b11]/85 border-r border-[#223242] p-2 sm:p-4 flex flex-col items-center justify-center gap-2">
              <div className="relative flex items-center justify-center shrink-0 w-full max-w-[150px] sm:max-w-[240px] md:max-w-[265px] landscape-sm:max-w-[160px] aspect-[811/1142]">
                <div
                  style={getCardFrameStyle(canonicalCard.id, useAltArt)}
                  className="card-art-container relative shrink-0"
                >
                  <img
                    src={frontImage}
                    alt={canonicalCard.name}
                    referrerPolicy="no-referrer"
                    draggable={false}
                    className="w-full h-full object-fill block select-none pointer-events-none rounded-[7.5%/5.3%] drop-shadow-[0_20px_42px_rgba(0,0,0,0.95)]"
                  />
                  <CardArtSyncOverlay
                    card={canonicalCard}
                    useAltArt={useAltArt}
                    styleTier={effectiveTier}
                    displayInitiative={liveDisplayInitiative}
                    currentArmor={liveArmor}
                    currentDodge={liveDodge}
                    fatigueLevel={liveFatigue}
                    showSecondaryBadges={showStatHints}
                  />
                  <CardVisualFxOverlay
                    side={canonicalCard.side}
                    tier={effectiveTier}
                  />
                </div>
              </div>

              {/* Active / Preview Skin Status Caption */}
              <div className="w-full max-w-[260px] text-center space-y-0.5 shrink-0">
                <div className="flex items-center justify-center gap-1.5">
                  <span className="font-led text-[10px] font-bold uppercase text-[#9cc6e2]">
                    {previewSkin.rarityLabel}
                  </span>
                  <span className="font-led text-[10px] text-[#7fa0b8]">
                    · {isPreviewEquipped ? 'Активен' : 'Просмотр'}
                  </span>
                </div>
                <div className="font-display text-xs sm:text-sm font-bold text-[#eef5fb] truncate">
                  {previewSkin.title}
                </div>
                {(showArmorBadge || showDodgeBadge) && (
                  <div className="flex items-center justify-center gap-2 pt-0.5 text-[10px] sm:text-[11px] font-led font-bold tabular-nums">
                    {showArmorBadge && (
                      <span
                        title={`Броня: ${liveArmor}`}
                        className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#111922]/90 border border-[#d49a45]/75 text-[#f7dca8]"
                      >
                        <Shield className="w-3 h-3 shrink-0" />
                        <span>{liveArmor}</span>
                      </span>
                    )}
                    {showDodgeBadge && (
                      <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#1b1229]/90 border border-[#9f75e8]/75 text-[#e9d5ff]">
                        <Wind className="w-3 h-3 shrink-0" />
                        <span>Уворот {liveDodge}%</span>
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT: Non-Scrolling Level Upgrade + Circular Skin Carousel + Single-Row Buttons */}
            <div className="h-full min-h-0 overflow-hidden p-2 sm:p-3.5 flex flex-col gap-2">
              {/* Level & Upgrade Strip */}
              <div className="shrink-0 p-2 rounded-[5px] bg-[#0a1118]/90 border border-[#243547] flex flex-wrap items-center justify-between gap-2 text-xs">
                {!isUnlockedCard ? (
                  <div className="flex items-center gap-1.5 text-[#f0ba73]">
                    <Lock className="w-3.5 h-3.5 shrink-0" />
                    <span className="text-[11px]">
                      {unlockSourceLabel ?? 'Закрыта'}
                    </span>
                  </div>
                ) : (
                  <div className="flex flex-col">
                    <div className="flex items-center gap-1">
                      <Sparkles
                        className="w-3 h-3 shrink-0"
                        style={{ color: tierInfo.accentColor }}
                      />
                      <span className="font-led text-[11px] font-bold text-[#e5eef6] tabular-nums">
                        Ур.{styleState.level}/4
                      </span>
                    </div>
                    {nextInitiative !== null &&
                    requiredCopies !== null &&
                    requiredCredits !== null ? (
                      <span className="font-led text-[10px] text-[#6ee7b7] tabular-nums">
                        Копии {styleState.copies}/{requiredCopies} · ⚡
                        {upgradedInitiative}→{nextInitiative}
                      </span>
                    ) : (
                      <span className="font-led text-[10px] text-[#f4c27a] tabular-nums">
                        Макс. · ⚡{upgradedInitiative}
                      </span>
                    )}
                  </div>
                )}

                {isUnlockedCard &&
                  requiredCopies !== null &&
                  requiredCredits !== null &&
                  upgradeCheck && (
                    <GameButton
                      variant={canUpgradeCopies ? 'emerald' : 'secondary'}
                      size="xs"
                      disabled={!canUpgradeCopies}
                      onClick={() => {
                        const res = upgradeCardStyleTier(canonicalCard.id);
                        if (res.ok) sound.playChestOpen();
                      }}
                    >
                      <Sparkles className="w-3 h-3" />
                      <span className="tabular-nums">
                        {canUpgradeCopies
                          ? `Ур.${styleState.level + 1} · ${requiredCredits}`
                          : !upgradeCheck.hasEnoughCopies
                          ? `${styleState.copies}/${requiredCopies}`
                          : `${requiredCredits} кр.`}
                      </span>
                    </GameButton>
                  )}
              </div>

              {/* 3D Circular Skin Carousel + Single-Row Action Buttons */}
              <CardSkinCarousel
                card={canonicalCard}
                focusedSkinId={previewSkin.id}
                onSelectSkin={setFocusedSkinId}
                hideSkinTitle
                fillHeight
                footerRightSlot={
                  <>
                    {deckAction && (
                      <GameButton
                        variant={deckAction.isInDeck ? 'crimson' : 'emerald'}
                        size="xs"
                        withOrnaments
                        disabled={!deckAction.isInDeck && deckAction.isDeckFull}
                        onClick={() => {
                          deckAction.onToggle();
                          onClose();
                        }}
                        className="shrink-0"
                      >
                        {deckAction.isInDeck ? (
                          <>
                            <Minus className="w-3.5 h-3.5" />
                            <span>Убрать</span>
                          </>
                        ) : deckAction.isDeckFull ? (
                          <span>
                            {deckAction.deckCount}/{deckAction.maxDeckSize}
                          </span>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>В колоду</span>
                          </>
                        )}
                      </GameButton>
                    )}
                    <GameButton
                      variant="secondary"
                      size="xs"
                      onClick={onClose}
                      aria-label="Закрыть"
                      className="shrink-0"
                    >
                      {deckAction ? (
                        <>
                          <X className="w-3.5 h-3.5 sm:hidden" />
                          <span className="hidden sm:inline">Закрыть</span>
                        </>
                      ) : (
                        <span>Закрыть</span>
                      )}
                    </GameButton>
                  </>
                }
              />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={isFaceDownInspect ? ownerLabel ?? 'Рубашка карты' : card.name}
      onClick={onClose}
      className={`fixed inset-0 ${zIndexClassName} bg-[#04070c]/92 backdrop-blur-md flex flex-col items-center justify-center p-2.5 sm:p-5 overflow-hidden`}
    >
      {/* Top-right Unified Square Close Button */}
      <button
        type="button"
        onClick={() => {
          sound.playUiClick();
          onClose();
        }}
        aria-label="Закрыть"
        className="fixed top-2.5 right-2.5 sm:top-4 sm:right-4 z-20 w-9 h-9 rounded-[4px] bg-[#141e29]/95 hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer active:scale-95"
      >
        <X className="w-4 h-4" />
      </button>

      {/* Main Non-Scrolling View */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex flex-col items-center justify-center gap-2.5 sm:gap-3.5 max-w-full max-h-full animate-card-inspect landscape-inspect-layout"
      >
        {/* Clean Unboxed Battle Telemetry Strip */}
        {(ownerLabel || hasBattleBadges) && (
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-1 max-w-[92vw] px-3 py-1 rounded-[4px] bg-[#0a1017]/90 border border-[#283848] text-[11px] font-led tabular-nums">
            {ownerLabel && (
              <span className="font-display font-semibold uppercase tracking-[0.06em] text-[#eef5fb]">
                {ownerLabel}
              </span>
            )}
            {showArmorBadge && (
              <span
                title={`Броня: ${liveArmor}/${Math.max(canonicalArmor, liveArmor)}`}
                className={`inline-flex items-center gap-1 font-semibold ${
                  liveArmor === 0
                    ? 'text-[#fca5a5]'
                    : isArmorDamaged
                    ? 'text-[#fde68a]'
                    : 'text-[#f7dca8]'
                }`}
              >
                {isArmorDamaged ? (
                  <ShieldAlert className="w-3 h-3" />
                ) : (
                  <Shield className="w-3 h-3" />
                )}
                <span>
                  {liveArmor}/{Math.max(canonicalArmor, liveArmor)}
                </span>
              </span>
            )}
            {showStatHints && showDodgeBadge && (
              <span
                className={`inline-flex items-center gap-1 font-semibold ${
                  isDodgeStripped
                    ? 'text-[#9aa6b3]'
                    : isDodgeReduced
                    ? 'text-[#fde68a]'
                    : 'text-[#d8b4fe]'
                }`}
              >
                <Wind className="w-3 h-3" />
                <span>Уворот {liveDodge}%</span>
              </span>
            )}
            {showStatHints && liveFatigue > 0 && (
              <span className="inline-flex items-center gap-1 text-[#fde68a] font-bold">
                <Flame className="w-3 h-3 text-[#fbbf24]" />
                <span>
                  Уст×{liveFatigue} (−{liveFatigue}Р, −{liveFatigue * 15}⚡)
                </span>
              </span>
            )}
            {showStatHints && battleStatus && isRankReduced && (
              <span className="inline-flex items-center gap-0.5 text-[#ff736a] font-bold">
                <ArrowDown className="w-3 h-3" />
                <span>
                  Р:{battleStatus.currentRank} ({canonicalCard.rank})
                </span>
              </span>
            )}
            {showStatHints && battleStatus && isInitiativeReduced && (
              <span className="inline-flex items-center gap-0.5 text-[#fda4af] font-bold">
                <ArrowDown className="w-3 h-3" />
                <span>
                  ⚡{battleStatus.currentInitiative} ({upgradedInitiative})
                </span>
              </span>
            )}
            {battleStatus?.protectedAgainst.map((threat, idx) => (
              <span
                key={`${threat}-${idx}`}
                className="inline-flex items-center gap-1 text-[#7ad4e2] font-semibold"
              >
                <Shield className="w-3 h-3" />
                <span>Защита: {THREAT_LABELS[threat]}</span>
              </span>
            ))}
            {battleStatus?.isHypnotized && (
              <span className="inline-flex items-center gap-1 text-[#fb7185] font-semibold">
                <BrainCircuit className="w-3 h-3" />
                <span>Гипноз</span>
              </span>
            )}
            {battleStatus?.isDisabled && (
              <span className="inline-flex items-center gap-1 text-[#e89458] font-semibold">
                <ZapOff className="w-3 h-3" />
                <span>Откл.</span>
              </span>
            )}
            {battleStatus?.isCancelled && (
              <span className="inline-flex items-center gap-1 text-[#cc82eb] font-semibold">
                <Ban className="w-3 h-3" />
                <span>Блок</span>
              </span>
            )}
            {battleStatus?.isDestroyed && (
              <span className="inline-flex items-center gap-1 text-[#eb5757] font-semibold uppercase">
                <Skull className="w-3 h-3" />
                <span>Уничтожена</span>
              </span>
            )}
            {battleStatus &&
              !battleStatus.isDestroyed &&
              battleStatus.isEvacuated && (
                <span className="inline-flex items-center gap-1 text-[#7cd0eb] font-semibold uppercase">
                  <LogOut className="w-3 h-3" />
                  <span>Эвакуация</span>
                </span>
              )}
          </div>
        )}

        {/* Full-Screen Card Artwork */}
        <div
          className={`relative flex items-center justify-center shrink-0 ${
            isHandSelect ? 'inspect-card-select' : 'inspect-card-full'
          }`}
        >
          <div
            style={
              isFaceDownInspect
                ? undefined
                : getCardFrameStyle(canonicalCard.id, useAltArt)
            }
            className="card-art-container relative shrink-0"
          >
            {isFaceDownInspect ? (
              <img
                src={backImage}
                alt={ownerLabel ?? 'Рубашка карты'}
                referrerPolicy="no-referrer"
                draggable={false}
                className="w-full h-full object-cover block select-none pointer-events-none rounded-[7.5%/5.3%] drop-shadow-[0_24px_50px_rgba(0,0,0,0.95)]"
              />
            ) : (
              <>
                <img
                  src={frontImage}
                  alt={canonicalCard.name}
                  referrerPolicy="no-referrer"
                  draggable={false}
                  className={`w-full h-full object-fill block select-none pointer-events-none rounded-[7.5%/5.3%] ${
                    isHandSelect && isSelected
                      ? 'drop-shadow-[0_0_26px_rgba(92,199,212,0.75)]'
                      : 'drop-shadow-[0_24px_50px_rgba(0,0,0,0.95)]'
                  }`}
                />
                <CardArtSyncOverlay
                  card={canonicalCard}
                  muted={Boolean(battleStatus?.isDestroyed || battleStatus?.isEvacuated)}
                  useAltArt={useAltArt}
                  styleTier={effectiveTier}
                  displayInitiative={liveDisplayInitiative}
                  currentArmor={liveArmor}
                  currentDodge={liveDodge}
                  fatigueLevel={liveFatigue}
                  hideTacticalBadges={Boolean(
                    battleStatus?.isDestroyed || battleStatus?.isEvacuated
                  )}
                  showSecondaryBadges={showStatHints}
                />
                <CardVisualFxOverlay
                  side={canonicalCard.side}
                  tier={effectiveTier}
                />
              </>
            )}
            {isHandSelect && isSelected && (
              <div className="absolute -top-2.5 -left-2.5 z-10 btn-chamfer-sm bg-gradient-to-b from-[#2f7d87] to-[#17424a] text-[#effbfc] font-bold w-8 h-8 flex items-center justify-center text-sm shadow-xl border border-[#8ad8e3]">
                ✓
              </div>
            )}
          </div>
        </div>

        {/* Bottom / Side Thumb-Zone Console */}
        <div className="flex flex-col items-center gap-2 w-full max-w-md landscape-sm:max-w-sm">
          {isHandSelect ? (
            <div className="relative w-full px-4 py-3 landscape-sm:p-3 rounded-[6px] steel-plate flex flex-col items-center gap-2.5 text-center">
              <CornerRivets inset="sm" tone="rift" />
              <div className="w-full flex items-center justify-between gap-2">
                <span className="font-display text-sm sm:text-base font-bold uppercase text-[#eef5fb] tracking-[0.05em]">
                  {isSelected ? 'Убрать из слота?' : 'Выбрать в бой?'}
                </span>
                <LedCounter
                  value={`${selectedCount}/${maxSelectable}`}
                  size="xs"
                  className={limitReached ? 'border-[#d64a42]' : ''}
                />
              </div>

              <div className="flex items-center justify-center gap-2.5 w-full">
                <GameButton
                  variant={isSelected ? 'crimson' : 'emerald'}
                  size="lg"
                  withOrnaments
                  disabled={limitReached}
                  onClick={onConfirmSelect}
                  className="flex-1"
                >
                  <Check className="w-4 h-4" />
                  <span>{isSelected ? 'Убрать' : 'Выбрать'}</span>
                </GameButton>

                <GameButton
                  variant="secondary"
                  size="lg"
                  onClick={onClose}
                  className="flex-1 max-w-[130px]"
                >
                  <X className="w-4 h-4" />
                  <span>Отмена</span>
                </GameButton>
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center gap-2 w-full">
              {trainingLockNote && (
                <div className="w-full px-3 py-2 rounded-[5px] steel-plate border-[#916b32]/85 flex items-center gap-2 text-left">
                  <Lock className="w-4 h-4 text-[#f5b963] shrink-0" />
                  <span className="text-xs text-[#f2dfc0] leading-snug">
                    {trainingLockNote}
                  </span>
                </div>
              )}
              <GameButton
                variant="secondary"
                size="md"
                onClick={onClose}
                className="w-full sm:w-auto sm:min-w-[160px]"
              >
                <span>Закрыть</span>
              </GameButton>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

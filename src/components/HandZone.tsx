import React, { useState, useEffect, useRef, useMemo } from 'react';
import { CardDefinition, CardSide, CardType } from '../types/game';
import { getCardById } from '../data/cards';
import { CardView } from './CardView';
import { GameButton } from './GameButton';
import { LedCounter } from './TacticalChrome';
import { Skull, Eye, ArrowUpDown, Flame, Lock, Shield } from 'lucide-react';
import { getCardBackBySide } from '../data/cardBacks';
import { getCardBackSkinById } from '../data/cosmetics';
import { applyCardUpgradeToDefinition, useEconomy } from '../utils/economy';
import { sound } from '../utils/sound';
import { getFatiguedCardStats } from '../engine/effectProcessor';
import { useGameSettings } from '../utils/settings';

interface HandZoneProps {
  cards: CardDefinition[];
  selectedCardIds: string[];
  isSelectable: boolean;
  onToggleSelect?: (card: CardDefinition) => void;
  onDragToBattlefield?: (card: CardDefinition) => void;
  battlefieldDropRef?: React.RefObject<HTMLDivElement | null>;
  onDragOverBattlefieldChange?: (
    isOver: boolean,
    draggingCard: CardDefinition | null
  ) => void;
  canStageMore?: boolean;
  onInspectCard: (card: CardDefinition) => void;
  playerName: string;
  playerSide: CardSide;
  discardCount: number;
  discardCards?: CardDefinition[];
  onOpenDiscard: () => void;
  isBot?: boolean;
  isOpponent?: boolean;
  hideIdentity?: boolean;
  isCompactBattle?: boolean;
  hideSelectedFromFan?: boolean;
  fatigueByCardId?: Record<string, number>;
  recommendedCardIds?: string[];
  lockedOutCardIds?: string[];
  isPetBounce?: boolean;
  isPetBurned?: boolean;
  isPetImpactShake?: boolean;
}

type HandSortMode = 'default' | 'initiative' | 'rank';

const FILTER_LABELS: Record<CardType | 'all', string> = {
  all: 'Все',
  creature: 'Сущ.',
  magic: 'Закл.',
  virus: 'Вирус',
};

export const HandZone: React.FC<HandZoneProps> = ({
  cards,
  selectedCardIds,
  isSelectable,
  onToggleSelect,
  onDragToBattlefield,
  battlefieldDropRef,
  onDragOverBattlefieldChange,
  canStageMore = true,
  onInspectCard,
  playerName,
  playerSide,
  discardCount,
  discardCards = [],
  onOpenDiscard,
  isBot = false,
  isOpponent = false,
  hideIdentity = false,
  isCompactBattle = false,
  hideSelectedFromFan = false,
  fatigueByCardId = {},
  recommendedCardIds = [],
  lockedOutCardIds = [],
  isPetBounce = false,
  isPetBurned = false,
  isPetImpactShake = false,
}) => {
  const { showStatHints } = useGameSettings();
  const economy = useEconomy();
  const [inspectedCardId, setInspectedCardId] = useState<string | null>(null);
  const [typeFilter, setTypeFilter] = useState<CardType | 'all'>('all');
  const [sortMode, setSortMode] = useState<HandSortMode>('default');
  const [dragState, setDragState] = useState<{
    card: CardDefinition;
    x: number;
    y: number;
    isOverDropZone: boolean;
    isTouch: boolean;
  } | null>(null);
  const fanContainerRef = useRef<HTMLDivElement>(null);
  const didDragRef = useRef<boolean>(false);
  const didDragResetTimerRef = useRef<number | null>(null);
  const dragSessionRef = useRef<{
    card: CardDefinition;
    pointerId: number;
    startX: number;
    startY: number;
    active: boolean;
    isTouch: boolean;
  } | null>(null);
  const latestPropsRef = useRef({
    onDragToBattlefield,
    battlefieldDropRef,
    onDragOverBattlefieldChange,
    canStageMore,
    selectedCardIds,
    onToggleSelect,
  });
  latestPropsRef.current = {
    onDragToBattlefield,
    battlefieldDropRef,
    onDragOverBattlefieldChange,
    canStageMore,
    selectedCardIds,
    onToggleSelect,
  };
  const [containerWidth, setContainerWidth] = useState<number>(960);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: typeof window !== 'undefined' ? window.innerWidth : 1024,
    height: typeof window !== 'undefined' ? window.innerHeight : 768,
  });

  useEffect(() => {
    const el = fanContainerRef.current;
    if (!el) return;

    const updateSize = () => {
      setContainerWidth(el.clientWidth);
      setViewportSize({
        width: window.innerWidth,
        height: window.innerHeight,
      });
    };

    updateSize();

    const observer = new ResizeObserver(() => {
      updateSize();
    });
    observer.observe(el);
    window.addEventListener('resize', updateSize);

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateSize);
    };
  }, []);

  // Reset filter if filtered group becomes empty
  const availableTypes = useMemo(() => {
    const order: CardType[] = ['creature', 'magic', 'virus'];
    const present = new Set(cards.map((c) => c.type));
    return order.filter((t) => present.has(t));
  }, [cards]);

  useEffect(() => {
    if (typeFilter !== 'all' && !availableTypes.includes(typeFilter)) {
      setTypeFilter('all');
    }
  }, [typeFilter, availableTypes]);

  const isResistance = playerSide === 'resistance';
  const isCyberAliens = playerSide === 'cyber_aliens';
  const isIdentityHidden = isOpponent && hideIdentity;
  const viewportWidth = viewportSize.width;
  const viewportHeight = viewportSize.height;

  // Cancel active drag cleanly if player becomes unselectable (phase change / turn end)
  useEffect(() => {
    if (!isSelectable || isOpponent) {
      dragSessionRef.current = null;
      setDragState(null);
      latestPropsRef.current.onDragOverBattlefieldChange?.(false, null);
    }
  }, [isSelectable, isOpponent]);

  useEffect(() => {
    return () => {
      if (didDragResetTimerRef.current !== null) {
        window.clearTimeout(didDragResetTimerRef.current);
      }
      latestPropsRef.current.onDragOverBattlefieldChange?.(false, null);
    };
  }, []);

  const isPointInsideDropZone = (clientX: number, clientY: number): boolean => {
    const dropEl = latestPropsRef.current.battlefieldDropRef?.current;
    if (!dropEl) return false;
    const rect = dropEl.getBoundingClientRect();
    const pad = 20;
    return (
      clientX >= rect.left - pad &&
      clientX <= rect.right + pad &&
      clientY >= rect.top - pad &&
      clientY <= rect.bottom + pad
    );
  };

  useEffect(() => {
    if (!isSelectable || isOpponent) return;

    const handlePointerMove = (e: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;

      const dx = e.clientX - session.startX;
      const dy = e.clientY - session.startY;
      if (!session.active) {
        if (Math.hypot(dx, dy) < 12) return;
        session.active = true;
        didDragRef.current = true;
        setInspectedCardId(null);
      }

      const isOver = isPointInsideDropZone(e.clientX, e.clientY);
      latestPropsRef.current.onDragOverBattlefieldChange?.(isOver, session.card);
      setDragState({
        card: session.card,
        x: e.clientX,
        y: e.clientY,
        isOverDropZone: isOver,
        isTouch: session.isTouch,
      });
    };

    const finishDrag = (e: PointerEvent, isCancel: boolean) => {
      const session = dragSessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      dragSessionRef.current = null;

      if (session.active) {
        const isOver = !isCancel && isPointInsideDropZone(e.clientX, e.clientY);
        const {
          onDragToBattlefield: dropHandler,
          onToggleSelect: toggleHandler,
          canStageMore: stageAllowed,
          selectedCardIds: currentSelected,
        } = latestPropsRef.current;

        if (isOver && !currentSelected.includes(session.card.id)) {
          if (stageAllowed) {
            (dropHandler ?? toggleHandler)?.(session.card);
          } else {
            sound.playUiClick();
          }
        }

        didDragRef.current = true;
        if (didDragResetTimerRef.current !== null) {
          window.clearTimeout(didDragResetTimerRef.current);
        }
        didDragResetTimerRef.current = window.setTimeout(() => {
          didDragRef.current = false;
        }, 80);
      }

      latestPropsRef.current.onDragOverBattlefieldChange?.(false, null);
      setDragState(null);
    };

    const handlePointerUp = (e: PointerEvent) => finishDrag(e, false);
    const handlePointerCancel = (e: PointerEvent) => finishDrag(e, true);

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerCancel);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerCancel);
    };
  }, [isSelectable, isOpponent]);

  const handleCardPointerDown = (
    e: React.PointerEvent<HTMLDivElement>,
    card: CardDefinition
  ) => {
    if (isOpponent || !isSelectable) return;
    if (lockedOutCardIds.includes(card.id)) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    didDragRef.current = false;
    dragSessionRef.current = {
      card,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      active: false,
      isTouch: e.pointerType !== 'mouse',
    };
  };

  const handleCardClick = (card: CardDefinition) => {
    if (isOpponent) return;
    if (didDragRef.current) {
      didDragRef.current = false;
      return;
    }
    setInspectedCardId(null);
    onInspectCard(card);
  };

  const handleCardContextMenu = (e: React.MouseEvent, card: CardDefinition) => {
    if (isOpponent) return;
    e.preventDefault();
    setInspectedCardId(null);
    onInspectCard(card);
  };

  // Match actual rendered proportional CardView width (exact 811/1142 for both front & back)
  const getCardWidth = () => {
    const clampVal = (min: number, val: number, max: number) =>
      Math.max(min, Math.min(max, val));
    const CARD_RATIO = 811 / 1142;
    const isMobileLandscape = viewportWidth > viewportHeight && viewportHeight <= 540;

    if (isOpponent) {
      const h = isMobileLandscape
        ? isCompactBattle
          ? 36
          : 44
        : isCompactBattle
        ? viewportWidth >= 640
          ? 70
          : 54
        : viewportWidth >= 640
        ? 88
        : 64;
      return Math.round(h * CARD_RATIO);
    }

    if (isCompactBattle) {
      const h = isMobileLandscape
        ? clampVal(50, viewportHeight * 0.145, 72)
        : viewportWidth >= 640
        ? clampVal(104, viewportHeight * 0.14, 160)
        : clampVal(98, viewportHeight * 0.145, 124);
      return Math.round(h * CARD_RATIO);
    }

    const h = isMobileLandscape
      ? clampVal(86, viewportHeight * 0.245, 128)
      : viewportWidth >= 1024
      ? clampVal(200, viewportHeight * 0.3, 290)
      : viewportWidth >= 640
      ? clampVal(182, viewportHeight * 0.28, 258)
      : clampVal(138, viewportHeight * 0.225, 176);
    return Math.round(h * CARD_RATIO);
  };

  const effectiveCards = useMemo(() => {
    if (isOpponent) return cards;
    return cards.map((c) => applyCardUpgradeToDefinition(c, economy));
  }, [cards, isOpponent, economy]);

  const fanCards = useMemo(() => {
    const base =
      !isOpponent && hideSelectedFromFan
        ? effectiveCards.filter((c) => !selectedCardIds.includes(c.id))
        : effectiveCards;

    if (isOpponent) return base;

    const filtered =
      typeFilter === 'all' ? base : base.filter((c) => c.type === typeFilter);

    if (sortMode === 'initiative') {
      return [...filtered].sort((a, b) => {
        const sa = getFatiguedCardStats(a, fatigueByCardId[a.id] ?? 0);
        const sb = getFatiguedCardStats(b, fatigueByCardId[b.id] ?? 0);
        return sb.initiative !== sa.initiative
          ? sb.initiative - sa.initiative
          : sb.rank - sa.rank;
      });
    }
    if (sortMode === 'rank') {
      return [...filtered].sort((a, b) => {
        const sa = getFatiguedCardStats(a, fatigueByCardId[a.id] ?? 0);
        const sb = getFatiguedCardStats(b, fatigueByCardId[b.id] ?? 0);
        return sb.rank !== sa.rank ? sb.rank - sa.rank : sb.initiative - sa.initiative;
      });
    }
    return filtered;
  }, [
    effectiveCards,
    selectedCardIds,
    isOpponent,
    hideSelectedFromFan,
    typeFilter,
    sortMode,
    fatigueByCardId,
  ]);

  const cardWidth = getCardWidth();
  const total = fanCards.length;
  const usableWidth = Math.max(200, containerWidth - 28);
  const inspectedIndex = inspectedCardId
    ? fanCards.findIndex((c) => c.id === inspectedCardId)
    : -1;

  // Dynamic horizontal step so ALL cards fit cleanly inside viewport width without horizontal scroll
  const getStepMarginPx = (index: number): number => {
    if (index === 0 || total <= 1) return 0;

    const maxFittingStep = (usableWidth - 16 - cardWidth) / (total - 1);
    const desiredStep = isOpponent
      ? cardWidth * 0.72
      : total <= 3
      ? cardWidth + 10
      : total <= 5
      ? cardWidth * 0.88
      : cardWidth * 0.76;

    const actualStep = Math.max(14, Math.min(desiredStep, maxFittingStep));
    return Math.round(actualStep - cardWidth);
  };

  // Curved parabolic arc fan + neighbor-push fisheye spread on hover when cards overlap
  const getFanTransform = (index: number, isHighlighted: boolean) => {
    if (isHighlighted) {
      return 'translate3d(0, -18px, 0) rotate(0deg)';
    }

    const half = (total - 1) / 2;
    const t = total > 1 && half > 0 ? (index - half) / half : 0;
    const maxAngle = isOpponent ? 7 : total >= 9 ? 11 : total >= 5 ? 8 : 4;
    const maxDrop = isOpponent ? 7 : total >= 8 ? 16 : total >= 4 ? 9 : 3;

    const angle = total <= 1 ? 0 : Number((t * maxAngle).toFixed(2));
    const arcY = total <= 1 ? 0 : Math.round(t * t * maxDrop);

    // Neighbor-push spread when hovering a card in a crowded player hand
    let pushX = 0;
    if (!isOpponent && inspectedIndex >= 0 && inspectedIndex !== index && total >= 5) {
      const dist = Math.abs(index - inspectedIndex);
      const basePush = viewportWidth >= 640 ? 34 : 18;
      const decay = dist === 1 ? 1 : dist === 2 ? 0.58 : 0.32;
      pushX = Math.round(basePush * decay) * (index < inspectedIndex ? -1 : 1);
    }

    if (isOpponent) {
      return `translate3d(0, ${-arcY}px, 0) rotate(${-angle}deg)`;
    }
    return `translate3d(${pushX}px, ${arcY}px, 0) rotate(${angle}deg)`;
  };

  const inspectedCard = inspectedCardId
    ? effectiveCards.find((c) => c.id === inspectedCardId)
    : undefined;

  const lastDiscardedCard =
    discardCards.length > 0 ? discardCards[discardCards.length - 1] : undefined;
  const lastDiscardedImg = lastDiscardedCard
    ? getCardById(lastDiscardedCard.id)?.image ?? lastDiscardedCard.image
    : undefined;

  const topFactionHairline = isIdentityHidden
    ? 'bg-gradient-to-r from-transparent via-[#94a3b8]/65 to-transparent'
    : isResistance
    ? 'bg-gradient-to-r from-transparent via-[#67c2de]/70 to-transparent'
    : isCyberAliens
    ? 'bg-gradient-to-r from-transparent via-[#5ce6b0]/70 to-transparent'
    : 'bg-gradient-to-r from-transparent via-[#df5a47]/70 to-transparent';

  const cycleSort = () => {
    sound.playUiClick();
    setSortMode((prev) =>
      prev === 'default' ? 'initiative' : prev === 'initiative' ? 'rank' : 'default'
    );
  };

  const sortLabel =
    sortMode === 'initiative' ? '⚡ Иниц.' : sortMode === 'rank' ? 'Ранг' : 'Порядок';

  const renderLossesButton = () => (
    <GameButton
      variant="secondary"
      size="xs"
      onClick={onOpenDiscard}
      title="Открыть список выбывших карт (сброс)"
    >
      {lastDiscardedImg ? (
        <span className="w-3.5 h-4 rounded-[2px] overflow-hidden border border-[#d66a60]/70 shrink-0">
          <img
            src={lastDiscardedImg}
            alt=""
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-[50%_38%] scale-[1.55]"
          />
        </span>
      ) : (
        <Skull className="w-3.5 h-3.5 text-[#e36b62]" />
      )}
      <span>Потери: {discardCount}</span>
    </GameButton>
  );

  // OPPONENT COMPACT TOP HAND (classic CCG peeking card backs, exact 811/1142 aspect)
  if (isOpponent) {
    const equippedBackSkin = !isIdentityHidden
      ? getCardBackSkinById(economy.equippedCardBacksBySide[playerSide])
      : undefined;
    const backImg = isIdentityHidden
      ? getCardBackBySide(playerSide, true)
      : equippedBackSkin?.image ?? getCardBackBySide(playerSide, false);
    return (
      <div className="w-full shrink-0 flex flex-col items-center overflow-visible">
        <div className="relative w-full steel-bar rounded-[4px] flex items-center justify-between gap-2 px-3 py-1.5 landscape-sm:py-0.5 landscape-sm:px-2 text-xs overflow-hidden">
          <span
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] ${topFactionHairline}`}
          />
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display font-semibold uppercase tracking-[0.06em] text-[#eef5fb] truncate landscape-sm:text-[11px]">
              {playerName}
            </span>
            {isBot && (
              <span className="text-[11px] font-led text-[#90a6ba] shrink-0">· ИИ</span>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="flex items-center gap-1.5 text-[#c3d5e3]">
              <span className="hidden sm:inline text-xs font-medium">В руке</span>
              <LedCounter value={cards.length} size="xs" minDigits={2} />
            </div>
            {renderLossesButton()}
          </div>
        </div>

        {/* Peeking Card Backs */}
        <div
          ref={fanContainerRef}
          className={`w-full overflow-hidden flex items-start justify-center px-2 ${
            isCompactBattle
              ? 'opponent-peek-window-compact'
              : 'opponent-peek-window'
          }`}
        >
          <div className="flex items-start justify-center -mt-3 sm:-mt-5 landscape-sm:-mt-2.5">
            {cards.map((card, idx) => {
              const marginLeftPx = getStepMarginPx(idx);
              const hopSeed =
                (card.id.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0) + idx) % 4;
              return (
                <div
                  key={card.id}
                  data-pet-enemy-hand="true"
                  style={{
                    zIndex: idx + 1,
                    marginLeft: idx === 0 ? 0 : `${marginLeftPx}px`,
                    transform: getFanTransform(idx, false),
                    transformOrigin: 'top center',
                  }}
                  className={`relative ${
                    isCompactBattle
                      ? 'opponent-back-peek-compact'
                      : 'opponent-back-peek'
                  } h-[var(--back-h)] w-[calc(var(--back-h)*811/1142)] shrink-0`}
                >
                  <div
                    className={`relative w-full h-full rounded-[7px] shadow-[0_8px_18px_rgba(0,0,0,0.85)] overflow-hidden ${
                      isPetBounce ? `animate-pet-card-hop-down-${hopSeed}` : ''
                    } ${isPetImpactShake ? 'animate-card-hit' : ''}`}
                  >
                    <img
                      src={backImg}
                      alt="Карта противника"
                      referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover block pointer-events-none select-none"
                      draggable={false}
                    />
                    {isPetBurned && (
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-[7px] z-10 overflow-hidden"
                      >
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'radial-gradient(ellipse at 50% 50%, rgba(251,146,60,0.12) 25%, rgba(24,9,4,0.72) 72%, rgba(6,3,2,0.92) 100%)',
                            boxShadow: 'inset 0 0 14px rgba(249,115,22,0.8)',
                          }}
                        />
                        <div
                          className="animate-pet-burn-ember absolute inset-0"
                          style={{
                            background:
                              'radial-gradient(circle at 30% 85%, rgba(251,146,60,0.5) 0%, transparent 45%), radial-gradient(circle at 75% 80%, rgba(239,68,68,0.48) 0%, transparent 45%)',
                            mixBlendMode: 'screen',
                          }}
                        />
                      </div>
                    )}
                    <span
                      aria-hidden="true"
                      className={`pointer-events-none absolute inset-0 rounded-[7px] ring-1 ring-inset ${
                        isIdentityHidden
                          ? 'ring-[#94a3b8]/35'
                          : isResistance
                          ? 'ring-[#7dcbe0]/35'
                          : isCyberAliens
                          ? 'ring-[#5ce6b0]/40'
                          : 'ring-[#b8464c]/40'
                      }`}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  const showToolbarFilters = !isCompactBattle && cards.length > 4;

  // ACTIVE PLAYER BOTTOM HAND (Seamless over battlefield, 1-click staging + fisheye spread)
  return (
    <div className="w-full shrink-0 relative overflow-visible flex flex-col">
      {/* Slim Non-Shifting Card Quick-View Strip docked right above hand status bar */}
      {inspectedCard && (() => {
        const inspectedFatigue = fatigueByCardId[inspectedCard.id] ?? 0;
        const inspectedStats = getFatiguedCardStats(inspectedCard, inspectedFatigue);
        return (
          <div className="pointer-events-none absolute -top-8 left-1/2 -translate-x-1/2 z-50 max-w-[94vw] sm:max-w-xl px-2.5 py-1 rounded-[4px] bg-[#0d141d]/95 border border-[#384e63] shadow-[0_8px_24px_rgba(0,0,0,0.9)] flex items-center gap-2 text-xs text-[#d5e3ef] whitespace-nowrap overflow-hidden">
            <Eye className="w-3.5 h-3.5 text-[#85d3ed] shrink-0" />
            <span className="font-display font-semibold uppercase tracking-[0.05em] text-[#eef5fb] truncate">
              {inspectedCard.name}
            </span>
            {showStatHints && (
              <>
                <span className="font-led text-[11px] text-[#ff665c] font-bold shrink-0 tabular-nums">
                  Р:{inspectedStats.rank} · ⚡{inspectedStats.initiative}
                  {(inspectedCard.dodge ?? 0) > 0 ? ` · ${inspectedStats.dodge}%` : ''}
                </span>
                {(inspectedCard.armor ?? 0) > 0 && (
                  <span
                    title={`Броня: ${inspectedCard.armor}`}
                    className="inline-flex items-center gap-0.5 text-[#f7dca8] font-led text-[10px] font-bold shrink-0 tabular-nums"
                  >
                    <Shield className="w-2.5 h-2.5 shrink-0" />
                    <span>{inspectedCard.armor}</span>
                  </span>
                )}
                {inspectedStats.fatigueLevel > 0 && (
                  <span className="inline-flex items-center gap-0.5 text-[#fde68a] font-led text-[10px] font-bold shrink-0">
                    <Flame className="w-2.5 h-2.5 text-[#fbbf24]" />
                    ×{inspectedStats.fatigueLevel}
                  </span>
                )}
              </>
            )}
          </div>
        );
      })()}

      {/* Compact Mobile Hand Filter Strip (1 row, zero scroll, only when >4 cards) */}
      {showToolbarFilters && (
        <div className="md:hidden grid grid-flow-col auto-cols-fr gap-1 mb-1 bg-[#090e14]/92 border border-[#2a3a4a] rounded-[4px] p-0.5 shrink-0">
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              setTypeFilter('all');
            }}
            className={`px-1.5 py-1 rounded-[3px] text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
              typeFilter === 'all'
                ? isResistance
                  ? 'bg-[#1a3946] text-[#eef9fc]'
                  : isCyberAliens
                  ? 'bg-[#11382c] text-[#e6fcf3]'
                  : 'bg-[#3b181d] text-[#fcebe8]'
                : 'text-[#90a6ba]'
            }`}
          >
            Все
          </button>
          {availableTypes.map((typeKey) => (
            <button
              key={`mob-${typeKey}`}
              type="button"
              onClick={() => {
                sound.playUiClick();
                setTypeFilter(typeKey);
              }}
              className={`px-1.5 py-1 rounded-[3px] text-[10px] font-medium transition-colors cursor-pointer whitespace-nowrap truncate ${
                typeFilter === typeKey
                  ? isResistance
                    ? 'bg-[#1a3946] text-[#eef9fc]'
                    : isCyberAliens
                    ? 'bg-[#11382c] text-[#e6fcf3]'
                    : 'bg-[#3b181d] text-[#fcebe8]'
                  : 'text-[#90a6ba]'
              }`}
            >
              {FILTER_LABELS[typeKey]}
            </button>
          ))}
          <button
            type="button"
            onClick={cycleSort}
            className="px-1.5 py-1 rounded-[3px] text-[10px] font-medium text-[#c3d5e3] bg-[#0e1620] transition-colors cursor-pointer flex items-center justify-center gap-0.5 whitespace-nowrap truncate"
          >
            <ArrowUpDown className="w-2.5 h-2.5 text-[#85d3ed] shrink-0" />
            <span className="truncate">{sortLabel}</span>
          </button>
        </div>
      )}

      {/* Slim Brushed Steel Player Status Bar + Desktop Hand Filters */}
      <div className="relative steel-bar rounded-[4px] flex items-center justify-between gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 landscape-sm:py-0.5 landscape-sm:px-2 text-xs shrink-0 overflow-hidden">
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 h-[1.5px] ${topFactionHairline}`}
        />

        <div className="flex items-center gap-2 min-w-0">
          <span className="font-display font-semibold uppercase tracking-[0.06em] text-[#eef5fb] truncate landscape-sm:text-[11px]">
            {playerName}
          </span>
          {hideSelectedFromFan && selectedCardIds.length > 0 && (
            <span className="font-led text-[11px] text-[#8fd9ef] font-bold whitespace-nowrap tabular-nums">
              · {selectedCardIds.length}
            </span>
          )}
        </div>

        {/* Interactive Hand Filter & Sort Controls (Desktop) */}
        {showToolbarFilters && (
          <div className="hidden md:flex items-center gap-1 bg-[#090e14]/92 border border-[#2a3a4a] rounded-[4px] p-0.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setTypeFilter('all');
              }}
              className={`px-2 py-0.5 rounded-[3px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                typeFilter === 'all'
                  ? isResistance
                    ? 'bg-[#1a3946] text-[#eef9fc]'
                    : isCyberAliens
                    ? 'bg-[#11382c] text-[#e6fcf3]'
                    : 'bg-[#3b181d] text-[#fcebe8]'
                  : 'text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              Все
            </button>
            {availableTypes.map((typeKey) => (
              <button
                key={typeKey}
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setTypeFilter(typeKey);
                }}
                className={`px-2 py-0.5 rounded-[3px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  typeFilter === typeKey
                    ? isResistance
                      ? 'bg-[#1a3946] text-[#eef9fc]'
                      : isCyberAliens
                      ? 'bg-[#11382c] text-[#e6fcf3]'
                      : 'bg-[#3b181d] text-[#fcebe8]'
                    : 'text-[#90a6ba] hover:text-[#eef5fb]'
                }`}
              >
                {FILTER_LABELS[typeKey]}
              </button>
            ))}
            <span aria-hidden="true" className="w-px h-3.5 bg-[#2d4052] mx-0.5" />
            <button
              type="button"
              onClick={cycleSort}
              title="Сортировка"
              className="px-2 py-0.5 rounded-[3px] text-[11px] font-medium text-[#c3d5e3] hover:text-white hover:bg-[#16222e] transition-colors cursor-pointer flex items-center gap-1 whitespace-nowrap"
            >
              <ArrowUpDown className="w-3 h-3 text-[#85d3ed]" />
              <span>{sortLabel}</span>
            </button>
          </div>
        )}

        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-1.5 text-[#c3d5e3]">
            <span className="hidden sm:inline text-xs font-medium">Рука</span>
            <LedCounter value={cards.length} size="xs" minDigits={2} />
          </div>
          {renderLossesButton()}
        </div>
      </div>

      {/* Adaptive Curved Card Fan Container (Fits 100% of cards on screen, fisheye spread on hover) */}
      <div
        ref={fanContainerRef}
        className={`w-full overflow-visible px-1 ${
          isCompactBattle
            ? 'pt-1.5 pb-1 landscape-sm:pt-0.5 landscape-sm:pb-0.5'
            : 'pt-3 pb-2 sm:pt-4 sm:pb-3 landscape-sm:pt-1.5 landscape-sm:pb-0.5'
        }`}
      >
        {fanCards.length === 0 && hideSelectedFromFan && selectedCardIds.length > 0 && typeFilter === 'all' ? (
          <div className="h-[88px] sm:h-[112px] landscape-sm:h-[64px] flex items-center justify-center">
            <span className="px-3.5 py-1.5 rounded-[4px] steel-recessed text-xs font-medium text-[#a9c2cf]">
              Все карты выставлены
            </span>
          </div>
        ) : fanCards.length === 0 ? (
          <div className="h-[88px] sm:h-[112px] landscape-sm:h-[64px] flex items-center justify-center gap-2">
            <span className="text-xs text-[#9aa6b3]">Нет карт</span>
            <button
              type="button"
              onClick={() => setTypeFilter('all')}
              className="text-xs font-medium text-[#7ccce6] hover:underline cursor-pointer"
            >
              Все
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-center w-full overflow-visible">
            {fanCards.map((card, idx) => {
              const isSelected = selectedCardIds.includes(card.id);
              const isInspected = inspectedCardId === card.id;
              const isBeingDragged = dragState?.card.id === card.id;
              const marginLeftPx = getStepMarginPx(idx);
              const isHighlighted = isInspected || isSelected;

              const zIndex = isInspected ? 50 : isSelected ? 40 : idx + 1;

              return (
                <div
                  key={card.id}
                  style={{
                    zIndex,
                    marginLeft: idx === 0 ? 0 : `${marginLeftPx}px`,
                    transform: getFanTransform(idx, isHighlighted),
                    transformOrigin: 'bottom center',
                    touchAction: isSelectable ? 'none' : undefined,
                  }}
                  className={`relative transition-transform duration-200 ease-out shrink-0 ${
                    isBeingDragged ? 'opacity-25 scale-95' : ''
                  }`}
                  onPointerDown={(e) => handleCardPointerDown(e, card)}
                  onDragStart={(e) => e.preventDefault()}
                  onMouseEnter={() => {
                    if (dragState) return;
                    if (inspectedCardId !== card.id) {
                      sound.playCardHover();
                    }
                    setInspectedCardId(card.id);
                  }}
                  onMouseLeave={() => {
                    if (inspectedCardId === card.id) {
                      setInspectedCardId(null);
                    }
                  }}
                >
                  {(() => {
                    const cardFatigue = fatigueByCardId[card.id] ?? 0;
                    const cardStats = getFatiguedCardStats(card, cardFatigue);
                    const isRecommended =
                      !isOpponent && recommendedCardIds.includes(card.id);
                    const isLockedOut =
                      !isOpponent && lockedOutCardIds.includes(card.id);
                    return (
                      <div
                        className={`relative rounded-[8px] transition-all ${
                          isRecommended
                            ? isResistance
                              ? 'ring-2 ring-[#7fdcf5] shadow-[0_0_20px_rgba(103,194,222,0.75)]'
                              : isCyberAliens
                              ? 'ring-2 ring-[#5ce6b0] shadow-[0_0_20px_rgba(52,211,153,0.75)]'
                              : 'ring-2 ring-[#f4847a] shadow-[0_0_20px_rgba(232,96,84,0.75)]'
                            : isLockedOut
                            ? 'opacity-45 grayscale-[35%]'
                            : ''
                        }`}
                      >
                        <CardView
                          card={card}
                          size={isCompactBattle ? 'hand_compact' : 'hand'}
                          isFaceDown={false}
                          isRevealed={true}
                          isSelected={isSelected}
                          isInspected={isInspected && !dragState}
                          currentRank={cardStats.rank}
                          currentInitiative={cardStats.initiative}
                          currentDodge={(card.dodge ?? 0) > 0 ? cardStats.dodge : undefined}
                          fatigueLevel={cardStats.fatigueLevel}
                          isPetBounce={isPetBounce}
                          onClick={() => handleCardClick(card)}
                          onContextMenu={(e) => handleCardContextMenu(e, card)}
                        />
                        {isLockedOut && (
                          <div
                            title="В этом учебном бою выберите карты рекомендованной связки"
                            className="pointer-events-none absolute top-1.5 right-1.5 z-30 w-5 h-5 rounded-[3px] bg-[#0c1016]/90 border border-[#5a6674]/80 text-[#c9d3de] flex items-center justify-center shadow"
                          >
                            <Lock className="w-3 h-3" />
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Floating Drag Ghost Following Finger / Pointer */}
      {dragState && (
        <div
          aria-hidden="true"
          className="fixed inset-0 pointer-events-none z-[85]"
        >
          <div
            style={{
              left: `${dragState.x}px`,
              top: `${dragState.y}px`,
              transform: dragState.isTouch
                ? 'translate(-50%, -82%) scale(1.06)'
                : 'translate(-50%, -55%) scale(1.06)',
            }}
            className="fixed flex flex-col items-center gap-1.5 will-change-transform"
          >
            {(() => {
              const ghostFatigue = fatigueByCardId[dragState.card.id] ?? 0;
              const ghostStats = getFatiguedCardStats(dragState.card, ghostFatigue);
              return (
                <CardView
                  card={dragState.card}
                  size="battle"
                  isFaceDown={false}
                  isRevealed={true}
                  currentRank={ghostStats.rank}
                  currentInitiative={ghostStats.initiative}
                  currentDodge={
                    (dragState.card.dodge ?? 0) > 0 ? ghostStats.dodge : undefined
                  }
                  fatigueLevel={ghostStats.fatigueLevel}
                  className={
                    dragState.isOverDropZone
                      ? !canStageMore
                        ? 'drop-shadow-[0_0_24px_rgba(235,95,85,0.85)]'
                        : isResistance
                        ? 'drop-shadow-[0_0_26px_rgba(103,194,222,0.88)]'
                        : isCyberAliens
                        ? 'drop-shadow-[0_0_26px_rgba(52,211,153,0.88)]'
                        : 'drop-shadow-[0_0_26px_rgba(229,77,56,0.88)]'
                      : 'drop-shadow-[0_18px_36px_rgba(0,0,0,0.92)]'
                  }
                />
              );
            })()}
            <span
              className={`px-2.5 py-0.5 rounded-[4px] border text-[11px] font-display font-semibold uppercase tracking-[0.07em] shadow-lg whitespace-nowrap ${
                dragState.isOverDropZone
                  ? !canStageMore
                    ? 'bg-[#2c1114]/95 border-[#df5a4c] text-[#ffd7d2]'
                    : isResistance
                    ? 'bg-[#0e2733]/95 border-[#67c2de] text-[#e6f9ff]'
                    : isCyberAliens
                    ? 'bg-[#0c2d22]/95 border-[#34d399] text-[#e6fcf3]'
                    : 'bg-[#2c1215]/95 border-[#e55a4a] text-[#ffebe8]'
                  : 'bg-[#10151c]/92 border-[#3c4856] text-[#cfd9e3]'
              }`}
            >
              {dragState.isOverDropZone
                ? canStageMore
                  ? 'В бой'
                  : 'Мест нет'
                : 'На поле'}
            </span>
          </div>
        </div>
      )}
    </div>
  );
};

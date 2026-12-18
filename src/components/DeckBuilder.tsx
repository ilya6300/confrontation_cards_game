import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardDefinition, CardSide, CardType } from '../types/game';
import { CARD_TYPE_NAMES, getAllCardsBySide, getCardsBySide } from '../data/cards';
import {
  CUSTOM_DECK_SIZE,
  CustomDecksMap,
  getDefaultDeckIds,
  getRandomDeckIds,
  normalizeDeckIds,
} from '../data/decks';
import { CardInspectModal } from './CardInspectModal';
import { CardArtSyncOverlay, getCardFrameStyle } from './CardArtSyncOverlay';
import { CardVisualFxOverlay } from './CardVisualFxOverlay';
import { GameButton } from './GameButton';
import { SettingsButton } from './SettingsModal';
import { MenuBackground } from './MenuBackground';
import { LedCounter } from './TacticalChrome';
import {
  ARENA_SKINS,
  CARD_BACK_SKINS,
  getArenaSkinById,
  getCardBackSkinById,
  getCardSkinById,
  getPetById,
} from '../data/cosmetics';
import {
  buyOrEquipArena,
  buyOrEquipCardBack,
  canUpgradeCardByCopies,
  getCardStyleState,
  getCardUpgradeCheck,
  getCardUpgradedInitiative,
  getRequiredCopiesForNextLevel,
  getTotalUpgradeableCardsCount,
  getUnlockedCardIdsForSide,
  getUpgradeableCountForSide,
  isCardUnlocked,
  isFactionDeckPlayable,
  upgradeCardStyleTier,
  useEconomy,
} from '../utils/economy';
import { CreditHoloIcon, AmethystIcon } from './CurrencyIcons';
import { ShopTabId } from './SupplyShopModal';
import { sound } from '../utils/sound';
import {
  Shield,
  Skull,
  ArrowUp,
  ArrowUpDown,
  Shuffle,
  RotateCcw,
  Check,
  Trash2,
  Save,
  X,
  Plus,
  Cpu,
  Sparkles,
  PawPrint,
  Layers,
  Map as MapIcon,
  ShoppingBag,
  Lock,
} from 'lucide-react';

type SortKey = 'initiative' | 'rank' | 'name';
type PoolTypeFilter = CardType | 'all' | 'hidden';

interface DeckBuilderProps {
  initialDecks: CustomDecksMap;
  initialSide?: CardSide;
  onSaveDecks: (decks: CustomDecksMap) => void;
  onBackToMenu: () => void;
  onOpenRules?: () => void;
  onOpenSettings?: () => void;
  onOpenPets?: () => void;
  onOpenShopTab?: (tab: ShopTabId) => void;
}

interface DragState {
  card: CardDefinition;
  source: 'pool' | 'deck';
  button: number;
  pointerId: number;
  pointerType: string;
  startX: number;
  startY: number;
  x: number;
  y: number;
  activated: boolean;
  overLeft: boolean;
  overRight: boolean;
}

const SORT_LABELS: Record<SortKey, string> = {
  initiative: '⚡ Иниц.',
  rank: 'Ранг',
  name: 'А–Я',
};

const TYPE_SHORT_LABELS: Record<CardType, string> = {
  creature: 'Сущ.',
  magic: 'Закл.',
  virus: 'Вирус',
};

export const DeckBuilder: React.FC<DeckBuilderProps> = ({
  initialDecks,
  initialSide = 'resistance',
  onSaveDecks,
  onBackToMenu,
  onOpenRules,
  onOpenSettings,
  onOpenPets,
  onOpenShopTab,
}) => {
  const economy = useEconomy();
  const [activeSide, setActiveSide] = useState<CardSide>(initialSide);
  const [mobilePane, setMobilePane] = useState<'deck' | 'pool'>('deck');
  const [draftDecks, setDraftDecks] = useState<CustomDecksMap>(() => ({
    resistance: normalizeDeckIds(
      'resistance',
      initialDecks.resistance,
      true,
      getUnlockedCardIdsForSide(economy, 'resistance')
    ),
    dark_side: normalizeDeckIds(
      'dark_side',
      initialDecks.dark_side,
      true,
      getUnlockedCardIdsForSide(economy, 'dark_side')
    ),
    cyber_aliens: normalizeDeckIds(
      'cyber_aliens',
      initialDecks.cyber_aliens,
      true,
      getUnlockedCardIdsForSide(economy, 'cyber_aliens')
    ),
  }));
  const [selectedType, setSelectedType] = useState<PoolTypeFilter>('all');
  const [sortBy, setSortBy] = useState<SortKey>('initiative');
  const [hidePickedInPool, setHidePickedInPool] = useState(false);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(
    null
  );
  const [dragState, setDragState] = useState<DragState | null>(null);
  const leftPaneRef = useRef<HTMLDivElement | null>(null);
  const rightPaneRef = useRef<HTMLDivElement | null>(null);
  const dragRef = useRef<DragState | null>(null);
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const suppressNextClickRef = useRef<boolean>(false);

  const resistancePool = useMemo(
    () => getCardsBySide('resistance').filter((c) => isCardUnlocked(economy, c.id)),
    [economy]
  );
  const darkSidePool = useMemo(
    () => getCardsBySide('dark_side').filter((c) => isCardUnlocked(economy, c.id)),
    [economy]
  );
  const cyberAliensPool = useMemo(
    () => getCardsBySide('cyber_aliens').filter((c) => isCardUnlocked(economy, c.id)),
    [economy]
  );

  const resistanceAll = useMemo(
    () => getAllCardsBySide('resistance').filter((c) => isCardUnlocked(economy, c.id)),
    [economy]
  );
  const darkSideAll = useMemo(
    () => getAllCardsBySide('dark_side').filter((c) => isCardUnlocked(economy, c.id)),
    [economy]
  );
  const cyberAliensAll = useMemo(
    () => getAllCardsBySide('cyber_aliens').filter((c) => isCardUnlocked(economy, c.id)),
    [economy]
  );

  const factionPool =
    activeSide === 'resistance'
      ? resistancePool
      : activeSide === 'dark_side'
      ? darkSidePool
      : cyberAliensPool;
  const factionAllCards =
    activeSide === 'resistance'
      ? resistanceAll
      : activeSide === 'dark_side'
      ? darkSideAll
      : cyberAliensAll;
  const hasHiddenCards = useMemo(
    () => factionAllCards.some((c) => Boolean(c.isHiddenSpell)),
    [factionAllCards]
  );
  const activeDeckIds = draftDecks[activeSide];
  const activeDeckSet = useMemo(() => new Set(activeDeckIds), [activeDeckIds]);

  const resistancePlayable = isFactionDeckPlayable(economy, 'resistance');
  const darkSidePlayable = isFactionDeckPlayable(economy, 'dark_side');
  const cyberAliensPlayable = isFactionDeckPlayable(economy, 'cyber_aliens');
  const isActiveFactionPlayable = factionPool.length >= CUSTOM_DECK_SIZE;

  const resistanceCount = draftDecks.resistance.length;
  const darkSideCount = draftDecks.dark_side.length;
  const cyberAliensCount = draftDecks.cyber_aliens.length;
  const allDecksComplete =
    (!resistancePlayable || resistanceCount === CUSTOM_DECK_SIZE) &&
    (!darkSidePlayable || darkSideCount === CUSTOM_DECK_SIZE) &&
    (!cyberAliensPlayable || cyberAliensCount === CUSTOM_DECK_SIZE);
  const activeMissing = Math.max(0, CUSTOM_DECK_SIZE - activeDeckIds.length);
  const isDeckFull = activeDeckIds.length >= CUSTOM_DECK_SIZE;

  useEffect(() => {
    setDraftDecks((prev) => ({
      resistance: normalizeDeckIds(
        'resistance',
        prev.resistance,
        prev.resistance.length >= Math.min(CUSTOM_DECK_SIZE, resistancePool.length),
        resistancePool.map((c) => c.id)
      ),
      dark_side: normalizeDeckIds(
        'dark_side',
        prev.dark_side,
        prev.dark_side.length >= Math.min(CUSTOM_DECK_SIZE, darkSidePool.length),
        darkSidePool.map((c) => c.id)
      ),
      cyber_aliens: normalizeDeckIds(
        'cyber_aliens',
        prev.cyber_aliens,
        prev.cyber_aliens.length >= Math.min(CUSTOM_DECK_SIZE, cyberAliensPool.length),
        cyberAliensPool.map((c) => c.id)
      ),
    }));
  }, [resistancePool, darkSidePool, cyberAliensPool]);

  const availableTypes = useMemo(() => {
    const order: CardType[] = ['creature', 'magic', 'virus'];
    const present = new Set(factionPool.map((c) => c.type));
    return order.filter((t) => present.has(t));
  }, [factionPool]);

  const sortCards = useCallback(
    (cards: CardDefinition[]) => {
      return [...cards].sort((a, b) => {
        const initA = getCardUpgradedInitiative(economy, a);
        const initB = getCardUpgradedInitiative(economy, b);
        if (sortBy === 'initiative') {
          if (initB !== initA) return initB - initA;
          return b.rank - a.rank;
        }
        if (sortBy === 'rank') {
          if (b.rank !== a.rank) return b.rank - a.rank;
          return initB - initA;
        }
        return a.name.localeCompare(b.name, 'ru');
      });
    },
    [sortBy, economy]
  );

  const deckCards = useMemo(() => {
    const chosen = factionPool.filter((c) => activeDeckSet.has(c.id));
    return sortCards(chosen);
  }, [factionPool, activeDeckSet, sortCards]);

  const deckComposition = useMemo(
    () => ({
      creatures: deckCards.filter((c) => c.type === 'creature').length,
      magic: deckCards.filter((c) => c.type === 'magic').length,
      virus: deckCards.filter((c) => c.type === 'virus').length,
    }),
    [deckCards]
  );

  const poolCards = useMemo(() => {
    let filtered =
      selectedType === 'all'
        ? factionAllCards
        : selectedType === 'hidden'
        ? factionAllCards.filter((c) => Boolean(c.isHiddenSpell))
        : factionAllCards.filter((c) => c.type === selectedType);

    if (hidePickedInPool && selectedType !== 'hidden') {
      filtered = filtered.filter(
        (c) => !c.isHiddenSpell && !activeDeckSet.has(c.id)
      );
    }

    const sorted = sortCards(filtered);
    if (selectedType === 'all') {
      return [
        ...sorted.filter((c) => !c.isHiddenSpell),
        ...sorted.filter((c) => Boolean(c.isHiddenSpell)),
      ];
    }
    return sorted;
  }, [factionAllCards, selectedType, hidePickedInPool, activeDeckSet, sortCards]);

  const resUpgrades = getUpgradeableCountForSide(economy, 'resistance');
  const darkUpgrades = getUpgradeableCountForSide(economy, 'dark_side');
  const cyberUpgrades = getUpgradeableCountForSide(economy, 'cyber_aliens');
  const totalUpgrades = getTotalUpgradeableCardsCount(economy);

  const isResistance = activeSide === 'resistance';
  const isDarkSide = activeSide === 'dark_side';
  const isCyberAliens = activeSide === 'cyber_aliens';
  const factionTitle = isResistance
    ? 'Сопротивление'
    : isDarkSide
    ? 'Тёмная сторона'
    : 'Киберпришельцы';

  const commitIfAllComplete = useCallback(
    (nextDecks: CustomDecksMap) => {
      if (
        (!resistancePlayable || nextDecks.resistance.length === CUSTOM_DECK_SIZE) &&
        (!darkSidePlayable || nextDecks.dark_side.length === CUSTOM_DECK_SIZE) &&
        (!cyberAliensPlayable || nextDecks.cyber_aliens.length === CUSTOM_DECK_SIZE)
      ) {
        onSaveDecks(nextDecks);
      }
    },
    [onSaveDecks, resistancePlayable, darkSidePlayable, cyberAliensPlayable]
  );

  const addCardToDeck = useCallback(
    (cardId: string) => {
      setSavedNotice(null);
      setDraftDecks((prev) => {
        const currentIds = prev[activeSide];
        if (
          currentIds.includes(cardId) ||
          currentIds.length >= CUSTOM_DECK_SIZE
        ) {
          sound.playUiClick();
          return prev;
        }
        sound.playCardStage();
        const nextDecks = {
          ...prev,
          [activeSide]: [...currentIds, cardId],
        };
        commitIfAllComplete(nextDecks);
        return nextDecks;
      });
    },
    [activeSide, commitIfAllComplete]
  );

  const removeCardFromDeck = useCallback(
    (cardId: string) => {
      setSavedNotice(null);
      setDraftDecks((prev) => {
        const currentIds = prev[activeSide];
        if (!currentIds.includes(cardId)) return prev;
        sound.playCardUnstage();
        return {
          ...prev,
          [activeSide]: currentIds.filter((id) => id !== cardId),
        };
      });
    },
    [activeSide]
  );

  const toggleCardInDeck = useCallback(
    (cardId: string) => {
      if (activeDeckSet.has(cardId)) {
        removeCardFromDeck(cardId);
      } else {
        addCardToDeck(cardId);
      }
    },
    [activeDeckSet, addCardToDeck, removeCardFromDeck]
  );

  const clearHoldTimer = () => {
    if (holdTimerRef.current) {
      clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
  };

  const checkPointInEl = (
    el: HTMLDivElement | null,
    x: number,
    y: number
  ): boolean => {
    if (!el) return false;
    const r = el.getBoundingClientRect();
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
  };

  // Global pointer & touchmove management while a card is pressed/dragged
  useEffect(() => {
    const handlePointerMove = (e: PointerEvent) => {
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;

      const dx = e.clientX - current.startX;
      const dy = e.clientY - current.startY;
      const dist = Math.hypot(dx, dy);

      if (!current.activated) {
        if (current.pointerType === 'touch') {
          // If user scrolls before hold timer completes, cancel drag timer so native scroll works smoothly
          if (dist > 10) {
            clearHoldTimer();
            dragRef.current = null;
          }
          return;
        }
        // Desktop mouse: right button activates immediately on slight drag; left button activates after 12px drag
        const threshold = current.button === 2 ? 7 : 12;
        if (dist < threshold) return;
      }

      const overLeft = checkPointInEl(leftPaneRef.current, e.clientX, e.clientY);
      const overRight = checkPointInEl(
        rightPaneRef.current,
        e.clientX,
        e.clientY
      );

      const updated: DragState = {
        ...current,
        activated: true,
        x: e.clientX,
        y: e.clientY,
        overLeft,
        overRight,
      };
      dragRef.current = updated;
      setDragState(updated);
    };

    const handlePointerUp = (e: PointerEvent) => {
      clearHoldTimer();
      const current = dragRef.current;
      if (!current || e.pointerId !== current.pointerId) return;
      dragRef.current = null;
      setDragState(null);

      const overLeft = checkPointInEl(leftPaneRef.current, e.clientX, e.clientY);
      const overRight = checkPointInEl(
        rightPaneRef.current,
        e.clientX,
        e.clientY
      );

      if (current.activated) {
        suppressNextClickRef.current = true;
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);

        if (current.source === 'pool' && overLeft) {
          addCardToDeck(current.card.id);
        } else if (current.source === 'deck' && overRight) {
          removeCardFromDeck(current.card.id);
        }
        return;
      }

      // Quick right-click (ПКМ) without drag: immediately add/remove
      if (current.button === 2) {
        suppressNextClickRef.current = true;
        setTimeout(() => {
          suppressNextClickRef.current = false;
        }, 60);
        if (current.source === 'pool') {
          addCardToDeck(current.card.id);
        } else {
          removeCardFromDeck(current.card.id);
        }
      }
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (dragRef.current?.activated) {
        e.preventDefault();
      }
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    window.addEventListener('touchmove', handleTouchMove, { passive: false });

    return () => {
      clearHoldTimer();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      window.removeEventListener('touchmove', handleTouchMove);
    };
  }, [addCardToDeck, removeCardFromDeck]);

  const startCardPointerTracking = (
    e: React.PointerEvent,
    card: CardDefinition,
    source: 'pool' | 'deck'
  ) => {
    if (card.isHiddenSpell) return;
    if (e.button !== 0 && e.button !== 2) return;
    clearHoldTimer();

    const initial: DragState = {
      card,
      source,
      button: e.button,
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      startX: e.clientX,
      startY: e.clientY,
      x: e.clientX,
      y: e.clientY,
      activated: false,
      overLeft: checkPointInEl(leftPaneRef.current, e.clientX, e.clientY),
      overRight: checkPointInEl(rightPaneRef.current, e.clientX, e.clientY),
    };
    dragRef.current = initial;

    // On touch devices, holding finger for 220ms picks up the card for drag-to-left/right
    if (e.pointerType === 'touch') {
      holdTimerRef.current = setTimeout(() => {
        const latest = dragRef.current;
        if (!latest || latest.pointerId !== initial.pointerId) return;
        sound.playUiClick();
        const activatedState: DragState = {
          ...latest,
          activated: true,
        };
        dragRef.current = activatedState;
        setDragState(activatedState);
      }, 220);
    }
  };

  const handleCardTap = (card: CardDefinition) => {
    if (suppressNextClickRef.current) return;
    sound.playSelect();
    setInspectedCard(card);
  };

  const handleResetDefault = () => {
    sound.playSelect();
    setSavedNotice('Загружена базовая колода');
    const allowedIds = factionPool.map((c) => c.id);
    const nextDecks = {
      ...draftDecks,
      [activeSide]: getDefaultDeckIds(activeSide, allowedIds),
    };
    setDraftDecks(nextDecks);
    commitIfAllComplete(nextDecks);
  };

  const handleRandomFill = () => {
    sound.playSelect();
    const allowedIds = factionPool.map((c) => c.id);
    setSavedNotice(
      allowedIds.length >= CUSTOM_DECK_SIZE
        ? 'Случайные 15 карт'
        : `Случайные ${allowedIds.length} карт`
    );
    const nextDecks = {
      ...draftDecks,
      [activeSide]: getRandomDeckIds(activeSide, CUSTOM_DECK_SIZE, allowedIds),
    };
    setDraftDecks(nextDecks);
    commitIfAllComplete(nextDecks);
  };

  const handleAutoCompleteMissing = () => {
    sound.playSelect();
    const allowedIds = factionPool.map((c) => c.id);
    const randomOrder = getRandomDeckIds(activeSide, allowedIds.length, allowedIds);
    const filled = [...activeDeckIds];
    for (const id of randomOrder) {
      if (filled.length >= CUSTOM_DECK_SIZE) break;
      if (!filled.includes(id)) filled.push(id);
    }
    const nextDecks = { ...draftDecks, [activeSide]: filled };
    setDraftDecks(nextDecks);
    commitIfAllComplete(nextDecks);
    setSavedNotice(
      filled.length >= CUSTOM_DECK_SIZE
        ? 'Дополнено до 15'
        : `Добавлены все доступные (${filled.length})`
    );
  };

  const handleClearActive = () => {
    sound.playUiClick();
    setSavedNotice(null);
    setHidePickedInPool(false);
    setDraftDecks((prev) => ({
      ...prev,
      [activeSide]: [],
    }));
  };

  const handleSaveOnly = () => {
    if (!allDecksComplete) return;
    sound.playSelect();
    onSaveDecks(draftDecks);
    setSavedNotice('Сохранено ✓');
  };

  const handleBack = () => {
    if (allDecksComplete) {
      onSaveDecks(draftDecks);
    }
    onBackToMenu();
  };

  const cycleSort = () => {
    sound.playUiClick();
    const order: SortKey[] = ['initiative', 'rank', 'name'];
    const next = order[(order.indexOf(sortBy) + 1) % order.length];
    setSortBy(next);
  };

  const isDroppingToLeft = Boolean(
    dragState?.activated && dragState.source === 'pool' && dragState.overLeft
  );
  const isDroppingToRight = Boolean(
    dragState?.activated && dragState.source === 'deck' && dragState.overRight
  );

  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#080c12] text-[#eef5fb] flex flex-col select-none">
      <MenuBackground tone="catalog" />

      {/* Slim Single-Row Command Bar */}
      <header className="relative z-20 h-11 sm:h-12 landscape-sm:h-9 px-2 sm:px-4 steel-bar border-x-0 border-t-0 border-b-[#34495e] flex items-center justify-between gap-1.5 sm:gap-2 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <GameButton variant="secondary" size="xs" onClick={handleBack} className="shrink-0">
            ← Меню
          </GameButton>

          <div className="h-4 w-px bg-[#354759] shrink-0" />

          <h1 className="lg:hidden landscape-sm:block font-display text-xs sm:text-sm font-bold text-[#eef5fb] uppercase tracking-[0.07em] truncate">
            Колоды
          </h1>

          {/* Desktop Inline Faction Switcher */}
          <div className="hidden lg:flex landscape-sm:hidden items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveSide('resistance');
                setSelectedType('all');
                setSavedNotice(null);
              }}
              className={`px-2.5 py-1 rounded-[3px] border flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isResistance
                  ? 'bg-[#17333d] border-[#4de2cf] text-[#eef9fc] shadow-[0_0_10px_rgba(77,226,207,0.18)]'
                  : 'bg-[#0f161f] border-[#2a3a4a] text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <Shield
                className={`w-3.5 h-3.5 shrink-0 ${
                  isResistance ? 'text-[#64f7e4]' : 'text-[#6c7885]'
                }`}
              />
              <span>Сопротивление</span>
              <span
                className={`font-led text-[10px] px-1 rounded-[2px] ${
                  resistanceCount === CUSTOM_DECK_SIZE
                    ? 'bg-[#0c261c] text-[#8ef0bd]'
                    : 'bg-[#2c1215] text-[#ff9b8e]'
                }`}
              >
                {resistanceCount}/{CUSTOM_DECK_SIZE}
              </span>
              {resUpgrades > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1 rounded-[2px] bg-[#0b291e] border border-[#34d399]/80 text-[#6ee7b7] font-led text-[9px] tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                  ↑{resUpgrades}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveSide('dark_side');
                setSelectedType('all');
                setSavedNotice(null);
              }}
              className={`px-2.5 py-1 rounded-[3px] border flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isDarkSide
                  ? 'bg-[#33161a] border-[#d63e34] text-[#fcebe8] shadow-[0_0_10px_rgba(214,62,52,0.18)]'
                  : darkUpgrades > 0
                  ? 'bg-[#0f161f] border-[#34d399]/65 text-[#b7f3d8] hover:text-[#eef5fb]'
                  : 'bg-[#0f161f] border-[#2a3a4a] text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <Skull
                className={`w-3.5 h-3.5 shrink-0 ${
                  isDarkSide ? 'text-[#eb6a61]' : 'text-[#6c7885]'
                }`}
              />
              <span>Тёмная сторона</span>
              <span
                className={`font-led text-[10px] px-1 rounded-[2px] ${
                  darkSideCount === CUSTOM_DECK_SIZE
                    ? 'bg-[#0c261c] text-[#8ef0bd]'
                    : 'bg-[#2c1215] text-[#ff9b8e]'
                }`}
              >
                {darkSideCount}/{CUSTOM_DECK_SIZE}
              </span>
              {darkUpgrades > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1 rounded-[2px] bg-[#0b291e] border border-[#34d399]/80 text-[#6ee7b7] font-led text-[9px] tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                  ↑{darkUpgrades}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveSide('cyber_aliens');
                setSelectedType('all');
                setSavedNotice(null);
              }}
              className={`px-2.5 py-1 rounded-[3px] border flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isCyberAliens
                  ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5] shadow-[0_0_10px_rgba(52,211,153,0.18)]'
                  : cyberUpgrades > 0
                  ? 'bg-[#0f161f] border-[#34d399]/65 text-[#b7f3d8] hover:text-[#eef5fb]'
                  : 'bg-[#0f161f] border-[#2a3a4a] text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <Cpu
                className={`w-3.5 h-3.5 shrink-0 ${
                  isCyberAliens ? 'text-[#5ce6b0]' : 'text-[#6c7885]'
                }`}
              />
              <span>Киберпришельцы</span>
              <span
                className={`font-led text-[10px] px-1 rounded-[2px] ${
                  cyberAliensCount === CUSTOM_DECK_SIZE
                    ? 'bg-[#0c261c] text-[#8ef0bd]'
                    : 'bg-[#2c1215] text-[#ff9b8e]'
                }`}
              >
                {cyberAliensCount}/{CUSTOM_DECK_SIZE}
              </span>
              {cyberUpgrades > 0 && (
                <span className="inline-flex items-center gap-0.5 px-1 rounded-[2px] bg-[#0b291e] border border-[#34d399]/80 text-[#6ee7b7] font-led text-[9px] tabular-nums">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                  ↑{cyberUpgrades}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={() => onOpenShopTab?.('cards')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-[3px] steel-recessed border-[#3c748a] hover:border-[#78d2ef] text-[#8be0fa] cursor-pointer"
          >
            <CreditHoloIcon className="w-3.5 h-3 shrink-0" />
            <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
              {economy.credits.toLocaleString('ru-RU')}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onOpenShopTab?.('amethyst')}
            className="flex items-center gap-1 px-2 py-0.5 rounded-[3px] steel-recessed border-[#6d389e] hover:border-[#c084fc] text-[#d8b4fe] cursor-pointer"
          >
            <AmethystIcon className="w-3.5 h-3.5 shrink-0" />
            <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
              {economy.amethysts.toLocaleString('ru-RU')}
            </span>
          </button>
          {(onOpenSettings || onOpenRules) && (
            <SettingsButton
              onClick={() => {
                if (onOpenSettings) onOpenSettings();
                else onOpenRules?.();
              }}
            />
          )}
        </div>
      </header>

      {/* Mobile / Tablet / Landscape Dedicated 1-Row Faction Bar */}
      <div className="relative z-20 lg:hidden landscape-sm:grid px-2 py-1 landscape-sm:py-0.5 steel-bar border-x-0 border-t-0 border-b-[#2d4052] grid grid-cols-3 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            sound.playUiClick();
            setActiveSide('resistance');
            setSelectedType('all');
            setSavedNotice(null);
          }}
          className={`px-1.5 py-1 rounded-[3px] border flex items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer min-w-0 ${
            isResistance
              ? 'bg-[#17333d] border-[#4de2cf] text-[#eef9fc]'
              : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
          }`}
        >
          <Shield className={`w-3 h-3 shrink-0 ${isResistance ? 'text-[#64f7e4]' : 'text-[#6c8296]'}`} />
          <span className="truncate">Сопр.</span>
          <span
            className={`font-led text-[9px] px-1 rounded-[2px] shrink-0 tabular-nums ${
              resistanceCount === CUSTOM_DECK_SIZE
                ? 'bg-[#0c261c] text-[#8ef0bd]'
                : 'bg-[#2c1215] text-[#ff9b8e]'
            }`}
          >
            {resistanceCount}/{CUSTOM_DECK_SIZE}
          </span>
          {resUpgrades > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playUiClick();
            setActiveSide('dark_side');
            setSelectedType('all');
            setSavedNotice(null);
          }}
          className={`px-1.5 py-1 rounded-[3px] border flex items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer min-w-0 ${
            isDarkSide
              ? 'bg-[#33161a] border-[#d63e34] text-[#fcebe8]'
              : darkUpgrades > 0
              ? 'bg-[#0b1118] border-[#34d399]/70 text-[#b7f3d8]'
              : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
          }`}
        >
          <Skull className={`w-3 h-3 shrink-0 ${isDarkSide ? 'text-[#eb6a61]' : 'text-[#6c8296]'}`} />
          <span className="truncate">Тьма</span>
          <span
            className={`font-led text-[9px] px-1 rounded-[2px] shrink-0 tabular-nums ${
              darkSideCount === CUSTOM_DECK_SIZE
                ? 'bg-[#0c261c] text-[#8ef0bd]'
                : 'bg-[#2c1215] text-[#ff9b8e]'
            }`}
          >
            {darkSideCount}/{CUSTOM_DECK_SIZE}
          </span>
          {darkUpgrades > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse shrink-0" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            sound.playUiClick();
            setActiveSide('cyber_aliens');
            setSelectedType('all');
            setSavedNotice(null);
          }}
          className={`px-1.5 py-1 rounded-[3px] border flex items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer min-w-0 ${
            isCyberAliens
              ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5]'
              : cyberUpgrades > 0
              ? 'bg-[#0b1118] border-[#34d399]/70 text-[#b7f3d8]'
              : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
          }`}
        >
          <Cpu className={`w-3 h-3 shrink-0 ${isCyberAliens ? 'text-[#5ce6b0]' : 'text-[#6c8296]'}`} />
          <span className="truncate">Кибер.</span>
          <span
            className={`font-led text-[9px] px-1 rounded-[2px] shrink-0 tabular-nums ${
              cyberAliensCount === CUSTOM_DECK_SIZE
                ? 'bg-[#0c261c] text-[#8ef0bd]'
                : 'bg-[#2c1215] text-[#ff9b8e]'
            }`}
          >
            {cyberAliensCount}/{CUSTOM_DECK_SIZE}
          </span>
          {cyberUpgrades > 0 && (
            <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse shrink-0" />
          )}
        </button>
      </div>

      {/* Zero-Scroll Single-Row Cosmetics & Upgrades Strip */}
      {(() => {
        const unlockedSideBacks = CARD_BACK_SKINS.filter(
          (b) => b.side === activeSide && economy.unlockedCardBacks.includes(b.id)
        );
        const equippedBack = getCardBackSkinById(
          economy.equippedCardBacksBySide[activeSide]
        );
        const unlockedArenasList = ARENA_SKINS.filter((a) =>
          economy.unlockedArenas.includes(a.id)
        );
        const equippedArena = getArenaSkinById(economy.equippedArenaId);
        const equippedPet = getPetById(economy.equippedPetId);

        const cycleCardBack = () => {
          sound.playUiClick();
          if (unlockedSideBacks.length <= 1) {
            onOpenShopTab?.('decks');
            return;
          }
          const idx = unlockedSideBacks.findIndex((b) => b.id === equippedBack?.id);
          const next = unlockedSideBacks[(idx + 1) % unlockedSideBacks.length];
          buyOrEquipCardBack(activeSide, next.id);
        };

        const cycleArena = () => {
          sound.playUiClick();
          if (unlockedArenasList.length <= 1) {
            onOpenShopTab?.('arenas');
            return;
          }
          const idx = unlockedArenasList.findIndex((a) => a.id === equippedArena.id);
          const next = unlockedArenasList[(idx + 1) % unlockedArenasList.length];
          buyOrEquipArena(next.id);
        };

        return (
          <div className="relative z-15 shrink-0 px-2 sm:px-4 pt-1 landscape-sm:pt-0.5 max-w-[1440px] w-full mx-auto grid grid-cols-4 sm:flex items-center gap-1 sm:gap-1.5">
            <button
              type="button"
              onClick={cycleCardBack}
              className="px-1.5 sm:px-2.5 py-1 landscape-sm:py-0.5 rounded-[4px] bg-[#0e1722]/90 hover:bg-[#162738] border border-[#2d4256] text-[10px] sm:text-[11px] flex items-center justify-center sm:justify-start gap-1 min-w-0 cursor-pointer"
            >
              <Layers className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#5ce6b0] shrink-0" />
              <span className="font-semibold text-[#eef6fc] truncate">
                {equippedBack?.name ?? 'Рубашка'}
              </span>
            </button>

            <button
              type="button"
              onClick={cycleArena}
              className="px-1.5 sm:px-2.5 py-1 landscape-sm:py-0.5 rounded-[4px] bg-[#0e1722]/90 hover:bg-[#162738] border border-[#2d4256] text-[10px] sm:text-[11px] flex items-center justify-center sm:justify-start gap-1 min-w-0 cursor-pointer"
            >
              <MapIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#f4be72] shrink-0" />
              <span className="font-semibold text-[#eef6fc] truncate">
                {equippedArena.name}
              </span>
            </button>

            {onOpenPets && (
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  onOpenPets();
                }}
                className="px-1.5 sm:px-2.5 py-1 landscape-sm:py-0.5 rounded-[4px] bg-[#0e1722]/90 hover:bg-[#162738] border border-[#2d4256] text-[10px] sm:text-[11px] flex items-center justify-center sm:justify-start gap-1 min-w-0 cursor-pointer"
              >
                <PawPrint className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#c084fc] shrink-0" />
                <span className="font-semibold text-[#eef6fc] truncate">
                  {equippedPet?.name ?? 'Питомец'}
                </span>
              </button>
            )}

            {onOpenShopTab && (
              <button
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  onOpenShopTab('cards');
                }}
                className={`px-1.5 sm:px-2.5 py-1 landscape-sm:py-0.5 rounded-[4px] border text-[10px] sm:text-[11px] flex items-center justify-center sm:justify-start gap-1 min-w-0 cursor-pointer sm:ml-auto transition-all ${
                  totalUpgrades > 0
                    ? 'bg-[#0d2a1f] hover:bg-[#133b2c] border-[#34d399]/85 text-[#a7f3d0] font-semibold shadow-[0_0_12px_rgba(52,211,153,0.25)]'
                    : 'bg-[#15201a]/90 hover:bg-[#1f3026] border-[#385742] text-[#bbf7d0]'
                }`}
              >
                {totalUpgrades > 0 && (
                  <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse shrink-0" />
                )}
                <ShoppingBag className="w-3 h-3 shrink-0" />
                <span className="truncate">Апгрейд</span>
                {totalUpgrades > 0 && (
                  <span className="font-led text-[10px] text-[#5ce6b0] tabular-nums shrink-0">
                    {totalUpgrades}
                  </span>
                )}
              </button>
            )}
          </div>
        );
      })()}

      {/* Mobile Portrait Mode Switcher: Колода / Резерв */}
      <div className="relative z-15 md:hidden landscape-sm:hidden shrink-0 px-2 pt-1.5 grid grid-cols-2 gap-1.5">
        <button
          type="button"
          onClick={() => {
            sound.playUiClick();
            setMobilePane('deck');
          }}
          className={`py-1.5 px-2.5 rounded-[4px] border font-display text-xs font-semibold uppercase tracking-[0.06em] flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            mobilePane === 'deck'
              ? 'bg-[#162d3d] border-[#4de2cf] text-[#eef9fc]'
              : 'bg-[#0d141c] border-[#293848] text-[#8da3b8]'
          }`}
        >
          <span>Колода</span>
          <span
            className={`font-led text-[10px] px-1.5 rounded-[2px] tabular-nums ${
              activeDeckIds.length === CUSTOM_DECK_SIZE
                ? 'bg-[#0c261c] text-[#8ef0bd]'
                : 'bg-[#2c1215] text-[#ff9b8e]'
            }`}
          >
            {activeDeckIds.length}/{CUSTOM_DECK_SIZE}
          </span>
        </button>
        <button
          type="button"
          onClick={() => {
            sound.playUiClick();
            setMobilePane('pool');
          }}
          className={`py-1.5 px-2.5 rounded-[4px] border font-display text-xs font-semibold uppercase tracking-[0.06em] flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
            mobilePane === 'pool'
              ? 'bg-[#162d3d] border-[#4de2cf] text-[#eef9fc]'
              : 'bg-[#0d141c] border-[#293848] text-[#8da3b8]'
          }`}
        >
          <span>Резерв</span>
          <span className="font-led text-[10px] px-1.5 rounded-[2px] bg-[#131d28] text-[#98b4cb] tabular-nums">
            {poolCards.length}
          </span>
        </button>
      </div>

      {/* Split-Pane Workspace (Tab-switched on Portrait Mobile, Dual-Pane on md+ & landscape-sm) */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-row gap-1.5 sm:gap-3 px-2 sm:px-4 pb-2 sm:pb-3 pt-1.5 sm:pt-2 max-w-[1440px] w-full mx-auto">
        {/* LEFT PANE: Expanded Selected Cards (15/15) */}
        <section
          ref={leftPaneRef}
          className={`${
            mobilePane === 'deck' ? 'flex' : 'hidden md:flex landscape-sm:flex'
          } flex-1 min-w-0 steel-plate rounded-[6px] flex-col overflow-hidden transition-all duration-150 ${
            isDroppingToLeft
              ? isResistance
                ? 'ring-2 ring-[#76d7f0] border-[#76d7f0] shadow-[inset_0_0_26px_rgba(94,196,226,0.22)]'
                : isCyberAliens
                ? 'ring-2 ring-[#5ce6b0] border-[#34d399] shadow-[inset_0_0_26px_rgba(52,211,153,0.22)]'
                : 'ring-2 ring-[#eb7366] border-[#eb7366] shadow-[inset_0_0_26px_rgba(226,84,68,0.22)]'
              : dragState?.activated && dragState.source === 'pool'
              ? isCyberAliens
                ? 'border-[#34d399]/80'
                : 'border-[#57a6bd]/80'
              : ''
          }`}
        >
          {/* Compact Single-Row Deck Toolbar */}
          <div className="px-2 sm:px-3 py-1.5 bg-gradient-to-b from-[#1a2531] via-[#131c25] to-[#0e151d] border-b border-[#314456] flex items-center justify-between gap-1.5 shrink-0">
            <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
              <LedCounter
                value={`${activeDeckIds.length}/${CUSTOM_DECK_SIZE}`}
                size="xs"
                className={
                  activeDeckIds.length === CUSTOM_DECK_SIZE
                    ? 'border-[#3e8c68] text-[#8ef0bd]'
                    : 'border-[#c25b4e] text-[#ff9b8e]'
                }
              />
              <span className="text-[11px] text-[#9fb0be] hidden md:inline tabular-nums whitespace-nowrap">
                Сущ. {deckComposition.creatures} · Закл. {deckComposition.magic} · Вир. {deckComposition.virus}
              </span>
              {activeMissing > 0 ? (
                <span className="text-[11px] text-[#f39e6d] font-led font-bold truncate tabular-nums">
                  −{activeMissing}
                </span>
              ) : savedNotice ? (
                <span className="text-[11px] text-[#7be3ac] font-medium truncate">
                  {savedNotice}
                </span>
              ) : null}
            </div>

            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              {activeMissing > 0 && (
                <GameButton
                  variant="primary"
                  size="xs"
                  onClick={handleAutoCompleteMissing}
                >
                  <Plus className="w-3 h-3" />
                  <span>До {CUSTOM_DECK_SIZE}</span>
                </GameButton>
              )}

              <GameButton
                variant="secondary"
                size="xs"
                onClick={handleRandomFill}
                title="Случайные"
              >
                <Shuffle className="w-3 h-3 text-[#84d2ea]" />
                <span className="hidden sm:inline">Случайные</span>
              </GameButton>

              <GameButton
                variant="secondary"
                size="xs"
                onClick={handleResetDefault}
                title="Сброс"
              >
                <RotateCcw className="w-3 h-3 text-[#f09e6c]" />
                <span className="hidden lg:inline">Базовая</span>
              </GameButton>

              <GameButton
                variant="secondary"
                size="xs"
                onClick={handleClearActive}
                disabled={activeDeckIds.length === 0}
                title="Очистить"
              >
                <Trash2 className="w-3 h-3 text-[#e67373]" />
              </GameButton>

              <GameButton
                variant="emerald"
                size="xs"
                disabled={!allDecksComplete}
                onClick={handleSaveOnly}
              >
                <Save className="w-3 h-3" />
                <span className="hidden xs:inline sm:inline">Сохр.</span>
              </GameButton>
            </div>
          </div>

          {!isActiveFactionPlayable && (
            <div className="px-3 py-1 bg-[#24190d] border-b border-[#805c28] text-[11px] text-[#f3cb85] flex items-center gap-1.5 shrink-0 font-led tabular-nums">
              <Lock className="w-3.5 h-3.5 shrink-0 text-[#f0ba73]" />
              <span>
                Открыто {factionPool.length}/{CUSTOM_DECK_SIZE}
              </span>
            </div>
          )}

          {/* Left Pane Drop Status */}
          {dragState?.activated && dragState.source === 'pool' && (
            <div
              className={`px-3 py-1 text-center text-[11px] font-display uppercase tracking-wider border-b transition-colors shrink-0 ${
                isDroppingToLeft
                  ? 'bg-[#123642] border-[#5cc3de] text-[#dff9ff]'
                  : 'bg-[#131b22] border-[#2c3844] text-[#9ec4d4]'
              }`}
            >
              {isDeckFull ? `Лимит ${CUSTOM_DECK_SIZE}/${CUSTOM_DECK_SIZE}` : 'В колоду'}
            </div>
          )}

          {/* Expanded Deck Cards Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-2 sm:p-3">
            {deckCards.length === 0 ? (
              <div className="h-full min-h-[140px] flex flex-col items-center justify-center text-center px-4 border border-dashed border-[#343f4d] rounded-[6px] bg-[#0d1117]/60 gap-2">
                <p className="font-display text-sm uppercase tracking-[0.08em] text-[#b4c4d4]">
                  Колода пуста · 0/{CUSTOM_DECK_SIZE}
                </p>
                <GameButton
                  variant="secondary"
                  size="xs"
                  onClick={() => setMobilePane('pool')}
                  className="md:hidden landscape-sm:hidden"
                >
                  Выбрать карты
                </GameButton>
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-4 landscape-sm:grid-cols-5 xl:grid-cols-5 gap-2 sm:gap-3 landscape-sm:gap-1.5 justify-items-center">
                {deckCards.map((card) => {
                  const st = getCardStyleState(economy, card.id);
                  const equippedSkin = getCardSkinById(
                    card.id,
                    st.equippedSkinId,
                    card.side
                  );
                  const useAlt = Boolean(equippedSkin.usesBlankAltFrame);
                  const liveInitiative = getCardUpgradedInitiative(economy, card);
                  const upCheck = getCardUpgradeCheck(economy, card.id);
                  const req = upCheck.requiredCopies;
                  const canUpgrade = upCheck.canUpgrade;
                  const isMaxLevel = upCheck.isMaxLevel;
                  const pct =
                    req !== null
                      ? Math.min(100, Math.round((st.copies / req) * 100))
                      : 100;
                  const remaining = upCheck.missingCopies;

                  return (
                    <div
                      key={card.id}
                      onPointerDown={(e) =>
                        startCardPointerTracking(e, card, 'deck')
                      }
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={() => handleCardTap(card)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardTap(card);
                        }
                      }}
                      title={
                        canUpgrade
                          ? `Готово к улучшению (Ур.${st.level} → Ур.${st.level + 1}, ${upCheck.requiredCredits} кр.) · Клик — просмотр`
                          : upCheck.hasEnoughCopies && !upCheck.hasEnoughCredits
                          ? `Копии собраны · Нужно ещё ${upCheck.missingCredits} кр.`
                          : req !== null
                          ? `Копий: ${st.copies}/${req} (ещё ${remaining} до Ур.${st.level + 1}) · Клик — просмотр`
                          : `Макс. уровень (Ур.4) · Клик — просмотр`
                      }
                      className="group relative w-full max-w-[116px] sm:max-w-[142px] md:max-w-[156px] flex flex-col items-center text-center cursor-pointer transition-transform duration-150 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/80 rounded-[8px]"
                    >
                      <div
                        className={`relative w-full aspect-[811/1142] flex items-center justify-center rounded-[7.5%/5.3%] transition-shadow ${
                          canUpgrade
                            ? 'ring-2 ring-[#34d399] shadow-[0_0_16px_rgba(52,211,153,0.42)] group-hover:shadow-[0_0_22px_rgba(52,211,153,0.58)]'
                            : 'shadow-[0_6px_16px_rgba(0,0,0,0.65)] group-hover:shadow-[0_10px_22px_rgba(0,0,0,0.85)]'
                        }`}
                      >
                        <div
                          style={getCardFrameStyle(card.id, useAlt)}
                          className="card-art-container relative shrink-0"
                        >
                          <img
                            src={equippedSkin.image ?? card.image}
                            alt={card.name}
                            draggable={false}
                            className="w-full h-full object-fill block select-none pointer-events-none rounded-[7.5%/5.3%]"
                          />
                          <CardArtSyncOverlay
                            card={card}
                            useAltArt={useAlt}
                            styleTier={st.tier}
                            displayInitiative={liveInitiative}
                          />
                          <CardVisualFxOverlay
                            side={card.side}
                            tier={st.tier}
                          />
                        </div>

                        {/* Upgrade Ready Corner Trigger */}
                        {canUpgrade && (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              sound.playChestOpen();
                              upgradeCardStyleTier(card.id);
                            }}
                            title={`Улучшить «${card.name}» до Ур.${st.level + 1}`}
                            aria-label={`Улучшить «${card.name}» до Ур.${st.level + 1}`}
                            className="absolute -top-1.5 -left-1.5 z-20 px-1.5 h-5 sm:h-6 rounded-[4px] bg-[#0b2e21]/95 hover:bg-[#134a36] border border-[#34d399] text-[#a7f3d0] flex items-center gap-0.5 text-[10px] font-led font-bold shadow-[0_0_12px_rgba(52,211,153,0.45)] cursor-pointer transition-colors"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                            <ArrowUp className="w-3 h-3 stroke-[2.6]" />
                          </button>
                        )}

                        {/* Quick Remove Button */}
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            removeCardFromDeck(card.id);
                          }}
                          title={`Убрать «${card.name}» из колоды`}
                          aria-label={`Убрать «${card.name}» из колоды`}
                          className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 sm:w-6 sm:h-6 btn-chamfer-sm bg-[#2b1014]/95 border border-[#b94444] text-[#ffd4d1] hover:bg-[#8c2329] hover:text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>

                      <div className="mt-1 w-full px-0.5 font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.04em] text-[#eef5fb] truncate">
                        {card.name}
                      </div>

                      {/* Copy Progress Bar Under Every Card */}
                      <div className="mt-0.5 w-full px-0.5 space-y-0.5">
                        <div className="flex items-center justify-between text-[9px] sm:text-[10px] font-led tabular-nums leading-none">
                          <span
                            className={
                              isMaxLevel
                                ? 'text-[#f3c677]'
                                : canUpgrade
                                ? 'text-[#6ee7b7] font-bold'
                                : 'text-[#89a5bc]'
                            }
                          >
                            Ур.{st.level}
                          </span>
                          <span
                            className={
                              isMaxLevel
                                ? 'text-[#f3c677]'
                                : canUpgrade
                                ? 'text-[#a7f3d0] font-bold'
                                : 'text-[#b7cde0]'
                            }
                          >
                            {req !== null ? `${st.copies}/${req}` : 'МАКС'}
                          </span>
                        </div>

                        <div
                          className={`w-full h-1.5 rounded-[2px] bg-[#080d14] border overflow-hidden ${
                            canUpgrade
                              ? 'border-[#34d399]/80'
                              : isMaxLevel
                              ? 'border-[#c6923f]/65'
                              : 'border-[#253545]'
                          }`}
                        >
                          <div
                            style={{ width: `${pct}%` }}
                            className={`h-full transition-all duration-300 ${
                              isMaxLevel
                                ? 'bg-gradient-to-r from-[#b87d28] to-[#f7ce76]'
                                : canUpgrade
                                ? 'bg-gradient-to-r from-[#10b981] to-[#6ee7b7]'
                                : 'bg-gradient-to-r from-[#2c6b8c] to-[#62c6e8]'
                            }`}
                          />
                        </div>

                        {canUpgrade ? (
                          <button
                            type="button"
                            onPointerDown={(e) => e.stopPropagation()}
                            onClick={(e) => {
                              e.stopPropagation();
                              const res = upgradeCardStyleTier(card.id);
                              if (res.ok) sound.playChestOpen();
                            }}
                            className="w-full py-0.5 rounded-[3px] bg-[#0d3324] hover:bg-[#144d36] border border-[#34d399]/85 text-[#a7f3d0] text-[9px] sm:text-[10px] font-display font-semibold uppercase tracking-[0.04em] flex items-center justify-center gap-1 cursor-pointer transition-colors shadow-[0_0_8px_rgba(52,211,153,0.22)] tabular-nums"
                          >
                            <ArrowUp className="w-2.5 h-2.5 shrink-0" />
                            <span>Ур.{st.level + 1} · {upCheck.requiredCredits}</span>
                          </button>
                        ) : upCheck.hasEnoughCopies && !upCheck.hasEnoughCredits ? (
                          <div className="text-[9px] font-led text-[#f0ba73] leading-none truncate tabular-nums">
                            −{upCheck.missingCredits} кр.
                          </div>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANE: CCG Overlapping Card-Header Rail */}
        <aside
          ref={rightPaneRef}
          className={`${
            mobilePane === 'pool'
              ? 'flex w-full'
              : 'hidden md:flex landscape-sm:flex md:w-[254px] lg:w-[292px] landscape-sm:w-[216px]'
          } shrink-0 steel-plate rounded-[6px] flex-col overflow-hidden transition-all duration-150 ${
            isDroppingToRight
              ? 'ring-2 ring-[#e5685d] border-[#e5685d] shadow-[inset_0_0_24px_rgba(229,104,93,0.22)]'
              : ''
          }`}
        >
          {/* Compact Single-Line Filter & Sort Header */}
          <div className="px-2 py-1.5 bg-gradient-to-b from-[#1a2531] via-[#131c25] to-[#0e151d] border-b border-[#314456] space-y-1.5 shrink-0">
            <div className="flex items-center justify-between gap-1">
              <span className="font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.07em] text-[#eef5fb] truncate">
                {factionTitle}
              </span>
              <button
                type="button"
                onClick={cycleSort}
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#14202c] border border-[#34495e] text-[10px] sm:text-[11px] text-[#cfe0ee] hover:border-[#6bc4e0] cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ArrowUpDown className="w-2.5 h-2.5 text-[#84d2ea]" />
                <span>{SORT_LABELS[sortBy]}</span>
              </button>
            </div>

            {/* Zero-Scroll Single-Row Compact Type Filters */}
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedType('all')}
                className={`px-1.5 py-0.5 rounded-[3px] text-[10px] font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                  selectedType === 'all'
                    ? isResistance
                      ? 'bg-[#17333d] border-[#4de2cf] text-[#ebf9fc]'
                      : isCyberAliens
                      ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5]'
                      : 'bg-[#33161a] border-[#d63e34] text-[#fcebe8]'
                    : 'bg-[#12161c] border-[#2e3640] text-[#a2adb9] hover:text-white'
                }`}
              >
                Все
              </button>
              {availableTypes.map((typeKey) => (
                <button
                  key={typeKey}
                  type="button"
                  onClick={() => setSelectedType(typeKey)}
                  className={`px-1.5 py-0.5 rounded-[3px] text-[10px] font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                    selectedType === typeKey
                      ? isResistance
                        ? 'bg-[#17333d] border-[#4de2cf] text-[#ebf9fc]'
                        : isCyberAliens
                        ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5]'
                        : 'bg-[#33161a] border-[#d63e34] text-[#fcebe8]'
                      : 'bg-[#12161c] border-[#2e3640] text-[#a2adb9] hover:text-white'
                  }`}
                >
                  {TYPE_SHORT_LABELS[typeKey]}
                </button>
              ))}
              {hasHiddenCards && (
                <button
                  type="button"
                  onClick={() => setSelectedType('hidden')}
                  className={`px-1.5 py-0.5 rounded-[3px] text-[10px] font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                    selectedType === 'hidden'
                      ? 'bg-[#173042] border-[#66c5df] text-[#dff6ff]'
                      : 'bg-[#12161c] border-[#2e3640] text-[#a2adb9] hover:text-white'
                  }`}
                >
                  Приз.
                </button>
              )}
              <button
                type="button"
                onClick={() => setHidePickedInPool((v) => !v)}
                className={`ml-auto px-1.5 py-0.5 rounded-[3px] text-[10px] font-medium border cursor-pointer transition-colors whitespace-nowrap ${
                  hidePickedInPool
                    ? 'bg-[#133124] border-[#4ade80] text-[#dcfce7]'
                    : 'bg-[#12161c] border-[#2e3640] text-[#a2adb9] hover:text-white'
                }`}
              >
                Своб.
              </button>
            </div>
          </div>

          {isDroppingToRight && (
            <div className="px-2 py-1 text-center text-[10px] sm:text-[11px] font-display uppercase tracking-wider bg-[#3b1519] border-b border-[#d6574f] text-[#ffd9d5] shrink-0">
              Убрать из колоды
            </div>
          )}

          {/* Overlapping CCG Card-Header Stack */}
          <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar px-2 py-2">
            {poolCards.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8d98a5] px-2 font-display uppercase tracking-wider">
                Пусто
              </div>
            ) : (
              <div className="flex flex-col pb-3 max-w-[360px] mx-auto w-full">
                {poolCards.map((card, idx) => {
                  const isInDeck = activeDeckSet.has(card.id);
                  const isSummonOnly = Boolean(card.isHiddenSpell);
                  const st = getCardStyleState(economy, card.id);
                  const req = getRequiredCopiesForNextLevel(st.level);
                  const canUpgrade = !isSummonOnly && canUpgradeCardByCopies(economy, card.id);
                  return (
                    <div
                      key={card.id}
                      onPointerDown={(e) =>
                        startCardPointerTracking(e, card, 'pool')
                      }
                      onContextMenu={(e) => e.preventDefault()}
                      onClick={() => handleCardTap(card)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          handleCardTap(card);
                        }
                      }}
                      style={{
                        zIndex: idx + 1,
                        touchAction: 'pan-y',
                      }}
                      className={`group relative w-full aspect-[811/238] overflow-hidden rounded-t-[8px] cursor-pointer transition-transform duration-150 hover:-translate-y-1 hover:z-[60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/90 shadow-[0_-4px_12px_rgba(0,0,0,0.78)] ${
                        idx > 0 ? '-mt-[6px] sm:-mt-[8px]' : ''
                      } ${
                        canUpgrade
                          ? 'ring-2 ring-inset ring-[#34d399]/95 shadow-[0_0_14px_rgba(52,211,153,0.34)]'
                          : isInDeck
                          ? 'ring-1 ring-inset ring-[#4ade80]/70 brightness-[0.75] hover:brightness-95'
                          : isSummonOnly
                          ? 'ring-1 ring-inset ring-[#60b5d6]/45 brightness-[0.9] hover:brightness-105'
                          : 'ring-1 ring-inset ring-white/15 hover:ring-[#8bd2de]/75'
                      }`}
                    >
                      {/* Full-Proportion Card Artwork Cropped to Top Header Strip */}
                      {(() => {
                        const equippedSkin = getCardSkinById(
                          card.id,
                          st.equippedSkinId,
                          card.side
                        );
                        const useAlt = Boolean(equippedSkin.usesBlankAltFrame);
                        const liveInitiative = getCardUpgradedInitiative(economy, card);
                        return (
                          <div
                            style={getCardFrameStyle(card.id, useAlt)}
                            className="absolute top-0 left-1/2 -translate-x-1/2 card-art-container pointer-events-none"
                          >
                            <img
                              src={equippedSkin.image ?? card.image}
                              alt={card.name}
                              draggable={false}
                              className="w-full h-full object-fill block select-none pointer-events-none"
                            />
                            <CardArtSyncOverlay
                              card={card}
                              muted={isInDeck && !canUpgrade}
                              useAltArt={useAlt}
                              styleTier={st.tier}
                              displayInitiative={liveInitiative}
                            />
                          </div>
                        );
                      })()}

                      {/* Subtle Bottom Vignette Seam for Stack Depth */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-[#07090d]/90 via-[#07090d]/40 to-transparent"
                      />

                      {/* Armor / Ready-to-Upgrade Left Indicators */}
                      {(canUpgrade || (card.armor ?? 0) > 0) && (
                        <div className="pointer-events-none absolute bottom-1 left-1.5 z-10 flex items-center gap-1">
                          {(card.armor ?? 0) > 0 && (
                            <div
                              title={`Броня: ${card.armor}`}
                              className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[3px] bg-[#111922]/94 border border-[#d49a45]/90 text-[#f7dca8] text-[9px] sm:text-[10px] font-led font-bold shadow-[0_2px_8px_rgba(0,0,0,0.9)] tabular-nums"
                            >
                              <Shield className="w-2.5 h-2.5 shrink-0" />
                              <span>{card.armor}</span>
                            </div>
                          )}
                          {canUpgrade && (
                            <div className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#0a2b1e]/95 border border-[#34d399] text-[#a7f3d0] text-[9px] sm:text-[10px] font-led font-bold shadow-[0_0_10px_rgba(52,211,153,0.4)]">
                              <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse" />
                              <ArrowUp className="w-2.5 h-2.5 stroke-[2.8]" />
                              <span>{st.copies}/{req}</span>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Direct 1-Tap Add/Remove Action or Summon Badge */}
                      {isSummonOnly ? (
                        <div className="pointer-events-none absolute bottom-1 right-1.5 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[3px] bg-[#102636]/95 border border-[#5cb6d6]/70 text-[#9ce2fa] text-[9px] font-display font-semibold uppercase tracking-wider shadow">
                          <Sparkles className="w-2.5 h-2.5" />
                          <span>Призыв</span>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onPointerDown={(e) => e.stopPropagation()}
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleCardInDeck(card.id);
                          }}
                          disabled={!isInDeck && isDeckFull}
                          aria-label={isInDeck ? `Убрать ${card.name}` : `Добавить ${card.name}`}
                          className={`absolute bottom-1 right-1.5 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[3px] border text-[9px] sm:text-[10px] font-display font-semibold uppercase tracking-wider shadow cursor-pointer transition-colors ${
                            isInDeck
                              ? 'bg-[#0d2d20]/95 hover:bg-[#5c1a20] border-[#4ade80]/80 hover:border-[#eb6a61] text-[#8ef0bd] hover:text-[#ffd9d5]'
                              : isDeckFull
                              ? 'bg-[#141a22]/85 border-[#2c3844] text-[#6d7c8a] cursor-not-allowed'
                              : 'bg-[#122a38]/95 hover:bg-[#194055] border-[#4de2cf]/75 text-[#c8f7ff]'
                          }`}
                        >
                          {isInDeck ? (
                            <>
                              <Check className="w-2.5 h-2.5 stroke-[3]" />
                              <span>В колоде</span>
                            </>
                          ) : (
                            <>
                              <Plus className="w-2.5 h-2.5 stroke-[2.8]" />
                              <span>Взять</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </aside>
      </div>

      {/* Floating Ghost Card Preview During Drag */}
      {dragState?.activated && (
        <div
          aria-hidden="true"
          style={{
            left: dragState.x,
            top: dragState.y,
            transform: 'translate(-50%, -62%) rotate(-2deg) scale(1.04)',
          }}
          className="fixed z-[80] pointer-events-none w-[96px] sm:w-[122px] aspect-[811/1142] flex items-center justify-center rounded-[8px] shadow-[0_18px_38px_rgba(0,0,0,0.9)] ring-2 ring-[#7fe1fa]"
        >
          {(() => {
            const st = getCardStyleState(economy, dragState.card.id);
            const equippedSkin = getCardSkinById(
              dragState.card.id,
              st.equippedSkinId,
              dragState.card.side
            );
            const useAlt = Boolean(equippedSkin.usesBlankAltFrame);
            return (
              <div
                style={getCardFrameStyle(dragState.card.id, useAlt)}
                className="card-art-container relative shrink-0"
              >
                <img
                  src={equippedSkin.image ?? dragState.card.image}
                  alt={dragState.card.name}
                  draggable={false}
                  className="w-full h-full object-fill block rounded-[7.5%/5.3%]"
                />
                <CardArtSyncOverlay
                  card={dragState.card}
                  useAltArt={useAlt}
                  styleTier={st.tier}
                  displayInitiative={getCardUpgradedInitiative(economy, dragState.card)}
                />
              </div>
            );
          })()}
        </div>
      )}

      {/* Fullscreen Card Inspect + Add/Remove Deck Action */}
      <CardInspectModal
        inspectState={
          inspectedCard
            ? {
                card: inspectedCard,
                mode: 'inspect',
                ownerLabel: factionTitle,
                showRuleDetails: true,
              }
            : null
        }
        deckAction={
          inspectedCard && !inspectedCard.isHiddenSpell
            ? {
                isInDeck: activeDeckSet.has(inspectedCard.id),
                isDeckFull,
                deckCount: activeDeckIds.length,
                maxDeckSize: CUSTOM_DECK_SIZE,
                onToggle: () => toggleCardInDeck(inspectedCard.id),
              }
            : undefined
        }
        onClose={() => setInspectedCard(null)}
      />
    </div>
  );
};

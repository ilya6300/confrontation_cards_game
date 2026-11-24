import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CardDefinition, CardSide, CardType } from '../types/game';
import { CARD_TYPE_NAMES, getCardsBySide } from '../data/cards';
import {
  CUSTOM_DECK_SIZE,
  CustomDecksMap,
  getDefaultDeckIds,
  getRandomDeckIds,
  normalizeDeckIds,
} from '../data/decks';
import { CardInspectModal } from './CardInspectModal';
import { CardArtSyncOverlay } from './CardArtSyncOverlay';
import { GameButton } from './GameButton';
import { AudioControlsButton } from './AudioControlsButton';
import { FullscreenButton } from './FullscreenButton';
import { MenuBackground } from './MenuBackground';
import { LedCounter } from './TacticalChrome';
import { sound } from '../utils/sound';
import {
  Shield,
  Skull,
  BookOpen,
  ArrowUpDown,
  Shuffle,
  RotateCcw,
  Check,
  Trash2,
  Save,
  X,
  Plus,
} from 'lucide-react';

type SortKey = 'initiative' | 'rank' | 'name';

interface DeckBuilderProps {
  initialDecks: CustomDecksMap;
  initialSide?: CardSide;
  onSaveDecks: (decks: CustomDecksMap) => void;
  onBackToMenu: () => void;
  onOpenRules: () => void;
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
}) => {
  const [activeSide, setActiveSide] = useState<CardSide>(initialSide);
  const [draftDecks, setDraftDecks] = useState<CustomDecksMap>(() => ({
    resistance: normalizeDeckIds('resistance', initialDecks.resistance, true),
    dark_side: normalizeDeckIds('dark_side', initialDecks.dark_side, true),
  }));
  const [selectedType, setSelectedType] = useState<CardType | 'all'>('all');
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

  const resistancePool = useMemo(() => getCardsBySide('resistance'), []);
  const darkSidePool = useMemo(() => getCardsBySide('dark_side'), []);

  const factionPool =
    activeSide === 'resistance' ? resistancePool : darkSidePool;
  const activeDeckIds = draftDecks[activeSide];
  const activeDeckSet = useMemo(() => new Set(activeDeckIds), [activeDeckIds]);

  const resistanceCount = draftDecks.resistance.length;
  const darkSideCount = draftDecks.dark_side.length;
  const bothDecksComplete =
    resistanceCount === CUSTOM_DECK_SIZE && darkSideCount === CUSTOM_DECK_SIZE;
  const activeMissing = Math.max(0, CUSTOM_DECK_SIZE - activeDeckIds.length);
  const isDeckFull = activeDeckIds.length >= CUSTOM_DECK_SIZE;

  const availableTypes = useMemo(() => {
    const order: CardType[] = ['creature', 'magic', 'virus'];
    const present = new Set(factionPool.map((c) => c.type));
    return order.filter((t) => present.has(t));
  }, [factionPool]);

  const sortCards = useCallback(
    (cards: CardDefinition[]) => {
      return [...cards].sort((a, b) => {
        if (sortBy === 'initiative') {
          if (b.initiative !== a.initiative) return b.initiative - a.initiative;
          return b.rank - a.rank;
        }
        if (sortBy === 'rank') {
          if (b.rank !== a.rank) return b.rank - a.rank;
          return b.initiative - a.initiative;
        }
        return a.name.localeCompare(b.name, 'ru');
      });
    },
    [sortBy]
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
        ? factionPool
        : factionPool.filter((c) => c.type === selectedType);

    if (hidePickedInPool) {
      filtered = filtered.filter((c) => !activeDeckSet.has(c.id));
    }

    return sortCards(filtered);
  }, [factionPool, selectedType, hidePickedInPool, activeDeckSet, sortCards]);

  const isResistance = activeSide === 'resistance';
  const factionTitle = isResistance ? 'Сопротивление' : 'Тёмная сторона';

  const commitIfBothComplete = useCallback(
    (nextDecks: CustomDecksMap) => {
      if (
        nextDecks.resistance.length === CUSTOM_DECK_SIZE &&
        nextDecks.dark_side.length === CUSTOM_DECK_SIZE
      ) {
        onSaveDecks(nextDecks);
      }
    },
    [onSaveDecks]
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
        commitIfBothComplete(nextDecks);
        return nextDecks;
      });
    },
    [activeSide, commitIfBothComplete]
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
    const nextDecks = {
      ...draftDecks,
      [activeSide]: getDefaultDeckIds(activeSide),
    };
    setDraftDecks(nextDecks);
    commitIfBothComplete(nextDecks);
  };

  const handleRandomFill = () => {
    sound.playSelect();
    setSavedNotice('Случайные 15 карт');
    const nextDecks = {
      ...draftDecks,
      [activeSide]: getRandomDeckIds(activeSide, CUSTOM_DECK_SIZE),
    };
    setDraftDecks(nextDecks);
    commitIfBothComplete(nextDecks);
  };

  const handleAutoCompleteMissing = () => {
    sound.playSelect();
    const randomOrder = getRandomDeckIds(activeSide, factionPool.length);
    const filled = [...activeDeckIds];
    for (const id of randomOrder) {
      if (filled.length >= CUSTOM_DECK_SIZE) break;
      if (!filled.includes(id)) filled.push(id);
    }
    const nextDecks = { ...draftDecks, [activeSide]: filled };
    setDraftDecks(nextDecks);
    commitIfBothComplete(nextDecks);
    setSavedNotice('Дополнено до 15');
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
    if (!bothDecksComplete) return;
    sound.playSelect();
    onSaveDecks(draftDecks);
    setSavedNotice('Сохранено ✓');
  };

  const handleBack = () => {
    if (bothDecksComplete) {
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
    <div className="relative h-dvh w-screen overflow-hidden bg-[#090b0e] text-[#e6dac9] flex flex-col select-none">
      <MenuBackground tone="catalog" />

      {/* Slim Single-Row Command Bar with Embedded Faction Switcher */}
      <header className="relative z-20 h-10 sm:h-11 landscape-sm:h-9 px-2 sm:px-3.5 steel-bar border-x-0 border-t-0 border-b-[#343d47] flex items-center justify-between gap-1.5 sm:gap-2 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <GameButton variant="secondary" size="xs" onClick={handleBack}>
            ← Меню
          </GameButton>

          <div className="h-4 w-px bg-[#38414b] shrink-0 hidden sm:block" />

          {/* Compact Faction Switcher */}
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveSide('resistance');
                setSelectedType('all');
                setSavedNotice(null);
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-[3px] border flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isResistance
                  ? 'bg-[#17333d] border-[#66c5df] text-[#eef9fc]'
                  : 'bg-[#12161c] border-[#2e3640] text-[#98a3af] hover:text-[#e6dac9]'
              }`}
            >
              <Shield
                className={`w-3.5 h-3.5 shrink-0 ${
                  isResistance ? 'text-[#84d2ea]' : 'text-[#6c7885]'
                }`}
              />
              <span className="sm:hidden">Сопр.</span>
              <span className="hidden sm:inline">Сопротивление</span>
              <span
                className={`font-led text-[10px] px-1 rounded-[2px] ${
                  resistanceCount === CUSTOM_DECK_SIZE
                    ? 'bg-[#0c261c] text-[#8ef0bd]'
                    : 'bg-[#2c1215] text-[#ff9b8e]'
                }`}
              >
                {resistanceCount}/{CUSTOM_DECK_SIZE}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveSide('dark_side');
                setSelectedType('all');
                setSavedNotice(null);
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-[3px] border flex items-center gap-1 sm:gap-1.5 text-[11px] sm:text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                !isResistance
                  ? 'bg-[#33161a] border-[#d25a50] text-[#fcebe8]'
                  : 'bg-[#12161c] border-[#2e3640] text-[#98a3af] hover:text-[#e6dac9]'
              }`}
            >
              <Skull
                className={`w-3.5 h-3.5 shrink-0 ${
                  !isResistance ? 'text-[#eb6b54]' : 'text-[#6c7885]'
                }`}
              />
              <span className="sm:hidden">Тьма</span>
              <span className="hidden sm:inline">Тёмная сторона</span>
              <span
                className={`font-led text-[10px] px-1 rounded-[2px] ${
                  darkSideCount === CUSTOM_DECK_SIZE
                    ? 'bg-[#0c261c] text-[#8ef0bd]'
                    : 'bg-[#2c1215] text-[#ff9b8e]'
                }`}
              >
                {darkSideCount}/{CUSTOM_DECK_SIZE}
              </span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <AudioControlsButton />
          <FullscreenButton />
          <GameButton variant="secondary" size="xs" onClick={onOpenRules}>
            <BookOpen className="w-3.5 h-3.5 text-[#d9c9b4]" />
            <span className="hidden md:inline">Правила</span>
          </GameButton>
        </div>
      </header>

      {/* CCG Split-Pane Workspace: Left = Expanded Active Deck | Right = Overlapping Card-Header Rail */}
      <div className="relative z-10 flex-1 min-h-0 flex flex-row gap-2 sm:gap-3 px-2 sm:px-4 pb-2 sm:pb-3 pt-1.5 sm:pt-2 max-w-[1440px] w-full mx-auto">
        {/* LEFT PANE: Expanded Selected Cards (15/15) */}
        <section
          ref={leftPaneRef}
          className={`flex-1 min-w-0 steel-plate rounded-[6px] flex flex-col overflow-hidden transition-all duration-150 ${
            isDroppingToLeft
              ? isResistance
                ? 'ring-2 ring-[#76d7f0] border-[#76d7f0] shadow-[inset_0_0_26px_rgba(94,196,226,0.22)]'
                : 'ring-2 ring-[#eb7366] border-[#eb7366] shadow-[inset_0_0_26px_rgba(226,84,68,0.22)]'
              : dragState?.activated && dragState.source === 'pool'
              ? 'border-[#57a6bd]/80'
              : ''
          }`}
        >
          {/* Compact Deck Toolbar */}
          <div className="px-2 sm:px-3 py-1.5 bg-[#12161c]/90 border-b border-[#303842] flex flex-wrap items-center justify-between gap-1.5 shrink-0">
            <div className="flex items-center gap-2 min-w-0">
              <span className="font-display text-xs sm:text-sm font-semibold uppercase tracking-[0.07em] text-[#f3eadc] whitespace-nowrap">
                В колоде
              </span>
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
                Существ: {deckComposition.creatures} · Закл.:{' '}
                {deckComposition.magic} · Вирус: {deckComposition.virus}
              </span>
              {activeMissing > 0 ? (
                <span className="text-[11px] text-[#f39e6d] font-medium truncate">
                  Ещё {activeMissing}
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
                  title={`Случайно дополнить до ${CUSTOM_DECK_SIZE} карт`}
                >
                  <Plus className="w-3 h-3" />
                  <span>До {CUSTOM_DECK_SIZE}</span>
                </GameButton>
              )}

              <GameButton
                variant="secondary"
                size="xs"
                onClick={handleRandomFill}
                title="Собрать случайные 15 карт"
              >
                <Shuffle className="w-3 h-3 text-[#84d2ea]" />
                <span className="hidden sm:inline">Случайные</span>
              </GameButton>

              <GameButton
                variant="secondary"
                size="xs"
                onClick={handleResetDefault}
                title="Базовая колода (15 карт)"
              >
                <RotateCcw className="w-3 h-3 text-[#f09e6c]" />
                <span className="hidden lg:inline">По умолч.</span>
              </GameButton>

              <GameButton
                variant="secondary"
                size="xs"
                onClick={handleClearActive}
                disabled={activeDeckIds.length === 0}
                title="Очистить колоду"
              >
                <Trash2 className="w-3 h-3 text-[#e67373]" />
              </GameButton>

              <GameButton
                variant="emerald"
                size="xs"
                disabled={!bothDecksComplete}
                onClick={handleSaveOnly}
              >
                <Save className="w-3 h-3" />
                <span>Сохранить</span>
              </GameButton>
            </div>
          </div>

          {/* Left Pane Drop Hint Strip when dragging */}
          {dragState?.activated && dragState.source === 'pool' && (
            <div
              className={`px-3 py-1 text-center text-[11px] font-medium border-b transition-colors shrink-0 ${
                isDroppingToLeft
                  ? 'bg-[#123642] border-[#5cc3de] text-[#dff9ff]'
                  : 'bg-[#131b22] border-[#2c3844] text-[#9ec4d4]'
              }`}
            >
              {isDeckFull
                ? 'Колода заполнена (15/15) — сначала уберите любую карту'
                : 'Перенесите сюда и отпустите, чтобы добавить в колоду'}
            </div>
          )}

          {/* Expanded Deck Cards Grid */}
          <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar p-2 sm:p-3">
            {deckCards.length === 0 ? (
              <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center px-4 border border-dashed border-[#343f4d] rounded-[6px] bg-[#0d1117]/60">
                <p className="font-display text-xs sm:text-sm uppercase tracking-[0.08em] text-[#d8cec0] mb-1">
                  Колода пуста (0/{CUSTOM_DECK_SIZE})
                </p>
                <p className="text-[11px] sm:text-xs text-[#919eab] max-w-xs leading-relaxed">
                  Нажмите на любую шапку карты справа для подробного просмотра,
                  или зажмите её пальцем / ПКМ и перенесите сюда.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5 gap-2 sm:gap-3 justify-items-center">
                {deckCards.map((card) => (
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
                    title="Клик — открыть на весь экран · ПКМ или перетаскивание вправо — убрать"
                    className="group relative w-full max-w-[116px] sm:max-w-[142px] md:max-w-[156px] flex flex-col items-center text-center cursor-pointer transition-transform duration-150 hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/80 rounded-[8px]"
                  >
                    <div className="relative w-full aspect-[811/1142] card-art-container rounded-[7.5%/5.3%] shadow-[0_6px_16px_rgba(0,0,0,0.65)] group-hover:shadow-[0_10px_22px_rgba(0,0,0,0.85)]">
                      <img
                        src={card.image}
                        alt={card.name}
                        draggable={false}
                        className="w-full h-full object-contain block select-none pointer-events-none"
                      />
                      <CardArtSyncOverlay card={card} />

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
                        className="absolute -top-1.5 -right-1.5 z-20 w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-[#2b1014]/95 border border-[#b94444] text-[#ffd4d1] hover:bg-[#8c2329] hover:text-white flex items-center justify-center shadow-md cursor-pointer transition-colors"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </div>

                    <div className="mt-1 w-full px-0.5 font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.04em] text-[#efe5d7] truncate">
                      {card.name}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* RIGHT PANE: CCG Overlapping Card-Header Rail */}
        <aside
          ref={rightPaneRef}
          className={`w-[152px] sm:w-[216px] md:w-[254px] lg:w-[286px] shrink-0 steel-plate rounded-[6px] flex flex-col overflow-hidden transition-all duration-150 ${
            isDroppingToRight
              ? 'ring-2 ring-[#e5685d] border-[#e5685d] shadow-[inset_0_0_24px_rgba(229,104,93,0.22)]'
              : ''
          }`}
        >
          {/* Compact Filter & Sort Header */}
          <div className="px-2 py-1.5 bg-[#12161c]/90 border-b border-[#303842] space-y-1.5 shrink-0">
            <div className="flex items-center justify-between gap-1">
              <span className="font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.07em] text-[#ece2d3] truncate">
                {factionTitle}
              </span>
              <button
                type="button"
                onClick={cycleSort}
                title="Переключить сортировку"
                className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-[3px] bg-[#1a2028] border border-[#384350] text-[10px] sm:text-[11px] text-[#cdd7e1] hover:border-[#6a798a] cursor-pointer shrink-0 whitespace-nowrap"
              >
                <ArrowUpDown className="w-2.5 h-2.5 text-[#84d2ea]" />
                <span>{SORT_LABELS[sortBy]}</span>
              </button>
            </div>

            {/* Compact Type Filters */}
            <div className="flex flex-wrap items-center gap-1">
              <button
                type="button"
                onClick={() => setSelectedType('all')}
                className={`px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-medium border cursor-pointer transition-colors ${
                  selectedType === 'all'
                    ? isResistance
                      ? 'bg-[#17333d] border-[#59b6cf] text-[#ebf9fc]'
                      : 'bg-[#33161a] border-[#c74e46] text-[#fcebe8]'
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
                  className={`px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-medium border cursor-pointer transition-colors ${
                    selectedType === typeKey
                      ? isResistance
                        ? 'bg-[#17333d] border-[#59b6cf] text-[#ebf9fc]'
                        : 'bg-[#33161a] border-[#c74e46] text-[#fcebe8]'
                      : 'bg-[#12161c] border-[#2e3640] text-[#a2adb9] hover:text-white'
                  }`}
                >
                  {TYPE_SHORT_LABELS[typeKey]}
                </button>
              ))}
              <button
                type="button"
                onClick={() => setHidePickedInPool((v) => !v)}
                title="Скрыть карты, которые уже в колоде"
                className={`px-1.5 py-0.5 rounded-[3px] text-[10px] sm:text-[11px] font-medium border cursor-pointer transition-colors ${
                  hidePickedInPool
                    ? 'bg-[#133124] border-[#4ade80] text-[#dcfce7]'
                    : 'bg-[#12161c] border-[#2e3640] text-[#a2adb9] hover:text-white'
                }`}
              >
                Доступн.
              </button>
            </div>
          </div>

          {isDroppingToRight && (
            <div className="px-2 py-1 text-center text-[10px] sm:text-[11px] font-medium bg-[#3b1519] border-b border-[#d6574f] text-[#ffd9d5] shrink-0">
              Отпустите, чтобы убрать из колоды
            </div>
          )}

          {/* Overlapping CCG Card-Header Stack */}
          <div className="flex-1 min-h-0 overflow-y-auto steel-scrollbar px-1.5 sm:px-2 py-2">
            {poolCards.length === 0 ? (
              <div className="py-8 text-center text-[11px] text-[#8d98a5] px-2">
                Все карты этого фильтра уже в колоде
              </div>
            ) : (
              <div className="flex flex-col pb-3">
                {poolCards.map((card, idx) => {
                  const isInDeck = activeDeckSet.has(card.id);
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
                      title={`${card.name} · Клик — на весь экран · Зажать/ПКМ — перенести в колоду`}
                      style={{
                        zIndex: idx + 1,
                        touchAction: 'pan-y',
                      }}
                      className={`group relative w-full aspect-[811/238] overflow-hidden rounded-t-[8px] cursor-pointer transition-transform duration-150 hover:-translate-y-1 hover:z-[60] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/90 shadow-[0_-4px_12px_rgba(0,0,0,0.78)] ${
                        idx > 0 ? '-mt-[6px] sm:-mt-[8px]' : ''
                      } ${
                        isInDeck
                          ? 'ring-1 ring-inset ring-[#4ade80]/70 brightness-[0.72] hover:brightness-95'
                          : 'ring-1 ring-inset ring-white/15 hover:ring-[#8bd2de]/75'
                      }`}
                    >
                      {/* Full-Proportion Card Artwork Cropped to Top Header Strip */}
                      <div className="absolute top-0 left-0 right-0 aspect-[811/1142] card-art-container pointer-events-none">
                        <img
                          src={card.image}
                          alt={card.name}
                          draggable={false}
                          className="w-full h-full object-contain block select-none pointer-events-none"
                        />
                        <CardArtSyncOverlay card={card} muted={isInDeck} />
                      </div>

                      {/* Subtle Bottom Vignette Seam for Stack Depth */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-[#07090d]/90 via-[#07090d]/40 to-transparent"
                      />

                      {/* Crisp Check Indicator when Already in Deck */}
                      {isInDeck && (
                        <div className="pointer-events-none absolute bottom-1 right-1.5 z-10 inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-[3px] bg-[#0d2d20]/95 border border-[#4ade80]/75 text-[#8ef0bd] text-[9px] sm:text-[10px] font-display font-semibold uppercase tracking-wider shadow">
                          <Check className="w-2.5 h-2.5 stroke-[3]" />
                          <span className="hidden sm:inline">В колоде</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="px-2 py-1 bg-[#0d1116] border-t border-[#28303a] text-[10px] text-[#8d9aa6] text-center shrink-0 truncate">
            Тап — крупно · Удержание/ПКМ — перетащить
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
          className="fixed z-[80] pointer-events-none w-[96px] sm:w-[122px] aspect-[811/1142] card-art-container rounded-[8px] shadow-[0_18px_38px_rgba(0,0,0,0.9)] ring-2 ring-[#7fe1fa]"
        >
          <img
            src={dragState.card.image}
            alt={dragState.card.name}
            draggable={false}
            className="w-full h-full object-contain block"
          />
          <CardArtSyncOverlay card={dragState.card} />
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
          inspectedCard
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

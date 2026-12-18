import React, { useCallback, useMemo, useState } from 'react';
import { CardDefinition, CardSide, CardType } from '../types/game';
import { getAllCardsBySide } from '../data/cards';
import { getCardSkinById } from '../data/cosmetics';
import {
  canUpgradeCardByCopies,
  getCardStyleState,
  getCardUpgradedInitiative,
  getRequiredCopiesForNextLevel,
  isCardUnlocked,
  useEconomy,
} from '../utils/economy';
import { sound } from '../utils/sound';
import { CardInspectModal } from './CardInspectModal';
import { CardArtSyncOverlay, getCardFrameStyle } from './CardArtSyncOverlay';
import { CardVisualFxOverlay } from './CardVisualFxOverlay';
import { GameButton } from './GameButton';
import { SettingsButton } from './SettingsModal';
import { MenuBackground } from './MenuBackground';
import { RulesContent } from './RulesModal';
import {
  ArrowUp,
  ArrowUpDown,
  BookOpen,
  Cpu,
  Lock,
  Search,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  X,
} from 'lucide-react';

type EncyclopediaMainTab = 'cards' | 'rules';
type EncyclopediaFilter = CardType | 'all' | 'hidden';
type EncyclopediaSort = 'initiative' | 'rank' | 'name';

interface CardEncyclopediaProps {
  initialSide?: CardSide;
  onBackToMenu: () => void;
  onOpenRules?: () => void;
  onOpenSettings?: () => void;
}

const FILTER_OPTIONS: Array<{ id: EncyclopediaFilter; label: string }> = [
  { id: 'all', label: 'Все' },
  { id: 'creature', label: 'Сущ.' },
  { id: 'magic', label: 'Закл.' },
  { id: 'virus', label: 'Вирус' },
  { id: 'hidden', label: 'Призыв' },
];

const SORT_LABELS: Record<EncyclopediaSort, string> = {
  initiative: '⚡ Иниц.',
  rank: 'Ранг',
  name: 'А–Я',
};

export const CardEncyclopedia: React.FC<CardEncyclopediaProps> = ({
  initialSide = 'resistance',
  onBackToMenu,
  onOpenRules,
  onOpenSettings,
}) => {
  const economy = useEconomy();
  const [activeMainTab, setActiveMainTab] = useState<EncyclopediaMainTab>('cards');
  const [activeSide, setActiveSide] = useState<CardSide>(initialSide);
  const [filter, setFilter] = useState<EncyclopediaFilter>('all');
  const [sortBy, setSortBy] = useState<EncyclopediaSort>('initiative');
  const [searchQuery, setSearchQuery] = useState('');
  const [inspectedCard, setInspectedCard] = useState<CardDefinition | null>(
    null
  );

  const resistanceAll = useMemo(() => getAllCardsBySide('resistance'), []);
  const darkAll = useMemo(() => getAllCardsBySide('dark_side'), []);
  const cyberAll = useMemo(() => getAllCardsBySide('cyber_aliens'), []);

  const factionAllCards =
    activeSide === 'resistance'
      ? resistanceAll
      : activeSide === 'dark_side'
      ? darkAll
      : cyberAll;

  const unlockedInFactionCount = useMemo(
    () => factionAllCards.filter((c) => !c.isHiddenSpell && isCardUnlocked(economy, c.id)).length,
    [factionAllCards, economy]
  );
  const totalPlayableInFactionCount = useMemo(
    () => factionAllCards.filter((c) => !c.isHiddenSpell).length,
    [factionAllCards]
  );

  const hasHiddenInFaction = useMemo(
    () => factionAllCards.some((c) => Boolean(c.isHiddenSpell)),
    [factionAllCards]
  );

  const visibleFilterOptions = useMemo(
    () =>
      FILTER_OPTIONS.filter((opt) => {
        if (opt.id === 'hidden') return hasHiddenInFaction;
        if (opt.id === 'all') return true;
        return factionAllCards.some((c) => c.type === opt.id);
      }),
    [factionAllCards, hasHiddenInFaction]
  );

  const filteredCards = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    let list = factionAllCards.filter((card) => {
      if (filter === 'hidden') {
        if (!card.isHiddenSpell) return false;
      } else if (filter !== 'all') {
        if (card.type !== filter) return false;
      }
      if (q) {
        const matchName = card.name.toLowerCase().includes(q);
        const matchDesc = card.description.toLowerCase().includes(q);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });

    list = [...list].sort((a, b) => {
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

    if (filter === 'all') {
      return [
        ...list.filter((c) => !c.isHiddenSpell),
        ...list.filter((c) => Boolean(c.isHiddenSpell)),
      ];
    }
    return list;
  }, [factionAllCards, filter, searchQuery, sortBy, economy]);

  const cycleSort = useCallback(() => {
    sound.playUiClick();
    setSortBy((prev) =>
      prev === 'initiative' ? 'rank' : prev === 'rank' ? 'name' : 'initiative'
    );
  }, []);

  const isResistance = activeSide === 'resistance';
  const isDarkSide = activeSide === 'dark_side';
  const isCyberAliens = activeSide === 'cyber_aliens';

  const switchSide = (side: CardSide) => {
    sound.playUiClick();
    setActiveSide(side);
    setFilter('all');
  };

  return (
    <div className="relative h-dvh w-full overflow-hidden flex flex-col bg-[#080c12] text-[#e6eef5]">
      <MenuBackground tone="bright" />

      {/* Slim Single-Row Command Header */}
      <header className="relative z-20 shrink-0 h-11 sm:h-12 landscape-sm:h-9 px-2.5 sm:px-4 steel-bar border-x-0 border-t-0 border-b-[#34495e] flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <GameButton
            variant="secondary"
            size="xs"
            onClick={() => {
              sound.playUiClick();
              onBackToMenu();
            }}
          >
            ← Меню
          </GameButton>

          <div className="h-4 w-px bg-[#354759] shrink-0" />

          <div className="flex items-center gap-1.5 min-w-0">
            <BookOpen className="w-4 h-4 text-[#4de2cf] shrink-0 hidden sm:block" />
            <h1 className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.07em] text-[#eef6fc] truncate">
              Энциклопедия
            </h1>
            {activeMainTab === 'cards' && (
              <span className="font-led text-[10px] px-1.5 py-0.5 rounded-[2px] bg-[#0e1a24] border border-[#2c4457] text-[#8ad1ea] tabular-nums shrink-0">
                {unlockedInFactionCount}/{totalPlayableInFactionCount}
              </span>
            )}
          </div>

          {/* Primary Encyclopedia Section Switcher: Карты | Правила */}
          <div className="flex items-center gap-1 p-0.5 rounded-[4px] bg-[#090f16] border border-[#293b4d] ml-1 sm:ml-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveMainTab('cards');
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-[3px] border flex items-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                activeMainTab === 'cards'
                  ? 'bg-[#17394c] border-[#66d4f5] text-[#f0faff]'
                  : 'border-transparent text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <BookOpen className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Карты</span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                setActiveMainTab('rules');
              }}
              className={`px-2 sm:px-2.5 py-1 rounded-[3px] border flex items-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                activeMainTab === 'rules'
                  ? 'bg-[#361c1f] border-[#e3655b] text-[#fdeceb]'
                  : 'border-transparent text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <ShieldAlert className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span>Правила</span>
            </button>
          </div>

          {/* Desktop Faction Tabs */}
          {activeMainTab === 'cards' && (
          <div className="hidden lg:flex landscape-sm:hidden items-center gap-1 ml-1">
            <button
              type="button"
              onClick={() => switchSide('resistance')}
              className={`px-2.5 py-1 rounded-[3px] border flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isResistance
                  ? 'bg-[#17333d] border-[#4de2cf] text-[#eef9fc]'
                  : 'bg-[#0f161f] border-[#2a3a4a] text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <Shield className={`w-3.5 h-3.5 ${isResistance ? 'text-[#64f7e4]' : 'text-[#6c8296]'}`} />
              <span>Сопротивление</span>
              <span className="font-led text-[10px] opacity-80">{resistanceAll.length}</span>
            </button>

            <button
              type="button"
              onClick={() => switchSide('dark_side')}
              className={`px-2.5 py-1 rounded-[3px] border flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isDarkSide
                  ? 'bg-[#33161a] border-[#d63e34] text-[#fcebe8]'
                  : 'bg-[#0f161f] border-[#2a3a4a] text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <Skull className={`w-3.5 h-3.5 ${isDarkSide ? 'text-[#eb6a61]' : 'text-[#6c7885]'}`} />
              <span>Тёмная сторона</span>
              <span className="font-led text-[10px] opacity-80">{darkAll.length}</span>
            </button>

            <button
              type="button"
              onClick={() => switchSide('cyber_aliens')}
              className={`px-2.5 py-1 rounded-[3px] border flex items-center gap-1.5 text-xs font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                isCyberAliens
                  ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5]'
                  : 'bg-[#0f161f] border-[#2a3a4a] text-[#90a6ba] hover:text-[#eef5fb]'
              }`}
            >
              <Cpu className={`w-3.5 h-3.5 ${isCyberAliens ? 'text-[#5ce6b0]' : 'text-[#6c7885]'}`} />
              <span>Киберпришельцы</span>
              <span className="font-led text-[10px] opacity-80">{cyberAll.length}</span>
            </button>
          </div>
          )}
        </div>

        {(onOpenSettings || onOpenRules) && (
          <SettingsButton
            onClick={() => {
              if (onOpenSettings) onOpenSettings();
              else onOpenRules?.();
            }}
          />
        )}
      </header>

      {activeMainTab === 'rules' ? (
        <div className="relative z-10 flex-1 min-h-0 w-full max-w-4xl mx-auto px-2 sm:px-4 py-2 sm:py-3 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 steel-plate rounded-[6px] border border-[#32495f] overflow-hidden flex flex-col">
            <RulesContent />
          </div>
        </div>
      ) : (
      <>
      {/* Mobile / Tablet / Landscape 1-Row Faction Bar */}
      <div className="relative z-20 lg:hidden landscape-sm:grid px-2 py-1 landscape-sm:py-0.5 steel-bar border-x-0 border-t-0 border-b-[#2d4052] grid grid-cols-3 gap-1 shrink-0">
        <button
          type="button"
          onClick={() => switchSide('resistance')}
          className={`px-1.5 py-1 rounded-[3px] border flex items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer min-w-0 ${
            isResistance
              ? 'bg-[#17333d] border-[#4de2cf] text-[#eef9fc]'
              : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
          }`}
        >
          <Shield className="w-3 h-3 shrink-0" />
          <span className="truncate">Сопр.</span>
        </button>
        <button
          type="button"
          onClick={() => switchSide('dark_side')}
          className={`px-1.5 py-1 rounded-[3px] border flex items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer min-w-0 ${
            isDarkSide
              ? 'bg-[#33161a] border-[#d63e34] text-[#fcebe8]'
              : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
          }`}
        >
          <Skull className="w-3 h-3 shrink-0" />
          <span className="truncate">Тьма</span>
        </button>
        <button
          type="button"
          onClick={() => switchSide('cyber_aliens')}
          className={`px-1.5 py-1 rounded-[3px] border flex items-center justify-center gap-1 text-[10px] sm:text-xs font-display font-semibold uppercase tracking-[0.04em] transition-colors cursor-pointer min-w-0 ${
            isCyberAliens
              ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5]'
              : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
          }`}
        >
          <Cpu className="w-3 h-3 shrink-0" />
          <span className="truncate">Кибер.</span>
        </button>
      </div>

      {/* Zero-Scroll Filter, Search & Sort Bar */}
      <div className="relative z-15 shrink-0 w-full max-w-[1440px] mx-auto px-2 sm:px-4 pt-1.5 landscape-sm:pt-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5">
        <div className="grid grid-flow-col auto-cols-fr sm:flex items-center gap-1">
          {visibleFilterOptions.map((opt) => {
            const active = filter === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setFilter(opt.id);
                }}
                className={`px-1.5 sm:px-2.5 py-1 landscape-sm:py-0.5 rounded-[3px] border text-[10px] sm:text-[11px] font-display uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer transition-colors text-center ${
                  active
                    ? isResistance
                      ? 'bg-[#173647] border-[#4de2cf] text-[#eef8fc]'
                      : isCyberAliens
                      ? 'bg-[#0e2c24] border-[#34d399] text-[#ecfdf5]'
                      : 'bg-[#36161a] border-[#d63e34] text-[#fcebe8]'
                    : 'bg-[#0d141c]/90 border-[#283848] text-[#90a6ba] hover:text-[#eef5fb]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 sm:w-auto justify-end">
          <div className="relative flex-1 sm:w-52">
            <Search className="w-3.5 h-3.5 text-[#7590a8] absolute left-2 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Поиск..."
              className="w-full pl-7 pr-6 py-1 landscape-sm:py-0.5 rounded-[3px] bg-[#0a1017]/95 border border-[#2c4054] focus:border-[#4de2cf] focus:outline-none text-xs text-[#eef5fb] placeholder-[#6c8296]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Очистить"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 text-[#7c94aa] hover:text-white cursor-pointer"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={cycleSort}
            className="px-2.5 py-1 landscape-sm:py-0.5 rounded-[3px] bg-[#0e161f]/95 hover:bg-[#162433] border border-[#2c4054] text-[11px] landscape-sm:text-[10px] font-medium text-[#c8dae8] flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowUpDown className="w-3 h-3 text-[#84d2ea]" />
            <span>{SORT_LABELS[sortBy]}</span>
          </button>
        </div>
      </div>

      {/* Scrollable Card Archive Grid */}
      <div className="relative z-10 flex-1 min-h-0 w-full max-w-[1440px] mx-auto px-2 sm:px-4 py-2 landscape-sm:py-1 overflow-y-auto steel-scrollbar">
        {filteredCards.length === 0 ? (
          <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center gap-2 steel-plate rounded-[6px] p-6">
            <p className="font-display text-sm uppercase tracking-[0.07em] text-[#d5e3ef]">
              Нет карт
            </p>
            <GameButton
              variant="secondary"
              size="xs"
              onClick={() => {
                setFilter('all');
                setSearchQuery('');
              }}
            >
              Сбросить
            </GameButton>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 landscape-sm:grid-cols-5 gap-2.5 sm:gap-3.5 landscape-sm:gap-2 pb-2">
            {filteredCards.map((card) => {
              const st = getCardStyleState(economy, card.id);
              const equippedSkin = getCardSkinById(
                card.id,
                st.equippedSkinId,
                card.side
              );
              const useAlt = Boolean(equippedSkin.usesBlankAltFrame);
              const liveInit = getCardUpgradedInitiative(economy, card);
              const isUnlocked = isCardUnlocked(economy, card.id);
              const req = getRequiredCopiesForNextLevel(st.level);
              const canUpgrade = isUnlocked && !card.isHiddenSpell && canUpgradeCardByCopies(economy, card.id);
              const pct = req !== null ? Math.min(100, Math.round((st.copies / req) * 100)) : 100;

              return (
                <button
                  key={card.id}
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setInspectedCard(card);
                  }}
                  className={`group relative flex flex-col items-center text-center p-1.5 rounded-[6px] border transition-all duration-150 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#78cce6] ${
                    canUpgrade
                      ? 'bg-[#0c1d18]/90 hover:bg-[#102921] border-[#34d399]/85 hover:border-[#6ee7b7] shadow-[0_0_14px_rgba(52,211,153,0.24)]'
                      : isUnlocked
                      ? 'bg-[#0b121a]/85 hover:bg-[#13202e]/95 border-[#243647] hover:border-[#78cce6]'
                      : 'bg-[#090e14]/90 hover:bg-[#101924] border-[#253240] hover:border-[#5b7996]'
                  }`}
                >
                  <div className="relative w-full aspect-[811/1142] flex items-center justify-center rounded-[7.5%/5.3%] shadow-[0_6px_16px_rgba(0,0,0,0.75)]">
                    <div
                      style={getCardFrameStyle(card.id, useAlt)}
                      className={`card-art-container relative shrink-0 ${
                        isUnlocked ? '' : 'grayscale-[55%] brightness-[0.84]'
                      }`}
                    >
                      <img
                        src={equippedSkin.image ?? card.image}
                        alt={card.name}
                        draggable={false}
                        loading="lazy"
                        className="w-full h-full object-fill block select-none pointer-events-none rounded-[7.5%/5.3%]"
                      />
                      <CardArtSyncOverlay
                        card={card}
                        useAltArt={useAlt}
                        styleTier={st.tier}
                        displayInitiative={liveInit}
                      />
                      {isUnlocked && <CardVisualFxOverlay side={card.side} tier={st.tier} />}
                    </div>

                    {card.isHiddenSpell && (
                      <span className="absolute top-1 left-1 z-20 px-1.5 py-0.5 rounded-[2px] bg-[#1e122b]/95 border border-[#a855f7]/75 text-[9px] font-display font-bold uppercase tracking-wider text-[#e9d5ff] flex items-center gap-0.5 shadow">
                        <Sparkles className="w-2.5 h-2.5" />
                        Призыв
                      </span>
                    )}

                    {canUpgrade && (
                      <span className="absolute -top-1 -right-1 z-20 px-1.5 py-0.5 rounded-[3px] bg-[#0d3324] border border-[#34d399] text-[9px] font-led font-bold uppercase text-[#6ee7b7] flex items-center gap-0.5 shadow-[0_0_10px_rgba(52,211,153,0.45)] animate-pulse">
                        <ArrowUp className="w-2.5 h-2.5 stroke-[3]" />
                        <span>Ур.{st.level + 1}</span>
                      </span>
                    )}

                    {!isUnlocked && (
                      <span className="absolute top-1 right-1 z-20 px-1.5 py-0.5 rounded-[2px] bg-[#0b1016]/95 border border-[#475569] text-[9px] font-led uppercase tracking-wider text-[#cbd5e1] flex items-center gap-0.5 shadow">
                        <Lock className="w-2.5 h-2.5 text-[#94a3b8]" />
                      </span>
                    )}
                  </div>

                  <div className="mt-1.5 w-full px-0.5 space-y-0.5">
                    <div
                      className={`font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.04em] truncate ${
                        canUpgrade
                          ? 'text-[#a7f3d0] group-hover:text-white'
                          : isUnlocked
                          ? 'text-[#eef5fb] group-hover:text-[#9de2fa]'
                          : 'text-[#b5c2cf] group-hover:text-[#e2edf7]'
                      }`}
                    >
                      {card.name}
                    </div>
                    <div className="font-led text-[10px] text-[#92aac0] tabular-nums flex items-center justify-center gap-1.5 flex-wrap">
                      <span>
                        {isUnlocked
                          ? `Р:${card.rank} · ⚡${liveInit} · Ур.${st.level}/4`
                          : `Р:${card.rank} · Закрыта`}
                      </span>
                      {(card.armor ?? 0) > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[#f7dca8] font-bold">
                          <Shield className="w-2.5 h-2.5 shrink-0" />
                          <span>{card.armor}</span>
                        </span>
                      )}
                    </div>
                    {isUnlocked && !card.isHiddenSpell && (
                      <div className="w-full h-1 rounded-[2px] bg-[#0a1017] border border-[#223140] overflow-hidden">
                        <div
                          style={{ width: `${pct}%` }}
                          className={`h-full ${
                            req === null
                              ? 'bg-gradient-to-r from-[#d49a38] to-[#fde047]'
                              : canUpgrade
                              ? 'bg-gradient-to-r from-[#10b981] to-[#6ee7b7]'
                              : 'bg-gradient-to-r from-[#2980b9] to-[#7fd0ea]'
                          }`}
                        />
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
      </>
      )}

      {/* Rich Card Inspection & Upgrade Modal */}
      <CardInspectModal
        inspectState={
          inspectedCard
            ? {
                card: inspectedCard,
                mode: 'inspect',
                showRuleDetails: true,
              }
            : null
        }
        onClose={() => setInspectedCard(null)}
      />
    </div>
  );
};

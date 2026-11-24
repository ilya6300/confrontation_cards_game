import React, { useState } from 'react';
import { BattleFormat, CardSide, GameMode } from '../types/game';
import { getCardsBySide } from '../data/cards';
import { CUSTOM_DECK_SIZE } from '../data/decks';
import { GameButton } from './GameButton';
import { AudioControlsButton } from './AudioControlsButton';
import { FullscreenButton } from './FullscreenButton';
import { MenuBackground } from './MenuBackground';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { sound } from '../utils/sound';
import {
  Skull,
  Swords,
  Users,
  Bot,
  BookOpen,
  Play,
  Shield,
  Map as MapIcon,
  Layers,
  SlidersHorizontal,
  Flame,
} from 'lucide-react';

interface MainMenuProps {
  hasSavedGame: boolean;
  savedGameLabel?: string;
  campaignCompletedCount: number;
  campaignTotalStages: number;
  onOpenCampaign: () => void;
  onOpenDeckBuilder: (initialSide?: CardSide) => void;
  onOpenCardsCatalog: () => void;
  onNewGame: (
    mode: GameMode,
    playerSide: CardSide,
    battleFormat: BattleFormat
  ) => void;
  onResumeGame: () => void;
  onOpenRules: () => void;
}

export const MainMenu: React.FC<MainMenuProps> = ({
  hasSavedGame,
  savedGameLabel,
  campaignCompletedCount,
  campaignTotalStages,
  onOpenCampaign,
  onOpenDeckBuilder,
  onOpenCardsCatalog,
  onNewGame,
  onResumeGame,
  onOpenRules,
}) => {
  const [showBattleSetup, setShowBattleSetup] = useState(false);
  const [selectedFormat, setSelectedFormat] =
    useState<BattleFormat>('custom_15');
  const [selectedSide, setSelectedSide] = useState<CardSide>('resistance');
  const resistanceCount = getCardsBySide('resistance').length;
  const darkSideCount = getCardsBySide('dark_side').length;
  const campaignPct =
    campaignTotalStages > 0
      ? Math.round((campaignCompletedCount / campaignTotalStages) * 100)
      : 0;

  const isCustomFormat = selectedFormat === 'custom_15';

  const openSetupForFormat = (format: BattleFormat) => {
    sound.playUiClick();
    setSelectedFormat(format);
    setShowBattleSetup(true);
  };

  return (
    <div className="relative h-dvh w-full flex flex-col items-center lg:items-start justify-center p-4 sm:p-6 landscape-sm:p-3 lg:pl-14 xl:pl-24 overflow-y-auto lg:overflow-hidden bg-[#090b0e] text-[#e6dac9]">
      {/* Brightened Start Menu Artwork with ultra-smooth multi-directional sinusoidal drift */}
      <MenuBackground tone="bright" />

      {/* Directional left-to-right scrim on desktop: crisp text contrast on the left rail while leaving the Mech vs Demon battle art wide open on the right */}
      <div
        aria-hidden="true"
        className="pointer-events-none hidden lg:block absolute inset-0 z-[1] bg-gradient-to-r from-[#06080c]/92 via-[#06080c]/62 via-[42%] to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none lg:hidden absolute inset-0 z-[1] bg-gradient-to-b from-[#06080c]/55 via-[#06080c]/30 to-[#06080c]/75"
      />

      {/* Top-Right Compact Audio & Fullscreen Controls */}
      <div className="absolute top-3.5 right-3.5 sm:top-5 sm:right-6 landscape-sm:top-2 landscape-sm:right-3 z-30 flex items-center gap-1.5 sm:gap-2">
        <AudioControlsButton showLabel />
        <FullscreenButton showLabel />
      </div>

      {/* Main Command Rail (stacks in portrait/desktop left rail; splits side-by-side in mobile landscape) */}
      <div className="relative z-10 w-full max-w-md lg:max-w-[440px] my-auto flex flex-col items-center lg:items-start text-center lg:text-left landscape-menu-layout">
        {/* Title Lockup */}
        <div className="mb-4 sm:mb-6 landscape-sm:mb-0 w-full landscape-sm:w-auto landscape-sm:flex-1 flex flex-col items-center lg:items-start landscape-sm:items-start">
          <div className="flex items-center justify-center lg:justify-start landscape-sm:justify-start gap-2.5 w-full max-w-xs mb-2 landscape-sm:mb-1">
            <span className="h-px w-8 bg-gradient-to-r from-transparent to-[#73c4dc]/80 lg:hidden landscape-sm:hidden" />
            <span className="h-px w-6 bg-[#73c4dc]/80 hidden lg:inline-block landscape-sm:inline-block" />
            <span className="font-led text-[11px] landscape-sm:text-[10px] font-semibold tracking-[0.2em] text-[#cdd7e1] uppercase drop-shadow-[0_1px_5px_rgba(0,0,0,0.95)]">
              Тактическая карточная дуэль
            </span>
            <span className="h-px w-8 bg-gradient-to-l from-transparent to-[#d16a45]/80 lg:hidden landscape-sm:hidden" />
          </div>

          <h1 className="font-display text-4xl sm:text-5xl landscape-sm:text-3xl xl:text-[56px] leading-[0.98] font-bold tracking-[0.09em] uppercase text-transparent bg-clip-text bg-gradient-to-b from-[#faf3e9] via-[#e2d3bf] to-[#9b8d7d] drop-shadow-[0_5px_20px_rgba(0,0,0,0.98)]">
            ПРОТИВОСТОЯНИЕ
          </h1>

          <RiftDivider className="w-64 sm:w-80 landscape-sm:w-56 my-2.5 landscape-sm:my-1.5" />

          <p className="font-display text-xs sm:text-sm tracking-[0.16em] uppercase drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)]">
            <span className="text-[#8ad1ea]">Сопротивление</span>
            <span className="text-[#bcc5ce] mx-2">против</span>
            <span className="text-[#ee7b5c]">Тёмной стороны</span>
          </p>

          <div className="hidden landscape-sm:block mt-3 text-[11px] text-[#c5cfd9] drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)] space-y-0.5 max-w-xs">
            <div>Истощите руку противника или сохраните больше карт к 10-му раунду.</div>
            <div className="text-[#9aa7b4]">Прогресс и колоды сохраняются автоматически.</div>
          </div>
        </div>

        {/* Mode Selection or Battle Setup */}
        <div className="w-full landscape-sm:w-[395px] landscape-sm:shrink-0">
          {!showBattleSetup ? (
            <div className="relative steel-plate rounded-[6px] p-4 sm:p-5 landscape-sm:p-3 w-full space-y-2.5 landscape-sm:space-y-1.5 text-left">
              <CornerRivets inset="sm" />

              {hasSavedGame && (
                <div className="pb-0.5">
                  <GameButton
                    variant="emerald"
                    size="lg"
                    fullWidth
                    withOrnaments
                    onClick={onResumeGame}
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>
                      Продолжить{savedGameLabel ? ` · ${savedGameLabel}` : ''}
                    </span>
                  </GameButton>
                </div>
              )}

              {/* Mode 1: Кампания */}
              <button
                type="button"
                onClick={onOpenCampaign}
                className="w-full group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80]/80"
              >
                <span className="btn-chamfer block p-[1.5px] bg-gradient-to-b from-[#e4a67d] via-[#9e4724] to-[#3b190d] group-hover:from-[#f0ba94] group-hover:via-[#b8552d] group-hover:to-[#4a2011] transition-all">
                  <span className="btn-chamfer relative overflow-hidden p-3 sm:p-3.5 landscape-sm:p-2.5 bg-gradient-to-b from-[#312018] via-[#211613] to-[#140e0d] group-hover:from-[#3d261c] group-hover:via-[#291a16] group-hover:to-[#18100e] flex flex-col gap-2 transition-colors">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 h-px bg-[#f5ebe0]/22"
                    />
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-9 h-9 sm:w-10 sm:h-10 btn-chamfer-sm steel-recessed border-[#8a4527] flex items-center justify-center text-[#f09e6c] shrink-0">
                        <MapIcon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0">
                        <div className="font-display font-semibold text-base text-[#f6ece0] uppercase tracking-[0.08em]">
                          Кампания
                        </div>
                        <div className="text-xs text-[#cfc3b4] leading-snug">
                          Пройдено этапов: {campaignCompletedCount} из{' '}
                          {campaignTotalStages}
                        </div>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-[2px] bg-[#0e0a09] overflow-hidden border border-[#522a19]/70">
                      <div
                        style={{ width: `${campaignPct}%` }}
                        className="h-full bg-gradient-to-r from-[#d97736] to-[#f4b17e] transition-all duration-300"
                      />
                    </div>
                  </span>
                </span>
              </button>

              {/* Mode 2: Битва (15-card configured deck vs 15 random AI / P2 15-card deck) */}
              <button
                type="button"
                onClick={() => openSetupForFormat('custom_15')}
                className="w-full group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/80"
              >
                <span className="btn-chamfer block p-[1.5px] bg-gradient-to-b from-[#8bd2de] via-[#347c87] to-[#122e33] group-hover:from-[#a8e2ec] group-hover:via-[#4295a1] group-hover:to-[#183d44] transition-all">
                  <span className="btn-chamfer relative overflow-hidden p-3 sm:p-3.5 landscape-sm:p-2.5 bg-gradient-to-b from-[#172c34] via-[#112026] to-[#0b151a] group-hover:from-[#1d3741] group-hover:via-[#152830] group-hover:to-[#0e1b21] flex items-center gap-3 transition-colors">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 h-px bg-[#f5ebe0]/22"
                    />
                    <div className="w-9 h-9 sm:w-10 sm:h-10 btn-chamfer-sm steel-recessed border-[#3c7382] flex items-center justify-center text-[#84d2ea] shrink-0">
                      <Swords className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-base text-[#eef8fb] uppercase tracking-[0.08em]">
                        Битва
                      </div>
                      <div className="text-xs text-[#b0c6cf] leading-snug">
                        Своя колода ({CUSTOM_DECK_SIZE} карт) · у ИИ{' '}
                        {CUSTOM_DECK_SIZE} случайных
                      </div>
                    </div>
                  </span>
                </span>
              </button>

              {/* Mode 3: Куча-мала (all faction cards) */}
              <button
                type="button"
                onClick={() => openSetupForFormat('all_cards')}
                className="w-full group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#df6d52]/80"
              >
                <span className="btn-chamfer block p-[1.5px] bg-gradient-to-b from-[#d17f78] via-[#7c3034] to-[#291013] group-hover:from-[#e69891] group-hover:via-[#993b40] group-hover:to-[#381418] transition-all">
                  <span className="btn-chamfer relative overflow-hidden p-3 sm:p-3.5 landscape-sm:p-2.5 bg-gradient-to-b from-[#2b181b] via-[#1f1215] to-[#130b0d] group-hover:from-[#361e22] group-hover:via-[#261619] group-hover:to-[#180e10] flex items-center gap-3 transition-colors">
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-3 top-0 h-px bg-[#f5ebe0]/20"
                    />
                    <div className="w-9 h-9 sm:w-10 sm:h-10 btn-chamfer-sm steel-recessed border-[#6d3236] flex items-center justify-center text-[#eb7b6c] shrink-0">
                      <Flame className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="font-display font-semibold text-base text-[#f9ebe8] uppercase tracking-[0.08em]">
                        Куча-мала
                      </div>
                      <div className="text-xs text-[#cfb5b0] leading-snug">
                        Все карты каждой расы ({resistanceCount} против{' '}
                        {darkSideCount})
                      </div>
                    </div>
                  </span>
                </span>
              </button>

              <div className="pt-1 grid grid-cols-3 gap-2">
                <GameButton
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={() => onOpenDeckBuilder(selectedSide)}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#7fd0ea]" />
                  <span>Колоды</span>
                </GameButton>

                <GameButton
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={onOpenCardsCatalog}
                >
                  <Layers className="w-3.5 h-3.5 text-[#f09e6c]" />
                  <span>Карты рас</span>
                </GameButton>

                <GameButton
                  variant="secondary"
                  size="sm"
                  fullWidth
                  onClick={onOpenRules}
                >
                  <BookOpen className="w-3.5 h-3.5 text-[#8ad1ea]" />
                  <span>Правила</span>
                </GameButton>
              </div>
            </div>
          ) : (
            /* Battle Setup Screen — Bolted Gunmetal Command Panel */
            <div className="relative w-full p-5 landscape-sm:p-3.5 rounded-[6px] steel-plate space-y-4 landscape-sm:space-y-2.5 text-left">
              <CornerRivets />

              <div className="flex items-center justify-between border-b border-[#323a44] pb-3 landscape-sm:pb-2 gap-2">
                <div className="min-w-0">
                  <h2 className="font-display text-base sm:text-lg font-semibold text-[#ece2d3] uppercase tracking-[0.09em] truncate">
                    {isCustomFormat ? 'Битва · 15 карт' : 'Куча-мала · все карты'}
                  </h2>
                  <p className="text-[11px] text-[#98a4b0] truncate">
                    {isCustomFormat
                      ? 'Ваша подготовленная колода из 15 карт'
                      : 'Участвуют все карты каждой расы'}
                  </p>
                </div>
                <GameButton
                  variant="secondary"
                  size="xs"
                  onClick={() => {
                    sound.playUiClick();
                    setShowBattleSetup(false);
                  }}
                >
                  ← Назад
                </GameButton>
              </div>

              {/* Side selection */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label className="text-xs font-medium text-[#b2bcc7]">
                    Сторона первого игрока
                  </label>
                  {isCustomFormat && (
                    <button
                      type="button"
                      onClick={() => onOpenDeckBuilder(selectedSide)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7fd0ea] hover:text-[#b2e8fa] transition-colors cursor-pointer"
                    >
                      <SlidersHorizontal className="w-3 h-3" />
                      <span>Настроить колоду</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setSelectedSide('resistance');
                    }}
                    className="group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/80"
                  >
                    <span
                      className={`btn-chamfer-sm block p-[1.5px] bg-gradient-to-b transition-all ${
                        selectedSide === 'resistance'
                          ? 'from-[#94d9ef] via-[#438ea8] to-[#17323d]'
                          : 'from-[#56606c] via-[#343b43] to-[#15181d] group-hover:from-[#79bed6]/75 group-hover:to-[#1a2830]'
                      }`}
                    >
                      <span
                        className={`btn-chamfer-sm block p-3 transition-colors ${
                          selectedSide === 'resistance'
                            ? 'bg-gradient-to-b from-[#1a333e] via-[#132229] to-[#0c1419] text-[#eaf7fb]'
                            : 'bg-gradient-to-b from-[#1d2228] via-[#14181d] to-[#0e1014] text-[#9ea7b2] group-hover:text-[#e2d6c5]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Shield
                            className={`w-3.5 h-3.5 shrink-0 ${
                              selectedSide === 'resistance'
                                ? 'text-[#7fd0ea]'
                                : 'text-[#6c7885]'
                            }`}
                          />
                          <span className="font-display font-semibold text-xs uppercase tracking-[0.06em]">
                            Сопротивление
                          </span>
                        </div>
                        <div className="text-[11px] leading-snug text-[#a9b3be]">
                          {isCustomFormat
                            ? `Ваша колода: ${CUSTOM_DECK_SIZE} карт`
                            : `${resistanceCount} карт людей, техники и науки`}
                        </div>
                      </span>
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setSelectedSide('dark_side');
                    }}
                    className="group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.985] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#df6d52]/80"
                  >
                    <span
                      className={`btn-chamfer-sm block p-[1.5px] bg-gradient-to-b transition-all ${
                        selectedSide === 'dark_side'
                          ? 'from-[#e89179] via-[#9e312d] to-[#361013]'
                          : 'from-[#56606c] via-[#343b43] to-[#15181d] group-hover:from-[#c75447]/75 group-hover:to-[#291316]'
                      }`}
                    >
                      <span
                        className={`btn-chamfer-sm block p-3 transition-colors ${
                          selectedSide === 'dark_side'
                            ? 'bg-gradient-to-b from-[#34161a] via-[#221014] to-[#140a0d] text-[#f9ebe6]'
                            : 'bg-gradient-to-b from-[#1d2228] via-[#14181d] to-[#0e1014] text-[#9ea7b2] group-hover:text-[#e2d6c5]'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 mb-1">
                          <Skull
                            className={`w-3.5 h-3.5 shrink-0 ${
                              selectedSide === 'dark_side'
                                ? 'text-[#ea6b54]'
                                : 'text-[#6c7885]'
                            }`}
                          />
                          <span className="font-display font-semibold text-xs uppercase tracking-[0.06em]">
                            Тёмная сторона
                          </span>
                        </div>
                        <div className="text-[11px] leading-snug text-[#a9b3be]">
                          {isCustomFormat
                            ? `Ваша колода: ${CUSTOM_DECK_SIZE} карт`
                            : `${darkSideCount} карт созданий, магии и бедствий`}
                        </div>
                      </span>
                    </span>
                  </button>
                </div>
              </div>

              {/* Game mode choice */}
              <div className="space-y-2.5 pt-0.5">
                <label className="text-xs font-medium text-[#b2bcc7] block">
                  Противник
                </label>

                <button
                  type="button"
                  onClick={() => onNewGame('bot', selectedSide, selectedFormat)}
                  className="w-full group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#e08b5c]/80"
                >
                  <span className="btn-chamfer block p-[1.5px] bg-gradient-to-b from-[#66707c] via-[#3b424b] to-[#181c21] group-hover:from-[#e6a47a] group-hover:via-[#9d4623] group-hover:to-[#3c190d] transition-all">
                    <span className="btn-chamfer relative overflow-hidden p-3.5 bg-gradient-to-b from-[#1f242b] via-[#15191e] to-[#0e1115] group-hover:from-[#2b1f1a] group-hover:via-[#1a1617] group-hover:to-[#110f11] flex items-center justify-between transition-colors">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-[#f5ebe0]/18"
                      />
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 btn-chamfer-sm steel-recessed border-[#4a5a68] flex items-center justify-center text-[#7fd0ea] group-hover:text-[#ec9a6c] shrink-0 transition-colors">
                          <Bot className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-semibold text-sm text-[#ece2d3] uppercase tracking-[0.06em] group-hover:text-[#f6ece0]">
                            Игра против бота
                          </div>
                          <div className="text-xs text-[#a9b3be]">
                            {isCustomFormat
                              ? `У ИИ ${CUSTOM_DECK_SIZE} случайных карт своей расы`
                              : 'Тактическая партия полными составами'}
                          </div>
                        </div>
                      </div>
                      <span className="font-display text-xs text-[#e08a58] font-semibold uppercase tracking-[0.1em] shrink-0 ml-2 whitespace-nowrap">
                        В бой →
                      </span>
                    </span>
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    onNewGame('pvp_local', selectedSide, selectedFormat)
                  }
                  className="w-full group cursor-pointer text-left transition-transform duration-150 hover:-translate-y-[1px] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#d9534f]/80"
                >
                  <span className="btn-chamfer block p-[1.5px] bg-gradient-to-b from-[#66707c] via-[#3b424b] to-[#181c21] group-hover:from-[#e08686] group-hover:via-[#8f242b] group-hover:to-[#320b0e] transition-all">
                    <span className="btn-chamfer relative overflow-hidden p-3.5 bg-gradient-to-b from-[#1f242b] via-[#15191e] to-[#0e1115] group-hover:from-[#2c171b] group-hover:via-[#1a1316] group-hover:to-[#110d10] flex items-center justify-between transition-colors">
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-3 top-0 h-px bg-[#f5ebe0]/18"
                      />
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 btn-chamfer-sm steel-recessed border-[#5a3438] flex items-center justify-center text-[#e06d67] shrink-0">
                          <Users className="w-5 h-5" />
                        </div>
                        <div className="min-w-0">
                          <div className="font-display font-semibold text-sm text-[#ece2d3] uppercase tracking-[0.06em] group-hover:text-[#f7e9e7]">
                            Два игрока за одним экраном
                          </div>
                          <div className="text-xs text-[#a9b3be]">
                            {isCustomFormat
                              ? `Обе стороны играют колодами по ${CUSTOM_DECK_SIZE} карт`
                              : 'Скрытый выбор при передаче устройства'}
                          </div>
                        </div>
                      </div>
                      <span className="font-display text-xs text-[#e06d67] font-semibold uppercase tracking-[0.1em] shrink-0 ml-2 whitespace-nowrap">
                        В бой →
                      </span>
                    </span>
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* Clean Unboxed Footer Info (shown below panel when stacked; left column in mobile landscape) */}
          <div className="mt-5 landscape-sm:hidden text-xs text-[#d6dee7] drop-shadow-[0_2px_8px_rgba(0,0,0,0.98)] space-y-1 max-w-sm">
            <div>
              Истощите руку противника или сохраните больше карт к концу 10-го раунда.
            </div>
            <div className="text-[#a5b1be]">
              Прогресс кампании, колод и партии сохраняется автоматически.
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

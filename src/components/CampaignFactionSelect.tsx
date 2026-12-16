import React from 'react';
import { CardSide } from '../types/game';
import { GameButton } from './GameButton';
import { SettingsButton } from './SettingsModal';
import { MenuBackground } from './MenuBackground';
import { CornerRivets, LedCounter, RiftDivider } from './TacticalChrome';
import { RESISTANCE_CARD_BACK, DARK_SIDE_CARD_BACK } from '../data/cardBacks';
import { Shield, Skull, Lock, ArrowRight } from 'lucide-react';

interface CampaignFactionSelectProps {
  resistanceCompletedCount: number;
  resistanceTotalStages: number;
  worldCompletedCount?: number;
  worldTotalStages?: number;
  isWorldUnlocked?: boolean;
  darkCompletedCount?: number;
  darkTotalStages?: number;
  darkWorldCompletedCount?: number;
  darkWorldTotalStages?: number;
  isDarkWorldUnlocked?: boolean;
  onSelectFaction: (side: CardSide) => void;
  onBackToMenu: () => void;
  onOpenRules?: () => void;
  onOpenSettings: () => void;
}

export const CampaignFactionSelect: React.FC<CampaignFactionSelectProps> = ({
  resistanceCompletedCount,
  resistanceTotalStages,
  worldCompletedCount = 0,
  worldTotalStages = 0,
  isWorldUnlocked = false,
  darkCompletedCount = 0,
  darkTotalStages = 0,
  darkWorldCompletedCount = 0,
  darkWorldTotalStages = 0,
  isDarkWorldUnlocked = false,
  onSelectFaction,
  onBackToMenu,
  onOpenSettings,
}) => {
  return (
    <div className="relative h-dvh w-screen overflow-hidden bg-[#080c12] text-[#eef5fb] flex flex-col select-none">
      <MenuBackground tone="dim" />

      {/* Slim Brushed-Steel Command Bar */}
      <header className="relative z-20 h-11 sm:h-12 landscape-sm:h-9 px-2.5 sm:px-4 steel-bar border-x-0 border-t-0 border-b-[#34495e] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <GameButton variant="secondary" size="xs" onClick={onBackToMenu}>
            ← Меню
          </GameButton>
          <div className="h-4 w-px bg-[#354759] shrink-0" />
          <h1 className="font-display text-xs sm:text-sm font-bold text-[#eef5fb] uppercase tracking-[0.08em] truncate">
            Кампания
          </h1>
        </div>

        <SettingsButton onClick={onOpenSettings} />
      </header>

      {/* Main Faction Selection Grid */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto steel-scrollbar flex flex-col items-center p-3 sm:p-6 landscape-sm:p-3">
        <div className="w-full max-w-3xl my-auto flex flex-col items-center">
          <div className="text-center mb-3 sm:mb-6 landscape-sm:mb-2">
            <h2 className="font-display text-lg sm:text-3xl landscape-sm:text-xl font-bold uppercase tracking-[0.09em] text-[#f3f8fc] drop-shadow-[0_3px_12px_rgba(0,0,0,0.95)]">
              Выбор фракции
            </h2>
            <RiftDivider className="w-44 sm:w-72 mx-auto mt-1.5 sm:mt-2" />
          </div>

          <div className="w-full grid grid-cols-1 md:grid-cols-2 landscape-sm:grid-cols-2 gap-3 sm:gap-5 landscape-sm:gap-3 items-stretch">
            {/* Resistance Faction */}
            <div className="card-bevel-chamfer p-[1.5px] bg-gradient-to-b from-[#4de2cf]/80 via-[#3d7c94] to-[#172e3a] shadow-[0_14px_34px_rgba(0,0,0,0.85)] transition-transform duration-150 hover:-translate-y-[2px] flex">
              <div className="card-bevel-chamfer relative w-full steel-plate border-0 p-3.5 sm:p-5 landscape-sm:p-3 flex flex-col justify-between overflow-hidden">
                <CornerRivets tone="rift" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-14 w-56 h-56 rounded-full bg-[#4de2cf]/12 blur-3xl"
                />

                <div className="relative z-10 space-y-3 sm:space-y-4 landscape-sm:space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 landscape-sm:w-9 landscape-sm:h-9 btn-chamfer steel-recessed border-[#4de2cf]/70 flex items-center justify-center text-[#64f7e4] shrink-0">
                        <Shield className="w-5 h-5 sm:w-6 sm:h-6 landscape-sm:w-4 landscape-sm:h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg sm:text-2xl landscape-sm:text-lg font-bold uppercase tracking-[0.07em] text-[#eef8fb] truncate">
                          Сопротивление
                        </h3>
                        <div className="font-led text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[#7fd0ea] tabular-nums">
                          {resistanceCompletedCount + worldCompletedCount} / {resistanceTotalStages + worldTotalStages}
                        </div>
                      </div>
                    </div>
                    <img
                      src={RESISTANCE_CARD_BACK}
                      alt="Сопротивление"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-9 h-[52px] sm:w-12 sm:h-[72px] landscape-sm:w-8 landscape-sm:h-[46px] object-cover rounded-[4px] border border-[#4de2cf]/60 shadow-[0_6px_14px_rgba(0,0,0,0.75)] shrink-0"
                    />
                  </div>

                  <div className="p-2.5 sm:p-3 landscape-sm:p-2 rounded-[4px] steel-recessed space-y-1.5 sm:space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display uppercase tracking-[0.08em] text-[#a7bed1] truncate">
                        Глава I · Разлом
                      </span>
                      <LedCounter
                        value={`${resistanceCompletedCount}/${resistanceTotalStages}`}
                        size="xs"
                      />
                    </div>
                    {worldTotalStages > 0 && (
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#223140]">
                        <span className="font-display uppercase tracking-[0.08em] text-[#a7bed1] truncate">
                          Глава II · Карта мира
                        </span>
                        {isWorldUnlocked ? (
                          <LedCounter
                            value={`${worldCompletedCount}/${worldTotalStages}`}
                            size="xs"
                          />
                        ) : (
                          <span className="inline-flex items-center gap-1 font-led text-[10px] uppercase tracking-wider text-[#90a6ba]">
                            <Lock className="w-3 h-3 text-[#f4be72]" />
                            <span>Закрыто</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative z-10 pt-3 sm:pt-5 landscape-sm:pt-2.5">
                  <GameButton
                    variant="emerald"
                    size="md"
                    fullWidth
                    withOrnaments
                    onClick={() => onSelectFaction('resistance')}
                  >
                    <span>Открыть карту</span>
                    <ArrowRight className="w-4 h-4" />
                  </GameButton>
                </div>
              </div>
            </div>

            {/* Dark Side Faction */}
            <div className="card-bevel-chamfer p-[1.5px] bg-gradient-to-b from-[#eb6a61]/80 via-[#8f3338] to-[#2e0e11] shadow-[0_14px_34px_rgba(0,0,0,0.85)] transition-transform duration-150 hover:-translate-y-[2px] flex">
              <div className="card-bevel-chamfer relative w-full steel-plate border-0 p-3.5 sm:p-5 landscape-sm:p-3 flex flex-col justify-between overflow-hidden">
                <CornerRivets tone="dark" />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-20 -right-14 w-56 h-56 rounded-full bg-[#d63e34]/14 blur-3xl"
                />

                <div className="relative z-10 space-y-3 sm:space-y-4 landscape-sm:space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <div className="w-10 h-10 sm:w-12 sm:h-12 landscape-sm:w-9 landscape-sm:h-9 btn-chamfer steel-recessed border-[#d63e34]/80 flex items-center justify-center text-[#eb6a61] shrink-0">
                        <Skull className="w-5 h-5 sm:w-6 sm:h-6 landscape-sm:w-4 landscape-sm:h-4" />
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-display text-lg sm:text-2xl landscape-sm:text-lg font-bold uppercase tracking-[0.07em] text-[#faece9] truncate">
                          Тёмная сторона
                        </h3>
                        <div className="font-led text-[10px] sm:text-[11px] uppercase tracking-[0.12em] text-[#f08b82] tabular-nums">
                          {darkCompletedCount + darkWorldCompletedCount} / {(darkTotalStages || 20) + darkWorldTotalStages}
                        </div>
                      </div>
                    </div>
                    <img
                      src={DARK_SIDE_CARD_BACK}
                      alt="Тёмная сторона"
                      referrerPolicy="no-referrer"
                      draggable={false}
                      className="w-9 h-[52px] sm:w-12 sm:h-[72px] landscape-sm:w-8 landscape-sm:h-[46px] object-cover rounded-[4px] border border-[#d63e34]/75 shadow-[0_6px_14px_rgba(0,0,0,0.75)] shrink-0"
                    />
                  </div>

                  <div className="p-2.5 sm:p-3 landscape-sm:p-2 rounded-[4px] steel-recessed space-y-1.5 sm:space-y-2 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display uppercase tracking-[0.08em] text-[#b8a5a4] truncate">
                        Глава I · Поход Тьмы
                      </span>
                      <LedCounter
                        value={`${darkCompletedCount}/${darkTotalStages || 20}`}
                        size="xs"
                      />
                    </div>
                    {darkWorldTotalStages > 0 && (
                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#2f2326]">
                        <span className="font-display uppercase tracking-[0.08em] text-[#b8a5a4] truncate">
                          Глава II · Диверсии
                        </span>
                        {isDarkWorldUnlocked ? (
                          <LedCounter
                            value={`${darkWorldCompletedCount}/${darkWorldTotalStages}`}
                            size="xs"
                          />
                        ) : (
                          <span className="inline-flex items-center gap-1 font-led text-[10px] uppercase tracking-wider text-[#90a6ba]">
                            <Lock className="w-3 h-3 text-[#f4be72]" />
                            <span>Закрыто</span>
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                <div className="relative z-10 pt-3 sm:pt-5 landscape-sm:pt-2.5">
                  <GameButton
                    variant="crimson"
                    size="md"
                    fullWidth
                    withOrnaments
                    onClick={() => onSelectFaction('dark_side')}
                  >
                    <span>Открыть карту</span>
                    <ArrowRight className="w-4 h-4" />
                  </GameButton>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};


import React from 'react';
import { CardSide } from '../types/game';
import { TRAINING_CURRICULA } from '../data/training';
import { MentorSilhouetteImage } from './MentorSilhouetteImage';
import { GameButton } from './GameButton';
import { MenuBackground } from './MenuBackground';
import { SettingsButton } from './SettingsModal';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { sound } from '../utils/sound';
import { ArrowRight, Cpu, Shield, Skull } from 'lucide-react';

interface TrainingSelectScreenProps {
  onSelectRace: (side: CardSide) => void;
  onBackToMenu: () => void;
  onOpenRules?: () => void;
  onOpenSettings: () => void;
}

const FACTION_ORDER: CardSide[] = ['resistance', 'dark_side', 'cyber_aliens'];

export const TrainingSelectScreen: React.FC<TrainingSelectScreenProps> = ({
  onSelectRace,
  onBackToMenu,
  onOpenSettings,
}) => {
  return (
    <div className="relative h-dvh w-full flex flex-col bg-[#080c12] text-[#eef5fb] overflow-hidden select-none">
      <MenuBackground tone="dim" />

      {/* Slim Brushed-Steel Command Bar */}
      <header className="relative z-20 h-11 sm:h-12 landscape-sm:h-9 px-2.5 sm:px-4 steel-bar border-x-0 border-t-0 border-b-[#34495e] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <GameButton variant="secondary" size="xs" onClick={onBackToMenu}>
            ← Меню
          </GameButton>
          <div className="h-4 w-px bg-[#354759] shrink-0" />
          <h1 className="font-display text-xs sm:text-sm font-bold uppercase tracking-[0.08em] text-[#eef5fb] truncate">
            Тренировка
          </h1>
        </div>

        <SettingsButton onClick={onOpenSettings} />
      </header>

      {/* Main Content */}
      <main className="relative z-10 flex-1 min-h-0 overflow-y-auto steel-scrollbar px-3 sm:px-8 py-3 sm:py-6 landscape-sm:py-2.5 flex flex-col items-center">
        <div className="w-full max-w-6xl space-y-3 sm:space-y-5 landscape-sm:space-y-2.5 my-auto">
          <div className="text-center space-y-1 max-w-xl mx-auto">
            <h2 className="font-display text-lg sm:text-3xl landscape-sm:text-xl font-bold uppercase tracking-[0.08em] text-[#f3f8fc]">
              Тренировочная база
            </h2>
            <RiftDivider className="w-40 sm:w-56 mx-auto pt-0.5" />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 landscape-sm:grid-cols-3 gap-3 sm:gap-5 landscape-sm:gap-3 items-stretch">
            {FACTION_ORDER.map((side) => {
              const curriculum = TRAINING_CURRICULA[side];
              const isRes = side === 'resistance';
              const isCyber = side === 'cyber_aliens';

              const borderGradient = isRes
                ? 'from-[#4de2cf]/85 via-[#3c839c] to-[#132c36]'
                : isCyber
                ? 'from-[#34d399]/85 via-[#1f9d73] to-[#0b3326]'
                : 'from-[#eb6a61]/85 via-[#9e312d] to-[#361013]';

              const panelBg = isRes
                ? 'from-[#142731] via-[#0e1920] to-[#090e13]'
                : isCyber
                ? 'from-[#0d2820] via-[#091c17] to-[#06110e]'
                : 'from-[#2d1317] via-[#1c0d11] to-[#11080b]';

              const titleColor = isRes
                ? 'text-[#64f7e4]'
                : isCyber
                ? 'text-[#5ce6b0]'
                : 'text-[#eb6a61]';

              const FactionIcon = isRes ? Shield : isCyber ? Cpu : Skull;

              return (
                <div
                  key={side}
                  className={`relative card-bevel-chamfer p-[1.5px] bg-gradient-to-b ${borderGradient} flex flex-col shadow-[0_14px_34px_rgba(0,0,0,0.85)] transition-transform duration-150 hover:-translate-y-1`}
                >
                  <div
                    className={`relative card-bevel-chamfer flex-1 bg-gradient-to-b ${panelBg} p-3 sm:p-4 landscape-sm:p-2.5 flex flex-col justify-between gap-2.5 sm:gap-3.5 landscape-sm:gap-2 overflow-hidden`}
                  >
                    <CornerRivets inset="sm" tone={isRes || isCyber ? 'rift' : 'dark'} />

                    {/* Top Faction Title */}
                    <div className="relative z-20 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <FactionIcon className={`w-4 h-4 shrink-0 ${titleColor}`} />
                        <h3 className={`font-display text-base sm:text-lg landscape-sm:text-sm font-bold uppercase tracking-[0.07em] truncate ${titleColor}`}>
                          {curriculum.factionName}
                        </h3>
                      </div>
                      <span className="font-led text-[10px] px-1.5 py-0.5 rounded-[2px] steel-recessed text-[#a8bdd0] tabular-nums shrink-0">
                        {curriculum.rounds.length}{' '}
                        {curriculum.rounds.length === 1
                          ? 'связка'
                          : curriculum.rounds.length <= 4
                          ? 'связки'
                          : 'связок'}
                      </span>
                    </div>

                    {/* Standing Character Silhouette Preview */}
                    <div className="relative h-40 sm:h-52 landscape-sm:h-28 w-full flex items-end justify-center overflow-hidden rounded-[4px] bg-[#070b10]/70 border border-white/10">
                      <div
                        aria-hidden="true"
                        className={`absolute inset-0 ${
                          isRes
                            ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(77,226,207,0.2)_0%,transparent_72%)]'
                            : isCyber
                            ? 'bg-[radial-gradient(circle_at_50%_45%,rgba(52,211,153,0.2)_0%,transparent_72%)]'
                            : 'bg-[radial-gradient(circle_at_50%_45%,rgba(214,62,52,0.22)_0%,transparent_72%)]'
                        }`}
                      />
                      <MentorSilhouetteImage
                        src={curriculum.mentorImage}
                        alt={curriculum.mentorName}
                        side={side}
                        className="relative z-10 h-[96%] w-auto"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-0 bottom-0 h-14 z-20 bg-gradient-to-t from-[#080c12] via-[#080c12]/80 to-transparent"
                      />
                      <div className="absolute bottom-2 inset-x-3 z-30 flex items-center justify-between gap-2 text-xs">
                        <span className={`font-display font-bold uppercase tracking-[0.06em] truncate ${titleColor}`}>
                          {curriculum.mentorName}
                        </span>
                        <span className="text-[10px] font-led text-[#a8bdd0] tabular-nums shrink-0">
                          {curriculum.playerCardIds.length} карт
                        </span>
                      </div>
                    </div>

                    {/* Opponent Chip */}
                    <div className="relative z-20 px-2.5 py-1.5 rounded-[4px] steel-recessed flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-[#8ba2b8] uppercase font-display tracking-[0.06em]">
                        Противник
                      </span>
                      <span className="font-semibold text-[#eef5fb] truncate">
                        {curriculum.enemyName}
                      </span>
                    </div>

                    {/* Start Button */}
                    <div className="relative z-20">
                      <GameButton
                        variant={isRes ? 'primary' : isCyber ? 'emerald' : 'crimson'}
                        size="md"
                        fullWidth
                        withOrnaments
                        onClick={() => {
                          sound.playSelect();
                          onSelectRace(side);
                        }}
                      >
                        <span>Начать обучение</span>
                        <ArrowRight className="w-4 h-4" />
                      </GameButton>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </main>
    </div>
  );
};


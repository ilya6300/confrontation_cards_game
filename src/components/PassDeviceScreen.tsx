import React from 'react';
import { EyeOff, ArrowRight } from 'lucide-react';
import { GameButton } from './GameButton';
import { CornerRivets, RiftDivider } from './TacticalChrome';
import { getBattlefieldBackgroundBySide } from '../data/backgrounds';
import { CardSide } from '../types/game';

interface PassDeviceScreenProps {
  nextPlayerName: string;
  nextPlayerSide: CardSide;
  onContinue: () => void;
}

export const PassDeviceScreen: React.FC<PassDeviceScreenProps> = ({
  nextPlayerName,
  nextPlayerSide,
  onContinue,
}) => {
  const isDarkSide = nextPlayerSide === 'dark_side';
  const isCyberAliens = nextPlayerSide === 'cyber_aliens';
  const factionBackground = getBattlefieldBackgroundBySide(nextPlayerSide);

  return (
    <div className="relative h-dvh w-full flex items-center justify-center p-3 sm:p-4 overflow-hidden bg-[#080c12] text-[#eef5fb]">
      <div
        aria-hidden="true"
        style={{ backgroundImage: `url(${factionBackground})` }}
        className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#050910]/88 backdrop-blur-sm"
      />

      <div
        className={`relative z-10 w-full max-w-sm sm:max-w-md p-5 sm:p-6 landscape-sm:p-4 rounded-[6px] steel-plate flex flex-col items-center text-center space-y-4 landscape-sm:space-y-2.5 ${
          isDarkSide
            ? 'border-[#733238]'
            : isCyberAliens
            ? 'border-[#27634d]'
            : 'border-[#487585]'
        }`}
      >
        <CornerRivets tone={isDarkSide ? 'dark' : 'rift'} />

        <div
          className={`w-12 h-12 sm:w-14 sm:h-14 landscape-sm:w-10 landscape-sm:h-10 shrink-0 btn-chamfer steel-recessed flex items-center justify-center ${
            isDarkSide
              ? 'border-[#b84644] text-[#eb6e65]'
              : isCyberAliens
              ? 'border-[#34d399] text-[#5ce6b0]'
              : 'border-[#5eb9d6] text-[#84d2ea]'
          }`}
        >
          <EyeOff className="w-6 h-6 sm:w-7 sm:h-7 landscape-sm:w-5 landscape-sm:h-5" />
        </div>

        <div className="space-y-1.5 w-full">
          <h2 className="font-display text-lg sm:text-2xl landscape-sm:text-base font-bold uppercase tracking-[0.07em] text-[#eef5fb]">
            Передайте устройство
          </h2>
          <RiftDivider className="w-40 mx-auto" />
          <div className="p-2.5 rounded-[4px] steel-recessed border-[#2a3a4a]">
            <span className="text-[10px] text-[#90a6ba] block mb-0.5 uppercase tracking-wider font-display">
              Ход игрока
            </span>
            <span
              className={`font-display font-bold text-base uppercase tracking-[0.06em] ${
                isDarkSide
                  ? 'text-[#eb6e65]'
                  : isCyberAliens
                  ? 'text-[#5ce6b0]'
                  : 'text-[#84d2ea]'
              }`}
            >
              {nextPlayerName}
            </span>
          </div>
        </div>

        <GameButton
          variant={isDarkSide ? 'crimson' : 'emerald'}
          size="lg"
          fullWidth
          withOrnaments
          onClick={onContinue}
        >
          <span>Показать карты</span>
          <ArrowRight className="w-4 h-4" />
        </GameButton>
      </div>
    </div>
  );
};

import React from 'react';
import { BattleFormat, CampaignChapterId, CardSide, DefeatReason } from '../types/game';
import { getCardById } from '../data/cards';
import {
  BattleEconomyRewardSummary,
  CampaignCardGrantResult,
} from '../utils/economy';
import { GameButton } from './GameButton';
import { CornerRivets, LedCounter, RiftDivider } from './TacticalChrome';
import { AmethystIcon, CreditHoloIcon } from './CurrencyIcons';
import {
  Trophy,
  Skull,
  Scale,
  RotateCcw,
  Home,
  Play,
  Swords,
  Map as MapIcon,
  Sparkles,
} from 'lucide-react';

interface GameOverModalProps {
  isOpen: boolean;
  winnerSide: CardSide;
  winnerName: string;
  loserName: string;
  player1Name?: string;
  player2Name?: string;
  roundsCount: number;
  defeatReason?: DefeatReason;
  vipLostCardName?: string;
  isDraw?: boolean;
  isBotMode?: boolean;
  isOnlineMode?: boolean;
  battleFormat?: BattleFormat;
  finalCardCounts?: {
    player1: number;
    player2: number;
  };
  isCampaign?: boolean;
  isTraining?: boolean;
  campaignSide?: CardSide;
  campaignChapterId?: CampaignChapterId;
  campaignStageId?: number;
  isPlayer1Winner?: boolean;
  hasNextCampaignStage?: boolean;
  unlockedCardReward?: CampaignCardGrantResult | null;
  battleReward?: BattleEconomyRewardSummary | null;
  onNextStage?: () => void;
  onViewFinale?: () => void;
  onReturnToMap?: () => void;
  onSelectTrainingRace?: () => void;
  onBackToOnlineLobby?: () => void;
  onRestart: () => void;
  onHome: () => void;
}

export const GameOverModal: React.FC<GameOverModalProps> = ({
  isOpen,
  winnerSide,
  winnerName,
  loserName,
  player1Name = 'Вы',
  player2Name = 'Враг',
  roundsCount,
  defeatReason = 'empty_hand',
  vipLostCardName,
  isDraw = false,
  isBotMode = false,
  isOnlineMode = false,
  battleFormat,
  finalCardCounts,
  isCampaign = false,
  isTraining = false,
  campaignChapterId = 'citadel',
  campaignStageId,
  isPlayer1Winner = false,
  hasNextCampaignStage = false,
  unlockedCardReward = null,
  battleReward = null,
  onNextStage,
  onViewFinale,
  onReturnToMap,
  onSelectTrainingRace,
  onBackToOnlineLobby,
  onRestart,
  onHome,
}) => {
  if (!isOpen) return null;

  const rewardCard = unlockedCardReward
    ? getCardById(unlockedCardReward.cardId)
    : undefined;

  const isTurnLimit = defeatReason === 'turn_limit';
  const isSurrender = defeatReason === 'surrender';
  const isVipLost = defeatReason === 'vip_lost';

  const isVictoryVisual =
    !isDraw &&
    (!isSurrender || (isOnlineMode && isPlayer1Winner)) &&
    !isVipLost &&
    (isCampaign || isBotMode || isOnlineMode ? isPlayer1Winner : true);

  const toneSide: CardSide = isVictoryVisual ? winnerSide : 'dark_side';
  const toneIsBlue = !isDraw && toneSide === 'resistance';
  const toneIsCyber = !isDraw && toneSide === 'cyber_aliens';

  const formatTitle = isTraining
    ? 'Тренировка'
    : battleFormat === 'custom_15'
    ? isOnlineMode
      ? 'Сетевая Битва 15'
      : 'Битва 15'
    : battleFormat === 'all_cards'
    ? isOnlineMode
      ? 'Сетевая Куча-мала 1×1'
      : 'Куча-мала'
    : 'Битва';

  const kickerLabel = isCampaign
    ? `${campaignChapterId === 'world' ? 'Мир' : 'Глава I'} · Этап ${campaignStageId}`
    : formatTitle;

  const headlineText = isDraw
    ? 'Ничья'
    : isVipLost
    ? 'Миссия провалена'
    : isSurrender
    ? isOnlineMode
      ? isPlayer1Winner
        ? 'Соперник сдался'
        : 'Вы сдались'
      : isBotMode || isCampaign
      ? 'Вы сдались'
      : `${loserName} сдаётся`
    : isCampaign
    ? isPlayer1Winner
      ? `Этап ${campaignStageId} пройден`
      : 'Поражение'
    : isBotMode || isOnlineMode
    ? isPlayer1Winner
      ? 'Победа!'
      : 'Поражение'
    : `${winnerName} побеждает`;

  const statusTag = isVipLost
    ? `Погиб: ${vipLostCardName ?? 'Специалист'}`
    : isSurrender
    ? 'Выход из боя'
    : isTurnLimit
    ? 'Лимит 12 ходов'
    : isDraw
    ? 'Карты закончились'
    : `Победитель: ${winnerName}`;

  return (
    <div className="fixed inset-0 z-50 bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-4 overflow-hidden">
      <div
        className={`relative w-full h-dvh sm:h-auto sm:max-h-[92dvh] sm:max-w-md landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border flex flex-col overflow-hidden ${
          isDraw
            ? 'sm:border-[#8a6d3b]'
            : toneIsBlue
            ? 'sm:border-[#497b8c]'
            : toneIsCyber
            ? 'sm:border-[#2c6e55]'
            : 'sm:border-[#7a3136]'
        }`}
      >
        <CornerRivets tone={toneIsBlue || toneIsCyber ? 'rift' : 'dark'} />

        {/* Subtle Faction Backlight Glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-20 left-1/2 -translate-x-1/2 w-72 h-44 rounded-full blur-3xl opacity-25 ${
            isDraw
              ? 'bg-[#e3a349]'
              : toneIsBlue
              ? 'bg-[#5dbad9]'
              : toneIsCyber
              ? 'bg-[#34d399]'
              : 'bg-[#d94136]'
          }`}
        />

        {/* Scrollable Content Only When Short Viewport */}
        <div className="relative z-10 flex-1 min-h-0 overflow-y-auto steel-scrollbar p-4 sm:p-6 landscape-sm:p-3 flex flex-col items-center justify-center text-center space-y-3.5">
          <div
            className={`w-14 h-14 landscape-sm:w-10 landscape-sm:h-10 shrink-0 btn-chamfer steel-recessed flex items-center justify-center shadow-xl ${
              isDraw
                ? 'border-[#d49a4c] text-[#f0ba73]'
                : toneIsBlue
                ? 'border-[#67c2de] text-[#8ad6ee]'
                : toneIsCyber
                ? 'border-[#34d399] text-[#5ce6b0]'
                : 'border-[#c9423f] text-[#eb6a61]'
            }`}
          >
            {isDraw ? (
              <Scale className="w-7 h-7 landscape-sm:w-5 landscape-sm:h-5" />
            ) : isVictoryVisual ? (
              <Trophy className="w-7 h-7 landscape-sm:w-5 landscape-sm:h-5" />
            ) : (
              <Skull className="w-7 h-7 landscape-sm:w-5 landscape-sm:h-5" />
            )}
          </div>

          <div className="w-full flex flex-col items-center space-y-1">
            <div className="font-led text-[10px] sm:text-[11px] uppercase tracking-[0.16em] text-[#90a6ba]">
              {kickerLabel}
            </div>
            <h2
              className={`font-display text-2xl sm:text-3xl landscape-sm:text-xl font-bold uppercase tracking-[0.06em] ${
                isDraw
                  ? 'text-transparent bg-clip-text bg-gradient-to-b from-[#fdf3e0] via-[#efc57f] to-[#b8823c]'
                  : toneIsBlue
                  ? 'text-transparent bg-clip-text bg-gradient-to-b from-[#edf8fc] via-[#a7dfef] to-[#5eaac4]'
                  : toneIsCyber
                  ? 'text-transparent bg-clip-text bg-gradient-to-b from-[#ecfdf5] via-[#6ee7b7] to-[#2ea87e]'
                  : 'text-transparent bg-clip-text bg-gradient-to-b from-[#faeae6] via-[#eb8b75] to-[#c44339]'
              }`}
            >
              {headlineText}
            </h2>
            <div className="text-xs text-[#b5c7d9] font-medium">{statusTag}</div>
            <RiftDivider className="w-44 pt-1" />
          </div>

          {/* Compact Readout Panel */}
          <div className="w-full p-3 rounded-[5px] steel-recessed border-[#2a3a4a] text-xs space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-display text-[11px] uppercase tracking-[0.08em] text-[#90a6ba]">
                Ходы
              </span>
              <LedCounter value={`${String(roundsCount).padStart(2, '0')}/12`} size="xs" />
            </div>

            {isTurnLimit && finalCardCounts && (
              <div className="pt-2 border-t border-[#253342] grid grid-cols-2 gap-2 text-left">
                <div className="px-2.5 py-1.5 rounded-[3px] bg-[#0b1118] border border-[#293a4a] flex items-center justify-between gap-1.5">
                  <span className="text-[11px] text-[#d5e3ef] truncate">{player1Name}</span>
                  <LedCounter value={finalCardCounts.player1} size="xs" />
                </div>
                <div className="px-2.5 py-1.5 rounded-[3px] bg-[#0b1118] border border-[#293a4a] flex items-center justify-between gap-1.5">
                  <span className="text-[11px] text-[#d5e3ef] truncate">{player2Name}</span>
                  <LedCounter value={finalCardCounts.player2} size="xs" />
                </div>
              </div>
            )}

            {isCampaign && isPlayer1Winner && !isDraw && unlockedCardReward && rewardCard && (
              <div className="pt-2 border-t border-[#253342]">
                <div className="flex items-center gap-2.5 p-2 rounded-[4px] bg-[#0c1a24] border border-[#3e7d94]/80 text-left">
                  <img
                    src={rewardCard.image}
                    alt={rewardCard.name}
                    referrerPolicy="no-referrer"
                    className="w-10 h-12 rounded-[3px] object-cover object-top border border-[#72c8e6]/70 shrink-0"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1 font-led text-[10px] uppercase tracking-[0.1em] text-[#7ed6f2]">
                      <Sparkles className="w-3 h-3 shrink-0" />
                      <span>
                        {unlockedCardReward.unlockedNewCard
                          ? 'Новая карта'
                          : unlockedCardReward.bonusCredits > 0
                          ? `Макс. +${unlockedCardReward.bonusCredits} кр.`
                          : `Копия ${unlockedCardReward.copiesAfter}/${unlockedCardReward.requiredForNext ?? 0}`}
                      </span>
                    </div>
                    <div className="font-display text-sm font-bold text-[#eef6fc] truncate">
                      {rewardCard.name}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {battleReward && (
              <div className="pt-2 border-t border-[#253342] space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-display text-[11px] uppercase tracking-[0.08em] text-[#90a6ba]">
                    Награда
                  </span>
                  <div className="flex flex-wrap items-center gap-1.5 font-led text-xs tabular-nums">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#0b1824] border border-[#345c73] text-[#9de6fc]">
                      <CreditHoloIcon className="w-3.5 h-2.5" />+
                      {battleReward.creditsEarned.toLocaleString('ru-RU')}
                    </span>
                    {battleReward.amethystsEarned > 0 && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[3px] bg-[#1e1230] border border-[#7240a3] text-[#e9d5ff]">
                        <AmethystIcon className="w-3 h-3" />+
                        {battleReward.amethystsEarned}
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded-[3px] bg-[#1c160d] border border-[#735529] text-[#f4c27a]">
                      +{battleReward.xpEarned} XP
                    </span>
                  </div>
                </div>

                {battleReward.updatedQuestTitles.length > 0 && (
                  <div className="text-[11px] text-[#86efac] text-left truncate">
                    {battleReward.updatedQuestTitles.join(' · ')}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Fixed Thumb-Zone Icon Actions Row */}
        <footer className="relative z-10 shrink-0 px-3 sm:px-5 py-2.5 landscape-sm:py-2 bg-[#0b1118] border-t border-[#2a3a4a]">
          {isCampaign ? (
            <div className="grid grid-cols-3 gap-2">
              {isPlayer1Winner && !isDraw && hasNextCampaignStage && onNextStage ? (
                <GameButton
                  variant="emerald"
                  size="lg"
                  fullWidth
                  onClick={onNextStage}
                  aria-label="Следующий этап"
                  title="Следующий этап"
                >
                  <Play className="w-5 h-5 fill-current" />
                </GameButton>
              ) : isPlayer1Winner && !isDraw && !hasNextCampaignStage && onViewFinale ? (
                <GameButton
                  variant="emerald"
                  size="lg"
                  fullWidth
                  onClick={onViewFinale}
                  aria-label="Финал"
                  title="Финал"
                >
                  <Trophy className="w-5 h-5" />
                </GameButton>
              ) : (
                <GameButton
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onClick={onHome}
                  aria-label="В меню"
                  title="В меню"
                >
                  <Home className="w-5 h-5 text-[#9ea8b4]" />
                </GameButton>
              )}

              <GameButton
                variant={!isPlayer1Winner || isDraw ? 'primary' : 'secondary'}
                size="lg"
                fullWidth
                onClick={onRestart}
                aria-label="Повторить"
                title="Повторить"
              >
                <RotateCcw className="w-5 h-5" />
              </GameButton>

              {onReturnToMap ? (
                <GameButton
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onClick={onReturnToMap}
                  aria-label="Карта кампании"
                  title="Карта кампании"
                >
                  <MapIcon className="w-5 h-5 text-[#8ad1ea]" />
                </GameButton>
              ) : (
                <GameButton
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onClick={onHome}
                  aria-label="В меню"
                  title="В меню"
                >
                  <Home className="w-5 h-5 text-[#9ea8b4]" />
                </GameButton>
              )}
            </div>
          ) : (
            <div
              className={`grid gap-2 ${
                isTraining && onSelectTrainingRace ? 'grid-cols-3' : 'grid-cols-2'
              }`}
            >
              <GameButton
                variant={isVictoryVisual ? 'emerald' : 'primary'}
                size="lg"
                fullWidth
                onClick={
                  isOnlineMode && onBackToOnlineLobby
                    ? onBackToOnlineLobby
                    : onRestart
                }
                aria-label={
                  isOnlineMode
                    ? 'В комнату (реванш)'
                    : isTraining
                    ? 'Повторить'
                    : 'Реванш'
                }
                title={
                  isOnlineMode
                    ? 'В комнату (реванш)'
                    : isTraining
                    ? 'Повторить'
                    : 'Реванш'
                }
              >
                <RotateCcw className="w-5 h-5" />
              </GameButton>

              {isTraining && onSelectTrainingRace && (
                <GameButton
                  variant="secondary"
                  size="lg"
                  fullWidth
                  onClick={onSelectTrainingRace}
                  aria-label="Сменить расу"
                  title="Сменить расу"
                >
                  <Swords className="w-5 h-5 text-[#6ee7b7]" />
                </GameButton>
              )}

              <GameButton
                variant="secondary"
                size="lg"
                fullWidth
                onClick={onHome}
                aria-label="В меню"
                title="В меню"
              >
                <Home className="w-5 h-5 text-[#9ea8b4]" />
              </GameButton>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
};

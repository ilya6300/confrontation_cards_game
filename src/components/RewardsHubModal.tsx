import React, { useEffect, useMemo, useState } from 'react';
import { getCardById } from '../data/cards';
import { cardLevelToStyleTier } from '../data/cosmetics';
import {
  ChestCardDrop,
  LOGIN_STREAK_REWARDS,
  canClaimLoginStreak,
  claimDailyQuest,
  claimLoginStreakReward,
  claimMilestoneReward,
  formatTimeUntilDailyReset,
  getMilestonesStatus,
  getNextLoginStreakDay,
  useEconomy,
} from '../utils/economy';
import { claimStreakOnServer, getAuthToken } from '../utils/apiClient';
import { CardView } from './CardView';
import { AmethystIcon, CreditHoloIcon } from './CurrencyIcons';
import { GameButton } from './GameButton';
import { CornerRivets } from './TacticalChrome';
import { sound } from '../utils/sound';
import {
  Award,
  Calendar,
  Check,
  Clock,
  Gift,
  ScrollText,
  Trophy,
  X,
} from 'lucide-react';

export type RewardsTabId = 'quests' | 'streak' | 'milestones';

interface RewardsHubModalProps {
  isOpen: boolean;
  initialTab?: RewardsTabId;
  campaignCompletedCount: number;
  onClose: () => void;
}

export const RewardsHubModal: React.FC<RewardsHubModalProps> = ({
  isOpen,
  initialTab = 'quests',
  campaignCompletedCount,
  onClose,
}) => {
  const economy = useEconomy();
  const [activeTab, setActiveTab] = useState<RewardsTabId>(initialTab);
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [streakDrops, setStreakDrops] = useState<{
    day: number;
    credits: number;
    amethysts: number;
    cards: ChestCardDrop[];
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setActiveTab(initialTab);
    setStreakDrops(null);
  }, [isOpen, initialTab]);

  useEffect(() => {
    if (!isOpen) return;
    const t = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(t);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  const sortedQuests = useMemo(() => {
    return [...economy.dailyQuests].sort((a, b) => {
      const aReady = a.progress >= a.target && !a.claimed ? 2 : a.claimed ? 0 : 1;
      const bReady = b.progress >= b.target && !b.claimed ? 2 : b.claimed ? 0 : 1;
      return bReady - aReady;
    });
  }, [economy.dailyQuests]);

  const milestones = useMemo(
    () => getMilestonesStatus(economy, campaignCompletedCount),
    [economy, campaignCompletedCount]
  );

  const sortedMilestones = useMemo(() => {
    return [...milestones].sort((a, b) => {
      const aRank = a.completed && !a.claimed ? 2 : a.claimed ? 0 : 1;
      const bRank = b.completed && !b.claimed ? 2 : b.claimed ? 0 : 1;
      return bRank - aRank;
    });
  }, [milestones]);

  if (!isOpen) return null;

  const streakReady = canClaimLoginStreak(economy);
  const nextStreakDay = getNextLoginStreakDay(economy);
  const readyQuestsCount = economy.dailyQuests.filter(
    (q) => q.progress >= q.target && !q.claimed
  ).length;
  const readyMilestonesCount = milestones.filter(
    (m) => m.completed && !m.claimed
  ).length;

  const tabs: {
    id: RewardsTabId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    badgeCount: number;
  }[] = [
    {
      id: 'quests',
      label: 'Контракты дня',
      shortLabel: 'Контракты',
      icon: ScrollText,
      badgeCount: readyQuestsCount,
    },
    {
      id: 'streak',
      label: 'Серия 7 дней',
      shortLabel: 'Серия 7д',
      icon: Calendar,
      badgeCount: streakReady ? 1 : 0,
    },
    {
      id: 'milestones',
      label: 'Достижения',
      shortLabel: 'Достижения',
      icon: Trophy,
      badgeCount: readyMilestonesCount,
    },
  ];

  const handleClaimStreak = async () => {
    if (!streakReady) return;
    if (getAuthToken()) {
      try {
        const res = await claimStreakOnServer();
        if (res.ok && res.result) {
          sound.playChestOpen();
          setStreakDrops({
            day: res.result.day,
            credits: res.result.creditsEarned,
            amethysts: res.result.amethystsEarned,
            cards: res.result.cards,
          });
        }
      } catch {
        // ignore transient error
      }
      return;
    }
    const res = claimLoginStreakReward();
    if (res.ok && res.day) {
      sound.playChestOpen();
      setStreakDrops({
        day: res.day,
        credits: res.creditsEarned,
        amethysts: res.amethystsEarned,
        cards: res.cards,
      });
    }
  };

  const renderRewardChips = (credits: number, amethysts: number) => (
    <div className="flex items-center gap-1.5 font-led text-[11px] sm:text-xs font-bold tabular-nums shrink-0">
      {credits > 0 && (
        <span className="h-8 sm:h-9 landscape-sm:h-8 inline-flex items-center gap-1.5 px-2.5 rounded-[4px] bg-gradient-to-b from-[#13293d] to-[#0b1824] border border-[#346585] text-[#bfefff] shadow-[inset_0_1px_0_rgba(160,225,255,0.16)]">
          <CreditHoloIcon className="w-3.5 h-2.5 shrink-0" />
          <span>+{credits}</span>
        </span>
      )}
      {amethysts > 0 && (
        <span className="h-8 sm:h-9 landscape-sm:h-8 inline-flex items-center gap-1.5 px-2.5 rounded-[4px] bg-gradient-to-b from-[#2f1b4d] to-[#1b0f2e] border border-[#6e42a6] text-[#f0dcff] shadow-[inset_0_1px_0_rgba(216,180,254,0.18)]">
          <AmethystIcon className="w-3.5 h-3.5 shrink-0" />
          <span>+{amethysts}</span>
        </span>
      )}
    </div>
  );

  const renderRowItem = (item: {
    id: string;
    title: string;
    description: string;
    progress: number;
    target: number;
    rewardCredits: number;
    rewardAmethysts: number;
    readyToClaim: boolean;
    claimed: boolean;
    onClaim: () => void;
  }) => {
    const pct = Math.min(
      100,
      Math.round((item.progress / Math.max(1, item.target)) * 100)
    );
    return (
      <div
        key={item.id}
        className={`relative p-2.5 sm:px-4 sm:py-3 landscape-sm:px-3 landscape-sm:py-2 rounded-[5px] border flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-4 transition-all ${
          item.readyToClaim
            ? 'bg-gradient-to-b from-[#0d2e29] via-[#0a211e] to-[#071615] border-[#43e8ce] shadow-[0_0_18px_rgba(67,232,206,0.22),inset_0_1px_0_rgba(120,255,235,0.18)]'
            : item.claimed
            ? 'bg-[#0a1016] border-[#22303d] opacity-70'
            : 'bg-gradient-to-b from-[#15202b] via-[#0f1720] to-[#0b1118] border-[#2c3f52] shadow-[inset_0_1px_0_rgba(180,220,245,0.08)]'
        }`}
      >
        <CornerRivets inset="sm" tone="rift" />

        {/* Left: Title + Counter + Description + Slim Progress Bar */}
        <div className="flex-1 min-w-0 space-y-1">
          <div className="flex items-baseline justify-between gap-3">
            <span className="font-display text-sm sm:text-base landscape-sm:text-sm font-bold uppercase tracking-[0.04em] text-[#eef5fb] truncate">
              {item.title}
            </span>
            <span
              className={`font-led text-xs sm:text-sm font-bold tabular-nums shrink-0 ${
                item.readyToClaim ? 'text-[#66f7e1]' : 'text-[#9bb2c7]'
              }`}
            >
              {item.progress}/{item.target}
            </span>
          </div>

          <p className="text-[11px] sm:text-xs text-[#9eb4c8] leading-snug">
            {item.description}
          </p>

          <div className="pt-0.5">
            <div className="w-full h-1.5 rounded-[2px] bg-[#070b10] border border-[#243647] overflow-hidden">
              <div
                style={{ width: `${pct}%` }}
                className={`h-full transition-all duration-300 ${
                  item.readyToClaim || item.claimed
                    ? 'bg-gradient-to-r from-[#2dd4bf] to-[#7efce9] shadow-[0_0_10px_rgba(94,234,212,0.8)]'
                    : 'bg-gradient-to-r from-[#2c7ca1] to-[#63d4f7]'
                }`}
              />
            </div>
          </div>
        </div>

        {/* Right: Reward Chips + Action Button */}
        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 shrink-0">
          {renderRewardChips(item.rewardCredits, item.rewardAmethysts)}

          {item.claimed ? (
            <div className="min-w-[114px] sm:min-w-[132px] h-9 sm:h-10 landscape-sm:h-8 px-3 rounded-[4px] bg-[#0c1a1e] border border-[#2b4d52] flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-display font-semibold uppercase tracking-[0.06em] text-[#6ee7b7]">
              <Check className="w-3.5 h-3.5" />
              <span>Получено</span>
            </div>
          ) : item.readyToClaim ? (
            <button
              type="button"
              onClick={item.onClaim}
              className="relative min-w-[114px] sm:min-w-[132px] h-9 sm:h-10 landscape-sm:h-8 px-4 rounded-[4px] bg-gradient-to-b from-[#1f626a] via-[#15454d] to-[#0f3138] hover:from-[#267882] hover:to-[#15444d] border-2 border-[#64f7e4] text-[#f2fffd] font-display text-xs sm:text-sm font-bold uppercase tracking-[0.08em] shadow-[0_0_18px_rgba(94,242,222,0.38),inset_0_1px_0_rgba(255,255,255,0.28)] cursor-pointer active:scale-95 transition-all flex items-center justify-center"
            >
              <span
                aria-hidden="true"
                className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#84fff0] rounded-r-[1px]"
              />
              <span
                aria-hidden="true"
                className="absolute right-0 top-1/2 -translate-y-1/2 w-[3px] h-4 bg-[#84fff0] rounded-l-[1px]"
              />
              <span>Забрать</span>
            </button>
          ) : (
            <div className="min-w-[114px] sm:min-w-[132px] h-9 sm:h-10 landscape-sm:h-8 px-3 rounded-[4px] bg-[#0b1219] border border-[#2b3d4f] flex flex-col items-center justify-center gap-1">
              <span className="font-display text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] text-[#9eb4c8] leading-none">
                В процессе
              </span>
              <div className="w-16 h-1 rounded-full bg-[#060a0f] border border-[#1d2b38] overflow-hidden">
                <div
                  style={{ width: `${pct}%` }}
                  className="h-full bg-[#4fb1d1]"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Штаб наград"
      onClick={onClose}
      className="fixed inset-0 z-[78] bg-[#04070c]/92 backdrop-blur-md flex items-center justify-center p-0 sm:p-3.5 lg:p-5 overflow-hidden"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full h-dvh sm:h-[88dvh] sm:max-w-5xl landscape-sm:h-dvh steel-plate sm:rounded-[6px] border-0 sm:border border-[#3d566d] overflow-hidden flex flex-col"
      >
        <CornerRivets tone="rift" />

        {/* Fixed Header */}
        <header className="shrink-0 px-3 sm:px-5 py-2 landscape-sm:py-1.5 bg-gradient-to-b from-[#1f2d3b] via-[#151f29] to-[#0f161e] border-b border-[#34485c] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Award className="w-5 h-5 text-[#f4be72] shrink-0" />
            <h2 className="font-display text-sm sm:text-lg landscape-sm:text-sm font-bold text-[#eef5fb] tracking-[0.06em] uppercase whitespace-nowrap">
              Штаб наград
            </h2>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-[4px] bg-[#0a1219] border border-[#2c4052] text-[11px] font-led text-[#a3bacd] tabular-nums shrink-0">
              <Clock className="w-3 h-3 text-[#7fd0ea]" />
              <span>Сброс через {formatTimeUntilDailyReset(nowMs)}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <div className="h-8 sm:h-9 landscape-sm:h-7 flex items-center gap-1.5 px-2 sm:px-2.5 rounded-[4px] bg-[#0b131c] border border-[#304e66] text-[#eef6fc]">
              <CreditHoloIcon className="w-3.5 h-2.5 sm:w-4 sm:h-3 shrink-0" />
              <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
                {economy.credits.toLocaleString('ru-RU')}
              </span>
            </div>
            <div className="h-8 sm:h-9 landscape-sm:h-7 flex items-center gap-1.5 px-2 sm:px-2.5 rounded-[4px] bg-[#120d1d] border border-[#593880] text-[#f3e8ff]">
              <AmethystIcon className="w-3 h-3 sm:w-3.5 sm:h-3.5 shrink-0" />
              <span className="font-led text-[11px] sm:text-xs font-bold tabular-nums">
                {economy.amethysts.toLocaleString('ru-RU')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                onClose();
              }}
              aria-label="Закрыть"
              className="w-9 h-9 landscape-sm:w-7 landscape-sm:h-7 rounded-[4px] bg-[#141e29] hover:bg-[#1e2d3d] border border-[#34495e] hover:border-[#78cce8] flex items-center justify-center text-[#d2e2f0] hover:text-white transition-colors cursor-pointer shrink-0 active:scale-95"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Fixed 3-Tab Navigation Bar */}
        <nav
          aria-label="Разделы наград"
          className="shrink-0 px-2.5 sm:px-5 py-2 landscape-sm:py-1.5 bg-[#0a1017] border-b border-[#253545] grid grid-cols-3 gap-1.5 sm:gap-3"
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            const hasBadge = tab.badgeCount > 0;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  sound.playUiClick();
                  setActiveTab(tab.id);
                }}
                className={`relative min-h-[40px] sm:min-h-[42px] landscape-sm:min-h-[32px] px-2 sm:px-3 py-1 rounded-[5px] border flex items-center justify-center gap-1.5 text-[11px] sm:text-xs font-display font-semibold uppercase tracking-[0.05em] whitespace-nowrap cursor-pointer transition-all ${
                  active
                    ? 'bg-gradient-to-b from-[#163847] to-[#0f2530] border-[#4de2cf] text-[#eefcf9] shadow-[0_0_16px_rgba(77,226,207,0.28)]'
                    : hasBadge
                    ? 'bg-gradient-to-b from-[#132c24] to-[#0d1d18] border-[#34d399]/75 text-[#b5f5d9] hover:border-[#34d399]'
                    : 'bg-gradient-to-b from-[#17212b] to-[#10171f] border-[#2e4052] text-[#9cb2c7] hover:text-[#eef5fb] hover:border-[#4b6782]'
                }`}
              >
                <Icon
                  className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                    active
                      ? 'text-[#5cf2de]'
                      : hasBadge
                      ? 'text-[#5eead4]'
                      : 'text-[#8ea6bc]'
                  }`}
                />
                <span className="sm:hidden truncate">{tab.shortLabel}</span>
                <span className="hidden sm:inline">{tab.label}</span>
                {hasBadge &&
                  (active ? (
                    <span className="font-led text-[10px] sm:text-[11px] font-bold leading-none tabular-nums text-[#5cf2de]">
                      [{tab.badgeCount}]
                    </span>
                  ) : (
                    <span className="px-1.5 py-0.5 rounded-[3px] bg-[#0c261d] border border-[#34d399]/60 font-led text-[10px] font-bold leading-none tabular-nums text-[#6ee7b7]">
                      {tab.badgeCount}
                    </span>
                  ))}
              </button>
            );
          })}
        </nav>

        {/* Recessed Inner Container — Only Lists Scroll */}
        <div className="flex-1 min-h-0 p-2 sm:p-4 landscape-sm:p-2 flex flex-col overflow-hidden">
          <div className="flex-1 min-h-0 rounded-[5px] steel-recessed border-[#2a3c4e] overflow-y-auto steel-scrollbar p-2 sm:p-3 landscape-sm:p-2 space-y-2 sm:space-y-2.5">
            {/* TAB 1: DAILY COMBAT CONTRACTS */}
            {activeTab === 'quests' && (
              <>
                <div className="sm:hidden flex items-center justify-between gap-2 text-[11px] text-[#9cb4c8] px-0.5">
                  <span>Контракты обновляются каждые 24ч</span>
                  <span className="font-led text-[#7fd0ea] tabular-nums shrink-0">
                    {formatTimeUntilDailyReset(nowMs)}
                  </span>
                </div>

                {sortedQuests.map((quest) =>
                  renderRowItem({
                    id: quest.id,
                    title: quest.title,
                    description: quest.description,
                    progress: quest.progress,
                    target: quest.target,
                    rewardCredits: quest.rewardCredits,
                    rewardAmethysts: quest.rewardAmethysts,
                    readyToClaim:
                      quest.progress >= quest.target && !quest.claimed,
                    claimed: quest.claimed,
                    onClaim: () => {
                      const res = claimDailyQuest(quest.id);
                      if (res.ok) sound.playChestOpen();
                    },
                  })
                )}
              </>
            )}

            {/* TAB 2: 7-DAY LOGIN STREAK */}
            {activeTab === 'streak' && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 px-0.5">
                  <span className="text-[11px] sm:text-xs text-[#a8bed1]">
                    Ежедневный вход приносит возрастающие награды. На 7-й день — Элитный груз.
                  </span>
                  {streakReady && (
                    <GameButton
                      variant="emerald"
                      size="xs"
                      withOrnaments
                      onClick={handleClaimStreak}
                    >
                      <Gift className="w-3.5 h-3.5" />
                      <span>Забрать День {nextStreakDay}</span>
                    </GameButton>
                  )}
                </div>

                {streakDrops && (
                  <div className="p-2.5 rounded-[5px] bg-[#0c1d18] border border-[#34d399]/80 space-y-2 text-center">
                    <div className="flex flex-wrap items-center justify-center gap-3 text-xs font-led text-[#a7f3d0] tabular-nums">
                      <span className="font-display font-bold uppercase text-sm">
                        Награда Дня {streakDrops.day} получена!
                      </span>
                      {streakDrops.credits > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#9de6fc]">
                          <CreditHoloIcon className="w-3.5 h-2.5" />+
                          {streakDrops.credits}
                        </span>
                      )}
                      {streakDrops.amethysts > 0 && (
                        <span className="inline-flex items-center gap-1 text-[#e9d5ff]">
                          <AmethystIcon className="w-3.5 h-3.5" />+
                          {streakDrops.amethysts}
                        </span>
                      )}
                    </div>

                    {streakDrops.cards.length > 0 && (
                      <div className="flex flex-wrap justify-center gap-2.5 pt-1">
                        {streakDrops.cards.map((drop, i) => {
                          const card = getCardById(drop.cardId);
                          if (!card) return null;
                          return (
                            <div
                              key={`${drop.cardId}-${i}`}
                              className="w-[96px] p-1 rounded-[4px] bg-[#091218] border border-[#2d4053] flex flex-col items-center gap-1"
                            >
                              <CardView
                                card={card}
                                size="sm"
                                overrideTier={cardLevelToStyleTier(drop.newLevel)}
                              />
                              <div className="w-full font-display text-[10px] font-semibold text-[#eef5fb] truncate">
                                {card.name}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
                  {LOGIN_STREAK_REWARDS.map((def) => {
                    const claimedTodayOrBefore =
                      !streakReady && def.day <= economy.loginStreakDay;
                    const alreadyClaimedBeforeToday =
                      streakReady && def.day < nextStreakDay;
                    const isClaimed =
                      claimedTodayOrBefore || alreadyClaimedBeforeToday;
                    const isCurrentClaimable =
                      streakReady && def.day === nextStreakDay;

                    return (
                      <div
                        key={def.day}
                        className={`relative p-2.5 landscape-sm:p-2 rounded-[5px] border flex flex-col justify-between gap-1.5 text-center ${
                          isCurrentClaimable
                            ? 'bg-gradient-to-b from-[#0d2e29] to-[#081a18] border-[#4de2cf] shadow-[0_0_16px_rgba(77,226,207,0.28)]'
                            : isClaimed
                            ? 'bg-[#0a1016] border-[#253545] opacity-75'
                            : def.isElite
                            ? 'bg-gradient-to-b from-[#291f10] to-[#131720] border-[#d6a34c]/80'
                            : 'bg-gradient-to-b from-[#131d27] to-[#0c131a] border-[#2a3b4c]'
                        }`}
                      >
                        <div className="font-led text-[10px] uppercase tracking-wider text-[#9cb4c8]">
                          День {def.day}
                        </div>
                        <div className="font-display text-xs font-bold text-[#eef5fb] leading-tight">
                          {def.title}
                        </div>
                        <div className="space-y-1 text-[11px] font-led tabular-nums">
                          {def.credits > 0 && (
                            <div className="inline-flex items-center justify-center gap-1 text-[#9de6fc] w-full">
                              <CreditHoloIcon className="w-3.5 h-2.5" />+
                              {def.credits}
                            </div>
                          )}
                          {def.amethysts > 0 && (
                            <div className="inline-flex items-center justify-center gap-1 text-[#e9d5ff] w-full">
                              <AmethystIcon className="w-3 h-3" />+
                              {def.amethysts}
                            </div>
                          )}
                          {def.cardsCount > 0 && (
                            <div className="text-[#f4c27a] font-semibold">
                              +{def.cardsCount}{' '}
                              {def.cardsCount === 1 ? 'карта' : 'карты'}
                            </div>
                          )}
                        </div>

                        <div className="pt-0.5">
                          {isClaimed ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-display uppercase text-[#6ee7b7]">
                              <Check className="w-3 h-3" />
                              <span>Взято</span>
                            </span>
                          ) : isCurrentClaimable ? (
                            <GameButton
                              variant="emerald"
                              size="xs"
                              fullWidth
                              onClick={handleClaimStreak}
                            >
                              <span>Взять</span>
                            </GameButton>
                          ) : (
                            <span className="text-[10px] font-led text-[#6f8699]">
                              Ожидание
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* TAB 3: ACHIEVEMENTS (MILESTONES) — 1:1 with Reference Mockup */}
            {activeTab === 'milestones' &&
              sortedMilestones.map((m) =>
                renderRowItem({
                  id: m.id,
                  title: m.title,
                  description: m.description,
                  progress: m.progress,
                  target: m.target,
                  rewardCredits: m.rewardCredits,
                  rewardAmethysts: m.rewardAmethysts,
                  readyToClaim: m.completed && !m.claimed,
                  claimed: m.claimed,
                  onClaim: () => {
                    const res = claimMilestoneReward(
                      m.id,
                      campaignCompletedCount
                    );
                    if (res.ok) sound.playChestOpen();
                  },
                })
              )}
          </div>
        </div>
      </div>
    </div>
  );
};

import React, { useEffect, useState } from 'react';
import { CampaignChapterId, CardDefinition, CardSide } from '../types/game';
import {
  CAMPAIGN_MAP_BACKGROUND,
  WORLD_MAP_BACKGROUND,
} from '../data/backgrounds';
import {
  CAMPAIGN_WITCH_PORTRAIT,
  CAMPAIGN_OFFICER_PORTRAIT,
  CampaignMilestoneTag,
  CampaignStageConfig,
  getActiveUncompletedStageId,
  isCampaignStageUnlocked,
  resolveCampaignCards,
} from '../data/campaign';
import { GameButton } from './GameButton';
import { getCardById } from '../data/cards';
import {
  getCampaignUnlockCardForStage,
  isCardUnlocked,
  useEconomy,
} from '../utils/economy';
import { SettingsButton } from './SettingsModal';
import { CornerRivets, LedCounter, RiftDivider } from './TacticalChrome';
import { sound } from '../utils/sound';
import {
  AlertTriangle,
  Check,
  ChevronLeft,
  ChevronRight,
  Crown,
  EyeOff,
  Film,
  Flame,
  Ghost,
  Globe,
  Info,
  Layers,
  Lock,
  Radio,
  RotateCcw,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Trophy,
  Zap,
} from 'lucide-react';

interface CampaignMapProps {
  side: CardSide;
  chapterId: CampaignChapterId;
  onSelectChapter: (chapterId: CampaignChapterId) => void;
  isWorldUnlocked: boolean;
  citadelCompletedCount: number;
  citadelTotalStages: number;
  worldCompletedCount: number;
  worldTotalStages: number;
  stages: CampaignStageConfig[];
  completedStageIds: number[];
  onStartStage: (stage: CampaignStageConfig) => void;
  onOpenPrologue?: () => void;
  onOpenFinale?: () => void;
  onResetAllCampaigns: () => void;
  onInspectCard: (card: CardDefinition, ownerLabel: string) => void;
  onBackToFactions: () => void;
  onBackToMenu: () => void;
  onOpenRules?: () => void;
  onOpenSettings: () => void;
}

const CHAPTER_ZONES: {
  id: string;
  label: string;
  unlockStageId: number;
  x: number;
  y: number;
  tone: 'rift' | 'ember' | 'abyss';
}[] = [
  { id: 'ch1', label: 'I · Периметр обороны', unlockStageId: 1, x: 18, y: 92, tone: 'rift' },
  { id: 'ch2', label: 'II · Промзона и мост', unlockStageId: 4, x: 74, y: 90, tone: 'rift' },
  { id: 'ch3', label: 'III · Линия Разлома', unlockStageId: 8, x: 46, y: 56, tone: 'ember' },
  { id: 'ch4', label: 'IV · Высоты подступов', unlockStageId: 15, x: 35, y: 12, tone: 'ember' },
  { id: 'ch5', label: 'V · Цитадель Бездны', unlockStageId: 18, x: 82, y: 7, tone: 'abyss' },
];

const DARK_CHAPTER_ZONES: {
  id: string;
  label: string;
  unlockStageId: number;
  x: number;
  y: number;
  tone: 'rift' | 'ember' | 'abyss';
}[] = [
  { id: 'dch1', label: 'I · Врата портала', unlockStageId: 1, x: 85, y: 10, tone: 'abyss' },
  { id: 'dch2', label: 'II · Штурм застав', unlockStageId: 5, x: 24, y: 18, tone: 'ember' },
  { id: 'dch3', label: 'III · Поход орды', unlockStageId: 10, x: 46, y: 90, tone: 'ember' },
  { id: 'dch4', label: 'IV · Марш к Цитадели', unlockStageId: 15, x: 54, y: 58, tone: 'abyss' },
  { id: 'dch5', label: 'V · Последний рубеж', unlockStageId: 20, x: 86, y: 31, tone: 'abyss' },
];

function getMilestoneMeta(tag?: CampaignMilestoneTag): {
  label: string;
  accentBorder: string;
  badgeBg: string;
  textClass: string;
} | null {
  switch (tag) {
    case 'portal':
      return {
        label: 'Портал',
        accentBorder: 'border-[#a855f7]',
        badgeBg: 'bg-[#421b69] border-[#d8b4fe] text-[#f5eaff]',
        textClass: 'text-[#d8b4fe]',
      };
    case 'garrison':
      return {
        label: 'Авангард',
        accentBorder: 'border-[#eab354]',
        badgeBg: 'bg-[#5c3d0e] border-[#fcd37d] text-[#fff6df]',
        textClass: 'text-[#fcd37d]',
      };
    case 'vampire':
      return {
        label: 'Вампир',
        accentBorder: 'border-[#c9424b]',
        badgeBg: 'bg-[#7d1922] border-[#f0757d] text-[#ffecee]',
        textClass: 'text-[#f2858c]',
      };
    case 'ghost':
      return {
        label: 'Призраки',
        accentBorder: 'border-[#9668d6]',
        badgeBg: 'bg-[#432373] border-[#c49ef7] text-[#f3eaff]',
        textClass: 'text-[#cba6ff]',
      };
    case 'demon':
      return {
        label: 'Демон',
        accentBorder: 'border-[#e0562f]',
        badgeBg: 'bg-[#8a2310] border-[#ff9a6b] text-[#fff0e8]',
        textClass: 'text-[#ff9c6e]',
      };
    case 'stealth':
      return {
        label: 'Меньшинство',
        accentBorder: 'border-[#d4973b]',
        badgeBg: 'bg-[#69440d] border-[#f5c470] text-[#fff6e3]',
        textClass: 'text-[#f5c470]',
      };
    case 'escort':
      return {
        label: 'Защита спец.',
        accentBorder: 'border-[#d99b38]',
        badgeBg: 'bg-[#634410] border-[#f6c46e] text-[#fff8e6]',
        textClass: 'text-[#f6c46e]',
      };
    case 'base_defense':
      return {
        label: 'Оборона базы',
        accentBorder: 'border-[#4da8c4]',
        badgeBg: 'bg-[#173f4f] border-[#82d3ec] text-[#eefaff]',
        textClass: 'text-[#82d3ec]',
      };
    case 'blitz':
      return {
        label: 'Молниеносная',
        accentBorder: 'border-[#eab308]',
        badgeBg: 'bg-[#5c480a] border-[#fde047] text-[#fefce8]',
        textClass: 'text-[#fde047]',
      };
    case 'boss':
      return {
        label: 'Финал',
        accentBorder: 'border-[#e84b3c]',
        badgeBg: 'bg-[#941914] border-[#ffb085] text-[#fff3eb]',
        textClass: 'text-[#ff8f75]',
      };
    default:
      return null;
  }
}

export const CampaignMap: React.FC<CampaignMapProps> = ({
  side,
  chapterId,
  onSelectChapter,
  isWorldUnlocked,
  citadelCompletedCount,
  citadelTotalStages,
  worldCompletedCount,
  worldTotalStages,
  stages,
  completedStageIds,
  onStartStage,
  onOpenPrologue,
  onOpenFinale,
  onResetAllCampaigns,
  onInspectCard,
  onBackToFactions,
  onOpenSettings,
}) => {
  const economy = useEconomy();
  const isDarkSide = side === 'dark_side';
  const isWorldChapter = chapterId === 'world';
  const isChapterPlayable = !isWorldChapter || isWorldUnlocked;
  const effectiveCompletedIds = isChapterPlayable ? completedStageIds : [];
  const activeStageId = isChapterPlayable
    ? getActiveUncompletedStageId(stages, effectiveCompletedIds)
    : null;

  const [selectedStageId, setSelectedStageId] = useState<number>(() => {
    if (activeStageId !== null) return activeStageId;
    return stages[stages.length - 1]?.id ?? 1;
  });
  const [isResetConfirmOpen, setIsResetConfirmOpen] = useState(false);
  const [officerImgError, setOfficerImgError] = useState(false);

  // Sync default focus to the active stage when switching chapters or advancing progress
  useEffect(() => {
    if (!isChapterPlayable) {
      setSelectedStageId(stages[0]?.id ?? 1);
      return;
    }
    if (activeStageId !== null) {
      setSelectedStageId(activeStageId);
    } else {
      setSelectedStageId(stages[stages.length - 1]?.id ?? 1);
    }
  }, [chapterId, isChapterPlayable, activeStageId, stages]);

  const selectedStage =
    stages.find((s) => s.id === selectedStageId) ?? stages[0];
  const isSelectedCompleted = selectedStage
    ? effectiveCompletedIds.includes(selectedStage.id)
    : false;
  const isSelectedActive = selectedStage
    ? selectedStage.id === activeStageId
    : false;

  const unlockedStages = isChapterPlayable
    ? stages.filter((s) => isCampaignStageUnlocked(s.id, effectiveCompletedIds))
    : [];
  const currentUnlockedIndex = unlockedStages.findIndex(
    (s) => s.id === selectedStage?.id
  );
  const canStepPrev = currentUnlockedIndex > 0;
  const canStepNext =
    currentUnlockedIndex >= 0 &&
    currentUnlockedIndex < unlockedStages.length - 1;

  const playerCards = selectedStage
    ? resolveCampaignCards(selectedStage.playerCardIds)
    : [];
  const predeployedCards = selectedStage?.predeployedAllyCardIds
    ? resolveCampaignCards(selectedStage.predeployedAllyCardIds)
    : [];
  const enemyCards = selectedStage
    ? resolveCampaignCards(selectedStage.enemyCardIds)
    : [];
  const reinforcementCards = selectedStage?.reinforcementEvent
    ? resolveCampaignCards(selectedStage.reinforcementEvent.cardIds)
    : [];
  const enemyReinforcementCards = selectedStage?.enemyReinforcementEvent
    ? resolveCampaignCards(selectedStage.enemyReinforcementEvent.cardIds)
    : [];

  const allCompleted =
    stages.length > 0 && effectiveCompletedIds.length >= stages.length;

  const finalStageId = stages[stages.length - 1]?.id;
  const hasCompletedFinale =
    isChapterPlayable &&
    finalStageId !== undefined &&
    effectiveCompletedIds.includes(finalStageId);

  const selectedMilestone = getMilestoneMeta(selectedStage?.milestoneTag);
  const selectedRewardCardId = selectedStage
    ? getCampaignUnlockCardForStage(side, chapterId, selectedStage.id)
    : undefined;
  const selectedRewardCard = selectedRewardCardId
    ? getCardById(selectedRewardCardId)
    : undefined;
  const isSelectedRewardAlreadyOwned = selectedRewardCard
    ? isCardUnlocked(economy, selectedRewardCard.id)
    : false;

  // Progressive Fog-of-War veil clearing as player unlocks deeper chapters
  const maxUnlockedStageId = unlockedStages.reduce(
    (max, s) => Math.max(max, s.id),
    1
  );
  const fogGradient = isWorldChapter
    ? !isWorldUnlocked
      ? 'radial-gradient(circle at 50% 50%, rgba(5,7,11,0.58) 0%, rgba(5,7,11,0.78) 100%)'
      : 'none'
    : isDarkSide
    ? maxUnlockedStageId >= 15
      ? 'none'
      : maxUnlockedStageId >= 10
      ? 'radial-gradient(ellipse at 65% 45%, rgba(6,8,12,0.45) 0%, rgba(6,8,12,0.16) 35%, transparent 62%)'
      : maxUnlockedStageId >= 5
      ? 'linear-gradient(25deg, rgba(6,8,12,0.7) 0%, rgba(6,8,12,0.38) 38%, transparent 66%)'
      : 'linear-gradient(25deg, rgba(6,8,12,0.78) 0%, rgba(6,8,12,0.5) 48%, rgba(6,8,12,0.12) 74%, transparent 90%)'
    : maxUnlockedStageId >= 18
    ? 'none'
    : maxUnlockedStageId >= 15
    ? 'radial-gradient(ellipse at 86% 18%, rgba(6,8,12,0.58) 0%, rgba(6,8,12,0.28) 28%, transparent 55%)'
    : maxUnlockedStageId >= 8
    ? 'linear-gradient(195deg, rgba(6,8,12,0.7) 0%, rgba(6,8,12,0.42) 34%, transparent 62%)'
    : 'linear-gradient(195deg, rgba(6,8,12,0.78) 0%, rgba(6,8,12,0.52) 48%, rgba(6,8,12,0.12) 74%, transparent 90%)';

  const activeMapArtwork = isWorldChapter
    ? WORLD_MAP_BACKGROUND
    : CAMPAIGN_MAP_BACKGROUND;
  const activeChapterZones = isDarkSide ? DARK_CHAPTER_ZONES : CHAPTER_ZONES;

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#080c12] text-[#eef5fb] flex flex-col select-none">
      {/* Slim Single-Row Command Header */}
      <header className="h-11 sm:h-12 landscape-sm:h-9 px-2 sm:px-4 steel-bar border-x-0 border-t-0 border-b-[#34495e] flex items-center justify-between gap-1.5 sm:gap-2 z-30 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <GameButton variant="secondary" size="xs" onClick={onBackToFactions} className="shrink-0">
            ← Назад
          </GameButton>
          <div className="h-4 w-px bg-[#354759] shrink-0" />
          <h1 className="font-display text-xs sm:text-sm font-bold text-[#eef5fb] uppercase tracking-[0.07em] truncate">
            <span className="sm:hidden">
              {isWorldChapter ? 'Мир' : 'Кампания'}
            </span>
            <span className="hidden sm:inline">
              {isDarkSide
                ? isWorldChapter
                  ? 'Диверсии Тьмы'
                  : 'Поход Тьмы'
                : isWorldChapter
                ? 'Карта мира'
                : 'Битва за Разлом'}
            </span>
          </h1>
          <LedCounter
            value={`${effectiveCompletedIds.length}/${stages.length}`}
            size="xs"
            className="shrink-0"
          />
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          {onOpenPrologue && isChapterPlayable && (
            <GameButton
              variant="secondary"
              size="xs"
              onClick={onOpenPrologue}
              title="Пролог"
            >
              <Film className="w-3.5 h-3.5 text-[#f09e6c]" />
              <span className="hidden md:inline">Пролог</span>
            </GameButton>
          )}

          {hasCompletedFinale && onOpenFinale && (
            <GameButton
              variant="secondary"
              size="xs"
              onClick={onOpenFinale}
              title="Финал"
            >
              <Trophy className="w-3.5 h-3.5 text-[#4ade80]" />
              <span className="hidden md:inline">Финал</span>
            </GameButton>
          )}

          <GameButton
            variant="secondary"
            size="xs"
            onClick={() => {
              sound.playUiClick();
              setIsResetConfirmOpen(true);
            }}
            title="Сброс кампании"
          >
            <RotateCcw className="w-3.5 h-3.5 text-[#ef8d7d]" />
            <span className="hidden md:inline">Сброс</span>
          </GameButton>

          <SettingsButton onClick={onOpenSettings} />
        </div>
      </header>

      {/* Main Split Layout: Seamless Tactical Map + Docked Stage Briefing */}
      <div className="relative flex-1 min-h-0 w-full flex flex-col lg:flex-row overflow-hidden campaign-split-layout">
        {/* Interactive Map Canvas */}
        <div className="relative flex-1 min-h-[260px] lg:min-h-0 w-full overflow-hidden campaign-map-canvas">
          {/* Unified Seamless Tactical Map Artwork */}
          <div
            aria-hidden="true"
            style={{ backgroundImage: `url(${activeMapArtwork})` }}
            className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
          />

          {/* Progressive Fog-of-War Veil over Locked Sectors */}
          {fogGradient !== 'none' && (
            <div
              aria-hidden="true"
              style={{ backgroundImage: fogGradient }}
              className="pointer-events-none absolute inset-0 transition-opacity duration-500"
            />
          )}

          {/* Subtle Perimeter Vignette preserving vivid battlefield terrain */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(8,10,14,0.08)_38%,rgba(6,8,11,0.68)_100%)]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 top-0 h-16 bg-gradient-to-b from-[#07090d]/72 to-transparent"
          />

          {/* Top-Right Compact Chapter Switcher */}
          <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-3.5 z-30 flex items-center gap-1 p-1 rounded-[5px] bg-[#090d13]/92 border border-[#323d4a] shadow-[0_8px_22px_rgba(0,0,0,0.85)] backdrop-blur-xs">
            <button
              type="button"
              onClick={() => {
                if (chapterId !== 'citadel') {
                  sound.playUiClick();
                  onSelectChapter('citadel');
                }
              }}
              className={`px-2.5 py-1 rounded-[3px] text-[11px] font-display font-semibold uppercase tracking-[0.06em] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                chapterId === 'citadel'
                  ? isDarkSide
                    ? 'bg-[#3d171a] text-[#fceeed] border border-[#d63e34]/80'
                    : 'bg-[#173947] text-[#eef9fc] border border-[#4de2cf]/80'
                  : 'text-[#9aa7b5] hover:text-white'
              }`}
            >
              {isDarkSide ? (
                <Skull className="w-3.5 h-3.5 text-[#eb6a61]" />
              ) : (
                <Shield className="w-3.5 h-3.5 text-[#64f7e4]" />
              )}
              <span>{isDarkSide ? 'Поход' : 'Разлом'}</span>
              <span className="font-led text-[10px] opacity-85 tabular-nums">
                {citadelCompletedCount}/{citadelTotalStages}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (chapterId !== 'world') {
                  sound.playUiClick();
                  onSelectChapter('world');
                }
              }}
              className={`px-2.5 py-1 rounded-[3px] text-[11px] font-display font-semibold uppercase tracking-[0.06em] flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                chapterId === 'world'
                  ? isWorldUnlocked
                    ? 'bg-[#143d29] text-[#edfdf4] border border-[#34d399]/80'
                    : 'bg-[#2a1d1f] text-[#f5dcd8] border border-[#b35c55]/70'
                  : 'text-[#9aa7b5] hover:text-white'
              }`}
            >
              {isWorldUnlocked ? (
                <Globe className="w-3.5 h-3.5 text-[#5ce6b0]" />
              ) : (
                <Lock className="w-3.5 h-3.5 text-[#e5887d]" />
              )}
              <span>{isDarkSide ? 'Диверсии' : 'Мир'}</span>
              <span className="font-led text-[10px] opacity-85 tabular-nums">
                {worldCompletedCount}/{worldTotalStages}
              </span>
            </button>
          </div>

          {/* Diegetic Subtle Chapter Territory Labels (Citadel Map only) */}
          {!isWorldChapter &&
            activeChapterZones.map((zone) => {
              const isZoneUnlocked = maxUnlockedStageId >= zone.unlockStageId;
              const toneClass =
                zone.tone === 'abyss'
                  ? 'text-[#f2957e]'
                  : zone.tone === 'ember'
                  ? 'text-[#f0c08a]'
                  : 'text-[#9bdcf0]';
              return (
                <div
                  key={zone.id}
                  aria-hidden="true"
                  style={{ left: `${zone.x}%`, top: `${zone.y}%` }}
                  className={`pointer-events-none hidden sm:block absolute -translate-x-1/2 -translate-y-1/2 z-[12] px-2 py-0.5 rounded-[3px] bg-[#070a0f]/68 backdrop-blur-[1px] border border-white/10 font-display text-[10px] uppercase tracking-[0.14em] whitespace-nowrap transition-opacity ${
                    isZoneUnlocked
                      ? `${toneClass} opacity-90`
                      : 'text-[#8793a0] opacity-55'
                  }`}
                >
                  {zone.label}
                </div>
              );
            })}

          {/* SVG Tactical Route Connecting All 20 Stages */}
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-0 w-full h-full z-10"
          >
            <defs>
              <filter
                id="routeGlow"
                x="-20%"
                y="-20%"
                width="140%"
                height="140%"
              >
                <feGaussianBlur stdDeviation="0.55" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {stages.slice(0, -1).map((stage, idx) => {
              const nextStage = stages[idx + 1];
              const x1 = stage.mapPosition.x;
              const y1 = stage.mapPosition.y;
              const x2 = nextStage.mapPosition.x;
              const y2 = nextStage.mapPosition.y;
              const dx = x2 - x1;
              const dy = y2 - y1;
              const curveOffset =
                Math.abs(dy) > 10 ? (dx >= 0 ? 3.5 : -3.5) : idx % 2 === 0 ? -2.4 : 2.4;
              const cx = (x1 + x2) / 2;
              const cy = (y1 + y2) / 2 + curveOffset;
              const d = `M ${x1} ${y1} Q ${cx} ${cy} ${x2} ${y2}`;

              const isSegmentCompleted =
                isChapterPlayable &&
                effectiveCompletedIds.includes(stage.id) &&
                effectiveCompletedIds.includes(nextStage.id);
              const isSegmentLeadingToActive =
                isChapterPlayable &&
                effectiveCompletedIds.includes(stage.id) &&
                nextStage.id === activeStageId;

              return (
                <g key={`route-${stage.id}-${nextStage.id}`}>
                  <path
                    d={d}
                    fill="none"
                    stroke="rgba(6,8,12,0.88)"
                    strokeWidth="4.5"
                    strokeLinecap="round"
                    vectorEffect="non-scaling-stroke"
                  />
                  <path
                    d={d}
                    fill="none"
                    stroke={
                      isSegmentCompleted
                        ? isDarkSide
                          ? '#e0665e'
                          : '#67c2de'
                        : isSegmentLeadingToActive
                        ? '#4ade80'
                        : 'rgba(138,152,166,0.42)'
                    }
                    strokeWidth={
                      isSegmentCompleted
                        ? '2.2'
                        : isSegmentLeadingToActive
                        ? '2.6'
                        : '1.6'
                    }
                    strokeLinecap="round"
                    strokeDasharray={
                      isSegmentCompleted
                        ? undefined
                        : isSegmentLeadingToActive
                        ? '8 6'
                        : '5 5'
                    }
                    vectorEffect="non-scaling-stroke"
                    className={
                      isSegmentLeadingToActive ? 'animate-route-flow' : undefined
                    }
                    filter={
                      isSegmentCompleted || isSegmentLeadingToActive
                        ? 'url(#routeGlow)'
                        : undefined
                    }
                  />
                </g>
              );
            })}
          </svg>

          {/* Interactive Campaign Stage Beacons */}
          {stages.map((stage) => {
            const unlocked =
              isChapterPlayable &&
              isCampaignStageUnlocked(stage.id, effectiveCompletedIds);
            const completed =
              isChapterPlayable && effectiveCompletedIds.includes(stage.id);
            const isActiveUncompleted =
              isChapterPlayable && stage.id === activeStageId;
            const isSelected = stage.id === selectedStageId;
            const milestone = getMilestoneMeta(stage.milestoneTag);
            const stageRewardCardId = getCampaignUnlockCardForStage(
              side,
              chapterId,
              stage.id
            );

            const statusText = isActiveUncompleted
              ? 'Активен'
              : completed
              ? 'Пройден'
              : 'Закрыт';

            const renderMilestoneIcon = () => {
              switch (stage.milestoneTag) {
                case 'portal':
                  return <Sparkles className="w-2.5 h-2.5" />;
                case 'garrison':
                  return <Layers className="w-2.5 h-2.5" />;
                case 'vampire':
                  return <Skull className="w-2.5 h-2.5" />;
                case 'ghost':
                  return <Ghost className="w-2.5 h-2.5" />;
                case 'demon':
                  return <Flame className="w-2.5 h-2.5" />;
                case 'stealth':
                  return <EyeOff className="w-2.5 h-2.5" />;
                case 'escort':
                  return <ShieldAlert className="w-2.5 h-2.5" />;
                case 'base_defense':
                  return <Shield className="w-2.5 h-2.5" />;
                case 'blitz':
                  return <Zap className="w-2.5 h-2.5" />;
                case 'boss':
                  return <Crown className="w-2.5 h-2.5" />;
                default:
                  return null;
              }
            };

            return (
              <div
                key={`${chapterId}-${stage.id}`}
                style={{
                  left: `${stage.mapPosition.x}%`,
                  top: `${stage.mapPosition.y}%`,
                }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center ${
                  isSelected
                    ? 'z-30'
                    : isActiveUncompleted
                    ? 'z-25'
                    : 'z-20'
                }`}
              >
                <button
                  type="button"
                  disabled={!unlocked}
                  onClick={() => {
                    if (unlocked) {
                      sound.playUiClick();
                      setSelectedStageId(stage.id);
                    }
                  }}
                  onDoubleClick={() => {
                    if (unlocked) {
                      onStartStage(stage);
                    }
                  }}
                  title={
                    unlocked
                      ? `Этап ${stage.id}: ${stage.title}`
                      : !isChapterPlayable
                      ? 'Чтобы построить мир, необходимо искоренить всю тьму'
                      : `Этап ${stage.id}: ${stage.title} (сначала пройдите этап ${stage.id - 1})`
                  }
                  aria-label={`Этап ${stage.id}: ${stage.title} (${statusText})`}
                  aria-pressed={isSelected}
                  className={`group relative flex items-center justify-center w-9 h-9 sm:w-11 sm:h-11 xl:w-12 xl:h-12 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4ade80] rounded-full transition-transform duration-150 ${
                    unlocked
                      ? 'cursor-pointer hover:scale-110 active:scale-95'
                      : 'cursor-not-allowed opacity-75'
                  }`}
                >
                  {/* Active Uncompleted Pulsing Green Beacon */}
                  {isActiveUncompleted && (
                    <>
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#4ade80] bg-[#22c55e]/25 animate-stage-beacon-ring"
                      />
                      <span
                        aria-hidden="true"
                        style={{ animationDelay: '900ms' }}
                        className="pointer-events-none absolute inset-0 rounded-full border-2 border-[#86efac] bg-[#22c55e]/15 animate-stage-beacon-ring"
                      />
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -inset-1.5 rounded-full bg-[#22c55e]/35 blur-md animate-stage-beacon-pulse"
                      />
                    </>
                  )}

                  {/* Selected Targeting Halo */}
                  {isSelected && unlocked && !isActiveUncompleted && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#8ad1ea]/95 shadow-[0_0_16px_rgba(103,194,222,0.65)]"
                    />
                  )}

                  {isSelected && isActiveUncompleted && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute -inset-1.5 rounded-full border-2 border-[#bbf7d0] shadow-[0_0_22px_rgba(74,222,128,0.88)]"
                    />
                  )}

                  {/* Forged Octagonal Stage Medallion */}
                  <span
                    className={`relative z-10 w-8 h-8 sm:w-10 sm:h-10 xl:w-11 xl:h-11 btn-chamfer-sm p-[1.5px] block shadow-[0_6px_18px_rgba(0,0,0,0.9)] ${
                      isActiveUncompleted
                        ? 'bg-gradient-to-b from-[#bbf7d0] via-[#22c55e] to-[#14532d]'
                        : completed
                        ? 'bg-gradient-to-b from-[#a7e6f7] via-[#3f97b0] to-[#153945]'
                        : milestone
                        ? 'bg-gradient-to-b from-[#9c5a5a] via-[#4a2629] to-[#1a0e10]'
                        : 'bg-gradient-to-b from-[#525b66] via-[#2d333b] to-[#14171c]'
                    }`}
                  >
                    <span
                      className={`w-full h-full btn-chamfer-sm flex flex-col items-center justify-center relative overflow-hidden ${
                        isActiveUncompleted
                          ? 'bg-gradient-to-b from-[#166534] via-[#15803d] to-[#0a381d] text-[#f0fdf4]'
                          : completed
                          ? 'bg-gradient-to-b from-[#1c4757] via-[#13323e] to-[#0b1f27] text-[#e7f8fc]'
                          : 'bg-gradient-to-b from-[#232830] via-[#171b20] to-[#0f1216] text-[#838d99]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute inset-x-1 top-0 h-px bg-white/30"
                      />
                      {unlocked ? (
                        <span className="font-display text-sm sm:text-base xl:text-lg font-bold leading-none tabular-nums drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]">
                          {stage.id}
                        </span>
                      ) : (
                        <div className="flex flex-col items-center justify-center">
                          <Lock className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-[#8a94a0]" />
                          <span className="font-led text-[8px] sm:text-[9px] font-bold leading-none text-[#7b8591] mt-0.5 tabular-nums">
                            {stage.id}
                          </span>
                        </div>
                      )}
                    </span>
                  </span>

                  {/* Completed Check Corner Medallion */}
                  {completed && (
                    <span
                      aria-hidden="true"
                      className="absolute -top-0.5 -right-0.5 z-20 w-4 h-4 rounded-full bg-[#15803d] border border-[#86efac] text-[#f0fdf4] flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.85)]"
                    >
                      <Check className="w-2.5 h-2.5 stroke-[3]" />
                    </span>
                  )}

                  {/* Story Milestone Corner Emblem */}
                  {milestone && !completed && (
                    <span
                      aria-hidden="true"
                      className={`absolute -top-1 -left-1 z-20 w-4 h-4 rounded-full border flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.9)] ${milestone.badgeBg}`}
                    >
                      {renderMilestoneIcon()}
                    </span>
                  )}

                  {/* Stage Card Unlock Reward Indicator */}
                  {stageRewardCardId && !completed && (
                    <span
                      aria-hidden="true"
                      title="Награда: новая карта"
                      className="absolute -bottom-0.5 -right-0.5 z-20 w-4 h-4 rounded-full bg-[#0d3345] border border-[#72c8e6] text-[#9ee8ff] flex items-center justify-center shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
                    >
                      <Sparkles className="w-2.5 h-2.5" />
                    </span>
                  )}
                </button>

                {/* Country Tag on World Map OR Focused Label for Selected / Active Stage */}
                {isChapterPlayable && (isSelected || isActiveUncompleted) ? (
                  <div
                    className={`pointer-events-none mt-1 px-2 py-0.5 rounded-[3px] text-center whitespace-nowrap shadow-[0_4px_12px_rgba(0,0,0,0.92)] border ${
                      isActiveUncompleted
                        ? 'bg-[#091c11]/95 border-[#22c55e]/85'
                        : 'bg-[#0c1a21]/95 border-[#49879c]/85'
                    }`}
                  >
                    <div className="font-display text-[10px] sm:text-[11px] font-semibold uppercase tracking-[0.06em] text-[#f4eadc] leading-tight">
                      {stage.id}. {stage.countryName ?? stage.title}
                    </div>
                  </div>
                ) : isWorldChapter && stage.countryName ? (
                  <div className="pointer-events-none mt-0.5 px-1.5 py-[1px] rounded-[2px] bg-[#06090e]/80 border border-white/10 text-[9px] font-display uppercase tracking-[0.06em] text-[#aebac6] whitespace-nowrap">
                    {stage.countryName}
                  </div>
                ) : null}
              </div>
            );
          })}

          {/* World Map Global Lock Modal (Concise) */}
          {isWorldChapter && !isWorldUnlocked && (
            <div className="absolute inset-0 z-30 flex items-center justify-center p-4 bg-[#05070b]/60 backdrop-blur-[1.5px]">
              <div className="relative w-full max-w-sm steel-plate rounded-[6px] border-[#7a373a] p-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.95)] space-y-3.5">
                <CornerRivets tone="dark" inset="sm" />
                <div className="mx-auto w-11 h-11 btn-chamfer steel-recessed border-[#b35c55] flex items-center justify-center text-[#eb6a61]">
                  <Lock className="w-5 h-5" />
                </div>
                <div>
                  <div className="font-led text-[10px] uppercase tracking-[0.18em] text-[#d69186]">
                    Глава II · Закрыта
                  </div>
                  <h2 className="font-display text-lg font-bold uppercase tracking-[0.07em] text-[#f5ece0] mt-1">
                    {isDarkSide ? 'Пройдите «Поход Тьмы»' : 'Пройдите «Битву за Разлом»'}
                  </h2>
                </div>
                <div className="p-2.5 rounded-[4px] steel-recessed flex items-center justify-between gap-2 text-xs">
                  <span className="text-[#9eabb8] font-display uppercase tracking-[0.06em]">
                    Глава I
                  </span>
                  <LedCounter
                    value={`${citadelCompletedCount}/${citadelTotalStages}`}
                    size="xs"
                  />
                </div>
                <GameButton
                  variant={isDarkSide ? 'crimson' : 'primary'}
                  size="md"
                  fullWidth
                  withOrnaments
                  onClick={() => {
                    sound.playSelect();
                    onSelectChapter('citadel');
                  }}
                >
                  {isDarkSide ? (
                    <Skull className="w-4 h-4" />
                  ) : (
                    <Shield className="w-4 h-4" />
                  )}
                  <span>К Главе I</span>
                </GameButton>
              </div>
            </div>
          )}
        </div>

        {/* Right Docked Tactical Briefing Sidebar */}
        {selectedStage && (
          <aside className="relative z-30 w-full lg:w-[410px] xl:w-[435px] shrink-0 bg-[#0a1017] border-t lg:border-t-0 lg:border-l border-[#2e4052] max-h-[46dvh] lg:max-h-full flex flex-col overflow-hidden p-2 sm:p-3.5 landscape-sm:p-2 campaign-briefing-aside">
            <div className="relative steel-plate rounded-[6px] p-3 sm:p-4 landscape-sm:p-2.5 flex flex-col flex-1 min-h-0 overflow-hidden">
              <CornerRivets
                inset="sm"
                tone={
                  isSelectedActive
                    ? 'rift'
                    : selectedStage.milestoneTag === 'boss' ||
                      selectedStage.milestoneTag === 'demon' ||
                      selectedStage.milestoneTag === 'vampire'
                    ? 'dark'
                    : 'rift'
                }
              />

              {/* Stage Navigation & Header */}
              <div className="flex items-start justify-between gap-2 pb-2.5 border-b border-[#2e4052] shrink-0">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] font-led uppercase tracking-[0.09em]">
                    <span className="text-[#9cb2c7] tabular-nums">
                      Этап {selectedStage.id} / {stages.length}
                    </span>
                    <span aria-hidden="true" className="text-[#566a7d]">
                      ·
                    </span>
                    <span
                      className={
                        isSelectedActive
                          ? 'text-[#4ade80] font-bold'
                          : isSelectedCompleted
                          ? 'text-[#8ad1ea]'
                          : 'text-[#9cb2c7]'
                      }
                    >
                      {isSelectedActive
                        ? 'Активный'
                        : isSelectedCompleted
                        ? 'Пройден'
                        : 'Доступен'}
                    </span>
                    {selectedMilestone && (
                      <>
                        <span aria-hidden="true" className="text-[#566a7d]">
                          ·
                        </span>
                        <span className={selectedMilestone.textClass}>
                          {selectedMilestone.label}
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-[0.07em] text-[#f3f8fc] truncate mt-0.5">
                    {selectedStage.title}
                  </h2>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {unlockedStages.length > 1 && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={!canStepPrev}
                        onClick={() => {
                          if (canStepPrev) {
                            sound.playUiClick();
                            setSelectedStageId(
                              unlockedStages[currentUnlockedIndex - 1].id
                            );
                          }
                        }}
                        aria-label="Предыдущий этап"
                        className="w-7 h-7 rounded-[3px] steel-recessed flex items-center justify-center text-[#c5cfd9] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        disabled={!canStepNext}
                        onClick={() => {
                          if (canStepNext) {
                            sound.playUiClick();
                            setSelectedStageId(
                              unlockedStages[currentUnlockedIndex + 1].id
                            );
                          }
                        }}
                        aria-label="Следующий этап"
                        className="w-7 h-7 rounded-[3px] steel-recessed flex items-center justify-center text-[#c5cfd9] hover:text-white disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
                      >
                        <ChevronRight className="w-4 h-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Scrollable Briefing Body */}
              <div className="py-3 space-y-3 overflow-y-auto steel-scrollbar min-h-0 flex-1">
                {/* Faction Advisor Intel Message */}
                <div
                  className={`p-2.5 rounded-[4px] steel-recessed flex items-start gap-2.5 ${
                    isDarkSide ? 'border-[#612c32]' : 'border-[#33505e]'
                  }`}
                >
                  <div
                    className={`w-12 h-16 rounded-[3px] overflow-hidden border bg-[#0e151c] shrink-0 shadow-[0_4px_12px_rgba(0,0,0,0.8)] ${
                      isDarkSide ? 'border-[#8f3c42]' : 'border-[#4f8499]'
                    }`}
                  >
                    {!officerImgError ? (
                      <img
                        src={
                          isDarkSide
                            ? CAMPAIGN_WITCH_PORTRAIT
                            : CAMPAIGN_OFFICER_PORTRAIT
                        }
                        alt={
                          isDarkSide
                            ? 'Ведьма-разведчица Тёмной стороны'
                            : 'Офицер разведки Сопротивления'
                        }
                        referrerPolicy="no-referrer"
                        onError={() => setOfficerImgError(true)}
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center">
                        {isDarkSide ? (
                          <Sparkles className="w-5 h-5 text-[#eb6a61]" />
                        ) : (
                          <Radio className="w-5 h-5 text-[#7fd0ea]" />
                        )}
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`flex items-center gap-1.5 text-[11px] font-display uppercase tracking-[0.08em] ${
                        isDarkSide ? 'text-[#f2958d]' : 'text-[#84d2ea]'
                      }`}
                    >
                      {isDarkSide ? (
                        <Sparkles className="w-3 h-3 shrink-0" />
                      ) : (
                        <Radio className="w-3 h-3 shrink-0" />
                      )}
                      <span>
                        {isDarkSide ? 'Доклад Ведьмы' : 'Доклад разведки'}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#d5e3ef] leading-relaxed">
                      «{selectedStage.officerBriefing}»
                    </p>
                  </div>
                </div>

                {selectedStage.specialNote && (
                  <div className="p-2.5 rounded-[4px] steel-recessed flex items-start gap-2 text-xs text-[#c7d6e4] leading-snug">
                    <Info className="w-4 h-4 text-[#4ade80] shrink-0 mt-0.5" />
                    <span>{selectedStage.specialNote}</span>
                  </div>
                )}

                {selectedRewardCard && (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectCard(
                        selectedRewardCard,
                        `Награда за этап ${selectedStage.id}`
                      )
                    }
                    className="w-full p-2.5 rounded-[4px] bg-[#0c1d28] hover:bg-[#122b3b] border border-[#3a7a92] hover:border-[#72c8e6] flex items-center gap-2.5 text-left transition-colors cursor-pointer"
                  >
                    <img
                      src={selectedRewardCard.image}
                      alt={selectedRewardCard.name}
                      referrerPolicy="no-referrer"
                      className="w-9 h-11 rounded-[3px] object-cover object-top border border-[#62bcd9]/80 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-1 font-led text-[10px] uppercase tracking-[0.12em] text-[#7ed6f2]">
                        <Sparkles className="w-3 h-3 shrink-0" />
                        <span>
                          {isSelectedCompleted
                            ? 'Награда за этап получена'
                            : isSelectedRewardAlreadyOwned
                            ? 'Награда · +1 копия карты'
                            : 'Награда · Новая карта в колоду'}
                        </span>
                      </div>
                      <div className="font-display text-xs sm:text-sm font-bold text-[#eef7fc] truncate">
                        {selectedRewardCard.name}
                      </div>
                      <div className="text-[10px] font-led text-[#9cb6c7] tabular-nums">
                        Р:{selectedRewardCard.rank} · ⚡{selectedRewardCard.initiative}
                      </div>
                    </div>
                  </button>
                )}

                {/* Incoming Reinforcements Preview */}
                {reinforcementCards.length > 0 && (
                  <div className="p-2 rounded-[4px] steel-recessed border border-[#2f5d44] space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-display uppercase tracking-[0.07em] text-[#86efac] flex items-center gap-1.5">
                        <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                        <span>Подкрепление · Ход {selectedStage.reinforcementEvent?.triggerOnRound}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {reinforcementCards.map((card) => (
                        <button
                          key={`reinf-${card.id}`}
                          type="button"
                          onClick={() =>
                            onInspectCard(
                              card,
                              `Подкрепление (${selectedStage.reinforcementEvent?.triggerOnRound}-й ход)`
                            )
                          }
                          className="px-2 py-1 rounded-[3px] bg-[#0e2217] hover:bg-[#163625] border border-[#2f6346] text-[11px] text-[#dcfce7] transition-colors cursor-pointer"
                        >
                          {card.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {enemyReinforcementCards.length > 0 && (
                  <div className="p-2 rounded-[4px] steel-recessed border border-[#612c32] space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-display uppercase tracking-[0.07em] text-[#f2958d] flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Засада · Ход {selectedStage.enemyReinforcementEvent?.triggerOnRound}</span>
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {enemyReinforcementCards.map((card) => (
                        <button
                          key={`ereinf-${card.id}`}
                          type="button"
                          onClick={() =>
                            onInspectCard(
                              card,
                              `Десант врага (${selectedStage.enemyReinforcementEvent?.triggerOnRound}-й ход)`
                            )
                          }
                          className="px-2 py-1 rounded-[3px] bg-[#241114] hover:bg-[#36181c] border border-[#6e3239] text-[11px] text-[#fadbd8] transition-colors cursor-pointer"
                        >
                          {card.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Pre-deployed Battlefield Allies Preview */}
                {predeployedCards.length > 0 && (
                  <div className="p-2 rounded-[4px] steel-recessed border border-[#8c6424] space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-display uppercase tracking-[0.07em] text-[#fcd37d] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 shrink-0" />
                        <span>Авангард</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {predeployedCards.map((card) => (
                        <button
                          key={`pre-${card.id}`}
                          type="button"
                          onClick={() =>
                            onInspectCard(card, 'Авангард на передовой')
                          }
                          className="group flex items-center gap-2 p-1.5 rounded-[4px] bg-[#241a0c]/95 hover:bg-[#332410] border border-[#b58333]/80 hover:border-[#fcd37d] text-left transition-colors cursor-pointer min-w-0"
                        >
                          <span className="w-8 h-8 rounded-[3px] overflow-hidden border border-[#d49b3d]/85 bg-[#090d12] shrink-0">
                            <img
                              src={card.image}
                              alt={card.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-[50%_38%] scale-[1.55] pointer-events-none"
                            />
                          </span>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block text-xs font-medium text-[#fff3d6] group-hover:text-white truncate">
                              {card.name}
                            </span>
                            <span className="block font-led text-[10px] text-[#f5cb73] tabular-nums mt-0.5 truncate">
                              Р:{card.rank} · ⚡{card.initiative}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Squad Comparison Rosters with Cropped Unit Portraits */}
                <div className="space-y-3">
                  {/* Player Squad */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs px-0.5">
                      <span
                        className={`font-display uppercase tracking-[0.07em] flex items-center gap-1.5 ${
                          isDarkSide ? 'text-[#f2958d]' : 'text-[#84d2ea]'
                        }`}
                      >
                        {isDarkSide ? (
                          <Skull className="w-3.5 h-3.5" />
                        ) : (
                          <Shield className="w-3.5 h-3.5" />
                        )}
                        <span>Ваш отряд</span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {playerCards.map((card) => {
                        const isMandatory =
                          selectedStage.mandatoryPlayerCardId === card.id;
                        return (
                          <button
                            key={card.id}
                            type="button"
                            onClick={() =>
                              onInspectCard(
                                card,
                                isDarkSide
                                  ? 'Ваш отряд (Тёмная сторона)'
                                  : 'Ваш отряд (Сопротивление)'
                              )
                            }
                            className={`group flex items-center gap-2 p-1.5 rounded-[4px] border text-left transition-colors cursor-pointer min-w-0 ${
                              isMandatory
                                ? 'bg-[#211b0e]/95 hover:bg-[#2d2412] border-[#d99b38]/85 hover:border-[#f6c46e]'
                                : isDarkSide
                                ? 'bg-[#211215]/90 hover:bg-[#321a1e] border-[#5a2c32]/80 hover:border-[#cf5a4e]'
                                : 'bg-[#101c24]/90 hover:bg-[#182c38] border-[#2d4c5c]/80 hover:border-[#62bcd9]'
                            }`}
                          >
                            <span
                              className={`w-8 h-8 rounded-[3px] overflow-hidden border bg-[#090d12] shrink-0 ${
                                isMandatory
                                  ? 'border-[#d99b38]/90'
                                  : isDarkSide
                                  ? 'border-[#73373d]/80'
                                  : 'border-[#3d6478]/80'
                              }`}
                            >
                              <img
                                src={card.image}
                                alt={card.name}
                                referrerPolicy="no-referrer"
                                className="w-full h-full object-cover object-[50%_38%] scale-[1.55] pointer-events-none"
                              />
                            </span>
                            <span className="min-w-0 flex-1 leading-tight">
                              <span className="block text-xs font-medium text-[#e4f3f8] group-hover:text-white truncate">
                                {card.name}
                              </span>
                              <span
                                className={`block font-led text-[10px] tabular-nums mt-0.5 truncate ${
                                  isMandatory
                                    ? 'text-[#f6c46e]'
                                    : isDarkSide
                                    ? 'text-[#c79994]'
                                    : 'text-[#8fb4c4]'
                                }`}
                              >
                                Р:{card.rank} · ⚡{card.initiative}
                                {isMandatory ? ' · Охрана' : ''}
                              </span>
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Enemy Squad */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs px-0.5">
                      <span
                        className={`font-display uppercase tracking-[0.07em] flex items-center gap-1.5 min-w-0 ${
                          isDarkSide ? 'text-[#84d2ea]' : 'text-[#ea7565]'
                        }`}
                      >
                        {isDarkSide ? (
                          <Shield className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <Skull className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span className="truncate">
                          Противник ({selectedStage.enemyName})
                        </span>
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-1.5">
                      {enemyCards.map((card) => (
                        <button
                          key={card.id}
                          type="button"
                          onClick={() =>
                            onInspectCard(
                              card,
                              `Противник (${selectedStage.enemyName})`
                            )
                          }
                          className={`group flex items-center gap-2 p-1.5 rounded-[4px] border text-left transition-colors cursor-pointer min-w-0 ${
                            isDarkSide
                              ? 'bg-[#101c24]/90 hover:bg-[#182c38] border-[#2d4c5c]/80 hover:border-[#62bcd9]'
                              : 'bg-[#211215]/90 hover:bg-[#321a1e] border-[#5a2c32]/80 hover:border-[#cf5a4e]'
                          }`}
                        >
                          <span
                            className={`w-8 h-8 rounded-[3px] overflow-hidden border bg-[#0d0809] shrink-0 ${
                              isDarkSide
                                ? 'border-[#3d6478]/80'
                                : 'border-[#73373d]/80'
                            }`}
                          >
                            <img
                              src={card.image}
                              alt={card.name}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover object-[50%_38%] scale-[1.55] pointer-events-none"
                            />
                          </span>
                          <span className="min-w-0 flex-1 leading-tight">
                            <span className="block text-xs font-medium text-[#f5e1de] group-hover:text-white truncate">
                              {card.name}
                            </span>
                            <span
                              className={`block font-led text-[10px] tabular-nums mt-0.5 ${
                                isDarkSide ? 'text-[#8fb4c4]' : 'text-[#c79994]'
                              }`}
                            >
                              Р:{card.rank} · ⚡{card.initiative}
                            </span>
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <RiftDivider className="w-full my-2 shrink-0" />

              {/* Launch Action */}
              <div className="pt-1 shrink-0">
                {!isChapterPlayable ? (
                  <GameButton variant="secondary" size="lg" fullWidth disabled>
                    <Lock className="w-4 h-4" />
                    <span>
                      {isDarkSide
                        ? 'Закрыто · Пройдите Главу I'
                        : 'Закрыто · Искорените тьму в Главе I'}
                    </span>
                  </GameButton>
                ) : (
                  <GameButton
                    variant={isSelectedCompleted ? 'primary' : 'emerald'}
                    size="lg"
                    fullWidth
                    withOrnaments
                    onClick={() => {
                      onStartStage(selectedStage);
                    }}
                  >
                    {isSelectedCompleted ? (
                      <>
                        <RotateCcw className="w-4 h-4" />
                        <span>Переиграть этап {selectedStage.id}</span>
                      </>
                    ) : (
                      <>
                        <Swords className="w-4 h-4" />
                        <span>Начать этап {selectedStage.id}</span>
                      </>
                    )}
                  </GameButton>
                )}
              </div>
            </div>
          </aside>
        )}
      </div>

      {/* Global Reset Campaign Confirmation Modal */}
      {isResetConfirmOpen && (
        <div
          onClick={() => setIsResetConfirmOpen(false)}
          className="fixed inset-0 z-50 bg-[#04070c]/88 backdrop-blur-md flex items-center justify-center p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm steel-plate rounded-[6px] border-[#82363b] p-5 text-center shadow-[0_24px_64px_rgba(0,0,0,0.95)] space-y-4"
          >
            <CornerRivets tone="dark" inset="sm" />
            <div className="mx-auto w-11 h-11 btn-chamfer steel-recessed border-[#c9423f] flex items-center justify-center text-[#eb6a61]">
              <RotateCcw className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold uppercase tracking-[0.07em] text-[#f3f8fc]">
                Сбросить кампанию?
              </h2>
              <div className="mt-1 font-led text-xs text-[#9cb2c7] tabular-nums">
                Этапы: {citadelCompletedCount + worldCompletedCount} / {citadelTotalStages + worldTotalStages}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <GameButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => {
                  sound.playUiClick();
                  setIsResetConfirmOpen(false);
                }}
              >
                Отмена
              </GameButton>
              <GameButton
                variant="crimson"
                size="md"
                fullWidth
                withOrnaments
                onClick={() => {
                  sound.playSelect();
                  setIsResetConfirmOpen(false);
                  onResetAllCampaigns();
                }}
              >
                Сбросить
              </GameButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { BattleFormat, CardSide, GameMode } from '../types/game';
import { GameButton } from './GameButton';
import { SettingsButton } from './SettingsModal';
import { MenuBackground } from './MenuBackground';
import { CornerRivets } from './TacticalChrome';
import { ProfileFrameAvatar } from './ProfileFrameAvatar';
import { UserProfile, getProfileXpPercent } from '../utils/profile';
import {
  formatChestCountdown,
  getClaimableRewardsCount,
  getTotalUpgradeableCardsCount,
  getUnlockedCardIdsForSide,
  getUpgradeableCountForSide,
  isFactionDeckPlayable,
  useEconomy,
} from '../utils/economy';
import { CreditHoloIcon, AmethystIcon } from './CurrencyIcons';
import { AudioControlsButton } from './AudioControlsButton';
import { FullscreenButton } from './FullscreenButton';
import { ShopTabId } from './SupplyShopModal';
import { PETS_CATALOG, PetDefinition, getPetById } from '../data/cosmetics';
import { PetAvatar, PetHoloPodium, PetVisualState } from './PetAvatar';
import { sound } from '../utils/sound';
import dailyChestCutoutImg from '../assets/images/daily_chest_cutout.png';
import campaignIntroImg from '../assets/images/campaign_intro_demon_1795176357695.jpg';
import menuModeBattleImg from '../assets/images/menu_mode_battle_1796506331513.jpg';
import menuModeMayhemImg from '../assets/images/menu_mode_mayhem_1796506332919.jpg';
import trainingMentorImg from '../assets/images/mentor_church_warrior_1796413428927.jpg';
import {
  Award,
  Skull,
  Swords,
  Users,
  Bot,
  BookOpen,
  Play,
  Shield,
  SlidersHorizontal,
  Cpu,
  Shuffle,
  ArrowRight,
  Lock,
  Home,
  Layers,
  Package,
  CreditCard,
  Globe,
} from 'lucide-react';

interface MainMenuProps {
  profile: UserProfile;
  hasSavedGame: boolean;
  savedGameLabel?: string;
  campaignCompletedCount: number;
  campaignTotalStages: number;
  onOpenProfile: () => void;
  onOpenShop: () => void;
  onOpenShopTab?: (tab: ShopTabId) => void;
  onOpenDailyRewards: () => void;
  onOpenRewardsHub?: () => void;
  onOpenPets: () => void;
  onOpenShopPet?: (petId: string) => void;
  onOpenCampaign: () => void;
  onOpenTraining: () => void;
  onOpenEncyclopedia: () => void;
  onOpenDeckBuilder: (initialSide?: CardSide) => void;
  onNewGame: (
    mode: GameMode,
    playerSide: CardSide,
    enemySide: CardSide | 'random',
    battleFormat: BattleFormat
  ) => void;
  onOpenOnlineLobby: (battleFormat: BattleFormat, playerSide: CardSide) => void;
  onResumeGame: () => void;
  onOpenRules: () => void;
  onOpenSettings: () => void;
}

type CenterModeId = 'campaign' | 'battle' | 'mayhem' | 'training';

interface CenterModeItem {
  id: CenterModeId;
  title: string;
  subtitle: string;
  image: string;
  imagePos?: string;
  ctaLabel: string;
}

function getPetDisplayTitle(pet: PetDefinition): string {
  if (pet.id === 'res_scout_drone') return 'ДРОН «СТРИЖ»';
  return pet.name;
}

function getPetRoleLabel(pet: PetDefinition): string {
  switch (pet.id) {
    case 'res_scout_drone':
      return 'Радист';
    case 'res_attack_heli':
      return 'Штурмовик';
    case 'dark_imp_familiar':
      return 'Фамильяр';
    case 'dark_fire_ifrit':
      return 'Пиромант';
    case 'cyber_scarab_bot':
      return 'Сканер';
    case 'cyber_strike_drone':
      return 'Перехватчик';
    default:
      return 'Компаньон';
  }
}

export const MainMenu: React.FC<MainMenuProps> = ({
  profile,
  hasSavedGame,
  savedGameLabel,
  campaignCompletedCount,
  campaignTotalStages,
  onOpenProfile,
  onOpenShop,
  onOpenShopTab,
  onOpenDailyRewards,
  onOpenRewardsHub,
  onOpenPets,
  onOpenShopPet,
  onOpenCampaign,
  onOpenTraining,
  onOpenEncyclopedia,
  onOpenDeckBuilder,
  onNewGame,
  onOpenOnlineLobby,
  onResumeGame,
  onOpenSettings,
}) => {
  const economy = useEconomy();
  // Default active card: "БИТВА" (index 1), flanked by "КАМПАНИЯ" (left) and "КУЧА-МАЛА" (right)
  const [activeIndex, setActiveIndex] = useState<number>(1);
  const [showBattleSetup, setShowBattleSetup] = useState(false);
  const [opponentMode, setOpponentMode] = useState<GameMode>('bot');
  const [selectedFormat, setSelectedFormat] =
    useState<BattleFormat>('custom_15');
  const [selectedSide, setSelectedSide] = useState<CardSide>('resistance');
  const [enemySide, setEnemySide] = useState<CardSide | 'random'>('dark_side');
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  const [petVisualState, setPetVisualState] = useState<PetVisualState>('idle');

  const touchStartXRef = useRef<number | null>(null);
  const petAnimTimerRef = useRef<number | null>(null);

  const equippedPet = getPetById(economy.equippedPetId);
  const showcasePet = equippedPet ?? PETS_CATALOG[0];
  const chestRemainingMs = Math.max(0, economy.chestNextAvailableAt - nowMs);
  const isChestReady = chestRemainingMs === 0;
  const chestCountdownLabel = isChestReady
    ? 'Готов'
    : formatChestCountdown(chestRemainingMs);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    return () => {
      if (petAnimTimerRef.current) window.clearTimeout(petAnimTimerRef.current);
    };
  }, []);

  const handlePetShowcaseTap = () => {
    if (!equippedPet) {
      sound.playUiClick();
      if (onOpenShopPet) {
        onOpenShopPet(showcasePet.id);
      } else {
        onOpenPets();
      }
      return;
    }

    if (equippedPet.battleEffectKind === 'dark_fireball') {
      sound.playPetFireball();
    } else if (equippedPet.battleEffectKind === 'cyber_flyby') {
      sound.playPetDroneFlyby();
    } else if (equippedPet.battleEffectKind === 'heli_salvo') {
      sound.playPetHeliSalvo();
    } else {
      sound.playPetInteract(equippedPet.side);
    }

    setPetVisualState(equippedPet.rarity === 'rare' ? 'attack' : 'happy');
    if (petAnimTimerRef.current) window.clearTimeout(petAnimTimerRef.current);
    petAnimTimerRef.current = window.setTimeout(() => {
      setPetVisualState('idle');
    }, 1200);
  };

  const xpPct = getProfileXpPercent(profile);
  const campaignPct =
    campaignTotalStages > 0
      ? Math.round((campaignCompletedCount / campaignTotalStages) * 100)
      : 0;
  const isCustomFormat = selectedFormat === 'custom_15';

  const totalUpgradeableCount = getTotalUpgradeableCardsCount(economy);
  const selectedSideUpgradeCount = getUpgradeableCountForSide(
    economy,
    selectedSide
  );
  const claimableRewardsCount = getClaimableRewardsCount(
    economy,
    campaignCompletedCount
  );

  const modeItems: CenterModeItem[] = [
    {
      id: 'campaign',
      title: 'КАМПАНИЯ',
      subtitle: `${campaignCompletedCount} / ${campaignTotalStages}`,
      image: campaignIntroImg,
      imagePos: 'object-center',
      ctaLabel: 'ОТКРЫТЬ',
    },
    {
      id: 'battle',
      title: 'БИТВА',
      subtitle: 'РЕЙТИНГОВЫЙ БОЙ',
      image: menuModeBattleImg,
      imagePos: 'object-center',
      ctaLabel: 'НАЧАТЬ БИТВУ',
    },
    {
      id: 'mayhem',
      title: 'КУЧА-МАЛА',
      subtitle: 'Карты все на все',
      image: menuModeMayhemImg,
      imagePos: 'object-center',
      ctaLabel: 'НАЧАТЬ БОЙ',
    },
    {
      id: 'training',
      title: 'ТРЕНИРОВКА',
      subtitle: 'Учебная база',
      image: trainingMentorImg,
      imagePos: 'object-top',
      ctaLabel: 'ОБУЧЕНИЕ',
    },
  ];

  const openSetupForFormat = useCallback((format: BattleFormat) => {
    sound.playUiClick();
    setSelectedFormat(format);
    setShowBattleSetup(true);
  }, []);

  const launchModeById = useCallback(
    (id: CenterModeId) => {
      if (id === 'campaign') {
        onOpenCampaign();
      } else if (id === 'battle') {
        openSetupForFormat('custom_15');
      } else if (id === 'mayhem') {
        openSetupForFormat('all_cards');
      } else {
        onOpenTraining();
      }
    },
    [onOpenCampaign, openSetupForFormat, onOpenTraining]
  );

  const shiftCarousel = useCallback(
    (delta: number) => {
      setActiveIndex((prev) => {
        const next = Math.max(0, Math.min(modeItems.length - 1, prev + delta));
        if (next !== prev) {
          sound.playUiClick();
        }
        return next;
      });
    },
    [modeItems.length]
  );

  useEffect(() => {
    if (showBattleSetup) return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')
      ) {
        return;
      }
      if (e.key === 'ArrowLeft') {
        shiftCarousel(-1);
      } else if (e.key === 'ArrowRight') {
        shiftCarousel(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showBattleSetup, shiftCarousel]);

  const petDisplayTitle = getPetDisplayTitle(showcasePet);
  const petRole = getPetRoleLabel(showcasePet);

  return (
    <div className="relative h-dvh w-full overflow-hidden flex flex-col bg-[#080c12] text-[#e6eef5]">
      <MenuBackground tone="bright" />

      {/* 1. COMPACT TOP HUD BAR (Responsive: wraps neatly on narrow mobile, single row on sm+/landscape) */}
      <header className="relative z-30 shrink-0 w-full steel-bar border-x-0 border-t-0 border-b-[#364b60] px-2 sm:px-5 py-1.5 sm:py-2 landscape-sm:py-1 flex flex-wrap sm:flex-nowrap landscape-sm:flex-nowrap items-center justify-between gap-x-2 gap-y-1.5 sm:gap-3">
        {/* Left: Avatar + LVL badge + Nickname + Thin XP Progress Bar */}
        <button
          type="button"
          onClick={() => {
            sound.playUiClick();
            onOpenProfile();
          }}
          title="Открыть профиль командира"
          className="group flex items-center gap-1.5 sm:gap-2.5 pr-1 sm:pr-2 py-0.5 rounded-[4px] hover:bg-[#1a2836]/70 transition-colors cursor-pointer text-left min-w-0 flex-1 max-w-[180px] min-[400px]:max-w-[215px] sm:max-w-[260px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#79cce8]"
        >
          <div className="shrink-0 scale-90 sm:scale-100 origin-left">
            <ProfileFrameAvatar
              avatarId={profile.avatarId}
              frameId={profile.frameId}
              size="sm"
            />
          </div>
          <div className="min-w-0 flex-1 flex flex-col justify-center">
            <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
              <span className="shrink-0 whitespace-nowrap px-1.5 py-[2px] rounded-[2px] bg-[#10384a] border border-[#3c95b8] font-led text-[9px] sm:text-[11px] font-bold leading-none text-[#8ce4ff] shadow-[0_0_8px_rgba(60,149,184,0.3)]">
                LVL {profile.level}
              </span>
              <span className="font-display text-[11px] min-[390px]:text-xs sm:text-base font-bold uppercase tracking-[0.04em] text-[#f2f7fb] group-hover:text-[#9ee4fc] transition-colors truncate leading-none">
                {profile.nickname}
              </span>
            </div>
            <div className="w-full max-w-[110px] sm:max-w-[165px] h-1.5 mt-1.5 rounded-[2px] bg-[#080d13] border border-[#2b3f52] overflow-hidden">
              <div
                style={{ width: `${Math.max(4, xpPct)}%` }}
                className="h-full bg-gradient-to-r from-[#b5662d] via-[#dc8b46] to-[#f4c078] transition-all duration-300"
              />
            </div>
          </div>
        </button>

        {/* Currencies: Credits + Amethysts (Frameless) */}
        <div className="flex items-center gap-2 min-[390px]:gap-2.5 sm:gap-3.5 shrink-0 sm:ml-auto">
          {/* Credits Counter + '+' */}
          <div className="h-8 sm:h-9 rounded-[4px] hover:bg-white/5 transition-colors flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                onOpenShop();
              }}
              title="Кредиты снабжения · Открыть арсенал"
              className="flex items-center gap-1 sm:gap-1.5 px-1 sm:px-1.5 text-[#eef6fc] cursor-pointer whitespace-nowrap"
            >
              <CreditHoloIcon className="w-4 h-3 sm:w-4 sm:h-3 shrink-0" />
              <span className="font-led text-[10px] min-[390px]:text-[11px] sm:text-xs font-bold tabular-nums">
                {economy.credits.toLocaleString('ru-RU')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                onOpenShop();
              }}
              aria-label="Пополнить или потратить кредиты"
              className="px-1 sm:px-1.5 text-[#9edff5] hover:text-white text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer"
            >
              +
            </button>
          </div>

          {/* Amethysts Counter + '+' */}
          <div className="h-8 sm:h-9 rounded-[4px] hover:bg-white/5 transition-colors flex items-center shrink-0">
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                if (onOpenShopTab) {
                  onOpenShopTab('amethyst');
                } else {
                  onOpenShop();
                }
              }}
              title="Аметисты · Пополнить"
              className="flex items-center gap-1 sm:gap-1.5 px-1 sm:px-1.5 text-[#f3e8ff] cursor-pointer whitespace-nowrap"
            >
              <AmethystIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
              <span className="font-led text-[10px] min-[390px]:text-[11px] sm:text-xs font-bold tabular-nums">
                {economy.amethysts.toLocaleString('ru-RU')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                sound.playUiClick();
                if (onOpenShopTab) {
                  onOpenShopTab('amethyst');
                } else {
                  onOpenShop();
                }
              }}
              aria-label="Пополнить аметисты"
              className="px-1 sm:px-1.5 text-[#d8b4fe] hover:text-white text-xs sm:text-sm font-bold flex items-center justify-center cursor-pointer"
            >
              +
            </button>
          </div>
        </div>

        {/* Top Tactical Shortcuts: Supply Chest (Frameless) + Audio + Fullscreen + Settings */}
        <div className="w-full sm:w-auto landscape-sm:w-auto flex items-center justify-between sm:justify-end gap-1.5 sm:gap-2.5 shrink-0 pt-1 sm:pt-0 landscape-sm:pt-0 border-t border-[#223242]/80 sm:border-t-0 landscape-sm:border-t-0">
          {/* Frameless Supply Chest Shortcut with Live Timer */}
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onOpenDailyRewards();
            }}
            title={
              isChestReady
                ? 'Сундук снабжения готов к открытию'
                : `Сундук снабжения · Через ${chestCountdownLabel}`
            }
            className={`group relative h-8 sm:h-9 px-1.5 sm:px-2 rounded-[4px] flex items-center gap-1.5 sm:gap-2 transition-colors cursor-pointer shrink-0 hover:bg-white/5 ${
              isChestReady ? 'text-[#ecfdf5]' : 'text-[#dce9f5]'
            }`}
          >
            <span className="relative shrink-0">
              <img
                src={dailyChestCutoutImg}
                alt="Сундук"
                draggable={false}
                className="w-6 h-6 sm:w-7 sm:h-7 object-contain drop-shadow-[0_2px_6px_rgba(0,0,0,0.9)]"
              />
              {isChestReady && (
                <span
                  aria-hidden="true"
                  className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#34d399] ring-2 ring-[#0d2219] animate-pulse"
                />
              )}
            </span>
            <span className="flex flex-col items-start leading-none text-left">
              <span className="font-display text-[9.5px] sm:text-[10px] font-bold uppercase tracking-[0.06em] whitespace-nowrap">
                Сундук
              </span>
              <span
                className={`font-led text-[9px] sm:text-[10px] font-bold tabular-nums whitespace-nowrap ${
                  isChestReady ? 'text-[#6ee7b7]' : 'text-[#9bb8d3]'
                }`}
              >
                {chestCountdownLabel}
              </span>
            </span>
          </button>

          {/* Right Companion Controls: Audio + Fullscreen + Settings */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <AudioControlsButton className="shrink-0 [&_button]:!h-8 sm:[&_button]:!h-9 [&_button]:!px-2" />

            <FullscreenButton className="!h-8 sm:!h-9 !px-2 shrink-0" />

            <SettingsButton
              onClick={onOpenSettings}
              className="!h-8 sm:!h-9 !px-2 sm:!px-2.5 shrink-0"
            />
          </div>
        </div>
      </header>

      {/* 2. CENTRAL WORKSPACE (Zero-Scroll: Holoprojection + Swipeable Mode Cards OR Pre-Match Lobby) */}
      <main
        className={`relative z-10 flex-1 min-h-0 w-full flex flex-col justify-center overflow-hidden px-2 sm:px-6 ${
          showBattleSetup
            ? 'py-1.5 sm:py-3 landscape-sm:py-1'
            : 'py-1 sm:py-2 landscape-sm:py-0.5'
        }`}
      >
        {!showBattleSetup ? (
          <div className="relative w-full max-w-[1360px] mx-auto flex flex-col items-center justify-center gap-1.5 sm:gap-2 landscape-sm:gap-0.5">
            {/* Optional Resume Saved Game Prompt (Compact, non-intrusive) */}
            {hasSavedGame && (
              <div className="shrink-0">
                <GameButton
                  variant="emerald"
                  size="xs"
                  withOrnaments
                  onClick={onResumeGame}
                >
                  <Play className="w-3 h-3 fill-current" />
                  <span>
                    Продолжить бой{savedGameLabel ? ` · ${savedGameLabel}` : ''}
                  </span>
                </GameButton>
              </div>
            )}

            <div className="w-full grid grid-cols-1 md:grid-cols-[190px_minmax(0,1fr)] lg:grid-cols-[230px_minmax(0,1fr)] landscape-sm:grid-cols-[150px_minmax(0,1fr)] items-center gap-2 md:gap-4 lg:gap-6 landscape-sm:gap-3">
              {/* LEFT: HOLOPROJECTION BLOCK */}
              <aside className="w-full flex flex-col items-center">
                {/* Mobile Portrait Compact Strip (< md & portrait) */}
                <div className="md:hidden landscape-sm:hidden w-full max-w-[440px] flex items-center justify-between gap-2.5 px-3 py-1.5 rounded-[6px] bg-[#0a121b]/82 backdrop-blur-sm border border-[#2f4961]/85 shadow-[0_6px_18px_rgba(0,0,0,0.55)]">
                  <button
                    type="button"
                    onClick={handlePetShowcaseTap}
                    className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer active:scale-[0.98]"
                  >
                    <div className="relative flex items-center justify-center shrink-0">
                      <div
                        aria-hidden="true"
                        className="absolute -bottom-0.5 w-9 h-2 rounded-full bg-[#38bdf8]/45 blur-[3px]"
                      />
                      <PetAvatar
                        petId={showcasePet.id}
                        size="xs"
                        isHologram={!equippedPet}
                        visualState={petVisualState}
                      />
                    </div>
                    <div className="min-w-0">
                      <div className="font-led text-[9px] uppercase tracking-[0.14em] text-[#7fd0ea] leading-none">
                        ГОЛОПРОЕКЦИЯ
                      </div>
                      <div className="font-display text-xs font-bold uppercase tracking-[0.04em] text-[#eef6fc] truncate mt-0.5">
                        {petDisplayTitle}
                      </div>
                      <div className="text-[10px] text-[#9eb4c7] leading-none mt-0.5">
                        {petRole}
                      </div>
                    </div>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      onOpenPets();
                    }}
                    className="min-h-[40px] px-3 rounded-[4px] bg-gradient-to-b from-[#1e2c3a] to-[#111922] border border-[#44627d] hover:border-[#78d2ef] text-[#e8f4fc] font-display text-xs font-semibold uppercase tracking-[0.06em] flex items-center gap-1.5 shrink-0 cursor-pointer active:scale-[0.97]"
                  >
                    <CreditCard className="w-3.5 h-3.5 text-[#7fd0ea]" />
                    <span>СМЕНИТЬ</span>
                  </button>
                </div>

                {/* Desktop / Tablet / Landscape Open 3D Holoprojection Podium */}
                <div className="hidden md:flex landscape-sm:flex flex-col items-center justify-center w-full relative">
                  <div className="font-display text-[11px] landscape-sm:text-[9px] uppercase tracking-[0.18em] text-[#8ad4ec] drop-shadow-[0_2px_6px_rgba(0,0,0,0.95)] mb-0.5">
                    ГОЛОПРОЕКЦИЯ
                  </div>

                  <button
                    type="button"
                    onClick={handlePetShowcaseTap}
                    title="Нажмите для отклика"
                    className="group relative flex flex-col items-center justify-center cursor-pointer focus-visible:outline-none transition-transform duration-200 hover:scale-[1.03] active:scale-[0.98]"
                  >
                    <PetHoloPodium
                      petId={showcasePet.id}
                      size="menu"
                      isHologram={!equippedPet}
                      visualState={petVisualState}
                      compact
                    />
                  </button>

                  <div className="w-full flex flex-col items-center text-center gap-0.5 -mt-1 z-10">
                    <div className="font-display text-sm lg:text-base landscape-sm:text-xs font-bold uppercase tracking-[0.05em] text-[#f2f7fb] leading-tight drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] truncate max-w-[184px] lg:max-w-[220px]">
                      {petDisplayTitle}
                    </div>
                    <div className="text-[11px] landscape-sm:text-[10px] text-[#9eb4c7] leading-tight mb-1.5">
                      {petRole}
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        sound.playUiClick();
                        onOpenPets();
                      }}
                      className="min-h-[38px] landscape-sm:min-h-[30px] px-4 landscape-sm:px-3 rounded-[4px] bg-gradient-to-b from-[#1f2d3b] to-[#111922] border border-[#44627d] hover:border-[#80d6f2] text-[#ecf5fc] font-display text-xs landscape-sm:text-[10px] font-semibold uppercase tracking-[0.08em] flex items-center gap-1.5 cursor-pointer transition-all hover:-translate-y-[1px] active:scale-[0.98] shadow-[0_6px_16px_rgba(0,0,0,0.6)]"
                    >
                      <CreditCard className="w-3.5 h-3.5 text-[#7fd0ea]" />
                      <span>СМЕНИТЬ</span>
                    </button>
                  </div>
                </div>
              </aside>

              {/* CENTER: SWIPEABLE MODE CAROUSEL + 4 COMPACT MODE BUTTONS */}
              <div className="w-full min-w-0 flex flex-col items-center">
                <div
                  onTouchStart={(e) => {
                    touchStartXRef.current = e.touches[0]?.clientX ?? null;
                  }}
                  onTouchEnd={(e) => {
                    if (touchStartXRef.current === null) return;
                    const endX =
                      e.changedTouches[0]?.clientX ?? touchStartXRef.current;
                    const diff = endX - touchStartXRef.current;
                    touchStartXRef.current = null;
                    if (Math.abs(diff) > 36) {
                      shiftCarousel(diff < 0 ? 1 : -1);
                    }
                  }}
                  className="relative w-full flex items-center justify-center py-0.5 sm:py-1 landscape-sm:py-0 touch-pan-y select-none"
                >
                  {/* Desktop / Tablet / Landscape 3-Card Carousel (NO side arrow buttons) */}
                  <div className="hidden md:flex landscape-sm:flex items-center justify-center w-full overflow-hidden py-1 landscape-sm:py-0.5">
                    <div className="relative flex items-center justify-center gap-3 lg:gap-5 landscape-sm:gap-2.5 w-full">
                      {modeItems.map((item, idx) => {
                        const offset = idx - activeIndex;
                        if (Math.abs(offset) > 1) return null;

                        const isCenter = offset === 0;
                        const sizeClass = isCenter
                          ? 'w-[clamp(210px,34dvh,296px)] h-[clamp(234px,43dvh,348px)] landscape-sm:w-[198px] landscape-sm:h-[clamp(138px,43dvh,182px)] z-20 opacity-100 scale-100'
                          : 'w-[clamp(150px,24dvh,212px)] h-[clamp(180px,33dvh,264px)] landscape-sm:w-[144px] landscape-sm:h-[clamp(112px,35dvh,148px)] z-10 opacity-85 hover:opacity-100 scale-[0.95]';

                        return (
                          <div
                            key={item.id}
                            onClick={() => {
                              if (!isCenter) {
                                sound.playUiClick();
                                setActiveIndex(idx);
                              } else {
                                launchModeById(item.id);
                              }
                            }}
                            role="button"
                            tabIndex={0}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' || e.key === ' ') {
                                e.preventDefault();
                                if (!isCenter) {
                                  sound.playUiClick();
                                  setActiveIndex(idx);
                                } else {
                                  launchModeById(item.id);
                                }
                              }
                            }}
                            className={`group relative shrink-0 cursor-pointer transition-all duration-300 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8be0fc] ${sizeClass} hover:-translate-y-1`}
                          >
                            <div
                              className={`card-bevel-chamfer w-full h-full p-[2px] transition-all ${
                                isCenter
                                  ? 'bg-gradient-to-b from-[#d3f3fc] via-[#6fb8d6] to-[#233f52] shadow-[0_0_32px_rgba(111,184,214,0.36)]'
                                  : 'bg-gradient-to-b from-[#69869c] via-[#34495b] to-[#131d27] group-hover:from-[#96c5de]'
                              }`}
                            >
                              <div className="card-bevel-chamfer relative w-full h-full overflow-hidden bg-[#080e15] flex flex-col justify-end">
                                <img
                                  src={item.image}
                                  alt={item.title}
                                  referrerPolicy="no-referrer"
                                  draggable={false}
                                  className={`absolute inset-0 w-full h-full object-cover ${
                                    item.imagePos ?? 'object-center'
                                  } transition-transform duration-500 group-hover:scale-105 select-none`}
                                />

                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060a10] via-[#070d14]/72 via-[42%] to-transparent"
                                />
                                <div
                                  aria-hidden="true"
                                  className="pointer-events-none absolute inset-x-4 top-0 h-px bg-white/30"
                                />

                                <div className="relative z-10 p-3 landscape-sm:p-2 lg:p-4 flex flex-col items-center text-center gap-1 landscape-sm:gap-0.5">
                                  <h2
                                    className={`font-display font-bold uppercase tracking-[0.07em] text-[#f4f8fc] drop-shadow-[0_2px_8px_rgba(0,0,0,0.95)] whitespace-nowrap ${
                                      isCenter
                                        ? 'text-xl landscape-sm:text-base lg:text-3xl leading-none'
                                        : 'text-sm landscape-sm:text-xs lg:text-lg leading-tight'
                                    }`}
                                  >
                                    {item.title}
                                  </h2>

                                  <p
                                    className={`leading-tight whitespace-nowrap ${
                                      isCenter
                                        ? 'text-[11px] landscape-sm:text-[10px] lg:text-xs text-[#cde0ee] tracking-[0.08em] uppercase font-medium'
                                        : 'text-[11px] landscape-sm:text-[10px] text-[#bfd2e0] tabular-nums'
                                    }`}
                                  >
                                    {item.subtitle}
                                  </p>

                                  {item.id === 'campaign' && (
                                    <div className="w-full h-1.5 mt-0.5 rounded-[2px] bg-[#080d13] border border-[#3a4f63] overflow-hidden">
                                      <div
                                        style={{ width: `${campaignPct}%` }}
                                        className="h-full bg-gradient-to-r from-[#c87439] to-[#f2bd79] transition-all duration-300"
                                      />
                                    </div>
                                  )}

                                  {isCenter && (
                                    <div className="w-full pt-1.5 landscape-sm:pt-1">
                                      <GameButton
                                        variant={
                                          item.id === 'training'
                                            ? 'emerald'
                                            : 'primary'
                                        }
                                        size="sm"
                                        fullWidth
                                        withOrnaments
                                        onClick={(e) => {
                                          e.stopPropagation();
                                          launchModeById(item.id);
                                        }}
                                        className="landscape-sm:!min-h-[34px] landscape-sm:!py-1 landscape-sm:!text-xs"
                                      >
                                        {item.ctaLabel}
                                      </GameButton>
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {/* Mobile Portrait Swipeable 3-Card Stage (< md & portrait) */}
                  <div className="md:hidden landscape-sm:hidden relative w-full h-[clamp(254px,43dvh,334px)] flex items-center justify-center overflow-hidden">
                    {modeItems.map((item, idx) => {
                      const offset = idx - activeIndex;
                      if (Math.abs(offset) > 1) return null;

                      const isCenter = offset === 0;
                      const positionClass = isCenter
                        ? 'z-20 translate-x-0 scale-100 opacity-100 w-[clamp(210px,59vw,260px)] h-[clamp(242px,40dvh,318px)]'
                        : offset < 0
                        ? 'z-10 -translate-x-[150px] min-[400px]:-translate-x-[172px] scale-[0.80] opacity-70 w-[166px] h-[222px]'
                        : 'z-10 translate-x-[150px] min-[400px]:translate-x-[172px] scale-[0.80] opacity-70 w-[166px] h-[222px]';

                      return (
                        <div
                          key={item.id}
                          onClick={() => {
                            if (!isCenter) {
                              sound.playUiClick();
                              setActiveIndex(idx);
                            } else {
                              launchModeById(item.id);
                            }
                          }}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              if (!isCenter) {
                                sound.playUiClick();
                                setActiveIndex(idx);
                              } else {
                                launchModeById(item.id);
                              }
                            }
                          }}
                          className={`absolute left-1/2 -translate-x-1/2 transition-all duration-300 ease-out cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8be0fc] ${positionClass}`}
                        >
                          <div
                            className={`card-bevel-chamfer w-full h-full p-[2px] ${
                              isCenter
                                ? 'bg-gradient-to-b from-[#d3f3fc] via-[#6fb8d6] to-[#233f52] shadow-[0_0_26px_rgba(111,184,214,0.34)]'
                                : 'bg-gradient-to-b from-[#69869c] via-[#34495b] to-[#131d27]'
                            }`}
                          >
                            <div className="card-bevel-chamfer relative w-full h-full overflow-hidden bg-[#080e15] flex flex-col justify-end">
                              <img
                                src={item.image}
                                alt={item.title}
                                referrerPolicy="no-referrer"
                                draggable={false}
                                className={`absolute inset-0 w-full h-full object-cover ${
                                  item.imagePos ?? 'object-center'
                                } select-none`}
                              />
                              <div
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#060a10] via-[#070d14]/72 via-[44%] to-transparent"
                              />
                              <div className="relative z-10 p-3 flex flex-col items-center text-center gap-1">
                                <h2
                                  className={`font-display font-bold uppercase tracking-[0.07em] text-[#f4f8fc] whitespace-nowrap ${
                                    isCenter
                                      ? 'text-xl leading-none'
                                      : 'text-sm leading-tight'
                                  }`}
                                >
                                  {item.title}
                                </h2>
                                <p className="text-[11px] text-[#cde0ee] leading-tight whitespace-nowrap tabular-nums">
                                  {item.subtitle}
                                </p>
                                {item.id === 'campaign' && (
                                  <div className="w-full h-1.5 mt-0.5 rounded-[2px] bg-[#080d13] border border-[#3a4f63] overflow-hidden">
                                    <div
                                      style={{ width: `${campaignPct}%` }}
                                      className="h-full bg-gradient-to-r from-[#c87439] to-[#f2bd79]"
                                    />
                                  </div>
                                )}
                                {isCenter && (
                                  <div className="w-full pt-1.5">
                                    <GameButton
                                      variant={
                                        item.id === 'training'
                                          ? 'emerald'
                                          : 'primary'
                                      }
                                      size="sm"
                                      fullWidth
                                      withOrnaments
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        launchModeById(item.id);
                                      }}
                                      className="!min-h-[44px]"
                                    >
                                      {item.ctaLabel}
                                    </GameButton>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 4 Compact Mode Switcher Buttons Below Carousel (Zero Duplication with Bottom Dock) */}
                <div className="mt-1.5 sm:mt-2.5 landscape-sm:mt-1 w-full max-w-[460px] sm:max-w-[540px] grid grid-cols-4 gap-1 min-[390px]:gap-1.5 sm:gap-2 px-0.5">
                  {modeItems.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          sound.playUiClick();
                          setActiveIndex(idx);
                        }}
                        className={`min-h-[38px] sm:min-h-[40px] landscape-sm:min-h-[30px] px-1 sm:px-3 rounded-[4px] border text-[10px] min-[390px]:text-[11px] sm:text-xs landscape-sm:text-[10px] font-display font-semibold uppercase tracking-[0.03em] sm:tracking-[0.06em] transition-all cursor-pointer whitespace-nowrap flex items-center justify-center gap-1 ${
                          isActive
                            ? 'bg-gradient-to-b from-[#1a3c4f] to-[#102532] border-[#78d2ef] text-[#f0faff] shadow-[0_0_14px_rgba(103,194,222,0.3)]'
                            : 'bg-[#0e1620]/90 border-[#2b3c4d] text-[#9eb4c7] hover:text-[#edf5fc] hover:border-[#4b6680]'
                        }`}
                      >
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-[#7be0ff]"
                          />
                        )}
                        <span>{item.title}</span>
                        {isActive && (
                          <span
                            aria-hidden="true"
                            className="hidden sm:inline-block w-1.5 h-1.5 rounded-full bg-[#7be0ff]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Zero-Scroll Pre-Match Lobby */
          <div className="w-full max-w-4xl mx-auto h-full max-h-[590px] flex items-center justify-center">
            <div className="relative w-full max-h-full steel-plate rounded-[6px] overflow-hidden flex flex-col">
              <CornerRivets inset="sm" tone="rift" />

              {/* Pinned Lobby Header Bar */}
              <div className="shrink-0 px-3 sm:px-5 py-2 sm:py-3 landscape-sm:py-1.5 bg-gradient-to-b from-[#1a2531] via-[#131c25] to-[#0e151d] border-b border-[#314456] flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 sm:gap-3 min-w-0">
                  <GameButton
                    variant="secondary"
                    size="xs"
                    onClick={() => {
                      sound.playUiClick();
                      setShowBattleSetup(false);
                    }}
                    className="shrink-0 min-h-[38px]"
                  >
                    ← Назад
                  </GameButton>
                  <div className="min-w-0">
                    <div className="hidden sm:block landscape-sm:hidden font-led text-[9px] uppercase tracking-[0.18em] text-[#85d3ed]">
                      Подготовка к бою
                    </div>
                    <h2 className="font-display text-sm sm:text-lg landscape-sm:text-sm font-semibold text-[#eef5fb] uppercase tracking-[0.07em] truncate">
                      {isCustomFormat ? 'Битва · с вашей колодой' : 'Куча-мала · все карты'}
                    </h2>
                  </div>
                </div>

                {/* Inline Mode Toggle on tablet/desktop/landscape */}
                <div className="hidden sm:flex landscape-sm:flex items-center gap-1 p-0.5 rounded-[4px] bg-[#090e14] border border-[#2a3a4a] shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setOpponentMode('bot');
                    }}
                    className={`px-2.5 py-1 landscape-sm:py-0.5 rounded-[3px] flex items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                      opponentMode === 'bot'
                        ? 'bg-[#173647] border border-[#6bc4e0]/80 text-[#eef8fb]'
                        : 'border border-transparent text-[#90a6ba] hover:text-[#eef5fb]'
                    }`}
                  >
                    <Bot className="w-3.5 h-3.5 text-[#7fd0ea]" />
                    <span>Против бота</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setOpponentMode('pvp_local');
                      if (enemySide === 'random') {
                        setEnemySide('dark_side');
                      }
                    }}
                    className={`px-2.5 py-1 landscape-sm:py-0.5 rounded-[3px] flex items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                      opponentMode === 'pvp_local'
                        ? 'bg-[#36171d] border border-[#d25a50]/80 text-[#fcebe8]'
                        : 'border border-transparent text-[#90a6ba] hover:text-[#eef5fb]'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 text-[#eb6b54]" />
                    <span>На одном телефоне</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      sound.playUiClick();
                      setOpponentMode('pvp_online');
                    }}
                    className={`px-2.5 py-1 landscape-sm:py-0.5 rounded-[3px] flex items-center gap-1.5 text-[11px] font-display font-semibold uppercase tracking-[0.05em] transition-colors cursor-pointer whitespace-nowrap ${
                      opponentMode === 'pvp_online'
                        ? 'bg-[#0e3226] border border-[#45d1a1]/80 text-[#ebfdf7]'
                        : 'border border-transparent text-[#90a6ba] hover:text-[#eef5fb]'
                    }`}
                  >
                    <Globe className="w-3.5 h-3.5 text-[#5ce6b0]" />
                    <span>По сети 1×1</span>
                  </button>
                </div>
              </div>

              {/* Portrait-only compact Mode Toggle strip */}
              <div className="sm:hidden landscape-sm:hidden shrink-0 px-3 pt-2 grid grid-cols-3 gap-1">
                <button
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setOpponentMode('bot');
                  }}
                  className={`min-h-[42px] px-1.5 py-1 rounded-[4px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-display font-semibold uppercase tracking-[0.03em] transition-colors cursor-pointer ${
                    opponentMode === 'bot'
                      ? 'bg-[#173040] border-[#6bc4e0] text-[#eef8fb]'
                      : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
                  }`}
                >
                  <Bot className="w-3.5 h-3.5 text-[#7fd0ea]" />
                  <span className="truncate max-w-full">Бот</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setOpponentMode('pvp_local');
                    if (enemySide === 'random') {
                      setEnemySide('dark_side');
                    }
                  }}
                  className={`min-h-[42px] px-1.5 py-1 rounded-[4px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-display font-semibold uppercase tracking-[0.03em] transition-colors cursor-pointer ${
                    opponentMode === 'pvp_local'
                      ? 'bg-[#2c171c] border-[#d25a50] text-[#fcebe8]'
                      : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
                  }`}
                >
                  <Users className="w-3.5 h-3.5 text-[#eb6b54]" />
                  <span className="truncate max-w-full">1 телефон</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sound.playUiClick();
                    setOpponentMode('pvp_online');
                  }}
                  className={`min-h-[42px] px-1.5 py-1 rounded-[4px] border flex flex-col items-center justify-center gap-0.5 text-[10px] font-display font-semibold uppercase tracking-[0.03em] transition-colors cursor-pointer ${
                    opponentMode === 'pvp_online'
                      ? 'bg-[#0e3226] border-[#45d1a1] text-[#ebfdf7]'
                      : 'bg-[#0b1118] border-[#2a3a4a] text-[#90a6ba]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 text-[#5ce6b0]" />
                  <span className="truncate max-w-full">По сети 1×1</span>
                </button>
              </div>

              {/* Main 2-Side Matchup Selector Grid */}
              <div className="flex-1 min-h-0 px-3 sm:px-5 py-2 sm:py-4 landscape-sm:py-1.5 grid grid-cols-1 sm:grid-cols-2 landscape-sm:grid-cols-2 gap-2 sm:gap-5 landscape-sm:gap-3 items-stretch">
                {/* LEFT COLUMN: Player 1 Faction */}
                <div className="flex flex-col justify-center gap-1.5 sm:gap-2 landscape-sm:gap-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.09em] text-[#9cb2c7]">
                      Ваша раса (Игрок 1)
                    </span>
                    {isCustomFormat && (
                      <button
                        type="button"
                        onClick={() => onOpenDeckBuilder(selectedSide)}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-[3px] text-[11px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                          selectedSideUpgradeCount > 0
                            ? 'bg-[#0b291e] border border-[#34d399]/80 text-[#86efac] shadow-[0_0_10px_rgba(52,211,153,0.28)]'
                            : 'text-[#7fd0ea] hover:text-[#b2e8fa]'
                        }`}
                      >
                        {selectedSideUpgradeCount > 0 && (
                          <span className="w-1.5 h-1.5 rounded-full bg-[#34d399] animate-pulse shrink-0" />
                        )}
                        <SlidersHorizontal className="w-3 h-3" />
                        <span>Колода</span>
                        {selectedSideUpgradeCount > 0 && (
                          <span className="font-led text-[10px] text-[#5ce6b0] tabular-nums">
                            ↑{selectedSideUpgradeCount}
                          </span>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-3 sm:grid-cols-1 landscape-sm:grid-cols-1 gap-1.5 sm:gap-2 landscape-sm:gap-1">
                    {(
                      [
                        {
                          id: 'resistance' as CardSide,
                          label: 'Сопротивление',
                          short: 'Сопрот.',
                          sub: 'Люди и техника',
                          icon: Shield,
                          activeFrame: 'from-[#94d9ef] via-[#438ea8] to-[#17323d]',
                          hoverFrame:
                            'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#79bed6]/75 group-hover:to-[#1a2830]',
                          activeBg:
                            'from-[#1a333e] via-[#132229] to-[#0c1419] text-[#eaf7fb]',
                          iconColor: 'text-[#7fd0ea]',
                          subColor: 'text-[#9fb2be]',
                        },
                        {
                          id: 'dark_side' as CardSide,
                          label: 'Тёмная сторона',
                          short: 'Тьма',
                          sub: 'Нежить и магия',
                          icon: Skull,
                          activeFrame: 'from-[#e89179] via-[#9e312d] to-[#361013]',
                          hoverFrame:
                            'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#c75447]/75 group-hover:to-[#291316]',
                          activeBg:
                            'from-[#34161a] via-[#221014] to-[#140a0d] text-[#f9ebe6]',
                          iconColor: 'text-[#ea6b54]',
                          subColor: 'text-[#bea29c]',
                        },
                        {
                          id: 'cyber_aliens' as CardSide,
                          label: 'Киберпришельцы',
                          short: 'Киберы',
                          sub: 'Дроны и плазма',
                          icon: Cpu,
                          activeFrame: 'from-[#7df5c7] via-[#1f9d73] to-[#0b3326]',
                          hoverFrame:
                            'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#34d399]/75 group-hover:to-[#0f2920]',
                          activeBg:
                            'from-[#0e2d24] via-[#0b211b] to-[#071410] text-[#ecfdf5]',
                          iconColor: 'text-[#5ce6b0]',
                          subColor: 'text-[#9ac2b2]',
                        },
                      ] as const
                    ).map((faction) => {
                      const unlockedCount = getUnlockedCardIdsForSide(
                        economy,
                        faction.id
                      ).length;
                      const isPlayable = isFactionDeckPlayable(
                        economy,
                        faction.id
                      );
                      const active = selectedSide === faction.id && isPlayable;
                      const Icon = faction.icon;
                      return (
                        <button
                          key={faction.id}
                          type="button"
                          disabled={!isPlayable}
                          onClick={() => {
                            if (!isPlayable) return;
                            sound.playUiClick();
                            setSelectedSide(faction.id);
                          }}
                          title={
                            isPlayable
                              ? faction.label
                              : `Открыто ${unlockedCount}/15 карт · Откройте ещё в Кампании 1 или Сундуке`
                          }
                          className={`group text-left transition-transform duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/80 ${
                            isPlayable
                              ? 'cursor-pointer active:scale-[0.99]'
                              : 'cursor-not-allowed opacity-55'
                          }`}
                        >
                          <span
                            className={`btn-chamfer-sm block p-[1.5px] bg-gradient-to-b transition-all ${
                              active ? faction.activeFrame : faction.hoverFrame
                            }`}
                          >
                            <span
                              className={`btn-chamfer-sm flex flex-col sm:flex-row landscape-sm:flex-row items-center justify-center sm:justify-between landscape-sm:justify-between gap-1 px-2 sm:px-3 py-2 sm:py-2.5 landscape-sm:py-1 transition-colors ${
                                active
                                  ? `bg-gradient-to-b ${faction.activeBg}`
                                  : 'bg-gradient-to-b from-[#18222c] via-[#121922] to-[#0c1118] text-[#9eb2c4] group-hover:text-[#e6eef5]'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row landscape-sm:flex-row items-center gap-1 sm:gap-2 min-w-0">
                                {!isPlayable ? (
                                  <Lock className="w-4 h-4 shrink-0 text-[#f0ba73]" />
                                ) : (
                                  <Icon
                                    className={`w-4 h-4 shrink-0 ${
                                      active ? faction.iconColor : 'text-[#6c7f91]'
                                    }`}
                                  />
                                )}
                                <span className="font-display font-semibold text-[11px] sm:text-[13px] landscape-sm:text-xs uppercase tracking-[0.05em] truncate">
                                  <span className="sm:hidden landscape-sm:hidden">
                                    {faction.short}
                                  </span>
                                  <span className="hidden sm:inline landscape-sm:inline">
                                    {faction.label}
                                  </span>
                                </span>
                              </div>
                              <span
                                className={`hidden sm:inline landscape-sm:inline text-[10px] sm:text-[11px] tabular-nums ${
                                  isPlayable ? faction.subColor : 'text-[#f0ba73]'
                                } shrink-0`}
                              >
                                {isPlayable
                                  ? faction.sub
                                  : `Карт: ${unlockedCount}/15`}
                              </span>
                            </span>
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* RIGHT COLUMN: Enemy Faction or Online Info */}
                <div className="flex flex-col justify-center gap-1.5 sm:gap-2 landscape-sm:gap-1 min-w-0">
                  {opponentMode === 'pvp_online' ? (
                    <div className="p-3 sm:p-4 rounded-[5px] steel-recessed border-[#2c5d4e] bg-[#0a1a16]/90 flex flex-col justify-center gap-2 h-full">
                      <div className="flex items-center gap-2 font-display text-xs sm:text-sm font-bold uppercase tracking-[0.07em] text-[#7df5c7]">
                        <Globe className="w-4 h-4 shrink-0" />
                        <span>Сетевая дуэль 1 на 1</span>
                      </div>
                      <p className="text-xs text-[#b5d6ca] leading-relaxed">
                        {isCustomFormat
                          ? 'Формат «Битва» (15×15): каждый игрок сражается своей собранной колодой и улучшениями.'
                          : 'Формат «Куча-мала» (1×1): дуэль всеми открытыми картами выбранной фракции.'}
                      </p>
                      <div className="text-[11px] text-[#84b3a2]">
                        Нажмите «Найти бой» для быстрого подбора соперника 1×1 или сыграйте с другом по 5-значному коду.
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-display text-[11px] sm:text-xs font-semibold uppercase tracking-[0.09em] text-[#9cb2c7]">
                          {opponentMode === 'bot'
                            ? 'Противник (Бот)'
                            : 'Противник (Игрок 2)'}
                        </span>
                        {opponentMode === 'pvp_local' &&
                          isCustomFormat &&
                          enemySide !== 'random' && (
                            <button
                              type="button"
                              onClick={() => onOpenDeckBuilder(enemySide)}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#7fd0ea] hover:text-[#b2e8fa] transition-colors cursor-pointer whitespace-nowrap"
                            >
                              <SlidersHorizontal className="w-3 h-3" />
                              <span>Колода 2</span>
                            </button>
                          )}
                      </div>

                      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 landscape-sm:gap-1">
                        {(
                          [
                            {
                              id: 'resistance' as CardSide,
                              label: 'Сопротивление',
                              icon: Shield,
                              activeFrame: 'from-[#94d9ef] via-[#438ea8] to-[#17323d]',
                              hoverFrame:
                                'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#79bed6]/75 group-hover:to-[#1a2830]',
                              activeBg:
                                'from-[#1a333e] via-[#132229] to-[#0c1419] text-[#eaf7fb]',
                              iconColor: 'text-[#7fd0ea]',
                              mirrorColor: 'text-[#7fd0ea]',
                            },
                            {
                              id: 'dark_side' as CardSide,
                              label: 'Тёмная сторона',
                              icon: Skull,
                              activeFrame: 'from-[#e89179] via-[#9e312d] to-[#361013]',
                              hoverFrame:
                                'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#c75447]/75 group-hover:to-[#291316]',
                              activeBg:
                                'from-[#34161a] via-[#221014] to-[#140a0d] text-[#f9ebe6]',
                              iconColor: 'text-[#ea6b54]',
                              mirrorColor: 'text-[#ea6b54]',
                            },
                            {
                              id: 'cyber_aliens' as CardSide,
                              label: 'Киберпришельцы',
                              icon: Cpu,
                              activeFrame: 'from-[#7df5c7] via-[#1f9d73] to-[#0b3326]',
                              hoverFrame:
                                'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#34d399]/75 group-hover:to-[#0f2920]',
                              activeBg:
                                'from-[#0e2d24] via-[#0b211b] to-[#071410] text-[#ecfdf5]',
                              iconColor: 'text-[#5ce6b0]',
                              mirrorColor: 'text-[#5ce6b0]',
                            },
                          ] as const
                        ).map((faction) => {
                          const active = enemySide === faction.id;
                          const isMirror = selectedSide === faction.id;
                          const Icon = faction.icon;
                          return (
                            <button
                              key={faction.id}
                              type="button"
                              onClick={() => {
                                sound.playUiClick();
                                setEnemySide(faction.id);
                              }}
                              className={`group cursor-pointer text-left transition-transform duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#74c6e0]/80 ${
                                opponentMode === 'pvp_local' &&
                                faction.id === 'cyber_aliens'
                                  ? 'col-span-2'
                                  : ''
                              }`}
                            >
                              <span
                                className={`btn-chamfer-sm block p-[1.5px] bg-gradient-to-b transition-all h-full ${
                                  active ? faction.activeFrame : faction.hoverFrame
                                }`}
                              >
                                <span
                                  className={`btn-chamfer-sm flex flex-col justify-center gap-0.5 px-2.5 sm:px-3 py-2 sm:py-3 landscape-sm:py-1.5 h-full transition-colors ${
                                    active
                                      ? `bg-gradient-to-b ${faction.activeBg}`
                                      : 'bg-gradient-to-b from-[#18222c] via-[#121922] to-[#0c1118] text-[#9eb2c4] group-hover:text-[#e6eef5]'
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-1.5 min-w-0">
                                    <div className="flex items-center gap-1.5 min-w-0">
                                      <Icon
                                        className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                                          active ? faction.iconColor : 'text-[#6c7f91]'
                                        }`}
                                      />
                                      <span className="font-display font-semibold text-[11px] sm:text-xs uppercase tracking-[0.05em] truncate">
                                        {faction.label}
                                      </span>
                                    </div>
                                  </div>
                                  <div className="text-[10px] leading-tight truncate">
                                    {isMirror ? (
                                      <span
                                        className={`font-led uppercase ${faction.mirrorColor}`}
                                      >
                                        Зеркальный бой
                                      </span>
                                    ) : (
                                      <span className="text-[#7e94a8]">
                                        Готов к бою
                                      </span>
                                    )}
                                  </div>
                                </span>
                              </span>
                            </button>
                          );
                        })}

                        {opponentMode === 'bot' && (
                          <button
                            type="button"
                            onClick={() => {
                              sound.playUiClick();
                              setEnemySide('random');
                            }}
                            className="group cursor-pointer text-left transition-transform duration-150 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#f0b464]/80"
                          >
                            <span
                              className={`btn-chamfer-sm block p-[1.5px] bg-gradient-to-b transition-all h-full ${
                                enemySide === 'random'
                                  ? 'from-[#f4c982] via-[#a37228] to-[#3a260a]'
                                  : 'from-[#4e6173] via-[#2c3945] to-[#121820] group-hover:from-[#d9a75c]/75 group-hover:to-[#2b2011]'
                              }`}
                            >
                              <span
                                className={`btn-chamfer-sm flex flex-col justify-center gap-0.5 px-2.5 sm:px-3 py-2 sm:py-3 landscape-sm:py-1.5 h-full transition-colors ${
                                  enemySide === 'random'
                                    ? 'bg-gradient-to-b from-[#2f2311] via-[#20180d] to-[#120e08] text-[#fdf2dc]'
                                    : 'bg-gradient-to-b from-[#18222c] via-[#121922] to-[#0c1118] text-[#9eb2c4] group-hover:text-[#e6eef5]'
                                }`}
                              >
                                <div className="flex items-center gap-1.5 min-w-0">
                                  <Shuffle
                                    className={`w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0 ${
                                      enemySide === 'random'
                                        ? 'text-[#f3be6b]'
                                        : 'text-[#6c7f91]'
                                    }`}
                                  />
                                  <span className="font-display font-semibold text-[11px] sm:text-xs uppercase tracking-[0.05em] truncate">
                                    Случайный враг
                                  </span>
                                </div>
                                <div className="text-[10px] leading-tight text-[#cbb692] truncate">
                                  Скрыт до 1-го боя
                                </div>
                              </span>
                            </span>
                          </button>
                        )}
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Pinned Lobby Footer Action Bar */}
              <div className="shrink-0 px-3 sm:px-5 py-2 sm:py-3 landscape-sm:py-1.5 bg-[#0b1118] border-t border-[#2a3a4a] flex items-center justify-between gap-3">
                <div className="hidden sm:flex items-center gap-2 text-xs text-[#9cb2c7] min-w-0">
                  <Swords className="w-4 h-4 text-[#f0ba73] shrink-0" />
                  <span className="truncate">
                    {isCustomFormat
                      ? 'Формат: 15 карт из вашей колоды'
                      : 'Формат: все доступные карты'}
                    {opponentMode === 'pvp_online'
                      ? ' · По сети 1×1'
                      : opponentMode === 'pvp_local'
                      ? ' · На одном телефоне'
                      : ' · Против ИИ'}
                  </span>
                </div>

                <div className="w-full sm:w-auto sm:min-w-[220px]">
                  <GameButton
                    variant={opponentMode === 'pvp_online' ? 'emerald' : 'primary'}
                    size="md"
                    fullWidth
                    withOrnaments
                    onClick={() => {
                      if (opponentMode === 'pvp_online') {
                        onOpenOnlineLobby(selectedFormat, selectedSide);
                        return;
                      }
                      onNewGame(
                        opponentMode,
                        selectedSide,
                        opponentMode === 'pvp_local' && enemySide === 'random'
                          ? 'dark_side'
                          : enemySide,
                        selectedFormat
                      );
                    }}
                    className="landscape-sm:!min-h-[36px] landscape-sm:!py-1"
                  >
                    <span>
                      {opponentMode === 'pvp_online' ? 'Найти бой / Код' : 'В бой'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </GameButton>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 3. FIXED THUMB-ZONE BOTTOM NAVIGATION DOCK */}
      <nav
        aria-label="Основная навигация"
        className="relative z-30 shrink-0 w-full steel-bar border-x-0 border-b-0 border-t-[#354c61] bg-[#0b111a]/95 pb-[env(safe-area-inset-bottom)]"
      >
        <div className="max-w-[1360px] mx-auto grid grid-cols-5 divide-x divide-[#223242]">
          {/* ГЛАВНАЯ */}
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              setShowBattleSetup(false);
            }}
            aria-current={!showBattleSetup ? 'page' : undefined}
            className={`relative min-h-[56px] sm:min-h-[62px] landscape-sm:min-h-[46px] px-1 py-1.5 landscape-sm:py-1 flex flex-col sm:flex-row landscape-sm:flex-row items-center justify-center gap-1 sm:gap-2 transition-colors cursor-pointer ${
              !showBattleSetup
                ? 'bg-gradient-to-b from-[#173a4c]/90 via-[#102430]/75 to-[#0b131c] text-[#f4faff]'
                : 'text-[#9ab0c4] hover:text-[#eef6fc] hover:bg-[#131e2a]/70'
            }`}
          >
            {!showBattleSetup && (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute top-0 inset-x-0 h-[2.5px] bg-[#7be0ff] shadow-[0_0_10px_rgba(123,224,255,0.85)]"
              />
            )}
            <Home
              className={`w-4 h-4 sm:w-5 sm:h-5 shrink-0 ${
                !showBattleSetup ? 'text-[#84e3ff]' : 'text-[#8ea6bc]'
              }`}
            />
            <span className="font-display text-[8.5px] min-[375px]:text-[9.5px] sm:text-xs font-semibold uppercase tracking-[0.01em] sm:tracking-[0.06em] whitespace-nowrap">
              ГЛАВНАЯ
            </span>
          </button>

          {/* КОЛОДЫ */}
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onOpenDeckBuilder(selectedSide);
            }}
            className="relative min-h-[56px] sm:min-h-[62px] landscape-sm:min-h-[46px] px-1 py-1.5 landscape-sm:py-1 flex flex-col sm:flex-row landscape-sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[#9ab0c4] hover:text-[#eef6fc] hover:bg-[#131e2a]/70 transition-colors cursor-pointer"
          >
            <span className="relative shrink-0">
              <Layers className="w-4 h-4 sm:w-5 sm:h-5 text-[#9eb4c7]" />
              {totalUpgradeableCount > 0 && (
                <span className="absolute -top-1.5 -right-2 px-1 min-w-[15px] h-[15px] rounded-[3px] bg-[#178a5b] border border-[#6ee7b7] font-led text-[9px] font-bold text-[#ecfdf5] flex items-center justify-center leading-none tabular-nums shadow-[0_0_8px_rgba(52,211,153,0.45)]">
                  {totalUpgradeableCount}
                </span>
              )}
            </span>
            <span className="font-display text-[8.5px] min-[375px]:text-[9.5px] sm:text-xs font-semibold uppercase tracking-[0.01em] sm:tracking-[0.06em] whitespace-nowrap">
              КОЛОДЫ
            </span>
          </button>

          {/* АРСЕНАЛ */}
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onOpenShop();
            }}
            className="relative min-h-[56px] sm:min-h-[62px] landscape-sm:min-h-[46px] px-1 py-1.5 landscape-sm:py-1 flex flex-col sm:flex-row landscape-sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[#9ab0c4] hover:text-[#eef6fc] hover:bg-[#131e2a]/70 transition-colors cursor-pointer"
          >
            <span className="relative shrink-0">
              <Package className="w-4 h-4 sm:w-5 sm:h-5 text-[#9eb4c7]" />
              {isChestReady && (
                <span
                  aria-label="Сундук готов"
                  className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-[#34d399] ring-2 ring-[#0b111a]"
                />
              )}
            </span>
            <span className="font-display text-[8.5px] min-[375px]:text-[9.5px] sm:text-xs font-semibold uppercase tracking-[0.01em] sm:tracking-[0.06em] whitespace-nowrap">
              АРСЕНАЛ
            </span>
          </button>

          {/* НАГРАДЫ */}
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              if (onOpenRewardsHub) {
                onOpenRewardsHub();
              } else {
                onOpenDailyRewards();
              }
            }}
            className="relative min-h-[56px] sm:min-h-[62px] landscape-sm:min-h-[46px] px-1 py-1.5 landscape-sm:py-1 flex flex-col sm:flex-row landscape-sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[#9ab0c4] hover:text-[#eef6fc] hover:bg-[#131e2a]/70 transition-colors cursor-pointer"
          >
            <span className="relative shrink-0">
              <Award className="w-4 h-4 sm:w-5 sm:h-5 text-[#9eb4c7]" />
              {claimableRewardsCount > 0 && (
                <span className="absolute -top-1.5 -right-2 px-1 min-w-[16px] h-[16px] rounded-[3px] bg-[#178a5b] border border-[#6ee7b7] font-led text-[9px] font-bold text-[#ecfdf5] flex items-center justify-center leading-none tabular-nums shadow-[0_0_8px_rgba(52,211,153,0.45)]">
                  {claimableRewardsCount}
                </span>
              )}
            </span>
            <span className="font-display text-[8.5px] min-[375px]:text-[9.5px] sm:text-xs font-semibold uppercase tracking-[0.01em] sm:tracking-[0.06em] whitespace-nowrap">
              НАГРАДЫ
            </span>
          </button>

          {/* ЭНЦИКЛОПЕДИЯ */}
          <button
            type="button"
            onClick={() => {
              sound.playUiClick();
              onOpenEncyclopedia();
            }}
            className="relative min-h-[56px] sm:min-h-[62px] landscape-sm:min-h-[46px] px-1 py-1.5 landscape-sm:py-1 flex flex-col sm:flex-row landscape-sm:flex-row items-center justify-center gap-1 sm:gap-2 text-[#9ab0c4] hover:text-[#eef6fc] hover:bg-[#131e2a]/70 transition-colors cursor-pointer"
          >
            <BookOpen className="w-4 h-4 sm:w-5 sm:h-5 text-[#9eb4c7] shrink-0" />
            <span className="font-display text-[8.5px] min-[375px]:text-[9.5px] sm:text-xs font-semibold uppercase tracking-[0.01em] sm:tracking-[0.06em] whitespace-nowrap">
              ЭНЦИКЛОПЕДИЯ
            </span>
          </button>
        </div>
      </nav>
    </div>
  );
};

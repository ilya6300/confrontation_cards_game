/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  BattleFormat,
  CampaignChapterId,
  CardDefinition,
  CardSide,
  GameMode,
  GamePhase,
  GameState,
  PlayerState,
  BattleCard,
} from './types/game';
import { getCardsBySide, getCardById } from './data/cards';
import {
  CustomDecksMap,
  getRandomDeckCards,
  loadCustomDecks,
  resetCustomDecks,
  resolveDeckCardsFromIds,
  saveCustomDecks,
} from './data/decks';
import { getBattlefieldBackgroundBySide } from './data/backgrounds';
import {
  CampaignDialogueLine,
  CampaignProgress,
  CampaignStageConfig,
  DARK_FINALE_DIALOGUE,
  DARK_PROLOGUE_DIALOGUE,
  DARK_WORLD_FINALE_DIALOGUE,
  DARK_WORLD_PROLOGUE_DIALOGUE,
  RESISTANCE_FINALE_DIALOGUE,
  RESISTANCE_PROLOGUE_DIALOGUE,
  WORLD_FINALE_DIALOGUE,
  WORLD_PROLOGUE_DIALOGUE,
  buildMidBattleComicDialogue,
  getCampaignStage,
  getCampaignStagesBySide,
  isWorldCampaignUnlocked,
  loadCampaignProgress,
  resetAllCampaignProgress,
  resolveCampaignCards,
  saveCampaignProgress,
} from './data/campaign';
import {
  initializeBattleQueue,
  executeCardTurn,
  finalizeBattle,
  createLogEntry,
  matchesFilter,
  resolveEffectTargets,
  getAvailableSummonOptions,
  getFatiguedCardStats,
  updatePlayerFatigueAfterBattle,
} from './engine/effectProcessor';
import {
  selectBotDecision,
  createInitialBotMemory,
  recordBotDecision,
  recordEnemyPlayedCards,
  selectBotSpellCard,
  selectBotColdCalculationCard,
  selectBotConjurerSummon,
  selectBotReviveCard,
  selectBotEvacuateCard,
} from './engine/botAi';
import { CardView, CombatCallout } from './components/CardView';
import {
  BattleVfxLayer,
  BattlefieldAmbientLayer,
  ActiveVfxData,
  EffectTheme,
  ImpactTone,
  VfxBox,
  VFX_THEME_PALETTE,
  getImpactToneForCard,
  getVfxArchetypeForCard,
  isHeavyShakeCard,
} from './components/BattleVfxLayer';
import { BattleLog } from './components/BattleLog';
import { MainMenu } from './components/MainMenu';
import { DeckBuilder } from './components/DeckBuilder';
import { EmulatorView } from './components/EmulatorView';
import { CampaignFactionSelect } from './components/CampaignFactionSelect';
import { CampaignMap } from './components/CampaignMap';
import { CampaignCutsceneOverlay } from './components/CampaignCutsceneOverlay';
import { TrainingSelectScreen } from './components/TrainingSelectScreen';
import { TrainingMentorPanel } from './components/TrainingMentorPanel';
import { RulesModal } from './components/RulesModal';
import { GameOverModal } from './components/GameOverModal';
import { PassDeviceScreen } from './components/PassDeviceScreen';
import { CardEncyclopedia } from './components/CardEncyclopedia';
import { CardSwapModal } from './components/SeerReplaceModal';
import { DiscardViewerModal } from './components/DiscardViewerModal';
import { CardInspectModal, CardInspectModalState } from './components/CardInspectModal';
import { HandZone } from './components/HandZone';
import { ResourcePreloaderScreen } from './components/ResourcePreloaderScreen';
import { ProfileModal } from './components/ProfileModal';
import { NicknameOnboardingModal } from './components/NicknameOnboardingModal';
import { SupplyShopModal, ShopTabId } from './components/SupplyShopModal';
import { RewardsHubModal } from './components/RewardsHubModal';
import { LevelUpModal } from './components/LevelUpModal';
import { PetSelectorModal } from './components/PetSelectorModal';
import {
  PetBattleCanvasVfx,
  PetBattleCompanionButton,
  usePetBattleController,
} from './components/PetBattleVfxLayer';
import { getArenaSkinById } from './data/cosmetics';
import {
  BattleEconomyRewardSummary,
  CampaignCardGrantResult,
  LevelUpRewardSummary,
  applyCardUpgradeToDefinition,
  applyPlayerCardUpgrades,
  getCampaignUnlockCardForStage,
  grantCampaignStageCard,
  grantCommanderLevelRewards,
  isCardUnlocked,
  loadEconomyState,
  recordBattleResult,
  resetEconomyState,
  useEconomy,
} from './utils/economy';
import {
  getDynamicTrainingAdvice,
  getTrainingCurriculum,
  getTrainingRoundLesson,
  getTrainingScriptedBotCards,
  resolveTrainingCards,
} from './data/training';
import { GameButton } from './components/GameButton';
import { SettingsButton, SettingsModal } from './components/SettingsModal';
import { CornerRivets, LedCounter, RiftDivider } from './components/TacticalChrome';
import { AmbientScene, sound } from './utils/sound';
import { setupMobileAutoFullscreenOnTap } from './utils/fullscreen';
import { useGameSettings } from './utils/settings';
import { preloadMatchCards } from './utils/imagePreloader';
import {
  UserProfile,
  awardProfileXpDetailed,
  hasStoredUserProfile,
  loadUserProfile,
  resetUserProfile,
  saveUserProfile,
} from './utils/profile';
import {
  Swords,
  Play,
  RotateCcw,
  FastForward,
  ScrollText,
  Flag,
  X,
  Gauge,
  Lock,
  Layers,
  Globe,
} from 'lucide-react';
import { OnlineLobbyModal } from './components/OnlineLobbyModal';
import {
  getAuthToken,
  initAutoSession,
  logoutSessionOnServer,
  resetAccountOnServerApi,
  setOnAccountBundleUpdated,
  type AccountBundleClient,
} from './utils/apiClient';
import {
  mapOnlineRoomToPerspectiveState,
  onlineClient,
  type OnlinePendingChoice,
  type OnlineRoomView,
} from './utils/onlineClient';

const LOCAL_STORAGE_KEY = 'card_game_state_save_v4';
const MAX_BATTLE_ROUNDS = 12;

interface ActiveTurnAnimation {
  instanceId: string;
  mode: 'arc_attack' | 'center_cast';
  style: React.CSSProperties;
  effectTheme: EffectTheme;
  impactTone: ImpactTone;
  impactTargetIds: string[];
  shieldTargetIds: string[];
  showImpactOverlay: boolean;
}

const CENTER_CAST_CARD_IDS = new Set([
  'engineer',
  'scientist',
  'evacuation',
  'necromancer',
  'old_wizard',
  'seer',
  'artillerist',
  'progressive_science',
  'artillery',
  'abnormal_lightning',
  'natural_disaster',
  'terrible_disease',
  'plague',
  'drone_squad',
  'jet_aviation',
  'heli_aviation',
  'call_reserves',
  'cold_calculation',
  'medic',
  'prayer',
  'conjurer',
  'ball_lightning',
  'witch',
  'dark_veil',
  'energy_storm',
  'hypnosis',
  'great_terror',
  'flashbang',
  'siege_drone',
  'drop_beacon',
  'magnetic_anomaly',
  'orbital_laser',
  'gravity_pulse',
  'emp_storm',
  'spatial_shift',
  'quantum_constructor',
  'cascade_breach',
  'recovery_core',
  'neuro_jammer',
]);

const SIDE_NAMES: Record<CardSide, string> = {
  resistance: 'Сопротивление',
  dark_side: 'Тёмная сторона',
  cyber_aliens: 'Киберпришельцы',
};

function getEffectThemeForCard(card: CardDefinition): EffectTheme {
  switch (card.id) {
    case 'engineer':
    case 'scientist':
    case 'progressive_science':
    case 'medic':
    case 'recovery_core':
    case 'quantum_constructor':
    case 'drop_beacon':
    case 'combat_drones':
      return 'emerald';
    case 'seer':
    case 'artillerist':
    case 'artillery':
    case 'jet_aviation':
    case 'heli_aviation':
    case 'natural_disaster':
    case 'prayer':
    case 'stone_golem':
    case 'orbital_laser':
    case 'siege_drone':
    case 'orbital_knight':
    case 'shuttle_dreadnought':
    case 'plasma_turret':
    case 'cyber_commander':
    case 'giant_hunter':
      return 'fire';
    case 'evacuation':
    case 'abnormal_lightning':
    case 'energy_storm':
    case 'drone_squad':
    case 'call_reserves':
    case 'cold_calculation':
    case 'jammer':
    case 'flashbang':
    case 'exo_squad':
    case 'emp_storm':
    case 'magnetic_anomaly':
    case 'spatial_shift':
    case 'neuro_jammer':
    case 'stealth_probe':
    case 'phase_scout':
      return 'sky';
    case 'terrible_disease':
    case 'plague':
    case 'parasite':
      return 'toxic';
    case 'old_wizard':
    case 'necromancer':
    case 'conjurer':
    case 'ball_lightning':
    case 'evil_spirit':
    case 'witch':
    case 'dark_veil':
    case 'hypnosis':
    case 'astral_hunter':
    case 'gravity_pulse':
    case 'cascade_breach':
    case 'synthetic_infiltrator':
    case 'scanner_hunter':
      return 'arcane';
    case 'great_terror':
    default:
      return 'crimson';
  }
}

interface TurnBannerState {
  key: string;
  title: string;
  subtitle?: string;
  side: CardSide | 'neutral';
}

type ActiveCampaignCutscene =
  | {
      kind: 'prologue';
      lines: CampaignDialogueLine[];
    }
  | {
      kind: 'world_prologue';
      lines: CampaignDialogueLine[];
    }
  | {
      kind: 'pre_battle';
      stage: CampaignStageConfig;
      lines: CampaignDialogueLine[];
    }
  | {
      kind: 'finale';
      lines: CampaignDialogueLine[];
    }
  | {
      kind: 'world_finale';
      lines: CampaignDialogueLine[];
    }
  | {
      kind: 'mid_battle_event';
      stage: CampaignStageConfig;
      title: string;
      kicker: string;
      lines: CampaignDialogueLine[];
    };

function hydrateSavedState(saved: GameState): GameState {
  const refreshCard = (c: CardDefinition): CardDefinition => {
    const fresh = getCardById(c.id);
    if (!fresh) return c;
    const savedArmor =
      typeof c.armor === 'number' && typeof fresh.armor === 'number'
        ? Math.min(fresh.armor, Math.max(0, c.armor))
        : fresh.armor;
    return savedArmor !== fresh.armor ? { ...fresh, armor: savedArmor } : { ...fresh };
  };

  const normalizedCampaign = saved.campaign
    ? {
        ...saved.campaign,
        chapterId: saved.campaign.chapterId ?? ('citadel' as CampaignChapterId),
      }
    : undefined;
  const savedStage = normalizedCampaign
    ? getCampaignStage(
        normalizedCampaign.side,
        normalizedCampaign.stageId,
        normalizedCampaign.chapterId
      )
    : undefined;
  const refreshedP1Hand = applyPlayerCardUpgrades(saved.player1.hand.map(refreshCard));
  let hydratedP1Selected = saved.player1.selectedCardIds;
  if (
    saved.phase === 'p1_select' &&
    savedStage?.mandatoryPlayerCardId &&
    refreshedP1Hand.some((c) => c.id === savedStage.mandatoryPlayerCardId) &&
    !hydratedP1Selected.includes(savedStage.mandatoryPlayerCardId)
  ) {
    hydratedP1Selected = [
      savedStage.mandatoryPlayerCardId,
      ...hydratedP1Selected,
    ].slice(0, 3);
  }

  return {
    ...saved,
    campaign: normalizedCampaign,
    training: saved.training,
    player1: {
      ...saved.player1,
      hand: refreshedP1Hand,
      discard: applyPlayerCardUpgrades(saved.player1.discard.map(refreshCard)),
      selectedCardIds: hydratedP1Selected,
      fatigueByCardId: saved.player1.fatigueByCardId ?? {},
    },
    player2: {
      ...saved.player2,
      hand: saved.player2.hand.map(refreshCard),
      discard: saved.player2.discard.map(refreshCard),
      fatigueByCardId: saved.player2.fatigueByCardId ?? {},
    },
    activeBattleQueue: saved.activeBattleQueue.map((bc) => {
      const baseRefreshed = refreshCard(bc.card);
      const refreshedCard =
        bc.owner === 'player1'
          ? applyCardUpgradeToDefinition(baseRefreshed)
          : baseRefreshed;
      const currentArmor =
        typeof bc.currentArmor === 'number'
          ? Math.min(refreshedCard.armor ?? 0, Math.max(0, bc.currentArmor))
          : refreshedCard.armor ?? 0;
      const currentDodge =
        typeof bc.currentDodge === 'number' ? bc.currentDodge : refreshedCard.dodge ?? 0;
      return {
        ...bc,
        card: refreshedCard,
        currentArmor,
        currentDodge,
        fatigueLevel: typeof bc.fatigueLevel === 'number' ? bc.fatigueLevel : 0,
      };
    }),
    battleFormat: saved.battleFormat ?? 'all_cards',
    botMemory: saved.botMemory ?? createInitialBotMemory(),
    predeployedAllies: saved.predeployedAllies
      ? applyPlayerCardUpgrades(saved.predeployedAllies.map(refreshCard))
      : undefined,
  };
}

function isActiveBattlePhase(phase: GamePhase): boolean {
  return (
    phase === 'p1_select' ||
    phase === 'pass_device' ||
    phase === 'p2_select' ||
    phase === 'ready_to_battle' ||
    phase === 'battle_resolving' ||
    phase === 'battle_ended'
  );
}

function GameApp() {
  const [userProfile, setUserProfile] = useState<UserProfile>(() =>
    loadUserProfile()
  );
  const [customDecks, setCustomDecks] = useState<CustomDecksMap>(() =>
    loadCustomDecks()
  );
  const [deckBuilderInitialSide, setDeckBuilderInitialSide] =
    useState<CardSide>('resistance');
  const [gameState, setGameState] = useState<GameState>(() =>
    createInitialGameState(
      'bot',
      'resistance',
      'dark_side',
      'all_cards',
      undefined,
      userProfile.nickname
    )
  );

  const [campaignProgress, setCampaignProgress] = useState<CampaignProgress>(() =>
    loadCampaignProgress()
  );
  const [selectedCampaignSide, setSelectedCampaignSide] =
    useState<CardSide>('resistance');
  const [selectedCampaignChapter, setSelectedCampaignChapter] =
    useState<CampaignChapterId>('citadel');
  const [campaignCutscene, setCampaignCutscene] =
    useState<ActiveCampaignCutscene | null>(null);
  const [hasSavedSession, setHasSavedSession] = useState<boolean>(false);
  const [savedGameLabel, setSavedGameLabel] = useState<string | undefined>(
    undefined
  );
  const { screenShake, mobileAutoFullscreen } = useGameSettings();
  const [showOnboarding, setShowOnboarding] = useState<boolean>(
    () => !hasStoredUserProfile()
  );
  const economy = useEconomy();
  const [lastCampaignCardGrant, setLastCampaignCardGrant] =
    useState<CampaignCardGrantResult | null>(null);
  const [lastBattleReward, setLastBattleReward] =
    useState<BattleEconomyRewardSummary | null>(null);
  const [rewardsHubOpen, setRewardsHubOpen] = useState<boolean>(false);
  const [pendingLevelUpReward, setPendingLevelUpReward] =
    useState<LevelUpRewardSummary | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState<boolean>(false);
  const [shopModal, setShopModal] = useState<{
    isOpen: boolean;
    tab: ShopTabId;
    petId?: string | null;
  }>({ isOpen: false, tab: 'cards', petId: null });
  const [isPetSelectorOpen, setIsPetSelectorOpen] = useState<boolean>(false);
  const [petBounceActive, setPetBounceActive] = useState<boolean>(false);
  const [petBurnActive, setPetBurnActive] = useState<boolean>(false);
  const [petEnemyShakeActive, setPetEnemyShakeActive] = useState<boolean>(false);
  const petBattle = usePetBattleController({
    equippedPetId: economy.equippedPetId,
  });
  const [isRulesOpen, setIsRulesOpen] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [mobileLogOpen, setMobileLogOpen] = useState<boolean>(false);
  const [autoPlay, setAutoPlay] = useState<boolean>(false);
  const [battleSpeed, setBattleSpeed] = useState<1 | 2>(1);
  const [isFlippingReveal, setIsFlippingReveal] = useState<boolean>(false);
  const [activeVfx, setActiveVfx] = useState<ActiveVfxData | null>(null);
  const [battlefieldShaking, setBattlefieldShaking] = useState<boolean>(false);
  const [cardCallouts, setCardCallouts] = useState<Record<string, CombatCallout>>({});
  const [wizardModalOpen, setWizardModalOpen] = useState<boolean>(false);
  const [necromancerModalOpen, setNecromancerModalOpen] = useState<boolean>(false);
  const [evacuationModalOpen, setEvacuationModalOpen] = useState<boolean>(false);
  const [coldCalcModalOpen, setColdCalcModalOpen] = useState<boolean>(false);
  const [conjurerModalOpen, setConjurerModalOpen] = useState<boolean>(false);
  const [surrenderModalOpen, setSurrenderModalOpen] = useState<boolean>(false);
  const [activeAnimation, setActiveAnimation] = useState<ActiveTurnAnimation | null>(null);
  const [turnBanner, setTurnBanner] = useState<TurnBannerState | null>(null);
  const [inspectModal, setInspectModal] = useState<CardInspectModalState | null>(null);
  const [dragDropStatus, setDragDropStatus] = useState<{
    isOver: boolean;
    card: CardDefinition | null;
  }>({ isOver: false, card: null });
  const [discardModal, setDiscardModal] = useState<{
    isOpen: boolean;
    title: string;
    cards: CardDefinition[];
  }>({
    isOpen: false,
    title: '',
    cards: [],
  });

  const [authStatus, setAuthStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [authError, setAuthError] = useState<string | null>(null);
  const [onlineLobbyModal, setOnlineLobbyModal] = useState<{
    isOpen: boolean;
    initialFormat: BattleFormat;
    initialSide: CardSide;
  }>({ isOpen: false, initialFormat: 'custom_15', initialSide: 'resistance' });
  const [onlineRoom, setOnlineRoom] = useState<OnlineRoomView | null>(null);
  const [onlineSyncMeta, setOnlineSyncMeta] = useState<{
    myLockedIn: boolean;
    opponentLockedIn: boolean;
    myNextRoundReady: boolean;
    opponentNextRoundReady: boolean;
    pendingChoice: OnlinePendingChoice | null;
  }>({
    myLockedIn: false,
    opponentLockedIn: false,
    myNextRoundReady: false,
    opponentNextRoundReady: false,
    pendingChoice: null,
  });

  const autoPlayTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({});
  const arenaRef = useRef<HTMLDivElement | null>(null);
  const battlefieldCenterRef = useRef<HTMLDivElement | null>(null);
  const animTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const calloutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const shakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petBounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petBurnTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const petEnemyShakeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastAnnouncedTurnRef = useRef<string>('');
  const prevBattleLogLenRef = useRef<number>(gameState.battleLog.length);
  const battleCardTypeStatsRef = useRef<{
    creature: number;
    magic: number;
    virus: number;
  }>({ creature: 0, magic: 0, virus: 0 });
  const gameStateRef = useRef<GameState>(gameState);
  gameStateRef.current = gameState;
  const pendingChoiceModalOpenedRef = useRef<string | null>(null);
  const returnToOnlineLobbyAfterDeckRef = useRef<boolean>(false);

  const clearAnimationTimers = () => {
    animTimersRef.current.forEach((t) => clearTimeout(t));
    animTimersRef.current = [];
    if (flipTimerRef.current) {
      clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    if (calloutTimerRef.current) {
      clearTimeout(calloutTimerRef.current);
      calloutTimerRef.current = null;
    }
    if (shakeTimerRef.current) {
      clearTimeout(shakeTimerRef.current);
      shakeTimerRef.current = null;
    }
  };

  useEffect(() => {
    setOnAccountBundleUpdated((bundle) => {
      setUserProfile(bundle.profile);
      setCustomDecks(bundle.customDecks);
      setCampaignProgress(bundle.campaignProgress);
      setShowOnboarding(false);
    });
    return () => {
      setOnAccountBundleUpdated(null);
      clearAnimationTimers();
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      if (petBounceTimerRef.current) clearTimeout(petBounceTimerRef.current);
      if (petBurnTimerRef.current) clearTimeout(petBurnTimerRef.current);
      if (petEnemyShakeTimerRef.current) clearTimeout(petEnemyShakeTimerRef.current);
    };
  }, []);

  // Automatically enter fullscreen & collapse address bar on mobile screen tap
  useEffect(() => {
    if (!mobileAutoFullscreen) return;
    return setupMobileAutoFullscreenOnTap();
  }, [mobileAutoFullscreen]);

  // Resolve exact dodge / armor-break callouts & SFX when probabilistic dodge resolves in battle
  useEffect(() => {
    const prevLen = prevBattleLogLenRef.current;
    const nextLen = gameState.battleLog.length;
    prevBattleLogLenRef.current = nextLen;

    if (
      nextLen <= prevLen ||
      (gameState.phase !== 'battle_resolving' && gameState.phase !== 'battle_ended')
    ) {
      return;
    }

    const addedLogs = gameState.battleLog.slice(prevLen);
    const hasDodge = addedLogs.some((l) => l.type === 'dodge');
    if (!hasDodge && !addedLogs.some((l) => (l.targetCard && (l.type === 'destroy' || l.type === 'armor_break')))) {
      return;
    }

    const dodgeUpdates: Record<string, CombatCallout> = {};
    const stamp = Date.now();

    addedLogs.forEach((entry) => {
      if (!entry.targetCard) return;
      const targetName = entry.targetCard.name;
      const matched = gameState.activeBattleQueue.find(
        (c) =>
          c.card.name === targetName &&
          c.card.side === entry.targetCard?.side
      );
      if (!matched) return;

      if (entry.type === 'dodge') {
        dodgeUpdates[matched.instanceId] = {
          key: `${matched.instanceId}-dodge-${stamp}`,
          text: 'УКЛОНЕНИЕ!',
          tone: 'shield',
        };
      } else if ((matched.card.dodge ?? 0) > 0 && entry.type === 'destroy') {
        dodgeUpdates[matched.instanceId] = {
          key: `${matched.instanceId}-hit-${stamp}`,
          text: 'УНИЧТОЖЕН',
          tone: 'danger',
        };
      } else if ((matched.card.dodge ?? 0) > 0 && entry.type === 'armor_break') {
        dodgeUpdates[matched.instanceId] = {
          key: `${matched.instanceId}-armor-${stamp}`,
          text: matched.currentArmor <= 0 ? 'БРОНЯ ПРОБИТА!' : 'БРОНЯ -1',
          tone: 'debuff',
        };
      }
    });

    if (Object.keys(dodgeUpdates).length > 0) {
      const speedFactor = battleSpeed === 2 ? 0.55 : 1;
      setCardCallouts((prev) => ({ ...prev, ...dodgeUpdates }));
      if (calloutTimerRef.current) clearTimeout(calloutTimerRef.current);
      calloutTimerRef.current = setTimeout(() => {
        setCardCallouts({});
      }, Math.round(980 * speedFactor));
    }
  }, [gameState.battleLog, gameState.phase, gameState.activeBattleQueue, battleSpeed]);

  // Preload & decode active match cards (instant no-op when already warmed up on startup)
  useEffect(() => {
    if (!isActiveBattlePhase(gameState.phase)) return;
    preloadMatchCards([
      ...gameState.player1.hand,
      ...gameState.player2.hand,
      ...gameState.player1.discard,
      ...gameState.player2.discard,
    ]);
  }, [
    gameState.phase,
    gameState.roundNumber,
    gameState.player1.hand.length,
    gameState.player2.hand.length,
  ]);

  // Synchronize adaptive atmospheric soundtrack with the active game phase, cutscene, and battle tension
  useEffect(() => {
    let targetScene: AmbientScene = 'menu';

    if (campaignCutscene) {
      targetScene = 'cutscene';
    } else if (
      gameState.phase === 'menu' ||
      gameState.phase === 'deck_builder' ||
      gameState.phase === 'encyclopedia' ||
      gameState.phase === 'emulator' ||
      gameState.phase === 'campaign_select' ||
      gameState.phase === 'training_select' ||
      gameState.phase === 'game_over'
    ) {
      targetScene = 'menu';
    } else if (gameState.phase === 'campaign_map') {
      targetScene = 'campaign_map';
    } else if (
      gameState.phase === 'p1_select' ||
      gameState.phase === 'pass_device' ||
      gameState.phase === 'p2_select' ||
      gameState.phase === 'ready_to_battle'
    ) {
      targetScene = 'battle_prep';
    } else if (
      gameState.phase === 'battle_resolving' ||
      gameState.phase === 'battle_ended'
    ) {
      const stageMeta = gameState.campaign
        ? getCampaignStage(
            gameState.campaign.side,
            gameState.campaign.stageId,
            gameState.campaign.chapterId ?? 'citadel'
          )
        : undefined;
      const isBossStage =
        stageMeta?.milestoneTag === 'boss' || stageMeta?.milestoneTag === 'demon';
      const isLateRound = gameState.roundNumber >= MAX_BATTLE_ROUNDS - 2;
      targetScene = isBossStage || isLateRound ? 'battle_intense' : 'battle_combat';
    }

    sound.setScene(targetScene);
  }, [
    campaignCutscene,
    gameState.phase,
    gameState.roundNumber,
    gameState.campaign,
  ]);

  // Announce whose turn it is in the center of the screen at the start of each turn
  useEffect(() => {
    if (
      gameState.phase !== 'p1_select' &&
      gameState.phase !== 'p2_select' &&
      gameState.phase !== 'battle_resolving'
    ) {
      return;
    }

    if (gameState.phase === 'battle_resolving' && activeAnimation) {
      return;
    }

    let nextBanner: TurnBannerState | null = null;

    if (gameState.phase === 'p1_select') {
      const key = `${gameState.roundNumber}-p1_select`;
      if (lastAnnouncedTurnRef.current !== key) {
        nextBanner = {
          key,
          title: gameState.mode === 'bot' ? 'Ваш ход' : 'Ход Игрока 1',
          subtitle: `Бой #${gameState.roundNumber} · Выберите до ${Math.min(
            3,
            gameState.player1.hand.length
          )} карт`,
          side: gameState.player1.side,
        };
      }
    } else if (gameState.phase === 'p2_select') {
      const key = `${gameState.roundNumber}-p2_select`;
      if (lastAnnouncedTurnRef.current !== key) {
        nextBanner = {
          key,
          title: 'Ход Игрока 2',
          subtitle: `Бой #${gameState.roundNumber} · Выберите до ${Math.min(
            3,
            gameState.player2.hand.length
          )} карт`,
          side: gameState.player2.side,
        };
      }
    } else if (gameState.phase === 'battle_resolving') {
      const actor = gameState.activeBattleQueue[gameState.currentTurnIndex];
      if (actor) {
        const key = `${gameState.roundNumber}-battle-${gameState.currentTurnIndex}-${actor.instanceId}-${actor.card.id}`;
        if (lastAnnouncedTurnRef.current !== key) {
          const ownerTitle =
            actor.owner === 'player1'
              ? gameState.mode === 'bot'
                ? 'Ваш ход'
                : 'Ход Игрока 1'
              : gameState.mode === 'bot'
              ? 'Ход Бота'
              : 'Ход Игрока 2';
          nextBanner = {
            key,
            title: ownerTitle,
            subtitle: `«${actor.card.name}» · ⚡${actor.currentInitiative}${actor.isHypnotized ? ' · ПОД ГИПНОЗОМ!' : ''}`,
            side: actor.card.side,
          };
        }
      }
    }

    if (nextBanner) {
      lastAnnouncedTurnRef.current = nextBanner.key;
      setTurnBanner(nextBanner);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = setTimeout(() => {
        setTurnBanner(null);
      }, 900);
    }
  }, [
    gameState.phase,
    gameState.roundNumber,
    gameState.currentTurnIndex,
    gameState.mode,
    gameState.player1.side,
    gameState.player1.hand.length,
    gameState.player2.side,
    gameState.player2.hand.length,
    gameState.activeBattleQueue,
    activeAnimation,
  ]);

  // Check saved game on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed: GameState = JSON.parse(saved);
        if (isActiveBattlePhase(parsed.phase)) {
          setHasSavedSession(true);
          setSavedGameLabel(
            parsed.training
              ? `Тренировка · ${SIDE_NAMES[parsed.training.side]}`
              : parsed.campaign
              ? parsed.campaign.chapterId === 'world'
                ? `Мир · Этап ${parsed.campaign.stageId}`
                : `Этап ${parsed.campaign.stageId}`
              : parsed.battleFormat === 'custom_15'
              ? 'Битва'
              : 'Куча-мала'
          );
        }
      }
    } catch {
      // ignore
    }
  }, []);

  // Save active battle progress to localStorage whenever state updates (skip online matches)
  useEffect(() => {
    try {
      if (gameState.mode === 'pvp_online') {
        return;
      }
      if (isActiveBattlePhase(gameState.phase)) {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(gameState));
        setHasSavedSession(true);
        setSavedGameLabel(
          gameState.training
            ? `Тренировка · ${SIDE_NAMES[gameState.training.side]}`
            : gameState.campaign
            ? gameState.campaign.chapterId === 'world'
              ? `Мир · Этап ${gameState.campaign.stageId}`
              : `Этап ${gameState.campaign.stageId}`
            : gameState.battleFormat === 'custom_15'
            ? 'Битва'
            : 'Куча-мала'
        );
      } else if (gameState.phase === 'game_over') {
        localStorage.removeItem(LOCAL_STORAGE_KEY);
        setHasSavedSession(false);
        setSavedGameLabel(undefined);
      }
    } catch {
      // ignore
    }
  }, [gameState]);

  useEffect(() => {
    setCustomDecks(loadCustomDecks());
  }, [economy.unlockedCardIds]);

  function createInitialGameState(
    mode: GameMode,
    playerSide: CardSide,
    enemySideChoice: CardSide | 'random' = playerSide === 'resistance'
      ? 'dark_side'
      : 'resistance',
    battleFormat: BattleFormat = 'all_cards',
    decksOverride?: CustomDecksMap,
    playerNickname?: string
  ): GameState {
    const allSides: CardSide[] = ['resistance', 'dark_side', 'cyber_aliens'];
    const isHiddenRandom = enemySideChoice === 'random' && mode === 'bot';
    const p2Side: CardSide =
      enemySideChoice === 'random'
        ? allSides[Math.floor(Math.random() * allSides.length)]
        : enemySideChoice;
    const activeDecks = decksOverride ?? customDecks;
    const liveEconomy = loadEconomyState();

    const p1Cards = applyPlayerCardUpgrades(
      battleFormat === 'custom_15'
        ? resolveDeckCardsFromIds(playerSide, activeDecks[playerSide])
        : getCardsBySide(playerSide).filter((c) => isCardUnlocked(liveEconomy, c.id)),
      liveEconomy
    );

    const p2Cards =
      battleFormat === 'custom_15'
        ? mode === 'bot'
          ? getRandomDeckCards(p2Side)
          : resolveDeckCardsFromIds(p2Side, activeDecks[p2Side])
        : getCardsBySide(p2Side);

    const resolvedName =
      playerNickname ??
      (typeof userProfile !== 'undefined' ? userProfile.nickname : undefined) ??
      'Командир';

    const player1: PlayerState = {
      id: 'player1',
      name: `${resolvedName} (${SIDE_NAMES[playerSide]})`,
      side: playerSide,
      isBot: false,
      hand: p1Cards,
      discard: [],
      selectedCardIds: [],
      fatigueByCardId: {},
    };

    const player2: PlayerState = {
      id: 'player2',
      name:
        mode === 'bot'
          ? isHiddenRandom
            ? 'Бот (Случайный враг)'
            : `Бот (${SIDE_NAMES[p2Side]})`
          : `Игрок 2 (${SIDE_NAMES[p2Side]})`,
      side: p2Side,
      isBot: mode === 'bot',
      hand: p2Cards,
      discard: [],
      selectedCardIds: [],
      fatigueByCardId: {},
    };

    const startLabel =
      battleFormat === 'custom_15'
        ? `Режим «Битва» (${p1Cards.length} на ${p2Cards.length}${
            mode === 'bot' ? ', у ИИ случайная колода' : ''
          }). Раунд 1. Цель — истощить руку соперника!`
        : `Режим «Куча-мала» (${p1Cards.length} на ${p2Cards.length}, все карты рас). Раунд 1. Цель — истощить руку соперника!`;

    const initialLogs = [createLogEntry('info', startLabel)];
    if (isHiddenRandom) {
      initialLogs.push(
        createLogEntry(
          'info',
          'Сторона противника скрыта до начала 1-го боя!'
        )
      );
    }

    return {
      mode,
      battleFormat,
      phase: 'menu',
      roundNumber: 1,
      player1,
      player2,
      activeBattleQueue: [],
      currentTurnIndex: 0,
      battleLog: initialLogs,
      winner: null,
      historyRoundsCount: 0,
      botMemory: createInitialBotMemory(),
      isEnemySideHidden: isHiddenRandom,
      wasRandomEnemy: isHiddenRandom,
    };
  }

  function createCampaignGameState(stage: CampaignStageConfig): GameState {
    const isP1Resistance = stage.side === 'resistance';
    const p2Side: CardSide = isP1Resistance ? 'dark_side' : 'resistance';
    const p1Cards = applyPlayerCardUpgrades(resolveCampaignCards(stage.playerCardIds));
    const p2Cards = resolveCampaignCards(stage.enemyCardIds);
    const predeployedAllies = applyPlayerCardUpgrades(
      resolveCampaignCards(stage.predeployedAllyCardIds ?? [])
    );
    const chapterId: CampaignChapterId = stage.chapterId ?? 'citadel';
    const mandatoryCard = stage.mandatoryPlayerCardId
      ? p1Cards.find((c) => c.id === stage.mandatoryPlayerCardId)
      : undefined;

    const player1: PlayerState = {
      id: 'player1',
      name: isP1Resistance ? 'Сопротивление' : 'Тёмная сторона',
      side: stage.side,
      isBot: false,
      hand: p1Cards,
      discard: [],
      selectedCardIds: mandatoryCard ? [mandatoryCard.id] : [],
      fatigueByCardId: {},
    };

    const player2: PlayerState = {
      id: 'player2',
      name: stage.enemyName,
      side: p2Side,
      isBot: true,
      hand: p2Cards,
      discard: [],
      selectedCardIds: [],
      fatigueByCardId: {},
    };

    const predeployedNames = predeployedAllies.map((c) => `«${c.name}»`).join(', ');
    const introLog = mandatoryCard
      ? `${chapterId === 'world' ? 'Карта мира' : 'Кампания'} · Этап ${stage.id}: «${stage.title}». Обязательный специалист «${mandatoryCard.name}» закреплён в 1-м слоте — берегите его!`
      : predeployedAllies.length > 0
      ? `${chapterId === 'world' ? 'Карта мира' : 'Кампания'} · Этап ${stage.id}: «${stage.title}». На столе уже выставлены союзники (${predeployedNames}) — добавьте карту из руки для синергии. Выжившие союзники остаются на столе и не уходят в руку!`
      : `${chapterId === 'world' ? 'Карта мира' : 'Кампания'} · Этап ${stage.id}: «${stage.title}». Раунд 1. Цель — истощить руку соперника!`;

    return {
      mode: 'bot',
      phase: 'p1_select',
      roundNumber: 1,
      player1,
      player2,
      activeBattleQueue: [],
      currentTurnIndex: 0,
      battleLog: [createLogEntry('info', introLog)],
      winner: null,
      historyRoundsCount: 0,
      campaign: {
        side: stage.side,
        chapterId,
        stageId: stage.id,
      },
      botMemory: createInitialBotMemory(),
      predeployedAllies: predeployedAllies.length > 0 ? predeployedAllies : undefined,
    };
  }

  function createTrainingGameState(side: CardSide): GameState {
    const curriculum = getTrainingCurriculum(side);
    const p1Cards = applyPlayerCardUpgrades(resolveTrainingCards(curriculum.playerCardIds));
    const p2Cards = resolveTrainingCards(curriculum.enemyCardIds);

    const player1: PlayerState = {
      id: 'player1',
      name: curriculum.factionName,
      side: curriculum.side,
      isBot: false,
      hand: p1Cards,
      discard: [],
      selectedCardIds: [],
      fatigueByCardId: {},
    };

    const player2: PlayerState = {
      id: 'player2',
      name: curriculum.enemyName,
      side: curriculum.enemySide,
      isBot: true,
      hand: p2Cards,
      discard: [],
      selectedCardIds: [],
      fatigueByCardId: {},
    };

    return {
      mode: 'bot',
      phase: 'p1_select',
      roundNumber: 1,
      player1,
      player2,
      activeBattleQueue: [],
      currentTurnIndex: 0,
      battleLog: [
        createLogEntry(
          'info',
          `Тренировочная база · ${curriculum.factionName}. Наставник: ${curriculum.mentorName}. Изучите связки и истощите руку учебного отряда соперника!`
        ),
      ],
      winner: null,
      historyRoundsCount: 0,
      training: {
        side,
        introCompleted: false,
        introStep: 0,
      },
      botMemory: createInitialBotMemory(),
    };
  }

  const getActiveCampaignStage = (
    state: GameState = gameState
  ): CampaignStageConfig | undefined =>
    state.campaign
      ? getCampaignStage(
          state.campaign.side,
          state.campaign.stageId,
          state.campaign.chapterId ?? 'citadel'
        )
      : undefined;

  const getLostMandatorySpecialistName = (state: GameState): string | null => {
    const stage = getActiveCampaignStage(state);
    const mandatoryId = stage?.mandatoryPlayerCardId;
    if (!mandatoryId) return null;
    const inDiscard = state.player1.discard.find((c) => c.id === mandatoryId);
    if (inDiscard) return inDiscard.name;
    const destroyedOnField = state.activeBattleQueue.find(
      (c) =>
        c.owner === 'player1' && c.card.id === mandatoryId && c.isDestroyed
    );
    if (destroyedOnField) return destroyedOnField.card.name;
    return null;
  };

  const triggerPetCardBounce = () => {
    if (petBounceTimerRef.current) {
      clearTimeout(petBounceTimerRef.current);
    }
    setPetBounceActive(true);
    petBounceTimerRef.current = setTimeout(() => {
      setPetBounceActive(false);
    }, 1150);
  };

  const triggerPetEnemyBurn = () => {
    if (petBurnTimerRef.current) {
      clearTimeout(petBurnTimerRef.current);
    }
    setPetBurnActive(true);
    petBurnTimerRef.current = setTimeout(() => {
      setPetBurnActive(false);
    }, 2650);
  };

  const triggerPetEnemyShake = () => {
    if (petEnemyShakeTimerRef.current) {
      clearTimeout(petEnemyShakeTimerRef.current);
    }
    setPetEnemyShakeActive(true);
    petEnemyShakeTimerRef.current = setTimeout(() => {
      setPetEnemyShakeActive(false);
    }, 480);
  };

  const resetBattleTransientUi = () => {
    clearAnimationTimers();
    if (petBounceTimerRef.current) {
      clearTimeout(petBounceTimerRef.current);
      petBounceTimerRef.current = null;
    }
    if (petBurnTimerRef.current) {
      clearTimeout(petBurnTimerRef.current);
      petBurnTimerRef.current = null;
    }
    if (petEnemyShakeTimerRef.current) {
      clearTimeout(petEnemyShakeTimerRef.current);
      petEnemyShakeTimerRef.current = null;
    }
    setPetBounceActive(false);
    setPetBurnActive(false);
    setPetEnemyShakeActive(false);
    petBattle.clearActiveEffect();
    setActiveAnimation(null);
    setActiveVfx(null);
    setBattlefieldShaking(false);
    setCardCallouts({});
    setIsFlippingReveal(false);
    setInspectModal(null);
    setDragDropStatus({ isOver: false, card: null });
    lastAnnouncedTurnRef.current = '';
    setTurnBanner(null);
    setMobileLogOpen(false);
    setAutoPlay(false);
    setWizardModalOpen(false);
    setNecromancerModalOpen(false);
    setEvacuationModalOpen(false);
    setColdCalcModalOpen(false);
    setConjurerModalOpen(false);
    setSurrenderModalOpen(false);
    setLastCampaignCardGrant(null);
    setLastBattleReward(null);
  };

  const handleStartNewGame = (
    mode: GameMode,
    playerSide: CardSide,
    enemySideChoice: CardSide | 'random' = playerSide === 'resistance'
      ? 'dark_side'
      : 'resistance',
    battleFormat: BattleFormat = 'custom_15',
    decksOverride?: CustomDecksMap
  ) => {
    sound.playSelect();
    resetBattleTransientUi();
    battleCardTypeStatsRef.current = { creature: 0, magic: 0, virus: 0 };
    const freshState = createInitialGameState(
      mode,
      playerSide,
      enemySideChoice,
      battleFormat,
      decksOverride
    );
    freshState.phase = 'p1_select';
    setGameState(freshState);
  };

  const handleStartCampaignStage = (stage: CampaignStageConfig) => {
    sound.playSelect();
    resetBattleTransientUi();
    battleCardTypeStatsRef.current = { creature: 0, magic: 0, virus: 0 };
    setCampaignCutscene(null);
    setSelectedCampaignSide(stage.side);
    setSelectedCampaignChapter(stage.chapterId ?? 'citadel');
    setGameState(createCampaignGameState(stage));
  };

  const handleRequestCampaignStage = (stage: CampaignStageConfig) => {
    sound.playSelect();
    setSelectedCampaignSide(stage.side);
    setSelectedCampaignChapter(stage.chapterId ?? 'citadel');
    if (stage.preBattleDialogue && stage.preBattleDialogue.length > 0) {
      setCampaignCutscene({
        kind: 'pre_battle',
        stage,
        lines: stage.preBattleDialogue,
      });
    } else {
      handleStartCampaignStage(stage);
    }
  };

  const handleOpenPrologueCutscene = () => {
    sound.playSelect();
    const isDarkSide = selectedCampaignSide === 'dark_side';
    if (selectedCampaignChapter === 'world') {
      setCampaignCutscene({
        kind: 'world_prologue',
        lines: isDarkSide ? DARK_WORLD_PROLOGUE_DIALOGUE : WORLD_PROLOGUE_DIALOGUE,
      });
    } else {
      setCampaignCutscene({
        kind: 'prologue',
        lines: isDarkSide ? DARK_PROLOGUE_DIALOGUE : RESISTANCE_PROLOGUE_DIALOGUE,
      });
    }
  };

  const handleOpenFinaleCutscene = () => {
    sound.playSelect();
    const activeSide =
      gameState.phase === 'campaign_map'
        ? selectedCampaignSide
        : gameState.campaign?.side ?? selectedCampaignSide;
    const activeChapter =
      gameState.phase === 'campaign_map'
        ? selectedCampaignChapter
        : gameState.campaign?.chapterId ?? selectedCampaignChapter;
    const isDarkSide = activeSide === 'dark_side';
    if (activeChapter === 'world') {
      setCampaignCutscene({
        kind: 'world_finale',
        lines: isDarkSide ? DARK_WORLD_FINALE_DIALOGUE : WORLD_FINALE_DIALOGUE,
      });
    } else {
      setCampaignCutscene({
        kind: 'finale',
        lines: isDarkSide ? DARK_FINALE_DIALOGUE : RESISTANCE_FINALE_DIALOGUE,
      });
    }
  };

  const markPrologueSeen = () => {
    setCampaignProgress((prev) => {
      if (selectedCampaignSide === 'dark_side') {
        if (prev.hasSeenDarkPrologue) return prev;
        const updated: CampaignProgress = {
          ...prev,
          hasSeenDarkPrologue: true,
        };
        saveCampaignProgress(updated);
        return updated;
      }
      if (prev.hasSeenResistancePrologue) return prev;
      const updated: CampaignProgress = {
        ...prev,
        hasSeenResistancePrologue: true,
      };
      saveCampaignProgress(updated);
      return updated;
    });
  };

  const markWorldPrologueSeen = () => {
    setCampaignProgress((prev) => {
      if (selectedCampaignSide === 'dark_side') {
        if (prev.hasSeenDarkWorldPrologue) return prev;
        const updated: CampaignProgress = {
          ...prev,
          hasSeenDarkWorldPrologue: true,
        };
        saveCampaignProgress(updated);
        return updated;
      }
      if (prev.hasSeenWorldPrologue) return prev;
      const updated: CampaignProgress = {
        ...prev,
        hasSeenWorldPrologue: true,
      };
      saveCampaignProgress(updated);
      return updated;
    });
  };

  const handleSelectCampaignChapter = (chapterId: CampaignChapterId) => {
    sound.playSelect();
    setSelectedCampaignChapter(chapterId);
    const hasSeenWorld =
      selectedCampaignSide === 'dark_side'
        ? campaignProgress.hasSeenDarkWorldPrologue
        : campaignProgress.hasSeenWorldPrologue;
    if (
      chapterId === 'world' &&
      isWorldCampaignUnlocked(campaignProgress, selectedCampaignSide) &&
      !hasSeenWorld
    ) {
      setCampaignCutscene({
        kind: 'world_prologue',
        lines:
          selectedCampaignSide === 'dark_side'
            ? DARK_WORLD_PROLOGUE_DIALOGUE
            : WORLD_PROLOGUE_DIALOGUE,
      });
    }
  };

  const handleResetAllCampaigns = () => {
    sound.playSelect();
    resetBattleTransientUi();
    const activeSide = selectedCampaignSide;
    const freshProgress = resetAllCampaignProgress();
    setCampaignProgress(freshProgress);
    setSelectedCampaignSide(activeSide);
    setSelectedCampaignChapter('citadel');
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed: GameState = JSON.parse(saved);
        if (parsed.campaign) {
          localStorage.removeItem(LOCAL_STORAGE_KEY);
          setHasSavedSession(false);
          setSavedGameLabel(undefined);
        }
      }
    } catch {
      // ignore
    }
    setGameState({
      ...createInitialGameState(
        'bot',
        activeSide,
        activeSide === 'resistance' ? 'dark_side' : 'resistance',
        'all_cards'
      ),
      phase: 'campaign_map',
    });
    setCampaignCutscene({
      kind: 'prologue',
      lines:
        activeSide === 'dark_side'
          ? DARK_PROLOGUE_DIALOGUE
          : RESISTANCE_PROLOGUE_DIALOGUE,
    });
  };

  const handleOpenCampaign = () => {
    sound.playSelect();
    resetBattleTransientUi();
    setCampaignCutscene(null);
    setGameState((prev) => ({
      ...prev,
      phase: 'campaign_select',
    }));
  };

  const handleOpenTraining = () => {
    sound.playSelect();
    resetBattleTransientUi();
    setCampaignCutscene(null);
    setGameState((prev) => ({
      ...prev,
      phase: 'training_select',
    }));
  };

  const handleOpenEncyclopedia = () => {
    sound.playSelect();
    resetBattleTransientUi();
    setCampaignCutscene(null);
    setGameState((prev) => ({
      ...prev,
      phase: 'encyclopedia',
    }));
  };

  const handleStartTraining = (side: CardSide) => {
    sound.playSelect();
    resetBattleTransientUi();
    battleCardTypeStatsRef.current = { creature: 0, magic: 0, virus: 0 };
    setCampaignCutscene(null);
    setGameState(createTrainingGameState(side));
  };

  const handleTrainingIntroStep = (nextStep: number) => {
    setGameState((prev) => {
      if (!prev.training) return prev;
      return {
        ...prev,
        training: {
          ...prev.training,
          introStep: nextStep,
        },
      };
    });
  };

  const handleTrainingCompleteIntro = () => {
    setGameState((prev) => {
      if (!prev.training) return prev;
      return {
        ...prev,
        training: {
          ...prev.training,
          introCompleted: true,
        },
      };
    });
  };

  const handleStageRecommendedCombo = (cardIds: string[]) => {
    setGameState((prev) => {
      if (prev.phase !== 'p1_select') return prev;
      const handIdSet = new Set(prev.player1.hand.map((c) => c.id));
      const validIds = cardIds
        .filter((id) => handIdSet.has(id))
        .slice(0, 3);
      return {
        ...prev,
        training: prev.training
          ? { ...prev.training, introCompleted: true }
          : prev.training,
        player1: {
          ...prev.player1,
          selectedCardIds: validIds,
        },
      };
    });
  };

  const handleOpenEmulator = () => {
    sound.playSelect();
    resetBattleTransientUi();
    setCampaignCutscene(null);
    setIsSettingsOpen(false);
    setGameState((prev) => ({
      ...prev,
      phase: 'emulator',
    }));
  };

  const handleSaveUserProfile = (updated: UserProfile) => {
    const saved = saveUserProfile(updated);
    setUserProfile(saved);
  };

  const handleResetAllProgress = () => {
    resetBattleTransientUi();
    setCampaignCutscene(null);
    setShopModal((prev) => ({ ...prev, isOpen: false, petId: null }));
    setRewardsHubOpen(false);
    setPendingLevelUpReward(null);
    battleCardTypeStatsRef.current = { creature: 0, magic: 0, virus: 0 };
    setIsPetSelectorOpen(false);
    setIsProfileOpen(false);
    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    } catch {
      // ignore
    }
    setHasSavedSession(false);
    setSavedGameLabel(undefined);

    if (getAuthToken()) {
      void resetAccountOnServerApi().then((bundle) => {
        if (!bundle) return;
        setUserProfile(bundle.profile);
        setCustomDecks(bundle.customDecks);
        setCampaignProgress(bundle.campaignProgress);
        setSelectedCampaignSide('resistance');
        setSelectedCampaignChapter('citadel');
        setGameState(
          createInitialGameState(
            'bot',
            'resistance',
            'dark_side',
            'all_cards',
            bundle.customDecks,
            bundle.profile.nickname
          )
        );
      });
      return;
    }

    const freshProfile = resetUserProfile();
    setUserProfile(freshProfile);
    resetEconomyState();
    const freshDecks = resetCustomDecks();
    setCustomDecks(freshDecks);
    const freshProgress = resetAllCampaignProgress();
    setCampaignProgress(freshProgress);
    setSelectedCampaignSide('resistance');
    setSelectedCampaignChapter('citadel');
    setGameState(
      createInitialGameState(
        'bot',
        'resistance',
        'dark_side',
        'all_cards',
        freshDecks,
        freshProfile.nickname
      )
    );
  };

  const handleAuthenticated = (bundle: AccountBundleClient) => {
    setShowOnboarding(false);
    setUserProfile(bundle.profile);
    setCustomDecks(bundle.customDecks);
    setCampaignProgress(bundle.campaignProgress);
    setSelectedCampaignSide('resistance');
    setSelectedCampaignChapter('citadel');
    setAuthError(null);
    setAuthStatus('ready');
    setGameState(
      createInitialGameState(
        'bot',
        'resistance',
        'dark_side',
        'all_cards',
        bundle.customDecks,
        bundle.profile.nickname
      )
    );
    onlineClient.connect();
  };

  const bootstrapAutoAuth = async () => {
    setAuthError(null);
    try {
      const bundle = await initAutoSession();
      handleAuthenticated(bundle);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Не удалось подключиться к серверу игры'
      );
      setAuthStatus('error');
    }
  };

  useEffect(() => {
    void bootstrapAutoAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleLogout = async () => {
    sound.playUiClick();
    onlineClient.disconnect();
    await logoutSessionOnServer();
    resetBattleTransientUi();
    setOnlineRoom(null);
    setOnlineLobbyModal((prev) => ({ ...prev, isOpen: false }));
    setIsProfileOpen(false);
    setAuthStatus('loading');
    setGameState(createInitialGameState('bot', 'resistance', 'dark_side', 'all_cards'));
    await bootstrapAutoAuth();
  };

  const handleCompleteOnboarding = (created: UserProfile) => {
    const saved = saveUserProfile(created);
    setUserProfile(saved);
    setShowOnboarding(false);
  };

  const grantProfileXp = (amount: number) => {
    const detailed = awardProfileXpDetailed(userProfile, amount);
    setUserProfile(detailed.profile);
    if (detailed.gainedLevels.length > 0) {
      const lvlReward = grantCommanderLevelRewards(
        detailed.previousLevel,
        detailed.gainedLevels
      );
      if (lvlReward) {
        setPendingLevelUpReward(lvlReward);
      }
    }
  };

  const handleOpenDeckBuilder = (initialSide: CardSide = 'resistance') => {
    sound.playSelect();
    resetBattleTransientUi();
    setCampaignCutscene(null);
    setDeckBuilderInitialSide(initialSide);
    setGameState((prev) => ({
      ...prev,
      phase: 'deck_builder',
    }));
  };

  const handleSaveCustomDecks = (nextDecks: CustomDecksMap) => {
    const saved = saveCustomDecks(nextDecks);
    setCustomDecks(saved);
  };

  const handleSelectCampaignFaction = (side: CardSide) => {
    sound.playSelect();
    resetBattleTransientUi();
    setSelectedCampaignSide(side);
    setSelectedCampaignChapter('citadel');
    setGameState((prev) => ({
      ...prev,
      phase: 'campaign_map',
    }));
    const hasSeenPrologue =
      side === 'dark_side'
        ? campaignProgress.hasSeenDarkPrologue
        : campaignProgress.hasSeenResistancePrologue;
    if (!hasSeenPrologue) {
      setCampaignCutscene({
        kind: 'prologue',
        lines:
          side === 'dark_side'
            ? DARK_PROLOGUE_DIALOGUE
            : RESISTANCE_PROLOGUE_DIALOGUE,
      });
    }
  };

  const handleReturnToCampaignMap = () => {
    sound.playSelect();
    resetBattleTransientUi();
    setCampaignCutscene(null);
    if (gameState.campaign) {
      setSelectedCampaignSide(gameState.campaign.side);
      setSelectedCampaignChapter(gameState.campaign.chapterId ?? 'citadel');
    }
    setGameState((prev) => ({
      ...prev,
      phase: 'campaign_map',
    }));
  };

  const handleResumeGame = () => {
    sound.playSelect();
    resetBattleTransientUi();
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (isActiveBattlePhase(parsed.phase)) {
          const hydrated = hydrateSavedState(parsed);
          if (hydrated.campaign) {
            setSelectedCampaignSide(hydrated.campaign.side);
            setSelectedCampaignChapter(hydrated.campaign.chapterId ?? 'citadel');
          }
          setGameState(hydrated);
        }
      }
    } catch {
      // ignore
    }
  };

  const handleQuitToMenu = () => {
    sound.playSelect();
    resetBattleTransientUi();
    if (gameState.mode === 'pvp_online') {
      onlineClient.leaveRoom();
      setOnlineSyncMeta({
        myLockedIn: false,
        opponentLockedIn: false,
        myNextRoundReady: false,
        opponentNextRoundReady: false,
        pendingChoice: null,
      });
    }
    const shouldReopenLobby =
      gameState.phase === 'deck_builder' && returnToOnlineLobbyAfterDeckRef.current;
    returnToOnlineLobbyAfterDeckRef.current = false;
    setGameState((prev) => ({
      ...prev,
      phase: 'menu',
    }));
    if (shouldReopenLobby) {
      setOnlineLobbyModal((prev) => ({ ...prev, isOpen: true }));
    }
  };

  // Card selection in hand
  const toggleCardSelect = (playerId: 'player1' | 'player2', cardId: string) => {
    if (gameState.mode === 'pvp_online' && onlineSyncMeta.myLockedIn) {
      return;
    }
    const currentPlayer =
      playerId === 'player1' ? gameState.player1 : gameState.player2;
    const alreadySelected = currentPlayer.selectedCardIds.includes(cardId);
    const activeStage = getActiveCampaignStage();
    const isLockedMandatory =
      playerId === 'player1' &&
      activeStage?.mandatoryPlayerCardId === cardId &&
      alreadySelected;

    const activeTrainingLesson =
      playerId === 'player1' && gameState.training
        ? getTrainingRoundLesson(gameState.training.side, gameState.roundNumber)
        : undefined;
    const trainingAllowedIds = activeTrainingLesson
      ? activeTrainingLesson.recommendedPlayerCardIds.filter((id) =>
          currentPlayer.hand.some((c) => c.id === id)
        )
      : [];
    const isLockedOutByTraining =
      trainingAllowedIds.length > 0 && !trainingAllowedIds.includes(cardId);

    if (isLockedMandatory || isLockedOutByTraining) {
      sound.playUiClick();
      return;
    }

    const p1PredeployedNow =
      playerId === 'player1' ? gameState.predeployedAllies?.length ?? 0 : 0;
    const maxSelectableNow = Math.min(
      Math.max(0, 3 - p1PredeployedNow),
      currentPlayer.hand.length
    );

    if (alreadySelected) {
      sound.playCardUnstage();
    } else if (currentPlayer.selectedCardIds.length < maxSelectableNow) {
      sound.playCardStage();
    } else {
      sound.playUiClick();
    }

    setGameState((prev) => {
      const stageForPrev = getActiveCampaignStage(prev);
      const player = playerId === 'player1' ? prev.player1 : prev.player2;
      const isSelected = player.selectedCardIds.includes(cardId);

      if (
        playerId === 'player1' &&
        stageForPrev?.mandatoryPlayerCardId === cardId &&
        isSelected
      ) {
        return prev;
      }

      if (playerId === 'player1' && prev.training) {
        const lessonForPrev = getTrainingRoundLesson(
          prev.training.side,
          prev.roundNumber
        );
        const allowedForPrev = lessonForPrev
          ? lessonForPrev.recommendedPlayerCardIds.filter((id) =>
              player.hand.some((c) => c.id === id)
            )
          : [];
        if (allowedForPrev.length > 0 && !allowedForPrev.includes(cardId)) {
          return prev;
        }
      }

      let nextSelected: string[];
      if (isSelected) {
        nextSelected = player.selectedCardIds.filter((id) => id !== cardId);
      } else {
        const predeployedCount =
          playerId === 'player1' ? prev.predeployedAllies?.length ?? 0 : 0;
        const maxSelectable = Math.min(
          Math.max(0, 3 - predeployedCount),
          player.hand.length
        );
        if (player.selectedCardIds.length >= maxSelectable) {
          // Replace or ignore if already reached limit
          return prev;
        }
        nextSelected = [...player.selectedCardIds, cardId];
      }

      const updatedPlayer = {
        ...player,
        selectedCardIds: nextSelected,
      };

      return {
        ...prev,
        [playerId]: updatedPlayer,
      };
    });
  };

  const openHandCardInspect = (
    playerId: 'player1' | 'player2',
    card: CardDefinition,
    canSelect: boolean,
    ignoreFatigue = false,
    trainingLockNote?: string
  ) => {
    sound.playSelect();
    const rawFatigue = ignoreFatigue
      ? 0
      : (playerId === 'player1'
          ? gameState.player1.fatigueByCardId
          : gameState.player2.fatigueByCardId)?.[card.id] ?? 0;
    const stats =
      rawFatigue > 0 && !card.isSingleUse
        ? getFatiguedCardStats(card, rawFatigue)
        : null;
    setInspectModal({
      card,
      mode: canSelect ? 'hand_select' : 'inspect',
      ownerId: playerId,
      trainingLockNote,
      battleStatus: stats
        ? {
            currentRank: stats.rank,
            currentInitiative: stats.initiative,
            currentDodge: (card.dodge ?? 0) > 0 ? stats.dodge : undefined,
            fatigueLevel: stats.fatigueLevel,
            isDestroyed: false,
            isDisabled: false,
            isCancelled: false,
            protectedAgainst: [],
          }
        : undefined,
    });
  };

  const openBattleCardInspect = (bCard: BattleCard, ownerLabel: string) => {
    sound.playSelect();
    setInspectModal({
      card: bCard.card,
      mode: 'inspect',
      ownerId: bCard.owner,
      ownerLabel,
      battleStatus: {
        currentRank: bCard.currentRank,
        currentInitiative: bCard.currentInitiative,
        currentArmor: bCard.currentArmor,
        currentDodge: bCard.currentDodge,
        fatigueLevel: bCard.fatigueLevel,
        isDestroyed: bCard.isDestroyed,
        isDisabled: bCard.isDisabled,
        isCancelled: bCard.isCancelled,
        isHypnotized: bCard.isHypnotized,
        isEvacuated: bCard.isEvacuated,
        protectedAgainst: bCard.protectedAgainst,
      },
    });
  };

  const handleConfirmInspectSelection = () => {
    if (!inspectModal || inspectModal.mode !== 'hand_select' || !inspectModal.ownerId) {
      setInspectModal(null);
      return;
    }
    toggleCardSelect(inspectModal.ownerId, inspectModal.card.id);
    setInspectModal(null);
  };

  // Confirm selection for Player 1
  const handleP1Confirm = () => {
    sound.playSelect();
    setInspectModal(null);

    if (gameState.mode === 'pvp_online') {
      const selected = [...gameState.player1.selectedCardIds];
      setOnlineSyncMeta((prev) => ({ ...prev, myLockedIn: true }));
      onlineClient.lockSelection(selected);
      return;
    }

    setGameState((prev) => {
      if (prev.mode === 'bot') {
        const campaignStage = prev.campaign
          ? getCampaignStage(
              prev.campaign.side,
              prev.campaign.stageId,
              prev.campaign.chapterId ?? 'citadel'
            )
          : undefined;
        // Check if current campaign stage or training round has a scripted opening/round combo
        const trainingForcedIds = prev.training
          ? getTrainingScriptedBotCards(
              prev.training.side,
              prev.roundNumber,
              prev.player2.hand
            )
          : undefined;
        const forcedBotCardIds =
          trainingForcedIds ??
          campaignStage?.scriptedBotRounds?.[prev.roundNumber] ??
          (prev.roundNumber === 1 ? campaignStage?.firstRoundBotCardIds : undefined);
        // Bot selects cards using faction schemes, lookahead simulation & anti-repetition memory
        const botDecision = selectBotDecision(prev.player2, prev.player1, {
          roundNumber: prev.roundNumber,
          maxRounds: MAX_BATTLE_ROUNDS,
          memory: prev.botMemory,
          forcedCardIds: forcedBotCardIds,
          preferredSchemes: campaignStage?.preferredBotSchemes,
        });
        const updatedP2: PlayerState = {
          ...prev.player2,
          selectedCardIds: botDecision.cardIds,
        };

        return {
          ...prev,
          player2: updatedP2,
          botMemory: recordBotDecision(prev.botMemory, botDecision),
          phase: 'ready_to_battle',
          battleLog: [
            ...prev.battleLog,
            createLogEntry('info', `Игроки выбрали карты. Готовы к бою!`),
          ],
        };
      } else {
        // PvP local: Pass device to Player 2
        return {
          ...prev,
          phase: 'pass_device',
        };
      }
    });
  };

  // Confirm selection for Player 2 (in PvP local)
  const handleP2Confirm = () => {
    sound.playSelect();
    setInspectModal(null);
    setGameState((prev) => ({
      ...prev,
      phase: 'ready_to_battle',
      battleLog: [
        ...prev.battleLog,
        createLogEntry('info', `Оба игрока подтвердили выбор. Готовы к бою!`),
      ],
    }));
  };

  // Start Battle
  const handleStartBattle = () => {
    sound.playBattleStart();
    const totalFlippedCards =
      gameState.player1.selectedCardIds.length +
      gameState.player2.selectedCardIds.length;
    for (let i = 0; i < Math.min(6, totalFlippedCards); i++) {
      sound.playCardFlip(i);
    }
    setInspectModal(null);
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!prefersReducedMotion) {
      setIsFlippingReveal(true);
      if (flipTimerRef.current) clearTimeout(flipTimerRef.current);
      flipTimerRef.current = setTimeout(() => {
        setIsFlippingReveal(false);
      }, 760);
    }
    const stagedP1Cards = gameState.player1.selectedCardIds
      .map((id) => gameState.player1.hand.find((c) => c.id === id))
      .filter((c): c is CardDefinition => Boolean(c));
    for (const c of stagedP1Cards) {
      if (c.type === 'creature') battleCardTypeStatsRef.current.creature += 1;
      else if (c.type === 'magic') battleCardTypeStatsRef.current.magic += 1;
      else if (c.type === 'virus') battleCardTypeStatsRef.current.virus += 1;
    }
    setGameState((prev) => {
      // Find cards by selected IDs
      const p1Cards = prev.player1.selectedCardIds
        .map((id) => prev.player1.hand.find((c) => c.id === id)!)
        .filter(Boolean);

      const p2Cards = prev.player2.selectedCardIds
        .map((id) => prev.player2.hand.find((c) => c.id === id)!)
        .filter(Boolean);

      // Remove selected cards from hands temporarily (they are on battlefield)
      const newP1Hand = prev.player1.hand.filter(
        (c) => !prev.player1.selectedCardIds.includes(c.id)
      );
      const newP2Hand = prev.player2.hand.filter(
        (c) => !prev.player2.selectedCardIds.includes(c.id)
      );

      const queue = initializeBattleQueue(
        p1Cards,
        p2Cards,
        prev.predeployedAllies ?? [],
        prev.player1.fatigueByCardId ?? {},
        prev.player2.fatigueByCardId ?? {}
      );
      const nextBotMemory =
        prev.mode === 'bot'
          ? recordEnemyPlayedCards(
              prev.botMemory,
              p1Cards.map((c) => c.id)
            )
          : prev.botMemory;

      const wasEnemySideHidden = Boolean(prev.isEnemySideHidden);
      const revealedEnemyName = wasEnemySideHidden
        ? `Бот (${SIDE_NAMES[prev.player2.side]})`
        : prev.player2.name;
      const revealLogs = wasEnemySideHidden
        ? [
            createLogEntry(
              'reveal',
              `Противник раскрывает расу: ${SIDE_NAMES[prev.player2.side]}!`
            ),
          ]
        : [];

      return {
        ...prev,
        phase: 'battle_resolving',
        isEnemySideHidden: false,
        player1: {
          ...prev.player1,
          hand: newP1Hand,
        },
        player2: {
          ...prev.player2,
          name: revealedEnemyName,
          hand: newP2Hand,
        },
        botMemory: nextBotMemory,
        activeBattleQueue: queue,
        currentTurnIndex: 0,
        battleLog: [
          ...prev.battleLog,
          ...revealLogs,
          createLogEntry(
            'info',
            `--- БОЙ #${prev.roundNumber} НАЧАЛСЯ: Открыто карт: ${queue.length}. Сортировка по инициативе ⚡ ---`
          ),
        ],
      };
    });
  };

  const isNonActingCard = (c: BattleCard | undefined): boolean =>
    Boolean(c && (c.isDestroyed || c.isDisabled || c.isCancelled || c.isEvacuated));

  const isOneSideDefeatedOnField = (queue: BattleCard[]): boolean => {
    if (queue.length === 0) return false;
    const p1HasLive = queue.some(
      (c) => c.owner === 'player1' && !c.isDestroyed && !c.isEvacuated
    );
    const p2HasLive = queue.some(
      (c) => c.owner === 'player2' && !c.isDestroyed && !c.isEvacuated
    );
    return !p1HasLive || !p2HasLive;
  };

  const needsHumanInteractiveModal = (
    actor: BattleCard,
    queue: BattleCard[],
    p1State: PlayerState,
    p2State: PlayerState
  ): boolean => {
    if (actor.isDestroyed || actor.isDisabled || actor.isCancelled || actor.isEvacuated) {
      return false;
    }
    const ownerState = actor.owner === 'player1' ? p1State : p2State;
    if (ownerState.isBot) return false;

    if (actor.card.id === 'old_wizard') {
      return ownerState.hand.some((c) => c.type === 'magic');
    }
    if (actor.card.id === 'necromancer') {
      return ownerState.discard.some(
        (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
      );
    }
    if (actor.card.id === 'evacuation') {
      return queue.some(
        (c) =>
          c.owner === actor.owner &&
          !c.isDestroyed &&
          !c.isEvacuated &&
          c.instanceId !== actor.instanceId &&
          c.card.type === 'creature'
      );
    }
    if (actor.card.id === 'cold_calculation' || actor.card.id === 'spatial_shift') {
      return ownerState.hand.some((c) => c.type === 'creature');
    }
    if (actor.card.id === 'conjurer' || actor.card.id === 'quantum_constructor') {
      const summonIds =
        actor.card.id === 'quantum_constructor'
          ? ['sapper_drone', 'stealth_probe']
          : ['imp', 'evil_spirit'];
      return (
        getAvailableSummonOptions(
          summonIds,
          actor.owner,
          queue,
          ownerState.discard
        ).length > 0
      );
    }
    return false;
  };

  const resolveBotChoiceForCard = (
    actor: BattleCard,
    queue: BattleCard[],
    p1State: PlayerState,
    p2State: PlayerState
  ): {
    replacementCard?: CardDefinition;
    chosenReviveCard?: CardDefinition | null;
    chosenEvacuateCard?: CardDefinition | null;
    chosenSummonCard?: CardDefinition | null;
  } => {
    if (actor.isDestroyed || actor.isDisabled || actor.isCancelled || actor.isEvacuated) {
      return {};
    }
    if (actor.card.id === 'seer' || actor.card.id === 'artillerist') {
      return { replacementCard: getCardById('artillery') };
    }
    const ownerState = actor.owner === 'player1' ? p1State : p2State;
    const enemyState = actor.owner === 'player1' ? p2State : p1State;
    if (!ownerState.isBot) return {};

    if (actor.card.id === 'old_wizard') {
      const availableSpells = ownerState.hand.filter((c) => c.type === 'magic');
      if (availableSpells.length === 0) return {};
      return {
        replacementCard: selectBotSpellCard(
          ownerState.hand,
          queue,
          actor,
          ownerState,
          enemyState
        ),
      };
    }
    if (actor.card.id === 'necromancer') {
      const eligibleCreatures = ownerState.discard.filter(
        (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
      );
      if (eligibleCreatures.length === 0) return {};
      return {
        chosenReviveCard:
          selectBotReviveCard(ownerState.discard, ownerState.hand, enemyState) ?? null,
      };
    }
    if (actor.card.id === 'evacuation') {
      const eligibleTargets = queue.filter(
        (c) =>
          c.owner === actor.owner &&
          !c.isDestroyed &&
          !c.isEvacuated &&
          c.instanceId !== actor.instanceId &&
          c.card.type === 'creature'
      );
      if (eligibleTargets.length === 0) return { chosenEvacuateCard: null };
      return {
        chosenEvacuateCard:
          selectBotEvacuateCard(
            queue,
            actor.owner,
            actor.instanceId,
            ownerState,
            enemyState
          ) ?? null,
      };
    }
    if (actor.card.id === 'cold_calculation' || actor.card.id === 'spatial_shift') {
      const eligibleUnits = ownerState.hand.filter((c) => c.type === 'creature');
      if (eligibleUnits.length === 0) return {};
      return {
        replacementCard: selectBotColdCalculationCard(
          ownerState.hand,
          queue,
          actor,
          ownerState,
          enemyState
        ),
      };
    }
    if (actor.card.id === 'conjurer' || actor.card.id === 'quantum_constructor') {
      const summonIds =
        actor.card.id === 'quantum_constructor'
          ? ['sapper_drone', 'stealth_probe']
          : ['imp', 'evil_spirit'];
      const availableSummons = getAvailableSummonOptions(
        summonIds,
        actor.owner,
        queue,
        ownerState.discard
      );
      if (availableSummons.length === 0) return { chosenSummonCard: null };
      return {
        chosenSummonCard:
          selectBotConjurerSummon(
            availableSummons,
            queue,
            actor.owner,
            ownerState,
            enemyState
          ) ?? null,
      };
    }
    return {};
  };

  // Step resolution
  const handleStepResolution = (
    replacementForSeer?: CardDefinition,
    chosenReviveCard?: CardDefinition | null,
    chosenEvacuateCard?: CardDefinition | null,
    chosenSummonCard?: CardDefinition | null,
    audioAlreadyTriggered = false
  ) => {
    setGameState((prev) => {
      if (prev.phase !== 'battle_resolving') return prev;

      const stepResult = executeCardTurn(
        prev.currentTurnIndex,
        prev.activeBattleQueue,
        prev.player1,
        prev.player2,
        replacementForSeer,
        chosenReviveCard,
        chosenEvacuateCard,
        chosenSummonCard,
        { resolvePlayer1Card: (c) => applyCardUpgradeToDefinition(c) }
      );

      let workingQueue = stepResult.queue;
      let workingLogs = [...prev.battleLog, ...stepResult.logs];
      let workingP1Hand = stepResult.player1Hand;
      let workingP1Discard = stepResult.player1Discard;
      let workingP2Hand = stepResult.player2Hand;
      let workingP2Discard = stepResult.player2Discard;
      let endedEarly = stepResult.battleEndedEarly;

      // Fallback sound trigger when reduced motion or direct modal skip bypasses runAnimatedStep
      if (!audioAlreadyTriggered) {
        const actingCard =
          replacementForSeer ?? prev.activeBattleQueue[prev.currentTurnIndex]?.card;
        if (actingCard) {
          sound.playCardCombat(actingCard.id, 'full', {
            targetCount: 1,
            speedFactor: battleSpeed === 2 ? 0.55 : 1,
          });
        }
      }

      const wasDefeatedBeforeStep = isOneSideDefeatedOnField(prev.activeBattleQueue);

      // Automatically advance past any subsequent destroyed, disabled, cancelled, or evacuated cards
      let nextTurnIndex = stepResult.queueReorderedStayAtIndex
        ? prev.currentTurnIndex
        : prev.currentTurnIndex + 1;
      while (
        !endedEarly &&
        nextTurnIndex < workingQueue.length &&
        isNonActingCard(workingQueue[nextTurnIndex])
      ) {
        const skipResult = executeCardTurn(
          nextTurnIndex,
          workingQueue,
          { ...prev.player1, hand: workingP1Hand, discard: workingP1Discard },
          { ...prev.player2, hand: workingP2Hand, discard: workingP2Discard },
          undefined,
          undefined,
          undefined,
          undefined,
          { resolvePlayer1Card: (c) => applyCardUpgradeToDefinition(c) }
        );
        workingQueue = skipResult.queue;
        workingLogs = [...workingLogs, ...skipResult.logs];
        workingP1Hand = skipResult.player1Hand;
        workingP1Discard = skipResult.player1Discard;
        workingP2Hand = skipResult.player2Hand;
        workingP2Discard = skipResult.player2Discard;
        endedEarly = skipResult.battleEndedEarly;
        nextTurnIndex += 1;
      }

      // If one side has no live cards remaining on the battlefield, instantly play out
      // all remaining cards in initiative order (pausing only if a human player must make a modal choice).
      if (
        !endedEarly &&
        nextTurnIndex < workingQueue.length &&
        isOneSideDefeatedOnField(workingQueue)
      ) {
        if (!wasDefeatedBeforeStep) {
          workingLogs.push(
            createLogEntry(
              'info',
              '⚡ Одна из сторон разбита — оставшиеся карты разыгрываются мгновенно по инициативе!'
            )
          );
        }

        let safetySteps = 0;
        while (
          !endedEarly &&
          nextTurnIndex < workingQueue.length &&
          isOneSideDefeatedOnField(workingQueue) &&
          safetySteps < 60
        ) {
          safetySteps += 1;
          const actor = workingQueue[nextTurnIndex];
          if (!actor) break;

          const liveP1State: PlayerState = {
            ...prev.player1,
            hand: workingP1Hand,
            discard: workingP1Discard,
          };
          const liveP2State: PlayerState = {
            ...prev.player2,
            hand: workingP2Hand,
            discard: workingP2Discard,
          };

          if (
            !isNonActingCard(actor) &&
            needsHumanInteractiveModal(actor, workingQueue, liveP1State, liveP2State)
          ) {
            break;
          }

          const botChoice = isNonActingCard(actor)
            ? {}
            : resolveBotChoiceForCard(actor, workingQueue, liveP1State, liveP2State);

          const instantResult = executeCardTurn(
            nextTurnIndex,
            workingQueue,
            liveP1State,
            liveP2State,
            botChoice.replacementCard,
            botChoice.chosenReviveCard,
            botChoice.chosenEvacuateCard,
            botChoice.chosenSummonCard,
            { resolvePlayer1Card: (c) => applyCardUpgradeToDefinition(c) }
          );
          workingQueue = instantResult.queue;
          workingLogs = [...workingLogs, ...instantResult.logs];
          workingP1Hand = instantResult.player1Hand;
          workingP1Discard = instantResult.player1Discard;
          workingP2Hand = instantResult.player2Hand;
          workingP2Discard = instantResult.player2Discard;
          endedEarly = instantResult.battleEndedEarly;
          nextTurnIndex = instantResult.queueReorderedStayAtIndex
            ? nextTurnIndex
            : nextTurnIndex + 1;
        }
      }

      const isFinished = endedEarly || nextTurnIndex >= workingQueue.length;

      let nextPhase: GamePhase = 'battle_resolving';
      let finalP1Hand = workingP1Hand;
      let finalP1Discard = workingP1Discard;
      let finalP2Hand = workingP2Hand;
      let finalP2Discard = workingP2Discard;
      let finalPredeployedAllies = prev.predeployedAllies;
      let finalP1Fatigue = prev.player1.fatigueByCardId ?? {};
      let finalP2Fatigue = prev.player2.fatigueByCardId ?? {};
      const finalLogs = [...workingLogs];

      if (isFinished) {
        // Battle is complete! Finalize surviving cards returning to hand, destroyed to discard
        const result = finalizeBattle(
          workingQueue,
          { ...prev.player1, hand: workingP1Hand, discard: workingP1Discard },
          { ...prev.player2, hand: workingP2Hand, discard: workingP2Discard },
          endedEarly
        );

        finalP1Hand = result.p1Hand;
        finalP1Discard = result.p1Discard;
        finalP2Hand = result.p2Hand;
        finalP2Discard = result.p2Discard;
        finalPredeployedAllies = result.survivingPredeployed;
        finalP1Fatigue = updatePlayerFatigueAfterBattle(
          finalP1Hand,
          workingQueue,
          'player1',
          prev.player1.fatigueByCardId ?? {}
        );
        finalP2Fatigue = updatePlayerFatigueAfterBattle(
          finalP2Hand,
          workingQueue,
          'player2',
          prev.player2.fatigueByCardId ?? {}
        );
        nextPhase = 'battle_ended';

        const handSurvivorsCount = Math.max(
          0,
          result.survivors.length - result.survivingPredeployed.length
        );
        let summaryMsg = `Бой завершён! Выжившие карты (${handSurvivorsCount}) возвращаются в руку, уничтоженные (${result.destroyed.length}) отправлены в сброс.`;
        if (result.survivingPredeployed.length > 0) {
          const names = result.survivingPredeployed.map((c) => `«${c.name}»`).join(', ');
          summaryMsg += ` Союзники на столе (${names}) уцелели и остаются на поле (не уходят в руку).`;
        }
        if (result.singleUseConsumed && result.singleUseConsumed.length > 0) {
          const names = result.singleUseConsumed.map((c) => `«${c.name}»`).join(', ');
          summaryMsg += ` Одноразовые карты ${names} отправлены в сброс.`;
        }
        const fatiguedP1Names = finalP1Hand
          .filter((c) => (finalP1Fatigue[c.id] ?? 0) > 0)
          .map((c) => `«${c.name}» ×${finalP1Fatigue[c.id]}`);
        if (fatiguedP1Names.length > 0) {
          summaryMsg += ` Накоплена усталость: ${fatiguedP1Names.join(', ')}.`;
        }
        finalLogs.push(createLogEntry('info', summaryMsg));
      }

      return {
        ...prev,
        phase: nextPhase,
        activeBattleQueue: workingQueue,
        currentTurnIndex: nextTurnIndex,
        predeployedAllies: finalPredeployedAllies,
        player1: {
          ...prev.player1,
          hand: finalP1Hand,
          discard: finalP1Discard,
          fatigueByCardId: finalP1Fatigue,
        },
        player2: {
          ...prev.player2,
          hand: finalP2Hand,
          discard: finalP2Discard,
          fatigueByCardId: finalP2Fatigue,
        },
        battleLog: finalLogs,
        historyRoundsCount: isFinished
          ? prev.historyRoundsCount + 1
          : prev.historyRoundsCount,
      };
    });
  };

  // Compute visual choreography targets & trajectories for the acting card
  const getCardAnimationTargets = (
    sourceCard: BattleCard,
    effectiveCard: CardDefinition
  ): {
    impactTargetIds: string[];
    shieldTargetIds: string[];
    wizardStrippedOnlyIds: string[];
  } => {
    const queue = gameState.activeBattleQueue;
    const impactSet = new Set<string>();
    const shieldSet = new Set<string>();
    const wizardStrippedSet = new Set<string>();
    const strippedSourceIds = new Set<string>();
    const strippedTypes = new Set<string>();
    if (sourceCard.card.id === 'old_wizard') {
      strippedTypes.add('magic');
      queue
        .filter((c) => matchesFilter(c, { side: 'enemy' }, sourceCard))
        .forEach((cand) => {
          if (cand.protectedAgainst.includes('magic')) {
            wizardStrippedSet.add(cand.instanceId);
          }
        });
    }

    const isProtectedAfterStrip = (
      cand: BattleCard,
      threat: CardDefinition['type'],
      ignoreProt?: boolean
    ) => {
      if (ignoreProt) return false;
      if (strippedTypes.has(threat)) return false;
      return cand.protectedAgainst.includes(threat);
    };

    for (const eff of effectiveCard.effects) {
      if (
        eff.action === 'remove_protection' &&
        (eff.removeProtectionFromCardIds || eff.removeProtectionTypes)
      ) {
        eff.removeProtectionFromCardIds?.forEach((id) => strippedSourceIds.add(id));
        eff.removeProtectionTypes?.forEach((t) => strippedTypes.add(t));
        if (eff.target) {
          queue
            .filter((c) => matchesFilter(c, eff.target!, sourceCard))
            .forEach((cand) => {
              const hasStrippedType =
                Boolean(eff.removeProtectionTypes?.some((t) => cand.protectedAgainst.includes(t)));
              const hasStrippedShield =
                hasStrippedType ||
                Boolean(
                  cand.protectionSources?.some((s) => {
                    const srcId =
                      s.sourceCardId ??
                      queue.find((u) => u.instanceId === s.sourceInstanceId)?.card.id;
                    return srcId ? strippedSourceIds.has(srcId) : false;
                  })
                );
              if (hasStrippedShield) {
                impactSet.add(cand.instanceId);
              }
            });
        }
      } else if (eff.action === 'destroy' && (eff.target || eff.combinedTargets)) {
        const candidates = resolveEffectTargets(eff, sourceCard, queue);
        const ignoreProt =
          Boolean(eff.ignoreProtection) || effectiveCard.type === 'virus';
        candidates.forEach((cand) => {
          if (!isProtectedAfterStrip(cand, effectiveCard.type, ignoreProt)) {
            impactSet.add(cand.instanceId);
          }
        });
      } else if (eff.action === 'disable' && (eff.target || eff.combinedTargets)) {
        const candidates = resolveEffectTargets(eff, sourceCard, queue);
        candidates.forEach((cand) => {
          if (!isProtectedAfterStrip(cand, effectiveCard.type, eff.ignoreProtection)) {
            impactSet.add(cand.instanceId);
          }
        });
      } else if (eff.action === 'reduce_rank' && eff.target) {
        queue
          .filter((c) => matchesFilter(c, eff.target!, sourceCard))
          .forEach((cand) => {
            const remainingThreats =
              (strippedSourceIds.size > 0 || strippedTypes.size > 0) && cand.protectionSources
                ? cand.protectionSources
                    .filter((s) => {
                      if (strippedTypes.has(s.threat)) return false;
                      const srcId =
                        s.sourceCardId ??
                        queue.find((u) => u.instanceId === s.sourceInstanceId)?.card.id;
                      return !(srcId && strippedSourceIds.has(srcId));
                    })
                    .map((s) => s.threat)
                : cand.protectedAgainst.filter((t) => !strippedTypes.has(t));
            const isProtected =
              !eff.ignoreProtection && remainingThreats.includes(effectiveCard.type);
            if (!isProtected) {
              impactSet.add(cand.instanceId);
            }
          });
      } else if (eff.action === 'strip_armor' && (eff.target || eff.combinedTargets)) {
        const candidates = resolveEffectTargets(eff, sourceCard, queue);
        candidates.forEach((cand) => {
          if (
            !isProtectedAfterStrip(cand, effectiveCard.type, eff.ignoreProtection) &&
            cand.currentArmor > 0
          ) {
            impactSet.add(cand.instanceId);
          }
        });
      } else if (eff.action === 'hypnotize' && (eff.target || eff.combinedTargets)) {
        const candidates = resolveEffectTargets(eff, sourceCard, queue);
        candidates.forEach((cand) => {
          if (!isProtectedAfterStrip(cand, effectiveCard.type, eff.ignoreProtection)) {
            impactSet.add(cand.instanceId);
          }
        });
      } else if (eff.action === 'reduce_initiative' && (eff.target || eff.combinedTargets)) {
        const candidates = resolveEffectTargets(eff, sourceCard, queue);
        candidates.forEach((cand) => {
          if (!isProtectedAfterStrip(cand, effectiveCard.type, eff.ignoreProtection)) {
            impactSet.add(cand.instanceId);
          }
        });
      } else if (eff.action === 'cancel_ability' && eff.cancelCardId) {
        queue
          .filter(
            (c) =>
              !c.isDestroyed &&
              !c.isEvacuated &&
              (sourceCard.isHypnotized
                ? c.owner === sourceCard.owner && c.instanceId !== sourceCard.instanceId
                : c.owner !== sourceCard.owner) &&
              c.card.id === eff.cancelCardId
          )
          .forEach((cand) => impactSet.add(cand.instanceId));
      } else if (eff.action === 'cancel_ability' && (eff.target || eff.combinedTargets)) {
        const candidates = resolveEffectTargets(eff, sourceCard, queue);
        candidates.forEach((cand) => {
          if (!isProtectedAfterStrip(cand, effectiveCard.type, eff.ignoreProtection)) {
            impactSet.add(cand.instanceId);
          }
        });
      } else if (eff.action === 'protect' && eff.target) {
        queue
          .filter((c) => matchesFilter(c, eff.target!, sourceCard))
          .forEach((cand) => shieldSet.add(cand.instanceId));
      } else if (eff.action === 'restore_stats' && eff.target) {
        queue
          .filter((c) => matchesFilter(c, eff.target!, sourceCard))
          .forEach((cand) => shieldSet.add(cand.instanceId));
      } else if (eff.action === 'grant_dodge' && (eff.target || eff.combinedTargets)) {
        resolveEffectTargets(eff, sourceCard, queue).forEach((cand) =>
          shieldSet.add(cand.instanceId)
        );
      } else if (eff.action === 'reanimate_battle') {
        queue
          .filter(
            (c) =>
              c.isDestroyed &&
              !c.isEvacuated &&
              c.instanceId !== sourceCard.instanceId &&
              c.owner === sourceCard.owner &&
              (!eff.target?.types || eff.target.types.includes(c.card.type))
          )
          .forEach((cand) => shieldSet.add(cand.instanceId));
      }
    }

    const wizardStrippedOnlyIds = Array.from(wizardStrippedSet).filter(
      (id) => !impactSet.has(id)
    );
    wizardStrippedSet.forEach((id) => impactSet.add(id));

    return {
      impactTargetIds: Array.from(impactSet),
      shieldTargetIds: Array.from(shieldSet),
      wizardStrippedOnlyIds,
    };
  };

  const runAnimatedStep = (
    sourceCard: BattleCard,
    onImpactResolve: () => void,
    effectiveCardOverride?: CardDefinition,
    extraShieldCardId?: string
  ) => {
    const effectiveCard = effectiveCardOverride ?? sourceCard.card;
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion) {
      const reducedTargets = getCardAnimationTargets(sourceCard, effectiveCard);
      sound.playCardCombat(effectiveCard.id, 'full', {
        targetCount: Math.max(1, reducedTargets.impactTargetIds.length),
        speedFactor: 1,
      });
      onImpactResolve();
      return;
    }

    clearAnimationTimers();
    setTurnBanner(null);
    const isCenterCast =
      effectiveCard.type === 'magic' ||
      CENTER_CAST_CARD_IDS.has(effectiveCard.id) ||
      CENTER_CAST_CARD_IDS.has(sourceCard.card.id);

    const mode: 'arc_attack' | 'center_cast' = isCenterCast
      ? 'center_cast'
      : 'arc_attack';

    const { impactTargetIds, shieldTargetIds, wizardStrippedOnlyIds } =
      getCardAnimationTargets(sourceCard, effectiveCard);
    const wizardStrippedOnlySet = new Set(wizardStrippedOnlyIds);

    if (extraShieldCardId) {
      const allyTarget = gameState.activeBattleQueue.find(
        (c) =>
          c.owner === sourceCard.owner &&
          !c.isDestroyed &&
          !c.isEvacuated &&
          c.card.id === extraShieldCardId
      );
      if (allyTarget && !shieldTargetIds.includes(allyTarget.instanceId)) {
        shieldTargetIds.push(allyTarget.instanceId);
      }
    }

    const srcEl = cardRefs.current[sourceCard.instanceId];
    const srcRect = srcEl?.getBoundingClientRect();
    let style: React.CSSProperties = {};

    if (mode === 'center_cast') {
      const centerRect = battlefieldCenterRef.current?.getBoundingClientRect();
      let centerX = 0;
      let centerY = sourceCard.owner === 'player1' ? -135 : 135;
      if (srcRect && centerRect) {
        centerX =
          centerRect.left +
          centerRect.width / 2 -
          (srcRect.left + srcRect.width / 2);
        centerY =
          centerRect.top +
          centerRect.height / 2 -
          (srcRect.top + srcRect.height / 2);
      }
      style = {
        '--center-x': `${Math.round(centerX)}px`,
        '--center-y': `${Math.round(centerY)}px`,
      } as React.CSSProperties;
    } else {
      const activeTargets = gameState.activeBattleQueue.filter(
        (c) =>
          !c.isDestroyed &&
          !c.isEvacuated &&
          c.instanceId !== sourceCard.instanceId &&
          (sourceCard.isHypnotized ? c.owner === sourceCard.owner : c.owner !== sourceCard.owner)
      );

      let chosenTarget: BattleCard | undefined;
      if (impactTargetIds.length > 0) {
        const impactUnits = gameState.activeBattleQueue.filter(
          (c) =>
            !c.isDestroyed &&
            !c.isEvacuated &&
            c.instanceId !== sourceCard.instanceId &&
            impactTargetIds.includes(c.instanceId)
        );
        chosenTarget = impactUnits.sort(
          (a, b) =>
            Math.abs((a.slotIndex ?? 0) - (sourceCard.slotIndex ?? 0)) -
            Math.abs((b.slotIndex ?? 0) - (sourceCard.slotIndex ?? 0))
        )[0];
      }
      if (!chosenTarget) {
        chosenTarget =
          activeTargets.find(
            (c) => (c.slotIndex ?? 0) === (sourceCard.slotIndex ?? 0)
          ) ?? activeTargets[0];
      }

      const tgtRect = chosenTarget
        ? cardRefs.current[chosenTarget.instanceId]?.getBoundingClientRect()
        : undefined;

      let dx = 0;
      let dy = sourceCard.owner === 'player1' ? -160 : 160;
      if (srcRect && tgtRect) {
        dx =
          tgtRect.left +
          tgtRect.width / 2 -
          (srcRect.left + srcRect.width / 2);
        dy =
          tgtRect.top +
          tgtRect.height / 2 -
          (srcRect.top + srcRect.height / 2);
      }

      const dist = Math.hypot(dx, dy) || 1;
      const perpX = -dy / dist;
      const perpY = dx / dist;
      const curveDir = dx >= 0 ? -1 : 1;
      const arcMag = Math.min(72, Math.max(46, dist * 0.25)) * curveDir;

      const arcX = Math.round(dx * 0.34 + perpX * arcMag);
      const arcY = Math.round(dy * 0.44 + perpY * arcMag);
      const strikeX = Math.round(dx * 0.72);
      const strikeY = Math.round(dy * 0.72);
      const arcTilt = curveDir > 0 ? '8deg' : '-8deg';

      style = {
        '--arc-x': `${arcX}px`,
        '--arc-y': `${arcY}px`,
        '--strike-x': `${strikeX}px`,
        '--strike-y': `${strikeY}px`,
        '--arc-tilt': arcTilt,
      } as React.CSSProperties;
    }

    const effectTheme = getEffectThemeForCard(effectiveCard);
    const impactTone = getImpactToneForCard(effectiveCard);
    const speedFactor = battleSpeed === 2 ? 0.55 : 1;

    // Measure arena-relative coordinates & card boxes for bespoke SVG trajectory/impact VFX
    const arenaRect = arenaRef.current?.getBoundingClientRect();
    const toLocalPoint = (rect: DOMRect | undefined) => {
      if (!arenaRect || !rect) return null;
      return {
        x: rect.left + rect.width / 2 - arenaRect.left,
        y: rect.top + rect.height / 2 - arenaRect.top,
      };
    };
    const toLocalBox = (rect: DOMRect | undefined): VfxBox | undefined => {
      if (!arenaRect || !rect) return undefined;
      const left = rect.left - arenaRect.left;
      const top = rect.top - arenaRect.top;
      return {
        x: left + rect.width / 2,
        y: top + rect.height / 2,
        left,
        top,
        width: rect.width,
        height: rect.height,
      };
    };

    const enemyOwner: 'player1' | 'player2' = sourceCard.isHypnotized
      ? sourceCard.owner
      : sourceCard.owner === 'player1'
      ? 'player2'
      : 'player1';
    const allyOwner: 'player1' | 'player2' = sourceCard.owner;
    const targetSide: 'top' | 'bottom' = enemyOwner === 'player2' ? 'top' : 'bottom';

    const computeOwnerZoneBox = (owner: 'player1' | 'player2'): VfxBox | undefined => {
      if (!arenaRect) return undefined;
      const boxes = gameState.activeBattleQueue
        .filter((c) => c.owner === owner)
        .map((c) => toLocalBox(cardRefs.current[c.instanceId]?.getBoundingClientRect()))
        .filter((b): b is VfxBox => Boolean(b));
      if (boxes.length === 0) return undefined;
      const minLeft = Math.min(...boxes.map((b) => b.left));
      const minTop = Math.min(...boxes.map((b) => b.top));
      const maxRight = Math.max(...boxes.map((b) => b.left + b.width));
      const maxBottom = Math.max(...boxes.map((b) => b.top + b.height));
      const width = maxRight - minLeft;
      const height = maxBottom - minTop;
      return {
        x: minLeft + width / 2,
        y: minTop + height / 2,
        left: minLeft,
        top: minTop,
        width,
        height,
      };
    };

    const allVfxTargetIds =
      impactTargetIds.length > 0 ? impactTargetIds : shieldTargetIds;
    const centerRectNow = battlefieldCenterRef.current?.getBoundingClientRect();
    const fallbackCenter = arenaRect
      ? { x: arenaRect.width / 2, y: arenaRect.height / 2 }
      : { x: 240, y: 180 };
    const localCenter = toLocalPoint(centerRectNow) ?? fallbackCenter;
    const localSourceBox = toLocalBox(srcRect);
    const localSource = localSourceBox
      ? { x: localSourceBox.x, y: localSourceBox.y }
      : localCenter;
    const localTargetBoxes = allVfxTargetIds
      .map((id) => toLocalBox(cardRefs.current[id]?.getBoundingClientRect()))
      .filter((b): b is VfxBox => Boolean(b));
    const localTargets = localTargetBoxes.map((b) => ({ x: b.x, y: b.y }));

    const vfxArchetype = getVfxArchetypeForCard(effectiveCard);

    const vfxPayload: ActiveVfxData | null = arenaRect
      ? {
          id: `${sourceCard.instanceId}-${Date.now()}`,
          cardId: effectiveCard.id,
          archetype: vfxArchetype,
          theme: effectTheme,
          sourcePoint: mode === 'center_cast' ? localCenter : localSource,
          sourceBox: localSourceBox,
          targetPoints: localTargets,
          targetBoxes: localTargetBoxes,
          centerPoint: localCenter,
          enemyZoneBox: computeOwnerZoneBox(enemyOwner),
          allyZoneBox: computeOwnerZoneBox(allyOwner),
          sourceOwner: sourceCard.owner,
          targetSide,
          containerWidth: arenaRect.width,
          containerHeight: arenaRect.height,
          speedFactor,
        }
      : null;

    // Mount trajectory/projectile/fog VFX immediately at launch so bullets & rockets fly cleanly into impact
    if (vfxPayload) {
      setActiveVfx(vfxPayload);
    }

    // Trigger opening cast / gunfire / rocket whistle / monster roar synced to card launch
    sound.playCardCombat(effectiveCard.id, 'cast', {
      targetCount: Math.max(1, allVfxTargetIds.length),
      speedFactor,
    });

    // Build floating combat callout badges for affected targets
    const destroyEffect = effectiveCard.effects.find((e) => e.action === 'destroy');
    const disableStripsDodge = effectiveCard.effects.some(
      (e) => e.action === 'disable' && e.stripDodge
    );

    const buildImpactCallouts = (): Record<string, CombatCallout> => {
      const next: Record<string, CombatCallout> = {};
      const stamp = Date.now();
      const hasDestroy = Boolean(destroyEffect);
      const hasReduceRank = effectiveCard.effects.some((e) => e.action === 'reduce_rank');
      const hasReduceInitiative = effectiveCard.effects.some(
        (e) => e.action === 'reduce_initiative'
      );
      const hasStripArmor = effectiveCard.effects.some((e) => e.action === 'strip_armor');
      const hasHypnotize = effectiveCard.effects.some((e) => e.action === 'hypnotize');
      const hasRemoveProtection = effectiveCard.effects.some(
        (e) => e.action === 'remove_protection'
      );
      const hasCancel = effectiveCard.effects.some((e) => e.action === 'cancel_ability');
      const hasDisable = effectiveCard.effects.some((e) => e.action === 'disable');
      const hasProtect = effectiveCard.effects.some((e) => e.action === 'protect');
      const hasRestoreStats = effectiveCard.effects.some(
        (e) => e.action === 'restore_stats'
      );
      const hasGrantDodge = effectiveCard.effects.some((e) => e.action === 'grant_dodge');
      const hasRevive = effectiveCard.effects.some((e) => e.action === 'reanimate_battle');

      impactTargetIds.forEach((id) => {
        const targetCard = gameState.activeBattleQueue.find((c) => c.instanceId === id);
        if (wizardStrippedOnlySet.has(id)) {
          next[id] = { key: `${id}-${stamp}`, text: 'ЩИТ СНЯТ', tone: 'debuff' };
          return;
        }
        if (hasRemoveProtection && hasReduceRank) {
          const isCreature = targetCard?.card.type === 'creature';
          const hadRemovableShield = Boolean(
            targetCard?.protectionSources?.some((s) => {
              const srcId =
                s.sourceCardId ??
                gameState.activeBattleQueue.find((u) => u.instanceId === s.sourceInstanceId)
                  ?.card.id;
              return srcId === 'engineer' || srcId === 'scientist';
            })
          );
          if (hadRemovableShield) {
            next[id] = {
              key: `${id}-${stamp}`,
              text: isCreature ? 'ЩИТ СНЯТ · -1' : 'ЩИТ СНЯТ',
              tone: 'debuff',
            };
          } else {
            next[id] = { key: `${id}-${stamp}`, text: '-1 РАНГ', tone: 'debuff' };
          }
        } else if (hasStripArmor && !hasDestroy) {
          next[id] = { key: `${id}-${stamp}`, text: 'БРОНЯ СНЯТА', tone: 'debuff' };
        } else if (hasHypnotize && !hasDestroy) {
          next[id] = { key: `${id}-${stamp}`, text: 'ГИПНОЗ!', tone: 'debuff' };
        } else if (hasReduceInitiative && !hasDestroy) {
          const dropAmt =
            effectiveCard.effects.find((e) => e.action === 'reduce_initiative')?.amount ??
            30;
          next[id] = {
            key: `${id}-${stamp}`,
            text: `-${dropAmt} ИНИЦ.`,
            tone: 'debuff',
          };
        } else if (hasRemoveProtection && !hasDestroy) {
          next[id] = { key: `${id}-${stamp}`, text: 'ЩИТ СНЯТ', tone: 'debuff' };
        } else if (hasReduceRank && !hasDestroy) {
          next[id] = { key: `${id}-${stamp}`, text: '-1 РАНГ', tone: 'debuff' };
        } else if (hasCancel && !hasDestroy) {
          next[id] = { key: `${id}-${stamp}`, text: 'БЛОК', tone: 'debuff' };
        } else if (hasDisable && !hasDestroy) {
          const stripsNow = disableStripsDodge && (targetCard?.currentDodge ?? 0) > 0;
          next[id] = {
            key: `${id}-${stamp}`,
            text: stripsNow ? 'ОТКЛ. · УВОРОТ СНЯТ' : 'ОТКЛ.',
            tone: 'debuff',
          };
        } else if (hasDestroy) {
          const canRollDodge = Boolean(
            targetCard &&
              !destroyEffect?.ignoreDodge &&
              !targetCard.isDisabled &&
              targetCard.currentDodge > 0
          );
          if (canRollDodge) {
            // Wait for executeCardTurn at tResolve so dodge/hit callout never flashes falsely
            return;
          }
          if (targetCard && !destroyEffect?.ignoreArmor && targetCard.currentArmor > 0) {
            next[id] = {
              key: `${id}-${stamp}`,
              text: targetCard.currentArmor <= 1 ? 'БРОНЯ ПРОБИТА!' : 'БРОНЯ -1',
              tone: 'debuff',
            };
          } else {
            next[id] = { key: `${id}-${stamp}`, text: 'УНИЧТОЖЕН', tone: 'danger' };
          }
        }
      });

      shieldTargetIds.forEach((id) => {
        if (effectiveCard.id === 'evacuation' || extraShieldCardId) {
          next[id] = { key: `${id}-${stamp}`, text: 'ЭВАКУАЦИЯ', tone: 'info' };
        } else if (hasRevive) {
          next[id] = { key: `${id}-${stamp}`, text: 'ВОСКРЕШЁН', tone: 'revive' };
        } else if (hasRestoreStats) {
          next[id] = { key: `${id}-${stamp}`, text: 'ВОССТАНОВЛЕНО', tone: 'revive' };
        } else if (hasGrantDodge) {
          const dodgeAmt =
            effectiveCard.effects.find((e) => e.action === 'grant_dodge')?.amount ?? 50;
          next[id] = {
            key: `${id}-${stamp}`,
            text: `УВОРОТ +${dodgeAmt}%`,
            tone: 'shield',
          };
        } else if (hasProtect) {
          next[id] = { key: `${id}-${stamp}`, text: 'ЗАЩИТА', tone: 'shield' };
        }
      });

      return next;
    };

    const shouldShake =
      screenShake &&
      isHeavyShakeCard(effectiveCard) &&
      (impactTargetIds.length > 0 || mode === 'center_cast');

    setActiveAnimation({
      instanceId: sourceCard.instanceId,
      mode,
      style,
      effectTheme,
      impactTone,
      impactTargetIds,
      shieldTargetIds,
      showImpactOverlay: false,
    });

    const tOverlay = setTimeout(() => {
      setActiveAnimation((prev) =>
        prev && prev.instanceId === sourceCard.instanceId
          ? { ...prev, showImpactOverlay: true }
          : prev
      );

      // Synchronized per-card combat impact audio (without extra destruction or status blips)
      sound.playCardCombat(effectiveCard.id, 'impact', {
        targetCount: Math.max(1, allVfxTargetIds.length),
        speedFactor,
      });
      const hasRevive = effectiveCard.effects.some(
        (e) =>
          e.action === 'reanimate_battle' ||
          e.action === 'revive' ||
          e.action === 'restore_stats' ||
          e.action === 'grant_dodge'
      );

      if (effectiveCard.id === 'evacuation' || extraShieldCardId) {
        sound.playStatusEffect('evacuate');
      } else if (hasRevive) {
        sound.playStatusEffect('revive');
      }

      const nextCallouts = buildImpactCallouts();
      if (Object.keys(nextCallouts).length > 0) {
        setCardCallouts(nextCallouts);
        if (calloutTimerRef.current) clearTimeout(calloutTimerRef.current);
        calloutTimerRef.current = setTimeout(() => {
          setCardCallouts({});
        }, Math.round(980 * speedFactor));
      }
      if (shouldShake) {
        setBattlefieldShaking(true);
        if (shakeTimerRef.current) clearTimeout(shakeTimerRef.current);
        shakeTimerRef.current = setTimeout(() => {
          setBattlefieldShaking(false);
        }, 250);
      }
    }, Math.round(240 * speedFactor));

    const tResolve = setTimeout(() => {
      onImpactResolve();
    }, Math.round(350 * speedFactor));

    const duration = Math.round((mode === 'center_cast' ? 920 : 880) * speedFactor);
    const tDone = setTimeout(() => {
      setActiveAnimation(null);
      setActiveVfx(null);
    }, duration);

    animTimersRef.current = [tOverlay, tResolve, tDone];
  };

  // Apply authoritative online snapshot mapped to local player's perspective
  const applyOnlineRoomSnapshot = (
    room: OnlineRoomView,
    prevSelectedIds: string[] = []
  ): GameState | null => {
    const mapped = mapOnlineRoomToPerspectiveState(room, prevSelectedIds);
    if (!mapped) return null;

    setOnlineSyncMeta({
      myLockedIn: mapped.myLockedIn,
      opponentLockedIn: mapped.opponentLockedIn,
      myNextRoundReady: mapped.myNextRoundReady,
      opponentNextRoundReady: mapped.opponentNextRoundReady,
      pendingChoice: mapped.pendingChoice,
    });

    const choice = mapped.pendingChoice;
    if (choice && choice.owner === 'player1') {
      if (pendingChoiceModalOpenedRef.current !== choice.instanceId) {
        pendingChoiceModalOpenedRef.current = choice.instanceId;
        setWizardModalOpen(choice.modalKind === 'wizard');
        setNecromancerModalOpen(choice.modalKind === 'necromancer');
        setEvacuationModalOpen(choice.modalKind === 'evacuation');
        setColdCalcModalOpen(choice.modalKind === 'cold_calc');
        setConjurerModalOpen(choice.modalKind === 'conjurer');
      }
    } else {
      pendingChoiceModalOpenedRef.current = null;
      setWizardModalOpen(false);
      setNecromancerModalOpen(false);
      setEvacuationModalOpen(false);
      setColdCalcModalOpen(false);
      setConjurerModalOpen(false);
    }

    return mapped.gameState;
  };

  // Subscribe to online multiplayer WebSocket room & step events
  useEffect(() => {
    if (authStatus !== 'ready') return;
    onlineClient.connect();

    const offRoom = onlineClient.subscribeRoom((room) => {
      setOnlineRoom(room);
      if (!room) return;

      if (room.status === 'lobby') {
        if (gameStateRef.current.mode === 'pvp_online') {
          resetBattleTransientUi();
          setOnlineSyncMeta({
            myLockedIn: false,
            opponentLockedIn: false,
            myNextRoundReady: false,
            opponentNextRoundReady: false,
            pendingChoice: null,
          });
          setGameState((prev) => ({ ...prev, phase: 'menu' }));
          setOnlineLobbyModal({
            isOpen: true,
            initialFormat: room.format,
            initialSide:
              (room.myRole === 'player1'
                ? room.players.player1?.side
                : room.players.player2?.side) ?? 'resistance',
          });
        }
        return;
      }

      if (room.battle) {
        setOnlineLobbyModal((prev) =>
          prev.isOpen ? { ...prev, isOpen: false } : prev
        );
        const cur = gameStateRef.current;
        const prevSelected =
          cur.mode === 'pvp_online' && cur.roundNumber === room.battle.roundNumber
            ? cur.player1.selectedCardIds
            : [];
        const mappedState = applyOnlineRoomSnapshot(room, prevSelected);
        if (mappedState) {
          if (cur.mode !== 'pvp_online' || cur.phase === 'menu') {
            resetBattleTransientUi();
            battleCardTypeStatsRef.current = { creature: 0, magic: 0, virus: 0 };
          }
          if (
            cur.mode === 'pvp_online' &&
            cur.phase === 'p1_select' &&
            mappedState.phase === 'battle_resolving'
          ) {
            sound.playBattleStart();
          }
          if (
            cur.mode === 'pvp_online' &&
            cur.phase !== 'game_over' &&
            mappedState.phase === 'game_over'
          ) {
            if (mappedState.winner === 'player1') sound.playVictory();
            else sound.playDefeat();
          }
          setGameState(mappedState);
        }
      }
    });

    const offStep = onlineClient.onBattleStep((step) => {
      const cur = gameStateRef.current;
      const mappedNext = mapOnlineRoomToPerspectiveState(step.room, []);
      const queueSource =
        cur.mode === 'pvp_online' && cur.activeBattleQueue.length > 0
          ? cur.activeBattleQueue
          : mappedNext?.gameState.activeBattleQueue ?? [];
      const sourceCard = queueSource.find(
        (c) => c.instanceId === step.actorInstanceId
      );

      if (sourceCard && cur.mode === 'pvp_online') {
        runAnimatedStep(
          sourceCard,
          () => {
            const nextState = applyOnlineRoomSnapshot(step.room, []);
            if (nextState) setGameState(nextState);
          },
          step.effectiveCard,
          step.extraShieldCardId ?? undefined
        );
      } else if (mappedNext) {
        const nextState = applyOnlineRoomSnapshot(step.room, []);
        if (nextState) setGameState(nextState);
      }
    });

    const offRewards = onlineClient.onBattleRewards((rewards) => {
      if (rewards.summary) setLastBattleReward(rewards.summary);
      if (rewards.levelUpReward) setPendingLevelUpReward(rewards.levelUpReward);
    });

    const offClosed = onlineClient.onRoomClosed(() => {
      if (gameStateRef.current.mode === 'pvp_online') {
        resetBattleTransientUi();
        setGameState((prev) => ({ ...prev, phase: 'menu' }));
      }
    });

    return () => {
      offRoom();
      offStep();
      offRewards();
      offClosed();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authStatus]);

  // Check if current card is Artillerist or Old Wizard before stepping
  const triggerNextTurn = () => {
    if (gameState.mode === 'pvp_online') return;
    if (gameState.phase !== 'battle_resolving' || activeAnimation) return;

    const currentCard = gameState.activeBattleQueue[gameState.currentTurnIndex];
    if (!currentCard) {
      return;
    }

    // 1. Артиллерист (seer): доходит очередь -> заменяется на скрытое заклинание «Артиллерия»
    if (
      (currentCard.card.id === 'seer' || currentCard.card.id === 'artillerist') &&
      !currentCard.isDestroyed &&
      !currentCard.isDisabled &&
      !currentCard.isCancelled
    ) {
      const artilleryCard = getCardById('artillery');
      if (artilleryCard) {
        runAnimatedStep(
          currentCard,
          () => handleStepResolution(artilleryCard, undefined, undefined, undefined, true),
          artilleryCard
        );
        return;
      }
    }

    // 2. Старый колдун (old_wizard): меняет себя на любое заклинание из руки на выбор
    if (
      currentCard.card.id === 'old_wizard' &&
      !currentCard.isDestroyed &&
      !currentCard.isDisabled &&
      !currentCard.isCancelled
    ) {
      const ownerState =
        currentCard.owner === 'player1' ? gameState.player1 : gameState.player2;
      const enemyState =
        currentCard.owner === 'player1' ? gameState.player2 : gameState.player1;

      // Spells currently available in owner's hand
      const availableSpells = ownerState.hand.filter((c) => c.type === 'magic');

      if (!ownerState.isBot && availableSpells.length > 0) {
        // Prompt human player to choose which spell to swap with
        setWizardModalOpen(true);
        return;
      } else if (ownerState.isBot && availableSpells.length > 0) {
        // Bot simulates spells on the live battlefield and chooses the best swing (or saves spells)
        const botSpell = selectBotSpellCard(
          ownerState.hand,
          gameState.activeBattleQueue,
          currentCard,
          ownerState,
          enemyState
        );
        runAnimatedStep(
          currentCard,
          () => handleStepResolution(botSpell, undefined, undefined, undefined, true),
          botSpell
        );
        return;
      }
    }

    // 3. Некромант (necromancer): выбирает существо с рангом <= 6 из сброса для возвращения в руку
    if (
      currentCard.card.id === 'necromancer' &&
      !currentCard.isDestroyed &&
      !currentCard.isDisabled &&
      !currentCard.isCancelled
    ) {
      const ownerState =
        currentCard.owner === 'player1' ? gameState.player1 : gameState.player2;
      const enemyState =
        currentCard.owner === 'player1' ? gameState.player2 : gameState.player1;
      const eligibleCreatures = ownerState.discard.filter(
        (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
      );

      if (!ownerState.isBot && eligibleCreatures.length > 0) {
        setNecromancerModalOpen(true);
        return;
      } else if (ownerState.isBot && eligibleCreatures.length > 0) {
        const botRevive = selectBotReviveCard(
          ownerState.discard,
          ownerState.hand,
          enemyState
        );
        runAnimatedStep(currentCard, () =>
          handleStepResolution(undefined, botRevive, undefined, undefined, true)
        );
        return;
      }
    }

    // 4. Эвакуация (evacuation): возвращает одно союзное существо или технику с поля боя в руку (или ничего не делает)
    if (
      currentCard.card.id === 'evacuation' &&
      !currentCard.isDestroyed &&
      !currentCard.isDisabled &&
      !currentCard.isCancelled &&
      !currentCard.isEvacuated
    ) {
      const ownerState =
        currentCard.owner === 'player1' ? gameState.player1 : gameState.player2;
      const enemyState =
        currentCard.owner === 'player1' ? gameState.player2 : gameState.player1;
      const eligibleBattleTargets = gameState.activeBattleQueue.filter(
        (c) =>
          c.owner === currentCard.owner &&
          !c.isDestroyed &&
          !c.isEvacuated &&
          c.instanceId !== currentCard.instanceId &&
          c.card.type === 'creature'
      );

      if (!ownerState.isBot && eligibleBattleTargets.length > 0) {
        setEvacuationModalOpen(true);
        return;
      } else if (ownerState.isBot && eligibleBattleTargets.length > 0) {
        const botEvacuate = selectBotEvacuateCard(
          gameState.activeBattleQueue,
          currentCard.owner,
          currentCard.instanceId,
          ownerState,
          enemyState
        );
        runAnimatedStep(
          currentCard,
          () =>
            handleStepResolution(
              undefined,
              undefined,
              botEvacuate ?? null,
              undefined,
              true
            ),
          undefined,
          botEvacuate?.id
        );
        return;
      }
    }

    // 5. Холодный расчёт (cold_calculation) и Пространственный Сдвиг (spatial_shift): подмена на существо из руки
    if (
      (currentCard.card.id === 'cold_calculation' ||
        currentCard.card.id === 'spatial_shift') &&
      !currentCard.isDestroyed &&
      !currentCard.isDisabled &&
      !currentCard.isCancelled &&
      !currentCard.isEvacuated
    ) {
      const ownerState =
        currentCard.owner === 'player1' ? gameState.player1 : gameState.player2;
      const enemyState =
        currentCard.owner === 'player1' ? gameState.player2 : gameState.player1;
      const eligibleUnits = ownerState.hand.filter(
        (c) => c.type === 'creature'
      );

      if (!ownerState.isBot && eligibleUnits.length > 0) {
        setColdCalcModalOpen(true);
        return;
      } else if (ownerState.isBot && eligibleUnits.length > 0) {
        const botUnit = selectBotColdCalculationCard(
          ownerState.hand,
          gameState.activeBattleQueue,
          currentCard,
          ownerState,
          enemyState
        );
        if (botUnit) {
          runAnimatedStep(
            currentCard,
            () => handleStepResolution(botUnit, undefined, undefined, undefined, true),
            botUnit
          );
          return;
        }
      }
    }

    // 6. Заклинатель (conjurer) и Квантовый Конструктор (quantum_constructor): призывают скрытого юнита вместо себя
    if (
      (currentCard.card.id === 'conjurer' ||
        currentCard.card.id === 'quantum_constructor') &&
      !currentCard.isDestroyed &&
      !currentCard.isDisabled &&
      !currentCard.isCancelled &&
      !currentCard.isEvacuated
    ) {
      const ownerState =
        currentCard.owner === 'player1' ? gameState.player1 : gameState.player2;
      const enemyState =
        currentCard.owner === 'player1' ? gameState.player2 : gameState.player1;
      const summonIds =
        currentCard.card.id === 'quantum_constructor'
          ? ['sapper_drone', 'stealth_probe']
          : ['imp', 'evil_spirit'];
      const availableSummons = getAvailableSummonOptions(
        summonIds,
        currentCard.owner,
        gameState.activeBattleQueue,
        ownerState.discard
      );

      if (!ownerState.isBot && availableSummons.length > 0) {
        setConjurerModalOpen(true);
        return;
      } else if (ownerState.isBot && availableSummons.length > 0) {
        const botSummon = selectBotConjurerSummon(
          availableSummons,
          gameState.activeBattleQueue,
          currentCard.owner,
          ownerState,
          enemyState
        );
        if (botSummon) {
          runAnimatedStep(currentCard, () =>
            handleStepResolution(undefined, undefined, undefined, botSummon, true)
          );
          return;
        }
      }
    }

    // Normal step
    runAnimatedStep(currentCard, () =>
      handleStepResolution(undefined, undefined, undefined, undefined, true)
    );
  };

  // Auto-play effect (also auto-advances immediately when one side has been wiped on the field)
  useEffect(() => {
    const oneSideDefeatedOnField = isOneSideDefeatedOnField(gameState.activeBattleQueue);
    if (
      (autoPlay || oneSideDefeatedOnField) &&
      gameState.phase === 'battle_resolving' &&
      !activeAnimation &&
      !wizardModalOpen &&
      !necromancerModalOpen &&
      !evacuationModalOpen &&
      !coldCalcModalOpen &&
      !conjurerModalOpen &&
      !surrenderModalOpen &&
      !inspectModal &&
      !campaignCutscene
    ) {
      autoPlayTimeoutRef.current = setTimeout(() => {
        triggerNextTurn();
      }, oneSideDefeatedOnField ? 40 : battleSpeed === 2 ? 180 : 380);
    }
    return () => {
      if (autoPlayTimeoutRef.current) {
        clearTimeout(autoPlayTimeoutRef.current);
      }
    };
  }, [
    autoPlay,
    battleSpeed,
    activeAnimation,
    gameState.phase,
    gameState.currentTurnIndex,
    gameState.activeBattleQueue,
    wizardModalOpen,
    necromancerModalOpen,
    evacuationModalOpen,
    coldCalcModalOpen,
    conjurerModalOpen,
    surrenderModalOpen,
    inspectModal,
    campaignCutscene,
  ]);

  // Wizard modal replacement confirmed
  const handleWizardChoice = (repCard?: CardDefinition) => {
    setWizardModalOpen(false);
    if (gameState.mode === 'pvp_online') {
      onlineClient.submitBattleChoice(repCard?.id ?? null);
      return;
    }
    const currentCard = gameState.activeBattleQueue[gameState.currentTurnIndex];
    if (currentCard && repCard) {
      runAnimatedStep(
        currentCard,
        () => handleStepResolution(repCard, undefined, undefined, undefined, true),
        repCard
      );
    } else {
      handleStepResolution(repCard);
    }
  };

  // Necromancer modal revival confirmed
  const handleNecromancerChoice = (reviveCard?: CardDefinition) => {
    setNecromancerModalOpen(false);
    if (gameState.mode === 'pvp_online') {
      onlineClient.submitBattleChoice(reviveCard?.id ?? null);
      return;
    }
    const currentCard = gameState.activeBattleQueue[gameState.currentTurnIndex];
    if (currentCard && reviveCard) {
      runAnimatedStep(currentCard, () =>
        handleStepResolution(undefined, reviveCard, undefined, undefined, true)
      );
    } else {
      handleStepResolution(undefined, reviveCard ?? null);
    }
  };

  // Evacuation modal target confirmed
  const handleEvacuationChoice = (evacuateCard?: CardDefinition) => {
    setEvacuationModalOpen(false);
    if (gameState.mode === 'pvp_online') {
      onlineClient.submitBattleChoice(evacuateCard?.id ?? null);
      return;
    }
    const currentCard = gameState.activeBattleQueue[gameState.currentTurnIndex];
    if (currentCard && evacuateCard) {
      runAnimatedStep(
        currentCard,
        () =>
          handleStepResolution(undefined, undefined, evacuateCard, undefined, true),
        undefined,
        evacuateCard.id
      );
    } else {
      handleStepResolution(undefined, undefined, evacuateCard ?? null);
    }
  };

  // Cold Calculation modal replacement confirmed
  const handleColdCalcChoice = (repCard?: CardDefinition) => {
    setColdCalcModalOpen(false);
    if (gameState.mode === 'pvp_online') {
      onlineClient.submitBattleChoice(repCard?.id ?? null);
      return;
    }
    const currentCard = gameState.activeBattleQueue[gameState.currentTurnIndex];
    if (currentCard && repCard) {
      runAnimatedStep(
        currentCard,
        () => handleStepResolution(repCard, undefined, undefined, undefined, true),
        repCard
      );
    } else {
      handleStepResolution(undefined);
    }
  };

  // Conjurer modal summon choice confirmed
  const handleConjurerChoice = (summonCard?: CardDefinition) => {
    setConjurerModalOpen(false);
    if (gameState.mode === 'pvp_online') {
      onlineClient.submitBattleChoice(summonCard?.id ?? null);
      return;
    }
    const currentCard = gameState.activeBattleQueue[gameState.currentTurnIndex];
    if (currentCard && summonCard) {
      runAnimatedStep(currentCard, () =>
        handleStepResolution(undefined, undefined, undefined, summonCard, true)
      );
    } else {
      handleStepResolution(undefined, undefined, undefined, null);
    }
  };

  const finalizeBattleEconomy = (
    outcome: 'win' | 'loss' | 'draw' | 'surrender'
  ) => {
    const firstClear =
      outcome === 'win' &&
      Boolean(
        gameState.campaign &&
          !(
            (gameState.campaign.chapterId ?? 'citadel') === 'world'
              ? (
                  campaignProgress.completedWorldStages[gameState.campaign.side] ??
                  []
                ).includes(gameState.campaign.stageId)
              : (
                  campaignProgress.completedStages[gameState.campaign.side] ?? []
                ).includes(gameState.campaign.stageId)
          )
      );

    const summary = recordBattleResult({
      outcome,
      mode: gameState.mode,
      playerSide: gameState.player1.side,
      isCampaign: Boolean(gameState.campaign),
      isTraining: Boolean(gameState.training),
      campaignStageId: gameState.campaign?.stageId,
      isFirstCampaignClear: firstClear,
      playedCardTypes: { ...battleCardTypeStatsRef.current },
    });
    setLastBattleReward(summary);
    grantProfileXp(summary.xpEarned);
  };

  // Surrender battle immediately
  const handleConfirmSurrender = () => {
    sound.playDefeat();
    resetBattleTransientUi();

    if (gameState.mode === 'pvp_online') {
      onlineClient.surrender();
      return;
    }

    const surrenderingPlayer =
      gameState.mode === 'pvp_local' && gameState.phase === 'p2_select'
        ? 'player2'
        : 'player1';
    const winner: 'player1' | 'player2' =
      surrenderingPlayer === 'player1' ? 'player2' : 'player1';
    const surrenderingName =
      surrenderingPlayer === 'player1'
        ? gameState.player1.name
        : gameState.player2.name;

    finalizeBattleEconomy('surrender');
    setGameState((prev) => ({
      ...prev,
      phase: 'game_over',
      winner,
      defeatReason: 'surrender',
      historyRoundsCount: Math.max(prev.historyRoundsCount, prev.roundNumber),
      battleLog: [
        ...prev.battleLog,
        createLogEntry('fail', `${surrenderingName} сдаётся — бой завершён досрочно.`),
      ],
    }));
  };

  // Unlock next campaign stage upon player victory (and trigger chapter finale cutscenes)
  const recordCampaignStageVictory = () => {
    if (!gameState.campaign) return;
    const { side, stageId } = gameState.campaign;
    const chapterId: CampaignChapterId = gameState.campaign.chapterId ?? 'citadel';

    const alreadyCompleted =
      chapterId === 'world'
        ? (campaignProgress.completedWorldStages[side] ?? []).includes(stageId)
        : (campaignProgress.completedStages[side] ?? []).includes(stageId);

    if (!alreadyCompleted) {
      const unlockCardId = getCampaignUnlockCardForStage(side, chapterId, stageId);
      if (unlockCardId) {
        setLastCampaignCardGrant(grantCampaignStageCard(unlockCardId));
      } else {
        setLastCampaignCardGrant(null);
      }
    } else {
      setLastCampaignCardGrant(null);
    }

    setCampaignProgress((prevProgress) => {
      if (chapterId === 'world') {
        const existingWorld = prevProgress.completedWorldStages[side] ?? [];
        if (existingWorld.includes(stageId)) {
          return prevProgress;
        }
        const updated: CampaignProgress = {
          ...prevProgress,
          completedWorldStages: {
            ...prevProgress.completedWorldStages,
            [side]: [...existingWorld, stageId].sort((a, b) => a - b),
          },
        };
        saveCampaignProgress(updated);
        return updated;
      }

      const existing = prevProgress.completedStages[side] ?? [];
      if (existing.includes(stageId)) {
        return prevProgress;
      }
      const updated: CampaignProgress = {
        ...prevProgress,
        completedStages: {
          ...prevProgress.completedStages,
          [side]: [...existing, stageId].sort((a, b) => a - b),
        },
      };
      saveCampaignProgress(updated);
      return updated;
    });

    const chapterStages = getCampaignStagesBySide(side, chapterId);
    const finalStageId = chapterStages[chapterStages.length - 1]?.id;
    if (finalStageId !== undefined && stageId === finalStageId) {
      const isDarkSide = side === 'dark_side';
      if (chapterId === 'world') {
        setCampaignCutscene({
          kind: 'world_finale',
          lines: isDarkSide ? DARK_WORLD_FINALE_DIALOGUE : WORLD_FINALE_DIALOGUE,
        });
      } else {
        setCampaignCutscene({
          kind: 'finale',
          lines: isDarkSide ? DARK_FINALE_DIALOGUE : RESISTANCE_FINALE_DIALOGUE,
        });
      }
    }
  };

  // Next round transition, mandatory specialist loss, reinforcements & turn-limit verification
  const handleNextRound = () => {
    sound.playSelect();
    if (gameState.mode === 'pvp_online') {
      setOnlineSyncMeta((prev) => ({ ...prev, myNextRoundReady: true }));
      onlineClient.confirmNextRound();
      return;
    }
    clearAnimationTimers();
    setActiveAnimation(null);
    setActiveVfx(null);
    setBattlefieldShaking(false);
    setCardCallouts({});
    setIsFlippingReveal(false);
    setInspectModal(null);
    setAutoPlay(false);

    // At battle_ended, surviving hand cards have returned to hand and surviving pre-deployed allies remain on the table.
    const p1PredeployedRemaining = gameState.predeployedAllies?.length ?? 0;
    const p1Remaining = gameState.player1.hand.length + p1PredeployedRemaining;
    const p2Remaining = gameState.player2.hand.length;
    const p1Empty = p1Remaining === 0;
    const p2Empty = p2Remaining === 0;

    // 1. Check mandatory specialist destruction (instant defeat on escort missions)
    const lostVipName = getLostMandatorySpecialistName(gameState);
    if (lostVipName) {
      sound.playDefeat();
      finalizeBattleEconomy('loss');
      setGameState((prev) => ({
        ...prev,
        phase: 'game_over',
        winner: 'player2',
        defeatReason: 'vip_lost',
        vipLostCardName: lostVipName,
        finalCardCounts: { player1: p1Remaining, player2: p2Remaining },
        battleLog: [
          ...prev.battleLog,
          createLogEntry(
            'fail',
            `Обязательный специалист «${lostVipName}» погиб в бою — объект потерян!`
          ),
        ],
      }));
      return;
    }

    if (p1Empty && p2Empty) {
      sound.playDefeat();
      finalizeBattleEconomy('draw');
      setGameState((prev) => ({
        ...prev,
        phase: 'game_over',
        winner: null,
        defeatReason: 'empty_hand',
        finalCardCounts: { player1: 0, player2: 0 },
        battleLog: [
          ...prev.battleLog,
          createLogEntry('info', 'У обеих сторон одновременно закончились карты — ничья!'),
        ],
      }));
      return;
    }

    if (p1Empty || p2Empty) {
      const winner: 'player1' | 'player2' = p1Empty ? 'player2' : 'player1';
      if (winner === 'player1' || gameState.mode === 'pvp_local') {
        sound.playVictory();
      } else {
        sound.playDefeat();
      }

      if (winner === 'player1') {
        finalizeBattleEconomy('win');
        recordCampaignStageVictory();
      } else {
        finalizeBattleEconomy('loss');
      }

      setGameState((prev) => ({
        ...prev,
        phase: 'game_over',
        winner,
        defeatReason: 'empty_hand',
        finalCardCounts: { player1: p1Remaining, player2: p2Remaining },
      }));
      return;
    }

    // Turn limit rule: after 10 rounds, whoever has more remaining cards (hand + surviving field) wins
    if (gameState.roundNumber >= MAX_BATTLE_ROUNDS) {
      if (p1Remaining > p2Remaining) {
        sound.playVictory();
        finalizeBattleEconomy('win');
        recordCampaignStageVictory();
        setGameState((prev) => ({
          ...prev,
          phase: 'game_over',
          winner: 'player1',
          defeatReason: 'turn_limit',
          finalCardCounts: { player1: p1Remaining, player2: p2Remaining },
          battleLog: [
            ...prev.battleLog,
            createLogEntry(
              'info',
              `Итоги ${MAX_BATTLE_ROUNDS} ходов: ${prev.player1.name} (${p1Remaining} карт) побеждает ${prev.player2.name} (${p2Remaining} карт)!`
            ),
          ],
        }));
      } else if (p2Remaining > p1Remaining) {
        if (gameState.mode === 'pvp_local') {
          sound.playVictory();
        } else {
          sound.playDefeat();
        }
        finalizeBattleEconomy('loss');
        setGameState((prev) => ({
          ...prev,
          phase: 'game_over',
          winner: 'player2',
          defeatReason: 'turn_limit',
          finalCardCounts: { player1: p1Remaining, player2: p2Remaining },
          battleLog: [
            ...prev.battleLog,
            createLogEntry(
              'fail',
              `Итоги ${MAX_BATTLE_ROUNDS} ходов: ${prev.player2.name} (${p2Remaining} карт) побеждает ${prev.player1.name} (${p1Remaining} карт)!`
            ),
          ],
        }));
      } else {
        sound.playDefeat();
        finalizeBattleEconomy('draw');
        setGameState((prev) => ({
          ...prev,
          phase: 'game_over',
          winner: null,
          defeatReason: 'turn_limit',
          finalCardCounts: { player1: p1Remaining, player2: p2Remaining },
          battleLog: [
            ...prev.battleLog,
            createLogEntry(
              'info',
              `Итоги ${MAX_BATTLE_ROUNDS} ходов: у обеих сторон поровну карт (${p1Remaining} : ${p2Remaining}) — ничья!`
            ),
          ],
        }));
      }
      return;
    }

    // Start next round (check mid-battle reinforcements and pre-lock mandatory specialist)
    const nextRound = gameState.roundNumber + 1;
    const activeStage = getActiveCampaignStage(gameState);

    let pendingPlayerReinforcementTitle: string | null = null;
    let pendingPlayerReinforcementMsg: string | null = null;
    let pendingEnemyReinforcementTitle: string | null = null;
    let pendingEnemyReinforcementMsg: string | null = null;

    if (activeStage?.reinforcementEvent?.triggerOnRound === nextRound) {
      pendingPlayerReinforcementTitle = activeStage.reinforcementEvent.title;
      pendingPlayerReinforcementMsg = activeStage.reinforcementEvent.message;
    }
    if (activeStage?.enemyReinforcementEvent?.triggerOnRound === nextRound) {
      pendingEnemyReinforcementTitle = activeStage.enemyReinforcementEvent.title;
      pendingEnemyReinforcementMsg = activeStage.enemyReinforcementEvent.message;
    }

    setGameState((prev) => {
      const stageInPrev = getActiveCampaignStage(prev);
      let nextP1Hand = [...prev.player1.hand];
      let nextP2Hand = [...prev.player2.hand];
      const nextLogs = [
        ...prev.battleLog,
        createLogEntry(
          'info',
          `=== НАЧАЛО ХОДА #${nextRound} из ${MAX_BATTLE_ROUNDS} === Выберите карты для нового противостояния.`
        ),
      ];

      if (stageInPrev?.reinforcementEvent?.triggerOnRound === nextRound) {
        const existingP1Ids = new Set([
          ...nextP1Hand.map((c) => c.id),
          ...prev.player1.discard.map((c) => c.id),
        ]);
        const arrivals = applyPlayerCardUpgrades(
          resolveCampaignCards(stageInPrev.reinforcementEvent.cardIds).filter(
            (c) => !existingP1Ids.has(c.id)
          )
        );
        if (arrivals.length > 0) {
          nextP1Hand = [...nextP1Hand, ...arrivals];
        }
        nextLogs.push(
          createLogEntry('info', stageInPrev.reinforcementEvent.message)
        );
      }

      if (stageInPrev?.enemyReinforcementEvent?.triggerOnRound === nextRound) {
        const existingP2Ids = new Set([
          ...nextP2Hand.map((c) => c.id),
          ...prev.player2.discard.map((c) => c.id),
        ]);
        const enemyArrivals = resolveCampaignCards(
          stageInPrev.enemyReinforcementEvent.cardIds
        ).filter((c) => !existingP2Ids.has(c.id));
        if (enemyArrivals.length > 0) {
          nextP2Hand = [...nextP2Hand, ...enemyArrivals];
        }
        nextLogs.push(
          createLogEntry('fail', stageInPrev.enemyReinforcementEvent.message)
        );
      }

      const mandatoryId = stageInPrev?.mandatoryPlayerCardId;
      const hasMandatoryInHand =
        Boolean(mandatoryId) && nextP1Hand.some((c) => c.id === mandatoryId);

      return {
        ...prev,
        phase: 'p1_select',
        roundNumber: nextRound,
        activeBattleQueue: [],
        currentTurnIndex: 0,
        player1: {
          ...prev.player1,
          hand: nextP1Hand,
          selectedCardIds: hasMandatoryInHand && mandatoryId ? [mandatoryId] : [],
        },
        player2: {
          ...prev.player2,
          hand: nextP2Hand,
          selectedCardIds: [],
        },
        battleLog: nextLogs,
      };
    });

    if (activeStage && pendingPlayerReinforcementTitle) {
      const comicLines = buildMidBattleComicDialogue(
        activeStage,
        'player_reinforcement'
      );
      lastAnnouncedTurnRef.current = `${nextRound}-p1_select`;
      if (comicLines.length > 0) {
        setCampaignCutscene({
          kind: 'mid_battle_event',
          stage: activeStage,
          kicker: `${activeStage.title} · Ход ${nextRound}`,
          title: pendingPlayerReinforcementTitle,
          lines: comicLines,
        });
      } else {
        const key = `${nextRound}-p1-reinf`;
        setTurnBanner({
          key,
          title: pendingPlayerReinforcementTitle,
          subtitle: pendingPlayerReinforcementMsg ?? undefined,
          side: gameState.player1.side,
        });
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = setTimeout(() => {
          setTurnBanner(null);
        }, 2800);
      }
    } else if (activeStage && pendingEnemyReinforcementTitle) {
      const comicLines = buildMidBattleComicDialogue(
        activeStage,
        'enemy_ambush'
      );
      lastAnnouncedTurnRef.current = `${nextRound}-p1_select`;
      if (comicLines.length > 0) {
        setCampaignCutscene({
          kind: 'mid_battle_event',
          stage: activeStage,
          kicker: `${activeStage.title} · Ход ${nextRound}`,
          title: pendingEnemyReinforcementTitle,
          lines: comicLines,
        });
      } else {
        const key = `${nextRound}-p2-reinf`;
        setTurnBanner({
          key,
          title: pendingEnemyReinforcementTitle,
          subtitle: pendingEnemyReinforcementMsg ?? undefined,
          side: gameState.player2.side,
        });
        if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
        bannerTimerRef.current = setTimeout(() => {
          setTurnBanner(null);
        }, 2800);
      }
    }
  };

  const resistanceStages = getCampaignStagesBySide('resistance', 'citadel');
  const worldStages = getCampaignStagesBySide('resistance', 'world');
  const darkStages = getCampaignStagesBySide('dark_side', 'citadel');
  const darkWorldStages = getCampaignStagesBySide('dark_side', 'world');
  const resistanceCompletedIds =
    campaignProgress.completedStages.resistance ?? [];
  const worldCompletedIds =
    campaignProgress.completedWorldStages.resistance ?? [];
  const darkCompletedIds =
    campaignProgress.completedStages.dark_side ?? [];
  const darkWorldCompletedIds =
    campaignProgress.completedWorldStages.dark_side ?? [];
  const isResistanceWorldUnlocked = isWorldCampaignUnlocked(
    campaignProgress,
    'resistance'
  );
  const isDarkWorldUnlocked = isWorldCampaignUnlocked(
    campaignProgress,
    'dark_side'
  );

  // Automatically connect/register guest player via server session cookie
  if (authStatus !== 'ready') {
    return (
      <div className="min-h-dvh w-full bg-[#060a10] text-[#eef5fb] flex items-center justify-center p-4">
        <div className="w-full max-w-sm steel-plate rounded-[6px] border border-[#324a5e] p-6 text-center space-y-4">
          <div className="font-display text-lg font-bold uppercase tracking-[0.08em] text-[#8ad8f0]">
            Тактическая битва
          </div>
          {authStatus === 'loading' ? (
            <div className="space-y-2">
              <div className="mx-auto w-7 h-7 rounded-full border-2 border-[#7fd0ea] border-t-transparent animate-spin" />
              <p className="text-xs text-[#9eb4c7]">
                Загрузка профиля и колод с сервера...
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-[#fca5a5]">
                {authError || 'Не удалось подключиться к серверу игры.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setAuthStatus('loading');
                  void bootstrapAutoAuth();
                }}
                className="px-4 py-2 rounded-[4px] bg-[#163a4a] hover:bg-[#1e4d63] border border-[#6ec4e0] text-xs font-display font-semibold uppercase tracking-[0.06em] text-[#eef8fc] cursor-pointer"
              >
                Повторить подключение
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Render Main Menu
  if (gameState.phase === 'menu') {
    const campaignCompletedTotal =
      resistanceCompletedIds.length +
      worldCompletedIds.length +
      darkCompletedIds.length +
      darkWorldCompletedIds.length;
    return (
      <>
        <MainMenu
          profile={userProfile}
          hasSavedGame={hasSavedSession}
          savedGameLabel={savedGameLabel}
          campaignCompletedCount={campaignCompletedTotal}
          campaignTotalStages={
            resistanceStages.length +
            worldStages.length +
            darkStages.length +
            darkWorldStages.length
          }
          onOpenProfile={() => setIsProfileOpen(true)}
          onOpenShop={() =>
            setShopModal({ isOpen: true, tab: 'chest', petId: null })
          }
          onOpenShopTab={(tab) =>
            setShopModal({ isOpen: true, tab, petId: null })
          }
          onOpenDailyRewards={() =>
            setShopModal({ isOpen: true, tab: 'chest', petId: null })
          }
          onOpenRewardsHub={() => setRewardsHubOpen(true)}
          onOpenPets={() => setIsPetSelectorOpen(true)}
          onOpenShopPet={(petId) =>
            setShopModal({ isOpen: true, tab: 'pets', petId })
          }
          onOpenCampaign={handleOpenCampaign}
          onOpenTraining={handleOpenTraining}
          onOpenEncyclopedia={handleOpenEncyclopedia}
          onOpenDeckBuilder={handleOpenDeckBuilder}
          onNewGame={handleStartNewGame}
          onOpenOnlineLobby={(format, side) => {
            sound.playSelect();
            setOnlineLobbyModal({
              isOpen: true,
              initialFormat: format,
              initialSide: side,
            });
          }}
          onResumeGame={handleResumeGame}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        <OnlineLobbyModal
          isOpen={onlineLobbyModal.isOpen}
          room={onlineRoom}
          initialFormat={onlineLobbyModal.initialFormat}
          initialSide={onlineLobbyModal.initialSide}
          onOpenDeckBuilder={(side) => {
            returnToOnlineLobbyAfterDeckRef.current = true;
            setOnlineLobbyModal((prev) => ({ ...prev, isOpen: false }));
            handleOpenDeckBuilder(side);
          }}
          onClose={() =>
            setOnlineLobbyModal((prev) => ({ ...prev, isOpen: false }))
          }
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onOpenEmulator={handleOpenEmulator}
          onOpenRules={() => setIsRulesOpen(true)}
        />
        <ProfileModal
          isOpen={isProfileOpen}
          profile={userProfile}
          onSaveProfile={handleSaveUserProfile}
          onResetAllProgress={handleResetAllProgress}
          onLogout={handleLogout}
          onClose={() => setIsProfileOpen(false)}
        />
        <SupplyShopModal
          isOpen={shopModal.isOpen}
          initialTab={shopModal.tab}
          initialPetId={shopModal.petId}
          profile={userProfile}
          onUpdateProfileFrame={(frameId) =>
            handleSaveUserProfile({ ...userProfile, frameId })
          }
          onClose={() =>
            setShopModal((prev) => ({ ...prev, isOpen: false, petId: null }))
          }
        />
        <RewardsHubModal
          isOpen={rewardsHubOpen}
          campaignCompletedCount={campaignCompletedTotal}
          onClose={() => setRewardsHubOpen(false)}
        />
        <LevelUpModal
          reward={pendingLevelUpReward}
          onClose={() => setPendingLevelUpReward(null)}
        />
        <PetSelectorModal
          isOpen={isPetSelectorOpen}
          onClose={() => setIsPetSelectorOpen(false)}
          onOpenShopPets={(petId) => {
            setIsPetSelectorOpen(false);
            setShopModal({ isOpen: true, tab: 'pets', petId });
          }}
        />
        <NicknameOnboardingModal
          isOpen={showOnboarding}
          onComplete={handleCompleteOnboarding}
        />
      </>
    );
  }

  // Render 15-Card Custom Deck Builder
  if (gameState.phase === 'deck_builder') {
    return (
      <>
        <DeckBuilder
          initialDecks={customDecks}
          initialSide={deckBuilderInitialSide}
          onSaveDecks={handleSaveCustomDecks}
          onBackToMenu={handleQuitToMenu}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
          onOpenPets={() => setIsPetSelectorOpen(true)}
          onOpenShopTab={(tab) =>
            setShopModal({ isOpen: true, tab, petId: null })
          }
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onOpenEmulator={handleOpenEmulator}
          onOpenRules={() => setIsRulesOpen(true)}
        />
        <SupplyShopModal
          isOpen={shopModal.isOpen}
          initialTab={shopModal.tab}
          initialPetId={shopModal.petId}
          profile={userProfile}
          onUpdateProfileFrame={(frameId) =>
            handleSaveUserProfile({ ...userProfile, frameId })
          }
          onClose={() =>
            setShopModal((prev) => ({ ...prev, isOpen: false, petId: null }))
          }
        />
        <PetSelectorModal
          isOpen={isPetSelectorOpen}
          onClose={() => setIsPetSelectorOpen(false)}
          onOpenShopPets={(petId) => {
            setIsPetSelectorOpen(false);
            setShopModal({ isOpen: true, tab: 'pets', petId });
          }}
        />
      </>
    );
  }

  // Render Card Encyclopedia Mode (Full Faction Archive & Hidden Spells)
  if (gameState.phase === 'encyclopedia') {
    return (
      <>
        <CardEncyclopedia
          onBackToMenu={handleQuitToMenu}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onOpenEmulator={handleOpenEmulator}
          onOpenRules={() => setIsRulesOpen(true)}
        />
      </>
    );
  }

  // Render Headless Battle Emulator & Statistics Tables
  if (gameState.phase === 'emulator') {
    return <EmulatorView onBackToMenu={handleQuitToMenu} />;
  }

  // Render Campaign Faction Selection
  if (gameState.phase === 'campaign_select') {
    return (
      <>
        <CampaignFactionSelect
          resistanceCompletedCount={resistanceCompletedIds.length}
          resistanceTotalStages={resistanceStages.length}
          worldCompletedCount={worldCompletedIds.length}
          worldTotalStages={worldStages.length}
          isWorldUnlocked={isResistanceWorldUnlocked}
          darkCompletedCount={darkCompletedIds.length}
          darkTotalStages={darkStages.length}
          darkWorldCompletedCount={darkWorldCompletedIds.length}
          darkWorldTotalStages={darkWorldStages.length}
          isDarkWorldUnlocked={isDarkWorldUnlocked}
          onSelectFaction={handleSelectCampaignFaction}
          onBackToMenu={handleQuitToMenu}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onOpenEmulator={handleOpenEmulator}
          onOpenRules={() => setIsRulesOpen(true)}
        />
      </>
    );
  }

  // Render Training Base Race Selection
  if (gameState.phase === 'training_select') {
    return (
      <>
        <TrainingSelectScreen
          onSelectRace={handleStartTraining}
          onBackToMenu={handleQuitToMenu}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onOpenEmulator={handleOpenEmulator}
          onOpenRules={() => setIsRulesOpen(true)}
        />
      </>
    );
  }

  // Render Campaign Map
  if (gameState.phase === 'campaign_map') {
    const citadelStagesForSide = getCampaignStagesBySide(
      selectedCampaignSide,
      'citadel'
    );
    const worldStagesForSide = getCampaignStagesBySide(
      selectedCampaignSide,
      'world'
    );
    const citadelCompletedForSide =
      campaignProgress.completedStages[selectedCampaignSide] ?? [];
    const worldCompletedForSide =
      campaignProgress.completedWorldStages[selectedCampaignSide] ?? [];
    const mapStages = getCampaignStagesBySide(
      selectedCampaignSide,
      selectedCampaignChapter
    );
    const completedForChapter =
      selectedCampaignChapter === 'world'
        ? worldCompletedForSide
        : citadelCompletedForSide;
    const worldUnlockedForSide = isWorldCampaignUnlocked(
      campaignProgress,
      selectedCampaignSide
    );

    return (
      <>
        <CampaignMap
          side={selectedCampaignSide}
          chapterId={selectedCampaignChapter}
          onSelectChapter={handleSelectCampaignChapter}
          isWorldUnlocked={worldUnlockedForSide}
          citadelCompletedCount={citadelCompletedForSide.length}
          citadelTotalStages={citadelStagesForSide.length}
          worldCompletedCount={worldCompletedForSide.length}
          worldTotalStages={worldStagesForSide.length}
          stages={mapStages}
          completedStageIds={completedForChapter}
          onStartStage={handleRequestCampaignStage}
          onOpenPrologue={
            selectedCampaignChapter === 'citadel' || worldUnlockedForSide
              ? handleOpenPrologueCutscene
              : undefined
          }
          onOpenFinale={handleOpenFinaleCutscene}
          onResetAllCampaigns={handleResetAllCampaigns}
          onInspectCard={(card, ownerLabel) => {
            sound.playSelect();
            setInspectModal({
              card,
              mode: 'inspect',
              ownerLabel,
            });
          }}
          onBackToFactions={handleOpenCampaign}
          onBackToMenu={handleQuitToMenu}
          onOpenRules={() => setIsRulesOpen(true)}
          onOpenSettings={() => setIsSettingsOpen(true)}
        />
        <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
        <SettingsModal
          isOpen={isSettingsOpen}
          onClose={() => setIsSettingsOpen(false)}
          onOpenEmulator={handleOpenEmulator}
          onOpenRules={() => setIsRulesOpen(true)}
        />
        <CardInspectModal
          inspectState={inspectModal}
          isSelected={false}
          selectedCount={0}
          maxSelectable={3}
          onConfirmSelect={() => setInspectModal(null)}
          onClose={() => setInspectModal(null)}
        />
        {campaignCutscene && (() => {
          const cutscene = campaignCutscene;
          const isDarkMapCutscene = selectedCampaignSide === 'dark_side';
          return (
            <CampaignCutsceneOverlay
              lines={cutscene.lines}
              stage={
                cutscene.kind === 'pre_battle' ||
                cutscene.kind === 'mid_battle_event'
                  ? cutscene.stage
                  : undefined
              }
              headerKicker={
                cutscene.kind === 'pre_battle'
                  ? `${cutscene.stage.actTitle} · Этап ${cutscene.stage.id}`
                  : cutscene.kind === 'mid_battle_event'
                  ? cutscene.kicker
                  : cutscene.kind === 'prologue'
                  ? isDarkMapCutscene
                    ? 'Пролог · Кампания Тёмной стороны'
                    : 'Пролог · Кампания Сопротивления'
                  : cutscene.kind === 'world_prologue'
                  ? isDarkMapCutscene
                    ? 'Глава II · Диверсии Тьмы'
                    : 'Глава II · Спустя 3 месяца'
                  : cutscene.kind === 'finale'
                  ? isDarkMapCutscene
                    ? 'Финал главы I · Осада Цитадели'
                    : 'Финал главы I · Победа Сопротивления'
                  : isDarkMapCutscene
                  ? 'Финал Мировой кампании Тьмы'
                  : 'Финал Мировой кампании'
              }
              headerTitle={
                cutscene.kind === 'pre_battle'
                  ? cutscene.stage.title
                  : cutscene.kind === 'mid_battle_event'
                  ? cutscene.title
                  : cutscene.kind === 'prologue'
                  ? isDarkMapCutscene
                    ? 'Открытие портала Бездны'
                    : 'Нападение на лагерь Сопротивления'
                  : cutscene.kind === 'world_prologue'
                  ? isDarkMapCutscene
                    ? 'Четверо уцелевших в тени'
                    : 'Новая угроза: Эхо Тьмы'
                  : cutscene.kind === 'finale'
                  ? isDarkMapCutscene
                    ? 'Из пепла Цитадели'
                    : 'Демон повержен'
                  : isDarkMapCutscene
                  ? 'Торжество вечной ночи'
                  : 'Сеть аномалий уничтожена'
              }
              finalActionLabel={
                cutscene.kind === 'pre_battle' ||
                cutscene.kind === 'mid_battle_event'
                  ? 'В бой!'
                  : cutscene.kind === 'prologue'
                  ? 'На карту боевых действий'
                  : cutscene.kind === 'world_prologue'
                  ? 'На Карту мира'
                  : 'Вернуться на карту'
              }
              finalActionVariant={
                cutscene.kind === 'pre_battle' ||
                cutscene.kind === 'mid_battle_event'
                  ? 'emerald'
                  : 'primary'
              }
              finalActionIcon={
                cutscene.kind === 'pre_battle' ||
                cutscene.kind === 'mid_battle_event'
                  ? 'battle'
                  : cutscene.kind === 'finale' ||
                    cutscene.kind === 'world_finale'
                  ? 'trophy'
                  : 'continue'
              }
              cancelLabel={cutscene.kind === 'pre_battle' ? 'К карте' : undefined}
              onCancel={
                cutscene.kind === 'pre_battle'
                  ? () => {
                      sound.playSelect();
                      setCampaignCutscene(null);
                    }
                  : undefined
              }
              onComplete={() => {
                sound.playSelect();
                if (cutscene.kind === 'pre_battle') {
                  handleStartCampaignStage(cutscene.stage);
                } else if (cutscene.kind === 'prologue') {
                  markPrologueSeen();
                  setCampaignCutscene(null);
                } else if (cutscene.kind === 'world_prologue') {
                  markWorldPrologueSeen();
                  setCampaignCutscene(null);
                } else {
                  setCampaignCutscene(null);
                }
              }}
            />
          );
        })()}
      </>
    );
  }

  // Render Pass Device screen for Hotseat PvP
  if (gameState.phase === 'pass_device') {
    return (
      <PassDeviceScreen
        nextPlayerName={gameState.player2.name}
        nextPlayerSide={gameState.player2.side}
        onContinue={() => {
          sound.playSelect();
          setGameState((prev) => ({ ...prev, phase: 'p2_select' }));
        }}
      />
    );
  }

  // Active Game Screen
  const isP1Turn = gameState.phase === 'p1_select';
  const isP2Turn = gameState.phase === 'p2_select';
  const isResolving = gameState.phase === 'battle_resolving';
  const isEnded = gameState.phase === 'battle_ended';
  const isReady = gameState.phase === 'ready_to_battle';

  const p1PredeployedCount = gameState.predeployedAllies?.length ?? 0;
  const maxSelectP1 = Math.min(
    Math.max(0, 3 - p1PredeployedCount),
    gameState.player1.hand.length
  );
  const maxSelectP2 = Math.min(3, gameState.player2.hand.length);

  const activeTrainingLessonP1 =
    gameState.training && isP1Turn
      ? getTrainingRoundLesson(gameState.training.side, gameState.roundNumber)
      : undefined;
  const trainingRequiredCardIds = activeTrainingLessonP1
    ? activeTrainingLessonP1.recommendedPlayerCardIds.filter((id) =>
        gameState.player1.hand.some((c) => c.id === id)
      )
    : [];
  const trainingLockedOutIds =
    trainingRequiredCardIds.length > 0
      ? gameState.player1.hand
          .filter((c) => !trainingRequiredCardIds.includes(c.id))
          .map((c) => c.id)
      : [];
  const isTrainingSelectionValid =
    trainingRequiredCardIds.length === 0 ||
    (gameState.player1.selectedCardIds.length === trainingRequiredCardIds.length &&
      trainingRequiredCardIds.every((id) =>
        gameState.player1.selectedCardIds.includes(id)
      ));

  const isOnlineMatch = gameState.mode === 'pvp_online';
  const isOnlineSelectionLocked = isOnlineMatch && onlineSyncMeta.myLockedIn;

  const canConfirmP1 =
    isP1Turn &&
    !isOnlineSelectionLocked &&
    isTrainingSelectionValid &&
    gameState.player1.selectedCardIds.length <= maxSelectP1 &&
    (isOnlineMatch
      ? gameState.player1.selectedCardIds.length === maxSelectP1
      : gameState.player1.selectedCardIds.length > 0 ||
        (p1PredeployedCount > 0 && maxSelectP1 === 0));

  const canConfirmP2 =
    isP2Turn &&
    gameState.player2.selectedCardIds.length > 0 &&
    gameState.player2.selectedCardIds.length <= maxSelectP2;

  // Available Spells for Old Wizard Modal & Eligible Discard Creatures for Necromancer Modal
  const currentCardActing = gameState.activeBattleQueue[gameState.currentTurnIndex];
  const actingOwnerHand =
    currentCardActing?.owner === 'player1'
      ? gameState.player1.hand
      : gameState.player2.hand;
  const actingOwnerDiscard =
    currentCardActing?.owner === 'player1'
      ? gameState.player1.discard
      : gameState.player2.discard;
  const onlineChoiceOptions =
    isOnlineMatch && onlineSyncMeta.pendingChoice?.owner === 'player1'
      ? onlineSyncMeta.pendingChoice.options
      : null;
  const wizardSpellsHand =
    onlineChoiceOptions && onlineSyncMeta.pendingChoice?.modalKind === 'wizard'
      ? onlineChoiceOptions
      : actingOwnerHand.filter((c) => c.type === 'magic');
  const coldCalcEligibleHand =
    onlineChoiceOptions && onlineSyncMeta.pendingChoice?.modalKind === 'cold_calc'
      ? onlineChoiceOptions
      : actingOwnerHand.filter((c) => c.type === 'creature');
  const conjurerAvailableSummons =
    onlineChoiceOptions && onlineSyncMeta.pendingChoice?.modalKind === 'conjurer'
      ? onlineChoiceOptions
      : currentCardActing
      ? getAvailableSummonOptions(
          currentCardActing.card.id === 'quantum_constructor'
            ? ['sapper_drone', 'stealth_probe']
            : ['imp', 'evil_spirit'],
          currentCardActing.owner,
          gameState.activeBattleQueue,
          actingOwnerDiscard
        )
      : [];
  const necromancerEligibleDiscard =
    onlineChoiceOptions && onlineSyncMeta.pendingChoice?.modalKind === 'necromancer'
      ? onlineChoiceOptions
      : actingOwnerDiscard.filter(
          (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
        );
  const evacuationEligibleCards =
    onlineChoiceOptions && onlineSyncMeta.pendingChoice?.modalKind === 'evacuation'
      ? onlineChoiceOptions
      : currentCardActing
      ? gameState.activeBattleQueue
          .filter(
            (c) =>
              c.owner === currentCardActing.owner &&
              !c.isDestroyed &&
              !c.isEvacuated &&
              !c.isPredeployedAlly &&
              c.instanceId !== currentCardActing.instanceId &&
              c.card.type === 'creature'
          )
          .map((c) => c.card)
      : [];

  // Opposing battlefield rows arranged left-to-right by slotIndex
  const player2BattleCards = gameState.activeBattleQueue
    .filter((c) => c.owner === 'player2')
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));
  const player1BattleCards = gameState.activeBattleQueue
    .filter((c) => c.owner === 'player1')
    .sort((a, b) => (a.slotIndex ?? 0) - (b.slotIndex ?? 0));

  // Live Force Balance counter for top header
  const activeP1FieldCount = isResolving
    ? gameState.activeBattleQueue.filter(
        (c) => c.owner === 'player1' && !c.isDestroyed && !c.isEvacuated
      ).length
    : 0;
  const activeP2FieldCount = isResolving
    ? gameState.activeBattleQueue.filter(
        (c) => c.owner === 'player2' && !c.isDestroyed && !c.isEvacuated
      ).length
    : 0;
  const p1LiveForces =
    gameState.player1.hand.length +
    (isResolving ? activeP1FieldCount : p1PredeployedCount);
  const p2LiveForces = gameState.player2.hand.length + activeP2FieldCount;
  const totalLiveForces = Math.max(1, p1LiveForces + p2LiveForces);
  const p1ForcePct = Math.round((p1LiveForces / totalLiveForces) * 100);
  const isP1Resistance = gameState.player1.side === 'resistance';
  const isP1Cyber = gameState.player1.side === 'cyber_aliens';
  const isP2Resistance = gameState.player2.side === 'resistance';
  const isP2Cyber = gameState.player2.side === 'cyber_aliens';
  const isEnemySideHidden = Boolean(gameState.isEnemySideHidden);

  // Round-end summary counts
  const p1RoundLosses = isEnded
    ? player1BattleCards.filter(
        (c) => c.isDestroyed || (!c.isEvacuated && c.card.isSingleUse)
      ).length
    : 0;
  const p2RoundLosses = isEnded
    ? player2BattleCards.filter(
        (c) => c.isDestroyed || (!c.isEvacuated && c.card.isSingleUse)
      ).length
    : 0;

  return (
    <div className="h-dvh w-screen overflow-hidden bg-[#080c12] text-[#eef5fb] flex flex-col font-sans select-none">
      {/* Slim Fixed Brushed-Steel Command Header Bar */}
      <header className="h-10 sm:h-11 landscape-sm:h-8 px-2 sm:px-4 landscape-sm:px-2 steel-bar border-x-0 border-t-0 border-b-[#364b60] flex items-center justify-between gap-1.5 sm:gap-2 z-40 shrink-0">
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0">
          <GameButton
            variant="secondary"
            size="xs"
            onClick={
              gameState.training
                ? handleOpenTraining
                : gameState.campaign
                ? handleReturnToCampaignMap
                : handleQuitToMenu
            }
            className="shrink-0"
          >
            {gameState.training
              ? '← База'
              : gameState.campaign
              ? '← Карта'
              : '← Меню'}
          </GameButton>
          <div className="hidden sm:block h-4 w-px bg-[#2f4254] shrink-0" />
          <div className="flex items-center gap-1 sm:gap-1.5 min-w-0">
            <h1 className="hidden sm:inline font-display text-xs sm:text-sm font-semibold text-[#eef5fb] uppercase tracking-[0.07em] truncate">
              {gameState.training
                ? 'Тренировка · Ход'
                : gameState.campaign
                ? `Эт.${gameState.campaign.stageId} · Ход`
                : gameState.battleFormat === 'custom_15'
                ? 'Битва · Ход'
                : gameState.battleFormat === 'all_cards'
                ? 'Куча-мала · Ход'
                : 'Ход'}
            </h1>
            <LedCounter
              value={`${String(gameState.roundNumber).padStart(2, '0')}/${MAX_BATTLE_ROUNDS}`}
              size="xs"
              className={
                gameState.roundNumber >= MAX_BATTLE_ROUNDS - 2
                  ? 'border-[#d64a42] shadow-[0_0_10px_rgba(232,68,58,0.45)]'
                  : ''
              }
            />
          </div>
          <span className="text-[11px] font-led text-[#90a6ba] hidden xl:inline shrink-0 uppercase tracking-wider truncate">
            ·{' '}
            {gameState.training
              ? getTrainingCurriculum(gameState.training.side).mentorName
              : gameState.campaign
              ? getCampaignStage(
                  gameState.campaign.side,
                  gameState.campaign.stageId,
                  gameState.campaign.chapterId ?? 'citadel'
                )?.title ?? 'Кампания'
              : gameState.mode === 'bot'
              ? 'Против бота'
              : gameState.mode === 'pvp_online'
              ? 'По сети 1×1'
              : 'На одном телефоне'}
          </span>
        </div>

        {/* Center Live Force Balance Gauge (compact on mobile, wide on desktop) */}
        <div
          title={`Вы ${p1LiveForces} : ${p2LiveForces} Враг`}
          className="flex items-center gap-1.5 sm:gap-2 px-1.5 sm:px-2.5 py-0.5 sm:py-1 rounded-[4px] bg-[#0a1017]/92 border border-[#2a3b4c] shrink-0"
        >
          <span
            className={`font-led text-[11px] sm:text-xs font-bold tabular-nums ${
              isP1Resistance
                ? 'text-[#84d2ea]'
                : isP1Cyber
                ? 'text-[#5ce6b0]'
                : 'text-[#ef7c6b]'
            }`}
          >
            {p1LiveForces}
          </span>

          <div className="w-12 sm:w-24 xl:w-32 h-1.5 sm:h-2 rounded-[2px] bg-[#101822] overflow-hidden flex border border-[#2f4254]">
            <div
              style={{ width: `${p1ForcePct}%` }}
              className={`h-full transition-all duration-300 ${
                isP1Resistance
                  ? 'bg-gradient-to-r from-[#2c7d96] to-[#6cd2ee]'
                  : isP1Cyber
                  ? 'bg-gradient-to-r from-[#1c7c5c] to-[#4de0ab]'
                  : 'bg-gradient-to-r from-[#8f2924] to-[#e66155]'
              }`}
            />
            <div
              className={`h-full flex-1 transition-all duration-300 ${
                isEnemySideHidden
                  ? 'bg-gradient-to-l from-[#3c4652] to-[#748291]'
                  : isP2Resistance
                  ? 'bg-gradient-to-l from-[#2c7d96] to-[#6cd2ee]'
                  : isP2Cyber
                  ? 'bg-gradient-to-l from-[#1c7c5c] to-[#4de0ab]'
                  : 'bg-gradient-to-l from-[#8f2924] to-[#e66155]'
              }`}
            />
          </div>

          <span
            className={`font-led text-[11px] sm:text-xs font-bold tabular-nums ${
              isEnemySideHidden
                ? 'text-[#90a6ba]'
                : isP2Resistance
                ? 'text-[#84d2ea]'
                : isP2Cyber
                ? 'text-[#5ce6b0]'
                : 'text-[#ef7c6b]'
            }`}
          >
            {p2LiveForces}
          </span>
        </div>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <GameButton
            variant="secondary"
            size="xs"
            onClick={() => {
              sound.playUiClick();
              setMobileLogOpen(true);
            }}
            className={gameState.training ? '' : 'lg:hidden'}
            title="Журнал боя"
            aria-label="Журнал боя"
          >
            <ScrollText className="w-3.5 h-3.5 text-[#85d3ed]" />
            <span className="font-led text-[10px] font-bold tabular-nums">
              {gameState.battleLog.length}
            </span>
          </GameButton>

          {gameState.phase !== 'game_over' && (
            <GameButton
              variant="crimson"
              size="xs"
              onClick={() => {
                sound.playSelect();
                setAutoPlay(false);
                setSurrenderModalOpen(true);
              }}
              title="Сдаться"
              aria-label="Сдаться"
            >
              <Flag className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Сдаться</span>
            </GameButton>
          )}

          <SettingsButton onClick={() => setIsSettingsOpen(true)} />
        </div>
      </header>

      {/* Fixed-Viewport Play Area: Left Mentor Silhouette (desktop + mobile landscape) / Battle Log Sidebar (desktop) + Unified Seamless Table */}
      <main
        className={`flex-1 min-h-0 w-full grid grid-cols-1 ${
          gameState.training
            ? 'landscape-sm:grid-cols-[204px_1fr] lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr]'
            : 'lg:grid-cols-[320px_1fr] xl:grid-cols-[360px_1fr]'
        } overflow-hidden`}
      >
        {/* LEFT SIDEBAR: Standing Mentor Silhouette (in Training Base) OR Battle Event Log */}
        {gameState.training ? (
          <TrainingMentorPanel
            gameState={gameState}
            onIntroStepChange={handleTrainingIntroStep}
            onCompleteIntro={handleTrainingCompleteIntro}
            onStageRecommendedCombo={handleStageRecommendedCombo}
            onOpenBattleLogDrawer={() => setMobileLogOpen(true)}
            variant="sidebar"
          />
        ) : (
          <aside className="hidden lg:flex flex-col min-h-0 p-2.5 bg-[#0a1017]/95 border-r border-[#2a3b4c] z-10">
            <BattleLog
              logs={gameState.battleLog}
              maxHeight=""
              className="h-full min-h-0"
            />
          </aside>
        )}

        {/* UNIFIED SEAMLESS GAME TABLE (Zero boxed zones, zero page scroll) */}
        <div
          style={
            {
              '--battle-speed': battleSpeed === 2 ? '0.55' : '1',
            } as React.CSSProperties
          }
          className={`relative h-full min-h-0 w-full flex flex-col justify-between overflow-hidden px-2 sm:px-5 landscape-sm:px-2 py-1.5 landscape-sm:py-0.5 bg-[#080c12] ${
            battlefieldShaking ? 'animate-battlefield-shake' : ''
          }`}
        >
          {/* Battlefield background artwork — custom Arena Skin or Player 1 faction bastion */}
          {(() => {
            const activeArena = getArenaSkinById(economy.equippedArenaId);
            const arenaBg = activeArena.isAutoFaction
              ? getBattlefieldBackgroundBySide(gameState.player1.side)
              : activeArena.previewImage;
            return (
              <>
                <div
                  aria-hidden="true"
                  style={{
                    backgroundImage: `url(${arenaBg})`,
                  }}
                  className="pointer-events-none absolute inset-0 bg-cover bg-center bg-no-repeat"
                />
                {!activeArena.isAutoFaction && (
                  <>
                    <div
                      aria-hidden="true"
                      style={{ background: activeArena.overlayGradient }}
                      className="pointer-events-none absolute inset-0"
                    />
                    <div
                      aria-hidden="true"
                      style={{
                        backgroundImage: `linear-gradient(${activeArena.gridColor} 1px, transparent 1px), linear-gradient(90deg, ${activeArena.gridColor} 1px, transparent 1px)`,
                        backgroundSize: '42px 42px',
                      }}
                      className="pointer-events-none absolute inset-0 opacity-40"
                    />
                  </>
                )}
              </>
            );
          })()}

          {/* Living Battlefield Rift Glow & Floating Embers */}
          <BattlefieldAmbientLayer side={gameState.player1.side} />

          {/* Tactical Pet 60fps Canvas Particle & Physics VFX */}
          <PetBattleCanvasVfx
            activeEffect={petBattle.activeEffect}
            originRef={petBattle.originRef}
            onTriggerCardBounce={triggerPetCardBounce}
            onTriggerEnemyBurn={triggerPetEnemyBurn}
            onTriggerEnemyShake={triggerPetEnemyShake}
            onCompleteEffect={petBattle.clearActiveEffect}
          />

          {/* Subtle top/bottom atmospheric vignette keeping the central rift vivid */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#060a10]/58 via-transparent to-[#060a10]/64"
          />

          <div className="relative z-10 flex-1 min-h-0 w-full flex flex-col justify-between overflow-visible">
          {gameState.training && (
            <TrainingMentorPanel
              gameState={gameState}
              onIntroStepChange={handleTrainingIntroStep}
              onCompleteIntro={handleTrainingCompleteIntro}
              onStageRecommendedCombo={handleStageRecommendedCombo}
              onOpenBattleLogDrawer={() => setMobileLogOpen(true)}
              variant="compact"
            />
          )}
          {/* TOP HAND: PLAYER 2 */}
          <HandZone
            cards={gameState.player2.hand}
            selectedCardIds={gameState.player2.selectedCardIds}
            isSelectable={isP2Turn && !gameState.player2.isBot}
            onToggleSelect={(card) => toggleCardSelect('player2', card.id)}
            onDragToBattlefield={(card) => toggleCardSelect('player2', card.id)}
            battlefieldDropRef={arenaRef}
            onDragOverBattlefieldChange={(isOver, card) =>
              setDragDropStatus({ isOver, card })
            }
            canStageMore={gameState.player2.selectedCardIds.length < maxSelectP2}
            onInspectCard={(card) =>
              openHandCardInspect(
                'player2',
                card,
                isP2Turn && !gameState.player2.isBot
              )
            }
            playerName={gameState.player2.name}
            playerSide={gameState.player2.side}
            discardCount={gameState.player2.discard.length}
            discardCards={gameState.player2.discard}
            onOpenDiscard={() =>
              setDiscardModal({
                isOpen: true,
                title: `Потери (${gameState.player2.name})`,
                cards: gameState.player2.discard,
              })
            }
            isBot={gameState.player2.isBot}
            isOpponent={gameState.mode === 'bot' || !isP2Turn}
            hideIdentity={isEnemySideHidden}
            isCompactBattle={isReady || isResolving || isEnded}
            hideSelectedFromFan={isP2Turn && !gameState.player2.isBot}
            fatigueByCardId={gameState.player2.fatigueByCardId}
            isPetBounce={petBounceActive}
            isPetBurned={petBurnActive}
            isPetImpactShake={petEnemyShakeActive}
          />

          {/* CENTER ARENA: Open Table Felt / Opposing Battle Lines + Trajectory VFX */}
          <div
            ref={arenaRef}
            className="flex-1 min-h-0 w-full flex flex-col items-center justify-center relative overflow-visible py-1 landscape-sm:py-0"
          >
            {/* Non-Blocking Slim Top-Center Turn Ticker (never obscures cards or staging slots) */}
            {turnBanner && (
              <div
                key={turnBanner.key}
                className="pointer-events-none absolute top-0.5 left-1/2 -translate-x-1/2 z-50 px-3"
              >
                <div
                  className={`animate-turn-ticker flex items-center gap-2 px-3.5 py-1 rounded-[4px] bg-[#0b1118]/94 border backdrop-blur-sm shadow-[0_6px_22px_rgba(0,0,0,0.85)] whitespace-nowrap ${
                    turnBanner.side === 'dark_side'
                      ? 'border-[#cf4d42]/80'
                      : turnBanner.side === 'cyber_aliens'
                      ? 'border-[#34d399]/80'
                      : 'border-[#5fbcd9]/80'
                  }`}
                >
                  <span
                    className={`font-display text-xs sm:text-sm font-bold uppercase tracking-[0.09em] ${
                      turnBanner.side === 'dark_side'
                        ? 'text-[#f59082]'
                        : turnBanner.side === 'cyber_aliens'
                        ? 'text-[#6ee7b7]'
                        : 'text-[#8ad9f2]'
                    }`}
                  >
                    {turnBanner.title}
                  </span>
                  {turnBanner.subtitle && (
                    <>
                      <span aria-hidden="true" className="text-[#5b7186]">
                        ·
                      </span>
                      <span className="text-xs text-[#d5e3ef] font-medium">
                        {turnBanner.subtitle}
                      </span>
                    </>
                  )}
                </div>
              </div>
            )}

            {/* Archetype Source-to-Target Trajectory VFX SVG Layer */}
            <BattleVfxLayer vfx={activeVfx} />

            {(() => {
              const renderLeftFlankSpacer = () => (
                <div className="hidden lg:block landscape-sm:block lg:order-1 landscape-sm:order-1" />
              );

              if (isReady) {
                return (
                  <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_minmax(256px,1fr)] items-center gap-y-2 lg:gap-y-0 gap-x-2 relative overflow-visible battle-arena-grid">
                    <RiftDivider
                      direction="full"
                      className="hidden lg:block pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 z-0 opacity-90"
                    />
                    {renderLeftFlankSpacer()}

                    {/* Center Stage: Hidden Opposing Cards */}
                    <div className="order-1 lg:order-2 landscape-sm:order-2 w-full max-w-full flex flex-col items-center justify-center gap-1.5 sm:gap-3 landscape-sm:gap-1 relative z-10 overflow-visible">
                      {/* Top Line: Player 2 Hidden Cards */}
                      <div className="w-full flex flex-col items-center gap-1 landscape-sm:gap-0.5">
                        <span
                          className={`px-2.5 py-0.5 landscape-sm:py-0 rounded-[3px] steel-bar text-[11px] landscape-sm:text-[10px] font-display font-semibold uppercase tracking-[0.07em] ${
                            isEnemySideHidden
                              ? 'text-[#b8c4d0] border-[#434e5a]'
                              : isP2Resistance
                              ? 'text-[#9bdcf0] border-[#3a687a]'
                              : isP2Cyber
                              ? 'text-[#6ee7b7] border-[#27634d]'
                              : 'text-[#f29d94] border-[#6e3136]'
                          }`}
                        >
                          {gameState.player2.name}
                        </span>
                        <div className="flex flex-wrap sm:flex-nowrap gap-1.5 sm:gap-3 landscape-sm:gap-2 justify-center max-w-full">
                          {gameState.player2.selectedCardIds.map((id, idx) => (
                            <div
                              key={`p2-ready-${idx}`}
                              data-pet-enemy-card="true"
                              className="animate-card-deal"
                            >
                              <CardView
                                card={gameState.player2.hand.find((c) => c.id === id)!}
                                size="battle"
                                isFaceDown={true}
                                isBackHidden={isEnemySideHidden}
                                isRevealed={false}
                                isPetBounce={petBounceActive}
                                isPetBurned={petBurnActive}
                                isPetImpactShake={petEnemyShakeActive}
                              />
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* Center Rift Seam */}
                      <div className="w-full flex items-center justify-center py-0.5 landscape-sm:py-0">
                        <RiftDivider className="w-full lg:opacity-0" />
                      </div>

                      {/* Bottom Line: Player 1 Pre-deployed & Hidden Cards */}
                      <div className="w-full flex flex-col items-center gap-1 landscape-sm:gap-0.5">
                        <div className="flex flex-wrap sm:flex-nowrap gap-1.5 sm:gap-3 landscape-sm:gap-2 justify-center items-center max-w-full">
                          {(gameState.predeployedAllies ?? []).map((card, idx) => (
                            <div
                              key={`p1-ready-predeployed-${card.id}-${idx}`}
                              className="relative animate-card-deal"
                            >
                              <CardView
                                card={card}
                                size="battle"
                                isFaceDown={false}
                                isRevealed={true}
                                isPetBounce={petBounceActive}
                                className="drop-shadow-[0_0_14px_rgba(235,180,82,0.5)]"
                              />
                              <div className="pointer-events-none absolute -top-1.5 -right-1.5 z-40 px-1.5 h-5 btn-chamfer-sm bg-[#2b1e0a]/95 border border-[#eab354] text-[#ffe4a8] flex items-center gap-1 shadow-md">
                                <Layers className="w-2.5 h-2.5" />
                                <span className="hidden sm:inline font-display text-[9px] uppercase tracking-wider font-bold">
                                  Стол
                                </span>
                              </div>
                            </div>
                          ))}
                          {gameState.player1.selectedCardIds.map((id, idx) => (
                            <div key={`p1-ready-${idx}`} className="animate-card-deal">
                              <CardView
                                card={gameState.player1.hand.find((c) => c.id === id)!}
                                size="battle"
                                isFaceDown={true}
                                isRevealed={false}
                                isPetBounce={petBounceActive}
                              />
                            </div>
                          ))}
                        </div>
                        <span
                          className={`px-2.5 py-0.5 landscape-sm:py-0 rounded-[3px] steel-bar text-[11px] landscape-sm:text-[10px] font-display font-semibold uppercase tracking-[0.07em] ${
                            isP1Resistance
                              ? 'text-[#9bdcf0] border-[#3a687a]'
                              : isP1Cyber
                              ? 'text-[#6ee7b7] border-[#27634d]'
                              : 'text-[#f29d94] border-[#6e3136]'
                          }`}
                        >
                          {gameState.player1.name} (Вы)
                        </span>
                      </div>
                    </div>

                    {/* Thumb-Zone Mobile / Right Flank Desktop: Reveal Button + Pet */}
                    <div className="order-2 lg:order-3 landscape-sm:order-3 w-full lg:w-auto flex items-center justify-between lg:justify-start landscape-sm:justify-start lg:pl-5 xl:pl-10 z-30">
                      <div className="w-full lg:w-auto flex flex-row-reverse lg:flex-col landscape-sm:flex-col items-center justify-between lg:justify-center gap-2 lg:gap-1">
                        <GameButton
                          variant="primary"
                          size="lg"
                          withOrnaments
                          onClick={handleStartBattle}
                          className="flex-1 lg:flex-initial lg:min-w-[216px] landscape-sm:min-w-[144px]"
                        >
                          <Swords className="w-4 h-4" />
                          <span>Вскрыть карты</span>
                        </GameButton>
                        <PetBattleCompanionButton
                          pet={petBattle.pet}
                          visualState={petBattle.visualState}
                          callout={petBattle.callout}
                          onClick={petBattle.triggerPetTap}
                          buttonRef={petBattle.originRef}
                          className="shrink-0"
                        />
                      </div>
                    </div>
                  </div>
                );
              }

              if (isResolving || isEnded) {
                return (
              <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_minmax(256px,1fr)] items-center gap-y-2 lg:gap-y-0 gap-x-2 relative overflow-visible battle-arena-grid">
                <RiftDivider
                  direction="full"
                  className="hidden lg:block pointer-events-none absolute inset-x-4 top-1/2 -translate-y-1/2 z-0 opacity-90"
                />
                {renderLeftFlankSpacer()}

                {/* Center Stage: Unobstructed Opposing Battle Lines */}
                <div className="order-1 lg:order-2 landscape-sm:order-2 w-full max-w-full flex flex-col items-center justify-center gap-1.5 sm:gap-3 landscape-sm:gap-1 relative z-10 overflow-visible">
                  {/* Top Line: Player 2 Cards */}
                <div className="w-full flex flex-col items-center gap-0.5 sm:gap-1 landscape-sm:gap-0 overflow-visible">
                  <span
                    className={`px-2.5 py-0.5 landscape-sm:py-0 rounded-[3px] steel-bar text-[11px] landscape-sm:text-[10px] font-display font-semibold uppercase tracking-[0.07em] ${
                      isP2Resistance
                        ? 'text-[#9bdcf0] border-[#3a687a]'
                        : isP2Cyber
                        ? 'text-[#6ee7b7] border-[#27634d]'
                        : 'text-[#f29d94] border-[#6e3136]'
                    }`}
                  >
                    {gameState.player2.name}
                  </span>
                  <div className="flex flex-wrap sm:flex-nowrap gap-1.5 sm:gap-3 landscape-sm:gap-2 justify-center items-center max-w-full overflow-visible">
                    {player2BattleCards.map((bCard, idx) => {
                      const queueIdx = gameState.activeBattleQueue.findIndex(
                        (c) => c.instanceId === bCard.instanceId
                      );
                      const isActing =
                        isResolving &&
                        !activeAnimation &&
                        bCard.instanceId === currentCardActing?.instanceId;
                      const isThisAnimating =
                        activeAnimation?.instanceId === bCard.instanceId;
                      const animClass = isThisAnimating
                        ? activeAnimation.mode === 'arc_attack'
                          ? 'animate-arc-attack'
                          : 'animate-center-cast'
                        : '';
                      const isImpact = Boolean(
                        activeAnimation?.showImpactOverlay &&
                          activeAnimation.impactTargetIds.includes(bCard.instanceId)
                      );
                      const isShield = Boolean(
                        activeAnimation?.showImpactOverlay &&
                          activeAnimation.shieldTargetIds.includes(bCard.instanceId)
                      );
                      const roundEndFate = isEnded
                        ? bCard.isDestroyed
                          ? undefined
                          : bCard.isEvacuated
                          ? 'evacuated'
                          : bCard.card.isSingleUse
                          ? 'discard'
                          : 'survive'
                        : undefined;

                      return (
                        <div
                          key={bCard.instanceId}
                          data-pet-enemy-card="true"
                          ref={(el) => {
                            cardRefs.current[bCard.instanceId] = el;
                          }}
                          className={`overflow-visible ${
                            isFlippingReveal ? '' : 'animate-card-deal'
                          } ${isThisAnimating ? 'relative z-50' : 'relative z-10'}`}
                        >
                          <CardView
                            card={bCard.card}
                            size="battle"
                            isFlippingReveal={isFlippingReveal}
                            flipDelayMs={idx * 70}
                            isCurrentActor={isActing}
                            turnDirection="down"
                            turnOrderNumber={queueIdx >= 0 ? queueIdx + 1 : undefined}
                            isTurnCompleted={
                              isEnded ||
                              (queueIdx >= 0 && queueIdx < gameState.currentTurnIndex)
                            }
                            roundEndFate={roundEndFate}
                            activeAnimationClass={animClass}
                            activeAnimationStyle={
                              isThisAnimating ? activeAnimation.style : undefined
                            }
                            isImpactTarget={isImpact}
                            impactTone={isImpact ? activeAnimation?.impactTone : undefined}
                            isShieldTarget={isShield}
                            combatCallout={cardCallouts[bCard.instanceId]}
                            isDestroyed={bCard.isDestroyed}
                            isDisabled={bCard.isDisabled}
                            isCancelled={bCard.isCancelled}
                            isHypnotized={bCard.isHypnotized}
                            isEvacuated={bCard.isEvacuated}
                            currentRank={bCard.currentRank}
                            currentInitiative={bCard.currentInitiative}
                            currentArmor={bCard.currentArmor}
                            currentDodge={bCard.currentDodge}
                            fatigueLevel={bCard.fatigueLevel}
                            protectedAgainst={bCard.protectedAgainst}
                            overrideTier={0}
                            overrideUseAltArt={false}
                            isPetBounce={petBounceActive}
                            isPetBurned={petBurnActive}
                            isPetImpactShake={petEnemyShakeActive}
                            onClick={() =>
                              openBattleCardInspect(bCard, gameState.player2.name)
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Center Line: Clean Cast Core Anchor & Rift Seam */}
                <div
                  ref={battlefieldCenterRef}
                  className="w-full flex items-center justify-center py-0.5 sm:py-1.5 landscape-sm:py-0 relative overflow-visible"
                >
                  {/* Subtle Core Shockwave synced with BattleVfxLayer during Center Cast */}
                  {activeAnimation?.mode === 'center_cast' && (() => {
                    const theme = VFX_THEME_PALETTE[activeAnimation.effectTheme];
                    return (
                      <div className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 z-30 flex items-center justify-center">
                        <div
                          className="w-44 h-44 rounded-full blur-2xl animate-shockwave"
                          style={{ backgroundColor: theme.glow }}
                        />
                        <div
                          className="absolute w-32 h-32 rounded-full border-2 animate-shockwave"
                          style={{
                            borderColor: theme.primary,
                            boxShadow: `0 0 24px ${theme.glow}`,
                          }}
                        />
                      </div>
                    );
                  })()}

                  <RiftDivider className="w-full lg:opacity-0" />
                </div>

                {/* Bottom Line: Player 1 Cards */}
                <div className="w-full flex flex-col items-center gap-0.5 sm:gap-1 landscape-sm:gap-0 overflow-visible">
                  <div className="flex flex-wrap sm:flex-nowrap gap-1.5 sm:gap-3 landscape-sm:gap-2 justify-center items-center max-w-full overflow-visible">
                    {player1BattleCards.map((bCard, idx) => {
                      const queueIdx = gameState.activeBattleQueue.findIndex(
                        (c) => c.instanceId === bCard.instanceId
                      );
                      const isActing =
                        isResolving &&
                        !activeAnimation &&
                        bCard.instanceId === currentCardActing?.instanceId;
                      const isThisAnimating =
                        activeAnimation?.instanceId === bCard.instanceId;
                      const animClass = isThisAnimating
                        ? activeAnimation.mode === 'arc_attack'
                          ? 'animate-arc-attack'
                          : 'animate-center-cast'
                        : '';
                      const isImpact = Boolean(
                        activeAnimation?.showImpactOverlay &&
                          activeAnimation.impactTargetIds.includes(bCard.instanceId)
                      );
                      const isShield = Boolean(
                        activeAnimation?.showImpactOverlay &&
                          activeAnimation.shieldTargetIds.includes(bCard.instanceId)
                      );
                      const roundEndFate = isEnded
                        ? bCard.isDestroyed
                          ? undefined
                          : bCard.isEvacuated
                          ? 'evacuated'
                          : bCard.card.isSingleUse
                          ? 'discard'
                          : bCard.isPredeployedAlly
                          ? 'stay_on_table'
                          : 'survive'
                        : undefined;

                      return (
                        <div
                          key={bCard.instanceId}
                          ref={(el) => {
                            cardRefs.current[bCard.instanceId] = el;
                          }}
                          className={`overflow-visible ${
                            isFlippingReveal ? '' : 'animate-card-deal'
                          } ${isThisAnimating ? 'relative z-50' : 'relative z-10'}`}
                        >
                          <CardView
                            card={bCard.card}
                            size="battle"
                            isFlippingReveal={isFlippingReveal}
                            flipDelayMs={(player2BattleCards.length + idx) * 65}
                            isCurrentActor={isActing}
                            turnDirection="up"
                            turnOrderNumber={queueIdx >= 0 ? queueIdx + 1 : undefined}
                            isTurnCompleted={
                              isEnded ||
                              (queueIdx >= 0 && queueIdx < gameState.currentTurnIndex)
                            }
                            roundEndFate={roundEndFate}
                            activeAnimationClass={animClass}
                            activeAnimationStyle={
                              isThisAnimating ? activeAnimation.style : undefined
                            }
                            isImpactTarget={isImpact}
                            impactTone={isImpact ? activeAnimation?.impactTone : undefined}
                            isShieldTarget={isShield}
                            combatCallout={cardCallouts[bCard.instanceId]}
                            isDestroyed={bCard.isDestroyed}
                            isDisabled={bCard.isDisabled}
                            isCancelled={bCard.isCancelled}
                            isHypnotized={bCard.isHypnotized}
                            isEvacuated={bCard.isEvacuated}
                            currentRank={bCard.currentRank}
                            currentInitiative={bCard.currentInitiative}
                            currentArmor={bCard.currentArmor}
                            currentDodge={bCard.currentDodge}
                            fatigueLevel={bCard.fatigueLevel}
                            protectedAgainst={bCard.protectedAgainst}
                            isPetBounce={petBounceActive}
                            onClick={() =>
                              openBattleCardInspect(
                                bCard,
                                `${gameState.player1.name} (Вы)`
                              )
                            }
                          />
                        </div>
                      );
                    })}
                  </div>
                  <span
                    className={`px-3 py-0.5 rounded-[3px] steel-bar text-[11px] font-display font-semibold uppercase tracking-[0.09em] ${
                      isP1Resistance
                        ? 'text-[#9bdcf0] border-[#3a687a]'
                        : isP1Cyber
                        ? 'text-[#6ee7b7] border-[#27634d]'
                        : 'text-[#f29d94] border-[#6e3136]'
                    }`}
                  >
                    {gameState.player1.name} (Вы)
                  </span>
                </div>
                </div>

                {/* Thumb-Zone Mobile / Right Flank Desktop: Combat Controls + Pet */}
                <div className="order-2 lg:order-3 landscape-sm:order-3 w-full lg:w-auto flex flex-col items-stretch lg:items-start landscape-sm:items-start justify-center lg:pl-5 xl:pl-10 z-30">
                  {isResolving && (
                    <div className="w-full flex flex-row-reverse lg:flex-col landscape-sm:flex-col items-center lg:items-stretch landscape-sm:items-stretch justify-between lg:justify-center gap-2 lg:gap-1.5 lg:w-[236px] landscape-sm:w-[152px]">
                      <div className="flex-1 lg:flex-initial flex flex-col gap-1.5">
                        {isOnlineMatch ? (
                          <div className="px-3 py-2 rounded-[4px] bg-[#0b1922]/95 border border-[#3d6c80] flex items-center justify-center gap-2 text-xs font-display font-semibold uppercase tracking-[0.06em] text-[#9de6fc] text-center">
                            <Globe className="w-4 h-4 text-[#5ce6b0] shrink-0 animate-pulse" />
                            <span>
                              {onlineSyncMeta.pendingChoice?.owner === 'player2'
                                ? 'Соперник выбирает...'
                                : 'Идёт сетевой бой'}
                            </span>
                          </div>
                        ) : (
                          <>
                            <GameButton
                              variant="primary"
                              size="md"
                              withOrnaments
                              fullWidth
                              onClick={triggerNextTurn}
                              disabled={Boolean(activeAnimation)}
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>Следующий ход</span>
                            </GameButton>

                            <div className="flex items-center gap-1.5 w-full">
                              <div className="flex-1">
                                <GameButton
                                  variant={autoPlay ? 'emerald' : 'secondary'}
                                  size="sm"
                                  fullWidth
                                  onClick={() => {
                                    sound.playUiClick();
                                    setAutoPlay(!autoPlay);
                                  }}
                                >
                                  <FastForward className="w-3.5 h-3.5" />
                                  <span>{autoPlay ? 'Авто: ВКЛ' : 'Авто'}</span>
                                </GameButton>
                              </div>

                              <GameButton
                                variant={battleSpeed === 2 ? 'primary' : 'secondary'}
                                size="sm"
                                onClick={() => {
                                  sound.playUiClick();
                                  setBattleSpeed((prev) => (prev === 1 ? 2 : 1));
                                }}
                                title="Скорость боя"
                              >
                                <Gauge className="w-3.5 h-3.5" />
                                <span className="font-led tabular-nums">
                                  {battleSpeed}×
                                </span>
                              </GameButton>
                            </div>
                          </>
                        )}

                        {isOnlineMatch && (
                          <GameButton
                            variant={battleSpeed === 2 ? 'primary' : 'secondary'}
                            size="sm"
                            fullWidth
                            onClick={() => {
                              sound.playUiClick();
                              setBattleSpeed((prev) => (prev === 1 ? 2 : 1));
                            }}
                            title="Скорость анимации"
                          >
                            <Gauge className="w-3.5 h-3.5" />
                            <span className="font-led tabular-nums">
                              Анимация {battleSpeed}×
                            </span>
                          </GameButton>
                        )}
                      </div>
                      <PetBattleCompanionButton
                        pet={petBattle.pet}
                        visualState={petBattle.visualState}
                        callout={petBattle.callout}
                        onClick={petBattle.triggerPetTap}
                        buttonRef={petBattle.originRef}
                        className="shrink-0 lg:self-center"
                      />
                    </div>
                  )}

                  {isEnded && (() => {
                    const lostVipName = getLostMandatorySpecialistName(gameState);
                    const p1TotalRemaining =
                      gameState.player1.hand.length + p1PredeployedCount;
                    const willEndMatch =
                      Boolean(lostVipName) ||
                      p1TotalRemaining === 0 ||
                      gameState.player2.hand.length === 0 ||
                      gameState.roundNumber >= MAX_BATTLE_ROUNDS;

                    return (
                      <div className="w-full flex flex-row-reverse lg:flex-col landscape-sm:flex-col items-center lg:items-stretch landscape-sm:items-stretch justify-between lg:justify-center gap-2 lg:gap-1.5 lg:w-[236px] landscape-sm:w-[156px]">
                        <div className="flex-1 lg:flex-initial flex flex-col gap-1.5">
                          {lostVipName && (
                            <div className="flex items-center justify-center gap-1 px-2 py-1 rounded-[4px] bg-[#2a0f12]/95 border border-[#d64a42] text-[10px] font-display font-semibold uppercase tracking-[0.05em] text-[#ffb8b2] text-center">
                              <span className="truncate">Погиб: {lostVipName}</span>
                            </div>
                          )}
                          <div className="flex items-center justify-center gap-2 px-2.5 py-1 rounded-[4px] bg-[#0e131a]/92 border border-[#323d4a] text-[11px] whitespace-nowrap">
                            <span className="font-led text-[#8ad1ea] tabular-nums">
                              Вы −{p1RoundLosses}
                            </span>
                            <span className="text-[#566370]">·</span>
                            <span className="font-led text-[#f07c6d] tabular-nums">
                              Враг −{p2RoundLosses}
                            </span>
                          </div>
                          {isOnlineMatch && onlineSyncMeta.myNextRoundReady ? (
                            <div className="px-3 py-2.5 rounded-[4px] bg-[#0d241c]/95 border border-[#34d399]/70 text-xs font-display font-semibold uppercase tracking-[0.06em] text-[#86efac] text-center">
                              Ожидаем соперника...
                            </div>
                          ) : (
                            <GameButton
                              variant={willEndMatch ? 'primary' : 'emerald'}
                              size="lg"
                              withOrnaments
                              fullWidth
                              onClick={handleNextRound}
                            >
                              <RotateCcw className="w-4 h-4" />
                              <span>
                                {willEndMatch ? 'Итог' : 'Дальше'}
                              </span>
                            </GameButton>
                          )}
                        </div>
                        <PetBattleCompanionButton
                          pet={petBattle.pet}
                          visualState={petBattle.visualState}
                          callout={petBattle.callout}
                          onClick={petBattle.triggerPetTap}
                          buttonRef={petBattle.originRef}
                          className="shrink-0 lg:self-center"
                        />
                      </div>
                    );
                  })()}
                </div>
              </div>
                );
              }

              const activePlayerId: 'player1' | 'player2' | null = isP1Turn
                ? 'player1'
                : isP2Turn && !gameState.player2.isBot
                ? 'player2'
                : null;
              const activePlayer =
                activePlayerId === 'player1'
                  ? gameState.player1
                  : activePlayerId === 'player2'
                  ? gameState.player2
                  : null;
              const activeMaxSelect =
                activePlayerId === 'player1' ? maxSelectP1 : maxSelectP2;
              const predeployedCards =
                activePlayerId === 'player1'
                  ? gameState.predeployedAllies ?? []
                  : [];
              const stagedCards = activePlayer
                ? activePlayer.selectedCardIds
                    .map((id) => activePlayer.hand.find((c) => c.id === id))
                    .filter((c): c is CardDefinition => Boolean(c))
                : [];
              const emptySlotCount = Math.max(0, activeMaxSelect - stagedCards.length);
              const isActiveResistance = activePlayer?.side === 'resistance';
              const isActiveCyber = activePlayer?.side === 'cyber_aliens';

              const activeStageConfig = getActiveCampaignStage();
              const mandatoryCardId =
                activePlayerId === 'player1'
                  ? activeStageConfig?.mandatoryPlayerCardId
                  : undefined;

              const renderStagingLine = () => {
                if (!activePlayer || !activePlayerId) return null;
                const isDraggingCard = Boolean(dragDropStatus.card);
                const isDraggingOverDropZone =
                  isDraggingCard && dragDropStatus.isOver;
                const canDropMoreHere = stagedCards.length < activeMaxSelect;

                return (
                  <div
                    className={`order-1 lg:order-2 landscape-sm:order-2 w-full max-w-full flex flex-col items-center gap-1.5 sm:gap-2 overflow-visible rounded-xl px-1.5 sm:px-3 py-1 sm:py-2 transition-colors duration-150 ${
                      isDraggingOverDropZone
                        ? canDropMoreHere
                          ? isActiveResistance
                            ? 'bg-[#0e222e]/45 ring-2 ring-[#67c2de]/75 shadow-[0_0_28px_rgba(103,194,222,0.28)]'
                            : isActiveCyber
                            ? 'bg-[#0b261f]/45 ring-2 ring-[#34d399]/75 shadow-[0_0_28px_rgba(52,211,153,0.28)]'
                            : 'bg-[#2a1013]/45 ring-2 ring-[#e55a4a]/75 shadow-[0_0_28px_rgba(229,90,74,0.28)]'
                          : 'bg-[#261114]/45 ring-2 ring-[#df5a4c]/70'
                        : isDraggingCard && canDropMoreHere
                        ? isActiveResistance
                          ? 'ring-1 ring-[#5aaec9]/45 bg-[#0b1821]/25'
                          : isActiveCyber
                          ? 'ring-1 ring-[#34d399]/45 bg-[#091c17]/25'
                          : 'ring-1 ring-[#c2544a]/45 bg-[#1b0d10]/25'
                        : ''
                    }`}
                  >
                    <span
                      className={`px-2.5 py-0.5 rounded-[3px] steel-bar text-[11px] font-display font-semibold uppercase tracking-[0.07em] text-center truncate max-w-full ${
                        isActiveResistance
                          ? 'text-[#a3e0f2] border-[#3a687a]'
                          : isActiveCyber
                          ? 'text-[#6ee7b7] border-[#27634d]'
                          : 'text-[#f2a096] border-[#6e3136]'
                      }`}
                    >
                      {isDraggingOverDropZone
                        ? canDropMoreHere
                          ? 'Выставить в слот'
                          : `Слоты ${stagedCards.length}/${activeMaxSelect}`
                        : trainingRequiredCardIds.length > 0 &&
                          stagedCards.length < trainingRequiredCardIds.length
                        ? `Связка ${stagedCards.length}/${trainingRequiredCardIds.length}`
                        : predeployedCards.length > 0
                        ? `Стол: ${predeployedCards.length} · Рука ${stagedCards.length}/${activeMaxSelect}`
                        : mandatoryCardId &&
                          stagedCards.some((c) => c.id === mandatoryCardId)
                        ? `Охрана · ${stagedCards.length}/${activeMaxSelect}`
                        : `Слоты ${stagedCards.length}/${activeMaxSelect}`}
                    </span>

                    <div className="flex flex-wrap sm:flex-nowrap gap-1.5 sm:gap-3 landscape-sm:gap-2 justify-center items-center max-w-full overflow-visible">
                      {predeployedCards.map((card, slotIdx) => (
                        <div
                          key={`predeployed-${activePlayerId}-${card.id}-${slotIdx}`}
                          className="relative animate-card-deal group overflow-visible"
                        >
                          <CardView
                            card={card}
                            size="battle"
                            isFaceDown={false}
                            isRevealed={true}
                            isPetBounce={petBounceActive}
                            onClick={() =>
                              openHandCardInspect(activePlayerId, card, false, true)
                            }
                            className="drop-shadow-[0_0_18px_rgba(235,180,82,0.62)]"
                          />
                          <div className="pointer-events-none absolute -top-2 -left-2 landscape-sm:-top-1.5 landscape-sm:-left-1.5 btn-chamfer-sm font-led font-bold w-5 h-5 sm:w-6 sm:h-6 landscape-sm:w-4 landscape-sm:h-4 flex items-center justify-center text-[10px] sm:text-[11px] landscape-sm:text-[9px] shadow-md z-40 bg-[#2a1d0b]/95 border border-[#f0b95e]/90 text-[#ffe6b0]">
                            {slotIdx + 1}
                          </div>
                          <div
                            title="Союзник уже на столе — выживет и останется в строю, но не уйдёт в руку"
                            className="pointer-events-none absolute -top-2 -right-2 landscape-sm:-top-1.5 landscape-sm:-right-1.5 z-50 px-1.5 h-6 landscape-sm:h-5 btn-chamfer-sm bg-[#2b1e0a]/95 border border-[#eab354] text-[#ffe4a8] flex items-center gap-1 shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                          >
                            <Layers className="w-3 h-3 landscape-sm:w-2.5 landscape-sm:h-2.5" />
                            <span className="hidden sm:inline font-display text-[9px] uppercase tracking-wider font-bold">
                              На столе
                            </span>
                          </div>
                        </div>
                      ))}

                      {stagedCards.map((card, slotIdx) => {
                        const isMandatoryLocked = card.id === mandatoryCardId;
                        const displaySlotNumber = predeployedCards.length + slotIdx + 1;
                        const stagedFatigue =
                          activePlayer.fatigueByCardId?.[card.id] ?? 0;
                        const stagedStats =
                          stagedFatigue > 0 && !card.isSingleUse
                            ? getFatiguedCardStats(card, stagedFatigue)
                            : null;
                        return (
                          <div
                            key={`staged-${activePlayerId}-${card.id}`}
                            className="relative animate-card-deal group overflow-visible"
                          >
                            <CardView
                              card={card}
                              size="battle"
                              isFaceDown={false}
                              isRevealed={true}
                              isPetBounce={petBounceActive}
                              currentRank={stagedStats?.rank}
                              currentInitiative={stagedStats?.initiative}
                              currentDodge={
                                stagedStats && (card.dodge ?? 0) > 0
                                  ? stagedStats.dodge
                                  : undefined
                              }
                              fatigueLevel={stagedStats?.fatigueLevel ?? 0}
                              onClick={() =>
                                openHandCardInspect(
                                  activePlayerId,
                                  card,
                                  !isMandatoryLocked
                                )
                              }
                              onContextMenu={(e) => {
                                e.preventDefault();
                                if (!isMandatoryLocked) {
                                  toggleCardSelect(activePlayerId, card.id);
                                }
                              }}
                              className={
                                isMandatoryLocked
                                  ? 'drop-shadow-[0_0_18px_rgba(235,180,82,0.72)]'
                                  : isActiveResistance
                                  ? 'drop-shadow-[0_0_18px_rgba(103,194,222,0.58)]'
                                  : isActiveCyber
                                  ? 'drop-shadow-[0_0_18px_rgba(52,211,153,0.58)]'
                                  : 'drop-shadow-[0_0_18px_rgba(229,77,56,0.58)]'
                              }
                            />
                            <div
                              className={`pointer-events-none absolute -top-2 -left-2 landscape-sm:-top-1.5 landscape-sm:-left-1.5 btn-chamfer-sm font-led font-bold w-5 h-5 sm:w-6 sm:h-6 landscape-sm:w-4 landscape-sm:h-4 flex items-center justify-center text-[10px] sm:text-[11px] landscape-sm:text-[9px] shadow-md z-40 ${
                                isMandatoryLocked
                                  ? 'bg-[#2a1d0b]/95 border border-[#f0b95e]/90 text-[#ffe6b0]'
                                  : isActiveCyber
                                  ? 'bg-[#0c261c]/95 border border-[#34d399]/80 text-[#d1fae5]'
                                  : 'bg-[#121921]/95 border border-[#67c2de]/80 text-[#e6f7fc]'
                              }`}
                            >
                              {displaySlotNumber}
                            </div>
                            {isMandatoryLocked ? (
                              <div
                                title="Обязательный специалист — закреплён в 1-м слоте"
                                className="pointer-events-none absolute -top-2 -right-2 landscape-sm:-top-1.5 landscape-sm:-right-1.5 z-50 px-1.5 h-6 landscape-sm:h-5 btn-chamfer-sm bg-[#2b1e0a]/95 border border-[#eab354] text-[#ffe4a8] flex items-center gap-1 shadow-[0_4px_12px_rgba(0,0,0,0.85)]"
                              >
                                <Lock className="w-3 h-3 landscape-sm:w-2.5 landscape-sm:h-2.5" />
                                <span className="hidden sm:inline font-display text-[9px] uppercase tracking-wider font-bold">
                                  Охрана
                                </span>
                              </div>
                            ) : !isOnlineSelectionLocked ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  toggleCardSelect(activePlayerId, card.id);
                                }}
                                title="Вернуть карту в руку"
                                aria-label={`Убрать карту ${card.name} из выбора`}
                                className="absolute -top-2 -right-2 landscape-sm:-top-1.5 landscape-sm:-right-1.5 z-50 w-6 h-6 landscape-sm:w-5 landscape-sm:h-5 btn-chamfer-sm bg-[#2c1215]/95 hover:bg-[#4a1a1f] border border-[#d65752] text-[#fce8e6] flex items-center justify-center shadow-[0_4px_12px_rgba(0,0,0,0.85)] cursor-pointer transition-transform hover:scale-110 active:scale-95"
                              >
                                <X className="w-3.5 h-3.5 landscape-sm:w-3 landscape-sm:h-3" />
                              </button>
                            ) : null}
                          </div>
                        );
                      })}

                      {Array.from({ length: emptySlotCount }).map((_, idx) => (
                        <div
                          key={`empty-slot-${idx}`}
                          className={`card-dim-battle h-[var(--card-h)] w-[calc(var(--card-h)*811/1142)] rounded-xl transition-colors duration-150 ${
                            isDraggingOverDropZone && idx === 0
                              ? isActiveResistance
                                ? 'border-2 border-solid border-[#75d2ee] bg-[#102938]/65 text-[#bdf0ff] shadow-[0_0_20px_rgba(103,194,222,0.45)]'
                                : isActiveCyber
                                ? 'border-2 border-solid border-[#5ce6b0] bg-[#0b2a22]/65 text-[#bbf7e2] shadow-[0_0_20px_rgba(52,211,153,0.45)]'
                                : 'border-2 border-solid border-[#ef6b5b] bg-[#2f1215]/65 text-[#ffd5cf] shadow-[0_0_20px_rgba(229,77,56,0.45)]'
                              : isDraggingCard
                              ? isActiveResistance
                                ? 'border border-dashed border-[#67c2de]/75 bg-[#0e202c]/50 text-[#97dcf0]'
                                : isActiveCyber
                                ? 'border border-dashed border-[#34d399]/75 bg-[#0a211b]/50 text-[#86efca]'
                                : 'border border-dashed border-[#e55a4a]/75 bg-[#261114]/50 text-[#f09c94]'
                              : isActiveResistance
                              ? 'border border-dashed border-[#5aaec9]/38 bg-[#0c1820]/35 text-[#7cc3da]/60'
                              : isActiveCyber
                              ? 'border border-dashed border-[#34d399]/38 bg-[#091a16]/35 text-[#6ee7b7]/60'
                              : 'border border-dashed border-[#c2544a]/38 bg-[#1e0f12]/35 text-[#d47b72]/60'
                          } backdrop-blur-[1px] flex flex-col items-center justify-center gap-1 select-none pointer-events-none shrink-0`}
                        >
                          <span className="font-led text-xs sm:text-sm landscape-sm:text-[11px] font-bold tracking-widest opacity-85">
                            0{predeployedCards.length + stagedCards.length + idx + 1}
                          </span>
                          <span className="font-display text-[10px] landscape-sm:text-[9px] uppercase tracking-[0.1em] opacity-80 text-center px-1">
                            {isDraggingOverDropZone && idx === 0
                              ? 'Сюда'
                              : 'Слот'}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              };

              const renderConfirmButton = () => (
                <div className="order-2 lg:order-3 landscape-sm:order-3 w-full lg:w-auto flex items-center justify-between lg:justify-start landscape-sm:justify-start lg:pl-5 xl:pl-10 z-30">
                  <div className="w-full lg:w-auto flex flex-row-reverse lg:flex-col landscape-sm:flex-col items-center justify-between lg:justify-center gap-2 lg:gap-1">
                    {isP1Turn && isOnlineSelectionLocked ? (
                      <div className="flex-1 lg:flex-initial lg:min-w-[216px] landscape-sm:min-w-[144px] px-3 py-2.5 rounded-[4px] bg-[#0e2820]/95 border border-[#34d399]/70 flex items-center justify-center gap-2 text-xs font-display font-semibold uppercase tracking-[0.06em] text-[#86efac]">
                        <Globe className="w-4 h-4 text-[#5ce6b0] shrink-0 animate-pulse" />
                        <span>Ожидаем соперника...</span>
                      </div>
                    ) : isP1Turn ? (
                      <GameButton
                        variant="primary"
                        size="lg"
                        withOrnaments
                        disabled={!canConfirmP1}
                        onClick={handleP1Confirm}
                        className="flex-1 lg:flex-initial lg:min-w-[216px] landscape-sm:min-w-[144px]"
                      >
                        <Swords className="w-4 h-4" />
                        <span>
                          {maxSelectP1 > 0
                            ? `В бой (${gameState.player1.selectedCardIds.length}/${maxSelectP1})`
                            : 'В бой!'}
                        </span>
                      </GameButton>
                    ) : isP2Turn && !gameState.player2.isBot ? (
                      <GameButton
                        variant="crimson"
                        size="lg"
                        withOrnaments
                        disabled={!canConfirmP2}
                        onClick={handleP2Confirm}
                        className="flex-1 lg:flex-initial lg:min-w-[216px] landscape-sm:min-w-[144px]"
                      >
                        <Swords className="w-4 h-4" />
                        <span>
                          В бой ({gameState.player2.selectedCardIds.length}/{maxSelectP2})
                        </span>
                      </GameButton>
                    ) : null}
                    <PetBattleCompanionButton
                      pet={petBattle.pet}
                      visualState={petBattle.visualState}
                      callout={petBattle.callout}
                      onClick={petBattle.triggerPetTap}
                      buttonRef={petBattle.originRef}
                      className="shrink-0"
                    />
                  </div>
                </div>
              );

              return (
                <div className="w-full grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_auto_minmax(256px,1fr)] items-center gap-y-2 lg:gap-y-0 gap-x-2 overflow-visible battle-arena-grid">
                  {renderLeftFlankSpacer()}
                  {renderStagingLine()}
                  {renderConfirmButton()}
                </div>
              );
            })()}
          </div>

          {/* BOTTOM HAND: PLAYER 1 */}
          <HandZone
            cards={gameState.player1.hand}
            selectedCardIds={gameState.player1.selectedCardIds}
            isSelectable={isP1Turn && !isOnlineSelectionLocked}
            onToggleSelect={(card) => toggleCardSelect('player1', card.id)}
            onDragToBattlefield={(card) => toggleCardSelect('player1', card.id)}
            battlefieldDropRef={arenaRef}
            onDragOverBattlefieldChange={(isOver, card) =>
              setDragDropStatus({ isOver, card })
            }
            canStageMore={gameState.player1.selectedCardIds.length < maxSelectP1}
            onInspectCard={(card) => {
              const stageMeta = getActiveCampaignStage();
              const isLockedMandatory =
                stageMeta?.mandatoryPlayerCardId === card.id &&
                gameState.player1.selectedCardIds.includes(card.id);
              const isBlockedByTraining =
                isP1Turn && trainingLockedOutIds.includes(card.id);
              openHandCardInspect(
                'player1',
                card,
                isP1Turn &&
                  !isOnlineSelectionLocked &&
                  !isLockedMandatory &&
                  !isBlockedByTraining,
                false,
                isBlockedByTraining
                  ? 'Выберите карты связки'
                  : undefined
              );
            }}
            playerName={`${gameState.player1.name} (Вы)`}
            playerSide={gameState.player1.side}
            discardCount={gameState.player1.discard.length}
            discardCards={gameState.player1.discard}
            onOpenDiscard={() =>
              setDiscardModal({
                isOpen: true,
                title: `Потери (${gameState.player1.name})`,
                cards: gameState.player1.discard,
              })
            }
            isOpponent={gameState.mode === 'pvp_local' && isP2Turn}
            isCompactBattle={isReady || isResolving || isEnded}
            hideSelectedFromFan={isP1Turn}
            fatigueByCardId={gameState.player1.fatigueByCardId}
            isPetBounce={petBounceActive}
            lockedOutCardIds={isP1Turn ? trainingLockedOutIds : []}
            recommendedCardIds={(() => {
              if (!gameState.training || !isP1Turn) return [];
              const curr = getTrainingCurriculum(gameState.training.side);
              if (!gameState.training.introCompleted) {
                const slide =
                  curr.introSlides[
                    Math.max(
                      0,
                      Math.min(
                        gameState.training.introStep,
                        curr.introSlides.length - 1
                      )
                    )
                  ];
                return slide?.highlightCardIds ?? trainingRequiredCardIds;
              }
              const lesson = getTrainingRoundLesson(
                gameState.training.side,
                gameState.roundNumber
              );
              return lesson
                ? lesson.recommendedPlayerCardIds
                : getDynamicTrainingAdvice(gameState).recommendedIds;
            })()}
          />
          </div>
        </div>
      </main>

      {/* Battle Log Drawer (mobile in normal mode, all viewports in Training Base) */}
      {mobileLogOpen && (
        <div
          onClick={() => setMobileLogOpen(false)}
          className={`${gameState.training ? '' : 'lg:hidden '}fixed inset-0 z-50 bg-[#04070c]/88 backdrop-blur-sm flex items-center justify-center p-3 landscape-sm:p-2`}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-md h-[82dvh] landscape-sm:h-[88dvh] flex flex-col"
          >
            <BattleLog
              logs={gameState.battleLog}
              maxHeight=""
              className="h-full min-h-0"
              onClose={() => setMobileLogOpen(false)}
            />
          </div>
        </div>
      )}

      {/* Modals */}
      <RulesModal isOpen={isRulesOpen} onClose={() => setIsRulesOpen(false)} />
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        onOpenRules={() => setIsRulesOpen(true)}
        onSurrender={
          gameState.phase !== 'game_over'
            ? () => {
                setAutoPlay(false);
                setSurrenderModalOpen(true);
              }
            : undefined
        }
      />

      {/* Surrender Confirmation Modal */}
      {surrenderModalOpen && (
        <div
          onClick={() => setSurrenderModalOpen(false)}
          className="fixed inset-0 z-50 bg-[#04070c]/90 backdrop-blur-md flex items-center justify-center p-3 sm:p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-sm steel-plate border-[#7a3136] rounded-[6px] p-5 flex flex-col items-center text-center space-y-3.5"
          >
            <CornerRivets tone="dark" />
            <div className="w-12 h-12 btn-chamfer steel-recessed border-[#c9423f] text-[#eb6a61] flex items-center justify-center">
              <Flag className="w-6 h-6" />
            </div>
            <h2 className="font-display text-lg sm:text-xl font-bold uppercase tracking-[0.06em] text-[#eef5fb]">
              Сдаться?
            </h2>
            <RiftDivider className="w-36" />
            <div className="w-full grid grid-cols-2 gap-2.5">
              <GameButton
                variant="secondary"
                size="md"
                fullWidth
                onClick={() => setSurrenderModalOpen(false)}
              >
                Отмена
              </GameButton>
              <GameButton
                variant="crimson"
                size="md"
                fullWidth
                onClick={handleConfirmSurrender}
              >
                <Flag className="w-3.5 h-3.5" />
                <span>Сдаться</span>
              </GameButton>
            </div>
          </div>
        </div>
      )}

      {(() => {
        const activeChapterId: CampaignChapterId =
          gameState.campaign?.chapterId ?? 'citadel';
        const currentCampaignStage = gameState.campaign
          ? getCampaignStage(
              gameState.campaign.side,
              gameState.campaign.stageId,
              activeChapterId
            )
          : undefined;
        const nextCampaignStage = gameState.campaign
          ? getCampaignStage(
              gameState.campaign.side,
              gameState.campaign.stageId + 1,
              activeChapterId
            )
          : undefined;

        return (
          <>
            <GameOverModal
              isOpen={gameState.phase === 'game_over' && !campaignCutscene}
              winnerSide={
                gameState.winner === 'player1'
                  ? gameState.player1.side
                  : gameState.player2.side
              }
              winnerName={
                gameState.winner === 'player1'
                  ? gameState.player1.name
                  : gameState.player2.name
              }
              loserName={
                gameState.winner === 'player1'
                  ? gameState.player2.name
                  : gameState.player1.name
              }
              player1Name={gameState.player1.name}
              player2Name={gameState.player2.name}
              roundsCount={gameState.historyRoundsCount}
              defeatReason={gameState.defeatReason}
              vipLostCardName={gameState.vipLostCardName}
              isDraw={gameState.winner === null}
              isBotMode={gameState.mode === 'bot'}
              isOnlineMode={gameState.mode === 'pvp_online'}
              battleFormat={gameState.battleFormat}
              finalCardCounts={gameState.finalCardCounts}
              isCampaign={Boolean(gameState.campaign)}
              isTraining={Boolean(gameState.training)}
              campaignSide={gameState.campaign?.side}
              campaignChapterId={activeChapterId}
              campaignStageId={gameState.campaign?.stageId}
              isPlayer1Winner={gameState.winner === 'player1'}
              hasNextCampaignStage={Boolean(nextCampaignStage)}
              unlockedCardReward={lastCampaignCardGrant}
              battleReward={lastBattleReward}
              onNextStage={
                nextCampaignStage
                  ? () => handleRequestCampaignStage(nextCampaignStage)
                  : undefined
              }
              onViewFinale={
                gameState.campaign && !nextCampaignStage
                  ? handleOpenFinaleCutscene
                  : undefined
              }
              onReturnToMap={
                gameState.campaign ? handleReturnToCampaignMap : undefined
              }
              onSelectTrainingRace={
                gameState.training ? handleOpenTraining : undefined
              }
              onBackToOnlineLobby={
                gameState.mode === 'pvp_online'
                  ? () => {
                      resetBattleTransientUi();
                      onlineClient.backToLobby();
                      setOnlineLobbyModal({
                        isOpen: true,
                        initialFormat: gameState.battleFormat ?? 'custom_15',
                        initialSide: gameState.player1.side,
                      });
                      setGameState((prev) => ({ ...prev, phase: 'menu' }));
                    }
                  : undefined
              }
              onRestart={() => {
                if (gameState.training) {
                  handleStartTraining(gameState.training.side);
                } else if (currentCampaignStage) {
                  handleStartCampaignStage(currentCampaignStage);
                } else {
                  handleStartNewGame(
                    gameState.mode,
                    gameState.player1.side,
                    gameState.wasRandomEnemy ? 'random' : gameState.player2.side,
                    gameState.battleFormat ?? 'all_cards'
                  );
                }
              }}
              onHome={handleQuitToMenu}
            />
            <LevelUpModal
              reward={pendingLevelUpReward}
              onClose={() => setPendingLevelUpReward(null)}
            />

            {campaignCutscene && (() => {
              const cutscene = campaignCutscene;
              const isDarkBattleCutscene =
                (gameState.campaign?.side ?? selectedCampaignSide) === 'dark_side';
              return (
                <CampaignCutsceneOverlay
                  lines={cutscene.lines}
                  stage={
                    cutscene.kind === 'pre_battle' ||
                    cutscene.kind === 'mid_battle_event'
                      ? cutscene.stage
                      : undefined
                  }
                  headerKicker={
                    cutscene.kind === 'pre_battle'
                      ? `${cutscene.stage.actTitle} · Этап ${cutscene.stage.id}`
                      : cutscene.kind === 'mid_battle_event'
                      ? cutscene.kicker
                      : cutscene.kind === 'finale'
                      ? isDarkBattleCutscene
                        ? 'Финал главы I · Осада Цитадели'
                        : 'Финал главы I · Победа Сопротивления'
                      : cutscene.kind === 'world_finale'
                      ? isDarkBattleCutscene
                        ? 'Финал Мировой кампании Тьмы'
                        : 'Финал Мировой кампании'
                      : cutscene.kind === 'world_prologue'
                      ? isDarkBattleCutscene
                        ? 'Глава II · Диверсии Тьмы'
                        : 'Глава II · Спустя 3 месяца'
                      : isDarkBattleCutscene
                      ? 'Пролог · Кампания Тёмной стороны'
                      : 'Пролог · Кампания Сопротивления'
                  }
                  headerTitle={
                    cutscene.kind === 'pre_battle'
                      ? cutscene.stage.title
                      : cutscene.kind === 'mid_battle_event'
                      ? cutscene.title
                      : cutscene.kind === 'finale'
                      ? isDarkBattleCutscene
                        ? 'Из пепла Цитадели'
                        : 'Демон повержен'
                      : cutscene.kind === 'world_finale'
                      ? isDarkBattleCutscene
                        ? 'Торжество вечной ночи'
                        : 'Сеть аномалий уничтожена'
                      : cutscene.kind === 'world_prologue'
                      ? isDarkBattleCutscene
                        ? 'Четверо уцелевших в тени'
                        : 'Новая угроза: Эхо Тьмы'
                      : isDarkBattleCutscene
                      ? 'Открытие портала Бездны'
                      : 'Нападение на лагерь Сопротивления'
                  }
                  finalActionLabel={
                    cutscene.kind === 'pre_battle' ||
                    cutscene.kind === 'mid_battle_event'
                      ? 'В бой!'
                      : cutscene.kind === 'finale' ||
                        cutscene.kind === 'world_finale'
                      ? 'К итогам победы'
                      : 'Продолжить'
                  }
                  finalActionVariant={
                    cutscene.kind === 'pre_battle' ||
                    cutscene.kind === 'mid_battle_event'
                      ? 'emerald'
                      : 'primary'
                  }
                  finalActionIcon={
                    cutscene.kind === 'pre_battle' ||
                    cutscene.kind === 'mid_battle_event'
                      ? 'battle'
                      : cutscene.kind === 'finale' ||
                        cutscene.kind === 'world_finale'
                      ? 'trophy'
                      : 'continue'
                  }
                  cancelLabel={
                    cutscene.kind === 'pre_battle' ? 'Отмена' : undefined
                  }
                  onCancel={
                    cutscene.kind === 'pre_battle'
                      ? () => {
                          sound.playSelect();
                          setCampaignCutscene(null);
                        }
                      : undefined
                  }
                  onComplete={() => {
                    sound.playSelect();
                    if (cutscene.kind === 'pre_battle') {
                      handleStartCampaignStage(cutscene.stage);
                    } else {
                      setCampaignCutscene(null);
                    }
                  }}
                />
              );
            })()}
          </>
        );
      })()}

      <CardSwapModal
        isOpen={wizardModalOpen}
        title="Старый колдун"
        description="Снимает защиту от магии · Выберите заклинание из руки"
        cards={wizardSpellsHand}
        onSelectCard={handleWizardChoice}
        skipButtonText="Оставить на поле"
      />

      <CardSwapModal
        isOpen={necromancerModalOpen}
        title="Некромант"
        description="Вернуть существо ранга ≤ 6 в руку"
        cards={necromancerEligibleDiscard}
        onSelectCard={handleNecromancerChoice}
        skipButtonText="Пропустить"
      />

      <CardSwapModal
        isOpen={evacuationModalOpen}
        title="Эвакуация"
        description="Вернуть союзное существо в руку"
        cards={evacuationEligibleCards}
        onSelectCard={handleEvacuationChoice}
        skipButtonText="Пропустить"
      />

      <CardSwapModal
        isOpen={coldCalcModalOpen}
        title={
          currentCardActing?.card.id === 'spatial_shift'
            ? 'Пространственный Сдвиг'
            : 'Холодный расчёт'
        }
        description="Выберите существо из руки"
        cards={coldCalcEligibleHand}
        onSelectCard={handleColdCalcChoice}
        skipButtonText="Пропустить"
      />

      <CardSwapModal
        isOpen={conjurerModalOpen}
        title={
          currentCardActing?.card.id === 'quantum_constructor'
            ? 'Квантовый Конструктор'
            : 'Заклинатель'
        }
        description="Выберите призыв"
        cards={conjurerAvailableSummons}
        onSelectCard={handleConjurerChoice}
        skipButtonText="Пропустить"
      />

      <DiscardViewerModal
        isOpen={discardModal.isOpen}
        onClose={() => setDiscardModal({ ...discardModal, isOpen: false })}
        title={discardModal.title}
        cards={discardModal.cards}
        onInspectCard={(card) => {
          sound.playSelect();
          setInspectModal({
            card,
            mode: 'inspect',
            ownerLabel: discardModal.title,
          });
        }}
      />

      <CardInspectModal
        inspectState={inspectModal}
        isSelected={
          inspectModal?.mode === 'hand_select' && inspectModal.ownerId
            ? (inspectModal.ownerId === 'player1'
                ? gameState.player1.selectedCardIds
                : gameState.player2.selectedCardIds
              ).includes(inspectModal.card.id)
            : false
        }
        selectedCount={
          inspectModal?.ownerId === 'player2'
            ? gameState.player2.selectedCardIds.length
            : gameState.player1.selectedCardIds.length
        }
        maxSelectable={
          inspectModal?.ownerId === 'player2' ? maxSelectP2 : maxSelectP1
        }
        onConfirmSelect={handleConfirmInspectSelection}
        onClose={() => setInspectModal(null)}
      />
    </div>
  );
}

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return {
      hasError: true,
      message: error?.message || 'Непредвиденная ошибка интерфейса',
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh w-full bg-[#080c12] text-[#e6eef5] flex items-center justify-center p-4">
          <div className="w-full max-w-md steel-plate rounded-[6px] p-6 text-center space-y-4">
            <h1 className="font-display text-xl font-bold uppercase tracking-[0.08em] text-[#eef5fb]">
              Сбой загрузки интерфейса
            </h1>
            <p className="text-xs text-[#9fb5c7] break-words">
              {this.state.message}
            </p>
            <GameButton
              variant="primary"
              size="md"
              onClick={() => window.location.reload()}
            >
              Перезагрузить игру
            </GameButton>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [resourcesReady, setResourcesReady] = useState(false);

  if (!resourcesReady) {
    return (
      <ResourcePreloaderScreen onComplete={() => setResourcesReady(true)} />
    );
  }

  return (
    <AppErrorBoundary>
      <GameApp />
    </AppErrorBoundary>
  );
}

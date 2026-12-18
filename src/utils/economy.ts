import { useEffect, useState } from 'react';
import { CampaignChapterId, CardDefinition, CardSide, GameMode } from '../types/game';
import {
  ALL_CARDS,
  getCardById,
  getCardInitiativeForTier,
  getCardUpgradeSourceId,
  getCardsBySide,
  withCardInitiativeTier,
} from '../data/cards';
import {
  ALT_ART_CATALOG,
  AMETHYST_PACKS,
  ARENA_SKINS,
  CARD_BACK_SKINS,
  CARD_LEVEL_REQUIRED_COPIES,
  CARD_LEVEL_UPGRADE_CREDITS,
  CARD_STYLE_TIERS,
  CHEST_CARD_IDS,
  CHEST_SKIP_AMETHYST_COST,
  CardLevel,
  CardStyleTier,
  FACTION_CHEST_AMETHYST_COST,
  PETS_CATALOG,
  cardLevelToStyleTier,
  getAltArtForCard,
  getCardSkinById,
  getCardSkins,
  styleTierToCardLevel,
} from '../data/cosmetics';
import { ProfileFrameId } from './profile';

// 5 minutes for active development/testing; switch to 12-24h for long-term production cadence
export const SUPPLY_CHEST_COOLDOWN_MS = 5 * 60 * 1000;
export const STARTING_CREDITS = 500;
export const STARTING_AMETHYSTS = 0;
export const BATTLE_CHEST_WINS_REQUIRED = 3;
export const PROMO_99999_CODE = '99999';
export const PROMO_99999_CREDITS = 99999;

/**
 * Exact 15 starter Resistance cards available from the very beginning.
 */
export const STARTER_RESISTANCE_CARD_IDS: string[] = [
  'sniper',
  'scientist',
  'drone_squad',
  'priest',
  'evacuation',
  'army',
  'policeman',
  'medic',
  'jammer',
  'progressive_science',
  'seer',
  'heli_aviation',
  'flashbang',
  'prayer',
  'tank',
];

/**
 * Exact 15 starter Dark Side cards available from the very beginning (remaining 8 unlock in Dark Side Campaign 1 or Chests).
 */
export const STARTER_DARK_CARD_IDS: string[] = [
  'parasite',
  'rabid_dogs',
  'dark_veil',
  'witch',
  'great_terror',
  'energy_storm',
  'terrible_disease',
  'dark_sapper',
  'conjurer',
  'necromancer',
  'natural_disaster',
  'ball_lightning',
  'zombie',
  'stone_golem',
  'abnormal_lightning',
];

/**
 * Campaign 1 (citadel) stage -> unlocked card ID (~every 2-3 stages).
 */
export const CAMPAIGN_CARD_UNLOCKS: Record<
  'resistance' | 'dark_side',
  Record<number, string>
> = {
  resistance: {
    3: 'pickup_truck',
    6: 'engineer',
    9: 'jet_aviation',
    12: 'call_reserves',
    15: 'battle_church',
    17: 'cold_calculation',
    19: 'exo_squad',
    20: 'war_robots',
  },
  dark_side: {
    2: 'gargoyle',
    7: 'old_wizard',
    10: 'hypnosis',
    12: 'plague',
    15: 'vampire',
    17: 'astral_hunter',
    19: 'ghost',
    20: 'demon',
  },
};

export function getCampaignUnlockCardForStage(
  side: CardSide,
  chapterId: CampaignChapterId,
  stageId: number
): string | undefined {
  if (chapterId !== 'citadel') return undefined;
  if (side !== 'resistance' && side !== 'dark_side') return undefined;
  return CAMPAIGN_CARD_UNLOCKS[side][stageId];
}

export function getUnlockSourceLabel(cardId: string): string | null {
  const sourceId = getCardUpgradeSourceId(cardId);
  for (const [stageStr, cid] of Object.entries(CAMPAIGN_CARD_UNLOCKS.resistance)) {
    if (cid === sourceId) {
      return `Кампания Сопротивления · Этап ${stageStr} или Сундук`;
    }
  }
  for (const [stageStr, cid] of Object.entries(CAMPAIGN_CARD_UNLOCKS.dark_side)) {
    if (cid === sourceId) {
      return `Кампания Тьмы · Этап ${stageStr} или Сундук`;
    }
  }
  return null;
}

export function getDefaultUnlockedCardIds(): string[] {
  const cyberIds = getCardsBySide('cyber_aliens').map((c) => c.id);
  return Array.from(
    new Set([
      ...STARTER_RESISTANCE_CARD_IDS,
      ...STARTER_DARK_CARD_IDS,
      ...cyberIds,
    ])
  );
}

export function getChestCardPool(): CardDefinition[] {
  return ALL_CARDS.filter((c) => !c.isHiddenSpell);
}

export const CHEST_DROP_CHANCE_PCT = Number(
  (100 / Math.max(1, getChestCardPool().length)).toFixed(1)
);

export interface CardStyleState {
  tier: CardStyleTier;
  level: CardLevel;
  copies: number;
  altArtUnlocked: boolean;
  useAltArt: boolean;
  unlockedSkinIds: string[];
  equippedSkinId: string;
}

export interface DailyQuestState {
  id: string;
  title: string;
  description: string;
  kind:
    | 'win_side'
    | 'win_any'
    | 'win_campaign'
    | 'play_type'
    | 'battles_played';
  filterSide?: CardSide;
  filterCardType?: 'creature' | 'magic' | 'virus';
  target: number;
  progress: number;
  rewardCredits: number;
  rewardAmethysts: number;
  claimed: boolean;
}

export interface EconomyLifetimeStats {
  winsCount: number;
  battlesPlayedCount: number;
  cardsUpgradedCount: number;
  battleChestsOpened: number;
}

export interface PlayerEconomyState {
  credits: number;
  amethysts: number;
  unlockedCardIds: string[];
  cardStyles: Record<string, CardStyleState>;
  unlockedCardBacks: string[];
  equippedCardBacksBySide: Record<CardSide, string>;
  unlockedArenas: string[];
  equippedArenaId: string;
  unlockedPets: string[];
  equippedPetId: string | null;
  unlockedFrames: ProfileFrameId[];
  chestNextAvailableAt: number;
  chestsOpened: number;
  redeemedPromos: string[];
  battleChestWins: number;
  dailyKey: string;
  loginStreakDay: number;
  lastStreakClaimDate: string | null;
  dailyQuests: DailyQuestState[];
  dailyShowcasePurchasedSlotIndices: number[];
  claimedMilestoneIds: string[];
  stats: EconomyLifetimeStats;
}

export interface ChestCardDrop {
  cardId: string;
  unlockedNewCard: boolean;
  previousLevel: CardLevel;
  newLevel: CardLevel;
  copiesAfter: number;
  requiredForNext: number | null;
  wasMaxLevel: boolean;
  bonusCredits: number;
}

export interface ChestOpenResult extends ChestCardDrop {
  totalCreditsAfter: number;
  paidAmethysts: number;
}

export interface BattleChestOpenResult {
  cards: ChestCardDrop[];
  totalCredits: number;
  totalCreditsAfter: number;
}

export interface CampaignCardGrantResult {
  cardId: string;
  unlockedNewCard: boolean;
  copiesAfter: number;
  requiredForNext: number | null;
  currentLevel: CardLevel;
  bonusCredits: number;
}

export interface CardUpgradeCheck {
  unlocked: boolean;
  currentLevel: CardLevel;
  isMaxLevel: boolean;
  copies: number;
  requiredCopies: number | null;
  requiredCredits: number | null;
  hasEnoughCopies: boolean;
  hasEnoughCredits: boolean;
  canUpgrade: boolean;
  missingCopies: number;
  missingCredits: number;
}

export interface LevelUpRewardSummary {
  previousLevel: number;
  newLevel: number;
  gainedLevels: number[];
  totalCredits: number;
  totalAmethysts: number;
  cards: ChestCardDrop[];
}

export interface LoginStreakRewardDef {
  day: number;
  title: string;
  credits: number;
  amethysts: number;
  cardsCount: number;
  isElite?: boolean;
}

export const LOGIN_STREAK_REWARDS: LoginStreakRewardDef[] = [
  { day: 1, title: 'Паёк новобранца', credits: 200, amethysts: 0, cardsCount: 0 },
  { day: 2, title: 'Разведданные', credits: 100, amethysts: 0, cardsCount: 1 },
  { day: 3, title: 'Полевой резерв', credits: 400, amethysts: 0, cardsCount: 0 },
  { day: 4, title: 'Аметистовая жила', credits: 150, amethysts: 20, cardsCount: 0 },
  { day: 5, title: 'Трофейный фонд', credits: 600, amethysts: 0, cardsCount: 0 },
  { day: 6, title: 'Усиление отряда', credits: 200, amethysts: 0, cardsCount: 2 },
  {
    day: 7,
    title: 'Элитный груз фронта',
    credits: 800,
    amethysts: 35,
    cardsCount: 3,
    isElite: true,
  },
];

export interface DailyShowcaseOffer {
  slotIndex: number;
  cardId: string;
  copies: number;
  currency: 'credits' | 'amethysts';
  price: number;
  purchased: boolean;
  badgeLabel: string;
}

export interface MilestoneDefinition {
  id: string;
  title: string;
  description: string;
  metric: 'wins' | 'upgrades' | 'chests' | 'campaign';
  target: number;
  rewardCredits: number;
  rewardAmethysts: number;
}

export interface MilestoneStatus extends MilestoneDefinition {
  progress: number;
  completed: boolean;
  claimed: boolean;
}

export const MILESTONE_DEFINITIONS: MilestoneDefinition[] = [
  {
    id: 'first_win',
    title: 'Боевое крещение',
    description: 'Одержите первую победу в Кампании или бою с ботом',
    metric: 'wins',
    target: 1,
    rewardCredits: 200,
    rewardAmethysts: 10,
  },
  {
    id: 'wins_5',
    title: 'Закалённый тактик',
    description: 'Одержите 5 побед в Кампании или боях с ботом',
    metric: 'wins',
    target: 5,
    rewardCredits: 400,
    rewardAmethysts: 20,
  },
  {
    id: 'wins_15',
    title: 'Командир передовой',
    description: 'Одержите 15 побед в Кампании или боях с ботом',
    metric: 'wins',
    target: 15,
    rewardCredits: 750,
    rewardAmethysts: 40,
  },
  {
    id: 'upgrade_1',
    title: 'Первый апгрейд',
    description: 'Улучшите любую карту до более высокого уровня',
    metric: 'upgrades',
    target: 1,
    rewardCredits: 250,
    rewardAmethysts: 15,
  },
  {
    id: 'upgrade_5',
    title: 'Мастер арсенала',
    description: 'Улучшите карты 5 раз',
    metric: 'upgrades',
    target: 5,
    rewardCredits: 600,
    rewardAmethysts: 35,
  },
  {
    id: 'chests_5',
    title: 'Ловец снабжения',
    description: 'Откройте 5 любых сундуков снабжения',
    metric: 'chests',
    target: 5,
    rewardCredits: 300,
    rewardAmethysts: 20,
  },
  {
    id: 'campaign_5',
    title: 'Прорыв сектора',
    description: 'Пройдите 5 этапов сюжетных кампаний',
    metric: 'campaign',
    target: 5,
    rewardCredits: 450,
    rewardAmethysts: 25,
  },
  {
    id: 'campaign_15',
    title: 'Ветеран Разлома',
    description: 'Пройдите 15 этапов сюжетных кампаний',
    metric: 'campaign',
    target: 15,
    rewardCredits: 900,
    rewardAmethysts: 50,
  },
];

export interface BattleEconomyRewardSummary {
  outcome: 'win' | 'loss' | 'draw' | 'surrender';
  creditsEarned: number;
  amethystsEarned: number;
  xpEarned: number;
  isFirstCampaignClear: boolean;
  battleChestWinsBefore: number;
  battleChestWinsAfter: number;
  battleChestJustFilled: boolean;
  updatedQuestTitles: string[];
}

const ECONOMY_STORAGE_KEY_V1 = 'card_game_economy_v1';
const ECONOMY_STORAGE_KEY = 'card_game_economy_v2';
const ECONOMY_CHANGE_EVENT = 'tactical-frontier-economy-updated';

const DEFAULT_FRAMES: ProfileFrameId[] = ['steel', 'cyber', 'bronze', 'crimson'];

export function getLocalDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getPreviousDateKey(dateKey: string): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() - 1);
  return getLocalDateKey(dt);
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const QUEST_POOL_FACTION_OR_CAMPAIGN: Omit<DailyQuestState, 'progress' | 'claimed'>[] = [
  {
    id: 'win_resistance',
    title: 'Щит Сопротивления',
    description: 'Одержите 1 победу за Сопротивление',
    kind: 'win_side',
    filterSide: 'resistance',
    target: 1,
    rewardCredits: 220,
    rewardAmethysts: 10,
  },
  {
    id: 'win_dark_side',
    title: 'Натиск Бездны',
    description: 'Одержите 1 победу за Тёмную сторону',
    kind: 'win_side',
    filterSide: 'dark_side',
    target: 1,
    rewardCredits: 220,
    rewardAmethysts: 10,
  },
  {
    id: 'win_cyber_aliens',
    title: 'Протокол Роя',
    description: 'Одержите 1 победу за Киберпришельцев',
    kind: 'win_side',
    filterSide: 'cyber_aliens',
    target: 1,
    rewardCredits: 220,
    rewardAmethysts: 10,
  },
  {
    id: 'win_campaign_1',
    title: 'Рейд в кампании',
    description: 'Пройдите 1 этап в любой кампании',
    kind: 'win_campaign',
    target: 1,
    rewardCredits: 260,
    rewardAmethysts: 12,
  },
];

const QUEST_POOL_CARD_TYPES: Omit<DailyQuestState, 'progress' | 'claimed'>[] = [
  {
    id: 'play_creatures_8',
    title: 'Ударная группа',
    description: 'Разыграйте 8 карт Существ в боях',
    kind: 'play_type',
    filterCardType: 'creature',
    target: 8,
    rewardCredits: 240,
    rewardAmethysts: 10,
  },
  {
    id: 'play_magic_5',
    title: 'Тактический импульс',
    description: 'Разыграйте 5 карт Заклинаний в боях',
    kind: 'play_type',
    filterCardType: 'magic',
    target: 5,
    rewardCredits: 240,
    rewardAmethysts: 10,
  },
  {
    id: 'play_virus_4',
    title: 'Био-заражение',
    description: 'Разыграйте 4 карты Вируса в боях',
    kind: 'play_type',
    filterCardType: 'virus',
    target: 4,
    rewardCredits: 260,
    rewardAmethysts: 12,
  },
];

const QUEST_POOL_ENDURANCE: Omit<DailyQuestState, 'progress' | 'claimed'>[] = [
  {
    id: 'win_any_2',
    title: 'Двойная победа',
    description: 'Одержите 2 победы в кампании или с ботом',
    kind: 'win_any',
    target: 2,
    rewardCredits: 350,
    rewardAmethysts: 15,
  },
  {
    id: 'battles_played_3',
    title: 'Боевое дежурство',
    description: 'Завершите 3 полных боя (без сдачи)',
    kind: 'battles_played',
    target: 3,
    rewardCredits: 280,
    rewardAmethysts: 12,
  },
];

export function generateDailyQuestsForKey(dateKey: string): DailyQuestState[] {
  const h = hashSeed(`quests:${dateKey}`);
  const q1 = QUEST_POOL_FACTION_OR_CAMPAIGN[h % QUEST_POOL_FACTION_OR_CAMPAIGN.length];
  const q2 = QUEST_POOL_CARD_TYPES[(h >>> 4) % QUEST_POOL_CARD_TYPES.length];
  const q3 = QUEST_POOL_ENDURANCE[(h >>> 8) % QUEST_POOL_ENDURANCE.length];
  return [q1, q2, q3].map((tpl) => ({
    ...tpl,
    progress: 0,
    claimed: false,
  }));
}

export function createDefaultEconomyState(): PlayerEconomyState {
  const todayKey = getLocalDateKey();
  return {
    credits: STARTING_CREDITS,
    amethysts: STARTING_AMETHYSTS,
    unlockedCardIds: getDefaultUnlockedCardIds(),
    cardStyles: {},
    unlockedCardBacks: ['res_default', 'dark_default', 'cyber_default'],
    equippedCardBacksBySide: {
      resistance: 'res_default',
      dark_side: 'dark_default',
      cyber_aliens: 'cyber_default',
    },
    unlockedArenas: ['auto_faction'],
    equippedArenaId: 'auto_faction',
    unlockedPets: [],
    equippedPetId: null,
    unlockedFrames: [...DEFAULT_FRAMES],
    chestNextAvailableAt: 0, // Ready immediately on first launch
    chestsOpened: 0,
    redeemedPromos: [],
    battleChestWins: 0,
    dailyKey: todayKey,
    loginStreakDay: 0,
    lastStreakClaimDate: null,
    dailyQuests: generateDailyQuestsForKey(todayKey),
    dailyShowcasePurchasedSlotIndices: [],
    claimedMilestoneIds: [],
    stats: {
      winsCount: 0,
      battlesPlayedCount: 0,
      cardsUpgradedCount: 0,
      battleChestsOpened: 0,
    },
  };
}

function normalizeLevel(v: unknown, fallbackTier: CardStyleTier = 0): CardLevel {
  if (v === 1 || v === 2 || v === 3 || v === 4) return v;
  return styleTierToCardLevel(fallbackTier);
}

function normalizeTier(v: unknown): CardStyleTier {
  if (v === 1 || v === 2 || v === 3 || v === 4) return v;
  return 0;
}

export function getRequiredCopiesForNextLevel(level: CardLevel): number | null {
  if (level >= 4) return null;
  return CARD_LEVEL_REQUIRED_COPIES[level as 1 | 2 | 3];
}

export function getRequiredCreditsForNextLevel(level: CardLevel): number | null {
  if (level >= 4) return null;
  return CARD_LEVEL_UPGRADE_CREDITS[level as 1 | 2 | 3];
}

export function ensureDailyFreshness(state: PlayerEconomyState): {
  state: PlayerEconomyState;
  changed: boolean;
} {
  const todayKey = getLocalDateKey();
  const yesterdayKey = getPreviousDateKey(todayKey);

  let changed = false;
  let nextStreakDay = state.loginStreakDay;

  if (state.lastStreakClaimDate && state.lastStreakClaimDate !== todayKey) {
    if (state.lastStreakClaimDate !== yesterdayKey || state.loginStreakDay >= 7) {
      if (nextStreakDay !== 0) {
        nextStreakDay = 0;
        changed = true;
      }
    }
  }

  if (state.dailyKey !== todayKey || state.dailyQuests.length === 0) {
    changed = true;
    return {
      changed: true,
      state: {
        ...state,
        dailyKey: todayKey,
        loginStreakDay: nextStreakDay,
        dailyQuests: generateDailyQuestsForKey(todayKey),
        dailyShowcasePurchasedSlotIndices: [],
      },
    };
  }

  if (changed) {
    return {
      changed: true,
      state: {
        ...state,
        loginStreakDay: nextStreakDay,
      },
    };
  }

  return { state, changed: false };
}

let serverHydratedEconomy: PlayerEconomyState | null = null;
let remoteEconomyPersistenceActive = false;
let economyActionHook: ((action: string, payload?: Record<string, unknown>) => void) | null = null;

export function setRemoteEconomyMode(enabled: boolean): void {
  remoteEconomyPersistenceActive = enabled;
  if (!enabled) {
    serverHydratedEconomy = null;
  }
}

export function setEconomyActionHook(
  hook: ((action: string, payload?: Record<string, unknown>) => void) | null
): void {
  economyActionHook = hook;
}

function dispatchRemoteEconomyAction(action: string, payload?: Record<string, unknown>): void {
  if (remoteEconomyPersistenceActive) {
    economyActionHook?.(action, payload);
  }
}

export function hydrateEconomyState(state: PlayerEconomyState): PlayerEconomyState {
  const normalized = normalizeEconomyState(state);
  serverHydratedEconomy = normalized;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(ECONOMY_CHANGE_EVENT));
  }
  return normalized;
}

export function normalizeEconomyState(parsed: Partial<PlayerEconomyState>): PlayerEconomyState {
  const defaults = createDefaultEconomyState();
    const migratedFromV1 = false;
    const cardStyles: Record<string, CardStyleState> = {};
    if (!migratedFromV1 && parsed.cardStyles && typeof parsed.cardStyles === 'object') {
      for (const [cardId, st] of Object.entries(parsed.cardStyles)) {
        if (st && typeof st === 'object') {
          const tier = normalizeTier(st.tier);
          const level = normalizeLevel((st as Partial<CardStyleState>).level, tier);
          const legacyEliteId = `${cardId}_elite`;
          const rawUnlocked = Array.isArray((st as Partial<CardStyleState>).unlockedSkinIds)
            ? ((st as Partial<CardStyleState>).unlockedSkinIds as unknown[]).filter(
                (s): s is string => typeof s === 'string' && s.length > 0
              )
            : [];
          const altUnlocked = Boolean(st.altArtUnlocked) || rawUnlocked.includes(legacyEliteId);
          const unlockedSkinIds = Array.from(
            new Set([
              'base',
              ...rawUnlocked,
              ...(altUnlocked ? [legacyEliteId] : []),
            ])
          );
          const rawEquipped =
            typeof (st as Partial<CardStyleState>).equippedSkinId === 'string'
              ? (st as Partial<CardStyleState>).equippedSkinId
              : undefined;
          const equippedSkinId =
            rawEquipped && unlockedSkinIds.includes(rawEquipped)
              ? rawEquipped
              : st.altArtUnlocked && st.useAltArt
              ? legacyEliteId
              : 'base';
          cardStyles[cardId] = {
            tier: cardLevelToStyleTier(level),
            level,
            copies:
              typeof (st as Partial<CardStyleState>).copies === 'number' &&
              Number.isFinite((st as Partial<CardStyleState>).copies) &&
              ((st as Partial<CardStyleState>).copies ?? 0) >= 0
                ? Math.floor((st as Partial<CardStyleState>).copies ?? 0)
                : 0,
            altArtUnlocked: altUnlocked,
            useAltArt: equippedSkinId === legacyEliteId,
            unlockedSkinIds,
            equippedSkinId,
          };
        }
      }
    }

    const unlockedFrames = Array.isArray(parsed.unlockedFrames)
      ? Array.from(new Set([...DEFAULT_FRAMES, ...(parsed.unlockedFrames as ProfileFrameId[])]))
      : [...DEFAULT_FRAMES];

    const validNonHiddenIds = new Set(getChestCardPool().map((c) => c.id));
    const parsedUnlocked =
      Array.isArray(parsed.unlockedCardIds)
        ? parsed.unlockedCardIds.filter(
            (id): id is string => typeof id === 'string' && validNonHiddenIds.has(id)
          )
        : [];
    const unlockedCardIds = Array.from(
      new Set([...defaults.unlockedCardIds, ...parsedUnlocked])
    );

    const parsedDailyKey =
      typeof parsed.dailyKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.dailyKey)
        ? parsed.dailyKey
        : defaults.dailyKey;

    const parsedQuests = Array.isArray(parsed.dailyQuests)
      ? parsed.dailyQuests.filter(
          (q): q is DailyQuestState =>
            Boolean(q && typeof q === 'object' && typeof q.id === 'string' && typeof q.target === 'number')
        )
      : defaults.dailyQuests;

    const resolvedBase: PlayerEconomyState = {
      credits:
        typeof parsed.credits === 'number' && Number.isFinite(parsed.credits) && parsed.credits >= 0
          ? Math.floor(parsed.credits)
          : STARTING_CREDITS,
      amethysts:
        typeof parsed.amethysts === 'number' && Number.isFinite(parsed.amethysts) && parsed.amethysts >= 0
          ? Math.floor(parsed.amethysts)
          : STARTING_AMETHYSTS,
      unlockedCardIds,
      cardStyles,
      unlockedCardBacks: Array.isArray(parsed.unlockedCardBacks)
        ? Array.from(new Set([...defaults.unlockedCardBacks, ...parsed.unlockedCardBacks]))
        : defaults.unlockedCardBacks,
      equippedCardBacksBySide: {
        resistance: parsed.equippedCardBacksBySide?.resistance || 'res_default',
        dark_side: parsed.equippedCardBacksBySide?.dark_side || 'dark_default',
        cyber_aliens: parsed.equippedCardBacksBySide?.cyber_aliens || 'cyber_default',
      },
      unlockedArenas: Array.isArray(parsed.unlockedArenas)
        ? Array.from(new Set(['auto_faction', ...parsed.unlockedArenas]))
        : defaults.unlockedArenas,
      equippedArenaId:
        typeof parsed.equippedArenaId === 'string' && parsed.equippedArenaId
          ? parsed.equippedArenaId
          : 'auto_faction',
      unlockedPets: Array.isArray(parsed.unlockedPets)
        ? Array.from(new Set(parsed.unlockedPets.filter((id) => PETS_CATALOG.some((p) => p.id === id))))
        : [],
      equippedPetId:
        typeof parsed.equippedPetId === 'string' && PETS_CATALOG.some((p) => p.id === parsed.equippedPetId)
          ? parsed.equippedPetId
          : null,
      unlockedFrames,
      chestNextAvailableAt:
        typeof parsed.chestNextAvailableAt === 'number' && Number.isFinite(parsed.chestNextAvailableAt)
          ? parsed.chestNextAvailableAt
          : 0,
      chestsOpened:
        typeof parsed.chestsOpened === 'number' && Number.isFinite(parsed.chestsOpened)
          ? Math.max(0, Math.floor(parsed.chestsOpened))
          : 0,
      redeemedPromos: Array.isArray(parsed.redeemedPromos)
        ? parsed.redeemedPromos.filter((p): p is string => typeof p === 'string')
        : [],
      battleChestWins:
        typeof parsed.battleChestWins === 'number' && Number.isFinite(parsed.battleChestWins)
          ? Math.max(0, Math.min(BATTLE_CHEST_WINS_REQUIRED, Math.floor(parsed.battleChestWins)))
          : 0,
      dailyKey: parsedDailyKey,
      loginStreakDay:
        typeof parsed.loginStreakDay === 'number' && Number.isFinite(parsed.loginStreakDay)
          ? Math.max(0, Math.min(7, Math.floor(parsed.loginStreakDay)))
          : 0,
      lastStreakClaimDate:
        typeof parsed.lastStreakClaimDate === 'string' ? parsed.lastStreakClaimDate : null,
      dailyQuests: parsedQuests,
      dailyShowcasePurchasedSlotIndices: Array.isArray(parsed.dailyShowcasePurchasedSlotIndices)
        ? parsed.dailyShowcasePurchasedSlotIndices.filter(
            (n): n is number => typeof n === 'number' && Number.isInteger(n)
          )
        : [],
      claimedMilestoneIds: Array.isArray(parsed.claimedMilestoneIds)
        ? Array.from(new Set(parsed.claimedMilestoneIds.filter((s): s is string => typeof s === 'string')))
        : [],
      stats: {
        winsCount:
          typeof parsed.stats?.winsCount === 'number' && Number.isFinite(parsed.stats.winsCount)
            ? Math.max(0, Math.floor(parsed.stats.winsCount))
            : 0,
        battlesPlayedCount:
          typeof parsed.stats?.battlesPlayedCount === 'number' &&
          Number.isFinite(parsed.stats.battlesPlayedCount)
            ? Math.max(0, Math.floor(parsed.stats.battlesPlayedCount))
            : 0,
        cardsUpgradedCount:
          typeof parsed.stats?.cardsUpgradedCount === 'number' &&
          Number.isFinite(parsed.stats.cardsUpgradedCount)
            ? Math.max(0, Math.floor(parsed.stats.cardsUpgradedCount))
            : 0,
        battleChestsOpened:
          typeof parsed.stats?.battleChestsOpened === 'number' &&
          Number.isFinite(parsed.stats.battleChestsOpened)
            ? Math.max(0, Math.floor(parsed.stats.battleChestsOpened))
            : 0,
      },
    };

    const fresh = ensureDailyFreshness(resolvedBase);
    return fresh.state;
}

export function loadEconomyState(): PlayerEconomyState {
  if (remoteEconomyPersistenceActive && serverHydratedEconomy) {
    return serverHydratedEconomy;
  }
  const defaults = createDefaultEconomyState();
  if (typeof window === 'undefined') return defaults;
  try {
    let raw = localStorage.getItem(ECONOMY_STORAGE_KEY);
    if (!raw) {
      const legacyRaw = localStorage.getItem(ECONOMY_STORAGE_KEY_V1);
      if (legacyRaw) {
        raw = legacyRaw;
      } else {
        saveEconomyState(defaults);
        return defaults;
      }
    }

    const parsed = JSON.parse(raw) as Partial<PlayerEconomyState>;
    const normalized = normalizeEconomyState(parsed);
    return normalized;
  } catch {
    return defaults;
  }
}

export function saveEconomyState(state: PlayerEconomyState): PlayerEconomyState {
  if (remoteEconomyPersistenceActive) {
    serverHydratedEconomy = state;
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent(ECONOMY_CHANGE_EVENT));
    }
    return state;
  }
  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(ECONOMY_STORAGE_KEY, JSON.stringify(state));
      window.dispatchEvent(new CustomEvent(ECONOMY_CHANGE_EVENT));
    } catch {
      // ignore storage quota errors
    }
  }
  return state;
}

export function isCardUnlocked(state: PlayerEconomyState, cardId: string): boolean {
  const sourceId = getCardUpgradeSourceId(cardId);
  return state.unlockedCardIds.includes(sourceId) || state.unlockedCardIds.includes(cardId);
}

export function getUnlockedCardIdsForSide(
  state: PlayerEconomyState,
  side: CardSide
): string[] {
  return getCardsBySide(side)
    .filter((c) => isCardUnlocked(state, c.id))
    .map((c) => c.id);
}

export function isFactionDeckPlayable(
  state: PlayerEconomyState,
  side: CardSide,
  minCards = 15
): boolean {
  return getUnlockedCardIdsForSide(state, side).length >= minCards;
}

export function getCardStyleState(
  state: PlayerEconomyState,
  cardId: string
): CardStyleState {
  const sourceId = getCardUpgradeSourceId(cardId);
  const direct = state.cardStyles[cardId];
  const inherited = sourceId !== cardId ? state.cardStyles[sourceId] : undefined;
  const resolved = direct ?? inherited;
  const level: CardLevel = resolved?.level ?? 1;
  const tier = cardLevelToStyleTier(level);
  const legacyEliteId = `${cardId}_elite`;
  const unlockedSkinIds = Array.from(
    new Set([
      'base',
      ...(direct?.unlockedSkinIds ?? []),
      ...(direct?.altArtUnlocked ? [legacyEliteId] : []),
    ])
  );
  const rawEquipped =
    direct?.equippedSkinId && unlockedSkinIds.includes(direct.equippedSkinId)
      ? direct.equippedSkinId
      : direct?.altArtUnlocked && direct?.useAltArt
      ? legacyEliteId
      : 'base';
  const resolvedSkin = getCardSkinById(cardId, rawEquipped);
  return {
    tier,
    level,
    copies: resolved?.copies ?? 0,
    altArtUnlocked: Boolean(direct?.altArtUnlocked || unlockedSkinIds.includes(legacyEliteId)),
    useAltArt: resolvedSkin.id !== 'base' && Boolean(resolvedSkin.usesBlankAltFrame),
    unlockedSkinIds,
    equippedSkinId: resolvedSkin.id,
  };
}

export function getEffectiveCardTier(
  state: PlayerEconomyState,
  cardId: string
): CardStyleTier {
  return getCardStyleState(state, cardId).tier;
}

export function getCardUpgradedInitiative(
  state: PlayerEconomyState,
  card: CardDefinition
): number {
  return getCardInitiativeForTier(card, getEffectiveCardTier(state, card.id));
}

export function applyCardUpgradeToDefinition(
  card: CardDefinition,
  state: PlayerEconomyState = loadEconomyState()
): CardDefinition {
  return withCardInitiativeTier(card, getEffectiveCardTier(state, card.id));
}

export function applyPlayerCardUpgrades(
  cards: CardDefinition[],
  state: PlayerEconomyState = loadEconomyState()
): CardDefinition[] {
  return cards.map((card) => applyCardUpgradeToDefinition(card, state));
}

export function resetEconomyState(): PlayerEconomyState {
  if (typeof window !== 'undefined') {
    try {
      localStorage.removeItem(ECONOMY_STORAGE_KEY);
      localStorage.removeItem(ECONOMY_STORAGE_KEY_V1);
    } catch {
      // ignore storage errors
    }
  }
  return saveEconomyState(createDefaultEconomyState());
}

export function getNextStyleTierCost(currentTier: CardStyleTier): number | null {
  if (currentTier >= 4) return null;
  const nextInfo = CARD_STYLE_TIERS.find((t) => t.tier === currentTier + 1);
  return nextInfo ? nextInfo.upgradeCost : null;
}

export function getCardUpgradeCheck(
  state: PlayerEconomyState,
  cardId: string
): CardUpgradeCheck {
  const unlocked = isCardUnlocked(state, cardId);
  const st = getCardStyleState(state, cardId);
  const requiredCopies = getRequiredCopiesForNextLevel(st.level);
  const requiredCredits = getRequiredCreditsForNextLevel(st.level);
  const isMaxLevel = requiredCopies === null || requiredCredits === null;
  const hasEnoughCopies = !isMaxLevel && st.copies >= requiredCopies;
  const hasEnoughCredits = !isMaxLevel && state.credits >= requiredCredits;
  const canUpgrade = unlocked && !isMaxLevel && hasEnoughCopies && hasEnoughCredits;

  return {
    unlocked,
    currentLevel: st.level,
    isMaxLevel,
    copies: st.copies,
    requiredCopies,
    requiredCredits,
    hasEnoughCopies,
    hasEnoughCredits,
    canUpgrade,
    missingCopies: requiredCopies !== null ? Math.max(0, requiredCopies - st.copies) : 0,
    missingCredits:
      requiredCredits !== null ? Math.max(0, requiredCredits - state.credits) : 0,
  };
}

export function canUpgradeCardByCopies(
  state: PlayerEconomyState,
  cardId: string
): boolean {
  return getCardUpgradeCheck(state, cardId).canUpgrade;
}

export function getUpgradeableCardIds(state: PlayerEconomyState): string[] {
  return ALL_CARDS
    .filter((c) => !c.isHiddenSpell && canUpgradeCardByCopies(state, c.id))
    .map((c) => c.id);
}

export function getUpgradeableCountForSide(
  state: PlayerEconomyState,
  side: CardSide
): number {
  return getCardsBySide(side).filter((c) => canUpgradeCardByCopies(state, c.id)).length;
}

export function getTotalUpgradeableCardsCount(state: PlayerEconomyState): number {
  return getUpgradeableCardIds(state).length;
}

/**
 * Upgrade card level using duplicate copies (2/4/8) AND Credits (200/600/1200).
 */
export function upgradeCardStyleTier(cardId: string): {
  ok: boolean;
  reason?: 'locked' | 'max_level' | 'no_copies' | 'no_credits';
  state: PlayerEconomyState;
} {
  const sourceId = getCardUpgradeSourceId(cardId);
  const state = loadEconomyState();
  const check = getCardUpgradeCheck(state, sourceId);

  if (!check.unlocked) return { ok: false, reason: 'locked', state };
  if (check.isMaxLevel || check.requiredCopies === null || check.requiredCredits === null) {
    return { ok: false, reason: 'max_level', state };
  }
  if (!check.hasEnoughCopies) return { ok: false, reason: 'no_copies', state };
  if (!check.hasEnoughCredits) return { ok: false, reason: 'no_credits', state };

  const current = getCardStyleState(state, sourceId);
  const nextLevel = (current.level + 1) as CardLevel;
  const nextTier = cardLevelToStyleTier(nextLevel);
  const remainingCopies = nextLevel >= 4 ? 0 : current.copies - check.requiredCopies;

  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits - check.requiredCredits,
    stats: {
      ...state.stats,
      cardsUpgradedCount: state.stats.cardsUpgradedCount + 1,
    },
    cardStyles: {
      ...state.cardStyles,
      [sourceId]: {
        ...current,
        level: nextLevel,
        tier: nextTier,
        copies: remainingCopies,
      },
    },
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('upgrade_card', { cardId: sourceId });
  return { ok: true, state: saved };
}

export function redeemPromoCode(rawCode: string): {
  ok: boolean;
  reason?: 'invalid' | 'already_redeemed';
  addedCredits: number;
  message: string;
  state: PlayerEconomyState;
} {
  const code = rawCode.trim();
  const state = loadEconomyState();
  if (code !== PROMO_99999_CODE) {
    return {
      ok: false,
      reason: 'invalid',
      addedCredits: 0,
      message: 'Промокод не найден или введён неверно.',
      state,
    };
  }
  if (state.redeemedPromos.includes(PROMO_99999_CODE)) {
    return {
      ok: false,
      reason: 'already_redeemed',
      addedCredits: 0,
      message: 'Этот промокод уже активирован в текущем сохранении.',
      state,
    };
  }
  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits + PROMO_99999_CREDITS,
    redeemedPromos: [...state.redeemedPromos, PROMO_99999_CODE],
  };
  saveEconomyState(nextState);
  dispatchRemoteEconomyAction('redeem_promo', { code });
  return {
    ok: true,
    addedCredits: PROMO_99999_CREDITS,
    message: `Активировано: +${PROMO_99999_CREDITS.toLocaleString('ru-RU')} кредитов!`,
    state: nextState,
  };
}

export function buyCardSkin(
  cardId: string,
  skinId: string
): { ok: boolean; reason?: 'not_found' | 'no_amethysts'; state: PlayerEconomyState } {
  const state = loadEconomyState();
  const card = getCardById(cardId);
  const skins = getCardSkins(cardId, card?.side);
  const skin = skins.find((s) => s.id === skinId);
  if (!skin) return { ok: false, reason: 'not_found', state };

  const current = getCardStyleState(state, cardId);
  if (skin.amethystPrice === 0 || current.unlockedSkinIds.includes(skinId)) {
    return { ok: true, state: equipCardSkin(cardId, skinId) };
  }
  if (state.amethysts < skin.amethystPrice) {
    return { ok: false, reason: 'no_amethysts', state };
  }

  const nextUnlocked = Array.from(new Set([...current.unlockedSkinIds, skinId]));
  const nextState: PlayerEconomyState = {
    ...state,
    amethysts: state.amethysts - skin.amethystPrice,
    cardStyles: {
      ...state.cardStyles,
      [cardId]: {
        ...current,
        unlockedSkinIds: nextUnlocked,
        equippedSkinId: skinId,
        altArtUnlocked: current.altArtUnlocked || Boolean(skin.usesBlankAltFrame),
        useAltArt: Boolean(skin.usesBlankAltFrame),
      },
    },
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('buy_card_skin', { cardId, skinId });
  return { ok: true, state: saved };
}

export function equipCardSkin(cardId: string, skinId: string): PlayerEconomyState {
  const state = loadEconomyState();
  const card = getCardById(cardId);
  const current = getCardStyleState(state, cardId);
  if (skinId !== 'base' && !current.unlockedSkinIds.includes(skinId)) {
    return state;
  }
  const skin = getCardSkinById(cardId, skinId, card?.side);
  const nextState: PlayerEconomyState = {
    ...state,
    cardStyles: {
      ...state.cardStyles,
      [cardId]: {
        ...current,
        equippedSkinId: skin.id,
        useAltArt: Boolean(skin.usesBlankAltFrame),
      },
    },
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('equip_card_skin', { cardId, skinId: skin.id });
  return saved;
}

export function buyCardAltArt(cardId: string): { ok: boolean; state: PlayerEconomyState } {
  const alt = getAltArtForCard(cardId);
  if (!alt) return { ok: false, state: loadEconomyState() };
  return buyCardSkin(cardId, `${cardId}_elite`);
}

export function toggleCardAltArt(cardId: string, useAltArt: boolean): PlayerEconomyState {
  return equipCardSkin(cardId, useAltArt ? `${cardId}_elite` : 'base');
}

export function buyOrEquipCardBack(side: CardSide, skinId: string): { ok: boolean; state: PlayerEconomyState } {
  const state = loadEconomyState();
  const skin = CARD_BACK_SKINS.find((s) => s.id === skinId && s.side === side);
  if (!skin) return { ok: false, state };
  const isUnlocked = state.unlockedCardBacks.includes(skinId);
  if (!isUnlocked && state.credits < skin.price) {
    return { ok: false, state };
  }
  const nextState: PlayerEconomyState = {
    ...state,
    credits: isUnlocked ? state.credits : state.credits - skin.price,
    unlockedCardBacks: isUnlocked ? state.unlockedCardBacks : [...state.unlockedCardBacks, skinId],
    equippedCardBacksBySide: {
      ...state.equippedCardBacksBySide,
      [side]: skinId,
    },
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('buy_or_equip_card_back', { side, skinId });
  return { ok: true, state: saved };
}

export function buyOrEquipArena(arenaId: string): { ok: boolean; state: PlayerEconomyState } {
  const state = loadEconomyState();
  const arena = ARENA_SKINS.find((a) => a.id === arenaId);
  if (!arena) return { ok: false, state };
  const isUnlocked = state.unlockedArenas.includes(arenaId);
  if (!isUnlocked && state.credits < arena.price) {
    return { ok: false, state };
  }
  const nextState: PlayerEconomyState = {
    ...state,
    credits: isUnlocked ? state.credits : state.credits - arena.price,
    unlockedArenas: isUnlocked ? state.unlockedArenas : [...state.unlockedArenas, arenaId],
    equippedArenaId: arenaId,
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('buy_or_equip_arena', { arenaId });
  return { ok: true, state: saved };
}

export function buyOrEquipPet(petId: string): { ok: boolean; state: PlayerEconomyState } {
  const state = loadEconomyState();
  const pet = PETS_CATALOG.find((p) => p.id === petId);
  if (!pet) return { ok: false, state };
  const isUnlocked = state.unlockedPets.includes(petId);
  if (!isUnlocked && state.credits < pet.price) {
    return { ok: false, state };
  }
  const nextState: PlayerEconomyState = {
    ...state,
    credits: isUnlocked ? state.credits : state.credits - pet.price,
    unlockedPets: isUnlocked ? state.unlockedPets : [...state.unlockedPets, petId],
    equippedPetId: petId,
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('buy_or_equip_pet', { petId });
  return { ok: true, state: saved };
}

export function unequipPet(): PlayerEconomyState {
  const state = loadEconomyState();
  const saved = saveEconomyState({
    ...state,
    equippedPetId: null,
  });
  dispatchRemoteEconomyAction('unequip_pet');
  return saved;
}

export function buyProfileFrame(frameId: ProfileFrameId, price: number): { ok: boolean; state: PlayerEconomyState } {
  const state = loadEconomyState();
  if (state.unlockedFrames.includes(frameId)) return { ok: true, state };
  if (state.credits < price) return { ok: false, state };
  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits - price,
    unlockedFrames: [...state.unlockedFrames, frameId],
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('buy_frame', { frameId, price });
  return { ok: true, state: saved };
}

export function purchaseAmethystPack(packId: string): {
  ok: boolean;
  addedAmethysts: number;
  state: PlayerEconomyState;
} {
  const pack = AMETHYST_PACKS.find((p) => p.id === packId);
  const state = loadEconomyState();
  if (!pack) return { ok: false, addedAmethysts: 0, state };

  const nextState: PlayerEconomyState = {
    ...state,
    amethysts: state.amethysts + pack.amethysts,
  };
  const saved = saveEconomyState(nextState);
  dispatchRemoteEconomyAction('buy_amethyst_pack', { packId });
  return {
    ok: true,
    addedAmethysts: pack.amethysts,
    state: saved,
  };
}

export function applyCardGrantToState(
  state: PlayerEconomyState,
  cardId: string,
  baseCreditsReward: number,
  extraCopiesOnGrant = 1
): {
  nextState: PlayerEconomyState;
  unlockedNewCard: boolean;
  previousLevel: CardLevel;
  newLevel: CardLevel;
  copiesAfter: number;
  requiredForNext: number | null;
  wasMaxLevel: boolean;
  bonusCredits: number;
} {
  const sourceId = getCardUpgradeSourceId(cardId);
  const alreadyUnlocked = isCardUnlocked(state, sourceId);
  const prevStyle = getCardStyleState(state, sourceId);

  if (!alreadyUnlocked) {
    const initialCopies = Math.max(0, extraCopiesOnGrant - 1);
    const nextState: PlayerEconomyState = {
      ...state,
      credits: state.credits + baseCreditsReward,
      unlockedCardIds: [...state.unlockedCardIds, sourceId],
      cardStyles: {
        ...state.cardStyles,
        [sourceId]: {
          ...prevStyle,
          level: 1,
          tier: 0,
          copies: initialCopies,
        },
      },
    };
    return {
      nextState,
      unlockedNewCard: true,
      previousLevel: 1,
      newLevel: 1,
      copiesAfter: initialCopies,
      requiredForNext: getRequiredCopiesForNextLevel(1),
      wasMaxLevel: false,
      bonusCredits: baseCreditsReward,
    };
  }

  const wasMaxLevel = prevStyle.level >= 4;
  const bonusCredits = wasMaxLevel
    ? baseCreditsReward + 350 * extraCopiesOnGrant
    : baseCreditsReward;
  const copiesAfter = wasMaxLevel
    ? prevStyle.copies
    : prevStyle.copies + extraCopiesOnGrant;

  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits + bonusCredits,
    cardStyles: {
      ...state.cardStyles,
      [sourceId]: {
        ...prevStyle,
        copies: copiesAfter,
      },
    },
  };

  return {
    nextState,
    unlockedNewCard: false,
    previousLevel: prevStyle.level,
    newLevel: prevStyle.level,
    copiesAfter,
    requiredForNext: getRequiredCopiesForNextLevel(prevStyle.level),
    wasMaxLevel,
    bonusCredits,
  };
}

export function pickRandomChestCard(
  state: PlayerEconomyState,
  sideFilter?: CardSide,
  excludeIds?: Set<string>
): CardDefinition {
  const basePool = sideFilter
    ? getChestCardPool().filter((c) => c.side === sideFilter)
    : getChestCardPool();

  const nonExcluded = excludeIds
    ? basePool.filter((c) => !excludeIds.has(c.id))
    : basePool;
  const workingPool = nonExcluded.length > 0 ? nonExcluded : basePool;

  const nonMaxPool = workingPool.filter(
    (c) => !isCardUnlocked(state, c.id) || getCardStyleState(state, c.id).level < 4
  );
  const pool = nonMaxPool.length > 0 ? nonMaxPool : workingPool;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Grant a card unlocked by a Campaign 1 stage (or +1 copy if already dropped from a chest).
 */
export function grantCampaignStageCard(cardId: string): CampaignCardGrantResult {
  const state = loadEconomyState();
  const cardExists = Boolean(getCardById(cardId));
  if (!cardExists) {
    return {
      cardId,
      unlockedNewCard: false,
      copiesAfter: 0,
      requiredForNext: null,
      currentLevel: 1,
      bonusCredits: 0,
    };
  }
  const applied = applyCardGrantToState(state, cardId, 0);
  saveEconomyState(applied.nextState);
  dispatchRemoteEconomyAction('grant_campaign_card', { cardId });
  return {
    cardId,
    unlockedNewCard: applied.unlockedNewCard,
    copiesAfter: applied.copiesAfter,
    requiredForNext: applied.requiredForNext,
    currentLevel: applied.newLevel,
    bonusCredits: applied.bonusCredits,
  };
}

/**
 * Opens Supply Chest from ALL non-hidden cards.
 */
export function openSupplyChest(useAmethystSkip = false): {
  ok: boolean;
  result?: ChestOpenResult;
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  const now = Date.now();
  const isOnCooldown = now < state.chestNextAvailableAt;

  if (isOnCooldown && !useAmethystSkip) {
    return { ok: false, state };
  }
  if (isOnCooldown && state.amethysts < CHEST_SKIP_AMETHYST_COST) {
    return { ok: false, state };
  }

  const paidAmethysts = isOnCooldown ? CHEST_SKIP_AMETHYST_COST : 0;
  const pickedCard = pickRandomChestCard(state);

  const baseState: PlayerEconomyState = {
    ...state,
    amethysts: state.amethysts - paidAmethysts,
  };

  const applied = applyCardGrantToState(baseState, pickedCard.id, 300);
  const finalState: PlayerEconomyState = {
    ...applied.nextState,
    chestNextAvailableAt: isOnCooldown
      ? state.chestNextAvailableAt
      : now + SUPPLY_CHEST_COOLDOWN_MS,
    chestsOpened: state.chestsOpened + 1,
  };

  saveEconomyState(finalState);

  return {
    ok: true,
    state: finalState,
    result: {
      cardId: pickedCard.id,
      unlockedNewCard: applied.unlockedNewCard,
      previousLevel: applied.previousLevel,
      newLevel: applied.newLevel,
      copiesAfter: applied.copiesAfter,
      requiredForNext: applied.requiredForNext,
      wasMaxLevel: applied.wasMaxLevel,
      bonusCredits: applied.bonusCredits,
      totalCreditsAfter: finalState.credits,
      paidAmethysts,
    },
  };
}

/**
 * Opens a Faction Supply Chest (80 Amethysts) guaranteeing a card of the chosen side + 250 Credits.
 */
export function openFactionSupplyChest(side: CardSide): {
  ok: boolean;
  result?: ChestOpenResult;
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  if (state.amethysts < FACTION_CHEST_AMETHYST_COST) {
    return { ok: false, state };
  }

  const pickedCard = pickRandomChestCard(state, side);
  const baseState: PlayerEconomyState = {
    ...state,
    amethysts: state.amethysts - FACTION_CHEST_AMETHYST_COST,
  };

  const applied = applyCardGrantToState(baseState, pickedCard.id, 250);
  const finalState: PlayerEconomyState = {
    ...applied.nextState,
    chestsOpened: state.chestsOpened + 1,
  };

  saveEconomyState(finalState);

  return {
    ok: true,
    state: finalState,
    result: {
      cardId: pickedCard.id,
      unlockedNewCard: applied.unlockedNewCard,
      previousLevel: applied.previousLevel,
      newLevel: applied.newLevel,
      copiesAfter: applied.copiesAfter,
      requiredForNext: applied.requiredForNext,
      wasMaxLevel: applied.wasMaxLevel,
      bonusCredits: applied.bonusCredits,
      totalCreditsAfter: finalState.credits,
      paidAmethysts: FACTION_CHEST_AMETHYST_COST,
    },
  };
}

/**
 * Opens the Battle Chest once 3 wins are collected: 2 random cards + 200 bonus Credits.
 */
export function openBattleChest(): {
  ok: boolean;
  result?: BattleChestOpenResult;
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  if (state.battleChestWins < BATTLE_CHEST_WINS_REQUIRED) {
    return { ok: false, state };
  }

  let workingState: PlayerEconomyState = {
    ...state,
    battleChestWins: 0,
    chestsOpened: state.chestsOpened + 1,
    stats: {
      ...state.stats,
      battleChestsOpened: state.stats.battleChestsOpened + 1,
    },
  };

  const pickedIds = new Set<string>();
  const drops: ChestCardDrop[] = [];
  let totalCredits = 0;

  for (let i = 0; i < 2; i++) {
    const picked = pickRandomChestCard(workingState, undefined, pickedIds);
    pickedIds.add(picked.id);
    const creditPerCard = i === 0 ? 150 : 50;
    const applied = applyCardGrantToState(workingState, picked.id, creditPerCard);
    workingState = applied.nextState;
    totalCredits += applied.bonusCredits;
    drops.push({
      cardId: picked.id,
      unlockedNewCard: applied.unlockedNewCard,
      previousLevel: applied.previousLevel,
      newLevel: applied.newLevel,
      copiesAfter: applied.copiesAfter,
      requiredForNext: applied.requiredForNext,
      wasMaxLevel: applied.wasMaxLevel,
      bonusCredits: applied.bonusCredits,
    });
  }

  saveEconomyState(workingState);

  return {
    ok: true,
    state: workingState,
    result: {
      cards: drops,
      totalCredits,
      totalCreditsAfter: workingState.credits,
    },
  };
}

/**
 * Grants scaling Commander Level-Up Rewards: Credits (200 + L*80), Amethysts (10 + floor(L/2)*5), and 2-3 random cards.
 */
export function grantCommanderLevelRewards(
  previousLevel: number,
  gainedLevels: number[]
): LevelUpRewardSummary | null {
  if (gainedLevels.length === 0) return null;
  let workingState = loadEconomyState();
  let totalCredits = 0;
  let totalAmethysts = 0;
  const drops: ChestCardDrop[] = [];
  const pickedIds = new Set<string>();

  for (const level of gainedLevels) {
    const levelCredits = 200 + level * 80;
    const levelAmethysts = 10 + Math.floor(level / 2) * 5;
    const cardsCount = level >= 5 || level % 5 === 0 ? 3 : 2;

    totalCredits += levelCredits;
    totalAmethysts += levelAmethysts;
    workingState = {
      ...workingState,
      credits: workingState.credits + levelCredits,
      amethysts: workingState.amethysts + levelAmethysts,
    };

    for (let i = 0; i < cardsCount; i++) {
      const picked = pickRandomChestCard(workingState, undefined, pickedIds);
      pickedIds.add(picked.id);
      const applied = applyCardGrantToState(workingState, picked.id, 0);
      workingState = applied.nextState;
      totalCredits += applied.bonusCredits;
      drops.push({
        cardId: picked.id,
        unlockedNewCard: applied.unlockedNewCard,
        previousLevel: applied.previousLevel,
        newLevel: applied.newLevel,
        copiesAfter: applied.copiesAfter,
        requiredForNext: applied.requiredForNext,
        wasMaxLevel: applied.wasMaxLevel,
        bonusCredits: applied.bonusCredits,
      });
    }
  }

  saveEconomyState(workingState);

  return {
    previousLevel,
    newLevel: gainedLevels[gainedLevels.length - 1],
    gainedLevels,
    totalCredits,
    totalAmethysts,
    cards: drops,
  };
}

export function canClaimLoginStreak(state: PlayerEconomyState): boolean {
  const todayKey = getLocalDateKey();
  return state.lastStreakClaimDate !== todayKey;
}

export function getNextLoginStreakDay(state: PlayerEconomyState): number {
  const todayKey = getLocalDateKey();
  const yesterdayKey = getPreviousDateKey(todayKey);
  if (state.lastStreakClaimDate === todayKey) {
    return state.loginStreakDay || 1;
  }
  if (!state.lastStreakClaimDate || state.lastStreakClaimDate !== yesterdayKey) {
    return 1;
  }
  return state.loginStreakDay >= 7 ? 1 : state.loginStreakDay + 1;
}

export function claimLoginStreakReward(): {
  ok: boolean;
  day?: number;
  creditsEarned: number;
  amethystsEarned: number;
  cards: ChestCardDrop[];
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  if (!canClaimLoginStreak(state)) {
    return { ok: false, creditsEarned: 0, amethystsEarned: 0, cards: [], state };
  }

  const todayKey = getLocalDateKey();
  const nextDay = getNextLoginStreakDay(state);
  const rewardDef = LOGIN_STREAK_REWARDS[nextDay - 1] ?? LOGIN_STREAK_REWARDS[0];

  let workingState: PlayerEconomyState = {
    ...state,
    credits: state.credits + rewardDef.credits,
    amethysts: state.amethysts + rewardDef.amethysts,
    loginStreakDay: nextDay,
    lastStreakClaimDate: todayKey,
  };

  let totalCredits = rewardDef.credits;
  const drops: ChestCardDrop[] = [];
  const pickedIds = new Set<string>();

  for (let i = 0; i < rewardDef.cardsCount; i++) {
    const picked = pickRandomChestCard(workingState, undefined, pickedIds);
    pickedIds.add(picked.id);
    const applied = applyCardGrantToState(workingState, picked.id, 0);
    workingState = applied.nextState;
    totalCredits += applied.bonusCredits;
    drops.push({
      cardId: picked.id,
      unlockedNewCard: applied.unlockedNewCard,
      previousLevel: applied.previousLevel,
      newLevel: applied.newLevel,
      copiesAfter: applied.copiesAfter,
      requiredForNext: applied.requiredForNext,
      wasMaxLevel: applied.wasMaxLevel,
      bonusCredits: applied.bonusCredits,
    });
  }

  saveEconomyState(workingState);

  return {
    ok: true,
    day: nextDay,
    creditsEarned: totalCredits,
    amethystsEarned: rewardDef.amethysts,
    cards: drops,
    state: workingState,
  };
}

export function claimDailyQuest(questId: string): {
  ok: boolean;
  creditsEarned: number;
  amethystsEarned: number;
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  const quest = state.dailyQuests.find((q) => q.id === questId);
  if (!quest || quest.claimed || quest.progress < quest.target) {
    return { ok: false, creditsEarned: 0, amethystsEarned: 0, state };
  }

  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits + quest.rewardCredits,
    amethysts: state.amethysts + quest.rewardAmethysts,
    dailyQuests: state.dailyQuests.map((q) =>
      q.id === questId ? { ...q, claimed: true } : q
    ),
  };
  saveEconomyState(nextState);
  dispatchRemoteEconomyAction('claim_quest', { questId });

  return {
    ok: true,
    creditsEarned: quest.rewardCredits,
    amethystsEarned: quest.rewardAmethysts,
    state: nextState,
  };
}

export function getDailyShowcaseOffers(state: PlayerEconomyState): DailyShowcaseOffer[] {
  const pool = getChestCardPool();
  if (pool.length === 0) return [];

  const seed = hashSeed(`showcase:${state.dailyKey}`);
  const pickedIndices: number[] = [];
  let cursor = seed;
  while (pickedIndices.length < 3 && pickedIndices.length < pool.length) {
    const idx = cursor % pool.length;
    if (!pickedIndices.includes(idx)) {
      pickedIndices.push(idx);
    }
    cursor = Math.imul(cursor ^ 0x9e3779b9, 1664525) >>> 0;
    cursor = (cursor + 1013904223) >>> 0;
  }

  const purchasedSet = new Set(state.dailyShowcasePurchasedSlotIndices);

  return [
    {
      slotIndex: 0,
      cardId: pool[pickedIndices[0]].id,
      copies: 1,
      currency: 'credits',
      price: 320,
      purchased: purchasedSet.has(0),
      badgeLabel: '+1 копия',
    },
    {
      slotIndex: 1,
      cardId: pool[pickedIndices[1] ?? pickedIndices[0]].id,
      copies: 2,
      currency: 'credits',
      price: 580,
      purchased: purchasedSet.has(1),
      badgeLabel: 'Выгода ×2',
    },
    {
      slotIndex: 2,
      cardId: pool[pickedIndices[2] ?? pickedIndices[0]].id,
      copies: 2,
      currency: 'amethysts',
      price: 45,
      purchased: purchasedSet.has(2),
      badgeLabel: 'Спецлот · ×2',
    },
  ];
}

export function buyDailyShowcaseOffer(slotIndex: number): {
  ok: boolean;
  drop?: ChestCardDrop;
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  const offers = getDailyShowcaseOffers(state);
  const offer = offers.find((o) => o.slotIndex === slotIndex);
  if (!offer || offer.purchased) {
    return { ok: false, state };
  }

  if (offer.currency === 'credits' && state.credits < offer.price) {
    return { ok: false, state };
  }
  if (offer.currency === 'amethysts' && state.amethysts < offer.price) {
    return { ok: false, state };
  }

  const baseState: PlayerEconomyState = {
    ...state,
    credits: offer.currency === 'credits' ? state.credits - offer.price : state.credits,
    amethysts:
      offer.currency === 'amethysts' ? state.amethysts - offer.price : state.amethysts,
    dailyShowcasePurchasedSlotIndices: [
      ...state.dailyShowcasePurchasedSlotIndices,
      slotIndex,
    ],
  };

  const applied = applyCardGrantToState(baseState, offer.cardId, 0, offer.copies);
  saveEconomyState(applied.nextState);
  dispatchRemoteEconomyAction('buy_showcase', { slotIndex });

  return {
    ok: true,
    state: applied.nextState,
    drop: {
      cardId: offer.cardId,
      unlockedNewCard: applied.unlockedNewCard,
      previousLevel: applied.previousLevel,
      newLevel: applied.newLevel,
      copiesAfter: applied.copiesAfter,
      requiredForNext: applied.requiredForNext,
      wasMaxLevel: applied.wasMaxLevel,
      bonusCredits: applied.bonusCredits,
    },
  };
}

export function getMilestonesStatus(
  state: PlayerEconomyState,
  campaignCompletedCount: number
): MilestoneStatus[] {
  const claimedSet = new Set(state.claimedMilestoneIds);
  return MILESTONE_DEFINITIONS.map((def) => {
    const rawProgress =
      def.metric === 'wins'
        ? state.stats.winsCount
        : def.metric === 'upgrades'
        ? state.stats.cardsUpgradedCount
        : def.metric === 'chests'
        ? state.chestsOpened
        : campaignCompletedCount;
    const progress = Math.min(def.target, rawProgress);
    const completed = rawProgress >= def.target;
    return {
      ...def,
      progress,
      completed,
      claimed: claimedSet.has(def.id),
    };
  });
}

export function claimMilestoneReward(
  milestoneId: string,
  campaignCompletedCount: number
): {
  ok: boolean;
  creditsEarned: number;
  amethystsEarned: number;
  state: PlayerEconomyState;
} {
  const state = loadEconomyState();
  const status = getMilestonesStatus(state, campaignCompletedCount).find(
    (m) => m.id === milestoneId
  );
  if (!status || !status.completed || status.claimed) {
    return { ok: false, creditsEarned: 0, amethystsEarned: 0, state };
  }

  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits + status.rewardCredits,
    amethysts: state.amethysts + status.rewardAmethysts,
    claimedMilestoneIds: [...state.claimedMilestoneIds, milestoneId],
  };
  saveEconomyState(nextState);
  dispatchRemoteEconomyAction('claim_milestone', { milestoneId });

  return {
    ok: true,
    creditsEarned: status.rewardCredits,
    amethystsEarned: status.rewardAmethysts,
    state: nextState,
  };
}

export interface RecordBattleResultParams {
  outcome: 'win' | 'loss' | 'draw' | 'surrender';
  mode: GameMode;
  playerSide: CardSide;
  isCampaign: boolean;
  isTraining: boolean;
  campaignStageId?: number;
  isFirstCampaignClear?: boolean;
  playedCardTypes?: {
    creature: number;
    magic: number;
    virus: number;
  };
}

/**
 * Unified post-battle economy, Battle Chest, and Daily Quest processor.
 */
export function recordBattleResult(
  params: RecordBattleResultParams
): BattleEconomyRewardSummary {
  const state = loadEconomyState();
  const {
    outcome,
    mode,
    playerSide,
    isCampaign,
    isTraining,
    campaignStageId = 1,
    isFirstCampaignClear = false,
    playedCardTypes = { creature: 0, magic: 0, virus: 0 },
  } = params;

  const isBotOrCampaign = isCampaign || mode === 'bot';
  const battleChestWinsBefore = state.battleChestWins;

  let creditsEarned = 30;
  let amethystsEarned = 0;
  let xpEarned = 10;

  if (outcome === 'surrender') {
    creditsEarned = 30;
    xpEarned = 10;
  } else if (isTraining) {
    creditsEarned = outcome === 'win' ? 80 : 40;
    xpEarned = outcome === 'win' ? 25 : 15;
  } else if (outcome === 'win') {
    if (isCampaign) {
      if (isFirstCampaignClear) {
        creditsEarned = 340 + Math.min(300, campaignStageId * 15);
        amethystsEarned = campaignStageId % 5 === 0 ? 30 : 15;
        xpEarned = 95;
      } else {
        creditsEarned = 220;
        xpEarned = 70;
      }
    } else if (mode === 'bot') {
      creditsEarned = 260;
      xpEarned = 70;
    } else {
      creditsEarned = 120;
      xpEarned = 35;
    }
  } else if (outcome === 'draw') {
    creditsEarned = 140;
    xpEarned = 40;
  } else {
    creditsEarned = 100;
    xpEarned = 25;
  }

  let battleChestWinsAfter = battleChestWinsBefore;
  let winsIncrement = 0;
  let battlesIncrement = 0;
  const updatedQuestTitles: string[] = [];

  if (!isTraining && outcome !== 'surrender' && isBotOrCampaign) {
    battlesIncrement = 1;
    if (outcome === 'win') {
      winsIncrement = 1;
      battleChestWinsAfter = Math.min(
        BATTLE_CHEST_WINS_REQUIRED,
        battleChestWinsBefore + 1
      );
    }
  }

  const nextQuests = state.dailyQuests.map((q) => {
    if (q.claimed || q.progress >= q.target) return q;
    if (isTraining || outcome === 'surrender' || !isBotOrCampaign) return q;

    let delta = 0;
    if (q.kind === 'win_any' && outcome === 'win') {
      delta = 1;
    } else if (q.kind === 'win_campaign' && outcome === 'win' && isCampaign) {
      delta = 1;
    } else if (
      q.kind === 'win_side' &&
      outcome === 'win' &&
      q.filterSide === playerSide
    ) {
      delta = 1;
    } else if (q.kind === 'battles_played') {
      delta = 1;
    } else if (q.kind === 'play_type' && q.filterCardType) {
      delta = playedCardTypes[q.filterCardType] ?? 0;
    }

    if (delta <= 0) return q;
    const nextProgress = Math.min(q.target, q.progress + delta);
    if (nextProgress > q.progress) {
      updatedQuestTitles.push(`${q.title} (${nextProgress}/${q.target})`);
    }
    return {
      ...q,
      progress: nextProgress,
    };
  });

  const nextState: PlayerEconomyState = {
    ...state,
    credits: state.credits + creditsEarned,
    amethysts: state.amethysts + amethystsEarned,
    battleChestWins: battleChestWinsAfter,
    dailyQuests: nextQuests,
    stats: {
      ...state.stats,
      winsCount: state.stats.winsCount + winsIncrement,
      battlesPlayedCount: state.stats.battlesPlayedCount + battlesIncrement,
    },
  };

  saveEconomyState(nextState);
  dispatchRemoteEconomyAction('record_battle', {
    outcome,
    mode,
    playerSide,
    isCampaign,
    isTraining,
    campaignStageId,
    isFirstCampaignClear,
    playedCardTypes,
  });

  return {
    outcome,
    creditsEarned,
    amethystsEarned,
    xpEarned,
    isFirstCampaignClear,
    battleChestWinsBefore,
    battleChestWinsAfter,
    battleChestJustFilled:
      battleChestWinsBefore < BATTLE_CHEST_WINS_REQUIRED &&
      battleChestWinsAfter >= BATTLE_CHEST_WINS_REQUIRED,
    updatedQuestTitles,
  };
}

export function getClaimableRewardsCount(
  state: PlayerEconomyState,
  campaignCompletedCount: number
): number {
  const streakReady = canClaimLoginStreak(state) ? 1 : 0;
  const questsReady = state.dailyQuests.filter(
    (q) => q.progress >= q.target && !q.claimed
  ).length;
  const milestonesReady = getMilestonesStatus(state, campaignCompletedCount).filter(
    (m) => m.completed && !m.claimed
  ).length;
  return streakReady + questsReady + milestonesReady;
}

export function awardBattleCredits(amount: number): PlayerEconomyState {
  if (amount <= 0) return loadEconomyState();
  const state = loadEconomyState();
  return saveEconomyState({
    ...state,
    credits: state.credits + Math.floor(amount),
  });
}

export function formatChestCountdown(remainingMs: number): string {
  if (remainingMs <= 0) return 'Готов';
  const totalSec = Math.ceil(remainingMs / 1000);
  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  if (hours > 0) {
    return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  }
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function formatTimeUntilDailyReset(nowMs: number = Date.now()): string {
  const now = new Date(nowMs);
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0
  );
  return formatChestCountdown(Math.max(0, tomorrow.getTime() - nowMs));
}

export function useEconomy(): PlayerEconomyState {
  const [economy, setEconomy] = useState<PlayerEconomyState>(() => loadEconomyState());

  useEffect(() => {
    const sync = () => setEconomy(loadEconomyState());
    window.addEventListener(ECONOMY_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(ECONOMY_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  return economy;
}

export { ALT_ART_CATALOG, CHEST_CARD_IDS };

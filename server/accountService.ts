import crypto from 'node:crypto';
import { getDb } from './db';
import { hashPassword, verifyPassword, normalizeNickname } from './auth';
import type { CardDefinition, CardSide, GameMode } from '../src/types/game';
import { ALL_CARDS, getCardById, getCardUpgradeSourceId, getCardsBySide, withCardInitiativeTier } from '../src/data/cards';
import {
  AMETHYST_PACKS,
  ARENA_SKINS,
  CARD_BACK_SKINS,
  CARD_LEVEL_REQUIRED_COPIES,
  CARD_LEVEL_UPGRADE_CREDITS,
  CHEST_SKIP_AMETHYST_COST,
  FACTION_CHEST_AMETHYST_COST,
  PETS_CATALOG,
  cardLevelToStyleTier,
  getCardSkinById,
  getCardSkins,
  type CardLevel,
} from '../src/data/cosmetics';
import {
  CUSTOM_DECK_SIZE,
  DEFAULT_CYBER_ALIENS_DECK_15,
  DEFAULT_DARK_SIDE_DECK_15,
  DEFAULT_RESISTANCE_DECK_15,
  normalizeDeckIds,
  type CustomDecksMap,
} from '../src/data/decks';
import {
  createEmptyCampaignProgress,
  getCampaignStage,
  type CampaignProgress,
} from '../src/data/campaign';
import type { CampaignChapterId } from '../src/types/game';
import {
  BATTLE_CHEST_WINS_REQUIRED,
  LOGIN_STREAK_REWARDS,
  MILESTONE_DEFINITIONS,
  PROMO_99999_CODE,
  PROMO_99999_CREDITS,
  SUPPLY_CHEST_COOLDOWN_MS,
  applyCardGrantToState,
  canClaimLoginStreak,
  createDefaultEconomyState,
  ensureDailyFreshness,
  getCampaignUnlockCardForStage,
  getCardStyleState,
  getCardUpgradeCheck,
  getDailyShowcaseOffers,
  getLocalDateKey,
  getMilestonesStatus,
  getNextLoginStreakDay,
  getUnlockedCardIdsForSide,
  isCardUnlocked,
  normalizeEconomyState,
  pickRandomChestCard,
  type BattleEconomyRewardSummary,
  type CampaignCardGrantResult,
  type ChestCardDrop,
  type LevelUpRewardSummary,
  type PlayerEconomyState,
} from '../src/utils/economy';
import {
  getXpRequiredForNextLevel,
  type ProfileAvatarId,
  type ProfileFrameId,
  type UserProfile,
} from '../src/utils/profile';

export interface AccountBundle {
  username: string;
  isGuest: boolean;
  email?: string | null;
  profile: UserProfile;
  economy: PlayerEconomyState;
  customDecks: CustomDecksMap;
  campaignProgress: CampaignProgress;
}

interface UserRow {
  id: string;
  username: string;
  password_hash: string;
  nickname: string;
  level: number;
  xp: number;
  avatar_id: string;
  frame_id: string;
  google_sub: string | null;
  email: string | null;
  is_guest: number;
  created_at: number;
  updated_at: number;
}

function rowToProfile(row: UserRow): UserProfile {
  const avatarId: ProfileAvatarId =
    row.avatar_id === 'cyber_commander' || row.avatar_id === 'conjurer'
      ? row.avatar_id
      : 'balaclava_soldier';
  const frameId: ProfileFrameId =
    row.frame_id === 'cyber' ||
    row.frame_id === 'bronze' ||
    row.frame_id === 'crimson' ||
    row.frame_id === 'radar_pulse' ||
    row.frame_id === 'prism_gold'
      ? row.frame_id
      : 'steel';

  return {
    uuid: row.id,
    nickname: row.nickname,
    level: Math.max(1, row.level),
    xp: Math.max(0, row.xp),
    avatarId,
    frameId,
    createdAt: row.created_at,
  };
}

function normalizeCampaignProgress(raw: unknown): CampaignProgress {
  const empty = createEmptyCampaignProgress();
  if (!raw || typeof raw !== 'object') return empty;
  const parsed = raw as Partial<CampaignProgress>;
  const filterNums = (arr: unknown): number[] =>
    Array.isArray(arr)
      ? Array.from(new Set(arr.filter((n): n is number => typeof n === 'number' && Number.isInteger(n)))).sort(
          (a, b) => a - b
        )
      : [];

  return {
    completedStages: {
      resistance: filterNums(parsed.completedStages?.resistance),
      dark_side: filterNums(parsed.completedStages?.dark_side),
    },
    completedWorldStages: {
      resistance: filterNums(parsed.completedWorldStages?.resistance),
      dark_side: filterNums(parsed.completedWorldStages?.dark_side),
    },
    hasSeenResistancePrologue: Boolean(parsed.hasSeenResistancePrologue),
    hasSeenWorldPrologue: Boolean(parsed.hasSeenWorldPrologue),
    hasSeenDarkPrologue: Boolean(parsed.hasSeenDarkPrologue),
    hasSeenDarkWorldPrologue: Boolean(parsed.hasSeenDarkWorldPrologue),
  };
}

function buildAllowedMap(economy: PlayerEconomyState): Record<CardSide, string[]> {
  return {
    resistance: getUnlockedCardIdsForSide(economy, 'resistance'),
    dark_side: getUnlockedCardIdsForSide(economy, 'dark_side'),
    cyber_aliens: getUnlockedCardIdsForSide(economy, 'cyber_aliens'),
  };
}

function defaultDecksForEconomy(economy: PlayerEconomyState): CustomDecksMap {
  const allowed = buildAllowedMap(economy);
  return {
    resistance: normalizeDeckIds('resistance', DEFAULT_RESISTANCE_DECK_15, true, allowed.resistance),
    dark_side: normalizeDeckIds('dark_side', DEFAULT_DARK_SIDE_DECK_15, true, allowed.dark_side),
    cyber_aliens: normalizeDeckIds('cyber_aliens', DEFAULT_CYBER_ALIENS_DECK_15, true, allowed.cyber_aliens),
  };
}

function insertStarterAccountRecords(params: {
  username: string;
  passwordHash: string;
  nickname: string;
  googleSub?: string | null;
  email?: string | null;
  isGuest: boolean;
}): AccountBundle | null {
  const db = getDb();
  const userId = crypto.randomUUID();
  const now = Date.now();
  const economy = createDefaultEconomyState();
  const decks = defaultDecksForEconomy(economy);
  const campaign = createEmptyCampaignProgress();

  const tx = db.transaction(() => {
    db.prepare(
      `INSERT INTO users (
         id, username, password_hash, nickname, level, xp, avatar_id, frame_id,
         google_sub, email, is_guest, created_at, updated_at
       )
       VALUES (?, ?, ?, ?, 1, 0, 'balaclava_soldier', 'steel', ?, ?, ?, ?, ?)`
    ).run(
      userId,
      params.username,
      params.passwordHash,
      params.nickname,
      params.googleSub ?? null,
      params.email ?? null,
      params.isGuest ? 1 : 0,
      now,
      now
    );

    db.prepare(
      `INSERT INTO user_economy (user_id, credits, amethysts, state_json, updated_at)
       VALUES (?, ?, ?, ?, ?)`
    ).run(userId, economy.credits, economy.amethysts, JSON.stringify(economy), now);

    const insertDeck = db.prepare(
      `INSERT INTO user_decks (user_id, side, card_ids_json, updated_at) VALUES (?, ?, ?, ?)`
    );
    insertDeck.run(userId, 'resistance', JSON.stringify(decks.resistance), now);
    insertDeck.run(userId, 'dark_side', JSON.stringify(decks.dark_side), now);
    insertDeck.run(userId, 'cyber_aliens', JSON.stringify(decks.cyber_aliens), now);

    db.prepare(
      `INSERT INTO user_campaign (user_id, progress_json, updated_at) VALUES (?, ?, ?)`
    ).run(userId, JSON.stringify(campaign), now);
  });

  tx();
  return getAccountBundle(userId);
}

export function registerAccount(
  username: string,
  password: string,
  nickname?: string
): { ok: true; bundle: AccountBundle } | { ok: false; error: string } {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM users WHERE username = ?').get(username) as { id: string } | undefined;
  if (existing) {
    return { ok: false, error: 'Этот логин уже занят' };
  }

  const safeNickname = normalizeNickname(nickname, username.slice(0, 18));
  const passwordHash = hashPassword(password);
  const bundle = insertStarterAccountRecords({
    username,
    passwordHash,
    nickname: safeNickname,
    isGuest: false,
  });
  if (!bundle) {
    return { ok: false, error: 'Не удалось создать профиль' };
  }
  return { ok: true, bundle };
}

export function createGuestAccount(): AccountBundle {
  const shortCode = crypto.randomBytes(2).toString('hex').toUpperCase();
  const username = `guest_${crypto.randomBytes(8).toString('hex')}`;
  const nickname = `Командир-${shortCode}`;
  // Unloginable marker hash so password login never works on auto-guest accounts
  const unloginableHash = `!guest:${crypto.randomBytes(32).toString('hex')}`;
  const bundle = insertStarterAccountRecords({
    username,
    passwordHash: unloginableHash,
    nickname,
    isGuest: true,
  });
  if (!bundle) {
    throw new Error('Failed to create guest account');
  }
  return bundle;
}

export function findOrLinkGoogleAccount(params: {
  googleSub: string;
  email?: string | null;
  name?: string | null;
  currentUserId?: string | null;
}): AccountBundle {
  const db = getDb();
  const now = Date.now();
  const normalizedEmail = typeof params.email === 'string' && params.email.trim() ? params.email.trim() : null;

  const existingGoogleUser = db
    .prepare('SELECT * FROM users WHERE google_sub = ?')
    .get(params.googleSub) as UserRow | undefined;

  if (existingGoogleUser) {
    if (normalizedEmail && existingGoogleUser.email !== normalizedEmail) {
      db.prepare('UPDATE users SET email = ?, is_guest = 0, updated_at = ? WHERE id = ?').run(
        normalizedEmail,
        now,
        existingGoogleUser.id
      );
    }
    const existingBundle = getAccountBundle(existingGoogleUser.id);
    if (existingBundle) return existingBundle;
  }

  // If caller already plays as an anonymous guest, upgrade their guest account in place to preserve progress!
  if (params.currentUserId) {
    const currentRow = db
      .prepare('SELECT * FROM users WHERE id = ?')
      .get(params.currentUserId) as UserRow | undefined;
    if (currentRow && currentRow.is_guest === 1 && !currentRow.google_sub) {
      const hasDefaultGuestNick = currentRow.nickname.startsWith('Командир-');
      const nextNick =
        hasDefaultGuestNick && params.name
          ? normalizeNickname(params.name, currentRow.nickname)
          : currentRow.nickname;

      db.prepare(
        `UPDATE users
         SET google_sub = ?, email = ?, is_guest = 0, nickname = ?, updated_at = ?
         WHERE id = ?`
      ).run(params.googleSub, normalizedEmail, nextNick, now, currentRow.id);

      const upgradedBundle = getAccountBundle(currentRow.id);
      if (upgradedBundle) return upgradedBundle;
    }
  }

  const username = `google_${crypto.randomBytes(8).toString('hex')}`;
  const fallbackNick = `Командир-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
  const nickname = normalizeNickname(params.name, fallbackNick);
  const unloginableHash = `!google:${crypto.randomBytes(32).toString('hex')}`;
  const created = insertStarterAccountRecords({
    username,
    passwordHash: unloginableHash,
    nickname,
    googleSub: params.googleSub,
    email: normalizedEmail,
    isGuest: false,
  });
  if (!created) {
    throw new Error('Failed to create Google account');
  }
  return created;
}

export function loginAccount(
  username: string,
  password: string
): { ok: true; bundle: AccountBundle } | { ok: false; error: string } {
  const db = getDb();
  const row = db.prepare('SELECT * FROM users WHERE username = ?').get(username) as UserRow | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    return { ok: false, error: 'Неверный логин или пароль' };
  }
  const bundle = getAccountBundle(row.id);
  if (!bundle) {
    return { ok: false, error: 'Профиль не найден' };
  }
  return { ok: true, bundle };
}

export function getAccountBundle(userId: string): AccountBundle | null {
  const db = getDb();
  const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow | undefined;
  if (!userRow) return null;

  const econRow = db
    .prepare('SELECT state_json FROM user_economy WHERE user_id = ?')
    .get(userId) as { state_json: string } | undefined;
  let economy: PlayerEconomyState;
  if (econRow) {
    try {
      const parsed = JSON.parse(econRow.state_json) as Partial<PlayerEconomyState>;
      const normalized = normalizeEconomyState(parsed);
      const fresh = ensureDailyFreshness(normalized);
      economy = fresh.state;
      if (fresh.changed) {
        saveEconomyRow(userId, economy);
      }
    } catch {
      economy = createDefaultEconomyState();
      saveEconomyRow(userId, economy);
    }
  } else {
    economy = createDefaultEconomyState();
    saveEconomyRow(userId, economy);
  }

  const deckRows = db
    .prepare('SELECT side, card_ids_json FROM user_decks WHERE user_id = ?')
    .all(userId) as Array<{ side: string; card_ids_json: string }>;
  const allowed = buildAllowedMap(economy);
  const rawDeckMap: Partial<CustomDecksMap> = {};
  for (const r of deckRows) {
    if (r.side === 'resistance' || r.side === 'dark_side' || r.side === 'cyber_aliens') {
      try {
        rawDeckMap[r.side] = JSON.parse(r.card_ids_json);
      } catch {
        // fallback below
      }
    }
  }
  const customDecks: CustomDecksMap = {
    resistance: normalizeDeckIds(
      'resistance',
      rawDeckMap.resistance ?? DEFAULT_RESISTANCE_DECK_15,
      true,
      allowed.resistance
    ),
    dark_side: normalizeDeckIds(
      'dark_side',
      rawDeckMap.dark_side ?? DEFAULT_DARK_SIDE_DECK_15,
      true,
      allowed.dark_side
    ),
    cyber_aliens: normalizeDeckIds(
      'cyber_aliens',
      rawDeckMap.cyber_aliens ?? DEFAULT_CYBER_ALIENS_DECK_15,
      true,
      allowed.cyber_aliens
    ),
  };

  const campRow = db
    .prepare('SELECT progress_json FROM user_campaign WHERE user_id = ?')
    .get(userId) as { progress_json: string } | undefined;
  let campaignProgress = createEmptyCampaignProgress();
  if (campRow) {
    try {
      campaignProgress = normalizeCampaignProgress(JSON.parse(campRow.progress_json));
    } catch {
      campaignProgress = createEmptyCampaignProgress();
    }
  }

  return {
    username: userRow.username,
    isGuest: Boolean(userRow.is_guest),
    email: userRow.email ?? null,
    profile: rowToProfile(userRow),
    economy,
    customDecks,
    campaignProgress,
  };
}

function saveEconomyRow(userId: string, economy: PlayerEconomyState): void {
  const db = getDb();
  const now = Date.now();
  db.prepare(
    `INSERT INTO user_economy (user_id, credits, amethysts, state_json, updated_at)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       credits = excluded.credits,
       amethysts = excluded.amethysts,
       state_json = excluded.state_json,
       updated_at = excluded.updated_at`
  ).run(userId, economy.credits, economy.amethysts, JSON.stringify(economy), now);
}

function saveUserProfileRow(userId: string, profile: UserProfile): void {
  const db = getDb();
  db.prepare(
    `UPDATE users
     SET nickname = ?, level = ?, xp = ?, avatar_id = ?, frame_id = ?, updated_at = ?
     WHERE id = ?`
  ).run(profile.nickname, profile.level, profile.xp, profile.avatarId, profile.frameId, Date.now(), userId);
}

function getCampaignCompletedCount(progress: CampaignProgress): number {
  return (
    (progress.completedStages.resistance?.length ?? 0) +
    (progress.completedStages.dark_side?.length ?? 0) +
    (progress.completedWorldStages.resistance?.length ?? 0) +
    (progress.completedWorldStages.dark_side?.length ?? 0)
  );
}

function awardXpAndLevelRewards(
  profile: UserProfile,
  economy: PlayerEconomyState,
  gainedXp: number
): {
  profile: UserProfile;
  economy: PlayerEconomyState;
  levelUpReward: LevelUpRewardSummary | null;
} {
  if (gainedXp <= 0) {
    return { profile, economy, levelUpReward: null };
  }
  const previousLevel = profile.level;
  let nextLevel = profile.level;
  let nextXp = profile.xp + Math.floor(gainedXp);
  const gainedLevels: number[] = [];

  while (nextXp >= getXpRequiredForNextLevel(nextLevel)) {
    nextXp -= getXpRequiredForNextLevel(nextLevel);
    nextLevel += 1;
    gainedLevels.push(nextLevel);
  }

  const nextProfile: UserProfile = {
    ...profile,
    level: nextLevel,
    xp: nextXp,
  };

  if (gainedLevels.length === 0) {
    return { profile: nextProfile, economy, levelUpReward: null };
  }

  let workingEconomy = { ...economy };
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
    workingEconomy = {
      ...workingEconomy,
      credits: workingEconomy.credits + levelCredits,
      amethysts: workingEconomy.amethysts + levelAmethysts,
    };

    for (let i = 0; i < cardsCount; i++) {
      const picked = pickRandomChestCard(workingEconomy, undefined, pickedIds);
      pickedIds.add(picked.id);
      const applied = applyCardGrantToState(workingEconomy, picked.id, 0);
      workingEconomy = applied.nextState;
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

  return {
    profile: nextProfile,
    economy: workingEconomy,
    levelUpReward: {
      previousLevel,
      newLevel: gainedLevels[gainedLevels.length - 1],
      gainedLevels,
      totalCredits,
      totalAmethysts,
      cards: drops,
    },
  };
}

export function updateProfileOnServer(
  userId: string,
  updates: { nickname?: unknown; avatarId?: unknown; frameId?: unknown }
): AccountBundle | null {
  const db = getDb();
  const tx = db.transaction(() => {
    const bundle = getAccountBundle(userId);
    if (!bundle) return null;

    const nickname =
      updates.nickname !== undefined
        ? normalizeNickname(updates.nickname, bundle.profile.nickname)
        : bundle.profile.nickname;

    const avatarId: ProfileAvatarId =
      updates.avatarId === 'balaclava_soldier' ||
      updates.avatarId === 'cyber_commander' ||
      updates.avatarId === 'conjurer'
        ? updates.avatarId
        : bundle.profile.avatarId;

    let frameId = bundle.profile.frameId;
    if (
      typeof updates.frameId === 'string' &&
      bundle.economy.unlockedFrames.includes(updates.frameId as ProfileFrameId)
    ) {
      frameId = updates.frameId as ProfileFrameId;
    }

    const updatedProfile: UserProfile = {
      ...bundle.profile,
      nickname,
      avatarId,
      frameId,
    };
    saveUserProfileRow(userId, updatedProfile);
    return getAccountBundle(userId);
  });

  return tx();
}

export function saveUserDecksOnServer(userId: string, candidateDecks: Partial<CustomDecksMap>): AccountBundle | null {
  const db = getDb();
  const tx = db.transaction(() => {
    const bundle = getAccountBundle(userId);
    if (!bundle) return null;
    const allowed = buildAllowedMap(bundle.economy);
    const now = Date.now();
    const sides: CardSide[] = ['resistance', 'dark_side', 'cyber_aliens'];
    const upsert = db.prepare(
      `INSERT INTO user_decks (user_id, side, card_ids_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, side) DO UPDATE SET
         card_ids_json = excluded.card_ids_json,
         updated_at = excluded.updated_at`
    );

    for (const side of sides) {
      if (candidateDecks[side]) {
        const normalized = normalizeDeckIds(side, candidateDecks[side], true, allowed[side]);
        upsert.run(userId, side, JSON.stringify(normalized), now);
      }
    }
    return getAccountBundle(userId);
  });

  return tx();
}

export function saveCampaignProgressOnServer(userId: string, progress: CampaignProgress): AccountBundle | null {
  const db = getDb();
  const normalized = normalizeCampaignProgress(progress);
  db.prepare(
    `INSERT INTO user_campaign (user_id, progress_json, updated_at)
     VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET
       progress_json = excluded.progress_json,
       updated_at = excluded.updated_at`
  ).run(userId, JSON.stringify(normalized), Date.now());
  return getAccountBundle(userId);
}

export function executeEconomyActionOnServer(
  userId: string,
  action: string,
  payload: Record<string, unknown> = {}
): {
  ok: boolean;
  reason?: string;
  message?: string;
  result?: unknown;
  bundle: AccountBundle | null;
} {
  const db = getDb();

  const tx = db.transaction(() => {
    const bundle = getAccountBundle(userId);
    if (!bundle) return { ok: false, reason: 'not_found', bundle: null };

    let state = { ...bundle.economy };
    let profile = { ...bundle.profile };
    let result: unknown = undefined;

    switch (action) {
      case 'upgrade_card': {
        const cardId = typeof payload.cardId === 'string' ? payload.cardId : '';
        const sourceId = getCardUpgradeSourceId(cardId);
        const check = getCardUpgradeCheck(state, sourceId);
        if (!check.unlocked) return { ok: false, reason: 'locked', bundle };
        if (check.isMaxLevel || check.requiredCopies === null || check.requiredCredits === null) {
          return { ok: false, reason: 'max_level', bundle };
        }
        if (!check.hasEnoughCopies) return { ok: false, reason: 'no_copies', bundle };
        if (!check.hasEnoughCredits) return { ok: false, reason: 'no_credits', bundle };

        const current = getCardStyleState(state, sourceId);
        const nextLevel = (current.level + 1) as CardLevel;
        const nextTier = cardLevelToStyleTier(nextLevel);
        const remainingCopies = nextLevel >= 4 ? 0 : current.copies - check.requiredCopies;

        state = {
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
        break;
      }

      case 'open_chest': {
        const useAmethystSkip = Boolean(payload.useAmethystSkip);
        const now = Date.now();
        const isOnCooldown = now < state.chestNextAvailableAt;
        if (isOnCooldown && !useAmethystSkip) return { ok: false, reason: 'cooldown', bundle };
        if (isOnCooldown && state.amethysts < CHEST_SKIP_AMETHYST_COST) {
          return { ok: false, reason: 'no_amethysts', bundle };
        }
        const paidAmethysts = isOnCooldown ? CHEST_SKIP_AMETHYST_COST : 0;
        const pickedCard = pickRandomChestCard(state);
        const baseState: PlayerEconomyState = {
          ...state,
          amethysts: state.amethysts - paidAmethysts,
        };
        const applied = applyCardGrantToState(baseState, pickedCard.id, 300);
        state = {
          ...applied.nextState,
          chestNextAvailableAt: isOnCooldown
            ? state.chestNextAvailableAt
            : now + SUPPLY_CHEST_COOLDOWN_MS,
          chestsOpened: state.chestsOpened + 1,
        };
        result = {
          cardId: pickedCard.id,
          unlockedNewCard: applied.unlockedNewCard,
          previousLevel: applied.previousLevel,
          newLevel: applied.newLevel,
          copiesAfter: applied.copiesAfter,
          requiredForNext: applied.requiredForNext,
          wasMaxLevel: applied.wasMaxLevel,
          bonusCredits: applied.bonusCredits,
          totalCreditsAfter: state.credits,
          paidAmethysts,
        };
        break;
      }

      case 'open_faction_chest': {
        const side = payload.side;
        if (side !== 'resistance' && side !== 'dark_side' && side !== 'cyber_aliens') {
          return { ok: false, reason: 'invalid_side', bundle };
        }
        if (state.amethysts < FACTION_CHEST_AMETHYST_COST) {
          return { ok: false, reason: 'no_amethysts', bundle };
        }
        const pickedCard = pickRandomChestCard(state, side);
        const baseState: PlayerEconomyState = {
          ...state,
          amethysts: state.amethysts - FACTION_CHEST_AMETHYST_COST,
        };
        const applied = applyCardGrantToState(baseState, pickedCard.id, 250);
        state = {
          ...applied.nextState,
          chestsOpened: state.chestsOpened + 1,
        };
        result = {
          cardId: pickedCard.id,
          unlockedNewCard: applied.unlockedNewCard,
          previousLevel: applied.previousLevel,
          newLevel: applied.newLevel,
          copiesAfter: applied.copiesAfter,
          requiredForNext: applied.requiredForNext,
          wasMaxLevel: applied.wasMaxLevel,
          bonusCredits: applied.bonusCredits,
          totalCreditsAfter: state.credits,
          paidAmethysts: FACTION_CHEST_AMETHYST_COST,
        };
        break;
      }

      case 'open_battle_chest': {
        if (state.battleChestWins < BATTLE_CHEST_WINS_REQUIRED) {
          return { ok: false, reason: 'not_ready', bundle };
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
        state = workingState;
        result = { cards: drops, totalCredits, totalCreditsAfter: state.credits };
        break;
      }

      case 'claim_streak': {
        if (!canClaimLoginStreak(state)) {
          return { ok: false, reason: 'already_claimed', bundle };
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
        state = workingState;
        result = {
          day: nextDay,
          creditsEarned: totalCredits,
          amethystsEarned: rewardDef.amethysts,
          cards: drops,
        };
        break;
      }

      case 'claim_quest': {
        const questId = typeof payload.questId === 'string' ? payload.questId : '';
        const quest = state.dailyQuests.find((q) => q.id === questId);
        if (!quest || quest.claimed || quest.progress < quest.target) {
          return { ok: false, reason: 'not_claimable', bundle };
        }
        state = {
          ...state,
          credits: state.credits + quest.rewardCredits,
          amethysts: state.amethysts + quest.rewardAmethysts,
          dailyQuests: state.dailyQuests.map((q) =>
            q.id === questId ? { ...q, claimed: true } : q
          ),
        };
        result = {
          creditsEarned: quest.rewardCredits,
          amethystsEarned: quest.rewardAmethysts,
        };
        break;
      }

      case 'claim_milestone': {
        const milestoneId = typeof payload.milestoneId === 'string' ? payload.milestoneId : '';
        const campaignCount = getCampaignCompletedCount(bundle.campaignProgress);
        const status = getMilestonesStatus(state, campaignCount).find((m) => m.id === milestoneId);
        if (!status || !status.completed || status.claimed) {
          return { ok: false, reason: 'not_claimable', bundle };
        }
        state = {
          ...state,
          credits: state.credits + status.rewardCredits,
          amethysts: state.amethysts + status.rewardAmethysts,
          claimedMilestoneIds: [...state.claimedMilestoneIds, milestoneId],
        };
        result = {
          creditsEarned: status.rewardCredits,
          amethystsEarned: status.rewardAmethysts,
        };
        break;
      }

      case 'buy_showcase': {
        const slotIndex = typeof payload.slotIndex === 'number' ? payload.slotIndex : -1;
        const offers = getDailyShowcaseOffers(state);
        const offer = offers.find((o) => o.slotIndex === slotIndex);
        if (!offer || offer.purchased) return { ok: false, reason: 'unavailable', bundle };
        if (offer.currency === 'credits' && state.credits < offer.price) {
          return { ok: false, reason: 'no_credits', bundle };
        }
        if (offer.currency === 'amethysts' && state.amethysts < offer.price) {
          return { ok: false, reason: 'no_amethysts', bundle };
        }
        const baseState: PlayerEconomyState = {
          ...state,
          credits: offer.currency === 'credits' ? state.credits - offer.price : state.credits,
          amethysts: offer.currency === 'amethysts' ? state.amethysts - offer.price : state.amethysts,
          dailyShowcasePurchasedSlotIndices: [...state.dailyShowcasePurchasedSlotIndices, slotIndex],
        };
        const applied = applyCardGrantToState(baseState, offer.cardId, 0, offer.copies);
        state = applied.nextState;
        result = {
          cardId: offer.cardId,
          unlockedNewCard: applied.unlockedNewCard,
          previousLevel: applied.previousLevel,
          newLevel: applied.newLevel,
          copiesAfter: applied.copiesAfter,
          requiredForNext: applied.requiredForNext,
          wasMaxLevel: applied.wasMaxLevel,
          bonusCredits: applied.bonusCredits,
        };
        break;
      }

      case 'buy_card_skin': {
        const cardId = typeof payload.cardId === 'string' ? payload.cardId : '';
        const skinId = typeof payload.skinId === 'string' ? payload.skinId : '';
        const card = getCardById(cardId);
        const skins = getCardSkins(cardId, card?.side);
        const skin = skins.find((s) => s.id === skinId);
        if (!skin) return { ok: false, reason: 'not_found', bundle };

        const current = getCardStyleState(state, cardId);
        if (skin.amethystPrice === 0 || current.unlockedSkinIds.includes(skinId)) {
          const resolvedSkin = getCardSkinById(cardId, skinId, card?.side);
          state = {
            ...state,
            cardStyles: {
              ...state.cardStyles,
              [cardId]: {
                ...current,
                equippedSkinId: resolvedSkin.id,
                useAltArt: Boolean(resolvedSkin.usesBlankAltFrame),
              },
            },
          };
        } else {
          if (state.amethysts < skin.amethystPrice) {
            return { ok: false, reason: 'no_amethysts', bundle };
          }
          const nextUnlocked = Array.from(new Set([...current.unlockedSkinIds, skinId]));
          state = {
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
        }
        break;
      }

      case 'equip_card_skin': {
        const cardId = typeof payload.cardId === 'string' ? payload.cardId : '';
        const skinId = typeof payload.skinId === 'string' ? payload.skinId : '';
        const card = getCardById(cardId);
        const current = getCardStyleState(state, cardId);
        if (skinId !== 'base' && !current.unlockedSkinIds.includes(skinId)) {
          return { ok: false, reason: 'locked', bundle };
        }
        const skin = getCardSkinById(cardId, skinId, card?.side);
        state = {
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
        break;
      }

      case 'buy_or_equip_card_back': {
        const side = payload.side;
        const skinId = typeof payload.skinId === 'string' ? payload.skinId : '';
        if (side !== 'resistance' && side !== 'dark_side' && side !== 'cyber_aliens') {
          return { ok: false, reason: 'invalid_side', bundle };
        }
        const skin = CARD_BACK_SKINS.find((s) => s.id === skinId && s.side === side);
        if (!skin) return { ok: false, reason: 'not_found', bundle };
        const isUnlocked = state.unlockedCardBacks.includes(skinId);
        if (!isUnlocked && state.credits < skin.price) {
          return { ok: false, reason: 'no_credits', bundle };
        }
        state = {
          ...state,
          credits: isUnlocked ? state.credits : state.credits - skin.price,
          unlockedCardBacks: isUnlocked ? state.unlockedCardBacks : [...state.unlockedCardBacks, skinId],
          equippedCardBacksBySide: {
            ...state.equippedCardBacksBySide,
            [side]: skinId,
          },
        };
        break;
      }

      case 'buy_or_equip_arena': {
        const arenaId = typeof payload.arenaId === 'string' ? payload.arenaId : '';
        const arena = ARENA_SKINS.find((a) => a.id === arenaId);
        if (!arena) return { ok: false, reason: 'not_found', bundle };
        const isUnlocked = state.unlockedArenas.includes(arenaId);
        if (!isUnlocked && state.credits < arena.price) {
          return { ok: false, reason: 'no_credits', bundle };
        }
        state = {
          ...state,
          credits: isUnlocked ? state.credits : state.credits - arena.price,
          unlockedArenas: isUnlocked ? state.unlockedArenas : [...state.unlockedArenas, arenaId],
          equippedArenaId: arenaId,
        };
        break;
      }

      case 'buy_or_equip_pet': {
        const petId = typeof payload.petId === 'string' ? payload.petId : '';
        const pet = PETS_CATALOG.find((p) => p.id === petId);
        if (!pet) return { ok: false, reason: 'not_found', bundle };
        const isUnlocked = state.unlockedPets.includes(petId);
        if (!isUnlocked && state.credits < pet.price) {
          return { ok: false, reason: 'no_credits', bundle };
        }
        state = {
          ...state,
          credits: isUnlocked ? state.credits : state.credits - pet.price,
          unlockedPets: isUnlocked ? state.unlockedPets : [...state.unlockedPets, petId],
          equippedPetId: petId,
        };
        break;
      }

      case 'unequip_pet': {
        state = { ...state, equippedPetId: null };
        break;
      }

      case 'buy_frame': {
        const frameId = payload.frameId as ProfileFrameId;
        const price = typeof payload.price === 'number' && payload.price >= 0 ? Math.floor(payload.price) : 0;
        if (!frameId) return { ok: false, reason: 'invalid', bundle };
        if (state.unlockedFrames.includes(frameId)) break;
        if (state.credits < price) return { ok: false, reason: 'no_credits', bundle };
        state = {
          ...state,
          credits: state.credits - price,
          unlockedFrames: [...state.unlockedFrames, frameId],
        };
        break;
      }

      case 'buy_amethyst_pack': {
        const packId = typeof payload.packId === 'string' ? payload.packId : '';
        const pack = AMETHYST_PACKS.find((p) => p.id === packId);
        if (!pack) return { ok: false, reason: 'not_found', bundle };
        state = { ...state, amethysts: state.amethysts + pack.amethysts };
        result = { addedAmethysts: pack.amethysts };
        break;
      }

      case 'redeem_promo': {
        const code = typeof payload.code === 'string' ? payload.code.trim() : '';
        if (code !== PROMO_99999_CODE) {
          return {
            ok: false,
            reason: 'invalid',
            message: 'Промокод не найден или введён неверно.',
            bundle,
          };
        }
        if (state.redeemedPromos.includes(PROMO_99999_CODE)) {
          return {
            ok: false,
            reason: 'already_redeemed',
            message: 'Этот промокод уже активирован в вашем аккаунте.',
            bundle,
          };
        }
        state = {
          ...state,
          credits: state.credits + PROMO_99999_CREDITS,
          redeemedPromos: [...state.redeemedPromos, PROMO_99999_CODE],
        };
        result = {
          addedCredits: PROMO_99999_CREDITS,
          message: `Активировано: +${PROMO_99999_CREDITS.toLocaleString('ru-RU')} кредитов!`,
        };
        break;
      }

      case 'grant_campaign_card': {
        const cardId = typeof payload.cardId === 'string' ? payload.cardId : '';
        if (!getCardById(cardId)) return { ok: false, reason: 'not_found', bundle };
        const applied = applyCardGrantToState(state, cardId, 0);
        state = applied.nextState;
        const grantResult: CampaignCardGrantResult = {
          cardId,
          unlockedNewCard: applied.unlockedNewCard,
          copiesAfter: applied.copiesAfter,
          requiredForNext: applied.requiredForNext,
          currentLevel: applied.newLevel,
          bonusCredits: applied.bonusCredits,
        };
        result = grantResult;
        break;
      }

      case 'record_battle': {
        const outcome = payload.outcome;
        if (outcome !== 'win' && outcome !== 'loss' && outcome !== 'draw' && outcome !== 'surrender') {
          return { ok: false, reason: 'invalid_outcome', bundle };
        }
        const mode: GameMode = payload.mode === 'pvp_local' ? 'pvp_local' : 'bot';
        const playerSide: CardSide =
          payload.playerSide === 'dark_side' || payload.playerSide === 'cyber_aliens'
            ? payload.playerSide
            : 'resistance';
        const isCampaign = Boolean(payload.isCampaign);
        const isTraining = Boolean(payload.isTraining);
        const campaignStageId =
          typeof payload.campaignStageId === 'number' ? payload.campaignStageId : 1;
        const isFirstCampaignClear = Boolean(payload.isFirstCampaignClear);
        const rawTypes = (payload.playedCardTypes ?? {}) as Record<string, unknown>;
        const playedCardTypes = {
          creature: typeof rawTypes.creature === 'number' ? Math.max(0, Math.floor(rawTypes.creature)) : 0,
          magic: typeof rawTypes.magic === 'number' ? Math.max(0, Math.floor(rawTypes.magic)) : 0,
          virus: typeof rawTypes.virus === 'number' ? Math.max(0, Math.floor(rawTypes.virus)) : 0,
        };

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
          if (q.kind === 'win_any' && outcome === 'win') delta = 1;
          else if (q.kind === 'win_campaign' && outcome === 'win' && isCampaign) delta = 1;
          else if (q.kind === 'win_side' && outcome === 'win' && q.filterSide === playerSide) delta = 1;
          else if (q.kind === 'battles_played') delta = 1;
          else if (q.kind === 'play_type' && q.filterCardType) {
            delta = playedCardTypes[q.filterCardType] ?? 0;
          }

          if (delta <= 0) return q;
          const nextProgress = Math.min(q.target, q.progress + delta);
          if (nextProgress > q.progress) {
            updatedQuestTitles.push(`${q.title} (${nextProgress}/${q.target})`);
          }
          return { ...q, progress: nextProgress };
        });

        state = {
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

        const xpRes = awardXpAndLevelRewards(profile, state, xpEarned);
        profile = xpRes.profile;
        state = xpRes.economy;

        const summary: BattleEconomyRewardSummary = {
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
        result = { summary, levelUpReward: xpRes.levelUpReward };
        break;
      }

      default:
        return { ok: false, reason: 'unknown_action', bundle };
    }

    saveEconomyRow(userId, state);
    saveUserProfileRow(userId, profile);
    return {
      ok: true,
      result,
      bundle: getAccountBundle(userId),
    };
  });

  return tx();
}

export function recordOnlineBattleForUser(
  userId: string,
  params: {
    outcome: 'win' | 'loss' | 'draw' | 'surrender';
    playerSide: CardSide;
    playedCardTypes: { creature: number; magic: number; virus: number };
  }
): {
  summary: BattleEconomyRewardSummary;
  levelUpReward: LevelUpRewardSummary | null;
  bundle: AccountBundle | null;
} {
  const db = getDb();
  const tx = db.transaction(() => {
    const bundle = getAccountBundle(userId);
    if (!bundle) {
      throw new Error('User not found');
    }

    let state = { ...bundle.economy };
    let profile = { ...bundle.profile };
    const { outcome, playerSide, playedCardTypes } = params;
    const battleChestWinsBefore = state.battleChestWins;

    let creditsEarned = 30;
    let amethystsEarned = 0;
    let xpEarned = 15;

    if (outcome === 'win') {
      creditsEarned = 300;
      amethystsEarned = 10;
      xpEarned = 85;
    } else if (outcome === 'draw') {
      creditsEarned = 160;
      xpEarned = 45;
    } else if (outcome === 'loss') {
      creditsEarned = 120;
      xpEarned = 30;
    }

    let battleChestWinsAfter = battleChestWinsBefore;
    let winsIncrement = 0;
    let battlesIncrement = 0;
    const updatedQuestTitles: string[] = [];

    if (outcome !== 'surrender') {
      battlesIncrement = 1;
      if (outcome === 'win') {
        winsIncrement = 1;
        battleChestWinsAfter = Math.min(BATTLE_CHEST_WINS_REQUIRED, battleChestWinsBefore + 1);
      }
    }

    const nextQuests = state.dailyQuests.map((q) => {
      if (q.claimed || q.progress >= q.target) return q;
      if (outcome === 'surrender') return q;

      let delta = 0;
      if (q.kind === 'win_any' && outcome === 'win') delta = 1;
      else if (q.kind === 'win_side' && outcome === 'win' && q.filterSide === playerSide) delta = 1;
      else if (q.kind === 'battles_played') delta = 1;
      else if (q.kind === 'play_type' && q.filterCardType) {
        delta = playedCardTypes[q.filterCardType] ?? 0;
      }

      if (delta <= 0) return q;
      const nextProgress = Math.min(q.target, q.progress + delta);
      if (nextProgress > q.progress) {
        updatedQuestTitles.push(`${q.title} (${nextProgress}/${q.target})`);
      }
      return { ...q, progress: nextProgress };
    });

    state = {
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

    const xpRes = awardXpAndLevelRewards(profile, state, xpEarned);
    profile = xpRes.profile;
    state = xpRes.economy;

    saveEconomyRow(userId, state);
    saveUserProfileRow(userId, profile);

    const summary: BattleEconomyRewardSummary = {
      outcome,
      creditsEarned,
      amethystsEarned,
      xpEarned,
      isFirstCampaignClear: false,
      battleChestWinsBefore,
      battleChestWinsAfter,
      battleChestJustFilled:
        battleChestWinsBefore < BATTLE_CHEST_WINS_REQUIRED &&
        battleChestWinsAfter >= BATTLE_CHEST_WINS_REQUIRED,
      updatedQuestTitles,
    };

    return {
      summary,
      levelUpReward: xpRes.levelUpReward,
      bundle: getAccountBundle(userId),
    };
  });

  return tx();
}

export function saveOnlineMatchRecord(params: {
  format: 'custom_15' | 'all_cards';
  p1UserId: string;
  p2UserId: string;
  winnerUserId: string | null;
  roundsCount: number;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO match_history (id, format, mode, p1_user_id, p2_user_id, winner_user_id, rounds_count, created_at)
     VALUES (?, ?, 'pvp_online', ?, ?, ?, ?, ?)`
  ).run(
    crypto.randomUUID(),
    params.format,
    params.p1UserId,
    params.p2UserId,
    params.winnerUserId,
    params.roundsCount,
    Date.now()
  );
}

export function resetAccountOnServer(userId: string): AccountBundle | null {
  const db = getDb();
  const tx = db.transaction(() => {
    const userRow = db.prepare('SELECT * FROM users WHERE id = ?').get(userId) as UserRow | undefined;
    if (!userRow) return null;

    const now = Date.now();
    const economy = createDefaultEconomyState();
    const decks = defaultDecksForEconomy(economy);
    const campaign = createEmptyCampaignProgress();

    db.prepare(
      `UPDATE users SET nickname = 'Командир', level = 1, xp = 0, avatar_id = 'balaclava_soldier', frame_id = 'steel', updated_at = ? WHERE id = ?`
    ).run(now, userId);

    saveEconomyRow(userId, economy);

    const upsertDeck = db.prepare(
      `INSERT INTO user_decks (user_id, side, card_ids_json, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(user_id, side) DO UPDATE SET
         card_ids_json = excluded.card_ids_json,
         updated_at = excluded.updated_at`
    );
    upsertDeck.run(userId, 'resistance', JSON.stringify(decks.resistance), now);
    upsertDeck.run(userId, 'dark_side', JSON.stringify(decks.dark_side), now);
    upsertDeck.run(userId, 'cyber_aliens', JSON.stringify(decks.cyber_aliens), now);

    db.prepare(
      `INSERT INTO user_campaign (user_id, progress_json, updated_at)
       VALUES (?, ?, ?)
       ON CONFLICT(user_id) DO UPDATE SET
         progress_json = excluded.progress_json,
         updated_at = excluded.updated_at`
    ).run(userId, JSON.stringify(campaign), now);

    return getAccountBundle(userId);
  });

  return tx();
}

export function buildUserOnlineCards(
  bundle: AccountBundle,
  side: CardSide,
  format: 'custom_15' | 'all_cards'
): CardDefinition[] {
  const economy = bundle.economy;
  const applyUpgrades = (cards: CardDefinition[]): CardDefinition[] =>
    cards.map((card) => {
      const style = getCardStyleState(economy, card.id);
      return withCardInitiativeTier(card, style.tier);
    });

  if (format === 'custom_15') {
    const allowed = getUnlockedCardIdsForSide(economy, side);
    const deckIds = normalizeDeckIds(side, bundle.customDecks[side], true, allowed);
    const cards = deckIds
      .map((id) => getCardById(id))
      .filter((c): c is CardDefinition => Boolean(c && c.side === side && !c.isHiddenSpell));
    return applyUpgrades(cards);
  }

  const allFactionCards = getCardsBySide(side).filter((c) => isCardUnlocked(economy, c.id));
  return applyUpgrades(allFactionCards);
}

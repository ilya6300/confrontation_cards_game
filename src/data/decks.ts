import { CardDefinition, CardSide } from '../types/game';
import { getCardById, getCardsBySide } from './cards';

export const CUSTOM_DECK_SIZE = 15;

export type CustomDecksMap = Record<CardSide, string[]>;

const STORAGE_KEY = 'card_battle_custom_decks_v1';

export const DEFAULT_RESISTANCE_DECK_15: string[] = [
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

export const DEFAULT_DARK_SIDE_DECK_15: string[] = [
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

export const DEFAULT_CYBER_ALIENS_DECK_15: string[] = [
  'orbital_knight',
  'shuttle_dreadnought',
  'cyber_commander',
  'mechanical_scarab',
  'steel_arachnid',
  'heavy_automaton',
  'siege_drone',
  'synthetic_infiltrator',
  'plasma_turret',
  'recovery_core',
  'scanner_hunter',
  'neuro_jammer',
  'phase_scout',
  'drop_beacon',
  'orbital_laser',
];

let remoteDecksMode = false;
let decksSyncHook: ((decks: CustomDecksMap) => void) | null = null;
let serverHydratedDecks: CustomDecksMap | null = null;

export function setRemoteDecksMode(enabled: boolean): void {
  remoteDecksMode = enabled;
}

export function setDecksSyncHook(hook: ((decks: CustomDecksMap) => void) | null): void {
  decksSyncHook = hook;
}

export function getDefaultDeckIds(side: CardSide, allowedIds?: string[]): string[] {
  const base =
    side === 'dark_side'
      ? [...DEFAULT_DARK_SIDE_DECK_15]
      : side === 'cyber_aliens'
      ? [...DEFAULT_CYBER_ALIENS_DECK_15]
      : [...DEFAULT_RESISTANCE_DECK_15];

  if (!allowedIds) return base;
  return normalizeDeckIds(side, base, true, allowedIds);
}

export function normalizeDeckIds(
  side: CardSide,
  ids: unknown,
  fillToSize = true,
  allowedIds?: string[]
): string[] {
  const factionPool = getCardsBySide(side).map((c) => c.id);
  const allowedSet = new Set(
    allowedIds && allowedIds.length > 0
      ? allowedIds.filter((id) => factionPool.includes(id))
      : factionPool
  );

  const result: string[] = [];
  if (Array.isArray(ids)) {
    for (const rawId of ids) {
      if (typeof rawId !== 'string') continue;
      if (allowedSet.has(rawId) && !result.includes(rawId)) {
        result.push(rawId);
        if (result.length >= CUSTOM_DECK_SIZE) return result;
      }
    }
  }

  if (!fillToSize) {
    return result;
  }

  const baseDefaults =
    side === 'dark_side'
      ? DEFAULT_DARK_SIDE_DECK_15
      : side === 'cyber_aliens'
      ? DEFAULT_CYBER_ALIENS_DECK_15
      : DEFAULT_RESISTANCE_DECK_15;

  for (const defId of baseDefaults) {
    if (allowedSet.has(defId) && !result.includes(defId)) {
      result.push(defId);
      if (result.length >= CUSTOM_DECK_SIZE) return result;
    }
  }

  for (const poolId of allowedSet) {
    if (!result.includes(poolId)) {
      result.push(poolId);
      if (result.length >= CUSTOM_DECK_SIZE) return result;
    }
  }

  if (!allowedIds || allowedIds.length === 0) {
    for (const poolId of factionPool) {
      if (!result.includes(poolId)) {
        result.push(poolId);
        if (result.length >= CUSTOM_DECK_SIZE) return result;
      }
    }
  }

  return result.slice(0, CUSTOM_DECK_SIZE);
}

export function normalizeCustomDecksMap(
  raw: unknown,
  allowedBySide?: Partial<Record<CardSide, string[]>>
): CustomDecksMap {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    resistance: normalizeDeckIds('resistance', obj.resistance, true, allowedBySide?.resistance),
    dark_side: normalizeDeckIds('dark_side', obj.dark_side, true, allowedBySide?.dark_side),
    cyber_aliens: normalizeDeckIds('cyber_aliens', obj.cyber_aliens, true, allowedBySide?.cyber_aliens),
  };
}

export function hydrateCustomDecks(
  raw: unknown,
  allowedBySide?: Partial<Record<CardSide, string[]>>
): CustomDecksMap {
  const normalized = normalizeCustomDecksMap(raw, allowedBySide);
  serverHydratedDecks = normalized;
  return normalized;
}

export function loadCustomDecks(): CustomDecksMap {
  if (remoteDecksMode && serverHydratedDecks) {
    return {
      resistance: [...serverHydratedDecks.resistance],
      dark_side: [...serverHydratedDecks.dark_side],
      cyber_aliens: [...serverHydratedDecks.cyber_aliens],
    };
  }
  if (typeof window === 'undefined') {
    return normalizeCustomDecksMap(null);
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return normalizeCustomDecksMap(null);
    return normalizeCustomDecksMap(JSON.parse(raw));
  } catch {
    return normalizeCustomDecksMap(null);
  }
}

export function saveCustomDecks(decks: CustomDecksMap): CustomDecksMap {
  const normalized = normalizeCustomDecksMap(decks);
  if (remoteDecksMode) {
    serverHydratedDecks = normalized;
  } else if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage errors
    }
  }
  decksSyncHook?.(normalized);
  return normalized;
}

export function resetCustomDecks(): CustomDecksMap {
  const defaults = normalizeCustomDecksMap(null);
  return saveCustomDecks(defaults);
}

export function resolveDeckCardsFromIds(side: CardSide, ids: string[]): CardDefinition[] {
  const normalized = normalizeDeckIds(side, ids, false);
  const cards: CardDefinition[] = [];
  for (const id of normalized) {
    const card = getCardById(id);
    if (card) cards.push(card);
  }
  return cards;
}

export function getRandomDeckIds(
  side: CardSide,
  count: number = CUSTOM_DECK_SIZE,
  allowedIds?: string[]
): string[] {
  const basePool = getCardsBySide(side).map((c) => c.id);
  const candidates =
    allowedIds && allowedIds.length > 0
      ? allowedIds.filter((id) => basePool.includes(id))
      : basePool;

  const shuffled = [...candidates];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  const targetCount = Math.max(1, Math.min(count, shuffled.length));
  return shuffled.slice(0, targetCount);
}

export function getRandomDeckCards(
  side: CardSide,
  count: number = CUSTOM_DECK_SIZE,
  allowedIds?: string[]
): CardDefinition[] {
  const ids = getRandomDeckIds(side, count, allowedIds);
  const cards: CardDefinition[] = [];
  for (const id of ids) {
    const card = getCardById(id);
    if (card) cards.push(card);
  }
  return cards;
}

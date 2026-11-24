import { CardDefinition, CardSide } from '../types/game';
import { getCardsBySide, getCardById } from './cards';

export const CUSTOM_DECK_SIZE = 15;
const CUSTOM_DECKS_STORAGE_KEY = 'card_game_custom_decks_v1';

export type CustomDecksMap = Record<CardSide, string[]>;

export const DEFAULT_RESISTANCE_DECK_15: string[] = [
  'war_robots',
  'tank',
  'battle_church',
  'army',
  'sniper',
  'drone_squad',
  'policeman',
  'engineer',
  'scientist',
  'priest',
  'seer',
  'jet_aviation',
  'flashbang',
  'evacuation',
  'cold_calculation',
];

export const DEFAULT_DARK_SIDE_DECK_15: string[] = [
  'demon',
  'stone_golem',
  'vampire',
  'ghost',
  'gargoyle',
  'witch',
  'conjurer',
  'dark_sapper',
  'parasite',
  'necromancer',
  'hidden_virus',
  'dark_veil',
  'energy_storm',
  'hypnosis',
  'great_terror',
];

export function getDefaultDeckIds(side: CardSide): string[] {
  return side === 'resistance'
    ? [...DEFAULT_RESISTANCE_DECK_15]
    : [...DEFAULT_DARK_SIDE_DECK_15];
}

export function normalizeDeckIds(
  side: CardSide,
  candidateIds: unknown,
  fillToFull = true
): string[] {
  const validPool = getCardsBySide(side);
  const validIdSet = new Set(validPool.map((c) => c.id));

  const unique: string[] = [];
  if (Array.isArray(candidateIds)) {
    for (const rawId of candidateIds) {
      if (
        typeof rawId === 'string' &&
        validIdSet.has(rawId) &&
        !unique.includes(rawId)
      ) {
        unique.push(rawId);
        if (unique.length >= CUSTOM_DECK_SIZE) break;
      }
    }
  }

  if (fillToFull && unique.length < CUSTOM_DECK_SIZE) {
    for (const defaultId of getDefaultDeckIds(side)) {
      if (validIdSet.has(defaultId) && !unique.includes(defaultId)) {
        unique.push(defaultId);
        if (unique.length >= CUSTOM_DECK_SIZE) break;
      }
    }
    for (const card of validPool) {
      if (!unique.includes(card.id)) {
        unique.push(card.id);
        if (unique.length >= CUSTOM_DECK_SIZE) break;
      }
    }
  }

  return unique;
}

export function loadCustomDecks(): CustomDecksMap {
  const fallback: CustomDecksMap = {
    resistance: normalizeDeckIds('resistance', DEFAULT_RESISTANCE_DECK_15, true),
    dark_side: normalizeDeckIds('dark_side', DEFAULT_DARK_SIDE_DECK_15, true),
  };

  if (typeof window === 'undefined') return fallback;

  try {
    const raw = localStorage.getItem(CUSTOM_DECKS_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      resistance: normalizeDeckIds('resistance', parsed?.resistance, true),
      dark_side: normalizeDeckIds('dark_side', parsed?.dark_side, true),
    };
  } catch {
    return fallback;
  }
}

export function saveCustomDecks(decks: CustomDecksMap): CustomDecksMap {
  const normalized: CustomDecksMap = {
    resistance: normalizeDeckIds('resistance', decks.resistance, true),
    dark_side: normalizeDeckIds('dark_side', decks.dark_side, true),
  };

  if (typeof window !== 'undefined') {
    try {
      localStorage.setItem(CUSTOM_DECKS_STORAGE_KEY, JSON.stringify(normalized));
    } catch {
      // ignore storage quota errors
    }
  }

  return normalized;
}

export function resolveDeckCardsFromIds(
  side: CardSide,
  cardIds: string[]
): CardDefinition[] {
  const normalized = normalizeDeckIds(side, cardIds, true);
  return normalized
    .map((id) => getCardById(id))
    .filter((c): c is CardDefinition => Boolean(c && c.side === side && !c.isHiddenSpell));
}

export function getRandomDeckIds(
  side: CardSide,
  count: number = CUSTOM_DECK_SIZE
): string[] {
  const pool = getCardsBySide(side).map((c) => c.id);
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

export function getRandomDeckCards(
  side: CardSide,
  count: number = CUSTOM_DECK_SIZE
): CardDefinition[] {
  const randomIds = getRandomDeckIds(side, count);
  return randomIds
    .map((id) => getCardById(id))
    .filter((c): c is CardDefinition => Boolean(c));
}

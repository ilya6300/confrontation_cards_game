import {
  BattleCard,
  BotMemory,
  CardDefinition,
  CardSide,
  PlayerState,
} from '../types/game';
import {
  executeCardTurn,
  finalizeBattle,
  getAvailableSummonOptions,
  getFatiguedCardStats,
  initializeBattleQueue,
} from './effectProcessor';
import { getCardById, getCardsBySide } from '../data/cards';

function hasInherentArmor(card: CardDefinition): boolean {
  return ((getCardById(card.id)?.armor ?? card.armor ?? 0) > 0);
}

export interface BotSelectionOptions {
  roundNumber?: number;
  maxRounds?: number;
  memory?: BotMemory;
  forcedCardIds?: string[];
  preferredSchemes?: string[];
}

export interface BotSelectionDecision {
  cardIds: string[];
  schemeId?: string;
}

interface BotDecisionContext {
  bot: PlayerState;
  enemySide: CardSide;
  enemyHandCount: number;
  enemyDiscard: CardDefinition[];
  roundNumber: number;
  maxRounds: number;
  memory: BotMemory;
  botHandIds: Set<string>;
  botDiscardIds: Set<string>;
  enemyDiscardIds: Set<string>;
  enemyKnownAliveIds: Set<string>;
  enemyPossibleIds: Set<string>;
  enemyPossibleCards: CardDefinition[];
  enemyCreatureCount: number;
  enemyArmoredCount: number;
  enemyInherentArmoredCount: number;
  enemyDodgeCount: number;
  enemyMagicCount: number;
  enemyMagicShieldCount: number;
  enemyUnarmoredMagicShieldCount: number;
  enemyHighRankCount: number; // creatures with rank >= 6
  enemyLowMidCreatureCount: number; // creatures with rank <= 4
  enemyLowRankCreatureCount: number; // creatures with rank <= 3
  botSpellCount: number;
  botRevivableCount: number;
  botFatigue: Record<string, number>;
  enemyRecentIds: Set<string>;
}

interface TacticalScheme {
  id: string;
  side: CardSide;
  name: string;
  /**
   * Ordered priority lists for each of the 3 tactical slots.
   * Multiple fallbacks per slot allow every scheme to work cleanly
   * both with full 17-card decks and partial campaign hands.
   */
  slots: string[][];
  minMatchedSlots: number;
  evaluate: (ctx: BotDecisionContext) => number;
}

interface CandidateTrio {
  cardIds: string[];
  schemeId: string;
  schemeScore: number;
  synergyScore: number;
  simScore: number;
  totalScore: number;
}

const DEFAULT_MAX_ROUNDS = 10;

export function createInitialBotMemory(): BotMemory {
  return {
    lastSchemeId: undefined,
    recentSchemeIds: [],
    lastBotCardIds: [],
    enemyPlayedCounts: {},
    enemyRecentRounds: [],
  };
}

export function recordBotDecision(
  memory: BotMemory | undefined,
  decision: BotSelectionDecision
): BotMemory {
  const base = memory ?? createInitialBotMemory();
  const nextRecentSchemes = decision.schemeId
    ? [...base.recentSchemeIds, decision.schemeId].slice(-3)
    : base.recentSchemeIds;
  return {
    ...base,
    lastSchemeId: decision.schemeId ?? base.lastSchemeId,
    recentSchemeIds: nextRecentSchemes,
    lastBotCardIds: [...decision.cardIds],
  };
}

export function recordEnemyPlayedCards(
  memory: BotMemory | undefined,
  enemyPlayedCardIds: string[]
): BotMemory {
  const base = memory ?? createInitialBotMemory();
  const nextCounts: Record<string, number> = { ...base.enemyPlayedCounts };
  for (const id of enemyPlayedCardIds) {
    nextCounts[id] = (nextCounts[id] ?? 0) + 1;
  }
  const nextRecentRounds = [...base.enemyRecentRounds, [...enemyPlayedCardIds]].slice(-3);
  return {
    ...base,
    enemyPlayedCounts: nextCounts,
    enemyRecentRounds: nextRecentRounds,
  };
}

// ============================================================================
// Context & Card Valuation Helpers
// ============================================================================

/**
 * Builds an honest, fog-of-war-compliant estimate of what the opponent may hold,
 * using ONLY public information: opponent's faction, open discard pile,
 * visible remaining hand count, and cards already revealed in earlier rounds.
 * NEVER reads `enemy.hand` card contents.
 */
function buildPublicEnemyEstimate(
  enemy: PlayerState,
  memory?: BotMemory
): {
  handCount: number;
  discardIds: Set<string>;
  knownAliveIds: Set<string>;
  possibleCards: CardDefinition[];
  possibleIds: Set<string>;
} {
  const handCount = enemy.hand.length;
  const discardIds = new Set(enemy.discard.map((c) => c.id));
  const knownAliveIds = new Set<string>();

  if (memory && handCount > 0) {
    for (const [id, count] of Object.entries(memory.enemyPlayedCounts)) {
      if (count > 0 && !discardIds.has(id)) {
        knownAliveIds.add(id);
      }
    }
  }

  if (handCount === 0) {
    return {
      handCount: 0,
      discardIds,
      knownAliveIds: new Set(),
      possibleCards: [],
      possibleIds: new Set(),
    };
  }

  // Exact card-counting deduction: if we already saw >= handCount surviving cards,
  // we honestly know every card left in the opponent's hand.
  if (knownAliveIds.size >= handCount) {
    const exactCards = Array.from(knownAliveIds)
      .map((id) => getCardById(id))
      .filter((c): c is CardDefinition => Boolean(c));
    return {
      handCount,
      discardIds,
      knownAliveIds,
      possibleCards: exactCards,
      possibleIds: new Set(exactCards.map((c) => c.id)),
    };
  }

  const baseFactionAlive = getCardsBySide(enemy.side).filter(
    (c) => !discardIds.has(c.id)
  );
  const possibleMap = new Map<string, CardDefinition>();
  for (const c of baseFactionAlive) {
    possibleMap.set(c.id, c);
  }
  // Include summoned cards (e.g. Reserves, Imp, Evil Spirit) already seen alive on field
  for (const id of knownAliveIds) {
    if (!possibleMap.has(id)) {
      const def = getCardById(id);
      if (def) possibleMap.set(id, def);
    }
  }

  const possibleCards = Array.from(possibleMap.values());
  return {
    handCount,
    discardIds,
    knownAliveIds,
    possibleCards,
    possibleIds: new Set(possibleCards.map((c) => c.id)),
  };
}

function buildContext(
  bot: PlayerState,
  enemy: PlayerState,
  options?: BotSelectionOptions
): BotDecisionContext {
  const memory = options?.memory ?? createInitialBotMemory();
  const botHandIds = new Set(bot.hand.map((c) => c.id));
  const botDiscardIds = new Set(bot.discard.map((c) => c.id));

  const enemyEst = buildPublicEnemyEstimate(enemy, memory);
  const enemyCreatures = enemyEst.possibleCards.filter((c) => c.type === 'creature');
  const enemyArmored = enemyCreatures.filter((c) => (c.armor ?? 0) > 0);
  const enemyInherentArmored = enemyCreatures.filter((c) => hasInherentArmor(c));
  const enemyDodgeUnits = enemyEst.possibleCards.filter(
    (c) => (c.dodge ?? 0) > 0 || c.id === 'conjurer'
  );
  const enemyMagic = enemyEst.possibleCards.filter((c) => c.type === 'magic');
  const enemyMagicShieldCount = enemyEst.possibleCards.filter(
    (c) =>
      c.id === 'engineer' ||
      c.id === 'progressive_science' ||
      c.id === 'scientist' ||
      c.id === 'witch' ||
      c.id === 'dark_veil'
  ).length;
  const enemyUnarmoredMagicShieldCount = enemyEst.possibleCards.filter(
    (c) =>
      c.id === 'engineer' ||
      c.id === 'progressive_science' ||
      c.id === 'dark_veil'
  ).length;
  const enemyHighRankCount = enemyCreatures.filter((c) => c.rank >= 6).length;
  const enemyLowMidCreatureCount = enemyCreatures.filter((c) => c.rank <= 4).length;
  const enemyLowRankCreatureCount = enemyCreatures.filter((c) => c.rank <= 3).length;

  const botSpellCount = bot.hand.filter((c) => c.type === 'magic').length;
  const botRevivableCount = bot.discard.filter(
    (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
  ).length;
  const botFatigue = bot.fatigueByCardId ?? {};

  const enemyRecentIds = new Set<string>();
  for (const roundIds of memory.enemyRecentRounds.slice(-2)) {
    for (const id of roundIds) {
      if (!enemyEst.discardIds.has(id)) {
        enemyRecentIds.add(id);
      }
    }
  }

  return {
    bot,
    enemySide: enemy.side,
    enemyHandCount: enemyEst.handCount,
    enemyDiscard: enemy.discard,
    roundNumber: options?.roundNumber ?? 1,
    maxRounds: options?.maxRounds ?? DEFAULT_MAX_ROUNDS,
    memory,
    botHandIds,
    botDiscardIds,
    enemyDiscardIds: enemyEst.discardIds,
    enemyKnownAliveIds: enemyEst.knownAliveIds,
    enemyPossibleIds: enemyEst.possibleIds,
    enemyPossibleCards: enemyEst.possibleCards,
    enemyCreatureCount: enemyCreatures.length,
    enemyArmoredCount: enemyArmored.length,
    enemyInherentArmoredCount: enemyInherentArmored.length,
    enemyDodgeCount: enemyDodgeUnits.length,
    enemyMagicCount: enemyMagic.length,
    enemyMagicShieldCount,
    enemyUnarmoredMagicShieldCount,
    enemyHighRankCount,
    enemyLowMidCreatureCount,
    enemyLowRankCreatureCount,
    botSpellCount,
    botRevivableCount,
    botFatigue,
    enemyRecentIds,
  };
}

function getEnemyPlayFrequency(memory: BotMemory, cardIds: string[]): number {
  return cardIds.reduce((sum, id) => sum + (memory.enemyPlayedCounts[id] ?? 0), 0);
}

/**
 * Strategic retention value of a card (used in battle lookahead scoring & tie-breaking).
 * Higher value means the card is more precious to keep alive / more rewarding to destroy.
 */
function getCardStrategicValue(
  card: CardDefinition,
  opponentHand: CardDefinition[],
  roundNumber = 1,
  maxRounds = DEFAULT_MAX_ROUNDS,
  fatigueLevel = 0
): number {
  const oppHasArmored = opponentHand.some((c) => (c.armor ?? 0) > 0);
  const oppHasInherentArmored = opponentHand.some((c) => hasInherentArmor(c));
  const oppHasWarRobots = opponentHand.some((c) => c.id === 'war_robots');
  const oppHasDodge = opponentHand.some(
    (c) => (c.dodge ?? 0) > 0 || c.id === 'conjurer'
  );
  const oppHasCreatures = opponentHand.some((c) => c.type === 'creature');
  const oppHasLowMidCreatures = opponentHand.some(
    (c) => c.type === 'creature' && c.rank <= 4
  );
  const oppHasLowRankCreatures = opponentHand.some(
    (c) => c.type === 'creature' && c.rank <= 3
  );
  const oppHasHighRank = opponentHand.some((c) => c.type === 'creature' && c.rank >= 6);
  const oppHasMagic = opponentHand.some((c) => c.type === 'magic' || c.id === 'old_wizard');
  const oppHasJammerTarget = opponentHand.some(
    (c) =>
      (c.dodge ?? 0) > 0 ||
      c.id === 'conjurer' ||
      (c.type === 'magic' && c.initiative < 148)
  );

  // Late game puts heavy emphasis on raw remaining card count (10-round tiebreak rule)
  const lateGameCardBonus = roundNumber >= maxRounds - 2 ? 7 : roundNumber >= maxRounds - 4 ? 3 : 0;
  const effStats = getFatiguedCardStats(card, fatigueLevel);

  let base = card.isSingleUse ? 10 : 15;
  base += effStats.rank * 0.75 + (effStats.initiative / 300) * 3;
  // Armor points add persistent tactical value
  if ((card.armor ?? 0) > 0) {
    base += (card.armor ?? 0) * 3.5;
  }

  switch (card.id) {
    // Dark Side aces & specialists
    case 'demon':
      base = 24;
      break;
    case 'stone_golem':
      base = (card.armor ?? 0) > 0 ? 22 : 17;
      break;
    case 'vampire':
      base = 21;
      break;
    case 'gargoyle':
    case 'rabid_dogs':
      base = 18;
      break;
    case 'parasite':
      base = oppHasCreatures ? 19 : 9;
      break;
    case 'ghost':
      base = oppHasCreatures ? 21 : 11;
      break;
    case 'astral_hunter':
      base = oppHasDodge ? 22 : oppHasCreatures ? 19 : 10;
      break;
    case 'conjurer':
      base = 19;
      break;
    case 'necromancer':
      base = 18;
      break;
    case 'dark_sapper':
      base = oppHasInherentArmored ? 20 : oppHasCreatures ? 15 : 9;
      break;
    case 'old_wizard': {
      const oppHasAnyMagicShield = opponentHand.some(
        (c) =>
          c.id === 'progressive_science' ||
          c.id === 'engineer' ||
          c.id === 'scientist' ||
          c.id === 'witch' ||
          c.id === 'dark_veil'
      );
      base = oppHasAnyMagicShield ? 21 : 17;
      break;
    }
    case 'plague':
      base = oppHasCreatures ? 16 : 7;
      break;
    case 'natural_disaster':
      base = oppHasCreatures ? 15 : 6;
      break;
    case 'abnormal_lightning':
      base = oppHasInherentArmored ? 15 : 6;
      break;
    case 'energy_storm':
      base = oppHasCreatures || oppHasMagic ? 18 : 7;
      break;
    case 'hypnosis':
      base = oppHasCreatures ? 16 : 6;
      break;
    case 'great_terror':
      base = oppHasCreatures ? 14 : 6;
      break;
    case 'dark_veil':
      base = oppHasMagic ? 16 : 6;
      break;
    case 'ball_lightning':
      base = oppHasInherentArmored ? 13 : 5;
      break;
    case 'terrible_disease':
      base = oppHasCreatures ? 11 : 6;
      break;
    case 'witch':
      base = oppHasMagic ? 20 : 12;
      break;
    case 'zombie':
      base = 14;
      break;
    case 'imp':
    case 'evil_spirit':
      base = 13;
      break;

    // Resistance aces & specialists
    case 'battle_church':
      base = 24;
      break;
    case 'war_robots':
      base = 21 + (card.armor ?? 0) * 2.5;
      break;
    case 'sniper':
      base = 21;
      break;
    case 'exo_squad':
      base = oppHasCreatures ? 21 : 12;
      break;
    case 'tank':
      base = 19 + (card.armor ?? 0) * 3;
      break;
    case 'army':
      base = 19;
      break;
    case 'engineer':
      base = oppHasMagic ? 20 : 13;
      break;
    case 'scientist':
      base = oppHasMagic ? 15 : 10;
      break;
    case 'priest':
      base = oppHasDodge ? 19 : oppHasLowRankCreatures ? 15 : 9;
      break;
    case 'medic':
      base = 13;
      break;
    case 'evacuation':
      base = 16;
      break;
    case 'seer':
      base = 18;
      break;
    case 'policeman':
      base = 15;
      break;
    case 'reserves':
      base = 17;
      break;
    case 'progressive_science':
      base = oppHasMagic ? 15 : 7;
      break;
    case 'cold_calculation':
      base = 15;
      break;
    case 'call_reserves':
      base = 16;
      break;
    case 'jet_aviation':
      base = oppHasCreatures ? 16 : 6;
      break;
    case 'heli_aviation':
      base = oppHasCreatures ? 15 : 6;
      break;
    case 'drone_squad':
      base = oppHasCreatures ? 13 : 6;
      break;
    case 'prayer':
      base = oppHasDodge ? 14 : 5;
      break;
    case 'flashbang':
      base = oppHasCreatures ? 14 : 6;
      break;
    case 'pickup_truck':
      base = oppHasLowMidCreatures ? 18 : 11;
      break;
    case 'jammer':
      base = oppHasJammerTarget ? 19 : 10;
      break;

    // Cyber-Aliens aces & specialists
    case 'orbital_knight':
      base = 20 + (card.armor ?? 0) * 2.5;
      break;
    case 'shuttle_dreadnought':
      base = 19 + (card.armor ?? 0) * 2;
      break;
    case 'cyber_commander':
      base = oppHasInherentArmored ? 22 : 19;
      break;
    case 'giant_hunter':
      base = oppHasHighRank ? 20 : 12;
      break;
    case 'scanner_hunter':
      base = oppHasDodge ? 22 : oppHasCreatures ? 18 : 10;
      break;
    case 'phase_scout':
      base = oppHasLowMidCreatures ? 20 : 16;
      break;
    case 'recovery_core':
      base = 19;
      break;
    case 'neuro_jammer':
      base = oppHasCreatures ? 19 : 10;
      break;
    case 'quantum_constructor':
      base = 19;
      break;
    case 'synthetic_infiltrator':
      base = oppHasMagic ? 19 : 13;
      break;
    case 'plasma_turret':
      base = 17;
      break;
    case 'steel_arachnid':
      base = oppHasLowMidCreatures ? 17 : 12;
      break;
    case 'heavy_automaton':
      base = 16 + (card.armor ?? 0) * 2;
      break;
    case 'spatial_shift':
      base = 16;
      break;
    case 'mechanical_scarab':
      base = oppHasLowRankCreatures ? 14 : 11;
      break;
    case 'combat_drones':
      base = 15;
      break;
    case 'sapper_drone':
      base = oppHasInherentArmored ? 18 : 13;
      break;
    case 'stealth_probe':
      base = oppHasLowRankCreatures ? 16 : 12;
      break;
    case 'orbital_laser':
      base = oppHasCreatures ? 17 : 6;
      break;
    case 'siege_drone':
      base = oppHasCreatures ? 16 : 6;
      break;
    case 'cascade_breach':
      base = oppHasCreatures ? 16 : 6;
      break;
    case 'emp_storm':
      base = oppHasCreatures ? 16 : 6;
      break;
    case 'magnetic_anomaly':
      base = oppHasCreatures ? 14 : 6;
      break;
    case 'gravity_pulse':
      base = oppHasDodge ? 16 : 5;
      break;
    case 'drop_beacon':
      base = 16;
      break;
    default:
      break;
  }

  const dodgeLossPenalty =
    (card.dodge ?? 0) > 0 && effStats.dodge < (card.dodge ?? 0)
      ? ((card.dodge ?? 0) - effStats.dodge) * 0.08
      : 0;
  const fatiguePenalty =
    effStats.fatigueLevel > 0 ? Math.min(7, effStats.fatigueLevel * 2.2) : 0;

  return base + lateGameCardBonus - fatiguePenalty - dodgeLossPenalty;
}

// ============================================================================
// Tactical Schemes (6 for Dark Side, 6 for Resistance)
// ============================================================================

const DARK_SIDE_SCHEMES: TacticalScheme[] = [
  {
    id: 'ds_blitz',
    side: 'dark_side',
    name: 'Блицкриг',
    slots: [
      ['parasite', 'rabid_dogs', 'gargoyle', 'astral_hunter'],
      ['gargoyle', 'rabid_dogs', 'astral_hunter', 'vampire'],
      ['vampire', 'ghost', 'astral_hunter', 'conjurer', 'rabid_dogs', 'zombie'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      let score = 56;
      if (ctx.enemyLowMidCreatureCount >= 2 && ctx.enemyHandCount >= 3) score += 12;
      if (ctx.enemyKnownAliveIds.has('sniper')) score += 10;
      else if (ctx.enemyPossibleIds.has('sniper')) score += 4;
      if (ctx.enemyKnownAliveIds.has('exo_squad') && ctx.botHandIds.has('astral_hunter')) score += 14;
      else if (ctx.enemyPossibleIds.has('exo_squad') && ctx.botHandIds.has('astral_hunter')) score += 6;
      if (ctx.enemyKnownAliveIds.has('engineer') || ctx.enemyKnownAliveIds.has('scientist')) score += 8;
      if (ctx.enemyKnownAliveIds.has('seer') || ctx.enemyKnownAliveIds.has('priest')) score += 6;
      if (ctx.roundNumber <= 3) score += 8;
      if (ctx.enemyLowMidCreatureCount === 0 && ctx.enemyArmoredCount > 0) score -= 24;
      if (getEnemyPlayFrequency(ctx.memory, ['sniper', 'engineer', 'priest', 'seer', 'exo_squad']) >= 2) {
        score += 9;
      }
      return score;
    },
  },
  {
    id: 'ds_epidemic',
    side: 'dark_side',
    name: 'Эпидемия и пробой рангов',
    slots: [
      ['terrible_disease'],
      // Finishers that act AFTER Terrible Disease (init 145): gain rank thresholds AND benefit from stripped Engineer/Scientist shields!
      ['plague', 'natural_disaster', 'ghost', 'zombie', 'conjurer', 'ball_lightning', 'stone_golem'],
      ['gargoyle', 'rabid_dogs', 'parasite', 'old_wizard', 'vampire', 'stone_golem'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('terrible_disease')) return -100;
      const hasPostDiseaseFinisher =
        ctx.botHandIds.has('plague') ||
        ctx.botHandIds.has('natural_disaster') ||
        ctx.botHandIds.has('ghost') ||
        ctx.botHandIds.has('zombie') ||
        ctx.botHandIds.has('conjurer') ||
        ctx.botHandIds.has('ball_lightning') ||
        ctx.botHandIds.has('stone_golem');
      if (!hasPostDiseaseFinisher) return -100;

      let score = 56;
      const enemyKnownShield =
        ctx.enemyKnownAliveIds.has('engineer') || ctx.enemyKnownAliveIds.has('scientist');
      const enemyPossibleShield =
        ctx.enemyPossibleIds.has('engineer') || ctx.enemyPossibleIds.has('scientist');
      if (
        (enemyKnownShield || enemyPossibleShield) &&
        (ctx.botHandIds.has('plague') ||
          ctx.botHandIds.has('natural_disaster') ||
          ctx.botHandIds.has('ball_lightning'))
      ) {
        score += enemyKnownShield ? 18 : 9;
      }
      if (ctx.enemyKnownAliveIds.has('battle_church') && ctx.botHandIds.has('natural_disaster')) score += 12;
      if (ctx.enemyKnownAliveIds.has('sniper') && ctx.botHandIds.has('ghost')) score += 15;
      if (ctx.enemyKnownAliveIds.has('policeman')) score += 8;
      if (ctx.enemyKnownAliveIds.has('reserves') && ctx.botHandIds.has('zombie')) score += 10;
      if (ctx.enemyHandCount >= 5) score += 8;
      if (ctx.enemyHandCount <= 1 || ctx.enemyCreatureCount === 0) score -= 24;
      if (ctx.roundNumber >= ctx.maxRounds - 1) score -= 12; // conserve single-use unless lethal
      return score;
    },
  },
  {
    id: 'ds_demon_push',
    side: 'dark_side',
    name: 'Прорыв Демона и Голема',
    slots: [
      ['demon', 'stone_golem'],
      ['dark_sapper', 'parasite', 'witch', 'abnormal_lightning', 'gargoyle', 'stone_golem'],
      ['ghost', 'vampire', 'gargoyle', 'rabid_dogs', 'conjurer', 'necromancer'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('demon') && !ctx.botHandIds.has('stone_golem')) return -100;
      let score = 58;
      if (ctx.botHandIds.has('demon')) {
        // Huge timing window once Battle Church has been eliminated into discard!
        if (!ctx.enemyPossibleIds.has('battle_church')) {
          score += 22;
        } else if (ctx.enemyRecentIds.has('battle_church')) {
          score -= 10;
        } else if (ctx.enemyKnownAliveIds.has('battle_church')) {
          score -= 6;
        }
      }
      if (ctx.botHandIds.has('stone_golem')) {
        if (
          !ctx.enemyPossibleIds.has('war_robots') &&
          !ctx.enemyPossibleIds.has('tank') &&
          !ctx.enemyPossibleIds.has('seer')
        ) {
          score += 22;
        } else {
          score += 8;
        }
      }
      if (
        ctx.botHandIds.has('witch') &&
        (ctx.enemyPossibleIds.has('jet_aviation') ||
          ctx.enemyPossibleIds.has('heli_aviation') ||
          ctx.enemyPossibleIds.has('drone_squad'))
      ) {
        score += 8;
      }
      if (ctx.enemyKnownAliveIds.has('army') || ctx.enemyKnownAliveIds.has('tank')) score += 14;
      if (ctx.enemyHandCount >= 4) score += 8;
      if (ctx.enemyKnownAliveIds.has('war_robots') && ctx.botHandIds.has('dark_sapper')) {
        score += 12;
      }
      if (ctx.enemyKnownAliveIds.has('seer') && ctx.enemyRecentIds.has('seer')) {
        score -= 6;
      }
      return score;
    },
  },
  {
    id: 'ds_anti_tech',
    side: 'dark_side',
    name: 'Пробитие и снятие брони',
    slots: [
      ['energy_storm', 'dark_sapper', 'abnormal_lightning', 'ball_lightning', 'old_wizard'],
      ['old_wizard', 'dark_sapper', 'abnormal_lightning', 'demon', 'ball_lightning', 'stone_golem'],
      ['vampire', 'ghost', 'gargoyle', 'parasite', 'witch', 'conjurer', 'rabid_dogs'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      // Only know 0 armored if ALL armored enemy units are already in discard
      if (ctx.enemyArmoredCount === 0) return -100;
      const confirmedArmored = ['war_robots', 'tank'].filter((id) =>
        ctx.enemyKnownAliveIds.has(id)
      ).length;
      let score = confirmedArmored > 0 ? 58 + confirmedArmored * 16 : 46;
      if (ctx.enemyKnownAliveIds.has('war_robots')) score += 12;
      if (ctx.botHandIds.has('energy_storm')) {
        score += confirmedArmored > 0 ? 10 : 4;
      }
      if (
        ctx.botHandIds.has('old_wizard') &&
        ctx.botSpellCount >= 1 &&
        ctx.enemyMagicShieldCount > 0
      ) {
        score += 12;
      }
      if (getEnemyPlayFrequency(ctx.memory, ['war_robots', 'tank']) >= 1) {
        score += 16;
      }
      if (ctx.enemyRecentIds.has('war_robots') || ctx.enemyRecentIds.has('tank')) {
        score += 10;
      }
      if (
        ctx.enemyUnarmoredMagicShieldCount > 0 &&
        ctx.botHandIds.has('dark_sapper')
      ) {
        score += 8;
      }
      return score;
    },
  },
  {
    id: 'ds_shadow_value',
    side: 'dark_side',
    name: 'Теневой контроль',
    slots: [
      ['conjurer', 'necromancer', 'old_wizard', 'witch', 'dark_veil'],
      ['hypnosis', 'great_terror', 'energy_storm', 'necromancer', 'old_wizard', 'ghost', 'astral_hunter', 'conjurer', 'witch'],
      ['ghost', 'astral_hunter', 'vampire', 'parasite', 'zombie', 'rabid_dogs', 'gargoyle'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      let score = 50;
      const impAvailable = !ctx.botDiscardIds.has('imp') && !ctx.botHandIds.has('imp');
      const spiritAvailable =
        !ctx.botDiscardIds.has('evil_spirit') && !ctx.botHandIds.has('evil_spirit');

      if (ctx.botHandIds.has('conjurer') && (impAvailable || spiritAvailable)) {
        score += 16;
      }
      if (ctx.botHandIds.has('necromancer') && ctx.botRevivableCount > 0) {
        score += 22;
      }
      if ((ctx.botHandIds.has('witch') || ctx.botHandIds.has('dark_veil')) && ctx.enemyMagicCount >= 1) {
        score += 12;
      }
      if (ctx.botHandIds.has('hypnosis') && ctx.enemyHandCount >= 2 && ctx.enemyCreatureCount >= 2) {
        score += 14;
      }
      if (ctx.botHandIds.has('great_terror') && ctx.enemyHandCount >= 3 && ctx.enemyCreatureCount >= 3) {
        score += 10;
      }
      if (ctx.botHandIds.has('old_wizard') && ctx.botSpellCount >= 1) {
        score += ctx.botSpellCount >= 2 ? 15 : 10;
        if (ctx.enemyMagicShieldCount > 0) {
          score +=
            ctx.enemyKnownAliveIds.has('engineer') ||
            ctx.enemyKnownAliveIds.has('progressive_science')
              ? 14
              : 8;
        }
        if (!ctx.enemyPossibleIds.has('sniper')) {
          score += 8;
        }
      }
      if (ctx.botHandIds.has('ghost') && !ctx.enemyPossibleIds.has('priest') && !ctx.enemyPossibleIds.has('battle_church')) {
        score += 14;
      }
      // Value & card advantage shines in mid and late game
      if (ctx.roundNumber >= 4) score += 12;
      if (ctx.bot.hand.length <= ctx.enemyHandCount) score += 8;
      return score;
    },
  },
  {
    id: 'ds_plague_wipe',
    side: 'dark_side',
    name: 'Чумная зачистка и прорыв',
    slots: [
      ['plague', 'natural_disaster', 'hypnosis', 'energy_storm', 'old_wizard'],
      ['old_wizard', 'gargoyle', 'rabid_dogs', 'parasite', 'vampire', 'witch', 'dark_veil'],
      ['ghost', 'vampire', 'dark_sapper', 'ball_lightning', 'natural_disaster', 'zombie', 'conjurer'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (
        !ctx.botHandIds.has('plague') &&
        !ctx.botHandIds.has('natural_disaster') &&
        !ctx.botHandIds.has('hypnosis') &&
        !ctx.botHandIds.has('energy_storm') &&
        !(ctx.botHandIds.has('old_wizard') && ctx.botSpellCount >= 1)
      ) {
        return -100;
      }
      let score = 52;
      if (ctx.enemyHighRankCount >= 2 && ctx.enemyHandCount >= 4) score += 12;
      if (ctx.enemyKnownAliveIds.has('battle_church') && ctx.botHandIds.has('plague')) score += 14;
      if (ctx.enemyKnownAliveIds.has('war_robots') && ctx.botHandIds.has('natural_disaster')) score += 12;
      if (ctx.enemyHandCount >= 5) score += 10;
      // Huge opening once Progressive Science is already in discard — OR Old Wizard strips it!
      if (!ctx.enemyPossibleIds.has('progressive_science')) {
        score += 16;
      } else if (ctx.botHandIds.has('old_wizard') && ctx.botSpellCount >= 1) {
        score += 14;
      } else if (ctx.enemyRecentIds.has('progressive_science')) {
        score -= 8;
      }
      if (
        (ctx.enemyKnownAliveIds.has('engineer') ||
          ctx.enemyKnownAliveIds.has('scientist') ||
          ctx.enemyPossibleIds.has('engineer')) &&
        (ctx.botHandIds.has('old_wizard') ||
          ctx.botHandIds.has('gargoyle') ||
          ctx.botHandIds.has('rabid_dogs') ||
          ctx.botHandIds.has('parasite'))
      ) {
        score += 10;
      }
      if (ctx.enemyHandCount <= 1 || ctx.enemyCreatureCount === 0) score -= 28;
      return score;
    },
  },
];

const RESISTANCE_SCHEMES: TacticalScheme[] = [
  {
    id: 'res_armored_tech',
    side: 'resistance',
    name: 'Бронекулак под прикрытием',
    slots: [
      ['progressive_science', 'engineer', 'jammer'],
      ['tank', 'war_robots'],
      ['war_robots', 'tank', 'jet_aviation', 'heli_aviation', 'pickup_truck', 'sniper', 'battle_church', 'army'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('tank') && !ctx.botHandIds.has('war_robots')) {
        return -100;
      }
      let score = 56;
      if (ctx.enemyHandCount >= 4) score += 12;
      if (ctx.enemyKnownAliveIds.has('demon') && ctx.botHandIds.has('war_robots')) score += 14;
      if (ctx.enemyKnownAliveIds.has('vampire') && ctx.botHandIds.has('tank')) score += 10;
      if (
        ctx.enemyKnownAliveIds.has('stone_golem') &&
        (ctx.botHandIds.has('tank') || ctx.botHandIds.has('jet_aviation') || ctx.botHandIds.has('heli_aviation'))
      ) {
        score += 12;
      }
      // Safer once Dark Side anti-tech cards are already in discard
      if (!ctx.enemyPossibleIds.has('abnormal_lightning')) score += 8;
      if (!ctx.enemyPossibleIds.has('dark_sapper')) score += 10;
      if (ctx.enemyKnownAliveIds.has('dark_sapper') && ctx.botHandIds.has('pickup_truck')) score += 8;
      if (
        (ctx.enemyPossibleIds.has('abnormal_lightning') || ctx.enemyPossibleIds.has('ball_lightning')) &&
        (ctx.botHandIds.has('progressive_science') || ctx.botHandIds.has('engineer'))
      ) {
        score += 8;
      }
      if (ctx.enemyPossibleIds.has('ball_lightning') && ctx.botHandIds.has('jammer')) score += 5;
      if (getEnemyPlayFrequency(ctx.memory, ['dark_sapper', 'ball_lightning']) >= 2) {
        score -= 10;
      }
      return score;
    },
  },
  {
    id: 'res_sacred_bastion',
    side: 'resistance',
    name: 'Священный бастион',
    slots: [
      ['battle_church', 'priest', 'jammer', 'flashbang'],
      ['progressive_science', 'scientist', 'engineer'],
      ['sniper', 'pickup_truck', 'army', 'medic', 'war_robots', 'priest', 'policeman', 'flashbang'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('battle_church') && !ctx.botHandIds.has('priest')) {
        return -100;
      }
      let score = 56;
      if (ctx.enemyKnownAliveIds.has('demon')) score += 16;
      else if (ctx.enemyPossibleIds.has('demon')) score += 6;
      if (ctx.enemyKnownAliveIds.has('ghost') || ctx.enemyKnownAliveIds.has('conjurer')) score += 12;
      else if (ctx.enemyPossibleIds.has('ghost') || ctx.enemyPossibleIds.has('conjurer')) score += 5;
      if (ctx.enemyKnownAliveIds.has('old_wizard')) score += 8;
      if (ctx.enemyPossibleIds.has('plague')) score += 6;
      if (getEnemyPlayFrequency(ctx.memory, ['demon', 'ghost', 'plague', 'old_wizard']) >= 2) {
        score += 12;
      }
      return score;
    },
  },
  {
    id: 'res_hit_and_run',
    side: 'resistance',
    name: 'Удар и эвакуация',
    slots: [
      ['evacuation'],
      ['sniper', 'exo_squad', 'pickup_truck', 'priest', 'engineer', 'scientist'],
      ['jammer', 'priest', 'exo_squad', 'jet_aviation', 'heli_aviation', 'drone_squad', 'tank', 'sniper', 'pickup_truck', 'army', 'policeman'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('evacuation')) return -100;
      const hasFastAlly =
        ctx.botHandIds.has('sniper') ||
        ctx.botHandIds.has('exo_squad') ||
        ctx.botHandIds.has('pickup_truck') ||
        ctx.botHandIds.has('jammer') ||
        ctx.botHandIds.has('priest') ||
        ctx.botHandIds.has('engineer') ||
        ctx.botHandIds.has('scientist');
      if (!hasFastAlly) return -100;

      let score = 62;
      if (ctx.botHandIds.has('sniper')) score += 14;
      if (ctx.botHandIds.has('exo_squad')) score += 12;
      if (ctx.botHandIds.has('pickup_truck') && ctx.enemyLowMidCreatureCount >= 2) score += 8;
      if (
        ctx.enemyKnownAliveIds.has('demon') ||
        ctx.enemyKnownAliveIds.has('vampire') ||
        ctx.enemyPossibleIds.has('plague')
      ) {
        score += 10;
      }
      if (ctx.roundNumber >= 3) score += 8;
      if (ctx.bot.hand.length <= 6) score += 6;
      return score;
    },
  },
  {
    id: 'res_cold_ambush',
    side: 'resistance',
    name: 'Засада (Холодный расчёт)',
    slots: [
      ['cold_calculation'],
      ['sniper', 'exo_squad', 'pickup_truck', 'army', 'battle_church', 'tank', 'policeman'],
      ['medic', 'jammer', 'engineer', 'priest', 'exo_squad', 'jet_aviation', 'heli_aviation', 'drone_squad', 'call_reserves', 'policeman'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('cold_calculation')) return -100;
      const reserveUnits = ctx.bot.hand.filter(
        (c) => c.type === 'creature' && c.id !== 'evacuation'
      ).length;
      if (reserveUnits < 3) return -100;

      let score = 60;
      if (reserveUnits >= 6) score += 14;
      if (ctx.botHandIds.has('war_robots') || ctx.botHandIds.has('battle_church') || ctx.botHandIds.has('seer')) {
        score += 10;
      }
      if (ctx.roundNumber <= 6) score += 6;
      return score;
    },
  },
  {
    id: 'res_scorched_earth',
    side: 'resistance',
    name: 'Выжженная земля (Артиллерия)',
    slots: [
      ['seer'],
      ['call_reserves', 'prayer', 'drone_squad', 'evacuation'],
      ['prayer', 'drone_squad', 'call_reserves', 'evacuation', 'policeman'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('seer')) return -100;
      let score = 52;
      // Huge synergy with Call Reserves (summons Reserves at init 32 AFTER Artillery at 105!)
      if (ctx.botHandIds.has('call_reserves')) score += 20;
      if (
        ctx.enemyKnownAliveIds.has('demon') ||
        ctx.enemyKnownAliveIds.has('vampire') ||
        ctx.enemyKnownAliveIds.has('stone_golem')
      ) {
        score += 15;
      } else if (ctx.enemyPossibleIds.has('demon') || ctx.enemyPossibleIds.has('vampire')) {
        score += 6;
      }
      if (ctx.enemyHandCount >= 5) score += 10;
      if (getEnemyPlayFrequency(ctx.memory, ['gargoyle', 'rabid_dogs']) >= 2) {
        score -= 8;
      }
      if (
        (ctx.enemyKnownAliveIds.has('ghost') || ctx.enemyKnownAliveIds.has('conjurer')) &&
        !ctx.botHandIds.has('prayer')
      ) {
        score -= 8;
      }
      return score;
    },
  },
  {
    id: 'res_attrition_wave',
    side: 'resistance',
    name: 'Волна истощения и реанимация',
    slots: [
      ['call_reserves', 'reserves', 'medic', 'pickup_truck'],
      ['army', 'reserves', 'policeman', 'tank', 'war_robots', 'battle_church', 'jammer'],
      ['medic', 'policeman', 'sniper', 'pickup_truck', 'jet_aviation', 'heli_aviation', 'drone_squad', 'call_reserves', 'priest'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      let score = 60;
      if (ctx.botHandIds.has('call_reserves')) score += 18;
      if (ctx.botHandIds.has('reserves')) score += 12;
      if (ctx.botHandIds.has('medic')) score += 12;
      if (ctx.botHandIds.has('pickup_truck') && ctx.enemyLowMidCreatureCount >= 2) score += 8;
      if (ctx.roundNumber >= 4) score += 12;
      if (ctx.bot.hand.length <= ctx.enemyHandCount) score += 10;
      if (ctx.enemyHandCount >= 3) score += 8;
      return score;
    },
  },
];

const CYBER_ALIEN_SCHEMES: TacticalScheme[] = [
  {
    id: 'ca_orbital_armored',
    side: 'cyber_aliens',
    name: 'Орбитальный бронекулак',
    slots: [
      ['orbital_knight', 'shuttle_dreadnought'],
      ['heavy_automaton', 'cyber_commander', 'synthetic_infiltrator', 'plasma_turret'],
      ['orbital_laser', 'siege_drone', 'recovery_core', 'steel_arachnid', 'mechanical_scarab'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('orbital_knight') && !ctx.botHandIds.has('shuttle_dreadnought')) {
        return -100;
      }
      let score = 56;
      if (ctx.enemyHandCount >= 4) score += 10;
      if (ctx.botHandIds.has('orbital_knight')) score += 8;
      if (!ctx.enemyPossibleIds.has('abnormal_lightning')) score += 6;
      if (!ctx.enemyPossibleIds.has('dark_sapper') && !ctx.enemyPossibleIds.has('cyber_commander')) {
        score += 8;
      }
      if (
        ctx.enemyKnownAliveIds.has('demon') ||
        ctx.enemyKnownAliveIds.has('battle_church') ||
        ctx.enemyKnownAliveIds.has('orbital_knight')
      ) {
        score += 10;
      }
      if (getEnemyPlayFrequency(ctx.memory, ['dark_sapper', 'ball_lightning', 'siege_drone']) >= 2) {
        score -= 10;
      }
      return score;
    },
  },
  {
    id: 'ca_recovery_loop',
    side: 'cyber_aliens',
    name: 'Протокол восстановления',
    slots: [
      ['recovery_core'],
      ['orbital_knight', 'cyber_commander', 'phase_scout', 'scanner_hunter', 'shuttle_dreadnought'],
      ['neuro_jammer', 'synthetic_infiltrator', 'phase_scout', 'plasma_turret', 'heavy_automaton', 'giant_hunter'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('recovery_core')) return -100;
      let score = 55;
      const fatiguedCount = Object.values(ctx.botFatigue).filter((v) => v > 0).length;
      if (fatiguedCount >= 2) score += 18;
      else if (fatiguedCount === 1) score += 9;
      if (
        ctx.enemyPossibleIds.has('terrible_disease') ||
        ctx.enemyPossibleIds.has('great_terror') ||
        ctx.enemyPossibleIds.has('flashbang') ||
        ctx.enemyPossibleIds.has('magnetic_anomaly')
      ) {
        score += 8;
      }
      if (ctx.roundNumber >= 3) score += 8;
      return score;
    },
  },
  {
    id: 'ca_cyber_blitz',
    side: 'cyber_aliens',
    name: 'Нейроперегрузка и перехват',
    slots: [
      ['neuro_jammer', 'scanner_hunter', 'steel_arachnid'],
      ['phase_scout', 'cyber_commander', 'synthetic_infiltrator', 'emp_storm'],
      ['steel_arachnid', 'phase_scout', 'magnetic_anomaly', 'orbital_laser', 'gravity_pulse', 'mechanical_scarab'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      let score = 55;
      if (ctx.enemyLowMidCreatureCount >= 2 && ctx.enemyHandCount >= 3) score += 10;
      if (ctx.enemyKnownAliveIds.has('vampire') || ctx.enemyKnownAliveIds.has('sniper')) score += 12;
      if (ctx.enemyDodgeCount > 0 && ctx.botHandIds.has('scanner_hunter')) score += 12;
      if (ctx.enemyMagicCount > 0 && ctx.botHandIds.has('synthetic_infiltrator')) score += 8;
      if (ctx.roundNumber <= 3) score += 6;
      if (ctx.enemyLowMidCreatureCount === 0 && ctx.enemyArmoredCount > 0 && !ctx.botHandIds.has('cyber_commander')) {
        score -= 18;
      }
      return score;
    },
  },
  {
    id: 'ca_armor_pierce',
    side: 'cyber_aliens',
    name: 'Каскадный пробой и охота на гигантов',
    slots: [
      ['cyber_commander', 'giant_hunter', 'orbital_laser', 'siege_drone'],
      ['cascade_breach', 'giant_hunter', 'siege_drone', 'orbital_laser', 'cyber_commander'],
      ['scanner_hunter', 'plasma_turret', 'phase_scout', 'synthetic_infiltrator', 'orbital_knight', 'neuro_jammer'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (
        !ctx.botHandIds.has('cyber_commander') &&
        !ctx.botHandIds.has('giant_hunter') &&
        !ctx.botHandIds.has('orbital_laser') &&
        !ctx.botHandIds.has('siege_drone')
      ) {
        return -100;
      }
      let score = 56;
      if (ctx.enemyInherentArmoredCount > 0) score += 14;
      if (ctx.enemyHighRankCount > 0 && ctx.botHandIds.has('giant_hunter')) score += 14;
      if (
        ctx.enemyKnownAliveIds.has('war_robots') ||
        ctx.enemyKnownAliveIds.has('tank') ||
        ctx.enemyKnownAliveIds.has('stone_golem') ||
        ctx.enemyKnownAliveIds.has('orbital_knight')
      ) {
        score += 12;
      }
      return score;
    },
  },
  {
    id: 'ca_quantum_swarm',
    side: 'cyber_aliens',
    name: 'Квантовый десант и сдвиг',
    slots: [
      ['quantum_constructor', 'drop_beacon', 'spatial_shift'],
      ['spatial_shift', 'drop_beacon', 'combat_drones', 'quantum_constructor', 'recovery_core'],
      ['neuro_jammer', 'synthetic_infiltrator', 'phase_scout', 'orbital_knight', 'cyber_commander', 'plasma_turret'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      const hasQuantum =
        ctx.botHandIds.has('quantum_constructor') &&
        ((!ctx.botDiscardIds.has('sapper_drone') && !ctx.botHandIds.has('sapper_drone')) ||
          (!ctx.botDiscardIds.has('stealth_probe') && !ctx.botHandIds.has('stealth_probe')));
      const hasBeacon =
        ctx.botHandIds.has('drop_beacon') &&
        !ctx.botDiscardIds.has('combat_drones') &&
        !ctx.botHandIds.has('combat_drones');
      const hasShift = ctx.botHandIds.has('spatial_shift') && ctx.bot.hand.filter((c) => c.type === 'creature' && c.id !== 'spatial_shift').length >= 2;
      if (!hasQuantum && !hasBeacon && !hasShift) return -100;
      let score = 54;
      if (hasQuantum) score += 14;
      if (hasBeacon) score += 10;
      if (hasShift) score += 8;
      if (ctx.roundNumber >= 3) score += 8;
      if (ctx.bot.hand.length <= ctx.enemyHandCount) score += 8;
      return score;
    },
  },
  {
    id: 'ca_anti_dodge_emp',
    side: 'cyber_aliens',
    name: 'Маскировка и грави-удар',
    slots: [
      ['emp_storm', 'gravity_pulse', 'scanner_hunter'],
      ['giant_hunter', 'plasma_turret', 'orbital_knight', 'synthetic_infiltrator', 'magnetic_anomaly'],
      ['cyber_commander', 'shuttle_dreadnought', 'phase_scout', 'recovery_core', 'heavy_automaton'],
    ],
    minMatchedSlots: 2,
    evaluate: (ctx) => {
      if (!ctx.botHandIds.has('emp_storm') && !ctx.botHandIds.has('gravity_pulse') && !ctx.botHandIds.has('scanner_hunter')) {
        return -100;
      }
      let score = 50;
      if (ctx.enemyDodgeCount > 0 && (ctx.botHandIds.has('gravity_pulse') || ctx.botHandIds.has('scanner_hunter'))) {
        score += 14;
      }
      if (ctx.botHandIds.has('emp_storm') && ctx.enemyCreatureCount > 0) {
        score += 10;
      }
      if (
        ctx.enemyKnownAliveIds.has('ghost') ||
        ctx.enemyKnownAliveIds.has('exo_squad') ||
        ctx.enemyKnownAliveIds.has('phase_scout')
      ) {
        score += 10;
      }
      if (ctx.enemyDodgeCount === 0 && ctx.botHandIds.has('gravity_pulse')) {
        score -= 22;
      }
      return score;
    },
  },
];

function getSchemesForSide(side: CardSide): TacticalScheme[] {
  if (side === 'dark_side') return DARK_SIDE_SCHEMES;
  if (side === 'cyber_aliens') return CYBER_ALIEN_SCHEMES;
  return RESISTANCE_SCHEMES;
}

// ============================================================================
// Trio Synergy & Anti-Synergy Evaluation
// ============================================================================

function evaluateTrioSynergy(
  trioCards: CardDefinition[],
  ctx: BotDecisionContext
): number {
  const ids = new Set(trioCards.map((c) => c.id));
  let bonus = 0;

  // --- Resistance & Dark Side shared magic-shield anti-stack ---
  const magicShieldsInTrio = trioCards.filter(
    (c) =>
      c.id === 'engineer' ||
      c.id === 'progressive_science' ||
      c.id === 'scientist' ||
      c.id === 'witch' ||
      c.id === 'dark_veil'
  ).length;
  if (magicShieldsInTrio >= 2) {
    bonus -= 34; // Never waste two magic shields in the same round
  }

  const antiDodgeInTrio = trioCards.filter(
    (c) => c.id === 'priest' || c.id === 'prayer' || c.id === 'battle_church' || c.id === 'jammer'
  ).length;
  if (antiDodgeInTrio >= 2 && ids.has('prayer') && ctx.enemyDodgeCount <= 1) {
    bonus -= 24;
  }

  if (ids.has('seer')) {
    // Artillerist explodes all creatures on the field at init 104!
    if (ids.has('call_reserves')) bonus += 26; // Summons AFTER explosion (init 32)
    if (ids.has('prayer')) bonus += 12; // Clears Ghost (85% dodge vs Artillery) right before 104
    if (ids.has('drone_squad')) bonus += 10;
    if (ids.has('jet_aviation') || ids.has('heli_aviation')) bonus -= 20; // Don't waste airstrikes right before Artillery wipes the board
    if (ids.has('evacuation')) bonus += 14; // Can save a fast ally before 104
    const collateralAllies = trioCards.filter(
      (c) =>
        c.id !== 'seer' &&
        c.id !== 'evacuation' &&
        c.type === 'creature'
    );
    for (const ally of collateralAllies) {
      // Heavy penalty for blowing up our own Battle Church / War Robots / Sniper!
      const isSavedByEvac = ids.has('evacuation') && collateralAllies.length === 1;
      if (!isSavedByEvac) {
        bonus -= ally.rank >= 6 || (ally.armor ?? 0) > 0 ? 32 : 18;
      }
    }
  }

  if (ids.has('evacuation')) {
    const evacTargets = trioCards.filter(
      (c) => c.id !== 'evacuation' && c.type === 'creature'
    );
    if (evacTargets.length === 0) {
      bonus -= 30;
    } else if (evacTargets.some((c) => c.initiative > 138)) {
      bonus += 14; // Fast ally acts before Evacuation (138), then safely retreats
    }
  }

  if (ids.has('medic')) {
    const allyCreatures = trioCards.filter((c) => c.id !== 'medic' && c.type === 'creature');
    if (allyCreatures.length === 0) {
      bonus -= 28; // Medic only reanimates allied creatures
    } else if (allyCreatures.some((c) => c.rank >= 3)) {
      bonus += 10;
    }
  }

  if (ids.has('cold_calculation')) {
    const remainingUnitsInHand = ctx.bot.hand.filter(
      (c) =>
        !ids.has(c.id) &&
        c.type === 'creature' &&
        c.id !== 'evacuation'
    ).length;
    if (remainingUnitsInHand === 0) {
      bonus -= 38;
    } else if (remainingUnitsInHand >= 3) {
      bonus += 12;
    }
  }

  if (
    (ids.has('war_robots') || ids.has('tank')) &&
    (ids.has('progressive_science') || ids.has('engineer')) &&
    (ctx.enemyPossibleIds.has('abnormal_lightning') || ctx.enemyPossibleIds.has('ball_lightning'))
  ) {
    bonus += 12;
  }

  if (
    (ids.has('battle_church') || ids.has('army')) &&
    magicShieldsInTrio === 1 &&
    (ctx.enemyPossibleIds.has('plague') || ctx.enemyPossibleIds.has('natural_disaster'))
  ) {
    bonus += 10;
  }

  if (
    (ids.has('jet_aviation') || ids.has('heli_aviation')) &&
    ctx.enemyCreatureCount === 0
  ) {
    bonus -= 28;
  }

  if (
    (ctx.enemyKnownAliveIds.has('witch') || ctx.enemyPossibleIds.has('witch')) &&
    (ids.has('jet_aviation') || ids.has('heli_aviation') || ids.has('drone_squad') || ids.has('prayer'))
  ) {
    if (ids.has('sniper') || ids.has('pickup_truck')) {
      bonus += ctx.enemyKnownAliveIds.has('witch') ? 12 : 6;
    }
  }

  // --- Dark Side synergies & anti-synergies ---
  if (ids.has('old_wizard')) {
    const remainingSpellsInHand = ctx.bot.hand.filter(
      (c) => !ids.has(c.id) && c.type === 'magic'
    ).length;
    const slowerSpellInTrio = trioCards.some(
      (c) => c.type === 'magic' && c.initiative < 99
    );
    if (remainingSpellsInHand === 0) {
      bonus -= slowerSpellInTrio && ctx.enemyMagicShieldCount > 0 ? 12 : 24;
    } else {
      if (remainingSpellsInHand >= 2) {
        bonus += 14;
      } else {
        bonus += 8;
      }
      if (ctx.enemyMagicShieldCount > 0) {
        bonus += 10;
      }
    }
  }

  if (ids.has('terrible_disease')) {
    const rankComboPartners = trioCards.filter(
      (c) =>
        c.id === 'plague' ||
        c.id === 'natural_disaster' ||
        c.id === 'ball_lightning' ||
        c.id === 'ghost' ||
        c.id === 'zombie' ||
        c.id === 'conjurer'
    );
    if (rankComboPartners.length > 0) {
      bonus += 18;
    } else {
      bonus -= 20;
    }
  }

  if (ids.has('necromancer') && ctx.botRevivableCount === 0) {
    bonus -= 32;
  }

  if (ids.has('conjurer')) {
    const canSummon =
      (!ctx.botDiscardIds.has('imp') && !ids.has('imp')) ||
      (!ctx.botDiscardIds.has('evil_spirit') && !ids.has('evil_spirit'));
    if (!canSummon) bonus -= 34;
  }

  if (
    (ids.has('witch') || ids.has('dark_veil')) &&
    (ids.has('demon') || ids.has('stone_golem')) &&
    (ctx.enemyPossibleIds.has('jet_aviation') || ctx.enemyPossibleIds.has('heli_aviation'))
  ) {
    bonus += 10;
  }

  if (
    (ids.has('witch') || ids.has('dark_veil')) &&
    !ctx.enemyPossibleIds.has('jet_aviation') &&
    !ctx.enemyPossibleIds.has('heli_aviation') &&
    !ctx.enemyPossibleIds.has('drone_squad') &&
    !ctx.enemyPossibleIds.has('prayer') &&
    !ctx.enemyPossibleIds.has('flashbang')
  ) {
    bonus -= 14;
  }

  if (
    ids.has('energy_storm') &&
    (ids.has('demon') || ids.has('vampire') || ids.has('stone_golem')) &&
    ctx.enemyArmoredCount > 0
  ) {
    const confirmedArmored =
      ctx.enemyKnownAliveIds.has('war_robots') || ctx.enemyKnownAliveIds.has('tank');
    bonus += confirmedArmored ? 14 : 4;
  }

  if (
    (ids.has('great_terror') || ids.has('flashbang')) &&
    ctx.enemyKnownAliveIds.has('vampire')
  ) {
    bonus += 8;
  }

  if (
    (ids.has('plague') || ids.has('natural_disaster') || ids.has('hypnosis')) &&
    (ids.has('gargoyle') || ids.has('rabid_dogs') || ids.has('parasite')) &&
    (ctx.enemyKnownAliveIds.has('engineer') ||
      ctx.enemyKnownAliveIds.has('scientist') ||
      ctx.enemyPossibleIds.has('engineer'))
  ) {
    bonus += 10;
  }

  if (
    ids.has('demon') &&
    (ids.has('dark_sapper') || ids.has('energy_storm')) &&
    ctx.enemyKnownAliveIds.has('war_robots')
  ) {
    bonus += 16;
  }

  // Don't stack 3 single-use spells in one round unless enemy is nearly dead
  const singleUseCount = trioCards.filter((c) => c.isSingleUse).length;
  if (singleUseCount === 3 && ctx.enemyHandCount > 3) {
    bonus -= 22;
  } else if (singleUseCount >= 2 && ctx.roundNumber >= ctx.maxRounds - 2) {
    bonus -= 14;
  }

  // Penalize counters once their targets are known to be discarded (or unconfirmed early-game narrow counters)
  if (
    ids.has('abnormal_lightning') ||
    ids.has('ball_lightning')
  ) {
    if (ctx.enemyArmoredCount === 0) {
      bonus -= 32;
    } else if (
      !ctx.enemyKnownAliveIds.has('war_robots') &&
      !ctx.enemyKnownAliveIds.has('tank') &&
      ctx.roundNumber <= 2
    ) {
      bonus -= 6;
    }
  }
  if (
    ids.has('dark_sapper') &&
    ctx.enemyArmoredCount === 0 &&
    ctx.enemyLowRankCreatureCount === 0
  ) {
    bonus -= 24;
  }
  if ((ids.has('hypnosis') || ids.has('great_terror') || ids.has('flashbang')) && (ctx.enemyHandCount <= 1 || ctx.enemyCreatureCount <= 1)) {
    bonus -= 24;
  }
  if (ids.has('prayer') && ctx.enemyDodgeCount === 0) {
    bonus -= 30;
  }
  if (
    ids.has('priest') &&
    ctx.enemyDodgeCount === 0 &&
    ctx.enemyLowRankCreatureCount === 0
  ) {
    bonus -= 26;
  }
  if (ids.has('jammer')) {
    const hasSlowEnemyMagic = ctx.enemyPossibleCards.some(
      (c) => c.type === 'magic' && c.initiative < 148
    );
    if (ctx.enemyDodgeCount === 0 && !hasSlowEnemyMagic) {
      bonus -= 26;
    } else {
      bonus += 6;
    }
  }
  if (ids.has('pickup_truck') && ctx.enemyLowMidCreatureCount === 0) {
    bonus -= 22;
  }

  // --- Cyber-Aliens synergies & anti-synergies ---
  if (ids.has('recovery_core')) {
    const allyCreatures = trioCards.filter((c) => c.id !== 'recovery_core' && c.type === 'creature');
    const fatiguedInTrio = trioCards.filter((c) => (ctx.botFatigue[c.id] ?? 0) > 0).length;
    if (allyCreatures.length === 0 && fatiguedInTrio === 0) {
      bonus -= 16;
    } else if (fatiguedInTrio > 0) {
      bonus += fatiguedInTrio * 10;
    } else if (allyCreatures.some((c) => c.rank >= 4)) {
      bonus += 8;
    }
  }

  if (ids.has('spatial_shift')) {
    const remainingUnitsInHand = ctx.bot.hand.filter(
      (c) =>
        !ids.has(c.id) &&
        c.type === 'creature' &&
        c.id !== 'evacuation' &&
        c.id !== 'spatial_shift'
    ).length;
    if (remainingUnitsInHand === 0) {
      bonus -= 36;
    } else if (remainingUnitsInHand >= 3) {
      bonus += 12;
    }
  }

  if (ids.has('quantum_constructor')) {
    const canSummon =
      (!ctx.botDiscardIds.has('sapper_drone') && !ids.has('sapper_drone') && !ctx.botHandIds.has('sapper_drone')) ||
      (!ctx.botDiscardIds.has('stealth_probe') && !ids.has('stealth_probe') && !ctx.botHandIds.has('stealth_probe'));
    if (!canSummon) bonus -= 34;
  }

  if (ids.has('drop_beacon')) {
    const canDrop =
      !ctx.botDiscardIds.has('combat_drones') &&
      !ids.has('combat_drones') &&
      !ctx.botHandIds.has('combat_drones');
    if (!canDrop) bonus -= 34;
  }

  if (ids.has('gravity_pulse') && ctx.enemyDodgeCount === 0) {
    bonus -= 30;
  }

  if (ids.has('giant_hunter') && ctx.enemyHighRankCount === 0) {
    bonus -= 26;
  }

  if (ids.has('neuro_jammer') && ctx.enemyCreatureCount === 0) {
    bonus -= 26;
  }

  if (ids.has('synthetic_infiltrator') && ctx.enemyMagicCount === 0) {
    bonus -= 14;
  }

  if (ids.has('emp_storm')) {
    const cloakTargets = trioCards.filter(
      (c) =>
        c.id !== 'emp_storm' &&
        c.type === 'creature' &&
        (c.dodge ?? 0) === 0 &&
        c.initiative < 186
    );
    if (cloakTargets.length === 0) {
      bonus -= 30;
    } else if (cloakTargets.some((c) => c.rank >= 4)) {
      bonus += 12;
    } else {
      bonus += 5;
    }
  }

  if (
    (ids.has('orbital_laser') || ids.has('siege_drone') || ids.has('cascade_breach')) &&
    ctx.enemyCreatureCount === 0
  ) {
    bonus -= 28;
  }

  if (ids.has('magnetic_anomaly') && (ctx.enemyHandCount <= 1 || ctx.enemyCreatureCount <= 1)) {
    bonus -= 24;
  }

  // Discourage re-deploying fatigued cards consecutively when rested options exist (unless Recovery Core cleanses them)
  const handScale =
    ctx.bot.hand.length <= 4 ? 0.25 : ctx.bot.hand.length <= 6 ? 0.55 : 1.0;
  const isEndgameRound = ctx.roundNumber >= ctx.maxRounds - 1;
  const hasRecoveryInTrio = ids.has('recovery_core');
  for (const card of trioCards) {
    const fatigue = ctx.botFatigue[card.id] ?? 0;
    if (fatigue > 0) {
      const mult = hasRecoveryInTrio ? 0.25 : 1;
      bonus -= fatigue * (isEndgameRound ? 3 : 8) * handScale * mult;
    }
  }

  return bonus;
}

/**
 * Fallback single-card utility score used when completing a partial scheme slot.
 */
function scoreFillerCard(
  card: CardDefinition,
  chosenSoFar: CardDefinition[],
  ctx: BotDecisionContext
): number {
  let score = getCardStrategicValue(
    card,
    ctx.enemyPossibleCards,
    ctx.roundNumber,
    ctx.maxRounds,
    ctx.botFatigue[card.id] ?? 0
  );

  // Small situational adjustments
  if (card.id === 'necromancer') {
    score += ctx.botRevivableCount > 0 ? 18 : -25;
  }
  if (card.id === 'old_wizard') {
    const spellsLeft = ctx.bot.hand.filter(
      (c) => c.type === 'magic' && c.id !== card.id && !chosenSoFar.some((s) => s.id === c.id)
    ).length;
    const slowerSpellSelected = chosenSoFar.some(
      (s) => s.type === 'magic' && s.initiative < 99
    );
    score +=
      spellsLeft > 0
        ? ctx.enemyMagicShieldCount > 0
          ? 12
          : 8
        : slowerSpellSelected && ctx.enemyMagicShieldCount > 0
        ? 4
        : -18;
  }
  if (card.id === 'conjurer') {
    const hasSummon = !ctx.botDiscardIds.has('imp') || !ctx.botDiscardIds.has('evil_spirit');
    score += hasSummon ? 10 : -28;
  }
  if (card.id === 'quantum_constructor') {
    const hasSummon =
      (!ctx.botDiscardIds.has('sapper_drone') && !ctx.botHandIds.has('sapper_drone')) ||
      (!ctx.botDiscardIds.has('stealth_probe') && !ctx.botHandIds.has('stealth_probe'));
    score += hasSummon ? 10 : -28;
  }
  if (card.id === 'drop_beacon') {
    const canDrop = !ctx.botDiscardIds.has('combat_drones') && !ctx.botHandIds.has('combat_drones');
    score += canDrop ? 8 : -28;
  }

  // Evaluate incremental synergy delta with already selected cards
  const before = chosenSoFar.length > 0 ? evaluateTrioSynergy(chosenSoFar, ctx) : 0;
  const after = evaluateTrioSynergy([...chosenSoFar, card], ctx);
  score += (after - before) * 0.7;

  // Mild anti-repeat nudge for filler cards
  if (ctx.memory.lastBotCardIds.includes(card.id)) {
    score -= 4;
  }
  score -= (ctx.botFatigue[card.id] ?? 0) * 5;

  return score;
}

// ============================================================================
// Fast Lookahead Battle Simulator (Pure, Side-Effect Free)
// ============================================================================

/**
 * Lightweight heuristic choice inside nested simulations (prevents recursive blowup).
 */
function pickFastSimulatedSpell(
  hand: CardDefinition[],
  queue: BattleCard[],
  owner: 'player1' | 'player2',
  stripsMagicShieldsFirst = false
): CardDefinition | undefined {
  const spells = hand.filter((c) => c.type === 'magic');
  if (spells.length === 0) return undefined;

  const enemies = queue.filter((c) => c.owner !== owner && !c.isDestroyed && !c.isEvacuated);
  const unprotectedEnemies = stripsMagicShieldsFirst
    ? enemies
    : enemies.filter((c) => !c.protectedAgainst.includes('magic'));
  if (unprotectedEnemies.length === 0) return undefined;

  const hasEnemyInherentArmored = unprotectedEnemies.some(
    (c) => c.currentArmor > 0 || hasInherentArmor(c.card)
  );
  const hasEnemyUnarmored = unprotectedEnemies.some((c) => c.currentArmor === 0);
  const hasHighCreature = unprotectedEnemies.some(
    (c) => c.card.type === 'creature' && c.currentRank >= 7
  );
  const hasMidCreature = unprotectedEnemies.some(
    (c) => c.card.type === 'creature' && c.currentRank <= 6
  );

  let bestSpell: CardDefinition | undefined;
  let bestScore = 0;

  for (const spell of spells) {
    let s = 0;
    if (spell.id === 'plague') {
      const kills = unprotectedEnemies.filter((c) => c.card.type === 'creature' && c.currentArmor === 0).length;
      const armorCracks = unprotectedEnemies.filter((c) => c.currentArmor > 0).length;
      s = kills * 12 + armorCracks * 5 + (hasHighCreature ? 8 : 0);
    } else if (spell.id === 'natural_disaster') {
      const hasCreature = unprotectedEnemies.some((c) => c.card.type === 'creature');
      s = hasCreature ? 14 : 0;
    } else if (spell.id === 'abnormal_lightning') {
      const kills = unprotectedEnemies.filter(
        (c) => c.currentArmor > 0 || hasInherentArmor(c.card)
      ).length;
      s = kills * 15;
    } else if (spell.id === 'energy_storm') {
      const hasValidTarget = unprotectedEnemies.some(
        (c) => c.card.type === 'creature' || !c.hasActed
      );
      s = hasValidTarget ? 15 : 0;
    } else if (spell.id === 'hypnosis') {
      const unactedCreatures = unprotectedEnemies.filter(
        (c) => c.card.type === 'creature' && !c.hasActed
      );
      s = unactedCreatures.length > 0 ? 13 : 0;
    } else if (spell.id === 'great_terror') {
      const enemyCreatures = unprotectedEnemies.filter((c) => c.card.type === 'creature').length;
      s = enemyCreatures * 5;
    } else if (spell.id === 'dark_veil') {
      s = queue.some((c) => c.owner === owner && !c.isDestroyed && !c.isEvacuated && !c.protectedAgainst.includes('magic')) ? 8 : 0;
    } else if (spell.id === 'ball_lightning') {
      s = hasEnemyInherentArmored ? 13 : 0;
    } else if (spell.id === 'terrible_disease') {
      s = hasMidCreature || hasHighCreature || !hasEnemyUnarmored ? 6 : 0;
    }
    if (s > bestScore) {
      bestScore = s;
      bestSpell = spell;
    }
  }
  return bestSpell;
}

function pickFastSimulatedColdCalc(
  hand: CardDefinition[],
  queue: BattleCard[],
  owner: 'player1' | 'player2'
): CardDefinition | undefined {
  const units = hand.filter(
    (c) => c.type === 'creature' && c.id !== 'evacuation' && c.id !== 'spatial_shift'
  );
  if (units.length === 0) return undefined;

  const enemies = queue.filter((c) => c.owner !== owner && !c.isDestroyed && !c.isEvacuated);
  const hasDemon = enemies.some((c) => c.card.id === 'demon');
  const hasDodgeEnemy = enemies.some((c) => c.currentDodge > 0);
  const hasArmoredEnemy = enemies.some((c) => c.currentArmor > 0);
  const hasHighRankEnemy = enemies.some((c) => c.card.type === 'creature' && c.currentRank >= 6);
  const hasLowRankEnemy = enemies.some(
    (c) => c.card.type === 'creature' && c.currentRank <= 3
  );
  const hasUnactedMagic = enemies.some(
    (c) => !c.hasActed && c.card.type === 'magic'
  );
  const hasBigMagic = enemies.some(
    (c) => !c.hasActed && (c.card.id === 'plague' || c.card.id === 'natural_disaster' || c.card.id === 'abnormal_lightning')
  );
  const hasAntiArmor = enemies.some(
    (c) =>
      !c.hasActed &&
      (c.card.id === 'dark_sapper' ||
        c.card.id === 'ball_lightning' ||
        c.card.id === 'abnormal_lightning' ||
        c.card.id === 'cyber_commander' ||
        c.card.id === 'siege_drone' ||
        c.card.id === 'orbital_laser')
  );

  let best: CardDefinition | undefined;
  let bestScore = -999;

  for (const unit of units) {
    let s = unit.rank * 2 + (unit.armor ?? 0) * 6;
    if (unit.id === 'battle_church' && (hasDemon || hasDodgeEnemy)) s += 26;
    if (unit.id === 'priest' && (hasDodgeEnemy || hasLowRankEnemy)) s += 19;
    if (unit.id === 'exo_squad' || unit.id === 'phase_scout') s += 20;
    if (unit.id === 'war_robots' || unit.id === 'orbital_knight') s += hasAntiArmor ? -10 : 22;
    if (unit.id === 'tank' || unit.id === 'shuttle_dreadnought') s += hasAntiArmor ? -8 : 17;
    if (unit.id === 'cyber_commander') s += hasArmoredEnemy ? 24 : 18;
    if (unit.id === 'giant_hunter' && hasHighRankEnemy) s += 22;
    if (unit.id === 'scanner_hunter' && hasDodgeEnemy) s += 24;
    if (unit.id === 'synthetic_infiltrator' && hasUnactedMagic) s += 18;
    if (unit.id === 'neuro_jammer' && enemies.some((c) => !c.hasActed && c.card.type === 'creature')) s += 17;
    if (unit.id === 'recovery_core') s += 14;
    if (
      unit.id === 'jammer' &&
      enemies.some(
        (c) => !c.hasActed && (c.currentDodge > 0 || c.card.type === 'magic')
      )
    ) {
      s += 18;
    }
    if (
      unit.id === 'pickup_truck' &&
      enemies.some((c) => c.card.type === 'creature' && c.currentRank <= 4)
    ) {
      s += 16;
    }
    if (unit.id === 'engineer' && hasBigMagic) s += 22;
    if (unit.id === 'scientist' && hasBigMagic) s += 14;
    if (unit.id === 'seer') s -= 6;
    if (s > bestScore) {
      bestScore = s;
      best = unit;
    }
  }
  return best;
}

function pickFastSimulatedConjurer(
  availableSummons: CardDefinition[],
  queue: BattleCard[],
  owner: 'player1' | 'player2'
): CardDefinition | undefined {
  if (availableSummons.length <= 1) return availableSummons[0];
  const enemies = queue.filter((c) => c.owner !== owner && !c.isDestroyed && !c.isEvacuated);

  const sapper = availableSummons.find((c) => c.id === 'sapper_drone');
  const probe = availableSummons.find((c) => c.id === 'stealth_probe');
  if (sapper && probe) {
    const hasArmoredEnemy = enemies.some((c) => c.currentArmor > 0);
    const hasLowRankEnemies = enemies.filter((c) => c.card.type === 'creature' && c.currentRank <= 2).length;
    if (hasArmoredEnemy) return sapper;
    if (hasLowRankEnemies >= 1) return probe;
    return sapper;
  }

  const imp = availableSummons.find((c) => c.id === 'imp');
  const evilSpirit = availableSummons.find((c) => c.id === 'evil_spirit');
  if (!imp || !evilSpirit) return availableSummons[0];

  const impThreatened = enemies.some(
    (c) =>
      !c.hasActed &&
      !c.isCancelled &&
      !c.isDisabled &&
      c.currentInitiative > imp.initiative &&
      (c.card.id === 'army' ||
        c.card.id === 'policeman' ||
        c.card.id === 'war_robots' ||
        c.card.id === 'tank' ||
        c.card.id === 'battle_church')
  );
  if (impThreatened) return evilSpirit;

  const hasRank3Enemy = enemies.some((c) => c.card.type === 'creature' && c.currentRank === 3);
  return hasRank3Enemy ? imp : evilSpirit;
}

function pickFastSimulatedEvacuate(
  queue: BattleCard[],
  owner: 'player1' | 'player2',
  sourceInstanceId: string
): CardDefinition | null {
  const allies = queue.filter(
    (c) =>
      c.owner === owner &&
      c.instanceId !== sourceInstanceId &&
      !c.isDestroyed &&
      !c.isEvacuated &&
      c.card.type === 'creature'
  );
  if (allies.length === 0) return null;

  const unactedEnemies = queue.filter(
    (c) =>
      c.owner !== owner &&
      !c.isDestroyed &&
      !c.isEvacuated &&
      !c.hasActed &&
      !c.isCancelled &&
      !c.isDisabled
  );
  if (unactedEnemies.length === 0) return null;

  const actedAllies = allies.filter((c) => c.hasActed);
  if (actedAllies.length > 0) {
    actedAllies.sort((a, b) => b.currentRank - a.currentRank);
    return actedAllies[0].card;
  }
  return null;
}

function pickFastSimulatedRevive(
  discard: CardDefinition[],
  enemyHand: CardDefinition[]
): CardDefinition | undefined {
  const eligible = discard.filter(
    (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
  );
  if (eligible.length === 0) return undefined;
  const sorted = [...eligible].sort(
    (a, b) =>
      getCardStrategicValue(b, enemyHand) - getCardStrategicValue(a, enemyHand)
  );
  return sorted[0];
}

/**
 * Steps a battle queue from `startIndex` to completion and evaluates the net strategic delta
 * for `perspectiveOwner`.
 */
function runBattleSimulationFromIndex(
  startIndex: number,
  initialQueue: BattleCard[],
  initialP1: PlayerState,
  initialP2: PlayerState,
  perspectiveOwner: 'player1' | 'player2',
  firstStepOverrides?: {
    replacementCard?: CardDefinition;
    chosenReviveCard?: CardDefinition | null;
    chosenEvacuateCard?: CardDefinition | null;
    chosenSummonCard?: CardDefinition | null;
  },
  roundNumber = 1,
  maxRounds = DEFAULT_MAX_ROUNDS
): number {
  let queue: BattleCard[] = initialQueue.map((c) => ({
    ...c,
    protectedAgainst: [...c.protectedAgainst],
    protectionSources: c.protectionSources ? c.protectionSources.map((s) => ({ ...s })) : [],
    cancelSources: c.cancelSources ? c.cancelSources.map((s) => ({ ...s })) : [],
  }));

  let p1: PlayerState = {
    ...initialP1,
    hand: [...initialP1.hand],
    discard: [...initialP1.discard],
  };
  let p2: PlayerState = {
    ...initialP2,
    hand: [...initialP2.hand],
    discard: [...initialP2.discard],
  };

  // Capture initial total hand+field value so we can compute exact net swing
  const initialP1TotalCards = [
    ...p1.hand,
    ...queue.filter((c) => c.owner === 'player1' && !c.isDestroyed && !c.isEvacuated).map((c) => c.card),
  ];
  const initialP2TotalCards = [
    ...p2.hand,
    ...queue.filter((c) => c.owner === 'player2' && !c.isDestroyed && !c.isEvacuated).map((c) => c.card),
  ];

  const evalCards = (cards: CardDefinition[], oppCards: CardDefinition[]) =>
    cards.reduce((sum, c) => sum + getCardStrategicValue(c, oppCards, roundNumber, maxRounds), 0);

  const initialBotScore =
    perspectiveOwner === 'player1'
      ? evalCards(initialP1TotalCards, initialP2TotalCards)
      : evalCards(initialP2TotalCards, initialP1TotalCards);
  const initialEnemyScore =
    perspectiveOwner === 'player1'
      ? evalCards(initialP2TotalCards, initialP1TotalCards)
      : evalCards(initialP1TotalCards, initialP2TotalCards);

  let idx = startIndex;
  let endedEarly = false;
  let steps = 0;
  const MAX_SIM_STEPS = 24;

  while (!endedEarly && idx < queue.length && steps < MAX_SIM_STEPS) {
    steps += 1;
    const actor = queue[idx];
    if (!actor) break;

    let rep: CardDefinition | undefined;
    let rev: CardDefinition | null | undefined;
    let evac: CardDefinition | null | undefined;
    let sum: CardDefinition | null | undefined;

    if (steps === 1 && firstStepOverrides) {
      rep = firstStepOverrides.replacementCard;
      rev = firstStepOverrides.chosenReviveCard;
      evac = firstStepOverrides.chosenEvacuateCard;
      sum = firstStepOverrides.chosenSummonCard;
    } else if (!actor.isDestroyed && !actor.isDisabled && !actor.isCancelled && !actor.isEvacuated) {
      const ownerState = actor.owner === 'player1' ? p1 : p2;
      const oppState = actor.owner === 'player1' ? p2 : p1;

      if (actor.card.id === 'old_wizard') {
        rep = pickFastSimulatedSpell(ownerState.hand, queue, actor.owner, true);
      } else if (actor.card.id === 'cold_calculation' || actor.card.id === 'spatial_shift') {
        rep = pickFastSimulatedColdCalc(ownerState.hand, queue, actor.owner);
      } else if (actor.card.id === 'necromancer') {
        rev = pickFastSimulatedRevive(ownerState.discard, oppState.hand) ?? null;
      } else if (actor.card.id === 'evacuation') {
        evac = pickFastSimulatedEvacuate(queue, actor.owner, actor.instanceId);
      } else if (actor.card.id === 'conjurer' || actor.card.id === 'quantum_constructor') {
        const summonPool =
          actor.card.id === 'quantum_constructor'
            ? ['sapper_drone', 'stealth_probe']
            : ['imp', 'evil_spirit'];
        const opts = getAvailableSummonOptions(
          summonPool,
          actor.owner,
          queue,
          ownerState.discard
        );
        sum = pickFastSimulatedConjurer(opts, queue, actor.owner) ?? null;
      }
    }

    const res = executeCardTurn(idx, queue, p1, p2, rep, rev, evac, sum, {
      deterministicDodge: true,
    });
    queue = res.queue;
    p1 = { ...p1, hand: res.player1Hand, discard: res.player1Discard };
    p2 = { ...p2, hand: res.player2Hand, discard: res.player2Discard };
    endedEarly = res.battleEndedEarly;

    if (!res.queueReorderedStayAtIndex) {
      idx += 1;
    }
  }

  const finalRes = finalizeBattle(queue, p1, p2, endedEarly);
  const finalBotHand = perspectiveOwner === 'player1' ? finalRes.p1Hand : finalRes.p2Hand;
  const finalEnemyHand = perspectiveOwner === 'player1' ? finalRes.p2Hand : finalRes.p1Hand;

  const finalBotScore = evalCards(finalBotHand, finalEnemyHand);
  const finalEnemyScore = evalCards(finalEnemyHand, finalBotHand);

  const botDelta = finalBotScore - initialBotScore;
  const enemyLoss = initialEnemyScore - finalEnemyScore;

  // Massive bonus for winning immediately (emptying enemy hand) / huge penalty for losing
  let terminalBonus = 0;
  if (finalEnemyHand.length === 0 && finalBotHand.length > 0) terminalBonus += 120;
  if (finalBotHand.length === 0 && finalEnemyHand.length > 0) terminalBonus -= 140;

  return enemyLoss * 1.15 + botDelta + terminalBonus;
}

function estimateEnemyFatigueFromMemory(
  memory: BotMemory,
  enemyDiscardIds: Set<string>
): Record<string, number> {
  const fatigue: Record<string, number> = {};
  if (memory.enemyRecentRounds.length === 0) return fatigue;
  const latestRound = memory.enemyRecentRounds[memory.enemyRecentRounds.length - 1];
  for (const id of latestRound) {
    if (enemyDiscardIds.has(id)) continue;
    let streak = 1;
    for (let i = memory.enemyRecentRounds.length - 2; i >= 0; i -= 1) {
      if (memory.enemyRecentRounds[i].includes(id)) {
        streak += 1;
      } else {
        break;
      }
    }
    fatigue[id] = streak;
  }
  return fatigue;
}

/**
 * Simulates a full round between a candidate bot trio and a plausible enemy trio.
 */
function simulateTrioMatchup(
  bot: PlayerState,
  ctx: BotDecisionContext,
  botTrioIds: string[],
  enemyTrioIds: string[],
  roundNumber: number,
  maxRounds: number
): number {
  const botTrio = botTrioIds
    .map((id) => bot.hand.find((c) => c.id === id))
    .filter((c): c is CardDefinition => Boolean(c));
  const enemyTrio = enemyTrioIds
    .map((id) => getCardById(id))
    .filter((c): c is CardDefinition => Boolean(c));

  const botRemainingHand = bot.hand.filter((c) => !botTrioIds.includes(c.id));

  // Build an estimated remaining opponent hand matching the visible card count
  // without ever peeking at hidden cards in enemy.hand.
  const targetEnemyRemainingCount = Math.max(0, ctx.enemyHandCount - enemyTrio.length);
  const enemyTrioSet = new Set(enemyTrioIds);
  const enemyPool = ctx.enemyPossibleCards
    .filter((c) => !enemyTrioSet.has(c.id))
    .sort((a, b) => {
      const aKnown = ctx.enemyKnownAliveIds.has(a.id) ? 1 : 0;
      const bKnown = ctx.enemyKnownAliveIds.has(b.id) ? 1 : 0;
      if (bKnown !== aKnown) return bKnown - aKnown;
      return (
        getCardStrategicValue(b, bot.hand, roundNumber, maxRounds) -
        getCardStrategicValue(a, bot.hand, roundNumber, maxRounds)
      );
    });
  const enemyRemainingHand = enemyPool.slice(0, targetEnemyRemainingCount);

  const botFatigue = ctx.botFatigue;
  const enemyFatigue = estimateEnemyFatigueFromMemory(ctx.memory, ctx.enemyDiscardIds);

  const botSimState: PlayerState = {
    ...bot,
    hand: botRemainingHand,
    discard: [...bot.discard],
    fatigueByCardId: botFatigue,
  };
  const enemySimState: PlayerState = {
    id: bot.id === 'player1' ? 'player2' : 'player1',
    name: 'Enemy',
    side: ctx.enemySide,
    isBot: false,
    hand: enemyRemainingHand,
    discard: [...ctx.enemyDiscard],
    selectedCardIds: [],
    fatigueByCardId: enemyFatigue,
  };

  // In App.tsx, player1 is human and player2 is bot, but support either owner cleanly
  const isBotP1 = bot.id === 'player1';
  const p1Cards = isBotP1 ? botTrio : enemyTrio;
  const p2Cards = isBotP1 ? enemyTrio : botTrio;
  const p1State = isBotP1 ? botSimState : enemySimState;
  const p2State = isBotP1 ? enemySimState : botSimState;

  const queue = initializeBattleQueue(
    p1Cards,
    p2Cards,
    [],
    p1State.fatigueByCardId,
    p2State.fatigueByCardId
  );
  return runBattleSimulationFromIndex(
    0,
    queue,
    p1State,
    p2State,
    bot.id,
    undefined,
    roundNumber,
    maxRounds
  );
}

// ============================================================================
// Plausible Enemy Trio Generator (100% Fair — Never Peeks at enemy.hand)
// ============================================================================

function buildPlausibleEnemyTrios(ctx: BotDecisionContext): string[][] {
  const pool = ctx.enemyPossibleCards;
  const pickCount = Math.min(3, ctx.enemyHandCount);
  if (pickCount === 0 || pool.length === 0) return [];
  if (pool.length <= pickCount) return [pool.map((c) => c.id)];

  const trios: string[][] = [];
  const seen = new Set<string>();
  const addTrio = (ids: string[]) => {
    if (ids.length !== pickCount) return;
    const key = [...ids].sort().join('|');
    if (!seen.has(key)) {
      seen.add(key);
      trios.push(ids);
    }
  };

  // 1. Opponent's most recently played trio (if none of its cards died into discard)
  if (ctx.memory.enemyRecentRounds.length > 0) {
    const lastRound = ctx.memory.enemyRecentRounds[ctx.memory.enemyRecentRounds.length - 1];
    const availableLast = lastRound.filter((id) => ctx.enemyPossibleIds.has(id));
    if (availableLast.length === pickCount) {
      addTrio(availableLast);
    }
  }

  // 2. Opponent's historically most-played surviving cards
  const byHistory = [...pool].sort((a, b) => {
    const freqDiff =
      (ctx.memory.enemyPlayedCounts[b.id] ?? 0) - (ctx.memory.enemyPlayedCounts[a.id] ?? 0);
    if (freqDiff !== 0) return freqDiff;
    return getCardStrategicValue(b, ctx.bot.hand) - getCardStrategicValue(a, ctx.bot.hand);
  });
  addTrio(byHistory.slice(0, pickCount).map((c) => c.id));

  // 3. Opponent's highest-value probable threats (prioritizing confirmed alive cards)
  const byValue = [...pool].sort((a, b) => {
    const knownDiff =
      (ctx.enemyKnownAliveIds.has(b.id) ? 1 : 0) -
      (ctx.enemyKnownAliveIds.has(a.id) ? 1 : 0);
    if (knownDiff !== 0) return knownDiff;
    return (
      getCardStrategicValue(b, ctx.bot.hand, ctx.roundNumber, ctx.maxRounds) -
      getCardStrategicValue(a, ctx.bot.hand, ctx.roundNumber, ctx.maxRounds)
    );
  });
  addTrio(byValue.slice(0, pickCount).map((c) => c.id));

  // 4. Opponent's fastest initiative threats
  const bySpeed = [...pool].sort((a, b) => b.initiative - a.initiative);
  addTrio(bySpeed.slice(0, pickCount).map((c) => c.id));

  // 5. Opponent's faction-typical counter schemes from non-discarded faction pool
  const enemySchemes = getSchemesForSide(ctx.enemySide);
  for (const scheme of enemySchemes) {
    if (trios.length >= 6) break;
    const built: string[] = [];
    for (const slot of scheme.slots) {
      const found = slot.find((id) => ctx.enemyPossibleIds.has(id) && !built.includes(id));
      if (found) built.push(found);
    }
    if (built.length === pickCount) {
      addTrio(built);
    }
  }

  // 6. Ensure up to 5 diverse sample trios from possible pool
  let attempts = 0;
  while (trios.length < 5 && attempts < 12) {
    attempts += 1;
    const samplePool = [...pool];
    const chosen: string[] = [];
    while (chosen.length < pickCount && samplePool.length > 0) {
      const idx = Math.floor(Math.random() * samplePool.length);
      chosen.push(samplePool[idx].id);
      samplePool.splice(idx, 1);
    }
    addTrio(chosen);
  }

  return trios.slice(0, 6);
}

// ============================================================================
// Candidate Trio Construction (Schemes + Variations + Partial-Deck Combinations)
// ============================================================================

function isSituationallyUsableInSlot(
  cardId: string,
  chosenIds: Set<string>,
  ctx: BotDecisionContext
): boolean {
  if (cardId === 'necromancer' && ctx.botRevivableCount === 0) return false;
  if (cardId === 'conjurer') {
    const canSummon =
      (!ctx.botDiscardIds.has('imp') && !ctx.botHandIds.has('imp')) ||
      (!ctx.botDiscardIds.has('evil_spirit') && !ctx.botHandIds.has('evil_spirit'));
    if (!canSummon) return false;
  }
  if (cardId === 'old_wizard') {
    const remainingSpells = ctx.bot.hand.filter(
      (c) => c.type === 'magic' && !chosenIds.has(c.id)
    ).length;
    const hasSlowerSpellInTrio = Array.from(chosenIds).some((id) => {
      const def = getCardById(id);
      return Boolean(def && def.type === 'magic' && def.initiative < 99);
    });
    if (remainingSpells === 0 && !(hasSlowerSpellInTrio && ctx.enemyMagicShieldCount > 0)) {
      return false;
    }
  }
  if (
    (cardId === 'abnormal_lightning' || cardId === 'ball_lightning') &&
    ctx.enemyInherentArmoredCount === 0
  ) {
    return false;
  }
  if (
    cardId === 'dark_sapper' &&
    ctx.enemyInherentArmoredCount === 0 &&
    ctx.enemyLowRankCreatureCount === 0
  ) {
    return false;
  }
  if (cardId === 'energy_storm' && ctx.enemyHandCount === 0) {
    return false;
  }
  if (cardId === 'dark_veil' && ctx.enemyMagicCount === 0) {
    return false;
  }
  if (
    (cardId === 'hypnosis' || cardId === 'great_terror' || cardId === 'flashbang') &&
    (ctx.enemyHandCount === 0 || ctx.enemyCreatureCount === 0)
  ) {
    return false;
  }
  if (cardId === 'prayer' && ctx.enemyDodgeCount === 0) {
    return false;
  }
  if (
    cardId === 'priest' &&
    ctx.enemyDodgeCount === 0 &&
    ctx.enemyLowRankCreatureCount === 0
  ) {
    return false;
  }
  if (cardId === 'jammer') {
    const hasSlowEnemyMagic = ctx.enemyPossibleCards.some(
      (c) => c.type === 'magic' && c.initiative < 148
    );
    if (ctx.enemyDodgeCount === 0 && !hasSlowEnemyMagic) return false;
  }
  if (cardId === 'pickup_truck' && ctx.enemyLowMidCreatureCount === 0) {
    return false;
  }
  if (
    (cardId === 'jet_aviation' ||
      cardId === 'heli_aviation' ||
      cardId === 'drone_squad' ||
      cardId === 'natural_disaster' ||
      cardId === 'orbital_laser' ||
      cardId === 'siege_drone' ||
      cardId === 'cascade_breach' ||
      cardId === 'neuro_jammer') &&
    (ctx.enemyHandCount === 0 || ctx.enemyCreatureCount === 0)
  ) {
    return false;
  }
  if (cardId === 'quantum_constructor') {
    const canSummon =
      (!ctx.botDiscardIds.has('sapper_drone') && !ctx.botHandIds.has('sapper_drone') && !chosenIds.has('sapper_drone')) ||
      (!ctx.botDiscardIds.has('stealth_probe') && !ctx.botHandIds.has('stealth_probe') && !chosenIds.has('stealth_probe'));
    if (!canSummon) return false;
  }
  if (cardId === 'drop_beacon') {
    const canDrop =
      !ctx.botDiscardIds.has('combat_drones') &&
      !ctx.botHandIds.has('combat_drones') &&
      !chosenIds.has('combat_drones');
    if (!canDrop) return false;
  }
  if (cardId === 'spatial_shift') {
    const swapTargets = ctx.bot.hand.filter(
      (c) =>
        !chosenIds.has(c.id) &&
        c.type === 'creature' &&
        c.id !== 'evacuation' &&
        c.id !== 'spatial_shift'
    ).length;
    if (swapTargets === 0) return false;
  }
  if (cardId === 'gravity_pulse' && ctx.enemyDodgeCount === 0) {
    return false;
  }
  if (cardId === 'giant_hunter' && ctx.enemyHighRankCount === 0) {
    return false;
  }
  if (cardId === 'synthetic_infiltrator' && ctx.enemyMagicCount === 0) {
    return false;
  }
  if (cardId === 'emp_storm') {
    const hasCloakableAlly = ctx.bot.hand.some(
      (c) =>
        !chosenIds.has(c.id) &&
        c.id !== 'emp_storm' &&
        c.type === 'creature' &&
        (c.dodge ?? 0) === 0 &&
        c.initiative < 186
    );
    if (!hasCloakableAlly || ctx.enemyCreatureCount === 0) {
      return false;
    }
  }
  if (cardId === 'magnetic_anomaly' && (ctx.enemyHandCount === 0 || ctx.enemyCreatureCount === 0)) {
    return false;
  }
  return true;
}

function buildTrioFromScheme(
  scheme: TacticalScheme,
  ctx: BotDecisionContext,
  useVariantSlotOrder: boolean
): { cardIds: string[]; matchedSlots: number } | null {
  const chosenCards: CardDefinition[] = [];
  const chosenIds = new Set<string>();
  let matchedSlots = 0;

  for (const slotCandidates of scheme.slots) {
    const available = slotCandidates
      .filter(
        (id) =>
          ctx.botHandIds.has(id) &&
          !chosenIds.has(id) &&
          isSituationallyUsableInSlot(id, chosenIds, ctx)
      )
      .map((id) => ctx.bot.hand.find((c) => c.id === id)!)
      .filter(Boolean);

    if (available.length === 0) continue;

    // Pick top slot candidate, or 2nd candidate on variant pass to keep even the same scheme fresh!
    let picked = available[0];
    if (useVariantSlotOrder && available.length >= 2) {
      // Prefer a candidate that wasn't just played last round
      const freshAlt = available.slice(1).find((c) => !ctx.memory.lastBotCardIds.includes(c.id));
      picked = freshAlt ?? available[1];
    } else if (
      available.length >= 2 &&
      ctx.memory.lastBotCardIds.includes(available[0].id) &&
      !ctx.memory.lastBotCardIds.includes(available[1].id) &&
      Math.random() < 0.5
    ) {
      picked = available[1];
    }

    chosenCards.push(picked);
    chosenIds.add(picked.id);
    matchedSlots += 1;
  }

  if (matchedSlots < scheme.minMatchedSlots) {
    return null;
  }

  // Fill remaining slots (common in partial campaign decks or depleted hands) using synergy-aware filler
  const targetSize = Math.min(3, ctx.bot.hand.length);
  while (chosenCards.length < targetSize) {
    const remaining = ctx.bot.hand.filter((c) => !chosenIds.has(c.id));
    if (remaining.length === 0) break;
    remaining.sort(
      (a, b) => scoreFillerCard(b, chosenCards, ctx) - scoreFillerCard(a, chosenCards, ctx)
    );
    chosenCards.push(remaining[0]);
    chosenIds.add(remaining[0].id);
  }

  if (chosenCards.length < targetSize) return null;

  return {
    cardIds: chosenCards.map((c) => c.id),
    matchedSlots,
  };
}

function generateSmallHandCombinations(hand: CardDefinition[]): CardDefinition[][] {
  const combos: CardDefinition[][] = [];
  const n = hand.length;
  for (let i = 0; i < n; i += 1) {
    for (let j = i + 1; j < n; j += 1) {
      for (let k = j + 1; k < n; k += 1) {
        combos.push([hand[i], hand[j], hand[k]]);
      }
    }
  }
  return combos;
}

// ============================================================================
// Main Bot Card Selection Entry Point
// ============================================================================

export function selectBotDecision(
  bot: PlayerState,
  enemy: PlayerState,
  options?: BotSelectionOptions
): BotSelectionDecision {
  const hand = bot.hand;
  if (hand.length === 0) {
    return { cardIds: [] };
  }

  // 1. Respect scripted opening moves (e.g., Campaign Stage 1 Round 1)
  if (options?.forcedCardIds && options.forcedCardIds.length > 0) {
    const handIds = new Set(hand.map((c) => c.id));
    const availableForced = options.forcedCardIds.filter((id) => handIds.has(id));
    const needed = Math.min(3, hand.length);
    if (availableForced.length >= needed) {
      return {
        cardIds: availableForced.slice(0, needed),
        schemeId: 'scripted_opener',
      };
    }
  }

  // 2. If 3 or fewer cards remain, must play all of them
  if (hand.length <= 3) {
    return {
      cardIds: hand.map((c) => c.id),
      schemeId: 'all_in',
    };
  }

  const ctx = buildContext(bot, enemy, options);
  const schemes = getSchemesForSide(bot.side);
  const preferredSet = new Set(options?.preferredSchemes ?? []);

  // Build candidate trios from all viable schemes (primary + 1 variant per scheme)
  const candidateMap = new Map<string, CandidateTrio>();

  const registerCandidate = (
    cardIds: string[],
    schemeId: string,
    schemeScore: number
  ) => {
    const key = [...cardIds].sort().join('|');
    const cards = cardIds
      .map((id) => hand.find((c) => c.id === id))
      .filter((c): c is CardDefinition => Boolean(c));
    if (cards.length !== 3) return;

    const synergyScore = evaluateTrioSynergy(cards, ctx);
    const existing = candidateMap.get(key);
    if (!existing || schemeScore > existing.schemeScore) {
      candidateMap.set(key, {
        cardIds,
        schemeId,
        schemeScore,
        synergyScore,
        simScore: 0,
        totalScore: 0,
      });
    }
  };

  for (const scheme of schemes) {
    const baseEval = scheme.evaluate(ctx);
    if (baseEval <= -50) continue;

    const primary = buildTrioFromScheme(scheme, ctx, false);
    if (primary) {
      const slotCompletenessBonus = primary.matchedSlots === 3 ? 6 : 0;
      registerCandidate(primary.cardIds, scheme.id, baseEval + slotCompletenessBonus);
    }

    const variant = buildTrioFromScheme(scheme, ctx, true);
    if (variant) {
      const slotCompletenessBonus = variant.matchedSlots === 3 ? 4 : -2;
      registerCandidate(variant.cardIds, scheme.id, baseEval + slotCompletenessBonus);
    }
  }

  // For partial decks (Campaign Stages 1-3) or mid/late depleted hands (<= 7 cards),
  // also inspect all synergy-sound 3-card combos so the bot is never restricted on small pools!
  if (hand.length <= 7 || candidateMap.size < 4) {
    const combos =
      hand.length <= 7
        ? generateSmallHandCombinations(hand)
        : generateSmallHandCombinations(
            [...hand]
              .sort(
                (a, b) =>
                  getCardStrategicValue(b, ctx.enemyPossibleCards, ctx.roundNumber, ctx.maxRounds) -
                  getCardStrategicValue(a, ctx.enemyPossibleCards, ctx.roundNumber, ctx.maxRounds)
              )
              .slice(0, 7)
          );

    const scoredCombos = combos
      .map((combo) => {
        const syn = evaluateTrioSynergy(combo, ctx);
        const rawVal = combo.reduce(
          (sum, c) =>
            sum +
            getCardStrategicValue(
              c,
              ctx.enemyPossibleCards,
              ctx.roundNumber,
              ctx.maxRounds,
              ctx.botFatigue[c.id] ?? 0
            ),
          0
        );
        return { combo, preScore: rawVal + syn };
      })
      .sort((a, b) => b.preScore - a.preScore)
      .slice(0, 8);

    for (const item of scoredCombos) {
      registerCandidate(
        item.combo.map((c) => c.id),
        'adaptive_combo',
        56
      );
    }
  }

  const candidates = Array.from(candidateMap.values());
  if (candidates.length === 0) {
    // Ultimate safety fallback
    const top3 = [...hand]
      .sort(
        (a, b) =>
          getCardStrategicValue(b, ctx.enemyPossibleCards) -
          getCardStrategicValue(a, ctx.enemyPossibleCards)
      )
      .slice(0, 3)
      .map((c) => c.id);
    return { cardIds: top3, schemeId: 'fallback' };
  }

  // Build plausible enemy trios and run fast lookahead battle simulations
  const enemyTrios = buildPlausibleEnemyTrios(ctx);

  // Limit lookahead pool to top 10 pre-ranked candidates for guaranteed <2ms latency
  candidates.sort(
    (a, b) => b.schemeScore + b.synergyScore - (a.schemeScore + a.synergyScore)
  );
  const finalists = candidates.slice(0, 10);

  const smallHandFactor = hand.length <= 5 ? 0.45 : hand.length <= 7 ? 0.7 : 1.0;

  for (const cand of finalists) {
    let simTotal = 0;
    if (enemyTrios.length > 0) {
      for (const eTrio of enemyTrios) {
        simTotal += simulateTrioMatchup(
          bot,
          ctx,
          cand.cardIds,
          eTrio,
          ctx.roundNumber,
          ctx.maxRounds
        );
      }
      cand.simScore = simTotal / enemyTrios.length;
    }

    // Soft preference bonus for thematic campaign stages (never overrides strong tactics)
    const campaignBonus = preferredSet.has(cand.schemeId) ? 7 : 0;

    // Anti-repetition penalties so the bot rotates schemes and avoids A-B-A-B loops
    let repeatPenalty = 0;
    if (cand.schemeId !== 'adaptive_combo') {
      if (ctx.memory.lastSchemeId === cand.schemeId) {
        repeatPenalty += 22 * smallHandFactor;
      } else if (ctx.memory.recentSchemeIds.includes(cand.schemeId)) {
        repeatPenalty += 14 * smallHandFactor;
      }
    }

    const overlapCount = cand.cardIds.filter((id) =>
      ctx.memory.lastBotCardIds.includes(id)
    ).length;
    repeatPenalty += overlapCount * 6.5 * smallHandFactor;
    if (overlapCount === 3) {
      repeatPenalty += 10 * smallHandFactor; // Extra deterrent against exact 3/3 replay
    }

    cand.totalScore =
      cand.schemeScore * 0.45 +
      cand.simScore * 1.2 +
      cand.synergyScore * 0.45 +
      campaignBonus -
      repeatPenalty;
  }

  // Sort descending and pick via temperature-scaled softmax over top viable schemes
  finalists.sort((a, b) => b.totalScore - a.totalScore);
  const bestScore = finalists[0].totalScore;
  const isEndgame = ctx.roundNumber >= ctx.maxRounds - 1 || hand.length <= 4;
  const scoreWindow = isEndgame ? 11 : 21;
  const temperature = isEndgame ? 5.0 : 9.5;

  const topPool = finalists
    .filter((c) => bestScore - c.totalScore <= scoreWindow)
    .slice(0, 5);

  const weights = topPool.map((c) => Math.exp((c.totalScore - bestScore) / temperature));
  const weightSum = weights.reduce((s, w) => s + w, 0);

  let roll = Math.random() * weightSum;
  let selected = topPool[0];
  for (let i = 0; i < topPool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) {
      selected = topPool[i];
      break;
    }
  }

  return {
    cardIds: selected.cardIds,
    schemeId: selected.schemeId,
  };
}

/**
 * Backwards-compatible wrapper returning only the chosen card IDs.
 */
export function selectBotCards(
  bot: PlayerState,
  enemy: PlayerState,
  forcedCardIds?: string[],
  options?: Omit<BotSelectionOptions, 'forcedCardIds'>
): string[] {
  return selectBotDecision(bot, enemy, {
    ...options,
    forcedCardIds,
  }).cardIds;
}

// ============================================================================
// Live Battlefield Micro-AI (Exact Forward Simulation on Revealed Board!)
// ============================================================================

function buildSimulationPlayers(
  botOwner: 'player1' | 'player2',
  botState?: PlayerState,
  enemyState?: PlayerState,
  fallbackBotHand: CardDefinition[] = []
): { p1: PlayerState; p2: PlayerState } {
  const safeBot: PlayerState = botState ?? {
    id: botOwner,
    name: 'Bot',
    side: fallbackBotHand[0]?.side ?? 'dark_side',
    isBot: true,
    hand: fallbackBotHand,
    discard: [],
    selectedCardIds: [],
  };
  // Strip hidden enemy.hand contents — keep only public hand count via estimated faction pool
  const estimatedEnemyHand = enemyState
    ? buildPublicEnemyEstimate(enemyState).possibleCards.slice(0, enemyState.hand.length)
    : [];
  const safeEnemy: PlayerState = enemyState
    ? {
        ...enemyState,
        hand: estimatedEnemyHand,
        discard: [...enemyState.discard],
        selectedCardIds: [],
      }
    : {
        id: botOwner === 'player1' ? 'player2' : 'player1',
        name: 'Enemy',
        side: safeBot.side === 'dark_side' ? 'resistance' : 'dark_side',
        isBot: false,
        hand: [],
        discard: [],
        selectedCardIds: [],
      };
  return botOwner === 'player1'
    ? { p1: safeBot, p2: safeEnemy }
    : { p1: safeEnemy, p2: safeBot };
}

/**
 * General fallback replacement selector
 */
export function selectBotReplacementCard(botHand: CardDefinition[]): CardDefinition | undefined {
  if (botHand.length === 0) return undefined;
  const sorted = [...botHand].sort(
    (a, b) => b.rank + b.initiative / 50 - (a.rank + a.initiative / 50)
  );
  return sorted[0];
}

/**
 * Old Wizard (Старый колдун): simulates every spell in hand against the live battlefield
 * and picks the spell with the strongest battle swing — or keeps spells in hand if all are wasted.
 */
export function selectBotSpellCard(
  botHand: CardDefinition[],
  queue?: BattleCard[],
  currentCard?: BattleCard,
  botState?: PlayerState,
  enemyState?: PlayerState
): CardDefinition | undefined {
  const spells = botHand.filter((c) => c.type === 'magic');
  if (spells.length === 0) return undefined;

  if (!queue || !currentCard) {
    const sorted = [...spells].sort(
      (a, b) => b.rank + b.initiative / 50 - (a.rank + a.initiative / 50)
    );
    return sorted[0];
  }

  const currentIdx = queue.findIndex((c) => c.instanceId === currentCard.instanceId);
  if (currentIdx === -1) return spells[0];

  const { p1, p2 } = buildSimulationPlayers(currentCard.owner, botState, enemyState, botHand);

  // Baseline: do NOT swap (save spells in hand)
  const skipScore = runBattleSimulationFromIndex(
    currentIdx,
    queue,
    p1,
    p2,
    currentCard.owner,
    { replacementCard: undefined }
  );

  let bestSpell: CardDefinition | undefined = undefined;
  let bestScore = skipScore + 1.5; // Require genuine advantage over skipping to burn a single-use spell

  for (const spell of spells) {
    const score = runBattleSimulationFromIndex(
      currentIdx,
      queue,
      p1,
      p2,
      currentCard.owner,
      { replacementCard: spell }
    );
    if (score > bestScore) {
      bestScore = score;
      bestSpell = spell;
    }
  }

  return bestSpell;
}

/**
 * Cold Calculation (Холодный расчёт): simulates every creature/technology in hand
 * entering the revealed battlefield at init 169 and picks the highest-impact counter (or skips).
 */
export function selectBotColdCalculationCard(
  botHand: CardDefinition[],
  queue?: BattleCard[],
  currentCard?: BattleCard,
  botState?: PlayerState,
  enemyState?: PlayerState
): CardDefinition | undefined {
  const eligible = botHand.filter((c) => c.type === 'creature');
  if (eligible.length === 0) return undefined;

  if (!queue || !currentCard) {
    const pool = eligible.filter(
      (c) => c.id !== 'evacuation' && c.id !== 'medic' && c.id !== 'spatial_shift'
    );
    const finalPool = pool.length > 0 ? pool : eligible;
    const fatigueMap = botState?.fatigueByCardId ?? {};
    const sorted = [...finalPool].sort((a, b) => {
      const statsA = getFatiguedCardStats(a, fatigueMap[a.id] ?? 0);
      const statsB = getFatiguedCardStats(b, fatigueMap[b.id] ?? 0);
      const scoreA =
        statsA.rank * 3 +
        (a.armor ?? 0) * 10 +
        (a.id === 'war_robots' ||
        a.id === 'battle_church' ||
        a.id === 'army' ||
        a.id === 'orbital_knight' ||
        a.id === 'cyber_commander'
          ? 10
          : 0) +
        statsA.initiative / 80;
      const scoreB =
        statsB.rank * 3 +
        (b.armor ?? 0) * 10 +
        (b.id === 'war_robots' ||
        b.id === 'battle_church' ||
        b.id === 'army' ||
        b.id === 'orbital_knight' ||
        b.id === 'cyber_commander'
          ? 10
          : 0) +
        statsB.initiative / 80;
      return scoreB - scoreA;
    });
    return sorted[0];
  }

  const currentIdx = queue.findIndex((c) => c.instanceId === currentCard.instanceId);
  if (currentIdx === -1) return eligible[0];

  const { p1, p2 } = buildSimulationPlayers(currentCard.owner, botState, enemyState, botHand);

  // Baseline: Cold Calculation does nothing (still consumed as single-use, but avoids risking a unit)
  const skipScore = runBattleSimulationFromIndex(
    currentIdx,
    queue,
    p1,
    p2,
    currentCard.owner,
    { replacementCard: undefined }
  );

  let bestUnit: CardDefinition | undefined = undefined;
  let bestScore = skipScore;

  for (const unit of eligible) {
    const score = runBattleSimulationFromIndex(
      currentIdx,
      queue,
      p1,
      p2,
      currentCard.owner,
      { replacementCard: unit }
    );
    if (score > bestScore) {
      bestScore = score;
      bestUnit = unit;
    }
  }

  return bestUnit;
}

/**
 * Conjurer (Заклинатель): simulates Imp vs Evil Spirit on the live battlefield
 * to maximize enemy kills while keeping the summon alive to join hand.
 */
export function selectBotConjurerSummon(
  availableSummons: CardDefinition[],
  queue: BattleCard[],
  botOwner: 'player1' | 'player2',
  botState?: PlayerState,
  enemyState?: PlayerState
): CardDefinition | undefined {
  if (availableSummons.length === 0) return undefined;
  if (availableSummons.length === 1) return availableSummons[0];

  const conjurerIdx = queue.findIndex(
    (c) =>
      c.owner === botOwner &&
      (c.card.id === 'conjurer' || c.card.id === 'quantum_constructor') &&
      !c.hasActed &&
      !c.isDestroyed &&
      !c.isEvacuated
  );

  if (conjurerIdx !== -1) {
    const { p1, p2 } = buildSimulationPlayers(botOwner, botState, enemyState);
    let bestSummon = availableSummons[0];
    let bestScore = -Infinity;

    for (const summon of availableSummons) {
      const score = runBattleSimulationFromIndex(
        conjurerIdx,
        queue,
        p1,
        p2,
        botOwner,
        { chosenSummonCard: summon }
      );
      if (score > bestScore) {
        bestScore = score;
        bestSummon = summon;
      }
    }
    return bestSummon;
  }

  return pickFastSimulatedConjurer(availableSummons, queue, botOwner);
}

/**
 * Necromancer (Некромант): revives the creature (rank <= 6) from discard that best counters
 * the opponent's remaining hand (rather than blindly sorting by rank).
 */
export function selectBotReviveCard(
  botDiscard: CardDefinition[],
  botHand: CardDefinition[] = [],
  enemyState?: PlayerState
): CardDefinition | undefined {
  const eligible = botDiscard.filter(
    (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
  );
  if (eligible.length === 0) return undefined;

  const enemyPool = enemyState ? buildPublicEnemyEstimate(enemyState).possibleCards : [];
  const enemyHasArmored = enemyPool.some((c) => hasInherentArmor(c));
  const enemyHasWarRobots = enemyPool.some((c) => c.id === 'war_robots');
  const enemyHasFastKey = enemyPool.some(
    (c) => c.id === 'sniper' || c.id === 'engineer' || c.id === 'priest' || c.id === 'battle_church'
  );
  const botHasSpells = botHand.some((c) => c.type === 'magic');
  const summonsAvailable =
    !botDiscard.some((c) => c.id === 'imp') || !botDiscard.some((c) => c.id === 'evil_spirit');

  const scored = eligible.map((card) => {
    let score = getCardStrategicValue(card, enemyPool);
    if (card.id === 'dark_sapper' && enemyHasArmored) score += enemyHasWarRobots ? 10 : 6;
    if (card.id === 'vampire' && enemyPool.some((c) => c.type === 'creature' && c.rank <= 6)) {
      score += 8;
    }
    if (card.id === 'parasite' && enemyHasFastKey) score += 7;
    if (card.id === 'old_wizard') {
      if (!botHasSpells) score -= 12;
      else if (
        enemyPool.some(
          (c) =>
            c.id === 'progressive_science' ||
            c.id === 'engineer' ||
            c.id === 'scientist'
        )
      ) {
        score += 8;
      }
    }
    if (card.id === 'conjurer' && !summonsAvailable) score -= 14;
    return { card, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return scored[0].card;
}

/**
 * Evacuation (Эвакуация): simulates evacuating each allied unit vs doing nothing.
 * Saves allies threatened by unacted enemy sweepers (whether already acted or about to die before acting)
 * and skips when no ally is in real danger!
 */
export function selectBotEvacuateCard(
  queue: BattleCard[],
  botOwner: 'player1' | 'player2',
  sourceInstanceId?: string,
  botState?: PlayerState,
  enemyState?: PlayerState
): CardDefinition | undefined {
  const alliedTargets = queue.filter(
    (c) =>
      c.owner === botOwner &&
      !c.isDestroyed &&
      !c.isEvacuated &&
      c.card.id !== 'evacuation' &&
      c.instanceId !== sourceInstanceId &&
      c.card.type === 'creature'
  );
  if (alliedTargets.length === 0) return undefined;

  const evacIdx = queue.findIndex((c) =>
    sourceInstanceId
      ? c.instanceId === sourceInstanceId
      : c.owner === botOwner && c.card.id === 'evacuation' && !c.hasActed
  );

  if (evacIdx !== -1) {
    const { p1, p2 } = buildSimulationPlayers(botOwner, botState, enemyState);
    const skipScore = runBattleSimulationFromIndex(
      evacIdx,
      queue,
      p1,
      p2,
      botOwner,
      { chosenEvacuateCard: null }
    );

    let bestTarget: CardDefinition | undefined = undefined;
    // Slight preference for skipping if outcome is identical (avoid pointless evacuations)
    let bestScore = skipScore + 0.5;

    for (const ally of alliedTargets) {
      const score = runBattleSimulationFromIndex(
        evacIdx,
        queue,
        p1,
        p2,
        botOwner,
        { chosenEvacuateCard: ally.card }
      );
      if (score > bestScore) {
        bestScore = score;
        bestTarget = ally.card;
      }
    }

    return bestTarget;
  }

  // Fallback if index not found
  const actedAllies = alliedTargets.filter((c) => c.hasActed);
  if (actedAllies.length > 0) {
    actedAllies.sort((a, b) => b.currentRank - a.currentRank);
    return actedAllies[0].card;
  }
  return undefined;
}

import {
  BattleCard,
  BattleFormat,
  BotMemory,
  CardDefinition,
  CardSide,
  DefeatReason,
  PlayerState,
} from '../types/game';
import { getCardById, getCardsBySide } from '../data/cards';
import { CUSTOM_DECK_SIZE, getRandomDeckCards } from '../data/decks';
import {
  executeCardTurn,
  finalizeBattle,
  getAvailableSummonOptions,
  initializeBattleQueue,
  updatePlayerFatigueAfterBattle,
} from './effectProcessor';
import {
  createInitialBotMemory,
  recordBotDecision,
  recordEnemyPlayedCards,
  selectBotColdCalculationCard,
  selectBotConjurerSummon,
  selectBotDecision,
  selectBotEvacuateCard,
  selectBotReviveCard,
  selectBotSpellCard,
} from './botAi';

export const EMULATOR_MATCHES_PER_MODE = 1000;
export const EMULATOR_MAX_ROUNDS = 12;

export type EmulatorSelectionMode = 'bot' | 'random';

export interface ComboCardSurvivalStat {
  cardId: string;
  cardName: string;
  survivedRounds: number;
  survivalRate: number;
}

export interface ComboStatRow {
  key: string;
  cardIds: string[];
  cardNames: string[];
  side: CardSide;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  matchesDrawn: number;
  roundsUsed: number;
  winRate: number;
  avgSurvivorsPerRound: number;
  survivorStats: ComboCardSurvivalStat[];
}

export interface ModeRaceStats {
  format: BattleFormat;
  label: string;
  matches: number;
  resistanceMatches: number;
  darkSideMatches: number;
  cyberAliensMatches: number;
  resistanceWins: number;
  darkSideWins: number;
  cyberAliensWins: number;
  draws: number;
  resistanceWinRate: number;
  darkSideWinRate: number;
  cyberAliensWinRate: number;
  drawRate: number;
  emptyHandWins: number;
  turnLimitWins: number;
  avgRounds: number;
  totalRounds: number;
}

export interface EmulatorStatsReport {
  matchesPerMode: number;
  totalMatches: number;
  selectionMode: EmulatorSelectionMode;
  durationMs: number;
  modes: Record<BattleFormat, ModeRaceStats>;
  overall: ModeRaceStats;
  topCombosByScope: Record<
    'all' | BattleFormat,
    {
      minMatchesApplied: Record<CardSide, number>;
      resistance: ComboStatRow[];
      dark_side: ComboStatRow[];
      cyber_aliens: ComboStatRow[];
    }
  >;
}

export interface EmulatorProgress {
  completed: number;
  total: number;
  currentFormat: BattleFormat;
}

interface MatchComboEntry {
  roundsUsed: number;
  survivorCounts: Record<string, number>;
}

interface HeadlessMatchResult {
  format: BattleFormat;
  p1Side: CardSide;
  p2Side: CardSide;
  winnerSide: CardSide | 'draw';
  reason: DefeatReason;
  roundsPlayed: number;
  playedTrios: Record<CardSide, Map<string, MatchComboEntry>>;
}

interface MutableComboAccumulator {
  key: string;
  cardIds: string[];
  side: CardSide;
  matchesPlayed: number;
  matchesWon: number;
  matchesLost: number;
  matchesDrawn: number;
  roundsUsed: number;
  survivorCounts: Record<string, number>;
}

function isNonActingCard(card: BattleCard | undefined): boolean {
  return Boolean(
    card && (card.isDestroyed || card.isDisabled || card.isCancelled || card.isEvacuated)
  );
}

function pickRandomCardIds(hand: CardDefinition[], count: number): string[] {
  const pool = hand.map((c) => c.id);
  for (let i = pool.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, Math.min(count, pool.length));
}

function resolveInteractiveChoices(
  actor: BattleCard,
  queue: BattleCard[],
  ownerState: PlayerState,
  enemyState: PlayerState,
  selectionMode: EmulatorSelectionMode
): {
  replacementCard?: CardDefinition;
  chosenReviveCard?: CardDefinition | null;
  chosenEvacuateCard?: CardDefinition | null;
  chosenSummonCard?: CardDefinition | null;
} {
  if (actor.isDestroyed || actor.isDisabled || actor.isCancelled || actor.isEvacuated) {
    return {};
  }

  if (actor.card.id === 'seer' || actor.card.id === 'artillerist') {
    return {
      replacementCard: getCardById('artillery'),
    };
  }

  if (actor.card.id === 'old_wizard') {
    const availableSpells = ownerState.hand.filter((c) => c.type === 'magic');
    if (availableSpells.length === 0) return {};
    if (selectionMode === 'random') {
      const idx = Math.floor(Math.random() * availableSpells.length);
      return { replacementCard: availableSpells[idx] };
    }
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
    if (selectionMode === 'random') {
      const idx = Math.floor(Math.random() * eligibleCreatures.length);
      return { chosenReviveCard: eligibleCreatures[idx] };
    }
    const chosen = selectBotReviveCard(ownerState.discard, ownerState.hand, enemyState);
    return { chosenReviveCard: chosen ?? null };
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
    if (selectionMode === 'random') {
      const idx = Math.floor(Math.random() * (eligibleTargets.length + 1));
      return {
        chosenEvacuateCard: idx < eligibleTargets.length ? eligibleTargets[idx].card : null,
      };
    }
    const chosen = selectBotEvacuateCard(
      queue,
      actor.owner,
      actor.instanceId,
      ownerState,
      enemyState
    );
    return { chosenEvacuateCard: chosen ?? null };
  }

  if (actor.card.id === 'cold_calculation' || actor.card.id === 'spatial_shift') {
    const eligibleUnits = ownerState.hand.filter((c) => c.type === 'creature');
    if (eligibleUnits.length === 0) return {};
    if (selectionMode === 'random') {
      const idx = Math.floor(Math.random() * eligibleUnits.length);
      return { replacementCard: eligibleUnits[idx] };
    }
    const chosen = selectBotColdCalculationCard(
      ownerState.hand,
      queue,
      actor,
      ownerState,
      enemyState
    );
    return { replacementCard: chosen };
  }

  if (actor.card.id === 'conjurer' || actor.card.id === 'quantum_constructor') {
    const summonPool =
      actor.card.id === 'quantum_constructor'
        ? ['sapper_drone', 'stealth_probe']
        : ['imp', 'evil_spirit'];
    const availableSummons = getAvailableSummonOptions(
      summonPool,
      actor.owner,
      queue,
      ownerState.discard
    );
    if (availableSummons.length === 0) return { chosenSummonCard: null };
    if (selectionMode === 'random') {
      const idx = Math.floor(Math.random() * availableSummons.length);
      return { chosenSummonCard: availableSummons[idx] };
    }
    const chosen = selectBotConjurerSummon(
      availableSummons,
      queue,
      actor.owner,
      ownerState,
      enemyState
    );
    return { chosenSummonCard: chosen ?? null };
  }

  return {};
}

const SIDE_LABELS: Record<CardSide, string> = {
  resistance: 'Сопротивление (Бот)',
  dark_side: 'Тёмная сторона (Бот)',
  cyber_aliens: 'Киберпришельцы (Бот)',
};

export function runSingleHeadlessMatch(
  format: BattleFormat,
  selectionMode: EmulatorSelectionMode = 'bot',
  maxRounds: number = EMULATOR_MAX_ROUNDS,
  p1Side: CardSide = 'resistance',
  p2Side: CardSide = 'dark_side'
): HeadlessMatchResult {
  const p1InitialCards =
    format === 'custom_15'
      ? getRandomDeckCards(p1Side, CUSTOM_DECK_SIZE)
      : getCardsBySide(p1Side);
  const p2InitialCards =
    format === 'custom_15'
      ? getRandomDeckCards(p2Side, CUSTOM_DECK_SIZE)
      : getCardsBySide(p2Side);

  let player1: PlayerState = {
    id: 'player1',
    name: SIDE_LABELS[p1Side],
    side: p1Side,
    isBot: true,
    hand: p1InitialCards.map((c) => ({ ...c })),
    discard: [],
    selectedCardIds: [],
    fatigueByCardId: {},
  };

  let player2: PlayerState = {
    id: 'player2',
    name: SIDE_LABELS[p2Side],
    side: p2Side,
    isBot: true,
    hand: p2InitialCards.map((c) => ({ ...c })),
    discard: [],
    selectedCardIds: [],
    fatigueByCardId: {},
  };

  let p1Memory: BotMemory = createInitialBotMemory();
  let p2Memory: BotMemory = createInitialBotMemory();

  const playedTrios: Record<CardSide, Map<string, MatchComboEntry>> = {
    resistance: new Map<string, MatchComboEntry>(),
    dark_side: new Map<string, MatchComboEntry>(),
    cyber_aliens: new Map<string, MatchComboEntry>(),
  };

  let roundsPlayed = 0;

  for (let round = 1; round <= maxRounds; round += 1) {
    roundsPlayed = round;

    let p1SelectedIds: string[];
    let p2SelectedIds: string[];

    if (selectionMode === 'random') {
      p1SelectedIds = pickRandomCardIds(player1.hand, 3);
      p2SelectedIds = pickRandomCardIds(player2.hand, 3);
    } else {
      const p1Decision = selectBotDecision(player1, player2, {
        roundNumber: round,
        maxRounds,
        memory: p1Memory,
      });
      const p2Decision = selectBotDecision(player2, player1, {
        roundNumber: round,
        maxRounds,
        memory: p2Memory,
      });

      p1SelectedIds = p1Decision.cardIds;
      p2SelectedIds = p2Decision.cardIds;

      p1Memory = recordBotDecision(p1Memory, p1Decision);
      p2Memory = recordBotDecision(p2Memory, p2Decision);
      p1Memory = recordEnemyPlayedCards(p1Memory, p2SelectedIds);
      p2Memory = recordEnemyPlayedCards(p2Memory, p1SelectedIds);
    }

    const p1Cards = p1SelectedIds
      .map((id) => player1.hand.find((c) => c.id === id))
      .filter((c): c is CardDefinition => Boolean(c));
    const p2Cards = p2SelectedIds
      .map((id) => player2.hand.find((c) => c.id === id))
      .filter((c): c is CardDefinition => Boolean(c));

    const p1SelectedSet = new Set(p1SelectedIds);
    const p2SelectedSet = new Set(p2SelectedIds);

    player1 = {
      ...player1,
      hand: player1.hand.filter((c) => !p1SelectedSet.has(c.id)),
      selectedCardIds: [],
    };
    player2 = {
      ...player2,
      hand: player2.hand.filter((c) => !p2SelectedSet.has(c.id)),
      selectedCardIds: [],
    };

    let queue = initializeBattleQueue(
      p1Cards,
      p2Cards,
      [],
      player1.fatigueByCardId,
      player2.fatigueByCardId
    );
    let turnIndex = 0;
    let endedEarly = false;
    let safetySteps = 0;

    while (!endedEarly && turnIndex < queue.length && safetySteps < 60) {
      safetySteps += 1;
      const actor = queue[turnIndex];
      if (!actor) break;

      const ownerState = actor.owner === 'player1' ? player1 : player2;
      const enemyState = actor.owner === 'player1' ? player2 : player1;
      const choices = resolveInteractiveChoices(
        actor,
        queue,
        ownerState,
        enemyState,
        selectionMode
      );

      const stepRes = executeCardTurn(
        turnIndex,
        queue,
        player1,
        player2,
        choices.replacementCard,
        choices.chosenReviveCard,
        choices.chosenEvacuateCard,
        choices.chosenSummonCard
      );

      queue = stepRes.queue;
      player1 = { ...player1, hand: stepRes.player1Hand, discard: stepRes.player1Discard };
      player2 = { ...player2, hand: stepRes.player2Hand, discard: stepRes.player2Discard };
      endedEarly = stepRes.battleEndedEarly;

      turnIndex = stepRes.queueReorderedStayAtIndex ? turnIndex : turnIndex + 1;

      while (!endedEarly && turnIndex < queue.length && isNonActingCard(queue[turnIndex])) {
        const skipRes = executeCardTurn(turnIndex, queue, player1, player2);
        queue = skipRes.queue;
        player1 = { ...player1, hand: skipRes.player1Hand, discard: skipRes.player1Discard };
        player2 = { ...player2, hand: skipRes.player2Hand, discard: skipRes.player2Discard };
        endedEarly = skipRes.battleEndedEarly;
        turnIndex += 1;
      }
    }

    const roundEnd = finalizeBattle(queue, player1, player2, endedEarly);
    const nextP1Fatigue = updatePlayerFatigueAfterBattle(
      roundEnd.p1Hand,
      queue,
      'player1',
      player1.fatigueByCardId
    );
    const nextP2Fatigue = updatePlayerFatigueAfterBattle(
      roundEnd.p2Hand,
      queue,
      'player2',
      player2.fatigueByCardId
    );
    player1 = {
      ...player1,
      hand: roundEnd.p1Hand,
      discard: roundEnd.p1Discard,
      fatigueByCardId: nextP1Fatigue,
    };
    player2 = {
      ...player2,
      hand: roundEnd.p2Hand,
      discard: roundEnd.p2Discard,
      fatigueByCardId: nextP2Fatigue,
    };

    if (p1SelectedIds.length === 3) {
      const key = [...p1SelectedIds].sort().join('|');
      const endHandSet = new Set(player1.hand.map((c) => c.id));
      const existing = playedTrios[p1Side].get(key) ?? {
        roundsUsed: 0,
        survivorCounts: {},
      };
      existing.roundsUsed += 1;
      for (const id of p1SelectedIds) {
        if (endHandSet.has(id)) {
          existing.survivorCounts[id] = (existing.survivorCounts[id] ?? 0) + 1;
        }
      }
      playedTrios[p1Side].set(key, existing);
    }

    if (p2SelectedIds.length === 3) {
      const key = [...p2SelectedIds].sort().join('|');
      const endHandSet = new Set(player2.hand.map((c) => c.id));
      const existing = playedTrios[p2Side].get(key) ?? {
        roundsUsed: 0,
        survivorCounts: {},
      };
      existing.roundsUsed += 1;
      for (const id of p2SelectedIds) {
        if (endHandSet.has(id)) {
          existing.survivorCounts[id] = (existing.survivorCounts[id] ?? 0) + 1;
        }
      }
      playedTrios[p2Side].set(key, existing);
    }

    const p1Count = player1.hand.length;
    const p2Count = player2.hand.length;

    if (p1Count === 0 && p2Count === 0) {
      return {
        format,
        p1Side,
        p2Side,
        winnerSide: 'draw',
        reason: 'empty_hand',
        roundsPlayed,
        playedTrios,
      };
    }
    if (p1Count === 0) {
      return {
        format,
        p1Side,
        p2Side,
        winnerSide: p2Side,
        reason: 'empty_hand',
        roundsPlayed,
        playedTrios,
      };
    }
    if (p2Count === 0) {
      return {
        format,
        p1Side,
        p2Side,
        winnerSide: p1Side,
        reason: 'empty_hand',
        roundsPlayed,
        playedTrios,
      };
    }

    if (round >= maxRounds) {
      const winnerSide: CardSide | 'draw' =
        p1Count > p2Count ? p1Side : p2Count > p1Count ? p2Side : 'draw';
      return {
        format,
        p1Side,
        p2Side,
        winnerSide,
        reason: 'turn_limit',
        roundsPlayed,
        playedTrios,
      };
    }
  }

  return {
    format,
    p1Side,
    p2Side,
    winnerSide: 'draw',
    reason: 'turn_limit',
    roundsPlayed,
    playedTrios,
  };
}

function createEmptyModeStats(format: BattleFormat, label: string): ModeRaceStats {
  return {
    format,
    label,
    matches: 0,
    resistanceMatches: 0,
    darkSideMatches: 0,
    cyberAliensMatches: 0,
    resistanceWins: 0,
    darkSideWins: 0,
    cyberAliensWins: 0,
    draws: 0,
    resistanceWinRate: 0,
    darkSideWinRate: 0,
    cyberAliensWinRate: 0,
    drawRate: 0,
    emptyHandWins: 0,
    turnLimitWins: 0,
    avgRounds: 0,
    totalRounds: 0,
  };
}

function finalizeModeStats(stats: ModeRaceStats): ModeRaceStats {
  const m = stats.matches;
  if (m === 0) return stats;
  return {
    ...stats,
    resistanceWinRate:
      stats.resistanceMatches > 0 ? (stats.resistanceWins / stats.resistanceMatches) * 100 : 0,
    darkSideWinRate:
      stats.darkSideMatches > 0 ? (stats.darkSideWins / stats.darkSideMatches) * 100 : 0,
    cyberAliensWinRate:
      stats.cyberAliensMatches > 0 ? (stats.cyberAliensWins / stats.cyberAliensMatches) * 100 : 0,
    drawRate: (stats.draws / m) * 100,
    avgRounds: stats.totalRounds / m,
  };
}

function applyMatchToModeStats(stats: ModeRaceStats, match: HeadlessMatchResult): void {
  stats.matches += 1;
  stats.totalRounds += match.roundsPlayed;
  if (match.p1Side === 'resistance' || match.p2Side === 'resistance') {
    stats.resistanceMatches += 1;
  }
  if (match.p1Side === 'dark_side' || match.p2Side === 'dark_side') {
    stats.darkSideMatches += 1;
  }
  if (match.p1Side === 'cyber_aliens' || match.p2Side === 'cyber_aliens') {
    stats.cyberAliensMatches += 1;
  }

  if (match.winnerSide === 'resistance') {
    stats.resistanceWins += 1;
  } else if (match.winnerSide === 'dark_side') {
    stats.darkSideWins += 1;
  } else if (match.winnerSide === 'cyber_aliens') {
    stats.cyberAliensWins += 1;
  } else {
    stats.draws += 1;
  }
  if (match.reason === 'empty_hand') {
    stats.emptyHandWins += 1;
  } else if (match.reason === 'turn_limit') {
    stats.turnLimitWins += 1;
  }
}

function recordMatchCombos(
  map: Map<string, MutableComboAccumulator>,
  side: CardSide,
  match: HeadlessMatchResult
): void {
  if (match.p1Side !== side && match.p2Side !== side) return;
  const played = match.playedTrios[side];
  for (const [key, comboEntry] of played.entries()) {
    let entry = map.get(key);
    if (!entry) {
      const cardIds = key.split('|');
      const survivorCounts: Record<string, number> = {};
      for (const id of cardIds) {
        survivorCounts[id] = 0;
      }
      entry = {
        key,
        cardIds,
        side,
        matchesPlayed: 0,
        matchesWon: 0,
        matchesLost: 0,
        matchesDrawn: 0,
        roundsUsed: 0,
        survivorCounts,
      };
      map.set(key, entry);
    }
    entry.matchesPlayed += 1;
    entry.roundsUsed += comboEntry.roundsUsed;
    for (const [id, survived] of Object.entries(comboEntry.survivorCounts)) {
      entry.survivorCounts[id] = (entry.survivorCounts[id] ?? 0) + survived;
    }
    if (match.winnerSide === side) {
      entry.matchesWon += 1;
    } else if (match.winnerSide === 'draw') {
      entry.matchesDrawn += 1;
    } else {
      entry.matchesLost += 1;
    }
  }
}

function extractTopCombos(
  map: Map<string, MutableComboAccumulator>,
  limit = 10
): { rows: ComboStatRow[]; minMatchesApplied: number } {
  const allEntries = Array.from(map.values());
  if (allEntries.length === 0) {
    return { rows: [], minMatchesApplied: 1 };
  }

  let minMatches = 1;
  for (const threshold of [10, 5, 3, 2, 1]) {
    const qualifying = allEntries.filter((e) => e.matchesPlayed >= threshold);
    if (qualifying.length >= Math.min(limit, allEntries.length) || threshold === 1) {
      minMatches = threshold;
      break;
    }
  }

  const rows: ComboStatRow[] = allEntries
    .filter((e) => e.matchesPlayed >= minMatches)
    .map((e) => {
      const survivorStats: ComboCardSurvivalStat[] = e.cardIds
        .map((id) => {
          const survivedRounds = e.survivorCounts[id] ?? 0;
          return {
            cardId: id,
            cardName: getCardById(id)?.name ?? id,
            survivedRounds,
            survivalRate: e.roundsUsed > 0 ? (survivedRounds / e.roundsUsed) * 100 : 0,
          };
        })
        .sort((a, b) => b.survivedRounds - a.survivedRounds);

      const totalSurvived = survivorStats.reduce((sum, s) => sum + s.survivedRounds, 0);

      return {
        key: e.key,
        cardIds: e.cardIds,
        cardNames: e.cardIds.map((id) => getCardById(id)?.name ?? id),
        side: e.side,
        matchesPlayed: e.matchesPlayed,
        matchesWon: e.matchesWon,
        matchesLost: e.matchesLost,
        matchesDrawn: e.matchesDrawn,
        roundsUsed: e.roundsUsed,
        winRate: e.matchesPlayed > 0 ? (e.matchesWon / e.matchesPlayed) * 100 : 0,
        avgSurvivorsPerRound: e.roundsUsed > 0 ? totalSurvived / e.roundsUsed : 0,
        survivorStats,
      };
    })
    .sort((a, b) => {
      if (Math.abs(b.winRate - a.winRate) > 0.001) {
        return b.winRate - a.winRate;
      }
      if (b.matchesWon !== a.matchesWon) {
        return b.matchesWon - a.matchesWon;
      }
      if (b.matchesPlayed !== a.matchesPlayed) {
        return b.matchesPlayed - a.matchesPlayed;
      }
      return b.roundsUsed - a.roundsUsed;
    })
    .slice(0, limit);

  return { rows, minMatchesApplied: minMatches };
}

function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export async function runEmulatorSuite(options?: {
  matchesPerMode?: number;
  selectionMode?: EmulatorSelectionMode;
  onProgress?: (progress: EmulatorProgress) => void;
  signal?: AbortSignal;
}): Promise<EmulatorStatsReport> {
  const matchesPerMode = options?.matchesPerMode ?? EMULATOR_MATCHES_PER_MODE;
  const selectionMode = options?.selectionMode ?? 'bot';
  const totalMatches = matchesPerMode * 2;
  const startedAt = performance.now();

  const battleModeStats = createEmptyModeStats('custom_15', 'Битва (15×15, случайные карты)');
  const chaosModeStats = createEmptyModeStats('all_cards', 'Куча-мала (22×22, все карты)');
  const overallStats = createEmptyModeStats('all_cards', 'Итого (оба режима)');

  const comboMaps: Record<
    'all' | BattleFormat,
    Record<CardSide, Map<string, MutableComboAccumulator>>
  > = {
    all: {
      resistance: new Map(),
      dark_side: new Map(),
      cyber_aliens: new Map(),
    },
    custom_15: {
      resistance: new Map(),
      dark_side: new Map(),
      cyber_aliens: new Map(),
    },
    all_cards: {
      resistance: new Map(),
      dark_side: new Map(),
      cyber_aliens: new Map(),
    },
  };

  const racePairings: Array<[CardSide, CardSide]> = [
    ['resistance', 'dark_side'],
    ['dark_side', 'resistance'],
    ['resistance', 'cyber_aliens'],
    ['cyber_aliens', 'resistance'],
    ['dark_side', 'cyber_aliens'],
    ['cyber_aliens', 'dark_side'],
  ];

  let completed = 0;
  let lastYieldAt = performance.now();
  const YIELD_INTERVAL_MS = 24;
  const schedule: BattleFormat[] = ['custom_15', 'all_cards'];

  for (const format of schedule) {
    const modeStats = format === 'custom_15' ? battleModeStats : chaosModeStats;
    for (let i = 0; i < matchesPerMode; i += 1) {
      if (options?.signal?.aborted) {
        throw new DOMException('Emulation aborted', 'AbortError');
      }

      const [p1Side, p2Side] = racePairings[i % racePairings.length];
      const match = runSingleHeadlessMatch(format, selectionMode, EMULATOR_MAX_ROUNDS, p1Side, p2Side);
      applyMatchToModeStats(modeStats, match);
      applyMatchToModeStats(overallStats, match);

      recordMatchCombos(comboMaps[format].resistance, 'resistance', match);
      recordMatchCombos(comboMaps[format].dark_side, 'dark_side', match);
      recordMatchCombos(comboMaps[format].cyber_aliens, 'cyber_aliens', match);
      recordMatchCombos(comboMaps.all.resistance, 'resistance', match);
      recordMatchCombos(comboMaps.all.dark_side, 'dark_side', match);
      recordMatchCombos(comboMaps.all.cyber_aliens, 'cyber_aliens', match);

      completed += 1;
      const now = performance.now();
      if (now - lastYieldAt >= YIELD_INTERVAL_MS || completed === totalMatches) {
        options?.onProgress?.({
          completed,
          total: totalMatches,
          currentFormat: format,
        });
        await yieldToBrowser();
        lastYieldAt = performance.now();
      }
    }
  }

  const durationMs = Math.round(performance.now() - startedAt);

  const buildScopeCombos = (scope: 'all' | BattleFormat) => {
    const res = extractTopCombos(comboMaps[scope].resistance, 10);
    const ds = extractTopCombos(comboMaps[scope].dark_side, 10);
    const ca = extractTopCombos(comboMaps[scope].cyber_aliens, 10);
    return {
      minMatchesApplied: {
        resistance: res.minMatchesApplied,
        dark_side: ds.minMatchesApplied,
        cyber_aliens: ca.minMatchesApplied,
      },
      resistance: res.rows,
      dark_side: ds.rows,
      cyber_aliens: ca.rows,
    };
  };

  return {
    matchesPerMode,
    totalMatches,
    selectionMode,
    durationMs,
    modes: {
      custom_15: finalizeModeStats(battleModeStats),
      all_cards: finalizeModeStats(chaosModeStats),
    },
    overall: finalizeModeStats(overallStats),
    topCombosByScope: {
      all: buildScopeCombos('all'),
      custom_15: buildScopeCombos('custom_15'),
      all_cards: buildScopeCombos('all_cards'),
    },
  };
}

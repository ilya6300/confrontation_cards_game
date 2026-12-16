import type { Server as HttpServer } from 'node:http';
import { WebSocketServer, WebSocket } from 'ws';
import { verifySessionToken } from './auth';
import {
  buildUserOnlineCards,
  getAccountBundle,
  recordOnlineBattleForUser,
  saveOnlineMatchRecord,
  type AccountBundle,
} from './accountService';
import type {
  BattleCard,
  BattleFormat,
  CardDefinition,
  CardSide,
  LogEntry,
  PlayerState,
} from '../src/types/game';
import { getCardById } from '../src/data/cards';
import { getCardStyleState } from '../src/utils/economy';
import { withCardInitiativeTier } from '../src/data/cards';
import {
  createLogEntry,
  executeCardTurn,
  finalizeBattle,
  getAvailableSummonOptions,
  initializeBattleQueue,
  updatePlayerFatigueAfterBattle,
} from '../src/engine/effectProcessor';
import type { ProfileAvatarId, ProfileFrameId } from '../src/utils/profile';
import type { BattleEconomyRewardSummary, LevelUpRewardSummary } from '../src/utils/economy';

const MAX_BATTLE_ROUNDS = 12;
const ROOM_CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SIDE_NAMES: Record<CardSide, string> = {
  resistance: 'Сопротивление',
  dark_side: 'Тёмная сторона',
  cyber_aliens: 'Киберпришельцы',
};

export interface OnlinePlayerSummary {
  userId: string;
  nickname: string;
  level: number;
  avatarId: ProfileAvatarId;
  frameId: ProfileFrameId;
  equippedPetId: string | null;
  equippedArenaId: string;
  side: CardSide;
  ready: boolean;
  connected: boolean;
}

export type OnlinePendingModalKind =
  | 'wizard'
  | 'necromancer'
  | 'evacuation'
  | 'cold_calc'
  | 'conjurer';

export interface OnlinePendingChoice {
  owner: 'player1' | 'player2';
  instanceId: string;
  cardId: string;
  modalKind: OnlinePendingModalKind;
  options: CardDefinition[];
}

export interface OnlineBattleSnapshot {
  phase: 'selecting' | 'battle_resolving' | 'battle_ended' | 'game_over';
  roundNumber: number;
  myRole: 'player1' | 'player2';
  p1: {
    name: string;
    side: CardSide;
    hand: CardDefinition[];
    discard: CardDefinition[];
    selectedCardIds: string[];
    fatigueByCardId: Record<string, number>;
    lockedIn: boolean;
    nextRoundReady: boolean;
    handCount: number;
  };
  p2: {
    name: string;
    side: CardSide;
    hand: CardDefinition[];
    discard: CardDefinition[];
    selectedCardIds: string[];
    fatigueByCardId: Record<string, number>;
    lockedIn: boolean;
    nextRoundReady: boolean;
    handCount: number;
  };
  activeBattleQueue: BattleCard[];
  currentTurnIndex: number;
  battleLog: LogEntry[];
  winner: 'player1' | 'player2' | null;
  defeatReason?: 'empty_hand' | 'turn_limit' | 'surrender';
  finalCardCounts?: { player1: number; player2: number };
  pendingChoice: OnlinePendingChoice | null;
}

export interface OnlineRoomView {
  roomCode: string;
  format: BattleFormat;
  status: 'lobby' | 'playing' | 'finished';
  myRole: 'player1' | 'player2';
  players: {
    player1: OnlinePlayerSummary | null;
    player2: OnlinePlayerSummary | null;
  };
  battle: OnlineBattleSnapshot | null;
}

interface RoomPlayerInternal extends OnlinePlayerSummary {
  ws: WebSocket | null;
  bundle: AccountBundle;
}

interface OnlineMatchInternal {
  phase: 'selecting' | 'battle_resolving' | 'battle_ended' | 'game_over';
  roundNumber: number;
  player1: PlayerState;
  player2: PlayerState;
  p1LockedIn: boolean;
  p2LockedIn: boolean;
  p1NextRoundReady: boolean;
  p2NextRoundReady: boolean;
  p1PlayedTypes: { creature: number; magic: number; virus: number };
  p2PlayedTypes: { creature: number; magic: number; virus: number };
  activeBattleQueue: BattleCard[];
  currentTurnIndex: number;
  battleLog: LogEntry[];
  winner: 'player1' | 'player2' | null;
  defeatReason?: 'empty_hand' | 'turn_limit' | 'surrender';
  finalCardCounts?: { player1: number; player2: number };
  pendingChoice: OnlinePendingChoice | null;
  stepTimer: ReturnType<typeof setTimeout> | null;
  rewardsDistributed: boolean;
}

interface OnlineRoomInternal {
  roomCode: string;
  format: BattleFormat;
  status: 'lobby' | 'playing' | 'finished';
  player1: RoomPlayerInternal | null;
  player2: RoomPlayerInternal | null;
  match: OnlineMatchInternal | null;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
}

interface SocketSession {
  ws: WebSocket;
  userId: string | null;
  roomCode: string | null;
}

interface QueueEntry {
  userId: string;
  side: CardSide;
  ws: WebSocket;
  joinedAt: number;
}

const rooms = new Map<string, OnlineRoomInternal>();
const userActiveRoom = new Map<string, string>();
const socketSessions = new Map<WebSocket, SocketSession>();
const queueByFormat: Record<BattleFormat, QueueEntry[]> = {
  custom_15: [],
  all_cards: [],
};

function sendQueueStatus(
  ws: WebSocket | null | undefined,
  status: { searching: boolean; format: BattleFormat | null; startedAt: number | null; queueSize: number }
): void {
  sendJson(ws, {
    type: 'queue:status',
    ...status,
  });
}

function removeFromAllQueues(userId: string, onlyWs?: WebSocket): boolean {
  let removed = false;
  (['custom_15', 'all_cards'] as BattleFormat[]).forEach((fmt) => {
    const before = queueByFormat[fmt].length;
    queueByFormat[fmt] = queueByFormat[fmt].filter((entry) => {
      if (onlyWs) {
        return !(entry.userId === userId && entry.ws === onlyWs);
      }
      return entry.userId !== userId;
    });
    if (queueByFormat[fmt].length !== before) {
      removed = true;
    }
  });
  return removed;
}

function generateRoomCode(): string {
  for (let attempt = 0; attempt < 50; attempt++) {
    let code = '';
    for (let i = 0; i < 5; i++) {
      code += ROOM_CODE_CHARS[Math.floor(Math.random() * ROOM_CODE_CHARS.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return `${Date.now().toString(36).slice(-5).toUpperCase()}`;
}

function sendJson(ws: WebSocket | null | undefined, payload: unknown): void {
  if (!ws || ws.readyState !== WebSocket.OPEN) return;
  try {
    ws.send(JSON.stringify(payload));
  } catch {
    // ignore send error
  }
}

function summarizePlayer(p: RoomPlayerInternal | null): OnlinePlayerSummary | null {
  if (!p) return null;
  return {
    userId: p.userId,
    nickname: p.nickname,
    level: p.level,
    avatarId: p.avatarId,
    frameId: p.frameId,
    equippedPetId: p.equippedPetId,
    equippedArenaId: p.equippedArenaId,
    side: p.side,
    ready: p.ready,
    connected: p.connected,
  };
}

function buildRoomViewForRole(
  room: OnlineRoomInternal,
  myRole: 'player1' | 'player2'
): OnlineRoomView {
  const m = room.match;
  let battle: OnlineBattleSnapshot | null = null;

  if (m) {
    const showP1Secret = myRole === 'player1' || m.phase === 'game_over';
    const showP2Secret = myRole === 'player2' || m.phase === 'game_over';

    battle = {
      phase: m.phase,
      roundNumber: m.roundNumber,
      myRole,
      p1: {
        name: m.player1.name,
        side: m.player1.side,
        hand: showP1Secret ? m.player1.hand : [],
        discard: m.player1.discard,
        selectedCardIds: showP1Secret ? m.player1.selectedCardIds : [],
        fatigueByCardId: m.player1.fatigueByCardId ?? {},
        lockedIn: m.p1LockedIn,
        nextRoundReady: m.p1NextRoundReady,
        handCount: m.player1.hand.length,
      },
      p2: {
        name: m.player2.name,
        side: m.player2.side,
        hand: showP2Secret ? m.player2.hand : [],
        discard: m.player2.discard,
        selectedCardIds: showP2Secret ? m.player2.selectedCardIds : [],
        fatigueByCardId: m.player2.fatigueByCardId ?? {},
        lockedIn: m.p2LockedIn,
        nextRoundReady: m.p2NextRoundReady,
        handCount: m.player2.hand.length,
      },
      activeBattleQueue: m.activeBattleQueue,
      currentTurnIndex: m.currentTurnIndex,
      battleLog: m.battleLog,
      winner: m.winner,
      defeatReason: m.defeatReason,
      finalCardCounts: m.finalCardCounts,
      pendingChoice:
        m.pendingChoice && m.pendingChoice.owner === myRole
          ? m.pendingChoice
          : m.pendingChoice
          ? {
              ...m.pendingChoice,
              options: [],
            }
          : null,
    };
  }

  return {
    roomCode: room.roomCode,
    format: room.format,
    status: room.status,
    myRole,
    players: {
      player1: summarizePlayer(room.player1),
      player2: summarizePlayer(room.player2),
    },
    battle,
  };
}

function broadcastRoomState(room: OnlineRoomInternal): void {
  if (room.player1?.ws) {
    sendJson(room.player1.ws, {
      type: 'room:state',
      room: buildRoomViewForRole(room, 'player1'),
    });
  }
  if (room.player2?.ws) {
    sendJson(room.player2.ws, {
      type: 'room:state',
      room: buildRoomViewForRole(room, 'player2'),
    });
  }
}

function clearMatchTimer(room: OnlineRoomInternal): void {
  if (room.match?.stepTimer) {
    clearTimeout(room.match.stepTimer);
    room.match.stepTimer = null;
  }
}

function scheduleRoomCleanupIfEmpty(room: OnlineRoomInternal): void {
  if (room.cleanupTimer) {
    clearTimeout(room.cleanupTimer);
    room.cleanupTimer = null;
  }
  const p1Online = Boolean(room.player1?.connected);
  const p2Online = Boolean(room.player2?.connected);
  if (!p1Online && !p2Online) {
    room.cleanupTimer = setTimeout(() => {
      clearMatchTimer(room);
      if (room.player1) userActiveRoom.delete(room.player1.userId);
      if (room.player2) userActiveRoom.delete(room.player2.userId);
      rooms.delete(room.roomCode);
    }, 10 * 60 * 1000);
  }
}

function isNonActingCard(c: BattleCard | undefined): boolean {
  return Boolean(c && (c.isDestroyed || c.isDisabled || c.isCancelled || c.isEvacuated));
}

function isOneSideDefeatedOnField(queue: BattleCard[]): boolean {
  if (queue.length === 0) return false;
  const p1HasLive = queue.some(
    (c) => c.owner === 'player1' && !c.isDestroyed && !c.isEvacuated
  );
  const p2HasLive = queue.some(
    (c) => c.owner === 'player2' && !c.isDestroyed && !c.isEvacuated
  );
  return !p1HasLive || !p2HasLive;
}

function detectPendingChoice(
  actor: BattleCard,
  queue: BattleCard[],
  p1: PlayerState,
  p2: PlayerState
): OnlinePendingChoice | null {
  if (isNonActingCard(actor)) return null;
  const ownerState = actor.owner === 'player1' ? p1 : p2;

  if (actor.card.id === 'old_wizard') {
    const spells = ownerState.hand.filter((c) => c.type === 'magic');
    if (spells.length > 0) {
      return {
        owner: actor.owner,
        instanceId: actor.instanceId,
        cardId: actor.card.id,
        modalKind: 'wizard',
        options: spells,
      };
    }
  }
  if (actor.card.id === 'necromancer') {
    const revives = ownerState.discard.filter(
      (c) => c.type === 'creature' && c.rank <= 6 && c.id !== 'necromancer'
    );
    if (revives.length > 0) {
      return {
        owner: actor.owner,
        instanceId: actor.instanceId,
        cardId: actor.card.id,
        modalKind: 'necromancer',
        options: revives,
      };
    }
  }
  if (actor.card.id === 'evacuation') {
    const targets = queue
      .filter(
        (c) =>
          c.owner === actor.owner &&
          !c.isDestroyed &&
          !c.isEvacuated &&
          c.instanceId !== actor.instanceId &&
          c.card.type === 'creature'
      )
      .map((c) => c.card);
    if (targets.length > 0) {
      return {
        owner: actor.owner,
        instanceId: actor.instanceId,
        cardId: actor.card.id,
        modalKind: 'evacuation',
        options: targets,
      };
    }
  }
  if (actor.card.id === 'cold_calculation' || actor.card.id === 'spatial_shift') {
    const units = ownerState.hand.filter((c) => c.type === 'creature');
    if (units.length > 0) {
      return {
        owner: actor.owner,
        instanceId: actor.instanceId,
        cardId: actor.card.id,
        modalKind: 'cold_calc',
        options: units,
      };
    }
  }
  if (actor.card.id === 'conjurer' || actor.card.id === 'quantum_constructor') {
    const summonIds =
      actor.card.id === 'quantum_constructor'
        ? ['sapper_drone', 'stealth_probe']
        : ['imp', 'evil_spirit'];
    const options = getAvailableSummonOptions(
      summonIds,
      actor.owner,
      queue,
      ownerState.discard
    );
    if (options.length > 0) {
      return {
        owner: actor.owner,
        instanceId: actor.instanceId,
        cardId: actor.card.id,
        modalKind: 'conjurer',
        options,
      };
    }
  }
  return null;
}

function finishOnlineMatch(
  room: OnlineRoomInternal,
  winner: 'player1' | 'player2' | null,
  defeatReason: 'empty_hand' | 'turn_limit' | 'surrender',
  finalCounts?: { player1: number; player2: number }
): void {
  const m = room.match;
  if (!m) return;
  clearMatchTimer(room);
  m.phase = 'game_over';
  m.winner = winner;
  m.defeatReason = defeatReason;
  m.finalCardCounts = finalCounts;
  m.pendingChoice = null;
  room.status = 'finished';

  if (room.player1) room.player1.ready = false;
  if (room.player2) room.player2.ready = false;

  if (!m.rewardsDistributed && room.player1 && room.player2) {
    m.rewardsDistributed = true;
    const p1Outcome: 'win' | 'loss' | 'draw' | 'surrender' =
      winner === null
        ? 'draw'
        : winner === 'player1'
        ? 'win'
        : defeatReason === 'surrender'
        ? 'surrender'
        : 'loss';
    const p2Outcome: 'win' | 'loss' | 'draw' | 'surrender' =
      winner === null
        ? 'draw'
        : winner === 'player2'
        ? 'win'
        : defeatReason === 'surrender'
        ? 'surrender'
        : 'loss';

    saveOnlineMatchRecord({
      format: room.format,
      p1UserId: room.player1.userId,
      p2UserId: room.player2.userId,
      winnerUserId:
        winner === 'player1'
          ? room.player1.userId
          : winner === 'player2'
          ? room.player2.userId
          : null,
      roundsCount: m.roundNumber,
    });

    const r1 = recordOnlineBattleForUser(room.player1.userId, {
      outcome: p1Outcome,
      playerSide: m.player1.side,
      playedCardTypes: m.p1PlayedTypes,
    });
    const r2 = recordOnlineBattleForUser(room.player2.userId, {
      outcome: p2Outcome,
      playerSide: m.player2.side,
      playedCardTypes: m.p2PlayedTypes,
    });

    if (r1.bundle) {
      room.player1.bundle = r1.bundle;
      room.player1.level = r1.bundle.profile.level;
    }
    if (r2.bundle) {
      room.player2.bundle = r2.bundle;
      room.player2.level = r2.bundle.profile.level;
    }

    sendRewardPacket(room.player1.ws, r1.summary, r1.levelUpReward, r1.bundle);
    sendRewardPacket(room.player2.ws, r2.summary, r2.levelUpReward, r2.bundle);
  }

  broadcastRoomState(room);
}

function sendRewardPacket(
  ws: WebSocket | null,
  summary: BattleEconomyRewardSummary,
  levelUpReward: LevelUpRewardSummary | null,
  bundle: AccountBundle | null
): void {
  sendJson(ws, {
    type: 'battle:rewards',
    summary,
    levelUpReward,
    account: bundle,
  });
}

function executeAndBroadcastBattleStep(
  room: OnlineRoomInternal,
  chosenCard?: CardDefinition | null
): void {
  const m = room.match;
  if (!m || m.phase !== 'battle_resolving') return;

  const actor = m.activeBattleQueue[m.currentTurnIndex];
  if (!actor) return;

  const ownerPlayer = actor.owner === 'player1' ? room.player1 : room.player2;
  const resolveCardUpgrade = (card: CardDefinition): CardDefinition => {
    if (!ownerPlayer) return card;
    const style = getCardStyleState(ownerPlayer.bundle.economy, card.id);
    return withCardInitiativeTier(card, style.tier);
  };

  let replacementForSeer: CardDefinition | undefined;
  let chosenRevive: CardDefinition | null | undefined;
  let chosenEvacuate: CardDefinition | null | undefined;
  let chosenSummon: CardDefinition | null | undefined;
  let effectiveCard: CardDefinition = actor.card;
  let extraShieldCardId: string | undefined;

  if (
    (actor.card.id === 'seer' || actor.card.id === 'artillerist') &&
    !isNonActingCard(actor)
  ) {
    const art = getCardById('artillery');
    if (art) {
      replacementForSeer = resolveCardUpgrade(art);
      effectiveCard = replacementForSeer;
    }
  } else if (m.pendingChoice && m.pendingChoice.instanceId === actor.instanceId) {
    const kind = m.pendingChoice.modalKind;
    if (kind === 'wizard' || kind === 'cold_calc') {
      if (chosenCard) {
        replacementForSeer = chosenCard;
        effectiveCard = chosenCard;
      }
    } else if (kind === 'necromancer') {
      chosenRevive = chosenCard ?? null;
    } else if (kind === 'evacuation') {
      chosenEvacuate = chosenCard ?? null;
      extraShieldCardId = chosenCard?.id;
    } else if (kind === 'conjurer') {
      chosenSummon = chosenCard ?? null;
    }
    m.pendingChoice = null;
  }

  const preQueue = m.activeBattleQueue;
  const stepResult = executeCardTurn(
    m.currentTurnIndex,
    preQueue,
    m.player1,
    m.player2,
    replacementForSeer,
    chosenRevive,
    chosenEvacuate,
    chosenSummon,
    { resolvePlayer1Card: resolveCardUpgrade }
  );

  let workingQueue = stepResult.queue;
  let workingLogs = [...m.battleLog, ...stepResult.logs];
  let workingP1Hand = stepResult.player1Hand;
  let workingP1Discard = stepResult.player1Discard;
  let workingP2Hand = stepResult.player2Hand;
  let workingP2Discard = stepResult.player2Discard;
  let endedEarly = stepResult.battleEndedEarly;

  const wasDefeatedBeforeStep = isOneSideDefeatedOnField(preQueue);

  let nextTurnIndex = stepResult.queueReorderedStayAtIndex
    ? m.currentTurnIndex
    : m.currentTurnIndex + 1;

  while (
    !endedEarly &&
    nextTurnIndex < workingQueue.length &&
    isNonActingCard(workingQueue[nextTurnIndex])
  ) {
    const skipResult = executeCardTurn(
      nextTurnIndex,
      workingQueue,
      { ...m.player1, hand: workingP1Hand, discard: workingP1Discard },
      { ...m.player2, hand: workingP2Hand, discard: workingP2Discard }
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

  if (
    !endedEarly &&
    nextTurnIndex < workingQueue.length &&
    isOneSideDefeatedOnField(workingQueue)
  ) {
    if (!wasDefeatedBeforeStep) {
      workingLogs.push(
        createLogEntry(
          'info',
          '⚡ Одна из сторон разбита — оставшиеся карты разыгрываются мгновенно!'
        )
      );
    }
    let safety = 0;
    while (
      !endedEarly &&
      nextTurnIndex < workingQueue.length &&
      isOneSideDefeatedOnField(workingQueue) &&
      safety < 60
    ) {
      safety += 1;
      const nextActor = workingQueue[nextTurnIndex];
      if (!nextActor) break;
      const liveP1: PlayerState = { ...m.player1, hand: workingP1Hand, discard: workingP1Discard };
      const liveP2: PlayerState = { ...m.player2, hand: workingP2Hand, discard: workingP2Discard };
      if (detectPendingChoice(nextActor, workingQueue, liveP1, liveP2)) {
        break;
      }
      let autoRepl: CardDefinition | undefined;
      if (
        (nextActor.card.id === 'seer' || nextActor.card.id === 'artillerist') &&
        !isNonActingCard(nextActor)
      ) {
        const art = getCardById('artillery');
        if (art) autoRepl = art;
      }
      const instant = executeCardTurn(
        nextTurnIndex,
        workingQueue,
        liveP1,
        liveP2,
        autoRepl
      );
      workingQueue = instant.queue;
      workingLogs = [...workingLogs, ...instant.logs];
      workingP1Hand = instant.player1Hand;
      workingP1Discard = instant.player1Discard;
      workingP2Hand = instant.player2Hand;
      workingP2Discard = instant.player2Discard;
      endedEarly = instant.battleEndedEarly;
      nextTurnIndex = instant.queueReorderedStayAtIndex ? nextTurnIndex : nextTurnIndex + 1;
    }
  }

  const isFinished = endedEarly || nextTurnIndex >= workingQueue.length;
  m.activeBattleQueue = workingQueue;
  m.currentTurnIndex = nextTurnIndex;
  m.battleLog = workingLogs;

  if (isFinished) {
    const fin = finalizeBattle(
      workingQueue,
      { ...m.player1, hand: workingP1Hand, discard: workingP1Discard },
      { ...m.player2, hand: workingP2Hand, discard: workingP2Discard },
      endedEarly
    );
    m.player1.hand = fin.p1Hand;
    m.player1.discard = fin.p1Discard;
    m.player2.hand = fin.p2Hand;
    m.player2.discard = fin.p2Discard;
    m.player1.fatigueByCardId = updatePlayerFatigueAfterBattle(
      fin.p1Hand,
      workingQueue,
      'player1',
      m.player1.fatigueByCardId ?? {}
    );
    m.player2.fatigueByCardId = updatePlayerFatigueAfterBattle(
      fin.p2Hand,
      workingQueue,
      'player2',
      m.player2.fatigueByCardId ?? {}
    );
    m.phase = 'battle_ended';
    m.p1NextRoundReady = false;
    m.p2NextRoundReady = false;

    const summaryMsg = `Бой завершён! Выжившие карты (${fin.survivors.length}) возвращаются в руку, уничтоженные (${fin.destroyed.length}) отправлены в сброс.`;
    m.battleLog = [...m.battleLog, createLogEntry('info', summaryMsg)];
  } else {
    m.player1.hand = workingP1Hand;
    m.player1.discard = workingP1Discard;
    m.player2.hand = workingP2Hand;
    m.player2.discard = workingP2Discard;
  }

  // Broadcast animation + post-step state
  if (room.player1?.ws) {
    sendJson(room.player1.ws, {
      type: 'battle:step',
      actorInstanceId: actor.instanceId,
      effectiveCard,
      extraShieldCardId: extraShieldCardId ?? null,
      room: buildRoomViewForRole(room, 'player1'),
    });
  }
  if (room.player2?.ws) {
    sendJson(room.player2.ws, {
      type: 'battle:step',
      actorInstanceId: actor.instanceId,
      effectiveCard,
      extraShieldCardId: extraShieldCardId ?? null,
      room: buildRoomViewForRole(room, 'player2'),
    });
  }

  if (m.phase === 'battle_resolving') {
    scheduleNextBattleStep(room, 1080);
  }
}

function scheduleNextBattleStep(room: OnlineRoomInternal, delayMs: number): void {
  const m = room.match;
  if (!m || m.phase !== 'battle_resolving') return;
  clearMatchTimer(room);

  m.stepTimer = setTimeout(() => {
    const matchNow = room.match;
    if (!matchNow || matchNow.phase !== 'battle_resolving') return;

    const actor = matchNow.activeBattleQueue[matchNow.currentTurnIndex];
    if (!actor) return;

    const choice = detectPendingChoice(
      actor,
      matchNow.activeBattleQueue,
      matchNow.player1,
      matchNow.player2
    );
    if (choice) {
      matchNow.pendingChoice = choice;
      broadcastRoomState(room);
      return;
    }

    executeAndBroadcastBattleStep(room);
  }, delayMs);
}

function startOnlineMatch(room: OnlineRoomInternal): void {
  if (!room.player1 || !room.player2) return;
  clearMatchTimer(room);

  // Refresh latest bundles from DB so decks & upgrades are always up-to-date
  const b1 = getAccountBundle(room.player1.userId) ?? room.player1.bundle;
  const b2 = getAccountBundle(room.player2.userId) ?? room.player2.bundle;
  room.player1.bundle = b1;
  room.player2.bundle = b2;
  room.player1.nickname = b1.profile.nickname;
  room.player2.nickname = b2.profile.nickname;
  room.player1.level = b1.profile.level;
  room.player2.level = b2.profile.level;

  const p1Cards = buildUserOnlineCards(b1, room.player1.side, room.format);
  const p2Cards = buildUserOnlineCards(b2, room.player2.side, room.format);

  const player1: PlayerState = {
    id: 'player1',
    name: `${room.player1.nickname} (${SIDE_NAMES[room.player1.side]})`,
    side: room.player1.side,
    isBot: false,
    hand: p1Cards,
    discard: [],
    selectedCardIds: [],
    fatigueByCardId: {},
  };

  const player2: PlayerState = {
    id: 'player2',
    name: `${room.player2.nickname} (${SIDE_NAMES[room.player2.side]})`,
    side: room.player2.side,
    isBot: false,
    hand: p2Cards,
    discard: [],
    selectedCardIds: [],
    fatigueByCardId: {},
  };

  const formatLabel =
    room.format === 'custom_15'
      ? `Сетевой бой «Битва» (${p1Cards.length} на ${p2Cards.length})`
      : `Сетевой бой «Куча-мала» (${p1Cards.length} на ${p2Cards.length})`;

  room.status = 'playing';
  room.match = {
    phase: 'selecting',
    roundNumber: 1,
    player1,
    player2,
    p1LockedIn: false,
    p2LockedIn: false,
    p1NextRoundReady: false,
    p2NextRoundReady: false,
    p1PlayedTypes: { creature: 0, magic: 0, virus: 0 },
    p2PlayedTypes: { creature: 0, magic: 0, virus: 0 },
    activeBattleQueue: [],
    currentTurnIndex: 0,
    battleLog: [
      createLogEntry('info', `${formatLabel}. Раунд 1 — выберите карты в бой!`),
    ],
    winner: null,
    pendingChoice: null,
    stepTimer: null,
    rewardsDistributed: false,
  };

  broadcastRoomState(room);
}

function advanceOnlineRound(room: OnlineRoomInternal): void {
  const m = room.match;
  if (!m || m.phase !== 'battle_ended') return;

  const p1Remaining = m.player1.hand.length;
  const p2Remaining = m.player2.hand.length;

  if (p1Remaining === 0 && p2Remaining === 0) {
    m.battleLog = [
      ...m.battleLog,
      createLogEntry('info', 'У обоих игроков одновременно закончились карты — ничья!'),
    ];
    finishOnlineMatch(room, null, 'empty_hand', { player1: 0, player2: 0 });
    return;
  }

  if (p1Remaining === 0 || p2Remaining === 0) {
    const winner: 'player1' | 'player2' = p1Remaining === 0 ? 'player2' : 'player1';
    const winnerName = winner === 'player1' ? m.player1.name : m.player2.name;
    m.battleLog = [
      ...m.battleLog,
      createLogEntry('info', `${winnerName} одерживает победу — у соперника закончились карты!`),
    ];
    finishOnlineMatch(room, winner, 'empty_hand', {
      player1: p1Remaining,
      player2: p2Remaining,
    });
    return;
  }

  if (m.roundNumber >= MAX_BATTLE_ROUNDS) {
    const winner: 'player1' | 'player2' | null =
      p1Remaining > p2Remaining ? 'player1' : p2Remaining > p1Remaining ? 'player2' : null;
    m.battleLog = [
      ...m.battleLog,
      createLogEntry(
        'info',
        winner === null
          ? `Итоги ${MAX_BATTLE_ROUNDS} ходов: ничья (${p1Remaining} : ${p2Remaining})!`
          : `Итоги ${MAX_BATTLE_ROUNDS} ходов: побеждает ${
              winner === 'player1' ? m.player1.name : m.player2.name
            } (${p1Remaining} : ${p2Remaining})!`
      ),
    ];
    finishOnlineMatch(room, winner, 'turn_limit', {
      player1: p1Remaining,
      player2: p2Remaining,
    });
    return;
  }

  m.roundNumber += 1;
  m.phase = 'selecting';
  m.p1LockedIn = false;
  m.p2LockedIn = false;
  m.p1NextRoundReady = false;
  m.p2NextRoundReady = false;
  m.player1.selectedCardIds = [];
  m.player2.selectedCardIds = [];
  m.activeBattleQueue = [];
  m.currentTurnIndex = 0;
  m.pendingChoice = null;
  m.battleLog = [
    ...m.battleLog,
    createLogEntry('info', `Раунд ${m.roundNumber}. Выберите до 3 карт!`),
  ];

  broadcastRoomState(room);
}

export function attachMultiplayerWebSocket(httpServer: HttpServer): WebSocketServer {
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });

  wss.on('connection', (ws) => {
    const session: SocketSession = {
      ws,
      userId: null,
      roomCode: null,
    };
    socketSessions.set(ws, session);

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(raw)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'ping') {
        sendJson(ws, { type: 'pong' });
        return;
      }

      if (type === 'auth') {
        const token = typeof msg.token === 'string' ? msg.token : '';
        const payload = verifySessionToken(token);
        if (!payload) {
          sendJson(ws, { type: 'error', message: 'Сессия недействительна' });
          return;
        }
        session.userId = payload.sub;
        sendJson(ws, { type: 'auth:ok', userId: payload.sub });

        // Reconnect into existing room if active
        const existingCode = userActiveRoom.get(payload.sub);
        if (existingCode) {
          const room = rooms.get(existingCode);
          if (room) {
            if (room.cleanupTimer) {
              clearTimeout(room.cleanupTimer);
              room.cleanupTimer = null;
            }
            if (room.player1?.userId === payload.sub) {
              room.player1.ws = ws;
              room.player1.connected = true;
              session.roomCode = room.roomCode;
              broadcastRoomState(room);
            } else if (room.player2?.userId === payload.sub) {
              room.player2.ws = ws;
              room.player2.connected = true;
              session.roomCode = room.roomCode;
              broadcastRoomState(room);
            }
          } else {
            userActiveRoom.delete(payload.sub);
          }
        }
        return;
      }

      if (!session.userId) {
        sendJson(ws, { type: 'error', message: 'Сначала авторизуйтесь' });
        return;
      }

      const userId = session.userId;

      if (type === 'queue:join') {
        const bundle = getAccountBundle(userId);
        if (!bundle) {
          sendJson(ws, { type: 'error', message: 'Профиль не найден' });
          return;
        }

        if (session.roomCode) {
          leaveRoom(session);
        }
        removeFromAllQueues(userId);

        const format: BattleFormat = msg.format === 'custom_15' ? 'custom_15' : 'all_cards';
        const side: CardSide =
          msg.side === 'dark_side' || msg.side === 'cyber_aliens' ? msg.side : 'resistance';

        // Purge disconnected entries and look for another waiting distinct user
        queueByFormat[format] = queueByFormat[format].filter(
          (entry) => entry.ws.readyState === WebSocket.OPEN
        );

        let matchedOpponent: { entry: QueueEntry; bundle: AccountBundle } | null = null;
        while (queueByFormat[format].length > 0) {
          const idx = queueByFormat[format].findIndex((e) => e.userId !== userId);
          if (idx === -1) break;
          const [candidate] = queueByFormat[format].splice(idx, 1);
          if (!candidate || candidate.ws.readyState !== WebSocket.OPEN) continue;
          const oppBundle = getAccountBundle(candidate.userId);
          if (!oppBundle) continue;
          matchedOpponent = { entry: candidate, bundle: oppBundle };
          break;
        }

        if (matchedOpponent) {
          const oppEntry = matchedOpponent.entry;
          const oppBundle = matchedOpponent.bundle;
          const oppSession = socketSessions.get(oppEntry.ws);
          if (oppSession?.roomCode) {
            leaveRoom(oppSession);
          }

          const roomCode = generateRoomCode();
          const p1: RoomPlayerInternal = {
            userId: oppEntry.userId,
            nickname: oppBundle.profile.nickname,
            level: oppBundle.profile.level,
            avatarId: oppBundle.profile.avatarId,
            frameId: oppBundle.profile.frameId,
            equippedPetId: oppBundle.economy.equippedPetId,
            equippedArenaId: oppBundle.economy.equippedArenaId,
            side: oppEntry.side,
            ready: true,
            connected: true,
            ws: oppEntry.ws,
            bundle: oppBundle,
          };
          const p2: RoomPlayerInternal = {
            userId,
            nickname: bundle.profile.nickname,
            level: bundle.profile.level,
            avatarId: bundle.profile.avatarId,
            frameId: bundle.profile.frameId,
            equippedPetId: bundle.economy.equippedPetId,
            equippedArenaId: bundle.economy.equippedArenaId,
            side,
            ready: true,
            connected: true,
            ws,
            bundle,
          };

          const room: OnlineRoomInternal = {
            roomCode,
            format,
            status: 'lobby',
            player1: p1,
            player2: p2,
            match: null,
            cleanupTimer: null,
          };

          rooms.set(roomCode, room);
          userActiveRoom.set(p1.userId, roomCode);
          userActiveRoom.set(p2.userId, roomCode);
          if (oppSession) oppSession.roomCode = roomCode;
          session.roomCode = roomCode;

          sendQueueStatus(oppEntry.ws, {
            searching: false,
            format: null,
            startedAt: null,
            queueSize: 0,
          });
          sendQueueStatus(ws, {
            searching: false,
            format: null,
            startedAt: null,
            queueSize: 0,
          });

          startOnlineMatch(room);
          return;
        }

        const joinedAt = Date.now();
        queueByFormat[format].push({ userId, side, ws, joinedAt });
        sendQueueStatus(ws, {
          searching: true,
          format,
          startedAt: joinedAt,
          queueSize: queueByFormat[format].length,
        });
        return;
      }

      if (type === 'queue:leave') {
        removeFromAllQueues(userId);
        sendQueueStatus(ws, {
          searching: false,
          format: null,
          startedAt: null,
          queueSize: 0,
        });
        return;
      }

      if (type === 'room:create') {
        const bundle = getAccountBundle(userId);
        if (!bundle) {
          sendJson(ws, { type: 'error', message: 'Профиль не найден' });
          return;
        }

        if (removeFromAllQueues(userId)) {
          sendQueueStatus(ws, { searching: false, format: null, startedAt: null, queueSize: 0 });
        }

        // Leave any prior room first
        if (session.roomCode) {
          leaveRoom(session);
        }

        const format: BattleFormat = msg.format === 'custom_15' ? 'custom_15' : 'all_cards';
        const side: CardSide =
          msg.side === 'dark_side' || msg.side === 'cyber_aliens' ? msg.side : 'resistance';

        const roomCode = generateRoomCode();
        const hostPlayer: RoomPlayerInternal = {
          userId,
          nickname: bundle.profile.nickname,
          level: bundle.profile.level,
          avatarId: bundle.profile.avatarId,
          frameId: bundle.profile.frameId,
          equippedPetId: bundle.economy.equippedPetId,
          equippedArenaId: bundle.economy.equippedArenaId,
          side,
          ready: false,
          connected: true,
          ws,
          bundle,
        };

        const room: OnlineRoomInternal = {
          roomCode,
          format,
          status: 'lobby',
          player1: hostPlayer,
          player2: null,
          match: null,
          cleanupTimer: null,
        };

        rooms.set(roomCode, room);
        userActiveRoom.set(userId, roomCode);
        session.roomCode = roomCode;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:join') {
        if (removeFromAllQueues(userId)) {
          sendQueueStatus(ws, { searching: false, format: null, startedAt: null, queueSize: 0 });
        }

        const rawCode = typeof msg.roomCode === 'string' ? msg.roomCode.trim().toUpperCase() : '';
        const room = rooms.get(rawCode);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Комната «${rawCode}» не найдена` });
          return;
        }
        const bundle = getAccountBundle(userId);
        if (!bundle) {
          sendJson(ws, { type: 'error', message: 'Профиль не найден' });
          return;
        }

        // Rejoin if already in this room
        if (room.player1?.userId === userId) {
          room.player1.ws = ws;
          room.player1.connected = true;
          room.player1.bundle = bundle;
          session.roomCode = room.roomCode;
          userActiveRoom.set(userId, room.roomCode);
          broadcastRoomState(room);
          return;
        }
        if (room.player2?.userId === userId) {
          room.player2.ws = ws;
          room.player2.connected = true;
          room.player2.bundle = bundle;
          session.roomCode = room.roomCode;
          userActiveRoom.set(userId, room.roomCode);
          broadcastRoomState(room);
          return;
        }

        if (room.player2) {
          sendJson(ws, { type: 'error', message: 'Комната уже заполнена (2/2)' });
          return;
        }

        if (session.roomCode && session.roomCode !== room.roomCode) {
          leaveRoom(session);
        }

        const side: CardSide =
          msg.side === 'dark_side' || msg.side === 'cyber_aliens' ? msg.side : 'dark_side';

        room.player2 = {
          userId,
          nickname: bundle.profile.nickname,
          level: bundle.profile.level,
          avatarId: bundle.profile.avatarId,
          frameId: bundle.profile.frameId,
          equippedPetId: bundle.economy.equippedPetId,
          equippedArenaId: bundle.economy.equippedArenaId,
          side,
          ready: false,
          connected: true,
          ws,
          bundle,
        };
        if (room.cleanupTimer) {
          clearTimeout(room.cleanupTimer);
          room.cleanupTimer = null;
        }
        userActiveRoom.set(userId, room.roomCode);
        session.roomCode = room.roomCode;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:leave') {
        leaveRoom(session);
        sendJson(ws, { type: 'room:left' });
        return;
      }

      const room = session.roomCode ? rooms.get(session.roomCode) : undefined;
      if (!room) {
        sendJson(ws, { type: 'error', message: 'Вы не находитесь в комнате' });
        return;
      }

      const myRole: 'player1' | 'player2' | null =
        room.player1?.userId === userId
          ? 'player1'
          : room.player2?.userId === userId
          ? 'player2'
          : null;
      if (!myRole) return;

      const myPlayer = myRole === 'player1' ? room.player1! : room.player2!;

      if (type === 'room:set_side') {
        if (room.status === 'playing') return;
        const side: CardSide =
          msg.side === 'resistance' || msg.side === 'dark_side' || msg.side === 'cyber_aliens'
            ? msg.side
            : myPlayer.side;
        myPlayer.side = side;
        myPlayer.ready = false;
        const fresh = getAccountBundle(userId);
        if (fresh) myPlayer.bundle = fresh;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:set_format') {
        if (room.status === 'playing' || myRole !== 'player1') return;
        const fmt: BattleFormat = msg.format === 'custom_15' ? 'custom_15' : 'all_cards';
        room.format = fmt;
        if (room.player1) room.player1.ready = false;
        if (room.player2) room.player2.ready = false;
        broadcastRoomState(room);
        return;
      }

      if (type === 'room:set_ready') {
        if (room.status === 'playing') return;
        const fresh = getAccountBundle(userId);
        if (fresh) {
          myPlayer.bundle = fresh;
          myPlayer.nickname = fresh.profile.nickname;
          myPlayer.level = fresh.profile.level;
        }
        myPlayer.ready = Boolean(msg.ready);

        if (
          room.player1 &&
          room.player2 &&
          room.player1.connected &&
          room.player2.connected &&
          room.player1.ready &&
          room.player2.ready
        ) {
          startOnlineMatch(room);
        } else {
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'room:back_to_lobby') {
        if (room.status === 'playing') return;
        room.status = 'lobby';
        room.match = null;
        if (room.player1) room.player1.ready = false;
        if (room.player2) room.player2.ready = false;
        broadcastRoomState(room);
        return;
      }

      const m = room.match;
      if (!m) return;

      if (type === 'battle:lock_selection') {
        if (m.phase !== 'selecting') return;
        const playerState = myRole === 'player1' ? m.player1 : m.player2;
        const rawIds = Array.isArray(msg.cardIds) ? msg.cardIds : [];
        const maxSelect = Math.min(3, playerState.hand.length);
        const validIds: string[] = [];
        for (const rawId of rawIds) {
          if (
            typeof rawId === 'string' &&
            !validIds.includes(rawId) &&
            playerState.hand.some((c) => c.id === rawId)
          ) {
            validIds.push(rawId);
            if (validIds.length >= maxSelect) break;
          }
        }
        if (validIds.length !== maxSelect) {
          sendJson(ws, { type: 'error', message: `Нужно выбрать ровно ${maxSelect} карт(ы)` });
          return;
        }

        playerState.selectedCardIds = validIds;
        if (myRole === 'player1') {
          m.p1LockedIn = true;
        } else {
          m.p2LockedIn = true;
        }

        if (m.p1LockedIn && m.p2LockedIn) {
          const p1Cards = m.player1.selectedCardIds
            .map((id) => m.player1.hand.find((c) => c.id === id)!)
            .filter(Boolean);
          const p2Cards = m.player2.selectedCardIds
            .map((id) => m.player2.hand.find((c) => c.id === id)!)
            .filter(Boolean);

          for (const c of p1Cards) {
            m.p1PlayedTypes[c.type] = (m.p1PlayedTypes[c.type] ?? 0) + 1;
          }
          for (const c of p2Cards) {
            m.p2PlayedTypes[c.type] = (m.p2PlayedTypes[c.type] ?? 0) + 1;
          }

          m.player1.hand = m.player1.hand.filter((c) => !m.player1.selectedCardIds.includes(c.id));
          m.player2.hand = m.player2.hand.filter((c) => !m.player2.selectedCardIds.includes(c.id));
          m.activeBattleQueue = initializeBattleQueue(
            p1Cards,
            p2Cards,
            [],
            m.player1.fatigueByCardId ?? {},
            m.player2.fatigueByCardId ?? {}
          );
          m.currentTurnIndex = 0;
          m.phase = 'battle_resolving';
          m.battleLog = [
            ...m.battleLog,
            createLogEntry(
              'info',
              `--- БОЙ #${m.roundNumber} НАЧАЛСЯ: Открыто карт: ${m.activeBattleQueue.length}. Сортировка по инициативе ⚡ ---`
            ),
          ];

          broadcastRoomState(room);
          scheduleNextBattleStep(room, 750);
        } else {
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'battle:choice') {
        if (m.phase !== 'battle_resolving' || !m.pendingChoice) return;
        if (m.pendingChoice.owner !== myRole) return;
        const chosenId = typeof msg.cardId === 'string' ? msg.cardId : null;
        const chosenCard = chosenId
          ? m.pendingChoice.options.find((c) => c.id === chosenId) ?? null
          : null;
        executeAndBroadcastBattleStep(room, chosenCard);
        return;
      }

      if (type === 'battle:next_round') {
        if (m.phase !== 'battle_ended') return;
        if (myRole === 'player1') m.p1NextRoundReady = true;
        else m.p2NextRoundReady = true;

        if (m.p1NextRoundReady && m.p2NextRoundReady) {
          advanceOnlineRound(room);
        } else {
          broadcastRoomState(room);
        }
        return;
      }

      if (type === 'battle:surrender') {
        if (m.phase === 'game_over') return;
        const winner: 'player1' | 'player2' = myRole === 'player1' ? 'player2' : 'player1';
        const loserName = myRole === 'player1' ? m.player1.name : m.player2.name;
        m.battleLog = [
          ...m.battleLog,
          createLogEntry('fail', `${loserName} сдаётся — бой завершён досрочно.`),
        ];
        finishOnlineMatch(room, winner, 'surrender');
        return;
      }
    });

    ws.on('close', () => {
      const sess = socketSessions.get(ws);
      socketSessions.delete(ws);
      if (sess?.userId) {
        removeFromAllQueues(sess.userId, ws);
      }
      if (!sess || !sess.userId || !sess.roomCode) return;
      const room = rooms.get(sess.roomCode);
      if (!room) return;
      if (room.player1?.userId === sess.userId && room.player1.ws === ws) {
        room.player1.connected = false;
        room.player1.ws = null;
      } else if (room.player2?.userId === sess.userId && room.player2.ws === ws) {
        room.player2.connected = false;
        room.player2.ws = null;
      }
      broadcastRoomState(room);
      scheduleRoomCleanupIfEmpty(room);
    });
  });

  return wss;
}

function leaveRoom(session: SocketSession): void {
  if (!session.roomCode || !session.userId) return;
  const room = rooms.get(session.roomCode);
  const userId = session.userId;
  session.roomCode = null;
  userActiveRoom.delete(userId);
  if (!room) return;

  const isP1 = room.player1?.userId === userId;
  const isP2 = room.player2?.userId === userId;

  if (room.status === 'playing' && room.match && room.match.phase !== 'game_over') {
    const winner: 'player1' | 'player2' = isP1 ? 'player2' : 'player1';
    const loserName = isP1 ? room.match.player1.name : room.match.player2.name;
    room.match.battleLog = [
      ...room.match.battleLog,
      createLogEntry('fail', `${loserName} покинул(а) сетевой бой — победа присуждается сопернику!`),
    ];
    finishOnlineMatch(room, winner, 'surrender');
  }

  if (isP1) {
    if (room.player2 && room.status === 'lobby') {
      room.player1 = room.player2;
      room.player2 = null;
      room.player1.ready = false;
      broadcastRoomState(room);
    } else {
      clearMatchTimer(room);
      if (room.player2) userActiveRoom.delete(room.player2.userId);
      sendJson(room.player2?.ws, { type: 'room:closed', message: 'Создатель закрыл комнату' });
      rooms.delete(room.roomCode);
    }
  } else if (isP2) {
    room.player2 = null;
    if (room.status === 'lobby' && room.player1) {
      room.player1.ready = false;
      broadcastRoomState(room);
    } else if (!room.player1?.connected) {
      clearMatchTimer(room);
      rooms.delete(room.roomCode);
    }
  }
}

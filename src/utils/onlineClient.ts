import type {
  BattleCard,
  BattleFormat,
  CardDefinition,
  CardSide,
  GamePhase,
  GameState,
  LogEntry,
  PlayerState,
} from '../types/game';
import { getAuthToken, applyAccountBundle, type AccountBundleClient } from './apiClient';
import { createInitialBotMemory } from '../engine/botAi';
import type { ProfileAvatarId, ProfileFrameId } from './profile';
import type { BattleEconomyRewardSummary, LevelUpRewardSummary } from './economy';
import { getCardsBySide } from '../data/cards';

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

export interface OnlineBattlePlayerSnapshot {
  name: string;
  side: CardSide;
  hand: CardDefinition[];
  discard: CardDefinition[];
  selectedCardIds: string[];
  fatigueByCardId: Record<string, number>;
  lockedIn: boolean;
  nextRoundReady: boolean;
  handCount: number;
}

export interface OnlineBattleSnapshot {
  phase: 'selecting' | 'battle_resolving' | 'battle_ended' | 'game_over';
  roundNumber: number;
  myRole: 'player1' | 'player2';
  p1: OnlineBattlePlayerSnapshot;
  p2: OnlineBattlePlayerSnapshot;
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

export interface OnlineBattleStepEvent {
  actorInstanceId: string;
  effectiveCard: CardDefinition;
  extraShieldCardId: string | null;
  room: OnlineRoomView;
}

export interface OnlineBattleRewardsEvent {
  summary: BattleEconomyRewardSummary;
  levelUpReward: LevelUpRewardSummary | null;
  account: AccountBundleClient | null;
}

export interface PerspectiveBattleMapping {
  gameState: GameState;
  myLockedIn: boolean;
  opponentLockedIn: boolean;
  myNextRoundReady: boolean;
  opponentNextRoundReady: boolean;
  pendingChoice: OnlinePendingChoice | null;
}

function flipOwner(
  owner: 'player1' | 'player2',
  myRole: 'player1' | 'player2'
): 'player1' | 'player2' {
  if (myRole === 'player1') return owner;
  return owner === 'player1' ? 'player2' : 'player1';
}

function buildHiddenOpponentHand(
  side: CardSide,
  count: number
): CardDefinition[] {
  if (count <= 0) return [];
  const template = getCardsBySide(side)[0] ?? getCardsBySide('resistance')[0];
  return Array.from({ length: count }, (_, idx) => ({
    ...template,
    id: `hidden_opp_card_${idx}`,
    name: 'Скрытая карта',
  }));
}

export function mapOnlineRoomToPerspectiveState(
  room: OnlineRoomView,
  prevLocalSelectedIds: string[] = []
): PerspectiveBattleMapping | null {
  const b = room.battle;
  if (!b) return null;

  const myRole = room.myRole;
  const meSnap = myRole === 'player1' ? b.p1 : b.p2;
  const oppSnap = myRole === 'player1' ? b.p2 : b.p1;

  const meHandIds = new Set(meSnap.hand.map((c) => c.id));
  const localSelected = meSnap.lockedIn
    ? meSnap.selectedCardIds
    : prevLocalSelectedIds.filter((id) => meHandIds.has(id));

  const player1: PlayerState = {
    id: 'player1',
    name: meSnap.name,
    side: meSnap.side,
    isBot: false,
    hand: meSnap.hand,
    discard: meSnap.discard,
    selectedCardIds: localSelected,
    fatigueByCardId: meSnap.fatigueByCardId ?? {},
  };

  const oppHand =
    oppSnap.hand.length > 0
      ? oppSnap.hand
      : buildHiddenOpponentHand(oppSnap.side, oppSnap.handCount);

  const player2: PlayerState = {
    id: 'player2',
    name: oppSnap.name,
    side: oppSnap.side,
    isBot: false,
    hand: oppHand,
    discard: oppSnap.discard,
    selectedCardIds: [],
    fatigueByCardId: oppSnap.fatigueByCardId ?? {},
  };

  const mappedQueue: BattleCard[] = b.activeBattleQueue.map((bc) => ({
    ...bc,
    owner: flipOwner(bc.owner, myRole),
  }));

  const mappedWinner =
    b.winner === null ? null : flipOwner(b.winner, myRole);

  const mappedCounts = b.finalCardCounts
    ? myRole === 'player1'
      ? b.finalCardCounts
      : {
          player1: b.finalCardCounts.player2,
          player2: b.finalCardCounts.player1,
        }
    : undefined;

  let phase: GamePhase = 'p1_select';
  if (b.phase === 'selecting') phase = 'p1_select';
  else if (b.phase === 'battle_resolving') phase = 'battle_resolving';
  else if (b.phase === 'battle_ended') phase = 'battle_ended';
  else if (b.phase === 'game_over') phase = 'game_over';

  const mappedPendingChoice: OnlinePendingChoice | null = b.pendingChoice
    ? {
        ...b.pendingChoice,
        owner: flipOwner(b.pendingChoice.owner, myRole),
      }
    : null;

  const gameState: GameState = {
    mode: 'pvp_online',
    battleFormat: room.format,
    phase,
    roundNumber: b.roundNumber,
    player1,
    player2,
    activeBattleQueue: mappedQueue,
    currentTurnIndex: b.currentTurnIndex,
    battleLog: b.battleLog,
    winner: mappedWinner,
    defeatReason: b.defeatReason,
    finalCardCounts: mappedCounts,
    historyRoundsCount: b.roundNumber,
    botMemory: createInitialBotMemory(),
  };

  return {
    gameState,
    myLockedIn: meSnap.lockedIn,
    opponentLockedIn: oppSnap.lockedIn,
    myNextRoundReady: meSnap.nextRoundReady,
    opponentNextRoundReady: oppSnap.nextRoundReady,
    pendingChoice: mappedPendingChoice,
  };
}

export interface OnlineQueueStatus {
  searching: boolean;
  format: BattleFormat | null;
  startedAt: number | null;
  queueSize: number;
}

type RoomListener = (room: OnlineRoomView | null) => void;
type QueueListener = (status: OnlineQueueStatus) => void;
type StepListener = (step: OnlineBattleStepEvent) => void;
type RewardsListener = (rewards: OnlineBattleRewardsEvent) => void;
type ErrorListener = (message: string) => void;
type ClosedListener = (message: string) => void;
type ConnectionListener = (connected: boolean) => void;

const EMPTY_QUEUE_STATUS: OnlineQueueStatus = {
  searching: false,
  format: null,
  startedAt: null,
  queueSize: 0,
};

class OnlineMultiplayerClient {
  private ws: WebSocket | null = null;
  private isAuthed = false;
  private currentRoom: OnlineRoomView | null = null;
  private queueStatus: OnlineQueueStatus = { ...EMPTY_QUEUE_STATUS };
  private pendingMessages: Record<string, unknown>[] = [];
  private pingTimer: ReturnType<typeof setInterval> | null = null;
  private reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  private manualDisconnect = false;

  private roomListeners = new Set<RoomListener>();
  private queueListeners = new Set<QueueListener>();
  private stepListeners = new Set<StepListener>();
  private rewardsListeners = new Set<RewardsListener>();
  private errorListeners = new Set<ErrorListener>();
  private closedListeners = new Set<ClosedListener>();
  private connectionListeners = new Set<ConnectionListener>();

  getRoom(): OnlineRoomView | null {
    return this.currentRoom;
  }

  getQueueStatus(): OnlineQueueStatus {
    return this.queueStatus;
  }

  isConnected(): boolean {
    return Boolean(this.ws && this.ws.readyState === WebSocket.OPEN && this.isAuthed);
  }

  connect(): void {
    const token = getAuthToken();
    if (!token) return;

    if (
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN ||
        this.ws.readyState === WebSocket.CONNECTING)
    ) {
      if (this.ws.readyState === WebSocket.OPEN && !this.isAuthed) {
        this.ws.send(JSON.stringify({ type: 'auth', token }));
      }
      return;
    }

    this.manualDisconnect = false;
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const url = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(url);
    this.ws = ws;
    this.isAuthed = false;

    ws.onopen = () => {
      const activeToken = getAuthToken();
      if (!activeToken) {
        ws.close();
        return;
      }
      ws.send(JSON.stringify({ type: 'auth', token: activeToken }));
      this.startPing();
    };

    ws.onmessage = (event) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(String(event.data)) as Record<string, unknown>;
      } catch {
        return;
      }
      const type = typeof msg.type === 'string' ? msg.type : '';

      if (type === 'pong') return;

      if (type === 'auth:ok') {
        this.isAuthed = true;
        this.connectionListeners.forEach((cb) => cb(true));
        this.flushQueue();
        return;
      }

      if (type === 'queue:status') {
        const nextStatus: OnlineQueueStatus = {
          searching: Boolean(msg.searching),
          format:
            msg.format === 'custom_15' || msg.format === 'all_cards'
              ? msg.format
              : null,
          startedAt: typeof msg.startedAt === 'number' ? msg.startedAt : null,
          queueSize: typeof msg.queueSize === 'number' ? msg.queueSize : 0,
        };
        this.queueStatus = nextStatus;
        this.queueListeners.forEach((cb) => cb(nextStatus));
        return;
      }

      if (type === 'room:state') {
        const room = msg.room as OnlineRoomView;
        this.currentRoom = room;
        this.roomListeners.forEach((cb) => cb(room));
        return;
      }

      if (type === 'room:left') {
        this.currentRoom = null;
        this.roomListeners.forEach((cb) => cb(null));
        return;
      }

      if (type === 'room:closed') {
        const text =
          typeof msg.message === 'string'
            ? msg.message
            : 'Комната была закрыта';
        this.currentRoom = null;
        this.roomListeners.forEach((cb) => cb(null));
        this.closedListeners.forEach((cb) => cb(text));
        return;
      }

      if (type === 'battle:step') {
        const step: OnlineBattleStepEvent = {
          actorInstanceId: String(msg.actorInstanceId ?? ''),
          effectiveCard: msg.effectiveCard as CardDefinition,
          extraShieldCardId:
            typeof msg.extraShieldCardId === 'string'
              ? msg.extraShieldCardId
              : null,
          room: msg.room as OnlineRoomView,
        };
        this.currentRoom = step.room;
        this.stepListeners.forEach((cb) => cb(step));
        return;
      }

      if (type === 'battle:rewards') {
        const rewards = msg as unknown as OnlineBattleRewardsEvent;
        if (rewards.account) {
          applyAccountBundle(rewards.account);
        }
        this.rewardsListeners.forEach((cb) => cb(rewards));
        return;
      }

      if (type === 'error') {
        const errText =
          typeof msg.message === 'string'
            ? msg.message
            : 'Ошибка сетевого соединения';
        this.errorListeners.forEach((cb) => cb(errText));
      }
    };

    ws.onclose = () => {
      if (this.ws === ws) {
        this.ws = null;
      }
      this.isAuthed = false;
      this.stopPing();
      if (this.queueStatus.searching) {
        this.queueStatus = { ...EMPTY_QUEUE_STATUS };
        this.queueListeners.forEach((cb) => cb(this.queueStatus));
      }
      this.connectionListeners.forEach((cb) => cb(false));

      if (!this.manualDisconnect && getAuthToken()) {
        this.reconnectTimer = setTimeout(() => {
          this.connect();
        }, 1500);
      }
    };
  }

  disconnect(): void {
    this.manualDisconnect = true;
    this.isAuthed = false;
    this.currentRoom = null;
    this.queueStatus = { ...EMPTY_QUEUE_STATUS };
    this.pendingMessages = [];
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.stopPing();
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // ignore
      }
      this.ws = null;
    }
    this.queueListeners.forEach((cb) => cb(this.queueStatus));
    this.roomListeners.forEach((cb) => cb(null));
  }

  private startPing(): void {
    this.stopPing();
    this.pingTimer = setInterval(() => {
      if (this.ws && this.ws.readyState === WebSocket.OPEN) {
        this.ws.send(JSON.stringify({ type: 'ping' }));
      }
    }, 20000);
  }

  private stopPing(): void {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
  }

  private flushQueue(): void {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN || !this.isAuthed) return;
    const items = [...this.pendingMessages];
    this.pendingMessages = [];
    for (const msg of items) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private send(payload: Record<string, unknown>): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isAuthed) {
      this.ws.send(JSON.stringify(payload));
      return;
    }
    this.pendingMessages.push(payload);
    this.connect();
  }

  joinQueue(format: BattleFormat, side: CardSide): void {
    this.send({ type: 'queue:join', format, side });
  }

  leaveQueue(): void {
    this.queueStatus = { ...EMPTY_QUEUE_STATUS };
    this.queueListeners.forEach((cb) => cb(this.queueStatus));
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isAuthed) {
      this.ws.send(JSON.stringify({ type: 'queue:leave' }));
    }
  }

  createRoom(format: BattleFormat, side: CardSide): void {
    this.send({ type: 'room:create', format, side });
  }

  joinRoom(roomCode: string, side: CardSide): void {
    this.send({
      type: 'room:join',
      roomCode: roomCode.trim().toUpperCase(),
      side,
    });
  }

  leaveRoom(): void {
    this.currentRoom = null;
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.isAuthed) {
      this.ws.send(JSON.stringify({ type: 'room:leave' }));
    }
    this.roomListeners.forEach((cb) => cb(null));
  }

  setSide(side: CardSide): void {
    this.send({ type: 'room:set_side', side });
  }

  setFormat(format: BattleFormat): void {
    this.send({ type: 'room:set_format', format });
  }

  setReady(ready: boolean): void {
    this.send({ type: 'room:set_ready', ready });
  }

  backToLobby(): void {
    this.send({ type: 'room:back_to_lobby' });
  }

  lockSelection(cardIds: string[]): void {
    this.send({ type: 'battle:lock_selection', cardIds });
  }

  submitBattleChoice(cardId: string | null): void {
    this.send({ type: 'battle:choice', cardId });
  }

  confirmNextRound(): void {
    this.send({ type: 'battle:next_round' });
  }

  surrender(): void {
    this.send({ type: 'battle:surrender' });
  }

  subscribeRoom(cb: RoomListener): () => void {
    this.roomListeners.add(cb);
    return () => this.roomListeners.delete(cb);
  }

  onQueueStatus(cb: QueueListener): () => void {
    this.queueListeners.add(cb);
    return () => this.queueListeners.delete(cb);
  }

  onBattleStep(cb: StepListener): () => void {
    this.stepListeners.add(cb);
    return () => this.stepListeners.delete(cb);
  }

  onBattleRewards(cb: RewardsListener): () => void {
    this.rewardsListeners.add(cb);
    return () => this.rewardsListeners.delete(cb);
  }

  onError(cb: ErrorListener): () => void {
    this.errorListeners.add(cb);
    return () => this.errorListeners.delete(cb);
  }

  onRoomClosed(cb: ClosedListener): () => void {
    this.closedListeners.add(cb);
    return () => this.closedListeners.delete(cb);
  }

  onConnectionChange(cb: ConnectionListener): () => void {
    this.connectionListeners.add(cb);
    return () => this.connectionListeners.delete(cb);
  }
}

export const onlineClient = new OnlineMultiplayerClient();

/**
 * Card Game Core Type Definitions
 */

export type CardSide = 'resistance' | 'dark_side';

export type CardType =
  | 'creature'     // Существо (люди, техника, животные, нежить, духи, големы)
  | 'magic'        // Заклинание (магия, наука, болезни, явления)
  | 'virus';       // Вирус (не блокируется защитой от заклинаний)

export type EffectAction =
  | 'destroy'
  | 'protect'
  | 'disable'
  | 'reduce_rank'
  | 'revive'
  | 'reanimate_battle'
  | 'evacuate'
  | 'rewind'
  | 'reveal'
  | 'replace'
  | 'summon'
  | 'cancel_ability'
  | 'remove_protection'
  | 'strip_armor'
  | 'hypnotize'
  | 'reduce_initiative';

export interface TargetFilter {
  side?: 'ally' | 'enemy' | 'all' | 'self';
  types?: CardType[];
  excludeTypes?: CardType[];
  maxRank?: number;
  minRank?: number;
  exactRank?: number;
  hasArmor?: boolean;
  maxArmor?: number;
  hasDodge?: boolean;
  cardIds?: string[];
  excludeCardIds?: string[];
  onlyUnacted?: boolean; // e.g. Электро-ловушка disables cards that haven't acted yet
  limit?: number; // e.g. 1 or 2
  priority?: 'highest_rank' | 'lowest_rank' | 'highest_initiative' | 'lowest_initiative' | 'first';
}

export interface CardEffect {
  action: EffectAction;
  target?: TargetFilter;
  combinedTargets?: TargetFilter[]; // Union of target pools sharing a single priority/limit cap
  protectAgainst?: CardType[];
  amount?: number;
  ignoreProtection?: boolean;
  ignoreArmor?: boolean;
  ignoreDodge?: boolean;
  stripDodge?: boolean;
  cancelCardId?: string;
  reviveFilter?: TargetFilter;
  destroySelf?: boolean;
  allowSelfReplace?: boolean;
  replaceFilter?: {
    types?: CardType[];
  };
  summonCardIds?: string[];
  returnSelfToHand?: boolean;
  removeProtectionFromCardIds?: string[];
  description: string;
}

export interface CardDefinition {
  id: string;
  name: string;
  side: CardSide;
  type: CardType;
  rank: number;
  initiative: number;
  armor?: number;
  dodge?: number;
  description: string;
  effects: CardEffect[];
  icon: string; // SVG icon identifier
  image: string; // Card front artwork PNG
  isSingleUse?: boolean;
  isHiddenSpell?: boolean; // If true, never placed into starting hand; summoned/swapped dynamically
  hiddenSummonNote?: string; // Label explaining how this hidden card enters play
}

export interface AppliedProtection {
  threat: CardType;
  sourceInstanceId: string;
  sourceCardId?: string;
  sourceCardName: string;
  sourceIsCreature: boolean;
}

export interface AppliedBlock {
  sourceInstanceId: string;
  sourceCardName: string;
  sourceIsCreature: boolean;
}

export interface BattleCard {
  instanceId: string;
  slotIndex?: number;
  card: CardDefinition;
  owner: 'player1' | 'player2';
  currentRank: number;
  currentInitiative: number;
  currentArmor: number;
  currentDodge: number;
  isDestroyed: boolean;
  isDisabled: boolean;
  isCancelled: boolean;
  isEvacuated?: boolean;
  isHypnotized?: boolean;
  protectedAgainst: CardType[];
  protectionSources?: AppliedProtection[];
  cancelSources?: AppliedBlock[];
  hasActed: boolean;
  revealed: boolean;
}

export interface LogEntry {
  id: string;
  type:
    | 'info'
    | 'activate'
    | 'destroy'
    | 'armor_break'
    | 'dodge'
    | 'protect'
    | 'disable'
    | 'reduce_rank'
    | 'revive'
    | 'rewind'
    | 'reveal'
    | 'replace'
    | 'cancel'
    | 'strip_armor'
    | 'hypnotize'
    | 'reduce_initiative'
    | 'fail';
  sourceCard?: {
    name: string;
    side: CardSide;
    type: CardType;
  };
  targetCard?: {
    name: string;
    side: CardSide;
    type: CardType;
  };
  message: string;
  timestamp: number;
}

export type GameMode = 'bot' | 'pvp_local';

export type BattleFormat = 'custom_15' | 'all_cards';

export type GamePhase =
  | 'menu'
  | 'deck_builder'
  | 'cards_catalog'
  | 'campaign_select'
  | 'campaign_map'
  | 'p1_select'
  | 'pass_device'
  | 'p2_select'
  | 'ready_to_battle'
  | 'battle_resolving'
  | 'battle_ended'
  | 'game_over';

export interface CampaignContext {
  side: CardSide;
  stageId: number;
}

export interface PlayerState {
  id: 'player1' | 'player2';
  name: string;
  side: CardSide;
  isBot: boolean;
  hand: CardDefinition[];
  discard: CardDefinition[];
  selectedCardIds: string[];
}

export type DefeatReason = 'empty_hand' | 'turn_limit' | 'surrender';

export interface BotMemory {
  lastSchemeId?: string;
  recentSchemeIds: string[];
  lastBotCardIds: string[];
  enemyPlayedCounts: Record<string, number>;
  enemyRecentRounds: string[][];
}

export interface GameState {
  mode: GameMode;
  battleFormat?: BattleFormat;
  phase: GamePhase;
  roundNumber: number;
  player1: PlayerState;
  player2: PlayerState;
  activeBattleQueue: BattleCard[];
  currentTurnIndex: number;
  battleLog: LogEntry[];
  winner: 'player1' | 'player2' | null;
  defeatReason?: DefeatReason;
  finalCardCounts?: {
    player1: number;
    player2: number;
  };
  historyRoundsCount: number;
  campaign?: CampaignContext;
  botMemory?: BotMemory;
}

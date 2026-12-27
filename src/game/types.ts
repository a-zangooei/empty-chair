export type Keyword =
  | 'Armed'
  | 'Business'
  | 'Criminal'
  | 'Government'
  | 'Media'
  | 'Social';

export type CardType =
  | 'Presidente'
  | 'Group'
  | 'Reminder'
  | 'Personality'
  | 'Agent'
  | 'Crisis'
  | 'PowerShift'
  | 'ScoringRound'
  | 'HiddenAgenda';

export type PlayerMark = 'flower' | 'star' | 'sun' | 'bird' | 'spearhead';

export type AIArchetype =
  | 'opportunist' // قدرت‌طلب و فرصت‌جو
  | 'coalition'   // ائتلاف‌ساز و مذاکره‌گر
  | 'economic'    // اقتصادی و منابع‌محور
  | 'disruptor';  // بحران‌ساز و ریسک‌پذیر

export interface AgendaRequirement {
  type: 'mixed' | 'specific' | 'distinct_keywords' | 'flat_bonus';
  count?: number;
  keywords?: Keyword[];
  cardScope?: 'group_or_agent' | 'crisis' | 'any' | 'pop_token';
  /** For distinct_keywords: e.g. 1 each of 4 Keywords */
  distinctCount?: number;
  /** For flat_bonus agendas: Hard Power, Collector, Crisis-monger */
  bonusPerArmedInBase?: number;
  bonusPerArmedCrisisInStash?: number;
  bonusPerGroupInBase?: number;
  bonusPerAgentInBase?: number;
  bonusPerCrisisInStash?: number;
}

export interface CardDef {
  id: string;
  csvRow: number;
  type: CardType;
  nameEn: string;
  nameFa: string;
  keywords: Keyword[];
  chronic?: boolean;
  keyNumber?: number;
  assistsCoup?: boolean;
  rulesFa: string;
  rulesEn: string;
  flavorFa?: string;
  flavorEn?: string;
  pdfRef: string;
  quantity: number;
  /** Structured metadata for exact rule-engine execution */
  personalityAbility?:
    | { kind: 'free_contribution'; keyword: Keyword }
    | { kind: 'free_immediate_resolve'; keyword: Keyword }
    | { kind: 'take_control_with_pop'; keyword: Keyword }
    | { kind: 'remove_coup_assist' };
  personalityCountsAsAgent?: Keyword[];
  personalityNoCoup?: boolean;
  personalityNoPopInSets?: boolean;
  personalityCoupPresidenteBonus?: number; // Colonel Mostaza +5 VP once
  agentControlled?:
    | 'assists_coup'
    | 'avoid_penalty_armed'
    | 'avoid_penalty_business'
    | 'avoid_penalty_criminal'
    | 'avoid_penalty_government'
    | 'avoid_penalty_media'
    | 'avoid_penalty_social'
    | 'free_second_action';
  agentAffiliated?:
    | { kind: 'free_contribution'; keyword: Keyword }
    | { kind: 'refresh_all'; keyword: Keyword }
    | { kind: 'remove_control'; keyword: Keyword }
    | { kind: 'recover_discard'; keyword: Keyword };
  scoringKeywords?: Keyword[];
  agendaRequirements?: AgendaRequirement[];
  agendaLabelFa?: string;
  powerShiftId?:
    | 'law_and_disorder'
    | 'cyber_chaos'
    | 'global_slump'
    | 'political_tribalism'
    | 'communications_failures'
    | 'help_thy_neighbor';
}

export interface CardInstance {
  uid: string;
  cardId: string;
  exhausted: boolean;
}

export interface CrisisSlotToken {
  playerId: number;
  placedAtStep: number;
}

export interface AgoraCrisisEntry {
  card: CardInstance;
  tokens: CrisisSlotToken[];
}

export interface PlayerState {
  id: number;
  name: string;
  titleFa: string;
  archetype: AIArchetype;
  archetypeLabelFa: string;
  archetypeDescFa: string;
  mark: PlayerMark;
  color: string;
  colorSoft: string;
  personalityId: string;
  vp: number;
  popTokens: number;
  unassignedTokens: number;
  poolTokens: number; // Remaining tokens in Pool belonging to this player (design limit = 14)
  powerBase: CardInstance[]; // Controlled Groups and Agents (1 player token on each)
  hand: CardInstance[];
  stash: CardInstance[]; // Face-down Crises and Hidden Agendas
  passed: boolean;
  eliminated: boolean;
  // Per-turn flags (reset at Housekeeping)
  personalityAbilityUsedThisTurn: boolean;
  presidenteContributionUsedThisTurn: boolean;
  mostazaCoupBonusAwarded: boolean;
  // Setup transparency log
  personalityDraftIds: string[];
  groupDraftIds: string[];
  discardedOpeningGroupId: string;
}

export interface OptionalRules {
  shallowDeck: boolean;       // 9.1
  doomGeneration: boolean;    // 9.2
  powerShift: boolean;        // 9.3
  criminalCronies: boolean;   // 9.4
  voteEarlyAndOften: boolean; // 9.5
}

export type GamePhase =
  | 'SETUP'
  | 'CARD_DRAW'
  | 'PLAYER_TURNS'
  | 'HOUSEKEEPING'
  | 'CRISIS_RESOLUTION'
  | 'SCORING_ROUND'
  | 'GAME_OVER';

export type ActionType =
  | 'TAKE_CONTROL'
  | 'CONTRIBUTE_CRISIS'
  | 'IMMEDIATE_RESOLVE_CRISIS'
  | 'USE_AGENT_AFFILIATED'
  | 'USE_PERSONALITY_ABILITY'
  | 'THREATEN'
  | 'COUP'
  | 'PLAY_SCORING_ROUND'
  | 'PLAY_STASH_CRISIS'
  | 'CONSOLIDATE'
  | 'PASS'
  | 'SECOND_ACTION_MARKER';

export interface PlayerAction {
  type: ActionType;
  playerId: number;
  // Paying for a 2nd action in same segment
  isSecondAction?: boolean;
  secondActionCost?: 'player_token' | 'pop_token' | { agentUid: string };
  // Action-specific payload
  cardUid?: string;
  source?: 'hand' | 'agora' | 'stash' | 'discard';
  crisisUid?: string;
  exhaustCardUids?: string[];
  usePresidenteFree?: boolean;
  usePersonalityFree?: boolean;
  useAgentFreeUid?: string;
  targetPlayerId?: number;
  keyword?: Keyword;
  popSpend?: number;
  defenderExhaustUids?: string[]; // optional explicit defender card choices; otherwise chosen by defender AI
  defenderPopSpend?: number;      // optional explicit defender pop spend (0..defender.popTokens)
  helpThyNeighborAssists?: Array<{ playerId: number; exhaustCardUids: string[] }>; // optional explicit assists for Help Thy Neighbor
  coupRewardChoice?: 'self_vp_and_pop' | 'target_lose_vp';
  ignoredKeyword?: Keyword;
  // Consolidate payload
  freeCardUids?: string[];
  discardGroupUid?: string;
  stashHiddenAgendaUid?: string;
  stashSource?: 'hand' | 'agora';
  // Target for remove_control or recover_discard
  targetCardUid?: string;
  // For immediate crisis resolution with free personality ability
  freeImmediateResolve?: boolean;
  // For Presidente Alo Presidente flavor (no mechanical effect)
  usePopForThreatenAsPresidente?: boolean;
}

export interface ActionAlternative {
  labelFa: string;
  actionType: ActionType;
  score: number;
  reasonFa: string;
}

export interface RuleLogEntry {
  step: number;
  gameTurn: number;
  phase: GamePhase;
  playerId: number | null;
  actorName: string;
  actionType: string;
  actionLabelFa: string;
  ruleRef: string;
  involvedCardIds: string[];
  costSummaryFa: string;
  resultSummaryFa: string;
  stateDiffFa: string[];
  narrativeFa: string;
  educationalFa: string;
  aiReasonFa?: string;
  alternatives?: ActionAlternative[];
  diceRoll?: {
    attackerDie: number;
    defenderDie: number;
    attackerForce: number;
    defenderForce: number;
    attackerTotal: number;
    defenderTotal: number;
    assists?: Array<{ playerId: number; bonus: number }>;
  };
  newGlossaryTerms?: string[];
  timestamp: number;
}

export interface SetBreakdown {
  labelFa: string;
  cardIds: string[];
  usedPopWildcard: boolean;
  vp: number;
}

export interface PlayerFinalScore {
  playerId: number;
  playerName: string;
  baseVp: number;
  agendaSource: 'personality' | 'hidden_agenda';
  agendaCardId: string;
  agendaNameFa: string;
  agendaNameEn: string;
  agendaVp: number;
  sets: SetBreakdown[];
  flatDetailsFa: string[];
  mostazaBonus: number;
  totalVp: number;
  personalityAgendaVp: number;
  hiddenAgendaCandidates: Array<{ cardId: string; nameFa: string; vp: number }>;
  isPresidente: boolean;
  isWinner: boolean;
}

export interface GameState {
  seed: number;
  rngState: number;
  optionalRules: OptionalRules;
  step: number;
  gameTurn: number;
  phase: GamePhase;
  // Seating order: 0 -> 1 -> 2 -> 3 (clockwise = left neighbor = (i + 1) % 4)
  players: PlayerState[];
  firstPlayerId: number;
  activePlayerId: number;
  presidenteId: number;
  presidenteStartOfTurnId: number;
  presidenteCardExhausted: boolean;
  // Sub-state inside a player-turn segment for 2nd action
  actionsTakenThisSegment: number;
  // Decks & public zones
  drawDeck: CardInstance[];
  doomPile: CardInstance[];
  discardPile: CardInstance[]; // Top is last element
  agoraCrises: AgoraCrisisEntry[];
  agoraCards: CardInstance[]; // Free Groups, Agents, Hidden Agendas, Scoring Rounds in Agora
  activePowerShifts: CardInstance[]; // Effects limited to current Game-turn
  pendingNextTurnPowerShifts: CardInstance[]; // Drawn from Crisis reward during Final Phase
  removedCards: CardInstance[]; // Scoring Rounds executed, shallow deck removals
  // Shared Pop Token supply (reference: rulebook بند 2.2 says 12 Pop Tokens; counter sheet shows 13)
  popSupply: number;
  // Resolution queues
  pendingCrisisOrder: string[]; // uids of Agora Crises left to resolve
  scoringRoundsExecuted: number;
  // Elimination / ending
  endReason?: 'scoring_rounds_complete' | 'player_eliminated';
  eliminatedPlayerIds: number[];
  finalScores?: PlayerFinalScore[];
  winnerId?: number;
  // Logs & learning state
  logs: RuleLogEntry[];
  seenGlossaryTerms: string[];
  // Setup method disclosure
  setupNotesFa: string[];
  // Sequence counter for unique CardInstance uids
  uidCounter: number;
}

export interface GameSnapshot {
  step: number;
  labelFa: string;
  stateJson: string; // Serialized GameState WITHOUT logs duplication to keep RAM light
  logsCount: number;
}

export interface DiscrepancyItem {
  id: string;
  titleFa: string;
  sourceConflictFa: string;
  resolutionFa: string;
}

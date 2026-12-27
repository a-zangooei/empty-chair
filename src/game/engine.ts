import {
  AGENTS,
  CRISES,
  getCardDef,
  GROUPS,
  HIDDEN_AGENDAS,
  PERSONALITIES,
  POWER_SHIFTS,
  SCORING_ROUNDS,
} from './cards';
import { buildActionPresentation, detectNewGlossaryTerms, kwFa } from './narrator';
import { nextRandom, normalizeSeed, rollDie, shuffle } from './rng';
import { calculateFinalScores, calculateScoringRound } from './scoring';
import {
  ActionAlternative,
  AIArchetype,
  CardDef,
  CardInstance,
  GameSnapshot,
  GameState,
  Keyword,
  OptionalRules,
  PlayerAction,
  PlayerMark,
  PlayerState,
  RuleLogEntry,
} from './types';

export const DEFAULT_OPTIONAL_RULES: OptionalRules = {
  shallowDeck: false,       // بند 9.1
  doomGeneration: false,    // بند 9.2
  powerShift: false,        // بند 9.3
  criminalCronies: false,   // بند 9.4
  voteEarlyAndOften: false, // بند 9.5
};

/**
 * Seating matches clockwise order where player to the left is (id + 1) % 4,
 * and player to the right is (id + 3) % 4.
 * Colors & marks follow chair-ctrs-13-nov-22 PDF directly.
 */
export const AI_ROSTER: Array<{
  name: string;
  titleFa: string;
  archetype: AIArchetype;
  archetypeLabelFa: string;
  archetypeDescFa: string;
  mark: PlayerMark;
  color: string;
  colorSoft: string;
}> = [
  {
    name: 'آرتورو',
    titleFa: 'بازیکن ۱',
    archetype: 'opportunist',
    archetypeLabelFa: 'قدرت‌طلب و فرصت‌جو',
    archetypeDescFa: 'به دنبال ریاست‌جمهوری، کودتاهای حساب‌شده و کنترل سریع نهادهای نظامی و دولتی است.',
    mark: 'flower',
    color: '#2e8b63',
    colorSoft: 'rgba(46, 139, 99, 0.16)',
  },
  {
    name: 'بئاتریس',
    titleFa: 'بازیکن ۲',
    archetype: 'coalition',
    archetypeLabelFa: 'ائتلاف‌ساز و مذاکره‌گر',
    archetypeDescFa: 'با تنوع ویژگی‌ها، جذب عامل‌ها و مشارکت در بحران‌ها امتیاز بلندمدت و محبوبیت جمع می‌کند.',
    mark: 'star',
    color: '#c4546b',
    colorSoft: 'rgba(196, 84, 107, 0.16)',
  },
  {
    name: 'کارلوس',
    titleFa: 'بازیکن ۳',
    archetype: 'economic',
    archetypeLabelFa: 'اقتصادی و منابع‌محور',
    archetypeDescFa: 'روی گروه‌های تجاری، مدیریت دقیق مهره‌های نفوذ و زمان‌بندی هوشمندانهٔ امتیازشماری تمرکز دارد.',
    mark: 'sun',
    color: '#d49d2a',
    colorSoft: 'rgba(212, 157, 42, 0.18)',
  },
  {
    name: 'دانیلا',
    titleFa: 'بازیکن ۴',
    archetype: 'disruptor',
    archetypeLabelFa: 'بحران‌ساز و ریسک‌پذیر',
    archetypeDescFa: 'با تهدید رقبا، حل فوری بحران‌ها و استفاده از جریمه‌های ذخیره رقبای پیشتاز را متوقف می‌کند.',
    mark: 'spearhead',
    color: '#3c8ab8',
    colorSoft: 'rgba(60, 138, 184, 0.16)',
  },
];

export const MAX_PLAYER_TOKENS = 14;
export const INITIAL_POP_SUPPLY = 12; // بند 2.2 (counter sheet PDF prints 13; audit noted)

function makeInstance(state: GameState, cardId: string): CardInstance {
  state.uidCounter += 1;
  return { uid: `c${state.uidCounter}-${cardId}`, cardId, exhausted: false };
}

function getAllActivePowerShiftIds(state: GameState): Set<string> {
  const s = new Set<string>();
  for (const c of state.activePowerShifts) {
    const d = getCardDef(c.cardId);
    if (d.powerShiftId) s.add(d.powerShiftId);
  }
  return s;
}

export function getMaxCrisisContributions(state: GameState): number {
  return state.optionalRules.voteEarlyAndOften ? 5 : state.players.length;
}

export function playerCrisisTokensCount(state: GameState, playerId: number): number {
  let count = 0;
  for (const cr of state.agoraCrises) {
    for (const t of cr.tokens) {
      if (t.playerId === playerId) count += 1;
    }
  }
  return count;
}

/**
 * Rule بند 3.0: Gain 1 Player Token from player's Pool (design limit 14).
 */
export function gainPlayerTokens(player: PlayerState, amount: number): number {
  const actual = Math.min(Math.max(0, amount), player.poolTokens);
  player.poolTokens -= actual;
  player.unassignedTokens += actual;
  return actual;
}

/**
 * Rule بند 6.2: Lose Player Token to Pool (prefer unassigned, else controlled Group/Agent -> Agora).
 * Returns descriptions of lost tokens.
 */
export function losePlayerTokens(
  state: GameState,
  player: PlayerState,
  amount: number,
  requiredKeywords?: Keyword[],
  onlyCardControl?: boolean,
): string[] {
  const notes: string[] = [];
  let remaining = amount;

  while (remaining > 0) {
    if (!onlyCardControl && player.unassignedTokens > 0) {
      player.unassignedTokens -= 1;
      player.poolTokens += 1;
      notes.push(`${player.name}: ۱ مهرهٔ نفوذ آزاد به بانک بازگشت`);
      remaining -= 1;
      continue;
    }

    // Remove from a controlled Group or Agent matching requiredKeywords (if any)
    const eligible = player.powerBase.filter((inst) => {
      if (!requiredKeywords || requiredKeywords.length === 0) return true;
      const d = getCardDef(inst.cardId);
      return d.keywords.some((kw) => requiredKeywords.includes(kw));
    });

    if (eligible.length === 0) break;

    // Prefer losing an Agent or card with fewest keywords when player chooses
    const pick = eligible.slice().sort((a, b) => {
      const da = getCardDef(a.cardId);
      const db = getCardDef(b.cardId);
      if (da.type === 'Group' && db.type !== 'Group') return 1;
      if (db.type === 'Group' && da.type !== 'Group') return -1;
      return da.keywords.length - db.keywords.length;
    })[0];

    player.powerBase = player.powerBase.filter((c) => c.uid !== pick.uid);
    pick.exhausted = false;
    state.agoraCards.push(pick);
    player.poolTokens += 1;
    notes.push(`${player.name} کنترل «${getCardDef(pick.cardId).nameFa}» را از دست داد (به میدان رفت)`);
    remaining -= 1;
  }

  return notes;
}

export function gainPopTokens(state: GameState, player: PlayerState, amount: number): number {
  // Rule بند 2.2: "Players may make or substitute more Popularity Tokens." Still track supply faithfully.
  const actual = Math.max(0, amount);
  player.popTokens += actual;
  state.popSupply = Math.max(0, state.popSupply - actual);
  return actual;
}

export function losePopTokens(state: GameState, player: PlayerState, amount: number): number {
  const actual = Math.min(player.popTokens, Math.max(0, amount));
  player.popTokens -= actual;
  state.popSupply += actual;
  return actual;
}

export function hasPenaltyShield(player: PlayerState, crisisKeywords: Keyword[]): boolean {
  for (const inst of player.powerBase) {
    const def = getCardDef(inst.cardId);
    if (!def.agentControlled) continue;
    if (def.agentControlled === 'avoid_penalty_armed' && crisisKeywords.includes('Armed')) return true;
    if (def.agentControlled === 'avoid_penalty_business' && crisisKeywords.includes('Business')) return true;
    if (def.agentControlled === 'avoid_penalty_criminal' && crisisKeywords.includes('Criminal')) return true;
    if (def.agentControlled === 'avoid_penalty_government' && crisisKeywords.includes('Government')) return true;
    if (def.agentControlled === 'avoid_penalty_media' && crisisKeywords.includes('Media')) return true;
    if (def.agentControlled === 'avoid_penalty_social' && crisisKeywords.includes('Social')) return true;
  }
  return false;
}

function appendLog(
  state: GameState,
  partial: Omit<RuleLogEntry, 'step' | 'gameTurn' | 'phase' | 'timestamp'>,
): void {
  state.logs.push({
    ...partial,
    step: state.step,
    gameTurn: state.gameTurn,
    phase: state.phase,
    timestamp: Date.now(),
  });
}

function choosePersonalityForArchetype(draftIds: string[], archetype: AIArchetype): string {
  const prefs: Record<AIArchetype, Keyword[]> = {
    opportunist: ['Government', 'Criminal', 'Business', 'Media', 'Social'],
    coalition: ['Social', 'Media', 'Government', 'Business', 'Criminal'],
    economic: ['Business', 'Government', 'Media', 'Social', 'Criminal'],
    disruptor: ['Criminal', 'Media', 'Business', 'Government', 'Social'],
  };
  const order = prefs[archetype];
  let bestId = draftIds[0];
  let bestScore = -999;
  for (const id of draftIds) {
    const def = getCardDef(id);
    const kw = def.keywords[0];
    let score = 10 - order.indexOf(kw);
    if (archetype === 'opportunist' && (id === 'per-mostaza' || id === 'per-mecer')) score += 4;
    if (archetype === 'coalition' && (id === 'per-ernesto' || id === 'per-ofelia' || id === 'per-francisco')) score += 3;
    if (archetype === 'economic' && (id === 'per-emilia' || id === 'per-gilberto' || id === 'per-tomas')) score += 3;
    if (archetype === 'disruptor' && (id === 'per-santiago' || id === 'per-soplete' || id === 'per-chico')) score += 3;
    if (score > bestScore) {
      bestScore = score;
      bestId = id;
    }
  }
  return bestId;
}

function chooseFiveGroupsFromSix(
  groupDefs: CardDef[],
  personalityKw: Keyword,
  archetype: AIArchetype,
): { kept: CardDef[]; discarded: CardDef } {
  const scored = groupDefs.map((g) => {
    let score = g.keywords.length * 3; // Multi-keyword groups are generally stronger
    if (g.keywords.includes(personalityKw)) score += 5;
    if (g.assistsCoup && archetype === 'opportunist') score += 4;
    if (g.assistsCoup && archetype === 'disruptor') score += 2;
    if (g.keywords.includes('Business') && archetype === 'economic') score += 3;
    if (g.keywords.includes('Social') && archetype === 'coalition') score += 2;
    return { g, score };
  });
  scored.sort((a, b) => b.score - a.score);
  return {
    kept: scored.slice(0, 5).map((s) => s.g),
    discarded: scored[5].g,
  };
}

/**
 * Rule بند 3.0: Create a fresh 4-player match with deterministic seed and explicit setup notes.
 */
export function createGame(
  rawSeed: number | string,
  optionalRulesInput: Partial<OptionalRules> = {},
): GameState {
  const seed = normalizeSeed(rawSeed);
  const optionalRules: OptionalRules = { ...DEFAULT_OPTIONAL_RULES, ...optionalRulesInput };

  const state: GameState = {
    seed,
    rngState: seed,
    optionalRules,
    step: 0,
    gameTurn: 1,
    phase: 'SETUP',
    players: [],
    firstPlayerId: 0,
    activePlayerId: 0,
    presidenteId: 0,
    presidenteStartOfTurnId: 0,
    presidenteCardExhausted: false,
    actionsTakenThisSegment: 0,
    drawDeck: [],
    doomPile: [],
    discardPile: [],
    agoraCrises: [],
    agoraCards: [],
    activePowerShifts: [],
    pendingNextTurnPowerShifts: [],
    removedCards: [],
    popSupply: INITIAL_POP_SUPPLY,
    pendingCrisisOrder: [],
    scoringRoundsExecuted: 0,
    eliminatedPlayerIds: [],
    logs: [],
    seenGlossaryTerms: [],
    setupNotesFa: [],
    uidCounter: 0,
  };

  // 1. Shuffle Personalities and deal 3 to each player; each selects 1 (بند 3.0)
  const shufPers = shuffle(PERSONALITIES.map((c) => c.id), state.rngState);
  state.rngState = shufPers.nextState;
  const persDeck = shufPers.result;

  // 2. Shuffle Groups and deal 6 to each player; each keeps 5, discards 1 (بند 3.0)
  const shufGrps = shuffle(GROUPS.map((c) => c.id), state.rngState);
  state.rngState = shufGrps.nextState;
  const grpDeck = shufGrps.result;

  for (let i = 0; i < 4; i++) {
    const profile = AI_ROSTER[i];
    const pDraft = persDeck.slice(i * 3, i * 3 + 3);
    const chosenPersId = choosePersonalityForArchetype(pDraft, profile.archetype);
    const chosenPers = getCardDef(chosenPersId);

    const gDraftIds = grpDeck.slice(i * 6, i * 6 + 6);
    const { kept, discarded } = chooseFiveGroupsFromSix(
      gDraftIds.map(getCardDef),
      chosenPers.keywords[0],
      profile.archetype,
    );

    state.discardPile.push(makeInstance(state, discarded.id));

    state.players.push({
      id: i,
      name: profile.name,
      titleFa: profile.titleFa,
      archetype: profile.archetype,
      archetypeLabelFa: profile.archetypeLabelFa,
      archetypeDescFa: profile.archetypeDescFa,
      mark: profile.mark,
      color: profile.color,
      colorSoft: profile.colorSoft,
      personalityId: chosenPersId,
      vp: 0,
      popTokens: 0,
      unassignedTokens: 5, // 5 unassigned + 5 on Groups + 4 in Pool = 14 (بند 2.2 و 3.0)
      poolTokens: 4,
      powerBase: kept.map((g) => makeInstance(state, g.id)),
      hand: [],
      stash: [],
      passed: false,
      eliminated: false,
      personalityAbilityUsedThisTurn: false,
      presidenteContributionUsedThisTurn: false,
      mostazaCoupBonusAwarded: false,
      personalityDraftIds: pDraft,
      groupDraftIds: gDraftIds,
      discardedOpeningGroupId: discarded.id,
    });
  }

  // Remaining undealt Groups (30 - 24 = 6) go into Draw Deck pool (بند 3.0)
  const remainingGroupIds = grpDeck.slice(24);

  // 3. Separate 24 Crisis cards (بند 3.0)
  const shufCrises = shuffle(CRISES.map((c) => c.id), state.rngState);
  state.rngState = shufCrises.nextState;
  const crisisPool = shufCrises.result;

  let drawCrisisIds: string[];
  if (optionalRules.doomGeneration) {
    // Optional Rule بند 9.2: All 24 Crises go into Draw Deck; no Doom Pile!
    state.doomPile = [];
    drawCrisisIds = crisisPool;
    state.setupNotesFa.push('قانون اختیاری بند 9.2 (تولید قریب‌الوقوع) فعال است: هر ۲۴ بحران داخل دستهٔ اصلی قرار گرفتند و دستهٔ Doom Pile تشکیل نشد.');
  } else {
    state.doomPile = crisisPool.slice(0, 12).map((id) => makeInstance(state, id));
    drawCrisisIds = crisisPool.slice(12);
    state.setupNotesFa.push('توزیع استاندارد بند 3.0: ۱۲ بحران در دستهٔ بحران‌های قریب‌الوقوع (Doom Pile) و ۱۲ بحران در دستهٔ اصلی.');
  }

  let agentIds = AGENTS.map((c) => c.id);
  let hiddenAgendaIds = HIDDEN_AGENDAS.map((c) => c.id);
  let groupForDeckIds = remainingGroupIds.slice();
  let powerShiftIds = optionalRules.powerShift ? POWER_SHIFTS.map((c) => c.id) : [];

  // Optional Rule بند 9.1: Shallow Deck (remove 3 Crises, 2 Groups, 2 Agents, 1 Hidden Agenda, 1 Power Shift if using)
  if (optionalRules.shallowDeck) {
    const rmC = shuffle(drawCrisisIds, state.rngState); state.rngState = rmC.nextState;
    rmC.result.slice(0, 3).forEach((id) => state.removedCards.push(makeInstance(state, id)));
    drawCrisisIds = rmC.result.slice(3);

    const rmG = shuffle(groupForDeckIds, state.rngState); state.rngState = rmG.nextState;
    rmG.result.slice(0, 2).forEach((id) => state.removedCards.push(makeInstance(state, id)));
    groupForDeckIds = rmG.result.slice(2);

    const rmA = shuffle(agentIds, state.rngState); state.rngState = rmA.nextState;
    rmA.result.slice(0, 2).forEach((id) => state.removedCards.push(makeInstance(state, id)));
    agentIds = rmA.result.slice(2);

    const rmH = shuffle(hiddenAgendaIds, state.rngState); state.rngState = rmH.nextState;
    rmH.result.slice(0, 1).forEach((id) => state.removedCards.push(makeInstance(state, id)));
    hiddenAgendaIds = rmH.result.slice(1);

    if (optionalRules.powerShift && powerShiftIds.length > 0) {
      const rmP = shuffle(powerShiftIds, state.rngState); state.rngState = rmP.nextState;
      rmP.result.slice(0, 1).forEach((id) => state.removedCards.push(makeInstance(state, id)));
      powerShiftIds = rmP.result.slice(1);
    }

    state.setupNotesFa.push('قانون اختیاری بند 9.1 (دستهٔ کم‌عمق) فعال است: ۳ بحران، ۲ گروه، ۲ عامل، ۱ دستورکار پنهان' + (optionalRules.powerShift ? ' و ۱ تغییر موازنه' : '') + ' به‌صورت تصادفی از بازی خارج شدند.');
  }

  if (optionalRules.powerShift) {
    state.setupNotesFa.push('قانون اختیاری بند 9.3 (تغییر موازنه) فعال است: کارت‌های Power Shift در دستهٔ اصلی حضور دارند.');
  } else {
    state.setupNotesFa.push('کارت‌های تغییر موازنه (Power Shift - بند 9.3) اختیاری هستند و در این مسابقه غیرفعال‌اند.');
  }
  if (optionalRules.criminalCronies) {
    state.setupNotesFa.push('قانون اختیاری بند 9.4 (هم‌پیاله‌های تبهکار) فعال است.');
  }
  if (optionalRules.voteEarlyAndOften) {
    state.setupNotesFa.push('قانون اختیاری بند 9.5 (سقف مشارکت ۵ نفره در بحران) فعال است.');
  }

  // Shuffle combined deck, split into 4 equal piles, shuffle 1 Scoring Round into each (بند 3.0)
  const combinedIds = [
    ...groupForDeckIds,
    ...drawCrisisIds,
    ...agentIds,
    ...powerShiftIds,
    ...hiddenAgendaIds,
  ];
  const shufCombined = shuffle(combinedIds, state.rngState);
  state.rngState = shufCombined.nextState;
  const combined = shufCombined.result;

  const shufSR = shuffle(SCORING_ROUNDS.map((c) => c.id), state.rngState);
  state.rngState = shufSR.nextState;
  const srIds = shufSR.result;

  const baseSize = Math.floor(combined.length / 4);
  const remainder = combined.length % 4;
  let offset = 0;
  const stacked: CardInstance[] = [];

  for (let p = 0; p < 4; p++) {
    const size = baseSize + (p < remainder ? 1 : 0);
    const subIds = [...combined.slice(offset, offset + size), srIds[p]];
    offset += size;
    const shufSub = shuffle(subIds, state.rngState);
    state.rngState = shufSub.nextState;
    for (const id of shufSub.result) {
      stacked.push(makeInstance(state, id));
    }
  }
  // Draw from top = pop() from end, so index 0 is bottom pile (with 4th SR)
  state.drawDeck = stacked.reverse();

  // 4. Random First Player; El Presidente sits to First Player's RIGHT (بند 3.0)
  const fpStep = nextRandom(state.rngState);
  state.rngState = fpStep.nextState;
  state.firstPlayerId = Math.floor(fpStep.value * 4);
  // Left neighbor is (id + 1) % 4 => Right neighbor is (id + 3) % 4
  state.presidenteId = (state.firstPlayerId + 3) % 4;
  state.presidenteStartOfTurnId = state.presidenteId;
  state.activePlayerId = state.firstPlayerId;

  state.setupNotesFa.push('روش انتخاب شخصیت (بند 3.0): به هر بازیکن ۳ شخصیت تصادفی داده شد و ۱ شخصیت متناسب با سبک بازی‌اش انتخاب کرد.');
  state.setupNotesFa.push('روش انتخاب گروه‌های اولیه (بند 3.0): به هر بازیکن ۶ گروه داده شد؛ ۵ عدد را نگه داشت و ۱ عدد به دستهٔ دورریخته‌ها رفت.');
  state.setupNotesFa.push(`آغازگر دور اول: ${state.players[state.firstPlayerId].name} | رئیس‌جمهور نخست (سمت راست آغازگر): ${state.players[state.presidenteId].name}. در دور اول کودتا ممنوع است و رئیس‌جمهور در پایان دور اول مهرهٔ محبوبیت نمی‌گیرد.`);

  appendLog(state, {
    playerId: null,
    actorName: 'میز بازی',
    actionType: 'SETUP',
    actionLabelFa: 'چیدمان اولیهٔ مسابقه',
    ruleRef: 'بند 3.0',
    involvedCardIds: [],
    costSummaryFa: '—',
    resultSummaryFa: `مسابقه با بذر تصادفی #${seed} چیده شد. آغازگر: ${state.players[state.firstPlayerId].name}؛ رئیس‌جمهور: ${state.players[state.presidenteId].name}.`,
    stateDiffFa: [
      `هر بازیکن ۵ گروه، ۵ مهرهٔ آزاد، ۴ مهره در بانک`,
      `دستهٔ اصلی: ${state.drawDeck.length} کارت (۴ زیر‌دسته با ۱ امتیازشماری در هرکدام)`,
      `دستهٔ بحران‌های قریب‌الوقوع: ${state.doomPile.length} کارت`,
      `دستهٔ دورریخته‌ها: ${state.discardPile.length} کارت (گروه‌های کنارگذاشته‌شدهٔ آغاز بازی)`,
    ],
    narrativeFa: `رئیس‌جمهور فقید، خسوس شیوز، درگذشته است و صندلی قدرت در ویرتوالیا خالی مانده! چهار رهبر با ۵ گروه تحت کنترل وارد صحنه شدند. ${state.players[state.presidenteId].name} فعلاً عنوان رئیس‌جمهور موقت را در دست دارد و ${state.players[state.firstPlayerId].name} نخستین حرکت را انجام خواهد داد.`,
    educationalFa:
      'طبق بند 3.0، هر بازیکن از ۳ شخصیت یکی را و از ۶ گروه ۵ تا را نگه می‌دارد (گروه ششم به دورریخته‌ها می‌رود). هر بازیکن ۱۴ مهرهٔ نفوذ دارد: ۵ روی کارت‌ها، ۵ آزاد، ۴ در بانک. در دور اول کودتا مجاز نیست و رئیس‌جمهور مهرهٔ محبوبیت ثبات نمی‌گیرد.',
    newGlossaryTerms: detectNewGlossaryTerms(state, ['Power Base', 'Doom Pile', 'El Presidente', 'Player Token']),
  });

  // Automatically perform Card Draw Segment of Turn 1 so the player enters right on Turn 1 Player-turn Segment 1!
  state.phase = 'CARD_DRAW';
  executeCardDrawSegment(state);

  return state;
}

/**
 * Rule بند 5.0: Card Draw Segment.
 */
export function executeCardDrawSegment(state: GameState): void {
  state.step += 1;
  state.phase = 'CARD_DRAW';
  state.presidenteStartOfTurnId = state.presidenteId;
  state.activePlayerId = state.firstPlayerId;
  state.actionsTakenThisSegment = 0;

  for (const p of state.players) {
    p.passed = false;
    p.personalityAbilityUsedThisTurn = false;
    p.presidenteContributionUsedThisTurn = false;
  }
  state.presidenteCardExhausted = false;

  const diffs: string[] = [];
  const involvedIds: string[] = [];

  // Move any Power Shifts drawn as Crisis reward in previous Final Phase to active
  if (state.pendingNextTurnPowerShifts.length > 0) {
    for (const ps of state.pendingNextTurnPowerShifts) {
      state.activePowerShifts.push(ps);
      involvedIds.push(ps.cardId);
      diffs.push(`تغییر موازنهٔ معوق «${getCardDef(ps.cardId).nameFa}» در این دور فعال شد`);
      applyImmediatePowerShift(state, ps, diffs);
    }
    state.pendingNextTurnPowerShifts = [];
  }

  // Reveal top card of Doom Pile to Agora (بند 5.0)
  if (state.doomPile.length > 0) {
    const doomCard = state.doomPile.pop()!;
    state.agoraCrises.push({ card: doomCard, tokens: [] });
    involvedIds.push(doomCard.cardId);
    diffs.push(`از دستهٔ قریب‌الوقوع: بحران «${getCardDef(doomCard.cardId).nameFa}» به میدان اضافه شد`);
  }

  // Each player draws 3 cards from Draw Deck (بند 5.0)
  for (const p of state.players) {
    let drawn = 0;
    const toHand: string[] = [];
    const toAgora: string[] = [];
    for (let i = 0; i < 3; i++) {
      if (state.drawDeck.length === 0) break;
      const card = state.drawDeck.pop()!;
      const def = getCardDef(card.cardId);
      drawn += 1;
      involvedIds.push(def.id);
      if (def.type === 'Crisis') {
        state.agoraCrises.push({ card, tokens: [] });
        toAgora.push(`بحران «${def.nameFa}»`);
      } else if (def.type === 'PowerShift') {
        state.activePowerShifts.push(card);
        toAgora.push(`تغییر موازنه «${def.nameFa}»`);
        applyImmediatePowerShift(state, card, diffs);
      } else {
        p.hand.push(card);
        toHand.push(def.nameFa);
      }
    }
    const detail = [
      toHand.length > 0 ? `${toHand.length} کارت به دست` : null,
      toAgora.length > 0 ? `به میدان: ${toAgora.join('، ')}` : null,
    ]
      .filter(Boolean)
      .join(' | ');
    diffs.push(`${p.name} ${drawn} کارت کشید${detail ? ` (${detail})` : ''}`);
  }

  state.phase = 'PLAYER_TURNS';

  appendLog(state, {
    playerId: null,
    actorName: 'بخش کشیدن کارت',
    actionType: 'CARD_DRAW',
    actionLabelFa: `شروع دور ${state.gameTurn} — کشیدن کارت‌ها`,
    ruleRef: 'بند 5.0',
    involvedCardIds: involvedIds,
    costSummaryFa: '—',
    resultSummaryFa: `کارت‌های جدید رو شدند؛ اکنون ${state.agoraCrises.length} بحران در میدان فعال است. نوبت ${state.players[state.activePlayerId].name} است.`,
    stateDiffFa: diffs,
    narrativeFa: `دور ${state.gameTurn} آغاز شد. رویدادهای تازه‌ای کشور را فرا گرفتند و هر یک از چهار رهبر سه کارت جدید دریافت کردند. بحران‌ها و تغییرات اقلیم سیاسی بلافاصله در میدان روباز شدند.`,
    educationalFa:
      'طبق بند 5.0، در ابتدای هر دور یک کارت از Doom Pile رو و به میدان اضافه می‌شود، سپس هر بازیکن ۳ کارت می‌کشد. کارت‌های بحران و تغییر موازنه بلافاصله به میدان می‌روند؛ گروه‌ها، عامل‌ها، دستورکارهای پنهان و مراحل امتیازشماری به دست بازیکن می‌روند.',
    newGlossaryTerms: detectNewGlossaryTerms(
      state,
      state.activePowerShifts.length > 0 ? ['Agora', 'Power Shift'] : ['Agora'],
    ),
  });
}

function applyImmediatePowerShift(state: GameState, card: CardInstance, diffs: string[]): void {
  const def = getCardDef(card.cardId);
  if (def.powerShiftId === 'cyber_chaos') {
    let count = 0;
    for (const p of state.players) {
      for (const c of p.powerBase) {
        const cd = getCardDef(c.cardId);
        if (cd.type === 'Group' && cd.keywords.includes('Government') && !c.exhausted) {
          c.exhausted = true;
          count += 1;
        }
      }
    }
    diffs.push(`اثر فوری «آشوب سایبری»: ${count} گروه دولتی در کل میز از کار افتاد`);
  } else if (def.powerShiftId === 'global_slump') {
    let count = 0;
    for (const p of state.players) {
      for (const c of p.powerBase) {
        const cd = getCardDef(c.cardId);
        if (cd.type === 'Group' && cd.keywords.includes('Business') && !c.exhausted) {
          c.exhausted = true;
          count += 1;
        }
      }
    }
    diffs.push(`اثر فوری «رکود جهانی»: ${count} گروه تجاری در کل میز از کار افتاد`);
  }
}

export function isAffiliated(player: PlayerState, agentDef: CardDef): boolean {
  const persDef = getCardDef(player.personalityId);
  return agentDef.type === 'Agent' && agentDef.keywords.some((kw) => persDef.keywords.includes(kw));
}

export function canPlayerAffordSecondAction(
  state: GameState,
  player: PlayerState,
): Array<'player_token' | 'pop_token' | { agentUid: string }> {
  if (state.actionsTakenThisSegment >= 1) return [];
  const options: Array<'player_token' | 'pop_token' | { agentUid: string }> = [];
  for (const inst of player.powerBase) {
    const def = getCardDef(inst.cardId);
    if (def.agentControlled === 'free_second_action' && !inst.exhausted) {
      options.push({ agentUid: inst.uid });
    }
  }
  if (player.unassignedTokens > 0) options.push('player_token');
  if (player.popTokens > 0) options.push('pop_token');
  return options;
}

/**
 * Find minimal valid sets of unexhausted cards matching a Crisis keyword & keyNumber.
 * Rule بند 5.12: Each card can only contribute ONE keyword to a contribution.
 */
function pickCrisisExhaustCards(
  player: PlayerState,
  crisisDef: CardDef,
  excludeUids: Set<string> = new Set(),
): string[] | null {
  const need = crisisDef.keyNumber ?? 1;
  const eligible = player.powerBase.filter((inst) => {
    if (inst.exhausted || excludeUids.has(inst.uid)) return false;
    const d = getCardDef(inst.cardId);
    return d.keywords.some((kw) => crisisDef.keywords.includes(kw));
  });
  if (eligible.length < need) return null;
  // Prefer single-keyword cards first to save flexible multi-keyword cards
  const ordered = eligible.slice().sort((a, b) => {
    const da = getCardDef(a.cardId);
    const db = getCardDef(b.cardId);
    return da.keywords.length - db.keywords.length;
  });
  return ordered.slice(0, need).map((c) => c.uid);
}

/**
 * Generate ALL legal actions for the active player in the current Player-turn Segment.
 * Strictly obeys every restriction in rules بند 5.11–بند 5.17 و 7.1, and active Power Shifts (بند 9.3).
 */
export function getLegalActions(state: GameState, playerId: number): PlayerAction[] {
  if (state.phase !== 'PLAYER_TURNS') return [];
  const player = state.players[playerId];
  if (!player || player.passed || player.eliminated) return [];
  if (state.activePlayerId !== playerId) return [];

  const isSecond = state.actionsTakenThisSegment === 1;
  const actions: PlayerAction[] = [];
  const activePS = getAllActivePowerShiftIds(state);
  const maxContrib = getMaxCrisisContributions(state);
  const persDef = getCardDef(player.personalityId);

  // 1. TAKE_CONTROL (بند 5.11) — requires unassigned Player Token
  if (player.unassignedTokens > 0) {
    for (const card of player.hand) {
      const def = getCardDef(card.cardId);
      if (def.type === 'Group' || def.type === 'Agent') {
        actions.push({
          type: 'TAKE_CONTROL',
          playerId,
          cardUid: card.uid,
          source: 'hand',
          isSecondAction: isSecond,
        });
      }
    }
    for (const card of state.agoraCards) {
      const def = getCardDef(card.cardId);
      if (def.type === 'Group' || def.type === 'Agent') {
        actions.push({
          type: 'TAKE_CONTROL',
          playerId,
          cardUid: card.uid,
          source: 'agora',
          isSecondAction: isSecond,
        });
      }
    }
  }

  // 2. CONTRIBUTE_CRISIS & IMMEDIATE_RESOLVE_CRISIS (بند 5.12)
  for (const cr of state.agoraCrises) {
    const cDef = getCardDef(cr.card.cardId);
    const canAddToken = player.unassignedTokens > 0 && cr.tokens.length < maxContrib;

    if (canAddToken) {
      // Standard contribution by exhausting Key Number matching cards
      const exhaustUids = pickCrisisExhaustCards(player, cDef);
      if (exhaustUids) {
        actions.push({
          type: 'CONTRIBUTE_CRISIS',
          playerId,
          crisisUid: cr.card.uid,
          exhaustCardUids: exhaustUids,
          isSecondAction: isSecond,
        });
      }

      // El Presidente free contribution once per Game-turn (بند 7.1)
      if (
        state.presidenteId === playerId &&
        !state.presidenteCardExhausted &&
        !player.presidenteContributionUsedThisTurn
      ) {
        actions.push({
          type: 'CONTRIBUTE_CRISIS',
          playerId,
          crisisUid: cr.card.uid,
          usePresidenteFree: true,
          isSecondAction: isSecond,
        });
      }

      // Personality free contribution once per Game-turn
      if (
        persDef.personalityAbility?.kind === 'free_contribution' &&
        !player.personalityAbilityUsedThisTurn &&
        cDef.keywords.includes(persDef.personalityAbility.keyword)
      ) {
        actions.push({
          type: 'CONTRIBUTE_CRISIS',
          playerId,
          crisisUid: cr.card.uid,
          usePersonalityFree: true,
          isSecondAction: isSecond,
        });
      }

      // Affiliated Agent free contribution
      for (const inst of player.powerBase) {
        if (inst.exhausted) continue;
        const aDef = getCardDef(inst.cardId);
        if (
          isAffiliated(player, aDef) &&
          aDef.agentAffiliated?.kind === 'free_contribution' &&
          cDef.keywords.includes(aDef.agentAffiliated.keyword)
        ) {
          actions.push({
            type: 'CONTRIBUTE_CRISIS',
            playerId,
            crisisUid: cr.card.uid,
            useAgentFreeUid: inst.uid,
            isSecondAction: isSecond,
          });
        }
      }
    }

    // Immediate resolution (بند 5.12): free if matching Personality ability, else discard 1 Player or Pop Token
    const hasFreeImm =
      persDef.personalityAbility?.kind === 'free_immediate_resolve' &&
      cDef.keywords.includes(persDef.personalityAbility.keyword);

    if (hasFreeImm) {
      actions.push({
        type: 'IMMEDIATE_RESOLVE_CRISIS',
        playerId,
        crisisUid: cr.card.uid,
        freeImmediateResolve: true,
        isSecondAction: isSecond,
      });
    } else if (player.unassignedTokens > 0 || player.popTokens > 0) {
      actions.push({
        type: 'IMMEDIATE_RESOLVE_CRISIS',
        playerId,
        crisisUid: cr.card.uid,
        freeImmediateResolve: false,
        isSecondAction: isSecond,
      });
    }
  }

  // 3. USE_AGENT_AFFILIATED (بند 5.13) — non-contribution abilities
  for (const inst of player.powerBase) {
    if (inst.exhausted) continue;
    const aDef = getCardDef(inst.cardId);
    if (!isAffiliated(player, aDef) || !aDef.agentAffiliated) continue;
    const aff = aDef.agentAffiliated;

    if (aff.kind === 'refresh_all') {
      const anyExhausted = player.powerBase.some(
        (c) => c.exhausted && c.uid !== inst.uid && getCardDef(c.cardId).keywords.includes(aff.keyword),
      );
      if (anyExhausted) {
        actions.push({
          type: 'USE_AGENT_AFFILIATED',
          playerId,
          cardUid: inst.uid,
          keyword: aff.keyword,
          isSecondAction: isSecond,
        });
      }
    } else if (aff.kind === 'remove_control') {
      for (const other of state.players) {
        if (other.id === playerId) continue;
        for (const tCard of other.powerBase) {
          if (getCardDef(tCard.cardId).keywords.includes(aff.keyword)) {
            actions.push({
              type: 'USE_AGENT_AFFILIATED',
              playerId,
              cardUid: inst.uid,
              targetPlayerId: other.id,
              targetCardUid: tCard.uid,
              keyword: aff.keyword,
              isSecondAction: isSecond,
            });
          }
        }
      }
    } else if (aff.kind === 'recover_discard' && player.unassignedTokens > 0) {
      for (const dCard of state.discardPile) {
        const dDef = getCardDef(dCard.cardId);
        if (
          (dDef.type === 'Group' || dDef.type === 'Agent') &&
          dDef.keywords.includes(aff.keyword)
        ) {
          actions.push({
            type: 'USE_AGENT_AFFILIATED',
            playerId,
            cardUid: inst.uid,
            targetCardUid: dCard.uid,
            keyword: aff.keyword,
            isSecondAction: isSecond,
          });
        }
      }
    }
  }

  // Personality active abilities (take_control_with_pop, remove_coup_assist)
  if (!player.personalityAbilityUsedThisTurn && persDef.personalityAbility) {
    const ab = persDef.personalityAbility;
    if (ab.kind === 'take_control_with_pop' && player.popTokens > 0 && player.unassignedTokens > 0) {
      // From Agora or any rival Power Base (wording: "take control of any [Kw] Group or Agent")
      const candidates: Array<{ uid: string; src: 'agora' | 'hand'; ownerId?: number }> = [];
      for (const c of state.agoraCards) {
        const d = getCardDef(c.cardId);
        if ((d.type === 'Group' || d.type === 'Agent') && d.keywords.includes(ab.keyword)) {
          candidates.push({ uid: c.uid, src: 'agora' });
        }
      }
      for (const other of state.players) {
        if (other.id === playerId) continue;
        for (const c of other.powerBase) {
          const d = getCardDef(c.cardId);
          if ((d.type === 'Group' || d.type === 'Agent') && d.keywords.includes(ab.keyword)) {
            candidates.push({ uid: c.uid, src: 'agora', ownerId: other.id });
          }
        }
      }
      for (const cand of candidates) {
        actions.push({
          type: 'USE_PERSONALITY_ABILITY',
          playerId,
          targetCardUid: cand.uid,
          targetPlayerId: cand.ownerId,
          keyword: ab.keyword,
          isSecondAction: isSecond,
        });
      }
    } else if (ab.kind === 'remove_coup_assist') {
      for (const other of state.players) {
        if (other.id === playerId) continue;
        for (const c of other.powerBase) {
          if (getCardDef(c.cardId).assistsCoup) {
            actions.push({
              type: 'USE_PERSONALITY_ABILITY',
              playerId,
              targetPlayerId: other.id,
              targetCardUid: c.uid,
              isSecondAction: isSecond,
            });
          }
        }
      }
    }
  }

  // 4. THREATEN & COUP (بند 5.14 و 7.1)
  const lawAndDisorder = activePS.has('law_and_disorder');
  const commsLimit = activePS.has('communications_failures') ? 2 : 99;
  const isPres = state.presidenteId === playerId;

  // THREATEN (blocked by Political Tribalism Power Shift)
  if (!activePS.has('political_tribalism')) {
    const minPop = isPres && player.popTokens > 0 ? 1 : 0;
    const maxPop = player.popTokens;

    for (const target of state.players) {
      if (target.id === playerId || target.eliminated) continue;
      // Cannot Threaten El Presidente (بند 5.14)
      if (target.id === state.presidenteId) continue;
      // Cannot Threaten Passed player unless attacker is El Presidente (بند 5.14)
      if (target.passed && !isPres) continue;

      const keywords: Keyword[] = ['Armed', 'Business', 'Criminal', 'Government', 'Media', 'Social'];
      for (const kw of keywords) {
        const eligible = player.powerBase.filter((c) => {
          if (c.exhausted) return false;
          const d = getCardDef(c.cardId);
          return d.keywords.includes(kw) || (lawAndDisorder && d.keywords.includes('Armed'));
        });
        if (eligible.length === 0) continue; // Attacker must exhaust at least 1 Group or Agent
        // Target should have at least 1 card with kw to make threatening meaningful
        const targetHasKw = target.powerBase.some((c) => getCardDef(c.cardId).keywords.includes(kw));
        if (!targetHasKw) continue;

        const maxCommit = Math.min(eligible.length, commsLimit);
        const commitCounts = maxCommit > 1 ? [1, maxCommit] : [1];
        for (const count of commitCounts) {
          const commit = eligible.slice(0, count).map((c) => c.uid);
          // Per بند 5.14: Attacker may spend ANY number of available Pop Tokens (min 1 if Presidente has Pop)
          for (let popSpend = minPop; popSpend <= maxPop; popSpend++) {
            actions.push({
              type: 'THREATEN',
              playerId,
              targetPlayerId: target.id,
              keyword: kw,
              exhaustCardUids: commit,
              popSpend,
              isSecondAction: isSecond,
            });
          }
        }
      }
    }
  }

  // COUP D'ETAT (بند 5.14 و 3.0: No Coups on Game-turn 1! Ofelia may not attempt Coups!)
  if (
    state.gameTurn > 1 &&
    playerId !== state.presidenteId &&
    !persDef.personalityNoCoup &&
    !state.players[state.presidenteId].eliminated
  ) {
    const coupCards = player.powerBase.filter((c) => !c.exhausted && getCardDef(c.cardId).assistsCoup);
    if (coupCards.length > 0) {
      const maxCommit = Math.min(coupCards.length, commsLimit);
      const commitCounts = maxCommit > 1 ? [1, maxCommit] : [1];
      const rewardChoices: Array<'self_vp_and_pop' | 'target_lose_vp'> = ['self_vp_and_pop', 'target_lose_vp'];
      for (const count of commitCounts) {
        const commit = coupCards.slice(0, count).map((c) => c.uid);
        // Per بند 5.14: Attacker may spend ANY number of available Pop Tokens (0..player.popTokens)
        for (let popSpend = 0; popSpend <= player.popTokens; popSpend++) {
          for (const coupRewardChoice of rewardChoices) {
            actions.push({
              type: 'COUP',
              playerId,
              targetPlayerId: state.presidenteId,
              exhaustCardUids: commit,
              popSpend,
              coupRewardChoice,
              isSecondAction: isSecond,
            });
          }
        }
      }
    }
  }

  // 5. PLAY_SCORING_ROUND or PLAY_STASH_CRISIS (بند 5.15)
  for (const card of player.hand) {
    const def = getCardDef(card.cardId);
    if (def.type === 'ScoringRound' && def.scoringKeywords) {
      for (const ign of def.scoringKeywords) {
        actions.push({
          type: 'PLAY_SCORING_ROUND',
          playerId,
          cardUid: card.uid,
          source: 'hand',
          ignoredKeyword: ign,
          isSecondAction: isSecond,
        });
      }
    }
  }
  for (const card of player.stash) {
    const def = getCardDef(card.cardId);
    if (def.type === 'Crisis') {
      actions.push({
        type: 'PLAY_STASH_CRISIS',
        playerId,
        cardUid: card.uid,
        source: 'stash',
        isSecondAction: isSecond,
      });
    }
  }

  // 6. CONSOLIDATE (بند 5.16)
  const ownedGroups = player.powerBase.filter((c) => getCardDef(c.cardId).type === 'Group');
  const stashableFromHand = player.hand.filter((c) => getCardDef(c.cardId).type === 'HiddenAgenda');
  const stashableFromAgora = state.agoraCards.filter((c) => getCardDef(c.cardId).type === 'HiddenAgenda');

  // 6a. Stash Hidden Agenda
  for (const ha of stashableFromHand) {
    actions.push({
      type: 'CONSOLIDATE',
      playerId,
      stashHiddenAgendaUid: ha.uid,
      stashSource: 'hand',
      isSecondAction: isSecond,
    });
  }
  for (const ha of stashableFromAgora) {
    actions.push({
      type: 'CONSOLIDATE',
      playerId,
      stashHiddenAgendaUid: ha.uid,
      stashSource: 'agora',
      isSecondAction: isSecond,
    });
  }
  // 6b. Discard 1 Group (if >1 Group — "No suicides rule" بند 5.16!) to gain +1 Token from Pool (plus freeing the token on that Group)
  if (ownedGroups.length > 1 && player.poolTokens > 0) {
    // Offer the lowest-keyword group as a clean candidate (AI can pick best)
    for (const grp of ownedGroups) {
      actions.push({
        type: 'CONSOLIDATE',
        playerId,
        discardGroupUid: grp.uid,
        isSecondAction: isSecond,
      });
    }
  }
  // 6c. Free a Player Token from ANY controlled Agent or non-last Group (بند 5.16, No suicides rule)
  for (const inst of player.powerBase) {
    const def = getCardDef(inst.cardId);
    if (def.type === 'Group' && ownedGroups.length <= 1) continue; // No suicides!
    actions.push({
      type: 'CONSOLIDATE',
      playerId,
      freeCardUids: [inst.uid],
      isSecondAction: isSecond,
    });
  }

  // 7. PASS (بند 5.17) — always legal! (Note: Scoring Round cards in hand cannot be discarded — بند 5.0! So player must play SR before passing!)
  const hasScoringRoundInHand = player.hand.some((c) => getCardDef(c.cardId).type === 'ScoringRound');
  if (!hasScoringRoundInHand) {
    actions.push({ type: 'PASS', playerId, isSecondAction: isSecond });
  }

  return actions;
}

const VALID_KEYWORDS: Set<Keyword> = new Set([
  'Armed',
  'Business',
  'Criminal',
  'Government',
  'Media',
  'Social',
]);

function hasDuplicateStrings(arr: string[]): boolean {
  return new Set(arr).size !== arr.length;
}

function validateCardForThreatenOrCoup(
  owner: PlayerState,
  uid: string,
  isCoup: boolean,
  kw: Keyword | undefined,
  lawAndDisorder: boolean,
): string | null {
  const card = owner.powerBase.find((c) => c.uid === uid);
  if (!card) return `کارت انتخاب‌شده (${uid}) در پایگاه قدرت ${owner.name} وجود ندارد.`;
  if (card.exhausted) return `کارت «${getCardDef(card.cardId).nameFa}» از قبل ازکارافتاده است.`;
  const def = getCardDef(card.cardId);
  if (isCoup) {
    if (!def.assistsCoup) {
      return `کارت «${def.nameFa}» پشتیبان کودتا نیست (بند 5.14).`;
    }
  } else {
    if (!kw || !VALID_KEYWORDS.has(kw)) return 'ویژگی اعلام‌شده برای تهدید نامعتبر است.';
    const eligible = def.keywords.includes(kw) || (lawAndDisorder && def.keywords.includes('Armed'));
    if (!eligible) {
      return `کارت «${def.nameFa}» ویژگی اعلام‌شده (${kw}) را ندارد (بند 5.14).`;
    }
  }
  return null;
}

/**
 * Validate an action strictly and independently against all game rules (بند 5.11–بند 5.17، 7.1، 9.3).
 * Returns Persian error string if illegal, or null if valid.
 */
export function validateAction(state: GameState, action: PlayerAction): string | null {
  if (state.phase !== 'PLAYER_TURNS') {
    return 'اکنون مرحلهٔ نوبت‌های بازیکنان نیست.';
  }
  const player = state.players[action.playerId];
  if (!player) return 'بازیکن نامعتبر است.';
  if (player.passed) return 'این بازیکن قبلاً از این دور کنار کشیده است (بند 5.17).';
  if (player.eliminated) return 'این بازیکن از بازی حذف شده است (بند 2.3).';
  if (state.activePlayerId !== action.playerId) return 'نوبت این بازیکن نیست (بند 5.1).';

  const activePS = getAllActivePowerShiftIds(state);
  const lawAndDisorder = activePS.has('law_and_disorder');
  const commsLimit = activePS.has('communications_failures') ? 2 : Infinity;
  const persDef = getCardDef(player.personalityId);

  if (action.isSecondAction && action.secondActionCost) {
    if (action.secondActionCost === 'player_token' && player.unassignedTokens <= 0) {
      return 'برای پرداخت هزینهٔ کنش دوم مهرهٔ نفوذ آزاد موجود نیست (بند 5.1).';
    }
    if (action.secondActionCost === 'pop_token' && player.popTokens <= 0) {
      return 'برای پرداخت هزینهٔ کنش دوم مهرهٔ محبوبیت موجود نیست (بند 5.1).';
    }
    if (typeof action.secondActionCost === 'object') {
      const ag = player.powerBase.find((c) => c.uid === (action.secondActionCost as { agentUid: string }).agentUid);
      if (!ag || ag.exhausted || getCardDef(ag.cardId).agentControlled !== 'free_second_action') {
        return 'عامل انتخاب‌شده برای کنش دوم رایگان معتبر یا آماده نیست (بند 5.13).';
      }
    }
  }

  if (action.type === 'COUP' || action.type === 'THREATEN') {
    const isCoup = action.type === 'COUP';
    let target: PlayerState | undefined;

    if (isCoup) {
      if (state.gameTurn === 1) return 'در دور اول بازی کودتا مجاز نیست (بند 3.0 / 5.14).';
      if (action.playerId === state.presidenteId) return 'رئیس‌جمهور نمی‌تواند علیه خودش کودتا کند (بند 5.14).';
      if (persDef.personalityNoCoup) return `${persDef.nameFa} اجازهٔ اقدام به کودتا ندارد.`;
      target = state.players[state.presidenteId];
      if (!target || target.eliminated) return 'رئیس‌جمهور هدف نامعتبر است.';
      if (action.targetPlayerId !== undefined && action.targetPlayerId !== state.presidenteId) {
        return 'کودتا فقط علیه رئیس‌جمهور فعلی مجاز است (بند 5.14).';
      }
    } else {
      if (activePS.has('political_tribalism')) {
        return 'تغییر موازنهٔ «قبیله‌گرایی سیاسی» تهدید را در این دور ممنوع کرده است.';
      }
      target = state.players[action.targetPlayerId ?? -1];
      if (!target || target.eliminated || target.id === action.playerId) return 'هدف تهدید نامعتبر است.';
      if (target.id === state.presidenteId) return 'نمی‌توان رئیس‌جمهور را تهدید کرد؛ فقط کودتا مجاز است (بند 5.14).';
      if (target.passed && state.presidenteId !== action.playerId) {
        return 'بازیکن کنارکشیده (Passed) را فقط رئیس‌جمهور می‌تواند تهدید کند (بند 5.14 / 5.17).';
      }
      if (!action.keyword || !VALID_KEYWORDS.has(action.keyword)) {
        return 'ویژگی اعلام‌شده برای تهدید نامعتبر است (بند 5.14).';
      }
    }

    // Validate attacker cards
    const atkUids = action.exhaustCardUids ?? [];
    if (atkUids.length === 0) {
      return isCoup
        ? 'برای کودتا باید حداقل ۱ کارت پشتیبان کودتا از کار بیفتد (بند 5.14).'
        : 'مهاجم باید حداقل ۱ گروه یا عامل هم‌ویژگی از کار بیندازد (بند 5.14).';
    }
    if (hasDuplicateStrings(atkUids)) return 'کارت تکراری در فهرست مهاجم مجاز نیست.';
    if (atkUids.length > commsLimit) {
      return 'در اثر تغییر موازنهٔ «اختلال ارتباطات»، حداکثر ۲ گروه یا عامل در هر طرف تهدید یا کودتا مجاز است (بند 9.3).';
    }
    for (const uid of atkUids) {
      const cardErr = validateCardForThreatenOrCoup(player, uid, isCoup, action.keyword, lawAndDisorder);
      if (cardErr) return cardErr;
    }

    // Validate attacker popSpend
    const rawPop = action.popSpend ?? (isCoup ? 0 : state.presidenteId === player.id && player.popTokens > 0 ? 1 : 0);
    if (!Number.isInteger(rawPop) || rawPop < 0 || rawPop > player.popTokens) {
      return `تعداد مهرهٔ محبوبیت مهاجم (${rawPop}) نامعتبر است؛ موجودی: ${player.popTokens} (بند 5.14).`;
    }
    if (!isCoup && state.presidenteId === player.id && player.popTokens > 0 && rawPop < 1) {
      return 'رئیس‌جمهور برای تهدید دیگران باید حداقل ۱ مهرهٔ محبوبیت خرج کند (بند 5.14 / 7.1).';
    }

    // Validate optional explicit defender cards & popSpend
    let defCardCount = 0;
    if (action.defenderExhaustUids !== undefined) {
      if (hasDuplicateStrings(action.defenderExhaustUids)) return 'کارت تکراری در فهرست مدافع مجاز نیست.';
      if (action.defenderExhaustUids.length > commsLimit) {
        return 'در اثر تغییر موازنهٔ «اختلال ارتباطات»، مدافع نیز حداکثر ۲ گروه یا عامل می‌تواند درگیر کند (بند 9.3).';
      }
      for (const uid of action.defenderExhaustUids) {
        const cardErr = validateCardForThreatenOrCoup(target, uid, isCoup, action.keyword, lawAndDisorder);
        if (cardErr) return cardErr;
      }
      defCardCount = action.defenderExhaustUids.length;
    }
    if (action.defenderPopSpend !== undefined) {
      if (
        !Number.isInteger(action.defenderPopSpend) ||
        action.defenderPopSpend < 0 ||
        action.defenderPopSpend > target.popTokens
      ) {
        return `تعداد مهرهٔ محبوبیت مدافع (${action.defenderPopSpend}) نامعتبر است؛ موجودی: ${target.popTokens} (بند 5.14).`;
      }
    }

    // Validate optional explicit Help Thy Neighbor assists
    if (action.helpThyNeighborAssists !== undefined) {
      if (action.helpThyNeighborAssists.length > 0 && !activePS.has('help_thy_neighbor')) {
        return 'تغییر موازنهٔ «به همسایه‌ات کمک کن» در این دور فعال نیست (بند 9.3).';
      }
      const seenHelpers = new Set<number>();
      let totalAssistCards = 0;
      for (const assist of action.helpThyNeighborAssists) {
        if (seenHelpers.has(assist.playerId)) return 'بازیکن یاور تکراری مجاز نیست.';
        seenHelpers.add(assist.playerId);
        const helper = state.players[assist.playerId];
        if (!helper || helper.eliminated || helper.id === player.id || helper.id === target.id) {
          return 'بازیکن یاور برای «به همسایه‌ات کمک کن» نامعتبر است.';
        }
        if (hasDuplicateStrings(assist.exhaustCardUids)) return 'کارت تکراری در فهرست یاور مجاز نیست.';
        for (const uid of assist.exhaustCardUids) {
          const cardErr = validateCardForThreatenOrCoup(helper, uid, isCoup, action.keyword, lawAndDisorder);
          if (cardErr) return cardErr;
        }
        totalAssistCards += assist.exhaustCardUids.length;
      }
      if (defCardCount + totalAssistCards > commsLimit) {
        return 'در اثر «اختلال ارتباطات»، مجموع کارت‌های سمت دفاع (شامل یاوران) نمی‌تواند از ۲ بیشتر شود (بند 9.3).';
      }
    }
    return null;
  }

  if (action.type === 'TAKE_CONTROL') {
    if (player.unassignedTokens <= 0) return 'برای کنترل کارت جدید حداقل ۱ مهرهٔ نفوذ آزاد لازم است (بند 5.11).';
    if (action.source !== 'hand' && action.source !== 'agora') {
      return 'منبع کارت برای کنترل نامعتبر است (بند 5.11).';
    }
    const zone = action.source === 'hand' ? player.hand : state.agoraCards;
    const found = zone.find((c) => c.uid === action.cardUid);
    if (!found) return 'کارت انتخاب‌شده در دست یا میدان یافت نشد (بند 5.11).';
    const d = getCardDef(found.cardId);
    if (d.type !== 'Group' && d.type !== 'Agent') {
      return 'فقط کارت‌های گروه یا عامل قابل کنترل در پایگاه قدرت هستند (بند 5.11).';
    }
    return null;
  }

  if (action.type === 'CONTRIBUTE_CRISIS') {
    const cr = state.agoraCrises.find((c) => c.card.uid === action.crisisUid);
    if (!cr) return 'این بحران در میدان وجود ندارد.';
    if (player.unassignedTokens <= 0) return 'برای مشارکت در بحران حداقل ۱ مهرهٔ نفوذ آزاد لازم است (بند 5.12).';
    if (cr.tokens.length >= getMaxCrisisContributions(state)) {
      return `سقف مشارکت این بحران (${getMaxCrisisContributions(state)} مهره) پر شده است (بند 5.12).`;
    }

    const cDef = getCardDef(cr.card.cardId);
    const modes =
      (action.usePresidenteFree ? 1 : 0) +
      (action.usePersonalityFree ? 1 : 0) +
      (action.useAgentFreeUid ? 1 : 0);
    if (modes > 1) return 'در هر مشارکت فقط از یک روش پرداخت/توانایی رایگان می‌توان استفاده کرد.';

    if (action.usePresidenteFree) {
      if (state.presidenteId !== player.id) return 'فقط رئیس‌جمهور می‌تواند از توانایی رایگان کارت ریاست‌جمهوری استفاده کند (بند 7.1).';
      if (state.presidenteCardExhausted || player.presidenteContributionUsedThisTurn) {
        return 'توانایی مشارکت رایگان رئیس‌جمهور در این دور مصرف شده است (بند 7.1).';
      }
      return null;
    }

    if (action.usePersonalityFree) {
      if (player.personalityAbilityUsedThisTurn) return 'توانایی شخصیت در این دور قبلاً مصرف شده است.';
      if (
        persDef.personalityAbility?.kind !== 'free_contribution' ||
        !cDef.keywords.includes(persDef.personalityAbility.keyword)
      ) {
        return 'شخصیت شما توانایی مشارکت رایگان در این بحران را ندارد.';
      }
      return null;
    }

    if (action.useAgentFreeUid) {
      const ag = player.powerBase.find((c) => c.uid === action.useAgentFreeUid);
      if (!ag || ag.exhausted) return 'عامل انتخاب‌شده در پایگاه قدرت آماده نیست (بند 5.13).';
      const aDef = getCardDef(ag.cardId);
      if (
        !isAffiliated(player, aDef) ||
        aDef.agentAffiliated?.kind !== 'free_contribution' ||
        !cDef.keywords.includes(aDef.agentAffiliated.keyword)
      ) {
        return `عامل «${aDef.nameFa}» وابسته و واجد شرایط مشارکت رایگان در این بحران نیست (بند 5.13).`;
      }
      return null;
    }

    // Standard contribution: must exhaust EXACTLY keyNumber distinct unexhausted matching cards
    const exhaustUids = action.exhaustCardUids ?? [];
    const need = cDef.keyNumber ?? 1;
    if (hasDuplicateStrings(exhaustUids)) return 'کارت تکراری برای مشارکت در بحران مجاز نیست (بند 5.12).';
    if (exhaustUids.length !== need) {
      return `تعداد کارت‌های ازکارافتاده (${exhaustUids.length}) باید دقیقاً برابر عدد کلیدی بحران (${need}) باشد (بند 5.12).`;
    }
    for (const uid of exhaustUids) {
      const card = player.powerBase.find((c) => c.uid === uid);
      if (!card) return 'کارت انتخاب‌شده برای مشارکت در پایگاه قدرت بازیکن نیست.';
      if (card.exhausted) return `کارت «${getCardDef(card.cardId).nameFa}» از قبل ازکارافتاده است.`;
      const d = getCardDef(card.cardId);
      if (!d.keywords.some((kw) => cDef.keywords.includes(kw))) {
        return `کارت «${d.nameFa}» هیچ ویژگی مشترکی با بحران «${cDef.nameFa}» ندارد (بند 5.12).`;
      }
    }
    return null;
  }

  if (action.type === 'IMMEDIATE_RESOLVE_CRISIS') {
    const cr = state.agoraCrises.find((c) => c.card.uid === action.crisisUid);
    if (!cr) return 'این بحران در میدان وجود ندارد.';
    const cDef = getCardDef(cr.card.cardId);
    if (action.freeImmediateResolve) {
      if (
        persDef.personalityAbility?.kind !== 'free_immediate_resolve' ||
        !cDef.keywords.includes(persDef.personalityAbility.keyword)
      ) {
        return 'شخصیت شما توانایی حل فوری رایگان این بحران را ندارد.';
      }
    } else if (player.unassignedTokens <= 0 && player.popTokens <= 0) {
      return 'برای حل فوری بحران حداقل ۱ مهرهٔ نفوذ آزاد یا محبوبیت لازم است (بند 5.12).';
    }
    return null;
  }

  if (action.type === 'USE_AGENT_AFFILIATED') {
    const ag = player.powerBase.find((c) => c.uid === action.cardUid);
    if (!ag || ag.exhausted) return 'عامل انتخاب‌شده در پایگاه قدرت آماده نیست (بند 5.13).';
    const aDef = getCardDef(ag.cardId);
    if (!isAffiliated(player, aDef) || !aDef.agentAffiliated) {
      return `عامل «${aDef.nameFa}» وابسته به شخصیت بازیکن نیست (بند 5.13).`;
    }
    const aff = aDef.agentAffiliated;
    if (aff.kind === 'remove_control') {
      const victim = state.players[action.targetPlayerId ?? -1];
      if (!victim || victim.id === player.id) return 'هدف برداشتن کنترل نامعتبر است.';
      const targetCard = victim.powerBase.find((c) => c.uid === action.targetCardUid);
      if (!targetCard || !getCardDef(targetCard.cardId).keywords.includes(aff.keyword)) {
        return 'کارت هدف در پایگاه قدرت رقیب دارای ویژگی لازم نیست.';
      }
    } else if (aff.kind === 'recover_discard') {
      if (player.unassignedTokens <= 0) return 'برای بازیابی کارت از دورریخته‌ها حداقل ۱ مهرهٔ نفوذ آزاد لازم است (بند 5.13).';
      const dCard = state.discardPile.find((c) => c.uid === action.targetCardUid);
      if (!dCard) return 'کارت هدف در دستهٔ دورریخته‌ها نیست.';
      const dDef = getCardDef(dCard.cardId);
      if ((dDef.type !== 'Group' && dDef.type !== 'Agent') || !dDef.keywords.includes(aff.keyword)) {
        return 'کارت دورریخته واجد شرایط بازیابی نیست.';
      }
    }
    return null;
  }

  if (action.type === 'USE_PERSONALITY_ABILITY') {
    if (player.personalityAbilityUsedThisTurn) return 'توانایی شخصیت در این دور قبلاً مصرف شده است.';
    const ab = persDef.personalityAbility;
    if (!ab) return 'این شخصیت توانایی فعال ندارد.';
    if (ab.kind === 'take_control_with_pop') {
      if (player.popTokens <= 0 || player.unassignedTokens <= 0) {
        return 'برای استفاده از این توانایی حداقل ۱ مهرهٔ محبوبیت و ۱ مهرهٔ نفوذ آزاد لازم است.';
      }
      const zone =
        action.targetPlayerId !== undefined
          ? state.players[action.targetPlayerId]?.powerBase
          : state.agoraCards;
      const targetCard = zone?.find((c) => c.uid === action.targetCardUid);
      if (!targetCard) return 'کارت هدف یافت نشد.';
      const d = getCardDef(targetCard.cardId);
      if ((d.type !== 'Group' && d.type !== 'Agent') || !d.keywords.includes(ab.keyword)) {
        return 'کارت هدف واجد شرایط توانایی شخصیت نیست.';
      }
    } else if (ab.kind === 'remove_coup_assist') {
      const victim = state.players[action.targetPlayerId ?? -1];
      if (!victim || victim.id === player.id) return 'هدف برداشتن کنترل نامعتبر است.';
      const targetCard = victim.powerBase.find((c) => c.uid === action.targetCardUid);
      if (!targetCard || !getCardDef(targetCard.cardId).assistsCoup) {
        return 'کارت هدف پشتیبان کودتا نیست.';
      }
    }
    return null;
  }

  if (action.type === 'PLAY_SCORING_ROUND') {
    const card = player.hand.find((c) => c.uid === action.cardUid);
    if (!card) return 'کارت امتیازشماری در دست بازیکن نیست (بند 5.15).';
    const def = getCardDef(card.cardId);
    if (def.type !== 'ScoringRound') return 'این کارت امتیازشماری نیست (بند 5.15).';
    if (action.ignoredKeyword && !(def.scoringKeywords ?? []).includes(action.ignoredKeyword)) {
      return 'ویژگی انتخاب‌شده برای نادیده‌گرفتن روی این کارت امتیازشماری وجود ندارد (بند 8.2).';
    }
    return null;
  }

  if (action.type === 'PLAY_STASH_CRISIS') {
    const card = player.stash.find((c) => c.uid === action.cardUid);
    if (!card || getCardDef(card.cardId).type !== 'Crisis') {
      return 'بحران انتخاب‌شده در ذخیرهٔ بازیکن وجود ندارد (بند 5.15).';
    }
    return null;
  }

  if (action.type === 'CONSOLIDATE') {
    const freeUids = action.freeCardUids ?? [];
    if (hasDuplicateStrings(freeUids)) return 'کارت تکراری برای آزاد کردن مهره مجاز نیست.';
    for (const uid of freeUids) {
      if (!player.powerBase.some((c) => c.uid === uid)) {
        return 'کارت انتخاب‌شده برای آزاد کردن مهره در پایگاه قدرت بازیکن نیست (بند 5.16).';
      }
    }
    if (action.discardGroupUid) {
      if (freeUids.includes(action.discardGroupUid)) {
        return 'یک گروه نمی‌تواند هم‌زمان هم آزاد و هم دور ریخته شود.';
      }
      const grp = player.powerBase.find((c) => c.uid === action.discardGroupUid);
      if (!grp || getCardDef(grp.cardId).type !== 'Group') {
        return 'فقط کارت‌های گروه در پایگاه قدرت برای گرفتن مهره قابل دور ریختن هستند (بند 5.16).';
      }
      if (player.poolTokens <= 0) return 'مهرهٔ اضافی در بانک باقی نمانده است (بند 5.16).';
    }
    if (action.stashHiddenAgendaUid) {
      const arr = action.stashSource === 'agora' ? state.agoraCards : player.hand;
      const ha = arr.find((c) => c.uid === action.stashHiddenAgendaUid);
      if (!ha || getCardDef(ha.cardId).type !== 'HiddenAgenda') {
        return 'دستورکار پنهان انتخاب‌شده در دست یا میدان یافت نشد (بند 5.16).';
      }
    }
    const groupCount = player.powerBase.filter((c) => getCardDef(c.cardId).type === 'Group').length;
    const losingGroups =
      (action.discardGroupUid && player.powerBase.some((c) => c.uid === action.discardGroupUid && getCardDef(c.cardId).type === 'Group') ? 1 : 0) +
      freeUids.filter((uid) => player.powerBase.some((c) => c.uid === uid && getCardDef(c.cardId).type === 'Group')).length;
    if (groupCount - losingGroups <= 0 && losingGroups > 0) {
      return 'قاعدهٔ منع خودکشی (بند 5.16): بازیکن نمی‌تواند آخرین گروه خود را داوطلبانه رها کند.';
    }
    return null;
  }

  if (action.type === 'PASS') {
    if (player.hand.some((c) => getCardDef(c.cardId).type === 'ScoringRound')) {
      return 'کارت مرحلهٔ امتیازشماری هرگز نمی‌تواند دور ریخته شود (بند 2.1 / 5.0)؛ پیش از کنار کشیدن باید بازی شود.';
    }
    return null;
  }

  return null;
}

/**
 * Execute Crisis Reward (بند 6.2) for winner of a resolved Crisis.
 */
function executeCrisisReward(
  state: GameState,
  crisisDef: CardDef,
  winner: PlayerState,
  diffs: string[],
): string {
  const id = crisisDef.id;
  const drawCards = (n: number) => {
    const drawnNames: string[] = [];
    for (let i = 0; i < n; i++) {
      if (state.drawDeck.length === 0) break;
      const card = state.drawDeck.pop()!;
      const d = getCardDef(card.cardId);
      drawnNames.push(d.nameFa);
      if (d.type === 'Crisis') {
        // بند 6.2: Any Crisis drawn in reward goes directly to Stash!
        winner.stash.push(card);
      } else if (d.type === 'ScoringRound') {
        // بند 6.2: Any Scoring Round drawn goes to Agora for Final Phase SR segment!
        state.agoraCards.push(card);
      } else if (d.type === 'PowerShift') {
        // بند 6.2: Any Power Shift drawn takes effect next Game-turn!
        state.pendingNextTurnPowerShifts.push(card);
      } else {
        winner.hand.push(card);
      }
    }
    return drawnNames;
  };

  const tryRecoverDiscard = (filter: (d: CardDef) => boolean): string | null => {
    if (winner.unassignedTokens <= 0) return null;
    for (let i = state.discardPile.length - 1; i >= 0; i--) {
      const d = getCardDef(state.discardPile[i].cardId);
      if (filter(d)) {
        const [card] = state.discardPile.splice(i, 1);
        card.exhausted = false;
        winner.powerBase.push(card);
        winner.unassignedTokens -= 1;
        return d.nameFa;
      }
    }
    return null;
  };

  switch (id) {
    case 'crs-security-budget': {
      const rec = tryRecoverDiscard((d) => (d.type === 'Group' || d.type === 'Agent') && d.keywords.includes('Government'));
      if (rec) return `پاداش: ${winner.name} کارت دولتی «${rec}» را از دورریخته‌ها بازیابی و کنترل کرد`;
      const dr = drawCards(1);
      return `پاداش: ${winner.name} ${dr.length} کارت کشید (${dr.join('، ')})`;
    }
    case 'crs-foreign-pressure':
      gainPopTokens(state, winner, 1);
      return `پاداش: ${winner.name} ۱ مهرهٔ محبوبیت گرفت`;
    case 'crs-infrastructure-decay':
      if (winner.popTokens < 3) {
        gainPopTokens(state, winner, 1);
        return `پاداش: ${winner.name} ۱ مهرهٔ محبوبیت گرفت`;
      } else {
        const dr = drawCards(2);
        return `پاداش: ${winner.name} ${dr.length} کارت کشید`;
      }
    case 'crs-strikes':
    case 'crs-inflation':
      if (winner.poolTokens >= 2 && winner.unassignedTokens < 3) {
        const got = gainPlayerTokens(winner, 2);
        return `پاداش: ${winner.name} ${got} مهرهٔ نفوذ از بانک گرفت`;
      } else {
        const dr = drawCards(3);
        return `پاداش: ${winner.name} ${dr.length} کارت از دستهٔ اصلی کشید`;
      }
    case 'crs-tax-reform': {
      const rec = tryRecoverDiscard((d) => (d.type === 'Group' || d.type === 'Agent') && d.keywords.includes('Business'));
      return rec ? `پاداش: ${winner.name} «${rec}» را بازیابی و کنترل کرد` : `پاداش: کارت تجاری در دورریخته‌ها نبود`;
    }
    case 'crs-housing-crisis':
      if (winner.poolTokens >= 1 && winner.unassignedTokens < 2) {
        const got = gainPlayerTokens(winner, 1);
        return `پاداش: ${winner.name} ${got} مهرهٔ نفوذ گرفت`;
      } else {
        const dr = drawCards(1);
        return `پاداش: ${winner.name} ${dr.length} کارت کشید`;
      }
    case 'crs-unemployment': {
      const rec = tryRecoverDiscard((d) => d.type === 'Agent');
      if (rec) return `پاداش: ${winner.name} عامل «${rec}» را بازیابی و کنترل کرد`;
      const got = gainPlayerTokens(winner, 1);
      return `پاداش: ${winner.name} ${got} مهرهٔ نفوذ گرفت`;
    }
    case 'crs-corruption': {
      const rec = tryRecoverDiscard(
        (d) => (d.type === 'Group' || d.type === 'Agent') && (d.keywords.includes('Business') || d.keywords.includes('Criminal')),
      );
      return rec ? `پاداش: ${winner.name} «${rec}» را بازیابی و کنترل کرد` : `پاداش: کارت تجاری/تبهکار در دورریخته‌ها نبود`;
    }
    case 'crs-food-supply':
    case 'crs-municipal-elections':
      gainPopTokens(state, winner, 1);
      return `پاداش: ${winner.name} ۱ مهرهٔ محبوبیت گرفت`;
    case 'crs-crime': {
      const topCrises: string[] = [];
      for (let i = state.discardPile.length - 1; i >= 0 && topCrises.length < 2; i--) {
        const d = getCardDef(state.discardPile[i].cardId);
        if (d.type === 'Crisis') {
          const [card] = state.discardPile.splice(i, 1);
          winner.stash.push(card);
          topCrises.push(d.nameFa);
        }
      }
      if (topCrises.length > 0) {
        return `پاداش: ${winner.name} بحران(های) «${topCrises.join('، ')}» را از دورریخته‌ها به ذخیره برد`;
      }
      const got = gainPlayerTokens(winner, 1);
      return `پاداش: ${winner.name} ${got} مهرهٔ نفوذ گرفت`;
    }
    case 'crs-poverty':
      if (winner.poolTokens >= 1 && winner.unassignedTokens < 2) {
        const got = gainPlayerTokens(winner, 1);
        return `پاداش: ${winner.name} ${got} مهرهٔ نفوذ گرفت`;
      } else {
        const dr = drawCards(2);
        return `پاداش: ${winner.name} ${dr.length} کارت کشید`;
      }
    case 'crs-democratic-reform':
    case 'crs-national-election': {
      const oldPres = state.players[state.presidenteId].name;
      state.presidenteId = winner.id;
      state.presidenteCardExhausted = false;
      diffs.push(`انتقال مسالمت‌آمیز قدرت: ${winner.name} به‌جای ${oldPres} رئیس‌جمهور شد`);
      return `پاداش: ${winner.name} رئیس‌جمهور جدید شد!`;
    }
    case 'crs-basic-education':
    case 'crs-post-secondary':
    case 'crs-national-identity':
    case 'crs-telenovela':
    case 'crs-censorship':
      gainPopTokens(state, winner, 1);
      return `پاداش: ${winner.name} ۱ مهرهٔ محبوبیت گرفت`;
    case 'crs-campaign-finance': {
      const rec = tryRecoverDiscard(
        (d) => (d.type === 'Group' || d.type === 'Agent') && (d.keywords.includes('Social') || d.keywords.includes('Media')),
      );
      if (rec) return `پاداش: ${winner.name} «${rec}» را بازیابی و کنترل کرد`;
      gainPopTokens(state, winner, 1);
      return `پاداش: ${winner.name} ۱ مهرهٔ محبوبیت گرفت`;
    }
    case 'crs-foreign-policy':
      gainPopTokens(state, winner, 1);
      gainPopTokens(state, state.players[state.presidenteId], 1);
      return `پاداش: ${winner.name} و رئیس‌جمهور (${state.players[state.presidenteId].name}) هرکدام ۱ محبوبیت گرفتند`;
    case 'crs-border-incident': {
      const rec = tryRecoverDiscard((d) => (d.type === 'Group' || d.type === 'Agent') && d.keywords.includes('Armed'));
      if (rec) return `پاداش: ${winner.name} «${rec}» را بازیابی و کنترل کرد`;
      const dr = drawCards(2);
      return `پاداش: ${winner.name} ${dr.length} کارت کشید`;
    }
    case 'crs-prison-riots': {
      const rec = tryRecoverDiscard((d) => d.type === 'Agent');
      if (rec) return `پاداش: ${winner.name} عامل «${rec}» را بازیابی و کنترل کرد`;
      gainPopTokens(state, winner, 1);
      return `پاداش: ${winner.name} ۱ مهرهٔ محبوبیت گرفت`;
    }
    default:
      return '';
  }
}

/**
 * Execute Crisis Penalty (بند 6.2) strictly following each card's printed text.
 * Checks Agent penalty shields (e.g. Beto shields Social Crises) and ties for Most VP!
 */
export function executeCrisisPenalty(
  state: GameState,
  crisisDef: CardDef,
  diffs: string[],
): string {
  const notes: string[] = [];
  const persMatch = (p: PlayerState, kw: Keyword) => getCardDef(p.personalityId).keywords.includes(kw);
  const shielded = (p: PlayerState) => hasPenaltyShield(p, crisisDef.keywords);

  const mostVpValue = Math.max(...state.players.map((p) => p.vp));
  const mostVpPlayers = state.players.filter((p) => p.vp === mostVpValue); // بند 6.2: all tied suffer!

  const exhaustSome = (p: PlayerState, count: number, kwFilter?: Keyword[]) => {
    let done = 0;
    const eligible = p.powerBase.filter(
      (c) => !c.exhausted && (!kwFilter || getCardDef(c.cardId).keywords.some((k) => kwFilter.includes(k))),
    );
    for (const c of eligible.slice(0, count)) {
      c.exhausted = true;
      done += 1;
    }
    if (done > 0) notes.push(`${p.name} ${done} کارت از کار انداخت`);
  };

  const moveStashCrisesToAgora = (p: PlayerState, count: number) => {
    let moved = 0;
    for (let i = p.stash.length - 1; i >= 0 && moved < count; i--) {
      if (getCardDef(p.stash[i].cardId).type === 'Crisis') {
        const [card] = p.stash.splice(i, 1);
        state.agoraCrises.push({ card, tokens: [] });
        moved += 1;
      }
    }
    if (moved > 0) notes.push(`${p.name} ${moved} بحران از ذخیره به میدان برد`);
  };

  const discardFromStash = (p: PlayerState, count: number, crisesOnly = false) => {
    let disc = 0;
    for (let i = p.stash.length - 1; i >= 0 && disc < count; i--) {
      const d = getCardDef(p.stash[i].cardId);
      if (crisesOnly && d.type !== 'Crisis') continue;
      const [card] = p.stash.splice(i, 1);
      state.discardPile.push(card);
      disc += 1;
    }
    if (disc > 0) notes.push(`${p.name} ${disc} کارت از ذخیره دور ریخت`);
  };

  const discardControlledCard = (p: PlayerState, kwFilter: Keyword[], groupOnly = false) => {
    const idx = p.powerBase.findIndex((c) => {
      const d = getCardDef(c.cardId);
      if (groupOnly && d.type !== 'Group') return false;
      return d.keywords.some((k) => kwFilter.includes(k));
    });
    if (idx >= 0) {
      const [card] = p.powerBase.splice(idx, 1);
      card.exhausted = false;
      state.discardPile.push(card);
      p.poolTokens += 1;
      notes.push(`${p.name} «${getCardDef(card.cardId).nameFa}» را دور ریخت`);
    }
  };

  switch (crisisDef.id) {
    case 'crs-security-budget':
      state.players.filter((p) => persMatch(p, 'Government') && !shielded(p)).forEach((p) => exhaustSome(p, 2));
      break;
    case 'crs-foreign-pressure':
      state.players.filter((p) => persMatch(p, 'Business') && !shielded(p)).forEach((p) => exhaustSome(p, 2));
      break;
    case 'crs-infrastructure-decay':
      state.players.filter((p) => persMatch(p, 'Government') && !shielded(p)).forEach((p) => {
        const lost = losePopTokens(state, p, 2);
        if (lost > 0) notes.push(`${p.name} ${lost} محبوبیت از دست داد`);
      });
      break;
    case 'crs-strikes':
      state.players.filter((p) => !shielded(p)).forEach((p) => {
        exhaustSome(p, 1, ['Business']);
        moveStashCrisesToAgora(p, 1);
      });
      break;
    case 'crs-tax-reform':
      state.players.filter((p) => persMatch(p, 'Business') && !shielded(p)).forEach((p) => exhaustSome(p, 2, ['Business']));
      break;
    case 'crs-housing-crisis':
      state.players.filter((p) => persMatch(p, 'Social') && !shielded(p)).forEach((p) => discardFromStash(p, 1));
      break;
    case 'crs-unemployment':
      state.players.filter((p) => persMatch(p, 'Business') && !shielded(p)).forEach((p) => moveStashCrisesToAgora(p, 2));
      mostVpPlayers.filter((p) => !shielded(p)).forEach((p) => {
        notes.push(...losePlayerTokens(state, p, 1, ['Business', 'Social'], true));
        p.vp -= 2;
        notes.push(`${p.name} (پیشتاز امتیاز) ۲− امتیاز گرفت`);
      });
      break;
    case 'crs-corruption':
      state.players.filter((p) => !shielded(p)).forEach((p) => {
        notes.push(...losePlayerTokens(state, p, 1, ['Business', 'Criminal'], true));
      });
      mostVpPlayers.filter((p) => !shielded(p)).forEach((p) => {
        p.vp -= 5;
        notes.push(`${p.name} (پیشتاز امتیاز) ۵− امتیاز گرفت`);
      });
      break;
    case 'crs-inflation':
      state.players.filter((p) => !shielded(p)).forEach((p) => exhaustSome(p, 2, ['Business']));
      mostVpPlayers.filter((p) => !shielded(p)).forEach((p) => {
        p.vp -= 5;
        notes.push(`${p.name} (پیشتاز امتیاز) ۵− امتیاز گرفت`);
      });
      break;
    case 'crs-food-supply':
      state.players.filter((p) => persMatch(p, 'Social') && !shielded(p)).forEach((p) => discardFromStash(p, 2));
      break;
    case 'crs-crime':
      state.players.filter((p) => persMatch(p, 'Government') && !shielded(p)).forEach((p) => exhaustSome(p, 2));
      mostVpPlayers.filter((p) => !shielded(p)).forEach((p) => {
        p.vp -= 4;
        notes.push(`${p.name} (پیشتاز امتیاز) ۴− امتیاز گرفت`);
      });
      break;
    case 'crs-poverty':
      state.players.filter((p) => !shielded(p)).forEach((p) => {
        notes.push(...losePlayerTokens(state, p, 1, ['Social', 'Criminal'], true));
      });
      // Top Chronic Crisis in Discard Pile replaced in Agora
      for (let i = state.discardPile.length - 1; i >= 0; i--) {
        const d = getCardDef(state.discardPile[i].cardId);
        if (d.type === 'Crisis' && d.chronic) {
          const [card] = state.discardPile.splice(i, 1);
          state.agoraCrises.push({ card, tokens: [] });
          notes.push(`بحران مزمن «${d.nameFa}» از دورریخته‌ها به میدان برگشت`);
          break;
        }
      }
      mostVpPlayers.filter((p) => !shielded(p)).forEach((p) => {
        p.vp -= 3;
        notes.push(`${p.name} (پیشتاز امتیاز) ۳− امتیاز گرفت`);
      });
      break;
    case 'crs-democratic-reform':
      state.players.filter((p) => persMatch(p, 'Criminal') && !shielded(p)).forEach((p) => {
        notes.push(...losePlayerTokens(state, p, 1, ['Social', 'Business'], true));
      });
      break;
    case 'crs-basic-education': {
      const pres = state.players[state.presidenteId];
      if (!shielded(pres)) {
        const lost = losePopTokens(state, pres, 1);
        if (lost > 0) notes.push(`رئیس‌جمهور (${pres.name}) ۱ محبوبیت از دست داد`);
      }
      state.players.filter((p) => !shielded(p)).forEach((p) => exhaustSome(p, 1, ['Social']));
      break;
    }
    case 'crs-post-secondary':
      state.players.filter((p) => persMatch(p, 'Social') && !shielded(p)).forEach((p) => {
        const lost = losePopTokens(state, p, 1);
        if (lost > 0) notes.push(`${p.name} ۱ محبوبیت از دست داد`);
      });
      state.players.filter((p) => !shielded(p)).forEach((p) => exhaustSome(p, 1, ['Business']));
      break;
    case 'crs-campaign-finance':
      state.players.filter((p) => persMatch(p, 'Social') && !shielded(p)).forEach((p) => exhaustSome(p, 2, ['Business', 'Social']));
      break;
    case 'crs-national-identity':
      state.players.filter((p) => persMatch(p, 'Media') && !shielded(p)).forEach((p) => discardFromStash(p, 1));
      break;
    case 'crs-telenovela':
      state.players.filter((p) => persMatch(p, 'Business') && !shielded(p)).forEach((p) => discardFromStash(p, 1, true));
      break;
    case 'crs-foreign-policy': {
      const pres = state.players[state.presidenteId];
      if (!shielded(pres) && pres.popTokens > 0) {
        const lost = losePopTokens(state, pres, pres.popTokens);
        notes.push(`رئیس‌جمهور (${pres.name}) تمام ${lost} محبوبیتش را از دست داد`);
      }
      break;
    }
    case 'crs-border-incident':
      state.players.filter((p) => persMatch(p, 'Government') && !shielded(p)).forEach((p) => discardControlledCard(p, ['Armed'], true));
      break;
    case 'crs-censorship':
      state.players.filter((p) => persMatch(p, 'Media') && !shielded(p)).forEach((p) => exhaustSome(p, 2));
      break;
    case 'crs-national-election':
      state.players.filter((p) => !shielded(p)).forEach((p) => discardControlledCard(p, ['Social', 'Business']));
      break;
    case 'crs-prison-riots':
      state.players.filter((p) => persMatch(p, 'Government') && !shielded(p)).forEach((p) => {
        const lost = losePopTokens(state, p, 1);
        if (lost > 0) notes.push(`${p.name} ۱ محبوبیت از دست داد`);
      });
      break;
    case 'crs-municipal-elections':
      state.players.filter((p) => persMatch(p, 'Criminal') && !shielded(p)).forEach((p) => exhaustSome(p, 2, ['Social', 'Business']));
      break;
  }

  for (const p of state.players) {
    if (shielded(p)) {
      diffs.push(`سپر محافظتی عامل: ${p.name} از جریمهٔ بحران «${crisisDef.nameFa}» در امان ماند`);
    }
  }
  if (notes.length === 0) return 'جریمه اجرا شد (اثر محسوسی بر بازیکنان نداشت).';
  diffs.push(...notes);
  return `جریمه: ${notes.join('؛ ')}`;
}

/**
 * Resolve a single Agora Crisis card according to بند 6.2.
 */
function resolveOneCrisis(
  state: GameState,
  crisisUid: string,
  keepChronicInAgora: boolean,
): { resolved: boolean; summaryFa: string; diffs: string[]; involvedCardId: string } {
  const idx = state.agoraCrises.findIndex((c) => c.card.uid === crisisUid);
  if (idx < 0) {
    return { resolved: false, summaryFa: 'بحران یافت نشد.', diffs: [], involvedCardId: '' };
  }
  const entry = state.agoraCrises.splice(idx, 1)[0];
  const cDef = getCardDef(entry.card.cardId);
  const keyNum = cDef.keyNumber ?? 1;
  const diffs: string[] = [];

  // Count contributions per player + earliest token index (ties break LEFT = lowest index!)
  const stats = new Map<number, { count: number; firstIdx: number }>();
  entry.tokens.forEach((tok, i) => {
    const prev = stats.get(tok.playerId);
    if (!prev) stats.set(tok.playerId, { count: 1, firstIdx: i });
    else prev.count += 1;
  });

  // Determine winner (most tokens; ties break left)
  let winnerId: number | null = null;
  let bestCount = 0;
  let bestFirst = 9999;
  for (const [pid, st] of stats.entries()) {
    if (st.count > bestCount || (st.count === bestCount && st.firstIdx < bestFirst)) {
      winnerId = pid;
      bestCount = st.count;
      bestFirst = st.firstIdx;
    }
  }

  // Recover all Player Tokens from this Crisis back to owners' unassigned stocks (بند 6.2)
  const lastTokenPlayerId = entry.tokens.length > 0 ? entry.tokens[entry.tokens.length - 1].playerId : null;
  for (const tok of entry.tokens) {
    state.players[tok.playerId].unassignedTokens += 1;
  }

  const isResolved = entry.tokens.length >= keyNum;
  let summaryFa = '';

  if (isResolved) {
    // بند 6.2: Each player scores KeyNumber VP per Token placed
    for (const [pid, st] of stats.entries()) {
      const gained = st.count * keyNum;
      state.players[pid].vp += gained;
      diffs.push(`${state.players[pid].name}: ${gained}+ امتیاز (${st.count} مهره × آستانهٔ ${keyNum})`);
    }
    if (winnerId !== null) {
      const rewardNote = executeCrisisReward(state, cDef, state.players[winnerId], diffs);
      summaryFa = `بحران حل شد (${entry.tokens.length}/${keyNum}). ${rewardNote}.`;
      diffs.push(rewardNote);
    }
    if (lastTokenPlayerId !== null) {
      state.players[lastTokenPlayerId].stash.push(entry.card);
      diffs.push(`آخرین سهم‌گذار (${state.players[lastTokenPlayerId].name}) کارت «${cDef.nameFa}» را به ذخیره برد`);
    } else {
      state.discardPile.push(entry.card);
    }
  } else {
    // بند 6.2: NOT resolved — only most tokens (ties break left) scores VP
    if (winnerId !== null) {
      const gained = bestCount * keyNum;
      state.players[winnerId].vp += gained;
      diffs.push(`تنها بیشترین سهم‌گذار (${state.players[winnerId].name}): ${gained}+ امتیاز (${bestCount}×${keyNum})`);
    }
    const penNote = executeCrisisPenalty(state, cDef, diffs);
    summaryFa = `بحران حل نشد (${entry.tokens.length}/${keyNum}). ${penNote}`;
    if (cDef.chronic && keepChronicInAgora) {
      state.agoraCrises.push({ card: entry.card, tokens: [] });
      diffs.push(`چون «${cDef.nameFa}» مزمن (Chronic) است، در میدان باقی ماند`);
    } else {
      state.discardPile.push(entry.card);
      diffs.push(`کارت «${cDef.nameFa}» به دستهٔ دورریخته‌ها رفت`);
    }
  }

  return { resolved: isResolved, summaryFa, diffs, involvedCardId: cDef.id };
}

function executeScoringRoundCard(
  state: GameState,
  card: CardInstance,
  triggerPlayerId: number | null,
  ignoredKeyword?: Keyword,
): { summaryFa: string; diffs: string[] } {
  const def = getCardDef(card.cardId);
  const kws = def.scoringKeywords ?? [];
  const breakdown = calculateScoringRound(state.players, kws, ignoredKeyword);
  const diffs: string[] = [];
  for (const row of breakdown) {
    const p = state.players[row.playerId];
    p.vp += row.vpGained;
    const detail = Object.entries(row.perKeyword)
      .map(([k, v]) => `${kwFa(k as Keyword)}:${v}`)
      .join('، ');
    diffs.push(`${p.name}: ${row.vpGained}+ امتیاز (${detail || '—'})`);
  }
  state.removedCards.push(card);
  state.scoringRoundsExecuted += 1;

  const summaryFa =
    triggerPlayerId !== null && ignoredKeyword
      ? `ویژگی «${kwFa(ignoredKeyword)}» حذف شد. کارت امتیازشماری شمارهٔ ${state.scoringRoundsExecuted} از ۴ اجرا شد.`
      : `همهٔ ویژگی‌ها (${kws.map(kwFa).join('، ')}) امتیازدهی شدند. کارت امتیازشماری شمارهٔ ${state.scoringRoundsExecuted} از ۴ اجرا شد.`;

  // بند 8.0: Game ends when 4th Scoring Round card has been executed!
  if (state.scoringRoundsExecuted >= 4) {
    finalizeGame(state, 'scoring_rounds_complete');
  }

  return { summaryFa, diffs };
}

export function finalizeGame(
  state: GameState,
  reason: 'scoring_rounds_complete' | 'player_eliminated',
): void {
  state.phase = 'GAME_OVER';
  state.endReason = reason;
  const { finalScores, winnerId } = calculateFinalScores(state.players, state.presidenteId);
  state.finalScores = finalScores;
  state.winnerId = winnerId;

  const winner = finalScores.find((f) => f.playerId === winnerId)!;
  state.step += 1;
  appendLog(state, {
    playerId: winnerId,
    actorName: 'پایان مسابقه',
    actionType: 'GAME_OVER',
    actionLabelFa: 'پایان بازی و امتیازشماری نهایی',
    ruleRef: 'بند 8.0 / 8.3',
    involvedCardIds: [],
    costSummaryFa: '—',
    resultSummaryFa: `برنده: ${winner.playerName} با ${winner.totalVp} امتیاز نهایی (${winner.baseVp} امتیاز مسیر + ${winner.agendaVp} امتیاز دستورکار)!`,
    stateDiffFa: finalScores.map(
      (fs) =>
        `${fs.playerName}: ${fs.totalVp} امتیاز (پایه ${fs.baseVp} + ${fs.agendaSource === 'hidden_agenda' ? 'دستورکار پنهان' : 'دستورکار شخصیت'} «${fs.agendaNameFa}» ${fs.agendaVp})${fs.isWinner ? ' — برنده' : ''}`,
    ),
    narrativeFa:
      reason === 'player_eliminated'
        ? `یک بازیکن تمام گروه‌های تحت کنترل خود را از دست داد و مسابقه به پایان رسید! پس از محاسبهٔ دستورکارها، ${winner.playerName} فاتح خلأ قدرت ویرتوالیا شد.`
        : `چهارمین مرحلهٔ امتیازشماری نیز به پایان رسید! پس از شمارش مجموعه‌های دستورکار شخصیت و دستورکارهای پنهان، ${winner.playerName} با ${winner.totalVp} امتیاز بر صندلی ریاست ویرتوالیا تکیه زد.`,
    educationalFa:
      'طبق بند 8.3، هر بازیکن از دستورکار شخصیت خود یا یک دستورکار پنهان در ذخیرهٔ خود (نه در دست) امتیاز می‌گیرد. مجموعهٔ اول ۵، دوم ۱۰ و سوم به بعد هرکدام ۱۵ امتیاز دارند. در صورت تساوی امتیاز کل، رئیس‌جمهور برنده است (بند 8.0).',
  });
}

/**
 * Exact probability that Defender wins or ties (defForce + d6 >= atkForce + d6).
 */
export function defenseHoldProbability(atkForce: number, defForce: number): number {
  let wins = 0;
  for (let a = 1; a <= 6; a++) {
    for (let d = 1; d <= 6; d++) {
      if (defForce + d >= atkForce + a) wins += 1;
    }
  }
  return wins / 36;
}

/**
 * Tactical defender choice across ALL valid (cardCount, popSpend) options (بند 5.14).
 * Respects explicit action.defenderExhaustUids / action.defenderPopSpend when provided.
 */
function chooseDefenderResponse(
  state: GameState,
  defender: PlayerState,
  eligibleCards: CardInstance[],
  commsLimit: number,
  isCoup: boolean,
  atkForce: number,
  explicitCardUids?: string[],
  explicitPopSpend?: number,
): { exhaustCards: CardInstance[]; popSpend: number } {
  const maxCards = Math.min(eligibleCards.length, commsLimit);
  const chosenCards: CardInstance[] | null =
    explicitCardUids !== undefined
      ? explicitCardUids
          .map((uid) => defender.powerBase.find((c) => c.uid === uid))
          .filter((c): c is CardInstance => Boolean(c))
      : null;

  if (chosenCards !== null && explicitPopSpend !== undefined) {
    return { exhaustCards: chosenCards, popSpend: explicitPopSpend };
  }

  const baseBonus = isCoup ? 1 : 0; // El Presidente card grants +1 defensive Force in Coups (بند 7.1)
  const arch = defender.archetype;
  // Stake value of successfully holding off attack (high for keeping El Presidente office!)
  const holdValue = isCoup
    ? arch === 'opportunist'
      ? 24
      : arch === 'coalition'
        ? 18
        : 20
    : defender.powerBase.length <= 2
      ? 20
      : arch === 'economic'
        ? 12
        : 14;
  // Opportunity cost of committing cards vs Pop tokens (Pop is scarcer & worth wildcards at game end)
  const cardCost = arch === 'economic' ? 1.8 : 1.4;
  const popCost = arch === 'economic' ? 3.8 : arch === 'disruptor' ? 2.6 : 3.2;

  const cardCounts = chosenCards !== null ? [chosenCards.length] : Array.from({ length: maxCards + 1 }, (_, i) => i);
  const popOptions =
    explicitPopSpend !== undefined
      ? [explicitPopSpend]
      : Array.from({ length: defender.popTokens + 1 }, (_, i) => i);

  let bestScore = -Infinity;
  let bestCount = chosenCards !== null ? chosenCards.length : maxCards;
  let bestPop = explicitPopSpend ?? 0;

  for (const cCount of cardCounts) {
    for (const pSpend of popOptions) {
      const defForce = cCount + pSpend + baseBonus;
      const pHold = defenseHoldProbability(atkForce, defForce);
      // Defender gains +1 Pop when holding off an attack, so net popCost offsets that slightly
      const utility = pHold * holdValue - cCount * cardCost - pSpend * popCost;
      if (utility > bestScore) {
        bestScore = utility;
        bestCount = cCount;
        bestPop = pSpend;
      }
    }
  }

  return {
    exhaustCards: chosenCards !== null ? chosenCards : eligibleCards.slice(0, bestCount),
    popSpend: bestPop,
  };
}

/**
 * Evaluate which other players assist the Defender under "Help Thy Neighbor" (بند 9.3).
 * Any non-eliminated player (excluding attacker & defender) may exhaust 1 or more eligible cards.
 * Honors explicit assists plan when supplied by caller/test.
 */
export function chooseHelpThyNeighborAssists(
  state: GameState,
  attackerId: number,
  defenderId: number,
  kw: Keyword | undefined,
  isCoup: boolean,
  defCardCount: number,
  commsLimit: number,
  lawAndDisorder: boolean,
  explicitAssists?: Array<{ playerId: number; exhaustCardUids: string[] }>,
): Array<{ playerId: number; cards: CardInstance[] }> {
  if (explicitAssists !== undefined) {
    return explicitAssists
      .map((a) => ({
        playerId: a.playerId,
        cards: a.exhaustCardUids
          .map((uid) => state.players[a.playerId]?.powerBase.find((c) => c.uid === uid))
          .filter((c): c is CardInstance => Boolean(c)),
      }))
      .filter((a) => a.cards.length > 0);
  }

  const attacker = state.players[attackerId];
  const defender = state.players[defenderId];
  const leaderVp = Math.max(...state.players.filter((p) => !p.eliminated).map((p) => p.vp));
  let remainingCommsSlots = Math.max(0, commsLimit - defCardCount);
  const result: Array<{ playerId: number; cards: CardInstance[] }> = [];

  for (const helper of state.players) {
    if (helper.id === attackerId || helper.id === defenderId || helper.eliminated) continue;
    if (remainingCommsSlots <= 0) break;

    const eligible = helper.powerBase.filter((c) => {
      if (c.exhausted) return false;
      const d = getCardDef(c.cardId);
      return isCoup
        ? Boolean(d.assistsCoup)
        : Boolean(kw && (d.keywords.includes(kw) || (lawAndDisorder && d.keywords.includes('Armed'))));
    });
    if (eligible.length === 0) continue;

    // Decide how many eligible cards this helper commits (ANY archetype can help!)
    const attackerIsLeader = attacker.vp === leaderVp && attacker.vp > defender.vp;
    const defenderIsLeader = defender.vp === leaderVp && defender.vp > helper.vp + 4;
    let desired = 0;

    if (helper.archetype === 'coalition') {
      // Coalition builder eagerly defends neighbors with up to all eligible cards needed
      desired = defenderIsLeader ? 1 : Math.min(eligible.length, 3);
    } else if (helper.archetype === 'opportunist') {
      // Opportunist assists to block the leader or farm Pop tokens when cheap
      desired = attackerIsLeader ? Math.min(eligible.length, 2) : helper.popTokens <= 1 && !defenderIsLeader ? 1 : 0;
    } else if (helper.archetype === 'economic') {
      // Economic player farms the +1 Pop reward (especially when low on Pop or holding spare cards)
      desired = !defenderIsLeader && (helper.popTokens <= 2 || eligible.length >= 2) ? Math.min(eligible.length, 2) : 0;
    } else if (helper.archetype === 'disruptor') {
      // Disruptor enjoys spoiling the attacker's Threaten/Coup, especially against the leader
      desired = attackerIsLeader || !isCoup ? Math.min(eligible.length, 2) : 1;
    }

    const commitCount = Math.min(desired, eligible.length, remainingCommsSlots);
    if (commitCount > 0) {
      result.push({ playerId: helper.id, cards: eligible.slice(0, commitCount) });
      remainingCommsSlots -= commitCount;
    }
  }

  return result;
}

/**
 * Execute a player action in the Rules Engine. Strictly validates before mutating!
 */
export function applyPlayerAction(
  prevState: GameState,
  action: PlayerAction,
  meta?: { aiReasonFa?: string; alternatives?: ActionAlternative[] },
): GameState {
  const err = validateAction(prevState, action);
  if (err) {
    throw new Error(`Illegal action rejected by Rules Engine: ${err}`);
  }

  const state: GameState = JSON.parse(JSON.stringify(prevState));
  const player = state.players[action.playerId];
  const stateBefore: GameState = prevState;
  state.step += 1;

  // Handle paying for 2nd action in the same Player-turn Segment (بند 5.1)
  let secondActionCostNote = '';
  if (action.isSecondAction && action.secondActionCost) {
    if (action.secondActionCost === 'player_token') {
      player.unassignedTokens -= 1;
      player.poolTokens += 1;
      secondActionCostNote = ' (هزینهٔ کنش دوم: ۱ مهرهٔ نفوذ)';
    } else if (action.secondActionCost === 'pop_token') {
      losePopTokens(state, player, 1);
      secondActionCostNote = ' (هزینهٔ کنش دوم: ۱ مهرهٔ محبوبیت)';
    } else {
      const ag = player.powerBase.find((c) => c.uid === (action.secondActionCost as { agentUid: string }).agentUid);
      if (ag) {
        ag.exhausted = true;
        secondActionCostNote = ` (کنش دوم رایگان با از کار انداختن عامل «${getCardDef(ag.cardId).nameFa}»)`;
      }
    }
  }

  let costSummaryFa = 'بدون هزینه' + secondActionCostNote;
  let resultSummaryFa = '';
  let stateDiffFa: string[] = [];
  let diceRoll: RuleLogEntry['diceRoll'] | undefined;
  const involvedCardIds: string[] = [];

  const activePS = getAllActivePowerShiftIds(state);
  const commsLimit = activePS.has('communications_failures') ? 2 : 99;
  const lawAndDisorder = activePS.has('law_and_disorder');

  switch (action.type) {
    case 'TAKE_CONTROL': {
      const srcArr = action.source === 'hand' ? player.hand : state.agoraCards;
      const idx = srcArr.findIndex((c) => c.uid === action.cardUid);
      const [card] = srcArr.splice(idx, 1);
      card.exhausted = false;
      player.powerBase.push(card);
      player.unassignedTokens -= 1;
      const d = getCardDef(card.cardId);
      involvedCardIds.push(d.id);
      costSummaryFa = '۱ مهرهٔ نفوذ روی کارت گذاشته شد' + secondActionCostNote;
      resultSummaryFa = `کنترل «${d.nameFa}» به پایگاه قدرت ${player.name} منتقل شد.`;
      stateDiffFa = [
        `${player.name}: مهره‌های آزاد ${stateBefore.players[player.id].unassignedTokens} ← ${player.unassignedTokens}`,
        `«${d.nameFa}» به پایگاه قدرت ${player.name} اضافه شد`,
      ];
      break;
    }

    case 'CONTRIBUTE_CRISIS': {
      const cr = state.agoraCrises.find((c) => c.card.uid === action.crisisUid)!;
      const cDef = getCardDef(cr.card.cardId);
      involvedCardIds.push(cDef.id);
      player.unassignedTokens -= 1;
      cr.tokens.push({ playerId: player.id, placedAtStep: state.step });

      if (action.usePresidenteFree) {
        state.presidenteCardExhausted = true;
        player.presidenteContributionUsedThisTurn = true;
        costSummaryFa = 'از کار انداختن کارت رئیس‌جمهور + ۱ مهرهٔ نفوذ' + secondActionCostNote;
      } else if (action.usePersonalityFree) {
        player.personalityAbilityUsedThisTurn = true;
        costSummaryFa = 'توانایی رایگان شخصیت (۱ بار در دور) + ۱ مهرهٔ نفوذ' + secondActionCostNote;
      } else if (action.useAgentFreeUid) {
        const ag = player.powerBase.find((c) => c.uid === action.useAgentFreeUid)!;
        ag.exhausted = true;
        involvedCardIds.push(ag.cardId);
        costSummaryFa = `از کار انداختن عامل وابسته «${getCardDef(ag.cardId).nameFa}» + ۱ مهرهٔ نفوذ` + secondActionCostNote;
      } else {
        const names: string[] = [];
        for (const uid of action.exhaustCardUids ?? []) {
          const c = player.powerBase.find((x) => x.uid === uid);
          if (c) {
            c.exhausted = true;
            names.push(getCardDef(c.cardId).nameFa);
            involvedCardIds.push(c.cardId);
          }
        }
        costSummaryFa = `از کار انداختن [${names.join('، ')}] + ۱ مهرهٔ نفوذ` + secondActionCostNote;
      }
      resultSummaryFa = `بحران «${cDef.nameFa}» اکنون ${cr.tokens.length}/${cDef.keyNumber} مهره دارد (سقف: ${getMaxCrisisContributions(state)}).`;
      stateDiffFa = [
        `${player.name}: مهره‌های آزاد ${stateBefore.players[player.id].unassignedTokens} ← ${player.unassignedTokens}`,
        `مهره‌های روی «${cDef.nameFa}»: ${cr.tokens.length - 1} ← ${cr.tokens.length}`,
      ];
      break;
    }

    case 'IMMEDIATE_RESOLVE_CRISIS': {
      if (action.freeImmediateResolve) {
        costSummaryFa = 'رایگان (توانایی شخصیت)' + secondActionCostNote;
      } else if (player.unassignedTokens > 0) {
        player.unassignedTokens -= 1;
        player.poolTokens += 1;
        costSummaryFa = '۱ مهرهٔ نفوذ به بانک' + secondActionCostNote;
      } else {
        losePopTokens(state, player, 1);
        costSummaryFa = '۱ مهرهٔ محبوبیت به بانک' + secondActionCostNote;
      }
      const res = resolveOneCrisis(state, action.crisisUid!, true);
      involvedCardIds.push(res.involvedCardId);
      resultSummaryFa = res.summaryFa;
      stateDiffFa = res.diffs;
      break;
    }

    case 'USE_AGENT_AFFILIATED': {
      const ag = player.powerBase.find((c) => c.uid === action.cardUid)!;
      ag.exhausted = true;
      const aDef = getCardDef(ag.cardId);
      involvedCardIds.push(aDef.id);
      const aff = aDef.agentAffiliated!;
      costSummaryFa = `از کار انداختن عامل «${aDef.nameFa}»` + secondActionCostNote;

      if (aff.kind === 'refresh_all') {
        let count = 0;
        for (const c of player.powerBase) {
          if (c.exhausted && c.uid !== ag.uid && getCardDef(c.cardId).keywords.includes(aff.keyword)) {
            c.exhausted = false;
            count += 1;
          }
        }
        resultSummaryFa = `${count} کارت ${kwFa(aff.keyword)} در پایگاه قدرت ${player.name} بازیابی شد.`;
        stateDiffFa = [resultSummaryFa];
      } else if (aff.kind === 'remove_control') {
        const victim = state.players[action.targetPlayerId!];
        const vIdx = victim.powerBase.findIndex((c) => c.uid === action.targetCardUid);
        if (vIdx >= 0) {
          const [removed] = victim.powerBase.splice(vIdx, 1);
          removed.exhausted = false;
          state.agoraCards.push(removed);
          victim.unassignedTokens += 1; // بند 5.13: victim adds Player Token to unassigned stock!
          involvedCardIds.push(removed.cardId);
          resultSummaryFa = `کنترل ${victim.name} روی «${getCardDef(removed.cardId).nameFa}» برداشته شد و کارت به میدان رفت.`;
          stateDiffFa = [
            `«${getCardDef(removed.cardId).nameFa}» از پایگاه قدرت ${victim.name} به میدان منتقل شد`,
            `${victim.name}: مهرهٔ نفوذ به ذخیرهٔ آزاد بازگشت`,
          ];
        }
      } else if (aff.kind === 'recover_discard') {
        const dIdx = state.discardPile.findIndex((c) => c.uid === action.targetCardUid);
        if (dIdx >= 0 && player.unassignedTokens > 0) {
          const [rec] = state.discardPile.splice(dIdx, 1);
          rec.exhausted = false;
          player.powerBase.push(rec);
          player.unassignedTokens -= 1;
          involvedCardIds.push(rec.cardId);
          resultSummaryFa = `«${getCardDef(rec.cardId).nameFa}» از دستهٔ دورریخته‌ها بازیابی و کنترل شد.`;
          stateDiffFa = [resultSummaryFa];
        }
      }
      break;
    }

    case 'USE_PERSONALITY_ABILITY': {
      player.personalityAbilityUsedThisTurn = true;
      const persDef = getCardDef(player.personalityId);
      involvedCardIds.push(persDef.id);
      const ab = persDef.personalityAbility!;

      if (ab.kind === 'take_control_with_pop') {
        losePopTokens(state, player, 1);
        costSummaryFa = '۱ مهرهٔ محبوبیت + ۱ مهرهٔ نفوذ آزاد' + secondActionCostNote;
        if (action.targetPlayerId !== undefined) {
          const victim = state.players[action.targetPlayerId];
          const vIdx = victim.powerBase.findIndex((c) => c.uid === action.targetCardUid);
          if (vIdx >= 0) {
            const [card] = victim.powerBase.splice(vIdx, 1);
            card.exhausted = false;
            victim.unassignedTokens += 1;
            player.powerBase.push(card);
            player.unassignedTokens -= 1;
            involvedCardIds.push(card.cardId);
            resultSummaryFa = `${player.name} با خرج ۱ محبوبیت کنترل «${getCardDef(card.cardId).nameFa}» را از ${victim.name} گرفت.`;
            stateDiffFa = [resultSummaryFa];
          }
        } else {
          const aIdx = state.agoraCards.findIndex((c) => c.uid === action.targetCardUid);
          if (aIdx >= 0) {
            const [card] = state.agoraCards.splice(aIdx, 1);
            card.exhausted = false;
            player.powerBase.push(card);
            player.unassignedTokens -= 1;
            involvedCardIds.push(card.cardId);
            resultSummaryFa = `${player.name} کنترل «${getCardDef(card.cardId).nameFa}» را از میدان گرفت.`;
            stateDiffFa = [resultSummaryFa];
          }
        }
      } else if (ab.kind === 'remove_coup_assist') {
        costSummaryFa = 'توانایی شخصیت (۱ بار در دور)' + secondActionCostNote;
        const victim = state.players[action.targetPlayerId!];
        const vIdx = victim.powerBase.findIndex((c) => c.uid === action.targetCardUid);
        if (vIdx >= 0) {
          const [card] = victim.powerBase.splice(vIdx, 1);
          card.exhausted = false;
          state.agoraCards.push(card);
          victim.unassignedTokens += 1;
          involvedCardIds.push(card.cardId);
          resultSummaryFa = `کنترل ${victim.name} روی کارت پشتیبان کودتا «${getCardDef(card.cardId).nameFa}» برداشته شد و به میدان رفت.`;
          stateDiffFa = [resultSummaryFa];
        }
      }
      break;
    }

    case 'THREATEN': {
      const target = state.players[action.targetPlayerId!];
      const kw = action.keyword!;
      const atkCards = (action.exhaustCardUids ?? [])
        .map((uid) => player.powerBase.find((c) => c.uid === uid))
        .filter((c): c is CardInstance => Boolean(c));
      for (const c of atkCards) {
        c.exhausted = true;
        involvedCardIds.push(c.cardId);
      }

      const atkPop = Math.min(player.popTokens, action.popSpend ?? (state.presidenteId === player.id ? 1 : 0));
      losePopTokens(state, player, atkPop);
      const atkCardForce = atkCards.length;
      const atkForce = atkCardForce + atkPop;

      const defEligible = target.powerBase.filter((c) => {
        if (c.exhausted) return false;
        const d = getCardDef(c.cardId);
        return d.keywords.includes(kw) || (lawAndDisorder && d.keywords.includes('Armed'));
      });
      const defResp = chooseDefenderResponse(
        state,
        target,
        defEligible,
        commsLimit,
        false,
        atkForce,
        action.defenderExhaustUids,
        action.defenderPopSpend,
      );
      for (const c of defResp.exhaustCards) {
        c.exhausted = true;
        involvedCardIds.push(c.cardId);
      }
      losePopTokens(state, target, defResp.popSpend);
      let defForce = defResp.exhaustCards.length + defResp.popSpend;

      // Optional Power Shift: Help Thy Neighbor (بند 9.3) — any eligible player may assist with 1+ cards
      const assists: Array<{ playerId: number; bonus: number }> = [];
      if (activePS.has('help_thy_neighbor')) {
        const helperPlans = chooseHelpThyNeighborAssists(
          state,
          player.id,
          target.id,
          kw,
          false,
          defResp.exhaustCards.length,
          commsLimit,
          lawAndDisorder,
          action.helpThyNeighborAssists,
        );
        for (const hp of helperPlans) {
          for (const c of hp.cards) {
            c.exhausted = true;
            involvedCardIds.push(c.cardId);
          }
          const bonus = hp.cards.length;
          defForce += bonus;
          assists.push({ playerId: hp.playerId, bonus });
          const helperName = state.players[hp.playerId].name;
          stateDiffFa.push(
            `یاری همسایه: ${helperName} ${bonus} کارت از کار انداخت تا به دفاع ${target.name} کمک کند`,
          );
        }
      }

      const r1 = rollDie(state.rngState);
      state.rngState = r1.nextState;
      const r2 = rollDie(state.rngState);
      state.rngState = r2.nextState;

      const atkTotal = atkForce + r1.die;
      const defTotal = defForce + r2.die;
      diceRoll = {
        attackerDie: r1.die,
        defenderDie: r2.die,
        attackerForce: atkForce,
        defenderForce: defForce,
        attackerTotal: atkTotal,
        defenderTotal: defTotal,
        assists,
      };
      costSummaryFa = `از کار انداختن ${atkCardForce} کارت${atkPop > 0 ? ` + ${atkPop} محبوبیت` : ''}` + secondActionCostNote;

      if (atkTotal > defTotal) {
        const lostNotes = losePlayerTokens(state, target, 1, [kw], true);
        resultSummaryFa = `${player.name} برندهٔ تهدید شد! ${lostNotes.join('؛ ')}`;
        stateDiffFa.push(...lostNotes);
        // بند 5.14: If Defender total < Attacker's Force from Groups/Agents, Attacker also gains 1 Pop Token
        if (defTotal < atkCardForce) {
          gainPopTokens(state, player, 1);
          resultSummaryFa += ` و ${player.name} ۱ مهرهٔ محبوبیت گرفت.`;
          stateDiffFa.push(`${player.name}: ۱+ مهرهٔ محبوبیت (برتری قاطع)`);
        }
      } else {
        // Tie or loss: Attacker discards 1 Player Token from a card with declared keyword; Defender gets 1 Pop
        const lostNotes = losePlayerTokens(state, player, 1, [kw], true);
        gainPopTokens(state, target, 1);
        resultSummaryFa = `دفاع ${target.name} موفق بود! ${lostNotes.join('؛ ')} و ${target.name} ۱ مهرهٔ محبوبیت گرفت.`;
        stateDiffFa.push(...lostNotes, `${target.name}: ۱+ مهرهٔ محبوبیت`);
        for (const a of assists) {
          gainPopTokens(state, state.players[a.playerId], 1);
          stateDiffFa.push(`${state.players[a.playerId].name}: ۱+ مهرهٔ محبوبیت (پاداش یاری همسایه)`);
        }
      }
      break;
    }

    case 'COUP': {
      const target = state.players[state.presidenteId];
      const atkCards = (action.exhaustCardUids ?? [])
        .map((uid) => player.powerBase.find((c) => c.uid === uid))
        .filter((c): c is CardInstance => Boolean(c));
      for (const c of atkCards) {
        c.exhausted = true;
        involvedCardIds.push(c.cardId);
      }
      const atkPop = Math.min(player.popTokens, action.popSpend ?? 0);
      losePopTokens(state, player, atkPop);
      const atkForce = atkCards.length + atkPop;

      const defEligible = target.powerBase.filter((c) => !c.exhausted && getCardDef(c.cardId).assistsCoup);
      const defResp = chooseDefenderResponse(
        state,
        target,
        defEligible,
        commsLimit,
        true,
        atkForce,
        action.defenderExhaustUids,
        action.defenderPopSpend,
      );
      for (const c of defResp.exhaustCards) {
        c.exhausted = true;
        involvedCardIds.push(c.cardId);
      }
      losePopTokens(state, target, defResp.popSpend);
      let defForce = defResp.exhaustCards.length + defResp.popSpend + 1; // +1 El Presidente card (بند 5.14)

      const assists: Array<{ playerId: number; bonus: number }> = [];
      if (activePS.has('help_thy_neighbor')) {
        const helperPlans = chooseHelpThyNeighborAssists(
          state,
          player.id,
          target.id,
          undefined,
          true,
          defResp.exhaustCards.length,
          commsLimit,
          lawAndDisorder,
          action.helpThyNeighborAssists,
        );
        for (const hp of helperPlans) {
          for (const c of hp.cards) {
            c.exhausted = true;
            involvedCardIds.push(c.cardId);
          }
          const bonus = hp.cards.length;
          defForce += bonus;
          assists.push({ playerId: hp.playerId, bonus });
          const helperName = state.players[hp.playerId].name;
          stateDiffFa.push(
            `یاری همسایه: ${helperName} ${bonus} کارت از کار انداخت تا به دفاع رئیس‌جمهور (${target.name}) کمک کند`,
          );
        }
      }

      const r1 = rollDie(state.rngState);
      state.rngState = r1.nextState;
      const r2 = rollDie(state.rngState);
      state.rngState = r2.nextState;
      const diceSum = r1.die + r2.die;

      const atkTotal = atkForce + r1.die;
      const defTotal = defForce + r2.die;
      diceRoll = {
        attackerDie: r1.die,
        defenderDie: r2.die,
        attackerForce: atkForce,
        defenderForce: defForce,
        attackerTotal: atkTotal,
        defenderTotal: defTotal,
        assists,
      };
      costSummaryFa = `از کار انداختن ${atkCards.length} کارت پشتیبان کودتا${atkPop > 0 ? ` + ${atkPop} محبوبیت` : ''}` + secondActionCostNote;

      if (atkTotal > defTotal) {
        state.presidenteId = player.id;
        state.presidenteCardExhausted = false;
        stateDiffFa.push(`کودتای موفق: ${player.name} رئیس‌جمهور جدید شد!`);

        // Colonel Mostaza one-time +5 VP bonus
        const pDef = getCardDef(player.personalityId);
        if (pDef.personalityCoupPresidenteBonus && !player.mostazaCoupBonusAwarded) {
          player.vp += pDef.personalityCoupPresidenteBonus;
          player.mostazaCoupBonusAwarded = true;
          stateDiffFa.push(`توانایی ویژهٔ ${pDef.nameFa}: ${pDef.personalityCoupPresidenteBonus}+ امتیاز یک‌باره`);
        }

        if (action.coupRewardChoice === 'target_lose_vp') {
          target.vp -= diceSum;
          resultSummaryFa = `کودتا موفق بود! ${player.name} رئیس‌جمهور شد و ${target.name} ${diceSum} امتیاز از دست داد.`;
          stateDiffFa.push(`${target.name}: ${diceSum}− امتیاز`);
        } else {
          player.vp += diceSum;
          gainPopTokens(state, player, 1);
          resultSummaryFa = `کودتا موفق بود! ${player.name} رئیس‌جمهور شد، ${diceSum}+ امتیاز و ۱ مهرهٔ محبوبیت گرفت.`;
          stateDiffFa.push(`${player.name}: ${diceSum}+ امتیاز و ۱+ محبوبیت`);
        }
      } else {
        const lostPop = losePopTokens(state, player, 1);
        player.vp -= diceSum;
        gainPopTokens(state, target, 1);
        resultSummaryFa = `کودتا شکست خورد! ${player.name} ${diceSum}− امتیاز${lostPop > 0 ? ' و ۱ محبوبیت' : ''} از دست داد؛ ${target.name} ۱ محبوبیت گرفت.`;
        stateDiffFa.push(`${player.name}: ${diceSum}− امتیاز${lostPop > 0 ? '، ۱− محبوبیت' : ''}`, `${target.name}: ۱+ محبوبیت`);
        for (const a of assists) {
          gainPopTokens(state, state.players[a.playerId], 1);
          stateDiffFa.push(`${state.players[a.playerId].name}: ۱+ محبوبیت (یاری همسایه)`);
        }
      }
      break;
    }

    case 'PLAY_SCORING_ROUND': {
      const idx = player.hand.findIndex((c) => c.uid === action.cardUid);
      const [card] = player.hand.splice(idx, 1);
      involvedCardIds.push(card.cardId);
      costSummaryFa = 'خارج شدن کارت امتیازشماری از بازی' + secondActionCostNote;
      const res = executeScoringRoundCard(state, card, player.id, action.ignoredKeyword);
      resultSummaryFa = res.summaryFa;
      stateDiffFa = res.diffs;
      break;
    }

    case 'PLAY_STASH_CRISIS': {
      const idx = player.stash.findIndex((c) => c.uid === action.cardUid);
      const [card] = player.stash.splice(idx, 1);
      const cDef = getCardDef(card.cardId);
      involvedCardIds.push(cDef.id);
      costSummaryFa = `رو کردن بحران «${cDef.nameFa}» از ذخیره` + secondActionCostNote;
      resultSummaryFa = executeCrisisPenalty(state, cDef, stateDiffFa);
      if (cDef.chronic) {
        state.agoraCrises.push({ card, tokens: [] });
        stateDiffFa.push(`بحران مزمن «${cDef.nameFa}» به میدان رفت`);
      } else {
        state.discardPile.push(card);
        stateDiffFa.push(`بحران «${cDef.nameFa}» به دستهٔ دورریخته‌ها رفت`);
      }
      break;
    }

    case 'CONSOLIDATE': {
      const notes: string[] = [];
      if (action.freeCardUids && action.freeCardUids.length > 0) {
        for (const uid of action.freeCardUids) {
          const i = player.powerBase.findIndex((c) => c.uid === uid);
          if (i >= 0) {
            const [c] = player.powerBase.splice(i, 1);
            c.exhausted = false;
            state.agoraCards.push(c);
            player.unassignedTokens += 1;
            notes.push(`آزاد کردن مهره از «${getCardDef(c.cardId).nameFa}» (به میدان رفت)`);
          }
        }
      }
      if (action.discardGroupUid) {
        const i = player.powerBase.findIndex((c) => c.uid === action.discardGroupUid);
        if (i >= 0) {
          const [c] = player.powerBase.splice(i, 1);
          c.exhausted = false;
          state.discardPile.push(c);
          player.unassignedTokens += 1; // Freed token from Group
          const bonus = gainPlayerTokens(player, 1); // +1 from Pool (بند 5.16)
          notes.push(`دور ریختن گروه «${getCardDef(c.cardId).nameFa}» برای ۱ مهرهٔ آزاد + ${bonus} مهره از بانک`);
        }
      }
      if (action.stashHiddenAgendaUid) {
        const arr = action.stashSource === 'agora' ? state.agoraCards : player.hand;
        const i = arr.findIndex((c) => c.uid === action.stashHiddenAgendaUid);
        if (i >= 0) {
          const [c] = arr.splice(i, 1);
          player.stash.push(c);
          notes.push(`ذخیره کردن دستورکار پنهان «${getCardDef(c.cardId).nameFa}»`);
          involvedCardIds.push(c.cardId);
        }
      }
      costSummaryFa = notes.length > 0 ? 'بازآرایی داخلی پایگاه قدرت' + secondActionCostNote : '—';
      resultSummaryFa = notes.join('؛ ') || 'بازآرایی انجام شد.';
      stateDiffFa = notes;
      break;
    }

    case 'PASS': {
      const discardedCount = player.hand.length;
      while (player.hand.length > 0) {
        const c = player.hand.pop()!;
        state.discardPile.push(c);
      }
      player.passed = true;
      costSummaryFa = discardedCount > 0 ? `دور ریختن ${discardedCount} کارت باقی‌ماندهٔ دست` : 'دست خالی بود';
      resultSummaryFa = discardedCount > 0 ? `${discardedCount} کارت به دستهٔ دورریخته‌ها رفت` : '';
      stateDiffFa = [`${player.name} از دور ${state.gameTurn} کنار کشید (Passed)`];
      break;
    }
  }

  const pres = buildActionPresentation(
    action,
    player.name,
    stateBefore,
    resultSummaryFa,
    stateDiffFa,
    costSummaryFa,
    diceRoll,
  );

  appendLog(state, {
    playerId: player.id,
    actorName: player.name,
    actionType: action.type,
    actionLabelFa: pres.actionLabelFa + (action.isSecondAction ? ' (کنش دوم)' : ''),
    ruleRef: pres.ruleRef,
    involvedCardIds,
    costSummaryFa,
    resultSummaryFa,
    stateDiffFa,
    narrativeFa: pres.narrativeFa,
    educationalFa: pres.educationalFa,
    aiReasonFa: meta?.aiReasonFa,
    alternatives: meta?.alternatives,
    diceRoll,
    newGlossaryTerms: detectNewGlossaryTerms(state, pres.glossaryCandidates),
  });

  // If 4th Scoring Round ended the game mid-turn, return immediately!
  if (state.phase === 'GAME_OVER') {
    return state;
  }

  // Advance turn if action ended segment (Passed, already took 2nd action, or no 2nd action requested)
  if (action.type === 'PASS' || action.isSecondAction) {
    advanceToNextActivePlayerOrFinalPhase(state);
  } else {
    state.actionsTakenThisSegment = 1;
    // Note: AI controller decides whether to chain a 2nd action or end segment
  }

  return state;
}

export function endCurrentSegment(prevState: GameState): GameState {
  const state: GameState = JSON.parse(JSON.stringify(prevState));
  advanceToNextActivePlayerOrFinalPhase(state);
  return state;
}

function advanceToNextActivePlayerOrFinalPhase(state: GameState): void {
  state.actionsTakenThisSegment = 0;
  const activePlayers = state.players.filter((p) => !p.passed && !p.eliminated);
  if (activePlayers.length === 0) {
    // بند 5.17: After all players have Passed, proceed to Final Phase (بند 6.0)!
    state.phase = 'HOUSEKEEPING';
    return;
  }
  let next = (state.activePlayerId + 1) % state.players.length;
  let guard = 0;
  while ((state.players[next].passed || state.players[next].eliminated) && guard < 8) {
    next = (next + 1) % state.players.length;
    guard += 1;
  }
  state.activePlayerId = next;
}

/**
 * Advance non-player phases step-by-step (بند 6.1 Housekeeping -> بند 6.2 Crisis Resolution -> بند 6.3 Scoring Round -> next Card Draw).
 * Order strictly matches بند 6.0 & PAC (5 Nov 25).
 */
export function advancePhaseStep(prevState: GameState): GameState {
  const state: GameState = JSON.parse(JSON.stringify(prevState));

  if (state.phase === 'HOUSEKEEPING') {
    state.step += 1;
    const diffs: string[] = [];

    // 1. Check elimination (player lost control of ALL Groups — بند 6.1 / 2.3)
    const eliminatedNow = state.players.filter(
      (p) => p.powerBase.filter((c) => getCardDef(c.cardId).type === 'Group').length === 0,
    );
    if (eliminatedNow.length > 0) {
      for (const ep of eliminatedNow) {
        ep.eliminated = true;
        if (!state.eliminatedPlayerIds.includes(ep.id)) state.eliminatedPlayerIds.push(ep.id);
        diffs.push(`${ep.name} کنترل تمام گروه‌های خود را از دست داد و حذف شد!`);
      }
      finalizeGame(state, 'player_eliminated');
      return state;
    }

    // 2. Refresh all exhausted cards (بند 6.1)
    let refreshed = 0;
    for (const p of state.players) {
      for (const c of p.powerBase) {
        if (c.exhausted) {
          c.exhausted = false;
          refreshed += 1;
        }
      }
    }
    state.presidenteCardExhausted = false;
    diffs.push(`${refreshed} کارت ازکارافتاده بازیابی (Refresh) شدند`);

    // 3. Presidente continuity reward (+1 Pop if NOT Turn 1 — بند 6.1 / 3.0)
    if (state.gameTurn > 1 && state.presidenteId === state.presidenteStartOfTurnId) {
      const pres = state.players[state.presidenteId];
      gainPopTokens(state, pres, 1);
      diffs.push(`ثبات قدرت (بند 7.1): رئیس‌جمهور ${pres.name} ۱ مهرهٔ محبوبیت گرفت`);
    } else if (state.gameTurn === 1) {
      diffs.push('طبق بند 3.0، در پایان دور اول رئیس‌جمهور مهرهٔ محبوبیت نمی‌گیرد');
    }

    // Optional Rule بند 9.4: Criminal Cronies
    if (state.optionalRules.criminalCronies) {
      const pres = state.players[state.presidenteId];
      const presIsCrim = getCardDef(pres.personalityId).keywords.includes('Criminal');
      const hasCrim = pres.powerBase.some((c) => getCardDef(c.cardId).keywords.includes('Criminal'));
      if (!presIsCrim && hasCrim && pres.popTokens > 0) {
        losePopTokens(state, pres, 1);
        diffs.push(`قانون اختیاری بند 9.4 (هم‌پیاله‌های تبهکار): ${pres.name} ۱ محبوبیت از دست داد`);
      }
    }

    // 4. Discard Group, Agent, Power Shift, or Hidden Agenda cards currently in Agora (بند 6.1)
    // (Keep Scoring Round cards for بند 6.3 and Crisis cards for بند 6.2!)
    const keptAgora: CardInstance[] = [];
    let discardedAgora = 0;
    for (const c of state.agoraCards) {
      const d = getCardDef(c.cardId);
      if (d.type === 'ScoringRound') keptAgora.push(c);
      else {
        state.discardPile.push(c);
        discardedAgora += 1;
      }
    }
    state.agoraCards = keptAgora;
    const psCount = state.activePowerShifts.length;
    while (state.activePowerShifts.length > 0) {
      state.discardPile.push(state.activePowerShifts.pop()!);
    }
    if (discardedAgora + psCount > 0) {
      diffs.push(`${discardedAgora + psCount} کارت غیربحران/تغییر موازنه از میدان به دستهٔ دورریخته‌ها رفت`);
    }

    // 5. Pass First Player marker to the left (بند 6.1)
    const oldFp = state.players[state.firstPlayerId].name;
    state.firstPlayerId = (state.firstPlayerId + 1) % state.players.length;
    diffs.push(`نشان آغازگر از ${oldFp} به ${state.players[state.firstPlayerId].name} (سمت چپ) منتقل شد`);

    // Prepare Crisis Resolution order (New First Player chooses order — بند 6.2)
    // Priority: resolved crises first so rewards can help against later penalties
    state.pendingCrisisOrder = state.agoraCrises
      .slice()
      .sort((a, b) => {
        const aRes = a.tokens.length >= (getCardDef(a.card.cardId).keyNumber ?? 1) ? 0 : 1;
        const bRes = b.tokens.length >= (getCardDef(b.card.cardId).keyNumber ?? 1) ? 0 : 1;
        return aRes - bRes;
      })
      .map((c) => c.card.uid);

    appendLog(state, {
      playerId: null,
      actorName: 'خانه‌تکانی',
      actionType: 'HOUSEKEEPING',
      actionLabelFa: `مرحلهٔ پایانی دور ${state.gameTurn} — خانه‌تکانی`,
      ruleRef: 'بند 6.1',
      involvedCardIds: [],
      costSummaryFa: '—',
      resultSummaryFa: `کارت‌ها بازیابی شدند، آغازگر جدید: ${state.players[state.firstPlayerId].name}. اکنون ${state.pendingCrisisOrder.length} بحران بررسی می‌شود.`,
      stateDiffFa: diffs,
      narrativeFa: `همهٔ رهبران از رقابت این دور کنار کشیدند. پایگاه‌های قدرت بازآرایی شدند، کارت‌های بی‌پشتیبان از میدان جمع‌آوری شدند و نشان آغازگر به ${state.players[state.firstPlayerId].name} رسید.`,
      educationalFa:
        'طبق بند 6.1 و کارت یادآور رسمی، ابتدا حذف بازیکن بررسی می‌شود، سپس کارت‌ها بازیابی می‌شوند، ثبات رئیس‌جمهور پاداش می‌گیرد (جز دور اول)، کارت‌های غیربحران میدان دور ریخته می‌شوند و نشان آغازگر به چپ می‌رود.',
    });

    state.phase = state.pendingCrisisOrder.length > 0 ? 'CRISIS_RESOLUTION' : 'SCORING_ROUND';
    return state;
  }

  if (state.phase === 'CRISIS_RESOLUTION') {
    if (state.pendingCrisisOrder.length === 0) {
      state.phase = 'SCORING_ROUND';
      return state;
    }
    state.step += 1;
    const uid = state.pendingCrisisOrder.shift()!;
    const res = resolveOneCrisis(state, uid, true);
    const cDef = res.involvedCardId ? getCardDef(res.involvedCardId) : null;

    appendLog(state, {
      playerId: null,
      actorName: 'حل بحران',
      actionType: 'CRISIS_RESOLUTION',
      actionLabelFa: cDef ? `بررسی بحران «${cDef.nameFa}»` : 'بررسی بحران',
      ruleRef: 'بند 6.2',
      involvedCardIds: cDef ? [cDef.id] : [],
      costSummaryFa: '—',
      resultSummaryFa: res.summaryFa,
      stateDiffFa: res.diffs,
      narrativeFa: cDef
        ? `سرنوشت بحران «${cDef.nameFa}» (${cDef.nameEn}) مشخص شد: ${res.summaryFa}`
        : res.summaryFa,
      educationalFa:
        'طبق بند 6.2، اگر مهره‌های روی بحران ≥ عدد آستانه باشد حل می‌شود: همه امتیاز می‌گیرند، بیشترین سهم پاداش می‌گیرد (تساوی به چپ می‌شکند) و آخرین مهره کارت را به ذخیره می‌برد. اگر کمتر باشد، فقط بیشترین سهم امتیاز می‌گیرد و جریمه اجرا می‌شود.',
    });

    if (state.pendingCrisisOrder.length === 0) {
      state.phase = 'SCORING_ROUND';
    }
    return state;
  }

  if (state.phase === 'SCORING_ROUND') {
    const srCards = state.agoraCards.filter((c) => getCardDef(c.cardId).type === 'ScoringRound');
    if (srCards.length > 0) {
      state.step += 1;
      const sr = srCards[0];
      state.agoraCards = state.agoraCards.filter((c) => c.uid !== sr.uid);
      const res = executeScoringRoundCard(state, sr, null);
      appendLog(state, {
        playerId: null,
        actorName: 'مرحلهٔ امتیازشماری',
        actionType: 'SCORING_ROUND',
        actionLabelFa: `امتیازشماری خودکار پایان دور ${state.gameTurn}`,
        ruleRef: 'بند 6.3 / 8.2',
        involvedCardIds: [sr.cardId],
        costSummaryFa: '—',
        resultSummaryFa: res.summaryFa,
        stateDiffFa: res.diffs,
        narrativeFa: `کارت امتیازشماری که در میدان مانده بود اکنون به‌صورت خودکار محاسبه شد و تمام سه ویژگی آن امتیاز دادند.`,
        educationalFa:
          'طبق بند 6.3، کارت‌های Scoring Round موجود در میدان در پایان دور بدون حذف هیچ ویژگی‌ای امتیازدهی می‌شوند.',
      });
      if (state.scoringRoundsExecuted >= 4) return state;
      // Keep in SCORING_ROUND if another SR card remains in Agora
      if (state.agoraCards.some((c) => getCardDef(c.cardId).type === 'ScoringRound')) {
        return state;
      }
    }

    // Start next Game-turn!
    state.gameTurn += 1;
    executeCardDrawSegment(state);
    return state;
  }

  return state;
}

/**
 * Snapshot serialization for undo / replay / localStorage (avoids duplicating logs array).
 */
export function createSnapshot(state: GameState, labelFa: string): GameSnapshot {
  const { logs: _omit, ...rest } = state;
  return {
    step: state.step,
    labelFa,
    stateJson: JSON.stringify(rest),
    logsCount: state.logs.length,
  };
}

export function restoreFromSnapshot(currentLogs: RuleLogEntry[], snapshot: GameSnapshot): GameState {
  const parsed = JSON.parse(snapshot.stateJson) as Omit<GameState, 'logs'>;
  return {
    ...parsed,
    logs: currentLogs.slice(0, snapshot.logsCount),
  };
}

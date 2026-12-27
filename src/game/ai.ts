import { getCardDef } from './cards';
import {
  applyPlayerAction,
  canPlayerAffordSecondAction,
  defenseHoldProbability,
  endCurrentSegment,
  getLegalActions,
  isAffiliated,
} from './engine';
import { kwFa } from './narrator';
import { nextRandom } from './rng';
import { calculateScoringRound } from './scoring';
import { ActionAlternative, GameState, Keyword, PlayerAction, PlayerState } from './types';

/**
 * Public observation view passed to AI scoring so no hidden hands/stashes
 * of rival players are ever leaked into AI decision-making!
 */
interface PublicRivalView {
  id: number;
  vp: number;
  popTokens: number;
  unassignedTokens: number;
  powerBaseCardIds: string[];
  powerBaseExhausted: boolean[];
  passed: boolean;
  eliminated: boolean;
  personalityId: string;
}

function buildVisibleContext(state: GameState, viewerId: number) {
  const me = state.players[viewerId];
  const rivals: PublicRivalView[] = state.players
    .filter((p) => p.id !== viewerId)
    .map((p) => ({
      id: p.id,
      vp: p.vp,
      popTokens: p.popTokens,
      unassignedTokens: p.unassignedTokens,
      powerBaseCardIds: p.powerBase.map((c) => c.cardId),
      powerBaseExhausted: p.powerBase.map((c) => c.exhausted),
      passed: p.passed,
      eliminated: p.eliminated,
      personalityId: p.personalityId,
    }));
  return {
    me,
    rivals,
    presidenteId: state.presidenteId,
    gameTurn: state.gameTurn,
    agoraCrises: state.agoraCrises,
    agoraCards: state.agoraCards,
    discardPile: state.discardPile,
  };
}

function describeActionBrief(state: GameState, action: PlayerAction): string {
  const getName = (uid?: string) => {
    if (!uid) return '';
    const all = [
      ...state.agoraCards,
      ...state.discardPile,
      ...state.agoraCrises.map((c) => c.card),
      ...state.players.flatMap((p) => [...p.hand, ...p.powerBase, ...p.stash]),
    ];
    const found = all.find((c) => c.uid === uid);
    return found ? getCardDef(found.cardId).nameFa : '';
  };

  switch (action.type) {
    case 'TAKE_CONTROL':
      return `کنترل «${getName(action.cardUid)}»`;
    case 'CONTRIBUTE_CRISIS':
      return `مشارکت در «${getName(action.crisisUid)}»`;
    case 'IMMEDIATE_RESOLVE_CRISIS':
      return `حل فوری «${getName(action.crisisUid)}»`;
    case 'USE_AGENT_AFFILIATED':
      return `توانایی عامل «${getName(action.cardUid)}»`;
    case 'USE_PERSONALITY_ABILITY':
      return `توانایی شخصیت`;
    case 'THREATEN': {
      const c = action.exhaustCardUids?.length ?? 0;
      const p = action.popSpend ?? 0;
      return `تهدید ${state.players[action.targetPlayerId ?? 0].name} (${kwFa(action.keyword)} · ${c} کارت${p > 0 ? ` + ${p} محبوبیت` : ''})`;
    }
    case 'COUP': {
      const c = action.exhaustCardUids?.length ?? 0;
      const p = action.popSpend ?? 0;
      const r = action.coupRewardChoice === 'target_lose_vp' ? 'کسر امتیاز هدف' : 'امتیاز و محبوبیت';
      return `کودتا (${c} کارت${p > 0 ? ` + ${p} محبوبیت` : ''} · ${r})`;
    }
    case 'PLAY_SCORING_ROUND':
      return `امتیازشماری (حذف ${kwFa(action.ignoredKeyword)})`;
    case 'PLAY_STASH_CRISIS':
      return `رو کردن بحران «${getName(action.cardUid)}»`;
    case 'CONSOLIDATE':
      if (action.stashHiddenAgendaUid) return `ذخیرهٔ دستورکار پنهان`;
      if (action.discardGroupUid) return `دور ریختن گروه برای مهره`;
      return `آزاد کردن مهره از کارت`;
    case 'PASS':
      return 'کنار کشیدن از دور';
    default:
      return action.type;
  }
}

function getPreferredKeywords(me: PlayerState): Set<Keyword> {
  const persDef = getCardDef(me.personalityId);
  const kws = new Set<Keyword>(persDef.keywords);
  for (const req of persDef.agendaRequirements ?? []) {
    for (const kw of req.keywords ?? []) kws.add(kw);
  }
  return kws;
}

function evaluateAction(
  state: GameState,
  action: PlayerAction,
  rngTieBreak: number,
): { score: number; reasonFa: string } {
  const ctx = buildVisibleContext(state, action.playerId);
  const me = ctx.me;
  const persDef = getCardDef(me.personalityId);
  const prefKws = getPreferredKeywords(me);
  const leaderVp = Math.max(...ctx.rivals.map((r) => r.vp), me.vp);
  const isTrailing = me.vp < leaderVp;

  let score = rngTieBreak * 0.4; // tiny deterministic jitter to prevent repetitive loops
  let reasonFa = '';

  const arch = me.archetype;

  switch (action.type) {
    case 'PLAY_SCORING_ROUND': {
      const card = me.hand.find((c) => c.uid === action.cardUid);
      if (!card) return { score: -100, reasonFa: 'نامعتبر' };
      const srDef = getCardDef(card.cardId);
      const breakdown = calculateScoringRound(state.players, srDef.scoringKeywords ?? [], action.ignoredKeyword);
      const myGain = breakdown[me.id].vpGained;
      const bestRivalGain = Math.max(...breakdown.filter((b) => b.playerId !== me.id).map((b) => b.vpGained));
      const margin = myGain - bestRivalGain;

      // Play scoring round eagerly if favorable, or to avoid holding too long
      score += 42 + margin * 6 + myGain * 2;
      if (arch === 'economic') score += 8;
      if (state.scoringRoundsExecuted >= 3 && me.vp < leaderVp - 5) {
        score -= 10; // Trailing player may stall final scoring round slightly
      }
      reasonFa = `پیش‌بینی امتیاز من ${myGain} در برابر بهترین رقیب ${bestRivalGain} (با حذف ${kwFa(action.ignoredKeyword)}).`;
      break;
    }

    case 'TAKE_CONTROL': {
      const arr = action.source === 'hand' ? me.hand : ctx.agoraCards;
      const inst = arr.find((c) => c.uid === action.cardUid);
      if (!inst) return { score: -100, reasonFa: 'نامعتبر' };
      const d = getCardDef(inst.cardId);

      score += 24 + d.keywords.length * 4;
      if (action.source === 'hand') score += 5; // Save hand cards before passing!
      if (d.keywords.some((k) => prefKws.has(k))) score += 10;
      if (d.type === 'Agent') {
        score += 9;
        if (isAffiliated(me, d)) score += 10; // Affiliated agents are very strong!
        if (d.agentControlled === 'free_second_action') score += 8;
      }
      if (d.assistsCoup && arch === 'opportunist') score += 10;
      if (d.keywords.includes('Business') && arch === 'economic') score += 9;
      if (d.keywords.length >= 2 && arch === 'coalition') score += 7;
      if (d.assistsCoup && arch === 'disruptor') score += 5;

      // Keep reserve token unless hand card is great
      if (me.unassignedTokens === 1) score -= 5;

      reasonFa =
        d.type === 'Agent' && isAffiliated(me, d)
          ? `«${d.nameFa}» عامل وابسته به شخصیت من است و توانایی ویژه می‌دهد.`
          : `تقویت پایگاه قدرت با «${d.nameFa}» (${d.keywords.map(kwFa).join('، ')}).`;
      break;
    }

    case 'CONTRIBUTE_CRISIS': {
      const cr = ctx.agoraCrises.find((c) => c.card.uid === action.crisisUid);
      if (!cr) return { score: -100, reasonFa: 'نامعتبر' };
      const cDef = getCardDef(cr.card.cardId);
      const keyNum = cDef.keyNumber ?? 1;
      const myTokensHere = cr.tokens.filter((t) => t.playerId === me.id).length;

      score += 18 + keyNum * 6;
      if (action.usePresidenteFree) score += 16; // Free use of Presidente card!
      if (action.usePersonalityFree) score += 15; // Free use of Personality ability!
      if (action.useAgentFreeUid) score += 14;

      // Will this push crisis over threshold?
      if (cr.tokens.length + 1 >= keyNum) score += 10;
      if (cDef.keywords.some((k) => prefKws.has(k))) score += 6;
      if (cDef.id === 'crs-democratic-reform' || cDef.id === 'crs-national-election') {
        score += arch === 'opportunist' ? 16 : 9;
      }
      if (myTokensHere > 0) score += 3;
      if (arch === 'coalition') score += 7;
      if (arch === 'economic' && cDef.keyNumber === 1) score += 5;
      if (me.unassignedTokens <= 1 && !action.usePresidenteFree && !action.usePersonalityFree) score -= 12;

      reasonFa = action.usePresidenteFree
        ? `استفادهٔ رایگان از کارت رئیس‌جمهور برای گرفتن امتیاز از بحران «${cDef.nameFa}».`
        : action.usePersonalityFree || action.useAgentFreeUid
          ? `مشارکت رایگان در بحران «${cDef.nameFa}» بدون از کار انداختن گروه‌ها.`
          : `سرمایه‌گذاری در بحران «${cDef.nameFa}» (آستانه ${keyNum}، فعلاً ${cr.tokens.length} مهره).`;
      break;
    }

    case 'IMMEDIATE_RESOLVE_CRISIS': {
      const cr = ctx.agoraCrises.find((c) => c.card.uid === action.crisisUid);
      if (!cr) return { score: -100, reasonFa: 'نامعتبر' };
      const cDef = getCardDef(cr.card.cardId);
      const keyNum = cDef.keyNumber ?? 1;
      const myTokensHere = cr.tokens.filter((t) => t.playerId === me.id).length;
      const rivalMax = Math.max(0, ...ctx.rivals.map((r) => cr.tokens.filter((t) => t.playerId === r.id).length));

      const iWin = myTokensHere > 0 && myTokensHere >= rivalMax;
      const resolvedNow = cr.tokens.length >= keyNum;

      if (resolvedNow && iWin) {
        score += 36 + (action.freeImmediateResolve ? 14 : 0);
        reasonFa = `بحران «${cDef.nameFa}» به آستانه رسیده و بیشترین سهم را دارم؛ حل فوری آن امتیاز و پاداش را تضمین می‌کند.`;
      } else if (!resolvedNow && action.freeImmediateResolve && arch === 'disruptor') {
        score += 24;
        reasonFa = `استفادهٔ رایگان از توانایی شخصیت برای تحمیل جریمهٔ «${cDef.nameFa}» به رقبا.`;
      } else if (!resolvedNow && cr.tokens.length === 0 && isTrailing && cDef.rulesFa.includes('پیشتاز امتیاز')) {
        score += arch === 'disruptor' ? 28 : 14;
        reasonFa = `حل فوری بحران حل‌نشدهٔ «${cDef.nameFa}» تا جریمهٔ پیشتاز امتیاز به رقیب بخورد.`;
      } else {
        score -= 22;
        reasonFa = 'حل فوری در شرایط فعلی به صرفه نیست.';
      }
      break;
    }

    case 'USE_AGENT_AFFILIATED': {
      const ag = me.powerBase.find((c) => c.uid === action.cardUid);
      if (!ag) return { score: -100, reasonFa: 'نامعتبر' };
      const aDef = getCardDef(ag.cardId);
      const aff = aDef.agentAffiliated;
      if (aff?.kind === 'refresh_all') {
        const exhaustedCount = me.powerBase.filter(
          (c) => c.exhausted && getCardDef(c.cardId).keywords.includes(aff.keyword),
        ).length;
        score += 18 + exhaustedCount * 10;
        reasonFa = `بازیابی ${exhaustedCount} کارت ازکارافتادهٔ ${kwFa(aff.keyword)} توسط عامل «${aDef.nameFa}».`;
      } else if (aff?.kind === 'recover_discard') {
        score += 34;
        reasonFa = `بازگرداندن رایگان یک کارت ${kwFa(aff.keyword)} از دستهٔ دورریخته‌ها.`;
      } else if (aff?.kind === 'remove_control') {
        score += 28 + (arch === 'disruptor' ? 12 : 0) + (arch === 'opportunist' ? 6 : 0);
        reasonFa = `تضعیف رقیب با برداشتن کنترل یک کارت ${kwFa(aff.keyword)} او.`;
      }
      break;
    }

    case 'USE_PERSONALITY_ABILITY': {
      if (persDef.personalityAbility?.kind === 'take_control_with_pop') {
        score += action.targetPlayerId !== undefined ? 38 : 30;
        reasonFa = `استفاده از توانایی شخصیت «${persDef.nameFa}» برای تصاحب یک کارت با ۱ مهرهٔ محبوبیت.`;
      } else {
        score += 30 + (arch === 'opportunist' ? 6 : 0);
        reasonFa = `خنثی‌سازی توان کودتای رقیب با توانایی «${persDef.nameFa}».`;
      }
      break;
    }

    case 'COUP': {
      const pres = state.players[ctx.presidenteId];
      const atkCards = action.exhaustCardUids?.length ?? 0;
      const atkPop = action.popSpend ?? 0;
      const atkEst = atkCards + atkPop;
      const defCards = pres.powerBase.filter((c) => !c.exhausted && getCardDef(c.cardId).assistsCoup).length;
      const commsCap = state.activePowerShifts.some((ps) => getCardDef(ps.cardId).powerShiftId === 'communications_failures') ? 2 : 99;
      const defEst = Math.min(defCards, commsCap) + 1 + Math.min(pres.popTokens, 2);

      // Probability attacker strictly beats defender (1 - defenseHoldProbability)
      const pWin = 1 - defenseHoldProbability(atkEst, defEst);
      const popPenalty = atkPop * (arch === 'economic' ? 7 : arch === 'opportunist' ? 4.5 : 5.5);
      const cardPenalty = atkCards * 1.6;
      const expectedGain = pWin * 34 - (1 - pWin) * 26 - popPenalty - cardPenalty;

      score += 18 + expectedGain;
      if (action.coupRewardChoice === 'target_lose_vp') {
        score += pres.vp === leaderVp && leaderVp > me.vp + 3 ? 6 : -4;
      }
      if (persDef.id === 'per-mostaza' && !me.mostazaCoupBonusAwarded) score += 14;
      if (arch === 'coalition') score -= 12;
      if (arch === 'opportunist') score += 5;
      reasonFa = `موازنهٔ تخمینی کودتا: نیروی من ${atkEst} (${atkCards} کارت + ${atkPop} محبوبیت) در برابر دفاع تخمینی رئیس‌جمهور ≈ ${defEst} (احتمال پیروزی ≈ ${Math.round(pWin * 100)}%).`;
      break;
    }

    case 'THREATEN': {
      const target = ctx.rivals.find((r) => r.id === action.targetPlayerId);
      if (!target) return { score: -100, reasonFa: 'نامعتبر' };
      const kw = action.keyword!;
      const atkCards = action.exhaustCardUids?.length ?? 0;
      const atkPop = action.popSpend ?? 0;
      const atkEst = atkCards + atkPop;
      const lawActive = state.activePowerShifts.some((ps) => getCardDef(ps.cardId).powerShiftId === 'law_and_disorder');
      const commsCap = state.activePowerShifts.some((ps) => getCardDef(ps.cardId).powerShiftId === 'communications_failures') ? 2 : 99;
      const defCards = target.powerBaseCardIds.filter((cid, i) => {
        if (target.powerBaseExhausted[i]) return false;
        const d = getCardDef(cid);
        return d.keywords.includes(kw) || (lawActive && d.keywords.includes('Armed'));
      }).length;
      const defEst = Math.min(defCards, commsCap) + (target.popTokens > 0 ? Math.min(target.popTokens, 1) : 0);

      const pWin = 1 - defenseHoldProbability(atkEst, defEst);
      const popPenalty = atkPop * (arch === 'economic' ? 7 : arch === 'disruptor' ? 4.5 : 5.5);
      const cardPenalty = atkCards * 1.4;
      const expectedGain = pWin * 22 - (1 - pWin) * 18 - popPenalty - cardPenalty;

      score += 12 + expectedGain;
      if (target.vp === leaderVp && leaderVp > me.vp) score += 8;
      if (arch === 'disruptor') score += 10;
      if (arch === 'coalition') score -= 10;
      if (arch === 'economic') score -= 6;
      reasonFa = `تهدید ${state.players[target.id].name} روی ویژگی ${kwFa(kw)} (نیروی من ${atkEst} = ${atkCards} کارت + ${atkPop} محبوبیت در برابر دفاع تخمینی ≈ ${defEst}؛ شانس برد ≈ ${Math.round(pWin * 100)}%).`;
      break;
    }

    case 'CONSOLIDATE': {
      if (action.stashHiddenAgendaUid) {
        score += 36;
        reasonFa = 'انتقال دستورکار پنهان به ذخیره برای استفاده در امتیازشماری پایان بازی (بند 8.3).';
      } else if (action.discardGroupUid) {
        const hasMoreCards = me.hand.some((c) => {
          const t = getCardDef(c.cardId).type;
          return t === 'Group' || t === 'Agent';
        });
        if (me.unassignedTokens === 0 && me.poolTokens > 0 && hasMoreCards) {
          score += 22 + (arch === 'economic' ? 8 : 0);
          reasonFa = 'دور ریختن یک گروه اضافی برای دریافت ۱ مهرهٔ آزاد + ۱ مهرهٔ اضافی از بانک.';
        } else {
          score -= 20;
          reasonFa = 'فعلاً نیازی به قربانی کردن گروه نیست.';
        }
      } else {
        // Only free a token from a controlled card if we have a BETTER Group/Agent in hand to swap in,
        // preventing infinite CONSOLIDATE <-> TAKE_CONTROL(Agora) loops!
        const freedUid = action.freeCardUids?.[0];
        const freedCard = me.powerBase.find((c) => c.uid === freedUid);
        const freedDef = freedCard ? getCardDef(freedCard.cardId) : null;
        const freedVal = freedDef
          ? freedDef.keywords.length * 4 + (freedDef.type === 'Agent' ? 8 : 0) + (freedDef.keywords.some((k) => prefKws.has(k)) ? 8 : 0)
          : 0;
        const bestHandCard = me.hand
          .map((c) => getCardDef(c.cardId))
          .filter((d) => d.type === 'Group' || d.type === 'Agent')
          .map((d) => d.keywords.length * 4 + (d.type === 'Agent' ? 8 : 0) + (d.keywords.some((k) => prefKws.has(k)) ? 8 : 0))
          .sort((a, b) => b - a)[0] ?? -1;

        if (me.unassignedTokens === 0 && bestHandCard > freedVal) {
          score += 20;
          reasonFa = 'آزاد کردن مهره از کارت ضعیف‌تر برای به دست گرفتن کارت قوی‌تر در دست.';
        } else {
          score -= 24;
          reasonFa = 'کارت فعلی ارزش نگهداری دارد و آزاد کردن آن سودی ندارد.';
        }
      }
      break;
    }

    case 'PLAY_STASH_CRISIS': {
      const card = me.stash.find((c) => c.uid === action.cardUid);
      if (!card) return { score: -100, reasonFa: 'نامعتبر' };
      const cDef = getCardDef(card.cardId);
      const hurtsLeader = cDef.rulesFa.includes('پیشتاز امتیاز') && isTrailing;
      if (hurtsLeader && arch === 'disruptor') {
        score += 24;
        reasonFa = `رو کردن بحران «${cDef.nameFa}» از ذخیره برای آسیب به پیشتاز امتیاز.`;
      } else {
        score -= 22; // Keep Crises in Stash for end-game sets!
        reasonFa = 'نگه‌داشتن بحران در ذخیره برای مجموعه‌های پایان بازی معمولاً بهتر است.';
      }
      break;
    }

    case 'PASS': {
      const cardsLeft = me.hand.filter((c) => {
        const t = getCardDef(c.cardId).type;
        return t === 'Group' || t === 'Agent' || t === 'HiddenAgenda';
      }).length;
      score += 10;
      if (cardsLeft === 0 && me.unassignedTokens === 0) score += 16;
      if (cardsLeft > 0 && me.unassignedTokens > 0) score -= 18;
      reasonFa =
        cardsLeft === 0
          ? 'کارت مفیدی در دست نمانده؛ کنار کشیدن از رقبا در برابر تهدید محافظت می‌کند.'
          : 'محدودیت منابع برای کنش مؤثر؛ کنار کشیدن امن‌ترین گزینه است.';
      break;
    }
  }

  return { score, reasonFa };
}

export interface AIDecision {
  action: PlayerAction;
  reasonFa: string;
  alternatives: ActionAlternative[];
}

export function chooseAIAction(state: GameState, playerId: number): AIDecision {
  const legal = getLegalActions(state, playerId);
  if (legal.length === 0) {
    return {
      action: { type: 'PASS', playerId },
      reasonFa: 'اقدام مجاز دیگری وجود ندارد.',
      alternatives: [],
    };
  }

  let rng = state.rngState;
  const evaluated = legal.map((action) => {
    const r = nextRandom(rng);
    rng = r.nextState;
    const ev = evaluateAction(state, action, r.value);
    return { action, score: ev.score, reasonFa: ev.reasonFa };
  });

  evaluated.sort((a, b) => b.score - a.score);
  const top = evaluated[0];
  const alternatives: ActionAlternative[] = evaluated.slice(0, 4).map((e) => ({
    labelFa: describeActionBrief(state, e.action),
    actionType: e.action.type,
    score: Math.round(e.score),
    reasonFa: e.reasonFa,
  }));

  return {
    action: top.action,
    reasonFa: top.reasonFa,
    alternatives,
  };
}

/**
 * Execute one full Player-turn AI decision (handles optional 2nd action in same segment cleanly).
 */
export function runOneAITurnStep(state: GameState): GameState {
  const playerId = state.activePlayerId;
  const player = state.players[playerId];

  // If this player already took 1 action this segment, decide whether to take a 2nd action (بند 5.1)
  if (state.actionsTakenThisSegment === 1) {
    const costOptions = canPlayerAffordSecondAction(state, player);
    if (costOptions.length === 0) {
      return endCurrentSegment(state);
    }

    const decision = chooseAIAction(state, playerId);
    const chosenCost = costOptions[0]; // Prefer free Agent second action first (always listed first!)
    const isFreeAgent = typeof chosenCost === 'object';
    const minScoreThreshold = isFreeAgent ? 18 : 34;

    if (
      decision.action.type === 'PASS' ||
      (decision.alternatives[0]?.score ?? 0) < minScoreThreshold
    ) {
      return endCurrentSegment(state);
    }

    const secondAction: PlayerAction = {
      ...decision.action,
      isSecondAction: true,
      secondActionCost: chosenCost,
    };
    return applyPlayerAction(state, secondAction, {
      aiReasonFa: isFreeAgent
        ? `استفاده از کنش دوم رایگان عامل: ${decision.reasonFa}`
        : `پرداخت ۱ مهره برای کنش دوم ارزشمند: ${decision.reasonFa}`,
      alternatives: decision.alternatives,
    });
  }

  const decision = chooseAIAction(state, playerId);
  const next = applyPlayerAction(state, decision.action, {
    aiReasonFa: decision.reasonFa,
    alternatives: decision.alternatives,
  });

  // If the AI passed, moved to Final Phase, or ended game, done.
  // Otherwise leave actionsTakenThisSegment === 1? For clean step-by-step UX,
  // if they cannot afford a 2nd action OR don't want one, advance turn right away so
  // clicking "Step" always shows the next player taking a real action (no empty clicks!).
  if (next.phase === 'PLAYER_TURNS' && next.actionsTakenThisSegment === 1) {
    const updatedPlayer = next.players[playerId];
    const costOpts = canPlayerAffordSecondAction(next, updatedPlayer);
    const hasFreeAgent = costOpts.some((c) => typeof c === 'object');
    if (costOpts.length === 0 || (!hasFreeAgent && next.players[playerId].unassignedTokens < 2 && next.players[playerId].popTokens < 2)) {
      return endCurrentSegment(next);
    }
    // Check if there is actually a great 2nd action worth pausing on
    const peek = chooseAIAction(next, playerId);
    const threshold = hasFreeAgent ? 18 : 36;
    if (peek.action.type === 'PASS' || (peek.alternatives[0]?.score ?? 0) < threshold) {
      return endCurrentSegment(next);
    }
  }

  return next;
}

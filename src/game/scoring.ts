import { getCardDef } from './cards';
import {
  AgendaRequirement,
  CardDef,
  Keyword,
  PlayerFinalScore,
  PlayerState,
  SetBreakdown,
} from './types';

export interface ScoringRoundPlayerBreakdown {
  playerId: number;
  vpGained: number;
  perKeyword: Partial<Record<Keyword, number>>;
}

/**
 * Rule بند 8.2: Scoring Round VP calculation.
 * Players score 1 VP for each matching Keyword among their controlled Groups or Agents.
 * If voluntarily executed from hand, the triggering player may ignore 1 Keyword for all players.
 */
export function calculateScoringRound(
  players: PlayerState[],
  scoringKeywords: Keyword[],
  ignoredKeyword?: Keyword,
): ScoringRoundPlayerBreakdown[] {
  const activeKeywords = scoringKeywords.filter((kw) => kw !== ignoredKeyword);
  return players.map((p) => {
    const perKeyword: Partial<Record<Keyword, number>> = {};
    let vpGained = 0;
    for (const kw of activeKeywords) {
      let count = 0;
      for (const inst of p.powerBase) {
        const def = getCardDef(inst.cardId);
        if (def.keywords.includes(kw)) {
          count += 1;
        }
      }
      perKeyword[kw] = count;
      vpGained += count;
    }
    return { playerId: p.id, vpGained, perKeyword };
  });
}

/**
 * Rule بند 8.3: Escalating set VP: 1st = 5 VP, 2nd = 10 VP, 3rd+ = 15 VP each.
 */
export function setCountToVp(setCount: number): number {
  if (setCount <= 0) return 0;
  if (setCount === 1) return 5;
  if (setCount === 2) return 10;
  return 15 + (setCount - 3) * 15;
}

export function setIndexVp(indexZeroBased: number): number {
  if (indexZeroBased === 0) return 5;
  if (indexZeroBased === 1) return 10;
  return 15;
}

interface PoolItem {
  id: string; // card uid or 'personality-agent'
  cardId: string;
  isCrisis: boolean;
  isGroupOrAgent: boolean;
  keywords: Keyword[];
}

function buildEligiblePool(
  player: PlayerState,
  personalityCountsAsKw?: Keyword,
): PoolItem[] {
  const items: PoolItem[] = [];
  for (const inst of player.powerBase) {
    const def = getCardDef(inst.cardId);
    items.push({
      id: inst.uid,
      cardId: inst.cardId,
      isCrisis: false,
      isGroupOrAgent: def.type === 'Group' || def.type === 'Agent',
      keywords: def.keywords,
    });
  }
  for (const inst of player.stash) {
    const def = getCardDef(inst.cardId);
    if (def.type === 'Crisis') {
      items.push({
        id: inst.uid,
        cardId: inst.cardId,
        isCrisis: true,
        isGroupOrAgent: false,
        keywords: def.keywords,
      });
    }
  }
  if (personalityCountsAsKw) {
    items.push({
      id: `personality-agent-${player.personalityId}`,
      cardId: player.personalityId,
      isCrisis: false,
      isGroupOrAgent: true,
      keywords: [personalityCountsAsKw],
    });
  }
  return items;
}

function matchesReqItem(item: PoolItem, req: AgendaRequirement): boolean {
  if (req.cardScope === 'group_or_agent' && !item.isGroupOrAgent) return false;
  if (req.cardScope === 'crisis' && !item.isCrisis) return false;
  if (req.keywords && req.keywords.length > 0) {
    return item.keywords.some((kw) => req.keywords!.includes(kw));
  }
  return true;
}

/**
 * Find up to `distinctCount` items that cover distinct keywords using small backtracking.
 */
function pickDistinctKeywordSet(
  pool: PoolItem[],
  scope: AgendaRequirement['cardScope'],
  distinctCount: number,
  allowPopWild: boolean,
  remainingPop: number,
): { chosen: PoolItem[]; usedPop: boolean } | null {
  const scoped = pool.filter((item) => {
    if (scope === 'group_or_agent') return item.isGroupOrAgent;
    if (scope === 'crisis') return item.isCrisis;
    return true;
  });

  // Sort single-keyword items first to preserve multi-keyword flexibility
  const ordered = scoped.slice().sort((a, b) => a.keywords.length - b.keywords.length);

  function search(target: number): PoolItem[] | null {
    const usedIds = new Set<string>();
    const usedKws = new Set<Keyword>();
    const chosen: PoolItem[] = [];

    function dfs(idx: number): boolean {
      if (chosen.length === target) return true;
      if (ordered.length - idx < target - chosen.length) return false;

      for (let i = idx; i < ordered.length; i++) {
        const item = ordered[i];
        if (usedIds.has(item.id)) continue;
        for (const kw of item.keywords) {
          if (usedKws.has(kw)) continue;
          usedIds.add(item.id);
          usedKws.add(kw);
          chosen.push(item);
          if (dfs(i + 1)) return true;
          chosen.pop();
          usedKws.delete(kw);
          usedIds.delete(item.id);
        }
      }
      return false;
    }

    return dfs(0) ? chosen : null;
  }

  const exact = search(distinctCount);
  if (exact) return { chosen: exact, usedPop: false };

  if (allowPopWild && remainingPop >= 1 && distinctCount > 1) {
    const withWild = search(distinctCount - 1);
    if (withWild) return { chosen: withWild, usedPop: true };
  }
  return null;
}

function evaluateAgendaScheme(
  player: PlayerState,
  agendaDef: CardDef,
  personalityDef: CardDef,
  personalityCountsAsKw?: Keyword,
): { vp: number; sets: SetBreakdown[]; flatDetailsFa: string[] } {
  const reqs = agendaDef.agendaRequirements ?? [];
  const allowPopWild = !personalityDef.personalityNoPopInSets;

  // Flat bonus agendas (Hard Power, Collector, Crisis-monger)
  if (reqs.length === 1 && reqs[0].type === 'flat_bonus') {
    const r = reqs[0];
    let vp = 0;
    const flatDetailsFa: string[] = [];
    const baseCards = player.powerBase.map((c) => getCardDef(c.cardId));
    const stashCrises = player.stash
      .map((c) => getCardDef(c.cardId))
      .filter((d) => d.type === 'Crisis');

    if (r.bonusPerArmedInBase) {
      let armedCount = baseCards.filter((d) => d.keywords.includes('Armed')).length;
      if (personalityCountsAsKw === 'Armed') armedCount += 1;
      const pts = armedCount * r.bonusPerArmedInBase;
      vp += pts;
      flatDetailsFa.push(`${armedCount} گروه/عامل نظامی × ${r.bonusPerArmedInBase} = ${pts} امتیاز`);
    }
    if (r.bonusPerArmedCrisisInStash) {
      const armedCrises = stashCrises.filter((d) => d.keywords.includes('Armed')).length;
      const pts = armedCrises * r.bonusPerArmedCrisisInStash;
      vp += pts;
      flatDetailsFa.push(`${armedCrises} بحران نظامی در ذخیره × ${r.bonusPerArmedCrisisInStash} = ${pts} امتیاز`);
    }
    if (r.bonusPerGroupInBase) {
      const grpCount = baseCards.filter((d) => d.type === 'Group').length;
      const pts = grpCount * r.bonusPerGroupInBase;
      vp += pts;
      flatDetailsFa.push(`${grpCount} گروه در پایگاه قدرت × ${r.bonusPerGroupInBase} = ${pts} امتیاز`);
    }
    if (r.bonusPerAgentInBase) {
      let agtCount = baseCards.filter((d) => d.type === 'Agent').length;
      if (personalityCountsAsKw) agtCount += 1;
      const pts = agtCount * r.bonusPerAgentInBase;
      vp += pts;
      flatDetailsFa.push(`${agtCount} عامل در پایگاه قدرت × ${r.bonusPerAgentInBase} = ${pts} امتیاز`);
    }
    if (r.bonusPerCrisisInStash) {
      const crisisCount = stashCrises.length;
      const pts = crisisCount * r.bonusPerCrisisInStash;
      vp += pts;
      flatDetailsFa.push(`${crisisCount} بحران در ذخیره × ${r.bonusPerCrisisInStash} = ${pts} امتیاز`);
    }
    return { vp, sets: [], flatDetailsFa };
  }

  // Greedy-optimal non-overlapping set builder (بند 8.3)
  let pool = buildEligiblePool(player, personalityCountsAsKw);
  let remainingPop = player.popTokens;
  const sets: SetBreakdown[] = [];

  // Process exact/most constrained requirements first (e.g. Pop Tokens, then Crises, then Groups/Agents, then Mixed)
  const orderedReqs = reqs.slice().sort((a, b) => {
    const rank = (r: AgendaRequirement) => {
      if (r.cardScope === 'pop_token') return 0;
      if (r.type === 'distinct_keywords') return 2;
      if (r.cardScope === 'crisis') return 1;
      if (r.cardScope === 'group_or_agent') return 2;
      return 3;
    };
    return rank(a) - rank(b);
  });

  // First pass without spending pop wildcards (to maximize sets before committing limited pop)
  const tryBuildOne = (req: AgendaRequirement, useWild: boolean): SetBreakdown | null => {
    if (req.cardScope === 'pop_token') {
      const need = req.count ?? 3;
      if (remainingPop >= need) {
        remainingPop -= need;
        return {
          labelFa: `مهرهٔ محبوبیت ×${need}`,
          cardIds: [],
          usedPopWildcard: false,
          vp: 0,
        };
      }
      return null;
    }

    if (req.type === 'distinct_keywords') {
      const pick = pickDistinctKeywordSet(
        pool,
        req.cardScope,
        req.distinctCount ?? 4,
        useWild && allowPopWild,
        remainingPop,
      );
      if (!pick) return null;
      const pickedIds = new Set(pick.chosen.map((x) => x.id));
      pool = pool.filter((x) => !pickedIds.has(x.id));
      if (pick.usedPop) remainingPop -= 1;
      return {
        labelFa: `${req.cardScope === 'group_or_agent' ? 'گروه/عامل' : 'ترکیبی'} (۴ ویژگی متمایز)`,
        cardIds: pick.chosen.map((x) => x.cardId),
        usedPopWildcard: pick.usedPop,
        vp: 0,
      };
    }

    const need = req.count ?? 3;
    const candidates = pool
      .filter((item) => matchesReqItem(item, req))
      // Prefer cards with fewer keywords so flexible multi-keyword cards remain for other sets
      .sort((a, b) => a.keywords.length - b.keywords.length);

    if (candidates.length >= need) {
      const chosen = candidates.slice(0, need);
      const pickedIds = new Set(chosen.map((x) => x.id));
      pool = pool.filter((x) => !pickedIds.has(x.id));
      return {
        labelFa: formatReqLabel(req),
        cardIds: chosen.map((x) => x.cardId),
        usedPopWildcard: false,
        vp: 0,
      };
    }

    if (useWild && allowPopWild && remainingPop >= 1 && candidates.length === need - 1) {
      const chosen = candidates.slice(0, need - 1);
      const pickedIds = new Set(chosen.map((x) => x.id));
      pool = pool.filter((x) => !pickedIds.has(x.id));
      remainingPop -= 1;
      return {
        labelFa: formatReqLabel(req),
        cardIds: chosen.map((x) => x.cardId),
        usedPopWildcard: true,
        vp: 0,
      };
    }

    return null;
  };

  // For single-requirement agendas (like Mixed Business x 4), build as many sets as possible!
  // For multi-requirement agendas (like Santiago: Crim x3, Bus x3, Gov x4), build each requirement once
  // and if cards remain, check repeated sets of that same requirement (rule بند 8.3: "3rd and each succeeding set").
  let madeProgress = true;
  while (madeProgress) {
    madeProgress = false;
    for (const req of orderedReqs) {
      const built = tryBuildOne(req, false);
      if (built) {
        sets.push(built);
        madeProgress = true;
      }
    }
  }
  // Second pass allowing 1 Pop wildcard per set
  if (allowPopWild && remainingPop > 0) {
    madeProgress = true;
    while (madeProgress && remainingPop > 0) {
      madeProgress = false;
      for (const req of orderedReqs) {
        const built = tryBuildOne(req, true);
        if (built) {
          sets.push(built);
          madeProgress = true;
        }
      }
    }
  }

  let vp = 0;
  for (let i = 0; i < sets.length; i++) {
    const sVp = setIndexVp(i);
    sets[i].vp = sVp;
    vp += sVp;
  }

  return { vp, sets, flatDetailsFa: [] };
}

function formatReqLabel(req: AgendaRequirement): string {
  const kwFa: Record<Keyword, string> = {
    Armed: 'نظامی',
    Business: 'تجاری',
    Criminal: 'تبهکار',
    Government: 'دولتی',
    Media: 'رسانه',
    Social: 'اجتماعی',
  };
  const kwText = (req.keywords ?? []).map((k) => kwFa[k]).join('/');
  const scopeText =
    req.cardScope === 'crisis'
      ? 'بحران'
      : req.cardScope === 'group_or_agent'
        ? 'گروه/عامل'
        : 'ترکیبی';
  return `${scopeText} ${kwText} ×${req.count ?? 0}`;
}

export function evaluateBestAgendaForCard(
  player: PlayerState,
  agendaDef: CardDef,
): { vp: number; sets: SetBreakdown[]; flatDetailsFa: string[] } {
  const personalityDef = getCardDef(player.personalityId);
  const kwChoices: Array<Keyword | undefined> =
    personalityDef.personalityCountsAsAgent && personalityDef.personalityCountsAsAgent.length > 0
      ? personalityDef.personalityCountsAsAgent
      : [undefined];

  let best = { vp: -1, sets: [] as SetBreakdown[], flatDetailsFa: [] as string[] };
  for (const kw of kwChoices) {
    const res = evaluateAgendaScheme(player, agendaDef, personalityDef, kw);
    if (res.vp > best.vp) {
      best = res;
    }
  }
  return best;
}

/**
 * Compute full final scores for all non-eliminated players (and display eliminated players too).
 * Rule بند 8.0: Tie-breaker goes to El Presidente (regardless of VP total!).
 */
export function calculateFinalScores(
  players: PlayerState[],
  presidenteId: number,
): { finalScores: PlayerFinalScore[]; winnerId: number } {
  const finalScores: PlayerFinalScore[] = players.map((p) => {
    const personalityDef = getCardDef(p.personalityId);
    const persEval = evaluateBestAgendaForCard(p, personalityDef);

    // Check Hidden Agendas strictly in STASH (never in hand — بند 8.3)
    const stashAgendas = p.stash
      .map((c) => getCardDef(c.cardId))
      .filter((d) => d.type === 'HiddenAgenda');

    const hiddenCandidates = stashAgendas.map((ha) => {
      const ev = evaluateBestAgendaForCard(p, ha);
      return { cardId: ha.id, nameFa: ha.nameFa, vp: ev.vp, def: ha, eval: ev };
    });

    let chosenSource: 'personality' | 'hidden_agenda' = 'personality';
    let chosenDef = personalityDef;
    let chosenEval = persEval;

    for (const cand of hiddenCandidates) {
      if (cand.vp > chosenEval.vp) {
        chosenSource = 'hidden_agenda';
        chosenDef = cand.def;
        chosenEval = cand.eval;
      }
    }

    const totalVp = p.vp + chosenEval.vp;
    return {
      playerId: p.id,
      playerName: p.name,
      baseVp: p.vp,
      agendaSource: chosenSource,
      agendaCardId: chosenDef.id,
      agendaNameFa: chosenDef.nameFa,
      agendaNameEn: chosenDef.nameEn,
      agendaVp: chosenEval.vp,
      sets: chosenEval.sets,
      flatDetailsFa: chosenEval.flatDetailsFa,
      mostazaBonus: p.mostazaCoupBonusAwarded ? 5 : 0,
      totalVp,
      personalityAgendaVp: persEval.vp,
      hiddenAgendaCandidates: hiddenCandidates.map((c) => ({
        cardId: c.cardId,
        nameFa: c.nameFa,
        vp: c.vp,
      })),
      isPresidente: p.id === presidenteId,
      isWinner: false,
    };
  });

  // Determine winner among active (non-eliminated) players; fallback to all if somehow everyone eliminated
  const eligible = finalScores.filter((fs) => !players[fs.playerId].eliminated);
  const pool = eligible.length > 0 ? eligible : finalScores;
  const maxVp = Math.max(...pool.map((fs) => fs.totalVp));
  const tied = pool.filter((fs) => fs.totalVp === maxVp);

  let winnerId = tied[0].playerId;
  if (tied.length > 1) {
    // بند 8.0: "If there is a tie, the player who is El Presidente wins (no matter what their VP total is!)"
    winnerId = presidenteId;
  }

  for (const fs of finalScores) {
    if (fs.playerId === winnerId) {
      fs.isWinner = true;
    }
  }

  return { finalScores, winnerId };
}

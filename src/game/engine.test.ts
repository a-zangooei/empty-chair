import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AGENTS,
  ALL_CARDS,
  CRISES,
  GROUPS,
  HIDDEN_AGENDAS,
  PERSONALITIES,
  POWER_SHIFTS,
  SCORING_ROUNDS,
  TOTAL_PHYSICAL_CARDS,
} from './cards';
import {
  advancePhaseStep,
  applyPlayerAction,
  createGame,
  createSnapshot,
  getLegalActions,
  MAX_PLAYER_TOKENS,
  playerCrisisTokensCount,
  restoreFromSnapshot,
  validateAction,
} from './engine';
import { runOneAITurnStep } from './ai';
import { calculateFinalScores, calculateScoringRound, setCountToVp } from './scoring';

test('Card inventory matches rulebook بند 2.0 (108 total cards, zero duplicate IDs)', () => {
  assert.equal(TOTAL_PHYSICAL_CARDS, 108);
  assert.equal(GROUPS.length, 30);
  assert.equal(CRISES.length, 24);
  assert.equal(POWER_SHIFTS.length, 6);
  assert.equal(PERSONALITIES.length, 15);
  assert.equal(AGENTS.length, 15);
  assert.equal(SCORING_ROUNDS.length, 4);
  assert.equal(HIDDEN_AGENDAS.length, 8);
  assert.equal(ALL_CARDS.filter((c) => c.type === 'Presidente').length, 1);
  assert.equal(
    ALL_CARDS.filter((c) => c.type === 'Reminder').reduce((s, c) => s + c.quantity, 0),
    5,
  );

  const ids = new Set(ALL_CARDS.map((c) => c.id));
  assert.equal(ids.size, ALL_CARDS.length, 'Duplicate card ID detected');
});

test('Setup (بند 3.0) enforces exact token distribution, seating, and deck composition', () => {
  const s = createGame('test-seed-1', { powerShift: false });
  assert.equal(s.players.length, 4);
  assert.equal(s.gameTurn, 1);
  assert.equal(s.phase, 'PLAYER_TURNS');
  // El Presidente sits to the First Player's right => (first + 3) % 4
  assert.equal(s.presidenteId, (s.firstPlayerId + 3) % 4);

  for (const p of s.players) {
    assert.equal(p.powerBase.length, 5, 'Each player starts controlling 5 Groups');
    assert.equal(p.unassignedTokens, 5, 'Each player starts with 5 unassigned tokens');
    assert.equal(p.poolTokens, 4, 'Each player starts with 4 tokens in Pool');
    assert.equal(p.vp, 0);
    assert.equal(
      p.unassignedTokens + p.powerBase.length + playerCrisisTokensCount(s, p.id) + p.poolTokens,
      MAX_PLAYER_TOKENS,
    );
  }
  // 4 opening discarded Groups
  assert.equal(s.discardPile.length, 4);
  // Doom Pile had 12, minus 1 revealed in Turn 1 Card Draw = 11
  assert.equal(s.doomPile.length, 11);
  // Power Shift cards excluded when optional rule 9.3 is off
  const totalDeckCards =
    s.drawDeck.length +
    s.agoraCrises.length +
    s.agoraCards.length +
    s.players.reduce((sum, p) => sum + p.hand.length, 0) -
    1; // minus Doom pile revealed card
  assert.equal(totalDeckCards, 6 + 12 + 15 + 8 + 4); // 45 cards!

  // With Power Shifts enabled (بند 9.3), +6 cards
  const sPS = createGame('test-seed-1', { powerShift: true });
  const totalPS =
    sPS.drawDeck.length +
    sPS.agoraCrises.length +
    sPS.agoraCards.length +
    sPS.activePowerShifts.length +
    sPS.players.reduce((sum, p) => sum + p.hand.length, 0) -
    1;
  assert.equal(totalPS, 51);
});

test('Seeded determinism produces identical games', () => {
  const a = createGame(424242);
  const b = createGame(424242);
  assert.equal(a.firstPlayerId, b.firstPlayerId);
  assert.equal(a.presidenteId, b.presidenteId);
  assert.deepEqual(
    a.players.map((p) => p.personalityId),
    b.players.map((p) => p.personalityId),
  );
  assert.deepEqual(
    a.drawDeck.map((c) => c.cardId),
    b.drawDeck.map((c) => c.cardId),
  );
});

test('Rules Engine rejects illegal actions (بند 3.0، 5.14، 5.16, بند 5.17)', () => {
  const s = createGame('illegal-check');
  const active = s.activePlayerId;

  // Turn 1 Coup MUST be rejected
  assert.ok(
    validateAction(s, {
      type: 'COUP',
      playerId: active,
      targetPlayerId: s.presidenteId,
      exhaustCardUids: [s.players[active].powerBase[0].uid],
    }) !== null,
  );

  // Threatening El Presidente MUST be rejected
  if (active !== s.presidenteId) {
    assert.ok(
      validateAction(s, {
        type: 'THREATEN',
        playerId: active,
        targetPlayerId: s.presidenteId,
        keyword: 'Armed',
        exhaustCardUids: [s.players[active].powerBase[0].uid],
      }) !== null,
    );
  }

  // Threatening a Passed player by non-Presidente MUST be rejected
  const other = (active + 1) % 4;
  if (other !== s.presidenteId && active !== s.presidenteId) {
    const s2 = structuredClone(s);
    s2.players[other].passed = true;
    assert.ok(
      validateAction(s2, {
        type: 'THREATEN',
        playerId: active,
        targetPlayerId: other,
        keyword: 'Social',
        exhaustCardUids: [s2.players[active].powerBase[0].uid],
      }) !== null,
    );
  }

  // Consolidate "No suicides rule": cannot voluntarily give up last Group
  const s3 = structuredClone(s);
  s3.players[active].powerBase = [s3.players[active].powerBase[0]];
  assert.ok(
    validateAction(s3, {
      type: 'CONSOLIDATE',
      playerId: active,
      freeCardUids: [s3.players[active].powerBase[0].uid],
    }) !== null,
  );

  // Cannot Pass while holding a Scoring Round card (بند 2.1 / 5.0)
  const s4 = structuredClone(s);
  s4.players[active].hand.push({ uid: 'sr-test', cardId: 'sr-bus-crim-gov', exhausted: false });
  assert.ok(validateAction(s4, { type: 'PASS', playerId: active }) !== null);
});

test('Scoring Round (بند 8.2) & Game End Agenda Sets (بند 8.3) + El Presidente tie-break (بند 8.0)', () => {
  assert.equal(setCountToVp(0), 0);
  assert.equal(setCountToVp(1), 5);
  assert.equal(setCountToVp(2), 10);
  assert.equal(setCountToVp(3), 15);
  assert.equal(setCountToVp(4), 30);

  const s = createGame('scoring-check');
  // Test Scoring Round with ignored keyword
  const srRes = calculateScoringRound(
    s.players,
    ['Business', 'Criminal', 'Government'],
    'Criminal',
  );
  assert.equal(srRes.length, 4);
  for (const r of srRes) {
    assert.equal(r.perKeyword.Criminal, undefined, 'Ignored keyword must not score');
  }

  // Test Rulebook بند 8.3 example: Richie Ricardo (Business Crises x3, Criminal Groups/Agents x3) -> 2 sets = 15 VP
  const p = s.players[0];
  p.personalityId = 'per-richie';
  p.vp = 10;
  p.popTokens = 0;
  p.powerBase = [
    { uid: 'g1', cardId: 'grp-golden-cartel', exhausted: false },
    { uid: 'g2', cardId: 'grp-church-new-lighter', exhausted: false },
    { uid: 'a1', cardId: 'agt-guillermo', exhausted: false },
  ];
  p.stash = [
    { uid: 'c1', cardId: 'crs-tax-reform', exhausted: false },
    { uid: 'c2', cardId: 'crs-inflation', exhausted: false },
    { uid: 'c3', cardId: 'crs-unemployment', exhausted: false },
  ];
  // Put rival at exact same total VP (25) and make rival El Presidente => rival wins tie!
  s.players[1].vp = 25;
  s.players[1].powerBase = [];
  s.players[1].stash = [];
  s.players[1].popTokens = 0;
  s.players[2].vp = 0; s.players[2].powerBase = []; s.players[2].stash = [];
  s.players[3].vp = 0; s.players[3].powerBase = []; s.players[3].stash = [];

  const final = calculateFinalScores(s.players, 1);
  const richieScore = final.finalScores[0];
  assert.equal(richieScore.agendaVp, 15, '2 sets = 5 + 10 = 15 VP');
  assert.equal(richieScore.totalVp, 25);
  assert.equal(final.winnerId, 1, 'Tie-break must go to El Presidente!');

  // Test Hidden Agenda in HAND is ignored (بند 8.3), in STASH counts!
  p.hand = [{ uid: 'ha1', cardId: 'ha-crisis-monger', exhausted: false }];
  // Add non-Business Crises so Richie's own Business-Crisis sets stay at 15 VP while Crisis-monger hits 8*2 = 16 VP
  p.stash.push({ uid: 'c4', cardId: 'crs-crime', exhausted: false });
  p.stash.push({ uid: 'c5', cardId: 'crs-poverty', exhausted: false });
  p.stash.push({ uid: 'c6', cardId: 'crs-censorship', exhausted: false });
  p.stash.push({ uid: 'c7', cardId: 'crs-prison-riots', exhausted: false });
  p.stash.push({ uid: 'c8', cardId: 'crs-border-incident', exhausted: false }); // 8 crises * 2 = 16 > 15
  const withHand = calculateFinalScores(s.players, 0);
  assert.equal(withHand.finalScores[0].agendaSource, 'personality', 'Hidden Agenda in HAND must not be used');
  p.hand = [];
  p.stash.push({ uid: 'ha2', cardId: 'ha-crisis-monger', exhausted: false });
  const withStash = calculateFinalScores(s.players, 0);
  assert.equal(withStash.finalScores[0].agendaSource, 'hidden_agenda', 'Higher-VP Hidden Agenda in STASH must be chosen');
  assert.equal(withStash.finalScores[0].agendaVp, 16);
});

test('Snapshot save & restore preserves exact game state', () => {
  const s = createGame('snap-seed');
  const snap = createSnapshot(s, 'initial');
  const s2 = runOneAITurnStep(s);
  assert.ok(s2.step > s.step);
  const restored = restoreFromSnapshot(s2.logs, snap);
  assert.equal(restored.step, s.step);
  assert.equal(restored.activePlayerId, s.activePlayerId);
  assert.equal(restored.logs.length, s.logs.length);
});

test('Crisis resolution (بند 6.2): resolved ties break left, unresolved keeps Chronic in Agora', () => {
  const s = createGame('crisis-res-check');
  s.agoraCrises = [
    {
      card: { uid: 'cr-unemp', cardId: 'crs-unemployment', exhausted: false }, // Chronic, key=2
      tokens: [{ playerId: 0, placedAtStep: 1 }], // Only 1 token < 2 => unresolved!
    },
  ];
  s.players[0].unassignedTokens = 4;
  s.players[1].vp = 10; // Player 1 is Most VP so takes the -2 VP Unemployment penalty
  s.pendingCrisisOrder = ['cr-unemp'];
  s.phase = 'CRISIS_RESOLUTION';
  const next = advancePhaseStep(s);
  assert.equal(next.players[0].vp, 2, 'Most tokens on unresolved crisis scores keyNumber*count = 2');
  assert.equal(next.players[1].vp, 8, 'Most VP player suffers -2 VP Unemployment penalty');
  assert.equal(next.players[0].unassignedTokens, 5, 'Token must be recovered to unassigned stock');
  assert.ok(
    next.agoraCrises.some((c) => c.card.uid === 'cr-unemp'),
    'Unresolved Chronic Crisis must remain in Agora!',
  );

  // Immediate resolution test with ties break left
  const s2 = createGame('crisis-imm-check');
  s2.players[0].unassignedTokens = 3;
  s2.players[1].unassignedTokens = 3;
  s2.players[0].popTokens = 0;
  s2.players[1].popTokens = 0;
  s2.activePlayerId = 0;
  s2.agoraCrises = [
    {
      card: { uid: 'cr-fp', cardId: 'crs-foreign-pressure', exhausted: false }, // key=2, reward Pop +1
      tokens: [
        { playerId: 1, placedAtStep: 1 }, // earliest -> wins tie!
        { playerId: 0, placedAtStep: 2 }, // last -> keeps card in Stash!
      ],
    },
  ];
  const after = applyPlayerAction(s2, {
    type: 'IMMEDIATE_RESOLVE_CRISIS',
    playerId: 0,
    crisisUid: 'cr-fp',
    freeImmediateResolve: false,
  });
  assert.equal(after.players[1].vp, 2);
  assert.equal(after.players[0].vp, 2);
  assert.equal(after.players[1].popTokens, 1, 'Tie breaks LEFT: player 1 wins reward (+1 Pop)');
  assert.ok(
    after.players[0].stash.some((c) => c.uid === 'cr-fp'),
    'Last contributor (player 0) keeps resolved Crisis in Stash',
  );
});

test('Full 4-AI match completes cleanly across 5 seeds with 14-token invariant intact', () => {
  const configs = [
    { seed: 'virtualia-1', opt: {} },
    { seed: 'virtualia-2', opt: { powerShift: true } },
    { seed: 'virtualia-3', opt: { shallowDeck: true, powerShift: true, criminalCronies: true } },
    { seed: 'virtualia-4', opt: { doomGeneration: true, voteEarlyAndOften: true } },
    { seed: 98765, opt: { powerShift: true, criminalCronies: true } },
  ];

  for (const cfg of configs) {
    let s = createGame(cfg.seed, cfg.opt);
    let safety = 0;
    while (s.phase !== 'GAME_OVER' && safety < 600) {
      if (s.phase === 'PLAYER_TURNS') {
        s = runOneAITurnStep(s);
      } else {
        s = advancePhaseStep(s);
      }
      // Verify 14-token invariant for ALL 4 players on every single step!
      for (const p of s.players) {
        const total =
          p.unassignedTokens + p.powerBase.length + playerCrisisTokensCount(s, p.id) + p.poolTokens;
        assert.equal(
          total,
          MAX_PLAYER_TOKENS,
          `Token invariant violated for ${p.name} on seed ${cfg.seed} step ${s.step}: ${total}`,
        );
        assert.ok(p.unassignedTokens >= 0, 'Unassigned tokens negative');
        assert.ok(p.poolTokens >= 0, 'Pool tokens negative');
        assert.ok(p.popTokens >= 0, 'Pop tokens negative');
      }
      safety += 1;
    }

    assert.equal(s.phase, 'GAME_OVER', `Game did not terminate for seed ${cfg.seed} after ${safety} steps`);
    assert.ok(s.finalScores && s.finalScores.length === 4, 'Final scores missing');
    assert.ok(s.winnerId !== undefined && s.winnerId >= 0 && s.winnerId < 4, 'Winner ID invalid');
  }
});

test('Strict validateAction enforces card eligibility, Crisis keyNumber, Pop bounds, and Communications Failures (بند 5.12، 5.14، 9.3)', () => {
  const s = createGame('strict-validate');
  s.gameTurn = 2;
  s.activePlayerId = 0;
  s.presidenteId = 1;
  s.players[0].personalityId = 'per-emilia';
  s.players[0].popTokens = 2;
  s.players[0].unassignedTokens = 3;
  s.players[0].powerBase = [
    { uid: 'b1', cardId: 'grp-mercantile-bank', exhausted: false }, // Business, NOT assistsCoup
    { uid: 'a1', cardId: 'grp-3rd-infantry', exhausted: false },    // Armed/Gov, assistsCoup
    { uid: 'a2', cardId: 'grp-22nd-airborne', exhausted: false },   // Armed/Gov, assistsCoup
    { uid: 'a3', cardId: 'grp-national-guard', exhausted: false },  // Armed/Gov, assistsCoup
    { uid: 'ex', cardId: 'grp-grupo-mendez', exhausted: true },       // Business, EXHAUSTED
  ];
  s.players[1].popTokens = 2;
  s.players[1].powerBase = [
    { uid: 'd1', cardId: 'grp-national-militia', exhausted: false },
  ];
  s.players[2].popTokens = 2;
  s.players[2].powerBase = [
    { uid: 't1', cardId: 'grp-virbanco', exhausted: false }, // Business, Gov
  ];

  // COUP with non-assistsCoup card MUST fail
  assert.ok(
    validateAction(s, {
      type: 'COUP',
      playerId: 0,
      targetPlayerId: 1,
      exhaustCardUids: ['b1'],
    }) !== null,
  );

  // COUP with invalid popSpend (> popTokens) MUST fail
  assert.ok(
    validateAction(s, {
      type: 'COUP',
      playerId: 0,
      targetPlayerId: 1,
      exhaustCardUids: ['a1'],
      popSpend: 5,
    }) !== null,
  );

  // THREATEN with wrong keyword card MUST fail
  assert.ok(
    validateAction(s, {
      type: 'THREATEN',
      playerId: 0,
      targetPlayerId: 2,
      keyword: 'Business',
      exhaustCardUids: ['a1'], // Armed/Gov, NOT Business
    }) !== null,
  );

  // THREATEN with exhausted card MUST fail
  assert.ok(
    validateAction(s, {
      type: 'THREATEN',
      playerId: 0,
      targetPlayerId: 2,
      keyword: 'Business',
      exhaustCardUids: ['ex'],
    }) !== null,
  );

  // Communications Failures: >2 cards on COUP attack MUST fail
  const sComms = structuredClone(s);
  sComms.activePowerShifts = [{ uid: 'ps-cf', cardId: 'ps-comms-failures', exhausted: false }];
  assert.ok(
    validateAction(sComms, {
      type: 'COUP',
      playerId: 0,
      targetPlayerId: 1,
      exhaustCardUids: ['a1', 'a2', 'a3'],
    }) !== null,
  );
  // 2 cards is legal
  assert.equal(
    validateAction(sComms, {
      type: 'COUP',
      playerId: 0,
      targetPlayerId: 1,
      exhaustCardUids: ['a1', 'a2'],
      popSpend: 2,
    }),
    null,
  );
  // Combined defender (1) + Help Thy Neighbor assists (2) = 3 > 2 MUST fail under Communications Failures
  sComms.activePowerShifts.push({ uid: 'ps-htn', cardId: 'ps-help-thy-neighbor', exhausted: false });
  sComms.players[2].powerBase = [
    { uid: 'h2a', cardId: 'grp-vado-family', exhausted: false },
    { uid: 'h2b', cardId: 'grp-golden-cartel', exhausted: false },
  ];
  assert.ok(
    validateAction(sComms, {
      type: 'COUP',
      playerId: 0,
      targetPlayerId: 1,
      exhaustCardUids: ['a1', 'a2'],
      defenderExhaustUids: ['d1'],
      helpThyNeighborAssists: [{ playerId: 2, exhaustCardUids: ['h2a', 'h2b'] }],
    }) !== null,
  );

  // CONTRIBUTE_CRISIS: wrong count, wrong keyword, duplicate UIDs MUST fail
  const sCr = structuredClone(s);
  sCr.agoraCrises = [
    { card: { uid: 'cr-sec', cardId: 'crs-security-budget', exhausted: false }, tokens: [] }, // Armed/Gov, key=2
  ];
  assert.ok(
    validateAction(sCr, {
      type: 'CONTRIBUTE_CRISIS',
      playerId: 0,
      crisisUid: 'cr-sec',
      exhaustCardUids: ['a1'], // only 1 < keyNumber 2
    }) !== null,
  );
  assert.ok(
    validateAction(sCr, {
      type: 'CONTRIBUTE_CRISIS',
      playerId: 0,
      crisisUid: 'cr-sec',
      exhaustCardUids: ['a1', 'b1'], // b1 is Business, no Armed/Gov
    }) !== null,
  );
  assert.ok(
    validateAction(sCr, {
      type: 'CONTRIBUTE_CRISIS',
      playerId: 0,
      crisisUid: 'cr-sec',
      exhaustCardUids: ['a1', 'a1'], // duplicate
    }) !== null,
  );
  assert.equal(
    validateAction(sCr, {
      type: 'CONTRIBUTE_CRISIS',
      playerId: 0,
      crisisUid: 'cr-sec',
      exhaustCardUids: ['a1', 'a2'],
    }),
    null,
  );
});

test('Help Thy Neighbor (بند 9.3) allows any non-coalition player to assist with multiple cards', () => {
  const s = createGame('htn-check');
  s.gameTurn = 2;
  s.activePlayerId = 0; // opportunist
  s.presidenteId = 1;   // coalition
  s.activePowerShifts = [{ uid: 'ps-htn', cardId: 'ps-help-thy-neighbor', exhausted: false }];
  s.players[0].popTokens = 0;
  s.players[0].powerBase = [
    { uid: 'atk1', cardId: 'grp-3rd-infantry', exhausted: false },
  ];
  s.players[1].popTokens = 0;
  s.players[1].powerBase = [
    { uid: 'def1', cardId: 'grp-national-militia', exhausted: false },
  ];
  // Player 2 (economic) & Player 3 (disruptor) — NEITHER is coalition!
  s.players[2].archetype = 'economic';
  s.players[2].popTokens = 0;
  s.players[2].powerBase = [
    { uid: 'h2a', cardId: 'grp-vado-family', exhausted: false },      // assistsCoup
    { uid: 'h2b', cardId: 'grp-golden-cartel', exhausted: false },    // assistsCoup
  ];
  s.players[3].archetype = 'disruptor';
  s.players[3].popTokens = 0;
  s.players[3].powerBase = [
    { uid: 'h3a', cardId: 'grp-sinaloa-cartel', exhausted: false },   // assistsCoup
    { uid: 'h3b', cardId: 'grp-plf', exhausted: false },              // assistsCoup
  ];

  // Explicit multi-card assist from both non-coalition players -> forces defense win (defForce >= 1+1+1+2+2 = 7 vs atkForce 1!)
  const after = applyPlayerAction(s, {
    type: 'COUP',
    playerId: 0,
    targetPlayerId: 1,
    exhaustCardUids: ['atk1'],
    popSpend: 0,
    defenderExhaustUids: ['def1'],
    defenderPopSpend: 0,
    helpThyNeighborAssists: [
      { playerId: 2, exhaustCardUids: ['h2a', 'h2b'] },
      { playerId: 3, exhaustCardUids: ['h3a', 'h3b'] },
    ],
  });
  const lastLog = after.logs[after.logs.length - 1];
  assert.ok(lastLog.diceRoll);
  assert.equal(lastLog.diceRoll.assists?.length, 2, 'Both non-coalition helpers must assist');
  assert.equal(lastLog.diceRoll.defenderForce, 6, '1 (def card) + 1 (Pres) + 2 (P2) + 2 (P3) = 6');
  assert.ok(after.players[2].powerBase.every((c) => c.exhausted), 'Both P2 cards exhausted');
  assert.ok(after.players[3].powerBase.every((c) => c.exhausted), 'Both P3 cards exhausted');
  if (lastLog.diceRoll.defenderTotal >= lastLog.diceRoll.attackerTotal) {
    assert.equal(after.players[2].popTokens, 1, 'P2 earns +1 Pop on defender win');
    assert.equal(after.players[3].popTokens, 1, 'P3 earns +1 Pop on defender win');
  }

  // Also test automatic AI assist selection with no explicit list: non-coalition helpers participate!
  const autoAfter = applyPlayerAction(s, {
    type: 'COUP',
    playerId: 0,
    targetPlayerId: 1,
    exhaustCardUids: ['atk1'],
    popSpend: 0,
  });
  const autoLog = autoAfter.logs[autoAfter.logs.length - 1];
  assert.ok((autoLog.diceRoll?.assists?.length ?? 0) >= 2, 'Automatic Help Thy Neighbor must let non-coalition archetypes assist');
});

test('getLegalActions exposes full Pop spend range (0..popTokens) and CONSOLIDATE freeing when unassignedTokens > 0', () => {
  const s = createGame('legal-range-check');
  s.gameTurn = 2;
  s.activePlayerId = 0;
  s.presidenteId = 1;
  s.players[0].personalityId = 'per-emilia';
  s.players[0].popTokens = 3;
  s.players[0].unassignedTokens = 3; // > 0!
  s.players[0].powerBase = [
    { uid: 'c1', cardId: 'grp-3rd-infantry', exhausted: false },
    { uid: 'c2', cardId: 'grp-mercantile-bank', exhausted: false },
  ];
  s.players[2].powerBase = [
    { uid: 't1', cardId: 'grp-grupo-mendez', exhausted: false },
  ];

  const legal = getLegalActions(s, 0);
  const coupPops = new Set(legal.filter((a) => a.type === 'COUP').map((a) => a.popSpend));
  assert.deepEqual([...coupPops].sort(), [0, 1, 2, 3], 'COUP must offer every popSpend from 0 to popTokens');

  const threatenPops = new Set(
    legal
      .filter((a) => a.type === 'THREATEN' && a.targetPlayerId === 2 && a.keyword === 'Business')
      .map((a) => a.popSpend),
  );
  assert.deepEqual([...threatenPops].sort(), [0, 1, 2, 3], 'THREATEN must offer every popSpend from 0 to popTokens');

  const freeActions = legal.filter((a) => a.type === 'CONSOLIDATE' && (a.freeCardUids?.length ?? 0) > 0);
  assert.equal(freeActions.length, 2, 'CONSOLIDATE freeing must be offered for every non-last Group even when unassignedTokens > 0');
});


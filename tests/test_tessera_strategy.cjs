'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const S = require('../assets/journal-strategy.js');

const copy = value => JSON.parse(JSON.stringify(value));
const dog = (id, faces, filled, scored = false) => ({ id, faces, filled, scored, pose: 0 });
const openCards = () => [dog('open', [1, 2, 3, 4], [true, false, false, false])];
const fullCards = () => [dog('full', [1, 2], [true, true]),
  dog('other', [3, 4, 5, 6], [false, false, false, false])];

// Matched saved-plan fixtures; these exercise commentary evidence rather than
// recomputing the probability engine. Safe and BUST share the same plan.
function decision({ id = 'r1', mode = 'normal', params = {}, kind = 'fill', risk = .25,
  cards = openCards(), yardDice = [2], stock = 0, budget = 0, remove = null } = {}) {
  const before = { cards: copy(cards), yardDice: [...yardDice],
    yard: yardDice.reduce((sum, face) => sum + face, 0), dice: 3, bones: stock, actionBones: budget };
  const after = copy(before), placements = [], removals = [];
  after.bones = stock - budget;
  after.actionBones = 0;
  if (kind === 'fill') {
    if (remove) {
      after.cards.find(c => c.id === remove.dogId).filled[remove.slot] = false;
      removals.push(copy(remove));
    }
    const card = after.cards.find(c => !c.scored && c.filled.includes(false));
    if (card) {
      const slot = card.filled.indexOf(false);
      card.filled[slot] = true;
      placements.push({ dogId: card.id, slot });
    }
  } else if (kind === 'bust') {
    after.cards.forEach(c => { if (!c.scored) c.filled.fill(false); });
    after.yardDice = [];
    after.yard = 0;
  } else if (kind === 'reward') {
    after.bones++;
    after.yardDice.push(1);
    after.yard++;
  }
  const need = [0, 0, 0, 0, 0, 0];
  before.cards.forEach(c => { if (!c.scored) c.faces.forEach((face, index) => {
    if (!c.filled[index]) need[face - 1]++;
  }); });
  const probability = kind === 'bust' ? risk : 1 - risk;
  const record = { id, sequence: 1, createdAt: 1000, source: mode, kind,
    bucket: kind === 'bust' ? null : 1, actualFilled: kind === 'fill' ? 1 : 0,
    probability, planProbability: probability, probabilityScope: 'planned-outcome',
    bonesSpent: budget, placements, removals, beforeBoard: before, afterBoard: after,
    calculationSnapshot: { mode, params: copy(params), dice: 3, yard: before.yard,
      yardDice: [...yardDice], need, bones: budget, boneStock: stock,
      distribution: { fills: [0, 1 - risk, 0, 0, 0, 0], bust: risk, unknown: 0,
        resource: null, invalid: false },
      costPlan: { poolBefore: stock, budget, declaredSpend: budget, spent: budget,
        remaining: stock - budget, costPolicy: 'declared-action', probabilityMatched: true } } };
  if (kind === 'reward') Object.assign(record, { rewardBones: 1, buriedFace: 1 });
  return record;
}

const item = (records, id) => S.inspect(records).details.find(row => row.id === id);
function required(records, id) {
  const result = item(records, id);
  assert.ok(result, 'expected ' + id);
  return result;
}
const assessment = row => ({ title: row.title, basis: row.basis, facts: row.facts });
const visibleIds = report => [...report.selected, ...report.more].map(row => row.id);
const EXTRA = { walk: { walkExtra: 1 }, run: { rounds: 1 },
  chase: { rounds: 2 }, rollover: { rolloverExtra: 1 } };
function singles(mode = 'walk', count = 3, kind = 'fill') {
  return Array.from({ length: count }, (_, index) => decision({ id: mode + '-' + index,
    mode, params: EXTRA[mode], kind }));
}
const repeat = records => item(records, 'choice-repeat-single-extra');
function fromFull(options = {}) {
  return decision({ mode: 'dogpile', params: { source: 'dog', src: 2 },
    cards: fullCards(), remove: { dogId: 'full', slot: 1 }, ...options });
}
const trophy = records => item(records, 'choice-dogpile-from-full-dog');

test('explicit no-extra plans share one contract choice across safe and BUST outcomes', () => {
  for (const [mode, params] of [['walk', { walkExtra: 0 }], ['run', { rounds: 0 }],
    ['chase', { rounds: 1 }], ['rollover', { rolloverExtra: 0 }]]) {
    const safe = decision({ mode, params }), bust = decision({ mode, params, kind: 'bust' });
    const a = required([safe], 'choice-stop'), b = required([bust], 'choice-stop');
    assert.equal(a.title, '合同签了，加班没签');
    assert.deepEqual(assessment(a), assessment(b), mode);
    assert.equal(S.summarize([safe]).focusId, 'choice-stop', mode);
    assert.equal(item([safe], 'choice-stop-with-progress'), undefined);
  }
});

test('empty, unknown or inconsistent Roll Over yards cannot pretend to have a base batch', () => {
  const cases = [
    { dice: [], yard: 0 }, { dice: null, yard: 2 }, { dice: undefined, yard: 2 },
    { dice: [7], yard: 7 }, { dice: [2], yard: 3 }
  ];
  for (const source of cases) {
    const r = decision({ mode: 'rollover', params: { rolloverExtra: 0 } });
    r.beforeBoard.yard = r.calculationSnapshot.yard = source.yard;
    if (source.dice === undefined) delete r.beforeBoard.yardDice;
    else r.beforeBoard.yardDice = source.dice;
    assert.equal(item([r], 'choice-stop'), undefined, JSON.stringify(source));
  }
  const bolt = decision({ mode: 'bolt', params: { paws: 2, boltSet: 5, boltRolls: 3 } });
  assert.equal(item([bolt], 'choice-stop'), undefined);
  assert.ok(item([bolt], 'choice-bolt-stop'), 'the real Bolt stop fact is retained');
  assert.equal(S.summarize([bolt]).title, '', 'Bolt does not inherit the contract headline');
});

test('loaded and empty no-extra records merge without two versions of the same contract', () => {
  const loaded = decision({ id: 'loaded', mode: 'walk', params: { walkExtra: 0 },
    cards: [dog('near', [1, 2, 3], [true, true, false])] });
  const empty = decision({ id: 'empty', mode: 'run', params: { rounds: 0 },
    cards: [dog('bare', [1, 2, 3], [false, false, false])] });
  const records = [loaded, empty], report = S.inspect(records);
  const stop = required(records, 'choice-stop');
  assert.equal(stop.count, 2);
  assert.deepEqual(stop.recordIds, ['loaded', 'empty']);
  assert.equal(report.details.filter(row => row.id === 'choice-stop').length, 1);
  assert.equal(item(records, 'choice-stop-with-progress'), undefined);
  const shown = S.summarizeDetails(records, { excludeId: 'choice-stop' });
  assert.ok(!visibleIds(shown).includes('choice-stop'));
  assert.ok(!visibleIds(shown).includes('walk-stop-plans'));
});

test('reopening a completed unscored dog has the same evidence before either outcome', () => {
  const safe = fromFull(), bust = fromFull({ kind: 'bust' });
  assert.equal(S.riskOf(safe), .25);
  assert.equal(S.riskOf(bust), .25);
  const a = required([safe], 'choice-dogpile-from-full-dog');
  const b = required([bust], 'choice-dogpile-from-full-dog');
  assert.equal(a.title, '拿奖杯换入场券');
  assert.deepEqual(assessment(a), assessment(b));
  assert.equal(S.summarize([safe]).focusId, a.id, 'specific reopening wins over the generic full-card risk');
  assert.equal(bust.removals.length, 0, 'the BUST comparison has no favorable removal reference');
});

test('a matching die on a partial dog vetoes the trophy claim even if safe removals pick the full dog', () => {
  const cards = fullCards();
  cards.push(dog('partial', [2, 3, 4], [true, false, false]));
  const safe = fromFull({ cards }), bust = fromFull({ cards, kind: 'bust' });
  assert.deepEqual(safe.removals, [{ dogId: 'full', slot: 1 }]);
  assert.ok(item([safe], 'choice-dogpile-dog'), 'ordinary source evidence still exists');
  assert.equal(trophy([safe]), undefined);
  assert.equal(trophy([bust]), undefined);
});

test('all compatible unscored source cards may be full; scored cards are never source candidates', () => {
  const cards = fullCards();
  cards.push(dog('also-full', [2, 5], [true, true]));
  assert.ok(trophy([fromFull({ cards })]));
  const scoredOnly = fullCards();
  scoredOnly[0].scored = true;
  assert.equal(trophy([fromFull({ cards: scoredOnly, kind: 'bust' })]), undefined);
  const scoredAlongside = fullCards();
  scoredAlongside.push(dog('banked', [2, 6], [true, true], true));
  assert.ok(trophy([fromFull({ cards: scoredAlongside })]));
});

test('zero risk, wrong source, absent face or an ordinary partial card cannot acquire a trophy metaphor', () => {
  const partial = [dog('full', [1, 2, 3], [true, true, false]),
    dog('other', [4, 5, 6], [false, false, false])];
  for (const r of [
    fromFull({ risk: 0 }), fromFull({ params: { source: 'yard', src: 2 } }),
    fromFull({ params: { source: 'dog', src: 6 } }),
    fromFull({ params: { source: 'dog', src: '2' } }), fromFull({ cards: partial })
  ]) assert.equal(trophy([r]), undefined);
});

test('specific full-dog commentary suppresses only general statements wholly covered by it', () => {
  const good = fromFull({ id: 'full-source' });
  const partialCards = [dog('full', [1, 2, 3], [true, true, false]),
    dog('other', [4, 5, 6], [false, false, false])];
  const ordinary = fromFull({ id: 'partial-source', cards: partialCards });
  const single = S.summarizeDetails([good], { excludeId: 'choice-dogpile-from-full-dog' });
  assert.ok(!visibleIds(single).includes('choice-dogpile-dog'));
  assert.ok(!visibleIds(single).includes('choice-full-dog-roll'));
  const mixed = S.summarizeDetails([good, ordinary], { excludeId: 'choice-dogpile-from-full-dog' });
  assert.ok(visibleIds(mixed).includes('choice-dogpile-dog'), 'the partial-source record must remain explained');
  assert.deepEqual(required([good, ordinary], 'choice-dogpile-from-full-dog').recordIds, ['full-source']);
  assert.equal(new Set(visibleIds(mixed)).size, visibleIds(mixed).length);
});

test('repeated exceptions require at least three records of the same action, not three different actions', () => {
  assert.equal(repeat(singles('walk', 2)), undefined);
  assert.equal(repeat([singles('walk', 1)[0], singles('run', 1)[0], singles('chase', 1)[0]]), undefined);
  assert.ok(repeat(singles('walk', 3)));
});

test('each eligible action reports the repeated one-extra plan independently of current outcomes', () => {
  for (const mode of Object.keys(EXTRA)) {
    const safe = singles(mode), bust = singles(mode, 3, 'bust');
    const a = required(safe, 'choice-repeat-single-extra');
    const b = required(bust, 'choice-repeat-single-extra');
    assert.equal(a.title, '每次只破例一次');
    assert.equal(a.count, 3);
    assert.deepEqual(a.recordIds, safe.map(r => r.id));
    assert.deepEqual(assessment(a), assessment(b), mode);
    assert.equal(S.summarize(safe).focusId, a.id, mode);
  }
});

test('a contradictory or incomplete record vetoes its whole action group instead of being filtered away', () => {
  const mutations = [
    r => { r.calculationSnapshot.params.rounds = 0; },
    r => { r.calculationSnapshot.params.rounds = 2; },
    r => { r.calculationSnapshot.params = {}; },
    r => { delete r.calculationSnapshot.params; },
    r => { delete r.beforeBoard; },
    r => { r.beforeBoard.cards[0].filled[0] = 'true'; },
    r => { r.calculationSnapshot.need[0] = 99; },
    r => { r.planProbability = null; },
    r => { r.calculationSnapshot.distribution.unknown = .1; r.calculationSnapshot.distribution.fills[1] -= .1; },
    r => { r.kind = 'resource'; }
  ];
  mutations.forEach((mutate, index) => {
    const records = singles('run'), bad = decision({ id: 'bad-' + index, mode: 'run', params: { rounds: 1 } });
    mutate(bad);
    assert.equal(repeat([...records, bad]), undefined, 'counterexample ' + index);
  });
});

test('duplicate or unidentified records cannot manufacture a repeated-choice history', () => {
  const records = singles('walk');
  assert.equal(repeat([records[0], records[1], copy(records[0])]), undefined);
  assert.equal(repeat([...records, copy(records[0])]), undefined, 'a duplicated group is conservatively ineligible');
  const conflict = copy(records[0]);
  conflict.calculationSnapshot.params.walkExtra = 0;
  assert.equal(repeat([...records, conflict]), undefined, 'deduplication cannot discard an inconvenient version');
  for (const id of [undefined, '', '   ', 7]) {
    const bad = copy(records);
    if (id === undefined) delete bad[2].id;
    else bad[2].id = id;
    assert.equal(repeat(bad), undefined);
  }
});

test('separately qualified action groups combine without borrowing counts from each other', () => {
  const walk = singles('walk'), run = singles('run');
  const both = required([...walk, ...run], 'choice-repeat-single-extra');
  assert.equal(both.count, 6);
  assert.deepEqual(new Set(both.recordIds), new Set([...walk, ...run].map(r => r.id)));
  assert.equal(new Set(both.recordIds).size, 6);
  const shortRun = run.slice(0, 2);
  assert.deepEqual(required([...walk, ...shortRun], 'choice-repeat-single-extra').recordIds, walk.map(r => r.id));
  const contradictoryRun = [...shortRun, decision({ id: 'run-stop', mode: 'run', params: { rounds: 0 } })];
  assert.deepEqual(required([...walk, ...contradictoryRun], 'choice-repeat-single-extra').recordIds, walk.map(r => r.id));
});

test('an ID reused across actions cannot count as independent repeated choices', () => {
  const walk = singles('walk'), run = singles('run');
  run.forEach((record, index) => { record.id = walk[index].id; });
  assert.equal(repeat([...walk, ...run]), undefined);
  const reused = decision({ id: walk[0].id, mode: 'normal' });
  assert.equal(repeat([...walk, reused]), undefined, 'a duplicate outside the chosen action also breaks identity');
});

test('repeat commentary hides duplicate continuation details only when their complete evidence is covered', () => {
  const walk = singles('walk');
  const only = S.summarizeDetails(walk, { excludeId: 'choice-repeat-single-extra' });
  for (const id of ['choice-continue', 'extension-plans']) assert.ok(!visibleIds(only).includes(id), id);
  const extra = singles('run', 1)[0], mixed = [...walk, extra];
  const report = S.summarizeDetails(mixed, { excludeId: 'choice-repeat-single-extra' });
  assert.ok(visibleIds(report).includes('choice-continue'), 'the unqualified Run still has useful independent evidence');
  assert.deepEqual(required(mixed, 'choice-repeat-single-extra').recordIds, walk.map(r => r.id));
  assert.ok(required(mixed, 'choice-continue').recordIds.includes(extra.id));
  assert.equal(new Set(visibleIds(report)).size, visibleIds(report).length);
});

test('removing a supporting record withdraws the repetition claim without persistent counters or mutations', () => {
  const records = singles('chase'), original = JSON.stringify(records);
  assert.ok(repeat(records));
  assert.ok(repeat(copy(records)));
  assert.equal(repeat(records.slice(0, 2)), undefined);
  assert.equal(JSON.stringify(records), original);
});

test('ordinary high-priority choices stay in details without taking the main headline', () => {
  const examples = [
    [decision({ stock: 5, budget: 2 }), 'choice-bones-reserve'],
    [decision({ mode: 'walk', params: { walkExtra: 1 } }), 'choice-continue'],
    [decision({ mode: 'dig', params: { paws: 2, digSteps: [{ index: 0, delta: -1 }] } }), 'choice-dig-room'],
    [decision({ mode: 'guard', params: { threshold: 6 } }), 'choice-guard-all']
  ];
  for (const [r, id] of examples) {
    assert.ok(item([r], id));
    assert.ok(visibleIds(S.summarizeDetails([r])).includes(id), id);
    assert.equal(S.summarize([r]).title, '', id);
    assert.equal(S.summarize([r]).focusId, null, id);
  }
  const weakDig = examples[2][0];
  const targeted = decision({ id: 'target', mode: 'fetch', params: { fetch: 2 } });
  assert.equal(S.summarize([weakDig, targeted]).focusId, 'choice-fetch-target', 'priority cannot promote a non-headline fact');
});

test('full-card and exposed-progress headlines use the before board, not lucky completion afterwards', () => {
  const full = decision({ cards: fullCards() });
  assert.equal(S.summarize([full]).focusId, 'choice-full-dog-roll');
  const completedNow = decision({ cards: [dog('near', [1, 2, 3], [true, true, false])] });
  assert.ok(completedNow.afterBoard.cards[0].filled.every(Boolean));
  assert.equal(item([completedNow], 'choice-full-dog-roll'), undefined);
  const loaded = decision({ risk: .6, cards: [
    dog('a', [1, 2, 3], [true, true, false]), dog('b', [4, 5, 6], [true, true, false])
  ] });
  assert.ok(item([loaded], 'choice-near-full-roll'));
  assert.equal(S.summarize([loaded]).focusId, 'choice-risk-loaded');
});

test('Play Dead livelihood is an intended resource path, not a claim of net profit or actual reward', () => {
  const options = { mode: 'playdead', params: { playdead: 'bury' }, stock: 8, budget: 5 };
  const safe = decision({ ...options, kind: 'reward' }), bust = decision({ ...options, kind: 'bust' });
  assert.ok(safe.afterBoard.bones < safe.beforeBoard.bones, 'the safe outcome deliberately loses net stock');
  const a = required([safe], 'choice-playdead-bury'), b = required([bust], 'choice-playdead-bury');
  assert.deepEqual(assessment(a), assessment(b));
  assert.equal(S.summarize([safe]).focusId, a.id);
  assert.equal(S.summarize([bust]).focusId, b.id);
  const place = decision({ mode: 'playdead', params: { playdead: 'place' } });
  assert.ok(item([place], 'choice-playdead-place'));
  assert.equal(item([place], 'choice-playdead-bury'), undefined);
  assert.equal(S.summarize([place]).title, '');
});

test('a Fetch order need not be delivered, but must name an available pre-action vacancy', () => {
  const safe = decision({ mode: 'fetch', params: { fetch: 2 } });
  safe.afterBoard.cards[0].filled[1] = false;
  safe.afterBoard.cards[0].filled[2] = true;
  safe.placements = [{ dogId: 'open', slot: 2 }];
  const bust = decision({ mode: 'fetch', params: { fetch: 2 }, kind: 'bust' });
  assert.deepEqual(assessment(required([safe], 'choice-fetch-target')),
    assessment(required([bust], 'choice-fetch-target')));
  assert.equal(S.summarize([safe]).focusId, 'choice-fetch-target');
  const unavailable = decision({ mode: 'fetch', params: { fetch: 6 } });
  assert.equal(item([unavailable], 'choice-fetch-target'), undefined);
});

test('verified pre-roll overflow remains a prominent factual explanation', () => {
  const dig = decision({ mode: 'dig', params: { paws: 2, digSteps: [{ index: 0, delta: 1 }] },
    yardDice: [5, 2], risk: 1, kind: 'bust' });
  dig.attemptedYardDice = [6, 2];
  const retrieve = decision({ mode: 'retrieve', params: { top: 6 }, risk: 1, kind: 'bust' });
  for (const [r, id] of [[dig, 'choice-dig-overflow'], [retrieve, 'choice-retrieve-overflow']]) {
    r.calculationSnapshot.costPlan.costPolicy = 'pre-roll-bust';
    assert.equal(S.summarize([r]).focusId, id);
    assert.equal(required([r], id).facts.preRoll, true);
  }
});

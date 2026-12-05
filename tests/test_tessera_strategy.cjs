'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const S = require('../assets/journal-strategy.js');
const Captions = require('../assets/caption-engine.js');

const copy = value => JSON.parse(JSON.stringify(value));
const dog = (id, faces, filled, scored = false) => ({ id, faces, filled, scored, pose: 0 });
const openCards = () => [dog('open', [1, 2, 3, 4], [true, false, false, false])];
const fullCards = () => [dog('full', [1, 2], [true, true]),
  dog('other', [3, 4, 5, 6], [false, false, false, false])];

// Matched saved-plan fixtures; these exercise commentary evidence rather than
// recomputing the probability engine. Safe and BUST share the same plan.
function decision({ id = 'r1', sequence = 1, evidenceEpoch = 0, mode = 'normal', params = {}, kind = 'fill', risk = .25,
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
  const record = { id, sequence, evidenceEpoch, createdAt: 1000 + sequence, source: mode, kind,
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
function following(previous, options = {}) {
  const board = previous.afterBoard;
  return decision({ sequence: previous.sequence + 1, evidenceEpoch: previous.evidenceEpoch,
    cards: board.cards, yardDice: board.yardDice, stock: board.bones, ...options });
}
function singles(mode = 'walk', count = 3, lastKind = 'fill', previous = null) {
  const records = [];
  // Leave enough real vacancies for several adjacent runs. Each saved result
  // becomes the next pre-action board; a final BUST does not seed a new Yard.
  const cards = Array.from({ length: 3 }, (_, index) =>
    dog('chain-' + index, [1, 2, 3, 4], [false, false, false, false]));
  for (let index = 0; index < count; index++) {
    const options = { id: mode + '-' + index, mode, params: EXTRA[mode],
      kind: index === count - 1 ? lastKind : 'fill' };
    const record = previous ? following(previous, options) : decision({ ...options, cards });
    records.push(record);
    previous = record;
  }
  return records;
}
const repeat = records => item(records, 'choice-repeat-single-extra');
function fromFull(options = {}) {
  return decision({ mode: 'dogpile', params: { source: 'dog', src: 2 },
    cards: fullCards(), remove: { dogId: 'full', slot: 1 }, ...options });
}
const trophy = records => item(records, 'choice-dogpile-from-full-dog');

test('explicit no-extra plans retain one factual detail across safe and BUST outcomes', () => {
  for (const [mode, params] of [['walk', { walkExtra: 0 }], ['run', { rounds: 0 }],
    ['chase', { rounds: 1 }], ['rollover', { rolloverExtra: 0 }]]) {
    const safe = decision({ mode, params }), bust = decision({ mode, params, kind: 'bust' });
    const a = required([safe], 'choice-stop'), b = required([bust], 'choice-stop');
    assert.equal(a.title, '到这里收手');
    assert.deepEqual(assessment(a), assessment(b), mode);
    assert.equal(S.summarize([safe]).focusId, null, mode);
    assert.equal(a.headlineEligible, false, mode);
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
  assert.equal(S.summarize([bolt]).title, '', 'Bolt remains a factual detail');
});

test('loaded and empty no-extra records merge without two versions of the same stop fact', () => {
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
  assert.equal(a.title, 'dice or die');
  assert.deepEqual(assessment(a), assessment(b));
  assert.equal(S.summarize([safe]).focusId, a.id, 'specific reopening keeps its headline while ordinary full-card context stays factual');
  assert.equal(bust.removals.length, 0, 'the BUST comparison has no favorable removal reference');
});

test('an exact removal identifies the full dog while a same-face BUST needs recorded source identity', () => {
  const cards = fullCards();
  cards.push(dog('partial', [2, 3, 4], [true, false, false]));
  const safe = fromFull({ id: 'safe-full', cards }), bust = fromFull({ id: 'unknown-bust', cards, kind: 'bust' });
  assert.deepEqual(safe.removals, [{ dogId: 'full', slot: 1 }]);
  assert.equal(safe.sourceRef, undefined, 'the saved removal can supply the exact source');
  assert.ok(item([safe], 'choice-dogpile-dog'), 'ordinary source evidence still exists');
  const full = required([safe], 'choice-dogpile-from-full-dog');
  assert.equal(full.count, 1);assert.equal(full.eligibleCount, 1);
  assert.equal(trophy([bust]), undefined, 'a mixed old source without identity remains unknown');
  const partial = fromFull({ id: 'safe-partial', cards, remove: { dogId: 'partial', slot: 0 } });
  const mixed = required([safe, partial, bust], 'choice-dogpile-from-full-dog');
  assert.equal(mixed.count, 1);assert.equal(mixed.eligibleCount, 2, 'unknown source is not a negative opportunity');
  assert.deepEqual(mixed.eligibleRecordIds, ['safe-full', 'safe-partial']);
  const selectedBust = copy(bust);selectedBust.sourceRef = { dogId: 'full', slot: 1 };
  assert.deepEqual(assessment(full), assessment(required([selectedBust], 'choice-dogpile-from-full-dog')));
  const conflict = copy(safe);conflict.sourceRef = { dogId: 'partial', slot: 0 };
  assert.equal(trophy([conflict]), undefined, 'contradictory selection and removal are rejected');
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

test('risk-free full-dog reopening stays observable while narrower risky captions and invalid sources remain excluded', () => {
  const riskFree = fromFull({ risk: 0 });
  assert.equal(S.riskOf(riskFree), 0);
  const full = required([riskFree], 'choice-dogpile-from-full-dog');
  assert.equal(full.count, 1);assert.equal(full.eligibleCount, 1);
  const captions = new Set(Captions.matches(riskFree).map(item => item.id));
  assert.ok(captions.has('approved-dice-or-die'));assert.ok(captions.has('R4-003'));
  assert.ok(!captions.has('R4-004'), 'its authored condition still requires positive BUST risk');
  const partial = [dog('full', [1, 2, 3], [true, true, false]),
    dog('other', [4, 5, 6], [false, false, false])];
  for (const r of [
    fromFull({ params: { source: 'yard', src: 2 } }),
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

test('repetition requires three adjacent same-action records, not interleaved settings', () => {
  assert.equal(repeat(singles('walk', 2)), undefined);
  const different = singles('walk');
  for (const [index, mode] of [[1, 'run'], [2, 'chase']]) {
    different[index].source = different[index].calculationSnapshot.mode = mode;
    different[index].calculationSnapshot.params = copy(EXTRA[mode]);
  }
  assert.equal(repeat(different), undefined);
  const interleaved = singles('run', 5);
  for (const index of [1, 3]) {
    interleaved[index].source = interleaved[index].calculationSnapshot.mode = 'walk';
    interleaved[index].calculationSnapshot.params = copy(EXTRA.walk);
  }
  assert.equal(repeat(interleaved), undefined, 'three Run records separated by Walk cannot form one run');
  assert.ok(repeat(singles('walk', 3)));
});

test('each eligible action reports the repeated one-extra plan independently of current outcomes', () => {
  for (const mode of Object.keys(EXTRA)) {
    const safe = singles(mode), bust = singles(mode, 3, 'bust');
    const a = required(safe, 'choice-repeat-single-extra');
    const b = required(bust, 'choice-repeat-single-extra');
    assert.equal(a.title, '连续只多一次');
    assert.equal(a.count, 3);
    assert.deepEqual(a.recordIds, safe.map(r => r.id));
    assert.equal(a.eligibleCount, 3);
    assert.deepEqual(a.eligibleRecordIds, safe.map(r => r.id));
    assert.equal(a.facts.runCount, 1);
    assert.deepEqual(safe.slice(0, -1), bust.slice(0, -1), 'only the final result changes');
    assert.deepEqual(safe.at(-1).beforeBoard, bust.at(-1).beforeBoard);
    assert.deepEqual(assessment(a), assessment(b), mode);
    assert.equal(S.summarize(safe).focusId, a.id, mode);
  }
});

test('a contradictory or incomplete record breaks its run without erasing an earlier completed run', () => {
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
    const broken = singles('run');
    mutate(broken[1]);
    assert.equal(repeat(broken), undefined, 'an intervening counterexample cannot be skipped: ' + index);
    const later = singles('run', 4);
    mutate(later[3]);
    const retained = required(later, 'choice-repeat-single-extra');
    assert.deepEqual(retained.recordIds, later.slice(0, 3).map(r => r.id), 'earlier support remains: ' + index);
    assert.equal(retained.count, 3);
    assert.equal(retained.facts.runCount, 1);
  });
});

test('a missing or changed evidence epoch and a sequence gap break repetition', () => {
  const cases = [
    records => { records[1].evidenceEpoch = records[2].evidenceEpoch = 1; },
    records => { delete records[1].evidenceEpoch; },
    records => { records.forEach(record => { delete record.evidenceEpoch; }); },
    records => { records[1].sequence++; records[2].sequence++; },
    records => { records.forEach(record => { record.sequence = 1; }); }
  ];
  cases.forEach((mutate, index) => {
    const records = singles('run');
    assert.ok(repeat(records), 'the unmodified fixture has continuous evidence');
    mutate(records);
    assert.equal(repeat(records), undefined, 'continuity counterexample ' + index);
  });
});

test('adjacent settings still require matching cards, Yard dice and bone stock', () => {
  const changes = [
    board => { board.cards[0].filled[0] = false; },
    board => { board.yardDice = [1]; board.yard = 1; },
    board => { board.bones = 1; }
  ];
  changes.forEach((change, index) => {
    const records = singles('run'), changed = copy(records[0].afterBoard);
    change(changed);
    records[1] = decision({ id: 'changed', sequence: 2, mode: 'run', params: EXTRA.run,
      cards: changed.cards, yardDice: changed.yardDice, stock: changed.bones });
    records[2] = following(records[1], { id: 'after-change', mode: 'run', params: EXTRA.run });
    assert.equal(S.riskOf(records[1]), .25, 'the new plan itself remains readable');
    assert.equal(repeat(records), undefined, 'physical continuity counterexample ' + index);
  });
});

test('an invalid raw entry cannot be skipped to join a repeated-choice run', () => {
  for (const missing of [null, 'missing record', {}]) {
    const records = singles('chase');
    assert.equal(repeat([records[0], missing, records[1], records[2]]), undefined);
  }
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

test('separately qualified adjacent runs combine without borrowing supporting records', () => {
  const walk = singles('walk'), run = singles('run', 3, 'fill', walk.at(-1));
  const both = required([...walk, ...run], 'choice-repeat-single-extra');
  assert.equal(both.count, 6);
  assert.equal(both.eligibleCount, 6);
  assert.equal(both.facts.runCount, 2);
  assert.deepEqual(new Set(both.recordIds), new Set([...walk, ...run].map(r => r.id)));
  assert.equal(new Set(both.recordIds).size, 6);
  const shortRun = run.slice(0, 2);
  assert.deepEqual(required([...walk, ...shortRun], 'choice-repeat-single-extra').recordIds, walk.map(r => r.id));
  const contradictoryRun = [...shortRun, following(shortRun.at(-1), { id: 'run-stop', mode: 'run', params: { rounds: 0 } })];
  const retained = required([...walk, ...contradictoryRun], 'choice-repeat-single-extra');
  assert.deepEqual(retained.recordIds, walk.map(r => r.id));
  assert.equal(retained.facts.runCount, 1);
  assert.equal(retained.eligibleCount, 6, 'the three readable Run opportunities include a real stop counterexample');
});

test('supporting records and independent repeat runs have distinct counts', () => {
  const long = singles('run', 4), oneRun = required(long, 'choice-repeat-single-extra');
  assert.equal(oneRun.count, 4);
  assert.equal(oneRun.eligibleCount, 4);
  assert.equal(oneRun.facts.runCount, 1, 'overlapping triples remain one continuous run');
  const stoppedBetween = singles('run', 7);
  stoppedBetween[3].calculationSnapshot.params.rounds = 0;
  const twoRuns = required(stoppedBetween, 'choice-repeat-single-extra');
  const supportingIds = stoppedBetween.filter((_, index) => index !== 3).map(record => record.id);
  assert.equal(twoRuns.count, 6);
  assert.equal(twoRuns.eligibleCount, 7);
  assert.equal(twoRuns.facts.runCount, 2);
  assert.deepEqual(twoRuns.recordIds, supportingIds);
  assert.deepEqual(twoRuns.eligibleRecordIds, stoppedBetween.map(record => record.id));
});

test('an ID reused across actions cannot count as independent repeated choices', () => {
  const walk = singles('walk'), run = singles('run', 3, 'fill', walk.at(-1));
  run.forEach((record, index) => { record.id = walk[index].id; });
  assert.equal(repeat([...walk, ...run]), undefined);
  const reused = following(walk.at(-1), { id: walk[0].id, mode: 'normal' });
  assert.equal(repeat([...walk, reused]), undefined, 'a duplicate outside the chosen action also breaks identity');
});

test('repeat commentary hides duplicate continuation details only when their complete evidence is covered', () => {
  const walk = singles('walk');
  const only = S.summarizeDetails(walk, { excludeId: 'choice-repeat-single-extra' });
  for (const id of ['choice-continue', 'extension-plans']) assert.ok(!visibleIds(only).includes(id), id);
  const extra = singles('run', 1, 'fill', walk.at(-1))[0], mixed = [...walk, extra];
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
  const bury = decision({ id: 'bury', mode: 'playdead', params: { playdead: 'bury' }, kind: 'reward' });
  assert.equal(S.summarize([weakDig, bury]).focusId, 'choice-playdead-bury', 'priority cannot promote a non-headline fact');
});

test('full-card facts and the exposed-progress headline use the before board, not lucky completion afterwards', () => {
  const full = decision({ cards: fullCards() });
  assert.equal(S.summarize([full]).focusId, null);
  assert.equal(required([full], 'choice-full-dog-roll').headlineEligible, false);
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

test('an explicit Fetch preference remains observed whether or not the named face has a vacancy', () => {
  const safe = decision({ mode: 'fetch', params: { fetch: 2 } });
  safe.afterBoard.cards[0].filled[1] = false;
  safe.afterBoard.cards[0].filled[2] = true;
  safe.placements = [{ dogId: 'open', slot: 2 }];
  const bust = decision({ mode: 'fetch', params: { fetch: 2 }, kind: 'bust' });
  assert.deepEqual(assessment(required([safe], 'choice-fetch-target')),
    assessment(required([bust], 'choice-fetch-target')));
  assert.equal(S.summarize([safe]).focusId, null);
  assert.equal(required([safe], 'choice-fetch-target').headlineEligible, false);
  const unfillable = decision({ id: 'unfillable', mode: 'fetch', params: { fetch: 6 } });
  const explicit = required([unfillable], 'choice-fetch-target');
  assert.equal(explicit.count, 1);assert.equal(explicit.eligibleCount, 1);
  assert.match(explicit.basis, /对应 0 个空位/);
  const combined = required([safe, unfillable], 'choice-fetch-target');
  assert.equal(combined.count, 2);assert.equal(combined.eligibleCount, 2);
  assert.ok(Captions.matches(unfillable).some(item => item.id === 'R4-094'));
  for (const fetch of [0, 7, '2']) assert.equal(item([decision({ mode: 'fetch', params: { fetch } })], 'choice-fetch-target'), undefined);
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

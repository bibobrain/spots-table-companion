'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const S = require('../assets/journal-strategy.js');

const copy = value => JSON.parse(JSON.stringify(value));
const card = (id, faces, filled, scored = false) => ({ id, faces, filled, scored });
const defaultCards = () => [card('dog', [1, 2, 3, 4], [true, false, false, false])];

// A compact declared-choice fixture, following test_strategy_details.cjs.
// Both outcomes share the frozen plan; only the settled result changes.
function decision({ id = 'current', sequence = 1, evidenceEpoch = 0, mode = 'normal', params = {},
  risk = .2, kind = 'fill', dice = 3, cards = defaultCards(), yardDice = [2] } = {}) {
  const before = { cards: copy(cards), yardDice: [...yardDice],
    yard: yardDice.reduce((sum, face) => sum + face, 0), bones: 0, actionBones: 0, dice };
  const after = copy(before), placements = [];
  if (kind === 'fill') {
    const dog = after.cards.find(c => !c.scored && c.filled.includes(false));
    if (dog) {
      const slot = dog.filled.indexOf(false);
      dog.filled[slot] = true;
      placements.push({ dogId: dog.id, slot });
    }
  } else if (kind === 'bust') {
    after.cards.forEach(c => { if (!c.scored) c.filled.fill(false); });
    after.yard = 0;
    after.yardDice = [];
  }
  const need = [0, 0, 0, 0, 0, 0];
  before.cards.forEach(c => {
    if (!c.scored) c.faces.forEach((face, index) => { if (!c.filled[index]) need[face - 1]++; });
  });
  const planProbability = kind === 'bust' ? risk : 1 - risk;
  return { id, sequence, evidenceEpoch, kind, bucket: kind === 'bust' ? null : 1,
    probability: planProbability, planProbability, probabilityScope: 'planned-outcome',
    actualFilled: kind === 'fill' ? 1 : 0, bonesSpent: 0, placements, removals: [],
    beforeBoard: before, afterBoard: after,
    calculationSnapshot: { mode, dice, params: copy(params), bones: 0, boneStock: 0,
      yard: before.yard, yardDice: [...yardDice], need,
      distribution: { fills: [0, 1 - risk, 0, 0, 0, 0], bust: risk, unknown: 0,
        invalid: false, resource: null },
      costPlan: { budget: 0, declaredSpend: 0, spent: 0, poolBefore: 0, remaining: 0,
        costPolicy: 'declared-action', probabilityMatched: true } } };
}

function afterBust({ previous = {}, current = {} } = {}) {
  const prior = decision({ id: 'previous', sequence: 1, kind: 'bust', dice: 5, risk: .6, ...previous });
  const next = decision({ id: 'current', sequence: 2, cards: prior.afterBoard.cards,
    yardDice: prior.afterBoard.yardDice, dice: 3, risk: .2, ...current });
  return [prior, next];
}
const detail = (records, id) => S.inspect(records).details.find(item => item.id === id);
const smaller = records => detail(records, 'choice-after-bust-smaller');
function caption(records, id, expected) {
  const item = detail(records, id);
  assert.ok(item, 'expected evidence for ' + id);
  assert.equal(item.captionId, expected);
  return item;
}
function sameOutcomeCaption(options, id, expected) {
  const safe = caption([decision(options)], id, expected);
  const bust = caption([decision({ ...options, kind: 'bust' })], id, expected);
  assert.deepEqual([safe.captionId, safe.title, safe.basis], [bust.captionId, bust.title, bust.basis]);
}

test('a smaller normal plan after an adjacent BUST is described identically after fill or BUST', () => {
  const safeRecords = afterBust(), bustRecords = afterBust({ current: { kind: 'bust' } });
  assert.equal(S.riskOf(safeRecords[0]), .6);
  assert.equal(S.riskOf(safeRecords[1]), .2);
  assert.equal(S.riskOf(bustRecords[1]), .2);
  const safe = smaller(safeRecords), bust = smaller(bustRecords);
  assert.ok(safe);
  assert.ok(bust);
  for (const [records, item] of [[safeRecords, safe], [bustRecords, bust]]) {
    for (const field of ['cards', 'yardDice', 'yard', 'bones']) {
      assert.deepEqual(records[1].beforeBoard[field], records[0].afterBoard[field], field);
    }
    assert.equal(item.count, 1);
    assert.equal(item.eligibleCount, 1);
    assert.deepEqual(item.recordIds, ['current']);
    assert.deepEqual(item.eligibleRecordIds, ['current']);
  }
  assert.equal(safe.title, '爆掉后减骰，风险降低');
  assert.equal(safe.captionId, 'choice-after-bust-smaller');
  assert.ok(safe.basis.length > 0);
  assert.deepEqual([safe.title, safe.basis, safe.facts], [bust.title, bust.basis, bust.facts]);
});

test('zero current risk and the inclusive dice bounds remain valid', () => {
  assert.ok(smaller(afterBust({ previous: { dice: 12 }, current: { dice: 1, risk: 0 } })));
});

test('the preceding observation must be a real recorded BUST', () => {
  assert.equal(smaller([decision()]), undefined);
  assert.equal(smaller(afterBust({ previous: { kind: 'fill' } })), undefined);
  assert.equal(smaller(afterBust().reverse()), undefined);
});

test('after-BUST comparison requires a shared explicit evidence epoch', () => {
  assert.equal(smaller(afterBust({ current: { evidenceEpoch: 1 } })), undefined);
  for (const sides of [[0], [1], [0, 1]]) {
    const records = afterBust();
    sides.forEach(side => { delete records[side].evidenceEpoch; });
    assert.equal(smaller(records), undefined, 'missing epoch on ' + sides.join(','));
  }
});

test('adjacent array entries cannot bridge missing sequence numbers', () => {
  assert.equal(smaller(afterBust({ current: { sequence: 3 } })), undefined);
});

test('after-BUST comparison requires the settled board to match the next starting board', () => {
  for (const current of [{ cards: defaultCards() }, { yardDice: [1] }]) {
    const records = afterBust({ current });
    assert.equal(S.riskOf(records[1]), .2);
    assert.equal(smaller(records), undefined, JSON.stringify(current));
  }
});

test('duplicate IDs cannot supply after-BUST evidence', () => {
  assert.equal(smaller(afterBust({ current: { id: 'previous' } })), undefined);
  for (const side of [0, 1]) {
    const records = afterBust();
    records.push(copy(records[side]));
    assert.equal(smaller(records), undefined, 'duplicate ID on ' + side);
  }
});

test('normal plans cannot be paired across an intervening action or resource record', () => {
  const resource = { id: 'refill', sequence: 2, kind: 'resource', rewardBones: 1,
    beforeBoard: { bones: 0 }, afterBoard: { bones: 1 },
    calculationSnapshot: { mode: 'chew', params: {} } };
  const walk = decision({ id: 'walk', sequence: 2, mode: 'walk', params: { walkExtra: 1 } });
  for (const between of [resource, walk]) {
    const [previous, current] = afterBust();
    current.sequence = 3;
    assert.equal(smaller([previous, between, current]), undefined, between.id);
  }
});

test('an invalid raw entry also breaks adjacency instead of being silently skipped', () => {
  for (const between of [null, 'missing record', {}]) {
    const [previous, current] = afterBust();
    const records = [previous, between, current];
    assert.equal(smaller(records), undefined);
    assert.notEqual(S.summarize(records).focusId, 'choice-after-bust-smaller');
  }
});

test('each side must explicitly be normal and the current result must be fill or BUST', () => {
  for (const side of [0, 1]) {
    for (const mode of [undefined, 'walk', 'retrieve']) {
      const records = afterBust();
      if (mode === undefined) delete records[side].calculationSnapshot.mode;
      else records[side].calculationSnapshot.mode = mode;
      assert.equal(smaller(records), undefined, side + ':' + mode);
    }
  }
  for (const kind of ['reward', 'resource', 'unknown']) {
    const records = afterBust();
    records[1].kind = kind;
    assert.equal(smaller(records), undefined, kind);
  }
});

test('both dice fields are required, numeric integers, in range, and mutually consistent', () => {
  for (const side of [0, 1]) {
    for (const owner of ['beforeBoard', 'calculationSnapshot']) {
      for (const value of [undefined, '3', 1.5, 0, 13]) {
        const records = afterBust();
        if (value === undefined) delete records[side][owner].dice;
        else records[side][owner].dice = value;
        assert.equal(smaller(records), undefined, side + ':' + owner + ':' + value);
      }
      const inconsistent = afterBust();
      inconsistent[side][owner].dice = side === 0 ? 6 : 2;
      assert.equal(smaller(inconsistent), undefined, side + ':' + owner + ':inconsistent');
    }
    for (const value of [0, 13, 2.5, '4']) {
      const records = afterBust();
      records[side].beforeBoard.dice = value;
      records[side].calculationSnapshot.dice = value;
      assert.equal(smaller(records), undefined, side + ':both:' + value);
    }
  }
});

test('dice count and matched pre-action risk must both decrease', () => {
  for (const current of [
    { dice: 5, risk: .2 }, { dice: 6, risk: .2 },
    { dice: 3, risk: .6 }, { dice: 3, risk: .7 },
    { dice: 3, risk: .6 - 1e-11 }
  ]) assert.equal(smaller(afterBust({ current })), undefined, JSON.stringify(current));
});

test('missing or unresolved risk on either record cannot support the comparison', () => {
  for (const side of [0, 1]) {
    const unmatched = afterBust();
    unmatched[side].planProbability = null;
    assert.equal(smaller(unmatched), undefined);
    const unresolved = afterBust();
    unresolved[side].calculationSnapshot.distribution.unknown = .1;
    unresolved[side].calculationSnapshot.distribution.fills[1] -= .1;
    assert.equal(smaller(unresolved), undefined);
  }
});

test('Undo or removing the prior BUST removes the comparison without altering source records', () => {
  const records = afterBust(), original = JSON.stringify(records);
  assert.ok(smaller(records));
  assert.ok(smaller(copy(records)));
  assert.equal(smaller(records.slice(0, 1)), undefined);
  assert.equal(smaller(records.slice(1)), undefined);
  assert.equal(JSON.stringify(records), original);
});

test('one extra die or batch is a plan caption, independent of the settled result', () => {
  for (const [mode, params] of [
    ['walk', { walkExtra: 1 }], ['run', { rounds: 1 }],
    ['chase', { rounds: 2 }], ['rollover', { rolloverExtra: 1 }]
  ]) sameOutcomeCaption({ mode, params }, 'choice-continue', 'choice-continue-single');
});

test('a longer continuation in the same evidence group returns its caption to base', () => {
  const single = decision({ id: 'single', mode: 'walk', params: { walkExtra: 1 } });
  for (const [mode, params] of [['run', { rounds: 2 }], ['chase', { rounds: 3 }]]) {
    const longer = decision({ id: 'longer', mode, params, kind: 'bust' });
    caption([longer], 'choice-continue', 'choice-continue');
    caption([single, longer], 'choice-continue', 'choice-continue');
    caption([longer, single], 'choice-continue', 'choice-continue');
  }
  caption([single], 'choice-continue', 'choice-continue-single');
});

const dig = (id, yardFace, kind = 'fill') => decision({ id, mode: 'dig', kind,
  params: { paws: 2, digSteps: [{ index: 0, delta: -1 }] }, yardDice: [yardFace] });

test('Dig clearing is read from preparation even when the later Yard is nonempty', () => {
  const safe = dig('dig', 1), bust = dig('dig', 1, 'bust');
  safe.yardBaseDice = [];
  safe.buriedDice = [2];
  safe.afterBoard.yardDice = [2];
  safe.afterBoard.yard = 2;
  const a = caption([safe], 'choice-dig-room', 'choice-dig-room-cleared');
  const b = caption([bust], 'choice-dig-room', 'choice-dig-room-cleared');
  assert.deepEqual([a.title, a.basis], [b.title, b.basis]);
});

test('a partial Dig followed by BUST is not pre-roll clearance and downgrades mixed evidence', () => {
  const cleared = dig('cleared', 1), partial = dig('partial', 2, 'bust');
  assert.equal(partial.afterBoard.yard, 0);
  caption([partial], 'choice-dig-room', 'choice-dig-room');
  caption([cleared, partial], 'choice-dig-room', 'choice-dig-room');
  caption([cleared], 'choice-dig-room', 'choice-dig-room-cleared');
});

const nearCards = () => [card('near', [1, 2, 3], [true, false, true]),
  card('open', [4, 5, 6], [false, false, false]), card('scored', [2, 3], [true, true], true)];
const retrieve = (id, cards, kind = 'fill') => decision({ id, mode: 'retrieve', kind,
  params: { top: 2 }, cards });

test('Retrieve last-slot caption requires the unique fixed-face vacancy on its near-full dog', () => {
  sameOutcomeCaption({ mode: 'retrieve', params: { top: 2 }, cards: nearCards() },
    'choice-retrieve-fill', 'choice-retrieve-fill-last');
});

test('multiple matching gaps or a target dog with other gaps prevent the last-slot caption', () => {
  const good = retrieve('last', nearCards());
  const twoTargets = nearCards();
  twoTargets[1] = card('another-target', [2, 5, 6], [false, false, false]);
  const wrongDogNear = [card('near-other-face', [1, 3, 4], [true, false, true]),
    card('target', [2, 5, 6], [false, false, false])];
  for (const cards of [twoTargets, wrongDogNear]) {
    const counterexample = retrieve('counterexample', cards, 'bust');
    caption([counterexample], 'choice-retrieve-fill', 'choice-retrieve-fill');
    caption([good, counterexample], 'choice-retrieve-fill', 'choice-retrieve-fill');
  }
});

const dogpile = (id, yardDice, src, kind = 'fill') => decision({ id, mode: 'dogpile',
  kind, yardDice, params: { source: 'yard', src } });

test('Dogpile largest caption uses the chosen high face in the original Yard, regardless of result', () => {
  for (const [yardDice, src] of [[[4, 3], 4], [[1, 6], 6]]) {
    sameOutcomeCaption({ mode: 'dogpile', params: { source: 'yard', src }, yardDice },
      'choice-dogpile-yard', 'choice-dogpile-yard-largest');
  }
});

test('a small maximum or smaller source returns Dogpile to base, including mixed evidence', () => {
  const large = dogpile('large', [4, 3], 4);
  for (const other of [dogpile('small-maximum', [3, 2], 3), dogpile('smaller', [2, 5], 2, 'bust')]) {
    caption([other], 'choice-dogpile-yard', 'choice-dogpile-yard');
    caption([large, other], 'choice-dogpile-yard', 'choice-dogpile-yard');
  }
  const unavailable = dogpile('absent', [5, 2], 4);
  assert.equal(detail([unavailable], 'choice-dogpile-yard'), undefined);
});

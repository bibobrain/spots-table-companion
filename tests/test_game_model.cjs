'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const G = require('../assets/game-model.js');

let count = 0;
function test(name, fn) {
  fn(); count += 1; console.log('PASS ' + name);
}
function start(patterns) {
  let s = G.newGame(1000);
  for (const p of patterns) s = G.addDog(s, p);
  return s;
}
function ref(s, card, slot) { return { dogId: s.cards[card].id, slot }; }
function event(id, kind, bucket, probability, extra = {}) {
  return { id, kind, bucket, probability, source: 'Roll', calculationSnapshot: { dice: 2, bones: 0, policy: 'fill-first', distribution: { fills: [0.1, 0.2, 0.3], bust: 0.4 } }, ...extra };
}
function settle(s, id, refs, bucket = refs.length, probability = 0.2, more = {}) {
  return G.settle(s, { event: event(id, 'fill', bucket, probability), filled: refs, yardDiceAfter: s.yardDice, bonesAfter: s.bones, ...more });
}
function frozen(value) {
  Object.freeze(value);
  Object.values(value).forEach(v => { if (v && typeof v === 'object') frozen(v); });
  return value;
}
// An explicit historical save without a scoring policy; current records keep
// their own atomic whole-group policy and are tested separately.
function legacyDeferredScores(state, ids) {
  const legacy = G.clone(state), selected = new Set(ids);
  legacy.cards.forEach(card => { if (selected.has(card.id)) card.scored = false; });
  const record = legacy.records.at(-1);
  if (record) {
    delete record.autoScoredDogIds; delete record.scoringPolicy;
    record.afterBoard.cards.forEach(card => { if (selected.has(card.id)) card.scored = false; });
  }
  assert.deepEqual(G.restore(JSON.stringify(legacy)), legacy, 'the explicit legacy fixture must be a valid save');
  return legacy;
}

test('action Bones are separate from the pool and only a pool reduction clamps the budget', () => {
  const empty = G.newGame(1000);
  assert.equal(empty.bones, 0); assert.equal(empty.actionBones, 0);
  const stocked = G.amend(empty, { bones: 5 });
  assert.equal(stocked.actionBones, 0, 'adding stock does not assign it to the next action');
  const selected = frozen(G.amend(stocked, { actionBones: 2 }));
  assert.equal(selected.bones, 5); assert.equal(selected.actionBones, 2);
  const raised = G.amend(selected, { bones: 8 });
  assert.equal(raised.actionBones, 2);
  const reduced = G.amend(selected, { bones: 1 });
  assert.equal(reduced.bones, 1); assert.equal(reduced.actionBones, 1);
  assert.equal(selected.bones, 5); assert.equal(selected.actionBones, 2);
  assert.throws(() => G.amend(selected, { actionBones: 6 }), /不能超过骨头池/);
  assert.throws(() => G.amend(selected, { bones: 1, actionBones: 2 }), /不能超过骨头池/);
  const together = G.amend(selected, { bones: 1, actionBones: 1 });
  assert.equal(together.bones, 1); assert.equal(together.actionBones, 1);
  for (const actionBones of [-1, 1.5, '2', null, undefined, NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
    assert.throws(() => G.amend(selected, { actionBones }), /本次用骨/);
  }
  const maximum = G.amend(empty, { bones: Number.MAX_SAFE_INTEGER, actionBones: Number.MAX_SAFE_INTEGER });
  assert.equal(maximum.actionBones, Number.MAX_SAFE_INTEGER);
  assert.deepEqual(G.restore(JSON.stringify(maximum)), maximum);
});

test('safe, BUST, reward, resource and refill settlements consume only their recorded stock change and reset action Bones', () => {
  const initial = frozen(G.amend(start([[1, 2]]), { bones: 5, actionBones: 2 }));
  const scenarios = [
    { kind: 'fill', bonesAfter: 3, bonesSpent: 2, filled: [ref(initial, 0, 0)], yardDiceAfter: [] },
    { kind: 'bust', bonesAfter: 3, bonesSpent: 2, filled: [] },
    { kind: 'reward', bonesAfter: 4, bonesSpent: 2, rewardBones: 1, buriedFace: 1, filled: [], yardDiceAfter: [1] },
    { kind: 'resource', bonesAfter: 11, bonesSpent: 0, rewardBones: 6, filled: [], yardDiceAfter: [] },
    { kind: 'unknown', bonesAfter: 3, bonesSpent: 2, filled: [], yardDiceAfter: [] }
  ];
  for (const scenario of scenarios) {
    const { kind, bonesAfter, bonesSpent, filled, yardDiceAfter } = scenario;
    const e = event('pool-' + kind, kind, kind === 'fill' ? 1 : null, kind === 'resource' ? null : 0.2, {
      actualFilled: filled.length, bonesSpent,
      calculationSnapshot: { mode: kind === 'resource' ? 'chew' : kind === 'reward' ? 'playdead' : 'normal', bones: 2, boneStock: 5 },
      ...(scenario.rewardBones === undefined ? {} : { rewardBones: scenario.rewardBones }),
      ...(scenario.buriedFace === undefined ? {} : { buriedFace: scenario.buriedFace })
    });
    const after = kind === 'bust' ? G.bust(initial, e, bonesAfter) : G.settle(initial, { event: e, filled, yardDiceAfter, bonesAfter });
    assert.equal(after.bones, bonesAfter, kind);
    assert.equal(after.actionBones, 0, kind + ' starts the next action with no assigned Bones');
    const record = after.records[0];
    assert.equal(record.beforeBoard.bones, 5, kind);
    assert.equal(record.beforeBoard.actionBones, 2, kind);
    assert.equal(record.afterBoard.bones, bonesAfter, kind);
    assert.equal(record.afterBoard.actionBones, 0, kind);
    assert.equal(record.bonesSpent, bonesSpent, kind);
    assert.equal(record.probability, e.probability, kind);
    assert.equal(record.calculationSnapshot.bones, 2, kind);
    assert.deepEqual(G.restore(JSON.stringify(after)), after, kind);
  }
  assert.equal(initial.bones, 5); assert.equal(initial.actionBones, 2);
  assert.deepEqual(initial.records, []);
  const undo = G.restore(JSON.stringify(initial));
  assert.deepEqual(undo, initial, 'the whole-table Undo snapshot restores stock and the previous action budget');
});

test('legacy saves retain pool balances and historical evidence while the current action starts at zero', () => {
  const current = G.amend(start([[1, 2]]), { bones: 5, actionBones: 2 });
  const legacy = G.bust(current, event('legacy-pool', 'bust', null, 0.2, {
    bonesSpent: 2, calculationSnapshot: { mode: 'normal', bones: 5 }
  }), 3);
  delete legacy.actionBones;
  delete legacy.records[0].beforeBoard.actionBones;
  delete legacy.records[0].afterBoard.actionBones;
  const evidence = JSON.stringify(legacy.records);
  const restored = G.restore(JSON.stringify(legacy));
  assert.equal(restored.bones, 3); assert.equal(restored.actionBones, 0);
  assert.equal(JSON.stringify(restored.records), evidence, 'migration does not retrofit action budgets into old records');
  assert.equal(restored.records[0].beforeBoard.bones, 5);
  assert.equal(restored.records[0].afterBoard.bones, 3);
  assert.equal(restored.records[0].calculationSnapshot.bones, 5);
  assert.ok(!Object.hasOwn(G.board(legacy.records[0].beforeBoard), 'actionBones'));
  assert.deepEqual(G.restore(JSON.stringify(restored)), restored, 'the migrated save reloads without further changes');
});

test('restore rejects invalid live and snapshot action budgets rather than spending unavailable stock', () => {
  const initial = G.amend(start([[1, 2]]), { bones: 5, actionBones: 2 });
  const good = G.bust(initial, event('budget-save', 'bust', null, 0.2, { bonesSpent: 2 }), 3);
  for (const field of ['live', 'before', 'after']) {
    const original = field === 'live' ? good : field === 'before' ? good.records[0].beforeBoard : good.records[0].afterBoard;
    for (const value of [-1, 0.5, '1', null, original.bones + 1, Number.MAX_SAFE_INTEGER + 1]) {
      const changed = G.clone(good);
      const target = field === 'live' ? changed : field === 'before' ? changed.records[0].beforeBoard : changed.records[0].afterBoard;
      target.actionBones = value;
      assert.equal(G.restore(JSON.stringify(changed)), null, field + ' invalid budget ' + value);
    }
  }
});

test('saved planned-outcome odds preserve zero and reject missing or out-of-range reference probabilities', () => {
  const initial = start([[1, 2]]);
  const good = G.bust(initial, event('scoped-probability', 'bust', null, null, {
    probabilityScope: 'planned-outcome', planProbability: 0
  }));
  for (const planProbability of [null, 0, 0.25, 1]) {
    const saved = G.clone(good); saved.records[0].planProbability = planProbability;
    const restored = G.restore(JSON.stringify(saved));
    assert.deepEqual(restored, saved);
    assert.equal(restored.records[0].planProbability, planProbability);
  }
  for (const planProbability of [-0.01, 1.01, '0.25', false, {}, [], undefined]) {
    const damaged = G.clone(good); damaged.records[0].planProbability = planProbability;
    assert.equal(G.restore(JSON.stringify(damaged)), null, 'invalid scoped plan probability ' + String(planProbability));
  }
  for (const literal of ['1e999', '-1e999']) {
    const nonfinite = JSON.stringify(good).replace('"planProbability":0', '"planProbability":' + literal);
    assert.equal(G.restore(nonfinite), null, 'nonfinite JSON number must not become plan evidence');
  }
  const legacy = G.clone(good);
  delete legacy.records[0].probabilityScope;
  delete legacy.records[0].planProbability;
  assert.deepEqual(G.restore(JSON.stringify(legacy)), legacy, 'records without the new scope retain their original contract');
});

test('repeated faces are distinct slots, including four identical faces', () => {
  const initial = frozen(start([[4, 4], [1, 1, 1, 1]]));
  const one = G.toggleSpot(initial, initial.cards[0].id, 0);
  assert.deepEqual(G.needs(initial), [4, 0, 0, 2, 0, 0]);
  assert.deepEqual(G.needs(one), [4, 0, 0, 1, 0, 0]);
  assert.deepEqual(initial.cards[0].filled, [false, false]);
  assert.equal(one.revision, initial.revision + 1);
  assert.equal(one.cards[0].scored, false);
});

test('printed bonuses use the whole dog template, never its remaining vacancies', () => {
  const initial = frozen(start([[6], [1, 5], [1, 2, 5], [1, 1, 1, 1]]));
  assert.deepEqual(initial.cards.map(G.bonusForDog), [0, 0, 1, 2]);
  assert.equal(G.totalBonus(initial), 3);
  let filled = G.toggleSpot(initial, initial.cards[2].id, 0);
  assert.equal(G.totalBonus(filled), 3);
  for (let slot = 1; slot < 3; slot++) filled = G.toggleSpot(filled, filled.cards[2].id, slot);
  for (let slot = 0; slot < 4; slot++) filled = G.toggleSpot(filled, filled.cards[3].id, slot);
  assert.ok(filled.cards.slice(2).every(card => card.filled.every(Boolean) && !card.scored));
  assert.equal(G.totalBonus(filled), 3, 'a full dog retains its bonus until the whole group is filled');
  assert.equal(G.canScore(filled), false);
  assert.equal(G.bonusForDog(filled.cards[3]), 2, 'the printed value is separate from eligibility');
  assert.ok(initial.cards.every(card => card.filled.every(value => !value)));
});

test('bonus restores with the board while legacy action snapshots remain frozen', () => {
  const initial = start([[1, 2, 3], [4, 5, 6, 6]]);
  const legacyEvent = event('bonus-snapshot', 'fill', 3, 0.2, {
    calculationSnapshot: { mode: 'hunt', params: { paws: 8 }, distribution: { fills: [0.8, 0, 0, 0.2], bust: 0 } }
  });
  const full = legacyDeferredScores(G.settle(initial, { event: legacyEvent, filled: [0, 1, 2].map(slot => ref(initial, 0, slot)), yardDiceAfter: [] }), ['dog-1']);
  assert.throws(() => G.scoreDogs(full), /所有狗狗/);
  let allFull = full;
  for (let slot = 0; slot < 3; slot++) allFull = G.toggleSpot(allFull, 'dog-2', slot);
  const undoBoard = frozen(G.clone(allFull));
  const scored = G.toggleSpot(allFull, 'dog-2', 3);
  assert.equal(G.totalBonus(full), 3);
  assert.equal(G.totalBonus(scored), 0);
  assert.deepEqual(scored.records, undoBoard.records, 'scoring adds no record and rewrites no old plan');
  assert.equal(G.totalBonus(G.clone(undoBoard)), 3, 'restoring the UI Undo board restores its bonus');
  const restored = G.restore(JSON.stringify(undoBoard));
  assert.deepEqual(restored, undoBoard);
  assert.equal(G.totalBonus(restored), 3);
  assert.equal(restored.records[0].calculationSnapshot.params.paws, 8);
  assert.equal(restored.records[0].probability, 0.2);
  assert.equal(G.totalBonus(G.restore(JSON.stringify(scored))), 0);
});

test('BUST clears dice without removing bonuses from unscored dogs', () => {
  let s = start([[1, 2, 3, 4]]);
  for (let slot = 0; slot < 4; slot++) s = G.toggleSpot(s, s.cards[0].id, slot);
  s = G.addDog(G.addDog(s, [1, 2, 3]), [4, 5, 6]);
  assert.equal(s.cards[0].scored, true);
  for (let slot = 0; slot < 2; slot++) s = G.toggleSpot(s, s.cards[1].id, slot);
  s = G.toggleSpot(s, s.cards[2].id, 0);
  s = G.amend(s, { yardDice: [1, 6] });
  assert.equal(G.totalBonus(s), 2);
  const busted = G.bust(frozen(s), event('bonus-bust', 'bust', null, 0.2));
  assert.equal(G.totalBonus(busted), 2);
  assert.equal(busted.yard, 0);
  assert.ok(busted.cards[0].scored && busted.cards[0].filled.every(Boolean));
  assert.ok(busted.cards.slice(1).every(card => !card.scored && card.filled.every(value => !value)));
});

test('bonus totals support the model maximum and reject invalid card inputs', () => {
  const maximum = frozen(start(Array.from({ length: 6 }, () => [1, 2, 3, 4])));
  assert.equal(G.totalBonus(maximum), 12);
  assert.equal(G.totalBonus(G.removeDog(maximum, maximum.cards[0].id)), 10);
  assert.equal(G.totalBonus(G.newGame(1000)), 0);
  assert.throws(() => G.bonusForDog(null), /狗牌/);
  assert.throws(() => G.bonusForDog({ faces: [] }), /1–4/);
  assert.throws(() => G.bonusForDog({ faces: [1, 2, 3, 4, 5] }), /1–4/);
  assert.throws(() => G.bonusForDog({ faces: [7] }), /1–6/);
  const invalid = G.clone(maximum); invalid.cards[0].scored = 'false';
  assert.throws(() => G.totalBonus(invalid), /记分状态/);
});

test('Yard stores actual dense dice arrays and keeps scalar compatibility explicitly unknown', () => {
  const empty = frozen(start([[1, 2]]));
  assert.deepEqual(empty.yardDice, []);
  const faces = [1, 1, 1, 1, 1, 1, 1];
  const seven = G.amend(empty, { yardDice: faces });
  faces[0] = 6;
  assert.equal(seven.yard, 7);
  assert.deepEqual(seven.yardDice, Array(7).fill(1));
  assert.deepEqual(G.amend(seven, { yard: 7 }).yardDice, seven.yardDice, 'an unchanged scalar preserves known faces');
  assert.equal(G.amend(seven, { yard: 4 }).yardDice, null, 'a changed scalar cannot invent a composition');
  assert.deepEqual(G.amend(seven, { yard: 0 }).yardDice, []);
  for (const dice of [[7], [0], [1.5], [6, 2], Array(8).fill(1), new Array(1)]) {
    assert.throws(() => G.amend(empty, { yardDice: dice }), /庭院/);
  }
  assert.throws(() => G.amend(empty, { yardDice: [2, 2], yard: 5 }), /不一致/);
  assert.deepEqual(empty.yardDice, []);
});

test('legacy totals migrate only the live Yard and never invent historical dice', () => {
  const initial = start([[1, 2]]);
  const legacy = settle(initial, 'legacy-yard', [ref(initial, 0, 0)], 1, 0.2, { yardDiceAfter: [2, 2] });
  delete legacy.yardDice;
  delete legacy.records[0].beforeBoard.yardDice;
  delete legacy.records[0].afterBoard.yardDice;
  legacy.records[0].calculationSnapshot.params = { paws: 8, supply: 0 };
  const oldRecords = G.clone(legacy.records);
  const restored = G.restore(JSON.stringify(legacy));
  assert.equal(restored.yard, 4); assert.equal(restored.yardDice, null);
  assert.deepEqual(restored.records, oldRecords);
  assert.throws(() => settle(restored, 'unresolved-yard', [], 0, 0.2, { yardDiceAfter: [4] }), /补录/);
  const resource = G.settle(restored, { event: event('legacy-chew', 'resource', null, null, { actualFilled: 0 }), bonesAfter: 1 });
  assert.equal(resource.yardDice, null); assert.equal(resource.yard, 4);
  assert.deepEqual(resource.records[0], oldRecords[0]);
  assert.equal(resource.records[1].beforeBoard.yardDice, null);
  assert.equal(resource.records[1].afterBoard.yardDice, null);
  const busted = G.bust(restored, event('legacy-cleared', 'bust', null, null));
  assert.deepEqual(busted.yardDice, []); assert.equal(busted.yard, 0);
  assert.equal(G.clone(restored).yardDice, null, 'the prior Undo board retains the unresolved state');
  const oldEmpty = G.newGame(1000); delete oldEmpty.yardDice;
  assert.deepEqual(G.restore(JSON.stringify(oldEmpty)).yardDice, []);
});

test('safe settlements freeze the actual base and new burials with their complete final Yard', () => {
  const before = frozen(G.amend(start([[1, 2]]), { yardDice: [2] }));
  const e = event('actual-burial', 'fill', 1, 0.2, { yardBaseDice: [2], buriedDice: [3] });
  const afterFaces = [2, 3];
  const after = G.settle(before, { event: e, filled: [ref(before, 0, 0)], yardDiceAfter: afterFaces });
  e.buriedDice[0] = 4; afterFaces.push(1);
  assert.equal(after.yard, 5); assert.deepEqual(after.yardDice, [2, 3]);
  assert.deepEqual(after.records[0].beforeBoard.yardDice, [2]);
  assert.deepEqual(after.records[0].afterBoard.yardDice, [2, 3]);
  assert.deepEqual(after.records[0].buriedDice, [3]);
  assert.deepEqual(G.restore(JSON.stringify(after)), after);
  assert.throws(() => G.settle(before, { event: event('scalar-only', 'fill', 0, 0.2), yardAfter: 5 }), /实际的骰子/);
  assert.throws(() => G.settle(before, { event: event('wrong-faces', 'fill', 0, 0.2, { yardBaseDice: [2], buriedDice: [4] }), yardDiceAfter: [2, 3] }), /不一致/);
  assert.deepEqual(before.yardDice, [2]);
});

test('Dig replays individual current indices and charges every adjustment', () => {
  const dice = frozen([1, 2, 3]);
  assert.deepEqual(G.applyDig(dice, [{ index: 0, delta: -1 }, { index: 0, delta: 1 }], 2), { dice: [3, 3], used: 2, bust: false });
  assert.deepEqual(dice, [1, 2, 3]);
  assert.deepEqual(G.applyDig([1], [{ index: 0, delta: -1 }], 1), { dice: [], used: 1, bust: false });
  assert.throws(() => G.applyDig([6], [{ index: 0, delta: 1 }], 1), /六点/);
  assert.throws(() => G.applyDig([1], [{ index: 1, delta: -1 }], 1), /不存在/);
  assert.throws(() => G.applyDig([2], [{ index: 0, delta: 2 }], 1), /加一或减一/);
  assert.throws(() => G.applyDig([2], [{ index: 0, delta: -1 }, { index: 0, delta: 1 }], 1), /次数/);
});

test('Dig stops at its first BUST and cannot store the transient unsafe Yard', () => {
  const steps = [{ index: 0, delta: 1 }];
  assert.deepEqual(G.applyDig([3, 4], steps, 1), { dice: [4, 4], used: 1, bust: true });
  assert.throws(() => G.applyDig([3, 4], [...steps, { index: 0, delta: -1 }], 2), /已使庭院 BUST/);
  const s = G.amend(start([[1]]), { yardDice: [3, 4] });
  assert.throws(() => G.amend(s, { yardDice: [4, 4] }), /不能超过 7/);
  const busted = G.bust(s, event('dig-immediate-bust', 'bust', null, 1, { calculationSnapshot: { mode: 'dig', params: { digSteps: steps } }, bonesSpent: 0, attemptedYardDice: [4, 4] }));
  assert.deepEqual(busted.yardDice, []); assert.equal(busted.yard, 0);
  assert.deepEqual(busted.records[0].beforeBoard.yardDice, [3, 4]);
  assert.deepEqual(busted.records[0].attemptedYardDice, [4, 4]);
  assert.deepEqual(G.restore(JSON.stringify(busted)), busted);
  assert.throws(() => G.bust(s, event('safe-is-not-bust', 'bust', null, null, { attemptedYardDice: [3, 4] })), /必须超过 7/);
  assert.throws(() => G.bust(s, event('impossible-face', 'bust', null, null, { attemptedYardDice: [7, 1] })), /骰面/);
});

test('Chew can settle fifty held Bones to 101 without a public-supply cap', () => {
  const s = G.amend(start([[1, 2]]), { bones: 50, yardDice: [2, 2] });
  const e = event('chew-over-99', 'resource', null, null, { source: 'Chew', actualFilled: 0, rewardBones: 51, calculationSnapshot: { mode: 'chew', params: {} } });
  const after = G.settle(s, { event: e, bonesAfter: 101 });
  assert.equal(after.bones, 101);
  assert.deepEqual(after.yardDice, [2, 2]);
  assert.equal(after.records[0].beforeBoard.bones, 50);
  assert.equal(after.records[0].afterBoard.bones, 101);
  assert.deepEqual(G.restore(JSON.stringify(after)), after);
  assert.equal(G.amend(s, { bones: Number.MAX_SAFE_INTEGER }).bones, Number.MAX_SAFE_INTEGER);
  assert.throws(() => G.amend(s, { bones: Number.MAX_SAFE_INTEGER + 1 }), /安全整数/);
});

test('legacy complete but unscored dogs are still lost on a bust; scored dogs survive', () => {
  let s = start([[1]]); s = G.toggleSpot(s, 'dog-1', 0);
  s = G.addDog(G.addDog(s, [2]), [3, 4]);
  s = G.amend(s, { yardDice: [1, 6], bones: 8 });
  s = G.toggleSpot(s, s.cards[1].id, 0);
  s = G.toggleSpot(s, s.cards[2].id, 0);
  s = legacyDeferredScores(s, ['dog-2']);
  assert.equal(s.cards[1].scored, false);
  const before = G.clone(s);
  const result = G.bust(frozen(s), event('b1', 'bust', null, 5 / 6));
  assert.equal(result.yard, 0);
  assert.equal(result.bones, 8);
  assert.equal(result.cards.length, 3);
  assert.equal(result.cards[0].scored, true);
  assert.deepEqual(result.cards[0].filled, [true]);
  assert.deepEqual(result.cards[1].filled, [false]);
  assert.deepEqual(result.cards[2].filled, [false, false]);
  assert.deepEqual(result.records[0].beforeBoard, G.board(before));
  assert.deepEqual(result.records[0].afterBoard, G.board(result));
  assert.equal(result.revision, before.revision + 1);
  assert.deepEqual(G.summarize(result).filled, 0);
});

test('the final fill scores the whole group without changing probability or adding a turn', () => {
  let s = start([[1], [2]]);
  s = G.amend(s, { yardDice: [1, 6] });
  s = G.toggleSpot(s, s.cards[0].id, 0);
  const safe = settle(s, 's1', [ref(s, 1, 0)], 1, 1 / 6);
  assert.ok(safe.cards.every(c => c.filled.every(Boolean) && c.scored));
  assert.ok(safe.records[0].afterBoard.cards.every(c => c.scored));
  assert.equal(safe.records[0].scoringPolicy, 'all-dogs-automatic');
  assert.deepEqual(safe.records[0].autoScoredDogIds, ['dog-1', 'dog-2']);
  assert.equal(safe.records.length, 1); assert.equal(safe.moments.length, 0);
  assert.equal(safe.records[0].probability, 1 / 6);
  assert.equal(safe.revision, s.revision + 1); assert.equal(safe.yard, 7);
  assert.equal(G.canScore(s), false); assert.equal(G.canScore(safe), false);
  assert.deepEqual(G.needs(safe), [0, 0, 0, 0, 0, 0]);
  assert.throws(() => G.scoreDogs(safe), /所有狗狗/);
  const busted = G.bust(safe, event('b-after-score', 'bust', null, 0.1));
  assert.ok(busted.cards.every(c => c.scored && c.filled.every(Boolean)));
  const visuallyFull = G.toggleSpot(s, s.cards[1].id, 0);
  assert.equal(G.canScore(visuallyFull), false); assert.ok(visuallyFull.cards.every(c => c.scored));
  assert.equal(visuallyFull.revision, s.revision + 1);
});

test('rewards and resources preserve scores while an unknown final fill scores its completed group', () => {
  let partial = start([[1], [2]]);
  partial = G.toggleSpot(partial, partial.cards[0].id, 0);
  const full = G.toggleSpot(partial, partial.cards[1].id, 0);
  const cases = [
    { kind: 'reward', before: full, filled: [], yardAfter: 2, yardDiceAfter: [2], bonesAfter: 2,
      extra: { actualFilled: 0, rewardBones: 2, buriedFace: 2 }, scores: [true, true] },
    { kind: 'resource', before: legacyDeferredScores(full, ['dog-2']), filled: [], yardAfter: 0, yardDiceAfter: [], bonesAfter: 1,
      extra: { actualFilled: 0 }, scores: [true, false] },
    { kind: 'unknown', before: partial, filled: [ref(partial, 1, 0)], yardAfter: 0, yardDiceAfter: [], bonesAfter: 0,
      extra: { actualFilled: 1 }, scores: [true, true] }
  ];
  for (const scenario of cases) {
    const before = frozen(G.clone(scenario.before));
    const after = G.settle(before, {
      event: event('score-boundary-' + scenario.kind, scenario.kind, null, null, scenario.extra),
      filled: scenario.filled, yardDiceAfter: scenario.yardDiceAfter, bonesAfter: scenario.bonesAfter
    });
    assert.deepEqual(after.cards.map(c => c.scored), scenario.scores, scenario.kind);
    assert.ok(after.cards.every(c => c.filled.every(Boolean)), scenario.kind);
    assert.deepEqual(after.records[0].afterBoard.cards.map(c => c.scored), scenario.scores, scenario.kind);
    assert.equal(after.bones, scenario.bonesAfter); assert.equal(after.yard, scenario.yardAfter);
    assert.equal(after.records[0].actualFilled, scenario.filled.length);
  }
});

test('restore preserves complete unscored cards and scores already present in legacy saves', () => {
  const before = start([[3]]);
  const complete = legacyDeferredScores(settle(before, 'saved-last-fill', [ref(before, 0, 0)], 1, 1 / 6), ['dog-1']);
  const restored = G.restore(JSON.stringify(complete));
  assert.deepEqual(restored, complete);
  assert.equal(restored.cards[0].scored, false);
  // Older saved settlements could include an automatic score; its origin cannot be inferred.
  const legacy = G.clone(complete);
  legacy.cards[0].scored = true;
  legacy.records[0].afterBoard.cards[0].scored = true;
  const restoredLegacy = G.restore(JSON.stringify(legacy));
  assert.deepEqual(restoredLegacy, legacy);
  const afterBust = G.bust(restoredLegacy, event('legacy-bust', 'bust', null, 0.2));
  assert.equal(afterBust.cards[0].scored, true);
  assert.deepEqual(afterBust.cards[0].filled, [true]);
});

test('legacy scoreDogs rejects a partly full group and confirms old full saves', () => {
  let s = G.amend(start([[2], [3], [4, 4]]), { yardDice: [6] });
  s = G.toggleSpot(s, s.cards[0].id, 0);
  s = G.toggleSpot(s, s.cards[1].id, 0);
  s = G.toggleSpot(s, s.cards[2].id, 0);
  assert.equal(G.canScore(s), false); assert.throws(() => G.scoreDogs(s), /所有狗狗/);
  const full = G.clone(G.toggleSpot(s, s.cards[2].id, 1));
  full.cards.forEach(card => { card.scored = false; });
  assert.deepEqual(G.restore(JSON.stringify(full)), full);
  assert.equal(G.canScore(full), true);
  const result = G.scoreDogs(full);
  assert.deepEqual(result.cards.map(c => c.scored), [true, true, true]);
  assert.equal(result.yard, 6); assert.deepEqual(G.needs(result), [0, 0, 0, 0, 0, 0]);
  assert.throws(() => G.toggleSpot(result, result.cards[0].id, 0), /已记分/);
});

test('5+ probability remains the frozen aggregate even when the actual count is 6', () => {
  const s = start([[1, 1, 1, 1], [1, 1]]);
  const selected = s.cards.flatMap(c => c.faces.map((_, slot) => ({ dogId: c.id, slot })));
  const aggregate = 31 / 46656;
  const result = settle(s, 'over-five', selected, '5+', aggregate);
  assert.equal(result.records[0].actualFilled, 6);
  assert.equal(result.records[0].bucket, '5+');
  assert.equal(result.records[0].probability, aggregate);
  assert.notEqual(result.records[0].probability, 1 / 46656);
  assert.equal(G.summarize(result).title, '凤毛麟角');
  assert.match(G.summarize(result).description, /5 颗以上（实际 6 颗）/);
});

test('settlement metadata and before/after boards are deep immutable snapshots', () => {
  const s = start([[1, 2]]);
  const e = event('snapshot', 'fill', 1, 0.33333333333333);
  const result = G.settle(s, { event: e, filled: [ref(s, 0, 0)], yardDiceAfter: [4] });
  e.calculationSnapshot.distribution.fills[1] = 999;
  s.cards[0].faces[0] = 6;
  assert.equal(result.records[0].calculationSnapshot.distribution.fills[1], 0.2);
  assert.equal(result.records[0].beforeBoard.cards[0].faces[0], 1);
  result.cards[0].filled[1] = true;
  assert.equal(result.records[0].afterBoard.cards[0].filled[1], false);
  assert.equal(result.records[0].probability, 0.33333333333333);
});

test('duplicate event IDs and duplicated/invalid slot selections are rejected atomically', () => {
  const s = start([[1, 2, 3]]);
  const r = ref(s, 0, 0);
  assert.throws(() => settle(s, 'dup-slots', [r, r]), /重复/);
  assert.throws(() => settle(s, 'bad-slot', [ref(s, 0, 4)]), /超出/);
  assert.throws(() => settle(s, 'bad-count', [r], 2), /颗数/);
  const first = settle(s, 'once', [r]);
  assert.throws(() => G.bust(first, event('once', 'bust', null, 0.2)), /已经记录/);
  assert.equal(first.records.length, 1);
  assert.deepEqual(s.cards[0].filled, [false, false, false]);
});

test('old dice can be removed before placing new dice in the same slot', () => {
  let s = start([[4, 5]]);
  s = G.toggleSpot(s, s.cards[0].id, 0);
  const r = ref(s, 0, 0);
  const out = settle(s, 'replace', [r], 1, 0.4, { emptied: [r] });
  assert.deepEqual(out.cards[0].filled, [true, false]);
  assert.equal(out.records[0].actualFilled, 1);
  assert.deepEqual(out.records[0].removals, [r]);
  assert.throws(() => settle(s, 'remove-empty', [], 0, 0.5, { emptied: [ref(s, 0, 1)] }), /没有骰子/);
});

test('0 safe fills are recordable; zero probability never becomes a rarity award', () => {
  const s = start([[1, 2]]);
  const zero = settle(s, 'safe-zero', [], 0, 5 / 6, { yardDiceAfter: [6] });
  assert.equal(zero.records[0].actualFilled, 0);
  assert.equal(G.summarize(zero).title, '波澜不惊');
  const unmodelled = G.bust(s, event('external-bust', 'bust', null, 0));
  assert.equal(unmodelled.records[0].probability, null);
  assert.equal(G.summarize(unmodelled).title, null);
  assert.equal(G.summarize(unmodelled).highlight, null);
  assert.throws(() => G.bust(s, event('negative', 'bust', null, -0.1)), /概率/);
});

test('unknown and resource records require actual counts and cannot win a title', () => {
  const s = start([[1, 2]]);
  assert.throws(() => G.settle(s, { event: event('missing-count', 'unknown', null, 0.000001), yardDiceAfter: [] }), /实际填入/);
  const unknown = G.settle(s, { event: event('unknown', 'unknown', null, 0.000001, { actualFilled: 1 }), filled: [ref(s, 0, 0)], yardDiceAfter: [] });
  const resource = G.settle(unknown, { event: event('resource', 'resource', null, 0.0000001, { actualFilled: 0 }), filled: [], bonesAfter: 7 });
  assert.equal(G.summarize(resource).recorded, 2);
  assert.equal(G.summarize(resource).filled, 1);
  assert.equal(G.summarize(resource).title, null);
  assert.equal(resource.bones, 7);
});

test('random burial rewards can win a title without inflating filled dog spots', () => {
  const s = start([[1, 2]]);
  const reward = event('reward', 'reward', '5+', 0.001, { actualFilled: 0, rewardBones: 6, buriedFace: 6 });
  const result = G.settle(s, { event: reward, filled: [], yardDiceAfter: [6], bonesAfter: 6 });
  const summary = G.summarize(result);
  assert.equal(summary.filled, 0);
  assert.equal(summary.highlight.id, 'reward');
  assert.equal(summary.title, '凤毛麟角');
  assert.match(summary.description, /埋入 6 点骰子，获得 6 根骨头/);
  assert.deepEqual(result.cards[0].filled, [false, false]);
  assert.deepEqual(G.restore(JSON.stringify(result)), result);
  const noGain = G.settle(s, { event: event('no-gain', 'reward', 0, 0.01, { actualFilled: 0, rewardBones: 0, buriedFace: 1 }), filled: [], yardDiceAfter: [1], bonesAfter: 0 });
  assert.equal(G.summarize(noGain).title, '波澜不惊');
  for (const bad of [{ rewardBones: -1 }, { rewardBones: 1.5 }, { buriedFace: 0 }, { buriedFace: 7 }]) {
    assert.throws(() => G.settle(s, { event: { ...reward, ...bad }, filled: [], yardDiceAfter: [6] }), /骨头|骰面/);
  }
});

test('minimum positive probability selects the earliest tie, not the most flattering outcome', () => {
  let s = start([[1, 2, 3]]);
  s = G.bust(s, event('first', 'bust', null, 0.005));
  s = settle(s, 'equal', [ref(s, 0, 0)], 1, 0.005);
  assert.equal(G.summarize(s).highlight.id, 'first');
  assert.equal(G.summarize(s).title, '无妄之灾');
  s = settle(s, 'rarer', [ref(s, 0, 1)], 1, 0.0001);
  assert.equal(G.summarize(s).highlight.id, 'rarer');
});

test('card capacity counts scored cards; all public mutators return a new revision', () => {
  let s = start([[1], [2], [3], [4], [5], [6]]);
  for (let i = 0; i < 6; i++) s = G.toggleSpot(s, s.cards[i].id, 0);
  assert.equal(s.cards[0].scored, true);
  assert.throws(() => G.addDog(s, [1]), /最多 6/);
  const less = G.removeDog(s, s.cards[5].id);
  assert.equal(less.revision, s.revision + 1);
  assert.equal(less.cards.length, 5);
  const again = G.addDog(less, [6]);
  assert.equal(again.cards[5].id, 'dog-7');
  assert.throws(() => G.amend(s, { yard: 8 }), /Yard/);
  assert.throws(() => G.amend(s, { bones: Number.MAX_SAFE_INTEGER + 1 }), /骨头/);
  assert.throws(() => G.amend(s, { cards: [] }), /只能调整/);
});

test('ending and resuming preserves the same game and does not fabricate records', () => {
  const s = start([[1]]);
  const ended = G.endGame(s);
  assert.equal(ended.id, s.id);
  assert.ok(ended.endedAt >= ended.startedAt);
  assert.equal(ended.revision, s.revision + 1);
  assert.equal(G.summarize(ended).title, null);
  assert.throws(() => G.amend(ended, { yard: 1 }), /已结束/);
  const resumed = G.resumeGame(ended);
  assert.equal(resumed.endedAt, null);
  assert.equal(resumed.id, s.id);
  assert.equal(resumed.revision, ended.revision + 1);
  assert.deepEqual(resumed.records, []);
});

test('valid save restores independently, damaged schema/card/record data returns null', () => {
  const s = start([[1, 2]]);
  const good = settle(s, 'saved', [ref(s, 0, 0)], 1, 1 / 6);
  const recovered = G.restore(JSON.stringify(good));
  assert.deepEqual(recovered, good);
  recovered.cards[0].filled[0] = false;
  assert.equal(good.cards[0].filled[0], true);
  const corruptions = [
    x => { x.schema = 2; },
    x => { x.yard = 8; },
    x => { x.yardDice = [2]; },
    x => { x.records[0].afterBoard.yardDice = [7]; },
    x => { x.bones = -1; },
    x => { x.cards[0].faces.push(1, 2, 3); },
    x => { x.cards[0].faces[0] = 7; },
    x => { x.cards[0].filled = [true]; },
    x => { x.cards[0].filled[1] = 1; },
    x => { x.records.push(G.clone(x.records[0])); },
    x => { x.records[0].probability = 1.1; },
    x => { delete x.records[0].probability; },
    x => { x.records[0].placements[0].slot = 9; },
    x => { x.records[0].beforeBoard.cards[0].filled = []; },
    x => { x.records[0].actualFilled = 2; },
    x => { x.records[0].sequence = 0; },
    x => { x.nextEventId = 1; }
  ];
  for (const corrupt of corruptions) {
    const changed = G.clone(good); corrupt(changed);
    assert.equal(G.restore(JSON.stringify(changed)), null);
  }
  assert.equal(G.restore('{broken'), null);
  assert.equal(G.restore('null'), null);
  assert.equal(G.restore('{}'), null);
});

test('sparse arrays and a stale next dog ID cannot create a damaged game', () => {
  const s = G.newGame(1000);
  assert.throws(() => G.addDog(s, new Array(2)), /点面/);
  const two = start([[1], [2]]);
  const damaged = G.clone(two);
  damaged.cards.splice(0, 1);
  damaged.nextDogId = 1;
  assert.equal(G.restore(JSON.stringify(damaged)), null);
});

test('browser UMD exposes the same API without CommonJS', () => {
  const context = vm.createContext({});
  vm.runInContext(fs.readFileSync(path.join(__dirname, '../assets/game-model.js'), 'utf8'), context);
  assert.equal(typeof context.PipGame.newGame, 'function');
  assert.equal(context.PipGame.newGame(1000).schema, 1);
});

console.log('\n' + count + ' game-model scenarios passed.');

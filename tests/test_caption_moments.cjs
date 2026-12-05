'use strict';
const assert = require('node:assert/strict');
const G = require('../assets/game-model.js');
let count = 0;
function test(name, fn) { fn(); count += 1; console.log('PASS ' + name); }
function start(patterns = []) { return patterns.reduce((state, faces) => G.addDog(state, faces), G.newGame(1000)); }
function ref(state, dog, slot) { return { dogId: state.cards[dog].id, slot }; }
function event(id, mode, extra = {}) {
  return { id, kind: 'fill', bucket: 0, probability: 0.25, source: mode,
    calculationSnapshot: { mode, distribution: { fills: [0.25, 0.5], bust: 0.25 } }, ...extra };
}
function settle(state, id, mode, filled = [], extra = {}) {
  return G.settle(state, { event: event(id, mode, { bucket: filled.length, ...extra }), filled, yardDiceAfter: state.yardDice });
}
function freeze(value) { Object.freeze(value); Object.values(value).forEach(v => { if (v && typeof v === 'object') freeze(v); }); return value; }
function damaged(state, change) { const copy = G.clone(state); change(copy); assert.equal(G.restore(JSON.stringify(copy)), null); }
function legacyDeferredScores(state) {
  const legacy = G.clone(state);
  legacy.cards.forEach(card => { if (card.filled.every(Boolean)) card.scored = false; });
  delete legacy.records.at(-1).autoScoredDogIds; delete legacy.records.at(-1).scoringPolicy;
  legacy.records.at(-1).afterBoard.cards.forEach(card => { if (card.filled.every(Boolean)) card.scored = false; });
  assert.deepEqual(G.restore(JSON.stringify(legacy)), legacy);
  return legacy;
}

test('Trot freezes the actual move before rolling, preserving old faces and immutable undo', () => {
  const before = freeze(G.toggleSpot(start([[6, 5], [1, 2]]), 'dog-1', 0));
  const moved = G.prepareTrot(before, ref(before, 0, 0), ref(before, 1, 0));
  assert.deepEqual(before.cards.map(c => c.filled), [[true, false], [false, false]]);
  assert.deepEqual(moved.cards.map(c => c.filled), [[false, false], [true, false]]);
  assert.equal(moved.moments[0].kind, 'move');
  assert.deepEqual(moved.moments[0].details, { from: { dogId: 'dog-1', slot: 0, face: 6 }, to: { dogId: 'dog-2', slot: 0, face: 1 }, scoringPolicy: 'all-dogs-automatic', autoScoredDogIds: [] });
  const configured = G.amend(moved, { dice: 3, actionBones: 0 });
  assert.equal(configured.preparedAction.momentId, moved.moments[0].id);
  const result = settle(configured, 'trot-result', 'trot', [], { revision: 999, recordingFromStart: true });
  const record = result.records[0];
  assert.equal(record.probability, 0.25);
  assert.deepEqual(record.actionStartBoard, G.board(before));
  assert.deepEqual(record.beforeBoard, G.board(configured));
  assert.equal(record.actionPrelude.details.from.face, 6);
  assert.equal(record.revision, result.revision);
  assert.equal(record.recordingFromStart, false, 'caller cannot supply invented full-game evidence');
  assert.equal(result.preparedAction, null);
  assert.deepEqual(G.restore(JSON.stringify(result)), result);
  assert.deepEqual(G.restore(JSON.stringify(before)), before, 'whole-state undo also removes the unperformed move');
});

test('Trot rejects filled destinations, scored dogs, partial references and a second preparation', () => {
  let state = start([[1, 4], [2, 3]]);
  state = G.toggleSpot(state, 'dog-1', 0);
  assert.throws(() => G.prepareTrot(state, ref(state, 0, 0), ref(state, 0, 0)), /空位/);
  assert.throws(() => G.prepareTrot(state, null, ref(state, 1, 0)), /同时/);
  let scored = G.toggleSpot(G.toggleSpot(start([[1, 4]]), 'dog-1', 0), 'dog-1', 1);
  scored = G.addDog(scored, [2, 3]);
  assert.equal(scored.cards[0].scored, true);
  assert.throws(() => G.prepareTrot(scored, ref(scored, 0, 0), ref(scored, 1, 0)), /未计分/);
  const ready = G.prepareTrot(state, ref(state, 0, 0), ref(state, 1, 0));
  assert.throws(() => G.prepareTrot(ready, null, null), /请先完成 Trot 的投掷/);
  const skipped = G.prepareTrot(state, null, null);
  assert.equal(skipped.moments[0].kind, 'skip');
  assert.deepEqual(skipped.moments[0].beforeBoard, skipped.moments[0].afterBoard);
  assert.equal(settle(skipped, 'skip-trot', 'trot').records[0].actionPrelude.kind, 'skip');
});

test('Howl records the real new template, then attaches it to the following roll', () => {
  const before = freeze(start([[2]]));
  assert.throws(() => G.prepareHowl(before, null), /必须/);
  const drawn = G.prepareHowl(before, [1, 1, 6], 7);
  assert.equal(before.cards.length, 1);
  assert.deepEqual(drawn.moments[0].details, { dogId: 'dog-2', faces: [1, 1, 6], pose: 7 });
  const after = settle(drawn, 'howl-result', 'howl', [ref(drawn, 1, 0)]);
  assert.equal(after.records[0].actionStartBoard.cards.length, 1);
  assert.equal(after.records[0].beforeBoard.cards.length, 2);
  assert.equal(after.records[0].actionPrelude.kind, 'draw');
  assert.deepEqual(G.restore(JSON.stringify(after)), after);
  const full = start([[1], [2], [3], [4], [5], [6]]);
  assert.throws(() => G.prepareHowl(full, [1]), /最多 6/);
  const skipped = G.prepareHowl(full, null);
  assert.equal(skipped.moments[0].details.reason, 'six-dogs');
  assert.equal(settle(skipped, 'six-dog-howl', 'howl').records[0].actionPrelude.kind, 'skip');
});

test('historical group confirmation stores its exact moment and leaves Yard, evidence and undo intact', () => {
  let state = start([[1], [2]]);
  state = settle(state, 'filled', 'normal', [ref(state, 0, 0), ref(state, 1, 0)]);
  state = legacyDeferredScores(state);
  state = freeze(G.amend(state, { yardDice: [2, 3] }));
  const scored = G.scoreDogs(state);
  assert.deepEqual(scored.moments[0].details.dogIds, ['dog-1', 'dog-2']);
  assert.equal(scored.yard, 5); assert.deepEqual(scored.yardDice, [2, 3]);
  assert.deepEqual(scored.records, state.records);
  assert.equal(state.cards[0].scored, false);
  assert.deepEqual(G.restore(JSON.stringify(scored)), scored);
  damaged(scored, s => { s.moments[0].afterBoard.yard = 0; s.moments[0].afterBoard.yardDice = []; });
  damaged(scored, s => { s.moments[0].details.dogIds = ['dog-1']; });
});

test('the last manually filled slot records one replayable group score and keeps the correction boundary', () => {
  const first = G.toggleSpot(G.beginFullRecording(start([[1], [2]])), 'dog-1', 0);
  assert.equal(first.moments.length, 0);
  const scored = G.toggleSpot(first, 'dog-2', 0), moment = scored.moments[0];
  assert.equal(scored.revision, first.revision + 1); assert.equal(scored.records.length, 0);
  assert.equal(scored.moments.length, 1); assert.equal(scored.nextEventId, first.nextEventId);
  assert.equal(scored.recordingFromStart, false); assert.equal(scored.evidenceEpoch, first.evidenceEpoch + 1);
  assert.deepEqual(moment.beforeBoard, G.board(first)); assert.deepEqual(moment.afterBoard, G.board(scored));
  assert.deepEqual(moment.details, { scoringPolicy: 'all-dogs-automatic',
    finalPlacement: { dogId: 'dog-2', slot: 0 }, autoScoredDogIds: ['dog-1', 'dog-2'] });
  assert.deepEqual(G.restore(JSON.stringify(scored)), scored);
  assert.deepEqual(G.restore(JSON.stringify(first)), first, 'undo removes the final slot and its score moment together');
  damaged(scored, s => { delete s.moments[0].details.finalPlacement; });
  damaged(scored, s => { s.moments[0].details.finalPlacement.dogId = 'dog-1'; });
  damaged(scored, s => { s.moments[0].details.autoScoredDogIds = ['dog-2']; });
  damaged(scored, s => { s.moments[0].afterBoard.bones += 1; });
});

test('full recording requires an untouched opening and survives actual settlements and scores', () => {
  const initial = start([[1], [2]]);
  assert.equal(initial.recordingFromStart, false);
  let state = G.beginFullRecording(initial);
  state = G.amend(state, { dice: 4, actionBones: 0 });
  state = settle(state, 'opening', 'normal', [ref(state, 0, 0)]);
  assert.equal(state.records[0].recordingFromStart, true);
  assert.equal(state.cards[0].scored, false);
  state = G.addDog(state, [3]);
  state = G.bust(state, event('second', 'normal', { kind: 'bust', bucket: null }));
  assert.equal(state.recordingFromStart, true);
  assert.ok(state.records.every(r => r.recordingFromStart === true));
  assert.deepEqual(G.restore(JSON.stringify(state)), state);
  for (const changed of [G.amend(initial, { bones: 1 }), G.amend(initial, { yardDice: [1] }), G.toggleSpot(initial, 'dog-1', 0), state]) {
    assert.throws(() => G.beginFullRecording(changed), /开局/);
  }
});

test('manual board/resource corrections invalidate completeness and prepared actions; budgets do not', () => {
  let state = G.beginFullRecording(start([[1, 2]]));
  state = G.settle(state, { event: event('beg', 'beg', { kind: 'resource', bucket: null, probability: null, actualFilled: 0, rewardBones: 3 }), bonesAfter: 3 });
  const ready = G.prepareTrot(state, null, null);
  const configured = G.amend(ready, { actionBones: 2, dice: 5 });
  assert.equal(configured.recordingFromStart, true);
  assert.equal(configured.preparedAction.momentId, ready.preparedAction.momentId);
  assert.deepEqual(G.restore(JSON.stringify(configured)), configured);
  for (const changed of [G.amend(ready, { bones: 2 }), G.amend(ready, { yardDice: [1] }), G.toggleSpot(ready, 'dog-1', 0), G.removeDog(ready, 'dog-1')]) {
    assert.equal(changed.recordingFromStart, false);
    assert.equal(changed.preparedAction, null);
  }
  assert.equal(G.amend(ready, { bones: 3 }).recordingFromStart, true, 'entering the same stock does not change the board');
  assert.throws(() => settle(ready, 'different-action', 'normal'), /请先完成 Trot 的投掷/);
  assert.equal(ready.bones, 3);
  assert.equal(ready.preparedAction.momentId, configured.preparedAction.momentId);
  const corrected = G.amend(ready, { bones: 2 });
  assert.equal(corrected.preparedAction, null, 'a real stock correction invalidates the prior preparation');
  const other = settle(corrected, 'after-correction', 'normal');
  assert.equal(other.recordingFromStart, false);
  assert.ok(!Object.hasOwn(other.records.at(-1), 'actionPrelude'));
});

test('legacy schema 1 gets only live defaults; historical records gain no new evidence', () => {
  const legacy = settle(start([[1]]), 'legacy', 'normal');
  delete legacy.moments; delete legacy.preparedAction; delete legacy.recordingFromStart;
  delete legacy.evidenceEpoch;
  legacy.records.forEach(r => { delete r.revision; delete r.recordingFromStart; delete r.evidenceEpoch; });
  const priorRecords = JSON.stringify(legacy.records);
  const restored = G.restore(JSON.stringify(legacy));
  assert.deepEqual(restored.moments, []); assert.equal(restored.preparedAction, null); assert.equal(restored.recordingFromStart, false);
  assert.equal(restored.evidenceEpoch, 0);
  assert.equal(JSON.stringify(restored.records), priorRecords);
  damaged(restored, s => { s.recordingFromStart = true; });
  const withoutRealPrelude = settle(start([[1]]), 'fake-ui-prelude', 'trot', [], { actionPrelude: { imaginary: true }, actionStartBoard: {} });
  assert.ok(!Object.hasOwn(withoutRealPrelude.records[0], 'actionPrelude'));
  assert.ok(!Object.hasOwn(withoutRealPrelude.records[0], 'actionStartBoard'));
});

test('restoration rejects forged move/draw/skip facts and mismatched consumed preludes', () => {
  const initial = G.toggleSpot(start([[6, 5], [1]]), 'dog-1', 0);
  const moved = G.prepareTrot(initial, ref(initial, 0, 0), ref(initial, 1, 0));
  damaged(moved, s => { s.moments[0].details.from.face = 2; });
  damaged(moved, s => { s.moments[0].afterBoard.cards[0].filled[0] = true; });
  damaged(moved, s => { s.preparedAction.details.to.face = 6; });
  damaged(moved, s => { s.cards[1].filled[0] = false; });
  damaged(moved, s => { s.moments.push(G.clone(s.moments[0])); });
  const after = settle(moved, 'moved-result', 'trot');
  damaged(after, s => { s.records[0].actionPrelude.details.from.face = 3; });
  damaged(after, s => { s.records[0].calculationSnapshot.mode = 'normal'; });
  damaged(after, s => { s.records[0].actionStartBoard.cards[0].filled[0] = false; });
  damaged(after, s => { s.records[0].revision = s.moments[0].revision; });
  damaged(after, s => { s.preparedAction = G.clone(s.records[0].actionPrelude); });
  const drawn = G.prepareHowl(start([[1]]), [2, 3]);
  damaged(drawn, s => { s.moments[0].afterBoard.cards[1].filled[0] = true; });
  damaged(drawn, s => { s.moments[0].details.dogId = 'dog-1'; });
  const skipped = G.prepareHowl(start([[1], [2], [3], [4], [5], [6]]), null);
  damaged(skipped, s => { s.moments[0].beforeBoard.cards.pop(); });
});

test('manual stock changes break evidence even when the value is changed back', () => {
  let state = G.amend(start([[1]]), { bones: 3 });
  state = settle(state, 'chain-first', 'normal', [], { evidenceEpoch: 999 });
  const first = state.records[0];
  assert.equal(first.evidenceEpoch, 1, 'the model overrides caller-provided epoch');
  const undo = freeze(G.clone(state));
  state = G.amend(state, { bones: 4 });
  state = G.amend(state, { bones: 3 });
  state = settle(state, 'chain-after-corrections', 'normal');
  assert.deepEqual(state.records[1].beforeBoard, first.afterBoard, 'the visible board really returned to the same values');
  assert.equal(state.records[1].evidenceEpoch, first.evidenceEpoch + 2);
  assert.equal(G.restore(JSON.stringify(undo)).evidenceEpoch, first.evidenceEpoch, 'whole-state undo restores the earlier evidence boundary');
  assert.deepEqual(G.restore(JSON.stringify(state)), state);
});

test('ordinary parameters, preparation, scoring and replacement dogs do not break evidence', () => {
  let state = G.beginFullRecording(start([[1], [2]]));
  state = settle(state, 'same-epoch-first', 'normal', [ref(state, 0, 0), ref(state, 1, 0)]);
  assert.equal(state.cards[0].scored, true);
  assert.equal(state.moments.length, 0, 'automatic group scoring shares the settlement');
  state = G.addDog(state, [3]);
  state = G.amend(state, { dice: 3, actionBones: 0, bones: 0 });
  state = G.prepareTrot(state, null, null);
  state = settle(state, 'same-epoch-trot', 'trot');
  state = G.prepareHowl(state, [4]);
  state = settle(state, 'same-epoch-howl', 'howl');
  assert.deepEqual(state.records.map(r => r.evidenceEpoch), [0, 0, 0]);
  assert.equal(state.evidenceEpoch, 0);
  assert.equal(state.recordingFromStart, true);
  assert.equal(G.toggleSpot(state, 'dog-3', 0).evidenceEpoch, 1);
  assert.equal(G.removeDog(state, 'dog-2').evidenceEpoch, 1);
  assert.equal(G.amend(state, { yardDice: [1] }).evidenceEpoch, 1);
  for (const value of [-1, 0.5, '0', null]) {
    damaged(state, s => { s.evidenceEpoch = value; });
    damaged(state, s => { s.records[0].evidenceEpoch = value; });
  }
});

console.log('\n' + count + ' caption-moment scenarios passed.');

/* Pip & Paw: immutable board and current-game settlement model. */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipGame = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const MAX_CARDS = 6;
  const MAX_SPOTS = 4;
  const MAX_RESOURCE = Number.MAX_SAFE_INTEGER;
  const MAX_RECORDS = 2000;
  const MAX_MOMENTS = MAX_RECORDS * 2 + MAX_CARDS;
  const MAX_TEXT = 512;
  const CONFIRMED_SCORING_POLICY = 'all-dogs-confirmed';
  const SCORING_POLICY = 'all-dogs-automatic';
  const KINDS = new Set(['fill', 'bust', 'reward', 'resource', 'unknown']);
  const clone = value => copy(value, 0, new Set());

  function error(message) { throw new Error(message); }
  function plain(value) {
    if (!value || Object.prototype.toString.call(value) !== '[object Object]') return false;
    const proto = Object.getPrototypeOf(value);
    return proto === Object.prototype || proto === null;
  }
  function copy(value, depth, seen) {
    if (depth > 40) error('保存的数据层级过深。');
    if (value === null || typeof value === 'string' || typeof value === 'boolean' || value === undefined) return value;
    if (typeof value === 'number') {
      if (!Number.isFinite(value)) error('数据中含有无效数字。');
      return value;
    }
    if (!Array.isArray(value) && !plain(value)) error('只能保存普通对象和数组。');
    if (seen.has(value)) error('数据中不能包含循环引用。');
    seen.add(value);
    const out = Array.isArray(value) ? [] : {};
    for (const key of Object.keys(value)) {
      Object.defineProperty(out, key, { value: copy(value[key], depth + 1, seen), writable: true, configurable: true, enumerable: true });
    }
    seen.delete(value);
    return out;
  }
  function integer(value, min, max, message) {
    if (!Number.isSafeInteger(value) || value < min || value > max) error(message);
    return value;
  }
  function text(value, message) {
    if (typeof value !== 'string' || !value.trim() || value.length > MAX_TEXT) error(message);
    return value;
  }
  function timestamp(value, message) { return integer(value, 0, Number.MAX_SAFE_INTEGER - 1, message); }
  function facesValid(faces) {
    if (!Array.isArray(faces) || faces.length < 1 || faces.length > MAX_SPOTS) error('每张狗牌请选择 1–4 个点面。');
    for (let i = 0; i < faces.length; i++) integer(faces[i], 1, 6, '骰子点面必须是 1–6。');
  }
  function yardDiceTotal(dice, allowBust = false, maxDice = 7) {
    if (!Array.isArray(dice) || dice.length > maxDice) error('请记录庭院里实际的骰子，最多 ' + maxDice + ' 颗。');
    let total = 0;
    for (let i = 0; i < dice.length; i++) total += integer(dice[i], 1, 6, '庭院骰面必须是 1–6。');
    if (!allowBust && total > 7) error('安全庭院的总点数不能超过 7；超过时请记录 BUST。');
    return total;
  }
  function knownYardDice(value) {
    if (Object.prototype.hasOwnProperty.call(value, 'yardDice')) return value.yardDice;
    return value.yard === 0 ? [] : null;
  }
  function sameDice(a, b) {
    const left = a.slice().sort((x, y) => x - y), right = b.slice().sort((x, y) => x - y);
    return left.length === right.length && left.every((face, i) => face === right[i]);
  }
  function cardsValid(cards) {
    if (!Array.isArray(cards) || cards.length > MAX_CARDS) error('已记分和未记分的狗牌合计最多 6 张。');
    const ids = new Set();
    for (const card of cards) {
      if (!plain(card)) error('狗牌数据不完整。');
      text(card.id, '狗牌缺少有效编号。');
      if (ids.has(card.id)) error('狗牌编号不能重复。');
      ids.add(card.id);
      facesValid(card.faces);
      if (!Array.isArray(card.filled) || card.filled.length !== card.faces.length || Array.from(card.filled).some(v => typeof v !== 'boolean')) error('狗牌的已填状态与点面不一致。');
      if (typeof card.scored !== 'boolean') error('狗牌的记分状态无效。');
      if (card.scored && !card.filled.every(Boolean)) error('已记分的狗牌必须完整。');
      integer(card.pose, 0, Number.MAX_SAFE_INTEGER - 1, '狗狗姿态编号无效。');
    }
  }
  function boardValid(value) {
    if (!plain(value)) error('桌面数据不完整。');
    cardsValid(value.cards);
    integer(value.yard, 0, 7, 'Yard 必须在 0–7 点之间。');
    // Missing faces belong to legacy snapshots. Null explicitly preserves an
    // unknown composition; a positive total never invents one or more dice.
    if (Object.prototype.hasOwnProperty.call(value, 'yardDice') && value.yardDice !== null && yardDiceTotal(value.yardDice) !== value.yard) error('庭院骰面与总点数不一致。');
    integer(value.dice, 1, 12, '骰子数量必须在 1–12 颗之间。');
    integer(value.bones, 0, MAX_RESOURCE, '骨头数量必须是非负安全整数。');
    // Old record snapshots did not distinguish the pool from an action budget.
    // Preserve that absence; a present budget must always fit its own pool.
    if (Object.prototype.hasOwnProperty.call(value, 'actionBones')) integer(value.actionBones, 0, value.bones, '本次用骨数量必须是非负安全整数，且不能超过骨头池库存。');
  }
  function equal(a, b) {
    if (a === b) return true;
    if (!a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return false;
    const keys = Object.keys(a), other = Object.keys(b);
    return keys.length === other.length && keys.every(key => Object.prototype.hasOwnProperty.call(b, key) && equal(a[key], b[key]));
  }
  function sameBoard(a, b, ignoreParameters = false) {
    const left = board(a), right = board(b);
    if (ignoreParameters) {
      delete left.dice; delete right.dice;
      delete left.actionBones; delete right.actionBones;
    }
    return equal(left, right);
  }
  function scoreCompleted(cards) {
    const dogIds = [];
    for (const card of cards) {
      if (!card.scored && card.filled.every(Boolean)) {
        card.scored = true; dogIds.push(card.id);
      }
    }
    return dogIds;
  }
  function scoreFullGroup(cards) {
    return cards.some(card => !card.scored) && cards.every(card => card.scored || card.filled.every(Boolean))
      ? scoreCompleted(cards) : [];
  }
  function placementScoreValid(before, after, dogIds, placements, removals, policy = null) {
    if (dogIds !== null && (!Array.isArray(dogIds) || dogIds.length > MAX_CARDS ||
        dogIds.some(id => typeof id !== 'string') || new Set(dogIds).size !== dogIds.length)) error('自动计分记录无效。');
    const expected = clone(before);
    for (const [refs, value] of [[removals, false], [placements, true]]) {
      for (const ref of refs) {
        const card = referenceValid(ref, expected);
        if (card.scored || card.filled[ref.slot] === value) error('自动计分的填格记录与桌面不一致。');
        card.filled[ref.slot] = value;
      }
    }
    // Older records keep their original scoring contract. New placements score
    // only the entire full group, as part of this same board transition.
    if (dogIds !== null) {
      const completed = policy === SCORING_POLICY
        ? (placements.length ? scoreFullGroup(expected) : []) : scoreCompleted(expected);
      if (!equal(dogIds, completed)) error('自动计分必须对应本次填满的全部狗狗。');
    }
    if (!equal(expected, after)) error('填格结算与实际计分状态不一致。');
  }
  // A moment records a real non-random board operation. Its exact before/after
  // transition is checked again on restore; captions cannot turn a label into
  // evidence of a move, draw or score that the saved board does not support.
  function momentValid(moment) {
    if (!plain(moment)) error('行动经过不完整。');
    text(moment.id, '行动经过缺少编号。');
    integer(moment.revision, 1, Number.MAX_SAFE_INTEGER - 1, '行动经过版本无效。');
    timestamp(moment.createdAt, '行动经过时间无效。');
    boardValid(moment.beforeBoard); boardValid(moment.afterBoard);
    if (!plain(moment.details)) error('行动经过缺少实际操作。');
    const expected = board(moment.beforeBoard), details = moment.details;
    const hasPolicy = Object.prototype.hasOwnProperty.call(details, 'scoringPolicy');
    const confirmedPolicy = hasPolicy && details.scoringPolicy === CONFIRMED_SCORING_POLICY;
    const automaticPolicy = hasPolicy && details.scoringPolicy === SCORING_POLICY;
    if (hasPolicy && ((!confirmedPolicy && !automaticPolicy) || !['score', 'move'].includes(moment.kind) ||
        (confirmedPolicy && Object.prototype.hasOwnProperty.call(details, 'autoScoredDogIds')) ||
        (automaticPolicy && !Array.isArray(details.autoScoredDogIds)))) error('计分方式与行动经过不一致。');
    if (moment.kind === 'score' && moment.mode === 'score') {
      if (automaticPolicy) {
        const target = referenceValid(details.finalPlacement, expected.cards);
        if (target.scored || target.filled[details.finalPlacement.slot]) error('自动计分必须由真实的最后一个空位触发。');
        target.filled[details.finalPlacement.slot] = true;
        const completed = scoreFullGroup(expected.cards);
        if (!completed.length || !equal(details.autoScoredDogIds, completed)) error('自动计分经过必须对应本次填满的全部狗狗。');
      } else {
        const completed = expected.cards.filter(c => !c.scored && c.filled.every(Boolean));
        if (!completed.length || !equal(details.dogIds, completed.map(c => c.id))) error('计分经过必须对应全部已填满的未计分狗牌。');
        if (confirmedPolicy && !expected.cards.every(c => c.scored || c.filled.every(Boolean))) error('所有狗狗填满后才能确认计分。');
        completed.forEach(c => { c.scored = true; });
      }
    } else if (moment.kind === 'move' && moment.mode === 'trot') {
      const from = referenceValid(details.from, expected.cards), to = referenceValid(details.to, expected.cards);
      if (from.scored || to.scored || !from.filled[details.from.slot] || to.filled[details.to.slot]) error('Trot 必须从未计分狗牌的实骰移到自己的空位。');
      if (details.from.face !== from.faces[details.from.slot] || details.to.face !== to.faces[details.to.slot]) error('Trot 经过中的原点数与狗牌不符。');
      from.filled[details.from.slot] = false; to.filled[details.to.slot] = true;
      if (Object.prototype.hasOwnProperty.call(details, 'autoScoredDogIds')) {
        const completed = automaticPolicy ? scoreFullGroup(expected.cards) : scoreCompleted(expected.cards);
        if (!equal(details.autoScoredDogIds, completed)) error('Trot 自动计分与本次移骰不一致。');
      }
    } else if (moment.kind === 'draw' && ['howl', 'refill'].includes(moment.mode)) {
      if (expected.cards.length >= MAX_CARDS) error('已有六张狗牌时不能再摸牌。');
      text(details.dogId, '摸牌经过缺少狗牌编号。');
      if (expected.cards.some(c => c.id === details.dogId)) error('摸到的新狗牌不能覆盖已有狗牌。');
      facesValid(details.faces);
      integer(details.pose, 0, Number.MAX_SAFE_INTEGER - 1, '狗狗姿态编号无效。');
      expected.cards.push({ id: details.dogId, faces: details.faces.slice(), filled: details.faces.map(() => false), scored: false, pose: details.pose });
    } else if (moment.kind === 'skip' && moment.mode === 'trot') {
      if (details.reason !== 'chosen-not-to-move') error('请明确记录 Trot 选择不移动。');
    } else if (moment.kind === 'skip' && moment.mode === 'howl') {
      if (expected.cards.length !== MAX_CARDS || details.reason !== 'six-dogs') error('Howl 只有已有六张狗牌时才能跳过摸牌。');
    } else if (moment.kind === 'stop' && ['walk', 'run', 'chase', 'rollover', 'bolt'].includes(moment.mode)) {
      text(details.fromRecordId, '停手缺少已完成批次。');
      text(details.rootRecordId, '停手缺少原行动。');
      integer(details.end, 1, 12, '停手批次无效。');
      integer(details.evidenceEpoch, 0, Number.MAX_SAFE_INTEGER - 1, '停手的连续证据编号无效。');
      if (details.reason !== 'optional-after-batch' || !Array.isArray(details.stages) ||
          details.end >= details.stages.length || !plain(details.choice)) error('停手必须接在已完成的可选批次后。');
      expected.actionBones = 0;
    } else error('无法识别这个行动经过。');
    if (!sameBoard(expected, moment.afterBoard)) error('行动经过与操作后的桌面不一致。');
    return moment;
  }
  function momentData(value) {
    return { id: value.id, kind: value.kind, mode: value.mode, createdAt: value.createdAt, revision: value.revision, beforeBoard: value.beforeBoard, afterBoard: value.afterBoard, details: value.details };
  }
  function preparationValid(prepared, moments) {
    if (!plain(prepared) || !['trot', 'howl'].includes(prepared.mode)) error('前置行动记录无效。');
    text(prepared.momentId, '前置行动缺少经过编号。');
    momentValid(prepared);
    const original = moments.find(m => m.id === prepared.momentId);
    if (!original || prepared.id !== prepared.momentId || !equal(momentData(prepared), momentData(original))) error('前置行动与本局实际经过不一致。');
  }
  function probability(value) {
    if (value === null || value === undefined || value === 0) return null;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) error('结算概率必须在 0–100% 之间。');
    return value;
  }
  function bucketValid(bucket, actual) {
    if (bucket === '5+') {
      if (actual < 5) error('选择 5 颗以上时，至少要填入 5 颗。');
    } else {
      integer(bucket, 0, 4, '请选择 0、1、2、3、4 或 5 颗以上。');
      if (actual !== bucket) error('实际填入颗数与所选结果不一致。');
    }
  }
  function rewardValid(event) {
    if (event.actualFilled !== 0) error('埋骰奖励不能同时记作填入狗牌。');
    integer(event.rewardBones, 0, MAX_RESOURCE, '实际获得的骨头数量无效。');
    integer(event.buriedFace, 1, 6, '埋入的骰面必须是 1–6。');
  }
  function referenceValid(ref, cards) {
    if (!plain(ref)) error('点面位置无效。');
    text(ref.dogId, '点面缺少狗牌编号。');
    const card = cards.find(c => c.id === ref.dogId);
    if (!card) error('找不到这张狗牌。');
    integer(ref.slot, 0, card.faces.length - 1, '点面位置超出狗牌范围。');
    return card;
  }
  function refsValid(refs, cards) {
    if (!Array.isArray(refs) || refs.length > MAX_CARDS * MAX_SPOTS) error('本次点面选择无效。');
    const seen = new Set();
    for (const ref of refs) {
      referenceValid(ref, cards);
      const key = ref.dogId + ':' + ref.slot;
      if (seen.has(key)) error('同一个点面不能重复选择。');
      seen.add(key);
    }
  }
  function burialSnapshotValid(record) {
    if (Object.prototype.hasOwnProperty.call(record, 'attemptedYardDice')) {
      // A safe seven-die yard plus a twelve-die batch can exist only as the
      // transient cause of BUST, never as the stored board after settlement.
      if (record.kind !== 'bust' || yardDiceTotal(record.attemptedYardDice, true, 19) <= 7) error('BUST 前的实际庭院总点数必须超过 7。');
    }
    const hasBase = Object.prototype.hasOwnProperty.call(record, 'yardBaseDice');
    const hasBurials = Object.prototype.hasOwnProperty.call(record, 'buriedDice');
    if (!hasBase && !hasBurials) return;
    if (record.kind === 'bust') error('BUST 后清空的庭院不能当作本次埋骰记录。');
    if (!hasBase || !hasBurials) error('本次埋骰记录缺少前置庭院或新增骰面。');
    yardDiceTotal(record.yardBaseDice); yardDiceTotal(record.buriedDice);
    const after = knownYardDice(record.afterBoard);
    if (!Array.isArray(after) || !sameDice(record.yardBaseDice.concat(record.buriedDice), after)) error('本次埋骰与结算后的庭院不一致。');
  }
  function recordValid(record) {
    if (!plain(record)) error('结算记录不完整。');
    text(record.id, '结算记录缺少编号。');
    integer(record.sequence, 1, Number.MAX_SAFE_INTEGER - 1, '结算顺序无效。');
    if (!KINDS.has(record.kind)) error('结算类型无效。');
    if (!Object.prototype.hasOwnProperty.call(record, 'probability')) error('结算记录缺少概率字段。');
    probability(record.probability);
    if (record.probabilityScope === 'planned-outcome' && record.planProbability !== null &&
        (typeof record.planProbability !== 'number' || !Number.isFinite(record.planProbability) ||
         record.planProbability < 0 || record.planProbability > 1)) error('方案概率必须是 0–100% 之间的数值，或明确记为暂无概率。');
    integer(record.actualFilled, 0, MAX_CARDS * MAX_SPOTS, '实际填入颗数无效。');
    if (record.kind === 'fill') bucketValid(record.bucket, record.actualFilled);
    if (record.kind === 'bust' && record.actualFilled !== 0) error('爆掉不能保留本次填入颗数。');
    if (record.kind === 'reward') rewardValid(record);
    timestamp(record.createdAt, '结算时间无效。');
    boardValid(record.beforeBoard);
    boardValid(record.afterBoard);
    const chainCost = record.calculationSnapshot?.costPlan;
    if (['sequence-checkpoint','sequence-terminal'].includes(chainCost?.costPolicy)) {
      const chain = record.calculationSnapshot.chain, before = record.beforeBoard, after = record.afterBoard;
      const checkpoint = chainCost.costPolicy === 'sequence-checkpoint';
      if (!chain || chain.version !== 1 || !Array.isArray(chain.stages) || !chain.stages.length || chain.stages.length > 12 ||
          chain.stages.some(n => !Number.isSafeInteger(n) || n < 1 || n > 12) ||
          !Number.isSafeInteger(chain.start) || !Number.isSafeInteger(chain.end) || chain.start < 0 || chain.end <= chain.start || chain.end > chain.stages.length ||
          (checkpoint ? record.kind !== 'unknown' || chain.end >= chain.stages.length || after.cards.length >= 6 : record.kind !== 'fill' || after.cards.length !== 6) ||
          !Number.isSafeInteger(chainCost.spent) || chainCost.spent < 0 || chainCost.spent > before.actionBones ||
          chainCost.budget !== before.actionBones || chainCost.declaredSpend !== before.actionBones || record.bonesSpent !== chainCost.spent ||
          chainCost.poolBefore !== before.bones || chainCost.remaining !== before.bones - chainCost.spent || after.bones !== chainCost.remaining ||
          after.actionBones !== (checkpoint ? chainCost.budget - chainCost.spent : 0) ||
          !after.cards.every(card => card.scored) || record.actualFilled < 1 || record.actualFilled !== needs(before).reduce((sum,n) => sum+n,0)) error('连续行动节点与实际阶段、计分或用骨不一致。');
    }
    if (chainCost?.costPolicy === 'pre-roll-terminal') {
      const snapshot = record.calculationSnapshot, before = record.beforeBoard, after = record.afterBoard;
      const ref = record.placements?.[0], card = before.cards.find(card => card.id === ref?.dogId);
      if (record.kind !== 'fill' || record.bucket !== 1 || record.actualFilled !== 1 ||
          record.probability !== null || record.planProbability !== null || record.bonesSpent !== 0 ||
          snapshot.mode !== 'retrieve' || snapshot.params?.retrieveStage === 'roll' ||
          snapshot.distribution?.preRollTerminal !== true || snapshot.distribution?.preRollScore !== true ||
          snapshot.distribution.bust !== 0 || snapshot.distribution.unknown !== 0 ||
          !Array.isArray(snapshot.distribution.fills) || snapshot.distribution.fills[1] !== 1 ||
          snapshot.distribution.fills.some((value,index) => value !== (index === 1 ? 1 : 0)) ||
          before.cards.length !== MAX_CARDS || after.cards.length !== MAX_CARDS || !after.cards.every(card => card.scored) ||
          needs(before).reduce((sum,n) => sum+n,0) !== 1 || record.placements?.length !== 1 || record.removals?.length !== 0 ||
          !card || card.scored || card.filled[ref.slot] || card.faces[ref.slot] !== snapshot.params.top ||
          record.scoringPolicy !== SCORING_POLICY || after.actionBones !== 0 || after.bones !== before.bones ||
          before.yard !== after.yard || !Array.isArray(before.yardDice) || !Array.isArray(after.yardDice) ||
          !sameDice(before.yardDice, after.yardDice) ||
          snapshot.bones !== before.actionBones || snapshot.boneStock !== before.bones ||
          chainCost.budget !== before.actionBones || chainCost.declaredSpend !== before.actionBones || chainCost.spent !== 0 ||
          chainCost.poolBefore !== before.bones || chainCost.remaining !== before.bones) error('固定骰终点与实际填位、计分或用骨不一致。');
    }
    burialSnapshotValid(record);
    refsValid(record.placements, record.beforeBoard.cards);
    refsValid(record.removals, record.beforeBoard.cards);
    if (Object.prototype.hasOwnProperty.call(record, 'scoringPolicy')) {
      const automatic = record.scoringPolicy === SCORING_POLICY, confirmed = record.scoringPolicy === CONFIRMED_SCORING_POLICY;
      if ((!automatic && !confirmed) || !['fill', 'reward', 'unknown'].includes(record.kind) ||
          (confirmed && Object.prototype.hasOwnProperty.call(record, 'autoScoredDogIds')) ||
          (automatic && !Array.isArray(record.autoScoredDogIds))) error('填格记录的计分方式无效。');
      placementScoreValid(record.beforeBoard.cards, record.afterBoard.cards, automatic ? record.autoScoredDogIds : null,
        record.placements, record.removals, record.scoringPolicy);
    } else if (Object.prototype.hasOwnProperty.call(record, 'autoScoredDogIds')) {
      if (!['fill', 'reward', 'unknown'].includes(record.kind)) error('只有填格结算可以包含自动计分。');
      placementScoreValid(record.beforeBoard.cards, record.afterBoard.cards, record.autoScoredDogIds, record.placements, record.removals);
    }
    if (record.kind !== 'bust' && record.placements.length !== record.actualFilled) error('结算点面与实际颗数不一致。');
    if (record.kind === 'bust' && (record.afterBoard.yard !== 0 || record.afterBoard.cards.some(c => !c.scored && c.filled.some(Boolean)))) error('爆掉后的桌面状态无效。');
    if (record.source === undefined || record.calculationSnapshot === undefined) error('结算记录缺少计算快照。');
    const hasRevision = Object.prototype.hasOwnProperty.call(record, 'revision');
    const hasRecording = Object.prototype.hasOwnProperty.call(record, 'recordingFromStart');
    if (hasRevision !== hasRecording) error('结算记录缺少完整记录的版本依据。');
    if (hasRevision) {
      integer(record.revision, 1, Number.MAX_SAFE_INTEGER - 1, '结算记录版本无效。');
      if (typeof record.recordingFromStart !== 'boolean') error('结算记录的完整记录状态无效。');
    }
    if (Object.prototype.hasOwnProperty.call(record, 'evidenceEpoch')) integer(record.evidenceEpoch, 0, Number.MAX_SAFE_INTEGER - 1, '结算记录的连续证据编号无效。');
    if (Object.prototype.hasOwnProperty.call(record, 'actionPrelude')) {
      const prelude = record.actionPrelude;
      momentValid(prelude);
      if (!hasRevision || record.revision <= prelude.revision || record.createdAt < prelude.createdAt ||
          !plain(record.calculationSnapshot) || record.calculationSnapshot.mode !== prelude.mode ||
          !['trot', 'howl'].includes(prelude.mode) ||
          !sameBoard(prelude.afterBoard, record.beforeBoard, true) ||
          !Object.prototype.hasOwnProperty.call(record, 'actionStartBoard') ||
          !sameBoard(prelude.beforeBoard, record.actionStartBoard)) error('前置行动与这次投掷的桌面不一致。');
    } else if (Object.prototype.hasOwnProperty.call(record, 'actionStartBoard')) error('行动开始桌面缺少前置行动依据。');
  }
  function valid(state) {
    if (!plain(state) || state.schema !== 1) error('无法识别这个版本的对局数据。');
    text(state.id, '对局缺少有效编号。');
    timestamp(state.startedAt, '对局开始时间无效。');
    if (state.endedAt !== null) {
      timestamp(state.endedAt, '对局结束时间无效。');
      if (state.endedAt < state.startedAt) error('对局结束时间早于开始时间。');
    }
    integer(state.revision, 0, Number.MAX_SAFE_INTEGER - 1, '对局版本无效。');
    if (Object.prototype.hasOwnProperty.call(state, 'evidenceEpoch')) integer(state.evidenceEpoch, 0, Number.MAX_SAFE_INTEGER - 1, '对局连续证据编号无效。');
    integer(state.nextDogId, 1, Number.MAX_SAFE_INTEGER - 1, '下一张狗牌编号无效。');
    integer(state.nextEventId, 1, Number.MAX_SAFE_INTEGER - 1, '下一次结算编号无效。');
    boardValid(state);
    integer(state.actionBones, 0, state.bones, '本次用骨数量必须是非负安全整数，且不能超过骨头池库存。');
    if (state.cards.some(c => /^dog-\d+$/.test(c.id) && Number(c.id.slice(4)) >= state.nextDogId)) error('下一张狗牌编号与已有牌冲突。');
    if (!Array.isArray(state.records) || state.records.length > MAX_RECORDS) error('本局记录数量无效。');
    const ids = new Set();
    const operationRevisions = new Set();
    let sequence = 0;
    let recordRevision = 0;
    for (const record of state.records) {
      recordValid(record);
      if (ids.has(record.id)) error('结算记录编号不能重复。');
      ids.add(record.id);
      if (record.sequence <= sequence || record.sequence >= state.nextEventId) error('结算记录顺序无效。');
      sequence = record.sequence;
      if (record.createdAt < state.startedAt) error('结算时间早于本局开始。');
      if (Object.prototype.hasOwnProperty.call(record, 'revision')) {
        if (record.revision <= recordRevision || record.revision > state.revision) error('结算版本与本局顺序不一致。');
        recordRevision = record.revision; operationRevisions.add(record.revision);
      }
    }
    const moments = state.moments === undefined ? [] : state.moments;
    if (!Array.isArray(moments) || moments.length > MAX_MOMENTS) error('本局行动经过数量无效。');
    const momentIds = new Set();
    let momentRevision = 0;
    for (const moment of moments) {
      momentValid(moment);
      if (momentIds.has(moment.id) || ids.has(moment.id)) error('行动经过编号不能重复。');
      if (moment.revision <= momentRevision || moment.revision > state.revision || operationRevisions.has(moment.revision) || moment.createdAt < state.startedAt) error('行动经过与本局时间或版本不一致。');
      momentIds.add(moment.id); momentRevision = moment.revision;
      if (moment.kind === 'stop') {
        const before = { ...moment.beforeBoard, endedAt: null, preparedAction: null,
          evidenceEpoch: moment.details.evidenceEpoch,
          records: state.records.filter(record => record.revision < moment.revision),
          moments: moments.filter(item => item.revision < moment.revision) };
        const pending = pendingAction(before), details = moment.details;
        if (!pending || !pending.canStop || pending.refillRemaining || pending.mode !== moment.mode ||
            pending.recordId !== details.fromRecordId || pending.rootRecordId !== details.rootRecordId ||
            pending.end !== details.end || !equal(pending.stages, details.stages) || !equal(pending.choice, details.choice)) error('停手与本局实际完成的批次不一致。');
      }
    }
    const usedPreludes = new Set();
    for (const record of state.records) {
      if (!Object.prototype.hasOwnProperty.call(record, 'actionPrelude')) continue;
      preparationValid(record.actionPrelude, moments);
      if (usedPreludes.has(record.actionPrelude.momentId)) error('同一前置行动不能用于两次结算。');
      usedPreludes.add(record.actionPrelude.momentId);
    }
    if (state.preparedAction !== undefined && state.preparedAction !== null) {
      preparationValid(state.preparedAction, moments);
      if (usedPreludes.has(state.preparedAction.momentId) ||
          state.preparedAction.revision <= recordRevision ||
          !sameBoard(state.preparedAction.afterBoard, state, true)) error('前置行动已过期，请按当前桌面重新记录。');
    }
    if (state.recordingFromStart !== undefined && typeof state.recordingFromStart !== 'boolean') error('完整记录状态无效。');
    if (state.recordingFromStart === true) {
      if (state.records.some(record => record.recordingFromStart !== true)) error('旧记录不能补写成从开局完整记录。');
      const first = state.records[0];
      const opening = first ? (first.actionStartBoard || first.beforeBoard) : state;
      if (opening.yard !== 0 || opening.bones !== 0 || opening.cards.some(c => c.scored || c.filled.some(Boolean))) error('完整记录必须从尚未投掷、未计分的开局桌面开始。');
    }
    return state;
  }
  function editable(state) {
    valid(state);
    if (state.endedAt !== null) error('本局已结束，请先返回本局再调整。');
  }
  function actionable(state) {
    editable(state);
    if (state.cards.length === MAX_CARDS && state.cards.every(card => card.scored)) error('全部狗狗已记分，本局行动已完成。');
  }
  // Derive unfinished work from the actual checkpoint and its refill moments.
  // Changing a future budget or browsing another card does not execute a turn.
  function pendingAction(state) {
    const prepared = state?.preparedAction;
    if (prepared) {
      if (state.endedAt != null || prepared.revision <= (state.records?.at(-1)?.revision || 0) ||
          !sameBoard(prepared.afterBoard, state, true)) return null;
      try { preparationValid(prepared, state.moments || []); } catch { return null; }
      return { kind: 'preparation', mode: prepared.mode, recordId: prepared.momentId, rootRecordId: prepared.momentId,
        end: 0, stages: [prepared.mode === 'trot' ? 2 : 1], choice: {},
        refillTotal: 0, refillRemaining: 0, canStop: false };
    }
    const record = state?.records?.at(-1), snapshot = record?.calculationSnapshot, cost = snapshot?.costPlan;
    if (!record || record.kind !== 'unknown' || state.endedAt != null || state.preparedAction ||
        (record.evidenceEpoch || 0) !== (state.evidenceEpoch || 0) ||
        !['sequence-checkpoint', 'pre-roll-score'].includes(cost?.costPolicy)) return null;
    const before = record.beforeBoard, after = record.afterBoard, chain = snapshot.chain;
    if (!before || !after || !after.cards.length || after.cards.length >= MAX_CARDS || !after.cards.every(card => card.scored) ||
        record.scoringPolicy !== SCORING_POLICY || !Array.isArray(record.autoScoredDogIds) ||
        !equal(record.autoScoredDogIds, before.cards.filter(card => !card.scored).map(card => card.id))) return null;
    const retrieve = cost.costPolicy === 'pre-roll-score';
    if (retrieve) {
      const ref = record.placements?.[0], card = before.cards.find(card => card.id === ref?.dogId);
      if (snapshot.mode !== 'retrieve' || snapshot.params?.retrieveStage === 'roll' || record.actualFilled !== 1 ||
          record.placements.length !== 1 || record.removals.length || needs(before).reduce((a,b) => a+b,0) !== 1 ||
          !card || card.scored || card.filled[ref.slot] || card.faces[ref.slot] !== snapshot.params.top ||
          record.bonesSpent !== 0 || cost.spent !== 0 || before.bones !== after.bones ||
          before.yard !== after.yard || !Array.isArray(before.yardDice) || !Array.isArray(after.yardDice) ||
          !sameDice(before.yardDice, after.yardDice)) return null;
    } else if (!['walk', 'run', 'chase', 'rollover', 'bolt'].includes(snapshot.mode) ||
        !chain || chain.version !== 1 || !Number.isSafeInteger(chain.end) || !Number.isSafeInteger(chain.start) ||
        chain.start < 0 || chain.end <= chain.start || !Array.isArray(chain.stages) || chain.end >= chain.stages.length ||
        chain.stages.length > 12 || chain.stages.some(n => !Number.isSafeInteger(n) || n < 1 || n > 12) ||
        !plain(chain.choice) || typeof chain.rootRecordId !== 'string' ||
        (chain.start === 0 ? chain.rootRecordId !== record.id || chain.fromRecordId !== null :
          chain.fromRecordId !== state.records.at(-2)?.id || chain.rootRecordId !== state.records.at(-2)?.calculationSnapshot?.chain?.rootRecordId ||
          chain.start !== state.records.at(-2)?.calculationSnapshot?.chain?.end)) return null;
    let current = after, drawn = 0;
    for (const moment of (state.moments || []).filter(item => item.revision > record.revision)) {
      if (moment.kind !== 'draw' || moment.mode !== 'refill' || !sameBoard(current, moment.beforeBoard, true)) return null;
      // momentValid verifies the exact draw; keep its budget and stock intact.
      if (moment.afterBoard.actionBones !== moment.beforeBoard.actionBones) return null;
      current = moment.afterBoard; drawn += 1;
    }
    const refillTotal = Math.min(MAX_CARDS - after.cards.length, record.autoScoredDogIds.length);
    if (drawn > refillTotal || !sameBoard(current, state, true)) return null;
    const canStop = !retrieve && (snapshot.mode !== 'bolt' ||
      Number.isSafeInteger(chain.choice.boltSet) && chain.choice.boltSet - chain.end <= totalBonus(state));
    return { mode: snapshot.mode, recordId: record.id, rootRecordId: retrieve ? record.id : chain.rootRecordId,
      end: retrieve ? 0 : chain.end, stages: retrieve ? [2] : chain.stages.slice(),
      choice: retrieve ? { top: snapshot.params.top } : clone(chain.choice),
      refillTotal, refillRemaining: refillTotal - drawn, canStop };
  }
  function requireContinuation(state, event = null) {
    const pending = pendingAction(state);
    if (!pending) return;
    const snapshot = event?.calculationSnapshot, chain = snapshot?.chain;
    if (pending.kind === 'preparation') {
      if (snapshot?.mode !== pending.mode || event.kind === 'resource') error('请先完成 ' + (pending.mode === 'trot' ? 'Trot' : 'Howl') + ' 的投掷。');
      return;
    }
    const matches = !pending.refillRemaining && snapshot?.mode === pending.mode && event.kind !== 'resource' &&
      (pending.mode === 'retrieve' ? snapshot.params?.retrieveStage === 'roll' && snapshot.params?.retrieveFrom === pending.recordId :
        chain?.fromRecordId === pending.recordId && chain.rootRecordId === pending.rootRecordId && chain.start === pending.end);
    if (!matches) error(pending.refillRemaining ? '请先补齐新狗牌，再继续这次行动。' : '请先继续这次行动' + (pending.canStop ? '或停手。' : '。'));
  }
  function stopAction(state, fromRecordId) {
    actionable(state);
    const pending = pendingAction(state);
    if (!pending || pending.recordId !== fromRecordId || !pending.canStop) error('这次行动还不能停手。');
    if (pending.refillRemaining) error('请先补齐新狗牌。');
    const out = next(state); out.actionBones = 0;
    appendMoment(state, out, 'stop', pending.mode, { fromRecordId: pending.recordId, rootRecordId: pending.rootRecordId,
      end: pending.end, stages: pending.stages, choice: pending.choice,
      reason: 'optional-after-batch', evidenceEpoch: state.evidenceEpoch || 0 });
    return out;
  }
  function next(state) {
    const out = clone(state); out.revision += 1;
    if (out.moments === undefined) out.moments = [];
    if (out.preparedAction === undefined) out.preparedAction = null;
    if (out.recordingFromStart === undefined) out.recordingFromStart = false;
    if (out.evidenceEpoch === undefined) out.evidenceEpoch = 0;
    return out;
  }
  function board(state) {
    boardValid(state);
    const snapshot = { cards: state.cards, yard: state.yard, yardDice: knownYardDice(state), dice: state.dice, bones: state.bones };
    if (Object.prototype.hasOwnProperty.call(state, 'actionBones')) snapshot.actionBones = state.actionBones;
    return clone(snapshot);
  }
  function newGame(now = Date.now()) {
    timestamp(now, '对局开始时间无效。');
    return { schema: 1, id: 'game-' + now.toString(36), startedAt: now, endedAt: null, revision: 0, nextDogId: 1, nextEventId: 1, cards: [], yard: 0, yardDice: [], dice: 2, bones: 0, actionBones: 0, records: [], moments: [], preparedAction: null, recordingFromStart: false, evidenceEpoch: 0 };
  }
  function beginFullRecording(state) {
    editable(state);
    if (state.records.length || (state.moments || []).length || state.preparedAction ||
        state.yard !== 0 || state.bones !== 0 || state.cards.some(c => c.scored || c.filled.some(Boolean))) error('只能在尚未行动、没有进度的开局桌面确认完整记录。');
    const out = next(state); out.recordingFromStart = true; return out;
  }
  function appendMoment(state, out, kind, mode, details) {
    if (out.moments.length >= MAX_MOMENTS) error('本局行动经过已满，请结束本局后开始新一局。');
    const lastRecord = state.records[state.records.length - 1], lastMoment = out.moments[out.moments.length - 1];
    let id = 'moment-' + out.revision;
    const occupied = new Set(state.records.map(record => record.id).concat(out.moments.map(moment => moment.id)));
    while (occupied.has(id)) id += '-m';
    const moment = { id, kind, mode,
      createdAt: Math.max(Date.now(), state.startedAt, lastRecord ? lastRecord.createdAt : 0, lastMoment ? lastMoment.createdAt : 0),
      revision: out.revision, beforeBoard: board(state), afterBoard: board(out), details: clone(details) };
    momentValid(moment); out.moments.push(moment); return moment;
  }
  function needs(state) {
    boardValid(state);
    const out = [0, 0, 0, 0, 0, 0];
    state.cards.forEach(card => {
      if (!card.scored) card.faces.forEach((face, i) => { if (!card.filled[i]) out[face - 1] += 1; });
    });
    return out;
  }
  // Printed bonuses belong to the whole card: 1–2 spots give 0, 3 give 1,
  // and 4 give 2. Placed dice do not cover or consume that bonus.
  function bonusForDog(card) {
    if (!plain(card)) error('狗牌数据不完整。');
    facesValid(card.faces);
    return Math.max(0, card.faces.length - 2);
  }
  function totalBonus(state) {
    boardValid(state);
    return state.cards.reduce((sum, card) => sum + (card.scored ? 0 : bonusForDog(card)), 0);
  }
  function applyDig(dice, steps, bonus) {
    yardDiceTotal(dice);
    integer(bonus, 0, MAX_CARDS * (MAX_SPOTS - 2), 'Dig 的可用爪印数无效。');
    if (!Array.isArray(steps) || steps.length > bonus) error('Dig 的调整次数超过可用爪印。');
    const out = dice.slice();
    for (let i = 0; i < steps.length; i++) {
      const step = steps[i];
      if (!plain(step) || ![-1, 1].includes(step.delta)) error('每次 Dig 只能把一颗骰子调整加一或减一。');
      integer(step.index, 0, out.length - 1, 'Dig 选择的庭院骰子已不存在。');
      const face = out[step.index] + step.delta;
      if (face > 6) error('六点骰子不能再增加点数。');
      if (face === 0) out.splice(step.index, 1);
      else out[step.index] = face;
      if (yardDiceTotal(out, true) > 7) {
        if (i !== steps.length - 1) error('Dig 已使庭院 BUST，不能继续调整或掷骰。');
        return { dice: out, used: i + 1, bust: true };
      }
    }
    return { dice: out, used: steps.length, bust: false };
  }
  function addDog(state, faces, pose = 0, recordDraw = true) {
    editable(state); facesValid(faces);
    const waiting = pendingAction(state);
    if (waiting && waiting.refillRemaining === 0) error('补牌已完成，请继续这次行动。');
    integer(pose, 0, Number.MAX_SAFE_INTEGER - 1, '狗狗姿态编号无效。');
    if (state.cards.length >= MAX_CARDS) error('已记分和未记分的狗牌合计最多 6 张。');
    const out = next(state);
    out.cards.push({ id: 'dog-' + out.nextDogId, faces: faces.slice(), filled: faces.map(() => false), scored: false, pose });
    out.nextDogId += 1;
    out.preparedAction = null;
    if (recordDraw && state.records.length) {
      const dog = out.cards[out.cards.length - 1];
      appendMoment(state, out, 'draw', 'refill', { dogId: dog.id, faces: dog.faces.slice(), pose: dog.pose });
    }
    return out;
  }
  function removeDog(state, id) {
    editable(state);
    const index = state.cards.findIndex(card => card.id === id);
    if (index < 0) error('找不到这张狗牌。');
    const out = next(state); out.cards.splice(index, 1);
    out.preparedAction = null; out.recordingFromStart = false;
    out.evidenceEpoch = integer(out.evidenceEpoch + 1, 0, Number.MAX_SAFE_INTEGER - 1, '本局校正次数超出范围。');
    return out;
  }
  function toggleSpot(state, id, slot) {
    editable(state);
    const card = referenceValid({ dogId: id, slot }, state.cards);
    if (card.scored) error('已记分的狗牌不能再放置或取回骰子。');
    const out = next(state);
    const target = out.cards.find(c => c.id === id);
    target.filled[slot] = !target.filled[slot];
    const autoScoredDogIds = target.filled[slot] ? scoreFullGroup(out.cards) : [];
    out.preparedAction = null; out.recordingFromStart = false;
    out.evidenceEpoch = integer(out.evidenceEpoch + 1, 0, Number.MAX_SAFE_INTEGER - 1, '本局校正次数超出范围。');
    if (autoScoredDogIds.length) appendMoment(state, out, 'score', 'score', {
      scoringPolicy: SCORING_POLICY, finalPlacement: { dogId: id, slot }, autoScoredDogIds,
    });
    return out;
  }
  function scoreDogs(state) {
    editable(state);
    if (!canScore(state)) error('所有狗狗填满后才能确认计分。');
    const completed = state.cards.filter(c => !c.scored);
    const out = next(state);
    scoreCompleted(out.cards);
    out.preparedAction = null;
    appendMoment(state, out, 'score', 'score', { dogIds: completed.map(c => c.id), scoringPolicy: CONFIRMED_SCORING_POLICY });
    return out;
  }
  function prepareTrot(state, fromRef = null, toRef = null) {
    actionable(state);
    requireContinuation(state);
    if (state.preparedAction) error('这次前置动作已记录，请先结算或撤销。');
    if ((fromRef === null) !== (toRef === null)) error('请同时选择 Trot 的原位置和目标空位，或明确不移动。');
    const out = next(state);
    let kind = 'skip', details = { reason: 'chosen-not-to-move' };
    if (fromRef !== null) {
      const from = referenceValid(fromRef, out.cards), to = referenceValid(toRef, out.cards);
      if (from.scored || to.scored || !from.filled[fromRef.slot] || to.filled[toRef.slot]) error('Trot 必须从未计分狗牌的实骰移到自己的空位。');
      details = { from: { dogId: from.id, slot: fromRef.slot, face: from.faces[fromRef.slot] },
        to: { dogId: to.id, slot: toRef.slot, face: to.faces[toRef.slot] } };
      from.filled[fromRef.slot] = false; to.filled[toRef.slot] = true; kind = 'move';
      details.scoringPolicy = SCORING_POLICY;
      details.autoScoredDogIds = scoreFullGroup(out.cards);
    }
    const moment = appendMoment(state, out, kind, 'trot', details);
    out.preparedAction = { ...clone(moment), momentId: moment.id };
    return out;
  }
  function prepareHowl(state, faces = null, pose = 0) {
    actionable(state);
    requireContinuation(state);
    if (state.preparedAction) error('这次前置动作已记录，请先结算或撤销。');
    let out, kind, details;
    if (faces === null) {
      if (state.cards.length !== MAX_CARDS) error('Howl 在不足六张狗牌时，必须先记录实际摸到的新狗牌。');
      out = next(state); kind = 'skip'; details = { reason: 'six-dogs' };
    } else {
      out = addDog(state, faces, pose, false); kind = 'draw';
      const dog = out.cards[out.cards.length - 1];
      details = { dogId: dog.id, faces: dog.faces.slice(), pose: dog.pose };
    }
    const moment = appendMoment(state, out, kind, 'howl', details);
    out.preparedAction = { ...clone(moment), momentId: moment.id };
    return out;
  }
  function amend(state, patch) {
    editable(state);
    if (!plain(patch)) error('桌面调整数据无效。');
    if (Object.keys(patch).some(k => !['yard', 'yardDice', 'dice', 'bones', 'actionBones'].includes(k))) error('只能调整 Yard、骰子、骨头池和本次用骨。');
    const out = next(state);
    for (const key of ['dice', 'bones', 'actionBones']) if (Object.prototype.hasOwnProperty.call(patch, key)) out[key] = patch[key];
    if (Object.prototype.hasOwnProperty.call(patch, 'bones') && !Object.prototype.hasOwnProperty.call(patch, 'actionBones')) {
      integer(out.bones, 0, MAX_RESOURCE, '骨头数量必须是非负安全整数。');
      out.actionBones = Math.min(out.actionBones, out.bones);
    }
    if (Object.prototype.hasOwnProperty.call(patch, 'yardDice')) {
      const total = yardDiceTotal(patch.yardDice);
      if (Object.prototype.hasOwnProperty.call(patch, 'yard') && patch.yard !== total) error('庭院骰面与总点数不一致。');
      out.yardDice = patch.yardDice.slice(); out.yard = total;
    } else if (Object.prototype.hasOwnProperty.call(patch, 'yard')) {
      integer(patch.yard, 0, 7, 'Yard 必须在 0–7 点之间。');
      // Compatibility for callers that only know a total: never split it into
      // fictional dice, and do not discard known faces for an unchanged total.
      out.yardDice = patch.yard === state.yard ? clone(knownYardDice(state)) : patch.yard === 0 ? [] : null;
      out.yard = patch.yard;
    }
    boardValid(out);
    if (!sameBoard(state, out, true)) {
      out.preparedAction = null; out.recordingFromStart = false;
      out.evidenceEpoch = integer(out.evidenceEpoch + 1, 0, Number.MAX_SAFE_INTEGER - 1, '本局校正次数超出范围。');
    }
    return out;
  }
  function eventValid(state, event, allowed) {
    if (!plain(event)) error('请先选择本次结算结果。');
    text(event.id, '本次结算缺少有效编号。');
    if (!allowed.includes(event.kind)) error('结算类型与操作不一致。');
    if (state.records.some(record => record.id === event.id)) error('这次结果已经记录，请勿重复结算。');
    if ((state.moments || []).some(moment => moment.id === event.id)) error('结算编号不能与行动经过重复。');
    if (state.records.length >= MAX_RECORDS) error('本局记录已满，请结束本局后开始新一局。');
    probability(event.probability);
    if (event.createdAt !== undefined) {
      timestamp(event.createdAt, '结算时间无效。');
      if (event.createdAt < state.startedAt) error('结算时间早于本局开始。');
    }
    clone(event);
  }
  function appendRecord(state, out, event, actualFilled, placements, removals) {
    const record = clone(event);
    // These facts come from the model, never from an event supplied by the UI.
    delete record.actionPrelude; delete record.actionStartBoard;
    delete record.autoScoredDogIds; delete record.scoringPolicy;
    if (['fill', 'reward', 'unknown'].includes(event.kind)) {
      record.scoringPolicy = SCORING_POLICY;
      record.autoScoredDogIds = out.cards.filter(card => card.scored && !state.cards.find(before => before.id === card.id).scored).map(card => card.id);
    }
    record.sequence = state.nextEventId;
    record.probability = probability(event.probability);
    record.source = event.source === undefined ? 'Roll' : clone(event.source);
    record.calculationSnapshot = event.calculationSnapshot === undefined ? {} : clone(event.calculationSnapshot);
    record.actualFilled = actualFilled;
    record.createdAt = event.createdAt === undefined ? Math.max(Date.now(), state.startedAt, state.preparedAction ? state.preparedAction.createdAt : 0) : event.createdAt;
    record.beforeBoard = board(state);
    record.afterBoard = board(out);
    record.placements = clone(placements);
    record.removals = clone(removals);
    const prepared = state.preparedAction;
    if (prepared && record.calculationSnapshot.mode === prepared.mode) {
      record.actionPrelude = clone(prepared);
      record.actionStartBoard = clone(prepared.beforeBoard);
    } else if (prepared) out.recordingFromStart = false;
    out.preparedAction = null;
    record.recordingFromStart = out.recordingFromStart === true;
    record.revision = out.revision;
    record.evidenceEpoch = state.evidenceEpoch === undefined ? 0 : state.evidenceEpoch;
    burialSnapshotValid(record);
    recordValid(record);
    out.records.push(record);
    out.nextEventId += 1;
    return out;
  }
  function bust(state, event, bonesAfter = state.bones) {
    actionable(state); eventValid(state, event, ['bust']);
    requireContinuation(state, event);
    integer(bonesAfter, 0, MAX_RESOURCE, '骨头数量必须是非负安全整数。');
    const out = next(state);
    out.cards.forEach(card => { if (!card.scored) card.filled.fill(false); });
    out.yard = 0; out.yardDice = []; out.bones = bonesAfter; out.actionBones = 0;
    return appendRecord(state, out, event, 0, [], []);
  }
  function settle(state, options) {
    actionable(state);
    if (!plain(options)) error('本次结算数据无效。');
    const { event, filled = [], emptied = [], bonesAfter = state.bones } = options;
    eventValid(state, event, ['fill', 'reward', 'resource', 'unknown']);
    requireContinuation(state, event);
    refsValid(filled, state.cards); refsValid(emptied, state.cards);
    const beforeDice = knownYardDice(state);
    let yardDiceAfter, yardAfter;
    if (event.kind === 'resource') {
      yardDiceAfter = clone(beforeDice); yardAfter = state.yard;
      if (Object.prototype.hasOwnProperty.call(options, 'yardDiceAfter')) {
        const supplied = options.yardDiceAfter;
        if (supplied === null ? beforeDice !== null : !Array.isArray(beforeDice) || yardDiceTotal(supplied) !== state.yard || !sameDice(supplied, beforeDice)) error('骨头操作不能改变庭院骰子。');
      }
    } else {
      if (!Array.isArray(beforeDice)) error('请先补录当前庭院的实际骰面，再结算掷骰。');
      yardAfter = yardDiceTotal(options.yardDiceAfter);
      yardDiceAfter = options.yardDiceAfter.slice();
    }
    if (Object.prototype.hasOwnProperty.call(options, 'yardAfter') && options.yardAfter !== yardAfter) error('庭院骰面与结算总点数不一致。');
    integer(bonesAfter, 0, MAX_RESOURCE, '骨头数量必须是非负安全整数。');
    if (event.kind === 'fill') {
      bucketValid(event.bucket, filled.length);
      if (event.actualFilled !== undefined && event.actualFilled !== filled.length) error('实际填入颗数与所选点面不一致。');
    } else {
      integer(event.actualFilled, 0, MAX_CARDS * MAX_SPOTS, '请明确记录这次实际填入的颗数。');
      if (event.actualFilled !== filled.length) error('实际填入颗数与所选点面不一致。');
      if (event.kind === 'reward') rewardValid(event);
    }
    const out = next(state);
    emptied.forEach(ref => {
      const card = referenceValid(ref, out.cards);
      if (card.scored) error('已记分的狗牌不能取回骰子。');
      if (!card.filled[ref.slot]) error('这个位置没有骰子可以取回。');
      card.filled[ref.slot] = false;
    });
    filled.forEach(ref => {
      const card = referenceValid(ref, out.cards);
      if (card.scored) error('已记分的狗牌不能再填入骰子。');
      if (card.filled[ref.slot]) error('这个位置已经放有骰子。');
      card.filled[ref.slot] = true;
    });
    out.yard = yardAfter; out.yardDice = yardDiceAfter; out.bones = bonesAfter; out.actionBones = 0;
    if (event.kind !== 'resource' && filled.length) scoreFullGroup(out.cards);
    const snapshot = event.calculationSnapshot, cost = snapshot?.costPlan;
    if (cost?.costPolicy === 'sequence-checkpoint') out.actionBones = state.actionBones - cost.spent;
    if (cost?.costPolicy === 'pre-roll-score') {
      const top = snapshot.params?.top;
      if (event.kind !== 'unknown' || snapshot.mode !== 'retrieve' || snapshot.params?.retrieveStage === 'roll' ||
          filled.length !== 1 || emptied.length || needs(state).reduce((sum, count) => sum + count, 0) !== 1 ||
          referenceValid(filled[0], state.cards).faces[filled[0].slot] !== top || !out.cards.every(card => card.scored) ||
          bonesAfter !== state.bones || yardAfter !== state.yard || !sameDice(yardDiceAfter, beforeDice) ||
          event.bonesSpent !== 0 || snapshot.bones !== state.actionBones || snapshot.boneStock !== state.bones ||
          cost.budget !== state.actionBones || cost.declaredSpend !== state.actionBones || cost.spent !== 0 ||
          cost.poolBefore !== state.bones || cost.remaining !== state.bones) error('固定骰补牌节点与实际填位或用骨记录不一致。');
      // The chosen budget belongs to Retrieve's still-unrolled two-die batch.
      // Preserve it in this same transaction; the fixed placement spent none.
      out.actionBones = state.actionBones;
    }
    return appendRecord(state, out, event, filled.length, filled, emptied);
  }
  function canScore(state) {
    boardValid(state);
    return state.endedAt == null && state.cards.some(card => !card.scored) &&
      state.cards.every(card => card.scored || card.filled.every(Boolean));
  }
  function isComplete(state) {
    boardValid(state);
    return state.cards.length > 0 && state.cards.every(card => card.scored);
  }
  function endGame(state) {
    valid(state);
    const out = next(state);
    // Ending pauses this game. Keep any actual preparation so returning to
    // the same game resumes its required throw without drawing or moving twice.
    if (out.endedAt === null) out.endedAt = Math.max(Date.now(), out.startedAt);
    return out;
  }
  function resumeGame(state) { valid(state); const out = next(state); out.endedAt = null; return out; }
  function displayProbability(p) {
    const percent = p * 100;
    if (percent < 0.01) return '<0.01%';
    return percent.toFixed(percent < 1 ? 3 : 1).replace(/\.?0+$/, '') + '%';
  }
  function summarize(state) {
    valid(state);
    let highlight = null;
    state.records.forEach(record => {
      if (!['fill', 'bust', 'reward'].includes(record.kind) || !(record.probability > 0)) return;
      if (!highlight || record.probability < highlight.probability) highlight = record;
    });
    const summary = { recorded: state.records.length, busts: state.records.filter(e => e.kind === 'bust').length, filled: state.records.reduce((total, e) => total + (e.kind === 'bust' ? 0 : e.actualFilled), 0), scored: state.cards.filter(c => c.scored).length, highlight: highlight ? clone(highlight) : null, title: null, description: '本局还没有可比较概率的结算记录。', rarity: null, rarityLabel: null };
    if (!highlight) return summary;
    const p = highlight.probability;
    const tier = p < 0.01 ? 0 : p < 0.10 ? 1 : p < 0.20 ? 2 : p < 0.50 ? 3 : 4;
    summary.rarity = ['diamond', 'rare', 'uncommon', 'notable', 'ordinary'][tier];
    summary.rarityLabel = ['极罕见', '罕见', '稀有', '少见', '常见'][tier];
    if (highlight.kind === 'bust') {
      summary.title = ['无妄之灾', '平地风波', '一波三折', '山重水复', '风雨寻常'][tier];
    } else if ((highlight.kind === 'reward' ? highlight.rewardBones : highlight.actualFilled) === 0) summary.title = '波澜不惊';
    else summary.title = ['凤毛麟角', '百里挑一', '妙手偶得', '不期而遇', '水到渠成'][tier];
    const result = highlight.kind === 'bust' ? '一次爆掉' : highlight.kind === 'reward' ? '埋入 ' + highlight.buriedFace + ' 点骰子，获得 ' + highlight.rewardBones + ' 根骨头' : highlight.bucket === '5+' ? '安全填入 5 颗以上（实际 ' + highlight.actualFilled + ' 颗）' : '安全填入 ' + highlight.actualFilled + ' 颗';
    summary.description = '本局最罕见的一次：' + result + '，当时方案概率为 ' + displayProbability(p) + '。';
    return summary;
  }
  function restore(json) {
    try {
      if (typeof json !== 'string' || json.length > 10000000) return null;
      const state = JSON.parse(json);
      // The former Bones control was stock as well as the calculation input.
      // Retain that stock and start a fresh action without inventing a budget.
      if (plain(state) && !Object.prototype.hasOwnProperty.call(state, 'actionBones')) state.actionBones = 0;
      if (plain(state) && !Object.prototype.hasOwnProperty.call(state, 'moments')) state.moments = [];
      if (plain(state) && !Object.prototype.hasOwnProperty.call(state, 'preparedAction')) state.preparedAction = null;
      if (plain(state) && !Object.prototype.hasOwnProperty.call(state, 'recordingFromStart')) state.recordingFromStart = false;
      if (plain(state) && !Object.prototype.hasOwnProperty.call(state, 'evidenceEpoch')) state.evidenceEpoch = 0;
      valid(state);
      // Migrate only the live board. Historical snapshots retain exactly the
      // evidence they originally held, including absent Yard faces.
      if (!Object.prototype.hasOwnProperty.call(state, 'yardDice')) state.yardDice = state.yard === 0 ? [] : null;
      // Zero is an unavailable probability, never an infinitely rare achievement.
      state.records.forEach(record => { record.probability = probability(record.probability); });
      return clone(state);
    } catch (_) { return null; }
  }

  return Object.freeze({ newGame, clone, board, valid, needs, bonusForDog, totalBonus, applyDig, addDog, removeDog, toggleSpot, canScore, scoreDogs, prepareTrot, prepareHowl, pendingAction, stopAction, beginFullRecording, amend, bust, settle, isComplete, endGame, resumeGame, summarize, restore });
}));

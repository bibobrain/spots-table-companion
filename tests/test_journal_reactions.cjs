'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const Reactions = require('../assets/journal-reactions.js');
const Strategy = require('../assets/journal-strategy.js');
const Ledger = require('../assets/copy-provenance.json');

let number = 0;
function check(name, run) { run(); console.log('ok ' + (++number) + ' - ' + name); }
function copy(value) { return JSON.parse(JSON.stringify(value)); }
function freeze(value) {
  if (value && typeof value === 'object') { Object.values(value).forEach(freeze); Object.freeze(value); }
  return value;
}
function record(patch = {}) {
  return {
    id: 'reaction-fixture', kind: 'fill', bucket: 1, actualFilled: 1,
    probability: 0.3, bonesSpent: 0, sequence: 1, createdAt: 1700000000000,
    calculationSnapshot: { mode: 'normal', params: {}, distribution: { fills: [0.5, 0.3, 0, 0, 0, 0], bust: 0.2, unknown: 0 } },
    beforeBoard: { cards: [], yard: 0, bones: 3 },
    afterBoard: { cards: [], yard: 2, bones: 3 },
    ...patch
  };
}
function odds({ probability = 0.3, risk = 0.2, unknown = 0, count = 1, mode = 'normal', kind = 'fill', params = {} } = {}) {
  const bucket = count >= 5 ? '5+' : count;
  const fills = [0, 0, 0, 0, 0, 0];
  if (kind === 'bust') fills[0] = 1 - risk - unknown;
  else { fills[bucket === '5+' ? 5 : bucket] = probability; fills[bucket === 0 ? 1 : 0] += 1 - risk - unknown - probability; }
  return record({ kind, bucket: kind === 'bust' ? null : bucket, probability: kind === 'bust' ? risk : probability,
    actualFilled: kind === 'bust' ? 0 : count,
    calculationSnapshot: { mode, params, distribution: { fills, bust: risk, unknown } } });
}
function react(event) { return Reactions.forRecord(event, { risk: Strategy.riskOf(event) }); }
function resultLine(event,key) {const r=react(event);assert.equal(r.resultKey,key);assert.ok(Ledger.pools.LINES[key].includes(r.headline),r.headline);}
function actionLine(event,key) {const r=react(event),[mode,state]=key.split(':');assert.equal(r.actionKey,key);assert.ok(Ledger.pools.ACTIONS[mode][state].includes(r.actionLine),r.actionLine);}


check('the same pure module loads in CommonJS and as a browser global', () => {
  const context = {};
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '../assets/journal-reactions.js'), 'utf8'), context);
  assert.equal(typeof context.PipJournalReactions.forRecord, 'function');
  const event = freeze(record()), options = freeze({ risk: 0.2 });
  const before = JSON.stringify({ event, options });
  assert.equal(JSON.stringify(context.PipJournalReactions.forRecord(event, options)), JSON.stringify(Reactions.forRecord(event, options)));
  assert.equal(JSON.stringify({ event, options }), before);
});

check('approved pooled wording stays stable on reopen and list reordering', () => {
  const event = odds({ kind: 'bust', risk: 0.7 });
  const original = react(event);
  assert.deepEqual(react(copy(event)), original);
  assert.deepEqual(react({ ...event, sequence: 17, createdAt: 1800000000000, source: 'display label changed' }), original);
  const phrases = new Set(Array.from({ length: 64 }, (_, i) => react({ ...event, id: 'event-' + i }).headline));
  assert.deepEqual(phrases, new Set(['胆子够大，动静也够大','狗在河边走',"Dog's breakfast"]));
});

check('null, impossible or nonnumeric outcome odds cannot manufacture rarity or risk', () => {
  const event = odds({ risk: 0.6, probability: 0.3 });
  const ordinary = Reactions.forRecord({ ...event, probability: null }, { risk: 0.6 });
  for (const probability of [null, undefined, 0, -0.1, 1.1, NaN, Infinity, '0.01']) {
    assert.deepEqual(Reactions.forRecord({ ...event, probability }, { risk: 0.6 }), ordinary);
  }
});

check('only a mass-conserving distribution with a matching outcome bucket supports rarity', () => {
  const event = odds({ probability: 0.01, risk: 0.2 });
  const ordinary = react({ ...event, probability: null });
  assert.notEqual(react(event).resultKey, ordinary.resultKey);
  const invalid = [
    { ...event, calculationSnapshot: undefined },
    { ...event, bucket: 4 },
    { ...event, probability: 0.02 },
    ...[
      { invalid: true }, { invalid: 'false' }, { resource: 0 }, { fills: [] },
      { fills: [0.79, 0.01, NaN] }, { fills: [0.7, 0.01] }, { unknown: -0.1 }, { bust: Infinity }
    ].map(patch => ({ ...event, calculationSnapshot: { ...event.calculationSnapshot,
      distribution: { ...event.calculationSnapshot.distribution, ...patch } } }))
  ];
  for (const bad of invalid) assert.equal(Reactions.forRecord(bad, { risk: 0.9 }).resultKey, ordinary.resultKey);
});

check('zero risk stays valid and a rare outcome does not become an aggressive strategy', () => {
  const safeRare = odds({ probability: 0.02, risk: 0, mode: 'walk', params: { walkExtra: 1 } });
  assert.equal(Strategy.riskOf(safeRare), 0);
  const known = react(safeRare), noRisk = Reactions.forRecord(safeRare, { risk: null });
  assert.equal(known.headline, noRisk.headline, 'event rarity is independent of complete risk');
  assert.equal(known.actionKey, 'walk:extra');
  assert.equal(noRisk.actionKey, 'walk:safe', 'zero risk qualifies the matched plan');
  assert.doesNotMatch(known.headline, /激进|冒险|胆子|悬崖|栏杆|扶手/);
  assert.notEqual(known.resultKey, react({ ...safeRare, probability: null }).resultKey);
});

check('a known rare result beside an unknown branch retains rarity but not risk', () => {
  const event = odds({ probability: 0.01, risk: 0.2, unknown: 0.3 });
  const complete = odds({ probability: 0.01, risk: 0.2 });
  assert.equal(Strategy.riskOf(event), null);
  assert.equal(react(event).resultKey, react(complete).resultKey);
  assert.notEqual(react(event).resultKey, react({ ...event, probability: null }).resultKey);
  assert.doesNotMatch(react(event).headline, /激进|冒险|胆子|悬崖|栏杆|扶手/);
});

check('one-in-ten-thousand BUST wording is confined to its positive matched probability boundary', () => {
  const special = '万中无一的黑';
  for (const risk of [0.00001, 0.0001, 0.0001000001, 0.001, 0]) {
    const headlines = new Set();
    for (let i = 0; i < 16; i++) {
      headlines.add(react({ ...odds({ kind: 'bust', risk }), id: 'tiny-bust-' + i }).headline);
    }
    assert.equal(headlines.has(special), risk > 0 && risk <= 0.0001, String(risk));
  }
  for (const kind of ['fill', 'reward', 'resource', 'unknown']) {
    const event = odds({ kind, probability: 0.0001 });
    for (let i = 0; i < 16; i++) {
      assert.notEqual(react({ ...event, id: 'tiny-other-' + i }).headline, special, kind);
    }
  }
});

check('tiny raw odds cannot bypass the original distribution qualification', () => {
  const event = odds({ kind: 'bust', risk: 0.0001 });
  const invalid = [
    ...[null, undefined, 0, -0.1, NaN, Infinity, '0.0001'].map(probability => ({ ...event, probability })),
    { ...event, calculationSnapshot: undefined },
    { ...odds({ kind: 'bust', risk: 0.001 }), probability: 0.0001 },
    ...[{ invalid: true }, { resource: 0 }, { fills: [0, 0] }, { bust: 0 }].map(patch => ({
      ...event, calculationSnapshot: { ...event.calculationSnapshot,
        distribution: { ...event.calculationSnapshot.distribution, ...patch } }
    }))
  ];
  for (const bad of invalid) for (let i = 0; i < 16; i++) {
    const saved = { ...bad, id: 'invalid-tiny-' + i };
    assert.equal(react(saved).headline, react({ ...saved, probability: null }).headline);
  }
});

check('a qualified tiny BUST stays stable beside an unknown branch without creating a strategy', () => {
  const complete = odds({ kind: 'bust', risk: 0.0001 });
  const event = odds({ kind: 'bust', risk: 0.0001, unknown: 0.3 });
  assert.equal(Strategy.riskOf(event), null);
  assert.equal(Strategy.summarize([event]).key, 'unrated');
  const before = JSON.stringify(event);
  for (let i = 0; i < 16; i++) {
    const saved = { ...event, id: 'stable-tiny-' + i };
    const result = react(saved);
    assert.equal(result.headline, react({ ...complete, id: saved.id }).headline);
    assert.deepEqual(result, react(copy(saved)));
    assert.deepEqual(result, react({ ...saved, sequence: 99, createdAt: 1800000000000, source: 'renamed' }));
  }
  assert.equal(JSON.stringify(event), before);
});

check('only qualified pre-action risk at or above one half invokes high-risk wording', () => {
  const high = odds({ probability: 0.3, risk: 0.5 });
  const low = odds({ probability: 0.3, risk: 0.499 });
  assert.equal(react(high).resultKey, 'highRiskFill');
  assert.equal(react(low).resultKey, 'fillOne');
  const ordinary = Reactions.forRecord(high, { risk: null }).resultKey;
  for (const risk of [null, undefined, NaN, Infinity, -0.1, 1.1, '0.9']) {
    assert.equal(Reactions.forRecord(high, { risk }).resultKey, ordinary);
  }
  assert.equal(Reactions.forRecord(high, { risk: 0 }).resultKey, ordinary);
});

check('zero-fill, a single fill, many fills, 5+ and BUST retain distinct event keys', () => {
  const events = [0, 1, 3, 6].map(count => odds({ count, probability: 0.3 }));
  events.push(odds({ kind: 'bust', risk: 0.2 }));
  assert.deepEqual(events.map(event => react(event).resultKey), ['fillZero', 'fillOne', 'fillMany', 'fillLots', 'bust']);
  assert.deepEqual(events.map(event => react(event).headline), ['空手而归', '见面礼', '各就各位', '大狗嚼嚼嚼', 'nope']);
});

check('5+ rarity remains the aggregate bucket even when six dice were actually placed', () => {
  const event = odds({ count: 6, probability: 0.03 });
  event.calculationSnapshot.distribution.fills[5] = 0.02;
  event.calculationSnapshot.distribution.fills[6] = 0.01;
  assert.equal(Strategy.riskOf(event), 0.2);
  const original = react(event);
  assert.equal(react({ ...event, actualFilled: 5 }).resultKey, original.resultKey);
  assert.equal(original.resultKey, 'rareLots');
  const incorrectExactOdds = { ...event, probability: 0.01 };
  assert.equal(Strategy.riskOf(incorrectExactOdds), null);
  assert.equal(react(incorrectExactOdds).resultKey, react({ ...event, probability: null }).resultKey);
  assert.equal(event.probability, 0.03);
  assert.equal(event.actualFilled, 6);
});

check('resource commentary follows the actual bone delta, not an inconsistent reward field', () => {
  const event = record({ kind: 'resource', probability: null, rewardBones: -7 });
  const gain = react({ ...event, afterBoard: { ...event.afterBoard, bones: 4 } });
  const zero = react({ ...event, rewardBones: 7 });
  const loss = react({ ...event, afterBoard: { ...event.afterBoard, bones: 2 } });
  assert.deepEqual([gain.resultKey, zero.resultKey, loss.resultKey], ['resourceGain', 'resourceZero', 'resourceLoss']);
  for(const item of [gain,zero,loss])assert.ok(Ledger.pools.LINES[item.resultKey].includes(item.headline));
  const missing = { ...event, beforeBoard: undefined, afterBoard: undefined, rewardBones: undefined };
  assert.equal(react(missing).resultKey, 'resource', 'missing facts do not imply zero change');
});

check('101-bone resource records keep their existing gain, zero and loss commentary', () => {
  const event = record({ kind: 'resource', probability: null, rewardBones: 0 });
  const changes = [[0, 101, 'resourceGain', '狗粮到位'],
    [101, 101, 'resourceZero', '变了好像没变'], [101, 0, 'resourceLoss', '伙食费']];
  for (const [before, after, key, headline] of changes) {
    const result = react({ ...event,
      beforeBoard: { ...event.beforeBoard, bones: before },
      afterBoard: { ...event.afterBoard, bones: after } });
    assert.equal(result.resultKey, key);
    assert.ok(Ledger.pools.LINES[key].includes(result.headline));
  }
  const withoutBoards = { ...event, beforeBoard: undefined, afterBoard: undefined };
  assert.equal(react({ ...withoutBoards, rewardBones: 101 }).resultKey, 'resourceGain');
  assert.equal(react({ ...withoutBoards, rewardBones: -101 }).resultKey, 'resourceLoss');
});

check('bone commentary accepts safe integers and rejects unsafe or fractional values', () => {
  const event = record({ kind: 'resource', probability: null, rewardBones: undefined,
    beforeBoard: { cards: [], yard: 0, bones: 0 } });
  const maximum = Number.MAX_SAFE_INTEGER;
  assert.equal(react({ ...event, afterBoard: { cards: [], yard: 0, bones: maximum } }).resultKey, 'resourceGain');
  for (const bones of [maximum + 1, Infinity, NaN, 101.5, -1]) {
    assert.equal(react({ ...event, afterBoard: { cards: [], yard: 0, bones } }).resultKey, 'resource');
  }
  const withoutBoards = { ...event, beforeBoard: undefined, afterBoard: undefined };
  for (const rewardBones of [maximum + 1, -(maximum + 1), Infinity, NaN, 101.5]) {
    assert.equal(react({ ...withoutBoards, rewardBones }).resultKey, 'resource');
  }
});

check('resource and new-card checkpoints never inherit fake rare-result odds', () => {
  for (const kind of ['resource', 'unknown']) {
    const event = odds({ probability: 0.01, risk: 0.6 });
    event.kind = kind;
    assert.deepEqual(Reactions.forRecord(event, { risk: 0.6 }), Reactions.forRecord({ ...event, probability: null }, { risk: 0.6 }));
  }
});

check('Play Dead distinguishes zero reward, gross reward and actual placement', () => {
  const event = odds({ mode: 'playdead', kind: 'reward', count: 0, probability: 0.3 });
  const zero = react({ ...event, rewardBones: 0 });
  assert.equal(zero.resultKey, 'rewardZero');
  assert.equal(zero.actionKey, 'playdead:zero');
  const reward = { ...event, bucket: 2, rewardBones: 2, probability: null,
    bonesSpent: 3, beforeBoard: { cards: [], yard: 0, bones: 5 }, afterBoard: { cards: [], yard: 2, bones: 4 } };
  assert.equal(react(reward).actionKey, 'playdead:gain');
  assert.equal(react(reward).resultKey, 'rewardGain', 'gross reward remains distinct from a negative net bone delta');
  const placed = odds({ mode: 'playdead' });
  assert.equal(react(placed).actionKey, 'playdead:placed');
  assert.equal(react({ ...placed, actualFilled: 0, probability: null }).actionKey, 'playdead:safe');
});

check('scoring copy requires an existing unscored dog to become scored in this record', () => {
  const event = record();
  const ordinary = react(event).headline;
  const existing = { ...event,
    beforeBoard: { ...event.beforeBoard, cards: [{ id: 'dog-a', scored: false }] },
    afterBoard: { ...event.afterBoard, cards: [{ id: 'dog-a', scored: true }] } };
  assert.equal(react(existing).headline, '收狗回家');
  assert.equal(react(existing).resultKey, 'scored');
  assert.notEqual(react(existing).headline, ordinary);
  assert.equal(react({ ...existing, beforeBoard: event.beforeBoard }).headline, ordinary, 'a newly added scored card is not a new score by this move');
  assert.equal(react({ ...existing, beforeBoard: { ...event.beforeBoard, cards: [{ id: 'dog-a', scored: true }] } }).headline, ordinary);
  assert.equal(react({ ...existing, beforeBoard: { ...event.beforeBoard, cards: [{ id: 'dog-a' }] } }).headline, ordinary);
});

check('optional-step jokes do not invent a later stage of an interrupted or unmatched move', () => {
  const walk = odds({ mode: 'walk', params: { walkExtra: 1 } });
  assert.equal(react(walk).actionKey, 'walk:extra');
  const interrupted = odds({ mode: 'walk', kind: 'bust', params: { walkExtra: 1 } });
  assert.equal(react(interrupted).actionKey, 'walk:bust');
  assert.equal(react(interrupted).actionKey, react({ ...interrupted,
    calculationSnapshot: { ...interrupted.calculationSnapshot, params: { walkExtra: 0 } } }).actionKey);
  assert.equal(react({ ...walk, probability: null }).actionKey, 'walk:safe');
  const stopped = { ...walk, calculationSnapshot: { ...walk.calculationSnapshot, params: { walkExtra: 0 } } };
  assert.equal(react(stopped).actionKey, 'walk:stopped');
  const dogpile = odds({ mode: 'dogpile', params: { source: 'yard' } });
  assert.equal(react(dogpile).actionKey, 'dogpile:oldDie');
  assert.equal(react({ ...dogpile, probability: null }).actionKey, 'dogpile:safe');
  const ambiguous = { ...dogpile, calculationSnapshot: { ...dogpile.calculationSnapshot, params: { source: 'choose' } } };
  assert.equal(react(ambiguous).actionKey, 'dogpile:safe');
});

check('qualified Dogpile sources can reach approved general copy without weakening scope or stability', () => {
  const approvedGeneral = Ledger.protected_user_pools['dogpile:safe'];
  const oldDie = Ledger.pools.ACTIONS.dogpile.oldDie;
  for (const source of ['dog', 'yard']) {
    const event = odds({ mode: 'dogpile', params: { source, src: 1 } });
    event.beforeBoard = { cards: [{ id: 'dog-a', faces: [1, 2], filled: [source === 'dog', false], scored: false }],
      yardDice: source === 'yard' ? [1] : [], yard: source === 'yard' ? 1 : 0, bones: 3, dice: 1 };
    event.afterBoard = { cards: [{ id: 'dog-a', faces: [1, 2], filled: [false, true], scored: false }],
      yardDice: [], yard: 0, bones: 3, dice: 1 };
    event.placements = [{ dogId: 'dog-a', slot: 1 }];
    event.removals = source === 'dog' ? [{ dogId: 'dog-a', slot: 0 }] : [];
    event.yardBaseDice = []; event.buriedDice = [];
    const seen = new Set(), permitted = new Set([...oldDie, ...approvedGeneral]);
    for (let i = 0; i < 32; i++) {
      const saved = freeze({ ...copy(event), id: 'qualified-dogpile-' + source + '-' + i });
      const before = JSON.stringify(saved), result = react(saved);
      assert.equal(result.actionKey, 'dogpile:oldDie');
      assert.ok(permitted.has(result.actionLine), result.actionLine);seen.add(result.actionLine);
      assert.deepEqual(react(copy(saved)), result);
      assert.deepEqual(react({ ...saved, sequence: 99, createdAt: 1800000000000, source: 'renamed' }), result);
      assert.equal(JSON.stringify(saved), before);
    }
    for (const line of [...approvedGeneral, ...oldDie]) assert.ok(seen.has(line), source + ': ' + line);
    const unmatched = react({ ...event, probability: null });
    assert.equal(unmatched.actionKey, 'dogpile:safe');assert.ok(approvedGeneral.includes(unmatched.actionLine));
    const ambiguous = react({ ...event, calculationSnapshot: { ...event.calculationSnapshot, params: { source: 'choose' } } });
    assert.equal(ambiguous.actionKey, 'dogpile:safe');assert.ok(approvedGeneral.includes(ambiguous.actionLine));
    const bust = react(odds({ mode: 'dogpile', kind: 'bust', params: { source, src: 1 } }));
    assert.equal(bust.actionKey, 'dogpile:bust');assert.ok(Ledger.pools.ACTIONS.dogpile.bust.includes(bust.actionLine));
  }
});

check('special expenditure and doubling lines require the corresponding actual facts', () => {
  const track = odds({ mode: 'track' });
  assert.equal(react({ ...track, bonesSpent: 1 }).actionKey, 'track:spent');
  assert.equal(react(track).actionKey, 'track:safe');
  const chew = record({ kind: 'resource', probability: null,
    calculationSnapshot: { mode: 'chew', params: {} }, afterBoard: { cards: [], yard: 0, bones: 7 } });
  assert.equal(react(chew).actionKey, 'chew:doubled');
  assert.equal(react({ ...chew, afterBoard: { cards: [], yard: 0, bones: 5 } }).actionKey, 'chew:gain');
  const rollover = odds({ mode: 'rollover' });
  const emptied = { ...rollover, beforeBoard: { ...rollover.beforeBoard, yard: 6 }, afterBoard: { ...rollover.afterBoard, yard: 2 } };
  assert.equal(react(emptied).actionKey, 'rollover:cleared');
  assert.equal(react(rollover).actionKey, 'rollover:safe');
});

check('Chew from 50 to 101 retains its existing doubled line and Track accepts 101 spent bones', () => {
  const smaller = record({ kind: 'resource', probability: null,
    calculationSnapshot: { mode: 'chew', params: {} },
    beforeBoard: { cards: [], yard: 0, bones: 3 }, afterBoard: { cards: [], yard: 0, bones: 7 } });
  const chew = { ...smaller, rewardBones: -101,
    beforeBoard: { cards: [], yard: 0, bones: 50 }, afterBoard: { cards: [], yard: 0, bones: 101 } };
  const result = react(chew);
  assert.equal(result.resultKey, 'resourceGain');
  assert.ok(Ledger.pools.LINES.resourceGain.includes(result.headline));
  assert.equal(result.actionKey, 'chew:doubled');
  assert.equal(result.actionLine, react(smaller).actionLine);
  const track = { ...odds({ mode: 'track' }), bonesSpent: 101,
    beforeBoard: { cards: [], yard: 0, bones: 101 }, afterBoard: { cards: [], yard: 0, bones: 0 } };
  assert.equal(react(track).actionKey, 'track:spent');
  assert.equal(react({ ...track, bonesSpent: Number.MAX_SAFE_INTEGER + 1 }).actionKey, 'track:safe');
});

check('all 22 exact Action identities use reviewed copy; unknown strings are not echoed', () => {
  const modes = ['howl', 'rollover', 'dig', 'retrieve', 'track', 'trot', 'walk', 'fetch', 'guard', 'hunt', 'scavenge', 'search', 'bolt', 'chase', 'dogpile', 'run', 'sprint', 'beg', 'chew', 'gobble', 'playdead', 'stay'];
  const seen = new Set();
  for (const mode of modes) {
    const result = react(odds({ mode }));
    assert.ok(result.actionKey.startsWith(mode + ':'), mode);
    assert.ok(result.actionLine.length > 0, 'the reviewed matching line is displayed');
    seen.add(result.actionKey);
  }
  assert.equal(seen.size, 22);
  for (const mode of ['__proto__', 'constructor', 'toString', '<img src=x onerror=alert(1)>']) {
    assert.equal(react(odds({ mode })).actionLine, '');
    assert.equal(react(odds({ mode })).actionKey, null);
  }
  for (const input of [null, undefined, [], 'not a record']) assert.equal(typeof Reactions.forRecord(input).headline, 'string');
});

check('only the editorially adopted context-matched wording can appear and prohibited claims remain absent', () => {
  // Retained phrases plus the separately reviewed Round 23 source ledger.
  // Each addition is admitted only in its reviewed result or Action pool.
  const approved = new Set([
    "", "留个爪", "空手而归", "见面礼", "各就各位", "大狗嚼嚼嚼", "成群结队", "我要验牌",
    "unbelievable", "extraordinary", "冷门到家", "这把不算", "Phew", "终于到家了", "就当散步", "nope",
    "开饭了吗", "小零食", "自助餐", "闻闻也行", "给我的？", "饭呢", "越危险越美味", "Just Business",
    "狗粮到位", "变了好像没变", "伙食费", "Bring A Friend", "我来露一手", "No dice", "呼朋唤友", "对方已静音",
    "滚一身泥", "天旋地转", "Take a Load Off", "挖呀挖呀挖", "mess is my passion", "失物招领", "Empty Paws", "这是什么味儿？",
    "Something Smells", "刷我的卡", "活蹦乱跳", "一个趔趄", "遛个弯", "狗在河边走", "还没玩够", "No thanks",
    "Catch!", "没叼着", "看家本领", "后院失火", "垂涎三尺", "其实不是很饿", "Dumpster Diver", "小拆怡情",
    "我就看看", "好奇心喂饱了", "一溜烟", "急刹车", "别跑啊", "只剩风声", "狐朋狗友", "鸡飞狗跳",
    "又见面了", "撒欢", "Dog-tired", "急着回家吃饭！", "Oof!", "星星眼", "细嚼慢咽", "加餐了",
    "Basic math.", "当磨牙了", "啊呜一口", "Compliments to the Chef", "我装的", "穿帮了", "不动声色", "睡后收入",
    "再睡一觉", "请勿打扰", "坐享其成", "Still Hungry", "收狗回家", "全是技术", "概率刺客", "万中无一的黑",
    "胆子够大，动静也够大", "眼神获批"
  ]);
  for(const row of Ledger.additions)approved.add(row.text);
  const source = fs.readFileSync(path.join(__dirname, '../assets/journal-reactions.js'), 'utf8');
  const pools = JSON.parse(vm.runInNewContext(source.slice(source.indexOf('  const LINES = {'), source.indexOf('  function object(')) + '\nJSON.stringify({ LINES, ACTIONS });'));
  assert.deepEqual(pools,Ledger.pools);
  for(const [key,lines] of Object.entries(Ledger.protected_user_pools)){const [mode,state]=key.split(':');assert.deepEqual(state?pools.ACTIONS[mode][state]:pools.LINES[key],lines,key);}
  assert.equal(Object.keys(pools.LINES).length, 34);
  assert.equal(Object.values(pools.ACTIONS).reduce((n, pool) => n + Object.keys(pool).length, 0), 57);
  for (const lines of [...Object.values(pools.LINES), ...Object.values(pools.ACTIONS).flatMap(Object.values)]) {
    for (const line of lines) assert.ok(approved.has(line), line);
  }
  const beg = record({ kind: 'resource', probability: null, calculationSnapshot: { mode: 'beg', params: {} }, afterBoard: { cards: [], yard: 0, bones: 4 } });
  assert.equal(react(beg).actionLine, '眼神获批');
  actionLine({ ...beg, afterBoard: beg.beforeBoard },'beg:safe');
  const rareFill = odds({ probability: 0.03 });
  assert.equal(react(rareFill).headline, '全是技术');
  assert.equal(react({ ...rareFill, kind: 'reward', rewardBones: 1 }).headline, '全是技术');
  const modes = ['normal', 'howl', 'rollover', 'dig', 'retrieve', 'track', 'trot', 'walk', 'fetch', 'guard', 'hunt', 'scavenge', 'search', 'bolt', 'chase', 'dogpile', 'run', 'sprint', 'beg', 'chew', 'gobble', 'playdead', 'stay'];
  const prohibited = /连胜|连跪|翻本|回本|该你赢|下一把.*(?:必|稳)|全军覆没|狗牌全没|加注|赢钱|输钱|活该|偶然一掷|落成意外之喜|[<>]/;
  for (const mode of modes) for (const kind of ['fill', 'bust', 'reward', 'resource', 'unknown']) for (let i = 0; i < 24; i++) {
    const event = odds({ mode, kind, probability: i % 2 ? 0.01 : 0.3, risk: i % 3 ? 0.2 : 0.6, count: i % 7 });
    event.id = 'corpus-' + i;
    event.rewardBones = i % 6;
    const result = react(event);
    assert.doesNotMatch(result.headline + result.actionLine, prohibited);
    assert.ok(approved.has(result.headline));
    assert.ok(approved.has(result.actionLine));
  }
});

check('reviewed rare-result wording stays attached to the right count and risk boundary', () => {
  assert.equal(react(odds({ count: 1, probability: 0.03 })).headline, '全是技术');
  assert.equal(react(odds({ count: 1, probability: 0.01 })).headline, '我要验牌');
  assert.equal(react(odds({ count: 6, probability: 0.03 })).headline, 'unbelievable');
  assert.equal(react(odds({ count: 6, probability: 0.01 })).headline, 'extraordinary');
  const reward = { ...odds({ kind: 'reward', count: 1, probability: 0.3, risk: 0.5 }), rewardBones: 1 };
  resultLine(reward,'highRiskReward');
  resultLine({ ...reward, probability: null },'rewardGain');
  const empty = { ...odds({ kind: 'reward', count: 0, probability: 0.3 }), rewardBones: 0 };
  assert.equal(react(empty).headline, '闻闻也行');
  assert.notEqual(react({ ...empty, kind: 'bust', probability: null }).headline, '闻闻也行');
});

check('reviewed Action replacements preserve safe, bust and optional-step identities', () => {
  actionLine(odds({ mode: 'rollover' }),'rollover:safe');
  actionLine(odds({ mode: 'rollover', kind: 'bust' }),'rollover:bust');
  actionLine(odds({ mode: 'track', kind: 'bust' }),'track:bust');
  actionLine(odds({ mode: 'track' }),'track:safe');
  actionLine(odds({ mode: 'fetch' }),'fetch:safe');
  actionLine(odds({ mode: 'fetch', kind: 'bust' }),'fetch:bust');
  actionLine(odds({ mode: 'walk' }),'walk:safe');
  assert.equal(react(odds({ mode: 'walk', kind: 'bust' })).actionLine, '狗在河边走');
  actionLine(odds({ mode: 'walk', params: { walkExtra: 1 } }),'walk:extra');
  const scored = odds({ count: 2 });
  scored.beforeBoard.cards = [{ id: 'dog-a', scored: false }, { id: 'dog-b', scored: false }];
  scored.afterBoard.cards = [{ id: 'dog-a', scored: true }, { id: 'dog-b', scored: true }];
  assert.equal(react(scored).headline, '成群结队');
  assert.equal(react({ ...scored, beforeBoard: scored.afterBoard }).headline, '各就各位');
});

check('small-reward and handover wording require an actual positive Bones balance', () => {
  const words = event => new Set(Array.from({ length: 48 }, (_, i) =>
    react({ ...event, id: 'bone-wording-' + i }).headline));
  const reward = { ...odds({ kind: 'reward', count: 1, probability: 0.3, risk: 0.2 }),
    rewardBones: 1, bonesSpent: 0, beforeBoard: { bones: 3 }, afterBoard: { bones: 4 } };
  assert.ok(words(reward).has('Every little helps'));
  for (const [before, after, spent] of [[3, 3, 1], [3, 2, 2]]) {
    assert.ok(!words({ ...reward, beforeBoard: { bones: before }, afterBoard: { bones: after }, bonesSpent: spent }).has('Every little helps'));
  }
  for (const afterBoard of [undefined, {}, { bones: '4' }, { bones: NaN }])
    assert.ok(!words({ ...reward, afterBoard }).has('Every little helps'));
  const resource = { ...reward, kind: 'resource', calculationSnapshot: { mode: 'stay' } };
  assert.ok(words(resource).has('Here you are'));
  assert.ok(!words({ ...resource, beforeBoard: undefined, afterBoard: undefined }).has('Here you are'));
  for (const event of [
    { ...reward, rewardBones: 0, afterBoard: { bones: 3 } },
    { ...reward, rewardBones: 5, afterBoard: { bones: 8 } },
    { ...reward, kind: 'bust' },
    { ...reward, kind: 'fill', actualFilled: 1 }
  ]) assert.ok(!words(event).has('Every little helps'));
});

console.log(number + ' journal reaction checks passed');

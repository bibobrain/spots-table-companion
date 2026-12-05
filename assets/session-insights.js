/* One current-game view: verified outcome odds, observed choices, and triggered moments.
 * No population rarity is inferred from a player's choices. Frozen literary copy is read only. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./journal-strategy.js'), require('./caption-engine.js'));
  else root.PipSessionInsights = factory(root.PipJournalStrategy, root.PipCaptions);
})(typeof globalThis !== 'undefined' ? globalThis : this, function (Strategy, Captions) {
  'use strict';
  const isObject = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  const integer = (value, min = 0) => Number.isSafeInteger(value) && value >= min;
  const unique = values => [...new Set(values)];
  const modeOf = record => record?.calculationSnapshot?.mode || record?.mode || '';
  const recordsOf = input => {
    const seen = new Set();
    return (Array.isArray(input) ? input : []).filter(record => {
      if (!isObject(record) || typeof record.id !== 'string' || !record.id || seen.has(record.id)) return false;
      seen.add(record.id); return true;
    });
  };
  const TIERS = Object.freeze([
    {key:'diamond', label:'极罕见', rank:4, max:.01, range:'<1%'},
    {key:'rare', label:'罕见', rank:3, max:.10, range:'1%–<10%'},
    {key:'uncommon', label:'稀有', rank:2, max:.20, range:'10%–<20%'},
    {key:'notable', label:'少见', rank:1, max:.50, range:'20%–<50%'},
    {key:'ordinary', label:'常见', rank:0, max:1, range:'50%–100%'}
  ].map(Object.freeze));
  // This edition is earned by one verified, settled result. It is never a forecast tier.
  const EXCLUSIVE_TIER = Object.freeze({key:'exclusive',label:'绝版',rank:5,range:'<0.1%'});
  function tier(p) {
    if (typeof p !== 'number' || !Number.isFinite(p) || p <= 0 || p > 1) return null;
    return TIERS.find(item => p < item.max || (item.key === 'ordinary' && p === 1)) || null;
  }
  function probabilityValue(value) {
    return typeof value === 'number' && Number.isFinite(value) && value >= -1e-10 && value <= 1 + 1e-10
      ? Math.max(0, Math.min(1, value)) : null;
  }
  // The retained observedProbability contract, without loading its historical joke pool.
  // An unresolved different branch does not invalidate this known outcome bucket.
  function probabilityOf(record) {
    if (!isObject(record) || !['fill','bust','reward'].includes(record.kind)) return null;
    const observed = probabilityValue(record.probability), snapshot = record.calculationSnapshot;
    if (!(observed > 0) || !isObject(snapshot) || snapshot.costPlan?.probabilityMatched === false ||
        snapshot.costPlan?.costPolicy === 'pre-roll-bust') return null;
    const distribution = snapshot.distribution;
    if (!isObject(distribution) || (distribution.invalid !== undefined && distribution.invalid !== false) ||
        distribution.resource != null || !Array.isArray(distribution.fills) || !distribution.fills.length) return null;
    const bust = probabilityValue(distribution.bust);
    const unknown = distribution.unknown === undefined ? 0 : probabilityValue(distribution.unknown);
    const fills = distribution.fills.map(probabilityValue);
    if (bust === null || unknown === null || fills.some(p => p === null) ||
        Math.abs(fills.reduce((sum,p) => sum+p, bust+unknown)-1) > 1e-6) return null;
    let expected = null;
    if (record.kind === 'bust') expected = bust;
    else if (record.bucket === '5+') expected = fills.slice(5).reduce((sum,p) => sum+p, 0);
    else if (integer(record.bucket) && record.bucket <= 4) expected = fills[record.bucket];
    return expected > 0 && Math.abs(observed-expected) <= 1e-7*Math.max(observed,expected) ? observed : null;
  }
  function percent(p) {
    if (typeof p !== 'number' || !Number.isFinite(p) || p < 0 || p > 1) return '';
    if (p === 0) return '0%';
    if (p === 1) return '100%';
    const value = p*100;
    if (value > 99.9) return '>99.9%';
    const rounded = value < .1 ? Number(value.toPrecision(3)) : Number(value.toFixed(value < 1 ? 2 : 1));
    // Rounding must not make a strictly rarer result appear to cross a tier boundary.
    const boundary = [.1,1,10,20,50].find(limit => value < limit && rounded >= limit);
    return (boundary ? '<'+boundary : rounded.toString())+'%';
  }
  function reciprocal(p) {
    if (!(p > 0) || p > 1) return '';
    const n = 1/p;
    const text = n >= 1e9 ? n.toExponential(2).replace('e+',' × 10^') :
      new Intl.NumberFormat('zh-CN',{maximumFractionDigits:n < 10 ? 1 : 0}).format(n);
    return '约 '+text+' 次同条件中一次';
  }
  function resultKey(record) {
    if (record.kind === 'bust') return 'bust';
    if (record.kind === 'resource') return 'resource';
    if (record.kind === 'unknown') return 'checkpoint';
    if (!['fill','reward'].includes(record.kind)) return null;
    const bucket = record.bucket === '5+' ? '5+' : integer(record.bucket) && record.bucket <= 4 ? record.bucket :
      record.kind === 'fill' && integer(record.actualFilled) ? Math.min(record.actualFilled,5) : null;
    return bucket === null ? null : record.kind+':'+(bucket === 5 ? '5+' : bucket);
  }
  function describe(record, input = []) {
    const records = recordsOf(input), mode = modeOf(record), key = resultKey(record);
    const isMoment = ['score','move','draw','skip','stop'].includes(record?.kind);
    const p = probabilityOf(record);
    const status = p !== null ? 'qualified' : isMoment ? 'moment' : record?.kind === 'resource' ? 'resource' :
      record?.kind === 'unknown' ? 'checkpoint' : 'unrated';
    const settlementKinds = ['fill','bust','reward'];
    const relevant = records.filter(row => modeOf(row) === mode && (settlementKinds.includes(record?.kind)
      ? settlementKinds.includes(row.kind) && resultKey(row) !== null : row.kind === record?.kind));
    const count = key === null ? 0 : relevant.filter(row => resultKey(row) === key).length;
    const frequency = {count,total:relevant.length,scope:'same-action-recorded-results',
      label:count > 0 ? String(count) : '',ariaLabel:count > 0 ? '同类结果 '+count+' 次' : ''};
    const scopeLabel = record?.kind === 'bust' ? 'BUST' : record?.kind === 'fill' ?
      '安全填上 '+(record.bucket === '5+' ? '5 颗以上' : record.bucket+' 颗') : record?.kind === 'reward' ?
      '获得 '+(record.bucket === '5+' ? '5 根以上骨头' : record.bucket+' 根骨头') : '';
    const scopeNote = record?.bucket === '5+' ? '概率对应“'+scopeLabel+'”这一类结果，'+
      (record.kind === 'reward' ? '本次实际获得 '+record.rewardBones+' 根骨头。' : '本次实际填上 '+record.actualFilled+' 颗。') : '';
    return {probability:p,probabilityLabel:p === null ? '' : percent(p),reciprocal:p === null ? '' : reciprocal(p),
      tier:tier(p),status,frequency,scopeLabel,scopeNote};
  }
  const patternAliases = Object.freeze({
    'choice-continue-single':'choice-continue',
    'choice-dig-room-cleared':'choice-dig-room',
    'choice-retrieve-fill-last':'choice-retrieve-fill',
    'choice-dogpile-yard-largest':'choice-dogpile-yard'
  });
  // A frequency is an observed count over a particular opportunity set. Its
  // tooltip states that set and the exact caption condition, never a broader
  // pattern's count or an imagined population probability.
  const patternFrequency = Object.freeze({
    'choice-full-dog-roll':['有未计分满牌，仍选择有爆掉可能的投掷。','风险与牌面可核对的投掷记录'],
    'choice-near-full-roll':['没有未计分满牌，但有已填过、只差一格的狗牌；爆掉概率至少 50%。','风险与牌面可核对的投掷记录'],
    'choice-risk-loaded':['带着至少 4 颗未计分骰，选择爆掉概率至少 50% 的投掷。','风险与牌面可核对的投掷记录'],
    'choice-risk-protect':['带着至少 4 颗未计分骰，选择爆掉概率不超过 20% 的投掷。','风险与牌面可核对的投掷记录'],
    'choice-empty-risk':['没有未计分骰，选择爆掉概率至少 50% 的投掷。','风险与牌面可核对的投掷记录'],
    'choice-bones-held':['有骨头可用，本次预设一根不用。','有骨头且用量可核对的投掷记录'],
    'choice-bones-reserve':['预设使用部分骨头，同时保留至少 1 根原库存。','有骨头且用量可核对的投掷记录'],
    'choice-bones-all':['把开始时持有的骨头全部投入本次投掷。','有骨头且用量可核对的投掷记录'],
    'choice-stop':['可追加投掷的方案停在首批。','Walk、Run、Chase 或有庭院骰的 Roll Over 方案'],
    'choice-continue':['可追加投掷的方案预设至少追加一次。','Walk、Run、Chase 或有庭院骰的 Roll Over 方案'],
    'choice-dig-room':['Dig 的投掷前调整减少了庭院点数。','庭院调整可核对的 Dig 记录'],
    'choice-dig-overflow':['Dig 的投掷前调整已使庭院超过 7 点。','庭院调整可核对的 Dig 记录'],
    'choice-retrieve-fill':['Retrieve 选定的固定点数有空位可填。','固定点数可核对的 Retrieve 选择（续掷不重复计入）'],
    'choice-retrieve-overflow':['Retrieve 的固定点数没有空位可填，放入庭院后超过 7 点。','固定点数可核对的 Retrieve 选择（续掷不重复计入）'],
    'choice-rollover-yard':['Roll Over 取回至少 1 颗庭院骰重掷。','有实际投掷的 Roll Over 方案'],
    'choice-dogpile-yard':['Dogpile 取回庭院旧骰，与 2 颗新骰一起投掷。','取骰选项可核对的 Dogpile 记录'],
    'choice-dogpile-dog':['Dogpile 取回未计分狗牌上的旧骰，与 2 颗新骰一起投掷。','取骰选项可核对的 Dogpile 记录'],
    'choice-playdead-bury':['Play Dead 选择埋骰取骨头。','已选择埋骰或填牌的 Play Dead 记录'],
    'choice-playdead-place':['Play Dead 选择填入狗牌。','已选择埋骰或填牌的 Play Dead 记录'],
    'choice-fetch-target':['Fetch 明确点名 1–6 中的一个点数。','明确点名的 Fetch 记录（不含自动选点）'],
    'choice-guard-small':['Guard 报 1 或 2 点。','明确报数的 Guard 记录（不含自动报数）'],
    'choice-guard-all':['Guard 报 6 点。','明确报数的 Guard 记录（不含自动报数）'],
    'choice-refill-empty':['库存为零时，通过资源行动获得骨头。','收支可核对的资源行动'],
    'choice-chew-stock':['库存至少有 1 根骨头时选择 Chew。','收支可核对的 Chew 记录'],
    'choice-beg-paws':['Beg 时至少有 1 枚爪印，领取爪印数加 1 根骨头。','收支与爪印可核对的 Beg 记录'],
    'choice-hunt-paws':['Hunt 时至少有 1 枚爪印，增加候选骰后仍只留 2 颗。','爪印可核对的 Hunt 记录'],
    'choice-bolt-stop':['Bolt 预设提前停手，余下骰数大于 0 且不超过爪印数。','骰数与爪印可核对、停点符合规则的 Bolt 方案'],
    'choice-after-bust-smaller':['普通投掷爆掉后，紧接着的普通投掷减少骰数，且爆掉概率更低。','普通投掷爆掉后紧接着的普通投掷记录'],
    'choice-dogpile-from-full-dog':['Dogpile 从未计分满牌取回 1 颗骰子，与 2 颗新骰一起投掷。','能确定是否从满牌取骰的 Dogpile 记录'],
    'choice-repeat-single-extra':['同一种行动相邻至少 3 次，均预设只追加一次；这些记录各计一次。','同一行动连续至少 3 次的可追加方案记录'],
    'choice-scavenge-edge':['庭院至少 5 点时选择 Scavenge。','牌面与用骨可核对的 Scavenge 记录'],
    'choice-track-spend':['Track 的方案预设使用至少 1 根骨头。','用骨可核对的 Track 记录'],
    'choice-track-empty':['库存为零时选择 Track。','用骨可核对的 Track 记录'],
    'choice-search':['选择 Search。','牌面与用骨可核对的 Search 记录'],
    'choice-trot-empty':['没有未计分骰时选择 Trot。','投掷前牌面可核对的 Trot 记录'],
    'choice-howl-full':['已有 6 只狗，Howl 因而跳过前置摸牌。','投掷前牌面可核对的 Howl 记录'],
    'choice-sprint-last':['至少 2 只狗已满或已计分，仅剩 1 只未满，Sprint 只掷 1 颗。','未完成狗牌数可核对的 Sprint 记录'],
    'choice-no-bones-risk':['库存为零，带着至少 4 颗未计分骰，选择爆掉概率至少 50% 的投掷。','库存可核对、带着至少 4 颗未计分骰且爆掉概率至少 50% 的投掷记录']
  });
  const captionFrequencyConditions = {};
  function frequencyCondition(ids, text) { for (const id of ids.split(' ')) captionFrequencyConditions[id] = text; }
  frequencyCondition('approved-live-from-death R3-020','Play Dead 选择埋骰取骨头。');
  frequencyCondition('R3-014','库存为零，Play Dead 选择埋骰；爆掉概率大于 0、小于 100%。');
  frequencyCondition('R3-099','1–6 点都各有至少 1 个空位，Play Dead 仍选择埋骰。');
  frequencyCondition('R4-055','狗牌还有空位，Play Dead 选择埋骰。');
  frequencyCondition('EN-009','带着至少 4 颗未计分骰；方案不会爆掉，且必定填上至少 1 格。');
  frequencyCondition('EN-014','带着至少 4 颗未计分骰，选择爆掉概率至少 75% 的投掷。');
  frequencyCondition('EN-013','至少有 1 枚爪印时选择 Hunt。');
  frequencyCondition('R3-003','至少有 1 枚爪印、库存为零时选择 Hunt。');
  frequencyCondition('R3-063','庭院至少 5 点时选择 Scavenge。');
  frequencyCondition('R4-056','有未计分满牌且狗牌还有空位，仍选择有爆掉可能的普通投掷。');
  frequencyCondition('R3-025','带着至少 4 颗未计分骰，预设至少掷 5 颗，且爆掉概率为 0。');
  frequencyCondition('R3-031 R3-079','Bolt 预设提前停手，余下骰数大于 0 且不超过爪印数。');
  frequencyCondition('R3-037','Bolt 留出的总骰数多于爪印数，并预设在余下骰数大于 0、不超过爪印数时停手。');
  frequencyCondition('R3-033 R3-060 R4-074','Chase 预设到第 3 或第 4 批。');
  frequencyCondition('R3-038','带着至少 4 颗未计分骰，Chase 预设到第 3 或第 4 批，且爆掉概率至少 50%。');
  frequencyCondition('R3-043','没有未计分骰、至少有 8 个空位，选择爆掉概率至少 50% 的投掷。');
  frequencyCondition('R3-047','Track 的方案预设使用至少 1 根骨头。');
  frequencyCondition('R3-048','库存至少 7 根骨头，本次预设一根不用。');
  frequencyCondition('R3-053','库存至少 3 根骨头时选择 Search。');
  frequencyCondition('R3-062 R3-094','Run 只掷首批 3 颗，预设不追加。');
  frequencyCondition('R3-066','库存为零、不用骨头的 Track。');
  frequencyCondition('R3-068','Roll Over 重掷庭院旧骰，预设不追加。');
  frequencyCondition('R3-070','没有未计分骰时选择 Trot。');
  frequencyCondition('R3-071','还有 1 点空位时，Guard 报 1 点。');
  frequencyCondition('R3-072','把库存中至少 5 根骨头全部投入本次投掷。');
  frequencyCondition('R3-073','Retrieve 选定的固定点数有空位可填。');
  frequencyCondition('R3-075 R4-088','已有 6 只狗，Howl 因而跳过前置摸牌。');
  frequencyCondition('R3-080','至少 2 只狗已满或已计分，仅剩 1 只未满，Sprint 只掷 1 颗。');
  frequencyCondition('R3-084','选择 Search。');
  frequencyCondition('R3-085','库存为零，带着至少 4 颗未计分骰，选择爆掉概率至少 50% 的投掷。');
  frequencyCondition('R3-087','Walk，或有庭院骰的 Roll Over，预设只追加 1 颗骰子。');
  frequencyCondition('R3-090','Fetch 点名 4、5 或 6 点，该点数恰有 1 或 2 个空位。');
  frequencyCondition('R3-092','Chase 预设到第 2 批。');
  frequencyCondition('R3-097 R4-035','Guard 报 1 或 2 点。');
  frequencyCondition('R4-002 R4-053','Dig 调整至少一次，并减少了庭院点数。');
  frequencyCondition('R4-044','本次预设使用骨头，同时保留至少 2 根原库存。');
  frequencyCondition('R4-057','把开始时持有的骨头全部投入本次投掷。');
  Object.freeze(captionFrequencyConditions);
  function exactFrequencyCondition(pattern, caption) {
    if (caption.id === 'R3-017') return pattern.id === 'choice-full-dog-roll' ?
      '有未计分满牌，选择爆掉概率至少 25% 的投掷。' :
      '没有未计分满牌；有一只至少 3 格、只差一格的狗，选择爆掉概率至少 50% 的投掷。';
    if (caption.id === 'ZH-010') return pattern.frequencyCondition;
    return captionFrequencyConditions[caption.id] || caption.condition || '';
  }
  const patternCatalog = Object.freeze([
    ['choice-full-dog-roll','满牌仍继续','已填满但未计分的牌，还留在下一次投掷里。','risk-context',['full-progress','near-full-progress']],
    ['choice-near-full-roll','差一格仍继续','离填满只差一步，仍选择继续投掷。','risk-context',['near-full-progress']],
    ['choice-risk-loaded','带着进度冒险','已有进度可失去，仍选择较高风险的方案。','risk-context',['risk']],
    ['choice-risk-protect','护住已有进度','带着未计分进度时，多选较低风险的方案。','risk-context',['protected','guaranteed-progress']],
    ['choice-empty-risk','空牌时敢冒险','尚无未计分进度时，仍选择较高风险的方案。','risk-context',['blank']],
    ['choice-bones-held','有骨头，先留着','手里有骨头，这次仍选择不用。','bones',['reserve','keep-stock']],
    ['choice-bones-reserve','用一些，留后手','本次使用部分骨头，同时留下原库存。','bones',['reserve-part']],
    ['choice-bones-all','用尽当次库存','把开始时持有的骨头投入这次行动。','bones',['all-bones','last-bone']],
    ['choice-stop','按计划收手','有追加选项时，把方案停在首批。','plans',['run-stop','rollover-stop']],
    ['choice-continue','预设继续投掷','所选方案包含后续追加投掷。','plans',['one-extra','chase-growing','chase-double']],
    ['choice-dig-room','先为庭院减负','先用 Dig 减少庭院点数，再准备投骰。','yard',['dig']],
    ['choice-dig-overflow','Dig 调整已超限','掷骰前的调整已使庭院超过七点。','yard',['prebust']],
    ['choice-retrieve-fill','固定骰先落位','Retrieve 的固定点数先用来填空位。','action-choice',['retrieve-fit']],
    ['choice-retrieve-overflow','Retrieve 已超限','固定骰无处可放，入庭院时已超过上限。','yard',['prebust']],
    ['choice-rollover-yard','庭院骰重来一遍','用 Roll Over 取回庭院里的骰子重掷。','yard',['reuse','rollover-stop']],
    ['choice-dogpile-yard','庭院旧骰再利用','Dogpile 取回庭院中的旧骰一起掷。','reuse',['reuse']],
    ['choice-dogpile-dog','牌上旧骰再利用','Dogpile 取回未计分狗牌上的骰子重掷。','reuse',['borrowed-die']],
    ['choice-playdead-bury','用埋骰换骨头','Play Dead 选择埋骰取骨头的方案。','action-choice',['bury']],
    ['choice-playdead-place','先填牌，再谈骨头','Play Dead 选择填入狗牌的方案。','action-choice',[]],
    ['choice-fetch-target','瞄准一个点数','Fetch 先选定希望保留的点数。','action-choice',['fetch']],
    ['choice-guard-small','把高点骰挡在外面','Guard 选择较低门槛，退回高点骰。','action-choice',['guard']],
    ['choice-guard-all','四颗骰子全接住','Guard 报六点，四颗骰子都要安置。','action-choice',['guard-six']],
    ['choice-refill-empty','空池先补给','骨头库存为零时，通过资源行动补充。','bones',[]],
    ['choice-chew-stock','用库存扩大库存','手中已有骨头时，选择 Chew 增加储备。','bones',[]],
    ['choice-beg-paws','爪印换补给','Beg 利用未计分狗牌上的爪印多拿骨头。','bonus',['beg']],
    ['choice-hunt-paws','多掷几颗，只留两颗','Hunt 借爪印增加候选骰，再保留两颗。','bonus',['hunt']],
    ['choice-bolt-stop','给 Bolt 留个停点','Bolt 的方案在允许的爪印边界提前停手。','plans',['bolt-stop']],
    ['choice-after-bust-smaller','爆掉之后收紧','同一连续经过中，爆掉后减少普通骰数，方案风险也降低。','risk-context',['after-bust']],
    ['choice-dogpile-from-full-dog','满牌取骰再开','从已填满、尚未计分的狗牌取回骰子，重新加入投掷。','reuse',['reopen']],
    ['choice-repeat-single-extra','连续只多一次','相邻三次同一种行动，都预设只追加一次。','plans',[]],
    ['choice-scavenge-edge','拥挤庭院里的 Scavenge','庭院已有至少五点时选择 Scavenge。','yard',['scavenge']],
    ['choice-track-spend','为 Track 留出骨头','Track 的方案包含用骨头重掷。','action-choice',['track']],
    ['choice-track-empty','没有骨头的 Track','骨头池为零时选择 Track。','action-choice',['track']],
    ['choice-search','选择 Search','选择 Search，并保留当时可核对的库存与方案。','action-choice',['search']],
    ['choice-trot-empty','没有骰子可移动的 Trot','没有未计分骰子时选择 Trot。','action-choice',['trot-empty']],
    ['choice-howl-full','六只狗时的 Howl','已有六只狗，Howl 的前置摸牌被跳过。','action-choice',['howl-full']],
    ['choice-sprint-last','只剩一只未填满','至少两只狗已满或已计分，Sprint 只需掷一颗。','action-choice',['sprint']],
    ['choice-no-bones-risk','没有骨头，仍带进度冒险','库存为零，仍让至少四颗未计分骰承担较高风险。','bones',['missing-bone']]
  ].map(([id,title,description,group,captionGroups]) => {
    const [frequencyCondition,frequencyOpportunities] = patternFrequency[id];
    const pattern = {id,title,description,group,captionGroups:Object.freeze(captionGroups),frequencyCondition,frequencyOpportunities};
    // Pre-resolve every current caption so a narrower quote cannot inherit a
    // generic condition merely because its parent pattern happened to match.
    const conditions = Object.fromEntries(Object.values(Captions.rules).filter(caption => captionGroups.includes(caption.group) &&
      (caption.lane === 'choice' || caption.lane === 'sequence' && ['keep-stock','after-bust'].includes(caption.group)))
      .map(caption => [caption.id,exactFrequencyCondition(pattern,caption)]));
    return Object.freeze({...pattern,frequencyConditions:Object.freeze(conditions)});
  }));
  const catalogById = new Map(patternCatalog.map(item => [item.id,item]));
  function strategyPatterns(records,moments=[]) {
    const details = Strategy.inspect(records,{moments}).details.filter(item => item.kind === 'choice');
    const groups = new Map();
    for (const detail of details) {
      const id = patternAliases[detail.id] || detail.id, definition = catalogById.get(id);
      if (!definition) continue;
      const previous = groups.get(id), recordIds = unique([...(previous?.recordIds || []),...(detail.recordIds || [])]);
      const eligibleRecordIds = unique([...(previous?.eligibleRecordIds || []),...(detail.eligibleRecordIds || [])]);
      const eligibleCount = eligibleRecordIds.length || detail.eligibleCount || recordIds.length;
      groups.set(id,{...definition,count:recordIds.length,eligibleCount,share:eligibleCount ? recordIds.length/eligibleCount : 0,
        recordIds,eligibleRecordIds,basis:detail.basis || '',priority:Math.max(previous?.priority || 0,detail.priority || 0),
        runCount:detail.facts?.runCount ?? detail.runCount ?? null,
        suppresses:unique([...(previous?.suppresses || []),...(detail.suppresses || [])]).map(key => patternAliases[key] || key)});
    }
    return [...groups.values()].filter(item => item.count > 0)
      .sort((a,b) => b.count-a.count || b.priority-a.priority || a.id.localeCompare(b.id));
  }
  // Only these already-verified trajectories describe the current decision,
  // rather than its eventual result. Outcome captions never become strategy.
  const decisionSequences = new Set(['keep-stock','after-bust']);
  function strategyFrequencyHint(pattern, caption, occurrences, eligibleCount) {
    const condition = pattern.frequencyConditions[caption.id];
    if (!condition) return '';
    let hint = condition+' '+pattern.frequencyOpportunities+'共 '+eligibleCount+' 次，其中 '+occurrences+' 次符合。';
    if (caption.group === 'keep-stock') hint += ' 从连续第 3 次起，每符合一次记一次。';
    if (pattern.runCount > 0 && occurrences === pattern.count) hint += ' 分布在 '+pattern.runCount+' 段连续记录里。';
    return hint;
  }
  function compareReadings(a, b) {
    // Repeated choices that form a majority of their own eligible opportunities
    // lead, followed by other repeated choices, then single observations. This
    // is an editorial order, not a probability or a comparison of raw counts
    // across incompatible denominators. A 1/1 cannot outrank repeated evidence.
    return b.supportLevel-a.supportLevel || b.pattern.priority-a.pattern.priority ||
      b.share-a.share || b.occurrences-a.occurrences || b.caption.priority-a.caption.priority ||
      a.id.localeCompare(b.id);
  }
  function strategyReadings(patterns, records, moments=[]) {
    // Read predicates once. Rotating which Action caption is shown must never
    // change the frequency of any genuinely matching strategy caption.
    const matches = new Map(records.map(record => [record.id,Captions.matches(record,{history:records,moments})
      .filter(item => item.lane === 'choice' || item.lane === 'sequence' && decisionSequences.has(item.group))]));
    const readings = [];
    for (const pattern of patterns) {
      if (!pattern.captionGroups.length) continue;
      const candidates = new Map(), ids = new Set(pattern.recordIds);
      for (const record of records) {
        if (!ids.has(record.id)) continue;
        for (const item of matches.get(record.id) || []) {
          if (!pattern.captionGroups.includes(item.group)) continue;
          const previous = candidates.get(item.id);
          candidates.set(item.id,{caption:item,supportingRecordIds:unique([...(previous?.supportingRecordIds || []),record.id])});
        }
      }
      for (const candidate of candidates.values()) {
        const occurrences = candidate.supportingRecordIds.length, eligibleCount = pattern.eligibleCount;
        if (!occurrences || !eligibleCount || occurrences > eligibleCount) continue;
        const recordId = candidate.supportingRecordIds.at(-1);
        readings.push({id:pattern.id+':'+candidate.caption.id,pattern,group:pattern.group,
          caption:{...candidate.caption,recordId,occurrences},occurrences,eligibleCount,
          frequencyHint:strategyFrequencyHint(pattern,candidate.caption,occurrences,eligibleCount),
          supportingRecordIds:candidate.supportingRecordIds,recordId,patternCount:pattern.count,
          share:occurrences/eligibleCount,supportLevel:occurrences >= 2 ? (occurrences*2 >= eligibleCount ? 2 : 1) : 0});
      }
    }
    return readings.sort(compareReadings);
  }
  function strategyHighlights(readings) {
    const selected = [], groups = new Set(), captions = new Set();
    for (const reading of readings) {
      if (groups.has(reading.group) || captions.has(reading.caption.id)) continue;
      const covered = new Set(selected.filter(item => item.pattern.suppresses.includes(reading.pattern.id))
        .flatMap(item => item.supportingRecordIds));
      if (reading.supportingRecordIds.every(id => covered.has(id))) continue;
      selected.push(reading);groups.add(reading.group);captions.add(reading.caption.id);
      if (selected.length === 3) break;
    }
    return selected;
  }
  function strategy(records,moments=[]) {
    const patterns = strategyPatterns(records,moments), readings = strategyReadings(patterns,records,moments), highlights = strategyHighlights(readings);
    const leading = highlights[0] || null, focus = leading?.pattern || patterns[0] || null;
    const facts = records.map(record => Captions.facts(record)).filter(Boolean);
    const known = facts.filter(item => item.plan || item.resource || item.preBust);
    const decisions = facts.filter(item => Strategy.initialChoice(item.r));
    const riskRows = decisions.filter(item => item.plan && item.risk !== null);
    const low = riskRows.filter(item => item.risk <= .2).length, high = riskRows.filter(item => item.risk >= .5).length;
    const stock = decisions.filter(item => item.plan && item.stock > 0 && item.budget !== null);
    const held = stock.filter(item => item.budget === 0).length, partial = stock.filter(item => item.budget > 0 && item.reserve > 0).length;
    const all = stock.filter(item => item.budget === item.stock).length;
    const facets = [];
    if (riskRows.length) facets.push({label:'风险',value:low+' 次低风险 · '+high+' 次高风险',basis:'共 '+riskRows.length+' 次完整方案；低风险 ≤20%，高风险 ≥50%'});
    if (stock.length) facets.push({label:'骨头',value:'留着 '+held+' · 部分用 '+partial+' · 用尽 '+all,basis:'仅看开始时有骨头、且用量可核对的 '+stock.length+' 次'});
    const stop = patterns.find(item => item.id === 'choice-stop'), continuing = patterns.find(item => item.id === 'choice-continue');
    if (stop || continuing) facets.push({label:'节奏',value:'首批停 '+(stop?.count || 0)+' · 预设追加 '+(continuing?.count || 0),basis:'记录的是当时选择的方案'});
    let title = focus?.title || (known.length ? '先看局面，再走一步' : records.length ? '先把经过记下来' : '这一局，刚开始');
    let description = focus ? focus.description+' 在 '+focus.eligibleCount+' 次可判断的机会里出现 '+focus.count+' 次。' :
      records.length ? '已有 '+records.length+' 次记录；还没有足够的选择依据形成主调。' : '记下行动后，这里会逐渐看出这一局的走法。';
    if (focus?.runCount > 0) description = focus.description+' '+focus.count+'／'+focus.eligibleCount+
      ' 手支持这个走法，形成 '+focus.runCount+' 段连续经过。';
    if (!focus && riskRows.length >= 2) {
      if (low/riskRows.length >= 2/3) {title='多数时候选低风险';description=low+'／'+riskRows.length+' 次完整方案的爆掉概率不超过 20%。';}
      else if (high/riskRows.length >= 2/3) {title='多数时候选择冒险';description=high+'／'+riskRows.length+' 次完整方案的爆掉概率至少 50%。';}
      else if (low > 0 && high > 0) {title='风险随局面变化';description='低风险与高风险方案都有出现，暂时没有一种走法占主导。';}
      else {
        const risks = riskRows.map(item => item.risk), min = Math.min(...risks), max = Math.max(...risks);
        title = low === 0 && high === 0 ? '风险在中间区间' : '按当时风险作选择';
        description = riskRows.length+' 次完整方案的爆掉概率'+(min === max ? '都是 '+percent(min) :
          '介于 '+percent(min)+' 与 '+percent(max))+'。';
      }
    }
    return {title,description,provisional:known.length < 3 || (leading ? leading.occurrences < 2 : focus ? focus.count < 2 : true),knownCount:known.length,
      totalCount:records.length,caption:leading?.caption || null,focus,facets,patterns,readings,highlights};
  }
  const triggerLabels = Object.freeze({
    'repeat-extra':'连续只多一次','keep-stock':'连续留住库存','costly-deferral':'骨头还留着，进度已经失去','same-cost':'同样的投入，换了结果',
    'less-room':'空位变少，风险变高','replenish-use':'补上再用','keep-one':'连续留有后手',
    'after-bust':'爆掉之后收紧','use-reserve':'终于动用储备','late-bones':'爆掉以后才有骨头',
    'rebuild':'同一批狗牌，又从头来过','reopen-again':'同一张满牌再次重开',
    'rare':'小于 0.1% 的结果','reopen-loss':'满牌重开后爆掉','same-die':'旧骰回到原格',
    'last-straw':'最后一根稻草','all-sixes':'这一批全是六点','last-dog':'最后一格到位',
    'rollover-stall':'转了一圈又回来','survival':'险中留下进度','spread':'一手分到三张牌',
    'promising-stall':'本来很有把握','gobble':'没有空位，七根全留','track-partial':'保留一部分，重掷另一部分',
    'nothing-kept':'一颗也没有留下'
  });
  const specialOutcomeGroups = new Set(['rare','reopen-loss','same-die','last-straw','all-sixes','last-dog',
    'rollover-stall','survival','spread','promising-stall','gobble','track-partial','nothing-kept']);
  const specialChoices = new Set(['approved-dice-or-die','R4-003','R4-004','R4-006',
    'anchor-cliff-dogwalk','R4-076','R3-042','R3-045','R3-054','R4-059',
    'R3-006','R4-080','R3-038','R4-094']);
  const choiceLabels = Object.freeze({reopen:'满牌取骰再开',risk:'带着进度走险路',reserve:'有骨头，仍让进度冒险',
    'all-bones':'把库存压在这一手','last-bone':'用上最后一根骨头',scavenge:'庭院满着，仍有安全方案',
    'chase-growing':'继续扩大下一批',fetch:'点名了一个无处安放的点数'});
  function achievements(table, records) {
    const moments=table?.moments||[];
    const found = new Map();
    const add = (item,record,detail,odds) => {
      const id = item.id, old = found.get(id), recordIds = unique([...(old?.recordIds || []),record.id]);
      found.set(id,{id,title:triggerLabels[item.group] || '这局留下的一笔',detail,caption:item,
        recordId:record.id,recordIds,count:recordIds.length,tier:odds?.tier || null,
        probability:odds?.probability ?? null,probabilityLabel:odds?.probabilityLabel || '',scopeLabel:odds?.scopeLabel || ''});
    };
    for (const record of records) {
      const result = Captions.forRecord(record,{history:records,moments}), odds = describe(record,records);
      if (result.sequence && result.sequence.group !== 'first') {
        add(result.sequence,record,triggerLabels[result.sequence.group]+' · 第 '+record.sequence+' 手形成',null);
      }
      const exclusive = odds.probability !== null && odds.probability < .001 ?
        result.matches.find(item => item.id === 'ZH-024' && item.lane === 'outcome' && item.group === 'rare') : null;
      const outcome = exclusive || result.matches.filter(item => item.lane === 'outcome' && specialOutcomeGroups.has(item.group) && item.group !== 'rare')
        .sort((a,b) => b.priority-a.priority || a.id.localeCompare(b.id))[0];
      // A specific achievement can be rarer than its fill-count bucket.
      // Only ZH-024 earns the exclusive edition from that verified bucket.
      if (outcome) add(outcome,record,'第 '+record.sequence+' 手 · '+(outcome.evidence || ''),exclusive ? {...odds,tier:EXCLUSIVE_TIER} : null);
      // Completing the whole group is an independent achievement, even when
      // a rarer outcome is the main caption for this same action.
      const groupScore = result.matches.find(item => item.lane === 'outcome' && item.group === 'pack-score');
      if (groupScore) add(groupScore,record,groupScore.evidence,null);
      if (result.choice && specialChoices.has(result.choice.id)) {
        add(result.choice,record,'第 '+record.sequence+' 手 · '+result.choice.evidence,null);
        found.get(result.choice.id).title=choiceLabels[result.choice.group] || '这一手的特别选择';
      }
    }
    for (const moment of recordsOf(table?.moments)) {
      const groupScore = Captions.forMoment(moment).matches.find(item => item.group === 'pack-score');
      if (groupScore) add(groupScore,moment,groupScore.evidence,null);
    }
    const ending = Captions.ending(table)[0];
    if (ending) found.set(ending.id,{id:ending.id,title:'这一局的结尾',detail:ending.evidence,caption:ending,
      recordId:null,recordIds:[],count:1,tier:null});
    return [...found.values()];
  }
  function analyze(table) {
    const records = recordsOf(table?.records), qualified = records.map(record => ({record,odds:describe(record,records)}))
      .filter(item => item.odds.probability !== null);
    let rarest = null;
    for (const item of qualified) if (!rarest || item.odds.probability < rarest.odds.probability) rarest = item;
    return {recordCount:records.length,qualifiedCount:qualified.length,rarest,strategy:strategy(records,table?.moments||[]),
      achievements:achievements(table || {},records)};
  }
  return Object.freeze({tier,tiers:TIERS,probabilityOf,percent,reciprocal,describe,analyze,patternCatalog,patternAliases});
});

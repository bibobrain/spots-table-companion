(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipJournalStrategy = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // These bands describe the recorded plans, not a player's personality or
  // whether a particular move was optimal. Outcomes never vote on a style.
  const LOW_RISK = 0.2;
  const HIGH_RISK = 0.5;
  const ROUNDING_EPSILON = 1e-10;
  const UNKNOWN_EPSILON = 1e-9;
  const MASS_EPSILON = 1e-6;
  const MATCH_EPSILON = 1e-7;

  function object(value) {
    return value !== null && typeof value === 'object' && !Array.isArray(value);
  }

  function probability(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) ||
        value < -ROUNDING_EPSILON || value > 1 + ROUNDING_EPSILON) return null;
    return Math.min(1, Math.max(0, value));
  }

  /**
   * Return a matched, complete plan's pre-action BUST probability, or null.
   *
   * New records explicitly preserve their frozen plan's outcome probability
   * even when the settled result cannot carry a comparable rarity probability.
   * Legacy records still require their original observed-outcome probability.
   * Either value must match the same outcome bucket in the saved distribution.
   * A distribution with an unresolved new-card branch is not a complete risk.
   * Zero BUST risk is valid; callers must compare with null, not truthiness.
   */
  function riskOf(record) {
    if (!object(record) || !['fill', 'bust', 'reward'].includes(record.kind)) return null;
    const outcomeProbability = probability(record.probabilityScope === 'planned-outcome' ? record.planProbability : record.probability);
    if (outcomeProbability === null || outcomeProbability <= 0) return null;
    const snapshot = record.calculationSnapshot;
    const distribution = object(snapshot) && snapshot.distribution;
    if (!object(distribution) ||
        (distribution.invalid !== undefined && distribution.invalid !== false) ||
        distribution.resource != null || !Array.isArray(distribution.fills) ||
        distribution.fills.length === 0) return null;

    const bust = probability(distribution.bust);
    const unknown = distribution.unknown === undefined ? 0 : probability(distribution.unknown);
    if (bust === null || unknown === null || unknown > UNKNOWN_EPSILON) return null;

    const fills = [];
    let mass = bust + unknown;
    for (const value of distribution.fills) {
      const p = probability(value);
      if (p === null) return null;
      fills.push(p);
      mass += p;
    }
    if (Math.abs(mass - 1) > MASS_EPSILON) return null;

    let expected;
    if (record.kind === 'bust') expected = bust;
    else if (record.bucket === '5+') expected = fills.slice(5).reduce((sum, p) => sum + p, 0);
    else if (Number.isInteger(record.bucket) && record.bucket >= 0 && record.bucket <= 4) {
      expected = fills[record.bucket];
    } else return null;
    if (!(expected > 0) ||
        Math.abs(outcomeProbability - expected) > MATCH_EPSILON * Math.max(outcomeProbability, expected)) return null;
    return bust;
  }

  function percent(value) {
    if (value === 0) return '0%';
    if (value < 0.001) return '<0.1%';
    if (value === 1) return '100%';
    if (value > 0.999) return '>99.9%';
    return (value * 100).toFixed(1).replace(/\.0$/, '') + '%';
  }

  function lowRisk(value) { return value <= LOW_RISK + ROUNDING_EPSILON; }
  function highRisk(value) { return value >= HIGH_RISK - ROUNDING_EPSILON; }

  /**
   * Derive a journal card from the records currently present. There is no
   * persistent counter: undo, restore and omitted actions need no special path.
   * Stable keys: empty, steady, bold, varied, measured, resources, new-card,
   * unrated. Reviewed titles retain their scope in the factual basis. The empty journal
   * title remains hidden by the page; missing risk never becomes a risk style.
   */
  function summarize(input) {
    const records = Array.isArray(input) ? input.filter(object) : [];
    const recordCount = records.length;
    const risks = records.map(riskOf).filter(value => value !== null);
    const knownRiskCount = risks.length;
    const resourceCount = records.filter(record => record.kind === 'resource').length;
    const newCardCount = records.filter(record => record.kind === 'unknown').length;
    const counts = { recordCount, knownRiskCount };
    const scope = recordCount + ' 笔已记录 · ' + knownRiskCount + ' 次方案可比';
    const card = (key, title, text, basis) => ({ key, title, text, basis, ...counts });

    if (recordCount === 0) {
      return card('empty', '跃跃欲试', '', '只评价已记录的操作');
    }
    if (knownRiskCount === 0) {
      if (resourceCount === recordCount) {
        return card('resources', recordCount === 1 ? '零花钱' : '吃货',
          '',
          recordCount + ' 笔已记录 · 都是骨头操作');
      }
      if (newCardCount === recordCount) {
        return card('new-card', recordCount === 1 ? "Who's There?" : 'The more the merrier',
          '',
          recordCount + ' 笔已记录 · 都是补新狗牌的节点');
      }
      return card('unrated', recordCount === 1 ? 'Hmm' : '我再想想',
        '',
        recordCount + ' 笔已记录 · 暂无可比的事前风险');
    }

    if (knownRiskCount === 1) {
      const risk = risks[0];
      const basis = scope + ' · 事前爆掉风险 ' + percent(risk);
      if (lowRisk(risk)) {
        return card('steady', 'Safety first',
          '', basis);
      }
      if (highRisk(risk)) {
        return card('bold', '悬崖边遛狗',
          '', basis);
      }
      return card('measured', 'Cross your paws',
        '', basis);
    }

    const lowCount = risks.filter(lowRisk).length;
    const highCount = risks.filter(highRisk).length;
    if (lowCount * 3 >= knownRiskCount * 2) {
      return card('steady', '稳如老狗',
        '',
        scope + ' · ' + lowCount + ' 次事前爆掉风险 ≤20%');
    }
    if (highCount * 3 >= knownRiskCount * 2) {
      return card('bold', '悬崖边遛狗',
        '',
        scope + ' · ' + highCount + ' 次事前爆掉风险 ≥50%');
    }
    if (lowCount > 0 && highCount > 0) {
      return card('varied', '每样来一点',
        '',
        scope + ' · 低风险 ' + lowCount + ' 次，高风险 ' + highCount + ' 次');
    }
    return card('measured', 'Suits me',
      '',
      scope + ' · 事前爆掉风险 ' + percent(risks.reduce((a, b) => Math.min(a, b))) + '—' +
        percent(risks.reduce((a, b) => Math.max(a, b))));
  }

  // Supplemental, record-scoped observations. These never vote on riskOf()
  // or summarize(). Each detail retains its factual basis beside the short title.
  const DETAIL_MODES = new Set(['normal','fetch','guard','hunt','search','scavenge','track','walk','run','chase','bolt','sprint','dogpile','rollover','dig','retrieve','trot','howl','beg','chew','gobble','playdead','stay']);
  const DETAIL_KINDS = new Set(['fill','bust','reward','resource','unknown']);
  const DETAIL_COPY = Object.freeze({
  "exposedHigh": "家底带出门",
  "exposedLow": "护食",
  "emptyHigh": "轻装上阵",
  "boneIncome": "Nom nom nom",
  "boneIncomeMany": "又开饭了",
  "boneSpend": "Foot the bill",
  "boneNetGain": "Sweet",
  "boneNetLoss": "入不敷出",
  "bonesHeldFill": "备而不用",
  "boneStockUsedUp": "Bone dry",
  "yardRelief": "腾个地儿",
  "yardCleared": "一干二净",
  "yardEdge": "On the nose",
  "packPlacement": "分头行动",
  "focusedPlacement": "都归你了",
  "dogsCompleted": "满满当当",
  "multiDogsCompleted": "齐头并进",
  "extensionPlans": "再遛一会儿",
  "walkStopPlans": "到此为止",
  "bonusPlans": "Give paw",
  "oldDieReuse": "Hello again",
  "actionVariety": "花样不少"
});
  const DETAIL_VARIANTS = {
  "exposedHigh": [
    {
      "text": "Playing with fire"
    }
  ],
  "emptyHigh": [
    {
      "text": "Playing with fire"
    }
  ],
  "oldDieReuse": [
    {
      "text": "Well, well, well"
    },
    {
      "text": "There and back"
    }
  ],
  "boneIncomeMany": [
    {
      "text": "But who's counting?"
    },
    {
      "text": "Order up"
    }
  ],
  "boneIncome": [
    {
      "text": "Order up"
    }
  ],
  "extensionPlans": [
    {
      "text": "Encore"
    }
  ],
  "dogsCompleted": [
    {
      "text": "Bullseye"
    },
    {
      "text": "Bingo"
    }
  ],
  "yardCleared": [
    {
      "text": "Sorted"
    },
    {
      "text": "Tidy"
    },
    {
      "text": "一扫而光"
    }
  ],
  "multiDogsCompleted": [
    {
      "text": "Bingo"
    },
    {
      "text": "一箭双雕",
      "guard": "twoDogsCompleted"
    }
  ],
  "actionVariety": [
    {
      "text": "十八般武艺"
    }
  ],
  "bonusPlans": [
    {
      "text": "露一爪"
    },
    {
      "text": "一爪之力"
    }
  ],
  "packPlacement": [
    {
      "text": "各忙各的"
    },
    {
      "text": "一拥而上"
    },
    {
      "text": "各得其所"
    }
  ],
  "yardEdge": [
    {
      "text": "满而不溢"
    }
  ]
};
  function detailTitle(copyKey, matches, basis, facts) {
    const primary = DETAIL_COPY[copyKey];
    const variants = (DETAIL_VARIANTS[copyKey] || []).filter(item =>
      !item.guard || (item.guard === 'twoDogsCompleted' && facts.dogsMin === 2 && facts.dogsMax === 2));
    if (!variants.length) return primary;
    const ids = matches.map(row => row.record.id).filter(id => typeof id === 'string' || typeof id === 'number').map(String).sort();
    const seed = copyKey + ':' + JSON.stringify(ids) + ':' + basis;
    let hash = 2166136261;
    for (let i = 0; i < seed.length; i++) hash = Math.imul(hash ^ seed.charCodeAt(i), 16777619);
    return (hash & 1) === 0 ? primary : variants[(hash >>> 1) % variants.length].text;
  }
  const detailInt = (value, lo = 0, hi = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= lo && value <= hi;
  const detailMode = record => object(record.calculationSnapshot) && DETAIL_MODES.has(record.calculationSnapshot.mode) ? record.calculationSnapshot.mode : null;
  const detailParams = record => object(record.calculationSnapshot) && object(record.calculationSnapshot.params) ? record.calculationSnapshot.params : null;
  const detailSum = values => values.reduce((n, value) => n + BigInt(value), 0n).toString();
  const detailRange = values => Math.min(...values) === Math.max(...values) ? String(values[0]) : Math.min(...values) + '–' + Math.max(...values);
  function detailCards(board) {
    if (!object(board) || !Array.isArray(board.cards) || board.cards.length > 6) return null;
    const seen = new Set();
    for (const card of board.cards) {
      if (!object(card) || typeof card.id !== 'string' || !card.id || seen.has(card.id) ||
          typeof card.scored !== 'boolean' || !Array.isArray(card.faces) || card.faces.length < 1 || card.faces.length > 4 ||
          !Array.from(card.faces).every(face => detailInt(face, 1, 6)) || !Array.isArray(card.filled) ||
          card.filled.length !== card.faces.length || !Array.from(card.filled).every(value => typeof value === 'boolean')) return null;
      seen.add(card.id);
    }
    return board.cards;
  }
  function detailDice(board) {
    if (!object(board) || !detailInt(board.yard, 0, 7) || !Array.isArray(board.yardDice) ||
        board.yardDice.length > 7 || !Array.from(board.yardDice).every(face => detailInt(face, 1, 6)) ||
        board.yardDice.reduce((n, face) => n + face, 0) !== board.yard) return null;
    return board.yardDice;
  }
  const detailSameDice = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length &&
    a.slice().sort((x,y) => x-y).every((v,i) => v === b.slice().sort((x,y) => x-y)[i]);
  function detailPlacement(record) {
    if (!['fill','reward','unknown'].includes(record.kind) || !detailInt(record.actualFilled, 0, 24) ||
        !Array.isArray(record.placements) || record.placements.length !== record.actualFilled || !Array.isArray(record.removals)) return null;
    const before = detailCards(record.beforeBoard), after = detailCards(record.afterBoard);
    if (!before || !after || before.length !== after.length) return null;
    const next = new Map(before.map(card => [card.id, {card, filled:card.filled.slice()}]));
    const changedDogs = new Set();
    for (const [refs, place] of [[record.removals, false], [record.placements, true]]) {
      const seen = new Set();
      for (const ref of refs) {
        if (!object(ref) || typeof ref.dogId !== 'string' || !detailInt(ref.slot)) return null;
        const entry = next.get(ref.dogId), key = ref.dogId + ':' + ref.slot;
        if (!entry || entry.card.scored || ref.slot >= entry.filled.length || entry.filled[ref.slot] === place || seen.has(key)) return null;
        seen.add(key); entry.filled[ref.slot] = place;
        if (place) changedDogs.add(ref.dogId);
      }
    }
    let completed = 0;
    for (const card of after) {
      const entry = next.get(card.id);
      if (!entry || entry.card.scored !== card.scored || entry.card.faces.length !== card.faces.length ||
          !card.faces.every((v,i) => v === entry.card.faces[i]) || !card.filled.every((v,i) => v === entry.filled[i])) return null;
      if (!card.scored && !entry.card.filled.every(Boolean) && card.filled.every(Boolean)) completed++;
    }
    return {dogs:changedDogs.size, completed};
  }
  function detailBones(record) {
    const before = record.beforeBoard, after = record.afterBoard;
    if (!object(before) || !object(after) || !detailInt(before.bones) || !detailInt(after.bones)) return null;
    if (record.kind === 'resource') {
      const delta = after.bones - before.bones;
      if (record.rewardBones !== undefined && record.rewardBones !== delta) return null;
      return {gain:Math.max(0,delta), spent:0, delta, before:before.bones, after:after.bones};
    }
    if (!DETAIL_KINDS.has(record.kind) || !detailMode(record) || !detailInt(record.bonesSpent, 0, before.bones)) return null;
    const gain = record.kind === 'reward' ? record.rewardBones : 0;
    if (!detailInt(gain) || BigInt(after.bones) !== BigInt(before.bones) - BigInt(record.bonesSpent) + BigInt(gain)) return null;
    return {gain, spent:record.bonesSpent, delta:after.bones-before.bones, before:before.bones, after:after.bones};
  }
  function detailReused(record, placement) {
    if (detailMode(record) !== 'dogpile' || record.kind === 'bust') return null;
    const params = detailParams(record);
    if (!params || !detailInt(params.src, 1, 6)) return null;
    if (params.source === 'dog' && placement && record.removals.length === 1) {
      const ref = record.removals[0], card = record.beforeBoard.cards.find(c => c.id === ref.dogId);
      return card.faces[ref.slot] === params.src ? 'dog' : null;
    }
    if (params.source !== 'yard') return null;
    const dice = detailDice(record.beforeBoard), after = detailDice(record.afterBoard);
    if (!dice || !after || !Array.isArray(record.yardBaseDice) || !Array.isArray(record.buriedDice) ||
        !record.buriedDice.every(face => detailInt(face, 1, 6))) return null;
    const base = dice.slice(), index = base.indexOf(params.src);
    if (index < 0) return null;
    base.splice(index,1);
    return detailSameDice(base,record.yardBaseDice) && detailSameDice([...base,...record.buriedDice],after) ? 'yard' : null;
  }
  function detailBonus(record, risk) {
    const mode = detailMode(record), params = detailParams(record), cards = detailCards(record.beforeBoard);
    if (!['hunt','beg','dig','bolt'].includes(mode) || !params || !cards) return null;
    const paws = cards.reduce((n,c) => n + (c.scored ? 0 : Math.max(0,c.faces.length-2)),0);
    if (paws <= 0 || params.paws !== paws) return null;
    if (mode === 'beg') {
      const bones = detailBones(record);
      return record.kind === 'resource' && bones && bones.gain === paws+1 ? paws : null;
    }
    if (risk === null) return null;
    if (mode === 'hunt') return paws;
    if (mode === 'bolt') {
      const left = params.boltSet - params.boltRolls;
      return detailInt(params.boltSet,3,12) && detailInt(params.boltRolls,1,params.boltSet) && left>0 && left<=paws ? paws : null;
    }
    // Dig evidence is the saved pre-roll transformation, not a presumed intent.
    let dice = detailDice(record.beforeBoard);
    if (!dice || !Array.isArray(params.digSteps) || params.digSteps.length<1 || params.digSteps.length>paws) return null;
    dice = dice.slice();
    for (let i=0;i<params.digSteps.length;i++) {
      const step=params.digSteps[i];
      if (!object(step) || !detailInt(step.index,0,dice.length-1) || ![-1,1].includes(step.delta) || dice[step.index]+step.delta>6) return null;
      dice[step.index]+=step.delta;
      if (dice[step.index]===0) dice.splice(step.index,1);
      if (dice.reduce((n,v)=>n+v,0)>7 && i!==params.digSteps.length-1) return null;
    }
    const frozen = record.kind==='bust' ? record.attemptedYardDice : record.yardBaseDice;
    return detailSameDice(dice,frozen) ? paws : null;
  }
  function inspect(input) {
    const records = Array.isArray(input) ? input.filter(object) : [];
    const rows = records.map((record,index) => {
      const kindOK=DETAIL_KINDS.has(record.kind), risk=riskOf(record), cards=detailCards(record.beforeBoard);
      const before=record.beforeBoard, after=record.afterBoard, params=detailParams(record), mode=detailMode(record);
      const placement=kindOK?detailPlacement(record):null, bones=kindOK?detailBones(record):null;
      const yard=kindOK && record.kind!=='bust' && record.kind!=='resource' && object(before) && object(after) &&
        detailInt(before.yard,0,7) && detailInt(after.yard,0,7) ? {before:before.yard,after:after.yard} : null;
      const exposed=cards?cards.reduce((n,c)=>n+(c.scored?0:c.filled.filter(Boolean).length),0):null;
      let extension=false, walkStop=false;
      if (risk!==null && params) {
        extension=(mode==='walk' && params.walkExtra===1) || (mode==='rollover' && params.rolloverExtra===1) ||
          (mode==='run' && detailInt(params.rounds,1,5)) || (mode==='chase' && detailInt(params.rounds,2,4));
        walkStop=mode==='walk' && params.walkExtra===0;
      }
      return {record,index,risk,mode,placement,bones,yard,exposed,extension,walkStop,
        reused:kindOK?detailReused(record,placement):null,bonus:kindOK?detailBonus(record,risk):null};
    });
    const details=[];
    function add(id,copyKey,group,priority,matches,eligible,basis,facts) {
      if (!matches.length) return;
      details.push({id,copyKey,title:detailTitle(copyKey,matches,basis,facts),copyStatus:'reviewed',group,priority,
        count:matches.length,eligibleCount:eligible.length,recordCount:records.length,
        recordIds:matches.map(row=>row.record.id).filter(id=>typeof id==='string'&&id),
        recordIndices:matches.map(row=>row.index),basis,facts});
    }
    const riskRows=rows.filter(row=>row.risk!==null && row.exposed!==null);
    const loadedHigh=riskRows.filter(row=>row.exposed>=4 && highRisk(row.risk));
    const loadedLow=riskRows.filter(row=>row.exposed>=4 && lowRisk(row.risk));
    const bareHigh=riskRows.filter(row=>row.exposed===0 && highRisk(row.risk));
    if(loadedHigh.length) add('risk-exposure-high','exposedHigh','risk-context',96,loadedHigh,riskRows,
      loadedHigh.length+' 次方案风险 ≥50%，开始时狗牌上已有 '+detailRange(loadedHigh.map(r=>r.exposed))+' 颗未计分骰子',
      {band:'high',exposedMin:Math.min(...loadedHigh.map(r=>r.exposed)),exposedMax:Math.max(...loadedHigh.map(r=>r.exposed))});
    if(loadedLow.length) add('risk-exposure-low','exposedLow','risk-context',88,loadedLow,riskRows,
      loadedLow.length+' 次方案风险 ≤20%，开始时狗牌上已有 '+detailRange(loadedLow.map(r=>r.exposed))+' 颗未计分骰子',
      {band:'low',exposedMin:Math.min(...loadedLow.map(r=>r.exposed)),exposedMax:Math.max(...loadedLow.map(r=>r.exposed))});
    if(bareHigh.length) add('risk-empty-high','emptyHigh','risk-context',82,bareHigh,riskRows,
      bareHigh.length+' 次方案风险 ≥50%，开始时狗牌上尚无已放骰子',{band:'high',exposedMin:0,exposedMax:0});

    const boneRows=rows.filter(row=>row.bones),income=boneRows.filter(row=>row.bones.gain>0),spend=boneRows.filter(row=>row.bones.spent>0);
    if(income.length) add('bone-income',income.length>=2?'boneIncomeMany':'boneIncome','bones',69,income,boneRows,
      income.length+' 次领取，共 '+detailSum(income.map(row=>row.bones.gain))+' 根骨头',
      {totalBones:detailSum(income.map(row=>row.bones.gain)),maxAfter:Math.max(...income.map(row=>row.bones.after))});
    if(spend.length) add('bone-spend','boneSpend','bones',85,spend,boneRows.filter(row=>row.record.kind!=='resource'),
      spend.length+' 次结算花骨，共用 '+detailSum(spend.map(row=>row.bones.spent))+' 根',
      {totalBones:detailSum(spend.map(row=>row.bones.spent)),trackCount:spend.filter(row=>row.mode==='track').length});

    // Balance observations describe the recorded before/after stock. A reward
    // receipt is not a profit when that same settlement spent more than it earned.
    const netGain=boneRows.filter(row=>row.bones.delta>0),netLoss=boneRows.filter(row=>row.bones.delta<0);
    if(netGain.length) add('bone-net-gain','boneNetGain','bones',87,netGain,boneRows,
      netGain.length+' 次结算后骨头净增，这些记录合计增加 '+detailSum(netGain.map(row=>row.bones.delta))+' 根',
      {netBonesAdded:detailSum(netGain.map(row=>row.bones.delta)),scope:'positive-settlements'});
    if(netLoss.length) add('bone-net-loss','boneNetLoss','bones',87,netLoss,boneRows,
      netLoss.length+' 次结算后骨头净减，这些记录合计减少 '+detailSum(netLoss.map(row=>-row.bones.delta))+' 根',
      {netBonesRemoved:detailSum(netLoss.map(row=>-row.bones.delta)),scope:'negative-settlements'});
    const boneFillRows=boneRows.filter(row=>row.placement && row.record.actualFilled>0 &&
      ['fill','unknown'].includes(row.record.kind));
    const held=boneFillRows.filter(row=>row.bones.before>0 && row.bones.spent===0);
    if(held.length) add('bones-held-fill','bonesHeldFill','bones',88,held,boneFillRows,
      held.length+' 次开始时持有骨头但本次未花，实际填入共 '+detailSum(held.map(row=>row.record.actualFilled))+' 颗骰子',
      {actualFilled:detailSum(held.map(row=>row.record.actualFilled)),bonesHeldMin:Math.min(...held.map(row=>row.bones.before)),bonesHeldMax:Math.max(...held.map(row=>row.bones.before)),spent:0});
    const spendingRows=boneRows.filter(row=>row.record.kind!=='resource');
    const exhausted=spendingRows.filter(row=>row.bones.before>0 && row.bones.spent===row.bones.before && row.bones.after===0 && row.bones.gain===0);
    if(exhausted.length) add('bone-stock-used-up','boneStockUsedUp','bones',89,exhausted,spendingRows,
      exhausted.length+' 次结算用尽开始时持有的骨头，共 '+detailSum(exhausted.map(row=>row.bones.spent))+' 根，结算后均为 0 根',
      {totalBones:detailSum(exhausted.map(row=>row.bones.spent)),after:0,bustCount:exhausted.filter(row=>row.record.kind==='bust').length});

    const yardRows=rows.filter(row=>row.yard),relief=yardRows.filter(row=>row.yard.after<row.yard.before),edge=yardRows.filter(row=>row.yard.after===7);
    if(relief.length) add('yard-relief','yardRelief','yard',90,relief,yardRows,
      relief.length+' 次结算让庭院点数减少，合计少 '+detailSum(relief.map(row=>row.yard.before-row.yard.after))+' 点',
      {netPointsRemoved:detailSum(relief.map(row=>row.yard.before-row.yard.after))});
    if(edge.length) add('yard-edge','yardEdge','yard',76,edge,yardRows,
      edge.length+' 次安全结算后，庭院恰好为 7 点',{yard:7});
    // Require the exact saved dice for this stronger claim. Legacy scalar-only
    // yards may still support the existing point-difference observation above.
    const exactYardRows=yardRows.filter(row=>['fill','unknown'].includes(row.record.kind) && row.mode && row.placement &&
      detailDice(row.record.beforeBoard)!==null && detailDice(row.record.afterBoard)!==null);
    const cleared=exactYardRows.filter(row=>row.yard.before>0 && row.yard.after===0);
    if(cleared.length) add('yard-cleared','yardCleared','yard',93,cleared,exactYardRows,
      cleared.length+' 次非爆掉结算让庭院从非零变为 0 点，这些记录共移去 '+detailSum(cleared.map(row=>row.yard.before))+' 点',
      {netPointsRemoved:detailSum(cleared.map(row=>row.yard.before)),after:0,countsBust:false});

    const placed=rows.filter(row=>row.placement && row.record.actualFilled>0),spread=placed.filter(row=>row.placement.dogs>=2),completed=placed.filter(row=>row.placement.completed>0);
    if(spread.length) add('pack-placement','packPlacement','placement',84,spread,placed,
      spread.length+' 次把新放骰子分到 '+detailRange(spread.map(row=>row.placement.dogs))+' 张狗牌',
      {dogsMin:Math.min(...spread.map(row=>row.placement.dogs)),dogsMax:Math.max(...spread.map(row=>row.placement.dogs))});
    if(completed.length) add('dogs-completed','dogsCompleted','placement',80,completed,placed,
      completed.length+' 次结算填满狗牌，共 '+detailSum(completed.map(row=>row.placement.completed))+' 张',
      {completedTransitions:detailSum(completed.map(row=>row.placement.completed)),countsScore:false});
    const fillRows=placed.filter(row=>['fill','unknown'].includes(row.record.kind));
    const focused=fillRows.filter(row=>row.record.actualFilled>=2 && row.placement.dogs===1);
    if(focused.length) add('focused-placement','focusedPlacement','placement',86,focused,fillRows,
      focused.length+' 次把本次新放的 '+detailRange(focused.map(row=>row.record.actualFilled))+' 颗骰子集中填到同一张狗牌',
      {diceMin:Math.min(...focused.map(row=>row.record.actualFilled)),diceMax:Math.max(...focused.map(row=>row.record.actualFilled)),dogs:1});
    const multiCompleted=fillRows.filter(row=>row.placement.completed>=2);
    if(multiCompleted.length) add('multi-dogs-completed','multiDogsCompleted','placement',91,multiCompleted,fillRows,
      multiCompleted.length+' 次在同一次结算中填满 '+detailRange(multiCompleted.map(row=>row.placement.completed))+' 张狗牌，共 '+detailSum(multiCompleted.map(row=>row.placement.completed))+' 张；填满时尚未计分',
      {completedTransitions:detailSum(multiCompleted.map(row=>row.placement.completed)),dogsMin:Math.min(...multiCompleted.map(row=>row.placement.completed)),dogsMax:Math.max(...multiCompleted.map(row=>row.placement.completed)),countsScore:false});

    const planRows=rows.filter(row=>row.risk!==null && ['walk','run','chase','rollover'].includes(row.mode));
    const extended=planRows.filter(row=>row.extension),walkRows=planRows.filter(row=>row.mode==='walk'),stopped=walkRows.filter(row=>row.walkStop);
    if(extended.length) add('extension-plans','extensionPlans','plans',73,extended,planRows,
      extended.length+' 次所选方案包含追加投掷',{planned:true,executedStageCount:null});
    if(stopped.length) add('walk-stop-plans','walkStopPlans','plans',71,stopped,walkRows,
      stopped.length+' 次 Walk 方案只选首批 2 颗',{planned:true,executedStageCount:null});

    const bonusRows=rows.filter(row=>['hunt','beg','dig','bolt'].includes(row.mode)),bonus=bonusRows.filter(row=>row.bonus!==null);
    if(bonus.length) add('bonus-plans','bonusPlans','bonus',86,bonus,bonusRows,
      bonus.length+' 次记录的方案采用爪印加成，当时有 '+detailRange(bonus.map(row=>row.bonus))+' 枚',
      {planned:true,pawsMin:Math.min(...bonus.map(row=>row.bonus)),pawsMax:Math.max(...bonus.map(row=>row.bonus)),byMode:bonus.reduce((out,row)=>(out[row.mode]=(out[row.mode]||0)+1,out),{})});

    const dogpileRows=rows.filter(row=>row.mode==='dogpile'),reused=dogpileRows.filter(row=>row.reused);
    if(reused.length) add('old-die-reuse','oldDieReuse','reuse',92,reused,dogpileRows,
      reused.length+' 次 Dogpile 取用了旧骰：庭院 '+reused.filter(row=>row.reused==='yard').length+' 次，狗牌 '+reused.filter(row=>row.reused==='dog').length+' 次',
      {yardCount:reused.filter(row=>row.reused==='yard').length,dogCount:reused.filter(row=>row.reused==='dog').length});

    const actions=rows.filter(row=>DETAIL_KINDS.has(row.record.kind) && row.mode && row.mode!=='normal');
    const modes=[...new Set(actions.map(row=>row.mode))].sort();
    if(actions.length>=4 && modes.length>=3) add('action-variety','actionVariety','variety',60,actions,actions,
      actions.length+' 次已记录 Action，涉及 '+modes.length+' 种',{modes,opportunitiesObserved:false});

    details.sort((a,b)=>b.priority-a.priority || a.id.localeCompare(b.id));
    return {schema:1,recordCount:records.length,details,
      coverage:{riskWithBoard:riskRows.length,boneArithmetic:boneRows.length,yardTransition:yardRows.length,placementTransition:rows.filter(row=>row.placement).length,identifiedActions:actions.length},
      copyStatus:'reviewed'};
  }
  function summarizeDetails(input, options) {
    const report=inspect(input),config=object(options)?options:{};
    const limit=detailInt(config.limit,0,5)?config.limit:4;
    const selected=[],usedGroups=new Set();
    // Surface distinct kinds of evidence first; related observations remain expandable.
    for(const item of report.details) if(selected.length<limit && !usedGroups.has(item.group)) {
      selected.push(item);usedGroups.add(item.group);
    }
    const selectedIds=new Set(selected.map(item=>item.id));
    return {...report,selected,more:report.details.filter(item=>!selectedIds.has(item.id))};
  }

  return Object.freeze({ riskOf, summarize, inspect, summarizeDetails, detailCopy: DETAIL_COPY, detailVariants: DETAIL_VARIANTS });
}));

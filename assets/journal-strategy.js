(function (root, factory) {
  'use strict';
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipJournalStrategy = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  // These bands describe the recorded plans, not a player's personality or
  // whether a particular move was optimal. A move's own outcome never votes
  // on its assessment; a labelled sequence may include the preceding result.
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
  function outcomePlan(record) {
    if (!object(record) || !['fill', 'bust', 'reward', 'unknown'].includes(record.kind)) return null;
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
    if (bust === null || unknown === null) return null;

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
    if (record.kind === 'unknown') {
      const chain=snapshot.chain,nodes=distribution.refillNodes;
      if (chain!==undefined) {
        if (!object(chain)||!object(nodes)||!Array.isArray(chain.stages)||!detailInt(chain.start,0,chain.stages.length-1)||
            !detailInt(chain.end,chain.start+1,chain.stages.length-1)) return null;
        let total=0;
        for (const [key,value] of Object.entries(nodes)) {
          const end=Number(key),node=probability(value);
          if (!detailInt(end,chain.start+1,chain.stages.length-1)||String(end)!==key||node===null) return null;
          total+=node;
        }
        if (Math.abs(total-unknown)>MASS_EPSILON) return null;
        expected=probability(nodes[chain.end]);
      } else expected=unknown;
    }
    else if (record.kind === 'bust') expected = bust;
    else if (record.bucket === '5+') expected = fills.slice(5).reduce((sum, p) => sum + p, 0);
    else if (Number.isInteger(record.bucket) && record.bucket >= 0 && record.bucket <= 4) {
      expected = fills[record.bucket];
    } else return null;
    if (!(expected > 0) ||
        Math.abs(outcomeProbability - expected) > MATCH_EPSILON * Math.max(outcomeProbability, expected)) return null;
    return {bust, unknown};
  }
  function riskOf(record) {
    const plan=outcomePlan(record);
    return plan && record.kind!=='unknown' && plan.unknown<=UNKNOWN_EPSILON ? plan.bust : null;
  }
  const sequenceModes=new Set(['walk','run','chase','rollover','bolt']);
  function initialChoice(record) {
    const chain=record?.calculationSnapshot?.chain;
    return chain===undefined || !!(object(chain)&&chain.version===1&&chain.start===0&&
      chain.fromRecordId===null&&chain.rootRecordId===record.id);
  }
  // A known outcome branch proves the chosen settings even when another branch
  // needs a new dog card. It does not make the unresolved full-plan risk known.
  function decisionOf(record) {
    const plan=outcomePlan(record);
    if (!plan) return false;
    if (record.kind!=='unknown') return true;
    return sequenceModes.has(detailMode(record)) && record.calculationSnapshot.costPlan?.costPolicy==='sequence-checkpoint' &&
      record.scoringPolicy==='all-dogs-automatic' && record.autoScoredDogIds?.length>0 &&
      !!detailPlacement(record) && record.afterBoard.cards.length<6 && record.afterBoard.cards.every(card=>card.scored);
  }

  function percent(value) {
    if (value === 0) return '0%';
    if (value < 0.001) return '<0.1%';
    if (value === 1) return '100%';
    if (value > 0.999) return '>99.9%';
    return (value * 100).toFixed(1).replace(/\.0$/, '') + '%';
  }

  function lowRisk(value) { return typeof value==='number' && value <= LOW_RISK + ROUNDING_EPSILON; }
  function highRisk(value) { return typeof value==='number' && value >= HIGH_RISK - ROUNDING_EPSILON; }

  // Prefer a supported choice to a broad risk label. Decisions are read from
  // the saved pre-action board and settings; a lucky outcome is not a good move.
  function summarize(input) {
    const records = Array.isArray(input) ? input.filter(object) : [];
    const recordCount = records.length;
    const risks = records.map(riskOf).filter(value => value !== null);
    const knownRiskCount = risks.length;
    const resourceCount = records.filter(record => record.kind === 'resource').length;
    const newCardCount = records.filter(record => record.kind === 'unknown').length;
    const counts = { recordCount, knownRiskCount };
    const scope = '已记录 ' + recordCount + ' 次行动' + (knownRiskCount < recordCount ? '，其中 ' + knownRiskCount + ' 次有完整概率' : '');
    const card = (key, title, text, basis, focusId = null) => ({ key, title, text, basis, focusId, ...counts });

    if (recordCount === 0) {
      return card('empty', '', '', '还没有记录');
    }
    const observations = inspect(input).details;
    const focus = observations.find(item => item.kind === 'choice' && item.headlineEligible !== false);
    if (focus) return card('choice', focus.title, focus.text, focus.basis, focus.id);
    if (observations.some(item => item.kind === 'choice')) return card('details-only', '', '', scope);
    if (knownRiskCount === 0) {
      if (resourceCount === recordCount) {
        return card('resources', '', '', '已记录 ' + recordCount + ' 次骨头变化');
      }
      if (newCardCount === recordCount) {
        return card('new-card', '', '', '已记录 ' + recordCount + ' 次补牌，后面的行动尚未记下');
      }
      return card('unrated', '', '', '已记录 ' + recordCount + ' 次行动，暂时没有完整的方案信息');
    }

    if (knownRiskCount === 1) {
      const risk = risks[0];
      const basis = scope + ' · 当时爆掉概率 ' + percent(risk);
      if (lowRisk(risk)) {
        return card('steady', '这次风险较低',
          '', basis);
      }
      if (highRisk(risk)) {
        return card('bold', '这次冒了些险',
          '', basis);
      }
      return card('measured', '这次仍有爆掉的可能',
        '', basis);
    }

    const lowCount = risks.filter(lowRisk).length;
    const highCount = risks.filter(highRisk).length;
    if (lowCount * 3 >= knownRiskCount * 2) {
      return card('steady', '多数时候选了低风险方案',
        '',
        scope + ' · ' + lowCount + ' 次爆掉概率不超过 20%');
    }
    if (highCount * 3 >= knownRiskCount * 2) {
      return card('bold', '多数时候选了高风险方案',
        '',
        scope + ' · ' + highCount + ' 次爆掉概率至少 50%');
    }
    if (lowCount > 0 && highCount > 0) {
      return card('varied', '',
        '',
        scope + ' · ' + lowCount + ' 次不超过 20%，' + highCount + ' 次至少 50%');
    }
    return card('measured', '这些选择都有一定风险',
      '',
      scope + ' · 爆掉概率 ' + percent(risks.reduce((a, b) => Math.min(a, b))) + '—' +
        percent(risks.reduce((a, b) => Math.max(a, b))));
  }

  // Captions are editorial choices. Sources and exclusions live in the
  // static provenance ledger; these strings add no runtime dependencies.
  const CHOICE_COPY = Object.freeze({
  "choice-full-dog-roll": "满牌后继续投掷",
  "choice-near-full-roll": "差一格，仍选择投掷",
  "choice-risk-loaded": "悬崖边遛狗",
  "choice-risk-protect": "带着进度选低风险",
  "choice-empty-risk": "空牌时选高风险",
  "choice-bones-held": "本次不花骨头",
  "choice-bones-reserve": "用一部分，留一部分",
  "choice-bones-all": "本次用完原有骨头",
  "choice-stop": "到这里收手",
  "choice-continue": "预设继续投掷",
  "choice-dig-room": "先减少庭院点数",
  "choice-dig-overflow": "还没掷，庭院已超限",
  "choice-retrieve-fill": "固定骰先填空位",
  "choice-retrieve-overflow": "固定骰放入后超限",
  "choice-rollover-yard": "取回庭院骰重掷",
  "choice-dogpile-yard": "庭院旧骰再用一次",
  "choice-dogpile-dog": "取回狗牌骰重掷",
  "choice-playdead-bury": "向死而生",
  "choice-playdead-place": "选择填牌，不取骨头",
  "choice-fetch-target": "选择目标点数",
  "choice-guard-small": "高点骰退回",
  "choice-guard-all": "四颗骰子全收",
  "choice-refill-empty": "从零补充骨头",
  "choice-chew-stock": "骨头生骨头",
  "choice-beg-paws": "爪印换来额外骨头",
  "choice-hunt-paws": "多掷几颗，只留两颗",
  "choice-bolt-stop": "预设提前结束追加",
  "choice-after-bust-smaller": "爆掉后减骰，风险降低",
  "choice-continue-single": "只追加一次",
  "choice-dig-room-cleared": "先清空庭院再投",
  "choice-retrieve-fill-last": "固定骰先补最后一格",
  "choice-dogpile-yard-largest": "先取回庭院最大骰",
  "choice-dogpile-from-full-dog": "dice or die",
  "choice-repeat-single-extra": "连续只多一次"
});

  // Ordinary choice facts stay in the details. A precise condition alone
  // does not make its wording a headline. Pre-roll endings remain prominent
  // because they explain why the planned throw cannot happen.
  const HEADLINE_CHOICES = new Set([
    'choice-risk-loaded','choice-playdead-bury',
    'choice-dogpile-from-full-dog','choice-repeat-single-extra',
    'choice-dig-overflow','choice-retrieve-overflow'
  ]);

  // Record-scoped facts remain available to reaction guards. The presentation
  // adds verified choices and removes only observations fully covered by them.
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
  "boneNetLoss": "骨头比之前少了",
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
    const next = new Map(before.map(card => [card.id, {card, filled:card.filled.slice(), scored:card.scored}]));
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
    if (Object.prototype.hasOwnProperty.call(record, 'scoringPolicy')) {
      if (record.scoringPolicy === 'all-dogs-confirmed') {
        if (Object.prototype.hasOwnProperty.call(record, 'autoScoredDogIds')) return null;
      } else if (record.scoringPolicy === 'all-dogs-automatic') {
        const group = [...next.values()];
        const completedIds = record.placements.length && group.some(entry => !entry.scored) &&
          group.every(entry => entry.scored || entry.filled.every(Boolean)) ? group.filter(entry => !entry.scored).map(entry => entry.card.id) : [];
        if (!Array.isArray(record.autoScoredDogIds) || record.autoScoredDogIds.length !== completedIds.length ||
            !Array.from(record.autoScoredDogIds).every((id, index) => id === completedIds[index])) return null;
        for (const id of completedIds) next.get(id).scored = true;
      } else return null;
    } else if (Object.prototype.hasOwnProperty.call(record, 'autoScoredDogIds')) {
      const completedIds = [...next.values()].filter(entry => !entry.scored && entry.filled.every(Boolean)).map(entry => entry.card.id);
      if (!Array.isArray(record.autoScoredDogIds) || record.autoScoredDogIds.length !== completedIds.length ||
          !Array.from(record.autoScoredDogIds).every((id, index) => id === completedIds[index])) return null;
      for (const id of completedIds) next.get(id).scored = true;
    }
    let completed = 0;
    for (const card of after) {
      const entry = next.get(card.id);
      if (!entry || entry.scored !== card.scored || entry.card.faces.length !== card.faces.length ||
          !card.faces.every((v,i) => v === entry.card.faces[i]) || !card.filled.every((v,i) => v === entry.filled[i])) return null;
      if (!entry.card.scored && !entry.card.filled.every(Boolean) && card.filled.every(Boolean)) completed++;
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
  const choicePaws = cards => cards.reduce((n,c) => n + (c.scored ? 0 : Math.max(0,c.faces.length-2)),0);
  const choiceNeeds = cards => cards.reduce((need,c) => {
    if (!c.scored) c.faces.forEach((face,i) => { if (!c.filled[i]) need[face-1]++; });
    return need;
  },[0,0,0,0,0,0]);
  const choiceRisk = matches => {
    if (!matches.length) return '';
    const values=matches.map(row=>row.risk).filter(value=>value!==null);
    if (!values.length) return '';
    const lo=Math.min(...values),hi=Math.max(...values);
    return '当时爆掉概率 '+percent(lo)+(lo===hi?'':'–'+percent(hi));
  };
  function choiceBoard(record, cards) {
    const snapshot=record.calculationSnapshot,board=record.beforeBoard;
    if (!cards || !object(snapshot) || !object(board) || !detailInt(board.yard,0,7)) return null;
    if (snapshot.yard!==undefined && snapshot.yard!==board.yard) return null;
    const need=choiceNeeds(cards);
    if (snapshot.need!==undefined && (!Array.isArray(snapshot.need) || snapshot.need.length!==6 ||
      !Array.from(snapshot.need).every((value,i)=>value===need[i]))) return null;
    return {need,paws:choicePaws(cards),full:cards.filter(c=>!c.scored&&c.filled.every(Boolean)).length,
      near:cards.filter(c=>!c.scored&&c.filled.some(Boolean)&&c.filled.filter(v=>!v).length===1).length};
  }
  function choiceBudget(record) {
    const before=record.beforeBoard,snapshot=record.calculationSnapshot;
    if (!object(before) || !object(snapshot) || !detailInt(before.bones) ||
        !detailInt(before.actionBones,0,before.bones) || snapshot.bones!==before.actionBones ||
        (snapshot.boneStock!==undefined && snapshot.boneStock!==before.bones)) return null;
    const budget=before.actionBones,plan=snapshot.costPlan;
    if (plan!==undefined) {
      if (!object(plan) || plan.poolBefore!==before.bones || plan.budget!==budget || plan.declaredSpend!==budget) return null;
      if (plan.costPolicy==='declared-action') {
        if (plan.spent!==budget || plan.remaining!==before.bones-budget) return null;
      } else {
        const chain=snapshot.chain, checkpoint=plan.costPolicy==='sequence-checkpoint', terminal=plan.costPolicy==='sequence-terminal';
        if ((!checkpoint&&!terminal) || !sequenceModes.has(snapshot.mode) || !object(chain) || chain.version!==1 ||
            !Array.isArray(chain.stages) || !chain.stages.length || !chain.stages.every(n=>detailInt(n,1,12)) ||
            !detailInt(chain.start,0,chain.stages.length-1) || !detailInt(chain.end,chain.start+1,chain.stages.length-(checkpoint?1:0)) ||
            !detailInt(plan.spent,0,budget) || record.bonesSpent!==plan.spent || plan.remaining!==before.bones-plan.spent ||
            !detailPlacement(record) || !record.afterBoard.cards.every(card=>card.scored) ||
            (checkpoint ? record.kind!=='unknown'||record.afterBoard.cards.length>=6||record.afterBoard.actionBones!==budget-plan.spent :
              record.kind!=='fill'||record.afterBoard.cards.length!==6||record.afterBoard.actionBones!==0)) return null;
      }
    }
    return {stock:before.bones,budget,reserve:before.bones-budget};
  }
  function choiceSequence(row) {
    const p=detailParams(row.record);
    if (!p) return null;
    if (row.mode==='walk' && detailInt(p.walkExtra,0,1)) return {extra:p.walkExtra,label:p.walkExtra?'Walk 首批后再掷1颗':'Walk 只掷首批2颗'};
    if (row.mode==='run' && detailInt(p.rounds,0,5)) return {extra:p.rounds,label:p.rounds?'Run 首批后再掷'+p.rounds+'颗':'Run 只掷首批3颗'};
    if (row.mode==='chase' && detailInt(p.rounds,1,4)) return {extra:p.rounds-1,label:p.rounds>1?'Chase 选到第'+p.rounds+'批':'Chase 只掷首批1颗'};
    if (row.mode==='rollover' && detailInt(p.rolloverExtra,0,1)) return {extra:p.rolloverExtra,label:p.rolloverExtra?'Roll Over 后再掷1颗':'Roll Over 后不追加'};
    if (row.mode==='bolt' && row.choice && p.paws===row.choice.paws && detailInt(p.boltSet,3,12) && detailInt(p.boltRolls,1,p.boltSet)) {
      const left=p.boltSet-p.boltRolls;
      if (left>0 && left<=p.paws) return {extra:0,label:'Bolt 留出'+p.boltSet+'颗，计划掷'+p.boltRolls+'颗',earlyStop:true};
    }
    return null;
  }
  function choiceBaseBatch(row) {
    return ['walk','run','chase'].includes(row.mode) ||
      (row.mode==='rollover' && detailDice(row.record.beforeBoard)?.length>0);
  }
  function choiceDig(row) {
    const p=detailParams(row.record),before=detailDice(row.record.beforeBoard);
    if (row.mode!=='dig' || !row.choice || !p || p.paws!==row.choice.paws || !before ||
        !Array.isArray(p.digSteps) || p.digSteps.length>p.paws) return null;
    const dice=before.slice();
    for (let i=0;i<p.digSteps.length;i++) {
      const step=p.digSteps[i];
      if (!object(step) || !detailInt(step.index,0,dice.length-1) || ![-1,1].includes(step.delta) || dice[step.index]+step.delta>6) return null;
      dice[step.index]+=step.delta;
      if (!dice[step.index]) dice.splice(step.index,1);
      if (dice.reduce((n,v)=>n+v,0)>7 && i<p.digSteps.length-1) return null;
    }
    const frozen=row.record.attemptedYardDice || row.record.yardBaseDice;
    if (frozen!==undefined && !detailSameDice(dice,frozen)) return null;
    return {before:row.record.beforeBoard.yard,after:dice.reduce((n,v)=>n+v,0),steps:p.digSteps.length};
  }
  function choiceResource(row) {
    if (row.record.kind!=='resource' || !row.bones || row.bones.delta<0) return false;
    const p=detailParams(row.record),b=row.bones;
    if (row.mode==='chew') return BigInt(b.after)===2n*BigInt(b.before)+1n;
    if (!p) return false;
    if (row.mode==='stay') return detailInt(p.facedown,0,5) && b.gain===p.facedown;
    if (!row.choice) return false;
    if (row.mode==='beg') return p.paws===row.choice.paws && b.gain===p.paws+1;
    if (row.mode==='gobble') return b.gain===7-(row.choice.need.findLastIndex(n=>n>0)+1);
    return false;
  }
  function choiceDogSource(row) {
    const record=row.record,p=detailParams(record);
    if (row.mode!=='dogpile' || p?.source!=='dog' || !detailInt(p.src,1,6)) return null;
    const candidates=record.beforeBoard.cards.flatMap(card=>card.scored?[]:card.faces.flatMap((face,slot)=>
      face===p.src&&card.filled[slot]?[{dogId:card.id,slot,full:card.filled.every(Boolean)}]:[]));
    const removals=record.removals,removed=Array.isArray(removals)&&removals.length===1?removals[0]:null;
    const selected=record.sourceRef;
    if (selected && removed && (selected.dogId!==removed.dogId || selected.slot!==removed.slot)) return null;
    // A safe settlement proves which slot was emptied. After BUST that
    // transition is lost, so use the recorded selection when one exists.
    if (record.kind!=='bust' && !removed) return null;
    const exact=record.kind==='bust'?selected||removed:removed;
    if (exact) {
      const match=candidates.find(ref=>ref.dogId===exact.dogId&&ref.slot===exact.slot);
      return match?{fromFull:match.full}:null;
    }
    // Old records may lack a slot identity. Only a unanimous source class is
    // knowable; a same-face mix of full and unfinished dogs stays unknown.
    return candidates.length&&candidates.every(ref=>ref.full===candidates[0].full)?
      {fromFull:candidates[0].full}:null;
  }
  // Retrieve's fixed die can finish the group before the random batch. That
  // deterministic placement is one choice, even though no complete roll risk
  // exists until the new dog is drawn. Share this receipt check with captions.
  function retrieveFixedScore(record) {
    if (!object(record)) return false;
    const snapshot=record?.calculationSnapshot,p=detailParams(record),before=record?.beforeBoard,after=record?.afterBoard;
    const terminal=record.kind==='fill'&&snapshot?.costPlan?.costPolicy==='pre-roll-terminal';
    if ((!terminal&&record?.kind!=='unknown') || snapshot?.mode!=='retrieve' || p?.retrieveStage==='roll' ||
        !detailInt(p?.top,1,6) || record.scoringPolicy!=='all-dogs-automatic' ||
        record.actualFilled!==1 || record.placements?.length!==1 || record.removals?.length!==0 ||
        !Array.isArray(record.autoScoredDogIds) || !record.autoScoredDogIds.length || !detailPlacement(record)) return false;
    const cards=detailCards(before),choice=choiceBoard(record,cards),cost=snapshot.costPlan,bones=detailBones(record);
    if (!choice || choice.need.reduce((sum,count)=>sum+count,0)!==1 || choice.need[p.top-1]!==1 ||
        !bones || bones.spent!==0 || bones.delta!==0 || !detailSameDice(detailDice(before),detailDice(after)) ||
        !detailInt(before.actionBones,0,before.bones) || snapshot.bones!==before.actionBones ||
        (snapshot.boneStock!==undefined&&snapshot.boneStock!==before.bones) ||
        cost?.costPolicy!==(terminal?'pre-roll-terminal':'pre-roll-score') || cost.budget!==before.actionBones ||
        cost.declaredSpend!==before.actionBones || cost.spent!==0 || cost.poolBefore!==before.bones ||
        cost.remaining!==before.bones || record.autoScoredDogIds.length!==cards.filter(card=>!card.scored).length ||
        !after.cards.every(card=>card.scored)) return false;
    if(terminal){
      const distribution=snapshot.distribution;
      if(cards.length!==6||after.actionBones!==0||record.bucket!==1||record.probability!==null||record.planProbability!==null||
        distribution?.preRollTerminal!==true||distribution.preRollScore!==true||distribution.bust!==0||distribution.unknown!==0||
        !Array.isArray(distribution.fills)||distribution.fills.length<2||
        !distribution.fills.every((chance,index)=>chance===(index===1?1:0)))return false;
    }
    const ref=record.placements[0],card=cards.find(candidate=>candidate.id===ref.dogId);
    return !!card&&card.faces[ref.slot]===p.top;
  }
  // A narrower caption is chosen only when every supporting record has the
  // extra pre-action evidence. Outcome, final board and event ID never choose
  // the wording. Mixed records fall back to the common, weaker statement.
  function choiceCaption(id, title, matches) {
    let captionId=id;
    if (id==='choice-continue' && matches.every(row=>choiceSequence(row)?.extra===1)) captionId=id+'-single';
    else if (id==='choice-dig-room' && matches.every(row=>choiceDig(row)?.after===0)) captionId=id+'-cleared';
    else if (id==='choice-retrieve-fill' && matches.every(row=>{
      const top=detailParams(row.record)?.top;
      return row.choice.need[top-1]===1 && row.record.beforeBoard.cards.some(card=>
        !card.scored && card.filled.filter(value=>!value).length===1 &&
        card.faces.some((face,index)=>face===top&&!card.filled[index]));
    })) captionId=id+'-last';
    else if (id==='choice-dogpile-yard' && matches.every(row=>{
      const src=detailParams(row.record)?.src,dice=detailDice(row.record.beforeBoard);
      return src>=4 && dice && src===Math.max(...dice);
    })) captionId=id+'-largest';
    return {captionId,title:CHOICE_COPY[captionId]||title};
  }
  function normalChoiceDice(row) {
    const snapshot=row.record.calculationSnapshot,before=row.record.beforeBoard;
    if (!row.choice || snapshot?.mode!=='normal' || !['fill','bust'].includes(row.record.kind) ||
        !detailInt(snapshot.dice,1,12) || !detailInt(before?.dice,1,12) || snapshot.dice!==before.dice) return null;
    return snapshot.dice;
  }
  function choiceUniqueRows(rows) {
    const seen=new Set();
    return rows.filter(row=>{
      const id=row.record.id;
      if (typeof id!=='string' || !id.trim() || seen.has(id)) return false;
      seen.add(id);return true;
    });
  }
  function choiceSameBoard(left,right) {
    const a=detailCards(left),b=detailCards(right),aDice=detailDice(left),bDice=detailDice(right);
    if (!a || !b || !aDice || !bDice || !detailInt(left.bones) || !detailInt(right.bones) ||
        left.bones!==right.bones || left.yard!==right.yard || a.length!==b.length ||
        aDice.length!==bDice.length || !aDice.every((face,index)=>face===bDice[index])) return false;
    return a.every((card,index)=>{
      const next=b[index];
      return card.id===next.id && card.scored===next.scored && card.faces.length===next.faces.length &&
        card.faces.every((face,slot)=>face===next.faces[slot]) && card.filled.every((filled,slot)=>filled===next.filled[slot]);
    });
  }
  function actionBridge(previous, next, moments = []) {
    const before=previous?.afterBoard,after=next?.actionStartBoard||next?.actionPrelude?.beforeBoard||next?.beforeBoard;
    const limit=next?.actionPrelude?.revision||next?.revision;
    const bridges=Array.isArray(moments)?moments.filter(moment=>moment.revision>previous?.revision&&moment.revision<limit).sort((a,b)=>a.revision-b.revision):[];
    const stops=bridges.filter(moment=>moment.kind==='stop');
    if(stops.length>1||stops.some(moment=>!stopEvidence(previous,moment,moments)))return false;
    if (choiceSameBoard(before,after)) return true;
    if (!detailCards(before)||!detailCards(after)||!detailInt(previous?.revision)||!detailInt(next?.revision)||
        !before.cards.length||!before.cards.every(card=>card.scored)||!Array.isArray(previous.autoScoredDogIds)) return false;
    const quota=Math.min(6-before.cards.length,previous.autoScoredDogIds.length);
    if (!quota||bridges.length!==quota+stops.length) return false;
    let current=before;
    for (const moment of bridges) {
      const detail=moment.details,b=moment.beforeBoard,a=moment.afterBoard,cards=detailCards(a),added=cards?.at(-1);
      if(moment.kind==='stop'){
        if(!choiceSameBoard(current,b))return false;
        current=a;continue;
      }
      if (moment.kind!=='draw'||moment.mode!=='refill'||!detail||!choiceSameBoard(current,b)||!cards||
          cards.length!==current.cards.length+1||!added||added.id!==detail.dogId||added.pose!==detail.pose||
          !Array.isArray(detail.faces)||!detail.faces.every((face,index)=>face===added.faces[index])||detail.faces.length!==added.faces.length||
          added.scored||added.filled.some(Boolean)||!choiceSameBoard(current,{...a,cards:cards.slice(0,-1)})||
          !['dice','actionBones'].every(key=>b[key]===a[key])) return false;
      current=a;
    }
    return choiceSameBoard(current,after);
  }
  function chainShape(record) {
    const snapshot=record?.calculationSnapshot,chain=snapshot?.chain,p=snapshot?.params;
    if (!object(chain)||chain.version!==1||!sequenceModes.has(snapshot.mode)||!object(p)||!object(chain.choice)||
        !Array.isArray(chain.stages)||!chain.stages.length||chain.stages.length>12||!chain.stages.every(n=>detailInt(n,1,12))||
        !detailInt(chain.start,0,chain.stages.length-1)||
        (record.kind==='bust'?chain.end!==null:!detailInt(chain.end,chain.start+1,chain.stages.length))) return false;
    const keys={walk:['walkExtra'],run:['rounds'],chase:['rounds'],bolt:['boltSet','boltRolls'],rollover:['rolloverExtra']}[snapshot.mode];
    if (Object.keys(chain.choice).length!==keys.length||!keys.every(key=>chain.choice[key]===p[key])) return false;
    if (chain.start===0) {
      let stages;
      if (snapshot.mode==='walk'&&detailInt(p.walkExtra,0,1)) stages=[2,...(p.walkExtra?[1]:[])];
      if (snapshot.mode==='run'&&detailInt(p.rounds,0,5)) stages=[3,...Array(p.rounds).fill(1)];
      if (snapshot.mode==='chase'&&detailInt(p.rounds,1,4)) stages=Array.from({length:p.rounds},(_,i)=>i+1);
      if (snapshot.mode==='bolt'&&detailInt(p.boltSet,3,12)&&detailInt(p.boltRolls,1,p.boltSet)) stages=Array(p.boltRolls).fill(1);
      if (snapshot.mode==='rollover'&&detailInt(p.rolloverExtra,0,1)&&detailDice(record.beforeBoard))
        stages=[...(record.beforeBoard.yardDice.length?[record.beforeBoard.yardDice.length]:[]),...(p.rolloverExtra?[1]:[])];
      if (!stages||!detailSameDice(stages,chain.stages)||!stages.every((n,i)=>n===chain.stages[i])) return false;
    }
    return true;
  }
  function stopEvidence(record, moment, moments) {
    const snapshot=record?.calculationSnapshot,chain=snapshot?.chain,detail=moment?.details;
    const before=moment?.beforeBoard,after=moment?.afterBoard,cards=detailCards(before);
    if(moment?.kind!=='stop'||moment.mode!==snapshot?.mode||!detail||detail.reason!=='optional-after-batch'||
      !chainShape(record)||record.kind!=='unknown'||!decisionOf(record)||!choiceBudget(record)||
      !detailInt(moment.revision,1)||moment.revision<=record.revision||
      detail.fromRecordId!==record.id||detail.rootRecordId!==chain.rootRecordId||detail.end!==chain.end||
      detail.evidenceEpoch!==record.evidenceEpoch||JSON.stringify(detail.stages)!==JSON.stringify(chain.stages)||
      JSON.stringify(detail.choice)!==JSON.stringify(chain.choice)||!cards||!choiceSameBoard(before,after)||
      !detailInt(before.actionBones,0,before.bones)||after.actionBones!==0||before.dice!==after.dice)return false;
    if(snapshot.mode==='bolt'&&chain.choice.boltSet-chain.end>choicePaws(cards))return false;
    // Stop is available only after every replacement from this score has been
    // recorded. The recursive bridge ends before this stop, so it contains draws only.
    return actionBridge(record,{beforeBoard:before,revision:moment.revision},moments);
  }
  function completedByStop(action,moments,limit=Infinity){
    if(!action?.valid||action.complete)return action;
    const candidates=moments.filter(moment=>moment.kind==='stop'&&moment.revision>action.lastRecord.revision&&moment.revision<limit);
    return candidates.length===1&&stopEvidence(action.lastRecord,candidates[0],moments)?
      {...action,complete:true,completedBy:candidates[0]}:action;
  }
  function continuesAction(previous, record, moments) {
    // A future batch may choose a new bone cap. Its own frozen cost plan owns
    // that budget; the physical board and saved origin establish continuity.
    if (!previous||!detailInt(previous.sequence,1)||record.sequence!==previous.sequence+1||
        !detailInt(previous.evidenceEpoch)||previous.evidenceEpoch!==record.evidenceEpoch||
        !actionBridge(previous,record,moments)) return false;
    const snapshot=record.calculationSnapshot,p=snapshot?.params,chain=snapshot?.chain,prior=previous.calculationSnapshot?.chain;
    if (p?.retrieveStage==='roll') return snapshot.mode==='retrieve'&&p.retrieveFrom===previous.id&&retrieveFixedScore(previous);
    if (!chainShape(record)||!prior||previous.kind!=='unknown'||previous.calculationSnapshot.mode!==snapshot.mode||
        chain.fromRecordId!==previous.id||chain.rootRecordId!==prior.rootRecordId||chain.start!==prior.end) return false;
    if (snapshot.mode==='bolt') {
      const cards=detailCards(record.beforeBoard),paws=cards&&choicePaws(cards);
      return paws!==null&&chain.choice.boltSet===prior.choice.boltSet&&detailInt(chain.choice.boltRolls,chain.start+1,chain.choice.boltSet)&&
        chain.choice.boltSet-chain.choice.boltRolls<=paws&&chain.stages.length===chain.choice.boltRolls&&chain.stages.every(n=>n===1);
    }
    return JSON.stringify(chain.choice)===JSON.stringify(prior.choice)&&JSON.stringify(chain.stages)===JSON.stringify(prior.stages);
  }
  // Immutable group versions let an earlier receipt see only the history that
  // existed at that step. A later continuation never rewrites its old caption.
  function logicalActions(input, moments = []) {
    moments=Array.isArray(moments)?moments:[];
    const records=Array.isArray(input)?input:[],counts=new Map(),actions=[],byRecordId=new Map();
    for (const record of records) if(object(record)&&typeof record.id==='string') counts.set(record.id,(counts.get(record.id)||0)+1);
    for (let index=0;index<records.length;index++) {
      const record=records[index];
      if (!object(record)) {actions.push({valid:false,index,lastIndex:index,previous:actions.at(-1)||null});continue;}
      const chain=record.calculationSnapshot?.chain,p=record.calculationSnapshot?.params;
      const continuation=!!(chain&&chain.start>0||p?.retrieveStage==='roll');
      const limit=record.actionPrelude?.revision||record.revision;
      const prior=detailInt(limit,1)?completedByStop(actions.at(-1),moments,limit):actions.at(-1);
      if(prior)actions[actions.length-1]=prior;
      const recordValid=typeof record.id==='string'&&!!record.id&&counts.get(record.id)===1;
      let group;
      if (continuation&&recordValid&&prior?.valid&&!prior.completedBy&&prior.lastIndex===index-1&&continuesAction(prior.lastRecord,record,moments)) {
        group={...prior,lastRecord:record,lastIndex:index,records:[...prior.records,record],
          complete:record.kind!=='unknown'||retrieveFixedScore(record)&&record.afterBoard.cards.length===6};
        actions[actions.length-1]=group;
      } else {
        const valid=recordValid&&!continuation&&(chain===undefined||initialChoice(record)&&chainShape(record));
        group={record,lastRecord:record,records:[record],index,lastIndex:index,valid,previous:prior||null,
          complete:record.kind!=='unknown'||retrieveFixedScore(record)&&record.afterBoard.cards.length===6};
        actions.push(group);
      }
      if (recordValid) byRecordId.set(record.id,group);
    }
    if(actions.length)actions[actions.length-1]=completedByStop(actions.at(-1),moments);
    return {actions,byRecordId};
  }
  function actionConsecutive(previous,current,moments=[]) {
    if (!previous?.valid||!current?.valid||!previous.complete||current.index!==previous.lastIndex+1) return false;
    const last=previous.lastRecord,first=current.record;
    return detailInt(last.sequence,1)&&first.sequence===last.sequence+1&&detailInt(last.evidenceEpoch)&&
      first.evidenceEpoch===last.evidenceEpoch&&actionBridge(last,first,moments);
  }
  function inspect(input, options = {}) {
    const originalPositions=[];
    const records = Array.isArray(input) ? input.filter((record,index)=>{
      if (!object(record)) return false;
      originalPositions.push(index);return true;
    }) : [];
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
      return {record,index,originalIndex:originalPositions[index],risk,decision:decisionOf(record),mode,placement,bones,yard,exposed,extension,walkStop,
        choice:choiceBoard(record,cards),budget:choiceBudget(record),
        reused:kindOK?detailReused(record,placement):null,bonus:kindOK?detailBonus(record,risk):null};
    });
    const moments=Array.isArray(options.moments)?options.moments:[],logical=logicalActions(input,moments);
    const rowsByOriginalIndex=new Map(rows.map(row=>[row.originalIndex,row]));
    const actionRows=logical.actions.map(action=>({...rowsByOriginalIndex.get(action.index),logical:action}));
    const actionById=new Map(actionRows.filter(row=>row.record).map(row=>[row.record.id,row]));
    const evidenceRows=choiceUniqueRows(rows),recordIdCounts=new Map();
    for (const row of rows) {
      const id=row.record.id;
      if (typeof id==='string' && id.trim()) recordIdCounts.set(id,(recordIdCounts.get(id)||0)+1);
    }
    // Settings may change between actions; the physical board and evidence
    // epoch must continue without an omitted or corrected action.
    const consecutive=(previous,row)=>!!previous&&!!row&&
      actionConsecutive(actionById.get(previous.record.id)?.logical,actionById.get(row.record.id)?.logical,moments);
    const details=[];
    function add(id,copyKey,group,priority,matches,eligible,basis,facts) {
      if (!matches.length) return;
      details.push({id,copyKey,title:detailTitle(copyKey,matches,basis,facts),kind:'fact',copyStatus:'reviewed',group,priority,
        count:matches.length,eligibleCount:eligible.length,recordCount:records.length,
        recordIds:matches.map(row=>row.record.id).filter(id=>typeof id==='string'&&id),
        recordIndices:matches.map(row=>row.index),basis,facts});
    }
    function choose(id,title,text,group,priority,matches,eligible,basis,facts,suppresses=[]) {
      matches=choiceUniqueRows(matches);eligible=choiceUniqueRows(eligible);
      if (!matches.length) return;
      const caption=choiceCaption(id,title,matches);
      const recordIds=matches.map(row=>row.record.id),eligibleRecordIds=eligible.map(row=>row.record.id);
      details.push({id,title:caption.title,captionId:caption.captionId,text,kind:'choice',copyStatus:'reviewed',group,priority,
        headlineEligible:HEADLINE_CHOICES.has(id),
        count:recordIds.length,eligibleCount:eligibleRecordIds.length,recordCount:records.length,
        recordIds,eligibleRecordIds,
        recordIndices:matches.map(row=>row.index),basis,facts,suppresses});
    }
    const choices=evidenceRows.filter(row=>initialChoice(row.record) && logical.byRecordId.get(row.record.id)?.valid && row.choice && row.mode &&
      (row.risk!==null || row.decision&&row.budget));
    const preRollEnd=row=>row.record.calculationSnapshot.costPlan?.costPolicy==='pre-roll-bust' ||
      (row.mode==='retrieve'&&detailParams(row.record)?.retrieveStage!=='roll'&&detailInt(detailParams(row.record)?.top,1,6)&&row.choice.need[detailParams(row.record).top-1]===0&&row.record.beforeBoard.yard+detailParams(row.record).top>7) ||
      (row.mode==='dig'&&choiceDig(row)?.after>7);
    const rolledChoices=choices.filter(row=>!preRollEnd(row));
    const riskOpportunities=rolledChoices.filter(row=>row.risk!==null);
    const riskChoice=(id,title,text,priority,matches,suppresses)=>{
      const near=id==='choice-risk-loaded'?matches.filter(row=>row.choice.near>0):[];
      choose(id,title,text,'risk-context',priority,matches,riskOpportunities,
        matches.length+' 次 · 开始时已有 '+(matches.length?detailRange(matches.map(r=>r.exposed)):'0')+' 颗未计分骰子 · '+choiceRisk(matches)+
        (near.length?' · 其中'+near.length+'次有'+detailRange(near.map(row=>row.choice.near))+'张狗牌只差1格':''),
        {exposedMin:Math.min(...matches.map(r=>r.exposed)),exposedMax:Math.max(...matches.map(r=>r.exposed))},suppresses);
    };
    const full=rolledChoices.filter(row=>row.choice.full>0 && row.risk>0);
    choose('choice-full-dog-roll',CHOICE_COPY['choice-full-dog-roll'],'','risk-context',150,full,riskOpportunities,
      full.length+' 次 · 当时有 '+(full.length?detailRange(full.map(r=>r.choice.full)):'0')+' 张满牌未计分 · '+choiceRisk(full),
      {fullDogsMin:Math.min(...full.map(r=>r.choice.full)),fullDogsMax:Math.max(...full.map(r=>r.choice.full))},['risk-exposure-high','risk-exposure-low','choice-risk-loaded','choice-risk-protect','choice-near-full-roll']);
    const near=rolledChoices.filter(row=>row.choice.full===0&&row.choice.near>0&&highRisk(row.risk));
    choose('choice-near-full-roll',CHOICE_COPY['choice-near-full-roll'],'','risk-context',114,near,riskOpportunities,
      near.length+' 次 · 当时有 '+(near.length?detailRange(near.map(row=>row.choice.near)):'0')+' 张狗牌只差1格 · '+choiceRisk(near),
      {nearDogsMin:Math.min(...near.map(row=>row.choice.near)),nearDogsMax:Math.max(...near.map(row=>row.choice.near))},['risk-exposure-high']);
    riskChoice('choice-risk-loaded',CHOICE_COPY['choice-risk-loaded'],'',144,
      rolledChoices.filter(row=>row.exposed>=4&&highRisk(row.risk)),['risk-exposure-high','choice-near-full-roll']);
    riskChoice('choice-risk-protect',CHOICE_COPY['choice-risk-protect'],'',142,
      rolledChoices.filter(row=>row.exposed>=4&&lowRisk(row.risk)),['risk-exposure-low']);
    riskChoice('choice-empty-risk',CHOICE_COPY['choice-empty-risk'],'',116,
      rolledChoices.filter(row=>row.exposed===0&&highRisk(row.risk)),['risk-empty-high']);

    const afterBust=riskOpportunities.map(row=>{
      const group=actionById.get(row.record.id)?.logical,previous=group?.previous?.record&&actionById.get(group.previous.record.id),dice=normalChoiceDice(row);
      if (!consecutive(previous,row) ||
          previous.record.kind!=='bust' || previous.risk===null || dice===null) return null;
      const previousDice=normalChoiceDice(previous);
      return previousDice!==null ?
        {...row,previousDice,dice,previousRisk:previous.risk} : null;
    }).filter(Boolean);
    const smallerAfterBust=afterBust.filter(row=>row.dice<row.previousDice && row.risk<row.previousRisk-ROUNDING_EPSILON);
    choose('choice-after-bust-smaller',CHOICE_COPY['choice-after-bust-smaller'],'','risk-context',151,smallerAfterBust,afterBust,
      smallerAfterBust.length+' 次 · 上一条普通投掷爆掉；这次骰子 '+
      (smallerAfterBust.length?detailRange(smallerAfterBust.map(row=>row.previousDice)):'0')+'→'+
      (smallerAfterBust.length?detailRange(smallerAfterBust.map(row=>row.dice)):'0')+' 颗 · 方案爆掉概率 '+
      (smallerAfterBust.length?choiceRisk(smallerAfterBust.map(row=>({...row,risk:row.previousRisk}))).replace('当时爆掉概率 ',''):'0')+'→'+
      (smallerAfterBust.length?choiceRisk(smallerAfterBust).replace('当时爆掉概率 ',''):'0'),
      {observedSequence:true,planned:true},['choice-risk-loaded','choice-risk-protect','choice-empty-risk','risk-exposure-high','risk-exposure-low','risk-empty-high']);

    const budgetRows=rolledChoices.filter(row=>row.budget&&row.budget.stock>0);
    for (const [id,title,text,priority,filter,suppresses] of [
      ['choice-bones-held',CHOICE_COPY['choice-bones-held'],'',124,r=>r.budget.budget===0,['bones-held-fill']],
      ['choice-bones-reserve',CHOICE_COPY['choice-bones-reserve'],'',128,r=>r.budget.budget>0&&r.budget.reserve>0,['bone-spend','bone-net-loss']],
      ['choice-bones-all',CHOICE_COPY['choice-bones-all'],'',130,r=>r.budget.budget===r.budget.stock,['bone-stock-used-up','bone-spend','bone-net-loss']]
    ]) {
      const matches=budgetRows.filter(filter);
      const covered=suppresses.filter(key=>key!=='bone-net-loss'||matches.every(row=>row.bones&&row.bones.gain===0));
      choose(id,title,text,'bones',priority,matches,budgetRows,matches.length+' 次 · 本次用 '+(matches.length?detailRange(matches.map(r=>r.budget.budget)):'0')+' 根，原库存留 '+(matches.length?detailRange(matches.map(r=>r.budget.reserve)):'0')+' 根',
        {budgetMin:Math.min(...matches.map(r=>r.budget.budget)),budgetMax:Math.max(...matches.map(r=>r.budget.budget)),reserveMin:Math.min(...matches.map(r=>r.budget.reserve)),reserveMax:Math.max(...matches.map(r=>r.budget.reserve))},covered);
    }

    const sequences=choices.map(row=>({...row,sequence:choiceSequence(row)})).filter(row=>row.sequence);
    const sequenceBasis=matches=>{
      const labels=[...new Set(matches.map(row=>row.sequence.label))].sort();
      return matches.length+' 次 · '+labels.slice(0,3).join('；')+(labels.length>3?'等'+labels.length+'种设置':'');
    };
    const extensionOpportunities=sequences.filter(choiceBaseBatch);
    const stopping=extensionOpportunities.filter(row=>row.sequence.extra===0);
    const loadedStop=stopping.filter(row=>row.exposed>0);
    choose('choice-stop',CHOICE_COPY['choice-stop'],'','plans',146,stopping,extensionOpportunities,
      sequenceBasis(stopping)+(loadedStop.length?' · 其中'+loadedStop.length+'次开始时有未计分进度':''),
      {planned:true},['walk-stop-plans']);
    const continuing=extensionOpportunities.filter(row=>row.sequence.extra>0);
    choose('choice-continue',CHOICE_COPY['choice-continue'],'','plans',132,continuing,extensionOpportunities,sequenceBasis(continuing),{planned:true},['extension-plans']);

    // Repetition is a visible pattern of settings, not evidence of a broken
    // promise or loss of control. Both the denominator and the matching
    // streaks must belong to real, adjacent runs of the same action.
    const repeatGroups=[],repeatEligible=[],extensionByIndex=new Map(extensionOpportunities.map(row=>[row.index,row]));
    const modeLabels={walk:'Walk',run:'Run',chase:'Chase',rollover:'Roll Over'};
    let segment=[];
    const finishSegment=()=>{
      if (segment.length>=3) {
        repeatEligible.push(...segment);
        let singles=[];
        const finishSingles=()=>{
          if (singles.length>=3) repeatGroups.push({label:modeLabels[singles[0].mode],matches:singles});
          singles=[];
        };
        for (const row of segment) {
          if (row.sequence.extra===1) singles.push(row);
          else finishSingles();
        }
        finishSingles();
      }
      segment=[];
    };
    for (const original of actionRows) {
      const row=original.logical.valid&&extensionByIndex.get(original.index);
      if (!row || recordIdCounts.get(row.record.id)!==1) {finishSegment();continue;}
      const previous=segment[segment.length-1];
      if (previous && (previous.mode!==row.mode || !consecutive(previous,row))) finishSegment();
      segment.push(row);
    }
    finishSegment();
    const repeatedSingles=repeatGroups.flatMap(group=>group.matches);
    choose('choice-repeat-single-extra',CHOICE_COPY['choice-repeat-single-extra'],'','plans',145,repeatedSingles,repeatEligible,
      repeatGroups.map(group=>group.label+' '+group.matches.length+'次').join('；')+' · 每次均预设只追加1次',
      {observedSettings:true,planned:true,runCount:repeatGroups.length},['extension-plans','choice-continue']);

    const digging=choices.map(row=>({...row,dig:choiceDig(row)})).filter(row=>row.dig);
    const reduced=digging.filter(row=>row.dig.after<row.dig.before),overfilled=digging.filter(row=>row.dig.after>7);
    choose('choice-dig-room',CHOICE_COPY['choice-dig-room'],'','yard',140,reduced,digging,
      reduced.length+' 次 · 投掷前减少 '+(reduced.length?detailRange(reduced.map(r=>r.dig.before-r.dig.after)):'0')+' 点，再掷2颗',{preRoll:true},['bonus-plans']);
    choose('choice-dig-overflow',CHOICE_COPY['choice-dig-overflow'],'Dig 的调整已经让庭院超过上限，后面的两颗骰子不会再投。','yard',160,overfilled,digging,
      overfilled.length+' 次 · 调整后 '+(overfilled.length?detailRange(overfilled.map(r=>r.dig.after)):'0')+' 点',{preRoll:true},['bonus-plans']);
    const retrieves=evidenceRows.filter(row=>row.mode==='retrieve'&&row.choice&&detailParams(row.record)?.retrieveStage!=='roll'&&
      detailInt(detailParams(row.record)?.top,1,6)&&(row.risk!==null||retrieveFixedScore(row.record)));
    const fixedFits=retrieves.filter(row=>row.choice.need[detailParams(row.record).top-1]>0),fixedBuried=retrieves.filter(row=>row.choice.need[detailParams(row.record).top-1]===0);
    choose('choice-retrieve-fill',CHOICE_COPY['choice-retrieve-fill'],'固定骰先落位；后面的随机投掷仍可能爆掉。','action-choice',136,fixedFits,retrieves,
      fixedFits.length+' 次 · 先放 '+(fixedFits.length?detailRange(fixedFits.map(r=>detailParams(r.record).top)):'0')+' 点固定骰',{preRoll:true});
    const fixedOver=fixedBuried.filter(row=>row.record.beforeBoard.yard+detailParams(row.record).top>7);
    choose('choice-retrieve-overflow',CHOICE_COPY['choice-retrieve-overflow'],'选中的点数没有空位可放；放入庭院就已超过上限，这个方案到这里结束。','yard',160,fixedOver,retrieves,
      fixedOver.length+' 次 · 庭院原有 '+(fixedOver.length?detailRange(fixedOver.map(r=>r.record.beforeBoard.yard)):'0')+' 点，再放 '+(fixedOver.length?detailRange(fixedOver.map(r=>detailParams(r.record).top)):'0')+' 点',{preRoll:true});
    const rolloverOpportunities=choices.filter(row=>row.mode==='rollover' && detailDice(row.record.beforeBoard)!==null &&
      detailInt(detailParams(row.record)?.rolloverExtra,0,1) && (row.record.beforeBoard.yardDice.length>0 || detailParams(row.record).rolloverExtra===1));
    const rollover=rolloverOpportunities.filter(row=>row.record.beforeBoard.yardDice.length>0);
    choose('choice-rollover-yard',CHOICE_COPY['choice-rollover-yard'],'','yard',138,rollover,rolloverOpportunities,
      rollover.length+' 次 · 取回 '+(rollover.length?detailRange(rollover.map(r=>r.record.beforeBoard.yardDice.length)):'0')+' 颗，共 '+(rollover.length?detailRange(rollover.map(r=>r.record.beforeBoard.yard)):'0')+' 点，全部重掷',{preRoll:true});

    const pileOpportunities=choices.filter(row=>{
      const p=detailParams(row.record);
      if (row.mode!=='dogpile' || !p) return false;
      if (p.source==='none') return row.record.beforeBoard.yard===0 && row.exposed===0;
      if (!detailInt(p.src,1,6)) return false;
      if (p.source==='yard') return !!detailDice(row.record.beforeBoard)?.includes(p.src);
      return p.source==='dog' && row.record.beforeBoard.cards.some(c=>!c.scored&&c.faces.some((face,i)=>face===p.src&&c.filled[i]));
    });
    const piles=pileOpportunities.filter(row=>detailParams(row.record).source!=='none');
    for (const source of ['yard','dog']) {
      const matches=piles.filter(row=>{
        const p=detailParams(row.record);
        return p.source===source && (source==='yard'?detailDice(row.record.beforeBoard)?.includes(p.src):
          row.record.beforeBoard.cards.some(c=>!c.scored&&c.faces.some((face,i)=>face===p.src&&c.filled[i])));
      });
      choose('choice-dogpile-'+source,source==='yard'?CHOICE_COPY['choice-dogpile-yard']:CHOICE_COPY['choice-dogpile-dog'],source==='yard'?'':'','reuse',source==='yard'?138:134,matches,pileOpportunities,
        matches.length+' 次 · 取回 '+(matches.length?detailRange(matches.map(r=>detailParams(r.record).src)):'0')+' 点旧骰，与2颗新骰同掷'+(source==='dog'?'；原格空出':''),{source,planned:true},['old-die-reuse']);
    }
    const fullDogSources=piles.filter(row=>choiceDogSource(row)?.fromFull===true);
    const fullDogOpportunities=pileOpportunities.filter(row=>{
      const p=detailParams(row.record);
      return p.source!=='dog' || choiceDogSource(row)!==null;
    });
    choose('choice-dogpile-from-full-dog',CHOICE_COPY['choice-dogpile-from-full-dog'],'','reuse',153,fullDogSources,fullDogOpportunities,
      fullDogSources.length+' 次 · 从未计分满牌取回1颗旧骰，与2颗新骰同掷；原格空出 · '+choiceRisk(fullDogSources),
      {fromCompletedDog:true,planned:true},['choice-dogpile-dog','old-die-reuse','choice-full-dog-roll','choice-risk-loaded','choice-risk-protect','risk-exposure-high','risk-exposure-low']);
    const playdeadOpportunities=choices.filter(row=>{
      const target=detailParams(row.record)?.playdead;
      return row.mode==='playdead' && ['bury','place'].includes(target) &&
        (row.record.kind==='bust'||row.record.kind===(target==='bury'?'reward':'fill'));
    });
    for (const target of ['bury','place']) {
      const matches=playdeadOpportunities.filter(row=>detailParams(row.record).playdead===target);
      choose('choice-playdead-'+target,target==='bury'?CHOICE_COPY['choice-playdead-bury']:CHOICE_COPY['choice-playdead-place'],target==='bury'?'':'','action-choice',137,matches,playdeadOpportunities,
        matches.length+' 次 · '+(target==='bury'?'选埋骰，安全时按点数拿骨头':'选填狗牌，不拿骰面骨头')+' · '+choiceRisk(matches),{target});
    }
    const fetchOpportunities=choices.filter(row=>row.mode==='fetch'&&detailInt(detailParams(row.record)?.fetch,1,6));
    // Naming an unfillable face is also a real Fetch choice. Its approved
    // caption has its own predicate; do not discard the choice before matching.
    const targeted=fetchOpportunities;
    choose('choice-fetch-target',CHOICE_COPY['choice-fetch-target'],'没掷出目标点数时，仍需从实际出现的点数中改选。','action-choice',122,targeted,fetchOpportunities,
      targeted.length+' 次 · 优先 '+(targeted.length?detailRange(targeted.map(r=>detailParams(r.record).fetch)):'0')+' 点，对应 '+(targeted.length?detailRange(targeted.map(r=>r.choice.need[detailParams(r.record).fetch-1])):'0')+' 个空位',{planned:true});
    const guarding=choices.filter(row=>row.mode==='guard'&&detailInt(detailParams(row.record)?.threshold,1,6));
    const smallGuard=guarding.filter(row=>detailParams(row.record).threshold<=2),allGuard=guarding.filter(row=>detailParams(row.record).threshold===6);
    choose('choice-guard-small',CHOICE_COPY['choice-guard-small'],'','action-choice',123,smallGuard,guarding,
      smallGuard.length+' 次 · 报 '+(smallGuard.length?detailRange(smallGuard.map(r=>detailParams(r.record).threshold)):'0')+' 点，更高点数退回',{planned:true});
    choose('choice-guard-all',CHOICE_COPY['choice-guard-all'],'','action-choice',123,allGuard,guarding,allGuard.length+' 次 · 报6点，4颗都需安置',{planned:true});

    // Mode-specific choices use the saved pre-action board and budget. They
    // get their own genuine opportunity sets; common no-bone actions cannot
    // erase these distinct mechanisms from the session reading. The eventual
    // fill/BUST and the caption displayed for that result are irrelevant here.
    const completeChoices=rolledChoices.filter(row=>row.budget&&detailDice(row.record.beforeBoard)!==null&&
      detailInt(row.record.beforeBoard.dice,1,12));
    const modeChoices=mode=>completeChoices.filter(row=>row.mode===mode);
    const scavenging=modeChoices('scavenge'),crowdedScavenge=scavenging.filter(row=>row.record.beforeBoard.yard>=5);
    choose('choice-scavenge-edge','拥挤庭院里的 Scavenge','','yard',139,crowdedScavenge,scavenging,
      crowdedScavenge.length+' 次 · 选择 Scavenge 时庭院至少5点',{preRoll:true});
    const tracking=modeChoices('track'),paidTrack=tracking.filter(row=>row.budget.budget>0),emptyTrack=tracking.filter(row=>row.budget.stock===0);
    choose('choice-track-spend','为 Track 留出骨头','','action-choice',135,paidTrack,tracking,
      paidTrack.length+' 次 · Track 预设用骨头重掷',{planned:true});
    choose('choice-track-empty','没有骨头的 Track','','action-choice',134,emptyTrack,tracking,
      emptyTrack.length+' 次 · Track 开始时库存为0',{planned:true});
    const searching=modeChoices('search');
    choose('choice-search','选择 Search','','action-choice',133,searching,searching,
      searching.length+' 次 · Search 的事前方案与库存可核对',{planned:true});
    const trotting=modeChoices('trot'),emptyTrot=trotting.filter(row=>row.exposed===0);
    choose('choice-trot-empty','没有骰子可移动的 Trot','','action-choice',131,emptyTrot,trotting,
      emptyTrot.length+' 次 · Trot 开始时没有未计分骰子',{preRoll:true});
    const howling=modeChoices('howl'),fullHowl=howling.filter(row=>{
      const prelude=row.record.actionPrelude;
      return row.record.beforeBoard.cards.length===6 && prelude?.mode==='howl' && prelude.kind==='skip' &&
        prelude.details?.reason==='six-dogs' && detailCards(prelude.beforeBoard)?.length===6 &&
        choiceSameBoard(prelude.beforeBoard,prelude.afterBoard) && choiceSameBoard(prelude.afterBoard,row.record.beforeBoard);
    });
    choose('choice-howl-full','六只狗时的 Howl','','action-choice',132,fullHowl,howling,
      fullHowl.length+' 次 · 六只狗的跳过摸牌前置记录完整',{preRoll:true});
    const sprinting=modeChoices('sprint'),lastSprint=sprinting.filter(row=>{
      const cards=row.record.beforeBoard.cards;
      return cards.filter(card=>!card.scored&&card.filled.includes(false)).length===1 &&
        cards.filter(card=>card.scored||card.filled.every(Boolean)).length>=2;
    });
    choose('choice-sprint-last','只剩一只未填满','','action-choice',141,lastSprint,sprinting,
      lastSprint.length+' 次 · 已有至少两只满牌或计分狗，Sprint 只需1颗骰子',{planned:true});
    const loadedChoices=completeChoices.filter(row=>row.exposed>=4&&highRisk(row.risk)),noBonesRisk=loadedChoices.filter(row=>row.budget.stock===0);
    choose('choice-no-bones-risk','没有骨头，仍带进度冒险','','bones',143,noBonesRisk,loadedChoices,
      noBonesRisk.length+' 次 · 带着至少4颗未计分骰选择高风险方案时，库存为0',{planned:true});

    const resourceOpportunities=evidenceRows.filter(choiceResource),resources=resourceOpportunities.filter(row=>row.bones.gain>0);
    const emptyStock=resources.filter(row=>row.bones.before===0),chewing=resources.filter(row=>row.mode==='chew'&&row.bones.before>0);
    choose('choice-refill-empty',CHOICE_COPY['choice-refill-empty'],'','bones',126,emptyStock,resourceOpportunities,
      emptyStock.length+' 次 · 从0根补到 '+(emptyStock.length?detailRange(emptyStock.map(r=>r.bones.after)):'0')+' 根',{resource:true},['bone-income','bone-net-gain']);
    choose('choice-chew-stock',CHOICE_COPY['choice-chew-stock'],'','bones',127,chewing,resourceOpportunities.filter(row=>row.mode==='chew'),
      chewing.length+' 次 · 原有 '+(chewing.length?detailRange(chewing.map(r=>r.bones.before)):'0')+' 根，领取 '+(chewing.length?detailRange(chewing.map(r=>r.bones.gain)):'0')+' 根',{resource:true},['bone-income','bone-net-gain']);
    const begPaws=resources.filter(row=>row.mode==='beg'&&row.bonus>0);
    const huntOpportunities=choices.filter(row=>row.mode==='hunt'&&detailParams(row.record)?.paws===row.choice.paws);
    const huntPaws=huntOpportunities.filter(row=>row.bonus>0);
    choose('choice-beg-paws',CHOICE_COPY['choice-beg-paws'],'','bonus',129,begPaws,resourceOpportunities.filter(row=>row.mode==='beg'),
      begPaws.length+' 次 · 当时有 '+(begPaws.length?detailRange(begPaws.map(r=>r.bonus)):'0')+' 枚爪印，基础1根之外再领同样多的骨头',{resource:true},['bonus-plans','bone-income','bone-net-gain','choice-refill-empty']);
    choose('choice-hunt-paws',CHOICE_COPY['choice-hunt-paws'],'','bonus',121,huntPaws,huntOpportunities,
      huntPaws.length+' 次 · 计划掷 '+(huntPaws.length?detailRange(huntPaws.map(r=>r.bonus+2)):'0')+' 颗，只留2颗',{planned:true},['bonus-plans']);
    const boltStop=sequences.filter(row=>row.sequence.earlyStop);
    const boltOpportunities=choices.filter(row=>{
      const p=detailParams(row.record);
      return row.mode==='bolt' && p?.paws===row.choice.paws && detailInt(p.boltSet,3,12) &&
        detailInt(p.boltRolls,1,p.boltSet) && p.boltSet-p.boltRolls<=p.paws;
    });
    choose('choice-bolt-stop',CHOICE_COPY['choice-bolt-stop'],'','plans',147,boltStop,boltOpportunities,sequenceBasis(boltStop),{planned:true},['bonus-plans','choice-stop']);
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
      spend.length+' 次用了骨头，共 '+detailSum(spend.map(row=>row.bones.spent))+' 根',
      {totalBones:detailSum(spend.map(row=>row.bones.spent)),trackCount:spend.filter(row=>row.mode==='track').length});

    // Balance observations describe the recorded before/after stock. A reward
    // receipt is not a profit when that same settlement spent more than it earned.
    const netGain=boneRows.filter(row=>row.bones.delta>0),netLoss=boneRows.filter(row=>row.bones.delta<0);
    if(netGain.length) add('bone-net-gain','boneNetGain','bones',87,netGain,boneRows,
      netGain.length+' 次骨头比之前多了，合计增加 '+detailSum(netGain.map(row=>row.bones.delta))+' 根',
      {netBonesAdded:detailSum(netGain.map(row=>row.bones.delta)),scope:'positive-settlements'});
    if(netLoss.length) add('bone-net-loss','boneNetLoss','bones',87,netLoss,boneRows,
      netLoss.length+' 次骨头比之前少了，合计减少 '+detailSum(netLoss.map(row=>-row.bones.delta))+' 根',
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
      cleared.length+' 次把庭院清空，合计减少 '+detailSum(cleared.map(row=>row.yard.before))+' 点',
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
      multiCompleted.length+' 次在同一次结算中填满 '+detailRange(multiCompleted.map(row=>row.placement.completed))+' 张狗牌，共 '+detailSum(multiCompleted.map(row=>row.placement.completed))+' 张',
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

    const richerFacts={
      'yard-cleared':['yard-relief'],
      'multi-dogs-completed':['dogs-completed','pack-placement'],
      'bone-stock-used-up':['bone-spend','bone-net-loss'],
      'bone-net-gain':['bone-income']
    };
    for (const item of details) {
      if (richerFacts[item.id]) item.suppresses=item.id==='bone-net-gain'&&item.recordIndices.some(i=>rows[i].bones.spent>0)?[]:richerFacts[item.id];
      if (item.id==='action-variety') item.omitFromDisplay=true;
    }
    details.sort((a,b)=>b.priority-a.priority || a.id.localeCompare(b.id));
    return {schema:1,recordCount:records.length,details,
      coverage:{riskWithBoard:riskRows.length,boneArithmetic:boneRows.length,yardTransition:yardRows.length,placementTransition:rows.filter(row=>row.placement).length,identifiedActions:actions.length},
      copyStatus:'reviewed'};
  }
  function summarizeDetails(input, options) {
    const report=inspect(input),config=object(options)?options:{};
    const limit=detailInt(config.limit,0,5)?config.limit:4;
    const focus=report.details.find(item=>item.id===config.excludeId);
    const retained=focus?[focus]:[],visible=[];
    const covered=general=>{
      const indices=new Set(retained.filter(item=>item.suppresses?.includes(general.id)).flatMap(item=>item.recordIndices));
      return general.recordIndices.length>0 && general.recordIndices.every(index=>indices.has(index));
    };
    // Only hide a general statement when every supporting record is already
    // represented by a more specific one. Other records keep their evidence.
    for (const item of report.details) {
      if (item.id===focus?.id || item.omitFromDisplay || covered(item)) continue;
      visible.push(item);retained.push(item);
    }
    const selected=[],usedGroups=new Set();
    if (focus) usedGroups.add(focus.group);
    for(const item of visible) if(selected.length<limit && !usedGroups.has(item.group)) {
      selected.push(item);usedGroups.add(item.group);
    }
    const selectedIds=new Set(selected.map(item=>item.id));
    return {...report,selected,more:visible.filter(item=>!selectedIds.has(item.id)),
      hiddenIds:report.details.filter(item=>!visible.includes(item)).map(item=>item.id)};
  }

  return Object.freeze({ riskOf, decisionOf, initialChoice, choiceBudget, chainShape, actionBridge, logicalActions, actionConsecutive, retrieveFixedScore, summarize, inspect, summarizeDetails, choiceCopy: CHOICE_COPY, detailCopy: DETAIL_COPY, detailVariants: DETAIL_VARIANTS });
}));

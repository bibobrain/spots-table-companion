/* Private integration helper. Pass the existing probability engine functions;
 * this module checks support and never recalculates or replaces event odds. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.PipSettlement = factory();
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  const memo = new WeakMap();
  const total = values => values.reduce((a, b) => a + b, 0);
  const keyOf = (need, yard) => need.join(',') + '|' + yard;
  const same = (a, b) => a.every((v, i) => v === b[i]);
  const through = n => n < 0 ? 0n : (1n << BigInt(n + 1)) - 1n;
  const has = (bits, n) => (bits & (1n << BigInt(n))) !== 0n;
  const orderedDice = dice => Array.from(dice).sort((a, b) => a - b);
  const burialKey = dice => orderedDice(dice).join(',');
  const diceValid = (dice, maxTotal = 7) => Array.isArray(dice) && dice.length <= (maxTotal === Infinity ? 14 : 7) &&
    Array.from(dice).every(face => Number.isInteger(face) && face >= 1 && face <= 6) && total(dice) <= maxTotal;
  const sameBurial = (a, b) => burialKey(a) === burialKey(b);
  function burialReport(baseYard, burials, compatibleBurials, reason = '', verified = true) {
    const unique = values => [...new Map(values.map(dice => [burialKey(dice), orderedDice(dice)])).values()]
      .sort((a, b) => total(a) - total(b) || a.length - b.length || burialKey(a).localeCompare(burialKey(b)));
    burials = unique(burials); compatibleBurials = unique(compatibleBurials);
    return {
      burials, compatibleBurials,
      yards: [...new Set(burials.map(dice => baseYard + total(dice)))].sort((a, b) => a - b),
      compatibleYards: [...new Set(compatibleBurials.map(dice => baseYard + total(dice)))].sort((a, b) => a - b),
      probabilityCompatible: compatibleBurials.length > 0, verified, reason
    };
  }

  function normalizedProbability(value) {
    if (!Number.isFinite(value) || value <= 0) return null;
    if (value > 1) return value <= 1 + 1e-10 ? 1 : null;
    return value;
  }

  const owns = (value, key) => Object.prototype.hasOwnProperty.call(value, key);
  const policyBudgetOf = p => owns(p, 'policyBudget') ? p.policyBudget :
    owns(p.before, 'actionBones') ? p.before.actionBones : p.before.bones;
  const isPreRollBust = p => p.type === 'bust' && ['retrieve','dig'].includes(p.mode) && p.baseYard > 7;
  const CHAIN_MODES = new Set(['walk','run','chase','bolt','rollover']);
  function chainChoice(mode, params) {
    const keys = {walk:['walkExtra'],run:['rounds'],chase:['rounds'],bolt:['boltSet','boltRolls'],rollover:['rolloverExtra']}[mode];
    return keys ? Object.fromEntries(keys.map(key => [key, params[key]])) : null;
  }
  function chainSpec(mode, before, params) {
    if (!CHAIN_MODES.has(mode) || !before || !params) return null;
    let stages;
    if (mode === 'walk') stages = [2, ...(params.walkExtra ? [1] : [])];
    if (mode === 'run') stages = [3, ...Array.from({length:params.rounds}, () => 1)];
    if (mode === 'chase') stages = Array.from({length:params.rounds}, (_, i) => i + 1);
    if (mode === 'bolt') stages = Array.from({length:params.boltRolls}, () => 1);
    if (mode === 'rollover') {
      if (!Array.isArray(before.yardDice)) return null;
      stages = [...(before.yardDice.length ? [before.yardDice.length] : []), ...(params.rolloverExtra ? [1] : [])];
    }
    if (!stages.length || stages.length > 12 || stages.some(n => !Number.isSafeInteger(n) || n < 1 || n > 12)) return null;
    return {version:1,rootRecordId:null,fromRecordId:null,start:0,end:stages.length,stages,choice:chainChoice(mode,params)};
  }
  function sameChoice(a, b) {
    return a && b && Object.keys(a).length === Object.keys(b).length && Object.keys(a).every(key => a[key] === b[key]);
  }
  function sameMechanicalBoard(a, b, ignoreBudget = false) {
    return !!a && !!b && a.yard === b.yard && a.bones === b.bones && (ignoreBudget || a.actionBones === b.actionBones) &&
      Array.isArray(a.yardDice) && Array.isArray(b.yardDice) && sameBurial(a.yardDice,b.yardDice) &&
      JSON.stringify(a.cards) === JSON.stringify(b.cards);
  }
  function refillMoments(record, state, strict = false) {
    let board = record.afterBoard;
    for (const moment of (state.moments || []).filter(item => item.revision > record.revision)) {
      const detail = moment.details, before = moment.beforeBoard, after = moment.afterBoard;
      if (moment.kind !== 'draw' || moment.mode !== 'refill' || !detail || !sameMechanicalBoard(board,before,true) ||
          !after || after.cards?.length !== before.cards.length + 1 || after.yard !== before.yard || after.bones !== before.bones ||
          after.actionBones !== before.actionBones || !sameBurial(after.yardDice,before.yardDice)) return false;
      const added = after.cards.at(-1);
      if (JSON.stringify(after.cards.slice(0,-1)) !== JSON.stringify(before.cards) ||
          !added || added.id !== detail.dogId || added.pose !== detail.pose || JSON.stringify(added.faces) !== JSON.stringify(detail.faces) ||
          added.scored || !Array.isArray(added.filled) || added.filled.some(Boolean)) return false;
      board = after;
    }
    // A new budget changes only the upcoming throws. It neither spends stock
    // nor changes the already completed stage or its frozen cost ledger.
    return !strict || sameMechanicalBoard(board,state,true);
  }
  function chainContinuation(state, mode = null, currentParams = null) {
    const record = state?.records?.at(-1), snapshot = record?.calculationSnapshot, chain = snapshot?.chain, cost = snapshot?.costPlan;
    if (!record || !chain || chain.version !== 1 || !CHAIN_MODES.has(snapshot.mode) || (mode && mode !== snapshot.mode) ||
        state.endedAt != null || state.preparedAction || record.kind !== 'unknown' || cost?.costPolicy !== 'sequence-checkpoint' ||
        !Number.isSafeInteger(chain.start) || !Number.isSafeInteger(chain.end) || chain.start < 0 || chain.end <= chain.start ||
        !Array.isArray(chain.stages) || chain.end >= chain.stages.length || chain.stages.length > 12 ||
        chain.stages.some(n => !Number.isSafeInteger(n) || n < 1 || n > 12) ||
        (state.evidenceEpoch || 0) !== (record.evidenceEpoch || 0) ||
        (currentParams && !sameChoice(chain.choice,chainChoice(snapshot.mode,currentParams)) &&
          !(snapshot.mode === 'bolt' && currentParams.boltSet === chain.choice.boltSet && Number.isSafeInteger(currentParams.boltRolls) &&
            currentParams.boltRolls >= chain.end && currentParams.boltRolls <= currentParams.boltSet))) return null;
    const before = record.beforeBoard, after = record.afterBoard;
    if (!before || !after || after.cards.length >= 6 || !after.cards.every(card => card.scored) ||
        record.scoringPolicy !== 'all-dogs-automatic' || !Array.isArray(record.autoScoredDogIds) ||
        JSON.stringify(record.autoScoredDogIds) !== JSON.stringify(before.cards.filter(card => !card.scored).map(card => card.id)) ||
        record.actualFilled !== before.cards.filter(card => !card.scored).reduce((n, card) => n + card.filled.filter(value => !value).length,0) ||
        record.placements?.length !== record.actualFilled || record.removals?.length !== 0 ||
        cost.budget !== before.actionBones || cost.declaredSpend !== before.actionBones || snapshot.bones !== before.actionBones ||
        snapshot.boneStock !== before.bones || !Number.isSafeInteger(cost.spent) || cost.spent < 0 || cost.spent > cost.budget ||
        record.bonesSpent !== cost.spent || cost.poolBefore !== before.bones || cost.remaining !== before.bones - cost.spent ||
        after.bones !== cost.remaining || after.actionBones !== cost.budget - cost.spent ||
        !refillMoments(record,state,true)) return null;
    if (chain.start === 0) {
      const original = chainSpec(snapshot.mode,before,snapshot.params);
      if (!original || chain.fromRecordId !== null || chain.rootRecordId !== record.id ||
          !sameChoice(chain.choice,original.choice) || !same(chain.stages,original.stages) || chain.stages.length !== original.stages.length) return null;
    } else {
      const previous = state.records.at(-2)?.calculationSnapshot?.chain;
      if (!previous || state.records.at(-2).calculationSnapshot.mode !== snapshot.mode || chain.fromRecordId !== state.records.at(-2).id || chain.rootRecordId !== previous.rootRecordId ||
          chain.start !== previous.end || (snapshot.mode === 'bolt' ? chain.choice.boltSet !== previous.choice.boltSet ||
            chain.stages.length !== chain.choice.boltRolls || chain.stages.some(n => n !== 1) :
            !sameChoice(chain.choice,previous.choice) || chain.stages.length !== previous.stages.length || !same(chain.stages,previous.stages))) return null;
    }
    const choice = snapshot.mode === 'bolt' && currentParams ? chainChoice('bolt',currentParams) : {...chain.choice};
    const stages = snapshot.mode === 'bolt' && currentParams ? Array.from({length:choice.boltRolls}, () => 1) : chain.stages.slice();
    const refillTotal = Math.min(6-after.cards.length,record.autoScoredDogIds.length), drawn = state.cards.length-after.cards.length;
    if (drawn < 0 || drawn > refillTotal) return null;
    return {mode:snapshot.mode,recordId:record.id,rootRecordId:chain.rootRecordId,start:chain.end,end:stages.length,
      stages,choice,budget:state.actionBones,refillTotal,refillRemaining:refillTotal-drawn};
  }
  function fixedRetrievePlacement(p) {
    if (p?.mode !== 'retrieve' || p.params?.retrieveStage === 'roll' ||
        p.firstHit !== 1 || !Array.isArray(p.before?.cards)) return false;
    const gaps = p.before.cards.filter(card => !card.scored).flatMap(card =>
      card.faces.filter((_, slot) => !card.filled[slot]));
    return gaps.length === 1 && gaps[0] === p.params.top;
  }
  function isPreRollScore(p) { return p?.type === 'unknown' && fixedRetrievePlacement(p); }
  function isPreRollTerminal(p) {
    return p?.type === '1' && p.before?.cards?.length === 6 && fixedRetrievePlacement(p);
  }

  // Retrieve can stop before its random batch to score and draw a dog. Resume
  // only from that actual last record, with the old board intact and any newly
  // drawn dogs still empty. There is no second continuation ledger to restore.
  function retrieveContinuation(state) {
    const record = state?.records?.at(-1), snapshot = record?.calculationSnapshot;
    if (!record || state.endedAt != null || state.preparedAction || record.kind !== 'unknown' ||
        snapshot?.mode !== 'retrieve' || snapshot.params?.retrieveStage === 'roll' ||
        snapshot.costPlan?.costPolicy !== 'pre-roll-score' || record.bonesSpent !== 0 ||
        (state.evidenceEpoch || 0) !== (record.evidenceEpoch || 0) ||
        !refillMoments(record,state)) return null;
    const before = record.beforeBoard, after = record.afterBoard, cost = snapshot.costPlan;
    if (!before || !after || !Array.isArray(after.cards) || !after.cards.length || after.cards.length >= 6 ||
        !Array.isArray(state.cards) || state.cards.length < after.cards.length ||
        !isPreRollScore({mode:'retrieve',type:'unknown',firstHit:1,params:snapshot.params,before}) ||
        record.actualFilled !== 1 || record.placements?.length !== 1 || record.removals?.length !== 0 ||
        record.scoringPolicy !== 'all-dogs-automatic' ||
        !Array.isArray(record.autoScoredDogIds) || !same(record.autoScoredDogIds,before.cards.filter(card => !card.scored).map(card => card.id)) ||
        record.autoScoredDogIds.length !== before.cards.filter(card => !card.scored).length) return null;
    if (!Number.isSafeInteger(before.actionBones) || before.actionBones < 0 || before.actionBones > before.bones ||
        snapshot.bones !== before.actionBones || snapshot.boneStock !== before.bones ||
        cost.budget !== before.actionBones || cost.declaredSpend !== before.actionBones || cost.spent !== 0 ||
        cost.poolBefore !== before.bones || cost.remaining !== before.bones) return null;
    const placement = record.placements[0], source = before.cards.find(card => card.id === placement.dogId);
    if (!source || source.scored || !Number.isInteger(placement.slot) || source.filled[placement.slot] !== false ||
        source.faces[placement.slot] !== snapshot.params.top || before.cards.length !== after.cards.length ||
        before.yard !== after.yard || before.bones !== after.bones || state.yard !== after.yard || state.bones !== after.bones ||
        !diceValid(before.yardDice) || !diceValid(after.yardDice) || !diceValid(state.yardDice) ||
        !sameBurial(before.yardDice,after.yardDice) || !sameBurial(state.yardDice,after.yardDice)) return null;
    for (let i = 0; i < after.cards.length; i++) {
      const old = before.cards[i], scored = after.cards[i], current = state.cards[i];
      if (!old || !current || old.id !== scored.id || current.id !== scored.id || !scored.scored || !current.scored ||
          !Array.isArray(scored.faces) || !Array.isArray(current.faces) || old.faces.length !== scored.faces.length ||
          current.faces.length !== scored.faces.length || !same(old.faces,scored.faces) || !same(current.faces,scored.faces) ||
          !Array.isArray(scored.filled) || !Array.isArray(current.filled) || scored.filled.length !== scored.faces.length ||
          current.filled.length !== scored.faces.length || !scored.filled.every(Boolean) || !current.filled.every(Boolean) ||
          scored.pose !== old.pose || current.pose !== scored.pose) return null;
    }
    if (state.cards.slice(after.cards.length).some(card => card.scored || card.filled.some(Boolean))) return null;
    const refillTotal = Math.min(6-after.cards.length,record.autoScoredDogIds.length), drawn = state.cards.length-after.cards.length;
    if (drawn > refillTotal) return null;
    return Object.freeze({recordId:record.id,face:snapshot.params.top,refillTotal,refillRemaining:refillTotal-drawn});
  }

  function continuationMatches(p) {
    if (p.chain) {
      const chain = p.chain, source = chain.start > 0 ? chainContinuation(p.before,p.mode,p.params) : null;
      const original = chain.start === 0 ? chainSpec(p.mode,p.before,p.params) : null;
      const expected = source || original;
      if (!expected || source?.refillRemaining > 0 || chain.version !== 1 || !Number.isSafeInteger(chain.end) || chain.end <= chain.start || chain.end > chain.stages.length ||
          chain.start !== expected.start || !sameChoice(chain.choice,expected.choice) ||
          chain.stages.length !== expected.stages.length || !same(chain.stages,expected.stages) ||
          (source ? chain.fromRecordId !== source.recordId || chain.rootRecordId !== source.rootRecordId : chain.fromRecordId !== null || chain.rootRecordId !== p.id) ||
          (p.type === 'unknown' && (chain.end >= chain.stages.length || p.before.cards.length >= 6))) return false;
    }
    if (p.mode !== 'retrieve' || p.params?.retrieveStage !== 'roll') return true;
    const source = retrieveContinuation(p.before);
    return !!source && source.refillRemaining === 0 && source.recordId === p.params.retrieveFrom && p.firstHit === 0;
  }
  function referenceProbability(value) {
    if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return null;
    return value === 0 ? 0 : normalizedProbability(value);
  }
  function frozenProbability(p) {
    return referenceProbability(owns(p, 'planProbability') ? p.planProbability : p.probability);
  }
  function distributionProbability(p) {
    if (!p.d || p.d.invalid || p.type === 'resource') return null;
    if (p.type === 'bust') return referenceProbability(p.d.bust);
    if (p.type === 'unknown') return referenceProbability(p.chain && Number.isSafeInteger(p.chain.end) ? p.d.refillNodes?.[p.chain.end] : p.d.unknown);
    if (!Array.isArray(p.d.fills)) return null;
    if (p.type === '5+') return referenceProbability(total(p.d.fills.slice(5)));
    return referenceProbability(p.d.fills[Number(p.type)]);
  }

  // Inventory and this action's declared cost are separate. Neither support
  // tracing nor a result-dialog input may change the frozen accounting plan.
  // The old inventory-as-budget default is only for legacy pending fixtures;
  // production pending objects supply both fields and before.actionBones.
  function costPlan(p) {
    const refuse = reason => Object.freeze({ok:false,accountingResolved:false,probabilityMatched:false,reason});
    if (!p || !p.before) return refuse('缺少本次行动的骨头记录。');
    const poolBefore = p.before.bones, budget = policyBudgetOf(p);
    const declaredSpend = owns(p, 'declaredSpend') ? p.declaredSpend :
      owns(p.before, 'actionBones') ? p.before.actionBones : budget;
    if (!Number.isSafeInteger(poolBefore) || poolBefore < 0) return refuse('骨头池数量无效。');
    if (!Number.isSafeInteger(budget) || budget < 0 || budget > poolBefore) return refuse('本次方案用骨必须在骨头池数量以内。');
    if (!Number.isSafeInteger(declaredSpend) || declaredSpend < 0 || declaredSpend > poolBefore) return refuse('本次用骨必须在骨头池数量以内。');
    if (owns(p.before, 'actionBones') && (!Number.isSafeInteger(p.before.actionBones) || p.before.actionBones < 0 ||
        p.before.actionBones > poolBefore || budget !== p.before.actionBones || declaredSpend !== p.before.actionBones)) {
      return refuse('本次用骨与行动开始时的记录不一致。');
    }
    const preRollBust = isPreRollBust(p), preRollScore = isPreRollScore(p), preRollTerminal = isPreRollTerminal(p), resource = p.type === 'resource';
    const checkpoint = !!p.chain && p.type === 'unknown', terminal = !!p.chain && p.chainTerminal === true;
    const spendResolved = !(checkpoint || terminal) || (Number.isSafeInteger(p.chainSpent) && p.chainSpent >= 0 && p.chainSpent <= budget);
    const spent = resource || preRollBust || preRollScore || preRollTerminal ? 0 : checkpoint || terminal ? (spendResolved ? p.chainSpent : 0) : declaredSpend;
    return Object.freeze({ok:true,accountingResolved:true,poolBefore,budget,declaredSpend,spent,
      remaining:poolBefore-spent,spendResolved,costPolicy:resource?'resource-action':preRollBust?'pre-roll-bust':preRollScore?'pre-roll-score':
        preRollTerminal?'pre-roll-terminal':checkpoint?'sequence-checkpoint':terminal?'sequence-terminal':'declared-action'});
  }

  function stagesFor(p, work) {
    const par = p.params, mode = p.mode;
    if (p.chain) return Number.isSafeInteger(p.chain.end) ? p.chain.stages.slice(p.chain.start,p.chain.end).map(n => [n,'normal']) : null;
    const ordinary = {normal:p.before.dice,fetch:8,guard:4,hunt:2+par.paws,search:7,scavenge:4,track:3,trot:2,howl:1,dig:2,retrieve:2,dogpile:par.source==='none'?2:3,playdead:1};
    if (Object.hasOwn(ordinary, mode)) return [[ordinary[mode], ['fetch','guard','hunt','search','scavenge'].includes(mode) ? mode : 'normal']];
    if (mode === 'sprint') return [[work.cards.filter(c => !c.scored && c.filled.some(v => !v)).length, 'normal']];
    if (mode === 'walk') return [[2,'normal'], ...(par.walkExtra ? [[1,'normal']] : [])];
    if (mode === 'run') return [[3,'normal'], ...Array.from({length:par.rounds}, () => [1,'normal'])];
    if (mode === 'chase') return Array.from({length:par.rounds}, (_, i) => [i+1,'normal']);
    if (mode === 'bolt') return Array.from({length:par.boltRolls}, () => [1,'normal']);
    if (mode === 'rollover') {
      if (!Array.isArray(p.before.yardDice)) return null;
      return [...(p.before.yardDice.length ? [[p.before.yardDice.length,'normal']] : []), ...(par.rolloverExtra ? [[1,'normal']] : [])];
    }
    return null;
  }

  function countsFor(p, work) {
    const counts = [0,0,0,0,0,0], seen = new Set();
    for (const ref of p.selected || []) {
      const card = work.cards.find(c => c.id === ref.dogId);
      const key = ref.dogId + ':' + ref.slot;
      if (!card || card.scored || !Number.isInteger(ref.slot) || ref.slot < 0 || ref.slot >= card.faces.length || card.filled[ref.slot] || seen.has(key)) return null;
      seen.add(key); counts[card.faces[ref.slot]-1]++;
    }
    return counts;
  }

  function scavengePhysicalOutcomes(need, yard, originalYard, engine, visit) {
    const kept = [0,0,0,0,0,0];
    for (const row of engine.hist(4)) {
      function retain(face) {
        if (face === 6) {
          const result = engine.process(kept,need,yard,'normal',{});
          if (!result.bust) visit(result);
          return;
        }
        // Only faces below the original Yard may be discarded. Every other
        // die from this four-die roll must be kept and placed or buried.
        const first = face + 1 < originalYard ? 0 : row.c[face];
        for (let count = first; count <= row.c[face]; count++) {
          kept[face] = count; retain(face + 1);
        }
      }
      retain(0);
    }
  }
  function scavengePhysicalBurials(need, target, yard, originalYard, engine) {
    const burials = [];
    scavengePhysicalOutcomes(need,yard,originalYard,engine,result=>{
      if (same(result.need,target)) burials.push(result.buriedDice);
    });
    return burials;
  }
  function scavengeFillCounts(before, engine) {
    if (!before || !Number.isInteger(before.yard) || before.yard < 2 || before.yard > 7 ||
        !diceValid(before.yardDice) || total(before.yardDice) !== before.yard) return [];
    const need = engine.needs(before), gaps = total(need), counts = new Set();
    if (!gaps) return [];
    scavengePhysicalOutcomes(need,before.yard,before.yard,engine,result=>counts.add(gaps-total(result.need)));
    return [...counts].sort((a,b)=>a-b);
  }

  function analyze(p, work, engine) {
    const counts = countsFor(p, work);
    const invalid = (reason, verified = true) => burialReport(p.baseYard, [], [], reason, verified);
    if (!counts) return invalid('所选空位已变化，请重新选择。');
    if (!Number.isSafeInteger(p.spent) || p.spent < 0 || p.spent > p.before.bones) return invalid('本次花费的骨头数量无效。');
    const budget = policyBudgetOf(p), withinBudget = p.spent <= budget;
    if (!Number.isSafeInteger(budget) || budget < 0 || budget > p.before.bones) return invalid('当前重掷方案的用骨数量无效。');
    if (p.type === 'resource') return burialReport(p.before.yard, [[]], []);
    if (p.d && p.d.invalid) return invalid('当前方案没有有效概率，这次只记录结果。');

    const beforeDice = Array.isArray(p.before.yardDice) ? p.before.yardDice :
      (!Object.prototype.hasOwnProperty.call(p.before, 'yardDice') && p.before.yard === 0 ? [] : null);
    let expectedBase = beforeDice && Array.from(beforeDice);
    if (expectedBase) {
      if (!diceValid(expectedBase) || total(expectedBase) !== p.before.yard) return invalid('原庭院骰面与总点数不一致。');
      if (p.mode === 'rollover' && !(p.chain?.start > 0)) expectedBase = [];
      else if (p.mode === 'dig') {
        if (typeof engine.applyDig !== 'function') return invalid('尚未核实 Dig 的逐骰调整。', false);
        try { expectedBase = engine.applyDig(expectedBase, p.params.digSteps || [], p.params.paws).dice; }
        catch (error) { return invalid(error.message); }
      } else if (p.mode === 'dogpile' && p.params.source === 'yard') {
        const index = expectedBase.indexOf(p.params.src);
        if (index < 0) return invalid('庭院里没有所选的旧骰。');
        expectedBase.splice(index, 1);
      } else if (p.mode === 'retrieve' && p.params.retrieveStage !== 'roll' && !p.firstHit) expectedBase.push(p.params.top);
      if (!diceValid(expectedBase, Infinity) || !diceValid(p.baseYardDice, Infinity) ||
          !sameBurial(expectedBase, p.baseYardDice) || total(expectedBase) !== p.baseYard) return invalid('前置行动后的庭院骰面不一致，请重新选择结果。');
    } else if (p.type !== 'bust') return invalid('请先补录当前庭院的实际骰面，再结算掷骰。', false);

    const cacheKey = keyOf(engine.needs(work), p.baseYard) + '|' + (expectedBase ? burialKey(expectedBase) : '?') + '|' + counts.join(',') + '|' + budget + '|' + p.spent + '|' + p.face + '|' + p.type + '|' + (p.chain?.end ?? '');
    let cache = memo.get(p);
    if (!cache) { cache = new Map(); memo.set(p, cache); }
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const finish = result => { cache.set(cacheKey, result); return result; };
    const mismatchText = '保留事前方案概率；本条结算不参与稀有度比较。';

    if (p.reward) {
      const safe = Math.max(0, Math.min(6, 7-p.baseYard));
      const compatible = withinBudget && (p.type === 'bust' ? p.spent === budget : (p.spent === 0 || safe < 6));
      if (p.type === 'bust') return finish({...invalid(compatible?'':mismatchText),probabilityCompatible:compatible});
      const rightBucket = p.type === '5+' ? p.face >= 5 : p.face === Number(p.type);
      const burials = Number.isInteger(p.face) && p.face >= 1 && p.face <= safe && rightBucket ? [[p.face]] : [];
      return finish(burialReport(p.baseYard, burials, compatible ? burials : [], compatible ? '' : mismatchText));
    }

    let need = engine.needs(work), baseYard = p.baseYard;
    if (p.mode === 'retrieve' && p.params.retrieveStage !== 'roll' && p.firstHit) {
      if (need[p.params.top-1] < 1 || (p.type !== 'bust' && counts[p.params.top-1] < 1)) return finish({...invalid('请先选中取回骰子对应的空位。'),requiredFixedFace:p.params.top});
      if (p.type !== 'bust') counts[p.params.top-1]--;
      need = need.slice(); need[p.params.top-1]--;
    }

    if (p.type === 'bust') {
      let compatible;
      if (['retrieve', 'dig'].includes(p.mode) && baseYard > 7) compatible = !!expectedBase && p.spent === 0;
      else if (p.mode === 'track' && budget > 0) {
        const support = engine.trackSupport?.(need, baseYard, budget);
        if (!support?.bust || typeof support.bust.has !== 'function') return finish(invalid('这次未核实 Track 的重掷路径，保留结果、不计稀有度。', false));
        compatible = support.bust.has(p.spent);
      } else compatible = p.spent === budget;
      return finish({...invalid(compatible?'':mismatchText),probabilityCompatible:compatible});
    }
    if (!expectedBase || !diceValid(expectedBase)) return finish(invalid('请先确认安全庭院中的实际骰面。', false));

    const target = need.map((n,i) => n-counts[i]);
    if (target.some(n => n < 0)) return finish(invalid('所选点面超出了当前缺口。'));
    if (isPreRollTerminal(p)) return finish(burialReport(baseYard, [[]], p.spent === 0 ? [[]] : []));
    const stages = stagesFor(p, work);
    // Six four-spot templates can supply twelve bonus dice to Hunt. Other
    // batches retain their existing twelve-die limit.
    if (!stages || stages.some(([n, mode]) => !Number.isInteger(n) || n < (mode === 'hunt' ? 2 : 1) || n > (mode === 'hunt' ? 14 : 12))) return finish(invalid('当前行动无法核对结算位置，请按实际牌面校正。'));
    const par = {...p.params, originalYard:p.before.yard};
    if (p.mode === 'guard' && par.threshold === 0) par.threshold = engine.autoGuard(need, baseYard, budget);
    const rawCache = new Map();
    function outcomes(n, mode, fromNeed, fromYard) {
      const rawKey = n + '|' + mode + '|' + keyOf(fromNeed, fromYard);
      if (rawCache.has(rawKey)) return rawCache.get(rawKey);
      const options = new Map(); let failure = false, exact = true;
      for (const row of engine.hist(n)) {
        const result = engine.process(row.c, fromNeed, fromYard, mode, par);
        if (result.bust || result.hit === 0) failure = true;
        if (!result.bust) {
          if (!diceValid(result.buriedDice) || fromYard + total(result.buriedDice) !== result.yr) { exact = false; continue; }
          const buriedDice = orderedDice(result.buriedDice);
          options.set(keyOf(result.need,result.yr) + '|' + burialKey(buriedDice), {...result, buriedDice});
        }
      }
      const result = {options:[...options.values()],failure,exact};
      rawCache.set(rawKey,result); return result;
    }

    if (p.mode === 'track') {
      const raw = outcomes(3,'normal',need,baseYard);
      if (!raw.exact) return finish(invalid('当前计算缺少实际埋骰信息，不能核实结算。', false));
      const rows = raw.options.filter(o => same(o.need,target));
      const burials = rows.map(row => row.buriedDice);
      if (budget === 0) return finish(burialReport(baseYard, burials, p.spent === 0 ? burials : [], p.spent === 0 ? '' : mismatchText));
      const support = engine.trackSupport?.(need,baseYard,budget);
      if (!support?.safeBurials || typeof support.safeBurials.has !== 'function') return finish(burialReport(baseYard, burials, [], '这次未核实 Track 的重掷路径，保留结果、不计稀有度。', false));
      const compatible = rows.filter(row => support.safeBurials.has(counts.join(',')+'|'+row.yr+'|'+burialKey(row.buriedDice)+'|'+p.spent)).map(row => row.buriedDice);
      return finish(burialReport(baseYard, burials, compatible, compatible.length ? '' : mismatchText));
    }

    const burialMasks = new Map();
    function terminal(st) {
      if (!same(st.need,target)) return;
      const key = burialKey(st.buriedDice), existing = burialMasks.get(key);
      if (existing) existing.used |= st.used;
      else burialMasks.set(key,{dice:st.buriedDice,used:st.used});
    }
    let states = new Map([[keyOf(need,baseYard)+'|',{need,yr:baseYard,buriedDice:[],used:1n}]]);
    for (const [n,mode] of stages) {
      const next = new Map();
      for (const state of states.values()) {
        if (total(state.need) === 0) {
          if (p.type === 'unknown' && !p.chain) terminal(state);
          continue;
        }
        const raw = outcomes(n,mode,state.need,state.yr);
        if (!raw.exact) return finish(invalid('当前计算缺少实际埋骰信息，不能核实结算。', false));
        for (const out of raw.options) {
          if (out.need.some((v,i) => v < target[i])) continue;
          let used = state.used;
          if (used) {
            if (out.hit === 0) used = budget <= p.spent ? 1n << BigInt(budget) : 0n;
            else if (raw.failure) {
              const last = Math.min(p.spent,budget);
              let first = 0; while (first <= last && !has(used,first)) first++;
              used = through(last) ^ through(first-1);
            }
          }
          const buriedDice = orderedDice(state.buriedDice.concat(out.buriedDice));
          const key = keyOf(out.need,out.yr)+'|'+burialKey(buriedDice), existing = next.get(key);
          if (existing) existing.used |= used;
          else next.set(key,{need:out.need,yr:out.yr,buriedDice,used});
        }
      }
      states = next;
    }
    if (p.type !== 'unknown' || p.chain) for (const state of states.values()) terminal(state);
    const rows = [...burialMasks.values()], burials = rows.map(row => row.dice);
    const compatible = withinBudget ? rows.filter(row => has(row.used,p.spent)).map(row => row.dice) : [];
    // Optional Scavenge retention broadens physical support, not the reference
    // strategy or its spending trace used for probability qualification.
    const physical = p.mode === 'scavenge' ? scavengePhysicalBurials(need,target,baseYard,p.before.yard,engine) : burials;
    return finish(burialReport(baseYard, physical, compatible, compatible.length ? '' : mismatchText));
  }

  function matchesBurial(p, result) {
    if (p.type === 'resource' || p.type === 'bust') return true;
    return diceValid(p.buriedDice) && result.burials.some(dice => sameBurial(dice,p.buriedDice));
  }
  function matchesProbability(p, result) {
    if (p.type === 'resource') return false;
    if (p.type === 'bust') return result.probabilityCompatible;
    return diceValid(p.buriedDice) && result.compatibleBurials.some(dice => sameBurial(dice,p.buriedDice));
  }

  // A BUST uses the declared action cost, even when the reference strategy
  // would have stopped sooner. Policy support controls comparison eligibility,
  // never inventory. Actual source dice and the frozen board remain validated.
  function bustPlan(p, work, engine) {
    const refuse = reason => Object.freeze({ok:false, accountingResolved:false, probabilityMatched:false, reason});
    if (!p || p.type !== 'bust' || !p.before || !p.d || !p.params || !engine || typeof engine.needs !== 'function') return refuse('请重新选择 BUST 结果。');
    if (!continuationMatches(p)) return refuse(p.chain ? '续掷阶段已变化，请按当前桌面重新选择行动。' : 'Retrieve 的续掷已过期，请按当前桌面重新选择行动。');
    const accounting = costPlan(p);
    if (!accounting.ok) return accounting;
    const {budget,spent} = accounting;
    if (!Array.isArray(p.before.cards) || !Array.isArray(work?.cards) || work.cards.length !== p.before.cards.length) return refuse('原狗牌信息已变化，请重新选择结果。');

    // Validate the actual Dogpile source before even an invalid/zero-odds
    // calculation is eligible for fixed manual accounting.
    const par = p.params, picked = p.sourcePick;
    if (p.mode === 'dogpile') {
      if (!['none','yard','dog'].includes(par.source)) return refuse('请先确定旧骰的真实来源。');
      if (par.source === 'dog') {
        const card = picked && p.before.cards.find(c => c.id === picked.dogId);
        if (!card || card.scored || !Number.isInteger(picked.slot) || picked.slot < 0 || picked.slot >= card.faces.length ||
            !card.filled[picked.slot] || card.faces[picked.slot] !== par.src) return refuse('狗牌上没有所选的已放骰子，请重新选择来源。');
      } else if (picked) return refuse('旧骰来源与所选狗牌位置不一致。');
      if (par.source === 'none' && (p.before.yard > 0 || p.before.cards.some(c => !c.scored && c.filled.some(Boolean)))) return refuse('桌面上已有旧骰，请重新选择来源。');
    } else if (picked) return refuse('当前行动不应取回狗牌上的旧骰。');
    for (let i = 0; i < p.before.cards.length; i++) {
      const beforeCard = p.before.cards[i], card = work.cards[i];
      if (!card || card.id !== beforeCard.id || card.scored !== beforeCard.scored || !Array.isArray(card.faces) ||
          card.faces.length !== beforeCard.faces.length || !same(card.faces,beforeCard.faces) ||
          !Array.isArray(card.filled) || card.filled.length !== beforeCard.filled.length ||
          !card.filled.every((filled,slot) => filled === (picked?.dogId === card.id && picked.slot === slot ? false : beforeCard.filled[slot]))) {
        return refuse('结算狗牌与冻结方案不一致，请重新选择结果。');
      }
    }
    if (!countsFor(p,work)) return refuse('所选空位已变化，请重新选择。');

    if (Object.prototype.hasOwnProperty.call(p.before,'yardDice') && p.before.yardDice !== null && !Array.isArray(p.before.yardDice)) return refuse('原庭院骰面记录已损坏。');
    const beforeDice = Array.isArray(p.before.yardDice) ? p.before.yardDice :
      (!Object.prototype.hasOwnProperty.call(p.before,'yardDice') && p.before.yard === 0 ? [] : null);
    if (!Number.isInteger(p.before.yard) || p.before.yard < 0 || p.before.yard > 7 ||
        (beforeDice && (!diceValid(beforeDice) || total(beforeDice) !== p.before.yard))) return refuse('原庭院骰面与总点数不一致。');
    let expectedDice = beforeDice && Array.from(beforeDice), expectedYard = p.before.yard;
    if (p.mode === 'rollover' && !(p.chain?.start > 0)) { expectedDice = []; expectedYard = 0; }
    else if (p.mode === 'dig' && expectedDice) {
      if (typeof engine.applyDig !== 'function') return refuse('尚未核实 Dig 的逐骰调整。');
      try { expectedDice = engine.applyDig(expectedDice,par.digSteps || [],par.paws).dice; }
      catch (error) { return refuse(error.message); }
      expectedYard = total(expectedDice);
    } else if (p.mode === 'dogpile' && par.source === 'yard') {
      if (!expectedDice) return refuse('请先补录庭院骰面，再确认取回的旧骰。');
      const index = expectedDice.indexOf(par.src);
      if (index < 0) return refuse('庭院里没有所选的旧骰。');
      expectedDice.splice(index,1); expectedYard = total(expectedDice);
    } else if (p.mode === 'retrieve' && par.retrieveStage !== 'roll') {
      if (!Number.isInteger(par.top) || par.top < 1 || par.top > 6 || p.firstHit !== (engine.needs(p.before)[par.top-1] > 0 ? 1 : 0)) return refuse('取回骰子与冻结牌面不一致。');
      if (!p.firstHit) { expectedYard += par.top; if (expectedDice) expectedDice.push(par.top); }
    }
    if (expectedYard !== p.baseYard || (expectedDice ?
        !diceValid(p.baseYardDice,Infinity) || !sameBurial(expectedDice,p.baseYardDice) : p.baseYardDice !== null)) {
      return refuse('前置行动后的庭院骰面不一致，请重新选择结果。');
    }

    const preRollBust = isPreRollBust(p);
    const planProbability = frozenProbability(p), expectedProbability = distributionProbability(p);
    if (!p.d.invalid && planProbability !== null && planProbability !== expectedProbability) return refuse('冻结概率与原方案分布不一致，请重新选择结果。');
    const manual = (reasonCode,unrankedReason) => {
      return Object.freeze({...accounting,probabilityMatched:false,planProbability,
        probability:null,policy:'fixed-declared-action',reasonCode,unrankedReason});
    };
    if (p.d.invalid) return manual('invalid-plan',p.d.note || '当前方案没有有效概率，已按本次用骨记录爆掉。');
    if (p.d.bust === 0) return manual('zero-bust-probability','原方案下 BUST 概率为 0，按本次用骨记录结果，不计稀有度。');
    if (!(planProbability > 0) || !(expectedProbability > 0)) return manual('probability-unavailable','未保存有效事前概率，按本次用骨记录结果。');

    if (p.mode === 'track' && budget > 0) {
      const support = engine.trackSupport?.(engine.needs(work),p.baseYard,budget);
      if (support != null) {
        if (!support.bust || typeof support.bust[Symbol.iterator] !== 'function' || typeof support.bust.has !== 'function') return manual('track-support-unavailable','本次用骨已固定；缺少可核实的 Track 策略路径，不计稀有度。');
        const costs = Array.from(support.bust);
        if (costs.length !== 1 || costs.some(cost => !Number.isSafeInteger(cost) || cost < 0 || cost > budget)) {
          return manual('track-support-unavailable','本次用骨已固定；Track 策略路径记录不完整，不计稀有度。');
        }
      } else return manual('track-support-unavailable','本次用骨已固定；未保存 Track 策略路径，不计稀有度。');
    }

    const policy = preRollBust ? 'pre-roll-bust' : p.mode === 'track' ? 'track-policy' :
      p.reward ? 'burial-until-safe' : 'whole-batch-until-safe-fill';

    // Replace, rather than trust, p.spent. A hidden input or a stale pending
    // value cannot change the cost or erase the frozen reference probability.
    const report = analyze({...p,spent},work,engine);
    if (!report.verified || !report.probabilityCompatible) {
      if (p.mode === 'retrieve' && preRollBust && beforeDice === null) {
        return manual('legacy-yard-faces','旧记录只有庭院总点数，未保存实际骰面；固定骰已使总点数超过 7，按掷骰前 BUST 记 0 花骨，不计稀有度。');
      }
      return manual('policy-outcome-mismatch',report.reason || '保留事前方案概率；本条结算不参与稀有度比较。');
    }
    return Object.freeze({...accounting,probabilityMatched:true,planProbability,probability:planProbability,policy,unrankedReason:''});
  }

  // Shared final review for safe outcomes and BUST. The UI can call costPlan
  // while choosing actual placements, then this resolver at confirmation.
  // Safe endpoints must be physically supported, but an unavailable policy
  // trace or a different stopping cost cannot block their fixed accounting.
  function settlementPlan(p, work, engine) {
    if (p?.type === 'bust') return bustPlan(p,work,engine);
    const accounting = costPlan(p);
    if (!accounting.ok) return accounting;
    const refuse = reason => Object.freeze({ok:false,accountingResolved:false,probabilityMatched:false,reason});
    if (!p.d || !p.params || !work || !Array.isArray(work.cards) || !engine || typeof engine.needs !== 'function') return refuse('缺少本次结算的牌面记录。');
    if (!continuationMatches(p)) return refuse(p.chain ? '续掷阶段已变化，请按当前桌面重新选择行动。' : 'Retrieve 的续掷已过期，请按当前桌面重新选择行动。');
    if (!accounting.spendResolved) return refuse('请记录到这一批实际用了几根骨头。');
    const planProbability = frozenProbability(p), expectedProbability = distributionProbability(p);
    if (!p.d.invalid && planProbability !== null && planProbability !== expectedProbability) return refuse('冻结概率与原方案分布不一致，请重新选择结果。');
    if (p.type === 'resource') return Object.freeze({...accounting,planProbability:null,probability:null,
      probabilityMatched:false,policy:'resource-action',reasonCode:'resource-action',unrankedReason:''});
    const fixed = {...p,spent:accounting.spent}, report = analyze(fixed,work,engine);
    if (!matchesBurial(fixed,report)) return refuse(report.reason || '请按实际点面完成本次结算。');
    if (isPreRollTerminal(p)) {
      if (p.d.invalid || !p.d.preRollScore || !p.d.preRollTerminal || p.d.bust !== 0 || p.d.unknown !== 0 ||
          !Array.isArray(p.d.fills) || p.d.fills.some((value,index) => value !== (index === 1 ? 1 : 0))) {
        return refuse('固定骰终点与当前牌面不一致。');
      }
      return Object.freeze({...accounting,planProbability:null,probability:null,probabilityMatched:false,
        policy:'fixed-before-roll',reasonCode:'fixed-terminal',unrankedReason:'',report});
    }
    const probabilityMatched = p.type !== 'unknown' && !p.d.invalid && planProbability > 0 &&
      report.verified && matchesProbability(fixed,report);
    const reasonCode = probabilityMatched ? '' : p.type === 'unknown' ? 'refill-node' :
      !(planProbability > 0) ? 'probability-unavailable' : 'policy-outcome-mismatch';
    return Object.freeze({...accounting,planProbability,probability:probabilityMatched?planProbability:null,probabilityMatched,
      policy:'fixed-declared-action',reasonCode,unrankedReason:probabilityMatched?'':
        p.type === 'unknown' ? '记录到补牌节点，不参与稀有度比较。' : '保留事前方案概率；本条结算不参与稀有度比较。',report});
  }

  /* Called once after trackDist has chosen a mask at each cached state.
   * It walks those choices, without comparing or solving policies again.
   * policy key follows the existing trackDist: sorted.join('') + '|' + b. */
  function traceTrackPolicy(need, yard, budget, policy, hist, placement) {
    const safe = new Set(), safeBurials = new Set(), bust = new Set(), visited = new Set(), draws = new Map();
    function draw(n) {
      if (draws.has(n)) return draws.get(n);
      let rows=[[]]; for(let i=0;i<n;i++)rows=rows.flatMap(a=>[1,2,3,4,5,6].map(v=>[...a,v]));
      draws.set(n,rows); return rows;
    }
    function visit(values, left) {
      const sorted=values.slice().sort((a,b)=>a-b),key=sorted.join('')+'|'+left;
      if (visited.has(key)) return; visited.add(key);
      if (!policy.has(key)) throw new Error('Track 策略缺少已计算状态。');
      const mask=policy.get(key);
      if (mask === 0) {
        const counts=[0,0,0,0,0,0];sorted.forEach(v=>counts[v-1]++);
        const out=placement(counts,need,yard),spent=budget-left;
        if (out.bust) bust.add(spent);
        else {
          if (!diceValid(out.buriedDice) || yard + total(out.buriedDice) !== out.yr) throw new Error('Track 的结算缺少实际埋骰信息。');
          const placed = need.map((v,i)=>v-out.need[i]).join(',');
          safe.add(placed+'|'+out.yr+'|'+spent);
          safeBurials.add(placed+'|'+out.yr+'|'+burialKey(out.buriedDice)+'|'+spent);
        }
        return;
      }
      if (left <= 0) throw new Error('Track 策略在没有骨头时要求重掷。');
      const indices=[0,1,2].filter(i=>mask&(1<<i));
      for(const replacement of draw(indices.length)) {
        const next=sorted.slice();indices.forEach((index,i)=>{next[index]=replacement[i];});
        visit(next,left-1);
      }
    }
    for (const row of hist(3)) visit(row.c.flatMap((n,i)=>Array(n).fill(i+1)),budget);
    return {safe,safeBurials,bust};
  }

  return Object.freeze({analyze,matchesBurial,matchesProbability,normalizedProbability,traceTrackPolicy,costPlan,settlementPlan,bustPlan,retrieveContinuation,chainContinuation,chainSpec,scavengeFillCounts});
}));

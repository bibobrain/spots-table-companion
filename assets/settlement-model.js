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

  function stagesFor(p, work) {
    const par = p.params, mode = p.mode;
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

  function analyze(p, work, engine) {
    const counts = countsFor(p, work);
    const invalid = (reason, verified = true) => burialReport(p.baseYard, [], [], reason, verified);
    if (!counts) return invalid('所选空位已变化，请重新选择。');
    if (!Number.isSafeInteger(p.spent) || p.spent < 0 || p.spent > p.before.bones) return invalid('本次花费的骨头数量无效。');
    if (p.type === 'resource') return burialReport(p.before.yard, [[]], []);
    if (p.d && p.d.invalid) return invalid('当前方案没有有效概率，这次只记录结果。');

    const beforeDice = Array.isArray(p.before.yardDice) ? p.before.yardDice :
      (!Object.prototype.hasOwnProperty.call(p.before, 'yardDice') && p.before.yard === 0 ? [] : null);
    let expectedBase = beforeDice && Array.from(beforeDice);
    if (expectedBase) {
      if (!diceValid(expectedBase) || total(expectedBase) !== p.before.yard) return invalid('原庭院骰面与总点数不一致。');
      if (p.mode === 'rollover') expectedBase = [];
      else if (p.mode === 'dig') {
        if (typeof engine.applyDig !== 'function') return invalid('尚未核实 Dig 的逐骰调整。', false);
        try { expectedBase = engine.applyDig(expectedBase, p.params.digSteps || [], p.params.paws).dice; }
        catch (error) { return invalid(error.message); }
      } else if (p.mode === 'dogpile' && p.params.source === 'yard') {
        const index = expectedBase.indexOf(p.params.src);
        if (index < 0) return invalid('庭院里没有所选的旧骰。');
        expectedBase.splice(index, 1);
      } else if (p.mode === 'retrieve' && !p.firstHit) expectedBase.push(p.params.top);
      if (!diceValid(expectedBase, Infinity) || !diceValid(p.baseYardDice, Infinity) ||
          !sameBurial(expectedBase, p.baseYardDice) || total(expectedBase) !== p.baseYard) return invalid('前置行动后的庭院骰面不一致，请重新选择结果。');
    } else if (p.type !== 'bust') return invalid('请先补录当前庭院的实际骰面，再结算掷骰。', false);

    const cacheKey = keyOf(engine.needs(work), p.baseYard) + '|' + (expectedBase ? burialKey(expectedBase) : '?') + '|' + counts.join(',') + '|' + p.spent + '|' + p.face + '|' + p.type;
    let cache = memo.get(p);
    if (!cache) { cache = new Map(); memo.set(p, cache); }
    if (cache.has(cacheKey)) return cache.get(cacheKey);
    const finish = result => { cache.set(cacheKey, result); return result; };
    const budget = p.before.bones;
    const mismatchText = '实际花骨或结算结果不符合当前重掷方案，这次记结果、不计稀有度。';

    if (p.reward) {
      const safe = Math.max(0, Math.min(6, 7-p.baseYard));
      const compatible = p.type === 'bust' ? p.spent === budget : (p.spent === 0 || safe < 6);
      if (p.type === 'bust') return finish({...invalid(compatible?'':mismatchText),probabilityCompatible:compatible});
      const rightBucket = p.type === '5+' ? p.face >= 5 : p.face === Number(p.type);
      const burials = Number.isInteger(p.face) && p.face >= 1 && p.face <= safe && rightBucket ? [[p.face]] : [];
      return finish(burialReport(p.baseYard, burials, compatible ? burials : [], compatible ? '' : mismatchText));
    }

    let need = engine.needs(work), baseYard = p.baseYard;
    if (p.mode === 'retrieve' && p.firstHit) {
      if (need[p.params.top-1] < 1 || (p.type !== 'bust' && counts[p.params.top-1] < 1)) return finish(invalid('请先选中取回骰子对应的空位。'));
      if (p.type !== 'bust') counts[p.params.top-1]--;
      need = need.slice(); need[p.params.top-1]--;
    }

    if (p.type === 'bust') {
      let compatible;
      if (['retrieve', 'dig'].includes(p.mode) && baseYard > 7) compatible = !!expectedBase && p.spent === 0;
      else if (p.mode === 'track' && budget > 0) {
        const support = engine.trackSupport?.(need, baseYard, budget);
        if (!support) return finish(invalid('这次未核实 Track 的重掷路径，保留结果、不计稀有度。', false));
        compatible = support.bust.has(p.spent);
      } else compatible = p.spent === budget;
      return finish({...invalid(compatible?'':mismatchText),probabilityCompatible:compatible});
    }
    if (!expectedBase || !diceValid(expectedBase)) return finish(invalid('请先确认安全庭院中的实际骰面。', false));

    const target = need.map((n,i) => n-counts[i]);
    if (target.some(n => n < 0)) return finish(invalid('所选点面超出了当前缺口。'));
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
      if (budget === 0) return finish(burialReport(baseYard, burials, burials));
      const support = engine.trackSupport?.(need,baseYard,budget);
      if (!support?.safeBurials) return finish(burialReport(baseYard, burials, [], '这次未核实 Track 的重掷路径，保留结果、不计稀有度。', false));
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
          if (p.type === 'unknown') terminal(state);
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
              let first = 0; while (first <= p.spent && !has(used,first)) first++;
              used = through(p.spent) ^ through(first-1);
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
    if (p.type !== 'unknown') for (const state of states.values()) terminal(state);
    const rows = [...burialMasks.values()], burials = rows.map(row => row.dice);
    const compatible = rows.filter(row => has(row.used,p.spent)).map(row => row.dice);
    return finish(burialReport(baseYard, burials, compatible, compatible.length ? '' : mismatchText));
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

  // A BUST is settled against the already frozen plan. This resolver never
  // accepts a manually selected spent value and never solves a new policy.
  // Accounting can be resolved even when the event has no model probability:
  // preserve rc24's frozen full-budget default (zero for an explicit pre-roll
  // BUST), but mark that manual record unranked. Corrupt source/support evidence
  // is rejected before this fallback, rather than being laundered as manual.
  function bustPlan(p, work, engine) {
    const refuse = reason => Object.freeze({ok:false, accountingResolved:false, probabilityMatched:false, reason});
    if (!p || p.type !== 'bust' || !p.before || !p.d || !p.params || !engine || typeof engine.needs !== 'function') return refuse('请重新选择 BUST 结果。');
    const budget = p.before.bones;
    if (!Number.isSafeInteger(budget) || budget < 0) return refuse('当前方案的骨头数量无效。');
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
    if (p.mode === 'rollover') { expectedDice = []; expectedYard = 0; }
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
    } else if (p.mode === 'retrieve') {
      if (!Number.isInteger(par.top) || par.top < 1 || par.top > 6 || p.firstHit !== (engine.needs(p.before)[par.top-1] > 0 ? 1 : 0)) return refuse('取回骰子与冻结牌面不一致。');
      if (!p.firstHit) { expectedYard += par.top; if (expectedDice) expectedDice.push(par.top); }
    }
    if (expectedYard !== p.baseYard || (expectedDice ?
        !diceValid(p.baseYardDice,Infinity) || !sameBurial(expectedDice,p.baseYardDice) : p.baseYardDice !== null)) {
      return refuse('前置行动后的庭院骰面不一致，请重新选择结果。');
    }

    const preRollBust = ['retrieve','dig'].includes(p.mode) && p.baseYard > 7;
    const manual = (reasonCode,unrankedReason) => {
      const spent = preRollBust ? 0 : budget;
      return Object.freeze({ok:true,accountingResolved:true,probabilityMatched:false,budget,spent,remaining:budget-spent,
        probability:null,policy:'fixed-manual-plan',costPolicy:preRollBust?'pre-roll-bust':'frozen-budget',reasonCode,unrankedReason});
    };
    const probability = normalizedProbability(p.probability), distributionProbability = normalizedProbability(p.d.bust);
    if (!p.d.invalid && probability !== null && probability !== distributionProbability) return refuse('冻结概率与原方案分布不一致，请重新选择结果。');

    let costs = null;
    if (p.mode === 'track' && budget > 0) {
      const support = engine.trackSupport?.(engine.needs(work),p.baseYard,budget);
      if (support != null) {
        if (!support.bust || typeof support.bust[Symbol.iterator] !== 'function' || typeof support.bust.has !== 'function') return refuse('Track 重掷证据已损坏，请重新计算。');
        costs = Array.from(support.bust);
        if (costs.length > 1 || costs.some(cost => !Number.isSafeInteger(cost) || cost < 0 || cost > budget) ||
            (!p.d.invalid && ((distributionProbability !== null && costs.length !== 1) || (p.d.bust === 0 && costs.length !== 0)))) {
          return refuse('Track 重掷证据与冻结方案不一致，请重新计算。');
        }
      } else if (!p.d.invalid) return refuse('尚未核实这次 Track 的重掷方案。');
    }
    if (p.d.invalid) return manual('invalid-plan',p.d.note || '当前方案没有有效概率，按冻结的骨头方案记录爆掉。');
    if (p.d.bust === 0) return manual('zero-bust-probability','当前方案下 BUST 概率为 0，按冻结的骨头方案记录结果，不计稀有度。');
    if (probability === null || distributionProbability === null) return manual('probability-unavailable','当前没有有效的事前 BUST 概率，按冻结的骨头方案记录结果。');

    let spent = budget, policy = p.reward ? 'burial-until-safe' : 'whole-batch-until-safe-fill';
    if (preRollBust) { spent = 0; policy = 'pre-roll-bust'; }
    else if (p.mode === 'track') {
      if (budget > 0) spent = costs[0];
      policy = 'track-policy';
    }

    // Replace, rather than trust, p.spent. A hidden input or a stale pending
    // value cannot change the cost or erase the frozen event probability.
    const report = analyze({...p,spent},work,engine);
    if (!report.verified || !report.probabilityCompatible) {
      if (p.mode === 'retrieve' && preRollBust && beforeDice === null) {
        return manual('legacy-yard-faces','旧记录只有庭院总点数，未保存实际骰面；固定骰已使总点数超过 7，按掷骰前 BUST 记 0 花骨，不计稀有度。');
      }
      return refuse(report.reason || '这次 BUST 与当前方案不一致，请重新选择。');
    }
    return Object.freeze({ok:true,accountingResolved:true,probabilityMatched:true,budget,spent,remaining:budget-spent,probability,policy,unrankedReason:''});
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

  return Object.freeze({analyze,matchesBurial,matchesProbability,normalizedProbability,traceTrackPolicy,bustPlan});
}));

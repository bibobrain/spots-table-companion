/* Frozen captions meet observable game facts. No caption may supply a fact. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./captions-data.js'),require('./journal-strategy.js'));
  else root.PipCaptions=factory(root.PipCaptionData,root.PipJournalStrategy);
})(typeof globalThis!=='undefined'?globalThis:this,function(Data,Strategy){
  'use strict';
  const byId=new Map(Data.map(x=>[x.id,x]));
  const int=(x,lo=0,hi=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(x)&&x>=lo&&x<=hi;
  const sum=a=>a.reduce((n,x)=>n+x,0);
  const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  // Match the journal's inclusive risk-band tolerance without rounding stored odds.
  // Exact zero/one and the earned-rarity cutoff remain strict in their own rules.
  const RISK_EPSILON=1e-10;
  const riskAtLeast=(value,threshold)=>typeof value==='number'&&Number.isFinite(value)&&value>=threshold-RISK_EPSILON;
  const riskAtMost=(value,threshold)=>typeof value==='number'&&Number.isFinite(value)&&value<=threshold+RISK_EPSILON;
  const diceSame=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&same([...a].sort(),[...b].sort());
  const rolls=new Set(['normal','fetch','guard','hunt','search','scavenge','track','walk','run','chase','bolt','sprint','dogpile','rollover','dig','retrieve','trot','howl','playdead']);
  const resourceModes=new Set(['beg','chew','gobble','stay']);
  function cardsOf(b){
    if(!b||!Array.isArray(b.cards)||b.cards.length>6||new Set(b.cards.map(c=>c.id)).size!==b.cards.length)return null;
    return b.cards.every(c=>typeof c.id==='string'&&typeof c.scored==='boolean'&&Array.isArray(c.faces)&&c.faces.length>=1&&c.faces.length<=4&&c.faces.every(f=>int(f,1,6))&&Array.isArray(c.filled)&&c.filled.length===c.faces.length&&c.filled.every(f=>typeof f==='boolean')&&(!c.scored||c.filled.every(Boolean)))?b.cards:null;
  }
  function yardDice(b){return b&&Array.isArray(b.yardDice)&&b.yardDice.length<=7&&b.yardDice.every(f=>int(f,1,6))&&sum(b.yardDice)===b.yard?b.yardDice:null;}
  function manualScoreIds(r,cards,afterCards){
    const d=r.details,b=r.beforeBoard,a=r.afterBoard,ref=d?.finalPlacement;
    if(r.kind!=='score'||r.mode!=='score'||d?.scoringPolicy!=='all-dogs-automatic'||!cards||!afterCards||
        !ref||!int(ref.slot)||!Array.isArray(d.autoScoredDogIds)||
        !['yard','yardDice','bones','dice','actionBones'].every(key=>same(b[key],a[key])))return [];
    const group=cards.map(c=>({...c,filled:[...c.filled]})),target=group.find(c=>c.id===ref.dogId);
    if(!target||target.scored||ref.slot>=target.filled.length||target.filled[ref.slot])return [];
    target.filled[ref.slot]=true;
    if(!group.every(c=>c.scored||c.filled.every(Boolean)))return [];
    const ids=group.filter(c=>!c.scored).map(c=>c.id);
    if(!ids.length||!same(ids,d.autoScoredDogIds))return [];
    group.forEach(c=>{c.scored=true;});
    return same(group,afterCards)?ids:[];
  }
  function needOf(cards){const a=[0,0,0,0,0,0];for(const c of cards)if(!c.scored)c.faces.forEach((f,i)=>{if(!c.filled[i])a[f-1]++;});return a;}
  const countFilled=cards=>sum(cards.filter(c=>!c.scored).map(c=>c.filled.filter(Boolean).length));
  const full=cards=>cards.filter(c=>!c.scored&&c.filled.every(Boolean));
  function distributionRisk(d,allowUnknown=false){
    // Read the same boundary residue as recorded plans; keep in-range odds exact.
    const probability=p=>typeof p==='number'&&Number.isFinite(p)&&p>=-RISK_EPSILON&&p<=1+RISK_EPSILON?
      Math.min(1,Math.max(0,p)):null;
    if(!d||(d.invalid!==undefined&&d.invalid!==false)||d.resource!=null||!Array.isArray(d.fills)||!d.fills.length)return null;
    const fills=d.fills.map(probability),bust=probability(d.bust),unknown=probability(d.unknown===undefined?0:d.unknown);
    if(fills.some(p=>p===null)||bust===null||unknown===null||!allowUnknown&&unknown>1e-9||
      Math.abs(sum(fills)+bust+unknown-1)>1e-6)return null;
    return bust;
  }
  function planDice(mode,p,b,need){
    const paws=sum(b.cards.filter(c=>!c.scored).map(c=>Math.max(0,c.faces.length-2)));
    const fixed={normal:b.dice,fetch:8,guard:4,hunt:2+paws,search:7,scavenge:4,track:3,trot:2,howl:1,dig:2,retrieve:2,playdead:1,sprint:b.cards.filter(c=>!c.scored&&c.filled.includes(false)).length,dogpile:p.source==='none'?2:3};
    if(mode in fixed)return fixed[mode];
    if(mode==='walk'&&int(p.walkExtra,0,1))return 2+p.walkExtra;
    if(mode==='run'&&int(p.rounds,0,5))return 3+p.rounds;
    if(mode==='chase'&&int(p.rounds,1,4))return p.rounds*(p.rounds+1)/2;
    if(mode==='bolt'&&int(p.boltRolls,1,12))return p.boltRolls;
    if(mode==='rollover'&&yardDice(b)&&int(p.rolloverExtra,0,1))return b.yardDice.length+p.rolloverExtra;
    return null;
  }
  function extraOf(f){const p=f.p;return f.mode==='walk'?p.walkExtra:f.mode==='run'?p.rounds:f.mode==='chase'?p.rounds-1:f.mode==='rollover'?p.rolloverExtra:null;}
  function facts(r,isPlan=false){
    const b=r?.beforeBoard,a=r?.afterBoard,s=r?.calculationSnapshot||{},p=s.params||{},cards=cardsOf(b),afterCards=cardsOf(a);
    if(!cards||!int(b.yard,0,7)||!int(b.bones)||!int(b.dice,1,12))return null;
    const mode=s.mode||r.mode,need=needOf(cards),paws=sum(cards.filter(c=>!c.scored).map(c=>Math.max(0,c.faces.length-2)));
    if(s.need!==undefined&&!same(s.need,need)||s.yard!==undefined&&s.yard!==b.yard)return null;
    const budget=int(b.actionBones,0,b.bones)&&s.bones===b.actionBones&&(s.boneStock===undefined||s.boneStock===b.bones)?b.actionBones:null;
    const budgetOK=budget!==null&&Strategy.choiceBudget(r)!==null;
    let risk=isPlan?distributionRisk(s.distribution):Strategy.riskOf(r);
    if(!rolls.has(mode))risk=null;
    const decision=rolls.has(mode)&&(isPlan?distributionRisk(s.distribution,true)!==null:Strategy.decisionOf(r));
    const fixedPreview=isPlan&&decision&&mode==='retrieve'&&p.retrieveStage!=='roll'&&s.distribution.preRollScore===true&&
      s.distribution.bust===0&&int(p.top,1,6)&&sum(need)===1&&need[p.top-1]===1&&
      (s.distribution.unknown===1||s.distribution.preRollTerminal===true&&cards.length===6&&
        s.distribution.unknown===0&&s.distribution.fills[1]===1);
    const hasPlan=decision&&!fixedPreview&&budgetOK&&(!['hunt','beg','dig','bolt'].includes(mode)||p.paws===paws);
    const spent=int(r.bonesSpent,0,b.bones)?r.bonesSpent:null;
    const gain=r.kind==='reward'?r.rewardBones:r.kind==='resource'&&a?a.bones-b.bones:0;
    const boneOK=!!a&&int(a.bones)&&int(gain)&&((r.kind==='resource'&&int(r.rewardBones)&&r.rewardBones===gain)||(spent!==null&&a.bones===b.bones-spent+gain));
    let placementOK=false,completed=[],autoScoredDogIds=[],filledFaces=[],byDog={};
    if(afterCards&&['fill','reward','unknown'].includes(r.kind)&&Array.isArray(r.placements)&&Array.isArray(r.removals)&&int(r.actualFilled,0,24)&&r.placements.length===r.actualFilled&&afterCards.length===cards.length){
      const replay=new Map(cards.map(c=>[c.id,{...c,filled:[...c.filled]}]));let good=true;
      for(const [refs,value] of [[r.removals,false],[r.placements,true]]){const seen=new Set();for(const ref of refs){const c=replay.get(ref.dogId),key=ref.dogId+':'+ref.slot;if(!c||c.scored||!int(ref.slot,0,c.faces.length-1)||c.filled[ref.slot]===value||seen.has(key)){good=false;break;}seen.add(key);c.filled[ref.slot]=value;if(value){filledFaces.push(c.faces[ref.slot]);byDog[c.id]=(byDog[c.id]||0)+1;}}}
      if(Object.prototype.hasOwnProperty.call(r,'scoringPolicy')){
        if(r.scoringPolicy==='all-dogs-confirmed'){
          if(Object.prototype.hasOwnProperty.call(r,'autoScoredDogIds'))good=false;
        }else if(r.scoringPolicy==='all-dogs-automatic'){
          const group=[...replay.values()];
          const ids=r.placements.length&&group.some(c=>!c.scored)&&group.every(c=>c.scored||c.filled.every(Boolean))?group.filter(c=>!c.scored).map(c=>c.id):[];
          if(!Array.isArray(r.autoScoredDogIds)||!same(r.autoScoredDogIds,ids))good=false;
          else {autoScoredDogIds=ids;for(const id of ids)replay.get(id).scored=true;}
        }else good=false;
      }else if(Object.prototype.hasOwnProperty.call(r,'autoScoredDogIds')){
        const completedIds=[...replay.values()].filter(c=>!c.scored&&c.filled.every(Boolean)).map(c=>c.id);
        if(!Array.isArray(r.autoScoredDogIds)||!same(r.autoScoredDogIds,completedIds))good=false;
        else for(const id of completedIds)replay.get(id).scored=true;
      }
      placementOK=good&&afterCards.every(c=>{const old=replay.get(c.id);return old&&same(old.faces,c.faces)&&same(old.filled,c.filled)&&old.scored===c.scored;});
      if(!placementOK)autoScoredDogIds=[];
      if(placementOK)completed=afterCards.filter(c=>c.filled.every(Boolean)&&!cards.find(x=>x.id===c.id).scored&&!cards.find(x=>x.id===c.id).filled.every(Boolean));
    }
    const manualScoredDogIds=manualScoreIds(r,cards,afterCards),autoScoreMoment=manualScoredDogIds.length>0;
    if(autoScoreMoment)autoScoredDogIds=manualScoredDogIds;
    const bust=r.kind==='bust'&&afterCards&&a.yard===0&&afterCards.every(c=>{const old=cards.find(x=>x.id===c.id);return old&&same(old.faces,c.faces)&&old.scored===c.scored&&(c.scored?same(old.filled,c.filled):c.filled.every(x=>!x));})&&afterCards.length===cards.length;
    const safe=['fill','reward'].includes(r.kind)&&placementOK&&yardDice(a)!==null;
    let dig=null;
    if(mode==='dig'&&yardDice(b)&&Array.isArray(p.digSteps)&&p.paws===paws&&p.digSteps.length<=paws){
      const dice=[...b.yardDice];let ok=true;
      for(let i=0;i<p.digSteps.length;i++){const step=p.digSteps[i];if(!int(step.index,0,dice.length-1)||![-1,1].includes(step.delta)||dice[step.index]+step.delta>6){ok=false;break;}dice[step.index]+=step.delta;if(!dice[step.index])dice.splice(step.index,1);if(sum(dice)>7&&i!==p.digSteps.length-1){ok=false;break;}}
      if(ok)dig={before:b.yard,after:sum(dice),dice,steps:p.digSteps.length};
    }
    const retrieveFixed=mode==='retrieve'&&p.retrieveStage!=='roll';
    const retrievePre=retrieveFixed&&int(p.top,1,6)&&need[p.top-1]===0&&b.yard+p.top>7;
    const preBust=!!(retrievePre||(dig&&dig.after>7));
    const ordinaryBust=!!bust&&!preBust&&decision;
    let dogSource=null;
    if(mode==='dogpile'&&p.source==='dog'&&int(p.src,1,6)){
      const candidates=cards.flatMap(c=>c.scored?[]:c.faces.flatMap((v,i)=>v===p.src&&c.filled[i]?[{dogId:c.id,slot:i}]:[]));
      const removal=r.removals?.length===1?r.removals[0]:null;
      const conflictingSource=r.sourceRef&&removal&&(r.sourceRef.dogId!==removal.dogId||r.sourceRef.slot!==removal.slot);
      const sourceKnown=isPlan||bust||!!removal&&!conflictingSource;
      const explicit=isPlan||bust?r.sourceRef||removal:removal;
      const refs=explicit?candidates.filter(x=>x.dogId===explicit.dogId&&x.slot===explicit.slot):candidates;
      if(sourceKnown&&refs.length&&(explicit||refs.every(ref=>cards.find(c=>c.id===ref.dogId).filled.every(Boolean))))dogSource={refs,exact:explicit||refs.length===1?refs[0]:null,fromFull:refs.every(ref=>cards.find(c=>c.id===ref.dogId).filled.every(Boolean))};
    }
    const resource=r.kind==='resource'&&resourceModes.has(mode)&&boneOK&&same(cards,afterCards)&&b.yard===a.yard&&s.distribution?.resource===a.bones&&(
      mode==='beg'?p.paws===paws&&gain===paws+1:mode==='chew'?a.bones===2*b.bones+1:mode==='stay'?int(p.facedown,0,5)&&gain===p.facedown:gain===7-(need.findLastIndex(x=>x>0)+1));
    const plannedN=planDice(mode,p,b,need),chain=s.chain;
    const fixedSafe=Strategy.retrieveFixedScore(r);
    const n=fixedPreview||fixedSafe?0:chain&&Strategy.chainShape(r)?(int(chain.end)?sum(chain.stages.slice(chain.start,chain.end)):null):plannedN;
    const fullBefore=full(cards),exposed=countFilled(cards),scored=cards.filter(c=>c.scored).length;
    const prelude=r.actionPrelude,preBefore=prelude?.beforeBoard,preAfter=prelude?.afterBoard;
    const validPrelude=prelude&&prelude.mode===mode&&cardsOf(preBefore)&&cardsOf(preAfter)&&same(preAfter.cards,b.cards)&&preAfter.yard===b.yard&&preAfter.bones===b.bones;
    const move=validPrelude&&prelude.kind==='move'?prelude:null;
    const draw=validPrelude&&prelude.kind==='draw'?prelude:null;
    const skip=validPrelude&&prelude.kind==='skip'?prelude:null;
    const f={r,b,a,s,p,cards,afterCards,mode,need,paws,budget:budgetOK?budget:null,reserve:budgetOK?b.bones-budget:null,stock:b.bones,risk,plan:hasPlan&&!preBust,retrieveFixed:retrieveFixed&&(hasPlan&&!preBust||fixedPreview||fixedSafe),spent:boneOK?spent:null,gain:boneOK?gain:null,boneOK,placementOK,safe,bust:!!bust,ordinaryBust,preBust,resource,n,plannedN,full:fullBefore.length,fullCards:fullBefore,exposed,scored,open:sum(need),completed,autoScoredDogIds,autoScoreMoment,filledFaces,byDog,placed:placementOK?r.actualFilled:null,dig,dogSource,move,draw,skip,isPlan};
    f.extra=extraOf(f);f.boltStop=mode==='bolt'&&p.paws===paws&&int(p.boltSet,3,12)&&int(p.boltRolls,1,p.boltSet)&&p.boltSet>p.boltRolls&&p.boltSet-p.boltRolls<=paws;
    return f;
  }
  const mechanics=b=>b?{cards:b.cards?.map(c=>({id:c.id,faces:c.faces,filled:c.filled,scored:c.scored})),yard:b.yard,yardDice:b.yardDice,bones:b.bones}:null;
  const logicalCache=new WeakMap(),logicalFactCache=new WeakMap();
  function logicalHistory(history,moments){
    const signature=JSON.stringify(history)+'|'+JSON.stringify(moments),cached=logicalCache.get(history);
    if(cached?.signature===signature)return cached.logical;
    const logical=Strategy.logicalActions(history,moments);logicalCache.set(history,{signature,logical});return logical;
  }
  function logicalFacts(action){
    if(!action?.valid)return null;
    if(logicalFactCache.has(action))return logicalFactCache.get(action);
    const first=facts(action.record),last=facts(action.lastRecord),all=action.records.map(r=>facts(r));
    if(!first||!last||all.some(f=>!f))return null;
    const spent=all.every(f=>f.spent!==null)?sum(all.map(f=>f.spent)):null,gain=all.every(f=>f.gain!==null)?sum(all.map(f=>f.gain)):null;
    // Retrieve's fixed score is not a throw. Only after its real continuation
    // does this logical action acquire a roll budget and a complete roll risk.
    const decision=first.retrieveFixed&&!first.plan&&action.records.length>1?last:first;
    const safe=last.safe||!!action.completedBy;
    const result={...last,r:action.record,b:decision.b,s:decision.s,p:decision.p,mode:decision.mode,budget:decision.budget,stock:first.stock,
      reserve:decision.reserve,risk:decision.risk,plan:decision.plan,n:decision.plannedN,spent,gain,
      safe,placed:safe&&all.every(f=>f.placed!==null)?sum(all.map(f=>f.placed)):last.placed,
      boneOK:all.every(f=>f.boneOK)&&spent!==null&&gain!==null&&last.a.bones===first.b.bones-spent+gain,logical:action};
    logicalFactCache.set(action,result);return result;
  }
  const conserved=f=>f.plan&&f.stock>0&&f.budget===0&&f.boneOK&&f.a.bones>=f.stock;
  function lossesSinceScore(chain){
    const scored=chain.at(-1)?.cards.filter(card=>card.scored).map(card=>card.id);
    let count=0;
    // An earlier score ends the old run; it must not veto a later run on the
    // replacement dogs. The verified action chain already owns continuity.
    for(let index=chain.length-1;index>=0;index--){
      const row=chain[index];
      if(!same(row.cards.filter(card=>card.scored).map(card=>card.id),scored))break;
      if(row.bust&&row.exposed>0)count++;
    }
    return count;
  }
  const sourceFull=f=>f.plan&&f.dogSource?.fromFull;
  const directMove=f=>f.move&&f.move.details?.from&&f.move.details?.to;
  const changedFace=f=>directMove(f)&&f.move.details.from.face!==f.move.details.to.face;
  const allRules={};
  function rule(ids,lane,group,priority,predicate){for(const id of ids.split(' '))allRules[id]={id,lane,group,priority,predicate};}
  rule('approved-dice-or-die','choice','reopen',110,f=>sourceFull(f));
  rule('R4-003 R4-004','choice','reopen',110,f=>sourceFull(f));
  allRules['R4-004'].predicate=f=>sourceFull(f)&&f.risk>0;
  rule('R4-006','choice','reopen',108,f=>sourceFull(f)&&f.stock>0);
  rule('approved-live-from-death R3-020','choice','bury',90,f=>f.plan&&f.mode==='playdead'&&f.p.playdead==='bury');
  rule('R3-014','choice','bury',108,f=>f.plan&&f.mode==='playdead'&&f.p.playdead==='bury'&&f.stock===0&&f.risk>0&&f.risk<1);
  rule('R3-099','choice','bury',111,f=>f.plan&&f.mode==='playdead'&&f.p.playdead==='bury'&&f.need.every(x=>x>0));
  rule('R4-055','choice','bury',98,f=>f.plan&&f.mode==='playdead'&&f.p.playdead==='bury'&&f.open>0);
  rule('anchor-cliff-dogwalk','choice','risk',105,f=>f.plan&&f.exposed>=4&&riskAtLeast(f.risk,.5));
  rule('EN-009','choice','guaranteed-progress',97,f=>f.plan&&f.risk===0&&f.s.distribution.fills[0]===0);
  rule('EN-011','choice','borrowed-die',112,f=>f.plan&&f.mode==='dogpile'&&f.dogSource?.exact&&!f.dogSource.fromFull&&f.risk>0);
  rule('EN-014','choice','risk',92,f=>f.plan&&riskAtLeast(f.risk,.75));
  rule('R4-076','choice','risk',105,f=>f.plan&&riskAtLeast(f.risk,.75)&&f.exposed>=4);
  rule('EN-013','choice','hunt',80,f=>f.plan&&f.mode==='hunt'&&f.paws>=1);
  rule('R3-003','choice','hunt',102,f=>f.plan&&f.mode==='hunt'&&f.paws>=1&&f.stock===0);
  rule('EN-005','outcome','loss',70,f=>f.ordinaryBust&&(f.spent>=3||f.exposed>=5));
  rule('ZH-014','outcome','nothing-kept',117,f=>f.safe&&f.plan&&f.mode==='guard'&&f.placed===0&&Array.isArray(f.r.buriedDice)&&f.r.buriedDice.length===0&&f.r.removals.length===0&&diceSame(yardDice(f.b),yardDice(f.a))&&same(f.cards,f.afterCards));
  rule('R3-011','outcome','prebust',116,f=>f.bust&&f.preBust&&f.mode==='retrieve'&&f.p.top===6);
  rule('R3-018 R4-020','outcome','prebust',104,f=>f.bust&&f.preBust&&(f.mode==='retrieve'||f.mode==='dig'));
  allRules['R4-020'].predicate=f=>f.bust&&f.preBust&&f.mode==='retrieve';
  rule('R4-058','outcome','prebust',120,f=>f.bust&&f.preBust&&f.mode==='retrieve'&&f.p.top===1&&f.b.yard===7);
  function actualProbabilityMatches(f){
    const r=f.r,d=f.s.distribution,valid=p=>typeof p==='number'&&Number.isFinite(p)&&p>=0&&p<=1;
    // A validated six-dog terminal may finish before consuming its full budget.
    const matchedTerminal=f.s.costPlan?.costPolicy==='sequence-terminal'&&f.s.costPlan.probabilityMatched===true;
    if(f.isPlan||!['fill','reward','bust'].includes(r.kind)||!valid(r.probability)||r.probability===0||!f.boneOK||f.budget===null||(f.spent!==f.budget&&!matchedTerminal)||f.s.costPlan?.probabilityMatched===false||f.s.costPlan?.costPolicy==='pre-roll-bust')return false;
    const unknown=d?.unknown===undefined?0:d.unknown;
    if(!d||(d.invalid!==undefined&&d.invalid!==false)||d.resource!=null||!Array.isArray(d.fills)||!d.fills.length||!d.fills.every(valid)||!valid(d.bust)||!valid(unknown)||Math.abs(sum(d.fills)+d.bust+unknown-1)>1e-6)return false;
    // Another unresolved branch does not erase the known bucket that actually happened.
    if(r.kind!=='bust'){
      const actual=r.kind==='reward'?r.rewardBones:r.actualFilled;
      if(!int(actual)||(r.bucket==='5+'?actual<5:!int(r.bucket,0,4)||actual!==r.bucket))return false;
    }
    const expected=r.kind==='bust'?d.bust:r.bucket==='5+'?sum(d.fills.slice(5)):d.fills[r.bucket];
    return expected>0&&Math.abs(expected-r.probability)<=1e-7*Math.max(expected,r.probability);
  }
  rule('ZH-024','outcome','rare',125,f=>(f.safe||f.bust&&!f.preBust)&&f.r.probability<.001&&actualProbabilityMatches(f));
  rule('ZH-009','outcome','survival',99,f=>f.safe&&riskAtLeast(f.risk,.75)&&f.placed>=1);
  rule('ZH-010','choice','reuse',75,f=>f.plan&&(f.mode==='rollover'&&yardDice(f.b)?.length>0||f.mode==='dogpile'&&f.p.source==='yard'&&yardDice(f.b)?.includes(f.p.src)));
  rule('ZH-007 R3-030','outcome','stay',85,f=>f.resource&&f.mode==='stay'&&f.gain>=1);
  rule('R3-006 R4-080','choice','scavenge',112,f=>f.plan&&f.mode==='scavenge'&&f.b.yard===7&&yardDice(f.b)&&f.risk===0);
  rule('R3-063','choice','scavenge',85,f=>f.plan&&f.mode==='scavenge'&&f.b.yard>=5&&yardDice(f.b));
  rule('R3-007 R3-093 R4-064','prelude','move',105,f=>changedFace(f));
  rule('R3-019','prelude','move',95,f=>directMove(f));
  rule('R3-008 R3-057','outcome','reopen-loss',119,f=>f.ordinaryBust&&f.dogSource?.fromFull);
  rule('R3-091','outcome','reopen-loss',119,f=>f.ordinaryBust&&f.dogSource?.exact&&f.cards.find(card=>card.id===f.dogSource.exact.dogId)?.filled.filter(Boolean).length>=2);
  rule('R3-013','outcome','secured',106,f=>f.bust&&f.exposed>=4&&f.scored>=1);
  rule('R3-016','outcome','rollover-stall',101,f=>f.safe&&f.mode==='rollover'&&f.p.rolloverExtra===0&&yardDice(f.b)?.length>0&&f.spent>0&&f.placed===0&&f.r.buriedDice?.length===f.b.yardDice.length);
  rule('R4-005','outcome','rollover-stall',112,f=>allRules['R3-016'].predicate(f)&&diceSame(f.b.yardDice,f.a.yardDice)&&same(f.cards,f.afterCards));
  rule('R3-017','choice','near-full-progress',104,f=>f.plan&&riskAtLeast(f.risk,.25)&&(f.full>=1||f.cards.some(card=>!card.scored&&card.faces.length>=3&&card.filled.filter(Boolean).length===card.faces.length-1)));
  rule('R4-056','choice','full-progress',95,f=>f.plan&&f.mode==='normal'&&f.full>=1&&f.open>0);
  rule('R3-021','outcome','empty-survival',105,f=>f.safe&&riskAtLeast(f.risk,.5)&&f.exposed>=4&&f.placed===0);
  rule('R3-022','outcome','small-result',95,f=>f.safe&&!['fetch','hunt','guard','search','scavenge'].includes(f.mode)&&f.n>=7&&f.placed===1);
  rule('R3-024','outcome','last-dog',120,f=>f.safe&&f.placed===1&&f.completed.length===1&&f.afterCards.filter(c=>c.scored||c.filled.every(Boolean)).length===6);
  rule('R3-025','choice','protected',80,f=>f.plan&&f.plannedN>=5&&f.risk===0);
  rule('R3-026 R4-048','outcome','burial-reward',98,f=>f.safe&&f.mode==='playdead'&&f.p.playdead==='bury'&&f.r.kind==='reward'&&f.gain>0&&f.placed===0&&f.gain===f.r.buriedFace);
  rule('R3-028','outcome','paid-loss',80,f=>f.ordinaryBust&&f.spent>0&&f.exposed>0);
  rule('R3-031 R3-079','choice','bolt-stop',93,f=>f.plan&&f.boltStop);
  rule('R3-037','choice','bolt-stop',102,f=>f.plan&&f.boltStop&&f.p.boltSet>f.paws);
  rule('R3-033 R3-060 R4-074','choice','chase-growing',95,f=>f.plan&&f.mode==='chase'&&int(f.p.rounds,3,4));
  rule('R3-038','choice','chase-growing',110,f=>f.plan&&f.mode==='chase'&&f.p.rounds>=3&&f.exposed>=4&&riskAtLeast(f.risk,.5));
  rule('R3-035','outcome','spread',108,f=>f.safe&&Object.keys(f.byDog).length>=3&&Object.values(f.byDog).every(x=>x===1));
  rule('R3-041','outcome','stay',100,f=>f.resource&&f.mode==='stay'&&f.p.facedown===0&&f.gain===0);
  rule('R3-042','choice','reserve',111,f=>f.plan&&f.exposed>=4&&riskAtLeast(f.risk,.5)&&f.stock>0&&f.budget===0);
  rule('R3-043','choice','blank',85,f=>f.plan&&f.exposed===0&&f.open>=8);
  rule('R3-044','outcome','one-completes',110,f=>f.safe&&f.completed.some(c=>{const old=f.cards.find(x=>x.id===c.id);return old.filled.filter(x=>!x).length===1&&old.faces.some((face,i)=>face===1&&!old.filled[i]);}));
  rule('R3-045','choice','all-bones',112,f=>f.plan&&f.scored>=5&&f.stock>=2&&f.budget===f.stock);
  rule('R3-046','outcome','promising-stall',109,f=>f.safe&&f.placed===0&&f.spent>=2&&sum(f.s.distribution.fills.slice(1))>=.9);
  rule('R3-047','choice','track',85,f=>f.plan&&f.mode==='track'&&f.budget>0);
  rule('R3-048','choice','reserve',98,f=>f.plan&&f.stock>=7&&f.budget===0);
  rule('R3-050','outcome','gobble',110,f=>f.resource&&f.mode==='gobble'&&f.open===0&&f.gain===7);
  rule('R3-051-a','outcome','guard-six',105,f=>f.ordinaryBust&&f.mode==='guard'&&f.p.threshold===6);
  rule('R3-051-b','outcome','guard-six',105,f=>f.safe&&f.risk!==null&&f.mode==='guard'&&f.p.threshold===6);
  rule('R3-052','outcome','paid-progress',103,f=>f.safe&&f.spent>=3&&f.placed>=4);
  rule('R3-053','choice','search',98,f=>f.plan&&f.mode==='search'&&f.stock>=3);
  rule('R3-054','choice','last-bone',110,f=>f.plan&&f.stock===1&&f.budget===1&&riskAtLeast(f.risk,.5));
  rule('R3-059','outcome','full-loss',102,f=>f.bust&&f.exposed>=4);
  rule('R3-061','outcome','unlikely-loss',110,f=>f.ordinaryBust&&f.risk>0&&riskAtMost(f.risk,.05));
  rule('R3-062 R3-094','choice','run-stop',91,f=>f.plan&&f.mode==='run'&&f.p.rounds===0);
  rule('R3-064','outcome','track-partial',112,f=>f.mode==='track'&&f.spent>=1&&f.r.observations?.trackPartial?.confirmed===true&&int(f.r.observations.trackPartial.kept,1,2)&&f.r.observations.trackPartial.rerolled===3-f.r.observations.trackPartial.kept&&f.r.observations.trackPartial.paidBones===1);
  rule('R3-066','choice','track',105,f=>f.plan&&f.mode==='track'&&f.stock===0&&f.budget===0);
  rule('R3-068','choice','rollover-stop',95,f=>f.plan&&f.mode==='rollover'&&yardDice(f.b)?.length>0&&f.p.rolloverExtra===0);
  rule('R3-069','outcome','walk-stop',95,f=>f.safe&&f.mode==='walk'&&f.p.walkExtra===0&&f.placed===1);
  rule('R3-070','choice','trot-empty',100,f=>f.plan&&f.mode==='trot'&&f.exposed===0);
  rule('R3-071','choice','guard',110,f=>f.plan&&f.mode==='guard'&&f.p.threshold===1&&f.need[0]>0);
  rule('R3-072','choice','all-bones',102,f=>f.plan&&f.stock>=5&&f.budget===f.stock);
  rule('R3-073','choice','retrieve-fit',90,f=>f.retrieveFixed&&int(f.p.top,1,6)&&f.need[f.p.top-1]>0);
  rule('R3-074','outcome','survival',114,f=>f.safe&&riskAtLeast(f.risk,.9));
  rule('R3-075 R4-088','choice','howl-full',100,f=>f.plan&&f.mode==='howl'&&f.cards.length===6&&f.skip&&f.skip.beforeBoard.cards.length===6);
  rule('R3-076','outcome','all-sixes',118,f=>f.safe&&f.mode==='normal'&&f.budget===0&&f.n>=2&&Array.isArray(f.r.buriedDice)&&f.filledFaces.length+f.r.buriedDice.length===f.n&&[...f.filledFaces,...f.r.buriedDice].every(x=>x===6));
  rule('R3-077','outcome','howl-draw',115,f=>f.ordinaryBust&&f.mode==='howl'&&f.draw&&f.draw.beforeBoard.cards.length<6&&f.afterCards.some(c=>c.id===f.draw.details?.dogId));
  rule('R3-078','outcome','last-straw',118,f=>f.ordinaryBust&&f.mode==='normal'&&f.b.dice===1&&f.budget===0&&f.b.yard===7&&f.need[0]===0&&f.r.observations?.singleBustFace===1);
  rule('R3-080','choice','sprint',98,f=>f.plan&&f.mode==='sprint'&&f.n===1&&f.cards.filter(c=>c.scored||c.filled.every(Boolean)).length>=2);
  rule('R3-083','outcome','run-stall',102,f=>f.safe&&f.mode==='run'&&f.p.rounds>=2&&f.placed===0);
  rule('R3-084','choice','search',88,f=>f.plan&&f.mode==='search');
  rule('R3-085','choice','missing-bone',110,f=>f.plan&&f.stock===0&&f.exposed>=4&&riskAtLeast(f.risk,.5));
  rule('R3-086','outcome','chase-loss',101,f=>f.ordinaryBust&&f.mode==='chase'&&f.p.rounds>=2);
  rule('R3-087','choice','one-extra',90,f=>f.plan&&['walk','rollover'].includes(f.mode)&&f.extra===1);
  rule('R3-090','choice','fetch',105,f=>f.plan&&f.mode==='fetch'&&int(f.p.fetch,4,6)&&int(f.need[f.p.fetch-1],1,2));
  rule('R3-092','choice','chase-double',96,f=>f.plan&&f.mode==='chase'&&f.p.rounds===2);
  rule('R3-095','outcome','rollover-loss',107,f=>f.ordinaryBust&&f.mode==='rollover'&&yardDice(f.b)?.length>0&&f.p.rolloverExtra===0);
  rule('R3-097 R4-035','choice','guard',97,f=>f.plan&&f.mode==='guard'&&int(f.p.threshold,1,2));
  rule('R4-002 R4-053','choice','dig',98,f=>f.plan&&f.dig&&f.dig.steps>0&&f.dig.after<f.dig.before);
  rule('R4-032','outcome','sweep',92,f=>f.ordinaryBust&&f.b.yard>0&&f.exposed>0);
  rule('R4-034','outcome','burial-loss',108,f=>f.ordinaryBust&&f.mode==='playdead'&&f.p.playdead==='bury'&&f.boneOK&&f.gain===0);
  rule('R4-041','outcome','sprint',110,f=>f.safe&&f.mode==='sprint'&&f.n===1&&f.placed===1&&f.completed.length===1);
  rule('R4-044','choice','reserve-part',97,f=>f.plan&&f.budget>0&&f.reserve>=2);
  rule('R4-046','choice','stock',70,f=>(f.plan||f.resource)&&f.stock>=7);
  rule('R4-049','outcome','hunt-stall',107,f=>f.safe&&f.mode==='hunt'&&f.paws>=2&&f.placed===0&&f.r.buriedDice?.length===2);
  rule('R4-057','choice','all-bones',90,f=>f.plan&&f.stock>0&&f.budget===f.stock);
  rule('R4-059','choice','all-bones',119,f=>f.plan&&f.stock===f.budget&&f.stock>=3&&f.exposed>=5&&riskAtLeast(f.risk,.5));
  rule('R4-063','outcome','same-die',121,f=>f.safe&&f.dogSource?.fromFull&&f.dogSource.exact&&f.r.observations?.returnedDie?.samePhysicalDie===true&&same(f.r.observations.returnedDie.sourceRef,f.dogSource.exact)&&same(f.r.observations.returnedDie.placementRef,f.dogSource.exact)&&f.r.placements.some(x=>same(x,f.dogSource.exact)));
  rule('R4-065','outcome','rollover-reuse',105,f=>f.safe&&f.mode==='rollover'&&f.p.rolloverExtra===0&&yardDice(f.b)?.length>0&&f.placed>=1);
  rule('R4-067','outcome','paid-loss',100,f=>f.ordinaryBust&&f.spent>=3);
  rule('R4-069','prelude','howl-draw',100,f=>f.mode==='howl'&&f.draw&&f.draw.beforeBoard.cards.length<6&&f.draw.afterBoard.cards.length===f.draw.beforeBoard.cards.length+1);
  rule('R4-075','outcome','beg',110,f=>f.resource&&f.mode==='beg'&&f.stock===0&&f.paws>0);
  rule('R4-079','outcome','beg',95,f=>f.resource&&f.mode==='beg'&&f.paws>=2);
  rule('R4-089','outcome','empty-loss',103,f=>f.ordinaryBust&&f.exposed===0&&f.stock===0);
  rule('R4-092','outcome','all-lost',109,f=>f.ordinaryBust&&f.spent===f.stock&&f.stock>0&&f.a.bones===0&&f.exposed>=4);
  rule('R4-094','choice','fetch',111,f=>f.plan&&f.mode==='fetch'&&int(f.p.fetch,1,6)&&f.need[f.p.fetch-1]===0&&f.b.yard+f.p.fetch>7);
  rule('approved-next-time','sequence','keep-stock',101,(f,c)=>c.chain.length>=3&&c.chain.slice(-3).every(conserved));
  rule('R3-081 R4-078','sequence','keep-stock',95,(f,c)=>c.chain.length>=3&&c.chain.slice(-3).every(conserved));
  rule('R3-012','sequence','costly-deferral',118,(f,c)=>f.ordinaryBust&&f.exposed>=4&&c.chain.length>=3&&c.chain.slice(-3).every(conserved));
  rule('ZH-011','sequence','same-cost',107,(f,c)=>c.prev&&c.prev.spent===f.spent&&f.spent>=3&&c.prev.placed===0&&f.safe&&f.placed>=3);
  rule('R3-027','sequence','less-room',109,(f,c)=>c.prev?.safe&&c.prev.placed>=3&&f.plan&&c.prev.plan&&f.risk!==null&&c.prev.risk!==null&&c.prev.mode===f.mode&&c.prev.n===f.n&&c.prev.budget===f.budget&&c.prev.b.yard===f.b.yard&&same(c.prev.p,f.p)&&f.open<c.prev.open&&riskAtLeast(f.risk-c.prev.risk,.2));
  rule('R3-039','sequence','replenish-use',103,(f,c)=>c.chain.length>=3&&c.chain.at(-3).a.bones===0&&c.chain.at(-2).resource&&c.chain.at(-2).gain>0&&f.spent>0);
  rule('R3-040','sequence','keep-one',99,(f,c)=>c.chain.length>=3&&c.chain.slice(-3).every(x=>x.plan&&x.budget>0&&x.reserve>=1));
  rule('R3-049 R4-086','sequence','after-bust',104,(f,c)=>c.prev?.ordinaryBust&&c.prev.mode==='normal'&&f.mode==='normal'&&f.plan&&f.risk!==null&&c.prev.risk!==null&&c.prev.n>f.n&&f.risk<c.prev.risk-RISK_EPSILON);
  rule('R3-065','sequence','use-reserve',103,(f,c)=>f.plan&&f.budget>0&&riskAtLeast(f.risk,.5)&&c.chain.length>=3&&c.chain.slice(-3,-1).every(conserved));
  rule('R4-068','sequence','late-bones',112,(f,c)=>c.prev?.ordinaryBust&&c.prev.stock===0&&f.resource&&f.gain>0);
  rule('R4-091','sequence','use-reserve',109,(f,c)=>f.plan&&f.spent>0&&c.chain.length>=4&&c.chain.slice(-4,-1).every(conserved));
  rule('R3-088','sequence','rebuild',111,(f,c)=>f.bust&&c.chain.some((x,i)=>i<c.chain.length-1&&x.bust&&x.cards.some(card=>!card.scored&&card.filled.filter(Boolean).length>=3&&f.cards.some(now=>now.id===card.id&&!now.scored&&now.filled.filter(Boolean).length>=3))));
  rule('R3-089','sequence','rebuild',105,(f,c)=>f.bust&&f.exposed>0&&lossesSinceScore(c.chain)>=2);
  rule('R3-096','sequence','reopen-again',113,(f,c)=>!!f.dogSource?.exact&&f.dogSource.fromFull&&c.chain.slice(0,-1).some(x=>x.dogSource?.fromFull&&x.dogSource.exact?.dogId===f.dogSource.exact.dogId));
  rule('R3-036','sequence','first',110,(f,c)=>f.safe&&f.r.recordingFromStart===true&&c.all.filter(x=>rolls.has(x.calculationSnapshot?.mode)).find(x=>x.id===f.r.id)===c.all.find(x=>rolls.has(x.calculationSnapshot?.mode)));
  rule('R3-058','sequence','first',110,(f,c)=>f.ordinaryBust&&f.r.recordingFromStart===true&&c.all.find(x=>rolls.has(x.calculationSnapshot?.mode))?.id===f.r.id);
  rule('R3-029','moment','score',100,f=>f.r.kind==='score'&&(f.autoScoreMoment||f.r.details?.scoringPolicy!=='all-dogs-automatic'&&f.afterCards&&f.cards.some(c=>!c.scored&&c.filled.every(Boolean)&&f.afterCards.some(a=>a.id===c.id&&a.scored))));
  // The same authored line can also describe work finished and safely put away.
  // Keep its original Roll Over choice predicate, and add a distinct achieved event.
  const groupScoreRule={id:'R3-068',lane:'outcome',group:'pack-score',priority:118,
    condition:'一次行动补齐桌上所有未计分狗狗，并同时记分至少 2 只。',
    predicate:f=>(f.placementOK||f.autoScoreMoment)&&f.autoScoredDogIds.length>=2&&f.afterCards.every(c=>c.scored)};
  // Achievement copy describes the predicate, never the values of its latest matching action.
  // Keep these conditions beside the rules; authored captions and their original gloss stay frozen.
  const achievementConditions={};
  function condition(ids,text){for(const id of ids.split(' ')){achievementConditions[id]=text;if(allRules[id])allRules[id].condition=text;}}
  condition('approved-next-time R3-081 R4-078','连续至少 3 次投掷都有骨头可用，却每次一根也不用，库存都不减少。');
  condition('EN-011','Dogpile 从尚未填满的狗牌取回一颗已放骰子，再投入仍有爆掉可能的投掷。');
  condition('R3-012','连续至少 3 次有骨头却一根不用；最后一次带着至少 4 颗未计分骰爆掉。');
  condition('ZH-011','相邻两次行动各花同样多的骨头（至少 3 根），前一次没填格，后一次安全填上至少 3 格。');
  condition('R3-027','上一手安全填上至少 3 格；紧接着使用相同的行动、参数、骰数、用骨量与庭院点数，空位减少，爆掉概率增加至少 20 个百分点。');
  condition('R3-039','连续三手中，第一手结束时骨头为 0，第二手通过资源行动补入骨头，第三手花出骨头。');
  condition('R3-040','连续至少 3 次投掷都选择用骨头，并且每次至少预留 1 根。');
  condition('R3-049 R4-086','普通投掷爆掉后，紧接着的普通投掷减少骰数，且爆掉概率更低。');
  condition('R3-065','连续 2 次有骨头却一根不用，下一次选择用骨，且爆掉概率至少 50%。');
  condition('R4-068','骨头池为 0 时投掷爆掉，紧接着通过资源行动获得骨头。');
  condition('R4-091','连续至少 3 次有骨头却一根不用，紧接着一次投掷实际花出骨头。');
  condition('R3-088','同一张未计分狗牌两次填到至少 3 格后遭遇爆掉，两次之间重新填起。');
  condition('R3-089','在没有新增计分的连续记录中，至少两次带着未计分进度爆掉。');
  condition('R3-096','同一张未计分狗牌先后两次填满，又各被 Dogpile 取走一颗骰子。');
  condition('ZH-024','遇到一次概率低于 0.1% 的结算结果。');
  condition('ZH-014','Guard 安全结算，既没有填格，也没有留下新的庭院骰。');
  condition('ZH-009','爆掉概率至少 75% 的一次投掷，安全填上至少 1 颗骰子。');
  condition('R3-074','爆掉概率至少 90% 的一次投掷，最终安全结算。');
  condition('R3-008 R3-057','用 Dogpile 从已填满、未计分的狗牌取回骰子，随后投掷爆掉。');
  condition('R3-091','Dogpile 从已有至少 2 颗未计分骰的狗牌取回一颗，再投掷时爆掉。');
  condition('R3-016','Roll Over 花骨头重掷庭院旧骰，不追加骰子；安全结算却没有填格，整批骰子又回到庭院。');
  condition('R4-005','Roll Over 花骨头重掷庭院旧骰且不追加；安全零填格，庭院骰面与狗牌都回到原样。');
  condition('R3-024','本手只填 1 颗骰子，正好补满最后一只狗，让六只狗全部完成。');
  condition('R3-035','一次安全结算，在至少 3 张狗牌上各填 1 颗骰子。');
  condition('R3-046','至少填 1 格的概率达到 90%，实际花至少 2 根骨头，最终安全却没有填格。');
  condition('R3-050','没有任何待填空位时使用 Gobble，一次获得 7 根骨头。');
  condition('R3-064','Track 的 3 颗骰子中，保留 1 或 2 颗，花 1 根骨头只重掷其余，并确认这次操作。');
  condition('R3-076','普通投掷至少 2 颗骰子，不使用骨头，安全结算且这一批全部为 6 点。');
  condition('R3-078','庭院已有 7 点、没有 1 点空位时，不用骨头掷 1 颗骰子；实际掷出并确认 1 点，导致爆掉。');
  condition('R4-063','Dogpile 从未计分满牌取回的同一颗实体骰子，安全回到原来那一格，并由玩家确认。');
  condition('approved-dice-or-die R4-003','用 Dogpile 从已填满、未计分的狗牌取回一颗骰子，再一起投掷。');
  condition('R4-004','用 Dogpile 从未计分满牌取回 1 颗骰子，与 2 颗新骰一起投掷，且爆掉概率大于 0。');
  condition('R4-006','骨头池至少有 1 根骨头时，用 Dogpile 从未计分满牌取回骰子再投掷。');
  condition('anchor-cliff-dogwalk','带着至少 4 颗未计分骰，选择爆掉概率至少 50% 的投掷方案。');
  condition('R4-076','带着至少 4 颗未计分骰，选择爆掉概率至少 75% 的投掷方案。');
  condition('R3-006 R4-080','庭院恰好 7 点时使用 Scavenge，且方案的爆掉概率为 0。');
  condition('R3-038','带着至少 4 颗未计分骰，选择至少 3 轮 Chase，且爆掉概率至少 50%。');
  condition('R3-042','有骨头却一根不用，带着至少 4 颗未计分骰，选择爆掉概率至少 50% 的投掷方案。');
  condition('R3-045','至少 5 只狗已经计分，把库存中至少 2 根骨头全部投入本次投掷。');
  condition('R3-054','只剩 1 根骨头并用上它，选择爆掉概率至少 50% 的投掷方案。');
  condition('R4-059','带着至少 5 颗未计分骰，把库存中至少 3 根骨头全部投入爆掉概率至少 50% 的投掷方案。');
  condition('R4-094','Fetch 点名一个没有空位可放、且只要进入庭院就会使总点数超过 7 的点数。');
  condition('EN-022','从开局完整记录，整局未花过骨头；六只狗全部计分并结束本局。');
  condition('R3-098','六只狗全部计分并结束本局，骨头池还有剩余。');
  condition('R3-023','从开局完整记录，全局没有花过骨头；六只狗全部计分并结束本局，至少剩 5 根骨头。');
  condition('R4-040','从开局完整记录，全局没有花过骨头；六只狗全部计分并结束本局，至少剩 10 根骨头。');
  condition('R3-082','从开局完整记录，用不超过 8 次投掷行动完成六只狗的计分并结束本局。');
  Object.freeze(achievementConditions);
  function sequenceContext(r,history,moments=[],prepared=null){
    const index=history.findIndex(x=>x.id===r.id),source=index>=0?history:[...history,r],all=index>=0?history.slice(0,index+1):source;
    const logical=prepared&&index>=0?prepared:logicalHistory(source,moments),action=logical.byRecordId.get(r.id),chain=[];
    for(let current=action;current;current=current.previous){
      const row=logicalFacts(current);if(!row||chain.length&&!Strategy.actionConsecutive(current,chain[0].logical,moments))break;
      chain.unshift(row);
    }
    return {all,chain,prev:chain.length>1?chain.at(-2):null,action,history:source,moments,logical};
  }
  function matchedFacts(r,f,context,options={}){
    if(!f)return [];
    const out=[];
    for(const item of [...Object.values(allRules),groupScoreRule]){
      if(options.plan&&item.lane!=='choice'||item.lane==='choice'&&!Strategy.initialChoice(r))continue;
      // Both sides of a sequence compare whole actions as they stood at this
      // node. Outcome captions and probabilities still describe this node only.
      const subject=item.lane==='sequence'?logicalFacts(context.action):f;
      if(!subject)continue;
      try{if(item.predicate(subject,context)){
        // A multi-stage action can unlock a sequence only once, at the first
        // actual node that meets it. Later nodes keep their own outcome comment.
        if(item.lane==='sequence'&&context.action.records.slice(0,-1).some(previous=>{
          const prior=sequenceContext(previous,context.history,context.moments,context.logical),facts=logicalFacts(prior.action);
          return facts&&item.predicate(facts,prior);
        }))continue;
        const text=byId.get(item.id);if(text)out.push({...text,lane:item.lane,group:item.group,priority:item.priority,condition:item.condition||null,recordId:r.id,evidence:evidence(subject,item.lane)});}}catch(_){/* Incomplete historical evidence earns no caption. */}
    }
    return out.sort((a,b)=>b.priority-a.priority||a.id.localeCompare(b.id));
  }
  function matches(r,options={}){
    const f=facts(r,options.plan===true);
    return f?matchedFacts(r,f,sequenceContext(r,options.history||[],options.moments||[]),options):[];
  }
  function evidence(f,lane){
    if(lane==='outcome'&&f.autoScoredDogIds.length)return '全部狗狗已记分 · '+f.autoScoredDogIds.length+' 只';
    if(lane==='prelude')return f.move?'移骰：'+f.move.details.from.face+' → '+f.move.details.to.face:f.draw?'新增 1 张狗牌':'';
    if(lane==='moment')return '本次计分 '+f.afterCards.filter(c=>c.scored&&!f.cards.find(x=>x.id===c.id)?.scored).length+' 张';
    if(lane==='choice')return [f.exposed?'未计分骰 '+f.exposed+' 颗':null,f.risk!==null?'当时爆掉 '+percent(f.risk):null,f.budget!==null?'本次用骨 '+f.budget+'／库存 '+f.stock:null].filter(Boolean).join(' · ');
    return [f.bust?'BUST':f.resource?'骨头 '+(f.gain>=0?'+':'')+f.gain:f.safe?'填上 '+f.placed+' 颗':null,f.spent>0?'花骨 '+f.spent+' 根':null].filter(Boolean).join(' · ');
  }
  function percent(p){if(p===0)return '0%';if(p>0&&p<.0001)return '<0.01%';return (p*100).toFixed(p<.01?2:1).replace(/\.0+$/,'')+'%';}
  // Selection is separate from eligibility. These editorial levels never
  // broaden a predicate or alter a modeled probability. A concrete event keeps
  // its context; only equally specific, already true readings share a turn.
  const protectedOutcomes=new Set(['pack-score','same-die','reopen-loss','prebust','all-sixes','last-straw','track-partial','nothing-kept','last-dog']);
  const ordinaryLosses=new Set(['loss','secured','full-loss','paid-loss','sweep']);
  const backgroundChoices=Object.freeze({stock:10,blank:20,reserve:25,'reserve-part':30,'all-bones':30,risk:30,'near-full-progress':35,'full-progress':35,protected:30,'guaranteed-progress':35});
  const specificChoices=Object.freeze({
    'R3-014':45,'R3-099':45,'R3-003':42,
    'approved-dice-or-die':45,'R4-003':45,'R4-004':45,'R4-006':45,'EN-011':45,
    'R3-006':45,'R4-080':45,'R3-037':42,'R3-038':45,
    'R3-042':45,'R3-045':45,'R3-054':45,'R3-072':42,'R4-059':45,
    'R3-053':42,'R3-066':42,'R3-071':42,'R3-085':45,'R4-094':45,
    'anchor-cliff-dogwalk':35,'R4-076':35
  });
  function readingLevel(item){
    if(item.lane==='comment')return 10;
    if(item.lane==='choice')return specificChoices[item.id]??backgroundChoices[item.group]??40;
    if(item.lane==='sequence')return item.group==='costly-deferral'?80:
      ['keep-stock','keep-one','use-reserve'].includes(item.group)?60:item.group==='first'?72:75;
    if(item.group==='rare')return 100;
    if(protectedOutcomes.has(item.group))return ['R3-011','R4-058'].includes(item.id)?91:90;
    if(ordinaryLosses.has(item.group))return 50;
    if(item.id==='R4-005'&&item.lane==='outcome')return 75;
    if(item.lane==='prelude')return item.group==='move'&&item.id==='R3-019'?65:70;
    return 70;
  }
  const newLedger=()=>({groups:new Map(),captions:new Map()});
  const newSelection=()=>({primary:newLedger(),choice:newLedger(),outcome:newLedger(),sequence:newLedger()});
  const copyLedger=ledger=>({groups:new Map(ledger.groups),captions:new Map(ledger.captions)});
  const captionKey=item=>item.lane+':'+item.group+':'+item.id;
  function choose(list,ledger,preferred=null){
    if(!list.length)return null;
    const level=Math.max(...list.map(readingLevel)),groups=new Map();
    for(const item of list){
      if(readingLevel(item)!==level)continue;
      const key=item.lane+':'+item.group,group=groups.get(key)||{key,items:[],priority:item.priority};
      if(!group.items.some(other=>other.id===item.id))group.items.push(item);
      group.priority=Math.max(group.priority,item.priority);groups.set(key,group);
    }
    // Each eligible meaning receives one equal share of this opportunity.
    // Priority breaks a fresh tie; it cannot keep a lower-priority meaning out
    // forever. A group with three quotations gets no more turns than one with
    // a single quotation. Within its turn, the same rule shares the wording.
    for(const group of groups.values())ledger.groups.set(group.key,(ledger.groups.get(group.key)||0)+1/groups.size);
    const byCredit=(a,b,credits)=>{
      const difference=(credits.get(b.key)||0)-(credits.get(a.key)||0);
      return Math.abs(difference)>1e-10?difference:b.priority-a.priority||a.key.localeCompare(b.key);
    };
    const preferredKey=preferred&&captionKey(preferred);
    const preferredGroup=preferred&&groups.get(preferred.lane+':'+preferred.group);
    const forced=preferredGroup?.items.find(item=>captionKey(item)===preferredKey);
    const group=forced?preferredGroup:[...groups.values()].sort((a,b)=>byCredit(a,b,ledger.groups))[0];
    ledger.groups.set(group.key,ledger.groups.get(group.key)-1);
    const candidates=group.items.map(item=>({key:captionKey(item),priority:item.priority,item}));
    for(const candidate of candidates)ledger.captions.set(candidate.key,(ledger.captions.get(candidate.key)||0)+1/candidates.length);
    const winner=forced?candidates.find(candidate=>candidate.key===preferredKey):candidates.sort((a,b)=>byCredit(a,b,ledger.captions))[0];
    ledger.captions.set(winner.key,ledger.captions.get(winner.key)-1);
    return winner.item;
  }
  function basicComment(r){
    const f=facts(r);
    if(!f||!f.boneOK||yardDice(f.b)===null||yardDice(f.a)===null)return null;
    let item=null;
    if(f.resource&&f.spent===0&&f.gain>0&&diceSame(f.b.yardDice,f.a.yardDice))item=byId.get('R3-065');
    else if(Strategy.retrieveFixedScore(r))item={id:'runtime-basic-fill',caption:'Good luck',playerGloss:null,source:null};
    else if(rolls.has(f.mode)&&f.budget!==null&&(f.spent===f.budget||f.plan&&
        ['sequence-checkpoint','sequence-terminal'].includes(f.s.costPlan?.costPolicy))){
      if(f.bust&&r.actualFilled===0&&Array.isArray(r.placements)&&!r.placements.length&&Array.isArray(r.removals)&&!r.removals.length)item=byId.get('R4-005');
      else if(f.safe||r.kind==='unknown'&&f.plan&&f.autoScoredDogIds.length)item=f.gain>0?byId.get('R3-065'):f.placed>0?
        {id:'runtime-basic-fill',caption:'Good luck',playerGloss:null,source:null}:byId.get('R3-021');
    }
    return item?{...item,lane:'comment',group:'basic-outcome',priority:0,condition:null,recordId:r.id,evidence:''}:null;
  }
  function reading(r,list,selection,options={}){
    // A verified ordinary comment may share a turn with the equally general
    // stock observation. Concrete choices and triggered events stay above it.
    // The comment never enters matches, achievements, or strategy counts.
    const basic=options.plan?null:basicComment(r);
    const primary=choose(basic?[...list,basic]:list,selection.primary);
    const choice=choose(list.filter(x=>x.lane==='choice'),selection.choice,primary);
    const outcome=choose(list.filter(x=>['outcome','prelude','moment'].includes(x.lane)),selection.outcome,primary);
    const sequence=choose(list.filter(x=>x.lane==='sequence'),selection.sequence,primary);
    return {primary,choice,outcome,sequence,matches:list};
  }
  const historyCache=new WeakMap(),momentCache=new WeakMap();
  function historyReadings(history,moments=[]){
    // Records normally stay immutable. Also check their contents so an edited
    // imported record cannot reuse an old reading through object identity.
    const signature=JSON.stringify(history)+'|'+JSON.stringify(moments),cached=historyCache.get(history);
    if(cached?.signature===signature)return cached;
    const selection=newSelection(),results=new Map(),all=[];
    const logical=logicalHistory(history,moments);
    for(const record of history){
      if(!record||typeof record!=='object')continue;
      all.push(record);
      if(typeof record.id!=='string'||!record.id||results.has(record.id))continue;
      const f=facts(record);
      const context=sequenceContext(record,history,moments,logical);
      results.set(record.id,{record,result:reading(record,matchedFacts(record,f,context),selection)});
    }
    const result={signature,results,selection};historyCache.set(history,result);return result;
  }
  function forRecord(r,options={}){
    if(!options.plan&&Array.isArray(options.history)&&typeof r?.id==='string'&&r.id){
      const index=options.history.findIndex(record=>record?.id===r.id);
      if(index<0)return historyReadings([...options.history,r],options.moments||[]).results.get(r.id).result;
      const stored=historyReadings(options.history,options.moments||[]).results.get(r.id);
      if(stored&&(stored.record===r||same(stored.record,r)))return stored.result;
      return historyReadings([...options.history.slice(0,index),r],options.moments||[]).results.get(r.id).result;
    }
    return reading(r,matches(r,options),newSelection(),options);
  }
  function momentRecord(moment){
    const r={...moment,id:moment.id,sequence:1,calculationSnapshot:{mode:moment.mode},actionPrelude:moment,actualFilled:0};
    if(moment.kind==='move'||moment.kind==='draw'||moment.kind==='skip'){r.beforeBoard=moment.afterBoard;r.actionStartBoard=moment.beforeBoard;}
    return r;
  }
  function forMoment(moment,options={}){
    if(!moment)return {primary:null,matches:[]};
    if(!Array.isArray(options.history))return forRecord(momentRecord(moment));
    // Moment histories are separate from settled actions. Their fixed sequence
    // cannot fabricate an adjacent-action sequence or fill a missing roll.
    const signature=JSON.stringify(options.history),cached=momentCache.get(options.history);
    const history=cached?.signature===signature?cached.records:options.history.filter(item=>item&&typeof item==='object').map(momentRecord);
    if(cached?.signature!==signature)momentCache.set(options.history,{signature,records:history});
    return forRecord(momentRecord(moment),{history});
  }
  function forPlan(board,mode,params,distribution,history=[],moments=[]){
    const r={id:'plan',kind:'plan',beforeBoard:board,actionPrelude:board.preparedAction,calculationSnapshot:{mode,params,distribution,need:needOf(board.cards),yard:board.yard,bones:board.actionBones,boneStock:board.bones,...(distribution.chainPlan?.start>0?{chain:distribution.chainPlan}:{})}};
    const list=matches(r,{plan:true});let primary=choose(list,history.length?copyLedger(historyReadings(history,moments).selection.choice):newLedger());
    const previous=history.at(-1),pf=previous&&facts(previous);
    if(pf?.ordinaryBust&&pf.spent>=3&&pf.exposed>=4&&!primary)primary={...byId.get('ZH-016'),lane:'suspense',group:'restart'};
    if(!primary&&distributionRisk(distribution)!==null)primary={...byId.get('EN-025'),lane:'suspense',group:'suspense'};
    return {primary,matches:list};
  }
  function completeHistory(table,rows){
    const records=table.records||[],moments=table.moments||[];
    if(table.recordingFromStart!==true||!records.length||rows.some(f=>!f)||new Set(records.map(r=>r.id)).size!==records.length)return false;
    const epoch=records[0].evidenceEpoch,opening=records[0].actionStartBoard||records[0].beforeBoard;
    if(!int(epoch)||!cardsOf(opening)||opening.bones!==0||opening.yard!==0||opening.cards.some(c=>c.scored||c.filled.some(Boolean)))return false;
    if(table.evidenceEpoch!==undefined&&table.evidenceEpoch!==epoch)return false;
    if(table.nextEventId!==undefined&&table.nextEventId!==records.length+1)return false;
    if(records.some((r,i)=>r.recordingFromStart!==true||r.sequence!==i+1||r.evidenceEpoch!==epoch))return false;
    if(rows.some(f=>!f.resource&&!f.safe&&!f.bust&&!f.retrieveFixed&&
      !(f.r.kind==='unknown'&&f.plan&&f.s.costPlan?.costPolicy==='sequence-checkpoint')))return false;
    if(Strategy.logicalActions(records,moments).actions.some(action=>!action.valid||!action.complete))return false;
    // Saved scores and refills can bridge two throws. A larger next board or a
    // complete-game flag alone cannot supply a missing operation.
    function connected(before,after,fromRevision,toRevision){
      if(same(mechanics(before),mechanics(after)))return true;
      if(!int(fromRevision)||!int(toRevision)||!Array.isArray(moments))return false;
      const origin=records.find(record=>record.revision===fromRevision&&same(mechanics(record.afterBoard),mechanics(before)));
      if(before.cards.every(card=>card.scored))return !!origin&&Strategy.actionBridge(origin,{beforeBoard:after,revision:toRevision},moments);
      let current=before;
      const bridges=moments.filter(m=>(m.kind==='score'||m.kind==='draw'&&m.mode==='refill')&&
        m.revision>fromRevision&&m.revision<toRevision).sort((a,b)=>a.revision-b.revision);
      for(const moment of bridges){
        if(!same(mechanics(current),mechanics(moment.beforeBoard))||!cardsOf(moment.afterBoard))return false;
        if(moment.kind==='draw'){
          const detail=moment.details,card=moment.afterBoard.cards.at(-1);
          // Refill is a real saved operation after a scored group. An old gap
          // that merely resembles a draw is still an unknown part of the game.
          if(!current.cards.length||current.cards.length>=6||!current.cards.every(c=>c.scored)||
            !detail||card.id!==detail.dogId||!same(card.faces,detail.faces)||card.pose!==detail.pose||
            card.scored||card.filled.some(Boolean)||moment.afterBoard.cards.length!==current.cards.length+1||
            !same(current.cards,moment.afterBoard.cards.slice(0,-1))||
            !['yard','yardDice','bones','dice','actionBones'].every(key=>same(moment.beforeBoard[key],moment.afterBoard[key])))return false;
        }else{
          const completed=current.cards.filter(c=>!c.scored&&c.filled.every(Boolean)).map(c=>c.id);
          if(!completed.length||!same(completed,moment.details?.dogIds))return false;
          if(Object.prototype.hasOwnProperty.call(moment.details||{},'scoringPolicy')&&
              (moment.details.scoringPolicy!=='all-dogs-confirmed'||!current.cards.every(c=>c.scored||c.filled.every(Boolean))))return false;
          const expected={...current,cards:current.cards.map(c=>({...c,scored:c.scored||completed.includes(c.id)}))};
          if(!same(mechanics(expected),mechanics(moment.afterBoard)))return false;
        }
        current=moment.afterBoard;
      }
      return same(mechanics(current),mechanics(after));
    }
    for(let i=0;i<records.length;i++){
      const next=records[i],previous=records[i-1],chain=next.calculationSnapshot?.chain,params=next.calculationSnapshot?.params;
      if(chain!==undefined){
        if(!chain||chain.version!==1||!['walk','run','chase','rollover','bolt'].includes(next.calculationSnapshot.mode)||
          !Array.isArray(chain.stages)||!chain.stages.length||chain.stages.length>12||!chain.stages.every(n=>int(n,1,12))||
          !int(chain.start,0,chain.stages.length-1)||(next.kind==='bust'?chain.end!==null:!int(chain.end,chain.start+1,chain.stages.length))||
          !chain.choice||typeof chain.choice!=='object')return false;
        if(chain.start===0){if(chain.rootRecordId!==next.id||chain.fromRecordId!==null)return false;}
        else{
          const prior=previous?.calculationSnapshot?.chain;
          if(previous?.kind!=='unknown'||!prior||previous.id!==chain.fromRecordId||prior.rootRecordId!==chain.rootRecordId||
            previous.calculationSnapshot.mode!==next.calculationSnapshot.mode||prior.end!==chain.start)return false;
          if(next.calculationSnapshot.mode==='bolt'){
            const choice=chain.choice,paws=sum(next.beforeBoard.cards.filter(card=>!card.scored).map(card=>Math.max(0,card.faces.length-2)));
            if(choice.boltSet!==prior.choice.boltSet||!int(choice.boltRolls,chain.start+1,choice.boltSet)||
              choice.boltSet-choice.boltRolls>paws||chain.stages.length!==choice.boltRolls||chain.stages.some(n=>n!==1))return false;
          }else if(!same(prior.stages,chain.stages)||!same(prior.choice,chain.choice))return false;
        }
      }
      if(params?.retrieveStage==='roll'&&
        (next.calculationSnapshot.mode!=='retrieve'||!previous||!Strategy.retrieveFixedScore(previous)||
          params.retrieveFrom!==previous.id))return false;
      if(previous&&!connected(previous.afterBoard,next.actionStartBoard||next.beforeBoard,previous.revision,next.actionPrelude?.revision||next.revision))return false;
    }
    const last=records.at(-1);
    return connected(last.afterBoard,table,last.revision,table.revision);
  }
  function ending(table){
    if(!table?.endedAt||!cardsOf(table)||table.cards.length!==6||!table.cards.every(c=>c.scored))return [];
    const out=[],add=(id,priority)=>out.push({...byId.get(id),lane:'game',group:'ending',priority,condition:achievementConditions[id],evidence:'已计分 6 只 · 剩余骨头 '+table.bones+' 根'});
    if(table.bones>0)add('R3-098',90);
    const rows=(table.records||[]).map(r=>facts(r));
    if(completeHistory(table,rows)){const allKnown=rows.every(f=>f.boneOK&&(f.resource||f.plan||f.preBust||f.retrieveFixed));
      if(allKnown&&rows.every(f=>f.resource||f.spent===0))add('EN-022',110);
      if(allKnown&&rows.every(f=>f.resource||f.spent===0)&&table.bones>=5)add('R3-023',115);
      if(allKnown&&rows.every(f=>f.resource||f.spent===0)&&table.bones>=10)add('R4-040',120);
      const actions=new Set(rows.filter(f=>rolls.has(f.mode)&&!(f.retrieveFixed&&!f.plan)).map(f=>f.s.chain?.rootRecordId||
        (f.p.retrieveStage==='roll'?f.p.retrieveFrom:f.r.id)));
      if(allKnown&&actions.size<=8)add('R3-082',118);
    }
    return out.sort((a,b)=>b.priority-a.priority);
  }
  function review(table){
    const history=table.records||[],rows=history.map(r=>({record:r,...forRecord(r,{history,moments:table.moments||[]})}));
    function grouped(field){
      const groups=new Map();
      for(const row of rows){
        const candidate=row[field];
        if(!candidate||(field==='sequence'&&candidate.group==='first'))continue;
        const old=groups.get(candidate.id);
        const recordIds=old?[...old.recordIds,row.record.id]:[row.record.id];
        // The displayed evidence and link always belong to this caption's latest match.
        groups.set(candidate.id,{...candidate,recordId:row.record.id,recordIds});
      }
      return [...groups.values()].sort((a,b)=>b.priority-a.priority);
    }
    const end=ending(table);
    return {rows,insights:grouped('choice'),sequences:grouped('sequence'),ending:end[0]||null,endings:end};
  }
  const special=['EN-025','ZH-016','EN-022','R3-023','R3-082','R3-098','R4-040'];
  return Object.freeze({facts,matches,forRecord,forMoment,forPlan,ending,review,percent,rules:Object.freeze(allRules),coverage:Object.freeze([...Object.keys(allRules),...special]),data:Data});
});

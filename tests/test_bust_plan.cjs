'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const SOURCE = process.argv[2] || path.resolve(__dirname, '..');
const MODULE = process.argv[3] || path.join(SOURCE, 'assets/settlement-model.js');
const Game = require(path.join(SOURCE, 'assets/game-model.js'));
const SV = require(MODULE);
const oldSV = require(path.join(SOURCE, 'assets/settlement-model.js'));
const html = fs.readFileSync(path.join(SOURCE, 'index.html'), 'utf8');
const core = html.slice(html.indexOf('function getNeed(){'), html.indexOf('function percent('))
  + html.slice(html.indexOf('function sumNeed(a)'), html.indexOf('function paintMetric('));
assert.ok(core.includes('traceTrackPolicy'));
const context = {Game, PipSettlement:SV, params:{}};
vm.createContext(context); vm.runInContext(core, context);
const trackCache = vm.runInContext('trackSupportCache', context);
const engine = {needs:Game.needs, applyDig:Game.applyDig, hist:context.hist,
  process:context.process, autoGuard:context.autoGuard,
  trackSupport:(need,yard,bones)=>trackCache.get(need.join(',')+'|'+yard+'|'+bones)};
const defaults = {paws:0, threshold:0, fetch:0, top:1, rounds:2, walkExtra:1,
  rolloverExtra:0, boltSet:3, boltRolls:3, source:'none', src:1,
  playdead:'bury', digSteps:[], facedown:2};
const plain = value => JSON.parse(JSON.stringify(value));
const sum = values => values.reduce((a,b)=>a+b,0);
let passed = 0;
function test(name, fn) {fn(); passed++; console.log('PASS '+name);}
function close(a,b) {assert.ok(Math.abs(a-b)<1e-11,`${a} differs from ${b}`);}
function game(faces=[[1]], patch={}) {
  let g=Game.newGame(1000);
  for(const card of faces)g=Game.addDog(g,card);
  return Game.amend(g,{...patch,actionBones:patch.actionBones??patch.bones??0});
}
function pending(g, mode='normal', overrides={}) {
  const params={...defaults,paws:Game.totalBonus(g),...overrides};
  Object.assign(context,{table:Game.clone(g),yard:g.yard,dice:g.dice,bones:g.actionBones,bonePool:g.bones,dogs:g.cards.length,params});
  context.spots=g.cards.map(c=>{const counts=[0,0,0,0,0,0];if(!c.scored)c.faces.forEach((f,i)=>{if(!c.filled[i])counts[f-1]++;});return counts;});
  const d=plain(context.compute(mode));
  const work=Game.board(g);
  let firstHit=0,sourcePick=null,baseYardDice=Array.isArray(g.yardDice)?g.yardDice.slice():null,baseYard=g.yard;
  if(mode==='rollover'){baseYardDice=[];baseYard=0;}
  if(mode==='dig'&&baseYardDice){baseYardDice=Game.applyDig(baseYardDice,params.digSteps,params.paws).dice;baseYard=sum(baseYardDice);}
  if(mode==='retrieve'){
    firstHit=Game.needs(g)[params.top-1]>0?1:0;
    if(!firstHit){baseYard+=params.top;if(baseYardDice)baseYardDice.push(params.top);}
  }
  if(mode==='dogpile'&&params.source==='yard'&&baseYardDice){
    const index=baseYardDice.indexOf(params.src);
    if(index>=0){baseYardDice.splice(index,1);baseYard=sum(baseYardDice);}
  }
  if(mode==='dogpile'&&params.source==='dog'){
    for(const card of g.cards){const slot=card.faces.findIndex((face,i)=>!card.scored&&face===params.src&&card.filled[i]);if(slot>=0){sourcePick={dogId:card.id,slot};break;}}
  }
  return {type:'bust',mode,before:Game.clone(g),work,params,d,sourcePick,
    probability:SV.normalizedProbability(d.bust),spent:g.actionBones,policyBudget:g.actionBones,declaredSpend:g.actionBones,
    baseYard,baseYardDice,firstHit,selected:[],buriedDice:[],reward:d.reward==='treat'};
}
function resolvedWork(p){
  const work=Game.clone(p.work),card=p.sourcePick&&work.cards.find(c=>c.id===p.sourcePick.dogId);
  if(card&&Number.isInteger(p.sourcePick.slot)&&p.sourcePick.slot>=0&&p.sourcePick.slot<card.filled.length)card.filled[p.sourcePick.slot]=false;
  return work;
}
function resolve(p, suppliedEngine=engine) {return SV.bustPlan(p,resolvedWork(p),suppliedEngine);}
function record(g,p,plan,id='locked-bust') {
  const event={id,kind:'bust',probability:plan.probability,actualFilled:0,source:p.mode,
    bonesSpent:plan.spent,planProbability:plan.planProbability,probabilityScope:'planned-outcome',calculationSnapshot:{mode:p.mode,bones:p.policyBudget,bonePool:p.before.bones,
      params:p.params,distribution:p.d,bustPlan:plan}};
  if(p.baseYard>7&&Array.isArray(p.baseYardDice))event.attemptedYardDice=p.baseYardDice;
  return Game.bust(g,event,plan.remaining);
}

test('regression: changing spent makes an unfrozen BUST unranked',()=>{
  const p=pending(game([[1]],{yardDice:[1,6],dice:1,bones:2}));
  close(p.probability,125/216);
  assert.equal(oldSV.analyze(p,p.work,engine).probabilityCompatible,true);
  p.spent=0;
  assert.equal(oldSV.analyze(p,p.work,engine).probabilityCompatible,false);
});
test('normal BUST ignores a changed input and preserves its frozen probability',()=>{
  const g=game([[1]],{yardDice:[1,6],dice:1,bones:2}),p=pending(g);
  p.spent=0;
  const plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.budget,2);assert.equal(plan.spent,2);
  assert.equal(plan.accountingResolved,true);assert.equal(plan.probabilityMatched,true);
  assert.equal(plan.remaining,0);assert.equal(plan.probability,p.probability);
  assert.equal(p.spent,0,'resolver must not mutate its pending input');
  const out=record(g,p,plan);
  assert.equal(out.bones,0);assert.deepEqual(out.yardDice,[]);
  assert.equal(out.records[0].bonesSpent,2);assert.equal(out.records[0].probability,p.probability);
  assert.equal(out.records[0].calculationSnapshot.bones,2);
  assert.deepEqual(Game.restore(JSON.stringify(out)),out);
});
test('the plan object is immutable and uses the frozen budget, not live globals',()=>{
  const p=pending(game([[1]],{yardDice:[1,6],dice:1,bones:2}));
  context.bones=99;context.params={...defaults};
  const plan=resolve(p);
  assert.equal(plan.spent,2);assert.ok(Object.isFrozen(plan));
  assert.throws(()=>{plan.spent=0;},TypeError);
});
test('zero owned Bones is a valid fixed zero-cost plan',()=>{
  const p=pending(game([[1]],{yardDice:[1,6],dice:1,bones:0})),plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,0);close(plan.probability,5/6);
});
test('chain BUST uses the shared whole-plan budget without solving again',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[3],bones:2}),'walk');
  const plan=resolve(p,{...engine,hist:()=>{throw Error('must not recompute random outcomes');}});
  assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.probability,p.probability);
});
test('Play Dead BUST consumes the frozen finite budget',()=>{
  const p=pending(game([[1]],{yardDice:[5],bones:2}),'playdead'),plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.policy,'burial-until-safe');
  close(plan.probability,8/27);
});
test('Retrieve fixed-die BUST spends zero and preserves owned Bones',()=>{
  const g=game([[1]],{yardDice:[1,6],bones:3}),p=pending(g,'retrieve',{top:2});
  p.spent=3;
  const plan=resolve(p,{...engine,hist:()=>{throw Error('fixed-die BUST precedes the random roll');}});
  assert.equal(plan.ok,true);assert.equal(plan.spent,0);assert.equal(plan.remaining,3);
  assert.equal(plan.policy,'pre-roll-bust');assert.equal(plan.probability,1);
  const out=record(g,p,plan);assert.equal(out.bones,3);assert.deepEqual(out.records[0].attemptedYardDice,[1,6,2]);
});
test('Retrieve after a successful fixed placement is still a rolled BUST',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[1,6],bones:2}),'retrieve',{top:1});
  const plan=resolve(p);assert.equal(plan.ok,true);assert.equal(plan.spent,2);
  assert.equal(plan.policy,'whole-batch-until-safe-fill');
});
test('Dig adjustment BUST spends zero and does not roll its later two dice',()=>{
  const g=game([[1,2,3]],{yardDice:[3,4],bones:3});
  const p=pending(g,'dig',{digSteps:[{index:0,delta:1}]});
  const plan=resolve(p,{...engine,hist:()=>{throw Error('Dig must end before any roll');}});
  assert.equal(plan.ok,true);assert.equal(plan.spent,0);assert.equal(plan.probability,1);
  assert.equal(plan.remaining,3);assert.deepEqual(record(g,p,plan).records[0].attemptedYardDice,[4,4]);
});
test('Dig safe adjustment followed by rolled BUST uses the plan budget',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[1,5],bones:2}),'dig',{digSteps:[{index:0,delta:-1}]});
  const plan=resolve(p);assert.equal(plan.ok,true);assert.equal(plan.spent,2);
  assert.equal(plan.policy,'whole-batch-until-safe-fill');
});
test('Track stopping policy cannot replace the declared action cost',()=>{
  const g=game([[1]],{yardDice:[1,6],bones:2}),p=pending(g,'track'),plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.remaining,0);
  assert.equal(plan.probabilityMatched,false);assert.equal(plan.probability,null);close(plan.planProbability,1);
  assert.equal(record(g,p,plan).bones,0);
});
test('Track with a possible escape consumes its budget on BUST',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[1,6],bones:2}),'track'),plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.remaining,0);
  assert.ok(plan.probability>0&&plan.probability<1);
});
test('Track missing support retains declared accounting without inventing policy eligibility',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[1,6],bones:1}),'track');
  const plan=resolve(p,{...engine,trackSupport:()=>undefined});
  assert.equal(plan.ok,true);assert.ok(plan.unrankedReason.includes('Track'));assert.equal(plan.spent,1);
  assert.equal(plan.probability,null);assert.equal(plan.planProbability,p.probability);
});
test('ambiguous or malformed Track support never picks an arbitrary cost',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[1,6],bones:1}),'track');
  for(const costs of [[0,1],[],[-1],[2],[0.5]]){
    const plan=resolve(p,{...engine,trackSupport:()=>({bust:new Set(costs)})});
    assert.equal(plan.ok,true,String(costs));assert.equal(plan.spent,1);assert.equal(plan.probability,null);
  }
});
test('representative Track states have one cost per reachable BUST bucket',()=>{
  const fixtures=[
    {cards:[[1]],yard:[1,6]},
    {cards:[[1,1]],yard:[6]},
    {cards:[[1,2,3]],yard:[1,6]},
    {cards:[[1,2,3,4],[5,6]],yard:[]},
    {cards:[[1,1,1],[6,6,6]],yard:[5]},
    {cards:[[1,2,3,4],[1,2,5,6]],yard:[3]},
    {cards:Array.from({length:6},(_,i)=>[i+1,i+1,i+1,i+1]),yard:[]}
  ];
  for(const {cards,yard} of fixtures)for(const bones of [0,1,2]){
    const p=pending(game(cards,{yardDice:yard,bones}),'track');
    const costs=Array.from(engine.trackSupport(Game.needs(p.work),p.baseYard,bones).bust);
    if(p.d.bust>0){assert.equal(costs.length,1);assert.ok(costs[0]===0||costs[0]===bones);assert.equal(resolve(p).spent,bones);assert.equal(resolve(p).probabilityMatched,costs.includes(bones));}
    else {assert.equal(costs.length,0);assert.equal(resolve(p).ok,true);assert.equal(resolve(p).probabilityMatched,false);assert.equal(resolve(p).spent,bones);}
  }
});
test('zero-probability BUST retains frozen full-budget accounting without inventing probability',()=>{
  const impossible=pending(game([[1,2,3,4],[5,6]],{dice:1,bones:2}));
  impossible.spent=0;
  const plan=resolve(impossible);
  assert.equal(impossible.d.bust,0);assert.equal(plan.ok,true);
  assert.equal(plan.accountingResolved,true);assert.equal(plan.probabilityMatched,false);
  assert.equal(plan.spent,2);assert.equal(plan.remaining,0);assert.equal(plan.probability,null);
  assert.equal(plan.policy,'fixed-declared-action');assert.equal(plan.costPolicy,'declared-action');
  assert.ok(Object.isFrozen(plan));assert.equal(impossible.spent,0);
  assert.equal(plan.reasonCode,'zero-bust-probability');assert.ok(plan.unrankedReason.includes('概率为 0'));
  const out=record(impossible.before,impossible,plan);
  assert.equal(out.bones,0);assert.equal(out.records[0].bonesSpent,2);assert.equal(out.records[0].probability,null);
  assert.equal(out.records[0].calculationSnapshot.bustPlan.unrankedReason,plan.unrankedReason);
});
test('invalid calculation keeps frozen full-budget accounting and its exact reason',()=>{
  const p=pending(game([],{bones:3}));
  assert.equal(p.d.invalid,true);const plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,3);assert.equal(plan.probability,null);
  assert.equal(plan.probabilityMatched,false);assert.equal(plan.reasonCode,'invalid-plan');
  assert.equal(plan.unrankedReason,p.d.note);
});
test('missing frozen event probability is explicitly unranked, without changing the budget',()=>{
  const invalid=pending(game([[1]],{yardDice:[1,6],bones:2}));
  invalid.probability=null;const plan=resolve(invalid);
  assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.probability,null);
  assert.equal(plan.probabilityMatched,false);assert.equal(plan.reasonCode,'probability-unavailable');
});
test('zero-probability Track uses frozen manual budget despite its empty BUST support',()=>{
  const p=pending(game(Array.from({length:6},(_,i)=>[i+1,i+1,i+1,i+1]),{bones:2}),'track');
  assert.equal(p.d.bust,0);assert.equal(engine.trackSupport(Game.needs(p.work),0,2).bust.size,0);
  const plan=resolve(p);assert.equal(plan.ok,true);assert.equal(plan.spent,2);
  assert.equal(plan.probability,null);assert.equal(plan.probabilityMatched,false);
});
test('invalid Track can have no computed support and still retain manual frozen-budget accounting',()=>{
  const p=pending(game([],{bones:3}),'track');
  assert.equal(p.d.invalid,true);
  const plan=resolve(p,{...engine,trackSupport:()=>undefined});
  assert.equal(plan.ok,true);assert.equal(plan.spent,3);assert.equal(plan.probability,null);
  assert.equal(plan.reasonCode,'invalid-plan');
});
test('invalid Track evidence never changes or prevents declared accounting',()=>{
  const p=pending(game([],{bones:3}),'track');
  for(const support of [{bust:new Set([0,1])},{bust:new Set([-1])},{bust:[]},{}]){
    const plan=resolve(p,{...engine,trackSupport:()=>support});
    assert.equal(plan.ok,true);assert.equal(plan.accountingResolved,true);assert.equal(plan.probabilityMatched,false);
    assert.equal(plan.spent,3);assert.equal(plan.probability,null);
  }
  const zero=pending(game(Array.from({length:6},(_,i)=>[i+1,i+1,i+1,i+1]),{bones:2}),'track');
  assert.equal(resolve(zero,{...engine,trackSupport:()=>undefined}).ok,true);
});
test('explicit pre-roll manual Retrieve and Dig retain zero cost',()=>{
  const retrieve=pending(game([[1]],{yardDice:[1,6],bones:3}),'retrieve',{top:2});
  const dig=pending(game([[1,2,3]],{yardDice:[3,4],bones:3}),'dig',{digSteps:[{index:0,delta:1}]});
  for(const p of [retrieve,dig]){
    p.probability=null;p.spent=3;const plan=resolve(p);
    assert.equal(plan.ok,true);assert.equal(plan.spent,0);assert.equal(plan.remaining,3);
    assert.equal(plan.probability,null);assert.equal(plan.costPolicy,'pre-roll-bust');
    assert.equal(record(p.before,p,plan).bones,3);
  }
});
test('the frozen probability must agree with the frozen distribution',()=>{
  const p=pending(game([[1]],{yardDice:[1,6],bones:2,dice:1}));
  p.probability=0.5;assert.equal(resolve(p).ok,false);
});
test('invalid source dice cannot be hidden by a locked Bones value',()=>{
  const p=pending(game([[1]],{yardDice:[1,6],dice:1,bones:2}));
  p.baseYardDice=[3,4];assert.equal(resolve(p).ok,false);
  p.d.invalid=true;assert.equal(resolve(p).ok,false,'invalid probability must not bypass source evidence');
});
test('unknown legacy Yard still permits a scalar normal BUST plan',()=>{
  const g=game([[1]],{yard:7,bones:2,dice:1}),p=pending(g),plan=resolve(p);
  assert.equal(g.yardDice,null);assert.equal(plan.ok,true);assert.equal(plan.spent,2);
  assert.deepEqual(record(g,p,plan).yardDice,[]);
});
test('unknown legacy Retrieve pre-roll BUST keeps zero accounting and explicitly unranked evidence',()=>{
  const p=pending(game([[1]],{yard:7,bones:3}),'retrieve',{top:2}),plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,0);assert.equal(plan.remaining,3);
  assert.equal(plan.probability,null);assert.equal(plan.probabilityMatched,false);
  assert.equal(plan.reasonCode,'legacy-yard-faces');assert.ok(plan.unrankedReason.includes('未保存实际骰面'));
  const out=record(p.before,p,plan);
  assert.equal(out.records[0].attemptedYardDice,undefined);assert.equal(out.bones,3);
});
test('unknown legacy Dig uses the frozen manual budget and never invents an adjusted yard',()=>{
  const p=pending(game([[1,2,3]],{yard:7,bones:3}),'dig'),plan=resolve(p);
  assert.equal(p.d.invalid,true);assert.equal(p.baseYardDice,null);
  assert.equal(plan.ok,true);assert.equal(plan.spent,3);assert.equal(plan.probability,null);
  assert.equal(plan.unrankedReason,p.d.note);
  p.baseYard=8;assert.equal(resolve(p).ok,false,'an invented pre-roll BUST cannot claim zero cost');
});
test('Dogpile valid dog source reopens exactly the chosen filled slot',()=>{
  let g=game([[1,2],[3]],{yardDice:[1,6],bones:2});g=Game.toggleSpot(g,g.cards[0].id,0);
  const p=pending(g,'dogpile',{source:'dog',src:1}),plan=resolve(p);
  assert.ok(p.sourcePick);assert.equal(plan.ok,true);assert.equal(plan.probabilityMatched,true);
  assert.equal(plan.spent,2);
});
test('Dogpile invalid, scored or missing source is refused even when probability is invalid',()=>{
  let g=game([[1,2]],{bones:2});g=Game.toggleSpot(g,g.cards[0].id,0);
  const p=pending(g,'dogpile',{source:'dog',src:1});
  p.d.invalid=true;p.sourcePick=null;assert.equal(resolve(p).ok,false);
  p.sourcePick={dogId:g.cards[0].id,slot:1};assert.equal(resolve(p).ok,false);
  p.sourcePick={dogId:g.cards[0].id,slot:0};p.params.src=2;assert.equal(resolve(p).ok,false);
  const missing=pending(g,'dogpile',{source:'none'});assert.equal(resolve(missing).ok,false);
  const absent=pending(game([[1]],{yardDice:[1,6],bones:2}),'dogpile',{source:'yard',src:3});
  assert.equal(absent.d.invalid,true);assert.equal(resolve(absent).ok,false);
  let scored=game([[1]],{bones:2});scored=Game.toggleSpot(scored,scored.cards[0].id,0);
  assert.equal(scored.cards[0].scored,true);
  const scoredSource=pending(scored,'dogpile',{source:'dog',src:1});
  scoredSource.sourcePick={dogId:scored.cards[0].id,slot:0};assert.equal(resolve(scoredSource).ok,false);
});
test('manual fallback refuses invented card changes and malformed Dig steps',()=>{
  const p=pending(game([[1,2,3]],{yardDice:[3],bones:2}),'dig');
  p.d.invalid=true;p.params.digSteps=[{index:10,delta:1}];
  assert.equal(resolve(p).ok,false);
  const other=pending(game([[1,2]],{bones:2}));other.d.invalid=true;
  other.work.cards[0].filled[0]=true;assert.equal(resolve(other).ok,false);
});
test('manual Yard overflow keeps its distinct zero-cost unranked record',()=>{
  const g=game([[1]],{yardDice:[1,6],bones:3});
  const event={id:'manual-yard-overflow',kind:'bust',probability:null,actualFilled:0,
    source:'Yard',bonesSpent:0,attemptedYardDice:[1,6,2],
    calculationSnapshot:{mode:'manual-yard',yard:g.yard,yardDice:g.yardDice}};
  const out=Game.bust(g,event,g.bones);
  assert.equal(out.bones,3);assert.equal(out.records[0].probability,null);
  assert.equal(out.records[0].bonesSpent,0);assert.deepEqual(out.yardDice,[]);
});
test('one committed BUST remains one record and one undo snapshot',()=>{
  const g=game([[1,2],[3]],{yardDice:[1,6],bones:1});
  const filled=Game.toggleSpot(g,g.cards[0].id,0),before=Game.clone(filled);
  const p=pending(filled),plan=resolve(p),out=record(filled,p,plan,'single-bust');
  assert.equal(out.records.length,1);assert.equal(out.cards[0].filled[0],false);
  assert.throws(()=>record(out,p,plan,'single-bust'));
  assert.deepEqual(Game.clone(before),filled,'existing Undo snapshot restores the complete pre-BUST state');
});
test('a five-bone pool and a two-bone action settle BUST to three with the two-bone probability',()=>{
  const g=game([[1]],{yardDice:[1,6],dice:1,bones:5,actionBones:2}),p=pending(g);
  p.planProbability=p.d.bust;p.spent=5;
  const plan=SV.settlementPlan(p,p.work,engine),out=record(g,p,plan,'separate-pool');
  assert.equal(plan.ok,true);assert.equal(plan.poolBefore,5);assert.equal(plan.budget,2);
  assert.equal(plan.spent,2);assert.equal(plan.remaining,3);close(plan.probability,125/216);
  assert.equal(plan.planProbability,p.d.bust);assert.equal(p.spent,5);
  assert.equal(out.bones,3);assert.equal(out.actionBones,0);assert.equal(g.bones,5);assert.equal(g.actionBones,2);
  assert.equal(out.records[0].beforeBoard.bones,5);assert.equal(out.records[0].afterBoard.bones,3);
  assert.deepEqual(Game.restore(JSON.stringify(out)),out);
});
test('BUST with zero declared spend preserves an existing pool',()=>{
  const g=game([[1]],{yardDice:[1,6],dice:1,bones:5,actionBones:0}),p=pending(g),plan=resolve(p);
  assert.equal(plan.ok,true);assert.equal(plan.spent,0);assert.equal(plan.remaining,5);close(plan.probability,5/6);
  assert.equal(record(g,p,plan).bones,5);
});
test('pre-roll Retrieve and Dig BUST preserve the complete separate pool',()=>{
  const retrieve=pending(game([[1]],{yardDice:[1,6],bones:5,actionBones:2}),'retrieve',{top:2});
  const dig=pending(game([[1,2,3]],{yardDice:[3,4],bones:5,actionBones:2}),'dig',{digSteps:[{index:0,delta:1}]});
  for(const p of [retrieve,dig]){
    const plan=resolve(p);assert.equal(plan.ok,true);assert.equal(plan.spent,0);assert.equal(plan.remaining,5);
    assert.equal(plan.declaredSpend,2);assert.equal(plan.probability,1);assert.equal(record(p.before,p,plan).bones,5);
  }
});
test('Track reference policy never refunds a declared expense from a separate pool',()=>{
  const p=pending(game([[1]],{yardDice:[1,6],bones:5,actionBones:2}),'track');
  p.planProbability=p.d.bust;
  const plan=resolve(p);assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.remaining,3);
  assert.equal(plan.planProbability,1);assert.equal(plan.probability,null);assert.equal(plan.probabilityMatched,false);
});
test('zero reference BUST probability is retained without creating a rarity claim',()=>{
  const p=pending(game([[1,2,3,4],[5,6]],{dice:1,bones:5,actionBones:2}));
  p.planProbability=0;
  const plan=resolve(p);assert.equal(plan.ok,true);assert.equal(plan.spent,2);assert.equal(plan.remaining,3);
  assert.equal(plan.planProbability,0);assert.equal(plan.probability,null);assert.equal(plan.probabilityMatched,false);
});
console.log(JSON.stringify({passed,source:SOURCE,module:MODULE,scope:'actual frozen calculation core plus isolated bustPlan helper; no UI execution'}));

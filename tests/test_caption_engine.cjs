'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const G=require('../assets/game-model.js');
const C=require('../assets/caption-engine.js');
const fs=require('node:fs');
const path=require('node:path');
const crypto=require('node:crypto');
const copy=x=>JSON.parse(JSON.stringify(x));
let serial=0;
function setup(patterns,options={}){
 let s=G.newGame(1000);
 for(const p of patterns)s=G.addDog(s,Array.isArray(p)?p:p.faces);
 patterns.forEach((p,i)=>{if(!Array.isArray(p)){for(const j of p.filled||[])s=G.toggleSpot(s,s.cards[i].id,j);}});
 // Explicit historical fixtures remain supported. Current placements score
 // the group only when every active dog is full.
 if(options.legacyDeferred){const legacy=G.clone(s);legacy.cards.forEach(c=>{if(c.filled.every(Boolean))c.scored=false;});s=G.restore(JSON.stringify(legacy));assert.ok(s);}
 if(options.score){if(G.canScore(s))s=G.scoreDogs(s);assert.ok(s.cards.every(c=>c.scored));}
 if(options.bones!==undefined||options.dice!==undefined||options.yardDice!==undefined||options.budget!==undefined)s=G.amend(s,{...(options.bones===undefined?{}:{bones:options.bones}),...(options.dice===undefined?{}:{dice:options.dice}),...(options.yardDice===undefined?{}:{yardDice:options.yardDice}),...(options.budget===undefined?{}:{actionBones:options.budget})});
 return s;
}
const ref=(s,i,j)=>({dogId:s.cards[i].id,slot:j});
// These are frozen-distribution unit fixtures, not new probability-engine proofs.
// Board updates and prelude/score facts go through the real immutable model.
function act(s,o={}){
 const kind=o.kind||'fill',mode=o.mode||'normal',params={paws:G.totalBonus(s),...(o.params||{})},filled=o.filled||[],emptied=o.emptied||[],risk=o.risk===undefined?.3:o.risk;
 const bucket=kind==='bust'||kind==='resource'||kind==='unknown'?null:kind==='reward'?(o.reward>=5?'5+':o.reward):(filled.length>=5?'5+':filled.length);
 const fills=Array(19).fill(0),index=kind==='reward'?o.reward:filled.length;
 fills[index]=1-risk;
 const distribution=o.distribution||{fills,bust:risk,unknown:0,invalid:false};
 let probability=kind==='resource'?null:kind==='bust'?distribution.bust:kind==='unknown'?distribution.unknown:bucket==='5+'?distribution.fills.slice(5).reduce((a,b)=>a+b,0):distribution.fills[bucket];
 const spent=o.spent===undefined?(kind==='resource'||o.preBust?0:s.actionBones):o.spent;
 const reward=kind==='reward'?o.reward:kind==='resource'?o.gain:0;
 const afterBones=o.afterBones===undefined?s.bones-spent+reward:o.afterBones;
 if(kind==='resource')distribution.resource=afterBones;
 const base=o.baseYardDice||s.yardDice,buried=o.buriedDice||[];
 const e={id:'caption-test-'+(++serial),kind,bucket,probability:o.probability===undefined?probability:o.probability,planProbability:probability,probabilityScope:'planned-outcome',source:mode,actualFilled:filled.length,bonesSpent:spent,
 calculationSnapshot:{mode,dice:s.dice,bones:s.actionBones,boneStock:s.bones,yard:s.yard,yardDice:copy(s.yardDice),need:G.needs(s),params,distribution,costPlan:{budget:s.actionBones,declaredSpend:s.actionBones,spent,poolBefore:s.bones,remaining:s.bones-spent,costPolicy:kind==='resource'?'resource-action':o.preBust?'pre-roll-bust':'declared-action',probabilityMatched:o.matched===undefined?true:o.matched}},
 ...(kind==='reward'||kind==='resource'?{rewardBones:reward}:{}),...(kind==='reward'?{buriedFace:o.reward}:{}),
 ...(o.sourceRef?{sourceRef:o.sourceRef}:{}),...(o.observations?{observations:o.observations}:{}),...(o.attemptedYardDice?{attemptedYardDice:o.attemptedYardDice}:{}),
 ...(kind==='bust'||kind==='resource'?{}:{yardBaseDice:base,buriedDice:buried})};
 const next=kind==='bust'?G.bust(s,e,afterBones):G.settle(s,{event:e,filled,emptied,yardDiceAfter:kind==='resource'?s.yardDice:[...base,...buried],bonesAfter:afterBones});
 G.valid(next);
 return next;
}
const last=s=>s.records.at(-1);
const ids=(r,history=[])=>C.matches(r,{history}).map(x=>x.id);
const has=(r,id,history=[])=>ids(r,history).includes(id);
const choices=r=>C.matches(r).filter(x=>x.lane==='choice').map(x=>x.id).sort();
const choicePlan=(s,mode,params={},risk=.2)=>{const fills=Array(19).fill(0);fills[0]=1-risk;return C.forPlan(G.board(s),mode,{paws:G.totalBonus(s),...params},{fills,bust:risk,unknown:0,invalid:false});};

test('145 unique approved display entries have exactly one covered runtime identity',()=>{
 assert.equal(C.data.length,145);assert.equal(new Set(C.data.map(x=>x.id)).size,145);
 assert.deepEqual([...C.coverage].sort(),C.data.map(x=>x.id).sort());
 // Frozen author receipt PP-20261204-5388C4B5; works in standalone game checkout too.
 const words=C.data.map(x=>[x.id,x.caption,x.playerGloss]).sort();
 assert.equal(crypto.createHash('sha256').update(JSON.stringify(words)).digest('hex'),'9c7e2045899a1d80ec4cf0a70e622130046e879f2e2cdfabfceb23ae9c705682');
 const original=path.resolve(__dirname,'../../frozen-author-registry.json');
 if(fs.existsSync(original)){const frozen=JSON.parse(fs.readFileSync(original,'utf8'));assert.deepEqual(words,frozen.displayEntries.map(x=>[x.id,x.caption,x.playerGloss]).sort());}
});

test('same pre-action choice receives the same choice matches after safe and BUST',()=>{
 const s=setup([{faces:[1,2,3,4],filled:[0,1,2]},{faces:[1,2,3,4],filled:[0]}],{bones:4,budget:2,dice:2,yardDice:[3]});
 const safe=last(act(s,{filled:[ref(s,1,1),ref(s,1,2)],risk:.65}));
 const bust=last(act(s,{kind:'bust',risk:.65}));
 assert.deepEqual(choices(safe),choices(bust));assert.ok(has(safe,'anchor-cliff-dogwalk'));assert.ok(has(bust,'anchor-cliff-dogwalk'));
});

test('unknown refill checkpoint is not a full safe outcome',()=>{
 const s=setup([[1],[2]],{dice:2});const fills=Array(19).fill(0);fills[0]=.2;
 const r=last(act(s,{kind:'unknown',filled:[ref(s,0,0),ref(s,1,0)],distribution:{fills,bust:.2,unknown:.6}}));
 assert.equal(C.facts(r).safe,false);assert.ok(!has(r,'R3-074'));assert.ok(!has(r,'R3-024'));assert.ok(!has(r,'R3-052'));
});

test('scored dogs never contribute exposed progress or BUST loss',()=>{
 let s=setup([{faces:[1,2,3,4],filled:[0,1,2,3]}],{score:true});s=G.addDog(s,[2,3]);
 const r=last(act(s,{kind:'bust',risk:.8}));assert.equal(C.facts(r).exposed,0);assert.ok(!has(r,'anchor-cliff-dogwalk'));assert.ok(!has(r,'R3-013'));assert.equal(r.afterBoard.cards[0].scored,true);
});

test('reward received after spending cannot become an original reserve',()=>{
 const s=setup([[1,2,3]],{bones:2,budget:2,yardDice:[]});
 const r=last(act(s,{mode:'playdead',kind:'reward',params:{playdead:'bury'},reward:5,buriedDice:[5],risk:.2}));
 assert.equal(r.afterBoard.bones,5);assert.equal(C.facts(r).reserve,0);assert.ok(!has(r,'R4-044'));assert.ok(has(r,'R4-057'));
});

test('inconsistent frozen spending contract removes budget-based choice',()=>{
 const s=setup([[1,2,3]],{bones:4,budget:2});const r=last(act(s,{filled:[ref(s,0,0)]}));
 assert.ok(has(r,'R4-044'));const bad=copy(r);bad.calculationSnapshot.costPlan.remaining=4;assert.equal(C.facts(bad).budget,null);assert.ok(!has(bad,'R4-044'));
});

test('unranked probability reference never earns a rare-result caption',()=>{
 const s=setup([[1,2]],{dice:1});const r=last(act(s,{filled:[ref(s,0,0)],risk:.99995,probability:null,matched:false}));
 assert.ok(C.facts(r).risk>.99);assert.ok(!has(r,'ZH-024'));
});

test('rare caption verifies actual probability against frozen bucket, not only plan reference',()=>{
 const s=setup([[1,2]],{dice:1});const r=last(act(s,{filled:[ref(s,0,0)],risk:.4}));
 const bad=copy(r);bad.probability=.00001;assert.ok(!has(bad,'ZH-024'),'a mismatched actual probability must not become rarity');
});

test('zero risk remains distinct from missing risk',()=>{
 const pool=[6,6,6,6,6,5,5,5,5,5,4,4,4,4,4,3,3,3,3,2,2,2,1,1];
 const s=setup(Array.from({length:6},(_,i)=>pool.slice(i*4,i*4+4)),{dice:6});
 const zero=choicePlan(s,'normal',{},0);assert.ok(zero.matches.some(x=>x.id==='R3-025'));
 const missing=C.forPlan(G.board(s),'normal',{},{});assert.ok(!missing.matches.some(x=>x.id==='R3-025'));
});

test('ambiguous legacy Dogpile source cannot turn a partial dog into a full-dog source',()=>{
 const s=setup([{faces:[1,2],filled:[0,1]},{faces:[1,3],filled:[0]},[2,4]],{dice:3,legacyDeferred:true});
 const unknown=last(act(s,{mode:'dogpile',kind:'bust',params:{source:'dog',src:1},risk:.6}));
 for(const id of ['approved-dice-or-die','R3-008','R3-091'])assert.ok(!has(unknown,id),id);
 const explicitFull=copy(unknown);explicitFull.sourceRef=ref(s,0,0);assert.ok(has(explicitFull,'approved-dice-or-die'));assert.ok(has(explicitFull,'R3-091'));
 const explicitPartial=copy(unknown);explicitPartial.sourceRef=ref(s,1,0);assert.ok(!has(explicitPartial,'approved-dice-or-die'));assert.ok(!has(explicitPartial,'R3-091'));
 const partialRef=ref(s,1,0);const contradictory=last(act(s,{mode:'dogpile',params:{source:'dog',src:1},sourceRef:ref(s,0,0),emptied:[partialRef],filled:[partialRef,ref(s,1,1),ref(s,2,0)],risk:.3}));
 assert.ok(!has(contradictory,'approved-dice-or-die'),'sourceRef conflicting with real safe removals must not override the replayed source');
});

test('all legacy candidate Dogpile sources full establish the general relation but not a specific source identity',()=>{
 const s=setup([{faces:[1,2],filled:[0,1]},{faces:[1,3],filled:[0,1]},[2,4]],{dice:3,legacyDeferred:true});
 const r=last(act(s,{mode:'dogpile',kind:'bust',params:{source:'dog',src:1},risk:.6}));
 assert.ok(has(r,'approved-dice-or-die'));assert.equal(C.facts(r).dogSource.exact,null);assert.ok(!has(r,'R4-063'));
});

test('physical old die return requires active confirmation tied to the actual source and placement',()=>{
 const s=setup([{faces:[1,2],filled:[0,1]},[2,3]],{dice:3,legacyDeferred:true});const src=ref(s,0,0);
 const r=last(act(s,{mode:'dogpile',params:{source:'dog',src:1},sourceRef:src,emptied:[src],filled:[src,ref(s,1,0),ref(s,1,1)],risk:.3}));
 assert.ok(!has(r,'R4-063'));
 const yes=copy(r);yes.observations={returnedDie:{samePhysicalDie:true,sourceRef:src,placementRef:src}};assert.ok(has(yes,'R4-063'));
 const wrong=copy(yes);wrong.observations.returnedDie.placementRef=ref(s,1,0);assert.ok(!has(wrong,'R4-063'));
});

test('Trot caption follows a real atomic move; manual board similarity does not establish one',()=>{
 const s=setup([{faces:[1,2],filled:[0]},[3,4]]);const moved=G.prepareTrot(s,ref(s,0,0),ref(s,1,0));
 const moment=moved.moments.at(-1);assert.equal(C.forMoment(moment).matches.filter(x=>x.lane==='prelude').length,4);
 const r=last(act(moved,{mode:'trot',filled:[ref(moved,0,0),ref(moved,1,1)],risk:.2}));
 for(const id of ['R3-007','R3-019','R3-093','R4-064'])assert.ok(has(r,id),id);
 const noPrep=copy(r);delete noPrep.actionPrelude;delete noPrep.actionStartBoard;assert.ok(!has(noPrep,'R3-019'));
});

test('Trot same-face move keeps transfer caption but not face-change captions',()=>{
 const s=setup([{faces:[1,2],filled:[0]},[1,4]]);const moved=G.prepareTrot(s,ref(s,0,0),ref(s,1,0));
 const matches=C.forMoment(moved.moments.at(-1)).matches.map(x=>x.id);assert.ok(matches.includes('R3-019'));assert.ok(!matches.includes('R3-007'));assert.ok(!matches.includes('R4-064'));
});

test('Howl five-to-six draw and already-six skip retain different outcomes',()=>{
 let five=setup([[1],[2],[3],[4],[5]],{dice:1});const drawn=G.prepareHowl(five,[6]);
 assert.ok(C.forMoment(drawn.moments.at(-1)).matches.some(x=>x.id==='R4-069'));
 const badLuck=last(act(drawn,{mode:'howl',kind:'bust',risk:.4}));assert.ok(has(badLuck,'R3-077'));assert.ok(!has(badLuck,'R3-075'));assert.equal(badLuck.afterBoard.cards.length,6);
 const six=setup([[1],[2],[3],[4],[5],[6]],{dice:1});const skipped=G.prepareHowl(six);
 const r=last(act(skipped,{mode:'howl',filled:[ref(skipped,0,0)],risk:.2}));assert.ok(has(r,'R3-075'));assert.ok(has(r,'R4-088'));assert.ok(!has(r,'R3-077'));
 const unknown=copy(r);delete unknown.actionPrelude;delete unknown.actionStartBoard;assert.ok(!has(unknown,'R3-075'));
});

test('filling keeps one real record; explicit group confirmation receives its own moment caption',()=>{
 const s=setup([[1],[2]],{dice:1});const filled=act(s,{filled:[ref(s,0,0)],risk:.1});assert.ok(!has(last(filled),'R3-029'));
 assert.equal(filled.cards[0].scored,false);assert.equal(filled.moments.length,0);assert.throws(()=>G.scoreDogs(filled),/所有狗狗/);
 const legacy=setup([{faces:[1],filled:[0]},{faces:[2],filled:[0]}],{dice:1,legacyDeferred:true});
 const scored=G.scoreDogs(legacy);assert.ok(C.forMoment(scored.moments.at(-1)).matches.some(x=>x.id==='R3-029'));assert.equal(scored.yard,legacy.yard);
});

test('Track needs true partial reroll confirmation, not spend or prediction alone',()=>{
 const s=setup([[1,2,3],[4,5]],{bones:3,budget:1});const r=last(act(s,{mode:'track',filled:[ref(s,0,0),ref(s,0,1),ref(s,0,2)],risk:.2}));
 assert.ok(!has(r,'R3-064'));
 const yes=copy(r);yes.observations={trackPartial:{confirmed:true,kept:1,rerolled:2,paidBones:1}};assert.ok(has(yes,'R3-064'));
 for(const kept of [0,3]){const bad=copy(yes);bad.observations.trackPartial.kept=kept;bad.observations.trackPartial.rerolled=3-kept;assert.ok(!has(bad,'R3-064'));}
 const no=copy(yes);no.observations.trackPartial.confirmed=false;assert.ok(!has(no,'R3-064'));
});

test('ordinary one-die last-straw observation is not inferred from BUST alone',()=>{
 const s=setup([[2,3]],{dice:1,yardDice:[6,1]});const r=last(act(s,{kind:'bust',risk:.65}));assert.ok(!has(r,'R3-078'));
 const one=copy(r);one.observations={singleBustFace:1};assert.ok(has(one,'R3-078'));
 const two=copy(r);two.observations={singleBustFace:2};assert.ok(!has(two,'R3-078'));
});

test('Retrieve one-point pre-BUST is distinct from ordinary last straw and spends zero',()=>{
 const s=setup([[2,3]],{bones:3,budget:2,yardDice:[6,1]});
 const r=last(act(s,{mode:'retrieve',kind:'bust',params:{top:1},risk:1,preBust:true,attemptedYardDice:[6,1,1]}));
 assert.ok(has(r,'R4-058'));assert.ok(!has(r,'R3-078'));assert.equal(C.facts(r).spent,0);assert.ok(!has(r,'R4-057'));assert.ok(!has(r,'R4-067'));
});

test('legacy unscored full-card caption retains its scene; an all-filled board remains outside the plan',()=>{
 const s=setup([{faces:[1,2],filled:[0,1]},[3,4]],{dice:2,legacyDeferred:true});assert.ok(choicePlan(s,'normal',{},.3).matches.some(x=>x.id==='R4-056'));
 const full=setup([{faces:[1,2],filled:[0,1]}],{legacyDeferred:true});const invalid=C.forPlan(G.board(full),'normal',{}, {invalid:true,fills:[],bust:0,unknown:0});assert.ok(!invalid.matches.some(x=>x.id==='R4-056'));
});

test('arsenal describes stock even when spending in a low-risk plan',()=>{
 const s=setup([[1,2,3],[4,5,6]],{bones:10,budget:2});const p=choicePlan(s,'normal',{},.1);assert.ok(p.matches.some(x=>x.id==='R4-046'));
});

test('large candidate count from Fetch is not large ordinary dice scale',()=>{
 const s=setup([[1,2,3],[4,5,6]],{dice:2});const r=last(act(s,{mode:'fetch',params:{fetch:1},filled:[ref(s,0,0)],risk:.4}));
 assert.ok(!has(r,'R3-022'),'Fetch/Hunt/Search/Guard candidates must not earn big-mountain comparison');
});

test('held-stock sequence uses adjacent real boards across actions and breaks on intervening correction',()=>{
 let s=setup([[6],[6]],{bones:5,dice:1});
 s=act(s,{buriedDice:[1],risk:.3});
 s=act(s,{mode:'walk',params:{walkExtra:0},buriedDice:[1,1],risk:.3});
 assert.ok(!has(last(s),'approved-next-time',s.records),'two retained reserves are not a three-action sequence');
 s=act(s,{buriedDice:[1],risk:.3});
 assert.ok(has(last(s),'approved-next-time',s.records));
 assert.ok(!has(last(s),'R3-012',s.records),'nothing was lost while bones were being kept');
 let changed=setup([[6],[6]],{bones:5,dice:1});changed=act(changed,{buriedDice:[1],risk:.3});changed=act(changed,{buriedDice:[1],risk:.3});changed=G.amend(changed,{bones:6});changed=act(changed,{buriedDice:[1],risk:.3});
 for(const id of ['approved-next-time','R3-012'])assert.ok(!has(last(changed),id,changed.records),id);
});

test('round-trip manual correction still breaks sequence even if final board returns to same numbers',()=>{
 let s=setup([[6],[6]],{bones:5,dice:1});s=act(s,{buriedDice:[1],risk:.3});s=act(s,{buriedDice:[1],risk:.3});
 s=G.amend(s,{bones:6});s=G.amend(s,{bones:5});s=act(s,{buriedDice:[1],risk:.3});
 for(const id of ['approved-next-time','R3-012'])assert.ok(!has(last(s),id,s.records),'restored numeric equality cannot erase a manual correction: '+id);
});

test('deferring bones earns the costly promise only after at least four exposed dice are actually lost',()=>{
 const loss=initial=>{
  let s=setup([{faces:[1,2,3,4],filled:Array.from({length:initial},(_,i)=>i)},[5,6]],{bones:5,dice:1});
  s=act(s,{filled:[ref(s,0,initial)],risk:.3});
  s=act(s,{mode:'walk',params:{walkExtra:0},filled:[ref(s,1,0)],buriedDice:[1],risk:.3});
  return act(s,{kind:'bust',risk:.7});
 };
 const four=loss(2);assert.equal(C.facts(last(four)).exposed,4);
 assert.ok(has(last(four),'R3-012',four.records));
 assert.equal(C.forRecord(last(four),{history:four.records}).sequence.id,'R3-012');
 const three=loss(1);assert.equal(C.facts(last(three)).exposed,3);
 assert.ok(has(last(three),'approved-next-time',three.records),'the resource sequence itself is still evidenced');
 assert.ok(!has(last(three),'R3-012',three.records));
 const missing=copy(four);missing.records.splice(1,1);
 assert.ok(!has(last(missing),'R3-012',missing.records),'losing progress does not replace missing sequence evidence');
});

test('falling risk after a different action is not normal-dice cutback',()=>{
 let s=setup([[1,2,3],[4,5,6]],{dice:2});s=act(s,{mode:'fetch',kind:'bust',params:{fetch:1},risk:.8});
 s=act(s,{mode:'normal',filled:[ref(s,0,0),ref(s,0,1)],risk:.2});
 assert.ok(!has(last(s),'R3-049',s.records));assert.ok(!has(last(s),'R4-086',s.records));
});

test('shrinking empty space alone cannot explain risk when the yard also changed',()=>{
 let s=setup([[1,2,3,4],[1,2,3,4],[5,5]],{dice:4});
 s=act(s,{filled:[ref(s,0,0),ref(s,0,1),ref(s,0,2)],buriedDice:[6],risk:.2});
 s=act(s,{kind:'bust',risk:.7});
 assert.ok(!has(last(s),'R3-027',s.records),'yard increased as well: do not attribute risk increase only to fewer spots');
});

test('ending uses current scored cards but whole-game claims require from-start qualification',()=>{
 let s=setup([[1],[1],[1],[1],[1],[1]],{dice:1});s=G.beginFullRecording(s);
 for(let i=0;i<4;i++)s=act(s,{mode:'chew',kind:'resource',gain:s.bones+1});
 for(let i=0;i<6;i++){s=act(s,{filled:[ref(s,i,0)],risk:.15});assert.equal(s.cards[i].scored,i===5);}
 s=G.endGame(s);G.valid(s);
 const complete=C.ending(s).map(x=>x.id);for(const id of ['EN-022','R3-098','R3-023','R4-040','R3-082'])assert.ok(complete.includes(id),id);
 const partial=copy(s);partial.recordingFromStart=false;const limited=C.ending(partial).map(x=>x.id);assert.ok(limited.includes('R3-098'));for(const id of ['EN-022','R3-023','R4-040','R3-082'])assert.ok(!limited.includes(id),id);
 const missing=copy(s);missing.records.splice(1,1);for(const id of ['EN-022','R3-023','R4-040','R3-082'])assert.ok(!C.ending(missing).some(x=>x.id===id),'missing history: '+id);
 const unfinished=copy(s);unfinished.cards[5].scored=false;assert.deepEqual(C.ending(unfinished),[]);
});

test('Who Needs Relics requires a complete no-spend game even when its ending bone pool is zero',()=>{
 let s=G.beginFullRecording(setup([[1],[1],[1],[1],[1],[1]],{dice:1}));
 for(let i=0;i<6;i++)s=act(s,{filled:[ref(s,i,0)],risk:.15});
 s=G.endGame(s);assert.equal(s.bones,0);
 assert.ok(C.ending(s).some(x=>x.id==='EN-022'));
 const partial=copy(s);partial.records[0].recordingFromStart=false;
 assert.ok(!C.ending(partial).some(x=>x.id==='EN-022'),'a whole-game claim requires every supporting record');
});

test('a large remaining bone pool cannot hide actual spending from Who Needs Relics',()=>{
 let s=G.beginFullRecording(setup([[1],[1],[1],[1],[1],[1]],{dice:1}));
 for(let i=0;i<4;i++)s=act(s,{mode:'chew',kind:'resource',gain:s.bones+1});
 s=G.amend(s,{actionBones:1});
 for(let i=0;i<6;i++)s=act(s,{filled:[ref(s,i,0)],risk:.15});
 s=G.endGame(s);assert.equal(s.bones,14);
 const endings=C.ending(s).map(x=>x.id);
 assert.ok(endings.includes('R3-082'),'the actual complete history remains usable for a different whole-game claim');
 for(const id of ['EN-022','R3-023','R4-040'])assert.ok(!endings.includes(id),id);
});

test('manual filled first state cannot claim opening success, and qualifier cannot be retrofitted',()=>{
 let s=setup([[1],[2]],{dice:1});s=G.beginFullRecording(s);s=act(s,{filled:[ref(s,0,0)],risk:.2});
 assert.ok(has(last(s),'R3-036',s.records));assert.throws(()=>G.beginFullRecording(s));
 const partial=copy(last(s));partial.recordingFromStart=false;assert.ok(!has(partial,'R3-036',[partial]));
});


test('legacy Dogpile three-participant risk caption requires positive risk, even when source was full',()=>{
 const s=setup([{faces:[1],filled:[0]},[1,1,2,2],[2,3,3,3],[4,4,4,5],[5,5,6,6],[6,1,1,1]],{dice:3,legacyDeferred:true});
 const p=choicePlan(s,'dogpile',{source:'dog',src:1},0);
 assert.ok(p.matches.some(x=>x.id==='approved-dice-or-die'));
 assert.ok(!p.matches.some(x=>x.id==='R4-004'),'original mapping explicitly requires a positive risk to the added participant');
});


test('opening luck stays in history while repeated choices have their own reading',()=>{
 let s=G.beginFullRecording(setup([[1,2,3,4]],{dice:2}));
 s=act(s,{filled:[ref(s,0,0)],risk:.2});
 const opening=C.review(s);
 assert.ok(opening.rows[0].matches.some(x=>x.id==='R3-036'));
 assert.ok(!opening.insights.some(x=>x.group==='first'));
 assert.ok(!opening.sequences.some(x=>x.group==='first'));
 let held=setup([[5,6]],{bones:3,budget:0,dice:1});
 for(let i=0;i<3;i++)held=act(held,{filled:[],buriedDice:[1],risk:.3});
 const reading=C.review(held);
 assert.ok(reading.sequences.some(x=>x.group==='keep-stock'));
 assert.ok(reading.insights.every(x=>x.lane==='choice'));
 assert.ok(reading.sequences.every(x=>x.lane==='sequence'));
});

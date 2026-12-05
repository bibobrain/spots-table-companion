'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const S = require('../assets/journal-strategy.js');
let n=0;
const test=(name,fn)=>{fn();n++;process.stdout.write('ok '+n+' - '+name+'\n');};
const copy=value=>JSON.parse(JSON.stringify(value));
const card=(id,faces,filled,scored=false)=>({id,faces,filled,scored});
const board=(cards=[],yardDice=[],bones=0)=>({cards,yardDice,yard:yardDice.reduce((a,b)=>a+b,0),bones,dice:1});
const cards=[card('dog-1',[1,2,3,4],[true,true,true,false]),card('dog-2',[1,2,3],[true,false,false])];
const before=board(cards,[5],3);
const after=board([card('dog-1',[1,2,3,4],[true,true,true,true]),card('dog-2',[1,2,3],[true,true,false])],[2],2);
function roll({id='r1',mode='normal',risk=.6,kind='fill',params={},b=before,a=after,filled=2,placements=[{dogId:'dog-1',slot:3},{dogId:'dog-2',slot:1}],removals=[],spent=1}={}){
 const fills=[0,0,0,0,0,0];fills[filled]=1-risk;
 return {id,kind,bucket:filled,probability:kind==='bust'?risk:1-risk,actualFilled:kind==='bust'?0:filled,
  calculationSnapshot:{mode,params,distribution:{fills,bust:risk,unknown:0,invalid:false,resource:null}},
  beforeBoard:copy(b),afterBoard:copy(a),placements:kind==='bust'?[]:placements,removals,bonesSpent:spent};
}
const byId=(report,id)=>report.details.find(item=>item.id===id);
function reviewedTitle(item,key){
 assert.equal(item.copyKey,key);
 assert.ok([S.detailCopy[key],...(S.detailVariants[key]||[]).map(row=>row.text)].includes(item.title),item.title);
}
test('known high risk is combined with the actual pre-action exposed dice',()=>{
 const row=byId(S.inspect([roll()]),'risk-exposure-high');assert.equal(row.copyKey,'exposedHigh');assert.equal(row.facts.exposedMin,4);
});
test('zero BUST risk still qualifies as a low-risk exposed plan',()=>{
 const row=byId(S.inspect([roll({risk:0})]),'risk-exposure-low');assert.equal(row.copyKey,'exposedLow');
});
const mixedRiskRecords=()=>[
 roll({id:'loaded-high',risk:.6}),
 roll({id:'loaded-low',risk:.1}),
 roll({id:'bare-high',risk:.6,
  b:board(cards.map(c=>({...c,filled:c.filled.map(()=>false)})),[5],3),
  a:board([card('dog-1',[1,2,3,4],[false,false,false,true]),card('dog-2',[1,2,3],[false,true,false])],[2],2)})
];
test('mixed exposure situations remain distinct while the default view keeps one risk group',()=>{
 const report=S.summarizeDetails(mixedRiskRecords(),{limit:4});
 const risks=report.details.filter(item=>item.group==='risk-context'&&item.kind==='fact');
 assert.deepEqual(risks.map(item=>[item.id,item.copyKey,item.recordIds]),[
  ['risk-exposure-high','exposedHigh',['loaded-high']],
  ['risk-exposure-low','exposedLow',['loaded-low']],
  ['risk-empty-high','emptyHigh',['bare-high']]
 ]);
 assert.equal(report.selected.filter(item=>item.group==='risk-context').length,1);
 assert.deepEqual(report.more.filter(item=>item.group==='risk-context').map(item=>item.id),['choice-risk-protect','choice-empty-risk']);
 const visible=[...report.selected,...report.more].map(item=>item.id);
 assert.equal(new Set(visible).size,visible.length);assert.equal(visible.length+report.hiddenIds.length,report.details.length);
});
test('removing a supporting record removes only its exposure situation and preserves stable IDs',()=>{
 const records=mixedRiskRecords(),snapshot=JSON.stringify(records);
 const original=S.inspect(records).details.filter(item=>item.group==='risk-context'&&item.kind==='fact');
 for(const removed of records){
  const remaining=records.filter(record=>record.id!==removed.id);
  const report=S.summarizeDetails(remaining,{limit:4});
  const risks=report.details.filter(item=>item.group==='risk-context'&&item.kind==='fact');
  assert.deepEqual(risks.map(item=>item.id),original.filter(item=>!item.recordIds.includes(removed.id)).map(item=>item.id));
  assert.ok(risks.every(item=>item.recordIds.length===1 && !item.recordIds.includes(removed.id)));
  assert.equal(report.selected.filter(item=>item.group==='risk-context').length,1);
  assert.equal(report.more.filter(item=>item.group==='risk-context').length,1);
 }
 assert.equal(JSON.stringify(records),snapshot);
 assert.equal(S.inspect([]).details.filter(item=>item.group==='risk-context').length,0);
});
test('unmatched probability removes risk/plan claims while preserving valid recorded transitions',()=>{
 const r=roll({mode:'walk',params:{walkExtra:1}});r.probability=null;const report=S.inspect([r]);
 assert.ok(!report.details.some(item=>item.group==='risk-context'));assert.ok(!byId(report,'extension-plans'));assert.ok(byId(report,'bone-spend'));assert.ok(byId(report,'pack-placement'));
});
test('BUST clearing is never praised as Yard relief or filling a dog',()=>{
 const r=roll({kind:'bust',a:board(cards.map(c=>({...c,filled:c.filled.map(()=>false)})),[],2)});const report=S.inspect([r]);
 assert.ok(!byId(report,'yard-relief'));assert.ok(!byId(report,'dogs-completed'));assert.ok(!byId(report,'yard-edge'));
});
test('unresolved new-card branches do not qualify as completed-risk or extension plans',()=>{
 const r=roll({mode:'walk',params:{walkExtra:1}});r.calculationSnapshot.distribution.fills[2]=.3;r.calculationSnapshot.distribution.unknown=.1;r.probability=.3;
 assert.equal(S.riskOf(r),null);assert.ok(!byId(S.inspect([r]),'extension-plans'));
});
test('negative resource balance change is not confused with reroll spending',()=>{
 const r={kind:'resource',beforeBoard:{bones:8},afterBoard:{bones:5},rewardBones:-3,calculationSnapshot:{mode:'gobble'}};
 assert.ok(!byId(S.inspect([r]),'bone-spend'));assert.ok(!byId(S.inspect([r]),'bone-income'));
});
test('Track spending is counted without claiming whole-batch rerolls',()=>{
 const item=byId(S.inspect([roll({mode:'track'})]),'bone-spend');assert.equal(item.facts.trackCount,1);assert.equal(item.facts.totalBones,'1');assert.ok(!item.basis.includes('整批'));
});
test('Chew 50 to 101 is preserved beyond the old 99 limit',()=>{
 const r={kind:'resource',beforeBoard:{bones:50},afterBoard:{bones:101},rewardBones:51,calculationSnapshot:{mode:'chew'}};
 const item=byId(S.inspect([r]),'bone-income');assert.equal(item.facts.totalBones,'51');assert.equal(item.facts.maxAfter,101);
});
test('income copy changes only at two valid positive income records and reverts after Undo',()=>{
 const one={id:'income-1',kind:'resource',beforeBoard:{bones:0},afterBoard:{bones:1},rewardBones:1,calculationSnapshot:{mode:'beg'}};
 const two={id:'income-2',kind:'resource',beforeBoard:{bones:1},afterBoard:{bones:3},rewardBones:2,calculationSnapshot:{mode:'stay'}};
 const single=byId(S.inspect([one]),'bone-income');reviewedTitle(single,'boneIncome');assert.equal(single.count,1);
 const many=byId(S.inspect([one,two]),'bone-income');reviewedTitle(many,'boneIncomeMany');assert.equal(many.count,2);assert.equal(many.facts.totalBones,'3');
 const costly=[5,4].map((before,i)=>({id:'costly-income-'+i,kind:'reward',beforeBoard:{bones:before},afterBoard:{bones:before-1},
  rewardBones:1,bonesSpent:2,calculationSnapshot:{mode:'playdead'}}));
 const receipts=byId(S.inspect(costly),'bone-income');reviewedTitle(receipts,'boneIncomeMany');assert.equal(receipts.facts.totalBones,'2');
 assert.equal(receipts.count,2);assert.ok(receipts.basis.includes('领取'));assert.ok(!receipts.basis.includes('净赚'));
 const undone=byId(S.inspect([one,two].slice(0,1)),'bone-income');assert.equal(undone.copyKey,'boneIncome');assert.equal(undone.count,1);
 assert.ok(!byId(S.inspect([]),'bone-income'));
});
test('zero, loss, and unverified income records do not trigger the multiple-income title',()=>{
 const one={kind:'resource',beforeBoard:{bones:0},afterBoard:{bones:1},rewardBones:1};
 const zero={kind:'resource',beforeBoard:{bones:1},afterBoard:{bones:1},rewardBones:0};
 const loss={kind:'resource',beforeBoard:{bones:3},afterBoard:{bones:1},rewardBones:-2};
 const invalid={kind:'resource',beforeBoard:{bones:1},afterBoard:{bones:3},rewardBones:99};
 const single=byId(S.inspect([zero,one,loss,invalid]),'bone-income');assert.equal(single.copyKey,'boneIncome');assert.equal(single.count,1);
 assert.ok(!byId(S.inspect([zero,loss,invalid]),'bone-income'));
});
test('detail copy exposes the existing and seven new evidence keys without claiming direct user selection',()=>{
 assert.equal(Object.keys(S.detailCopy).length,22);assert.equal(S.detailCopy.emptyHigh,'轻装上阵');
 assert.equal(S.detailCopy.boneSpend,'Foot the bill');assert.equal(S.detailCopy.yardEdge,'On the nose');assert.equal(S.detailCopy.bonusPlans,'Give paw');assert.equal(S.detailCopy.oldDieReuse,'Hello again');
 for(const key of ['boneNetGain','boneNetLoss','bonesHeldFill','boneStockUsedUp','yardCleared','focusedPlacement','multiDogsCompleted'])assert.ok(S.detailCopy[key]);
 assert.equal(S.inspect([]).copyStatus,'reviewed');assert.equal(byId(S.inspect([roll()]),'risk-exposure-high').copyStatus,'reviewed');
});
test('resource totals remain exact above the Number safe aggregate range',()=>{
 const r={kind:'resource',beforeBoard:{bones:0},afterBoard:{bones:Number.MAX_SAFE_INTEGER},rewardBones:Number.MAX_SAFE_INTEGER};
 assert.equal(byId(S.inspect([r,copy(r)]),'bone-income').facts.totalBones,'18014398509481982');
});
test('dice distribution and completion count actual board transitions, not Score',()=>{
 const report=S.inspect([roll()]);assert.equal(byId(report,'pack-placement').facts.dogsMin,2);
 assert.equal(byId(report,'dogs-completed').facts.completedTransitions,'1');assert.equal(byId(report,'dogs-completed').facts.countsScore,false);
 const bad=roll();bad.afterBoard.cards[0].scored=true;assert.ok(!byId(S.inspect([bad]),'dogs-completed'));
});
test('duplicate or phantom placements do not create placement insights',()=>{
 const r=roll();r.placements=[r.placements[0],r.placements[0]];assert.ok(!byId(S.inspect([r]),'pack-placement'));
 const x=roll();x.afterBoard.cards[1].filled[2]=true;assert.ok(!byId(S.inspect([x]),'dogs-completed'));
});
test('known Yard relief is about net points, and missing faces remain unknown',()=>{
 const r=roll();r.beforeBoard.yardDice=null;r.afterBoard.yardDice=null;
 assert.equal(byId(S.inspect([r]),'yard-relief').facts.netPointsRemoved,'3');assert.ok(!byId(S.inspect([r]),'old-die-reuse'));
});
test('seven-point safe Yard is not relabelled high plan risk',()=>{
 const r=roll({risk:0,a:board(after.cards,[1,6],2)}),report=S.inspect([r]);
 assert.ok(byId(report,'yard-edge'));assert.equal(byId(report,'risk-exposure-low').facts.band,'low');
});
test('Walk stop and continuation copy explicitly describes the selected plan',()=>{
 const r=roll({mode:'walk',params:{walkExtra:0},kind:'bust',a:board([],[],2)});
 const item=byId(S.inspect([r]),'walk-stop-plans');assert.ok(item.basis.includes('方案'));assert.equal(item.facts.executedStageCount,null);
 const x=roll({mode:'run',params:{rounds:3}});assert.ok(byId(S.inspect([x]),'extension-plans').facts.planned);
});
test('Hunt bonus is derived from unscored cards and rejects a stale manual value',()=>{
 const r=roll({mode:'hunt',params:{paws:3}});assert.equal(byId(S.inspect([r]),'bonus-plans').facts.pawsMin,3);
 r.calculationSnapshot.params.paws=8;assert.ok(!byId(S.inspect([r]),'bonus-plans'));
});
test('Beg bonus requires actual matching resource arithmetic',()=>{
 const r={kind:'resource',beforeBoard:before,afterBoard:{...before,bones:7},rewardBones:4,calculationSnapshot:{mode:'beg',params:{paws:3}}};
 assert.ok(byId(S.inspect([r]),'bonus-plans'));r.afterBoard={...before,bones:6};assert.ok(!byId(S.inspect([r]),'bonus-plans'));
});
test('Dogpile Yard reuse requires the real old dice and saved removal',()=>{
 const b=board([card('dog-1',[1],[false])],[2,3],0),a=board([card('dog-1',[1],[true])],[2,1],0);
 const r=roll({mode:'dogpile',params:{source:'yard',src:3},b,a,filled:1,placements:[{dogId:'dog-1',slot:0}],spent:0});
 r.yardBaseDice=[2];r.buriedDice=[1];assert.equal(byId(S.inspect([r]),'old-die-reuse').facts.yardCount,1);
 r.beforeBoard.yardDice=null;assert.ok(!byId(S.inspect([r]),'old-die-reuse'));
});
test('Dogpile dog reuse is anchored to actual removal references',()=>{
 const b=board([card('dog-1',[1,2],[true,false])],[],0),a=board([card('dog-1',[1,2],[false,true])],[],0);
 const r=roll({mode:'dogpile',params:{source:'dog',src:1},b,a,filled:1,placements:[{dogId:'dog-1',slot:1}],removals:[{dogId:'dog-1',slot:0}],spent:0});
 assert.equal(byId(S.inspect([r]),'old-die-reuse').facts.dogCount,1);
 r.calculationSnapshot.params.src=6;assert.ok(!byId(S.inspect([r]),'old-die-reuse'));
});
test('variety counts identified recorded actions without availability or personality claims',()=>{
 const records=['walk','hunt','walk','dig'].map((mode,i)=>roll({mode,id:'r'+i}));
 const item=byId(S.inspect(records),'action-variety');assert.equal(item.facts.modes.length,3);assert.equal(item.facts.opportunitiesObserved,false);
});
test('Undo recomputation and source immutability need no persistent counters',()=>{
 const records=[roll(),roll({id:'r2'})],snapshot=JSON.stringify(records);S.inspect(records);assert.equal(JSON.stringify(records),snapshot);
 assert.equal(byId(S.inspect(records),'bone-spend').count,2);assert.equal(byId(S.inspect(records.slice(0,1)),'bone-spend').count,1);
 assert.equal(S.inspect([]).details.length,0);
});
test('compact selection uses at most five distinct groups and retains expandable details',()=>{
 const report=S.summarizeDetails([roll(),roll({id:'r2',mode:'run',params:{rounds:2}})],{limit:4});
 assert.equal(report.selected.length,4);assert.equal(new Set(report.selected.map(x=>x.group)).size,4);
 assert.equal(report.selected.length+report.more.length+report.hiddenIds.length,report.details.length);
 assert.equal(S.summarizeDetails([roll()],{limit:0}).selected.length,0);
});
test('malformed and sparse fields fail closed',()=>{
 for(const value of [null,{},'bad',[null,[],3,{}]])assert.doesNotThrow(()=>S.inspect(value));
 const r=roll();r.beforeBoard.cards[0].filled=Array(4);assert.ok(!S.inspect([r]).details.some(item=>item.group==='risk-context'));
});

const resourceChange=(id,start,end)=>({id,kind:'resource',beforeBoard:{bones:start},afterBoard:{bones:end},rewardBones:end-start});
function rewardChange(id,start,spent,gain){
 return {id,kind:'reward',beforeBoard:{bones:start},afterBoard:{bones:start-spent+gain},bonesSpent:spent,rewardBones:gain,calculationSnapshot:{mode:'playdead'}};
}
function concentrated(options={}){
 return roll({id:'focused',mode:'retrieve',
  b:board([card('dog-1',[1,2,3],[false,false,false])],[2],3),
  a:board([card('dog-1',[1,2,3],[true,true,false])],[],2),
  placements:[{dogId:'dog-1',slot:0},{dogId:'dog-1',slot:1}],...options});
}
function finishTwo(options={}){
 return roll({id:'two-full',mode:'dogpile',
  b:board([card('dog-1',[1,2],[true,false]),card('dog-2',[3,4],[true,false])],[2],3),
  a:board([card('dog-1',[1,2],[true,true]),card('dog-2',[3,4],[true,true])],[],2),
  placements:[{dogId:'dog-1',slot:1},{dogId:'dog-2',slot:1}],...options});
}
test('net bone changes use after minus before and keep gross receipts separate',()=>{
 const records=[rewardChange('costly',5,3,1),rewardChange('profitable',4,1,3),rewardChange('balanced',3,2,2),resourceChange('resource-loss',8,5)];
 const report=S.inspect(records),gain=byId(report,'bone-net-gain'),loss=byId(report,'bone-net-loss');
 assert.deepEqual(gain.recordIds,['profitable']);assert.equal(gain.facts.netBonesAdded,'2');
 assert.deepEqual(loss.recordIds,['costly','resource-loss']);assert.equal(loss.facts.netBonesRemoved,'5');
 assert.equal(gain.facts.scope,'positive-settlements');assert.equal(loss.facts.scope,'negative-settlements');
 assert.equal(byId(report,'bone-income').facts.totalBones,'6');
 assert.equal(byId(report,'bone-spend').facts.totalBones,'6','negative resource change is not reroll spending');
 assert.ok(!byId(S.inspect([records[2]]),'bone-net-gain'));assert.ok(!byId(S.inspect([records[2]]),'bone-net-loss'));
});
test('net bone sums remain exact across large verified records',()=>{
 const max=Number.MAX_SAFE_INTEGER;
 const report=S.inspect([resourceChange('plus-a',0,max),resourceChange('minus-a',max,0),resourceChange('plus-b',0,max),resourceChange('minus-b',max,0)]);
 assert.equal(byId(report,'bone-net-gain').facts.netBonesAdded,'18014398509481982');
 assert.equal(byId(report,'bone-net-loss').facts.netBonesRemoved,'18014398509481982');
});
test('bone observations reject invalid balances and inconsistent reward arithmetic',()=>{
 const baseline=rewardChange('valid',3,3,0);
 const malformed=[
  {...baseline,bonesSpent:4}, {...baseline,bonesSpent:-1}, {...baseline,bonesSpent:'3'},
  {...baseline,afterBoard:{bones:1}}, {...baseline,rewardBones:NaN},
  {...baseline,beforeBoard:{bones:Number.MAX_SAFE_INTEGER+1}},
  {...baseline,afterBoard:{bones:null}}, {...baseline,calculationSnapshot:{mode:'not-a-mode'}},
  {...resourceChange('bad-resource',1,3),rewardBones:1}
 ];
 for(const record of malformed){
  const report=S.inspect([record]);
  for(const id of ['bone-net-gain','bone-net-loss','bones-held-fill','bone-stock-used-up'])assert.ok(!byId(report,id),id);
 }
});
test('holding bones while filling requires positive stock, no spend and verified placements',()=>{
 const r=roll({id:'saved',a:board(after.cards,[2],3),spent:0}),report=S.inspect([r]);
 const item=byId(report,'bones-held-fill');assert.equal(item.facts.bonesHeldMin,3);assert.equal(item.facts.actualFilled,'2');assert.equal(item.facts.spent,0);
 const none=roll({b:board(cards,[5],0),a:board(after.cards,[2],0),spent:0});
 const empty=roll({b:before,a:before,filled:0,placements:[],spent:0});
 const phantom=copy(r);phantom.placements=[phantom.placements[0],phantom.placements[0]];
 for(const record of [none,empty,roll(),phantom])assert.ok(!byId(S.inspect([record]),'bones-held-fill'));
});
test('using up bones requires real full-stock spending and zero ending stock, including BUST',()=>{
 const safe=roll({id:'all-spent',a:board(after.cards,[2],0),spent:3});
 const bust=roll({id:'bust-all-spent',kind:'bust',a:board(cards.map(c=>({...c,filled:c.filled.map(()=>false)})),[],0),spent:3});
 const item=byId(S.inspect([safe,bust]),'bone-stock-used-up');
 assert.equal(item.count,2);assert.equal(item.facts.totalBones,'6');assert.equal(item.facts.after,0);assert.equal(item.facts.bustCount,1);
 assert.ok(!item.basis.includes('成功'));assert.ok(!item.basis.includes('重掷'));
 const budgetOnly=roll({b:board(cards,[5],5),a:board(after.cards,[2],3),spent:2});
 budgetOnly.calculationSnapshot.bustPlan={budget:2,spent:2,remaining:0};
 const noStock=roll({b:board(cards,[5],0),a:board(after.cards,[2],0),spent:0});
 for(const record of [budgetOnly,noStock,rewardChange('refilled',3,3,1),resourceChange('resource-zero',3,0)])assert.ok(!byId(S.inspect([record]),'bone-stock-used-up'));
});
test('legacy BUST without spending does not fabricate resource facts or yard relief',()=>{
 const r=roll({kind:'bust',a:board(cards.map(c=>({...c,filled:c.filled.map(()=>false)})),[],0)});
 delete r.bonesSpent;
 const report=S.inspect([r]);
 for(const id of ['bone-net-loss','bone-stock-used-up','yard-cleared','focused-placement','multi-dogs-completed'])assert.ok(!byId(report,id));
});
test('yard clearing requires a nonempty known yard, empty result and confirmed non-BUST transition',()=>{
 const r=concentrated(),item=byId(S.inspect([r]),'yard-cleared');
 assert.equal(item.facts.netPointsRemoved,'2');assert.equal(item.facts.after,0);assert.equal(item.facts.countsBust,false);
 const emptyBefore=copy(r);emptyBefore.beforeBoard.yard=0;emptyBefore.beforeBoard.yardDice=[];
 const missing=copy(r);missing.beforeBoard.yardDice=null;
 const contradictory=copy(r);contradictory.afterBoard.yardDice=[1];
 const phantom=copy(r);phantom.afterBoard.cards[0].filled[2]=true;
 const impossibleReward={...copy(r),kind:'reward',rewardBones:0};
 const busted=roll({kind:'bust',a:board(cards.map(c=>({...c,filled:c.filled.map(()=>false)})),[],2)});
 const unknown={kind:'unknown',beforeBoard:{yard:2},afterBoard:{yard:0}};
 for(const record of [emptyBefore,missing,contradictory,phantom,impossibleReward,busted,unknown])assert.ok(!byId(S.inspect([record]),'yard-cleared'));
 assert.ok(byId(S.inspect([missing]),'yard-relief'),'legacy scalar-only relief remains factual without a stronger exact-dice claim');
});
test('two or more dice concentrated on one dog differ from spread placement and one die',()=>{
 const report=S.inspect([concentrated(),roll({id:'spread'})]);
 assert.deepEqual(byId(report,'focused-placement').recordIds,['focused']);
 assert.deepEqual(byId(report,'pack-placement').recordIds,['spread']);
 assert.deepEqual(byId(report,'focused-placement').facts,{diceMin:2,diceMax:2,dogs:1});
 const one=concentrated({filled:1,placements:[{dogId:'dog-1',slot:0}],a:board([card('dog-1',[1,2,3],[true,false,false])],[],2)});
 assert.ok(!byId(S.inspect([one]),'focused-placement'));
 const duplicate=concentrated();duplicate.placements[1]=duplicate.placements[0];
 const mismatch=concentrated();mismatch.actualFilled=3;
 for(const record of [duplicate,mismatch])assert.ok(!byId(S.inspect([record]),'focused-placement'));
});
test('multiple completions require two newly completed dogs with exact automatic or legacy scoring evidence',()=>{
 const item=byId(S.inspect([finishTwo()]),'multi-dogs-completed');
 assert.equal(item.count,1);assert.equal(item.facts.completedTransitions,'2');assert.equal(item.facts.dogsMin,2);assert.equal(item.facts.countsScore,false);
 assert.ok(item.basis.includes('同一次结算中填满'));
 const automatic=finishTwo();automatic.afterBoard.cards.forEach(c=>{c.scored=true;});
 automatic.autoScoredDogIds=automatic.afterBoard.cards.map(c=>c.id);
 assert.equal(byId(S.inspect([automatic]),'multi-dogs-completed').facts.completedTransitions,'2');
 for(const ids of [[],[automatic.autoScoredDogIds[0]],[...automatic.autoScoredDogIds,'phantom']]){
  const forged={...automatic,autoScoredDogIds:ids};assert.ok(!byId(S.inspect([forged]),'multi-dogs-completed'));
 }
 assert.ok(!byId(S.inspect([roll({id:'one-full-a'}),roll({id:'one-full-b'})]),'multi-dogs-completed'),'two separate one-dog completions are not a simultaneous completion');
 const oldFull=finishTwo();oldFull.beforeBoard.cards[1].filled=[true,true];oldFull.placements.pop();oldFull.actualFilled=1;
 assert.ok(!byId(S.inspect([oldFull]),'multi-dogs-completed'));
 for(const change of [r=>{r.afterBoard.cards[0].scored=true;},r=>{r.afterBoard.cards[0].faces[0]=6;},r=>{r.beforeBoard.cards[0].filled=Array(2);}]){
  const r=finishTwo();change(r);assert.ok(!byId(S.inspect([r]),'multi-dogs-completed'));
 }
});
test('unknown boundaries describe only validated completed placements, never future plans',()=>{
 const unknown=finishTwo({id:'known-prefix',kind:'unknown',probability:null});
 const report=S.inspect([unknown]);
 assert.equal(S.riskOf(unknown),null);assert.ok(!report.details.some(item=>item.group==='risk-context'||item.group==='plans'));
 assert.equal(byId(report,'multi-dogs-completed').facts.completedTransitions,'2');
 const missing={kind:'unknown',actualFilled:2,placements:[{dogId:'new-dog',slot:0}],calculationSnapshot:{mode:'walk',params:{walkExtra:1}}};
 for(const id of ['bone-net-gain','bone-net-loss','bones-held-fill','bone-stock-used-up','yard-cleared','focused-placement','multi-dogs-completed'])assert.ok(!byId(S.inspect([missing]),id));
});
test('new detail groups stay compact and recompute correctly after removing a record',()=>{
 const records=[concentrated(),finishTwo(),resourceChange('gain',0,2)],snapshot=JSON.stringify(records);
 const report=S.summarizeDetails(records,{limit:4});
 for(const group of ['bones','yard','placement'])assert.ok(report.selected.filter(item=>item.group===group).length<=1);
 assert.equal(new Set([...report.selected,...report.more].map(item=>item.id)).size+report.hiddenIds.length,report.details.length);
 assert.equal(byId(report,'yard-cleared').count,2);
 const undone=S.summarizeDetails(records.slice(0,1),{limit:4});
 assert.ok(!byId(undone,'multi-dogs-completed'));assert.ok(!byId(undone,'bone-net-gain'));
 assert.equal(byId(undone,'yard-cleared').count,1);assert.equal(JSON.stringify(records),snapshot);
});
test('strategy wording is stable on reopening and reordering and retains its factual basis',()=>{
 const records=[finishTwo(),concentrated(),resourceChange('gain',0,2)];
 const wording=rows=>S.inspect(rows).details.map(({id,title,basis,facts})=>({id,title,basis,facts}));
 assert.deepEqual(wording(copy(records)),wording(records));
 assert.deepEqual(wording([...records].reverse()),wording(records));
 const seen=new Set();
 for(let i=0;i<256;i++)seen.add(byId(S.inspect([finishTwo({id:'title-'+i})]),'multi-dogs-completed').title);
 assert.deepEqual(seen,new Set(['齐头并进','一箭双雕','Bingo']));
});
test('the two-target idiom never appears for three dogs or a mixed two-and-three scope',()=>{
 const two=finishTwo();
 const three=finishTwo({id:'three-full',filled:3,
  b:board([...two.beforeBoard.cards,card('dog-3',[5,6],[true,false])],[2],3),
  a:board([...two.afterBoard.cards,card('dog-3',[5,6],[true,true])],[],2),
  placements:[...two.placements,{dogId:'dog-3',slot:1}]});
 for(let i=0;i<128;i++){
  const r={...three,id:'three-'+i};
  for(const records of [[r],[two,r]]){
   const detail=byId(S.inspect(records),'multi-dogs-completed');
   assert.ok(detail);assert.notEqual(detail.title,'一箭双雕');
   assert.equal(detail.facts.dogsMax,3);assert.equal(detail.facts.countsScore,false);
  }
 }
});
function decision({id='decision',mode='normal',params={},risk=.3,kind='fill',stock=5,budget=2,sourceCards,sourceYard=[2],preRoll=false,gain=3}={}) {
 const initial=board(sourceCards||[card('choice-dog',[1,2,3,4],[true,false,false,false])],sourceYard,stock);
 initial.actionBones=budget;
 const next=copy(initial),placements=[];
 if(kind==='fill'){
  const dog=next.cards.find(c=>!c.scored&&c.filled.some(v=>!v));
  if(dog){const slot=dog.filled.indexOf(false);dog.filled[slot]=true;placements.push({dogId:dog.id,slot});}
 }
 if(kind==='bust'){next.cards.forEach(c=>{if(!c.scored)c.filled=c.filled.map(()=>false);});next.yardDice=[];next.yard=0;}
 const spent=preRoll?0:budget;
 next.bones=stock-spent+(kind==='reward'?gain:0);next.actionBones=0;
 const filled=kind==='reward'?gain:1;
 const r=roll({id,mode,params,risk,kind,b:initial,a:next,filled,placements,spent});
 if(kind==='bust')r.bucket=null;
 if(kind==='reward'){r.rewardBones=gain;r.actualFilled=0;r.placements=[];}
 const need=[0,0,0,0,0,0];initial.cards.forEach(c=>{if(!c.scored)c.faces.forEach((f,i)=>{if(!c.filled[i])need[f-1]++;});});
 Object.assign(r.calculationSnapshot,{bones:budget,boneStock:stock,yard:initial.yard,need,
  costPlan:{poolBefore:stock,budget,declaredSpend:budget,spent,remaining:stock-spent,costPolicy:preRoll?'pre-roll-bust':'declared-action'}});
 return r;
}
const selectedChoices=record=>S.inspect([record]).details.filter(item=>item.kind==='choice').map(({id,title,text,basis,facts})=>({id,title,text,basis,facts}));
const visibleIds=report=>[...report.selected,...report.more].map(item=>item.id);
test('the same declared choice has the same assessment after a safe roll or BUST',()=>{
 for(const budget of [0,2,5]){
  const safe=decision({budget}),bust=decision({budget,kind:'bust'});
  assert.deepEqual(selectedChoices(safe),selectedChoices(bust));
  assert.deepEqual(S.summarize([safe]),S.summarize([bust]));
 }
 const r=decision(),report=S.summarize([r]);
 assert.equal(report.focusId,null);assert.equal(report.key,'details-only');
 assert.equal(report.title,'');assert.equal(report.text,'');
 const reserve=byId(S.inspect([r]),'choice-bones-reserve');
 assert.equal(reserve.headlineEligible,false);
 assert.ok(reserve.basis.includes('本次用 2 根'));assert.ok(reserve.basis.includes('留 3 根'));
});
test('full and nearly full unscored dogs receive different risk context without judging the outcome',()=>{
 const fullCards=[card('full',[1,2],[true,true]),card('open',[3,4],[false,false])];
 const safe=decision({sourceCards:fullCards,risk:.6}),bust=decision({sourceCards:fullCards,risk:.6,kind:'bust'});
 assert.equal(S.summarize([safe]).focusId,null);assert.deepEqual(S.summarize([safe]),S.summarize([bust]));
 assert.equal(byId(S.inspect([safe]),'choice-full-dog-roll').facts.fullDogsMin,1);
 const near=decision({sourceCards:[card('near',[1,2,3],[true,true,false])],risk:.6});
 assert.equal(S.summarize([near]).key,'details-only');assert.ok(byId(S.inspect([near]),'choice-near-full-roll'));
 assert.ok(byId(S.inspect([near]),'choice-bones-reserve'));
 assert.ok(!byId(S.inspect([near]),'choice-full-dog-roll'));
 const loadedNear=decision({sourceCards:[card('near-a',[1,2,3],[true,true,false]),card('near-b',[4,5,6],[true,true,false])],risk:.6});
 assert.equal(S.summarize([loadedNear]).focusId,'choice-risk-loaded','a near-full fact must not displace the supported high-risk caption');
 assert.match(S.summarize([loadedNear]).basis,/2张狗牌只差1格/);
 assert.ok(!visibleIds(S.summarizeDetails([loadedNear],{excludeId:'choice-risk-loaded'})).includes('choice-near-full-roll'),'near-full quantities are already in the main evidence line');
 const scored=decision({sourceCards:[card('full',[1,2],[true,true],true),card('open',[3,4],[false,false])],risk:.6});
 assert.ok(!byId(S.inspect([scored]),'choice-full-dog-roll'));
});
test('mixed risk alone does not claim adaptation to the board',()=>{
 const records=[roll({risk:.1,b:board([],[],0),a:board([],[],0),spent:0}),roll({risk:.8,b:board([],[],0),a:board([],[],0),spent:0})];
 const report=S.summarize(records);
 assert.ok(!/每样来一点|随机应变|有进有退|看情况调整/.test(report.title+report.text));
});
test('bone choice requires consistent separate stock and use, not the old combined number',()=>{
 const missing=decision();delete missing.beforeBoard.actionBones;
 const stale=decision();stale.calculationSnapshot.boneStock=9;
 const contradictory=decision();contradictory.calculationSnapshot.costPlan.remaining=4;
 for(const r of [missing,stale,contradictory])assert.ok(!S.inspect([r]).details.some(item=>item.id.startsWith('choice-bones-')));
});
test('a reward after spending all stock is not mistaken for stock reserved beforehand',()=>{
 const r=decision({mode:'playdead',params:{playdead:'bury'},kind:'reward',stock:2,budget:2,gain:3});
 assert.equal(r.afterBoard.bones,3);
 const report=S.inspect([r]);
 assert.equal(byId(report,'choice-bones-all').facts.reserveMax,0);assert.ok(!byId(report,'choice-bones-reserve'));
 assert.ok(visibleIds(S.summarizeDetails([r])).includes('bone-income'),'gross reward remains distinct from its net balance');
});
test('stop choices cover each recorded continuation control and remain plans after BUST',()=>{
 for(const [mode,params] of [['walk',{walkExtra:0}],['run',{rounds:0}],['chase',{rounds:1}],['rollover',{rolloverExtra:0}]]){
  const safe=decision({mode,params}),bust=decision({mode,params,kind:'bust'});
  assert.ok(byId(S.inspect([safe]),'choice-stop'),mode);assert.deepEqual(selectedChoices(safe),selectedChoices(bust));
 }
 const loaded=decision({mode:'walk',params:{walkExtra:0},sourceCards:[card('near',[1,2,3],[true,true,false])]});
 assert.equal(S.summarize([loaded]).focusId,null);
 assert.match(byId(S.inspect([loaded]),'choice-stop').basis,/其中1次开始时有未计分进度/);
});
test('continuation plans preserve quantities without claiming all batches were executed',()=>{
 for(const [mode,params,word] of [['walk',{walkExtra:1},'再掷1颗'],['run',{rounds:3},'再掷3颗'],['chase',{rounds:3},'第3批'],['rollover',{rolloverExtra:1},'再掷1颗']]){
  const r=decision({mode,params,kind:'bust'}),item=byId(S.inspect([r]),'choice-continue');
  assert.ok(item.basis.includes(word));assert.equal(item.facts.planned,true);
 }
 // This record is a known fill; a different branch requires a new dog card.
 const knownBranch=decision({mode:'walk',params:{walkExtra:1}});knownBranch.calculationSnapshot.distribution.unknown=.1;knownBranch.calculationSnapshot.distribution.fills[1]-=.1;knownBranch.probability-=.1;
 const observed=byId(S.inspect([knownBranch]),'choice-continue');
 assert.ok(observed);assert.equal(observed.facts.planned,true);
 assert.equal(observed.count,1);assert.equal(observed.eligibleCount,1);
 assert.equal(S.riskOf(knownBranch),null,'an observed choice does not resolve the whole-plan risk');
 assert.ok(!byId(S.inspect([knownBranch]),'extension-plans'));
 assert.ok(!S.inspect([knownBranch]).details.some(item=>item.group==='risk-context'));
 const corruptMass=copy(knownBranch);corruptMass.calculationSnapshot.distribution.unknown=.2;
 assert.ok(!byId(S.inspect([corruptMass]),'choice-continue'));
 const wrongBucket=copy(knownBranch);wrongBucket.probability+=.1;
 assert.ok(!byId(S.inspect([wrongBucket]),'choice-continue'));
});
test('Bolt stops require real paws and describe the selected stopping point even after BUST',()=>{
 const params={paws:2,boltSet:5,boltRolls:3};
 const safe=decision({mode:'bolt',params}),bust=decision({mode:'bolt',params,kind:'bust'});
 assert.deepEqual(selectedChoices(safe),selectedChoices(bust));
 const item=byId(S.inspect([bust]),'choice-bolt-stop');assert.ok(item.basis.includes('计划掷3颗'));assert.ok(!item.basis.includes('已经达到'));assert.equal(item.facts.planned,true);
 const invalid=decision({mode:'bolt',params:{paws:2,boltSet:6,boltRolls:3}});assert.ok(!byId(S.inspect([invalid]),'choice-bolt-stop'));
});
test('Dig preparation is distinguished from the final Yard and works on safe and BUST records',()=>{
 const params={paws:2,digSteps:[{index:0,delta:-1}]};
 const safe=decision({mode:'dig',params}),bust=decision({mode:'dig',params,kind:'bust'});safe.yardBaseDice=[1];
 assert.deepEqual(selectedChoices(safe),selectedChoices(bust));assert.ok(byId(S.inspect([safe]),'choice-dig-room'));assert.ok(!byId(S.inspect([safe]),'yard-relief'));
 safe.afterBoard.yard=0;safe.afterBoard.yardDice=[];
 const shown=S.summarizeDetails([safe],{excludeId:'choice-dig-room'});
 assert.ok(visibleIds(shown).includes('yard-cleared'),'final clearance adds information beyond lowering the Yard before rolling');
 const mismatch=copy(safe);mismatch.yardBaseDice=[2];assert.ok(!byId(S.inspect([mismatch]),'choice-dig-room'));
});
test('Dig and Retrieve pre-roll BUSTs do not pretend dice were thrown or declared bones spent',()=>{
 const dig=decision({mode:'dig',params:{paws:2,digSteps:[{index:0,delta:1}]},sourceYard:[5,2],risk:1,kind:'bust',preRoll:true});dig.attemptedYardDice=[6,2];
 const retrieve=decision({mode:'retrieve',params:{top:6},sourceYard:[2],risk:1,kind:'bust',preRoll:true});
 for(const [r,id] of [[dig,'choice-dig-overflow'],[retrieve,'choice-retrieve-overflow']]){
  const report=S.inspect([r]);assert.ok(byId(report,id));assert.equal(S.summarize([r]).focusId,id);
  assert.ok(!report.details.some(item=>item.kind==='choice'&&(item.group==='risk-context'||item.id.startsWith('choice-bones-'))));
 }
 const fits=decision({mode:'retrieve',params:{top:2}});assert.ok(byId(S.inspect([fits]),'choice-retrieve-fill'));
});
test('Play Dead explains the actual selected destination rather than praising its eventual outcome',()=>{
 for(const target of ['bury','place']){
  const safe=decision({mode:'playdead',params:{playdead:target},kind:target==='bury'?'reward':'fill'}),bust=decision({mode:'playdead',params:{playdead:target},kind:'bust'});
  assert.deepEqual(selectedChoices(safe),selectedChoices(bust));
  assert.ok(byId(S.inspect([safe]),'choice-playdead-'+target));
  assert.equal(S.summarize([safe]).focusId,target==='bury'?'choice-playdead-bury':null);
  assert.equal(byId(S.inspect([safe]),'choice-playdead-'+target).headlineEligible,target==='bury');
 }
});
test('Fetch and Guard describe explicit valid preferences, including an unfillable Fetch face',()=>{
 const target=decision({mode:'fetch',params:{fetch:2}});assert.ok(byId(S.inspect([target]),'choice-fetch-target'));
 const unfillable=byId(S.inspect([decision({mode:'fetch',params:{fetch:6}})]),'choice-fetch-target');
 assert.ok(unfillable);assert.equal(unfillable.count,1);assert.equal(unfillable.eligibleCount,1);
 assert.match(unfillable.basis,/对应 0 个空位/);
 for(const fetch of [0,7,-1,'2'])assert.ok(!byId(S.inspect([decision({mode:'fetch',params:{fetch}})]),'choice-fetch-target'));
 for(const threshold of [1,2])assert.ok(byId(S.inspect([decision({mode:'guard',params:{threshold}})]),'choice-guard-small'));
 assert.ok(byId(S.inspect([decision({mode:'guard',params:{threshold:6}})]),'choice-guard-all'));
 assert.ok(!S.inspect([decision({mode:'guard',params:{threshold:0}})]).details.some(item=>item.id.startsWith('choice-guard-')));
});
test('Dogpile choice names the actual available source and does not need a fortunate result',()=>{
 for(const [source,src] of [['yard',2],['dog',1]]){
  const params={source,src},safe=decision({mode:'dogpile',params}),bust=decision({mode:'dogpile',params,kind:'bust'});
  assert.deepEqual(selectedChoices(safe),selectedChoices(bust));assert.ok(byId(S.inspect([safe]),'choice-dogpile-'+source));
 }
 assert.ok(!byId(S.inspect([decision({mode:'dogpile',params:{source:'yard',src:6}})]),'choice-dogpile-yard'));
});
test('resource choice distinguishes empty stock and real Chew arithmetic without guessing history',()=>{
 const empty={...resourceChange('empty',0,1),calculationSnapshot:{mode:'chew',params:{}}};
 const item=byId(S.inspect([empty]),'choice-refill-empty');assert.ok(item);assert.ok(!item.text.includes('已经用完'));
 const chew={...resourceChange('chew',5,11),calculationSnapshot:{mode:'chew',params:{}}};
 assert.equal(S.summarize([chew]).key,'details-only');assert.ok(byId(S.inspect([chew]),'choice-chew-stock'));
 const wrong={...resourceChange('wrong',5,10),calculationSnapshot:{mode:'chew',params:{}}};assert.ok(!byId(S.inspect([wrong]),'choice-chew-stock'));
});
test('display prefers specific evidence and preserves the original facts for reaction guards',()=>{
 const r=decision(),focus=S.summarize([r]).focusId,report=S.summarizeDetails([r],{excludeId:focus});
 const visible=visibleIds(report);assert.ok(!visible.includes(focus));assert.ok(!visible.includes('bone-spend'));assert.ok(!visible.includes('bone-net-loss'));
 assert.ok(byId(report,'bone-spend'));assert.ok(byId(report,'bone-net-loss'));
 const cleared=S.summarizeDetails([concentrated()]);assert.ok(visibleIds(cleared).includes('yard-cleared'));assert.ok(!visibleIds(cleared).includes('yard-relief'));
 const complete=S.summarizeDetails([finishTwo()]);assert.ok(visibleIds(complete).includes('multi-dogs-completed'));assert.ok(!visibleIds(complete).includes('dogs-completed'));
});
test('suppression covers supporting record indices and never erases another record evidence',()=>{
 const current=decision({id:'current'}),legacy=decision({id:'legacy'});delete legacy.beforeBoard.actionBones;
 const partial=S.summarizeDetails([current,legacy],{excludeId:'choice-bones-reserve'});assert.ok(visibleIds(partial).includes('bone-spend'));
 const all=decision({id:'all',budget:5});
 const collectivelyCovered=S.summarizeDetails([current,all]);assert.ok(!visibleIds(collectivelyCovered).includes('bone-spend'));assert.ok(!visibleIds(collectivelyCovered).includes('bone-net-loss'));
 assert.deepEqual(byId(collectivelyCovered,'bone-spend').recordIndices,[0,1]);
});
test('reward net changes remain visible when they add information beyond declared spending',()=>{
 const r=decision({mode:'playdead',params:{playdead:'bury'},kind:'reward',stock:5,budget:4,gain:1});
 const ids=visibleIds(S.summarizeDetails([r],{excludeId:'choice-bones-reserve'}));
 assert.ok(ids.includes('bone-net-loss'));assert.ok(ids.includes('bone-income'));
 assert.equal(S.detailCopy.boneNetLoss,'骨头比之前少了');
});
test('choice focus and display recompute after Undo and stay stable across save and record order',()=>{
 const records=[decision({id:'one'}),decision({id:'two',mode:'playdead',params:{playdead:'bury'},kind:'reward'})];
 const original=JSON.stringify(records),summary=S.summarize(records);
 assert.deepEqual(summary,S.summarize(copy(records)));assert.deepEqual(summary,S.summarize([...records].reverse()));
 assert.equal(summary.focusId,'choice-playdead-bury');assert.equal(S.summarize(records.slice(0,1)).key,'details-only');
 assert.ok(byId(S.inspect(records.slice(0,1)),'choice-bones-reserve'));
 assert.equal(JSON.stringify(records),original);
 const report=S.summarizeDetails(records,{limit:4,excludeId:summary.focusId});assert.ok(report.selected.length<=4);assert.equal(new Set(report.selected.map(item=>item.group)).size,report.selected.length);
});
process.stdout.write('PASS '+n+' supplemental checks\n');

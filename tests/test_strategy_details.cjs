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
 const risks=report.details.filter(item=>item.group==='risk-context');
 assert.deepEqual(risks.map(item=>[item.id,item.copyKey,item.recordIds]),[
  ['risk-exposure-high','exposedHigh',['loaded-high']],
  ['risk-exposure-low','exposedLow',['loaded-low']],
  ['risk-empty-high','emptyHigh',['bare-high']]
 ]);
 assert.equal(report.selected.filter(item=>item.group==='risk-context').length,1);
 assert.deepEqual(report.more.filter(item=>item.group==='risk-context').map(item=>item.copyKey),['exposedLow','emptyHigh']);
 const visible=[...report.selected,...report.more].map(item=>item.id);
 assert.equal(new Set(visible).size,visible.length);assert.equal(visible.length,report.details.length);
});
test('removing a supporting record removes only its exposure situation and preserves stable IDs',()=>{
 const records=mixedRiskRecords(),snapshot=JSON.stringify(records);
 const original=S.inspect(records).details.filter(item=>item.group==='risk-context');
 for(const removed of records){
  const remaining=records.filter(record=>record.id!==removed.id);
  const report=S.summarizeDetails(remaining,{limit:4});
  const risks=report.details.filter(item=>item.group==='risk-context');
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
 assert.equal(report.selected.length+report.more.length,report.details.length);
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
test('multiple completions require at least two newly full unscored dogs in the same record',()=>{
 const item=byId(S.inspect([finishTwo()]),'multi-dogs-completed');
 assert.equal(item.count,1);assert.equal(item.facts.completedTransitions,'2');assert.equal(item.facts.dogsMin,2);assert.equal(item.facts.countsScore,false);
 assert.ok(item.basis.includes('尚未计分'));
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
 assert.equal(new Set([...report.selected,...report.more].map(item=>item.id)).size,report.details.length);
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
process.stdout.write('PASS '+n+' supplemental checks\n');

'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const Game=require('../assets/game-model.js');
const SV=require('../assets/settlement-model.js');
const html=fs.readFileSync(require('node:path').join(__dirname,'../index.html'),'utf8');
let core=html.slice(html.indexOf('function getNeed(){'),html.indexOf('function percent('))+html.slice(html.indexOf('function sumNeed(a)'),html.indexOf('function paintMetric('));
// Exercise the integrated policy tracing; no instrumented substitute solver.
assert.ok(core.includes('traceTrackPolicy'));
const trackSupports=new Map(),context={params:{},Game,SV,PipSettlement:SV,trackSupports,trackSupportCache:trackSupports};vm.createContext(context);vm.runInContext(core,context);
const integratedTrackCache=vm.runInContext('trackSupportCache',context);
const engine={needs:Game.needs,applyDig:Game.applyDig,hist:context.hist,process:context.process,autoGuard:context.autoGuard,trackSupport:(n,y,b)=>trackSupports.get(n.join(',')+'|'+y+'|'+b)||integratedTrackCache.get(n.join(',')+'|'+y+'|'+b)};
const baseParams={paws:0,threshold:0,fetch:0,top:1,rounds:2,walkExtra:1,rolloverExtra:0,digSteps:[],boltRolls:3,source:'none',src:1};
let number=0;
function check(name,run){run();number++;console.log('ok '+number+' - '+name);}
function game(cards,patch={}){let g=Game.newGame(1);cards.forEach(f=>{g=Game.addDog(g,f);});return Game.amend(g,patch);}
function pending(g,options={}){
 const mode=options.mode||'normal',params={...baseParams,...options.params};
 let baseYardDice=g.yardDice===null?null:g.yardDice.slice(),baseYard=g.yard;
 if(baseYardDice){
  if(mode==='rollover')baseYardDice=[];
  else if(mode==='dig')baseYardDice=Game.applyDig(baseYardDice,params.digSteps,params.paws).dice;
  else if(mode==='retrieve'&&!options.firstHit)baseYardDice.push(params.top);
  else if(mode==='dogpile'&&params.source==='yard'){
   const index=baseYardDice.indexOf(params.src);if(index>=0)baseYardDice.splice(index,1);
  }
  baseYard=baseYardDice.reduce((sum,face)=>sum+face,0);
 }
 return {mode,type:'1',before:g,work:Game.board(g),params,baseYard,baseYardDice,buriedDice:[],firstHit:0,reward:false,spent:0,selected:[],d:{invalid:false},...options,params};
}
function ref(g,card,slot){return {dogId:g.cards[card].id,slot};}
function examine(p,work=p.work){return SV.analyze(p,work,engine);}
function prepTrack(p){context.trackDist(Game.needs(p.work),p.baseYard,p.before.bones);}

check('Sprint cannot invent Yard points when its only die was placed',()=>{
 const g=game([[1,2]]),p=pending(g,{mode:'sprint',selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p).yards,[0]);
});
check('a raw two-die endpoint checks the exact chosen faces',()=>{
 const g=game([[1,2]],{dice:2}),p=pending(g,{selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p).yards,[1,3,4,5,6]);
});
check('Walk sequential endpoint does not allow an invented empty Yard',()=>{
 const g=game([[1,2,3]]),p=pending(g,{mode:'walk',type:'2',selected:[ref(g,0,0),ref(g,0,1)]});
 assert.deepEqual(examine(p).yards,[1,2,4,5,6]);
});
check('unknown denotes completion before the next batch, not the final batch',()=>{
 const g=game([[1]]),p=pending(g,{mode:'walk',type:'unknown',selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p).yards,[1,2,3,4,5,6]);
 assert.ok(examine(p).burials.every(dice=>dice.length===1),'the unplayed third die contributes no burial');
 const ordinary=pending(g,{mode:'walk',type:'1',selected:[ref(g,0,0)]});
 assert.deepEqual(examine(ordinary).yards,[4,5,6,7]);
});
check('Chase final placements preserve the sum of the extra buried die',()=>{
 const g=game([[1,2]]),p=pending(g,{mode:'chase',type:'2',selected:[ref(g,0,0),ref(g,0,1)]});
 assert.deepEqual(examine(p).yards,[1,2,3,4,5,6]);
});
check('Roll Over replaces the old Yard rather than adding it twice',()=>{
 const g=game([[1,2]],{yardDice:[2,3]}),p=pending(g,{mode:'rollover',type:'2',params:{buried:2},selected:[ref(g,0,0),ref(g,0,1)]});
 assert.deepEqual(examine(p).yards,[0]);
});
check('Retrieve safe bucket 1 can still require all rerolls after its fixed hit',()=>{
 const g=game([[1,2,3]],{bones:1}),p=pending(g,{mode:'retrieve',type:'1',firstHit:1,selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p).yards,[2,5,6,7]);assert.deepEqual(examine(p).compatibleYards,[]);
 p.spent=1;assert.deepEqual(examine(p).compatibleYards,[2,5,6,7]);
});
check('Retrieve immediate fixed-die BUST consumes no reroll bones',()=>{
 const g=game([[1]],{yardDice:[1,6],bones:2}),p=pending(g,{mode:'retrieve',type:'bust',params:{top:2}});
 assert.equal(examine(p).probabilityCompatible,true);p.spent=2;assert.equal(examine(p).probabilityCompatible,false);
});
check('Retrieve rolled BUST after its fixed hit does not require selecting lost slots',()=>{
 const g=game([[1,2]],{bones:1}),p=pending(g,{mode:'retrieve',type:'bust',firstHit:1,spent:1});
 assert.equal(examine(p).probabilityCompatible,true);
});
check('safe zero is mechanically recordable but has no policy odds when stopping early',()=>{
 const g=game([[1]],{dice:1,bones:1}),p=pending(g,{type:'0'});
 assert.deepEqual(examine(p).yards,[2,3,4,5,6]);assert.deepEqual(examine(p).compatibleYards,[]);
 p.spent=1;assert.deepEqual(examine(p).compatibleYards,[2,3,4,5,6]);
});
check('Howl BUST is checked against the same reroll policy as normal Roll',()=>{
 const g=game([[1]],{yardDice:[1,6],bones:1}),p=pending(g,{mode:'howl',type:'bust'});
 assert.equal(examine(p).probabilityCompatible,false);p.spent=1;assert.equal(examine(p).probabilityCompatible,true);
});
check('unnecessary rerolls after an always-positive raw roll do not inherit plan odds',()=>{
 const g=game([[1,2,3,4],[5,6]],{dice:1,bones:1}),p=pending(g,{spent:1,selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p).yards,[0]);assert.deepEqual(examine(p).compatibleYards,[]);
});
check('Play Dead cannot spend a policy reroll when every burial is already safe',()=>{
 const g=game([[1]],{bones:1}),p=pending(g,{mode:'playdead',reward:true,spent:1,face:1});
 assert.deepEqual(examine(p).yards,[1]);assert.equal(examine(p).probabilityCompatible,false);
});
check('Play Dead can reroll an unsafe burial and then collect a safe face',()=>{
 const g=game([[1]],{yardDice:[2,3],bones:1}),p=pending(g,{mode:'playdead',reward:true,spent:1,face:1});
 assert.deepEqual(examine(p).yards,[6]);assert.equal(examine(p).probabilityCompatible,true);
});
check('Track unavoidable BUST uses zero bones because every policy has the same value',()=>{
 const g=game([[1]],{yardDice:[1,6],bones:1}),p=pending(g,{mode:'track',type:'bust'});prepTrack(p);
 assert.equal(examine(p).probabilityCompatible,true);p.spent=1;assert.equal(examine(p).probabilityCompatible,false);
});
check('Track optimal safe-positive stopping is validated, not merely BUST/zero',()=>{
 const g=game([[1,2,3,4],[5,6]],{bones:1}),p=pending(g,{mode:'track',type:'1',selected:[ref(g,0,0)],buriedDice:[1,1]});prepTrack(p);
 assert.deepEqual(examine(p).yards,[2]);assert.equal(SV.matchesProbability(p,examine(p)),false);
 p.spent=1;assert.equal(SV.matchesProbability(p,examine(p)),true);
 p.buriedDice=[2];assert.equal(SV.matchesBurial(p,examine(p)),false,'equal totals do not replace the two actual buried ones');
 assert.equal(SV.matchesProbability(p,examine(p)),false);
});
check('Dogpile makes the taken old dog die a real vacancy before settlement',()=>{
 let g=game([[1]]);g=Game.toggleSpot(g,g.cards[0].id,0);const work=Game.board(g);work.cards[0].filled[0]=false;
 const p=pending(g,{mode:'dogpile',params:{source:'dog',src:1},selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p,work).yards,[2,3,4,5,6,7]);
});
check('5+ checks actual six placements while leaving the frozen aggregate probability unchanged',()=>{
 const g=game([[1,1,1,1],[1,1]],{dice:6});
 const selected=g.cards.flatMap(c=>c.faces.map((_,slot)=>({dogId:c.id,slot})));
 const p=pending(g,{type:'5+',selected,probability:31/46656});
 assert.deepEqual(examine(p).yards,[0]);assert.equal(p.probability,31/46656);assert.equal(p.selected.length,6);
});
check('an empty Roll Over makes no fictional roll and cannot spend a bone',()=>{
 const g=game([[1]],{bones:1}),p=pending(g,{mode:'rollover',type:'0',baseYard:0,params:{buried:0,rolloverExtra:0}});
 assert.deepEqual(examine(p).compatibleYards,[0]);p.spent=1;assert.deepEqual(examine(p).yards,[0]);assert.deepEqual(examine(p).compatibleYards,[]);
});
check('micro floating-point overshoot is accepted without hiding genuinely invalid probabilities',()=>{
 assert.equal(SV.normalizedProbability(1.0000000000000029),1);assert.equal(SV.normalizedProbability(1.1),null);assert.equal(SV.normalizedProbability(0),null);assert.equal(SV.normalizedProbability(.25),.25);
});
function setCoreBoard(g,params) {
 context.table=g;context.yard=g.yard;context.dice=g.dice;context.bones=g.bones;context.dogs=g.cards.length;
 context.spots=g.cards.map(c=>{const a=[0,0,0,0,0,0];if(!c.scored)c.faces.forEach((f,i)=>{if(!c.filled[i])a[f-1]++;});return a;});
 context.params={...baseParams,...params};
}
check('Dogpile can reopen a complete unscored template by taking its actual die',()=>{
 let g=game([[1]]);g=Game.toggleSpot(g,g.cards[0].id,0);setCoreBoard(g,{source:'dog',src:1});
 assert.equal(context.compute('dogpile').invalid,false);
});
check('Dogpile cannot claim there are no old dice when a dog slot is occupied',()=>{
 let g=game([[1,2]]);g=Game.toggleSpot(g,g.cards[0].id,0);setCoreBoard(g,{source:'none'});
 assert.equal(context.compute('dogpile').invalid,true);
});
check('equal Yard totals cannot substitute different actual buried dice',()=>{
 const g=game([[1,2]],{dice:3});
 const p=pending(g,{selected:[ref(g,0,0)],buriedDice:[3,3],probability:0.2});
 const report=examine(p);
 assert.ok(report.compatibleYards.includes(6));
 assert.equal(SV.matchesBurial(p,report),true);assert.equal(SV.matchesProbability(p,report),true);
 p.buriedDice=[2,4];
 assert.equal(SV.matchesBurial(p,report),false,'a two must fill the still-empty two spot');
 assert.equal(SV.matchesProbability(p,report),false);
 p.buriedDice=[6];assert.equal(SV.matchesBurial(p,report),false,'one die cannot replace the two leftovers');
 assert.equal(p.probability,0.2,'observed faces never replace the frozen result-bucket probability');
});
check('multistage burial masks match direct roll and reroll paths at each actual bone cost',()=>{
 const key=dice=>Array.from(dice).sort((a,b)=>a-b).join(',');
 const scenarios=[
  {g:game([[1,2,3]],{bones:1}),mode:'walk',stages:[2,1]},
  {g:game([[1,2,3,4],[5,6]],{bones:1}),mode:'walk',stages:[2,1]},
  {g:game([[1,2,3]],{bones:1}),mode:'chase',stages:[1,2]}
 ];
 for(const {g,mode,stages} of scenarios){
  const target=Game.needs(g);target[0]--;target[1]--;
  const ends=new Map([[0,new Set()],[1,new Set()]]),seen=new Set();
  function play(stage,need,yard,left,buried){
   const state=[stage,need.join(','),yard,left,key(buried)].join('|');
   if(seen.has(state))return;seen.add(state);
   if(stage===stages.length){
    if(need.every((n,i)=>n===target[i]))ends.get(g.bones-left).add(key(buried));
    return;
   }
   if(need.every(n=>n===0))return;
   let canReroll=false;
   for(const row of engine.hist(stages[stage])){
    const out=engine.process(row.c,need,yard,'normal',{});
    if((out.bust||out.hit===0)&&left>0){canReroll=true;continue;}
    if(!out.bust)play(stage+1,out.need,out.yr,left,buried.concat(out.buriedDice));
   }
   if(canReroll)play(stage,need,yard,left-1,buried);
  }
  play(0,Game.needs(g),g.yard,g.bones,[]);
  for(const spent of [0,1]){
   const p=pending(g,{mode,type:'2',spent,selected:[ref(g,0,0),ref(g,0,1)]});
   assert.deepEqual(examine(p).compatibleBurials.map(key).sort(),[...ends.get(spent)].sort(),mode+' spent '+spent);
  }
 }
});
check('legacy unknown Yard faces allow scalar odds and BUST but block a new safe settlement',()=>{
 const g=game([[1,2]],{yard:4,dice:1});
 assert.equal(g.yardDice,null);setCoreBoard(g,{});
 assert.equal(context.compute('normal').invalid,false);
 const p=pending(g,{selected:[ref(g,0,0)]});
 assert.equal(examine(p).verified,false);assert.match(examine(p).reason,/补录/);
 assert.deepEqual(examine(p).burials,[]);
 assert.equal(examine(pending(g,{type:'bust'})).probabilityCompatible,true);
 assert.deepEqual(examine(pending(g,{type:'resource'})).yards,[4]);
});
check('Roll Over uses the actual old dice count and replaces the old Yard',()=>{
 const g=game([[1,2]],{yardDice:[2,3]});
 const p=pending(g,{mode:'rollover',type:'2',params:{buried:7},selected:[ref(g,0,0),ref(g,0,1)]});
 const used=[],report=SV.analyze(p,p.work,{...engine,hist:n=>{used.push(n);return engine.hist(n);}});
 assert.deepEqual(used,[2],'a stale manual count cannot change the roll');
 assert.deepEqual(report.burials,[[]]);assert.equal(SV.matchesProbability(p,report),true);
 p.baseYardDice=[2,3];p.baseYard=5;assert.match(examine(p).reason,/前置行动/);
});
check('Dogpile removes one real yard die rather than an invented face with the same total',()=>{
 const g=game([[1,2,3]],{yardDice:[2,3]});
 const absent=pending(g,{mode:'dogpile',params:{source:'yard',src:4},selected:[ref(g,0,0)]});
 assert.match(examine(absent).reason,/没有所选/);
 const p=pending(g,{mode:'dogpile',type:'2',params:{source:'yard',src:2},selected:[ref(g,0,0),ref(g,0,1)],buriedDice:[1]});
 assert.deepEqual(p.baseYardDice,[3]);assert.equal(SV.matchesProbability(p,examine(p)),true);
 p.baseYardDice=[1,2];assert.match(examine(p).reason,/前置行动/);
});
check('Dig validates individual changes and an immediate BUST uses no reroll bones',()=>{
 const g=game([[1,2,3,4]],{yardDice:[1,2,3]});
 const p=pending(g,{mode:'dig',params:{paws:2,digSteps:[{index:0,delta:-1},{index:0,delta:1}]},selected:[ref(g,0,0)],buriedDice:[1]});
 assert.deepEqual(p.baseYardDice,[3,3]);assert.equal(SV.matchesProbability(p,examine(p)),true);
 p.baseYardDice=[1,2,3];assert.match(examine(p).reason,/前置行动/,'equal totals do not prove the adjustments');
 const edge=game([[1,2,3]],{yardDice:[3,4],bones:3}),params={paws:1,digSteps:[{index:0,delta:1}]};
 setCoreBoard(edge,params);const d=context.compute('dig');assert.equal(d.bust,1);
 const bust=pending(edge,{mode:'dig',type:'bust',params,spent:0,d});
 assert.equal(SV.analyze(bust,bust.work,{...engine,hist:()=>{throw new Error('Dig must not roll after BUST');}}).probabilityCompatible,true);
 bust.spent=1;assert.equal(examine(bust).probabilityCompatible,false);
});
check('Retrieve keeps a fixed buried die in the base without counting it as another random burial',()=>{
 const g=game([[1,2]],{yardDice:[2]});
 const p=pending(g,{mode:'retrieve',type:'2',params:{top:3},selected:[ref(g,0,0),ref(g,0,1)]});
 assert.deepEqual(p.baseYardDice,[2,3]);
 assert.deepEqual(examine(p).burials,[[]]);assert.equal(SV.matchesProbability(p,examine(p)),true);
 p.buriedDice=[3];assert.equal(SV.matchesBurial(p,examine(p)),false);
});
check('old finite-supply parameters cannot cap new Bones actions or burial rewards',()=>{
 const g=game([[1,2,3,4]],{bones:2});
 setCoreBoard(g,{paws:2,facedown:3,playdead:'bury',supply:0});
 assert.equal(context.compute('beg').resource,5);assert.equal(context.compute('chew').resource,5);
 assert.equal(context.compute('stay').resource,5);assert.equal(context.compute('gobble').resource,5);
 const d=context.compute('playdead');assert.equal(d.fills[0],0);assert.ok(Math.abs(d.fills[5]-1/6)<1e-12);
 const p=pending(g,{mode:'playdead',type:'5+',reward:true,face:5,buriedDice:[5],params:{supply:0},d});
 assert.deepEqual(examine(p).burials,[[5]]);assert.equal(SV.matchesProbability(p,examine(p)),true);
});
check('a calculation without burial faces never fabricates an exact settlement',()=>{
 const g=game([[1,2]]),p=pending(g,{selected:[ref(g,0,0)]});
 const report=SV.analyze(p,p.work,{...engine,process:(...args)=>{
  const {buriedDice,...oldResult}=engine.process(...args);return oldResult;
 }});
 assert.equal(report.verified,false);assert.deepEqual(report.burials,[]);
 assert.equal(SV.matchesProbability(p,report),false);
});
check('Hunt pair enumeration preserves the former subset results and tie order',()=>{
 function formerHunt(counts,need,yard){
  const pool=[],kept=Math.min(2,counts.reduce((sum,n)=>sum+n,0));
  context.chooseSub(counts,subset=>{
   if(subset.reduce((sum,n)=>sum+n,0)===kept)pool.push(context.placement(subset,need,yard));
  });
  return context.best(pool);
 }
 const needs=[
  [0,0,0,0,0,0], [1,1,1,1,1,1], [2,0,1,0,2,1],
  [0,2,1,3,0,1], [24,0,0,0,0,0]
 ];
 // All small roll histograms, plus concentrated and balanced fourteen-die
 // rolls, cover duplicate faces, forced burials, safe matches and tied pairs.
 const rolls=[];
 for(let n=0;n<=6;n++)for(const row of engine.hist(n))rolls.push(row.c);
 rolls.push([14,0,0,0,0,0],[0,0,0,0,0,14],[7,0,0,0,0,7],[3,3,2,2,2,2],[0,4,4,0,3,3]);
 for(const counts of rolls)for(const need of needs)for(const yard of [0,4,7]){
  assert.deepEqual(engine.process(counts,need,yard,'hunt',{}),formerHunt(counts,need,yard),
   JSON.stringify({counts,need,yard}));
 }
 const tied=engine.process([1,1,1,1,1,1],[1,1,1,1,1,1],0,'hunt',{});
 assert.equal(tied.hit,2);assert.equal(tied.yr,0);
 assert.deepEqual(Array.from(tied.need),[1,1,1,1,0,0],
  'equally safe two-fill pairs keep the original first choice: five and six');
});
check('six four-spot dogs use fourteen Hunt dice in both probability and settlement',()=>{
 const g=game(Array.from({length:6},()=>[1,1,1,1])),paws=Game.totalBonus(g);
 assert.equal(paws,12);setCoreBoard(g,{paws});
 const d=context.compute('hunt'),expected=1-(5/6)**14-14*(1/6)*(5/6)**13;
 assert.equal(d.invalid,false);
 assert.ok(Math.abs(d.fills[2]-expected)<1e-12,'two matches follow the fourteen-die binomial probability');
 assert.ok(Math.abs(d.fills.reduce((sum,p)=>sum+p,0)+d.bust+d.unknown-1)<1e-12);
 const p=pending(g,{mode:'hunt',type:'2',params:{paws},selected:[ref(g,0,0),ref(g,0,1)],yardAfter:0,probability:d.fills[2],d});
 const used=[];
 const result=SV.analyze(p,p.work,{...engine,hist:n=>{used.push(n);return engine.hist(n);}});
 assert.deepEqual(used,[14],'settlement must not silently clamp Hunt to twelve dice');
 assert.deepEqual(result.compatibleYards,[0]);
 assert.equal(SV.matchesProbability(p,result),true);
 assert.equal(p.probability,d.fills[2],'endpoint validation retains the frozen probability');
});
check('the extended Hunt limit does not accept oversized or unrelated batches',()=>{
 const g=game([[1,2,3,4]]);
 for(const paws of [-1,13,1.5]){
  const p=pending(g,{mode:'hunt',params:{paws},selected:[ref(g,0,0)]});
  assert.deepEqual(examine(p).yards,[],String(paws));
 }
 const p=pending(g,{before:{...g,dice:13},selected:[ref(g,0,0)]});
 assert.deepEqual(examine(p).yards,[],'ordinary Roll remains limited to twelve dice');
});
check('twelve sequential rolls with repeated faces keep distinct multi-digit states',()=>{
 const d=context.sequenceDist(Array.from({length:12},()=>[1,'normal',{}]),[11,10,0,0,0,0],0,0);
 assert.ok(Math.abs(d.fills[12]-4082/6**12)<1e-15);
});
console.log(number+' settlement integration checks passed');

const E=require('../eng.js'),ev=E.ev;
const F=n=>ev('('+n+')'); const f={};
for(const n of ['freshRun','rebuildStrips','quotaFor','roundSpins','allBets','doSpin','meltReady','afterMath','freeNow','insuranceLeft','interestRate','rollDraft','offerCount','rollCall','takeCall','takeCharm','newStore','storePrice','growOpen','growNow','overkill','rollPoison','canBurn','topCaller','burnDown','autoFreeze','doStakes','hsStake','addBoost','stk','betOptions','loanAmt','luckLevel','superOpen','goSuper','isNuke','fallout','artRound','mullMax','artLeft']) f[n]=F(n);
const POIS=ev('POISONS'),B=ev('POISON_FROM'),CH=ev('CHARMS'),RNG=ev('RNG');
const pr={overclock:7,snowball:7,power_surge:6,lucky_seven:6,last_call:6,middle_man:7,loner:3,full_house:4,corner_store:2,mirror:8,holy_pattern:10,echo_call:6,big_shapes:7,securitron:4,diamond_cut:5,atom_infusion:8,cherry_bomb:7,scatter_caps:5,four_leaf:8,rabbit_foot:10,atom_surplus:6,loaded:5,deadline:7,mulligan:3,comp:2,interest:3,high_roller:8,insurance:5,lucky_cat:2,shrooms:6,pentacle:7};
function play(P,trace){
  const run=f.freshRun();if(P.slot){run.slot=1;run.rules={};run.st=0;run.swaps=0;run.modes=[P.mode||'flip'];run.bank=ev('SLOT_BANK')}E.setRun(run);f.rebuildStrips();const smart=P.smart;
  const val=o=>pr[o.split(':')[0]]*(o.includes(':g')&&!o.includes('gold')?1.6:1)+Math.random()*2;
  const best=a=>P.mid&&RNG.bounded(2)?a[RNG.bounded(a.length)]:smart?a.slice().sort((x,y)=>val(y)-val(x))[0]:a[RNG.bounded(a.length)];
  run.phase='play';f.takeCharm(best(f.rollDraft(f.offerCount())));f.newStore();
  const fav=P.fav||null;let burns=[];
  for(;run.round<P.max;){
    run.phase='play';f.artRound();run.mulls=0;if(P.slot){while(ev('stageDue')())ev('nextStage')();ev('addSwaps')();}run.freeUsed=0;run.freeSpins=0;run.phoenix=false;run.streak=0;run.locks=[];if(!run.leg.third_eye){run._shrooms=0;run._pentacle=0;run.shroomed=[]}
    run.quota=f.quotaFor(run.er);run.spinsLeft=f.roundSpins();run.roundWon=0;run.nukeWon=0;f.rebuildStrips();
    if(run.bank<1)run.bank=5*f.betOptions(run.er)[0];
    for(;;){
      const met=run.bank>=run.quota;
      const want=smart?run.bank-run.quota>=f.quotaFor(run.er+1)*0.7:true;
      if(met&&(run.spinsLeft<=0||want)&&!f.meltReady()){if(P.done)P.done(run);break;}
      if(f.meltReady()){run.melt=0;const o=f.allBets();const bet=P.slot?(global.lastBet||o[0]):o[o.length-1];let nk=false;const X=ev('lockSpin')(bet),w=X.win;(P.lk=P.lk||[]).push([X.bags.length,X.full,X.won.join()]);run.bank+=w;run.roundWon+=w;if(nk)f.fallout(w);continue;}
      if(run.spinsLeft<=0||(run.bank<1&&!f.freeNow())){
        if(f.insuranceLeft()>0){run.insUsed++;run.spinsLeft+=5;run.freeSpins=5;continue}
        if(run.leg.bailout&&run.round-run.bailAt>=5){run.bailAt=run.round;run.spinsLeft=10;run.freeSpins=10;continue}
        if(ev('secondChance()'))continue;
        return {round:run.round,burns:run.burns,run};}
      const o=f.allBets(),free=f.freeNow();let bet=free?o[o.length-1]:(o.filter(b=>run.bank>=b*(smart?6:4)).pop()||o[0]);if(!free)bet=Math.min(bet,run.bank);
      if(P.hs&&!met&&run.spinsLeft<=2&&run.bank>=2){const st=run.bank;run.bank=0;run.spinsLeft--;const s=f.doStakes(st);f.afterMath(s,true);run.bank+=s.win;run.roundWon+=s.win;continue}
      if(!free)run.bank-=bet;else if(f.stk('comp')>run.freeUsed)run.freeUsed++;else run.freeSpins--;
      run.spinsLeft--;run.spinNo++;
      let s=f.doSpin(bet);while(!s.win&&run.mulls<f.mullMax()){run.mulls++;s=f.doSpin(bet)}
      if(s.stages.length)global.big=Math.max(global.big||1,s.stages[s.stages.length-1].cum);f.afterMath(s,false);if(P.slot){run.grid=s.grid;if(!P.norig&&ev('canRig')()){const w=ev('rigAuto')(P.rigskill||0);run._rig=(run._rig||0)+w;}}global.lastBet=bet;if(P.count)P.count(run,s,bet);if(s.sevenPay){run.bank+=s.sevenPay;run.roundWon+=s.sevenPay;run.nukeWon+=s.sevenPay}if(smart)f.autoFreeze(s.end||s.grid);run.bank=Math.min(1e300,run.bank+s.win);run.roundWon+=s.win;if(f.isNuke(s))f.fallout(s.win);if(s.skulls>=3)run.bank=Math.floor(run.bank/2);
    }
    global.L=global.L||{};(L[run.round]=L[run.round]||[]).push([run.quota,run.roundWon,ev('steadyMult()'),global.big||1,run.bank]);global.big=1;f.overkill();run.bank-=run.quota;if(run.px.tax)run.bank=Math.floor(run.bank*(1-run.px.tax));run.bank+=Math.ceil(run.bank*f.interestRate());
    if(trace)trace.push([run.round,run.er,run.quota,run.roundWon,run.bank,f.luckLevel()]);
    run.phase='shop';run.shop={starter:false,rerolls:0};f.newStore();
    if(P.burn&&f.canBurn()&&run.er>=P.burn)f.burnDown(f.topCaller());
    f.takeCharm(best(f.rollDraft(f.offerCount())));
    const calls=f.rollCall();{const pk=smart&&!P.mid?(calls.find(c=>c.c===fav)||(P.art&&calls.filter(c=>f.artLeft(c.c).length).sort((a,b)=>(run.callers[b.c]||0)-(run.callers[a.c]||0))[0])||calls.slice().sort((a,b)=>(run.callers[b.c]||0)-(run.callers[a.c]||0))[0]):calls[RNG.bounded(calls.length)];const L=pk.c?f.artLeft(pk.c):[];f.takeCall(pk,L.length?L[RNG.bounded(L.length)]:null)}
    if(run.round+1>=B&&!P.nopoison&&!P.mid){const p=f.rollPoison();const good={shark:5,rust:3,crack:4,skulls:4,inflation:4,jinx:3,taxman:2,blight:4};POIS[smart?p.sort((a,b)=>good[b]-good[a])[0]:p[0]].go(run.px)}
    if(P.store)for(let k=0;k<40;k++){const slack=f.quotaFor(run.er+1)*.5,g=f.growOpen();if(P.slot){const x=ev('RULE_IDS.filter(ruleOpen)').map(i=>[f.storePrice('rule',i),i]).filter(x=>run.bank-x[0]>=slack)[0];if(x){run.bank-=x[0];ev('breakRule')(x[1]);continue}}if(g&&run.bank-f.storePrice('grow')>=slack){run.bank-=f.storePrice('grow');f.growNow();continue}
      if(!P.nosup){const c=['ROBOT','DIAMOND','CHERRY','ATOM','CAPS','BELL','ACE'].filter(x=>!f.superOpen(x)).map(x=>[f.storePrice('super',x),x]).filter(x=>run.bank-x[0]>=slack).sort((a,b)=>P.nuke?(b[1]==='ATOM')-(a[1]==='ATOM')||a[0]-b[0]:a[0]-b[0])[0];if(c){run.bank-=c[0];run.store.supers++;f.goSuper(c[1]);continue}if(P.nuke&&run.sup.ATOM){const p=f.storePrice('boost','ATOM');if(run.bank-p>=slack){run.bank-=p;run.store.boosts++;f.addBoost('ATOM',1);continue}}}
      const s=run.store;let b=null;s.stock.forEach((o,i)=>{const p=f.storePrice('charm',o),v=val(o)/p;if(!b||v>b.v)b={v,p,i,o}});if(!b||run.bank-b.p<slack)break;run.bank-=b.p;s.buys++;s.stock.splice(b.i,1);f.takeCharm(b.o)}
    run.bank=Math.min(run.bank,ev('carryCap()'));run.round++;run.er++;
  }
  return {round:run.round,burns:run.burns,run};
}
module.exports={play,ev};

const med=a=>a.sort((x,y)=>x-y)[a.length>>1];
module.exports.table=(P,ms)=>{global.L={};P.max=90;const r=[],w=[],n3=[];const t=Date.now();while(Date.now()-t<ms){const x=play(P);r.push(x.round);w.push(x.run.nukeFirst||0);n3.push(x.run.nukes>2)}
 const at=w.filter(Boolean);console.log(' runs',r.length,'win%',(at.length/w.length*100).toFixed(0),'win round',med(at),'3 nukes%',(n3.filter(Boolean).length/n3.length*100).toFixed(0),'ends',med(r),'max',Math.max(...r));
 for(const k of [2,4,6,8,10,11,13,15,18,20,22,25,28,32])if(L[k]&&L[k].length>5)console.log('  r'+k,'debt',med(L[k].map(x=>x[0])).toPrecision(2),'won',med(L[k].map(x=>x[1])).toPrecision(2),'biggest mult',med(L[k].map(x=>x[3])).toPrecision(2));};
if(require.main===module)for(const [n,P] of [['casual',{smart:1,mid:1,store:1,nuke:1}],['good',{smart:1,store:1,art:1,nuke:1}],['random, no store',{smart:0}]]){console.log(n);module.exports.table(P,+process.argv[2]||9000)}

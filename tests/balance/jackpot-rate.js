const E=require('../eng.js'),ev=E.ev;
const F=n=>ev('('+n+')'); const f={};
for(const n of ['freshRun','rebuildStrips','quotaFor','roundSpins','allBets','doSpin','meltReady','afterMath','freeNow','insuranceLeft','interestRate','rollDraft','offerCount','rollCall','takeCall','takeCharm','newStore','storePrice','growOpen','growNow','overkill','rollPoison','canBurn','topCaller','burnDown','autoFreeze','doStakes','hsStake','addBoost','stk','betOptions','loanAmt','luckLevel','superOpen','goSuper','isNuke','fallout','artRound','mullMax','artLeft']) f[n]=F(n);
const POIS=ev('POISONS'),B=ev('POISON_FROM'),CH=ev('CHARMS'),RNG=ev('RNG');
const pr={overclock:7,snowball:7,power_surge:6,lucky_seven:6,last_call:6,middle_man:7,loner:3,full_house:4,corner_store:2,mirror:8,holy_pattern:10,echo_call:6,big_shapes:7,securitron:4,diamond_cut:5,atom_infusion:8,cherry_bomb:7,scatter_caps:5,four_leaf:8,rabbit_foot:10,atom_surplus:6,loaded:5,deadline:7,mulligan:3,comp:2,interest:3,high_roller:8,insurance:5,lucky_cat:2,shrooms:6,pentacle:7};
function play(P,trace){
  const run=f.freshRun();E.setRun(run);f.rebuildStrips();const smart=P.smart;
  const val=o=>P.jk&&({four_leaf:30,rabbit_foot:32,mirror:28,supernova:9})[o.split(':')[0]]||pr[o.split(':')[0]]*(o.includes(':g')&&!o.includes('gold')?1.6:1)+Math.random()*2;
  const best=a=>smart?a.slice().sort((x,y)=>val(y)-val(x))[0]:a[RNG.bounded(a.length)];
  run.phase='play';f.takeCharm(best(f.rollDraft(f.offerCount())));f.newStore();
  const fav=P.fav||null;let burns=[];
  for(;run.round<P.max;){
    run.phase='play';f.artRound();run.mulls=0;run.freeUsed=0;run.freeSpins=0;run.phoenix=false;run.streak=0;run.locks=[];if(!run.leg.third_eye){run._shrooms=0;run._pentacle=0;run.shroomed=[]}
    run.quota=f.quotaFor(run.er);run.spinsLeft=f.roundSpins();run.roundWon=0;run.nukeWon=0;f.rebuildStrips();
    if(run.bank<1)run.bank=5*f.betOptions(run.er)[0];
    for(;;){
      const met=run.bank>=run.quota;
      const want=smart?run.bank-run.quota>=f.quotaFor(run.er+1)*0.7:true;
      if(met&&(run.spinsLeft<=0||want)&&!f.meltReady())break;
      if(f.meltReady()){run.melt=0;const o=f.allBets();const bet=o[o.length-1];let nk=false;const X=ev('lockSpin')(bet),w=X.win;(P.lk=P.lk||[]).push([X.bags.length,X.full,X.won.join()]);run.bank+=w;run.roundWon+=w;if(nk)f.fallout(w);continue;}
      if(run.spinsLeft<=0||(run.bank<1&&!f.freeNow())){
        if(f.insuranceLeft()>0){run.insUsed++;run.spinsLeft+=5;run.freeSpins=5;continue}
        if(run.leg.bailout&&run.round-run.bailAt>=5){run.bailAt=run.round;run.spinsLeft=10;run.freeSpins=10;continue}
        return {round:run.round,burns:run.burns,run};}
      const o=f.allBets(),free=f.freeNow();let bet=free?o[o.length-1]:(o.filter(b=>run.bank>=b*(smart?6:4)).pop()||o[0]);if(!free)bet=Math.min(bet,run.bank);
      if(P.hs&&!met&&run.spinsLeft<=2&&run.bank>=2){const st=run.bank;run.bank=0;run.spinsLeft--;const s=f.doStakes(st);f.afterMath(s,true);run.bank+=s.win;run.roundWon+=s.win;continue}
      if(!free)run.bank-=bet;else if(f.stk('comp')>run.freeUsed)run.freeUsed++;else run.freeSpins--;
      run.spinsLeft--;run.spinNo++;
      let s=f.doSpin(bet);while(!s.win&&run.mulls<f.mullMax()){run.mulls++;s=f.doSpin(bet)}
      (P.log=P.log||{});{const L=P.log[run.round]=P.log[run.round]||{sp:0,j:0,runs:0,sv:0};L.sp++;if(s.jackpot)L.j++;L.full=(L.full||0)+(new Set(s.grid.flat()).size===1)}f.afterMath(s,false);if(s.sevenPay){run.bank+=s.sevenPay;run.roundWon+=s.sevenPay;run.nukeWon+=s.sevenPay}if(smart)f.autoFreeze(s.end||s.grid);run.bank=Math.min(1e300,run.bank+s.win);run.roundWon+=s.win;if(f.isNuke(s))f.fallout(s.win);if(s.skulls>=3)run.bank=Math.floor(run.bank/2);
    }
    {const L=(P.log||{})[run.round];if(L)L.runs++}f.overkill();run.bank-=run.quota;if(run.px.tax)run.bank=Math.floor(run.bank*(1-run.px.tax));run.bank+=Math.ceil(run.bank*f.interestRate());
    if(trace)trace.push([run.round,run.er,run.quota,run.roundWon,run.bank,f.luckLevel()]);
    run.phase='shop';run.shop={starter:false,rerolls:0};f.newStore();
    if(P.burn&&f.canBurn()&&run.er>=P.burn)f.burnDown(f.topCaller());
    f.takeCharm(best(f.rollDraft(f.offerCount())));
    const calls=f.rollCall();{const pk=smart?(calls.find(c=>c.c===fav)||(P.art&&calls.filter(c=>f.artLeft(c.c).length).sort((a,b)=>(run.callers[b.c]||0)-(run.callers[a.c]||0))[0])||calls.slice().sort((a,b)=>(run.callers[b.c]||0)-(run.callers[a.c]||0))[0]):calls[RNG.bounded(calls.length)];const L=pk.c?f.artLeft(pk.c):[];f.takeCall(pk,L.length?L[RNG.bounded(L.length)]:null)}
    if(run.round+1>=B&&!P.nopoison){const p=f.rollPoison();const good={shark:5,rust:3,crack:4,skulls:4,inflation:4,jinx:3,taxman:2,blight:4};POIS[smart?p.sort((a,b)=>good[b]-good[a])[0]:p[0]].go(run.px)}
    if(P.store)for(let k=0;k<60;k++){const slack=f.quotaFor(run.er+1)*.5,g=f.growOpen();if(P.jk){const p=f.storePrice('boost',P.jk);if(run.bank-p>=slack){run.bank-=p;run.store.boosts++;f.addBoost(P.jk,1);continue}}if(g&&run.bank-f.storePrice('grow')>=slack){run.bank-=f.storePrice('grow');f.growNow();continue}
      if(!P.nosup){const c=['ROBOT','DIAMOND','CHERRY','ATOM','CAPS','BELL','ACE'].filter(x=>!f.superOpen(x)).map(x=>[f.storePrice('super',x),x]).filter(x=>run.bank-x[0]>=slack).sort((a,b)=>P.nuke?(b[1]==='ATOM')-(a[1]==='ATOM')||a[0]-b[0]:a[0]-b[0])[0];if(c){run.bank-=c[0];run.store.supers++;f.goSuper(c[1]);continue}if(P.nuke&&run.sup.ATOM){const p=f.storePrice('boost','ATOM');if(run.bank-p>=slack){run.bank-=p;run.store.boosts++;f.addBoost('ATOM',1);continue}}}
      const s=run.store;let b=null;s.stock.forEach((o,i)=>{const p=f.storePrice('charm',o),v=val(o)/p;if(!b||v>b.v)b={v,p,i,o}});if(!b||run.bank-b.p<slack)break;run.bank-=b.p;s.buys++;s.stock.splice(b.i,1);f.takeCharm(b.o)}
    run.bank=Math.min(run.bank,ev('carryCap()'));run.round++;run.er++;
  }
  return {round:run.round,burns:run.burns,run};
}
module.exports={play,ev};

for(const [n,P] of [['random',{smart:0}],['good, ignores art',{smart:1,store:1}],['good, likes art',{smart:1,store:1,art:1}],['diver main',{smart:1,store:1,fav:'diver'}],['guide main',{smart:1,store:1,fav:'guide'}],['arsonist main',{smart:1,store:1,fav:'arsonist'}],['mechanic main',{smart:1,store:1,fav:'mechanic'}],['banker main',{smart:1,store:1,fav:'banker'}],['jackpot bells',{smart:1,store:1,jk:'BELL',fav:'freezer'}],['nuke',{smart:1,store:1,nuke:1,fav:'reactor'}],['burn',{smart:1,store:1,art:1,burn:1}]]){
 P.max=120;const R=[],NK=[],SV=[],LT=[],t=Date.now();while(Date.now()-t<7000){const x=play(P);R.push(x.round);NK.push(x.run.nukes);SV.push(x.run.seven);LT.push(Object.keys(x.run.lights).length)}R.sort((a,b)=>a-b);const pc=(a,k)=>(a.filter(x=>x>=k).length/a.length*100).toFixed(1);
 console.log(n.padEnd(18),'runs',R.length,'10/50/90%:',R[R.length*.1|0],R[R.length>>1],R[R.length*.9|0],'nukes 1/2/3 %',[1,2,3].map(k=>pc(NK,k)).join('/'),'all seven %',pc(SV,1),'lights at end',(LT.reduce((a,b)=>a+b,0)/LT.length).toFixed(1),'| jackpots a round',[6,9,12,15,18,21,25].filter(r=>P.log&&P.log[r]&&P.log[r].runs>8).map(r=>'r'+r+' '+(P.log[r].j/P.log[r].runs).toFixed(2)+' of '+(P.log[r].full/P.log[r].runs).toFixed(1)+' full').join(', '));}

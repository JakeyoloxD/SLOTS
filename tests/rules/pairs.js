const E=require('../eng.js'),ev=E.ev;const issues={};const note=(k,x)=>{(issues[k]=issues[k]||[]).push(x)};
const items=[];
for(const id in ev('CHARMS')){items.push(['charm '+id,r=>{r.charms[id]=(r.charms[id]||0)+2}]);}
for(const f of ['gold','ghost','glass'])items.push(['finish '+f,r=>{r.charms.overclock=(r.charms.overclock||0)+1;r.fin.overclock=Object.assign(r.fin.overclock||{},{[f]:1})}]);
for(const id in ev('LEGENDS'))items.push(['legend '+id,r=>{r.leg[id]=1}]);
for(const id of ev('CALLER_IDS')){items.push(['caller3 '+id,r=>{r.callers[id]=3}]);items.push(['caller5 '+id,r=>{r.callers[id]=5}]);items.push(['burned '+id,r=>{r.perma[id]=5;r.burns=1;r.inferno=60}]);}
for(const id in ev('POISONS'))items.push(['poison '+id,r=>{ev('POISONS')[id].go(r.px)}]);
for(const id in ev('GIFTS'))items.push(['gift '+id,r=>{r.phase='shop';ev('GIFTS')[id].go();r.phase='play'}]);
[[1],[2],[3]].forEach(([g])=>items.push(['grid '+g,r=>{const G=ev('GROW')[g-1];if(g<=r.grown)return;r.grown=g;r.cols=G.c;r.rows=G.r}]));
for(const id of ev('SUPER_ORDER'))items.push(['super '+id,r=>{r.sup[id]=1}]);items.push(['after a nuke',r=>{r.sup.ATOM=1;ev('fallout')(100)}],['shroomed',r=>{r.shroomed=['BELL','CHERRY']}]);
for(const s of ev('SLOT_IDS'))for(const a of ev('ARTISTS'))items.push([s+' '+a,r=>{r.paint[s]=a;r.tide=1;r.vines=[[0,1]];r.burning=[[1,1]];r.pulls=4}]);
for(const m in ev('MIXES'))items.push(['mix '+m,r=>{const [a,b]=m.split('+');r.paint={scene:a,frame:a,reels:b,sound:b}}]);items.push(['jackpots used',r=>{r.jk={BELL:1,ROBOT:1};r.lights={BELL:1}}],['pearls',r=>{r.callers.diver=5;r.pearls=30}]);
items.push(['heat',r=>{r.heat=5}],['locks',r=>{r.px.broken=r.px.broken.filter(b=>b[1]!==0);r.locks=[{c:0,r:0,s:'ROBOT',left:3},{c:1,r:0,s:'ROBOT',left:3}]}],['streak',r=>{r.streak=6}],['over',r=>{r.over=4}],['rich',r=>{r.bank=1e9}],['fed',r=>{r.fed=300}]);
const valid=new Set(Object.keys(ev('SY')));let combos=0,spins=0;
function run(list,n){const r=ev('freshRun()');E.setRun(r);r.phase='play';r.quota=1000;r.round=r.er=9;r.shop={starter:false,rerolls:0};const name=list.map(x=>x[0]).join(' + ');
 try{list.forEach(x=>x[1](r));ev('rebuildStrips()');ev('checkFusions()');ev('newStore()');
  for(let i=0;i<n;i++){spins++;r.spinNo++;const lk=r.locks.map(l=>({...l}));
   for(const [k,f] of [['spin',()=>ev('doSpin(25)')],['melt',()=>ev('meltSpin(25)')],['stakes',()=>ev('doStakes(1000)')]]){
    if(k==='melt'&&i%4||k==='stakes'&&i%3)continue;const s=f();
    if(!Number.isFinite(s.win)||!Number.isInteger(s.win)||s.win<0)note('bad win '+k,name+' '+s.win);
    const [C,R]=[r.cols,r.rows];if(s.grid.length!==C||s.grid.some(c=>c.length!==R))note('bad grid',name);
    s.grid.forEach(c=>c.forEach(x=>{if(!valid.has(x))note('bad symbol',name+' '+x)}));
    if(k==='spin'){lk.forEach(l=>{if(s.grid[l.c][l.r]!==l.s)note('lock moved',name)});r.px.broken.forEach(b=>{if(s.grid[b[0]][b[1]]!=='BROKEN')note('crack healed',name)});
     const g=s.raw.map(c=>c.slice());s.steps.forEach(q=>q.cells.forEach(x=>{g[x.c][x.r]=x.s}));if(JSON.stringify(g)!==JSON.stringify(s.grid))note('animation ends on a different grid',name)}
    s.wins.forEach(w=>{if(w.kind!=='scatter'&&w.cells.some(m=>s.grid[m.reel][m.row]!==w.symbol))note('shape does not match',name+' '+w.label);if(w.kind==='line'){const p=ev('patternsFor')(...([r.cols,r.rows]));if(!p.some(q=>q.name===w.label&&(q.cells.length===w.cells.length||(q.jack&&w.cells.length===q.cells.length-r.px.broken.length)))||w.cells.length<3)note('paid without a shape',name)}else if(!['echo','arc'].includes(w.kind))note('paid without a shape',name+w.kind);if(ev('SY')[w.symbol].dead)note('dead paid',name)});
    if(s.stages.length){const extra=(s.casc||[]).reduce((a,x)=>a+x.res.win,0),t=s.base*s.stages[s.stages.length-1].cum+extra;if(Math.abs(t-s.win)>s.wins.length*1.01+t*1e-9)note('stages != payout',name+' '+t+' '+s.win)}
    (s.casc||[]).forEach(x=>{lk.forEach(l=>{if(x.grid[l.c][l.r]!==l.s)note('lock moved in a bubble',name)});r.px.broken.forEach(b=>{if(x.grid[b[0]][b[1]]!=='BROKEN')note('crack healed in a bubble',name)});x.res.wins.forEach(w=>{if(w.cells.some(m=>x.grid[m.reel][m.row]!==w.symbol)||w.cells.length<3)note('bubble shape wrong',name)})});
    if(k!=='stakes'){const j=s.wins.filter(w=>w.label==='JACKPOT'&&w.kind==='line');if(j.length>1)note('two jackpots',name)}
    if(k==='spin')ev('afterMath')(s,false),ev('autoFreeze')(s.grid);}
   if(new Set(r.locks.map(l=>l.c+','+l.r)).size!==r.locks.length||r.locks.filter(l=>!l.coral).length>Math.max(2,ev('maxLocks()')))note('lock count',name+' '+r.locks.length);}
  const j=JSON.stringify(r);if(/null/.test(j.replace(/"(selected|callSel|poison|poisonSel|shop|store|grid|call|don)":null/g,'')))note('null in save',name);
  for(const q of ['quotaFor(run.er+1)','roundSpins()','carryCap()','interestRate()','hsUnit()','luckLevel()',"storePrice('grow')","storePrice('charm',run.store.stock[0])"]){const v=ev(q);if(!Number.isFinite(v)||v<0)note('bad '+q,name+' '+v)}
 }catch(e){note('CRASH '+e.message,name)}combos++;}
for(let i=0;i<items.length;i++){run([items[i]],60);for(let j=i+1;j<items.length;j++)run([items[i],items[j]],12);}
for(let k=0;k<6000;k++){const l=[];for(let i=0;i<5+Math.random()*12;i++)l.push(items[Math.random()*items.length|0]);run(l,15);}
console.log('features',items.length,'combos',combos,'spins',spins);for(const k in issues)console.log('ISSUE',k,issues[k].length,'e.g.',issues[k].slice(0,3).join(' | '));
// extremes
const r=ev('freshRun()');E.setRun(r);for(const e of [50,100,150,200,400]){r.er=r.round=e;const q=ev('quotaFor(run.er)'),b=ev('allBets()');console.log('er',e,'debt',q,'bets',b.slice(-1)[0])}

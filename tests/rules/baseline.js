// Freezes what was authored by hand: symbols and their evolutions, every card, caller, part and price, and what 600 fixed grids pay.
// A change to looks must never change this file's answer. After an approved rule change:  node tests/rules/baseline.js --update
const fs=require('fs'),path=require('path'),{ev,setRun}=require('../eng.js'),F=path.join(__dirname,'../fixtures/baseline.json');
const plain=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,typeof v==='function'?undefined:v]));
const cp=s=>[...s].map(c=>c.codePointAt(0).toString(16)).join(' ');
const fresh=o=>{ const r=ev('freshRun()'); Object.assign(r,o||{}); setRun(r); ev('rebuildStrips()'); return r; }; fresh();
const out={};
out.symbols=ev('ORDER').map(id=>({id,base:ev('SY')[id].base,baseCode:cp(ev('SY')[id].base),name:ev('SY')[id].name,does:ev('SY')[id].does,evolved:ev('SUPER')[id].e,evolvedCode:cp(ev('SUPER')[id].e),evolvedName:ev('SUPER')[id].name,power:ev('SUPER')[id].power,cost:ev('SUPER')[id].cost,value:ev('SYMVAL')[id],perReel:ev('BASE_COUNTS')[id]}));
for(const k of ['CHARMS','LEGENDS','PAIRS','MIXES','WORK','CABS','GROW','FIRES','BET_TIERS','BURN_PTS','FINISH']) out[k]=ev(k);
out.CALLERS=Object.fromEntries(ev('CALLER_IDS').map(k=>[k,Object.assign(plain(ev('CALLERS')[k]),{levels:[1,2,3,4,5].map(L=>ev('CALLERS')[k].gain(L))})]));
out.POISONS=Object.fromEntries(Object.entries(ev('POISONS')).map(([k,v])=>[k,plain(v)]));
out.stacks=Object.fromEntries(ev('CHARM_IDS.filter(i=>!CHARMS[i].slot)').map(k=>[k,[1,2,3,5].map(n=>ev('STACK')[k](n))]));
out.numbers=Object.fromEntries(['START_BANK','BASE_SPINS','ACE_COPY','MUTATE','BLAST','SUPER_VAL','NUKE_PAY','CARRY','LIVES','PEARL_MAX','POISON_FROM','SUPER_FROM','SUPER_BUYS','NUKE_NEEDS','NUKE_COOL','HOLD','STOKE','LOCK_PULLS','BAG_NEED','BAG_WAYS','BAG_K','BAG_RATE','PRIZES','GRAND_X','MAX_SHARE'].map(k=>[k,ev(k)]));
out.debt=Array.from({length:40},(_,i)=>ev('quotaFor('+(i+1)+')')); fresh({burns:3}); out.debtAfter3Burns=Array.from({length:20},(_,i)=>ev('quotaFor('+(i+1)+')')); fresh();
out.shapes=Object.fromEntries([[5,3],[5,4],[6,4],[6,5]].map(d=>[d.join('x'),ev('patternsFor')(...d).map(p=>p.name+':'+p.mult+':'+p.mask)]));
// fixed grids from a small seeded generator, through many builds. No live randomness is involved
let s=12345; const rnd=n=>{ s=(s*1103515245+12345)&0x7fffffff; return (s>>8)%n; }, O=ev('ORDER'), C=ev('CHARM_IDS.filter(i=>!CHARMS[i].slot)').filter(k=>k!=='mirror'), A=ev('ARTISTS'), SL=ev('SLOT_IDS'); out.pays=[];
for(let i=0;i<600;i++){ const [c,r]=[[5,3],[5,4],[6,4],[6,5]][i%4], few=O.slice(rnd(4),rnd(4)+4), o={cols:c,rows:r,charms:{},spinNo:rnd(30),spinsLeft:rnd(6),bank:100,quota:rnd(2)?50:5000,streak:rnd(6),heat:rnd(4),pearls:rnd(20),tide:rnd(3),pulls:rnd(6),over:rnd(3),nukes:rnd(3),seven:rnd(2),inferno:rnd(3)?1:7,callers:{},paint:{},sup:{},leg:{},fed:rnd(80)};
  for(let k=rnd(5);k>0;k--) o.charms[C[rnd(C.length)]]=1+rnd(3); for(const x of ['reactor','arsonist','banker','diver','guide']) if(!rnd(3)) o.callers[x]=1+rnd(5); for(const x of SL) if(!rnd(3)) o.paint[x]=A[rnd(4)]; if(!rnd(3)) o.sup[O[rnd(7)]]=1; if(!rnd(5)) o.leg[Object.keys(ev('LEGENDS'))[rnd(7)]]=1;
  fresh(o); global.__g=Array.from({length:c},()=>Array.from({length:r},()=>few[rnd(few.length)]||'BELL')); const x=ev('score(__g,10,{})'); out.pays.push([x.win,x.wins.length,x.stages.map(f=>f.label).join(' ')]); }
const txt=JSON.stringify(out,null,1);
if(process.argv[2]==='--update'){ fs.writeFileSync(F,txt); console.log('baseline saved'); process.exit(0); }
const was=JSON.parse(fs.readFileSync(F,'utf8')), now=JSON.parse(txt); let bad=0;
const cmp=(a,b,at)=>{ if(a&&b&&typeof a==='object'&&typeof b==='object'){ new Set(Object.keys(a).concat(Object.keys(b))).forEach(k=>cmp(a[k],b[k],at+'.'+k)); return; } if(a!==b&&++bad<=12) console.log('FAIL',at,'was',a,'now',b); }; cmp(was,now,'');
console.log('baseline: '+out.symbols.length+' symbols, '+Object.keys(out.CHARMS).length+' charms, '+Object.keys(out.CALLERS).length+' callers, '+out.pays.length+' fixed pays ('+out.pays.filter(x=>x[0]).length+' winning). failed '+bad);

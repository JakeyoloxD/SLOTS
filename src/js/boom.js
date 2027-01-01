// ---------- TNT: in Zen, the shapes you make on the open board leave something behind, and symbols react when they get blown up ----------
// run.boom, run.reacts and run.rain are the playground's switches. Missing means the first two are on and the rain is off.
const BOOM={RKTR:{e:'🚀',name:'Rocket',does:'Clears a whole row or a whole column. You find out which when it goes'},RKTC:{e:'🚀',name:'Rocket',does:'Clears a whole row or a whole column. You find out which when it goes'},TNT:{e:'🧨',name:'TNT',does:'Blows up everything touching it'},BOMB:{e:'🎆',name:'Fireworks',does:'Blows up everything within two spaces'},RAINBOW:{e:'🌈',name:'Rainbow',does:'Wipes out every copy of the most common symbol'}};
const BOOM_IDS=Object.keys(BOOM); BOOM_IDS.forEach(k=>{ SY[k]=Object.assign({dead:true},BOOM[k],{does:BOOM[k].does+'. Tap it on the open board, or set it off with a match or another blast'}); });
const MAKES={HOR4:'RKTR',VER4:'RKTC',DIAG4:'RKT',ZIG:'TNT',ZAG:'TNT',CROSS:'TNT',HOR5:'BOMB',HOR6:'BOMB',VER5:'BOMB',DIAG5:'BOMB',BLOCK:'BOMB',ABOVE:'RAINBOW',BELOW:'RAINBOW',EYE:'RAINBOW',FRAME:'RAINBOW',X:'RAINBOW',JACKPOT:'RAINBOW'};
const BOOM_WILD=18, BOOM_LINKS=24, BOOM_REACTS=12, RAIN=12, BOOM_PAY=.35, BOT_TURN=.15;      // reactions and new TNT stop after link 18, and link 24 ends it in one big blast
// a chain gets a bigger name the longer it runs
const CHAIN_NAMES=[[2,'DOUBLE'],[3,'TRIPLE'],[4,'ON A ROLL'],[5,'HEATING UP'],[6,'ON FIRE'],[8,'BLAZING'],[10,'UNSTOPPABLE'],[12,'LEGENDARY'],[15,'OUT OF THIS WORLD'],[18,'GODLIKE'],[21,'THE HOUSE IS SHAKING']], CHAIN_BIG=[5,8,10,12,15,18,21,24];
const chainName=n=>{ let t='CHAIN'; CHAIN_NAMES.forEach(x=>{ if(n>=x[0]) t=x[1]; }); return t+' ×'+n; }, chainHeat=n=>n>=18?5:n>=12?4:n>=8?3:n>=5?2:n>=3?1:0;
const boomOn=()=>!!(run&&run.zen&&run.boom!==0), reactsOn=()=>boomOn()&&run.reacts!==0, rainOn=()=>boomOn()&&!!run.rain;
const anyBoom=()=>BOOM_IDS[[0,1,2,2,3,4][RNG.bounded(6)]];
// whatever is sitting on the board stays put while the reels spin behind it
function boomHold(){ if(!boomOn()||!run.grid) return; const at=(c,r,s)=>{ if(!isLocked(c,r)) run.locks.push({c,r,s,left:99,coral:1,boom:1}); }; run.grid.forEach((col,c)=>col.forEach((s,r)=>{ if(BOOM[s]&&c<run.cols&&r<run.rows) at(c,r,s); })); if(rainOn()) for(let i=0;i<2;i++) at(RNG.bounded(run.cols),RNG.bounded(run.rows),anyBoom()); }
// a Lockdown takes over the whole board, but TNT that no 💰 landed on is still there afterwards
function boomKeep(res){ if(boomOn()&&run.grid&&run.grid.length===res.grid.length) boomsOn(run.grid).forEach(([c,r])=>{ if(r<res.grid[c].length&&!res.bags.some(b=>b.c===c&&b.r===r)) res.grid[c][r]=run.grid[c][r]; }); }
function boomFree(){ run.locks=run.locks.filter(l=>!l.boom); }
function boomArea(g,k,p){
  const C=g.length,R=g[0].length,out=[], rad=k==='TNT'?1:k==='BOMB'?2:0; if(k==='RAINBOW'){ const t=commonest(g.map(c=>c.filter(Boolean))); g.forEach((col,c)=>col.forEach((s,r)=>{ if(s===t) out.push([c,r]); })); return out; }
  for(let c=0;c<C;c++) for(let r=0;r<R;r++) if((c!==p[0]||r!==p[1])&&(k==='RKTR'?r===p[1]:k==='RKTC'?c===p[0]:Math.max(Math.abs(c-p[0]),Math.abs(r-p[1]))<=rad)) out.push([c,r]);
  return out.sort((a,b)=>Math.hypot(a[0]-p[0],a[1]-p[1])-Math.hypot(b[0]-p[0],b[1]-p[1])); }
// two pushed together
function boomPair(a,b){ const S=[a,b], rk=S.filter(k=>k==='RKTR'||k==='RKTC').length, rain=S.filter(k=>k==='RAINBOW').length; return rain===2?'ALL':rain?'TURN':rk===2?'PLUS':rk?'WIDE':S.includes('BOMB')?'HUGE':'BIG'; }
// Falling symbols lean towards matching the one below or beside them, less and less as a chain goes on, so a good bang tends to lead somewhere
const HELP=.5, HELP_LESS=.04;
function boomDrop(g,link){
  const from=[], moved=[], x=g.map((col,c)=>{ const free=col.map((_,r)=>r).filter(r=>col[r]===null||!fixedCell(g,c,r)), keep=free.filter(r=>col[r]!==null), n=free.length-keep.length, out=col.slice(); from[c]=col.map((_,r)=>r); free.forEach((r,i)=>{ if(i<n){ out[r]=rainOn()&&RNG.bounded(RAIN)===0?anyBoom():rollSym(); from[c][r]=r-n; } else{ out[r]=col[keep[i-n]]; from[c][r]=keep[i-n]; } if(from[c][r]!==r) moved.push([c,r]); }); return out; });
  const help=HELP+(rainOn()?.06:0)-HELP_LESS*link; for(let c=0;c<x.length;c++) for(let r=x[c].length-1;r>=0;r--) if(from[c][r]<0&&!BOOM[x[c][r]]&&RNG.chance(help)){ const L=[x[c][r+1],c?x[c-1][r]:null,x[c+1]&&from[c+1][r]>=0?x[c+1][r]:null].filter(k=>k&&!dead(k)); if(L.length) x[c][r]=L[RNG.bounded(L.length)]; }
  return {g:x,from,moved}; }
// Everything one move sets off, worked out to the end as a list of things to show. start: {moved} after a move, {lit} for TNT that was tapped, {pair} for two pushed together
// One move is worked out a link at a time, so moves made while it is going off can join in between links
function boomBegin(b,start,m){ return {g:b.map(c=>c.slice()),mv:start.moved||[],q:(start.lit||[]).slice(),pair:start.pair||null,m,link:1,win:0,made:0,blasts:0,over:false}; }
function boomStep(S){
  let g=S.g, mv=S.mv, win=0; const q=S.q, link=S.link, ev=[], C=g.length,R=g[0].length, unit=RIG_K[S.m]*1.72*pullWorth()*10, key=p=>p[0]+','+p[1], at=p=>g[p[0]]&&g[p[0]][p[1]], put=(p,s)=>{ g[p[0]][p[1]]=s; }, snap=()=>g.map(c=>c.slice());
  const changed=[], ok=p=>{ const s=at(p); return s&&!fixedCell(g,p[0],p[1]); }, val=s=>(SYMVAL[s]||1.5)*supK(s)*unit*BOOM_PAY*link, near=(p,d)=>[[1,0],[-1,0],[0,1],[0,-1]].concat(d?[[1,1],[-1,1],[1,-1],[-1,-1]]:[]).map(x=>[p[0]+x[0],p[1]+x[1]]).filter(x=>at(x)), mix=(L,E)=>{ const S=shuffle(L.map(at)); if(L.length>1&&L.some((x,i)=>at(x)!==S[i])) L.forEach((x,i)=>{ put(x,S[i]); E.turned.push(x); changed.push(x); }); }, emit=e=>{ e.link=link; e.g=snap(); if(e.pay) e.pay=payUp(e.pay); win+=e.pay||0; ev.push(e); };
  {
    const wild=link<=BOOM_WILD, fresh=new Set(); let busyLink=false, reacted=0, todo=[];
    // one symbol gets blown up. TNT lights instead, and ♠️ turns into whatever hit it
    const hit=(p,by,E)=>{ if(!ok(p)) return; const s=at(p); if(BOOM[s]){ if(!fresh.has(key(p))) q.push(p); return; } if(s==='ACE'&&wild&&reactsOn()&&by!=='ACE'){ put(p,by); fresh.add(key(p)); changed.push(p); E.copied=(E.copied||[]).concat([p]); if(sup('ACE')){ const x=shuffle(near(p).filter(x=>ok(x)&&!BOOM[at(x)]&&at(x)!==by))[0]; if(x){ put(x,by); fresh.add(key(x)); changed.push(x); E.copied.push(x); } } return; } E.pay+=val(s)*(s==='CAPS'&&reactsOn()?(sup(s)?4:2):1); E.cells.push(p); put(p,null); if(wild&&reactsOn()&&REACT[s]) todo.push([s,p]); };
    const REACT={
      ATOM:p=>{ const E={cells:[],turned:[],pay:0}; shuffle(near(p).filter(x=>ok(x)&&!BOOM[at(x)]&&at(x)!=='ATOM')).slice(0,sup('ATOM')?4:2).forEach(x=>{ put(x,'ATOM'); E.turned.push(x); changed.push(x); }); return E; },
      ROBOT:p=>{ const E={cells:[],turned:[],pay:0}; if(sup('ROBOT')){ near(p,1).forEach(x=>{ if(ok(x)&&!BOOM[at(x)]&&at(x)!=='ROBOT'&&RNG.chance(BOT_TURN)){ put(x,'ROBOT'); E.turned.push(x); changed.push(x); } else hit(x,'TNT',E); }); return E; } for(let c=0;c<C;c++) if(at([c,p[1]])==='CHERRY'&&ok([c,p[1]])){ E.pay+=val('CHERRY'); E.cells.push([c,p[1]]); put([c,p[1]],null); } return E; },
      BELL:p=>{ const E={cells:[],turned:[],pay:0}, L=Array.from({length:R},(_,r)=>[p[0],r]).filter(ok); mix(L,E); if(sup('BELL')) mix(Array.from({length:C},(_,c)=>[c,p[1]]).filter(ok),E); return E; },
      DIAMOND:p=>{ const E={cells:[],pay:0,shots:[]}, L=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(ok([c,r])) L.push([c,r]); shuffle(L).slice(0,sup('DIAMOND')?5:3).forEach(x=>{ E.shots.push(x); hit(x,'DIAMOND',E); }); return E; },
      CHERRY:p=>{ const E={cells:[],pay:0}, S=[p]; while(S.length) near(S.pop(),sup('CHERRY')).forEach(x=>{ if(at(x)==='CHERRY'&&ok(x)){ E.pay+=val('CHERRY'); E.cells.push(x); put(x,null); S.push(x); } }); return E; } };
    const settleReacts=()=>{ while(todo.length){ const [s,p]=todo.shift(); if(reacted>=BOOM_REACTS) continue; const E=REACT[s](p); if(E.cells.length||(E.turned||[]).length||(E.copied||[]).length||(E.shots||[]).length){ reacted++; emit(Object.assign(E,{t:'react',s,at:p})); } } };
    const G=touched(g,mv); if(G.length){ busyLink=true; const leave=[], gone=[], M=new Set(mv.map(key)); G.forEach(x=>{ x.pay=payUp(unit*groupVal(x)*link); win+=x.pay; let k=wild?MAKES[x.name]:null; if(k==='RKT') k=RNG.chance(.5)?'RKTR':'RKTC'; if(k){ const free=x.cells.filter(p=>ok(p)&&!leave.some(l=>key(l)===key(p))), p=free.find(p=>M.has(key(p))&&link===1)||free[free.length>>1]; if(p) leave.push([p[0],p[1],k]); } x.cells.forEach(p=>{ if(ok(p)) gone.push(p); }); });
      const lit=[]; gone.forEach(p=>near(p).forEach(x=>{ if(BOOM[at(x)]&&ok(x)) lit.push(x); })); gone.forEach(p=>put(p,null)); leave.forEach(p=>{ put(p,p[2]); fresh.add(key(p)); S.made++; }); ev.push({t:'match',groups:G,made:leave,link,g:snap()}); q.push(...lit); }
    if(S.pair){ const [a,c]=S.pair, A=at(a), B=at(c), k=boomPair(A,B), E={t:'pair',kind:k,at:c,cells:[],pay:0}, all=[]; busyLink=true; S.blasts+=2; S.pair=null; put(a,null); put(c,null); for(let x=0;x<C;x++) for(let y=0;y<R;y++) all.push([x,y]); const dx=p=>Math.abs(p[0]-c[0]), dy=p=>Math.abs(p[1]-c[1]), T=k==='TURN'?commonest(g.map(z=>z.filter(Boolean))):null, K=A==='RAINBOW'?B:A;
      const L=all.filter(p=>k==='ALL'||k==='TURN'&&at(p)===T||k==='PLUS'&&(!dx(p)||!dy(p))||k==='WIDE'&&(dx(p)<2||dy(p)<2)||k==='BIG'&&Math.max(dx(p),dy(p))<3||k==='HUGE'&&Math.max(dx(p),dy(p))<4); if(k==='TURN'){ E.turned=[]; L.forEach(p=>{ if(ok(p)){ put(p,K); E.turned.push(p); q.push(p); } }); } else L.forEach(p=>hit(p,'BOMB',E)); emit(E); settleReacts(); }
    while(q.length){ const p=q.shift(), k=at(p); if(!BOOM[k]||!ok(p)) continue; busyLink=true; S.blasts++; const E={t:'blast',kind:k,at:p,cells:[],pay:0}, A=boomArea(g,k,p); E.area=A; put(p,null); A.forEach(x=>hit(x,k,E)); emit(E); settleReacts(); }
    if(!busyLink){ S.over=true; S.mv=[]; return {events:ev,win:0,busy:false}; }
    if(link===BOOM_LINKS){ const E={t:'final',at:[C>>1,R>>1],cells:[],pay:0}; g.forEach((col,c)=>col.forEach((s,r)=>{ if(s&&ok([c,r])){ E.pay+=val(s); E.cells.push([c,r]); put([c,r],null); } })); emit(E); }
    const d=boomDrop(g,link); g=d.g; ev.push({t:'drop',link,g:snap(),from:d.from}); S.g=g; S.mv=d.moved.concat(changed); if(link===BOOM_LINKS) S.over=true; S.link++; S.win=Math.min(1e300,S.win+win);
  }
  return {events:ev,win,busy:true};
}
function boomPlay(b,start,m){ const S=boomBegin(b,start,m), ev=[]; while(!S.over) ev.push(...boomStep(S).events); return {events:ev,g:S.g,win:S.win,links:Math.max(0,...ev.map(e=>e.link)),made:S.made,blasts:S.blasts}; }
const boomsOn=b=>{ const L=[]; b.forEach((c,x)=>c.forEach((s,y)=>{ if(BOOM[s]&&!fixedCell(b,x,y)) L.push([x,y]); })); return L; };

// ---------- the show ----------
const KICK={RKTR:.1,RKTC:.1,TNT:.16,BOMB:.24,RAINBOW:.18,PLUS:.2,WIDE:.26,BIG:.26,HUGE:.32,TURN:.24,ALL:.36};
function strike(p){ if(busy||rigBusy||!canRig()) return; pickRig(null); boomGo(rigBoard(),{lit:[p]}); }
let liveQ=null;      // what you do while it is still going off waits here until the next link
const boomLive=()=>boomOn()&&run.live!==0;
function liveUp(g,e){ if(e.type==='pointercancel'||liveQ.length>=4) return; const m=rigMode(), p=[g.c0,g.r0], dx=e.clientX-g.x, dy=e.clientY-g.y, far=Math.max(Math.abs(dx),Math.abs(dy))>14, n=rigCells[0].length, el=rigAt(p[0],p[1]), sel=()=>{ const a=rigSel; pickRig(a&&String(a)===String(p)?null:p); sfx('tick',.4); }, add=(o,L)=>{ liveQ.push(o); L.forEach(q=>{ const x=rigAt(q[0],q[1]); if(x) x.classList.add('queued'); }); pickRig(null); sfx('tick',.4); };
  if(!far&&el.dataset.boom&&(m!=='twist'||Math.hypot((g.x-g.R.left)/g.w-p[0]-.5,(g.y-g.R.top)/g.h-p[1]-.5)<.3)){ add({lit:p},[p]); return; }
  if(m==='flip'){ const a=rigSel; if(far){ const to=Math.abs(dx)>=Math.abs(dy)?[p[0]+Math.sign(dx),p[1]]:[p[0],p[1]+Math.sign(dy)]; if(rigAt(to[0],to[1])) add({m,a:p,arg:to},[p,to]); } else if(a&&Math.abs(a[0]-p[0])+Math.abs(a[1]-p[1])===1) add({m,a,arg:p},[a,p]); else sel(); }
  else if(m==='smash') add({m,a:p},[p]);
  else if(m==='twist'){ const c=Math.max(0,Math.min(run.cols-2,Math.round((g.x-g.R.left)/g.w)-1)), r=Math.max(0,Math.min(n-2,Math.round((g.y-g.R.top)/g.h)-1)); add({m,a:[c,r],arg:far&&dx<0?1:0},[[c,r],[c+1,r],[c+1,r+1],[c,r+1]]); }
  else if(far){ const row=Math.abs(dx)>=Math.abs(dy); add({m,a:p,arg:row?[Math.round(dx/g.w)||Math.sign(dx),0]:[0,Math.round(dy/g.h)||Math.sign(dy)]},[p]); }
  else{ const a=rigSel; if(a&&String(a)!==String(p)&&(a[0]===p[0]||a[1]===p[1])) add({m,a,arg:[p[0]-a[0],p[1]-a[1]]},[a,p]); else sel(); } }
function boomGo(b,start){
  busy=true; rigBusy=true; document.querySelectorAll('.rc.swapme').forEach(e=>e.classList.remove('swapme')); rigHintK=''; clearTimeout(rigSaveT); const before=run.bank, S=boomBegin(b,start,rigMode()); let banked=before, total=0, links=0, E=[], N=0, i=0; liveQ=boomLive()?[]:null;
  // each link is worked out, paid and saved before it is shown
  const calc=()=>{ const r=boomStep(S); run.bank=banked; gain(r.win); keepBoard(S.g); if(r.busy) links=S.link-1; run.bestChain=Math.max(run.bestChain||0,links); save(); banked=run.bank; run.bank=before; total=Math.min(1e300,total+r.win); E=r.events; i=0; N+=E.length*2.6; };
  // moves made while it was going off land here, between links
  const land=()=>{ if(!liveQ||!liveQ.length) return false; const L=liveQ; let did=false; liveQ=[]; document.querySelectorAll('.rc.queued').forEach(e=>e.classList.remove('queued')); L.forEach(o=>{ const p=o.lit||o.a, k=S.g[p[0]]&&S.g[p[0]][p[1]]; if(o.lit||o.m==='smash'&&BOOM[k]){ if(BOOM[k]&&!fixedCell(S.g,p[0],p[1])){ S.q.push(p); did=true; } return; } const x=MOVE[o.m](S.g,o.a,o.arg); if(!x) return; showMove(o.m,o.a,x,o.arg); S.g=x.g; S.mv=S.mv.concat(x.moved); did=true; }); if(did) sfx('tick',.5); return did; };
  calc(); refreshControls();
  const cp=$('combopill'), [w,h]=cellW(), R0=$('rig').getBoundingClientRect(), mid2=p=>[R0.left+R0.width*(p[0]+.5)/b.length,R0.top+R0.height*(p[1]+.5)/b[0].length], fast=()=>speed()>=8; let got=0,combo=0,last=1; $('rigpill').hidden=true;
  const say=(t,hue)=>{ cp.classList.add('on'); cp.style.setProperty('--h',hue); txt($('cp-combo'),t); txt($('cp-score'),'+'+fmt(got)); replay(cp,'bump'); }, each=(L,f)=>L.forEach(p=>{ const e=rigAt(p[0],p[1]); if(e) f(e,p); }), tempo=()=>Math.max(26,150-3*Math.max(0,N-14)), sparks=(p,n,hue,v)=>{ if(fast()) return; const q=mid2(p); for(let k=0;k<n;k++){ const a=Math.random()*6.28, s=v*(.4+Math.random()); bit(q[0],q[1],Math.cos(a)*s,Math.sin(a)*s,.12,'hsl('+(hue+Math.random()*40)+',100%,'+(55+Math.random()*25)+'%)',6,24); } }, beam=(a,z,c)=>bolts.push({pts:[mid2(a),mid2(z)],flat:1,life:14,c}), sound=n=>SND.pops(Math.min(6,Math.max(1,n)),Math.min(11,combo-1),speed());
  const heat=n=>{ const t=chainHeat(n), M=$('machine'); let G=$('heatglow'); if(!G){ G=document.createElement('div'); G.id='heatglow'; M.appendChild(G); } if(t){ G.dataset.heat=t; cp.dataset.heat=t; G.style.setProperty('--hc','hsl('+Math.max(0,48-n*5)+',100%,58%)'); } else{ delete G.dataset.heat; delete cp.dataset.heat; } };
  const wipe=g=>{ drawRig(g); document.querySelectorAll('.rc.burst,.rc.lit,.rc.fuse').forEach(e=>{ e.style.boxShadow=''; e.classList.remove('burst','lit','dim','fuse'); }); };
  const next=()=>{ if(i>=E.length){ if(S.over){ done(); return; } const go=()=>{ calc(); if(E.length) next(); else done(); }; if(land()) after(150,go); else go(); return; } const e=E[i++]; if(e.link>last){ last=e.link; heat(e.link); if(e.link>=3&&!fast()){ const big=CHAIN_BIG.indexOf(e.link)>=0; say(chainName(e.link)+(big?'!':''),(e.link*35)%360); if(big){ const t=chainHeat(e.link); shakeApp(); sfx('hit'); cannon(-1,6*t); cannon(1,6*t); after(N>50?200:330,()=>show(e)); return; } } } show(e); };
  const show=e=>{ const T=tempo();
    if(e.t==='match'){ let k=0; const one=()=>{ if(k>=e.groups.length){ document.querySelectorAll('.rc.lit').forEach(x=>{ x.style.boxShadow=''; x.classList.remove('lit','dim'); x.classList.add('burst'); }); after(150,()=>{ wipe(e.g); each(e.made,x=>{ replay(x,'morph'); }); if(e.made.length){ sfx('hit',.5); e.made.forEach(p=>sparks(p,8,40,4)); if(!fast()) fxGo(); } after(e.made.length?200:20,next); }); return; }
        const G=e.groups[k++]; combo++; got+=G.pay; document.querySelectorAll('.rc.lit').forEach(x=>x.classList.add('dim')); each(G.cells,x=>{ x.classList.remove('dim'); x.classList.add('lit'); x.style.boxShadow='0 0 16px hsl('+G.hue+',90%,62%), inset 0 0 14px hsl('+G.hue+',95%,55%)'; }); say(e.link>1?chainName(e.link):combo>1?'COMBO ×'+combo:'WIN',G.hue); if(!fast()&&k<10){ onBoard=true; try{ shapeFX({symbol:G.s,cells:G.at}); } finally{ onBoard=false; } } sound(G.cells.length); if(G.mult>=7) shakeApp(); after(T,one); }; one(); return; }
    if(e.t==='drop'){ drawRig(e.g); dropIn(e.from,h); after(Math.max(130,240-2*N),next); return; }
    const boomy=e.t!=='react'; combo++; got+=e.pay||0; each([e.at],x=>x.classList.add('fuse'));
    after(boomy?Math.min(130,T):Math.min(60,T/2),()=>{ const k=e.kind||'', hue=boomy?20:{ATOM:95,ROBOT:200,BELL:48,DIAMOND:265,CHERRY:350}[e.s]||40, C=b.length,R=b[0].length;
      if(!fast()){ if(k==='RKTR'||k==='PLUS'||k==='WIDE') beam([0,e.at[1]],[C-1,e.at[1]],'#ffd27a'); if(k==='RKTC'||k==='PLUS'||k==='WIDE') beam([e.at[0],0],[e.at[0],R-1],'#ffd27a'); if(k==='RAINBOW') e.area.slice(0,10).forEach((p,j)=>beam(e.at,p,'hsl('+j*36+',100%,70%)')); if(k==='TURN') e.turned.slice(0,10).forEach((p,j)=>beam(e.at,p,'hsl('+j*36+',100%,70%)')); if(e.shots) e.shots.forEach(p=>beam(e.at,p,'#d9b8ff')); if(e.s==='ROBOT') e.cells.forEach(p=>beam(e.at,p,'#8fd8ff'));
        if(boomy&&k[0]!=='R'){ const q=mid2(e.at); blast(q[0],q[1],e.t==='final'||k==='HUGE'||k==='ALL'?150:k==='TNT'?56:96,7); } sparks(e.at,(boomy?10:5)+2*chainHeat(e.link),hue,(boomy?7:4)+chainHeat(e.link)); e.cells.slice(0,8).forEach(p=>sparks(p,2,hue,4)); fxGo(); }
      if(boomy){ boomSfx(e.t==='final'?.4:KICK[k]||.14); vib(e.t==='final'?60:18); if(k!=='RKTR'&&k!=='RKTC'&&(N<40||e.t==='final'||k==='BOMB')) shakeApp(); } sound(e.cells.length);
      say(e.t==='final'?'THE BIG ONE':e.link>1?chainName(e.link):boomy&&BOOM[k]?BOOM[k].name.toUpperCase():boomy?'DOUBLE BLAST':'REACTION',hue); each(e.cells,x=>x.classList.add('burst')); each(e.turned||[],x=>replay(x,'morph')); each(e.copied||[],x=>replay(x,'morph'));
      after(boomy?Math.max(N>40?50:90,T*.9):Math.max(N>40?26:50,T*.6),()=>{ wipe(e.g); next(); }); }); };
  const done=()=>{ heat(0); liveQ=null; document.querySelectorAll('.rc.queued').forEach(e=>e.classList.remove('queued')); run.bank=banked; renderHUD(); after(120,()=>{ cp.classList.remove('on'); rigBusy=false; banner('+'+fmt(total),'win',links>2?'chain of '+links+(links>=run.bestChain&&links>3?', your best yet':''):''); settle(); }); };
  after(80,next);
}

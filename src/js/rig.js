// ---------- THE RIG: a run starts as a plain slot, then the machine breaks and lets you touch the reels ----------
// run.st is how far it has come apart, run.modes the way you get to move things (a surprise), run.swaps the matches you hold,
// run.rig whether the board is open, run.swapBet the bet that landed this board, run.hid the rows hidden above and below the reels.
const MODES={
  flip: {e:'🔧', name:'FLIP',  desc:'Swap neighbours as often as you like: drag a symbol around, or tap two. Nothing is spent until you make a shape.'},
  smash:{e:'🔨', name:'SMASH', desc:'Tap a symbol to knock it out. Everything above falls and a new one drops in. Nothing is spent until you make a shape.'},
  twist:{e:'🔩', name:'TWIST', desc:'Tap where four symbols meet to turn them round. Swipe left to turn them back. Nothing is spent until you make a shape.'},
  slide:{e:'🧲', name:'SLIDE', desc:'Push a whole row or reel along and it wraps around. Nothing is spent until you make a shape.'}
};
const MODE_IDS=Object.keys(MODES), SEEN_KEY='mrhouse_modes', TWO_MODES=10;
const STAGES=[
  {gap:0, e:'💥', name:'SOMETHING CAME LOOSE'},
  {gap:2, e:'🪜', name:'THERE IS ANOTHER ROW', desc:'It was up there behind the glass all along. It is yours to use when the board is open. The reels still play on three.'},
  {gap:4, e:'🔗', name:'CHAINS', desc:'When falling symbols match again, each pop now pays more than the last: ×2, then ×3, and on.'},
  {gap:6, e:'🪜', name:'AND ONE BELOW', desc:'The board is five rows deep now. There is room for the big shapes: crosses, blocks, the frame and the X.'},
  {gap:9, e:'🎰', name:'THE REELS JOIN IN', desc:'Every row you opened now spins, lands and pays on every pull. Good luck, Mr. House.'}
];
const RIG_START=3, RIG_MORE=1, RIG_MAX=9, CHAIN_MAX=12, RIG_K={flip:.17,smash:.17,twist:.17,slide:.17};
// later climbs come apart sooner
const stageAt=i=>{ const b=run.burns||0, f=Math.max(.4,1-.15*b); return (b?2:3)+Math.ceil(STAGES[i].gap*f); };
const stageDue=()=>slotOn()&&!run.zen&&(run.st||0)<STAGES.length&&run.er>=stageAt(run.st||0);
const modesSeen=()=>{ try{ return JSON.parse(localStorage.getItem(SEEN_KEY))||[]; }catch(e){ return []; } };
function sawModes(){ try{ localStorage.setItem(SEEN_KEY,JSON.stringify([...new Set(modesSeen().concat(run.modes))])); }catch(e){} }
// first ever: Flip. Then one you have not met. Then anything but the last one
function pickModes(){
  const seen=modesSeen(), last=run.lastModes||[], rnd=L=>L[RNG.bounded(L.length)]; if(!seen.length&&!last.length) return ['flip'];
  const fresh=MODE_IDS.filter(m=>seen.indexOf(m)<0&&last.indexOf(m)<0), pool=fresh.length?fresh:MODE_IDS.filter(m=>last.indexOf(m)<0), a=rnd(pool.length?pool:MODE_IDS);
  if(run.burns&&!fresh.length&&RNG.bounded(TWO_MODES)===0){ const b=rnd(MODE_IDS.filter(m=>m!==a)); return [a,b]; } return [a];
}
// back to a plain 5×3 slot. Burning it down and walking away both end here
function plainSlot(){ if(run.modes) run.lastModes=run.modes.slice(); Object.assign(run,{cols:5,rows:3,grown:0,st:0,hid:null,rules:{},swaps:0,rig:0,swapBet:0,mi:0,grid:null,locks:[]}); run.modes=pickModes(); run.px.broken=[]; }
const rigMode=()=>(run.modes||['flip'])[run.mi||0]||'flip';
const newRow=()=>Array.from({length:run.cols},rollSym);
function nextStage(){
  const i=run.st||0; run.st=i+1; if(!run.modes) run.modes=['flip'];
  if(i===0){ run.swaps=Math.max(run.swaps||0,RIG_START); run.rig=1; sawModes(); } if(i===1) run.hid={t:newRow(),b:null}; if(i===3){ run.hid=run.hid||{t:newRow()}; run.hid.b=newRow(); }
  if(i===4){ const H=run.hid||{}; if(run.grid) run.grid=run.grid.map((c,k)=>[(H.t||newRow())[k]].concat(c,[(H.b||newRow())[k]])); run.locks.forEach(l=>{ l.r++; }); run.px.broken=run.px.broken.map(b=>[b[0],b[1]+1]); run.hid=null; run.rows=5; rebuildStrips(); } return i; }
const rigTop=()=>run.hid&&run.hid.t?1:0;
function rigBoard(){ const H=run.hid||{}; return run.grid.map((c,k)=>(H.t?[H.t[k]]:[]).concat(c,H.b?[H.b[k]]:[])); }
function keepBoard(b){ const t=rigTop(), H=run.hid; run.grid=b.map(c=>c.slice(t,t+run.rows)); if(H){ if(H.t) H.t=b.map(c=>c[0]); if(H.b) H.b=b.map(c=>c[c.length-1]); } }
const fixedCell=(b,c,r)=>dead(b[c][r])&&!BOOM[b[c][r]]||isLocked(c,r-rigTop());
// the same shapes as the reels, small to big. Ones that were already there don't count until you move part of them
const rigGroups=g=>biggest(matches(g)).map(t=>({s:t.sym,cells:t.p.cells.map(m=>[m.reel,m.row]),at:t.p.cells,name:t.p.name,mult:t.p.jack?60:t.p.mult,hue:t.p.hue,jack:t.p.jack})).sort((a,b)=>a.cells.length-b.cells.length||a.mult-b.mult);
const touched=(g,cells)=>{ const k=new Set(cells.map(String)); return rigGroups(g).filter(G=>G.cells.some(p=>k.has(String(p)))); };
// take symbols out, let the rest fall, fill from the same reels you spin. from = the row each symbol fell from
function rigDrop(g,cells){
  const gone=new Set(cells.map(String)), from=[], moved=[], x=g.map((col,c)=>{ const free=col.map((_,r)=>r).filter(r=>!fixedCell(g,c,r)), keep=free.filter(r=>!gone.has(c+','+r)), n=free.length-keep.length, out=col.slice(); from[c]=col.map((_,r)=>r); free.forEach((r,i)=>{ if(i<n){ out[r]=rollSym(); from[c][r]=r-n; } else{ out[r]=col[keep[i-n]]; from[c][r]=keep[i-n]; } if(from[c][r]!==r) moved.push([c,r]); }); return out; });
  return {g:x,from,moved};
}
// the four ways to move. Each gives back the new board and which cells changed, or null if it can't be done
const MOVE={
  flip(g,a,b){ if(!b||Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])!==1||!g[b[0]]||g[b[0]][b[1]]===undefined||fixedCell(g,a[0],a[1])||fixedCell(g,b[0],b[1])) return null; const x=g.map(c=>c.slice()); x[a[0]][a[1]]=g[b[0]][b[1]]; x[b[0]][b[1]]=g[a[0]][a[1]]; return {g:x,moved:[a,b]}; },
  twist(g,a,back){ const [c,r]=a, q=[[c,r],[c+1,r],[c+1,r+1],[c,r+1]]; if(!g[c+1]||g[c][r+1]===undefined||q.some(p=>fixedCell(g,p[0],p[1]))) return null; const x=g.map(k=>k.slice()); q.forEach((p,i)=>{ const f=q[(i+(back?1:3))%4]; x[p[0]][p[1]]=g[f[0]][f[1]]; }); return {g:x,moved:q}; },
  slide(g,a,v){ const [c,r]=a, C=g.length,R=g[0].length, row=!!v[0], n=row?C:R, by=((v[0]||v[1])%n+n)%n; if(!by) return null; const L=Array.from({length:n},(_,i)=>row?[i,r]:[c,i]); if(L.some(p=>fixedCell(g,p[0],p[1]))) return null; const x=g.map(k=>k.slice()); L.forEach((p,i)=>{ const f=L[(i-by+n)%n]; x[p[0]][p[1]]=g[f[0]][f[1]]; }); return {g:x,moved:L}; },
  smash(g,a){ if(fixedCell(g,a[0],a[1])) return null; const d=rigDrop(g,[a]); return {g:d.g,moved:d.moved,from:d.from}; }
};
// every single move from here, for hints, for the lever and for the simulator. Smash can't know what will drop in, so it only counts what it can see
function rigOps(g,m){
  const C=g.length,R=g[0].length,out=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++){ if(m==='flip') out.push([[c,r],[c+1,r]],[[c,r],[c,r+1]]); else if(m==='twist'){ if(c<C-1&&r<R-1) out.push([[c,r],0],[[c,r],1]); } else if(m==='slide'){ if(!c) for(let i=1;i<C;i++) out.push([[0,r],[i,0]]); if(!r) for(let i=1;i<R;i++) out.push([[c,0],[0,i]]); } else out.push([[c,r]]); }
  return out.filter(o=>m==='smash'?!fixedCell(g,o[0][0],o[0][1]):!!MOVE[m](g,o[0],o[1])); }
// in Zen a super symbol is worth double on the board, the same as on the reels
const supK=s=>run.zen&&sup(s)?SUPER_VAL:1, groupVal=G=>(SYMVAL[G.s]||1.5)*G.mult*supK(G.s);
function rigHint(g,m){ let best=null; rigOps(g,m).forEach(o=>{ let x; if(m==='smash'){ const c=o[0][0]; x={g:g.map((k,i)=>i!==c?k:['?'].concat(k.filter((_,r)=>r!==o[0][1]))),moved:g[c].map((_,r)=>[c,r]).slice(1,o[0][1]+1)}; if(g[c].some((_,r)=>fixedCell(g,c,r))) return; } else x=MOVE[m](g,o[0],o[1]); const v=touched(x.g,x.moved).filter(G=>G.s!=='?').reduce((t,G)=>t+groupVal(G),0); if(v&&(!best||v>best.v)) best={o,v}; }); return best&&best.o; }
// what a move sets off, worked out to the end
function rigPlay(g,moved,m){
  let x=g, mv=moved, win=0; const unit=RIG_K[m]*(1+.18*((run.st||1)-1))*pullWorth()*(run.zen?10:run.swapBet), steps=[];
  for(let k=1;k<=CHAIN_MAX;k++){ const G=touched(x,mv); if(!G.length) break; const gone=[]; let pay=0; G.forEach(q=>{ q.cells.forEach(p=>{ if(!fixedCell(x,p[0],p[1])) gone.push(p); }); q.pay=payUp(unit*groupVal(q)*(run.zen||(run.st||0)>=3?k:1)); pay+=q.pay; }); win+=pay; const d=gone.length?rigDrop(x,gone):null; steps.push({groups:G,pay,chain:k,g:d?d.g:x,from:d?d.from:null}); if(!d) break; x=d.g; mv=d.moved; }
  return {start:g,steps,g:x,win:Math.min(1e300,win)};
}
// every pull sets what this board is worth. 🍒 earn you more matches
const rigNeed=()=>bagNeed()+1;
function rigCheck(res){ if(!slotOn()||run.zen) return; run.swapBet=res.bet; if(!run.st) return; const g=res.landed||res.grid; if(g.flat().filter(x=>x==='CHERRY').length>=rigNeed()||res.wins.some(w=>w.kind==='line'&&w.symbol==='CHERRY')){ const was=run.swaps; run.swaps=Math.min(RIG_MAX,was+RIG_MORE); res.swaps=run.swaps-was; } }
const addSwaps=()=>{ if(run.st) run.swaps=Math.min(RIG_MAX,(run.swaps||0)+RIG_START); run.swapBet=0; };
// in Zen it is always there and never runs out
const hasRig=()=>!!(run&&(run.zen?run.modes&&run.modes.length:slotOn()&&run.st>0));
const canRig=()=>hasRig()&&run.phase==='play'&&(run.zen||run.swaps>0&&run.swapBet>0)&&!meltReady()&&!!run.grid;
// out of pulls or caps with matches in hand: they are your way out, so the House waits
const lastSwaps=()=>!run.zen&&canRig()&&run.bank<run.quota&&(run.spinsLeft<=0||run.bank<1&&!freeNow());
function rigCash(g,moved,m){ const res=rigPlay(g,moved,m); if(res.steps.length){ if(!run.zen) run.swaps--; gain(res.win); } keepBoard(res.g); return res; }
// a player for the simulator. skill 0 takes the best single move, skill 1 sets up the biggest line it can
function rigAuto(skill){
  let t=0, tries=0; const m=rigMode(); while(canRig()&&tries++<200){ let g=rigBoard(), mv=null; const C=g.length,R=g[0].length;
    if(skill&&m!=='smash'){ const at={}; g.forEach((c,i)=>c.forEach((s,r)=>{ if(!fixedCell(g,i,r)) (at[s]=at[s]||[]).push([i,r]); })); let b=null; for(const s in at){ const n=Math.min(C,at[s].length); if(n>=3){ const v=SYMVAL[s]*(n-2); if(!b||v>b.v) b={v,s,n}; } } const r=Array.from({length:R},(_,i)=>i).find(r=>g.every((c,i)=>!fixedCell(g,i,r)));
      if(b&&r!==undefined){ g=g.map(c=>c.slice()); mv=[]; for(let c=0;c<b.n;c++){ if(g[c][r]===b.s){ mv.push([c,r]); continue; } const p=at[b.s].find(p=>g[p[0]][p[1]]===b.s&&!(p[1]===r&&p[0]<b.n)); if(!p) break; g[p[0]][p[1]]=g[c][r]; g[c][r]=b.s; mv.push([c,r]); } } }
    if(!mv){ let o=rigHint(g,m); if(skill&&m==='smash'&&tries%9){ const x=o&&MOVE.smash(g,o[0]); if(!o||!x||Math.max(...touched(x.g,x.moved).map(G=>G.cells.length),0)<4) o=null; } if(!o){ const L=rigOps(g,m); if(!L.length) break; o=L[RNG.bounded(L.length)]; } const x=MOVE[m](g,o[0],o[1]); g=x.g; mv=x.moved; }
    t+=rigCash(g,mv,m).win; } return t; }

// ---------- the screen ----------
let rigCells=[], rigOpen=false, rigSel=null, rigSaveT=0, rigHintK='', grab=null;
const rigAt=(c,r)=>rigCells[c]&&rigCells[c][r];
function slideFrom(e,x,y,ms,ease){ if(!e||!e.animate||calm()||speed()>=8||(!x&&!y)) return; e.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],{duration:ms/speed(),easing:ease||'cubic-bezier(.3,0,.4,1)'}); }
function boomMark(e,s){ const k=BOOM[s]?s:''; if((e.dataset.boom||'')!==k){ if(k) e.dataset.boom=k; else delete e.dataset.boom; } }
function drawRig(b){ for(let c=0;c<b.length;c++) for(let r=0;r<b[c].length;r++){ const e=rigAt(c,r), s=b[c][r]; txt(e,s?SY[s].e:''); e.classList.toggle('off',!!s&&dead(s)&&!BOOM[s]); boomMark(e,s); e.classList.toggle('held',isLocked(c,r-rigTop())); if(sup(s)) e.dataset.sup=s; else if(e.dataset.sup) delete e.dataset.sup; } }
function openRig(){                            // the board opens over the reels, so nothing else on the page moves
  const B=$('rig'), b=rigBoard(), C=b.length,R=b[0].length, k=C+'x'+R; if(B._k!==k){ B._k=k; B.innerHTML=''; B.style.setProperty('--rc',C); B.style.setProperty('--rr',R); rigCells=b.map(()=>[]); for(let r=0;r<R;r++) for(let c=0;c<C;c++){ const e=document.createElement('div'); e.className='rc'; rigCells[c][r]=e; B.appendChild(e); } }
  const was=rigOpen; rigOpen=true; drawRig(b); B.hidden=false; if(!was&&R>run.rows&&!calm()&&speed()<8){ const h=B.offsetHeight/R; for(let c=0;c<C;c++){ if(rigTop()) slideFrom(rigAt(c,0),0,-h,200); if(run.hid.b) slideFrom(rigAt(c,R-1),0,h,200); } } }
function shutRig(){ if(rigOpen){ rigOpen=false; $('rig').hidden=true; if(!shownClassic&&run.grid&&run.grid.length===run.cols&&run.grid[0].length===run.rows) for(let c=0;c<run.cols;c++) setReel(c,run.grid); } rigSel=null; rigHintK=''; }
function pickRig(p){ document.querySelectorAll('.rc.picked').forEach(e=>e.classList.remove('picked')); rigSel=p; if(p) rigAt(p[0],p[1]).classList.add('picked'); }
function renderRig(){
  const B=$(run.zen?'zen-rig':'rig-btn'), show=hasRig(), M=MODES[rigMode()], P=$('rigpill'); B.hidden=!show; const on=show&&!!run.rig&&run.phase==='play'; $('machine').classList.toggle('rigged',on); if(!show){ if(rigOpen) shutRig(); P.hidden=true; return; }
  html(B,M.e+' '+M.name+(run.zen?'':' <b>'+(run.swaps||0)+'</b>')); B.classList.toggle('on',!!run.rig); B.setAttribute('aria-pressed',!!run.rig); B.disabled=run.phase!=='play'; if(rigBusy) return;
  if(on&&!busy&&canRig()&&!shownClassic) openRig(); else shutRig();
  const two=run.modes&&run.modes.length>1, t=!on||busy?'':rigOpen?(two?'⇄ '+run.modes.map(m=>MODES[m].e+(m===rigMode()?' '+MODES[m].name:'')).join('  '):''):meltReady()?'🔒 LOCKDOWN FIRST':!run.swaps&&!run.zen?M.e+' NOTHING LEFT':'PULL FIRST'; P.hidden=!t; P.classList.toggle('two',two&&rigOpen); P.disabled=!(two&&rigOpen); if(t) txt(P,t);
  hintRig(); }
function hintRig(){ const o=rigOpen&&!grab?rigHint(rigBoard(),rigMode()):null, k=o?JSON.stringify(o):''; if(k===rigHintK&&(!o||rigAt(o[0][0],o[0][1]).classList.contains('swapme'))) return; rigHintK=k; document.querySelectorAll('.rc.swapme').forEach(e=>e.classList.remove('swapme')); if(!o) return; const m=rigMode(), L=m==='flip'?[o[0],o[1]]:m==='smash'?[o[0]]:MOVE[m](rigBoard(),o[0],o[1]).moved; L.forEach(p=>rigAt(p[0],p[1]).classList.add('swapme')); }
function toggleRig(){ if(run.phase!=='play'||!hasRig()) return; if(run.rig&&lastSwaps()){ toast('Use what you have left. It is all that is keeping the House away'); return; } run.rig=run.rig?0:1; sfx('tick'); if(!busy){ clearLights(); refreshControls(); } else renderRig(); save(); }
function otherMode(){ if(busy||!run.modes||run.modes.length<2) return; run.mi=((run.mi||0)+1)%run.modes.length; pickRig(null); sfx('tick'); refreshControls(); save(); }
function saveSoon(){ clearTimeout(rigSaveT); rigSaveT=setTimeout(save,250); }      // free moves come thick and fast, so they are written down together
// ---- moves you can see. Free ones never lock the screen
const cellW=()=>{ const B=$('rig'); return [B.clientWidth/run.cols,B.clientHeight/rigCells[0].length]; };
function showMove(m,a,x,arg){ const [w,h]=cellW(), b=x.g; drawRig(b); if(calm()||speed()>=8) return;
  if(m==='flip'){ const dx=(arg[0]-a[0])*w, dy=(arg[1]-a[1])*h; slideFrom(rigAt(a[0],a[1]),dx,dy,110); slideFrom(rigAt(arg[0],arg[1]),-dx,-dy,110); }
  else if(m==='twist') x.moved.forEach((p,i)=>{ const f=x.moved[(i+(arg?1:3))%4]; slideFrom(rigAt(p[0],p[1]),(f[0]-p[0])*w,(f[1]-p[1])*h,130); });
  else if(m==='slide') x.moved.forEach(p=>slideFrom(rigAt(p[0],p[1]),-Math.sign(arg[0]||0)*w,-Math.sign(arg[1]||0)*h,120));
  else{ const q=rigAt(a[0],a[1]).getBoundingClientRect(); for(let k=0;k<7;k++) bit(q.left+q.width/2,q.top+q.height/2,(Math.random()-.5)*7,-1-Math.random()*4,.28,'#ffd9a0',4,24); fxGo(); dropIn(x.from,h); } }
function dropIn(from,h){ from.forEach((col,c)=>col.forEach((f,r)=>{ if(f!==r) slideFrom(rigAt(c,r),0,(f-r)*h,170+30*(r-f),'cubic-bezier(.4,0,.7,1.2)'); })); }
function doMove(a,arg,hold){                   // one move. hold: still dragging, so nothing goes off yet
  if(!canRig()||rigBusy) return null; const m=rigMode(), b=rigBoard(); if(m==='smash'&&boomOn()&&BOOM[b[a[0]][a[1]]]){ strike(a); return null; } const x=MOVE[m](b,a,arg); if(!x){ replay(rigAt(a[0],a[1]),'nope'); return null; } showMove(m,a,x,arg); keepBoard(x.g); sfx(m==='smash'?'hit':'tick',m==='smash'?.35:.5); if(!hold) setOff(x.moved); return x; }
function setOff(moved){ const b=rigBoard(); pickRig(null); if(!touched(b,moved).length){ saveSoon(); hintRig(); return; } if(boomOn()) boomGo(b,{moved}); else rigGo(b,moved); }
let rigBusy=false;
function rigGo(b,moved){
  busy=true; rigBusy=true; document.querySelectorAll('.rc.swapme').forEach(e=>e.classList.remove('swapme')); rigHintK=''; clearTimeout(rigSaveT); const m=rigMode(), before=run.bank, res=rigCash(b,moved,m); save(); const banked=run.bank; run.bank=before; refreshControls();
  const cp=$('combopill'), h=cellW()[1]; let got=0,i=0,combo=0; $('rigpill').hidden=true;
  const step=()=>{ if(i>=res.steps.length){ finish(); return; } const s=res.steps[i++], n=s.groups.length, gap=(n>12?30:n>6?60:n>1?120:150); let k=0;
    const show=()=>{ if(k>=n){ document.querySelectorAll('.rc.lit').forEach(e=>{ e.style.boxShadow=''; e.classList.remove('lit','dim'); e.classList.add('burst'); }); pop(s); return; }
      const G=s.groups[k++]; combo++; got+=G.pay; document.querySelectorAll('.rc.lit').forEach(e=>e.classList.add('dim')); G.cells.forEach(p=>{ const e=rigAt(p[0],p[1]); e.classList.remove('dim'); e.classList.add('lit'); e.style.boxShadow='0 0 16px hsl('+G.hue+',90%,62%), inset 0 0 14px hsl('+G.hue+',95%,55%)'; });
      cp.classList.add('on'); cp.style.setProperty('--h',G.hue); txt($('cp-combo'),s.chain>1?'CHAIN '+s.chain+' · ×'+combo:combo>1?'COMBO ×'+combo:'WIN'); txt($('cp-score'),'+'+fmt(got)); replay(cp,'bump'); if(speed()<8&&k<14){ onBoard=true; try{ shapeFX({symbol:G.s,cells:G.at}); } finally{ onBoard=false; } } if(G.mult>=7||combo===4) shakeApp(); SND.pops(G.cells.length,Math.min(11,combo-1),speed()); vib(8); after(G.mult>=7&&n<=12?gap*2:gap,show); }; show(); };
  const pop=s=>{
    after(180,()=>{ document.querySelectorAll('.rc.burst').forEach(e=>e.classList.remove('burst')); drawRig(s.g); if(s.from) dropIn(s.from,h); after(250,step); }); };
  const finish=()=>{ run.bank=banked; renderHUD(); after(110,()=>{ cp.classList.remove('on'); rigBusy=false; banner((run.zen?'+':'UP ')+fmt(res.win),'win',run.zen?'':MODES[m].name.toLowerCase()+', '+(run.swaps||'none')+' left'); settle(); }); };
  after(110,step);
}
// the lever plays your last matches for you when there is nothing else left to do
function forceRig(){ run.rig=1; shownClassic=false; clearLights(); banner('NOT DONE YET','big','you still have '+run.swaps+' left on the board'); return true; }
function rigPull(){ if(!rigOpen){ refreshControls(); if(!rigOpen) return; } const b=rigBoard(), m=rigMode(); let o=rigHint(b,m); if(!o){ const L=rigOps(b,m); if(!L.length){ run.swaps=0; settle(); return; } o=L[RNG.bounded(L.length)]; } doMove(o[0],o[1]); }
// ---- fingers
function rigDown(e){ if(busy&&!(liveQ&&rigBusy)||!rigOpen||!canRig()) return; const B=$('rig'), R=B.getBoundingClientRect(), n=rigCells[0].length, w=R.width/run.cols, h=R.height/n, c=Math.floor((e.clientX-R.left)/w), r=Math.floor((e.clientY-R.top)/h); if(!rigAt(c,r)) return; e.preventDefault(); grab={c,r,c0:c,r0:r,x:e.clientX,y:e.clientY,R,w,h,moved:[],id:e.pointerId}; try{ B.setPointerCapture(e.pointerId); }catch(x){} if(rigMode()==='flip') rigAt(c,r).classList.add('held2'); }
function rigMove(e){ const g=grab; if(!g||rigMode()!=='flip'||e.pointerId!==g.id) return; const n=rigCells[0].length, c=Math.max(0,Math.min(run.cols-1,Math.floor((e.clientX-g.R.left)/g.w))), r=Math.max(0,Math.min(n-1,Math.floor((e.clientY-g.R.top)/g.h)));
  for(let k=0;k<10&&(c!==g.c||r!==g.r);k++){ const to=Math.abs(c-g.c)>=Math.abs(r-g.r)?[g.c+Math.sign(c-g.c),g.r]:[g.c,g.r+Math.sign(r-g.r)]; if(!doMove([g.c,g.r],to,true)) break; rigAt(g.c,g.r).classList.remove('held2'); g.moved.push([g.c,g.r],to); g.c=to[0]; g.r=to[1]; rigAt(g.c,g.r).classList.add('held2'); } }
function rigUp(e){ const g=grab; if(!g||e.pointerId!==g.id) return; grab=null; document.querySelectorAll('.rc.held2').forEach(x=>x.classList.remove('held2')); if(liveQ&&rigBusy&&rigOpen){ liveUp(g,e); return; } if(busy||!rigOpen) return; const m=rigMode(), p=[g.c0,g.r0], dx=e.clientX-g.x, dy=e.clientY-g.y, far=Math.max(Math.abs(dx),Math.abs(dy))>14, n=rigCells[0].length;
  if(boomOn()){ const B=rigBoard(), L=g.moved.slice(-2), is=p=>p&&BOOM[B[p[0]][p[1]]]&&!fixedCell(B,p[0],p[1]); if(m==='flip'&&L.length===2&&is(L[0])&&is(L[1])&&e.type!=='pointercancel'){ boomGo(B,{pair:L}); return; }
    if(!g.moved.length&&!far&&is(p)&&(m!=='twist'||Math.hypot((g.x-g.R.left)/g.w-p[0]-.5,(g.y-g.R.top)/g.h-p[1]-.5)<.3)){ strike(p); return; } }
  if(e.type==='pointercancel'){ if(g.moved.length) setOff(g.moved); return; }
  if(m==='flip'){ if(g.moved.length){ setOff(g.moved); return; } if(fixedCell(rigBoard(),p[0],p[1])){ toast('That one is stuck in place'); return; } const a=rigSel; if(a&&Math.abs(a[0]-p[0])+Math.abs(a[1]-p[1])===1){ doMove(a,p); return; } pickRig(a&&String(a)===String(p)?null:p); sfx('tick',.4); }
  else if(m==='smash') doMove(p);
  else if(m==='twist'){ const c=Math.max(0,Math.min(run.cols-2,Math.round((g.x-g.R.left)/g.w)-1)), r=Math.max(0,Math.min(n-2,Math.round((g.y-g.R.top)/g.h)-1)); doMove([c,r],far&&dx<0?1:0); }
  else if(far){ const row=Math.abs(dx)>=Math.abs(dy); doMove(p,row?[Math.round(dx/g.w)||Math.sign(dx),0]:[0,Math.round(dy/g.h)||Math.sign(dy)]); }
  else{ const a=rigSel; if(a&&String(a)!==String(p)&&(a[0]===p[0]||a[1]===p[1])) doMove(a,[p[0]-a[0],p[1]-a[1]]); else{ pickRig(a&&String(a)===String(p)?null:p); sfx('tick',.4); } } }
// ---- the clues, then the break. Each kind of machine gives itself away differently
function clue(){ if(!slotOn()||run.zen||run.st||run.er>=stageAt(0)||calm()||speed()>1||Math.random()>.34) return; const C=run.cols, m=(run.modes||['flip'])[0], c=Math.random()*(C-1)|0, r=Math.random()*(run.rows-1)|0, go=(x,y,k,o)=>{ const e=cellAt(x,y); if(e&&e.animate&&!e.classList.contains('ice')) e.animate(k,Object.assign({duration:420,easing:'ease-in-out'},o)); };
  after(420,()=>{ if(busy||document.querySelector('.scrim.on')) return; if(m==='flip'){ go(c,r,[{},{transform:'translateX(22%)'},{}]); go(c+1,r,[{},{transform:'translateX(-22%)'},{}]); } else if(m==='twist') [[c,r,1,0],[c+1,r,0,1],[c+1,r+1,-1,0],[c,r+1,0,-1]].forEach(q=>go(q[0],q[1],[{},{transform:'translate('+q[2]*16+'%,'+q[3]*16+'%)'},{}])); else if(m==='slide') for(let y=0;y<run.rows;y++) go(c,y,[{},{transform:'translateY(-14%)',offset:.3},{transform:'translateY(-14%)',offset:.8},{}],{duration:700}); else go(c,r,[{},{transform:'rotate(-9deg) scale(.9)'},{transform:'rotate(7deg)'},{}]); sfx('tick',.5); }); }
function showBreak(){
  const i=nextStage(), S=STAGES[i], first=i===0; if(i===4) buildReels(); save(); refreshControls(); shakeApp(); boomSfx(.22); sfx('hit'); vib([60,40,120]);
  $('break-title').textContent=S.e+' '+S.name; $('break-body').innerHTML=first?run.modes.map(m=>'<div class="bmode"><span>'+MODES[m].e+'</span><b>'+MODES[m].name+'</b><p>'+MODES[m].desc+'</p></div>').join('')+(run.modes.length>1?'<p class="lead"><b>Two at once.</b> That almost never happens. Tap the label above the reels to change over.</p>':'')+'<p class="lead">It works between pulls. You get '+RIG_START+' matches a round, and any 🍒 shape gives you '+RIG_MORE+' more.</p>':'<p class="lead">'+S.desc+'</p>';
  $('break-go').textContent=first?'TRY IT':'GOOD'; openOnly('scrim-break'); if(!calm()) replay($('scrim-break').querySelector('.panel'),'fellopen'); }

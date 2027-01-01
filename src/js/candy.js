// ---------- SWAPS: with 🍬 on, you can swap two symbols on the board between pulls. Rules first, then the screen ----------
// run.swaps is how many you hold, run.sweet is whether the button is on, run.swapBet is the bet that landed this board
const SWEET_MOVES=3, SWEET_MORE=2, SWEET_MAX=9, SWEET_K=.2, SWEET_CHAIN=10;
const sweetNeed=()=>bagNeed()+1;                  // or this many 🍒 anywhere
const fixedCell=(g,c,r)=>dead(g[c][r])||isLocked(c,r);
// 3 or more in a row or a column. Runs of the same symbol that cross count as one group
function sweetGroups(g){
  const C=g.length,R=g[0].length,out=[], add=(s,L)=>{ if(L.length<3||dead(s)) return; const k=L.map(String); let G={s,cells:L.slice()}; for(let i=out.length-1;i>=0;i--) if(out[i].s===s&&out[i].cells.some(p=>k.includes(String(p)))){ out.splice(i,1)[0].cells.forEach(p=>{ if(!G.cells.some(q=>String(q)===String(p))) G.cells.push(p); }); } out.push(G); };
  for(let r=0;r<R;r++){ let L=[[0,r]]; for(let c=1;c<=C;c++){ if(c<C&&g[c][r]===g[L[0][0]][r]) L.push([c,r]); else{ add(g[L[0][0]][r],L); L=[[c,r]]; } } }
  for(let c=0;c<C;c++){ let L=[[c,0]]; for(let r=1;r<=R;r++){ if(r<R&&g[c][r]===g[c][L[0][1]]) L.push([c,r]); else{ add(g[c][L[0][1]],L); L=[[c,r]]; } } }
  return out;
}
function swapped(g,a,b){ const x=g.map(c=>c.slice()); x[a[0]][a[1]]=g[b[0]][b[1]]; x[b[0]][b[1]]=g[a[0]][a[1]]; return x; }
function canSwap(g,a,b){ return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1 && !fixedCell(g,a[0],a[1]) && !fixedCell(g,b[0],b[1]) && g[a[0]][a[1]]!==g[b[0]][b[1]] && sweetGroups(swapped(g,a,b)).some(G=>G.cells.some(p=>String(p)===String(a)||String(p)===String(b))); }
function sweetMoves(g){ const C=g.length,R=g[0].length,out=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) [[c+1,r],[c,r+1]].forEach(b=>{ if(b[0]<C&&b[1]<R&&canSwap(g,[c,r],b)) out.push([[c,r],b,sweetGroups(swapped(g,[c,r],b)).reduce((t,G)=>t+(SYMVAL[G.s]||1.5)*(G.cells.length-2),0)]); }); return out.sort((x,y)=>y[2]-x[2]); }
// take the matched symbols out, let the rest fall, and fill from the same reels you spin. from = the row each symbol fell from
function sweetDrop(g,cells){
  const gone=new Set(cells.map(String)), from=[], x=g.map((col,c)=>{ const free=col.map((_,r)=>r).filter(r=>!fixedCell(g,c,r)), keep=free.filter(r=>!gone.has(c+','+r)), n=free.length-keep.length, out=col.slice(); from[c]=col.map((_,r)=>r); free.forEach((r,i)=>{ if(i<n){ out[r]=rollSym(); from[c][r]=r-n; } else{ out[r]=col[keep[i-n]]; from[c][r]=keep[i-n]; } }); return out; });
  return {g:x,from};
}
// play one swap out to the end. No move (a is null) just clears what is already there
function sweetPlay(g,a,b,bet){
  let x=a?swapped(g,a,b):g.map(c=>c.slice()), win=0; const unit=SWEET_K*pullWorth()*bet, steps=[];
  for(let k=1;k<=SWEET_CHAIN;k++){ const G=sweetGroups(x); if(!G.length) break; const gone=[]; let pay=0; G.forEach(q=>{ q.cells.forEach(p=>{ if(!isLocked(p[0],p[1])) gone.push(p); }); q.pay=Math.max(1,Math.round(unit*(SYMVAL[q.s]||1.5)*(q.cells.length-2)*k)); pay+=q.pay; }); win+=pay; const d=gone.length?sweetDrop(x,gone):null; steps.push({groups:G,pay,chain:k,g:d?d.g:x,from:d?d.from:null}); if(!d) break; x=d.g; }
  return {start:a?swapped(g,a,b):g,steps,grid:x,win:Math.min(1e300,win)};
}
// never leave you with nothing to swap
function sweetReady(g){
  if(sweetMoves(g).length) return g; const C=g.length,R=g[0].length;
  for(let i=0;i<400;i++){ const x=g.map((col,c)=>col.map((s,r)=>fixedCell(g,c,r)?s:rollSym())); if(!sweetGroups(x).length&&sweetMoves(x).length) return x; } return null;
}
// every pull sets what this board's swaps are worth. 🍒 earn you more swaps
function sweetCheck(res){ if(!slotOn()||run.zen) return; run.swapBet=res.bet; const g=res.landed||res.grid; if(g.flat().filter(x=>x==='CHERRY').length>=sweetNeed()||res.wins.some(w=>w.kind==='line'&&w.symbol==='CHERRY'&&(w.label||'').slice(0,4)==='LINE')){ const was=run.swaps; run.swaps=Math.min(SWEET_MAX,was+SWEET_MORE); res.swaps=run.swaps-was; } }
const addSwaps=()=>{ run.swaps=Math.min(SWEET_MAX,(run.swaps||0)+SWEET_MOVES); run.swapBet=0; };      // at the start of a round
const canSweet=()=>slotOn()&&!run.zen&&run.phase==='play'&&run.swaps>0&&run.swapBet>0&&!meltReady()&&!!run.grid;
// out of pulls or caps with swaps in hand: they are your way out, so the House waits
const lastSwaps=()=>canSweet()&&run.bank<run.quota&&(run.spinsLeft<=0||run.bank<1&&!freeNow());
// one swap, already worked out and saved before anything moves on screen
function sweetTurn(a,b){ const res=sweetPlay(run.grid,a,b,run.swapBet); res.a=a; res.b=b; run.swaps--; gain(res.win); run.grid=res.grid; return res; }
function sweetAuto(){ let t=0; while(canSweet()){ const m=sweetMoves(run.grid)[0]; if(!m) break; t+=sweetTurn(m[0],m[1]).win; } return t; }

// ---------- the screen ----------
let sweetSel=null, swiped=-1e9;
function slide(e,x,y,ms,ease){ if(!e||!e.animate||calm()||speed()>=8) return; e.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],{duration:ms/speed(),easing:ease||'cubic-bezier(.3,0,.5,1)'}); }
function sweetPick(p){ document.querySelectorAll('.cell.picked').forEach(e=>e.classList.remove('picked')); sweetSel=p; if(p) cellAt(p[0],p[1]).classList.add('picked'); }
// the button, the pink frame and the nudge towards a good swap. Called whenever the controls are
let hintK='';
function renderSweet(){
  const B=$('sweet-btn'), show=slotOn()&&!run.zen; B.hidden=!show; const on=show&&!!run.sweet, live=on&&!busy&&canSweet()&&!shownClassic; $('machine').classList.toggle('sweet',on); if(!show) return;
  html(B,'🍬 SWAP <b>'+(run.swaps||0)+'</b>'); B.classList.toggle('on',on); B.setAttribute('aria-pressed',on); B.disabled=run.phase!=='play'; if(!live&&sweetSel) sweetPick(null);
  const m=live?sweetMoves(run.grid)[0]:null, k=m?JSON.stringify(m):'', P=$('sweetpill'), t=!on||busy||run.phase!=='play'?'':meltReady()?'🍬 LOCKDOWN FIRST':!run.swaps?'🍬 NO SWAPS LEFT':!run.swapBet||shownClassic?'🍬 PULL FIRST':m?'🍬 SWAP TWO':'🍬 NO MATCH HERE'; P.hidden=!t; if(t) txt(P,t);
  if(k!==hintK||m&&!cellAt(m[0][0],m[0][1]).classList.contains('swapme')){ hintK=k; document.querySelectorAll('.cell.swapme').forEach(e=>e.classList.remove('swapme')); if(m) [m[0],m[1]].forEach(p=>cellAt(p[0],p[1]).classList.add('swapme')); }
}
function toggleSweet(){ if(run.phase!=='play'||!slotOn()||run.zen) return; if(run.sweet&&lastSwaps()){ toast('Use your swaps. They are all that is keeping the House away'); return; } run.sweet=run.sweet?0:1; sfx('tick'); if(!busy){ clearLights(); refreshControls(); } else renderSweet(); save();
  if(run.sweet&&!run.toldSwap){ run.toldSwap=1; toast('🍬 Between pulls, tap a symbol then the one next to it, or swipe. 3 in a row or column pops. A 🍒 line gives you '+SWEET_MORE+' more swaps',true); } }
function sweetTap(c,r){
  if(busy) return; if(performance.now()-swiped<120) return; if(!canSweet()||shownClassic){ toast(meltReady()?'Your Lockdown is waiting. Pull first':!run.swaps?'No swaps left. You get '+SWEET_MOVES+' a round, and '+SWEET_MORE+' more for a 🍒 line':'Pull first, then swap what lands'); return; }
  const p=[c,r], a=sweetSel; if(fixedCell(run.grid,c,r)){ toast('That one is stuck in place'); return; }
  if(!a||String(a)===String(p)){ sweetPick(a?null:p); sfx('tick'); return; } if(Math.abs(a[0]-c)+Math.abs(a[1]-r)!==1){ sweetPick(p); sfx('tick'); return; } sweetTry(a,p);
}
function sweetTry(a,b){ sweetPick(null); if(canSweet()&&canSwap(run.grid,a,b)){ sweetGo(a,b); return; } [a,b].forEach(p=>replay(cellAt(p[0],p[1]),'nope')); sfx('miss',.4); }
// the lever plays your last swaps for you when there is nothing else left to do
function sweetPull(){ const m=sweetMoves(run.grid)[0]; if(m) sweetGo(m[0],m[1]); }
function forceSweet(){ run.sweet=1; if(!sweetMoves(run.grid).length){ const g=sweetReady(run.grid); if(!g){ run.swaps=0; return false; } run.grid=g; } shownClassic=false; for(let c=0;c<run.cols;c++) setReel(c,run.grid); clearLights(); banner('LAST SWAPS','big','nothing else left. Swap your way out'); return true; }
function sweetGo(a,b){
  busy=true; clearLights(); const before=run.bank, res=sweetTurn(a,b); save(); const banked=run.bank; run.bank=before; refreshControls();
  const C=run.cols,R=run.rows, put=g=>{ for(let c=0;c<C;c++) for(let r=0;r<R;r++) setCell(c,r,g[c][r]); }, cp=$('combopill'), h=cellAt(0,0).offsetHeight, w=C>1?cellAt(1,0).parentNode.offsetLeft-cellAt(0,0).parentNode.offsetLeft:0; let got=0,i=0;
  { put(res.start); const dx=(b[0]-a[0])*w, dy=(b[1]-a[1])*h; slide(cellAt(a[0],a[1]),dx,dy,140); slide(cellAt(b[0],b[1]),-dx,-dy,140); sfx('tick'); }
  const step=()=>{ if(i>=res.steps.length){ finish(); return; } const s=res.steps[i++]; got+=s.pay; cp.classList.add('on'); cp.style.setProperty('--h',(320+i*40)%360); txt($('cp-combo'),s.chain>1?'CHAIN ×'+s.chain:'POP'); txt($('cp-score'),'+'+fmt(got)); replay(cp,'bump');
    let n=0; s.groups.forEach(G=>G.cells.forEach(p=>{ n++; replay(cellAt(p[0],p[1]),'burst'); if(speed()<8&&n<10){ const q=mid({reel:p[0],row:p[1]}); for(let k=0;k<3;k++) bit(q[0],q[1],(Math.random()-.5)*6,-2-Math.random()*3,.25,'hsl('+(300+Math.random()*120)+',95%,70%)',4,26); } })); fxGo(); SND.pops(Math.min(6,n),Math.min(11,i*2),speed()); if(s.chain>=3) shakeApp();
    after(190,()=>{ document.querySelectorAll('.cell.burst').forEach(e=>e.classList.remove('burst')); put(s.g); if(s.from) s.from.forEach((col,c)=>col.forEach((f,r)=>{ if(f!==r) slide(cellAt(c,r),0,(f-r)*h,200+40*(r-f),'cubic-bezier(.4,0,.7,1.25)'); })); after(260,step); }); };
  const finish=()=>{ run.bank=banked; renderHUD(); after(140,()=>{ cp.classList.remove('on'); banner('SWAP PAID','win','+'+fmt(res.win)+' caps'); settle(); }); };
  after(150,step);
}

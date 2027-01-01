// ---------- SWEET SPOT: a 🍒 line, or a lot of 🍒, turns the reels into a swapping game for 3 moves. Rules first, then the screen ----------
const SWEET_MOVES=3, SWEET_ROUND=2, SWEET_K=.4, SWEET_CHAIN=10;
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
function canSwap(g,a,b){ return Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])===1 && !fixedCell(g,a[0],a[1]) && !fixedCell(g,b[0],b[1]) && g[a[0]][a[1]]!==g[b[0]][b[1]] && sweetGroups(swapped(g,a,b)).length>0; }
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
function sweetCheck(res){ if(!slotOn()||run.zen||res.classic||res.bags||run.sweet||(run.sweets||0)>=SWEET_ROUND) return; const g=res.landed||res.grid; if(g.flat().filter(x=>x==='CHERRY').length>=sweetNeed()||res.wins.some(w=>w.kind==='line'&&w.symbol==='CHERRY'&&(w.label||'').slice(0,4)==='LINE')){ run.sweet={left:SWEET_MOVES,won:0,bet:res.bet,fresh:1}; run.sweets=(run.sweets||0)+1; } }
// one turn, already worked out and saved before anything moves on screen
function sweetTurn(a,b){ const S=run.sweet, res=sweetPlay(run.grid,a,b,S.bet); res.a=a; res.b=b; if(a) S.left--; S.fresh=0; S.won=Math.min(1e300,S.won+res.win); gain(res.win); let g=res.grid; if(S.left>0){ g=sweetReady(res.grid); res.mixed=g&&g!==res.grid?g:null; } run.grid=g||res.grid; res.total=S.won; if(S.left<=0||!g){ run.sweet=null; res.over=true; } return res; }
function sweetAuto(){ let t=0; while(run.sweet){ const m=run.sweet.fresh?null:sweetMoves(run.grid)[0]; if(!run.sweet.fresh&&!m){ run.sweet=null; break; } t+=sweetTurn(m&&m[0],m&&m[1]).win; } return t; }

// ---------- the screen ----------
let sweetSel=null, swiped=-1e9;
function slide(e,x,y,ms,ease){ if(!e||!e.animate||calm()||speed()>=8) return; e.animate([{transform:'translate('+x+'px,'+y+'px)'},{transform:'none'}],{duration:ms/speed(),easing:ease||'cubic-bezier(.3,0,.5,1)'}); }
function sweetPick(p){ document.querySelectorAll('.cell.picked').forEach(e=>e.classList.remove('picked')); sweetSel=p; if(p) cellAt(p[0],p[1]).classList.add('picked'); }
function showSweet(){                         // waiting for your swap
  const S=run.sweet, m=$('machine'), P=$('sweetpill'); m.classList.add('sweet'); $('aura').classList.add('spin'); P.hidden=false; txt(P,'🍬 '+S.left+(S.left===1?' SWAP LEFT':' SWAPS LEFT')); clearLights(); refreshControls();
  if(S.fresh){ banner('SWEET SPOT!','big',S.left+' swaps. Line up 3 in a row or column'); sfx('hit'); shakeApp(); busy=true; after(700,()=>{ busy=false; if(run.sweet) sweetGo(null,null); }); return; }
  const h=sweetMoves(run.grid)[0]; document.querySelectorAll('.cell.swapme').forEach(e=>e.classList.remove('swapme')); if(h) [h[0],h[1]].forEach(p=>cellAt(p[0],p[1]).classList.add('swapme'));
}
function sweetTap(c,r){
  if(busy||!run.sweet||run.sweet.fresh||performance.now()-swiped<120) return; const p=[c,r], a=sweetSel; if(fixedCell(run.grid,c,r)){ toast('That one is stuck in place'); return; }
  if(!a||String(a)===String(p)){ sweetPick(a?null:p); sfx('tick'); return; } if(Math.abs(a[0]-c)+Math.abs(a[1]-r)!==1){ sweetPick(p); sfx('tick'); return; } sweetTry(a,p);
}
function sweetTry(a,b){ sweetPick(null); if(canSwap(run.grid,a,b)){ sweetGo(a,b); return; } [a,b].forEach(p=>replay(cellAt(p[0],p[1]),'nope')); sfx('miss',.4); }
function sweetPull(){ if(run.sweet.fresh){ sweetGo(null,null); return; } const m=sweetMoves(run.grid)[0]; if(m) sweetGo(m[0],m[1]); else{ run.sweet=null; endSweet(); } }
function endSweet(){ $('machine').classList.remove('sweet'); $('sweetpill').hidden=true; document.querySelectorAll('.cell.swapme,.cell.picked').forEach(e=>e.classList.remove('swapme','picked')); settle(); }
function sweetGo(a,b){
  busy=true; document.querySelectorAll('.cell.swapme').forEach(e=>e.classList.remove('swapme')); const before=run.bank, res=sweetTurn(a,b); save(); const banked=run.bank; run.bank=before; refreshControls();
  const C=run.cols,R=run.rows, put=g=>{ for(let c=0;c<C;c++) for(let r=0;r<R;r++) setCell(c,r,g[c][r]); }, cp=$('combopill'), P=$('sweetpill'), h=cellAt(0,0).offsetHeight, w=C>1?cellAt(1,0).parentNode.offsetLeft-cellAt(0,0).parentNode.offsetLeft:0; let got=0,i=0;
  if(a){ put(res.start); const dx=(b[0]-a[0])*w, dy=(b[1]-a[1])*h; slide(cellAt(a[0],a[1]),dx,dy,170); slide(cellAt(b[0],b[1]),-dx,-dy,170); sfx('tick'); } P.hidden=true;
  const step=()=>{ if(i>=res.steps.length){ finish(); return; } const s=res.steps[i++]; got+=s.pay; cp.classList.add('on'); cp.style.setProperty('--h',(320+i*40)%360); txt($('cp-combo'),s.chain>1?'CHAIN ×'+s.chain:'POP'); txt($('cp-score'),'+'+fmt(got)); replay(cp,'bump');
    let n=0; s.groups.forEach(G=>G.cells.forEach(p=>{ n++; replay(cellAt(p[0],p[1]),'burst'); if(speed()<8&&n<10){ const q=mid({reel:p[0],row:p[1]}); for(let k=0;k<3;k++) bit(q[0],q[1],(Math.random()-.5)*6,-2-Math.random()*3,.25,'hsl('+(300+Math.random()*120)+',95%,70%)',4,26); } })); fxGo(); SND.pops(Math.min(6,n),Math.min(11,i*2),speed()); if(s.chain>=3) shakeApp();
    after(230,()=>{ document.querySelectorAll('.cell.burst').forEach(e=>e.classList.remove('burst')); put(s.g); if(s.from) s.from.forEach((col,c)=>col.forEach((f,r)=>{ if(f!==r) slide(cellAt(c,r),0,(f-r)*h,200+40*(r-f),'cubic-bezier(.4,0,.7,1.25)'); })); after(330,step); }); };
  const finish=()=>{ run.bank=banked; renderHUD(); if(res.mixed){ put(res.mixed); for(let c=0;c<C;c++) for(let r=0;r<R;r++) slide(cellAt(c,r),0,-h*.6,220); }
    after(res.steps.length?260:60,()=>{ cp.classList.remove('on'); if(res.over){ banner('SWEET SPOT PAID','big','+'+fmt(res.total)+' caps'); if(speed()<8) confetti(1); endSweet(); return; } settle(); }); };
  after(a?190:60,step);
}

// ---------- the reels. Each one is a tape of its own symbols that rolls down, lands hard and then never changes ----------
const TAPE=10, tapes=[];                       // symbols on the rolling tape. The ones on show are on top of these
const tapeSym=()=>SY[strips&&strips.length?strips[Math.random()*strips.length|0]:randSym()].e;
function buildTapes(){ tapes.length=0; [...$('reels').children].forEach((R,c)=>{ const mk=k=>{ const e=document.createElement('div'); e.className=k; e.setAttribute('aria-hidden','true'); return e; }, up=mk('rpeek up'), dn=mk('rpeek dn'), T=mk('tape'); txt(up,tapeSym()); txt(dn,tapeSym()); const n=TAPE+run.rows+1; for(let i=0;i<n;i++) T.appendChild(mk('tc')); R.append(up,dn,T); tapes[c]={R,T,up,dn,n,A:null}; }); }
function rollReel(c,res){                      // start turning. The loop joins up with itself, so it never jumps
  const t=tapes[c]; if(!t||calm()||speed()>=8) return; const k=strips?strips.length+strips.join(''):''; if(t.k!==k){ t.k=k; const L=Array.from({length:TAPE},tapeSym); for(let i=0;i<t.n;i++) txt(t.T.children[i],L[i%TAPE]); }      // the tape is only redrawn when your reels change
  for(let r=0;r<run.rows;r++) cellAt(c,r).classList.toggle('keep',!!(res.raw[c]&&(res.raw[c][r]==='BROKEN'||BOOM[res.raw[c][r]]&&shown[c][r]===res.raw[c][r]))); t.R.classList.add('rolling'); if(t.A) t.A.cancel();
  t.A=t.T.animate([{transform:'translateY(-'+TAPE/t.n*100+'%)'},{transform:'none'}],{duration:TAPE*46,iterations:Infinity}); t.A.playbackRate=Math.max(1,speed()); }
function landReel(c,g){                        // the last stretch: what was on show runs off the bottom as the result drops in, overshoots a touch and settles
  const t=tapes[c]; setReel(c,g); if(!t) return; t.R.classList.remove('hot'); const was=!!t.A; if(t.A){ t.A.cancel(); t.A=null; } if(!was||speed()>=8){ t.R.classList.remove('rolling'); return; }
  txt(t.up,tapeSym()); txt(t.dn,tapeSym()); const R=run.rows, ms=240/speed(), ease='cubic-bezier(.25,.9,.45,1)', drop=[{transform:'translateY(-'+(R+1)*100+'%)',easing:ease},{transform:'translateY(13%)',offset:.68,easing:'ease-out'},{transform:'translateY(-3%)',offset:.87},{transform:'none'}];
  t.R.classList.remove('rolling'); t.R.classList.add('landing'); for(let r=0;r<R;r++){ const e=cellAt(c,r); if(!e.classList.contains('ice')&&!e.classList.contains('keep')) e.animate(drop,{duration:ms}); } t.up.animate(drop,{duration:ms}); t.dn.animate(drop,{duration:ms});
  const A=t.T.animate([{transform:'none',easing:ease},{transform:'translateY('+(R+1)/t.n*100+'%)',offset:.68},{transform:'translateY('+(R+1)/t.n*100+'%)'}],{duration:ms}); A.onfinish=A.oncancel=()=>{ if(!t.A) t.R.classList.remove('landing'); }; }
function thunk(c){ if(speed()<8){ sfx('tick',.9); beep(92-c*5,.07,'sine',.09); vib(c===run.cols-1?14:7); } else if(!c) sfx('tick',.3); }
// what the symbols did to each other happens while the reels turn, so each reel lands on its final answer. This only marks where
function landFX(res,c){ if(speed()>=8) return; (res.pre||[]).forEach(s=>{ const L=s.cells.filter(x=>x.c===c); if(!L.length) return; L.forEach(x=>replay(cellAt(x.c,x.r),'morph'));
  if(s.fx==='bomb') (s.src||[]).filter(p=>p[0]===c).forEach(p=>{ const q=mid({reel:p[0],row:p[1]}); blast(q[0],q[1],46,5); boomSfx(.1); }); if(s.fx==='vine'){ const q=mid({reel:c,row:L[0].r}), top=$('machine').getBoundingClientRect().top; bolts.push({pts:[[q[0]+30,top],[q[0]-8,(top+q[1])/2],q],life:22,c:'#6fd44f'}); fxGo(); } }); }
function animateSpin(res, done){
  clearLights(); shownClassic=!!res.classic; const C=run.cols, G=res.landed||res.raw; let stopped=0, wait=0;
  document.querySelectorAll('.cell.ice').forEach(e=>{ if(res.classic) e.classList.remove('ice','coral'); });
  for(let c=0;c<C;c++) rollReel(c,res);
  const turn=(c,n,end)=>{ let ticks=n, slow=0; const step=()=>{ if(speed()>=8) ticks=1; if(wait&&c===stopped&&!slow){ slow=1; ticks+=wait; const t=tapes[c]; if(t&&t.A){ t.A.playbackRate=.62; t.R.classList.add('hot'); } }
      if(--ticks<=0){ landReel(c,G); thunk(c); landFX(res,c); end(c); return; } if(c===stopped&&ticks%2) sfx('tick',.16); after(wait&&slow?70:55,step); }; after(55,step); };
  for(let c=0;c<C;c++) turn(c,6+c*3,()=>{ wait=Math.max(bagReel(res,c),lineReel(res,c)); if(++stopped<C) return; $('machine').classList.remove('tense');
    const fin=()=>after(speed()<8?170:0,()=>runSteps(res,done)), n=res.steps[0]; if(!n||n.fx!=='nudge'){ fin(); return; }
    banner('👉 NUDGE','win','that reel goes again'); res.steps=res.steps.slice(1); const k=n.cells[0].c, g=G.map(x=>x.slice()); n.cells.forEach(x=>{ g[x.c][x.r]=x.s; }); after(260,()=>{ rollReel(k,res); const t=tapes[k]; if(t.A) t.R.classList.add('hot'); after(650,()=>{ landReel(k,g); thunk(k); fin(); }); }); });
}

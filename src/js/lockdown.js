// ---------- the prize board, the reels slowing down for 💰, and the LOCKDOWN itself ----------
const phone=matchMedia('(max-width:600px)');
const short=n=>n<1000?fmt(n):n<1e6?(n<1e4?(n/1e3).toFixed(1).replace('.0',''):Math.round(n/1e3))+'K':fmt(n);
const spinBet=()=>run.zen?10:run.bet;
const PRIZE_IDS=['grand','major','minor','mini'];
function renderBoard(){ if(run.phase!=='play'&&!run.worth) return; PRIZE_IDS.forEach(id=>txt($('pz-'+id),short(prizeOf(id,spinBet())))); }
// everything you own in one line on a phone. Tap it for the whole list
function renderBuild(){
  const ids=CHARM_IDS.filter(has), n=ids.reduce((a,k)=>a+cnt(k),0)+Object.keys(run.leg).length, who=CALLER_IDS.filter(lvl);
  html($('build-btn'),'<span>🃏 <b>'+n+'</b></span><span class="bb-who">'+(who.length?who.map(k=>CALLERS[k].e).join(''):'no callers yet')+'</span><span>MULT <b>×'+fmtX(multG())+'</b></span>'+(run.inferno>1?'<span class="bb-fire">🔥 ×'+fmtX(run.inferno)+'</span>':'')+'<i>›</i>');
}
function openBuild(){
  const row=(e,n,d,x)=>'<div class="prow"><span class="ce">'+e+'</span><span><b>'+n+(x?' <i>'+x+'</i>':'')+'</b><br><small>'+d+'</small></span></div>';
  let h='<div class="pillbox">'+$('multbar').innerHTML+'</div><h3>Charms</h3>';
  h+=CHARM_IDS.filter(has).map(k=>row(CHARMS[k].e,CHARMS[k].name,sx(CHARMS[k].desc),cnt(k)>1?'x'+cnt(k):'')).join('')||'<p class="lead">None yet.</p>';
  h+=Object.keys(run.leg).map(k=>row(LEGENDS[k].e,LEGENDS[k].name,sx(LEGENDS[k].desc))).join('');
  const who=CALLER_IDS.filter(lvl); if(who.length) h+='<h3>Callers</h3>'+who.map(k=>row(CALLERS[k].e,CALLERS[k].name,CALLERS[k].gain(lvl(k))+' <em>Price: '+CALLERS[k].price+'</em>','level '+lvl(k))).join('');
  $('build-body').innerHTML=h; openOnly('scrim-build'); sfx('tick');
}
// ---------- suspense. The result is already decided and this never changes it: the last reels only slow down when you really are 1 or 2 bags short ----------
function bagReel(res,c){                       // a reel just stopped: ring for each bag on it, and say how many more ticks the next reels should take
  if(res.classic||speed()>=8) return 0; const need=bagNeed(); let had=0, now=0; for(let i=0;i<=c;i++) res.raw[i].forEach((s,r)=>{ if(s==='CAPS'){ now++; if(i<c) had++; else if(now>=2) replay(cellAt(c,r),'bagpop'); } });
  if(now>had&&now>=2) SND.pops(1,Math.min(11,now),speed());
  const near=c<run.cols-1&&now>=need-2&&now<need; $('machine').classList.toggle('tense',near); if(near&&now>had) banner(need-now===1?'ONE MORE 💰':'TWO MORE 💰','big'); return near?9:0;
}
// ---------- a line that is still alive. The cells it is on light up, and the next reel takes longer the further it has got ----------
function lineReel(res,c){
  if(!slotOn()||speed()>=8) return 0; const had=run.rules; if(res.classic) run.rules={}; const a=c>0?alive(res.raw,c):null; run.rules=had; const was=document.querySelectorAll('.cell.live').length; clearLive();
  if(!a) return 0; a.cells.forEach(p=>{ const e=cellAt(p[0],p[1]); if(e) e.classList.add('live'); }); const more=c<run.cols-1, rich=SYMVAL[a.s]>=2.5; if(a.n>2||(rich&&!was)) SND.pops(1,Math.min(11,a.n*2),speed());
  if(!more) return 0; if(a.n>=3) $('machine').classList.add('tense'); return a.n===2?(res.classic?9:rich?8:4):a.n===3?(res.classic?13:9):15; }
function clearLive(){ document.querySelectorAll('.cell.live').forEach(e=>e.classList.remove('live')); }
// the payline itself, drawn through the middle of the winning cells
function drawLine(w){ if(!w.label||w.label.slice(0,4)!=='LINE'||speed()>=8) return; const by={}; w.cells.forEach(m=>{ (by[m.reel]=by[m.reel]||[]).push(m); }); let at=null; const pts=Object.keys(by).sort((a,b)=>a-b).map(k=>{ const m=by[k].slice().sort((x,y)=>at?Math.abs(x.row-at.row)-Math.abs(y.row-at.row):0)[0]; at=m; return mid(m); }); bolts.push({pts,flat:1,life:26,c:'hsl('+w.hue+',95%,70%)'}); fxGo(); }
// ---------- the feature ----------
function bagTile(b){ const e=document.createElement('div'); e.className='bag'+(b.prize?' bag-prize p-'+b.prize:''); e.style.gridArea=(b.r+1)+'/'+(b.c+1); e.innerHTML='<span>'+SY.CAPS.e+'</span><b>'+(b.v===undefined?'':b.prize?b.prize.toUpperCase():short(b.v))+'</b>'; return e; }
function bagLayer(){ const B=$('bags'); if(!auraAt) measureAura(); const [x,y,w,h]=auraAt; B.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;grid-template-columns:repeat('+run.cols+',1fr);grid-template-rows:repeat('+run.rows+',1fr)'; return B; }
// the bags that set it off stay lit until you pull
function showWaiting(){ const B=$('bags'), k=meltReady()&&run.bags&&!busy?JSON.stringify([run.bags,auraAt]):''; if(B._w===k) return; B._w=k; B.innerHTML=''; if(k){ const L=bagLayer(); run.bags.forEach(p=>L.appendChild(bagTile({c:p[0],r:p[1]}))); } }
function lockdown(){
  busy=true; run.melt=0; run.don=0; pullWorth(); const before=run.bank, res=lockSpin(spinBet());
  gain(res.win); if(res.win>0) run.heat=on('scene','arsonist')?(run.heat>>1)+1:0; if(res.sevenPay){ gain(res.sevenPay); run.nukeWon=Math.min(1e300,run.nukeWon+res.sevenPay); } run.grid=res.grid; run.locks=[]; save();
  const banked=run.bank; run.bank=before; refreshControls();
  const m=$('machine'), pill=$('lockpill'), B=bagLayer(), C=run.cols, R=run.rows, held={}, total=C*R-run.px.broken.length; B._w='on'; B.innerHTML=''; m.classList.remove('tense'); m.classList.add('lockdown'); $('aura').classList.add('spin'); clearLights(); shownClassic=false; pill.hidden=false; sfx('jackpot'); shakeApp();
  const tell=(left,back)=>{ txt(pill,left?'🔒 '+left+(left===1?' PULL LEFT':' PULLS LEFT'):'🔒 LOCKED'); pill.classList.toggle('last',left===1); if(back&&speed()<8) replay(pill,'pop'); banner('LOCKDOWN','big',Object.keys(held).length+' of '+total+' locked. Fill them all for the GRAND'); };
  const drop=(b,i)=>{ held[b.c+','+b.r]=1; setCell(b.c,b.r,'CAPS'); B.appendChild(bagTile(b)); SND.pops(1,Math.min(11,i),speed()); if(b.prize){ vib(40); if(speed()<8) shakeApp(); } };
  const inOrder=(L,gap,done)=>{ let i=0; const go=()=>{ if(i>=L.length){ done(); return; } drop(L[i],Object.keys(held).length); i++; after(gap,go); }; go(); };
  let k=0; const roll=()=>{ if(k>=res.rolls.length){ after(350,collect); return; } const x=res.rolls[k++], from=k>1?res.rolls[k-2].left:lockPulls(); tell(from-1);
    let t=speed()>=8?1:total-Object.keys(held).length<=2?16:from===1?11:7; const tick=()=>{ for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(!held[c+','+r]&&res.grid[c][r]!=='BROKEN') txt(cellAt(c,r),SY[randSym()].e); sfx('tick',.22);
      if(--t>0){ after(60,tick); return; } inOrder(x.fresh,170,()=>{ if(x.fresh.length) tell(lockPulls(),true); after(x.fresh.length?240:200,roll); }); }; tick(); };
  // count them up, small to big, prizes last
  const collect=()=>{ tell(0); pill.hidden=true; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(!held[c+','+r]) setCell(c,r,res.grid[c][r]); const L=[...B.children].map((e,i)=>[e,res.bags.find(b=>b.c+1===+e.style.gridColumnStart&&b.r+1===+e.style.gridRowStart)]).sort((a,b)=>(a[1].prize?1:0)-(b[1].prize?1:0)||a[1].v-b[1].v), cp=$('combopill'); let sum=0, i=0; cp.classList.add('on'); cp.style.setProperty('--h',48);
    const next=()=>{ if(i>=L.length){ after(500,()=>finish(cp)); return; } const [e,b]=L[i++]; sum=Math.min(1e300,sum+b.v); e.classList.add('paid'); txt($('cp-combo'),b.prize?b.prize.toUpperCase()+' JACKPOT':'💰 '+i+' of '+L.length); txt($('cp-score'),'+'+fmt(sum)); replay(cp,'bump'); SND.pops(b.prize?4:1,Math.min(11,i),speed()); if(b.prize&&speed()<8){ shakeApp(); cannon(i%2?-1:1,30); } after(b.prize?BEAT*2:L.length>14?BEAT/4:BEAT/2,next); }; next(); };
  const finish=cp=>{ cp.classList.remove('on'); m.classList.remove('lockdown'); pill.hidden=true; B.innerHTML=''; B._w=''; run.bank=banked; renderHUD(); banner(res.full?'THE GRAND!':'LOCKDOWN PAID','big','+'+fmt(res.win)+' caps'); if(speed()<8){ cannon(-1,50); cannon(1,50); }
    if(res.full) showJackpot(res.win,()=>allSeven(res.sevenPay),'GRAND',null); else after(300,settle); };
  tell(lockPulls()); inOrder(res.bags.filter(b=>!b.t),90,()=>after(250,roll));
}

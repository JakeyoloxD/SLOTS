function note(i){ if(speed()>4||SND.charm(i)) return; beep(330*Math.pow(2,Math.min(i,30)/12),0.09,'triangle',0.09); }      // each charm fires a semitone higher
function unlockAudio(){
  if(audioUnlocked) return; audioUnlocked=true;
  const c=ac(); if(c && c.state==='suspended') c.resume(); SND.load(); loadFiles();
  Object.values(sounds).forEach(s=>{ try{ if(s._used) return; s.muted=true; s.play().then(()=>{ if(!s._used){s.pause();s.currentTime=0;} s.muted=false; }).catch(()=>{s.muted=false;}); }catch(e){} });
}
document.addEventListener('touchstart',unlockAudio,{once:false});
document.addEventListener('click',unlockAudio,{once:false});

// ---------- toast ----------
let toastT=null, toastQ=[];
function toast(msg,raw){ if(!raw) msg=sx(msg); if(toastQ[toastQ.length-1]===msg) return; toastQ.push(msg); if(toastQ.length>5) toastQ.splice(1,1); if(!toastT) nextToast(); }
function nextToast(){ const t=$('toast'), m=toastQ[0]; if(!m){ t.classList.remove('on'); toastT=null; return; }
  t.textContent=m; t.classList.add('on'); toastT=setTimeout(()=>{ toastQ.shift(); nextToast(); }, toastQ.length>1?1500:Math.min(5000,1600+m.length*22)); }

// ---------- overlays ----------
function setInert(){ document.querySelector('.wrap').inert = !!document.querySelector('.scrim.on'); }   // no tabbing to buttons behind a panel
let opener=null;
function openOnly(id){ const was=scrimOn(), f=document.activeElement; if(!was&&f&&f!==document.body) opener=f; const sc0=$(id), again=was===sc0; document.querySelectorAll('.scrim').forEach(s=>s.classList.remove('on')); const sc=$(id); sc.classList.add('on'); if(mashing()){ sc.classList.add('fresh'); setTimeout(()=>sc.classList.remove('fresh'),450); } const p=$(id).querySelector('.panel'); if(p){ p.scrollTop=0; } setInert(); if(!again){ const t=p||sc; t.tabIndex=-1; t.focus({preventScroll:true}); } }
function closeAll(){ const was=scrimOn(); document.querySelectorAll('.scrim').forEach(s=>s.classList.remove('on')); setInert(); if(was&&opener&&document.contains(opener)&&opener.offsetParent) opener.focus({preventScroll:true}); if(was) opener=null; }
// Escape does what the panel's own way out does. Panels that need a decision have none, so it does nothing there
const WAYOUT={'scrim-menu':'menu-close','scrim-store':'store-close','scrim-burn':'altar-back','scrim-machine':'machine-close','scrim-zen':'zen-back','scrim-fs':'fs-close','scrim-rank':'rank-go','scrim-break':'break-go','scrim-god':'god-done','scrim-win':'win-more'};
function escape(){ const L=[...document.querySelectorAll('.scrim.on')], s=L[L.length-1]; if(!s) return false; const b=WAYOUT[s.id]?$(WAYOUT[s.id]):s.querySelector('[data-close]'); if(b) b.click(); return !!b; }

// ---------- clock (reg: 12h local time) ----------
function tickClock(){ const d=new Date(); let h=d.getHours(); const m=d.getMinutes();
  const ap=h>=12?'PM':'AM'; h=h%12; if(h===0)h=12;
  $('clock').textContent=(h<10?'0':'')+h+':'+(m<10?'0':'')+m+' '+ap; }
setInterval(tickClock,1000); tickClock();

// ---------- save/load ----------
function save(){ try{ localStorage.setItem(run.zen?ZEN_KEY:SAVE_KEY, JSON.stringify(run)); }catch(e){} }
function load(){
  try{
    const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(!s || !s.phase || s.phase==='title') return false;
    const r=Object.assign(freshRun(), s);
    if(s.v!==2){ r.v=2; r.er=r.round; r.grid=null; r.lastPlays=[]; }                 // runs from before callers existed carry on as they were
    for(const id in r.charms) if(!CHARMS[id] || !(r.charms[id]>0)) delete r.charms[id];
    ['bank','quota','spinsLeft','round','er','totalWon','bestWin','roundWon'].forEach(k=>{ if(!isFinite(r[k]) || r[k]===null) throw 0; });
    r.px=Object.assign(freshPx(), r.px); if(s.lives===undefined){ r.lives=LIVES; r.anger=1; } if(r.won===1&&r.nukes>=3) r.won=3;
    if(!s.art) ARTISTS.forEach(a=>SLOT_IDS.slice(0,((s.callers||{})[a]||0)+((s.perma||{})[a]||0)).forEach(k=>{ (r.art[a]=r.art[a]||{})[k]=1; if(!r.paint[k]) r.paint[k]=a; }));      // runs from before the paintwork get the parts their callers would have built
    if(s.inferno===undefined) r.inferno=1+5*(r.burns||0);                              // burns from before the sacrifice are worth something too
    if(r.slot){ r.rules=r.rules||{}; r.st=r.st||0; r.swaps=r.swaps||0; r.modes=(r.modes||['flip']).filter(m=>MODES[m]); if(!r.modes.length) r.modes=['flip']; if(!s.modes){ r.rows=3; r.cols=5; r.grown=0; r.grid=null; r.quota=Math.min(r.quota,1e299); } delete r.sweet; }
    run=r; if(s.lives===undefined && r.phase==='play') r.quota=Math.min(r.quota,Math.max(1,quotaFor(r.er)));      // runs from before the debts came down get the lower one
    if(s.num===undefined){ r.num=0; shrinkSave(r); }
    return true;
  }catch(e){ return false; }
}
function resume(){
  rebuildStrips(); clearLights(); buildReels(); banner('',''); busy=false; armed=null;
  if(run.phase==='dead'){ showDead(); return; }
  if(!run.store) newStore();                       // saves from before the store existed
  run.store.stock=run.store.stock.filter(o=>o && CHARMS[offId(o)]);
  if(run.phase==='shop'){ const s=run.shop;
    if(!s || !Array.isArray(s.over) || (s.call && typeof s.call[0]==='string')) openDraft(!!(s&&s.starter), {interest:s?s.interest:0}); else showShop(); return; }
  closeAll(); settle();
}


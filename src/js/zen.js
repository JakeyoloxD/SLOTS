// ---------- zen mode: unlocked by beating the House ----------
// No bets, no debt, no losing. Same machine and same odds of landing shapes, on its own save, slowly unlocking every part.
const ZEN_KEY='mrhouse_zen_v1', MODE_KEY='mrhouse_mode', ZEN_BREATH=20;
const zenOpen=()=>wins()>0;
const zenOn=()=>!!(run&&run.zen);
let zenAuto=false, zenLeave=false, zenIdle=0, zenLock=null;
// the order things arrive in: your first place gets finished first, then each new one opens with its scene
function zenSteps(first){
  const extra=[['sup','CHERRY'],['grow'],['sup','BELL'],['sup','ACE'],['grow'],['sup','CAPS'],['sup','DIAMOND'],['grow'],['sup','ROBOT'],['sup','ATOM']], out=[]; let n=0;
  [first].concat(ARTISTS.filter(a=>a!==first)).forEach((a,i)=>(i?['scene']:[]).concat('sound','frame','reels','lever').forEach(s=>{ out.push(['part',a,s]); if(++n%2===0&&extra.length) out.push(extra.shift()); }));
  return out.concat(extra);
}
const zenNeed=n=>6+n*2;                         // wins needed for the next one
function zenName(s){ return s[0]==='part' ? artIcon(s[2],s[1])+' '+WORK[s[2]][s[1]][0] : s[0]==='sup' ? SUPER[s[1]].e+' '+SUPER[s[1]].name : '🎰 A bigger machine'; }
function zenGive(s){
  if(s[0]==='part'){ const [,a,k]=s, had=run.paint[k]; (run.art[a]=run.art[a]||{})[k]=1; if(!had) run.paint[k]=a; toast('🌙 '+zenName(s)+(had?' is yours. Tap your machine\'s name to use it':' joins your machine')); }
  else if(s[0]==='sup'){ goSuper(s[1]); toast('🌙 '+SY[s[1]].base+' becomes '+zenName(s),true); }
  else { growNow(); run.grid=null; toast('🌙 Your machine grows to '+run.cols+'×'+run.rows); }
  rebuildStrips(); if(!run.grid) run.grid=rollGrid(); buildReels(); SND.debt(); confetti(.5);
}
function freshZen(first){ const r=Object.assign(freshRun(),{zen:first,zw:0,zu:0,zt:0,phase:'play',modes:['flip'],mi:0,rig:0,calm:null,bank:0,quota:1e300,spinsLeft:99,bet:10,round:1}); r.art[first]={scene:1}; r.paint.scene=first; return r; }
function loadZen(){ try{ const s=JSON.parse(localStorage.getItem(ZEN_KEY)); if(!s||ARTISTS.indexOf(s.zen)<0) return null; const r=Object.assign(freshZen(s.zen),s); r.modes=(r.modes||['flip']).filter(m=>MODES[m]); r.bloom=0; if(!r.modes.length&&!r.calm) r.modes=['flip']; r.px=Object.assign(freshPx(),r.px); return r; }catch(e){ return null; } }
function zenMode(v){ try{ v?localStorage.setItem(MODE_KEY,'zen'):localStorage.removeItem(MODE_KEY); }catch(e){} document.body.classList.toggle('zen',!!v); }
function enterZen(){
  if(!zenOpen()){ toast('🔒 Beat the House to unlock Zen mode'); return; } if(busy){ toast('Finishing spin…'); return; }
  const z=loadZen(); if(!z){ renderZenPick(); openOnly('scrim-zen'); return; } startZen(z);
}
function renderZenPick(){ const el=$('zen-pick'); el.innerHTML=''; ARTISTS.forEach(a=>{ const b=document.createElement('button'); b.className='partbtn'; b.appendChild(thumb('scene',a)); const t=document.createElement('span'); t.innerHTML='<b>'+['The reef','The jungle','The burning city','The clockwork factory'][ARTISTS.indexOf(a)]+'</b>'; b.appendChild(t); b.onclick=()=>{ unlockAudio(); startZen(freshZen(a)); }; el.appendChild(b); }); }
function startZen(z){
  if(run&&!run.zen&&run.phase!=='title') save();                 // your real run is put away exactly as it was
  run=z; run.phase='play'; armed=null; artView=null; zenLeave=false; zenAuto=false; parts=[]; zenMode(true); rebuildStrips(); if(!run.grid) run.grid=rollGrid(); clearLights(); banner('',''); buildReels(); closeAll(); settle();
}
function leaveZen(){ zenAuto=false; if(busy){ zenLeave=true; renderZen(); return; } zenLeave=false; save(); parts=[]; zenMode(false); zenWake();
  $('machine').classList.remove('lockdown','stakes','rigged'); if(load()) resume(); else { run=freshRun(); rebuildStrips(); clearLights(); buildReels(); refreshControls(); openOnly('scrim-title'); } }
// between pulls: count the wins, hand over anything new, breathe, carry on
function zenSettle(){
  busy=false; artView=null; run.bank=0; run.don=0; run.spinsLeft=99; run.quota=1e300; run.roundWon=0; run.locks=run.locks.filter(l=>l.coral); run.mulls=0;
  const S=zenSteps(run.zen); while(!run.calm && run.zu<S.length && run.zw>=zenNeed(run.zu)){ run.zw-=zenNeed(run.zu); zenGive(S[run.zu++]); if(run.zu===S.length) toast('🌙 Everything is unlocked. Stay as long as you like'); }
  if(run.pulls>=ZEN_BREATH) artRound();
  zenIdle=performance.now(); refreshControls(); save(); if(zenLeave) leaveZen();
}
function zenCount(res){ run.bloom=0; run.zt++; if(res.win>0) run.zw++; }
function renderZen(){
  const S=zenSteps(run.zen), done=run.zu>=S.length, need=done?1:zenNeed(run.zu); $('zenfill').style.transform='scaleX('+(done?1:Math.min(1,run.zw/need))+')';
  $('zenlabel').textContent=run.calm ? '🎛️ Playground · '+fmt(run.zt)+' pulls' : done ? 'Everything unlocked · '+fmt(run.zt)+' pulls' : 'Next: '+zenName(S[run.zu])+' · '+run.zw+' of '+need+' wins';
  const a=$('zen-auto'); a.textContent=zenAuto?'❚❚ PAUSE':'▶ AUTO PLAY'; a.setAttribute('aria-pressed',zenAuto); $('zen-out').textContent=zenLeave?'LEAVING…':'LEAVE'; $('zen-god').classList.toggle('on',!!run.calm);
}
function zenWake(){ try{ if(zenAuto&&!zenLock&&navigator.wakeLock) navigator.wakeLock.request('screen').then(l=>{ if(!zenAuto){ l.release(); return; } zenLock=l; l.addEventListener('release',()=>{ zenLock=null; }); }).catch(()=>{}); else if(!zenAuto&&zenLock){ zenLock.release(); zenLock=null; } }catch(e){} }      // keeps a phone awake while it plays itself
function toggleAuto(){ unlockAudio(); zenAuto=!zenAuto; zenIdle=0; if(zenOn()) renderZen(); else renderAuto(); zenWake(); }
// auto play in a normal run: pulls until the round is over, waits for your choices, then carries on
function renderAuto(){ const a=$('auto-btn'); txt(a,zenAuto?'❚❚ PAUSE':'▶ AUTO'); a.classList.toggle('on',zenAuto); a.setAttribute('aria-pressed',zenAuto); }
function autoStop(){ return !zenOn() && (run.phase!=='play' || !!armed || lastChance()); }
setInterval(()=>{ if(zenAuto && !autoStop() && !busy && !document.hidden && !document.querySelector('.scrim.on') && performance.now()-zenIdle>(zenOn()?(rigOpen?500:900):450)){ if(zenOn()) zenPlay(); else pull(); } },150);


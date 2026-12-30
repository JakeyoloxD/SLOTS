// ---------- your settings: volume, mute and motion. Each has its own key, so saves are never touched ----------
const PREF={vol:'mrhouse_volume',mute:'mrhouse_mute',motion:'mrhouse_motion'};
function pref(k,v){ try{ if(v===undefined) return localStorage.getItem(PREF[k]); localStorage.setItem(PREF[k],v); }catch(e){} return null; }
let VOL=1, MUTED=pref('mute')==='1', motionPref=pref('motion'); { const v=parseFloat(pref('vol')); if(v>=0&&v<=1) VOL=v; }
// every sound in the game leaves through this one gain
let spkG=null;
const loud=()=>MUTED?0:VOL*VOL;                    // squared, so the slider feels even from end to end
function spk(){ const c=ac(); if(!c) return null; if(!spkG){ spkG=c.createGain(); spkG.gain.value=loud(); spkG.connect(c.destination); } return spkG; }
function setLoud(v,m){ if(v!=null){ VOL=Math.max(0,Math.min(1,v)); pref('vol',VOL); } if(m!=null){ MUTED=m; pref('mute',m?'1':'0'); } if(spkG) spkG.gain.setTargetAtTime(loud(),ac().currentTime,.02); showLoud(); }
function showLoud(){ const b=$('mute-btn'), r=$('vol'), t=$('sound-btn'), off=MUTED||VOL===0; r.value=Math.round(VOL*100); $('vol-num').textContent=Math.round(VOL*100)+'%'; b.textContent=MUTED?'🔇 MUTED':'🔊 MUTE'; b.setAttribute('aria-pressed',MUTED); t.textContent=off?'🔇':'🔊'; }
// less motion: your choice wins, otherwise the phone or computer setting decides
const stillSys=matchMedia('(prefers-reduced-motion:reduce)');
const calm=()=>motionPref ? motionPref==='less' : stillSys.matches;
function showMotion(){ const on=calm(); document.documentElement.classList.toggle('calm',on); const b=$('motion-btn'); b.setAttribute('aria-pressed',on); b.innerHTML='🍃 LESS MOTION <b>'+(on?'ON':'OFF')+'</b>'; }
if(stillSys.addEventListener) stillSys.addEventListener('change',showMotion);

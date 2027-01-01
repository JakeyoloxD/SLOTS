// ========================================================
//  wire up
// ========================================================
$('start-btn').onclick=()=>{ unlockAudio(); startRun(); };
$('again-btn').onclick=()=>{ startRun(); };
$('lever').onclick=()=>{ unlockAudio(); tap(); };
// Space pulls. Mash it to speed up. Holding it down does nothing extra.
const scrimOn=()=>document.querySelector('.scrim.on');
document.addEventListener('keydown',e=>{
  if(e.code==='Escape' && !e.repeat){ if(escape()) e.preventDefault(); return; }
  if(e.code==='KeyD' && !e.repeat && !e.ctrlKey && !e.metaKey && !scrimOn() && run.phase==='play'){ doubleUp(); return; }
  if(e.code!=='Space' || e.ctrlKey || e.metaKey || e.altKey) return;
  const s=scrimOn();
  if(!s){ e.preventDefault(); if(!e.repeat && run.phase==='play'){ unlockAudio(); tap(); } return; }
  if(s.id==='scrim-pyre'){ e.preventDefault(); if(!e.repeat && fire) fire.tap(); return; }
  if(s.id==='scrim-handpay'){ e.preventDefault(); if(e.repeat) return;
    tapJackpot(); return; }
  if(mashing()) e.preventDefault();                  // leftover taps must not press buttons in a panel that just opened
});
document.addEventListener('keyup',e=>{ if(e.code==='Space' && (!scrimOn() || mashing() || /handpay|pyre/.test(scrimOn().id))) e.preventDefault(); });
$('next-round-btn').onclick=nextRound;
$('cash-btn').onclick=()=>{ if(busy) return; if(lastChance()){ run.don=0; settle(); } else roundClear(); };
$('store-btn').onclick=()=>inTurn(openStore); $('don-btn').onclick=doubleUp; $('marquee').onclick=openMachine; $('machine-close').onclick=closeMachine; $('store-close').onclick=closeStore;
$('scrim-handpay').onclick=tapJackpot; $('scrim-pyre').onclick=()=>{ if(fire) fire.tap(); }; $('altar-go').onclick=lightIt; $('rank-save').onclick=()=>savePic(rankCanvas,'mr-house-prestige-'+run.burns+'.png'); $('rank-go').onclick=closeRank; $('dead-rank').onclick=()=>showRank(false); $('altar-back').onclick=()=>{ burnArm=0; showShop(); };
$('fs-btn').onclick=toggleFS; if(installed()) $('fs-btn').hidden=true; $('fs-close').onclick=backFromFS;
$('win-save').onclick=saveWin; $('win-more').onclick=()=>{ parts=[]; run.won=Math.min(NUKE_MAX,run.nukes); save(); closeAll(); settle(); }; $('win-zen').onclick=()=>{ parts=[]; run.won=Math.min(NUKE_MAX,run.nukes); save(); closeAll(); settle(); enterZen(); }; $('zen-btn').onclick=$('zen-title').onclick=enterZen; $('zen-out').onclick=leaveZen; $('zen-auto').onclick=$('auto-btn').onclick=toggleAuto; $('zen-back').onclick=()=>{ if(run.phase==='title') openOnly('scrim-title'); else closeAll(); };
$('win-new').onclick=()=>{ run.won=Math.min(NUKE_MAX,run.nukes); startRun(); };
$('pay-btn').onclick=$('roundline').onclick=()=>{ showTab('progress'); openOnly('scrim-pay'); };
document.querySelectorAll('.tab').forEach(b=>{ b.onclick=()=>{ showTab(b.dataset.tab); sfx('tick'); }; });
$('sound-btn').onclick=()=>{ renderSound(); openOnly('scrim-sound'); };
$('menu-btn').onclick=()=>{ showMotion(); openOnly('scrim-menu'); }; $('menu-close').onclick=closeAll; $('banner').onclick=openHow; $('build-btn').onclick=openBuild; $('rig-btn').onclick=toggleRig; $('zen-rig').onclick=toggleRig; $('zen-god').onclick=openGod; $('god-done').onclick=()=>{ closeAll(); settle(); }; $('god-reset').onclick=godReset;
$('rig').addEventListener('pointerdown',rigDown); $('rig').addEventListener('pointermove',rigMove); $('rig').addEventListener('pointerup',rigUp); $('rig').addEventListener('pointercancel',rigUp); $('rigpill').onclick=otherMode;
addEventListener('pagehide',()=>{ if(run&&!busy&&rigOpen) save(); });
$('break-go').onclick=()=>{ closeAll(); settle(); };
 $('build-machine').onclick=()=>{ closeAll(); $('marquee').click(); }; $('board').onclick=()=>toast('Win these in a LOCKDOWN. MINI, MINOR and MAJOR hide in the 💰. Fill every spot for the GRAND. They grow with your bet, your build and every pull',true);
$('vol').oninput=e=>{ unlockAudio(); setLoud(e.target.value/100, MUTED&&e.target.value>0?false:null); }; $('vol').onchange=()=>sfx('tick'); $('mute-btn').onclick=()=>{ setLoud(null,!MUTED); }; $('motion-btn').onclick=()=>{ motionPref=calm()?'full':'less'; pref('motion',motionPref); showMotion(); };
document.querySelectorAll('#store-tabs .stab').forEach(b=>{ b.onclick=()=>{ showStoreTab(b.dataset.st); document.querySelector('#scrim-store .panel').scrollTop=0; sfx('tick'); }; }); showLoud(); showMotion(); showHand(); $('hand-btn').onclick=flipHand;
// on phones the top buttons live in the menu; each one there presses the real one
document.querySelectorAll('[data-top]').forEach(b=>{ const t=$(b.dataset.top); b.hidden=t.hidden; b.onclick=()=>{ closeAll(); t.click(); }; });
$('info-btn').onclick=()=>{ buildInfo(); openOnly('scrim-info'); };
$('recall-btn').onclick=()=>{ if(busy){ toast('Finishing spin…'); return; } showRecall(); };
$('save-btn').onclick=()=>{ if(busy){ toast('Finishing spin…'); return; } save(); toast('Saved'); };
$('load-btn').onclick=()=>{ if(busy){ toast('Finishing spin…'); return; } if(load()){ closeAll(); resume(); toast('Loaded'); } else toast('No save found'); };
// two taps instead of confirm(), which embedded pages can block
let armT=null; const disarm=()=>{ clearTimeout(armT); armT=null; $('reset-btn').textContent='NEW RUN'; };
$('reset-btn').onclick=()=>{ if(busy){ toast('Finishing spin…'); return; }
  if(armT){ disarm(); startRun(); return; }
  $('reset-btn').textContent='TAP AGAIN'; armT=setTimeout(disarm,3000); };
document.querySelectorAll('[data-close]').forEach(b=> b.onclick=closeAll);

// boot
let z0=null; try{ if(localStorage.getItem(MODE_KEY)==='zen' && zenOpen()) z0=loadZen(); }catch(e){}
if(z0) startZen(z0);
else if(load()) resume();
else { run=freshRun(); rebuildStrips(); buildReels(); refreshControls(); openOnly('scrim-title'); }

})();

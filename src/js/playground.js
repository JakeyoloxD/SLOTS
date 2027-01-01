// ---------- the playground: Zen with every switch in your hands ----------
// The first change puts your calm machine away in run.calm, and BACK TO CALM brings it back exactly as it was. Unlocks wait while you play.
const PLAY_SIZES=[[5,3],[5,4],[5,5],[6,4],[6,5]], PLAY_STEPS=[0,1,2,3,5];
const PLAY_CHARMS=['overclock','snowball','power_surge','four_leaf','mirror','echo_call','big_shapes','mulligan','cherry_bomb','atom_surplus','atom_infusion','securitron','scatter_caps','bag_man','loaded','shrooms'];
const PLAY_LEG=['supernova','cathedral','juicer','third_eye','infinity','loaded_god'].filter(k=>LEGENDS[k]), PLAY_CALLERS=['reactor'].concat(ARTISTS);
const CALM_KEYS=['cols','rows','grown','sup','boost','charms','leg','callers','art','paint','modes','mi','rig'], godOn=()=>!!(run&&run.zen&&run.calm);
function godStart(){ if(run.calm) return; run.calm=JSON.parse(JSON.stringify(Object.fromEntries(CALM_KEYS.map(k=>[k,run[k]])))); ARTISTS.forEach(a=>{ run.art[a]=Object.fromEntries(SLOT_IDS.map(k=>[k,1])); }); }
function godChange(fn){ if(busy||!run.zen) return; godStart(); fn(); godApply(); }
function godApply(grid){ run.locks=[]; run.shroomed=[]; run._shrooms=0; run.snow=0; run.worth=null; run.mi=Math.min(run.mi||0,Math.max(0,run.modes.length-1)); if(!run.modes.length) run.rig=0; rebuildStrips(); if(!run.grid||run.grid.length!==run.cols||run.grid[0].length!==run.rows||run.grid.flat().some(s=>!strips.includes(s))) run.grid=rollGrid(); buildReels(); clearLights(); refreshControls(); save(); renderGod(); }
function godReset(){ if(busy||!run.calm) return; CALM_KEYS.forEach(k=>{ run[k]=run.calm[k]; }); run.calm=null; run.melt=0; run.bags=null; run.bloom=0; if(!run.modes||!run.modes.length) run.modes=['flip']; godApply(); toast('🌙 Back to calm'); }
const pick1=L=>L[Math.random()*L.length|0];
// a whole new machine nobody asked for
function godRandom(){ godChange(()=>{ [run.cols,run.rows]=pick1(PLAY_SIZES); run.modes=MODE_IDS.filter(()=>Math.random()<.4); if(!run.modes.length) run.modes=[pick1(MODE_IDS)]; run.mi=0; run.rig=1; run.sup={}; run.boost={}; ORDER.forEach(s=>{ const x=Math.random(); if(x<.4) run.sup[s]=1; else if(x<.55&&ORDER.filter(k=>run.boost[k]!==OFF).length>4) run.boost[s]=OFF; else if(x<.7) run.boost[s]=6; });
    run.charms={}; PLAY_CHARMS.forEach(k=>{ if(Math.random()<.3) run.charms[k]=Math.min(CHARMS[k].max||9,pick1([1,2,3])); }); run.leg={}; PLAY_LEG.forEach(k=>{ if(Math.random()<.2) run.leg[k]=1; }); run.callers={}; PLAY_CALLERS.forEach(k=>{ if(Math.random()<.4) run.callers[k]=pick1([1,3,5]); }); SLOT_IDS.forEach(k=>{ run.paint[k]=pick1(ARTISTS); }); }); toast('🎲 Good luck working out what that does'); SND.preview&&SND.preview(); }
const OFF=-99, symState=s=>run.boost[s]===OFF?'off':sup(s)?'super':(run.boost[s]||0)>0?'lots':'plain', SYM_WORD={plain:'normal',lots:'lots of it',super:'super',off:'gone'};
function symNext(s){ const k=symState(s), left=ORDER.filter(x=>run.boost[x]!==OFF).length; delete run.boost[s]; delete run.sup[s]; if(k==='plain') run.boost[s]=6; else if(k==='lots') run.sup[s]=1; else if(k==='super'&&left>3) run.boost[s]=OFF; }
const stepOf=(n,max)=>{ const L=PLAY_STEPS.filter(x=>!max||x<=max), i=L.indexOf(n); return L[(i+1)%L.length]; };
function openGod(){ if(!run.zen) return; if(busy){ toast('Finishing spin…'); return; } renderGod(); openOnly('scrim-god'); }
function renderGod(){
  const B=$('god-body'); if(!B||!run.zen) return; const keep=document.querySelector('#scrim-god .panel'), y=keep.scrollTop, foc=document.activeElement&&document.activeElement.dataset.g; B.innerHTML='';
  const sec=(t,d)=>{ const s=document.createElement('div'); s.className='gsec'; s.innerHTML='<h3>'+t+'</h3>'+(d?'<p>'+d+'</p>':''); const g=document.createElement('div'); g.className='gchips'; s.appendChild(g); B.appendChild(s); return g; };
  const chip=(g,id,e,n,sub,on,fn,title)=>{ const b=document.createElement('button'); b.className='gchip'+(on?' on':''); b.dataset.g=id; b.setAttribute('aria-pressed',!!on); if(title) b.title=title; b.innerHTML='<span>'+e+'</span><b>'+n+'</b>'+(sub?'<small>'+sub+'</small>':''); b.onclick=()=>{ fn(); sfx('tick'); }; g.appendChild(b); };
  let g=sec('Right now'); chip(g,'rnd','🎲','Surprise me','',0,godRandom); chip(g,'lock','💰','Lockdown','next pull',run.melt>=100,()=>godChange(()=>{ run.melt=run.melt>=100?0:100; run.bags=null; })); chip(g,'bloom','🎰','Full grid','next pull',run.bloom,()=>godChange(()=>{ run.bloom=run.bloom?0:1; run.jk={}; }));
  g=sec('Move the symbols','Pick as many as you like. You never run out of matches.'); MODE_IDS.forEach(m=>chip(g,'m-'+m,MODES[m].e,MODES[m].name,'',run.rig&&run.modes.includes(m),()=>godChange(()=>{ const had=run.rig&&run.modes.includes(m); if(!run.rig) run.modes=[]; run.modes=had?run.modes.filter(x=>x!==m):run.modes.concat(m); run.rig=run.modes.length?1:0; run.mi=Math.max(0,run.modes.indexOf(m)); }),MODES[m].desc));
  g=sec('Board'); PLAY_SIZES.forEach(([c,r])=>chip(g,'s-'+c+r,miniGrid(c,r),c+'×'+r,'',run.cols===c&&run.rows===r,()=>godChange(()=>{ run.cols=c; run.rows=r; run.grid=null; })));
  g=sec('Symbols','Tap to go round: normal, lots of it, super, gone.'); ORDER.forEach(s=>{ const k=symState(s); chip(g,'y-'+s,SY[s].e,SYM_WORD[k],'',k!=='plain',()=>godChange(()=>symNext(s))); });
  g=sec('Charms','Tap to add more. They stack.'); PLAY_CHARMS.forEach(k=>{ const n=cnt(k); chip(g,'c-'+k,CHARMS[k].e,CHARMS[k].name,n?'x'+n:'',n,()=>godChange(()=>{ const v=stepOf(n,CHARMS[k].max); if(v) run.charms[k]=v; else delete run.charms[k]; }),sx(CHARMS[k].desc)); });
  g=sec('Legendaries'); PLAY_LEG.forEach(k=>chip(g,'l-'+k,LEGENDS[k].e,LEGENDS[k].name,'',run.leg[k],()=>godChange(()=>{ if(run.leg[k]) delete run.leg[k]; else run.leg[k]=1; }),sx(LEGENDS[k].desc)));
  g=sec('Callers'); PLAY_CALLERS.forEach(k=>{ const n=run.callers[k]||0; chip(g,'w-'+k,CALLERS[k].e,CALLERS[k].name,n?'level '+n:'',n,()=>godChange(()=>{ const v=stepOf(n); if(v) run.callers[k]=v; else delete run.callers[k]; })); });
  g=sec('Look and sound','A place, or mix your own.'); ARTISTS.forEach(a=>chip(g,'a-'+a,CALLERS[a].e,WORK.scene[a][0],'',SLOT_IDS.every(k=>run.paint[k]===a),()=>godChange(()=>{ SLOT_IDS.forEach(k=>{ run.paint[k]=a; }); SND.preview(); }))); chip(g,'mix','🎨','Mix parts','',0,()=>{ godChange(()=>{}); renderMachine(); openOnly('scrim-machine'); });
  $('god-reset').hidden=!run.calm; keep.scrollTop=y; if(foc){ const f=B.querySelector('[data-g="'+foc+'"]'); if(f) f.focus({preventScroll:true}); }
}
// while it plays itself with the board open, it works the board too: a few matches, then a pull
let zenWork=0;
function zenPlay(){ if(rigOpen&&zenWork<3){ const o=rigHint(rigBoard(),rigMode()); if(o){ zenWork++; doMove(o[0],o[1]); return; } } zenWork=0; if(run.modes&&run.modes.length>1&&run.rig) run.mi=(run.mi+1)%run.modes.length; pull(); }

// ---------- sound (file + WebAudio fallback) ----------
const sounds={}; let filesOk={}; let audioUnlocked=false; let AC=null;
['PULL','NEXT'].forEach(n=>{
  try{ const a=new Audio('static/'+n+'.wav'); a.preload='auto';
    a.addEventListener('canplaythrough',()=>filesOk[n]=true,{once:true});
    a.addEventListener('error',()=>filesOk[n]=false,{once:true});
    sounds[n]=a; }catch(e){ filesOk[n]=false; }
});
function ac(){ if(!AC){ try{ AC=new (window.AudioContext||window.webkitAudioContext)({latencyHint:'balanced'}); }catch(e){} } return AC; }
function beep(freq,dur,type,vol){ const c=ac(); if(!c) return; const o=c.createOscillator(),g=c.createGain();
  o.type=type||'square'; o.frequency.value=freq; g.gain.value=(vol||0.08);
  o.connect(g); g.connect(c.destination); const t=c.currentTime;
  g.gain.setValueAtTime(g.gain.value,t); g.gain.exponentialRampToValueAtTime(0.0001,t+dur);
  o.start(t); o.stop(t+dur); }
function synth(name,vol){
  switch(name){
    case 'pull': beep(180,0.12,'sawtooth',0.07); setTimeout(()=>beep(120,0.1,'sawtooth',0.06),60); break;
    case 'tick': beep(900,0.03,'square',0.03*(vol||1)); break;
    case 'next': beep(440,0.08,'triangle',0.07); setTimeout(()=>beep(620,0.12,'triangle',0.07),90); break;
    case 'morph': beep(320,0.07,'sine',0.06); setTimeout(()=>beep(520,0.08,'sine',0.05),50); break;
    case 'miss': beep(200,0.18,'sine',0.06); setTimeout(()=>beep(140,0.22,'sine',0.06),120); break;
  }
}
const FILEMAP={pull:'PULL',next:'NEXT'};
const sfxAt={};
// Files play through WebAudio where they can, because iPhones ignore volume on <audio>. The lever sits well under the pops and bows out when a win lands.
const LEVELS={PULL:.085}, fileBuf={}; let pullNow=null;
function loadFiles(){ const c=ac(); if(!c||loadFiles.done) return; loadFiles.done=true; ['PULL','NEXT'].forEach(n=>{ fetch('static/'+n+'.wav').then(r=>{ if(!r.ok) throw 0; return r.arrayBuffer(); }).then(x=>new Promise((ok,no)=>c.decodeAudioData(x,ok,no))).then(d=>{ fileBuf[n]=d; }).catch(()=>{}); }); }
function hushPull(){ const p=pullNow; if(!p) return; pullNow=null; if(p.g){ p.g.gain.setTargetAtTime(0,ac().currentTime,.07); try{ p.s.stop(ac().currentTime+.5); }catch(e){} } else { try{ p.a.pause(); }catch(e){} } }
function playFile(n,vol){ const c=ac(), v=vol*(LEVELS[n]||1); if(n==='PULL') hushPull(); if(fileBuf[n]&&c){ const s=c.createBufferSource(), g=c.createGain(); s.buffer=fileBuf[n]; g.gain.value=v; s.connect(g); g.connect(c.destination); s.start(); if(n==='PULL') pullNow={s,g}; return true; } return false; }
function sfx(name,vol){
  const t=performance.now(), sp=speed();           // while mashing, thin out repeats so the audio stays clean
  if(sp>1){ if(name==='tick' && sp>2) return; if(t-(sfxAt[name]||0)<70) return; }
  sfxAt[name]=t;
  if(name==='hit'){ SND.win(2,4); return; } if(name==='jackpot'){ SND.jackpot(true); return; }      // the old win recordings are gone for good
  if(SND.fx(name,name==='tick'?Math.min(1,(vol||1)*1.6):vol)){ if(name==='pull') hushPull(); return; }      // this sound set has its own
  const fn=FILEMAP[name];
  if(fn && playFile(fn,vol||1)) return;
  if(fn && sounds[fn] && filesOk[fn]){
    try{ const a=sounds[fn]; a._used=true; a.muted=false; a.currentTime=0; a.volume=(vol||1)*(LEVELS[fn]||1); if(fn==='PULL') pullNow={a}; a.play().catch(()=>synth(name,vol)); return; }catch(e){}
  }
  synth(name,vol);
}
// ---------- win sounds ----------
// Every note is rendered once, echo included, then only played back. Working them out live made slower devices crackle.
const SOUNDS={ bowls:{e:'🔔',name:'Singing bowls',d:'Healing bowls and bubble pops'}, kalimba:{e:'🎶',name:'Kalimba',d:'Warm plucks and wooden taps'},
  arcade:{e:'🕹️',name:'Arcade',d:'8-bit blips and coin-up jumps'}, modern:{e:'🎰',name:'Modern slot',d:'Bright chimes and coins in the tray'},
  vintage:{e:'🍒',name:'Old fruit machine',d:'Brass bell, clunks and pennies'}, synth:{e:'🌆',name:'Neon synth',d:'Warm 80s plucks'},
  piano:{e:'🎹',name:'Soft piano',d:'Felt hammers in a quiet room'}, harp:{e:'🪽',name:'Harp',d:'Silk strings and airy taps'},
  lounge:{e:'🍸',name:'Casino lounge',d:'Vibraphone and finger clicks'}, rain:{e:'💧',name:'Raindrops',d:'Water drops in a cave'} };
// Each scene has its own gentle tune, written for this game. Wins play it a few notes at a time: every win finishes a small phrase, a miss leaves it waiting, and a jackpot plays it through.
// cells: [chord, four notes]. beat: when the four notes land, in eighths of a phrase. key: how far the pops and counters shift to stay in tune. hits: the soft pulse underneath
const SONGS={
  diver:{ key:0, unit:92, beat:[0,3,4,6], hits:[[0,0],[1,3],[1,6]],               // floaty, a little sway
    cells:[[[48,55,64,67],[64,67,69,67]],[[45,52,60,67],[72,69,67,64]],[[41,53,60,69],[65,69,72,74]],[[43,55,62,71],[74,71,67,69]],[[48,55,64,67],[76,72,67,72]],[[45,52,60,69],[69,72,74,72]],[[41,53,60,69],[69,65,69,67]],[[48,55,60,64],[64,62,64,60]]] },
  guide:{ key:5, unit:88, beat:[0,2,4,6], hits:[[0,0],[1,3],[0,4],[1,6]],         // warm, rolling hand drums
    cells:[[[50,57,62,65],[62,65,69,67]],[[48,55,60,64],[67,64,67,60]],[[41,53,60,69],[65,69,72,69]],[[48,55,60,67],[67,64,62,60]],[[46,53,62,65],[70,65,62,65]],[[41,53,60,69],[69,72,74,72]],[[48,55,64,67],[67,69,67,64]],[[50,57,62,65],[65,64,62,62]]] },
  arsonist:{ key:0, unit:104, beat:[0,2,3,6], hits:[[0,0],[0,1.4]],               // slow glow, a heartbeat
    cells:[[[45,52,60,64],[69,64,60,64]],[[41,53,60,65],[65,69,72,69]],[[50,57,62,65],[74,69,65,69]],[[40,52,59,68],[71,68,64,68]],[[45,52,60,64],[72,76,72,69]],[[41,53,60,69],[69,65,69,72]],[[40,52,62,68],[71,74,71,68]],[[45,52,57,64],[69,72,69,57]]] },
  mechanic:{ key:2, unit:84, beat:[0,2,4,6], hits:[[0,0],[1,2],[0,4],[1,6]],      // neat and even, tick and tock
    cells:[[[50,57,62,66],[74,78,81,78]],[[43,55,62,71],[79,74,71,74]],[[45,57,61,69],[76,73,69,73]],[[50,57,66,69],[78,74,69,74]],[[47,54,62,66],[71,74,78,83]],[[43,55,62,67],[79,78,76,74]],[[45,57,61,67],[73,76,79,76]],[[50,57,62,66],[78,76,74,74]]] }
};
const SND=(()=>{
  const KEY='mrhouse_sound', TUNE=432, hz=m=>TUNE*Math.pow(2,(m-69)/12);
  const PENTA=[60,62,64,67,69], midi=i=>PENTA[i%5]+12*Math.floor(i/5)+(tune()?SONGS[song].key:0), MAXSTEP=14;      // five notes that never clash
  const CHORDS=[[48,55,64,67],[45,52,60,67],[41,53,60,69],[43,55,62,67]];
  const BASES=[60,65,70,75,80,85,90,95], POPB=[62,74,86,98];
  let set='bowls', on=null, bus=null, master=null, bank={}, live=[], heat=0, heatAt=0, turnN=0, lastWin=0, lastSwell=0, lastPop=0, song=null, pos=0;
  try{ const s=localStorage.getItem(KEY); if(SOUNDS[s]) set=s; }catch(e){}
  function out(){ const c=ac(); if(!c) return null; if(!bus){ const l=c.createDynamicsCompressor(), g=master=c.createGain(); l.threshold.value=-12; l.ratio.value=5; l.attack.value=.006; l.release.value=.25; g.gain.value=.75; bus=c.createGain(); bus.connect(l); l.connect(g); g.connect(c.destination); } return c; }
  let room=null;                                    // the echo itself is worked out once and shared by every note
  // one offline render: draw(ctx,dry,wet) lays the notes down, the echo is mixed in, and the tail fades to nothing
  function bake(sec,echo,draw){
    const c=ac(), sr=c.sampleRate, O=window.OfflineAudioContext||window.webkitOfflineAudioContext, o=new O(echo?2:1,Math.ceil(sr*sec),sr), m=o.createGain(), wet=o.createGain();
    m.gain.setValueAtTime(1,sec*.8); m.gain.linearRampToValueAtTime(0,sec-.005); m.connect(o.destination);
    if(echo){ const L=sr*2.2|0, v=o.createConvolver(); let b=room; if(!b||b.sampleRate!==sr){ b=room=o.createBuffer(2,L,sr); for(let ch=0;ch<2;ch++){ const d=b.getChannelData(ch); let lp=0; for(let i=0;i<L;i++){ lp+=((Math.random()*2-1)-lp)*(.5*(1-i/L)+.04); d[i]=lp*Math.pow(1-i/L,2.6); } } } v.buffer=b; wet.gain.value=.55; wet.connect(v); v.connect(m); }
    draw((f,d,vol,x)=>{ x=x||{}; const q=o.createOscillator(), g=o.createGain(), t=x.t||0; q.type=x.type||'sine'; q.frequency.setValueAtTime(x.from||f,t); if(x.from) q.frequency.exponentialRampToValueAtTime(f,t+x.gl);
      g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(vol,t+(x.a||.005)); g.gain.exponentialRampToValueAtTime(.0001,t+d); q.connect(g); g.connect(m); if(echo){ const s=o.createGain(); s.gain.value=x.w==null?.4:x.w; g.connect(s); s.connect(wet); } q.start(t); q.stop(t+d+.01); },o,m,wet);
    return new Promise((ok,no)=>{ o.oncomplete=e=>ok(e.renderedBuffer); const p=o.startRendering(); if(p&&p.catch) p.catch(no); });
  }
  const bakePad=ch=>bake(3.4,true,(n,o,m,wet)=>{ const lp=o.createBiquadFilter(), g=o.createGain(); lp.type='lowpass'; lp.frequency.value=750;
          g.gain.setValueAtTime(0,0); g.gain.setTargetAtTime(1,0,.16); g.gain.setTargetAtTime(0,.75,.7); lp.connect(g); g.connect(m); g.connect(wet);
          ch.forEach((k,i)=>[-6,6].forEach(d=>{ const q=o.createOscillator(), v=o.createGain(); q.type='triangle'; q.frequency.value=hz(k); q.detune.value=d; v.gain.value=i?.16:.2; q.connect(v); v.connect(lp); q.start(); })); });
  // one filtered voice: the filter can close as the note fades, which is what makes a pluck
  function reed(o,m,wet,x){ const t=x.t||0, q=o.createOscillator(), F=o.createBiquadFilter(), g=o.createGain(); q.type=x.type; q.frequency.setValueAtTime(x.from||x.f,t); if(x.from) q.frequency.exponentialRampToValueAtTime(x.f,t+x.gl);
    F.type='lowpass'; F.Q.value=.6; F.frequency.setValueAtTime(x.cut||9000,t); if(x.to) F.frequency.exponentialRampToValueAtTime(x.to,t+x.d*.6);
    g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(x.vol,t+(x.a||.006)); g.gain.exponentialRampToValueAtTime(.0001,t+x.d); q.connect(F); F.connect(g); g.connect(m); if(wet&&x.w){ const s=o.createGain(); s.gain.value=x.w; g.connect(s); s.connect(wet); } q.start(t); q.stop(t+x.d+.01); }
  const midi0=i=>PENTA[i%5]+12*Math.floor(i/5);
  // how loud each set is against the bowls, measured so switching never makes you jump
  const GAIN={ arcade:2.8, modern:1.6, vintage:1.95, synth:1.75, piano:1.12, harp:1.3, lounge:1.35, rain:1.7 }, gainOf=n=>GAIN[n]||1;
  // and how much of the warm chord sits behind it: crisp sets want less
  const HAZE={ arcade:.4, modern:.65, vintage:.35, piano:.6, lounge:.75, rain:.7, harp:.8 };
  const RECIPE={
    bowls:{ sec:3.2, note:f=>n=>{ n(f,2.6,.12,{a:.012,w:.7}); n(f*1.004,2.6,.09,{a:.012,w:.7}); n(f*2.71,1.4,.035,{a:.012,w:.7}); n(f*5.2,.7,.012,{a:.012,w:.7}); }, pop:f=>n=>n(f*2,.09,.17,{from:f*1.05,gl:.045}) },
    kalimba:{ sec:1.8, note:f=>n=>{ n(f*2,.55,.15,{w:.5}); n(f*6.02,.09,.03,{w:.2}); n(f,.4,.05,{w:.3}); }, pop:f=>n=>{ n(f,.2,.18); n(f*4,.05,.05); } },
    // sets with an fx list also bring their own lever, tick, miss and so on. Everything square or bright goes through a filter first, so it stays easy on the ears
    arcade:{ sec:1.1, note:f=>(n,o,m,wet)=>{ reed(o,m,wet,{f:f*2,type:'square',d:.16,vol:.12,cut:2800,a:.002,w:.15}); reed(o,m,wet,{f:f*4,type:'square',d:.2,vol:.035,cut:2600,w:.2,t:.05}); n(f,.34,.06,{a:.002,w:.2}); }, pop:f=>(n,o,m)=>reed(o,m,null,{f:f*2.2,from:f*1.1,gl:.05,type:'square',d:.075,vol:.09,cut:2400}),
      fx:{ pull:[.3,(n,o,m)=>{ reed(o,m,null,{f:150,from:420,gl:.16,type:'square',d:.2,vol:.05,cut:1100}); }], tick:[.05,(n,o,m)=>reed(o,m,null,{f:620,type:'square',d:.025,vol:.035,cut:1800})], miss:[.4,(n,o,m)=>{ reed(o,m,null,{f:196,type:'square',d:.11,vol:.055,cut:900}); reed(o,m,null,{f:147,type:'square',d:.18,vol:.034,cut:800,t:.08}); }],
        morph:[.2,(n,o,m)=>reed(o,m,null,{f:880,from:440,gl:.08,type:'square',d:.12,vol:.04,cut:2000})], next:[.6,(n,o,m)=>[523,659,784,1047].forEach((f,i)=>reed(o,m,null,{f:f*.982,type:'square',d:i===3?.25:.07,vol:.05,cut:2300,t:i*.07}))], jack:[1.7,(n,o,m)=>{ for(let i=0;i<20;i++) reed(o,m,null,{f:hz(60+[0,4,7,12][i%4]+12*(i/10|0)),type:'square',d:.07,vol:.045,cut:2600,t:i*.075}); }] } },
    modern:{ sec:2.4, note:f=>n=>{ n(f*2,1.6,.1,{w:.6}); n(f*4,1,.045,{w:.6}); n(f*2.005,1.5,.05,{w:.6}); n(f*6,.35,.014,{w:.5}); n(f,.5,.05,{w:.3}); }, pop:f=>n=>{ n(f*4,.11,.07); n(f*5.98,.07,.03); },
      fx:{ pull:[.4,n=>{ n(150,.2,.13,{from:300,gl:.05,a:.002}); n(420,.05,.05,{a:.002}); }], tick:[.05,n=>n(1500,.022,.035)], miss:[.5,n=>{ n(262,.22,.05); n(220,.3,.05,{t:.12}); }], morph:[.4,n=>[0,7,12].forEach((k,i)=>n(hz(76+k),.16,[.055,.022,.014][i],{t:i*.022,a:.002}))],
        next:[1.4,n=>[0,4,7,12,16].forEach((k,i)=>n(hz(72+k),.7,.055,{t:i*.07})),1], jack:[2.6,n=>{ for(let i=0;i<34;i++){ const t=.15+i*.062+Math.random()*.03, f=1900+Math.random()*900; n(f,.12,.022,{t}); n(f*1.51,.09,.012,{t}); } },1] } },
    vintage:{ sec:2, note:f=>n=>{ n(f*2,1.1,.09,{w:.4}); n(f*2*2.76,.6,.032,{w:.4}); n(f*2*5.4,.2,.009,{w:.3}); n(f*2*1.006,1,.05,{w:.4}); n(180,.05,.07,{from:260,gl:.03,w:.1}); }, pop:f=>n=>{ n(f*3,.05,.08); n(f*4.4,.04,.04); n(150,.05,.1,{from:240,gl:.03}); },
      fx:{ pull:[.6,n=>{ n(90,.12,.24,{from:150,gl:.05}); n(420,.03,.05); [0,1,2,3].forEach(i=>n(300-i*18,.03,.06,{t:.12+i*.055})); n(75,.16,.22,{from:120,gl:.05,t:.36}); }], tick:[.06,n=>{ n(340,.025,.09,{from:480,gl:.012}); }], miss:[.4,n=>{ n(110,.14,.18,{from:160,gl:.05}); n(82,.2,.16,{from:120,gl:.06,t:.13}); }], morph:[.2,n=>{ n(520,.045,.09,{a:.002}); n(390,.05,.035,{t:.03}); }],
        next:[1.8,n=>[0,.13,.26].forEach(t=>{ n(1046,.8,.06,{t}); n(2887,.4,.02,{t}); }),1], jack:[2.4,n=>{ for(let i=0;i<16;i++){ n(1318,.16,.045,{t:i*.09}); n(3638,.1,.014,{t:i*.09}); } for(let i=0;i<18;i++) n(700+Math.random()*500,.045,.035,{t:.5+i*.1}); },1] } },
    synth:{ sec:2.2, note:f=>(n,o,m,wet)=>{ [-9,8].forEach(c=>reed(o,m,wet,{f:f*Math.pow(2,c/1200),type:'sawtooth',d:1,vol:.075,cut:3200,to:420,w:.5})); reed(o,m,wet,{f:f/2,type:'triangle',d:.7,vol:.09,cut:900,w:.2}); }, pop:f=>(n,o,m)=>reed(o,m,null,{f:f*2,type:'sawtooth',d:.09,vol:.11,cut:2600,to:500}),
      fx:{ pull:[.5,(n,o,m)=>reed(o,m,null,{f:70,from:210,gl:.22,type:'sawtooth',d:.32,vol:.11,cut:700,to:180})], tick:[.05,n=>n(980,.022,.04)], miss:[.5,(n,o,m)=>{ reed(o,m,null,{f:110,type:'sawtooth',d:.32,vol:.1,cut:600,to:150}); }], morph:[.3,(n,o,m)=>reed(o,m,null,{f:660,from:330,gl:.12,type:'sawtooth',d:.2,vol:.05,cut:1800})] } },
    piano:{ sec:2.8, note:f=>n=>{ [[1,1.9,.15],[2,1.3,.055],[3,.8,.022],[4.01,.5,.012]].forEach(([k,d,v])=>n(f*k,d,v,{a:.004,w:.35})); n(f*1.002,1.7,.05,{a:.004,w:.35}); n(140,.05,.06,{from:190,gl:.03,w:.1}); }, pop:f=>n=>{ n(f,.16,.14,{a:.004}); n(f*2,.08,.04); n(170,.03,.05); },
      fx:{ pull:[.4,n=>{ n(98,.22,.14,{from:120,gl:.06}); n(300,.03,.04); }], tick:[.05,n=>n(420,.03,.05)], miss:[.8,n=>{ n(hz(48),.5,.09,{a:.01}); n(hz(43),.6,.08,{a:.01,t:.12}); }], morph:[.4,n=>{ n(hz(71),.25,.08,{a:.003}); n(hz(67),.2,.025,{t:.03}); }] } },
    harp:{ sec:2.6, note:f=>n=>{ n(f,1.7,.13,{a:.003,w:.6}); n(f*2,1.1,.07,{a:.003,w:.6}); n(f*3,.6,.03,{w:.5}); n(f*4,.35,.014,{w:.4}); n(f*2.003,.9,.03,{w:.7}); }, pop:f=>n=>{ n(f*2,.18,.12); n(f*3,.07,.035); },
      fx:{ pull:[.7,n=>[0,7,12].forEach((k,i)=>n(hz(55+k),.35,[.08,.035,.025][i],{t:i*.02,a:.003})),1], tick:[.05,n=>n(1180,.03,.03)], miss:[.7,n=>[64,60,57].forEach((k,i)=>n(hz(k),.35,[.065,.04,.03][i],{t:i*.075,a:.003}))], morph:[.6,n=>[72,79,84].forEach((k,i)=>n(hz(k),.25,[.06,.025,.015][i],{t:i*.02,a:.003})),1],
        next:[2.2,n=>{ for(let i=0;i<12;i++) n(hz(midi0(i)),.9,.045,{t:i*.045}); },1], jack:[3,n=>{ for(let i=0;i<30;i++) n(hz(midi0(i<15?i:29-i)),.8,.035,{t:i*.05}); },1] } },
    lounge:{ sec:3, note:f=>(n,o,m,wet)=>{ const v=o.createGain(), L=o.createOscillator(), a=o.createGain(); v.gain.value=.8; a.gain.value=-.2; L.frequency.value=5.2; L.connect(a); a.connect(v.gain); L.start(); v.connect(m); [[1,2.3,.16],[4,.7,.04],[10,.07,.012]].forEach(([k,d,g])=>reed(o,v,wet,{f:f*k,type:'sine',d,vol:g,w:.45})); }, pop:f=>n=>{ n(f*1.5,.05,.13,{from:f*2.4,gl:.015}); n(f*3.2,.02,.05); },
      fx:{ pull:[.4,n=>{ n(82,.26,.2,{a:.003}); n(164,.1,.05,{a:.002}); }], tick:[.05,n=>n(760,.02,.055,{from:1100,gl:.008})], miss:[.9,n=>{ n(hz(55),.4,.095,{a:.004}); n(hz(54),.6,.055,{t:.12}); }], morph:[.4,n=>{ n(hz(74),.25,.075,{a:.002}); n(hz(70),.2,.025,{t:.035}); }] } },
    rain:{ sec:2.4, note:f=>n=>{ n(f*2,.5,.15,{from:f*1.45,gl:.025,a:.002,w:.9}); n(f*2,.22,.04,{from:f*1.7,gl:.03,t:.11,w:.9}); n(f,1.2,.04,{a:.01,w:.9}); }, pop:f=>n=>n(f*2.6,.07,.17,{from:f*1.2,gl:.05}),
      fx:{ pull:[.5,n=>{ n(330,.14,.15,{from:170,gl:.06,a:.002}); n(520,.09,.045,{from:230,gl:.05,t:.09}); }], tick:[.06,n=>n(1050,.035,.05,{from:620,gl:.02})], miss:[.7,n=>{ n(190,.28,.12,{from:330,gl:.2}); },1], morph:[.4,n=>{ n(900,.08,.06,{from:420,gl:.05}); n(1200,.08,.05,{from:560,gl:.05,t:.08}); }],
        jack:[3,n=>{ for(let i=0;i<40;i++){ const f=700+Math.random()*1100; n(f,.07,.05,{from:f*.5,gl:.045,t:.1+i*.055+Math.random()*.03}); } },1] } },
    // the machine's own instruments, played softly on top
    diver:{ sec:1.2, note:f=>n=>{ n(f,.6,.17,{w:.4}); n(f*4,.12,.05,{w:.2}); }, pop:f=>n=>n(f*2.4,.07,.15,{from:f*1.1,gl:.04}) },
    guide:{ sec:.9, note:f=>n=>{ n(f/4,.3,.34,{from:f/2.2,gl:.06,w:.2}); n(f/2,.12,.12,{w:.2}); n(f*2.3,.03,.05,{w:.1}); }, pop:f=>n=>{ n(f/2,.13,.24,{from:f*.8,gl:.04}); n(f*2,.03,.06); } },
    arsonist:{ sec:1.6, note:f=>n=>{ n(f/2,1.1,.16,{a:.07,type:'triangle',w:.4}); n(f*1.002,.9,.06,{a:.09,type:'triangle',w:.4}); n(f*1.5,.7,.025,{a:.1,w:.4}); }, pop:f=>n=>{ n(f*.75,.11,.2,{from:f*1.3,gl:.05,type:'triangle'}); } },
    mechanic:{ sec:1.7, note:f=>n=>{ n(f*2,.9,.09,{w:.6}); n(f*4,.8,.05,{w:.6}); n(f*11.9,.09,.012,{w:.3}); }, pop:f=>n=>{ n(f*4,.03,.12); n(f*6.3,.02,.06); } }};
  // the soft pulse under each tune: two hits, low and high, all pure tones so nothing hisses
  const PULSE={
    diver:[n=>n(190,.16,.2,{from:95,gl:.07}), n=>{ n(880,.05,.05); n(520,.07,.07); }],
    guide:[n=>n(98,.3,.42,{from:165,gl:.05}), n=>n(196,.16,.2,{from:260,gl:.03})],
    arsonist:[n=>n(62,.42,.5,{from:92,gl:.09,a:.012}), n=>n(62,.42,.3,{a:.012})],
    mechanic:[n=>{ n(1900,.03,.06); n(950,.04,.05); }, n=>{ n(1420,.03,.05); n(710,.04,.05); }] };
  const tune=()=>layers&&song&&bank['~'+song]&&bank['~'+song].ok ? bank['~'+song] : null;
  function scene(id){ id=SONGS[id]?id:null; if(id===song) return; song=id; pos=0; if(song && AC) loadSong(song); }
  async function loadSong(id){
    if(!out()) return; const k='~'+id; if(bank[k]) return bank[k].wait; let fin; const wait=new Promise(x=>fin=x), B=bank[k]={h:[],c:[],wait};
    try{ for(const h of PULSE[id]) B.h.push(await bake(.6,false,h)); const seen={}; for(const c of SONGS[id].cells){ const q=c[0].join(); B.c.push(seen[q]=seen[q]||await bakePad(c[0])); } B.ok=true; }catch(e){ delete bank[k]; } fin();
  }
  // one melody note: the machine's instrument leads if it has one, with your own bowls or kalimba under it
  function sing(m,vol,at){ const X=ex(), b=near(BASES,m), rate=Math.pow(2,(m-b)/12); play(bank[on].n[b],rate,vol*gainOf(on)*(X?.5:1),at,'n'+m); if(X) play(X.n[b],rate,vol*.7,at,'x'+m); }
  // the next few notes, with their chord and pulse whenever a new phrase starts
  function phrase(n,v,ms,swing){
    const S=SONGS[song], B=tune(); let t=0; v*=.74;      // level with the plain win sounds
    for(let i=0;i<n;i++){ const c=Math.floor(pos/4)%S.cells.length, j=pos%4; if(i) t+= swing ? (S.beat[j]-(j?S.beat[j-1]:-2))*S.unit*ms/1000 : ms/1000;
      if(j===0){ play(B.c[c],1,.24*v,t,'pad'+c); if(swing) S.hits.forEach(h=>play(B.h[h[0]],1,.55*v,t+h[1]*S.unit*ms/1000,'h'+h.join())); else play(B.h[0],1,.5*v,t,'h0'); }
      else if(!swing&&j===2) play(B.h[1],1,.45*v,t,'h1');
      sing(S.cells[c][1][j],v*(j?.82:1),t); pos=(pos+1)%(S.cells.length*4); }
  }
  const LKEY='mrhouse_layers'; let extra=null, layers=true; try{ layers=localStorage.getItem(LKEY)!=='0'; }catch(e){}
  function layer(id){ if(id===extra) return; extra=id||null; if(extra && AC) load(extra); }
  const ex=()=>layers&&extra&&bank[extra]&&bank[extra].ok ? bank[extra] : null;
  async function load(name){
    if(!out()) return; if(bank[name]) return bank[name].wait; let fin; const wait=new Promise(k=>fin=k); const R=RECIPE[name], B=bank[name]={n:{},p:{},wait};
    try{
      await Promise.all(POPB.map(async m=>{ B.p[m]=await bake(.24,false,R.pop(hz(m))); }).concat(BASES.map(async m=>{ B.n[m]=await bake(R.sec,true,R.note(hz(m))); })));
      if(R.fx){ B.fx={}; await Promise.all(Object.keys(R.fx).map(async k=>{ B.fx[k]=await bake(R.fx[k][0],!!R.fx[k][2],R.fx[k][1]); })); }
      B.ok=true;
      if(!bank.pads){ const P=[]; for(const ch of CHORDS) P.push(await bakePad(ch)); bank.pads=P; }
    }catch(e){ delete bank[name]; } fin();
  }
  function over(i,vol,at){ const B=ex(); if(!B) return; const m=midi(Math.min(MAXSTEP,i)), b=near(BASES,m); play(B.n[b],Math.pow(2,(m-b)/12),vol,at,'x'+m); }
  const use=n=>load(n).then(()=>{ if(set===n&&bank[n]&&bank[n].ok) on=n; for(const k in SOUNDS) if(k!==on&&k!==set&&bank[k]&&bank[k].ok) delete bank[k]; });      // the old set keeps playing until the new one is ready
  const ready=()=>!!(on&&bank.pads);
  function play(buf,rate,vol,at,tag){
    const c=ac(), t=c.currentTime+.012+(at||0), s=c.createBufferSource(), g=c.createGain(); s.buffer=buf; s.playbackRate.value=rate; g.gain.value=vol; s.connect(g); g.connect(bus); s.start(t);
    if(!tag) return; const quiet=v=>{ v.g.gain.setTargetAtTime(0,t,.06); try{ v.s.stop(t+.6); }catch(e){} };      // makes room as the new note starts, not before
    live=live.filter(v=>v.end>c.currentTime); const same=live.findIndex(v=>v.tag===tag); if(same>=0) quiet(live.splice(same,1)[0]); while(live.length>=(tag[0]==='p'?14:10)) quiet(live.shift());      // the oldest ring melts away
    live.push({s,g,tag,end:t+buf.duration/rate});
  }
  // the lever, ticks and misses, for sets that have their own. false means use the usual one
  function fx(name,vol){ const B=on&&bank[on]; if(!B||!B.fx||!B.fx[name]) return false; play(B.fx[name],1,(vol||1)*gainOf(on),-.012); return true; }
  const near=(list,m)=>list.reduce((a,b)=>Math.abs(b-m)<Math.abs(a-m)?b:a);
  function note(i,vol,at){ const m=midi(Math.min(MAXSTEP,i)), b=near(BASES,m); play(bank[on].n[b],Math.pow(2,(m-b)/12),vol*gainOf(on),at,'n'+m); }
  function tap(i,vol,at){ const m=midi(Math.min(MAXSTEP,i)), b=near(POPB,m); play((ex()||bank[on]).p[b],Math.pow(2,(m-b)/12),vol*(ex()?1:gainOf(on))*(.88+Math.random()*.24),at); }
  const pad=(k,vol,at)=>play(bank.pads[k%4],1,vol*(HAZE[on]||1),at,'pad'+k%4+(at||0));
  function cool(){ const n=performance.now(); heat*=Math.pow(.5,(n-heatAt)/3500); heatAt=n; return heat; }
  function win(k,size,sym,left){                          // the more you have won lately, the softer each one lands, so a jackpot still towers over it
    if(!ready()) return false; const n=performance.now(), h=cool(); heat++; if(n-lastWin<85) return true; lastWin=n;
    const v=Math.max(.32,1/(1+h*.14))*(size>=7?1.25:1);
    if(tune()){ const sp=speed(), end=left===0||left==null&&k===0; if(end&&sp<4) phrase(4-pos%4,v,1/Math.min(1.6,sp),true); else if(left>0&&left<4&&sp<3) phrase(2,v,115/sp,false); else phrase(1,v,0,false); return true; }      // the last shape of a pull always finishes the phrase
    const i=sym==null?[0,2,1,3][turnN%4]+k:sym+(k>=5?5:0); note(i,v); over(i,v*.6); if(size>=5&&ex()) over(i+2,v*.35,.07);
    if(n-lastSwell>450){ lastSwell=n; pad(turnN>>1,Math.min(.3,.07+h*.02+size*.008)); } return true; }
  function pops(n,k,sp){ if(!ready()) return; const now=performance.now(); if(now-lastPop<45) return; lastPop=now; const v=Math.max(.35,1/(1+cool()*.12)), c=sp>=8?1:sp>=3?Math.min(3,n):Math.min(6,n); for(let i=0;i<c;i++) tap(k+i,v,i*.042/Math.min(sp,2)); }
  function charm(i){ if(!ready()) return false; const now=performance.now(); if(now-lastPop<45) return true; lastPop=now; tap(i+2,.9); note(i,.3); return true; }
  function count(k){ if(ready()) tap(Math.floor(k*MAXSTEP),.45); }
  function jackpot(quick){ if(!ready()) return false; heat=0; fx('jack',.8);
    if(tune()){ const S=SONGS[song], n=S.cells.length*4; pos=quick?n/2:0; for(let i=pos,t=0;i<n;i++,t+=quick?.075:.1){ if(i%4===0){ play(tune().c[i/4],1,.5,t,'pad'+i/4+'j'); play(tune().h[0],1,.6,t); } else if(i%4===2) play(tune().h[1],1,.5,t); sing(S.cells[i>>2][1][i%4],1.05,t); } pos=0; }      // the whole tune, home at the end
    const T=tune()?(quick?1.2:3.2):0; const g=quick?.07:.115; if(!T) [0,2,3,0].forEach((c,i)=>pad(c,i===3?1.5:.9,i*g*4.4)); if(!T) for(let i=0;i<13;i++) note(i,1.25,i*g);
    const c=ac(), o=c.createOscillator(), v=c.createGain(), t=c.currentTime+(T||g*13); o.frequency.value=hz(T?SONGS[song].cells[7][0][0]-12:36); v.gain.setValueAtTime(.0001,t); v.gain.exponentialRampToValueAtTime(.24,t+.05); v.gain.exponentialRampToValueAtTime(.0001,t+2.2); o.connect(v); v.connect(bus); o.start(t); o.stop(t+2.3); return true; }
  function debt(){ if(!ready()) return false; if(tune()){ pos=28; phrase(4,.8,1,true); return true; } pad(3,.55); note(3,.8); pad(0,.8,.5); [2,3,5].forEach((i,n)=>note(i,.8,.52+n*.05)); return true; }      // tension, then home
  function choose(n){ set=n; try{ localStorage.setItem(KEY,n); }catch(e){} return use(n); }
  let hearing=0;
  async function preview(id){ const mine=++hearing; if(!out()) return; if(id) scene(id); await use(set); if(extra) await load(extra); if(song) await loadSong(song); if(mine!==hearing) return; demo();
    if(id) setTimeout(()=>{ if(mine===hearing) scene(run&&run.paint.scene); },SONGS[id].unit*8*4+200); }      // then back to the tune your machine really has
  let demos=[]; function demo(){ demos.forEach(clearTimeout); demos=[]; if(tune()){ heat=0; pos=0; const u=SONGS[song].unit*8; [0,1,2,3].forEach(i=>demos.push(setTimeout(()=>{ if(!tune()) return; lastPop=0; pops(3,i,1); phrase(4,.9,1,true); },i*u))); return; } heat=0; lastWin=0; lastPop=0; turnN=0; [0,1,2].forEach(i=>setTimeout(()=>{ lastPop=0; pops(3+i,i,1); setTimeout(()=>win(i,3+i),150+i*40); },i*430)); }
  return {load:()=>{ if(extra) load(extra); if(song) loadSong(song); return use(set); },layer,scene,preview,get song(){return tune()?song:null;},get pos(){return pos;},get layers(){return layers;},setLayers(v){ layers=v; try{ localStorage.setItem(LKEY,v?'1':'0'); }catch(e){} },fx,win,pops,charm,count,jackpot,debt,choose,demo,ready,turn(){turnN++;},get set(){return set;},get using(){return on;},held:k=>!!bank[k],peek:k=>bank[k],get voices(){return live.length;},tapOut:()=>master};
})();
function renderSound(){ const el=$('sound-row'); el.innerHTML=''; Object.keys(SOUNDS).forEach(k=>{ const s=SOUNDS[k], b=document.createElement('button'); b.className='callcard'+(SND.set===k?' selected':''); b.setAttribute('aria-pressed',SND.set===k);
  b.innerHTML='<span class="ce">'+s.e+'</span><b>'+s.name+'</b><small>'+s.d+'</small>'; b.onclick=()=>{ unlockAudio(); SND.choose(k).then(()=>{ if(SND.set===k) SND.demo(); }); renderSound(); }; el.appendChild(b); });
  const t=$('layer-btn'); t.textContent='Machine music: '+(SND.layers?'ON':'OFF'); t.setAttribute('aria-pressed',SND.layers); t.onclick=()=>{ unlockAudio(); SND.setLayers(!SND.layers); renderSound(); SND.demo(); };
  const h=$('tune-row'); h.innerHTML=''; ARTISTS.forEach(a=>{ const b=document.createElement('button'); b.className='shopbtn'; b.textContent=CALLERS[a].e+' '+{diver:'Reef',guide:'Jungle',arsonist:'Inferno',mechanic:'Clockwork'}[a]; b.disabled=!SND.layers; b.onclick=()=>{ unlockAudio(); SND.preview(a); }; h.appendChild(b); }); }

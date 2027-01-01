// ---------- JACKPOT takeover (only when the full-grid JACKPOT pattern hits) ----------
let hpCb=null, hpTimers=[], hpRAF=0, hpDone=0, lastJack=-1e9;
function endJackpot(){                          // it closes itself; a tap once the number lands closes it sooner
  if(!hpCb) return; const cb=hpCb, sc=$('scrim-handpay'); hpCb=null; sc.classList.add('bye');
  setTimeout(()=>{ sc.classList.remove('bye'); stopCelebration(); closeAll(); cb(); }, 220);
}
function tapJackpot(){ if(hpDone && performance.now()-hpDone>250) endJackpot(); else { lastTap=performance.now(); taps.push(lastTap); } }
// ---------- themed jackpots ----------
// Every super symbol has its own. Same rules as before: DOM layers only move by transform or opacity, everything else is stamped on one canvas.
const JP = {
  CHERRY: {title:'FIRESTORM!', sub:'🌶️ FULL GRID OF CHILLI 🌶️', c:['#ff2a00','#ff7a00','#ffd000'], bg:'#8a1500,#2a0400 50%,#080000', spr:['🌶️','🔥'], fx:'fire', vib:[60,40,60,40,120]},
  BELL:   {title:'BRIGHT IDEA!', sub:'💡 FULL GRID OF SPARK 💡', c:['#fff6b0','#ffe14a','#7fe9ff'], bg:'#8a7a10,#10203a 50%,#02040c', spr:['💡','⚡'], fx:'spark', vib:[30,30,30,30,30,30,30,30,30,30,200]},
  ACE:    {title:'LUCKY HEARTS!', sub:'♥️ FULL GRID OF LUCK ♥️', c:['#ff4d7d','#ffb3c8','#39ff88'], bg:'#a01648,#3a0424 50%,#0c0008', spr:['♥️','🍀'], fx:'hearts', vib:[80,120,80,300,80,120,80]},
  CAPS:   {title:'SOLID GOLD!', sub:'🪙 FULL GRID OF GOLD 🪙', c:['#ffe98a','#ffc400','#fff8d8'], bg:'#b07a00,#3a2400 50%,#0c0700', spr:['🪙','🏆'], fx:'gold', vib:[40,60,40,60,160]},
  DIAMOND:{title:'I FORESAW THIS!', sub:'🔮 FULL GRID OF FATE 🔮', c:['#9d4dff','#dcb0ff','#ff9df5'], bg:'#5a189a,#1c0538 50%,#05000c', spr:['🔮','✨'], fx:'mystic', vib:[200,80,200]},
  ROBOT:  {title:'KABOOM!!!', sub:'💣 FULL GRID OF BOMBS 💣', c:['#ffdd55','#ff6a00','#ff2d2d'], bg:'#7a2a00,#1c0c04 50%,#060201', spr:['💣','💥'], fx:'boom', vib:[120,60,160,60,200,60,300]},
  ATOM:   {title:'NUKE!!!', sub:'☣️ TACTICAL NUKE ☣️', c:['#fff3a0','#ff8a1c','#b6ff3c'], bg:'#5a1200,#1a0500 50%,#040100', spr:['☣️','☢️'], fx:'nuke', vib:[]},
  GRAND:  {title:'THE GRAND!', sub:'💰 EVERY SPOT LOCKED 💰', c:['#ffe98a','#ffb400','#fff8d8'], bg:'#a86400,#3a1c00 50%,#0c0500', spr:['💰','🪙'], fx:'gold', vib:[40,60,40,60,160]},
  SEVEN:  {title:'ALL SEVEN!', sub:'🌈 EVERYTHING PAYS +50% FOREVER 🌈', c:['#ff5f8f','#ffd23f','#3fe0c0'], bg:'#5a1a7a,#142050 50%,#05000c', spr:['🌈','⭐'], fx:'gold', vib:[60,40,60,40,60,40,300]}
};
function vib(p){ if(zenOn()&&!godOn()) return; try{ if(navigator.vibrate) navigator.vibrate(p); }catch(e){} }
function emojiSpr(list){ return list.map(e=>EMO[e]=EMO[e]||(()=>{ const c=document.createElement('canvas'); c.width=c.height=48; const g=c.getContext('2d'); g.font='38px serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(e,24,26); return c; })()); }
const EMO={};
// one fireball, drawn once and stamped at any size
let ballSpr=null;
function ball(){ if(!ballSpr){ ballSpr=document.createElement('canvas'); ballSpr.width=ballSpr.height=128; const g=ballSpr.getContext('2d'), q=g.createRadialGradient(64,64,4,64,64,64);
  q.addColorStop(0,'#fffbe0'); q.addColorStop(.25,'#ffd24a'); q.addColorStop(.55,'rgba(255,90,0,.85)'); q.addColorStop(1,'rgba(80,0,0,0)'); g.fillStyle=q; g.fillRect(0,0,128,128); } return ballSpr; }
let blasts=[];
function blast(x,y,R,n){ blasts.push({x,y,R,t:0}); for(let i=0;i<n;i++){ const a=Math.random()*6.28,v=2+Math.random()*R/22; bit(x,y,Math.cos(a)*v,Math.sin(a)*v-2,.25,hsl(10+Math.random()*40,58),5+Math.random()*7,34+Math.random()*26); } fxGo(); }
function drawBlasts(f){ blasts=blasts.filter(b=>(b.t+=f/22)<1); fxc.setTransform(1,0,0,1,0,0);
  blasts.forEach(b=>{ const r=b.R*(.25+.75*Math.sqrt(b.t)); fxc.globalAlpha=1-b.t; fxc.drawImage(ball(),b.x-r,b.y-r,r*2,r*2);
    fxc.strokeStyle='#ffe9a8'; fxc.lineWidth=Math.max(1,5*(1-b.t)); fxc.beginPath(); fxc.arc(b.x,b.y,r*1.15,0,6.3); fxc.stroke(); }); }
let boomBuf=null;                            // the rumble is made once and played again after that
function boomSfx(v){ const c=ac(); if(!c) return; if(zenOn()) v*=godOn()?.5:.2; try{ const t=c.currentTime, n=c.createBufferSource(), L=c.sampleRate*1.6|0; if(!boomBuf||boomBuf.sampleRate!==c.sampleRate){ boomBuf=c.createBuffer(1,L,c.sampleRate); const d=boomBuf.getChannelData(0); for(let i=0;i<L;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/L,2.2); }
  n.buffer=boomBuf; const f=c.createBiquadFilter(), g=c.createGain(); f.type='lowpass'; f.frequency.setValueAtTime(1400,t); f.frequency.exponentialRampToValueAtTime(60,t+1.4);
  g.gain.value=v; n.connect(f); f.connect(g); g.connect(spk()); n.start(t); beep(52,1.3,'sine',Math.min(.5,v)); }catch(e){} }
function siren(){ const c=ac(); if(!c) return; try{ const o=c.createOscillator(), g=c.createGain(), t=c.currentTime; o.type='sawtooth'; o.frequency.setValueAtTime(320,t);
  for(let i=0;i<3;i++){ o.frequency.linearRampToValueAtTime(720,t+.28+i*.55); o.frequency.linearRampToValueAtTime(320,t+.55+i*.55); } g.gain.setValueAtTime(.07,t); g.gain.linearRampToValueAtTime(.0001,t+1.7); o.connect(g); g.connect(spk()); o.start(t); o.stop(t+1.7); }catch(e){} }
const later=(ms,fn)=>hpTimers.push(setTimeout(fn,ms));
function every(ms,n,fn){ let i=0; const iv=setInterval(()=>{ fn(i); if(++i>=n) clearInterval(iv); },ms); hpTimers.push(iv); fn(-1); }
function themeFX(k,quick){
  const W=innerWidth,H=innerHeight,cx=W/2,cy=H*.44,R=Math.random, n=quick?6:12;
  if(k==='fire'){ every(170,n,()=>{ for(let i=0;i<20;i++) bit(R()*W,H+6,(R()-.5)*2,-5-R()*H/85,-.02,hsl(4+R()*42,56),8+R()*9,55+R()*30); fxGo(); }); }
  else if(k==='spark'){ every(190,n,i=>{ for(let b=0;b<2;b++){ const x=R()*W, p=[[x,0]]; for(let j=1;j<5;j++) p.push([x+(R()-.5)*W*.35,H*j/5]); bolts.push({pts:p,life:11,c:b?'#7fe9ff':'#fff6b0'}); }
      for(let q=0;q<9;q++){ const a=R()*6.28,v=4+R()*8; bit(cx,cy,Math.cos(a)*v,Math.sin(a)*v,.12,'#fff2a0',5,34); } fxGo(); beep(1500+R()*1600,.05,'square',.03); }); }
  else if(k==='hearts'){ every(130,n+4,()=>{ const s=emojiSpr(JP.ACE.spr); for(let i=0;i<4&&parts.length<fxCap;i++) parts.push({x:R()*W,y:H+24,vx:(R()-.5)*1.6,vy:-4-R()*H/130,g:-.01,s:24+R()*30,spr:s[R()<.75?0:1],life:150,rot:0,rv:(R()-.5)*.05}); fxGo(); }); }
  else if(k==='gold'){ every(150,n+2,()=>{ for(let i=0;i<14;i++) bit(R()*W,R()*H*.75,0,.3,.01,R()<.5?'#fff8d8':'#ffd24a',4+R()*6,26+R()*20); fxGo(); beep(1800+R()*1400,.06,'sine',.03); }); }
  else if(k==='mystic'){ let a=0; every(60,quick?18:34,()=>{ for(let j=0;j<6;j++){ const t=a+j*1.047, r=Math.min(W,H)*(.16+.3*((a*.13)%1)); bit(cx+Math.cos(t)*r,cy+Math.sin(t)*r*.8,-Math.sin(t)*3.4,Math.cos(t)*3,0,hsl(262+R()*60,66),6+R()*6,38); } a+=.24; fxGo(); }); }
  else if(k==='boom'){ every(230,quick?4:8,i=>{ const big=i>=6; blast(big?cx:R()*W,big?cy:R()*H*.85,Math.min(W,H)*(big?.7:.26+R()*.2),big?46:16); boomSfx(big?.6:.28); quake(); }); }
}
function quake(){ if(zenOn()&&!godOn()) return; const b=document.querySelector('.jp-inner'); replay(b,'app-shake'); }
// The mushroom cloud: a few hundred soft puffs painted once onto a canvas, then only scaled
let cloudDone=false;
function paintCloud(){
  if(cloudDone) return; cloudDone=true; const R=Math.random;
  const puff=(g,x,y,r,hot)=>{ const q=g.createRadialGradient(x-r*.25,y-r*.35,r*.05,x,y,r), h=hot>.75?46:hot>.45?28:12, l=8+hot*62, s=hot>.3?95:45;
    q.addColorStop(0,'hsla('+h+','+s+'%,'+Math.min(88,l+20)+'%,.95)'); q.addColorStop(.55,'hsla('+(h-6)+','+s+'%,'+l+'%,.7)'); q.addColorStop(1,'hsla('+(h-10)+','+s+'%,'+l*.4+'%,0)'); g.fillStyle=q; g.beginPath(); g.arc(x,y,r,0,6.3); g.fill(); };
  let g=$('nk-stem').getContext('2d');                                         // 300 x 560
  for(let i=0;i<190;i++){ const y=560-i/190*560, k=1-Math.abs(i/190-.45), w=46+70*Math.pow(y/560,4)+18*(1-y/560), a=(R()-.5)*2; puff(g,150+a*w,y,24+R()*26,Math.max(.08,(1-Math.abs(a))*.95-R()*.25)*(.65+.35*k)); }
  g=$('nk-cap').getContext('2d');                                              // 720 x 420
  for(let i=0;i<360;i++){ const a=R()*6.283, d=Math.sqrt(R()), x=360+Math.cos(a)*d*285, y=205+Math.sin(a)*d*(Math.sin(a)>0?105:150), under=(y-205)/105; puff(g,x,y,34+R()*40,Math.max(.05,.42-d*.34+Math.max(0,under)*.45*(1-d*.6)+(R()-.5)*.24)); }
  for(let i=0;i<70;i++){ const a=Math.PI*(1+i/70); puff(g,360+Math.cos(a)*270+(R()-.5)*24,205+Math.sin(a)*140+(R()-.5)*20,30+R()*26,.2+R()*.3); }     // lit rim
  for(let i=0;i<60;i++) puff(g,360+(R()-.5)*230,268+R()*40,26+R()*26,.72+R()*.28);                                                         // fire inside
}
// The nuke: siren and countdown, flash, mushroom cloud, the number, then your build gets scrambled in front of you
function nukeShow(amount, info){
  const sc=$('scrim-handpay'), t=$('jp-title'), amt=$('hp-amt'), sub=document.querySelector('.jp-sub'), box=$('nuke'), say=x=>{ t.textContent=x; t.dataset.t=x; };
  paintCloud(); sc.classList.add('nuking'); say('TACTICAL NUKE'); amt.textContent='3'; sub.textContent='☣️ INCOMING ☣️'; siren(); vib(120);
  [2,1].forEach((n,i)=>later(550*(i+1),()=>{ amt.textContent=n; quake(); vib(160); beep(880,.12,'square',.08); }));
  later(1650,()=>{ box.classList.add('boom'); amt.textContent=''; say(''); sub.textContent=''; boomSfx(.9); vib([500,60,400,60,700,80,300,60,900]); later(700,()=>SND.jackpot(false));
    const W=innerWidth,H=innerHeight; for(let i=0;i<120;i++){ const a=Math.random()*6.28,v=4+Math.random()*16; bit(W/2,H*.62,Math.cos(a)*v,Math.sin(a)*v-5,.2,hsl(8+Math.random()*50,60),6+Math.random()*8,60+Math.random()*50); } fxGo(); });
  every(260,16,i=>{ if(i>5) quake(); });
  later(2600,()=>{ say('NUKE!!!'); sub.textContent=(info.n===1?'YOU BEAT THE HOUSE. ':info.n<=NUKE_MAX?'NUKE '+info.n+' OF '+NUKE_MAX+'. ':'')+'EVERYTHING PAYS +100% FOREVER'; countUp(amount,1300,()=>later(1100,()=>{
      say('FALLOUT'); sub.innerHTML=''; amt.classList.remove('slam'); amt.textContent=''; const a=info.from, b=info.to, row=document.createElement('div'); row.className='fallout'; sub.appendChild(row);
      const cells=b.slice(0,24).map((x,i)=>{ const s=document.createElement('span'); s.textContent=a[i]||x; row.appendChild(s); return s; }), note=document.createElement('p'); note.textContent='YOUR BUILD IS SCRAMBLED'; sub.appendChild(note);
      const all=CHARM_IDS.map(k=>CHARMS[k].e); every(70,14,k=>{ cells.forEach((c,i)=>{ c.textContent = k>=13||k>4+i*.4 ? b[i] : all[Math.random()*all.length|0]; }); sfx('tick',.4); });
      vib([60,50,60,50,60,50,200]); hpDone=performance.now()+600; later(2300,endJackpot); })); });
}
function countUp(amount,dur,done){
  const amtEl=$('hp-amt'); let last=0, prev=performance.now(), el=0;
  const up=(now)=>{ el+=Math.max(0,now-prev)*speed(); prev=now; const k=Math.min(1,el/dur);
    if(k>=1){ amtEl.textContent='+'+fmt(amount); amtEl.classList.add('slam'); const g=$('jp-ring'); g.classList.remove('pulse'); void g.offsetWidth; g.classList.add('pulse'); sfx('hit',1); cannon(-1,55); cannon(1,55); done(); return; }
    if(now-last>=60){ last=now; amtEl.textContent='+'+fmt(Math.floor(amount*(1-Math.pow(1-k,3)))); if(SND.ready()) SND.count(k); else sfx('tick',0.45); }
    hpRAF=requestAnimationFrame(up); };
  hpRAF=requestAnimationFrame(up);
}
function showJackpot(amount, cb, theme, info){
  const J=JP[theme], t0=performance.now(), quick=t0-lastJack<45000; lastJack=t0; hpCb=cb; hpDone=0;      // back-to-back jackpots play faster
  const sc=$('scrim-handpay'), sub=document.querySelector('.jp-sub'); document.body.classList.add('noscroll'); sc.dataset.jp=theme||'';
  $('jp-title').textContent = J ? J.title : amount>=run.quota*8 ? 'MEGA JACKPOT!!!' : amount>=run.quota*3 ? 'HUGE JACKPOT!!' : 'JACKPOT!';
  sub.textContent = J ? J.sub : '⭐ FULL GRID ⭐'; $('jp-title').dataset.t=$('jp-title').textContent;
  sc.style.background = J ? 'radial-gradient(circle at 50% 44%,'+J.bg+')' : ''; ['--j1','--j2','--j3'].forEach((v,i)=>{ if(J) sc.style.setProperty(v,J.c[i]); else sc.style.removeProperty(v); });
  drawRays(J?J.c[1]:'#ffd700'); const amtEl=$('hp-amt'); amtEl.textContent='+0'; amtEl.classList.remove('slam');
  FXCUR = J ? J.c.concat('#fff') : FXCOL; openOnly('scrim-handpay');
  if(theme==='ATOM' && info){ nukeShow(amount,info); return; }
  sc.classList.add('flash'); bigCelebration(J,quick); if(J){ themeFX(J.fx,quick); vib(J.vib); } else vib([60,40,120]);
  countUp(amount, quick?700:1300, ()=>{ hpDone=performance.now(); later(quick?650:J?1700:1300, endJackpot); });
}
let raysC='';
function drawRays(col){                          // drawn at 512px, then the GPU stretches and spins it
  if(raysC===col) return; raysC=col; const c=$('jp-rays').getContext('2d'); c.clearRect(0,0,512,512); c.fillStyle=col; c.globalAlpha=.2;
  for(let i=0;i<20;i++){ const a=i*Math.PI/10; c.beginPath(); c.moveTo(256,256); c.arc(256,256,256,a,a+Math.PI/20); c.fill(); }
}
function bigCelebration(J,quick){
  SND.jackpot(quick); if(!J||J.fx!=='hearts') coinRain(3000, J?J.spr:null);
  let n=0; const iv=setInterval(()=>{ cannon(n%2?1:-1,J?26:40); if(++n>=6) clearInterval(iv); }, 260); hpTimers.push(iv);
  let sh=0; const sv=setInterval(()=>{ quake(); if(++sh>=3) clearInterval(sv); }, 480); hpTimers.push(sv);
}

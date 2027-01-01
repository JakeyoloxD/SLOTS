// ---------- full grid streaks: fill the machine with the same symbol pull after pull and it glows brighter and brighter ----------
// Only for show: it never changes what a pull pays. The glow is one picture laid over the reels. It is drawn once per step and then only its
// opacity changes, which costs a phone next to nothing.
// colours, the name of its show, how the big symbol moves, what flies about
const STREAK={
  CHERRY:{c:['#ff3f6b','#ffb3cf'],n:'BLOSSOM STORM',m:'sway',fly:'drift',bits:['🌸']},
  BELL:{c:['#ffc21f','#fff0a0'],n:'RING THE HOUSE DOWN',m:'swing',fly:'rings',bits:['🔔','✨']},
  ACE:{c:['#8f7bff','#ffffff'],n:'THE WHOLE DECK',m:'flip',fly:'deal',bits:['♠️','♥️','♦️','♣️']},
  CAPS:{c:['#ffb400','#c9ff7a'],n:'MONEY FOUNTAIN',m:'bounce',fly:'fountain',bits:['💰','💵']},
  DIAMOND:{c:['#4fd8ff','#ffffff'],n:'PRISM',m:'turn',fly:'spokes',bits:['💎','✨']},
  ROBOT:{c:['#ff5a4a','#8fe6ff'],n:'FULL POWER',m:'jolt',fly:'bolts',bits:['⚡']},
  ATOM:{c:['#7dff3c','#f4ff9a'],n:'CHAIN REACTION',m:'throb',fly:'wave',bits:['☢️','✨']},
  SHROOM:{c:['#ff6ad5','#9dffb0'],n:'WONDERLAND',m:'sway',fly:'float',bits:['🍄','🌈']}};
// evolved symbols get their own show
const HOT={CHERRY:{c:['#ff4a00','#ffd23f'],n:'HEATWAVE',bits:['🔥']},BELL:{c:['#ffe14a','#9ff1ff'],n:'LIGHTS UP',m:'throb',bits:['💡','⚡']},ACE:{c:['#ff4d7d','#ffc2d2'],n:'ALL HEART',m:'throb',fly:'float',bits:['♥️','🍀']},
  CAPS:{c:['#ffc400','#fff8d8'],n:'SOLID GOLD',bits:['🪙','🏆']},DIAMOND:{c:['#9d4dff','#f0c8ff'],n:'FORTUNE TELLER',m:'throb',bits:['🔮','✨']},ROBOT:{c:['#ff6a00','#ffdd55'],n:'DEMOLITION',fly:'wave',bits:['💣','💥']},ATOM:{c:['#4dff6a','#eaff70'],n:'FALLOUT',bits:['☣️','✨']}};
const lookOf=s=>Object.assign({},STREAK[s]||STREAK.BELL,sup(s)&&HOT[s]||{});
const STEP=10, streakTier=n=>Math.min(5,Math.floor(n/STEP));
// counted when the pull is decided and saved with it. High Stakes has its own reels, so it neither builds nor breaks one
function countFull(res,hs){
  const f=run.full||(run.full={s:'',n:0,best:0}), was=[f.s,f.n]; if(hs) return null;
  const s=[res.grid].concat((res.casc||[]).map(x=>x.grid)).map(fullOf).find(Boolean)||'';
  f.n=s?(s===f.s?f.n+1:1):0; f.s=s; f.best=Math.max(f.best,f.n); return {was,s,n:f.n};
}
let auraKey='', auraAt=null;
function measureAura(){ const r=$('reels'), pk=r.firstChild?parseFloat(getComputedStyle(r.firstChild).paddingTop)||0:0; auraAt=[r.offsetLeft,r.offsetTop+pk,r.offsetWidth,r.offsetHeight-2*pk]; }
function paintAura(){
  const f=run&&run.full, on=f&&f.n>=2&&shown, box=$('aura'), pill=$('streakpill');
  box.classList.remove('spin'); pill.hidden=!on; if(!on){ box.style.opacity=0; if(auraKey){ auraKey=''; $('drift').innerHTML=''; box.classList.remove('beat'); } return; }
  txt(pill,SY[f.s].e+' STREAK '+f.n); pill.title='Best streak: '+f.best; if(!auraAt) measureAura();
  const t=streakTier(f.n), L=lookOf(f.s), into=f.n<STEP?(f.n-1)/(STEP-1):.78+.22*(f.n%STEP)/(STEP-1); box.style.opacity=(f.n<STEP?.18+.72*into:into).toFixed(2); box.classList.toggle('beat',f.n>=5);
  const mask=shown.map(c=>c.map(x=>x===f.s?1:0).join('')).join('-'), key=[f.s,t,sup(f.s)?1:0,mask,auraAt].join('|'); if(key===auraKey) return; auraKey=key; pill.style.setProperty('--c',L.c[0]);
  const [x0,y0,w,h]=auraAt, c=box.firstChild, d=Math.min(2,devicePixelRatio||1), g=c.getContext('2d'), P=14, C=run.cols, R=run.rows, cw=w/C, ch=h/R; c.width=(w+P*2)*d; c.height=(h+P*2)*d; box.style.cssText+=';left:'+(x0-P)+'px;top:'+(y0-P)+'px;width:'+(w+P*2)+'px;height:'+(h+P*2)+'px'; g.scale(d,d); g.translate(P,P);
  const mid=(i,j)=>[cw*(i+.5),ch*(j+.5)], lit=(i,j)=>shown[i]&&shown[i][j]===f.s, ink=(i,j)=>t>=4?'hsl('+((i*47+j*61)%360)+',100%,66%)':L.c[0], rad=Math.min(cw*.62,ch*.72)*(1+.07*t);
  if(t>=2){ g.lineCap='round'; for(const [lw,al,col] of [[7,.28,L.c[0]],[2,.85,L.c[1]]]){ g.lineWidth=lw; g.globalAlpha=al; g.strokeStyle=col; g.beginPath(); for(let i=0;i<C;i++) for(let j=0;j<R;j++) if(lit(i,j)) [[1,0],[0,1]].forEach(([a,b])=>{ if(!lit(i+a,j+b)) return; const p=mid(i,j), q=mid(i+a,j+b), k=a?.36:.4; g.moveTo(p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k); g.lineTo(q[0]-(q[0]-p[0])*k,q[1]-(q[1]-p[1])*k); }); g.stroke(); } g.globalAlpha=1; }
  for(let i=0;i<C;i++) for(let j=0;j<R;j++) if(lit(i,j)){ const [x,y]=mid(i,j), q=g.createRadialGradient(x,y,rad*.34,x,y,rad); q.addColorStop(0,'rgba(255,255,255,0)'); q.addColorStop(.3,ink(i,j)); q.addColorStop(1,'rgba(0,0,0,0)'); g.globalAlpha=.85; g.fillStyle=q; g.beginPath(); g.arc(x,y,rad,0,6.3); g.fill(); g.globalAlpha=1;
    if(t>=1){ g.strokeStyle=L.c[1]; g.lineWidth=1.5+t*.4; g.beginPath(); g.arc(x,y,rad*.72,0,6.3); g.stroke(); }
    if(t>=3){ g.fillStyle='#fff'; for(let k=0;k<4;k++){ const z=Math.PI/4+k*Math.PI/2, X=x+Math.cos(z)*rad*.72, Y=y+Math.sin(z)*rad*.72; g.beginPath(); for(let v=0;v<8;v++){ const e=v%2?1.3:4.2; g.lineTo(X+Math.cos(v*Math.PI/4)*e,Y+Math.sin(v*Math.PI/4)*e); } g.fill(); } } }
  if(t>=1){ g.shadowColor=L.c[0]; g.shadowBlur=10; g.strokeStyle=L.c[1]; g.lineWidth=2+t*.5; g.strokeRect(-6,-6,w+12,h+12); }
  // from the first show on, a few of them float up through the machine
  const D=$('drift'); D.innerHTML=''; if(t>=1&&!calm()) for(let k=0;k<Math.min(10,3+t*2);k++){ const e=document.createElement('i'); e.textContent=L.bits[k%L.bits.length]; e.style.cssText='left:'+(4+(k*37)%90)+'%;animation-duration:'+(4.5+(k*13)%5*.7)+'s;animation-delay:-'+(k*1.3)+'s;font-size:'+(13+(k*7)%9)+'px'; D.appendChild(e); }
}
// once the pull has landed: brighten, or let go
function landStreak(k){
  if(!k) { paintAura(); return; } paintAura();
  if(k.n>=2&&speed()<8) replay($('streakpill'),'pop'); if(k.was[1]>=5&&k.n<=1&&k.was[0]) toast(SY[k.was[0]].e+' streak over at '+k.was[1]+(run.full.best>k.was[1]?'. Best: '+run.full.best:run.full.best===k.was[1]?', your best yet':''));
}
let showT=0;
// light rays and sky are small pictures stretched large, so the phone never has to draw anything screen-sized
const LIGHT={};
function lightPic(kind,col){ const k=kind+col; if(LIGHT[k]) return LIGHT[k]; const S=kind==='rays'?360:48, c=document.createElement('canvas'), g=c.getContext('2d'), m=S/2; c.width=c.height=S; const q=g.createRadialGradient(m,m,S*.04,m,m,m*.98); q.addColorStop(0,col); q.addColorStop(1,'rgba(0,0,0,0)'); g.fillStyle=q;
  if(kind==='sky') g.fillRect(0,0,S,S); else for(let i=0;i<18;i++){ const a=i*Math.PI/9; g.beginPath(); g.moveTo(m,m); g.arc(m,m,m,a,a+.13); g.fill(); } c.className='ss-'+kind; return LIGHT[k]=c; }
function streakShow(k){
  if(!k||k.n<STEP||k.n%STEP) return; const t=streakTier(k.n), L=lookOf(k.s), box=$('streakshow'), fast=speed()>=8, ms=fast?1300:1900+t*250;
  if(fast&&box.className&&box.dataset.s===k.s){ const e=box.querySelector('.ss-num'); if(e) txt(e,k.n+' IN A ROW'); return; }                   // mashing gets there before the last one is over: it just counts on
  box.className='on m-'+L.m+' t'+t; box.style.setProperty('--a',L.c[0]); box.style.setProperty('--b',L.c[1]); box.style.setProperty('--ms',ms+'ms');
  box.innerHTML=(t>=3&&!fast?'<div class="ss-orbit">'+Array.from({length:8},(_,i)=>'<i style="--d:'+i*45+'deg">'+L.bits[i%L.bits.length]+'</i>').join('')+'</div>':'')+'<div class="ss-hero">'+SY[k.s].e+'</div><div class="ss-name">'+L.n+'</div><div class="ss-num">'+k.n+' IN A ROW</div>';
  if(t>=2) box.prepend(lightPic('rays',L.c[0])); if(t>=4) box.prepend(lightPic('sky',L.c[0]));
  box.dataset.s=k.s; clearTimeout(showT); showT=setTimeout(()=>{ box.className=''; box.innerHTML=''; },ms); vib(t>=3?[50,40,90]:60);
  for(let i=0;i<Math.min(4,1+t);i++) setTimeout(()=>SND.pops(4,Math.min(11,2+i*3),1),i*190);
  if(!fast) for(let w=0;w<Math.min(4,t);w++) setTimeout(()=>{ if(box.className) flyBits(L,t,w); },w*330);
}
function flyBits(L,t,w){
  if(calm()) return; const X=innerWidth, Y=innerHeight, cx=X/2, cy=Y*.42, sp=emojiSpr(L.bits), n=10+t*3, R=Math.random;
  const add=(x,y,vx,vy,g,s,life,rv)=>{ if(parts.length<fxCap) parts.push({x,y,vx,vy,g,s,spr:sp[R()*sp.length|0],life:life||80,rot:0,rv:rv===undefined?(R()-.5)*.15:rv}); };
  if(L.fly==='drift') for(let i=0;i<n*1.6;i++) add(R()*X*1.3-X*.3,-20-R()*Y*.3,1.6+R()*2,2+R()*2.4,.004,16+R()*16,170,.03);
  else if(L.fly==='rings') for(let i=0;i<n;i++){ const a=i/n*6.283+w*.3, v=5+w; add(cx,cy,Math.cos(a)*v,Math.sin(a)*v,0,24,62,0); }
  else if(L.fly==='deal') for(let i=0;i<n;i++) add(w%2?X+10:-10,Y*.75,(w%2?-1:1)*(3+i*.55),-7-R()*4,.16,30,120,.22);
  else if(L.fly==='fountain') for(let i=0;i<n*1.4;i++) add(cx+(R()-.5)*40,Y,(R()-.5)*7,-(13+R()*9)*Math.sqrt(Y/800),.3,24+R()*18,130);
  else if(L.fly==='spokes') for(let i=0;i<n;i++){ const a=(i%8)*Math.PI/4+w*.39, v=2.5+(i/8|0)*2.2; add(cx,cy,Math.cos(a)*v,Math.sin(a)*v,0,22,70,.06); }
  else if(L.fly==='bolts'){ for(let i=0;i<3+t;i++){ const a=R()*6.283, r=X*.5+R()*80; bolts.push({pts:[[cx,cy],[cx+Math.cos(a)*r*.5+(R()-.5)*50,cy+Math.sin(a)*r*.5+(R()-.5)*50],[cx+Math.cos(a)*r,cy+Math.sin(a)*r]],life:16,c:i%2?L.c[1]:'#fff'}); } for(let i=0;i<8;i++) add(cx,cy,(R()-.5)*12,-R()*9,.25,22,60); }
  else if(L.fly==='wave'){ blast(cx,cy,Math.min(420,X*(.5+.12*w)),16); for(let i=0;i<n;i++){ const a=R()*6.283; add(cx,cy,Math.cos(a)*(3+R()*4),Math.sin(a)*(3+R()*4)-1,-.02,20+R()*12,74); } }
  else for(let i=0;i<n;i++) add(R()*X,Y+20,Math.sin(i)*1.2,-3-R()*3,-.004,20+R()*18,170,.02);
  fxGo();
}

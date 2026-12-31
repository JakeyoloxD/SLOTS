// ---------- fx: confetti ----------
const fx=$('fx'); const fxc=fx.getContext('2d'); let parts=[]; let fxRAF=null;
function fxResize(){ fx.width=innerWidth; fx.height=innerHeight; }
addEventListener('resize',fxResize); fxResize();
const FXCOL=['#ffd700','#ffb300','#53e0ff','#39ff88','#ff4d6d','#fff'];
let FXCUR=FXCOL, fxCap=320;                                   // most pieces alive at once; drops by itself on a slow machine
function piece(x,y,vx,vy){ if(parts.length>=fxCap||calm()) return;
  parts.push({x,y,vx,vy,g:0.3+Math.random()*0.2,s:5+Math.random()*7,c:FXCUR[Math.random()*FXCUR.length|0],life:60+Math.random()*45,rot:Math.random()*6,rv:(Math.random()-.5)*.4}); }
function fxGo(){ if(!fxRAF){ fxLast=0; fx.style.display='block'; fxRAF=requestAnimationFrame(fxStep); } }
function confetti(scale){
  const n=Math.floor(80*(scale||1));
  for(let i=0;i<n;i++) piece(innerWidth/2+(Math.random()-.5)*160, innerHeight*0.40, (Math.random()-.5)*12, -Math.random()*13-4);
  fxGo();
}
function cannon(side,n){                         // confetti fired up and inward from a bottom corner
  const x=side<0?0:innerWidth, k=Math.sqrt(innerHeight/900), w=innerWidth/1920;
  for(let i=0;i<n;i++) piece(x, innerHeight*0.95, -side*(3+Math.random()*(9+14*w)), -(12+Math.random()*16)*k);
  fxGo();
}
function bit(x,y,vx,vy,g,c,s,life){ if(parts.length<fxCap&&!calm()) parts.push({x,y,vx,vy,g,s,c,life,rot:Math.random()*6,rv:(Math.random()-.5)*.2}); }
function embers(x,y,w,n){ for(let i=0;i<n;i++) bit(x+(Math.random()-.5)*w,y,(Math.random()-.5)*1.6,-1.5-Math.random()*5,-.03,hsl(8+Math.random()*40,58),7,50+Math.random()*30); fxGo(); }
let bolts=[];
function drawBolts(f){ if(!bolts.length) return; fxc.setTransform(1,0,0,1,0,0); fxc.lineJoin='round';
  bolts=bolts.filter(b=>(b.life-=f)>0); bolts.forEach(b=>{ fxc.globalAlpha=Math.min(1,b.life/8); fxc.strokeStyle=b.c; fxc.lineWidth=b.flat?6:3; fxc.lineCap='round'; fxc.beginPath();
    b.pts.forEach((p,i)=>{ if(!i){ fxc.moveTo(p[0],p[1]); return; } const q=b.pts[i-1]; if(!b.flat) for(let k=1;k<4;k++) fxc.lineTo(q[0]+(p[0]-q[0])*k/4+(Math.random()-.5)*18,q[1]+(p[1]-q[1])*k/4+(Math.random()-.5)*18); fxc.lineTo(p[0],p[1]); }); fxc.stroke(); }); }
// Coins are drawn from emoji once, then stamped as images
let coinSpr=null;
function coins(){ if(!coinSpr) coinSpr=['💰','💵'].map(e=>{ const c=document.createElement('canvas'); c.width=c.height=48;
    const g=c.getContext('2d'); g.font='38px serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillText(e,24,26); return c; }); return coinSpr; }
let coinsOff=false;
function coinRain(ms,list){
  if(calm()) return; coinsOff=false; const end=performance.now()+ms, sp=list?emojiSpr(list):coins();
  const spawn=()=>{
    if(coinsOff || performance.now()>end) return;
    for(let i=0;i<3 && parts.length<fxCap;i++) parts.push({x:Math.random()*innerWidth, y:-24, vx:(Math.random()-.5)*2.5,
      vy:3+Math.random()*5, g:0.16+Math.random()*0.18, s:24+Math.random()*24, spr:sp[Math.random()*2|0], life:200, rot:0, rv:(Math.random()-.5)*.25});
    fxGo();
    hpTimers.push(setTimeout(spawn, 70));
  };
  spawn();
}
let fxLast=0, fxSlow=0;
function fxStep(now){
  const dt=fxLast?now-fxLast:16.7, f=Math.min(3,dt/16.7); fxLast=now;     // same speed on 60, 144 or a struggling 25 fps
  if(dt>30){ if(++fxSlow>8 && fxCap>80){ fxCap=Math.floor(fxCap*0.6); fxSlow=0; } } else if(fxSlow>0) fxSlow-=0.25;
  fxc.setTransform(1,0,0,1,0,0); fxc.globalAlpha=1; fxc.clearRect(0,0,fx.width,fx.height);
  let n=0; const H=fx.height+60;
  for(let i=0;i<parts.length;i++){ const p=parts[i];
    p.vy+=p.g*f; p.x+=p.vx*f; p.y+=p.vy*f; p.life-=f; p.rot+=p.rv*f;
    if(p.life<=0 || p.y>H) continue; parts[n++]=p;
    const c=Math.cos(p.rot), s=Math.sin(p.rot);
    fxc.setTransform(c,s,-s,c,p.x,p.y); fxc.globalAlpha=Math.min(1,p.life/(p.spr?30:40));
    if(p.spr) fxc.drawImage(p.spr,-p.s/2,-p.s/2,p.s,p.s);
    else { fxc.fillStyle=p.c; fxc.fillRect(-p.s/2,-p.s/4,p.s,p.s/2); } }
  parts.length=n; drawBolts(f); if(blasts.length) drawBlasts(f);
  if(n||bolts.length||blasts.length) fxRAF=requestAnimationFrame(fxStep); else { fxRAF=null; fxc.setTransform(1,0,0,1,0,0); fxc.clearRect(0,0,fx.width,fx.height); fx.style.display='none'; }      // an empty full-screen layer still costs the phone, so it goes away
}


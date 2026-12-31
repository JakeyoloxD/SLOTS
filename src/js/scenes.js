// ---------- the paintwork ----------
// Scenes and frames are painted once onto a canvas. Only a few small sprites move, by transform, so it costs next to nothing while you play.
function rnd(seed){ let a=seed>>>0; return ()=>{ a=(a+0x6D2B79F5)>>>0; let t=a; t=Math.imul(t^t>>>15,t|1); t^=t+Math.imul(t^t>>>7,t|61); return ((t^t>>>14)>>>0)/4294967296; }; }
function vgrad(g,h,stops){ const q=g.createLinearGradient(0,0,0,h); stops.forEach(s=>q.addColorStop(s[0],s[1])); return q; }
function leaf(g,x,y,len,ang,col,fat){ g.save(); g.translate(x,y); g.rotate(ang); g.fillStyle=col; g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(len*.5,-len*(fat||.28),len,0); g.quadraticCurveTo(len*.5,len*(fat||.28),0,0); g.fill(); g.strokeStyle='rgba(0,0,0,.22)'; g.lineWidth=Math.max(1,len*.025); g.beginPath(); g.moveTo(0,0); g.lineTo(len*.92,0); g.stroke(); g.restore(); }
function palm(g,x,y,len,ang,col){ g.save(); g.translate(x,y); g.rotate(ang); for(let i=1;i<=9;i++){ const t=i/9, px=len*t, py=len*.22*t*t; const l=len*.34*(1-t*.55); leaf(g,px,py,l,1.05,col,.16); leaf(g,px,py,l,-.85,col,.16); } g.strokeStyle=col; g.lineWidth=len*.03; g.beginPath(); g.moveTo(0,0); g.quadraticCurveTo(len*.6,len*.04,len,len*.22); g.stroke(); g.restore(); }
function branch(g,x,y,len,ang,w,col,R,d){ if(d<0||len<3) return; const x2=x+Math.cos(ang)*len,y2=y+Math.sin(ang)*len; g.strokeStyle=col; g.lineWidth=w; g.lineCap='round'; g.beginPath(); g.moveTo(x,y); g.lineTo(x2,y2); g.stroke(); const n=2+(R()<.35?1:0); for(let i=0;i<n;i++) branch(g,x2,y2,len*(.62+R()*.2),ang+(i-(n-1)/2)*.62+(R()-.5)*.3,w*.72,col,R,d-1); }
function gear(g,x,y,r,teeth,col,hub){ g.save(); g.translate(x,y); g.fillStyle=col; g.beginPath(); for(let i=0;i<teeth*2;i++){ const a=i*Math.PI/teeth, rr=i%2?r:r*.84; g.arc(0,0,rr,a,a+Math.PI/teeth); } g.closePath(); g.fill(); g.fillStyle='rgba(0,0,0,.35)'; g.beginPath(); g.arc(0,0,r*.6,0,6.3); g.fill(); g.strokeStyle=col; g.lineWidth=r*.13; for(let i=0;i<3;i++){ const a=i*Math.PI/3; g.beginPath(); g.moveTo(Math.cos(a)*r*.62,Math.sin(a)*r*.62); g.lineTo(-Math.cos(a)*r*.62,-Math.sin(a)*r*.62); g.stroke(); } g.fillStyle=hub||'#ffe0a0'; g.beginPath(); g.arc(0,0,r*.2,0,6.3); g.fill(); g.restore(); }
function flame(g,x,y,w,h,R){ [['#c01d00',1],['#ff5a00',.74],['#ffb300',.5],['#fff0a0',.25]].forEach(([c,k])=>{ g.fillStyle=c; const ww=w*k,hh=h*k, s=(R()-.5)*w*.3; g.beginPath(); g.moveTo(x-ww/2,y); g.quadraticCurveTo(x-ww*.75,y-hh*.45,x-ww*.1+s,y-hh); g.quadraticCurveTo(x+ww*.12,y-hh*.55,x+ww*.32,y-hh*.7); g.quadraticCurveTo(x+ww*.72,y-hh*.3,x+ww/2,y); g.fill(); }); }

const SCENES={
  diver(g,w,h){ const R=rnd(7), u=Math.min(w,h);
    g.fillStyle=vgrad(g,h,[[0,'#2fd3d6'],[.3,'#0d8fb8'],[.7,'#0a4c86'],[1,'#062a55']]); g.fillRect(0,0,w,h);
    g.save(); g.globalCompositeOperation='lighter'; for(let i=0;i<7;i++){ const x=w*(i/6)+(R()-.5)*w*.1, q=g.createLinearGradient(0,0,0,h*.85); q.addColorStop(0,'rgba(190,255,245,.26)'); q.addColorStop(1,'rgba(190,255,245,0)'); g.fillStyle=q; g.beginPath(); g.moveTo(x,0); g.lineTo(x+w*.05,0); g.lineTo(x+w*.05-h*.12,h*.85); g.lineTo(x-w*.06-h*.12,h*.85); g.fill(); } g.restore();
    [['#0a5c8e',.62,.16],['#084a7a',.74,.12]].forEach(([c,y,a],k)=>{ g.fillStyle=c; g.beginPath(); g.moveTo(0,h); for(let x=0;x<=w+20;x+=20) g.lineTo(x,h*y+Math.sin(x/u*5+k*2)*h*a*.5+Math.sin(x/u*13)*h*.02); g.lineTo(w,h); g.fill(); });
    g.fillStyle=vgrad(g,h,[[.8,'#e9cf95'],[1,'#a77f4d']]); g.beginPath(); g.moveTo(0,h); for(let x=0;x<=w+20;x+=20) g.lineTo(x,h*.9+Math.sin(x/u*6)*h*.018); g.lineTo(w,h); g.fill();
    const cs=['#ff5f8f','#ff9a3c','#c86bff','#ffd23f','#ff7ac8','#3fe0c0'], n=Math.round(w/u*11);
    for(let i=0;i<n;i++){ const x=(i+.5+(R()-.5)*.7)/n*w, y=h*(.9+R()*.05), s=u*(.05+R()*.07), c=cs[i%6], k=i%4;
      if(k===0) branch(g,x,y,s*.8,-1.57,s*.2,c,R,4);
      else if(k===1){ g.strokeStyle=['#1fa86a','#2bc47c','#168a58'][i%3]; g.lineCap='round'; for(let b=0;b<4;b++){ g.lineWidth=s*.13; g.beginPath(); g.moveTo(x+b*s*.24,y); for(let t=1;t<8;t++) g.lineTo(x+b*s*.24+Math.sin(t*.9+b)*s*.16,y-t*s*.34); g.stroke(); } }
      else if(k===2){ for(let b=0;b<9;b++){ g.fillStyle=b%2?c:'rgba(255,255,255,.18)'; g.beginPath(); g.arc(x+(R()-.5)*s*1.4,y-R()*s*.7,s*(.18+R()*.22),0,6.3); g.fill(); } }
      else { g.fillStyle=c; for(let b=0;b<5;b++){ const hx=x+(b-2)*s*.32, hh=s*(.6+R()*.8); g.fillRect(hx-s*.12,y-hh,s*.24,hh); g.beginPath(); g.arc(hx,y-hh,s*.12,0,6.3); g.fill(); g.fillStyle='rgba(40,0,40,.45)'; g.beginPath(); g.arc(hx,y-hh,s*.06,0,6.3); g.fill(); g.fillStyle=c; } } }
    for(let i=0;i<34;i++){ g.strokeStyle='rgba(230,255,255,.45)'; g.lineWidth=1; g.beginPath(); g.arc(R()*w,R()*h*.85,1+R()*u*.012,0,6.3); g.stroke(); } },
  guide(g,w,h){ const R=rnd(21), u=Math.min(w,h);
    g.fillStyle=vgrad(g,h,[[0,'#ffe9a0'],[.28,'#b9d96a'],[.62,'#3f8f4a'],[1,'#123f2a']]); g.fillRect(0,0,w,h);
    let q=g.createRadialGradient(w*.68,h*.1,0,w*.68,h*.1,u*.8); q.addColorStop(0,'rgba(255,250,210,.95)'); q.addColorStop(1,'rgba(255,240,170,0)'); g.fillStyle=q; g.fillRect(0,0,w,h);
    [['#8fc065',.42],['#5ea455',.54],['#3a8347',.66]].forEach(([c,y],k)=>{ g.fillStyle=c; for(let x=-u*.1;x<w+u*.2;x+=u*.13){ g.beginPath(); g.arc(x,h*y+(R()-.5)*u*.12,u*(.1+R()*.08),0,6.3); g.fill(); } g.fillRect(0,h*y,w,h); });
    const tn=Math.max(2,Math.round(w/u*2.4)); for(let i=0;i<tn;i++){ const x=(i+.5+(R()-.5)*.5)/tn*w, t=u*(.045+R()*.035); q=g.createLinearGradient(x-t,0,x+t,0); q.addColorStop(0,'#3b2416'); q.addColorStop(.5,'#7a4d2a'); q.addColorStop(1,'#2c1a10'); g.fillStyle=q; g.beginPath(); g.moveTo(x-t*.8,0); g.quadraticCurveTo(x-t*.6,h*.6,x-t*2,h); g.lineTo(x+t*2,h); g.quadraticCurveTo(x+t*.6,h*.6,x+t*.8,0); g.fill(); }
    g.lineCap='round'; for(let i=0;i<Math.round(w/u*7);i++){ const x=R()*w, l=h*(.2+R()*.4); g.strokeStyle=i%2?'#2c6e35':'#3f8a3c'; g.lineWidth=u*.008; g.beginPath(); g.moveTo(x,0); g.quadraticCurveTo(x+(R()-.5)*u*.2,l*.6,x+(R()-.5)*u*.12,l); g.stroke(); for(let k=1;k<5;k++) leaf(g,x,l*k/5,u*.035,k%2?.5:2.6,'#4fa648'); }
    const lc=['#1f6b38','#2b8242','#17552e','#3b9a47']; for(let i=0;i<Math.round(w/u*7);i++){ const x=R()*w; palm(g,x,h*(1.02),u*(.22+R()*.16),-1.57+(R()-.5)*1.7,lc[i%4]); }
    for(let i=0;i<Math.round(w/u*9);i++) leaf(g,R()*w,h*(1.03),u*(.14+R()*.12),-1.57+(R()-.5)*1.5,lc[(i+1)%4],.3);
    [[0,1],[w,-1]].forEach(([x,d])=>{ for(let i=0;i<4;i++) palm(g,x,-u*.03+i*u*.02,u*(.4-i*.05),d>0?.2+i*.32:3.0-i*.32,lc[i]); });
    const fc=['#ff4f7b','#ffcf3f','#ff7de0']; for(let i=0;i<Math.round(w/u*7);i++){ const x=R()*w,y=h*(.86+R()*.12),s=u*(.014+R()*.012); for(let k=0;k<5;k++){ g.fillStyle=fc[i%3]; g.beginPath(); g.arc(x+Math.cos(k*1.257)*s,y+Math.sin(k*1.257)*s,s*.75,0,6.3); g.fill(); } g.fillStyle='#fff3b0'; g.beginPath(); g.arc(x,y,s*.6,0,6.3); g.fill(); } },
  arsonist(g,w,h){ const R=rnd(33), u=Math.min(w,h);
    g.fillStyle=vgrad(g,h,[[0,'#14040f'],[.35,'#54100f'],[.7,'#d2440a'],[1,'#ffb52e']]); g.fillRect(0,0,w,h);
    for(let i=0;i<26;i++){ const x=R()*w,y=R()*h*.45,r=u*(.1+R()*.2), q=g.createRadialGradient(x,y,0,x,y,r); q.addColorStop(0,'rgba(20,6,10,.55)'); q.addColorStop(1,'rgba(20,6,10,0)'); g.fillStyle=q; g.fillRect(x-r,y-r,r*2,r*2); }
    [['#5b1608',.45,.26],['#2a0906',.6,.3]].forEach(([c,y,v],k)=>{ let x=-10; while(x<w+10){ const bw=u*(.08+R()*.09), top=h*(y-R()*v); if(R()<.55) flame(g,x+bw/2,top+3,bw*(.7+R()*.5),u*(.09+R()*.13),R);
        g.fillStyle=c; g.fillRect(x,top,bw,h-top); if(R()<.3) g.fillRect(x+bw*.45,top-u*.05,bw*.08,u*.05); for(let a=x+bw*.14;a<x+bw*.82;a+=bw*.2) for(let b=top+u*.03;b<h*.9;b+=u*.045) if(R()<.42){ g.fillStyle=R()<.6?'#ffcf4a':'#ff7a1a'; g.fillRect(a,b,bw*.1,u*.02); } x+=bw+(k?u*.01:0); } });
    for(let x=0;x<w+u*.1;x+=u*.08) flame(g,x+(R()-.5)*u*.05,h+4,u*(.12+R()*.08),u*(.12+R()*.17),R);
    for(let i=0;i<60;i++){ g.fillStyle=R()<.5?'#ffd75a':'#ff8a2a'; const s=1+R()*2; g.fillRect(R()*w,R()*h*.9,s,s); } },
  mechanic(g,w,h){ const R=rnd(5), u=Math.min(w,h);
    g.fillStyle=vgrad(g,h,[[0,'#4a3222'],[.6,'#2c1c14'],[1,'#150c09']]); g.fillRect(0,0,w,h);
    const bh=u*.055,bw=u*.13; for(let y=0,k=0;y<h*.86;y+=bh,k++) for(let x=-(k%2)*bw/2;x<w;x+=bw){ g.fillStyle='rgba('+(150+R()*50|0)+','+(80+R()*30|0)+',50,'+(.1+R()*.12)+')'; g.fillRect(x+1,y+1,bw-2,bh-2); }
    const wx=w*.5,wy=h*.3,wr=u*.2; let q=g.createRadialGradient(wx,wy,0,wx,wy,wr*3.2); q.addColorStop(0,'rgba(255,196,90,.55)'); q.addColorStop(1,'rgba(255,170,60,0)'); g.fillStyle=q; g.fillRect(0,0,w,h);
    g.fillStyle='#ffdf94'; g.beginPath(); g.arc(wx,wy,wr,0,6.3); g.fill(); g.strokeStyle='#3a2214'; g.lineWidth=u*.022; g.stroke(); for(let i=0;i<12;i++){ const a=i*Math.PI/6; g.lineWidth=u*(i%3?.008:.016); g.beginPath(); g.moveTo(wx+Math.cos(a)*wr*.78,wy+Math.sin(a)*wr*.78); g.lineTo(wx+Math.cos(a)*wr*.92,wy+Math.sin(a)*wr*.92); g.stroke(); } g.lineWidth=u*.014; g.beginPath(); g.moveTo(wx,wy-wr*.62); g.lineTo(wx,wy); g.lineTo(wx+wr*.4,wy+wr*.2); g.stroke();
    const col=['#b9823f','#8a5a2c','#d9a550','#6f7c86']; for(let i=0;i<Math.round(w/u*8);i++) gear(g,R()*w,h*(.12+R()*.66),u*(.05+R()*.1),10+(R()*6|0),col[i%4]);
    [.08,.2,.8,.93].forEach((x,i)=>{ const t=u*.035; q=g.createLinearGradient(w*x-t,0,w*x+t,0); q.addColorStop(0,'#5a3216'); q.addColorStop(.4,'#f0b569'); q.addColorStop(1,'#4a280f'); g.fillStyle=q; g.fillRect(w*x-t*.6,0,t*1.2,h*(i%2?.62:.86)); [.2,.5].forEach(y=>g.fillRect(w*x-t*.9,h*y,t*1.8,u*.03)); });
    g.fillStyle='#1b1412'; g.fillRect(0,h*.86,w,h*.14); g.fillStyle='#47403c'; g.fillRect(0,h*.86,w,u*.025); for(let x=0;x<w;x+=u*.09) gear(g,x+u*.045,h*.94,u*.032,8,'#8d8278','#2a2320'); }
};
// a frame is painted around the edge of a w by h box; t is how thick it is
const FRAMES={
  diver(g,w,h,t){ const R=rnd(11), cs=['#ff6f91','#ff9f45','#c77dff','#ffd34d','#ff8fd0','#45d9c0'];
    edge(w,h,t*.5,(x,y,a,i)=>{ const c=cs[i*7%6]; if(i%3===0) branch(g,x,y,t*.55,a+Math.PI*(R()<.5?0:1),t*.2,c,R,3); else for(let k=0;k<4;k++){ g.fillStyle=k?c:'#fff6'; g.globalAlpha=.92; g.beginPath(); g.arc(x+(R()-.5)*t,y+(R()-.5)*t*.9,t*(.16+R()*.2),0,6.3); g.fill(); g.globalAlpha=1; } },t*.75);
    corners(w,h,t,(x,y,sx,sy)=>{ g.fillStyle='#fff0d8'; g.strokeStyle='#d99a6a'; g.lineWidth=1.5; g.beginPath(); for(let i=0;i<=8;i++){ const a=-Math.PI+i*Math.PI/8; g.lineTo(x+Math.cos(a)*t*.95,y+t*.45+Math.sin(a)*t*1.1); } g.lineTo(x,y+t*.75); g.closePath(); g.fill(); g.stroke(); for(let i=1;i<8;i++){ const a=-Math.PI+i*Math.PI/8; g.beginPath(); g.moveTo(x,y+t*.7); g.lineTo(x+Math.cos(a)*t*.9,y+t*.45+Math.sin(a)*t); g.stroke(); } }); },
  guide(g,w,h,t){ const R=rnd(12); ['#5a3b20','#2f7a38','#4b9a3f'].forEach((c,k)=>{ g.strokeStyle=c; g.lineWidth=t*[.34,.22,.14][k]; g.lineCap='round'; g.beginPath(); let f=1; edge(w,h,t*.5,(x,y,a,i)=>{ const o=Math.sin(i*.9+k*2.1)*t*.26, px=x+Math.cos(a)*o, py=y+Math.sin(a)*o; f?g.moveTo(px,py):g.lineTo(px,py); f=0; },t*.45); g.stroke(); });
    const lc=['#3f9a45','#2d7a39','#63b84f','#1f6231']; edge(w,h,t*.5,(x,y,a,i)=>{ leaf(g,x,y,t*(.75+R()*.6),R()*6.28,lc[i%4],.32); if(i%6===2){ const s=t*.2, c=['#ff5a8a','#ffd24a','#ff8ae6'][i%3]; for(let k=0;k<5;k++){ g.fillStyle=c; g.beginPath(); g.arc(x+Math.cos(k*1.257)*s,y+Math.sin(k*1.257)*s,s*.8,0,6.3); g.fill(); } g.fillStyle='#fff6c0'; g.beginPath(); g.arc(x,y,s*.55,0,6.3); g.fill(); } },t*.7);
    corners(w,h,t,(x,y,sx,sy)=>{ const b=Math.atan2(-sy,-sx); [-.8,-.3,.3,.8].forEach((o,i)=>leaf(g,x,y,t*1.7,b+Math.PI+o,lc[i],.3)); }); },
  arsonist(g,w,h,t){ const R=rnd(13); g.strokeStyle='#1d1210'; g.lineWidth=t*.95; g.strokeRect(t*.5,t*.5,w-t,h-t);
    edge(w,h,t*.5,(x,y,a)=>{ g.fillStyle=['#2b1b18','#3a2420','#191010'][R()*3|0]; g.beginPath(); for(let k=0;k<6;k++) g.lineTo(x+Math.cos(k*1.05)*t*(.35+R()*.25),y+Math.sin(k*1.05)*t*(.35+R()*.25)); g.fill(); },t*.6);
    g.save(); g.shadowColor='#ff4a00'; g.shadowBlur=t*.6; [['#ff5a00',.17],['#ffd35a',.07]].forEach(([c,k])=>{ const Q=rnd(99); g.strokeStyle=c; g.lineWidth=t*k; g.lineJoin='round'; g.beginPath(); let f=1; edge(w,h,t*.5,(x,y,a)=>{ const o=(Q()-.5)*t*.62; f?g.moveTo(x+Math.cos(a)*o,y+Math.sin(a)*o):g.lineTo(x+Math.cos(a)*o,y+Math.sin(a)*o); f=0; },t*.5); g.stroke(); }); g.restore();
    corners(w,h,t,(x,y)=>flame(g,x,y+t*.7,t*1.3,t*1.9,R)); },
  mechanic(g,w,h,t){ let q=g.createLinearGradient(0,0,w,h); ['#8a5a22','#ffe0a0','#b07a35','#f7cf86','#7b4d1c'].forEach((c,i)=>q.addColorStop(i/4,c)); g.strokeStyle=q; g.lineWidth=t*.8; g.strokeRect(t*.5,t*.5,w-t,h-t); g.strokeStyle='rgba(50,25,5,.7)'; g.lineWidth=1.5; g.strokeRect(t*.14,t*.14,w-t*.28,h-t*.28); g.strokeRect(t*.88,t*.88,w-t*1.76,h-t*1.76);
    edge(w,h,t*.5,(x,y)=>{ g.fillStyle='#5b3812'; g.beginPath(); g.arc(x,y+1,t*.2,0,6.3); g.fill(); g.fillStyle='#ffe9b8'; g.beginPath(); g.arc(x-t*.04,y-t*.04,t*.13,0,6.3); g.fill(); },t*1.5);
    corners(w,h,t,(x,y)=>gear(g,x,y,t*1.05,10,'#c98f45','#fff0c8')); }
};
function edge(w,h,in_,fn,step){ const W=w-in_*2,H=h-in_*2, sides=[[in_,in_,1,0,W,1.57],[w-in_,in_,0,1,H,0],[w-in_,h-in_,-1,0,W,1.57],[in_,h-in_,0,-1,H,0]]; let i=0; sides.forEach(s=>{ const n=Math.max(2,Math.round(s[4]/step)); for(let k=0;k<n;k++) fn(s[0]+s[2]*s[4]*k/n,s[1]+s[3]*s[4]*k/n,s[5],i++); }); }
function corners(w,h,t,fn){ const a=t*.6; [[a,a,-1,-1],[w-a,a,1,-1],[w-a,h-a,1,1],[a,h-a,-1,1]].forEach(c=>fn(...c)); }
function canvasOf(w,h,dpr){ const c=document.createElement('canvas'); c.width=Math.round(w*dpr); c.height=Math.round(h*dpr); const g=c.getContext('2d'); g.scale(dpr,dpr); return [c,g]; }

// ---------- things that move ----------
function fishSvg(a,b,c,kind){ const body=kind===1?'M10 25 Q28 2 58 25 Q28 48 10 25Z':kind===2?'M8 25 Q34 8 62 25 Q34 42 8 25Z':'M14 25 Q30 -4 52 25 Q30 54 14 25Z';
  return '<svg viewBox="0 0 80 50"><path d="M54 25 L78 8 Q70 25 78 42Z" fill="'+b+'"/><path d="M26 10 Q38 -4 46 13Z" fill="'+b+'"/><path d="'+body+'" fill="'+a+'"/>'+(kind===2?'<path d="M12 24 Q36 16 60 25 Q36 30 12 24Z" fill="'+c+'"/>':'<path d="M30 '+(kind===1?11:7)+' Q36 25 30 '+(kind===1?39:43)+' L37 '+(kind===1?39:41)+' Q43 25 37 '+(kind===1?11:9)+'Z" fill="'+c+'"/><path d="M46 14 Q50 25 46 36 L50 33 Q53 25 50 17Z" fill="'+c+'"/>')+'<circle cx="20" cy="21" r="4.6" fill="#fff"/><circle cx="19" cy="21" r="2.5" fill="#111"/><path d="M33 27 Q42 24 40 33Z" fill="'+b+'"/></svg>'; }
const MONKEY='<svg viewBox="0 0 90 150"><path d="M45 0 Q58 26 46 46" stroke="#6b3f1e" stroke-width="7" fill="none" stroke-linecap="round"/></svg><b class="swing2"><svg viewBox="0 0 90 150"><path d="M30 84 Q8 104 18 128" stroke="#7b4a24" stroke-width="9" fill="none" stroke-linecap="round"/><path d="M60 84 Q84 98 78 122" stroke="#7b4a24" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="45" cy="68" rx="20" ry="25" fill="#8a5429"/><ellipse cx="45" cy="72" rx="12" ry="17" fill="#e8bd86"/><circle cx="22" cy="108" r="9" fill="#e8bd86"/><circle cx="68" cy="108" r="9" fill="#e8bd86"/><circle cx="45" cy="108" r="23" fill="#8a5429"/><path d="M30 112 Q29 97 45 101 Q61 97 60 112 Q58 128 45 128 Q32 128 30 112Z" fill="#f3cf9d"/><circle cx="38" cy="110" r="3.4" fill="#22130a"/><circle cx="52" cy="110" r="3.4" fill="#22130a"/><path d="M37 118 Q45 126 53 118" stroke="#7a3b1a" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M40 130 Q45 140 52 131" stroke="#8a5429" stroke-width="5" fill="none"/></svg></b>';
function gearSvg(c){ let d=''; for(let i=0;i<12;i++) d+='<rect x="44" y="0" width="12" height="18" rx="2" transform="rotate('+i*30+' 50 50)" fill="'+c+'"/>'; return '<svg viewBox="0 0 100 100">'+d+'<circle cx="50" cy="50" r="38" fill="'+c+'"/><circle cx="50" cy="50" r="25" fill="#1b100a"/><path d="M50 22V78M26 36L74 64M26 64L74 36" stroke="'+c+'" stroke-width="7"/><circle cx="50" cy="50" r="9" fill="#ffe7b5"/></svg>'; }
const LIFE={
  diver:()=>[['#ffd23f','#ff9a1f','#1b4fd6',1],['#ff6fa8','#c43fd0','#fff0f8',3],['#28e0d0','#0c8fd0','#fff36b',2],['#b98cff','#6d3fe0','#ffe066',3],['#ff8a5c','#ffd9a0','#4a1f7a',2]].map((f,i)=>'<i class="fish f'+i+'" style="top:'+[14,58,34,74,6][i]+'%;--d:'+[17,23,13,28,20][i]+'s;--w:'+[-4,-15,-7,-3,-12][i]+'s;--s:'+[44,36,30,52,34][i]+'px"><b class="wag">'+fishSvg(...f)+'</b></i>').join('')+[8,30,52,71,90].map((x,i)=>'<i class="bub" style="left:'+x+'%;--d:'+(5+i*1.3)+'s;--w:-'+i*2+'s"></i>').join(''),
  guide:()=>'<i class="monkey">'+MONKEY+'</i>'+[18,44,69,88].map((x,i)=>'<i class="fall" style="left:'+x+'%;--d:'+(9+i*2.3)+'s;--w:-'+i*3+'s;--c:'+['#7cc04f','#ffcf4a','#4f9e44','#ff8fb8'][i]+'"></i>').join(''),
  arsonist:()=>[6,17,29,41,54,66,78,91].map((x,i)=>'<i class="ember" style="left:'+x+'%;--d:'+(3+i%4*1.1)+'s;--w:-'+i*.9+'s"></i>').join('')+'<i class="glow"></i>',
  mechanic:()=>[['#c98f45',6,60,96,14],['#8c97a0',82,8,80,11],['#9a6530',70,66,64,9]].map(x=>'<i class="cog" style="left:'+x[1]+'%;top:'+x[2]+'%;--s:'+x[3]+'px;--d:'+x[4]+'s">'+gearSvg(x[0])+'</i>').join('')+[28,60].map((x,i)=>'<i class="steam" style="left:'+x+'%;--w:-'+i*2+'s"></i>').join('')
};

// ---------- putting it on the machine ----------
let painted='';
function syncParts(){ const w=document.querySelector('.wrap'), P=run.paint; SLOT_IDS.forEach(s=>{ if((w.dataset[s]||'')!==(P[s]||'')) w.dataset[s]=P[s]||''; }); }
function paintMachine(force){
  const m=$('machine'), P=run.paint, key=[P.scene,P.frame,m.clientWidth,m.clientHeight,innerWidth,innerHeight,run.zen?1:0].join();
  syncParts();
  if(key===painted && !force) return; painted=key; const dpr=Math.min(2,devicePixelRatio||1);
  const sc=$('scene'), room=$('room'), fr=$('mframe'); sc.innerHTML=''; room.innerHTML=''; fr.innerHTML=''; document.body.dataset.scene=P.scene||'';
  if(P.scene){ const W=m.clientWidth,H=m.clientHeight; let [c,g]=canvasOf(W,H,dpr); SCENES[P.scene](g,W,H); g.fillStyle='rgba(0,0,0,.2)'; g.fillRect(0,0,W,H); sc.appendChild(c); const l=document.createElement('div'); l.className='life'; l.innerHTML=LIFE[P.scene](); sc.appendChild(l);
    [c,g]=canvasOf(innerWidth,innerHeight,1); SCENES[P.scene](g,innerWidth,innerHeight); g.fillStyle='rgba(2,2,10,'+(run.zen?.1:.5)+')'; g.fillRect(0,0,innerWidth,innerHeight); room.appendChild(c); if(innerWidth>=1100||run.zen){ const q=l.cloneNode(true); room.appendChild(q); } }
  if(P.frame){ const t=innerWidth>=900?22:15, W=m.offsetWidth+t, H=m.offsetHeight+t, [c,g]=canvasOf(W,H,dpr); FRAMES[P.frame](g,W,H,t); c.style.cssText='width:'+W+'px;height:'+H+'px;left:'+(-t/2)+'px;top:'+(-t/2)+'px'; fr.appendChild(c); }
}
// what the paint is doing right now. While a pull plays out, the screen shows the state it was scored with.
let artView=null;
function snapArt(){ return {tide:run.tide,vines:run.vines.slice(),burning:run.burning.slice(),live:liveRow()}; }
function renderArt(){
  if(!run) return; const v=artView||snapArt(), R=run.rows,C=run.cols, S=run.paint;
  for(let c=0;c<C;c++) for(let r=0;r<R;r++){ const e=cellAt(c,r); if(!e) continue; const at=l=>l.some(x=>x[0]===c&&x[1]===r);
    e.classList.toggle('wet',S.scene==='diver'&&r>=R-v.tide); e.classList.toggle('grown',S.scene==='guide'&&at(v.vines)); e.classList.toggle('live',S.scene==='mechanic'&&r===v.live);
    e.classList.toggle('hot',S.reels==='arsonist'&&at(v.burning)); e.classList.toggle('corner',S.frame==='arsonist'&&(c===0||c===C-1)&&(r===0||r===R-1)); }
}
function renderMarquee(){
  const n=machineName(), J=run.jk; $('marquee').hidden=run.phase==='title';
  txt($('mname'),n||'PLAIN MACHINE'); $('mname').classList.toggle('plain',!n); $('mname').classList.toggle('long',!!n&&n.length>19);
  html($('lights'),ORDER.map(s=>'<i class="'+(run.lights[s]?'lit':'')+(J[s]||(s==='ATOM'&&J.NUKE)||(isShroomed(s)&&J.SHROOM)?' used':'')+'">'+SY[s].e+'</i>').join(''));
}
function artIcon(slot,who){ return {scene:{diver:'🐠',guide:'🌴',arsonist:'🌆',mechanic:'🏭'},frame:{diver:'🪸',guide:'🌿',arsonist:'🌋',mechanic:'🧲'},reels:{diver:'🫧',guide:'🧗',arsonist:'♨️',mechanic:'⚙️'},lever:{diver:'⚓',guide:'🪢',arsonist:'🧨',mechanic:'🔩'},sound:{diver:'🎶',guide:'🥁',arsonist:'🎺',mechanic:'🎼'}}[slot][who]; }
function thumb(slot,who){ const [c,g]=canvasOf(132,76,Math.min(2,devicePixelRatio||1)); c.className='thumb';
  if(slot==='scene') SCENES[who](g,132,76); else{ g.fillStyle='#160a26'; g.fillRect(0,0,132,76); if(slot==='frame') FRAMES[who](g,132,76,15); g.font='34px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#fff'; g.fillText(artIcon(slot,who),66,40); } return c; }

// the machine page: see your build, and swap any part you own between rounds
function openMachine(){ renderMachine(); openOnly('scrim-machine'); }
function closeMachine(){ if(run.phase==='shop') showShop(); else { closeAll(); refreshControls(); } }
function renderMachine(){
  const can=run.phase==='shop'||(!!run.zen&&!busy), mix=theMix(), box=$('machine-body'); $('machine-title').textContent=machineName()||'YOUR MACHINE';
  $('machine-lead').innerHTML=(mix?'<b>'+MIXES[mix].e+' '+MIXES[mix].name+':</b> '+MIXES[mix].desc:'Give two callers two parts each and they blend into a bonus.')+' '+(run.zen?'Tap any part to change the mood.':can?'Tap any part you own to swap it.':'You can swap parts when the round is over.');
  box.innerHTML='';
  SLOT_IDS.forEach(slot=>{ const own=ARTISTS.filter(a=>run.art[a]&&run.art[a][slot]), row=document.createElement('div'); row.className='slotrow'; row.innerHTML='<h4>'+SLOTS[slot].e+' '+SLOTS[slot].name+'</h4>'; const list=document.createElement('div'); list.className='parts'; row.appendChild(list);
    if(!own.length) list.innerHTML='<p class="noart">Plain. Side with '+ARTISTS.map(a=>CALLERS[a].e).join(' ')+' to redo it.</p>';
    else own.concat('').forEach(a=>{ const b=document.createElement('button'), sel=(run.paint[slot]||'')===a; b.className='partbtn'+(sel?' selected':''); b.disabled=!can&&!sel; b.setAttribute('aria-pressed',sel);
      if(a){ b.appendChild(thumb(slot,a)); const t=document.createElement('span'); t.innerHTML='<b>'+CALLERS[a].e+' '+WORK[slot][a][0]+'</b>'+WORK[slot][a][1]+'.'; b.appendChild(t); } else b.innerHTML='<span><b>Plain</b>No effect.</span>';
      b.onclick=()=>{ if(!can) return; if(a) run.paint[slot]=a; else delete run.paint[slot]; save(); sfx('tick'); refreshControls(); renderMachine(); if(slot==='scene'||slot==='sound') SND.preview(); }; list.appendChild(b); });
    box.appendChild(row); });
}
// choosing which part a caller gets to redo
function renderParts(){
  const s=run.shop, box=$('partbox'), el=$('parts-pick'); const o=s.call&&s.callSel!==null&&s.call[s.callSel], left=o&&o.c?artLeft(o.c):[]; box.hidden=!left.length; el.innerHTML=''; if(!left.length) return;
  $('h-part').textContent='🎨 '+CALLERS[o.c].name+' wants to redo part of your machine. Which one?';
  left.forEach(slot=>{ const b=document.createElement('button'), old=run.paint[slot]; const look=peeking('part',slot); b.className='partbtn'+(s.callSlot===slot&&!peek?' selected':'')+(look?' peek':''); b.setAttribute('aria-pressed',s.callSlot===slot); b.appendChild(thumb(slot,o.c));
    const t=document.createElement('span'); t.innerHTML='<em>'+SLOTS[slot].name.toUpperCase()+'</em><b>'+WORK[slot][o.c][0]+'</b>'+WORK[slot][o.c][1]+'.'+(old?'<i>Paints over '+WORK[slot][old][0]+'. You keep it to swap back.</i>':''); if(look) t.insertAdjacentHTML('beforeend',LOCKHINT); b.appendChild(t);
    b.onclick=()=>choose('part',slot,()=>{ s.callSlot=slot; }); el.appendChild(b); });
}
function needPart(){ const s=run.shop, o=s.call&&s.callSel!==null&&s.call[s.callSel]; return !!(o&&o.c&&artLeft(o.c).length&&artLeft(o.c).indexOf(s.callSlot)<0); }


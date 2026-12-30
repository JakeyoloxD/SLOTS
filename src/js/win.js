// ---------- the win: one nuke finishes the House. Two more upgrade the picture ----------
function wins(){ try{ return +localStorage.getItem('mrhouse_wins')||0; }catch(e){ return 0; } }
function showWin(){
  { const first=!run.winNo; if(first) run.winNo=wins()+1; run.winRound=run.round; run.winDate=new Date().toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}); run.winTotal=run.totalWon; run.winBest=run.bestWin; run.winBurns=run.burns; run.winSpins=run.spinNo; run.winName=machineName(); if(run.winBuild&&run.winBuild.paint){ const p=run.paint; run.paint=run.winBuild.paint; run.winName=machineName(); run.paint=p; } if(first) try{ localStorage.setItem('mrhouse_wins',run.winNo); }catch(e){} run.winFirst=first; }
  run.winStars=Math.min(NUKE_MAX,run.nukes); $('win-more').textContent=run.winStars<NUKE_MAX?'KEEP PLAYING FOR '+(run.winStars+1)+' ☣️':'KEEP PLAYING';
  refreshControls(); save(); saveBest(); const c=drawWin(); $('win-img').src=c.toDataURL('image/png');
  openOnly('scrim-win'); $('scrim-win').classList.add('fresh'); setTimeout(()=>$('scrim-win').classList.remove('fresh'),1200);      // mashing can't skip your own victory
  if(run.winNo===1&&run.winFirst) toast('🌙 Zen mode unlocked'); SND.jackpot(false); confetti(2); coinRain(1400,null); vib([80,60,80,60,80,60,400]); [500,1000,1500].forEach((t,i)=>setTimeout(()=>cannon(i%2?1:-1,45),t));
}
let winCanvas=null;
function drawWin(){
  const W=1080,H=1350,c=winCanvas=document.createElement('canvas'),g=c.getContext('2d'),B=run.winBuild||run; c.width=W; c.height=H;
  const text=(t,x,y,size,col,w)=>{ g.font='bold '+size+'px "Courier New",monospace'; while(w&&g.measureText(t).width>w&&size>14){ size-=2; g.font='bold '+size+'px "Courier New",monospace'; } g.fillStyle=col; g.fillText(t,x,y); };
  const P=B.paint||{};
  let q=g.createRadialGradient(W/2,430,40,W/2,430,1050); q.addColorStop(0,'#a8480a'); q.addColorStop(.35,'#4a1240'); q.addColorStop(1,'#0b0416'); g.fillStyle=q; g.fillRect(0,0,W,H);
  g.save(); g.translate(W/2,430); g.fillStyle='rgba(255,205,80,.10)'; for(let i=0;i<24;i++){ g.rotate(Math.PI/12); g.beginPath(); g.moveTo(0,0); g.lineTo(1400,-90); g.lineTo(1400,90); g.fill(); } g.restore();
  if(P.scene){ SCENES[P.scene](g,W,H); q=g.createLinearGradient(0,0,0,H); q.addColorStop(0,'rgba(4,2,14,.62)'); q.addColorStop(.42,'rgba(4,2,14,.42)'); q.addColorStop(1,'rgba(4,2,14,.7)'); g.fillStyle=q; g.fillRect(0,0,W,H); }      // the picture is painted in the machine you built
  if(P.frame) FRAMES[P.frame](g,W,H,44); else{ g.strokeStyle='#ffd700'; g.lineWidth=14; g.strokeRect(26,26,W-52,H-52); g.lineWidth=3; g.strokeRect(48,48,W-96,H-96); }
  g.textAlign='center'; g.textBaseline='middle'; text('MR. HOUSE  ·  LUCKY 38',W/2,116,34,'#ffb300');
  g.shadowColor='#ff7a00'; g.shadowBlur=46; text('I BROKE',W/2,196,112,'#fff3b0'); text('THE HOUSE',W/2,308,132,'#ffd700',W-150); g.shadowBlur=0;
  g.fillStyle='#fff'; g.font='150px sans-serif'; const N=run.winStars||1; [0,1,2].forEach(i=>{ g.save(); if(i>=N){ g.globalAlpha=.28; g.filter='grayscale(1)'; } g.fillText('☣️',W/2+(i-1)*215,462); g.restore(); }); text(run.winName?'WITH '+run.winName:['ONE NUKE','TWO NUKES','THREE NUKES'][N-1],W/2,578,46,'#c8ff5a',W-190);
  text(fmt(run.winTotal),W/2,682,118,'#ffffff',W-160); text('CAPS WON',W/2,758,34,'#ffb300');
  const cell=(x,y,a,b)=>{ g.fillStyle='rgba(0,0,0,.42)'; g.fillRect(x-150,y-58,300,116); text(a,x,y-14,50,'#fff',280); text(b,x,y+33,24,'#ffb300'); };
  [[run.winRound,'ROUND'],[fmt(run.winBest),'BIGGEST WIN'],[fmt(run.winSpins),'PULLS'],[Object.values(B.charms).reduce((a,b)=>a+b,0),'CHARMS'],[Object.keys(B.leg).length+'/'+Object.keys(LEGENDS).length,'LEGENDARIES'],[run.winBurns,'BURNS']].forEach((s,i)=>cell(W/2+(i%3-1)*312,858+(i/3|0)*136,String(s[0]),s[1]));
  const em=(list,y,size)=>{ g.fillStyle='#fff'; g.font=size+'px sans-serif'; const w=Math.min(size*1.32,(W-170)/list.length); list.forEach((e,i)=>g.fillText(e,W/2+(i-(list.length-1)/2)*w,y)); };
  em(SUPER_ORDER.filter(k=>B.sup[k]).map(k=>SUPER[k].e).concat(Object.keys(B.leg).map(k=>LEGENDS[k].e)).slice(0,14),1098,56);
  const ch=Object.keys(B.charms).sort((a,b)=>B.charms[b]-B.charms[a]).map(k=>CHARMS[k].e); if(ch.length) em(ch.slice(0,18),1174,50);
  text('WIN #'+run.winNo+'  ·  '+run.winDate,W/2,1244,32,'#ffd9a0'); return c;
}
function saveWin(){ savePic(winCanvas,'mr-house-win-'+run.winNo+'.png'); }
function savePic(canvas,name){
  canvas.toBlob(b=>{ let f=null; try{ f=new File([b],name,{type:'image/png'}); }catch(e){}
    if(f && matchMedia('(pointer:coarse)').matches && navigator.canShare && navigator.canShare({files:[f]})){ navigator.share({files:[f]}).catch(()=>{}); return; }
    const a=document.createElement('a'); a.href=URL.createObjectURL(b); a.download=name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(()=>URL.revokeObjectURL(a.href),4000); },'image/png');
}


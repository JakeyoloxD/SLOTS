// ---------- burn it down: the sacrifice ----------
// The shop button shows what your build is worth right now. The altar lists every bit of it, lets you save one charm and one caller, then burns the rest in front of you.
const FIRE_KEY='mrhouse_fire';
function bestFire(){ try{ return +localStorage.getItem(FIRE_KEY)||0; }catch(e){ return 0; } }
const infernoOf=P=>Math.max(1,run.inferno||1)+P.gain;
let altar={keep:null,relics:null};
function renderBurn(){
  const box=$('burnbox'), s=run.shop; box.innerHTML=''; if(s.starter || s.burned) return; const S=slotOn();
  if(S&&run.st>0){ const w=document.createElement('button'), M=run.modes.map(m=>MODES[m].e+' '+MODES[m].name).join(' + '); w.className='walkbtn'; w.id='walk-btn'; const say=()=>{ w.innerHTML='🚪 '+(walkArm?'TAP AGAIN TO LEAVE THIS BUILD BEHIND':'WALK AWAY')+'<small>Don\'t like '+M+'? Leave for a different machine. You lose this build'+(run.inferno>1?', keep your ×'+fmtX(run.inferno):'')+' and gain nothing. Finish this one later and it burns '+Math.round((SHY-1)*100)+'% hotter.</small>'; }; say(); w.onclick=()=>{ if(!walkArm){ walkArm=setTimeout(()=>{ walkArm=0; if(w.isConnected) say(); },4000); say(); return; } clearTimeout(walkArm); walkArm=0; walkAway(); }; box.appendChild(w); }
  if(!canBurn()){ if(run.er>=burnAt()-3) box.insertAdjacentHTML('afterbegin','<div class="burnhint">🔥 Burn It Down opens after round '+(run.round+burnAt()-run.er)+'. The bigger your build, the hotter it burns</div>'); return; }
  const P=pyre(topCaller()), x=infernoOf(P), b=document.createElement('button'); b.className='burnbtn';
  b.innerHTML='🔥 BURN IT DOWN'+fireSum(P,x)+'<small>'+(run.inferno>1?'This fire is added to the one you already have. ':'')+(S?'You start again on a plain slot that plays for '+fmtX(x)+' times the stakes: bets, prizes and debts.'+((run.shy||[]).some(m=>run.modes.includes(m))?' You walked away from one like this, so it burns 25% hotter.':''):'Every win after it is multiplied by '+fmtX(x)+'.')+' Hold on one more round and this fire is worth about +'+fmtX(pyre(topCaller(),null,1).gain)+' or more.</small>';
  b.onclick=()=>{ altar={keep:topCaller(),relics:null}; renderAltar(); openOnly('scrim-burn'); sfx('tick'); }; box.prepend(b);
}
// always the whole sum, so it can't look as if the new fire replaces the old one
function fireSum(P,x){ return '<strong>'+(run.inferno>1?'×'+fmtX(run.inferno)+' <i>+ '+fmtX(P.gain)+'</i> ':'')+'<span>'+(run.inferno>1?'= ':'')+'×'+fmtX(x)+'</span></strong>'; }
let burnArm=0, walkArm=0;
function walkAway(){ if(run.phase!=='shop'||!run.st) return; burnDown(null,[],true); openDraft(false,{}); run.shop.poison=null; run.shop.burned=true; run.shop.walked=true; save(); sfx('next'); toast('🚪 You sit down at a different machine. It looks normal'); showShop(); }
function renderAltar(){
  const own=CHARM_IDS.filter(id=>cnt(id)>0), P=pyre(altar.keep,altar.relics), x=infernoOf(P), had=run.inferno>1, up=FIRES.find(f=>f[0]>x), c=CALLERS[altar.keep], slots=Math.min(relicSlots(),own.length), took=altar.relics||[];
  $('altar-title').textContent='BURN IT DOWN'+(run.burns?' · #'+(run.burns+1):''); $('altar-save').textContent=slots>1?'Save up to '+slots+' charms. They come out of the fire Gold':'Save one charm. It comes out of the fire Gold'+(run.burns<3?'. From your 4th burn you can save two':'');
  $('altar-num').innerHTML='<b>'+fireName(x).toUpperCase()+'</b>'+fireSum(P,x)+'<small>'+(had?'What you had, plus this fire. ':'')+(slotOn()?'The stakes of your next machine':'On every win, for the rest of the run')+'</small>'+
    '<div class="pbar"><div style="width:'+(up?Math.min(100,x/up[0]*100):100)+'%;background:linear-gradient(90deg,#ff4a00,#ffd23f)"></div></div><small>'+(up?'Next rank: '+up[2]+' '+up[1]+' at ×'+fmt(up[0]):'It does not get hotter than this')+(bestFire()?' · Your hottest: ×'+fmtX(bestFire()):'')+'</small>';
  $('altar-hold').innerHTML=P.held?'⏳ You held on '+P.held+' round'+(P.held>1?'s':'')+' longer than you had to: <b>+'+Math.round((P.hold-1)*100)+'%</b>':'⏳ This is your first chance. Every round you hold on from here adds <b>+'+Math.round(HOLD*100)+'%</b> to the fire';
  $('altar-list').innerHTML=P.list.slice().sort((a,b)=>b.pts-a.pts).map(i=>'<div class="ash k-'+i.kind+'"><span>'+i.e+'</span><div>'+i.name+(i.n>1?' x'+i.n:'')+'<small>'+(i.kind==='caller'?i.n+' level'+(i.n>1?'s':''):i.kind)+'</small></div><b>+'+i.pts+'</b></div>').join('')||'<p class="infotext">Nothing to burn.</p>';
  const pick=(el,items,sel,set)=>{ el.innerHTML=''; items.forEach(i=>{ const b=document.createElement('button'); const on=sel(i.id); b.className='relic'+(on?' selected':''); b.setAttribute('aria-pressed',on); b.innerHTML='<span>'+i.e+'</span>'+i.t; b.onclick=()=>{ set(i.id); burnArm=0; sfx('tick'); renderAltar(); }; el.appendChild(b); }); };
  $('altar-relics').hidden=!own.length;
  pick($('altar-charms'),own.map(id=>({id,e:CHARMS[id].e,t:CHARMS[id].name})).concat({id:'',e:'🔥',t:'Save nothing'}),v=>v?took.indexOf(v)>=0:!!altar.relics&&!took.length,v=>{ altar.relics= !v?[] : took.indexOf(v)>=0?took.filter(x=>x!==v) : took.concat(v).slice(-slots); });
  pick($('altar-callers'),CALLER_IDS.filter(id=>run.callers[id]>0).map(id=>({id,e:CALLERS[id].e,t:CALLERS[id].name+' '+(run.perma[id]>=MAXL?'🔒 full':keepAt(id))})),v=>v===altar.keep,v=>{ altar.keep=v; });
  const need=own.length&&!altar.relics, hot=burnArm&&Date.now()-burnArm<4000, go=$('altar-go');
  go.classList.toggle('need',!!need); go.textContent=need?(slots>1?'SAVE SOME CHARMS ↕':'SAVE ONE CHARM ↕'):hot?'TAP AGAIN. NO GOING BACK':'🔥 LIGHT IT';
  $('altar-keep').textContent=(slotOn()?'The next machine is a plain slot again, and it comes apart sooner. You keep: ':'You also keep: the '+run.cols+'×'+run.rows+' machine, ')+(isArtist(altar.keep)?'everything '+c.name+' built, ':'')+'nukes, Overkill bonuses and lights. '+c.e+' '+c.name+' stays at level '+keepAt(altar.keep)+' for good (5 is the most). The debt starts again from '+fmt(burnedDebt())+'.';
}
const keepAt=id=>Math.max(run.perma[id]||0,Math.min(MAXL,lvl(id)));
function burnedDebt(){ const o=[run.burns,run.px,run.callers,run.perma], k=altar.keep; run.burns++; run.px=freshPx(); run.perma=Object.assign({},run.perma,{[k]:keepAt(k)}); run.callers={}; const was=run.inferno; if(slotOn()) run.inferno=infernoOf(pyre(k,altar.relics)); const d=quotaFor(1); run.inferno=was; [run.burns,run.px,run.callers,run.perma]=o; return d; }
function lightIt(){
  if(run.phase!=='shop'||!canBurn()) return;
  if($('altar-go').classList.contains('need')){ $('altar-relics').scrollIntoView({behavior:'smooth',block:'center'}); return; }
  if(!(burnArm&&Date.now()-burnArm<4000)){ burnArm=Date.now(); renderAltar(); setTimeout(()=>{ if(burnArm&&run.phase==='shop'&&$('scrim-burn').classList.contains('on')){ burnArm=0; renderAltar(); } },4100); return; }
  burnArm=0; const had=Math.max(1,run.inferno||1), relic=altar.relics||[], keep=altar.keep, P=burnDown(keep,relic), best=bestFire(), record=run.inferno>best;
  if(record) try{ localStorage.setItem(FIRE_KEY,run.inferno); }catch(e){}
  openDraft(false,{}); run.shop.poison=null; run.shop.burned=true; save();                     // it is done and saved before the show starts
  showPyre(P,had,{relic,keep,record:record&&best>0});
}
// ---------- the show ----------
let fire=null;
function showPyre(P,had,o){
  const bin=[]; P.list.forEach(i=>{ const k=Math.min(i.n,3); for(let j=0;j<k;j++) bin.push([i.e,i.pts/k]); }); const toss=shuffle(bin).sort((a,b)=>a[1]-b[1]).slice(-70), sum=toss.reduce((a,x)=>a+x[1],0)||1;
  const T=[], at=(ms,fn)=>T.push(setTimeout(fn,ms)), still=calm(), num=$('py-num'), tag=$('py-name'), sub=$('py-sub'), box=$('scrim-pyre'), flame=$('py-fire');
  const end=run.inferno, raw=P.gain/P.hold/(P.shy?SHY:1); let fed=0, done=false, doneAt=0, last='';
  const show=x=>{ num.textContent='×'+fmtX(x>=10?Math.round(x):Math.round(x*10)/10); const n=fireName(x); if(n!==last){ last=n; tag.textContent=n.toUpperCase(); replay(tag,'pop'); } flame.style.setProperty('--k',(.55+Math.min(1.25,Math.log10(Math.max(1,x))*.52)).toFixed(2)); };
  const centre=()=>{ const r=flame.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height*.62]; };
  $('py-toss').innerHTML=''; sub.textContent=had>1?'×'+fmtX(had)+' AND CLIMBING':'EVERYTHING BURNS'; box.classList.remove('lit'); show(had); openOnly('scrim-pyre'); shakeApp(); vib([60,40,120]);
  const finish=()=>{ if(done) return; done=true; doneAt=performance.now(); T.forEach(clearTimeout); $('py-toss').innerHTML=''; show(end); box.classList.add('lit');
    sub.textContent=(o.record?'YOUR HOTTEST FIRE EVER. ':'')+(had>1?'×'+fmtX(had)+' + '+fmtX(P.gain)+'. ':'')+(slotOn()?'YOU NOW PLAY FOR ×'+fmtX(end):'EVERY WIN PAYS ×'+fmtX(end)); $('py-kept').textContent=CALLERS[o.keep].e+' '+CALLERS[o.keep].name+' stays'+(o.relic.length?' · '+o.relic.map(k=>CHARMS[k].e+' '+CHARMS[k].name).join(', ')+(o.relic.length>1?' come':' comes')+' out Gold':'');
    const [x,y]=centre(); blast(x,y,Math.min(420,innerWidth*.6),40); embers(innerWidth/2,innerHeight,innerWidth,110); fxGo(); boomSfx(.5); SND.jackpot(false); coinRain(1500,['🔥','✨']); vib([200,80,300]); fire.t=setTimeout(close,3600); };
  const close=()=>{ if(!fire) return; clearTimeout(fire.t); T.forEach(clearTimeout); fire=null; coinsOff=true; parts=parts.filter(p=>!p.spr); if(fireRank(end)>fireRank(had)) showRank(true); else showShop(); toast('🔥 '+fireName(end)+(slotOn()?': bets, prizes and debts ×':': every win pays ×')+fmtX(end)); };
  fire={tap(){ if(!done) finish(); else if(performance.now()-doneAt>500) close(); }};
  let t=700; toss.forEach((x,i)=>{ at(t,()=>{
      const land=()=>{ if(done) return; fed+=x[1]; show(had+raw*fed/sum); const p=centre(); for(let k=0;k<5;k++) bit(p[0]+(Math.random()-.5)*50,p[1],(Math.random()-.5)*5,-3-Math.random()*5,-.02,hsl(10+Math.random()*38,60),7,34); fxGo(); SND.pops(2,Math.min(12,i/toss.length*12|0),2); };
      if(still){ land(); return; }
      const e=document.createElement('i'); e.textContent=x[0]; $('py-toss').appendChild(e); const p=centre(), a=Math.random()*6.28, R=Math.max(innerWidth,innerHeight)*.55, sx0=p[0]+Math.cos(a)*R, sy0=p[1]-Math.abs(Math.sin(a))*R*.9;
      const an=e.animate([{transform:'translate('+sx0+'px,'+sy0+'px) scale(1.5) rotate(0)',opacity:0},{opacity:1,offset:.2},{transform:'translate('+p[0]+'px,'+p[1]+'px) scale(.3) rotate('+(Math.random()*500-250)+'deg)',opacity:1}],{duration:430,easing:'cubic-bezier(.5,0,.9,.5)'}); an.onfinish=()=>{ e.remove(); land(); }; });
    t+=Math.max(38,190-i*9); });
  t+=650; if(P.held) { at(t,()=>{ sub.textContent='HELD ON '+P.held+' ROUND'+(P.held>1?'S':'')+': +'+Math.round((P.hold-1)*100)+'%'; const p=centre(); blast(p[0],p[1],160,14); fxGo(); shakeApp(); vib(80); boomSfx(.25); });
    for(let k=1;k<=12;k++) at(t+350+k*45,()=>show(had+raw+(P.gain-raw)*k/12)); t+=1250; }
  at(t,finish);
}

// ---------- ranks: a frame for the machine, and a picture to keep ----------
// One painter for both. w,h: outer size. t: thickness. Every rank adds something the last one did not have.
function paintRank(g,w,h,t,rank){
  const F=FIRES[rank-1]; if(!F) return; const [A,B,C]=F[3], big=rank>=6; let q;
  g.save(); g.lineJoin='round'; q=g.createLinearGradient(0,0,w,h);
  if(rank>=11) ['#ff4fd8','#ffd700','#7fffd4','#5a7bff','#ff4fd8'].forEach((c,i)=>q.addColorStop(i/4,c)); else [C,A,B,A,C].forEach((c,i)=>q.addColorStop(i/4,c));
  g.shadowColor=A; g.shadowBlur=t*(.3+rank*.05); g.strokeStyle=q; g.lineWidth=t*.62; g.strokeRect(t*.5,t*.5,w-t,h-t); g.shadowBlur=0;
  g.strokeStyle='rgba(0,0,0,.55)'; g.lineWidth=Math.max(1,t*.07); g.strokeRect(t*.2,t*.2,w-t*.4,h-t*.4); g.strokeRect(t*.8,t*.8,w-t*1.6,h-t*1.6);
  if(rank>=2) edge(w,h,t*.5,(x,y,a,i)=>{ g.fillStyle=i%2?B:C; g.beginPath(); g.arc(x,y,t*(i%2?.13:.09),0,6.3); g.fill(); },t*1.2);
  if(rank>=3&&rank<=7) edge(w,h,t*.5,(x,y,a,i)=>{ if(i%2) return; const L=t*(.55+(i*37%10)/16), dx=x<t?-1:x>w-t?1:0, dy=y<t?-1:y>h-t?1:0; g.fillStyle=i%4?A:B; g.beginPath(); const px=dy?1:0,py=dy?0:1; g.moveTo(x-px*t*.28,y-py*t*.28); g.quadraticCurveTo(x-dx*L*.7,y-dy*L*.7,x-dx*L,y-dy*L-(dy?0:t*.2)); g.quadraticCurveTo(x-dx*L*.4,y-dy*L*.4,x+px*t*.28,y+py*t*.28); g.fill(); },t*.8);
  if(rank>=5){ g.strokeStyle=B; g.lineWidth=Math.max(1,t*.08); g.strokeRect(t*1.12,t*1.12,w-t*2.24,h-t*2.24); }
  if(rank>=8) edge(w,h,t*.5,(x,y,a,i)=>{ const r=t*(i%3?.2:.42); g.fillStyle='#fff'; g.beginPath(); for(let k=0;k<8;k++){ const R=k%2?r*.28:r, z=k*Math.PI/4; g.lineTo(x+Math.cos(z)*R,y+Math.sin(z)*R); } g.fill(); },t*2.1);
  if(rank>=9){ g.setLineDash([t*.5,t*.35]); g.strokeStyle=A; g.lineWidth=Math.max(1,t*.09); g.strokeRect(t*1.34,t*1.34,w-t*2.68,h-t*2.68); g.setLineDash([]); }
  const cr=t*(big?.95:.72); corners(w,h,t,(x,y)=>{ const o=g.createRadialGradient(x,y,1,x,y,cr); o.addColorStop(0,'#fff'); o.addColorStop(.35,B); o.addColorStop(.75,A); o.addColorStop(1,C); g.fillStyle=o; g.beginPath(); g.arc(x,y,cr,0,6.3); g.fill();
    if(big){ g.strokeStyle=B; g.lineWidth=Math.max(1,t*.08); for(let k=0;k<12;k++){ const z=k*Math.PI/6; g.beginPath(); g.moveTo(x+Math.cos(z)*cr*1.05,y+Math.sin(z)*cr*1.05); g.lineTo(x+Math.cos(z)*cr*1.35,y+Math.sin(z)*cr*1.35); g.stroke(); } }
    g.font=cr*1.1+'px sans-serif'; g.textAlign='center'; g.textBaseline='middle'; g.fillStyle='#fff'; g.fillText(F[2],x,y+cr*.06); });
  g.restore();
}
let ranked='';
function frameCabinet(){                      // sits over the edge of the cabinet. Only redrawn when the rank or the size changes
  const r=run.zen?0:fireRank(run.inferno||1), box=$('rankframe'), cab=box.parentNode, w=cab.offsetWidth, h=cab.offsetHeight, key=[r,w,h].join(); if(key===ranked) return; ranked=key; box.innerHTML=''; if(!r) return;
  const t=innerWidth>=900?24:15, pad=Math.min(t*.6,Math.max(0,cab.getBoundingClientRect().left-1)), [c,g]=canvasOf(w+pad*2,h+pad*2,Math.min(2,devicePixelRatio||1)); paintRank(g,w+pad*2,h+pad*2,t,r); c.style.cssText='position:absolute;left:'+(-pad-cab.clientLeft)+'px;top:'+(-pad-cab.clientTop)+'px;width:'+(w+pad*2)+'px;height:'+(h+pad*2)+'px'; box.appendChild(c);
}
let rankCanvas=null;
function drawRank(){
  const W=1080,H=1350,c=rankCanvas=document.createElement('canvas'),g=c.getContext('2d'), x=run.inferno, r=Math.max(1,fireRank(x)), F=FIRES[r-1], [A,B,C]=F[3], L=run.lastBurn||{pile:[],gain:0,rounds:0}; c.width=W; c.height=H;
  const text=(t,x,y,size,col,w)=>{ g.font='bold '+size+'px "Courier New",monospace'; while(w&&g.measureText(t).width>w&&size>14){ size-=2; g.font='bold '+size+'px "Courier New",monospace'; } g.fillStyle=col; g.fillText(t,x,y); };
  let q=g.createRadialGradient(W/2,520,30,W/2,520,1000); q.addColorStop(0,A); q.addColorStop(.3,C); q.addColorStop(1,'#050008'); g.fillStyle=q; g.fillRect(0,0,W,H);
  const S=rnd(7+r); for(let i=0;i<40+r*22;i++){ g.globalAlpha=.25+S()*.7; g.fillStyle=i%3?'#fff':B; g.beginPath(); g.arc(S()*W,S()*H,.8+S()*(r>5?2.6:1.6),0,6.3); g.fill(); } g.globalAlpha=1;
  g.save(); g.translate(W/2,520); g.fillStyle=B; g.globalAlpha=.07; for(let i=0;i<24;i++){ g.rotate(Math.PI/12); g.beginPath(); g.moveTo(0,0); g.lineTo(1400,-80); g.lineTo(1400,80); g.fill(); } g.restore();
  g.fillStyle='rgba(4,0,10,.35)'; g.fillRect(0,0,W,H); paintRank(g,W,H,56,r);
  g.textAlign='center'; g.textBaseline='middle'; text('MR. HOUSE  ·  LUCKY 38',W/2,136,32,B); g.font='150px sans-serif'; g.fillStyle='#fff'; g.fillText(F[2],W/2,262);
  g.shadowColor=A; g.shadowBlur=40; text(F[1].toUpperCase(),W/2,404,104,'#fff',W-200); text('×'+fmtX(x),W/2,556,210,B,W-190); g.shadowBlur=0; text('ON EVERY WIN',W/2,674,36,'#fff');
  text('PRESTIGE '+run.burns+(machineName()?'  ·  '+machineName():''),W/2,740,40,B,W-200);
  const cell=(x,y,a,b)=>{ g.fillStyle='rgba(0,0,0,.5)'; g.fillRect(x-145,y-56,290,112); text(a,x,y-13,48,'#fff',270); text(b,x,y+33,22,B); };
  [[run.round,'ROUND'],['+'+fmtX(L.gain),'LAST FIRE'],[L.rounds,'ROUNDS CLIMBED'],[fmt(run.bestWin),'BIGGEST WIN'],[CALLER_IDS.filter(k=>run.perma[k]>=MAXL).length+'/'+CALLER_IDS.length,'CALLERS MAXED'],[run.nukes,'NUKES']].forEach((s,i)=>cell(W/2+(i%3-1)*304,838+(i/3|0)*130,String(s[0]),s[1]));
  if(L.pile.length){ text('INTO THE FIRE',W/2,1064,26,'#fff'); g.fillStyle='#fff'; const P=L.pile, w=Math.min(70,(W-230)/Math.min(9,P.length)); g.font='50px sans-serif'; P.forEach((e,i)=>{ const row=i/9|0, n=Math.min(9,P.length-row*9); g.fillText(e,W/2+(i%9-(n-1)/2)*w,1118+row*64); }); }
  text(new Date().toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}),W/2,1252,26,B); return c;
}
// a new rank shows the picture by itself. You can also open it from the progress page or when a run ends
let rankBack=null;
function showRank(fresh,back){
  rankBack=back||null; $('rank-img').src=drawRank().toDataURL('image/png'); $('rank-go').textContent=run.phase==='dead'||back?'BACK':'KEEP CLIMBING'; openOnly('scrim-rank');
  if(fresh){ $('scrim-rank').classList.add('fresh'); setTimeout(()=>$('scrim-rank').classList.remove('fresh'),900); confetti(1.6); vib([60,40,200]); }
}
function closeRank(){ if(rankBack) rankBack(); else if(run.phase==='dead') openOnly('scrim-dead'); else if(run.phase==='shop') showShop(); else { closeAll(); refreshControls(); } }

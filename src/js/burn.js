// ---------- burn it down: the sacrifice ----------
// The shop button shows what your build is worth right now. The altar lists every bit of it, lets you save one charm and one caller, then burns the rest in front of you.
const FIRE_KEY='mrhouse_fire';
function bestFire(){ try{ return +localStorage.getItem(FIRE_KEY)||0; }catch(e){ return 0; } }
const infernoOf=P=>Math.max(1,run.inferno||1)+P.gain;
let altar={keep:null,relic:null};
function renderBurn(){
  const box=$('burnbox'), s=run.shop; box.innerHTML=''; if(s.starter || s.burned) return;
  if(!canBurn()){ if(run.er>=burnAt()-3) box.innerHTML='<div class="burnhint">🔥 Burn It Down opens after round '+(run.round+burnAt()-run.er)+'. The bigger your build, the hotter it burns</div>'; return; }
  const P=pyre(topCaller()), x=infernoOf(P), b=document.createElement('button'); b.className='burnbtn';
  b.innerHTML='🔥 BURN IT DOWN<strong>'+fireName(x)+' ×'+fmtX(x)+'</strong><small>Sacrifice your build and every win after it is multiplied by '+fmtX(x)+'. Hold on one more round and it is worth about ×'+fmtX(infernoOf(pyre(topCaller(),null,1)))+' or more.</small>';
  b.onclick=()=>{ altar={keep:topCaller(),relic:null}; renderAltar(); openOnly('scrim-burn'); sfx('tick'); }; box.appendChild(b);
}
let burnArm=0;
function renderAltar(){
  const own=CHARM_IDS.filter(id=>cnt(id)>0), P=pyre(altar.keep,altar.relic), x=infernoOf(P), had=run.inferno>1, up=FIRES.find(f=>f[0]>x), c=CALLERS[altar.keep];
  $('altar-num').innerHTML='<b>'+fireName(x).toUpperCase()+'</b><strong>'+(had?'<s>×'+fmtX(run.inferno)+'</s> ':'')+'×'+fmtX(x)+'</strong><small>on every win, for the rest of the run</small>'+
    '<div class="pbar"><div style="width:'+(up?Math.min(100,x/up[0]*100):100)+'%;background:linear-gradient(90deg,#ff4a00,#ffd23f)"></div></div><small>'+(up?up[1]+' at ×'+up[0]:'It does not get hotter than this')+(bestFire()?' · Your hottest: ×'+fmtX(bestFire()):'')+'</small>';
  $('altar-hold').innerHTML=P.held?'⏳ You held on '+P.held+' round'+(P.held>1?'s':'')+' longer than you had to: <b>+'+Math.round((P.hold-1)*100)+'%</b>':'⏳ This is your first chance. Every round you hold on from here adds <b>+'+Math.round(HOLD*100)+'%</b> to the fire';
  $('altar-list').innerHTML=P.list.slice().sort((a,b)=>b.pts-a.pts).map(i=>'<div class="ash k-'+i.kind+'"><span>'+i.e+'</span><div>'+i.name+(i.n>1?' x'+i.n:'')+'<small>'+(i.kind==='caller'?i.n+' level'+(i.n>1?'s':''):i.kind)+'</small></div><b>+'+i.pts+'</b></div>').join('')||'<p class="infotext">Nothing to burn.</p>';
  const pick=(el,items,sel,set)=>{ el.innerHTML=''; items.forEach(i=>{ const b=document.createElement('button'); b.className='relic'+(sel===i.id?' selected':''); b.setAttribute('aria-pressed',sel===i.id); b.innerHTML='<span>'+i.e+'</span>'+i.t; b.onclick=()=>{ set(i.id); burnArm=0; sfx('tick'); renderAltar(); }; el.appendChild(b); }); };
  $('altar-relics').hidden=!own.length;
  pick($('altar-charms'),own.map(id=>({id,e:CHARMS[id].e,t:CHARMS[id].name})).concat({id:'',e:'🔥',t:'Save nothing'}),altar.relic,v=>{ altar.relic=v; });
  pick($('altar-callers'),CALLER_IDS.filter(id=>run.callers[id]>0).map(id=>({id,e:CALLERS[id].e,t:CALLERS[id].name+' '+lvl(id)})),altar.keep,v=>{ altar.keep=v; });
  const need=own.length&&altar.relic===null, hot=burnArm&&Date.now()-burnArm<4000, go=$('altar-go');
  go.classList.toggle('need',!!need); go.textContent=need?'SAVE ONE CHARM ↕':hot?'TAP AGAIN. NO GOING BACK':'🔥 LIGHT IT';
  $('altar-keep').textContent='You also keep: the '+run.cols+'×'+run.rows+' machine, '+(isArtist(altar.keep)?'everything '+c.name+' built, ':'')+'nukes, Overkill bonuses and lights. '+c.e+' '+c.name+' stays at level '+lvl(altar.keep)+' for good. The debt starts again from '+fmt(burnedDebt())+'.';
}
function burnedDebt(){ const o=[run.burns,run.px,run.callers,run.perma], k=altar.keep; run.burns++; run.px=freshPx(); run.perma=Object.assign({},run.perma,{[k]:lvl(k)}); run.callers={}; const d=quotaFor(1); [run.burns,run.px,run.callers,run.perma]=o; return d; }
function lightIt(){
  if(run.phase!=='shop'||!canBurn()) return;
  if($('altar-go').classList.contains('need')){ $('altar-relics').scrollIntoView({behavior:'smooth',block:'center'}); return; }
  if(!(burnArm&&Date.now()-burnArm<4000)){ burnArm=Date.now(); renderAltar(); setTimeout(()=>{ if(burnArm&&run.phase==='shop'&&$('scrim-burn').classList.contains('on')){ burnArm=0; renderAltar(); } },4100); return; }
  burnArm=0; const had=Math.max(1,run.inferno||1), relic=altar.relic||null, keep=altar.keep, P=burnDown(keep,relic), best=bestFire(), record=run.inferno>best;
  if(record) try{ localStorage.setItem(FIRE_KEY,run.inferno); }catch(e){}
  openDraft(false,{}); run.shop.poison=null; run.shop.burned=true; save();                     // it is done and saved before the show starts
  showPyre(P,had,{relic,keep,record:record&&best>0});
}
// ---------- the show ----------
let fire=null;
function showPyre(P,had,o){
  const bin=[]; P.list.forEach(i=>{ const k=Math.min(i.n,3); for(let j=0;j<k;j++) bin.push([i.e,i.pts/k]); }); const toss=shuffle(bin).sort((a,b)=>a[1]-b[1]).slice(-70), sum=toss.reduce((a,x)=>a+x[1],0)||1;
  const T=[], at=(ms,fn)=>T.push(setTimeout(fn,ms)), still=matchMedia('(prefers-reduced-motion:reduce)').matches, num=$('py-num'), tag=$('py-name'), sub=$('py-sub'), box=$('scrim-pyre'), flame=$('py-fire');
  const end=run.inferno, raw=P.gain/P.hold; let fed=0, done=false, doneAt=0, last='';
  const show=x=>{ num.textContent='×'+fmtX(x>=10?Math.round(x):Math.round(x*10)/10); const n=fireName(x); if(n!==last){ last=n; tag.textContent=n.toUpperCase(); tag.classList.remove('pop'); void tag.offsetWidth; tag.classList.add('pop'); } flame.style.setProperty('--k',(.55+Math.min(1.25,Math.log10(Math.max(1,x))*.52)).toFixed(2)); };
  const centre=()=>{ const r=flame.getBoundingClientRect(); return [r.left+r.width/2,r.top+r.height*.62]; };
  $('py-toss').innerHTML=''; sub.textContent='EVERYTHING BURNS'; box.classList.remove('lit'); show(had); openOnly('scrim-pyre'); shakeApp(); vib([60,40,120]);
  const finish=()=>{ if(done) return; done=true; doneAt=performance.now(); T.forEach(clearTimeout); $('py-toss').innerHTML=''; show(end); box.classList.add('lit');
    sub.textContent=(o.record?'YOUR HOTTEST FIRE EVER. ':'')+'EVERY WIN PAYS ×'+fmtX(end); $('py-kept').textContent=CALLERS[o.keep].e+' '+CALLERS[o.keep].name+' stays'+(o.relic?' · '+CHARMS[o.relic].e+' '+CHARMS[o.relic].name+' comes out Gold':'');
    const [x,y]=centre(); blast(x,y,Math.min(420,innerWidth*.6),40); embers(innerWidth/2,innerHeight,innerWidth,110); fxGo(); boomSfx(.5); SND.jackpot(false); coinRain(1500,['🔥','✨']); vib([200,80,300]); fire.t=setTimeout(close,3600); };
  const close=()=>{ if(!fire) return; clearTimeout(fire.t); T.forEach(clearTimeout); fire=null; coinsOff=true; parts=parts.filter(p=>!p.spr); showShop(); toast('🔥 '+fireName(end)+': every win pays ×'+fmtX(end)); };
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

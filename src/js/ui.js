
// ========================================================
//  UI
// ========================================================
const $ = id=>document.getElementById(id);
const UNITS=['K','M','B','T','Qa','Qi','Sx','Sp','Oc','No','Dc'];
const fmt = n=>{ n=Math.round(n); if(n<100000) return n.toLocaleString();
  let i=-1; if(n>=1e36){ const e=Math.floor(Math.log10(n)); return (n/Math.pow(10,e)).toFixed(2)+'e'+e; }
  while(n>=1000 && i<UNITS.length-1){ n/=1000; i++; }
  return (Math.floor(n*100)/100)+UNITS[i]; };
// ---------- cheap drawing ----------
// Restarting an animation used to force the whole page to be laid out again, hundreds of times a second while mashing.
// Now the class comes off, and goes back on two frames later, all of them together.
const replays=new Map(); let replayOn=false;
const TINY={zap:1,morph:1,rise:1,'app-shake':1};      // over in a blink: skipped once you are mashing at 8x or more
function replay(e,cls,still){ if(!e||(TINY[cls]&&speed()>=8)) return; const now=performance.now(), k=e._rp||(e._rp={}); if(now-(k[cls]||-1e9)<90 && e.classList.contains(cls)) return; k[cls]=now;
  e.classList.remove(cls); let m=replays.get(e); if(!m) replays.set(e,m={}); m[cls]=still||1; if(replayOn) return; replayOn=true;
  requestAnimationFrame(()=>requestAnimationFrame(()=>{ replayOn=false; const all=[...replays]; replays.clear(); all.forEach(([e,m])=>{ for(const c in m) if(m[c]===1||e.classList.contains(m[c])) e.classList.add(c); }); })); }
// anything that has to measure the page waits here and runs once, at the end of the frame
let fitDue=false, paintDue=false, frameRAF=0;
// Measuring forces the browser to lay the whole page out on the spot, so while you mash it only happens after something really changed size
let sized=true, frameKey='', geo=new Map();
const stale=()=>{ sized=true; geo.clear(); };
addEventListener('resize',stale); addEventListener('scroll',()=>geo.clear(),{passive:true,capture:true});
if(window.ResizeObserver){ const ro=new ResizeObserver(()=>{ stale(); if(run){ fitDue=paintDue=true; if(!frameRAF) frameRAF=requestAnimationFrame(()=>{ frameRAF=0; frameWork(); }); } }); ['.wrap','#machine','#charms','#multbar'].forEach(q=>ro.observe(document.querySelector(q))); }
function soon(){ if(!busy&&!mashing()){ frameWork(); return; } if(!frameRAF) frameRAF=requestAnimationFrame(()=>{ frameRAF=0; frameWork(); }); }
function frameWork(){ const k=[run.paint.scene,run.paint.frame,run.zen?1:0,run.rows,run.cols,run.inferno].join(); if(window.ResizeObserver&&!sized&&k===frameKey&&(busy||mashing())){ fitDue=paintDue=false; return; } sized=false; frameKey=k; if(fitDue){ fitDue=false; fit(); } if(paintDue){ paintDue=false; paintMachine(); frameCabinet(); measureAura(); paintAura(); } }
const same=(el,sig)=>{ if(el._sig===sig) return true; el._sig=sig; return false; };      // skip rebuilding a row that would come out identical
// change text or markup only when it is different, and keep the same text node so the browser has less to redo
function txt(e,t){ t=String(t); const n=e.firstChild; if(n&&n.nodeType===3&&!n.nextSibling){ if(n.data!==t) n.data=t; } else if(n||t) e.textContent=t; }
function html(e,h){ if(e._h===h) return; e._h=h; e.innerHTML=h; }
// a row of small buttons. When it holds the same things as before, only the words that changed are touched
function patchRow(el,items,make,patch){ const k=items.map(x=>x.key).join('|'), kids=el.children; if(el._k!==k||kids.length!==items.length){ el._k=k; el.innerHTML=''; items.forEach(x=>{ const e=make(x); e._v=JSON.stringify(x); el.appendChild(e); }); return true; }
  items.forEach((x,i)=>{ const v=JSON.stringify(x); if(kids[i]._v!==v){ kids[i]._v=v; patch(kids[i],x); } }); return false; }
const hsl=(h,l)=>'hsl('+h+',95%,'+(l||62)+'%)';

function renderHUD(){
  renderTrack();
  txt($('bank'),fmt(run.bank));
  txt($('quota'),fmt(run.quota));
  txt($('spins'),run.spinsLeft);
  txt($('betv'),fmt(run.bet));
  const met = run.bank >= run.quota;
  $('quota-stat').classList.toggle('met', met);
  $('spins-stat').classList.toggle('low', run.spinsLeft<=3 && !met);
  $('qfill').style.transform = 'scaleX('+(met ? Math.min(100,Math.max(0,Math.log10(Math.max(1,run.roundWon/run.quota))/3*100)) : Math.max(0,Math.min(100, run.bank/run.quota*100)))/100+')';
  $('qbar').classList.toggle('met', met);
  const x=run.roundWon/run.quota;
  txt($('qlabel'), !met ? fmt(run.bank)+' / '+fmt(run.quota)+' to clear'
    : x>=10 ? 'OVERKILL '+fmt(Math.floor(x))+'×' + (x<100?', next prize at 100×':x<1000?', next prize at 1000×':', all 3 prizes') : 'DEBT COVERED. Won '+(x<1?'under 1':Math.floor(x))+'× the debt, first prize at 10×');
  $('meltfill').style.transform='scaleX('+run.melt/100+')'; $('melt').classList.toggle('ready',meltReady());
  txt($('meltlabel'), meltReady() ? 'MELTDOWN READY' : 'MELTDOWN '+run.melt+'%');
  renderCharms(); renderMultbar(); renderBets(); applyTheme(); fitDue=true; soon();
}
function renderTrack(){
  const b=getBest(); html($('roundline'),'ROUND <b>'+run.round+'</b> &middot; <span title="Second chances">'+'❤️'.repeat(Math.max(0,run.lives||0))+'🖤'.repeat(Math.max(0,LIVES-(run.lives||0)))+'</span>'+(b>1?' &middot; BEST '+Math.max(b,run.round):''));
  html($('store-btn'),'🛒 STORE'+(growOpen()?' <small>'+nextGrow().name+' ready</small>':'')); $('store-btn').classList.toggle('glow',!!growOpen());
}
// ---------- the progress page ----------
function showTab(t){ $('tab-progress').hidden=t!=='progress'; $('tab-symbols').hidden=t!=='symbols';
  document.querySelectorAll('.tab').forEach(b=>b.classList.toggle('on',b.dataset.tab===t)); if(t==='progress') buildProgress(); else buildPaytable(); const p=document.querySelector('#scrim-pay .panel'); if(p) p.scrollTop=0; }
function miniGrid(c,r){ let g=''; for(let i=0;i<c*r;i++) g+='<i></i>'; return '<span class="mg" style="grid-template-columns:repeat('+c+',7px)">'+g+'</span>'; }
function buildProgress(){
  const R=run.round, tier=cabTier(R), b=Math.max(getBest(),R), sec=(t,x)=>'<div class="psec"><h3>'+t+'</h3>'+x+'</div>', bar=(v,h)=>'<div class="pbar"><div style="width:'+Math.max(0,Math.min(100,v*100))+'%'+(h!=null?';background:'+hsl(h,55):'')+'"></div></div>';
  // the road: every unlock in the game, in order
  const road=[]; CABS.forEach((c,i)=>{ if(i) road.push({at:c.at,e:'✨',t:c.name+' cabinet',ok:R>=c.at}); });
  [[3,8,4],[6,10,5],[9,12,5]].forEach(x=>road.push({at:x[0],e:'🃏',t:x[1]+' charms, '+x[2]+' callers',ok:R>=x[0]}));
  road.push({at:SUPER_FROM,e:'🌶️',t:'Super symbols',ok:R>=SUPER_FROM});
  GROW.forEach((g,i)=>road.push({at:g.at,e:'🎰',t:g.name,ok:run.grown>i,ready:run.grown===i&&R>=g.at,wait:run.grown<i&&R>=g.at}));
  const burnR=R+burnAt()-run.er; road.push({at:Math.max(burnR,1),e:'🔥',t:'Burn It Down'+(run.burns?' #'+(run.burns+1):''),ready:burnR<=R}); road.push({at:POISON_FROM,e:'🐍',t:'Poisons',ok:R>=POISON_FROM});
  road.sort((x,y)=>x.at-y.at); const stops={}; road.forEach(x=>{ (stops[x.at]=stops[x.at]||[]).push(x); }); if(!stops[R]) stops[R]=[];
  const line=Object.keys(stops).map(Number).sort((x,y)=>x-y).map(r=>'<div class="stop'+(r<R?' past':r===R?' here':'')+'"><span class="sn">'+r+'</span><div>'+(r===R?'<em>YOU ARE HERE</em>':r>R?'<em>in '+(r-R)+' round'+(r-R>1?'s':'')+'</em>':'')+
    stops[r].map(x=>'<span class="un'+(x.ready?' ready':x.ok?' ok':'')+'">'+x.e+' '+x.t+(x.ready?(x.e==='🎰'?': buy it in the store':': ready when you clear a round'):x.wait?': buy the one before it first':x.ok?' ✓':'')+'</span>').join('')+'</div></div>').join('');
  const won=run.roundWon/run.quota, ov=[10,100,1000].map((k,i)=>'<div class="ovr'+(won>=k?' ok':'')+'"><b>'+k+'×</b>'+['Upgrade a charm to Gold or Ghost','Everything pays +25% forever','A free legendary'][i]+bar(Math.log10(Math.max(1,won))/Math.log10(k),28)+'</div>').join('');
  $('tab-progress').innerHTML =
    '<div class="pstats"><div><b>'+R+'</b>ROUND</div><div><b>'+b+'</b>BEST</div><div><b>'+run.burns+'</b>BURNS</div><div><b>'+run.nukes+'/'+NUKE_MAX+'</b>NUKES</div><div><b>'+Object.keys(run.leg).length+'/'+Object.keys(LEGENDS).length+'</b>LEGENDARIES</div></div>'+
    sec(run.won?'You beat the House':'How to win: land one nuke','<div class="nukes3">'+[1,2,3].map(i=>'<span class="'+(run.nukes>=i?'ok':'')+'">☣️</span>').join('')+'</div><p class="infotext" style="text-align:center">'+(run.won?(run.nukes<NUKE_MAX?'Land '+(NUKE_MAX-run.nukes)+' more to upgrade your win picture.':'All three. Now see how far you can go.'):'Buy any '+NUKE_NEEDS+' super symbols, then ☣️, then fill the grid with it. Two more nukes upgrade your win.')+(wins()?' Total wins: <b>'+wins()+'</b>':'')+'</p>')+
    sec('Cabinet','<div class="cabs">'+CABS.map((c,i)=>'<div class="cb'+(i===tier?' here':i<tier?' ok':'')+'"><span class="sw" data-sw="'+i+'"></span>'+c.name+'<small>'+(i<tier?'✓':i===tier?'NOW':'Round '+c.at)+'</small></div>').join('')+'</div>')+
    sec('Machine size','<div class="cabs sizes">'+[[5,3,1]].concat(GROW.map(g=>[g.c,g.r,g.at])).map((g,i)=>'<div class="cb'+(i===run.grown?' here':i<run.grown?' ok':'')+'">'+miniGrid(g[0],g[1])+g[0]+'×'+g[1]+'<small>'+(i<run.grown?'✓':i===run.grown?'NOW':i===run.grown+1&&R>=g[2]?'IN STORE':'Round '+g[2])+'</small></div>').join('')+'</div>')+
    sec('Road ahead','<div class="road">'+line+'</div>')+
    sec('Super symbols: '+Object.keys(run.sup).length+' of 7. Any '+NUKE_NEEDS+' unlock ☣️','<div class="cabs sups">'+SUPER_ORDER.map(k=>'<div class="cb'+(sup(k)?' ok':'')+'"><span class="sup2">'+SUPER[k].e+'</span>'+SUPER[k].name+'<small>'+(sup(k)?'✓':'from '+SY[k].base)+'</small></div>').join('')+'</div>')+
    sec('Your machine: '+(machineName()||'still plain'),'<div class="chips">'+SLOT_IDS.map(k=>{ const a=run.paint[k]; return '<div class="pch'+(a?' ok':'')+'"><b>'+(a?artIcon(k,a)+' '+WORK[k][a][0]:SLOTS[k].e+' Plain '+SLOTS[k].name.toLowerCase())+'</b>'+(a?WORK[k][a][1]+'.':'Side with '+ARTISTS.map(x=>CALLERS[x].e).join(' ')+' to redo it')+'</div>'; }).join('')+'</div>')+
    sec('Blends: two callers with two parts each','<div class="chips">'+Object.keys(MIXES).map(k=>{ const x=k.split('+'), M=MIXES[k], is=theMix()===k; return '<div class="pch'+(is?' ok':'')+'"><b>'+CALLERS[x[0]].e+CALLERS[x[1]].e+' '+M.name+(is?' ✓':'')+'</b>'+M.desc+'</div>'; }).join('')+'</div>')+
    sec('Jackpot lights: '+Object.keys(run.lights).length+' of 7','<div class="cabs sups">'+ORDER.map(k=>'<div class="cb'+(run.lights[k]?' ok':'')+'"><span class="sup2">'+SY[k].e+'</span><small>'+(run.lights[k]?'✓':'not yet')+'</small></div>').join('')+'</div><p class="infotext">Each symbol can jackpot once a round, and every extra one in the same round pays more. Lights stay lit all run. All seven pay 10× the debt and make everything pay +50% forever, then start again.</p>')+
    sec('Callers',CALLER_IDS.map(id=>{ const c=CALLERS[id], L=lvl(id); return '<div class="prow" style="--h:'+c.hue+'"><span class="pe">'+c.e+'</span><div><b>'+c.name+'</b> <em>LV '+L+(run.perma[id]?' 🔒':'')+'</em>'+bar(L/5,c.hue)+'<small>'+(L>=5?c.ult:L>=3?'Level 5: '+c.ult:'Level 3 opens pair bonuses. Level 5: '+c.ult.split(':')[0])+'</small></div></div>'; }).join(''))+
    sec('Burn It Down'+(run.inferno>1?': ×'+fmtX(run.inferno)+' on every win':''),'<p class="infotext">'+(topCaller()?'Your build would add <b>+'+fmtX(pyre(topCaller()).gain)+'</b> to your multiplier today. ':'')+(run.er>=burnAt()?'You can burn it when you clear this round. ':'It opens when you clear round '+(R+burnAt()-run.er)+'. ')+'Rarer things burn hotter, every round you hold on after that adds 15%, and each burn stokes the next. Every rank has its own frame.'+(bestFire()?' Your hottest fire: <b>×'+fmtX(bestFire())+'</b>, '+fireName(bestFire())+'.':'')+'</p><div class="cabs sups">'+FIRES.map((f,i)=>'<div class="cb'+(fireRank(run.inferno)===i+1?' here':fireRank(run.inferno)>i?' ok':'')+'"><span class="sup2">'+f[2]+'</span>'+f[1]+'<small>×'+fmt(f[0])+'</small></div>').join('')+'</div>'+(run.inferno>1?'<button class="shopbtn" id="rank-open" style="width:100%;margin-top:8px">'+FIRES[fireRank(run.inferno)-1][2]+' SEE YOUR PRESTIGE PICTURE</button>':'')+'<p class="infotext" style="text-align:center">Burned '+run.burns+' time'+(run.burns===1?'':'s')+' · Callers locked at level 5: '+CALLER_IDS.filter(k=>run.perma[k]>=MAXL).length+' of '+CALLER_IDS.length+' · You can save '+relicSlots()+' charm'+(relicSlots()>1?'s':'')+' next time</p>')+
    sec('Pair bonuses: both callers at level 3','<div class="chips">'+Object.keys(PAIRS).map(k=>{ const x=k.split('+'), p=PAIRS[k], on=pair(x[0],x[1]); return '<div class="pch'+(on?' ok':'')+'"><b>'+CALLERS[x[0]].e+CALLERS[x[1]].e+' '+p.name+(on?' ✓':'')+'</b>'+p.desc+'</div>'; }).join('')+'</div>')+
    sec('Fusions: own the charms, keep the charms',Object.keys(LEGENDS).map(k=>{ const l=LEGENDS[k], ids=Object.keys(l.need), have=ids.reduce((a,x)=>a+Math.min(cnt(x),l.need[x]),0), tot=ids.reduce((a,x)=>a+l.need[x],0), on=run.leg[k];
      return '<div class="prow'+(on?' ok':'')+'"><span class="pe">'+l.e+'</span><div><b>'+l.name+(on?' ✓':'')+'</b> <em>'+ids.map(x=>CHARMS[x].e+' '+CHARMS[x].name+' '+Math.min(cnt(x),l.need[x])+'/'+l.need[x]).join(', ')+'</em>'+bar(on?1:have/tot,300)+'<small>'+l.desc+'</small></div></div>'; }).join(''))+
    sec('Overkill this round: won '+(won<10?won.toFixed(1):fmt(won))+'× the debt',ov)+
    sec('How stacking works','<p class="infotext">Copies add up, and every card shows what you have now and what one more makes it. A <b>Ghost</b> copy counts as 2 and a <b>Glass</b> copy as 3, for every charm. Fusions count real copies only.</p>');
  const ro=$('rank-open'); if(ro) ro.onclick=()=>showRank(false,()=>openOnly('scrim-pay'));
}
let fitSig='';
// Shrink the cabinet just enough that everything stays on screen, whatever the window height
function fit(){
  const w=document.querySelector('.wrap'), sig=()=>w.getBoundingClientRect().height.toFixed(1)+'|'+innerHeight+'|'+innerWidth+'|'+w.style.zoom; if(sig()===fitSig) return;      // nothing changed size
  let z=1; w.style.zoom=1;
  for(let i=0;i<3;i++){ const h=w.getBoundingClientRect().height; if(h<=innerHeight) break;
    z=Math.max(0.6, z*innerHeight/h*0.998); w.style.zoom=z; }
  fitSig=sig();
}
addEventListener('resize',()=>{ if(run) fit(); });

// ---------- the look: whoever owns most of the machine sets its colours ----------
function lead(){ const own=ARTISTS.filter(partCount).sort((a,b)=>partCount(b)-partCount(a)||(on('scene',b)?1:0)-(on('scene',a)?1:0)); if(own.length) return own[0]; let b=null; CALLER_IDS.forEach(id=>{ if(lvl(id)>0 && (!b||lvl(id)>lvl(b))) b=id; }); return b; }
function applyTheme(){
  const id=lead(), w=document.querySelector('.wrap'), L=id?Math.max(lvl(id),partCount(id)):0, cab=document.querySelector('.cabinet');
  const tier=cabTier(run.round); if(same(w,[id,L,tier,run.inferno,Object.keys(run.perma)].join('|'))) return;      // recolouring touches the whole page, so only when the colours change
  w.dataset.tier=tier; document.body.dataset.room=tier; $('plate').textContent=CABS[tier].name.toUpperCase()+' CABINET';
  w.dataset.theme=id||''; w.dataset.inferno=run.inferno>=50?'max':run.inferno>=10?'mid':run.inferno>1?'low':''; w.dataset.heat = L>=5?'max':L>=3?'mid':L?'low':'';
  if(id){ const h=CALLERS[id].hue; w.style.setProperty('--edge',hsl(h,58)); w.style.setProperty('--th',h);
    if(L>=3){ w.style.setProperty('--gold','hsl('+h+',82%,70%)'); w.style.setProperty('--gold2','hsl('+h+',52%,52%)'); } else { w.style.removeProperty('--gold'); w.style.removeProperty('--gold2'); } }
  else ['--edge','--th','--gold','--gold2'].forEach(k=>w.style.removeProperty(k));
  // one ring for every caller you have burned into the machine
  const rings=Object.keys(run.perma).map((k,i)=>'inset 0 0 0 '+(i+1)*4+'px '+hsl(CALLERS[k].hue,50));
  const glow = rings.length ? rings.join(',')+', 0 0 50px '+hsl(CALLERS[id||Object.keys(run.perma)[0]].hue,40) : id ? '0 0 '+(20+L*8)+'px '+hsl(CALLERS[id].hue,45) : ''; if(glow) cab.style.setProperty('--rings',glow); else cab.style.removeProperty('--rings');
}
function renderMultbar(){
  const el=$('multbar'), pills=[], add=(t,cls,id,tip)=>pills.push({t,cls,id,tip});
  if(run.inferno>1) add('🔥 INFERNO ×'+fmtX(run.inferno),'inferno','inferno','What you burned: every win is multiplied by '+fmtX(run.inferno)+' at the very end. High Stakes has its own odds');
  CALLER_IDS.forEach(id=>{ const L=lvl(id); if(!L) return; const c=CALLERS[id];
    add(c.e+' '+L+(run.perma[id]?'🔒':''),'caller','@'+id, c.name+' level '+L+'. '+c.gain(L)+' Price: '+c.price+(L>=5?' '+c.ult:'')); });
  activePairs().forEach(k=>add(PAIRS[k].e+' '+PAIRS[k].name,'pair','',PAIRS[k].name+': '+PAIRS[k].desc));
  if(run.heat) add('🔥 HEAT '+run.heat,'hot','','Your next win pays +'+Math.round(100*heatPay())+'%');
  add('MULT ×'+fmtX(multG()),'sym','','Every flat +Mult you have, added up');
  if(rollerPay()>1) add('🎩 +'+Math.round(100*(rollerPay()-1))+'%','');
  if(luckLevel()>0) add('🍀 '+Math.min(luckLevel(),luckCap())+(luckLevel()>=luckCap()?' MAX':''),'luck','','Luck '+luckLevel()+'. The most it can force right now is '+luckCap()+' symbols.');
  if(run.pearls) add('🦪 '+run.pearls,'','',run.pearls+' pearls: everything pays +'+2*lvl('diver')*run.pearls+'%');
  if(lvl('guide')) add('🐒 '+Object.keys(run.seen).length+' kinds','','','Different symbols won with this round: '+(Object.keys(run.seen).map(s=>SY[s].e).join(' ')||'none yet'));
  const mx=theMix(); if(mx) add(MIXES[mx].e+' '+MIXES[mx].name,'pair','part-mix',MIXES[mx].name+': '+MIXES[mx].desc);
  if(run.fed) add('🤖 fed '+run.fed,'','','Every 🤖 is worth +'+Math.round(100*(fedMult()-1))+'%');
  if(run._shrooms) add('🍄 +'+100*run._shrooms+'%','');
  const all=foreverMult()-1; if(all>0) add('BONUS +'+Math.round(all*100)+'%','all','','Always on: poisons, Overkill, nukes, lights and legendaries, added up');
  if(run.px.list&&run.px.list.length) add('🐍 '+run.px.list.length,'curse','','Curses: '+Object.entries(run.px.list.reduce((a,k)=>(a[k]=(a[k]||0)+1,a),{})).map(x=>POISONS[x[0]].e+' '+POISONS[x[0]].bad+(x[1]>1?' (x'+x[1]+')':'')).join('; '));
  patchRow(el,pills.map(p=>Object.assign(p,{key:p.cls+','+p.id+','+!!p.tip})),p=>{ const s=document.createElement(p.tip?'button':'span'); s.className='mpill '+(p.cls||''); s.textContent=p.t; if(p.id) s.dataset.id=p.id;
    if(p.id&&p.id[0]==='@'){ const h=CALLERS[p.id.slice(1)].hue; s.style.borderColor=s.style.color=hsl(h,68); }
    if(p.tip){ s.title=p.tip; s.onclick=()=>toast(s.title); } return s; },(s,p)=>{ txt(s,p.t); if(p.tip) s.title=p.tip; });
}
function renderCharms(){
  const el=$('charms'), ids=Object.keys(run.charms).filter(has), legs=Object.keys(run.leg); if(same(el,JSON.stringify([run.charms,run.fin,run.leg,run.spinNo%7,run.spinNo%3,run.mulls,run.freeUsed,run.insUsed]))) return; el.classList.toggle('many', ids.length+legs.length>8);
  if(!ids.length && !legs.length){ el._k=''; el.innerHTML='<span class="charm-empty">no charms yet</span>'; return; }
  const list=[], chip=(e,cls,id,tip,n)=>list.push({e,cls,id,tip,n:n===undefined?'':String(n),key:id+','+cls+','+(n||n===0&&n!==''?1:0)}), make=x=>{ const {e,cls,id,tip,n}=x, d=document.createElement('button'); d.className='charm-chip '+cls; d.setAttribute('aria-label',tip); d.textContent=e; d.dataset.id=id; d.title=tip; d.onclick=()=>toast(d.title);
    if(n){ const s=document.createElement('span'); s.className='stk'; s.textContent=n; d.appendChild(s); } return d; };
  legs.forEach(id=>{ const l=LEGENDS[id]; chip(l.e,'legend','!'+id,l.e+' '+l.name+': '+l.desc); });
  ids.forEach(id=>{ const c=CHARMS[id], f=['glass','ghost','gold'].filter(x=>finN(id,x)>0);
    let badge=cnt(id)>1?'x'+cnt(id):''; if(id==='lucky_seven') badge=(7-run.spinNo%7)+''; if(id==='power_surge') badge=(3-run.spinNo%3)+'';
    if(id==='mulligan') badge=''+(stk(id)-run.mulls); if(id==='comp') badge=Math.max(0,stk(id)-run.freeUsed); if(id==='insurance') badge=Math.max(0,insuranceLeft());
    chip(c.e,(c.rar==='rare'?'rare ':'')+(f[0]?'f-'+f[0]:''),id,c.e+' '+c.name+(cnt(id)>1?' x'+cnt(id):'')+': '+c.desc+' Right now: '+stackNow(id)+'.'+(f.length?' '+f.map(x=>finN(id,x)+' '+FINISH[x].name).join(', ')+'.':''),badge); });
  patchRow(el,list,make,(d,x)=>{ if(d.title!==x.tip){ d.title=x.tip; d.setAttribute('aria-label',x.tip); } const s=d.querySelector('.stk'); if(s) txt(s,x.n); });
}
function renderBets(){
  const row=$('betrow'), opts=allBets(), off=(busy&&!rushing())||run.phase!=='play';
  if(opts.indexOf(run.bet)<0) run.bet=opts[0];
  if(same(row,[opts,off,run.bet,armed,run.bank<2,run.spinsLeft<1,meltReady()].join())) return;
  const hsOff=off||run.bank<2||run.spinsLeft<1||meltReady(), old=[...row.querySelectorAll('.betbtn')];
  if(row._o===opts.join()&&old.length===opts.length+2){ old.forEach((b,i)=>{ const h=i-opts.length; b.classList.toggle('sel',h<0?opts[i]===run.bet:armed===['half','all'][h]); b.disabled=h<0?off:hsOff; }); return; }
  row._o=opts.join(); row.classList.toggle('many',opts.length>4);
  row.innerHTML='<span class="lab">BET</span>';
  opts.forEach(v=>{
    const b=document.createElement('button'); b.className='betbtn'+(v===run.bet?' sel':''); b.disabled=off; b.textContent=fmt(v);
    b.onclick=()=>inTurn(()=>{ if(allBets().indexOf(v)<0) return; run.bet=v; armed=null; refreshControls(); sfx('tick'); }); row.appendChild(b); });
  const box=document.createElement('div'); box.className='hsrow'; row.appendChild(box);
  const lab=document.createElement('span'); lab.className='lab'; lab.textContent='HIGH STAKES'; box.appendChild(lab);
  [['half','🔥 HALF'],['all','💀 ALL IN']].forEach(k=>{
    const b=document.createElement('button'); b.className='betbtn hs'+(armed===k[0]?' sel':'');
    b.textContent=k[1]; b.disabled=off || run.bank<2 || run.spinsLeft<1 || meltReady();
    b.onclick=()=>inTurn(()=>{ if(run.bank<2||run.spinsLeft<1||meltReady()) return; armed = armed===k[0] ? null : k[0]; refreshControls(); sfx('tick');
      const u=hsUnit();
      banner(armed ? 'A line pays ×'+u.toFixed(1)+', bigger shapes up to ×'+Math.round(u*250)+'. Miss = gone.' : '', armed?'hsinfo':''); });
    box.appendChild(b); });
}

// ---------- reels ----------
let shown=null, shownClassic=false;            // what is on screen right now
function randSym(){ return ORDER[ RNG.bounded(ORDER.length) ]; }
function buildReels(){
  const reels=$('reels'), m=$('machine'); stale(); reels.innerHTML=''; m.dataset.rows=run.rows; m.style.setProperty('--rows',run.rows); m.style.setProperty('--cols',run.cols);
  const ok=run.grid && run.grid.length===run.cols && run.grid[0].length===run.rows;
  shown=ok ? run.grid.map(c=>c.slice()) : Array.from({length:run.cols},()=>Array.from({length:run.rows},randSym)); shownClassic=false;
  run.px.broken.forEach(b=>{ if(shown[b[0]]) shown[b[0]][b[1]]='BROKEN'; });
  for(let c=0;c<run.cols;c++){
    const reel=document.createElement('div'); reel.className='reel';
    for(let r=0;r<run.rows;r++){ const cell=document.createElement('div'); cell.className='cell'+(dead(shown[c][r])?' deadsym':''); cell.textContent=SY[shown[c][r]].e;
      if(sup(shown[c][r])) cell.dataset.sup=shown[c][r]; cell.onclick=()=>toggleLock(c,r); reel.appendChild(cell); }
    reels.appendChild(reel);
  }
  renderLocks(); renderArt(); auraAt=null; paintAura();
}
function cellAt(c,r){ const x=$('reels').children[c]; return x&&x.children[r]; }
function setCell(c,r,s){ const e=cellAt(c,r); if(!e) return; txt(e,s?SY[s].e:''); e.classList.toggle('off',!s); e.classList.toggle('deadsym',!!s&&dead(s)); if(s&&sup(s)) e.dataset.sup=s; else if(e.dataset.sup) delete e.dataset.sup; if(s) shown[c][r]=s; }
function setReel(c,g){ for(let r=0;r<run.rows;r++) setCell(c,r,g[c]?g[c][r]:null); }
function renderLocks(){
  const iced=new Set(run?run.locks.map(l=>cellAt(l.c,l.r)):[]); document.querySelectorAll('.cell.ice').forEach(e=>{ if(iced.has(e)) return; e.classList.remove('ice','coral'); delete e.dataset.left; });
  if(!run) return; renderArt();
  run.locks.forEach(l=>{ const e=cellAt(l.c,l.r); if(!e) return; setCell(l.c,l.r,l.s); e.classList.add('ice'); e.classList.toggle('coral',!!l.coral); const n=l.coral?'🪸':String(l.left); if(e.dataset.left!==n) e.dataset.left=n; });
}
function toggleLock(c,r){
  if(busy || run.phase!=='play') return;
  if(!lvl('freezer') || dead(shown[c][r])){ const y=SY[shown[c][r]]; toast(y.e+' '+y.name+': '+y.does); return; }
  const i=run.locks.findIndex(l=>l.c===c&&l.r===r); run.autoLock=false;     // your picks from here until the next round
  if(i>=0) run.locks.splice(i,1);
  else{ if(shownClassic){ toast('Those are Mr. House\'s reels. Spin your own first'); return; }
    if(iceCount()>=maxLocks()){ toast('You can freeze '+maxLocks()+' at once'); return; }
    run.locks.push({c,r,s:shown[c][r],left:lockLife()}); }
  sfx('tick'); renderLocks(); save();
}
function clearLights(){
  document.querySelectorAll('.cell.lit,.cell.pop,.cell.held').forEach(c=>{ c.classList.remove('lit','pop','held','dim'); c.style.boxShadow=''; c.style.borderColor=''; });
  $('combopill').className='combopill';
}

// ---------- mash to go faster ----------
// The result is worked out before the reels move, so speed only ever changes the animation.
// Each extra tap inside the last 0.9s doubles the speed, up to 64x, and it eases off by itself.
let taps=[], lastTap=-1e9;
function speed(){ const t=performance.now(); while(taps.length && t-taps[0]>900) taps.shift(); return taps.length<2 ? 1 : Math.min(64, Math.pow(2,taps.length-1)); }
let calmT=0;                                   // the scenery holds still while you mash, so the reels get every frame
function tap(){ lastTap=performance.now(); taps.push(lastTap); if(taps.length>2){ document.body.classList.add('rush'); clearTimeout(calmT); calmT=setTimeout(()=>document.body.classList.remove('rush'),700); } if(!busy) pull(); }
// While you mash, the bet and store buttons stay lit instead of blinking twice a pull. A tap on one waits for that pull to finish
const rushing=()=>taps.length>2&&performance.now()-lastTap<700;
let want=null;
function inTurn(fn){ if(!busy){ fn(); return; } want=fn; taps=[]; }
const mashing=()=>performance.now()-lastTap<600;
// One clock for the whole spin. Steps always run in order, several per frame if need be, so nothing is skipped or doubled.
let vNow=0, vLast=0, vRAF=0, tasks=[];
function after(ms,fn){ tasks.push({t:vNow+ms,fn}); if(!vRAF){ vLast=performance.now(); vRAF=requestAnimationFrame(vStep); } }
function vStep(now){
  vRAF=requestAnimationFrame(vStep);
  const end=vNow+Math.max(0,Math.min(100,now-vLast))*speed(); vLast=now;
  for(;;){ let b=-1; for(let i=0;i<tasks.length;i++) if(tasks[i].t<=end && (b<0 || tasks[i].t<tasks[b].t)) b=i;
    if(b<0) break; const k=tasks.splice(b,1)[0]; vNow=Math.max(vNow,k.t); k.fn(); }
  vNow=end; if(fitDue||paintDue) frameWork();
  if(!tasks.length){ cancelAnimationFrame(vRAF); vRAF=0; }
}

// Spin blur, reels stop one by one, then the symbols act on each other
function animateSpin(res, done){
  clearLights(); shownClassic=!!res.classic;
  $('machine').classList.add('shake'); setTimeout(()=>$('machine').classList.remove('shake'),400);
  const C=run.cols, ice={}; if(!res.classic) (res.iced||[]).forEach(l=>{ ice[l.c+','+l.r]=1; });
  document.querySelectorAll('.cell.ice').forEach(e=>{ if(res.classic) e.classList.remove('ice','coral'); });
  document.querySelectorAll('.cell[data-sup]:not(.ice)').forEach(e=>{ delete e.dataset.sup; });
  let stopped=0;
  for(let c=0;c<C;c++){
    let ticks=9+c*4;
    const step=()=>{
      if(speed()>=8) ticks=1;
      if(--ticks<=0){ setReel(c,res.raw); if(++stopped===C) runSteps(res,done); return; }
      for(let r=0;r<run.rows;r++) if(!ice[c+','+r] && res.raw[c] && res.raw[c][r]!=='BROKEN') txt(cellAt(c,r),SY[randSym()].e);
      if(c===stopped) sfx('tick',0.22); after(55,step);          // one soft tick for the whole machine, not one per reel
    };
    after(55,step);
  }
}
function runSteps(res,done){
  let i=0; const go=()=>{
    if(i>=res.steps.length){ done(); return; }
    const s=res.steps[i++];
    if(s.fx==='bomb'){ if(speed()<8){ s.src.forEach(p=>{ const q=mid({reel:p[0],row:p[1]}); blast(q[0],q[1],46,5); }); boomSfx(.12); } if(s.cells.length) vib(35); }
    if(s.fx==='vine'&&speed()<8){ const q=mid({reel:s.cells[0].c,row:s.cells[0].r}), top=$('machine').getBoundingClientRect().top; bolts.push({pts:[[q[0]+30,top],[q[0]-8,(top+q[1])/2],q],life:22,c:'#6fd44f'}); fxGo(); }
    s.cells.forEach(x=>{ setCell(x.c,x.r,x.s); const e=cellAt(x.c,x.r); e.classList.toggle('spread',s.fx==='atom'); replay(e,'morph'); });
    sfx('morph',.5); after(260,go);
  };
  after(res.steps.length?120:0,go);
}
const BEAT=280;                                // one step of the machine's rhythm, in ms
// Shapes light up small to big, then every charm fires in turn and multiplies the total
// from: what this pull has already shown, so chains carry the total on instead of starting again
const dragOf=res=>res.stages.reduce((a,f)=>f.mul<1?a*f.mul:a,1);
const ownWin=res=>res.wins.reduce((a,w)=>a+w.caps,0);      // this grid alone: a chain's first result also carries what its later bubbles pay
function presentWins(res, done, from){
  from=from||0; const drag=dragOf(res);
  if(!res.wins.length){ done(); return; }
  const pill=$('combopill'), many=res.wins.length; let i=0, tally=0, combo=0; SND.turn(); hushPull();
  const bump=()=>replay(pill,'bump');
  const step=()=>{
    if(i>=many){ document.querySelectorAll('.cell.dim').forEach(c=>c.classList.remove('dim')); after(res.stages.length?160:0, ()=>fireStages(res,tally,from,bump,()=>{ after(420,()=>{ pill.classList.remove('on'); done(); }); })); return; }
    const w=res.wins[i++]; if(w.kind==='line'||w.kind==='echo'||w.kind==='arc') combo++;
    document.querySelectorAll('.cell.lit').forEach(c=>c.classList.add('dim'));      // only the shape being counted is bright
    w.cells.forEach(m=>{ const c=cellAt(m.reel,m.row); if(!c) return; c.classList.remove('dim');
      c.classList.add('lit'); replay(c,'pop','lit');
      c.style.boxShadow='0 0 16px hsl('+w.hue+',90%,62%), inset 0 0 14px hsl('+w.hue+',95%,55%)'; });
    tally+=res.stages.length ? w.base*drag : w.caps;
    pill.classList.add('on'); pill.style.setProperty('--h', w.hue);
    $('cp-combo').textContent = w.kind==='arc'?'⚡ ARC ×'+combo : w.kind==='echo'?'🔁 ECHO ×'+combo : combo>1 ? 'COMBO ×'+combo : 'WIN';
    $('cp-score').textContent = '+'+fmt(from+tally); bump();
    if(speed()<8) { if(many<=16||i%3===0) floatWin(w.cells,w.hue,'+'+fmt(res.stages.length?w.base*drag:w.caps)); shapeFX(w); }
    if(w.tier>=7 || combo===4){ shakeApp(); }
    SND.pops(w.cells.length,i-1,speed()); SND.win(i-1,w.tier,NOTE_OF[w.symbol],many-i);
    const base = BEAT/(many>24 ? 8 : many>12 ? 4 : many>6 ? 2 : 1);      // a longer chain doubles the tempo, it never rushes off the beat
    after(w.tier>=7&&many<=12 ? BEAT : base, step);
  };
  step();
}
function fireStages(res, tally, from, bump, done){
  const F=res.stages, drag=dragOf(res), pill=$('combopill'); let i=0;
  if(!F.length){ if(from+ownWin(res)>=run.quota && !res.classic) ignite(); done(); return; }
  const go=()=>{
    const f=F[i++], last=i===F.length, now = from+(last ? ownWin(res) : f.mul<1 ? tally : tally/drag*f.cum);
    const chip=f.id && document.querySelector('[data-id="'+f.id+'"]');
    replay(chip,'zap');
    if(speed()<8) floatAt(chip||pill, f.label, 48);
    $('cp-combo').textContent=f.e+' '+f.label; $('cp-score').textContent='+'+fmt(now); bump();
    if(f.id==='inferno' && speed()<8){ const r=pill.getBoundingClientRect(); embers(r.left+r.width/2,r.bottom,r.width*1.4,30); shakeApp(); }
    note(i); if(now>=run.quota && !pill.classList.contains('fire')) ignite();
    if(last){ done(); return; } after(i>8?BEAT/8:i>4?BEAT/4:BEAT/2, go);
  };
  go();
}
function ignite(){ const p=$('combopill'); p.classList.add('fire'); const r=p.getBoundingClientRect(); if(speed()<8) embers(r.left+r.width/2,r.top+r.height/2,r.width,26); }
let shakeT=0;
function shakeApp(){ if(zenOn()||calm()) return; const a=document.querySelector('.wrap'); replay(a,'app-shake'); clearTimeout(shakeT); shakeT=setTimeout(()=>a.classList.remove('app-shake'),550); }
function floatWin(cells, hue, amt){ const m=cells[Math.floor(cells.length/2)]; floatAt(m&&cellAt(m.reel,m.row)||$('reels'), amt, hue); }
function floatAt(target, txt, hue){
  const r=boxOf(target), el=document.createElement('div'); el.className='floaty'; el.textContent=txt;
  el.style.left=Math.max(30,Math.min(innerWidth-30,r.left+r.width/2))+'px'; el.style.top=r.top+'px'; el.style.color='hsl('+hue+',95%,74%)';
  document.body.appendChild(el); setTimeout(()=>el.remove(),870);
}
// where a cell sits on the screen, measured once and kept until the layout moves
function boxOf(e){ if(!e.classList.contains('cell')) return e.getBoundingClientRect(); if(!geo.size) document.querySelectorAll('#reels .reel').forEach(R=>{ const q=R.getBoundingClientRect(), n=R.children.length, h=q.height/n; [...R.children].forEach((x,i)=>geo.set(x,{left:q.left,top:q.top+i*h,width:q.width,height:h})); }); return geo.get(e)||e.getBoundingClientRect(); }
function mid(m){ const r=boxOf(cellAt(m.reel,m.row)); return [r.left+r.width/2, r.top+r.height/2]; }
// each caller has its own win effect, stronger with level
function shapeFX(w){
  if(sup(w.symbol)){ superFX(w); return; }
  const id=lead(); if(!id) return; const L=Math.max(1,Math.min(5,lvl(id))), pts=w.cells.filter(m=>cellAt(m.reel,m.row)).map(mid); if(!pts.length) return;
  if(id==='mechanic'){ bolts.push({pts,life:14,c:hsl(200,80)}); fxGo(); return; }
  pts.forEach(p=>{ for(let k=0;k<Math.ceil(L/2);k++){ const a=Math.random()*6.28, v=1+Math.random()*3;
    if(id==='reactor') bit(p[0]+(Math.random()-.5)*30,p[1]+12,0,.4+Math.random(),.09,hsl(110+Math.random()*20,55),7,46);
    else if(id==='arsonist') bit(p[0]+(Math.random()-.5)*30,p[1],(Math.random()-.5)*1.4,-1-Math.random()*2.6,-.05,hsl(10+Math.random()*35,58),6,38);
    else if(id==='diver') bit(p[0]+(Math.random()-.5)*34,p[1]+10,(Math.random()-.5)*.8,-1.2-Math.random()*2.2,-.02,i3(k,'#c8fff6','#5fe3d8','#ffffff'),6,44);
    else if(id==='guide') bit(p[0]+(Math.random()-.5)*30,p[1]-8,(Math.random()-.5)*2.4,-1+Math.random(),.06,i3(k,'#7ed957','#3fa34d','#ffd24a'),8,46);
    else if(id==='freezer') bit(p[0],p[1],Math.cos(a)*v*1.7,Math.sin(a)*v*1.7,.05,hsl(190+Math.random()*15,82),7,30);
    else bit(p[0],p[1],Math.cos(a)*v,-2-Math.random()*4,.3,hsl(46,58),7,44); } });
  fxGo();
}

const i3=(k,a,b,c)=>[a,b,c][k%3];
// a super symbol brings its own effect, whoever your caller is
function superFX(w){
  const pts=w.cells.map(mid), R=Math.random, k=w.symbol;
  if(k==='BELL'){ bolts.push({pts,life:16,c:'#fff2a0'}); vib([18,18,18,18,18]); w.cells.forEach(m=>{ const e=cellAt(m.reel,m.row); replay(e,'buzz'); }); }
  if(k==='ROBOT'){ pts.forEach(p=>blast(p[0],p[1],40,4)); vib(40); return; }
  pts.forEach(p=>{ for(let i=0;i<4;i++){ const a=R()*6.28,v=1+R()*3;
    if(k==='CHERRY') bit(p[0]+(R()-.5)*34,p[1]+8,(R()-.5)*1.4,-1.6-R()*3,-.05,hsl(6+R()*40,57),8,36);
    else if(k==='BELL') bit(p[0],p[1],Math.cos(a)*v*1.6,Math.sin(a)*v*1.6,.08,i%2?'#fff6b0':'#7fe9ff',5,26);
    else if(k==='ACE') bit(p[0]+(R()-.5)*30,p[1],(R()-.5)*1.5,-1-R()*2.2,-.02,i%3?'#ff5d8a':'#39ff88',7,42);
    else if(k==='CAPS') bit(p[0]+(R()-.5)*44,p[1]+(R()-.5)*40,0,.2,.01,i%2?'#fffbe6':'#ffd24a',6,34);
    else if(k==='DIAMOND') bit(p[0]+Math.cos(a)*22,p[1]+Math.sin(a)*22,-Math.sin(a)*2.4,Math.cos(a)*2.4,0,hsl(265+R()*55,68),6,40);
    else bit(p[0]+(R()-.5)*30,p[1]+10,(R()-.5)*2,-1-R()*3,.02,i%2?'#b6ff3c':'#ffb000',8,40); } });
  if(k==='ATOM') vib(25); fxGo();
}

// ---------- flow ----------
function startRun(){ run=freshRun(); rebuildStrips(); clearLights(); openDraft(true,{}); }
function startRound(){
  run.phase='play'; armed=null; run.mulls=0; run.freeUsed=0; run.freeSpins=0; run.phoenix=false; run.streak=0; run.locks=[]; run.autoLock=true; run.don=0; run.roundWon=0; run.nukeWon=0; artRound(); artView=null;
  if(!run.leg.third_eye){ run._shrooms=0; run._pentacle=0; run.shroomed=[]; }
  run.quota=quotaFor(run.er); run.spinsLeft=roundSpins(); rebuildStrips();
  const opts=allBets(); if(opts.indexOf(run.bet)<0) run.bet=opts[Math.min(1,opts.length-1)];
  clearLights(); buildReels();
  banner('ROUND '+run.round+' — DEBT '+fmt(run.quota), '');
}
// last spin gone, debt not met, but you just won something: flip for it or give up
function lastChance(){ return run.phase==='play' && run.spinsLeft<=0 && run.bank<run.quota && run.don>0 && !meltReady(); }
function refreshControls(){
  const play=run.phase==='play', met=play && run.bank>=run.quota, lever=$('lever'), cash=$('cash-btn'), lc=!busy&&lastChance(), melt=meltReady();
  lever.disabled = !play; lever.classList.toggle('busy',busy);
  if(!busy && run.bank<2) armed=null;
  const hot=armed&&!melt; lever.classList.toggle('armed',!!hot||lc); lever.classList.toggle('melt',melt);
  html(lever, melt ? '☢️ MELTDOWN<small>5 free spins, winners lock</small>' : lc ? 'DOUBLE OR NOTHING<small>last chance</small>'
    : hot ? (armed==='all'?'ALL IN':'HALF')+'<small>'+(busy ? 'riding' : fmt(hsStake(armed))+' on the line')+'</small>'  : leverIcon()+'PULL'+(met?'<small>risk it, '+run.spinsLeft+' left</small>':' LEVER'));
  cash.disabled = busy || (!met && !lc); cash.classList.toggle('quit',lc); cash.classList.toggle('short',play&&!met&&!lc);
  html(cash, lc ? 'GIVE UP<small>face the House</small>' : 'CASH OUT<small>'+(play&&!met?'need '+fmt(run.quota-run.bank)+' more':'pay '+fmt(run.quota))+'</small>');
  $('store-btn').disabled = (busy&&!rushing()) || !play || lc;
  const don=$('don-btn'); don.hidden = busy || !play || lc || !(run.don>0); if(!don.hidden) html(don,'🎲 DOUBLE OR NOTHING <b>'+fmt(Math.min(run.don,run.bank))+'</b>');
  renderHUD(); renderLocks(); renderMarquee(); renderAuto(); syncParts(); paintDue=true; soon(); SND.layer(run.paint.sound); SND.scene(run.paint.scene);
  if(run.zen) renderZen(); else{ const o=zenOpen(); txt($('zen-btn'),o?'🌙 ZEN':'🔒 ZEN'); txt($('zen-title'),o?'🌙 ZEN MODE':'🔒 ZEN MODE: beat the House to unlock'); }
}
// Where a run stands between spins. Also used after loading a save.
function settle(){
  if(want){ const f=want; want=null; settle(); if(!busy&&run.phase==='play'&&!document.querySelector('.scrim.on')) f(); return; }
  if(run.zen){ zenSettle(); return; }
  busy=false; artView=null; zenIdle=performance.now(); const met = run.bank >= run.quota;
  if(run.phase==='play' && run.nukes>(run.won||0) && (run.won||0)<NUKE_MAX){ showWin(); return; }
  if(run.phase==='play' && !meltReady()){
    if(run.spinsLeft<=0){ if(met){ roundClear(); return; } if(!lastChance()){ foreclose(); return; } }
    else if(!met && run.bank<1 && !freeNow()){ foreclose(); return; }
  }
  refreshControls(); if($('aura').classList.contains('spin')) paintAura(); save();
}
function banner(txt, cls, small){ const b=$('banner'); b.textContent=txt; b.className='banner'+(cls?(' '+cls):''); if(small){ const s=document.createElement('small'); s.textContent=small; b.appendChild(s); } explain(null); if(txt && speed()<2) $('say').textContent=txt+(small?'. '+small:''); }
// what a pull really did to your caps. Paying back less than it cost is never dressed up as a win
function netLine(got,cost,pre){ const n=got-cost, c=cost?'cost '+fmt(cost):'free spin'; pre=pre||'';
  if(run.zen) return [got?'+'+fmt(got):'', got?'win':'miss', ''];
  if(!got) return [cost?'NO WIN, DOWN '+fmt(cost):'NO WIN', 'miss', cost?'':'free spin'];
  return n>0 ? [pre+'UP '+fmt(n),'win','paid '+fmt(got)+', '+c] : n<0 ? ['DOWN '+fmt(-n),'less','paid '+fmt(got)+', '+c] : ['EVEN','even','paid '+fmt(got)+', '+c]; }
function gain(n){ run.bank=Math.min(1e300,run.bank+n); run.totalWon=Math.min(1e300,run.totalWon+n); run.roundWon=Math.min(1e300,run.roundWon+n); if(n>run.bestWin) run.bestWin=n; }

function pull(){
  if(busy || run.phase!=='play') return;
  if(meltReady()){ meltdown(); return; }
  if(lastChance()){ doubleUp(); return; }
  if(run.spinsLeft<=0) return;
  const hs = armed && run.bank>=2 ? armed : null;
  const free = !hs && freeNow();
  const bet = hs ? hsStake(hs) : free ? run.bet : run.zen ? 10 : Math.min(run.bet, Math.floor(run.bank));
  if(bet < 1) return;
  busy=true; run.don=0; if(hs==='all') armed=null;         // all in is one pull at a time, so mashing can't bet a big win by accident
  if(run.zen){}                                  // zen pulls are free
  else if(!free) run.bank -= bet;
  else if(stk('comp')>run.freeUsed) run.freeUsed++;
  else run.freeSpins--;
  if(!run.zen) run.spinsLeft--; if(!hs) run.spinNo++; artView=snapArt();
  refreshControls(); banner(hs?(hs==='all'?'ALL IN: ':'HALF: ')+fmt(bet)+' ON THE LINE':free?'FREE SPIN':'', hs?'miss':'');
  $('machine').classList.toggle('stakes', !!hs); if(speed()<8) $('aura').classList.add('spin'); sfx('pull');

  const iced=run.locks.slice(), top=mullMax(), go=()=>{ const x=hs?doStakes(bet):doSpin(bet); x.iced=iced; return x; };
  const shr0=run.shroomed.length, tries=[go()]; let res=tries[0];
  while(res.win<=0 && run.mulls<top){ run.mulls++; res=go(); tries.push(res); }     // every re-spin gets shown
  // The result is fixed now, so save it settled. Reloading mid-spin cannot undo a bad pull or lose a win.
  const before=run.bank; let refund=0, skull=0, phoenix=false;
  gain(res.win); if(res.win>0 && !res.jackpot) run.don=res.win;
  if(hs && res.win<=0 && pair('arsonist','banker')){ refund=Math.floor(bet*.2); run.bank+=refund; }
  if(res.skulls>=3){ skull=Math.floor(run.bank/2); run.bank-=skull; }
  if(run.zen) zenCount(res);
  afterMath(res,!!hs); if(res.sevenPay){ gain(res.sevenPay); run.nukeWon=Math.min(1e300,run.nukeWon+res.sevenPay); } if(!hs){ run.grid=(res.end||res.grid).map(c=>c.map(x=>isShroomed(x)?'SHROOM':x)); autoFreeze(run.grid); }
  if(run.bank<1 && lvl('arsonist')>=5 && !run.phoenix){ run.phoenix=true; phoenix=true; run.bank=Math.ceil(run.quota/2); }
  recordPlay(res, bet, free); const fs=countFull(res,!!hs);
  const theme=jackTheme(res), nuke=isNuke(res) ? dropNuke(res.win) : null;
  save(); if(nuke) nuke.rewind();
  const banked=run.bank; run.bank=before;         // the screen catches up once the reveal finishes

  const cost=free||run.zen?0:bet, tell=()=>explain({res,got:res.win+refund,cost,from:before+cost,to:banked,notes:[refund?'Insurance Fraud gave '+fmt(refund)+' back.':'',skull?'The skulls ate '+fmt(skull)+'.':'',res.sevenPay?'All seven lights paid '+fmt(res.sevenPay)+' on top.':'',phoenix?'Phoenix brought you back.':''].filter(Boolean)}), line=pre=>banner(...netLine(res.win,cost,pre));
  const finish=()=>{
    if(nuke) nuke.land(); run.bank=banked; $('machine').classList.remove('stakes');
    if(run.shroomed.length>shr0) sprout(run.shroomed.slice(shr0));
    res.shattered.forEach(id=>toast('💔 Glass '+CHARMS[id].name+' shattered'));
    if(phoenix) toast('🔥 Phoenix! You rise with '+fmt(run.bank)+' caps');
    if(skull){ toast('💀💀💀 The skulls eat '+fmt(skull)+' caps'); shakeApp(); sfx('miss'); }
    renderHUD(); landStreak(fs);
    if(hs && res.win<=0){ banner((hs==='all'?'OBLITERATED':'BURNED')+' -'+fmt(bet-refund)+' caps','miss'); tell(); shakeApp(); sfx('miss');
      after(hs==='all'?900:300, settle); return; }
    if(res.win<=0){ line(); if(!run.zen) tell(); settle(); return; }
    if(res.jackpot){ banner('JACKPOT!!! +'+fmt(res.win)+' caps','big'); tell(); if(!nuke) confetti(2); showJackpot(res.win, ()=>{ streakShow(fs); allSeven(res.sevenPay); }, theme, nuke); return; }
    const all=!hs&&!res.casc&&fullOf(res.grid);
    if(all){ banner('FULL GRID!','big','+'+fmt(res.win)+' caps'); tell(); streakShow(fs); if(!fs||fs.n<3) toast(SY[all].e+' already hit its jackpot this round. It\'s ready again next round',true); if(speed()<8) confetti(1.2); shakeApp(); const L=$('lights').children[ORDER.indexOf(all)]; if(L){ replay(L,'blink'); } settle(); return; }
    line(hs?'×'+(res.win/bet).toFixed(1)+' ':''); tell();
    if(hs){ confetti(1.2); cannon(-1,40); cannon(1,40); shakeApp(); } else if(res.win>cost && res.win>=run.quota*0.5 && speed()<8) confetti(0.6);
    settle();
  };
  const reveal=()=>presentAll(res, finish);
  const used0=run.mulls-(tries.length-1), total=stk('mulligan'); let k=0; replay($('lever'),'go2');
  const show=()=>animateSpin(tries[k], ()=>{ if(++k>=tries.length){ reveal(); return; }
    const chip=document.querySelector('[data-id="mulligan"]'); replay(chip,'zap');
    banner(used0+k>total ? '🌀 WHIRLPOOL' : '♻️ MULLIGAN '+(used0+k)+' / '+total,'win'); sfx('morph'); after(450,show); });
  show();
}

// Bubble Reels: winners pop, what is left floats up, then whatever lines up next pays too
function presentAll(res,done){
  const L=res.casc||[]; let k=0, prev=res, sum=ownWin(res);
  const next=()=>{ if(k>=L.length){ done(); return; } const x=L[k++], hit={}; prev.wins.forEach(w=>w.cells.forEach(m=>{ hit[m.reel+','+m.row]=m; }));
    if(speed()<8) Object.values(hit).forEach(m=>{ const p=mid(m); for(let i=0;i<4;i++) bit(p[0]+(Math.random()-.5)*36,p[1],(Math.random()-.5)*2.4,-1.5-Math.random()*2.5,-.02,i3(i,'#d8fffa','#7fe9ff','#ffffff'),6,34); }); fxGo(); SND.pops(Object.keys(hit).length,k+2,speed());
    clearLights(); Object.values(hit).forEach(m=>{ const e=cellAt(m.reel,m.row); if(e) e.classList.add('popped'); });
    after(BEAT*.75,()=>{ document.querySelectorAll('.cell.popped').forEach(e=>e.classList.remove('popped'));
      x.grid.forEach((col,c)=>col.forEach((s,r)=>{ const e=cellAt(c,r); if(shown[c][r]!==s||hit[c+','+r]){ setCell(c,r,s); replay(e,'rise'); } }));
      prev=x.res; const had=sum; sum+=x.res.win; after(BEAT,()=>presentWins(x.res,next,had)); }); };
  presentWins(res,next);
}
// all seven jackpot lights lit
function allSeven(pay){ if(!pay){ settle(); return; } toast('🌈 All seven lights! Everything pays +50% forever, and the lights start again'); showJackpot(pay,settle,'SEVEN'); }
const NOTE_OF={CHERRY:0,BELL:1,ACE:2,CAPS:3,DIAMOND:4,ROBOT:5,ATOM:6,SHROOM:7};      // every symbol has its own note, so your build decides the tune
function leverIcon(){ const w=run.paint.lever; return w ? artIcon('lever',w)+' ' : ''; }
function jackTheme(res){ const w=res&&res.jackpot&&jackWin(res); return w&&sup(w.symbol)?w.symbol:''; }
// The fallout is saved straight away, but the screen keeps showing the old build until the bomb has gone off
function charmRow(){ const a=[]; for(const k in run.charms) for(let i=0;i<cnt(k);i++) a.push(CHARMS[k].e); return a; }
function dropNuke(won){
  const pre=JSON.stringify(run), from=charmRow(); fallout(won); if(run.nukes<=NUKE_MAX){ const o=JSON.parse(pre); run.winBuild={charms:o.charms,leg:o.leg,sup:o.sup,paint:o.paint}; } const post=run, to=charmRow();
  return {from, to, n:post.nukes, bank:post.bank, rewind(){ run=JSON.parse(pre); rebuildStrips(); }, land(){ run=post; rebuildStrips(); buildReels(); }};
}
function sprout(list){                          // the worst symbol visibly turns into mushrooms
  toast('🍄 '+list.map(s=>SY[s].e).join(' and ')+' turned into 🍄 for the rest of the round'); sfx('morph');
  if(shown) shown.forEach((col,c)=>col.forEach((x,r)=>{ if(isShroomed(x)){ setCell(c,r,'SHROOM'); const e=cellAt(c,r); e.classList.remove('spread'); replay(e,'morph'); } }));
}
function doubleUp(){
  if(busy || run.phase!=='play' || !(run.don>0)) return;
  const a=Math.min(run.don,run.bank); if(a<1) return;
  busy=true; const before=run.bank, won=RNG.bounded(2)===0;
  if(won){ gain(a); run.don=a*2; } else { run.bank=Math.max(0,run.bank-a); run.roundWon=Math.max(0,run.roundWon-a); run.don=0; }
  save(); const banked=run.bank; run.bank=before; refreshControls();
  banner(fmt(a)+' in the air...',''); const c=$('coin'); c.className='coin flip'; sfx('pull',.6);
  after(750,()=>{ c.className='coin'; run.bank=banked;
    if(won){ banner('DOUBLED! +'+fmt(a)+' caps','win'); confetti(1); sfx('hit'); } else { banner('NOTHING. -'+fmt(a)+' caps','miss'); shakeApp(); sfx('miss'); }
    renderHUD(); after(won?150:450,settle); });
}

function meltdown(){
  busy=true; run.melt=0; run.don=0; const bet=run.bet, S=[]; let total=0, jack=null;
  const shr0=run.shroomed.length, before=run.bank; for(let i=0;i<MELT_SPINS;i++){ const s=meltSpin(bet); S.push(s); total=Math.min(1e300,total+s.win); if(s.jackpot && !(jack&&isNuke(jack))) jack=s; }
  gain(total); if(total>0) run.heat=on('scene','arsonist')?(run.heat>>1)+1:0; const seven=S.reduce((a,s)=>a+(s.sevenPay||0),0); if(seven){ gain(seven); run.nukeWon=Math.min(1e300,run.nukeWon+seven); } run.grid=S[MELT_SPINS-1].grid.map(c=>c.map(x=>isShroomed(x)?'SHROOM':x)); run.locks=[];
  const theme=jackTheme(jack), nuke=jack&&isNuke(jack) ? dropNuke(total) : null;
  save(); if(nuke) nuke.rewind();
  const banked=nuke?nuke.bank:run.bank; run.bank=before; refreshControls();
  const m=$('machine'); m.classList.add('meltdown'); $('aura').classList.add('spin'); shownClassic=false; sfx('jackpot'); shakeApp();
  let i=0, sum=0;
  const next=()=>{
    if(i>=S.length){ m.classList.remove('meltdown'); clearLights(); if(nuke) nuke.land(); run.bank=banked; if(run.shroomed.length>shr0) sprout(run.shroomed.slice(shr0)); renderHUD(); banner('MELTDOWN +'+fmt(total)+' caps','big'); cannon(-1,50); cannon(1,50);
      if(jack) showJackpot(total,()=>allSeven(seven),theme,nuke); else after(300,settle); return; }
    const s=S[i++]; clearLights(); banner('MELTDOWN '+i+' / '+MELT_SPINS+(sum?'   +'+fmt(sum):''),'big');
    let f=0; const frame=()=>{
      const F=s.frames[f], held={}; F.held.forEach(k=>{ held[k]=1; const p=k.split(','), e=cellAt(+p[0],+p[1]); if(!e.classList.contains('held')){ e.classList.add('held'); } });
      let t=speed()>=8?1:5; const tick=()=>{
        if(--t<=0){ for(let c=0;c<run.cols;c++) for(let r=0;r<run.rows;r++) setCell(c,r,F.grid[c][r]);
          SND.win(f,3); if(++f<s.frames.length) after(230,frame); else after(160,()=>presentWins(s,()=>{ sum+=s.win; after(120,next); },sum)); return; }
        for(let c=0;c<run.cols;c++) for(let r=0;r<run.rows;r++) if(!held[c+','+r] && F.grid[c][r]!=='BROKEN') txt(cellAt(c,r),SY[randSym()].e);
        sfx('tick',.25); after(50,tick); };
      tick(); };
    frame();
  };
  next();
}

function roundClear(){
  if(busy || run.phase!=='play' || run.bank<run.quota) return;
  const over=overkill();
  run.bank -= run.quota; let tax=0;
  if(run.px.tax){ tax=Math.floor(run.bank*run.px.tax); run.bank-=tax; }
  const interest = Math.ceil(run.bank*interestRate()); run.bank=Math.min(1e300,run.bank+interest);
  if(!SND.debt()) sfx('next'); confetti(over.length?2:1);
  openDraft(false, {interest,tax,over});
}
function foreclose(){
  if(insuranceLeft()>0){ run.insUsed++; run.spinsLeft+=5; run.freeSpins=5; toast('🛡️ Jackpot Insurance: 5 free spins'); banner('INSURED! 5 FREE SPINS','win'); refreshControls(); save(); return; }
  if(run.leg.bailout && run.round-run.bailAt>=5){ run.bailAt=run.round; run.spinsLeft=10; run.freeSpins=10; toast('🏦 Too Big To Fail: 10 free spins'); banner('BAILED OUT! 10 FREE SPINS','win'); refreshControls(); save(); return; }
  if(secondChance()){ toast('❤️ The House gives you another go. Half the debt, '+run.spinsLeft+' fresh spins'); banner('SECOND CHANCE! DEBT NOW '+fmt(run.quota),'win'); SND.debt(); refreshControls(); save(); return; }
  run.phase='dead'; run.don=0; zenAuto=false; save(); sfx('miss'); showDead();
}
function getBest(){ try{ return +localStorage.getItem('mrhouse_best')||0; }catch(e){ return 0; } }
function saveBest(){ if(run.round>getBest()) try{ localStorage.setItem('mrhouse_best',run.round); return true; }catch(e){} return false; }
function showDead(){
  refreshControls();
  $('dead-lead').textContent = run.won ? 'You beat the House in round '+run.winRound+' and kept going anyway. It got you in the end.' : 'You couldn\'t pay the debt. Mr. House doesn\'t do payment plans. The Securitrons escort you out of the Lucky 38 — permanently.';
  $('dead-stats').innerHTML = (run.round>=getBest()&&run.round>1?'<b style="color:var(--green)">YOUR BEST RUN</b><br>':'Best: Round '+getBest()+'<br>')+'Reached <b>Round '+run.round+'</b>'+(run.burns?' after <b>'+run.burns+'</b> burn'+(run.burns>1?'s':''):'')+(run.nukes?' and <b>'+run.nukes+'</b> nuke'+(run.nukes>1?'s':''):'')+(run.inferno>1?', prestige rank <b>'+fireName(run.inferno)+' ×'+fmtX(run.inferno)+'</b>':'')+'<br>Total won this run: <b>'+fmt(run.totalWon)+'</b> caps<br>'+
    'Biggest single win: <b>'+fmt(run.bestWin)+'</b> caps<br>Charms: <b>'+Object.values(run.charms).reduce((a,b)=>a+b,0)+'</b> &middot; Legendaries: <b>'+Object.keys(run.leg).length+'</b><br>'+
    (machineName()?'Machine: <b>'+machineName()+'</b><br>':'')+'Callers: '+(CALLER_IDS.filter(lvl).map(id=>CALLERS[id].e+lvl(id)).join(' ')||'none');
  $('dead-rank').hidden=!(run.inferno>1); openOnly('scrim-dead');
}

// ---------- round end ----------
function openDraft(starter, x){
  shopStep=null;  run.phase='shop'; const poison = !starter && run.round+1>=POISON_FROM;
  run.shop={starter, interest:x.interest||0, tax:x.tax||0, over:x.over||[], pool:rollDraft(offerCount()), selected:null, call:starter?null:rollCall(), callSel:null, poison:poison?rollPoison():null, poisonSel:null, rerolls:0, bonus:0};
  newStore(); save(); showShop();
}
function showShop(){ peek=null; refreshControls(); if(!shopSteps().every(x=>x.done)) shopStep=null; $('shop-title').textContent = run.shop.starter ? 'STARTING STAKE' : run.shop.burned ? 'FROM THE ASHES' : 'ROUND '+run.round+' CLEARED'; renderShop(); openOnly('scrim-shop'); }
function shopNeed(){ const s=run.shop; return !s.selected?'PICK A CHARM':(s.call&&s.callSel===null)?'PICK A CALL':needPart()?'PICK A PART':(s.poison&&!s.poisonSel)?'POISON OR NOT?':''; }
// one decision on screen at a time. Tap a finished one to change it
let shopStep=null;
function shopSteps(){ const s=run.shop, o=s.call&&s.callSel!==null&&s.call[s.callSel], c=o&&o.c&&CALLERS[o.c], part=!!(o&&o.c&&artLeft(o.c).length), L=[{id:'charm',name:'CHARM',on:true,done:!!s.selected,pick:s.selected&&CHARMS[offId(s.selected)].e+' '+CHARMS[offId(s.selected)].name}];
  if(s.call) L.push({id:'call',name:'CALLER',on:true,done:s.callSel!==null,pick:o&&(c?c.e+' '+c.name:'🎁 Gift')});
  if(part) L.push({id:'part',name:'PART',on:true,done:!needPart(),pick:!needPart()&&artIcon(s.callSlot,o.c)+' '+SLOTS[s.callSlot].name});
  if(s.poison) L.push({id:'poison',name:'POISON',on:true,done:!!s.poisonSel,pick:s.poisonSel&&(s.poisonSel==='none'?'🙅 None':POISONS[s.poisonSel].e+' '+POISONS[s.poisonSel].name)}); return L; }
function stepNow(){ const L=shopSteps(); if(!L.some(x=>x.id===shopStep)) shopStep=(L.find(x=>!x.done)||L[L.length-1]).id; return shopStep; }
function stepOn(){ const n=shopSteps().find(x=>!x.done); if(!n||n.id===shopStep) return; shopStep=n.id; const sc=$('scrim-shop'); sc.classList.add('fresh'); setTimeout(()=>sc.classList.remove('fresh'),220); sc.querySelector('.panel').scrollTop=0; }      // a double tap can't choose from the next page by accident
// rebuilding a page keeps the keyboard where it was, or moves it to the first choice of the new step
function keepFocus(root,fn){ const a=document.activeElement, in0=a&&a!==document.body&&$(root).contains(a), box=in0&&a.closest('[id]'), i=box?[...box.querySelectorAll('button')].indexOf(a):-1; fn();
  if(!in0||(document.contains(a)&&a.offsetParent&&!a.disabled)) return; const L=i>=0&&document.contains(box)?[...box.querySelectorAll('button')]:[], ok=e=>e&&e.offsetParent&&!e.disabled, t=ok(L[Math.min(i,L.length-1)])?L[Math.min(i,L.length-1)]:[...$(root).querySelectorAll('.step:not(.off) button,.spane:not([hidden]) button,.go')].find(ok); if(t) t.focus({preventScroll:true}); }
function renderShop(){ keepFocus('scrim-shop',drawShop); }
function drawShop(){
  const s=run.shop, cap=carryCap();
  $('shop-lead').innerHTML = s.starter
    ? 'Before you sit down, Mr. House lets you pick one charm on the house. Tap one to look at it, tap it again to lock it in.'
    : 'You have <b>'+fmt(run.bank)+' caps</b>'+(s.interest>0?' (incl. <b>+'+fmt(s.interest)+'</b> interest)':'')+(s.tax>0?' (the Taxman took <b>'+fmt(s.tax)+'</b>)':'')+
      '. Debt: '+fmt(run.quota)+' → <b>'+fmt(quotaFor(run.er+1))+'</b>.'+(run.bank>cap?' <b style="color:var(--red)">You can only leave with '+fmt(cap)+'. Spend '+fmt(run.bank-cap)+' in the store or lose it.</b>':'');
  $('overbox').innerHTML = s.over.map(o=>'<div class="overline"><b>OVERKILL '+o[0]+'</b> '+o[1]+'</div>').join('');
  const list=shopSteps(), cur=stepNow(); $('steps').innerHTML='';
  if(!s.starter) list.forEach((x,i)=>{ const b=document.createElement('button'); b.className='stepchip'+(x.done?' done':'')+(x.id===cur?' now':''); b.dataset.step=x.id; b.innerHTML='<i>'+(x.done?'✓':i+1)+'</i><span>'+(x.pick||x.name)+'</span>'; b.title=x.done?'Change this pick':x.name; if(x.id===cur) b.setAttribute('aria-current','step');
    b.disabled=x.id==='part'&&!x.on; b.onclick=()=>{ peek=null; shopStep=x.id; renderShop(); sfx('tick'); }; $('steps').appendChild(b); });
  ['charm','call','part','poison'].forEach(k=>$('step-'+k).classList.toggle('off',k!==cur));
  $('newbox').innerHTML = s.starter ? '' : milestones().filter(m=>m.at===run.round+1 && !m.open).map(m=>'<div class="newline"><b>NEW NEXT ROUND</b> '+m.e+' '+m.name+': '+m.desc+'</div>').join('');
  $('h-call').textContent='📞 Who do you side with?'; $('h-charm').textContent=s.starter?'':'Pick a free charm';
  renderDraft(); renderCall(); renderParts(); renderPoison(); renderBurn(); renderShopRow();
  const b=$('next-round-btn'), need=shopNeed(); b.disabled=false; b.classList.toggle('need',!!need&&!peek); b.textContent = peek ? lockLabel() : need ? need : (s.starter ? 'SIT DOWN & PLAY ▶' : 'NEXT ROUND ▶');
}
// The first tap only shows you: the card lights up and nothing is decided. The second tap on the same card, or the big button, locks it in
let peek=null;
const LOCKHINT='<span class="lockhint">👆 TAP AGAIN TO LOCK IN</span>';
const peeking=(k,id)=>!!peek&&peek.k===k&&peek.id===id;
function choose(k,id,go){ if(!peeking(k,id)){ peek={k,id,go}; renderShop(); sfx('tick'); return; } peek=null; go(); stepOn(); save(); renderShop(); sfx('hit'); }
function pickCard(cls,k,id,sel,html,fn,hue){ const b=document.createElement('button'), look=peeking(k,id); sel=sel&&!peek; if(look) html+=LOCKHINT; b.className='callcard '+cls+(sel?' selected':'')+(look?' peek':''); b.setAttribute('aria-pressed',!!sel); b.innerHTML=html; if(hue!=null) b.style.setProperty('--h',hue); b.onclick=()=>choose(k,id,fn); return b; }
// what the big button does while you are looking at something
function lockLabel(){ const s=run.shop, o=peek.k==='call'&&s.call[peek.id], c=o&&o.c&&CALLERS[o.c], more=shopSteps().some(x=>!x.done&&x.id!==peek.k&&!(x.id==='part'&&peek.k==='call'))||!!(c&&artLeft(o.c).length);
  if(!more) return s.starter?'LOCK IT IN & PLAY ▶':'LOCK IN & NEXT ROUND ▶';
  return 'LOCK IN '+(peek.k==='charm'?CHARMS[offId(peek.id)].name:peek.k==='call'?(c?c.name:'the gift'):peek.k==='part'?SLOTS[peek.id].name:peek.id==='none'?'no poison':POISONS[peek.id].name).toUpperCase(); }
function giftText(g){ const t=GIFTS[g].t; return sx(typeof t==='function'?t():t); }
function renderCall(){
  const s=run.shop, box=$('callbox'), el=$('calls'); box.hidden=!s.call; el.innerHTML=''; if(!s.call) return;
  fitCards(el, s.call.length===4 ? 2 : Math.min(3,s.call.length));
  s.call.forEach((o,i)=>{ let html, hue=null;
    if(o.c){ const c=CALLERS[o.c], L=lvl(o.c), n=L+1; hue=c.hue;
      const pairs=CALLER_IDS.filter(k=>k!==o.c && lvl(k)>=3 && n===3).map(k=>PAIRS[[k,o.c].sort().join('+')]).filter(Boolean);
      html='<span class="ce">'+c.e+'</span><span><b>'+c.name+'</b> <em>'+(L?'LV '+L+' → '+n:'NEW')+'</em><br><span class="pips">'+[1,2,3,4,5].map(k=>'<s class="'+(k<=L?'on':k===n?'next':'')+'"></s>').join('')+'</span>'+sx(c.gain(n))+
        (n===5?'<br><u>'+c.ult+'</u>':n<5?'<br><small>At level 5: '+c.ult.split(':')[0]+'</small>':'')+pairs.map(p=>'<br><u>'+p.e+' '+p.name.toUpperCase()+': '+p.desc+'</u>').join('')+
        (artLeft(o.c).length?'<br><span class="redo">🎨 Redoes a part of your machine</span>':'')+'<br><i>'+sx(c.price)+'</i><br><span class="gift">🎁 '+giftText(o.g)+'</span></span>'; }
    else html='<span class="ce">🎁</span><span><b>House Gift</b><br>'+giftText(o.g)+'</span>';
    el.appendChild(pickCard('caller','call',i,s.callSel===i,html,()=>{ if(s.callSel!==i) s.callSlot=null; s.callSel=i; },hue)); });
}
function renderPoison(){
  const s=run.shop, box=$('poisonbox'), el=$('poisons'); box.hidden=!s.poison; el.innerHTML=''; if(!s.poison) return; fitCards(el,4);
  s.poison.forEach(k=>{ const p=POISONS[k];
    el.appendChild(pickCard('poison','poison',k,s.poisonSel===k,'<span class="ce">'+p.e+'</span><span><b>'+p.name+'</b><br><i>'+sx(p.bad)+'</i><br><span class="gift">'+p.good+'</span></span>',()=>{ s.poisonSel=k; })); });
  el.appendChild(pickCard('poison','poison','none',s.poisonSel==='none','<span class="ce">🙅</span><span><b>No poison</b><br><span class="gift">Stay clean this round</span></span>',()=>{ s.poisonSel='none'; }));
}
function charmCard(o, priceLabel){
  const id=offId(o), f=offFin(o), c=CHARMS[id], card=document.createElement('button'), n=cnt(id), h=fuseHint(id);
  card.className='ccard'+(c.rar==='rare'?' rare':'')+(f?' f-'+f:'');
  card.innerHTML='<span class="ce">'+c.e+'</span><span class="crar">'+(f?FINISH[f].name.toUpperCase()+' ':'')+c.rar.toUpperCase()+'</span><span class="cn">'+(f?FINISH[f].name+' ':'')+c.name+'</span>'+
    '<span class="cd">'+sx(c.desc)+(f?' <b>'+FINISH[f].name+': '+FINISH[f].desc+'.</b>':'')+'</span>'+
    (stackLine(o)?'<span class="cstack">'+sx(stackLine(o))+'</span>':'')+(h?'<span class="cfuse">'+h+'</span>':'')+(n?'<span class="cown">owned x'+n+'</span>':'')+'<span class="cown tag'+(priceLabel==='FREE'?' free':'')+'">'+priceLabel+'</span>';
  return card;
}
function fitCards(el,n){ el.style.setProperty('--c', n<=4 ? n : n<=6 ? 3 : n<=8 ? 4 : n<=10 ? 5 : 6); }
function renderDraft(){
  const el=$('draft'), s=run.shop; el.innerHTML=''; fitCards(el,s.pool.length);
  s.pool.forEach(o=>{ const look=peeking('charm',o), sel=s.selected===o&&!peek, card=charmCard(o, look ? 'TAP AGAIN TO LOCK IN' : sel ? '✓ LOCKED IN' : 'FREE'); card.setAttribute('aria-pressed',sel); if(sel) card.classList.add('selected'); if(look) card.classList.add('peek');
    card.onclick=()=>choose('charm',o,()=>{ s.selected=o; }); el.appendChild(card); });
}
function shopBtn(row,label,price,off,fn){
  const b=document.createElement('button'); b.className='shopbtn'; b.innerHTML=label+(price===null?'':' <span class="pr">'+fmt(price)+'</span>');
  b.disabled = off || (price!==null && !canBuy(price));
  b.onclick=()=>{ if(b.disabled||(price!==null&&run.bank<price)) return; if(price!==null) run.bank-=price; fn(); }; row.appendChild(b); return b;
}
function renderShopRow(){
  const s=run.shop, row=$('shoprow'); row.innerHTML=''; if(s.starter) return;
  const p=storePrice('reroll'), re=fn=>()=>{ s.rerolls++; fn(); sfx('tick'); save(); renderHUD(); renderShop(); };
  shopBtn(row,'🎲 New charms',p,false,re(()=>{ s.pool=rollDraft(offerCount()); s.selected=null; peek=null; shopStep='charm'; }));
  shopBtn(row,'📞 New calls',p,false,re(()=>{ s.call=rollCall(); s.callSel=null; s.callSlot=null; peek=null; shopStep='call'; }));
  shopBtn(row,'🛒 Store',null,false,openStore);
  shopBtn(row,'🎲 Surprise me',null,false,surprise);
  shopBtn(row,'🎨 Your machine',null,false,openMachine);
}
function announce(l){ l.forEach(id=>{ const g=LEGENDS[id]; toast('✨ FUSION! '+g.e+' '+g.name+': '+g.desc); confetti(2); sfx('jackpot'); }); }

// ---------- store panel ----------
function openStore(){
  if(busy || lastChance() || (run.phase!=='play' && run.phase!=='shop')) return;
  if(!run.store) newStore(); storeTab='charms'; renderStore(); openOnly('scrim-store'); sfx('tick');
}
// one tap: random picks for anything you have not chosen, no poison, straight into the next round
function surprise(){
  const s=run.shop, any=a=>a[RNG.bounded(a.length)]; if(!s) return; peek=null;
  if(!s.selected) s.selected=any(s.pool); if(s.call&&s.callSel===null){ s.callSel=RNG.bounded(s.call.length); s.callSlot=null; } if(needPart()) s.callSlot=any(artLeft(s.call[s.callSel].c)); if(s.poison&&!s.poisonSel) s.poisonSel='none';
  nextRound();
}
function closeStore(){ if(run.phase==='shop') showShop(); else { closeAll(); refreshControls(); } }
function bought(msg){ toast(msg); sfx('hit'); save(); refreshControls(); renderStore(); }
let storeTab='charms';
function showStoreTab(t){ storeTab=t; ['charms','symbols','odds','machine'].forEach(k=>{ $('sp-'+k).hidden=k!==t; }); document.querySelectorAll('#store-tabs .stab').forEach(b=>{ const on=b.dataset.st===t; b.classList.toggle('on',on); b.setAttribute('aria-selected',on); }); }
function renderStore(){ keepFocus('scrim-store',drawStore); }
function drawStore(){
  const s=run.store, d=storeDebt(), left=run.bank-d, inPlay=run.phase==='play';
  $('store-lead').innerHTML='<div><small>CAPS</small><b>'+fmt(run.bank)+'</b></div><div><small>'+(inPlay?'DEBT':'NEXT DEBT')+'</small><b>'+fmt(d)+'</b></div><div class="'+(left>=0?'up':'dn')+'"><small>'+(left>=0?'SPARE':'SHORT')+'</small><b>'+fmt(Math.abs(left))+'</b></div>';
  showStoreTab(storeTab); $('st-machine').classList.toggle('dot',!!growOpen());
  const gb=$('growbox'), g=nextGrow(), open=growOpen(); gb.innerHTML='';
  if(g){ const p=storePrice('grow'), b=document.createElement('button'); b.className='growbtn'; b.disabled=!open||!canBuy(p);
    b.innerHTML='🎰 GROW THE MACHINE: '+g.name.toUpperCase()+' <small>'+run.cols+'×'+run.rows+' → '+g.c+'×'+g.r+(g.r>run.rows||g.c>run.cols?', '+(patternsFor(g.c,g.r).length-patternsFor(run.cols,run.rows).length)+' more ways to win':'')+'</small> <span class="pr">'+(open?fmt(p):'opens round '+g.at)+'</span>';
    b.onclick=()=>{ if(b.disabled||!canBuy(p)) return; run.bank-=p; growNow(); run.grid=null; buildReels(); confetti(1.5); bought('The machine is now '+run.cols+'×'+run.rows); }; gb.appendChild(b); }
  const el=$('store-charms'); el.innerHTML=''; fitCards(el,s.stock.length||1);
  if(!s.stock.length) el.innerHTML='<div class="ccard sold">SOLD OUT. Restock below.</div>';
  s.stock.forEach((o,i)=>{
    const p=storePrice('charm',o), card=charmCard(o,'💰 '+fmt(p)), id=offId(o); if(!canBuy(p)){ card.classList.add('poor'); card.disabled=true; }
    card.onclick=()=>{ if(!canBuy(p)) return; run.bank-=p; s.buys++; s.stock.splice(i,1); const was=roundSpins(), fused=takeCharm(o);
      if(inPlay) run.spinsLeft+=Math.max(0,roundSpins()-was);           // spin charms bought mid-round count straight away
      bought('Bought '+CHARMS[id].e+' '+CHARMS[id].name); announce(fused); };
    el.appendChild(card); });
  const su=$('store-super'); su.innerHTML='';
  SUPER_ORDER.forEach(sym=>{ const S=SUPER[sym], why=superOpen(sym), p=storePrice('super',sym), b=document.createElement('button');
    b.className='superbtn'+(why==='OWNED'?' own':'')+(sym==='ATOM'?' big':''); b.disabled=!!why||!canBuy(p);
    b.innerHTML='<span class="ce">'+SY[sym].base+'<u>→</u>'+S.e+'</span><span><b>'+S.name+'</b> worth ×2<br>'+S.power+'</span><span class="pr">'+(why||fmt(p))+'</span>';
    b.onclick=()=>{ if(b.disabled||!canBuy(p)) return; const had=Object.keys(run.sup).length; run.bank-=p; s.supers++; goSuper(sym); buildReels(); confetti(1.5); vib([40,40,90]); toast(SY[sym].base+' is now '+S.e+' '+S.name+'. '+S.power,true);
      if(sym!=='ATOM'&&had===NUKE_NEEDS-1) toast('☣️ The Nuke is unlocked. Buy it in the store',true); sfx('next'); save(); refreshControls(); renderStore(); };
    su.appendChild(b); });
  const o=$('store-odds'); o.innerHTML='';
  ORDER.forEach(sym=>{
    const p=storePrice('boost',sym), b=document.createElement('button'); b.className='oddsbtn'; b.disabled=!canBuy(p); b.title=SY[sym].does;
    b.innerHTML='<span class="ce">'+SY[sym].e+(isShroomed(sym)?'<sub>🍄</sub>':'')+'</span><span>'+pctTxt(symChance(sym))+'<br><i>→ '+pctTxt(symChance(sym,1))+'</i></span><span class="pr">'+fmt(p)+'</span>';
    b.onclick=()=>{ if(!canBuy(p)) return; run.bank-=p; s.boosts++; addBoost(sym,1); bought(SY[sym].e+' now lands '+pctTxt(symChance(sym))+' of the time'); };
    o.appendChild(b); });
  $('store-close').textContent = inPlay ? 'BACK TO THE MACHINE' : 'BACK TO YOUR PICKS';
  const row=$('store-row'), row2=$('store-spins'); row.innerHTML=row2.innerHTML='';
  shopBtn(row,'🔄 Restock charms',storePrice('restock'),false,()=>{ s.restocks++; s.stock=rollDraft(stockCount()); bought('Fresh stock'); });
  shopBtn(row2,inPlay?'⏱️ +3 spins now':'⏱️ +3 spins next round',storePrice('spins'),false,()=>{ s.spins++; if(inPlay) run.spinsLeft+=3; else run.shop.bonus+=3; bought('+3 spins'+(inPlay?'':' next round')); });
}

function nextRound(){
  const s=run.shop; if(run.phase!=='shop' || !s) return;
  const looked=!!peek; if(peek){ const go=peek.go; peek=null; go(); }
  const need=shopNeed(); if(need){ if(looked){ stepOn(); save(); renderShop(); sfx('hit'); return; } shopStep=need.includes('CHARM')?'charm':need.includes('CALL')?'call':need.includes('PART')?'part':'poison'; renderShop(); return; }   // take you to what is missing
  const legs0=Object.keys(run.leg); takeCharm(s.selected); let msg='Locked in '+CHARMS[offId(s.selected)].name;
  if(s.call){ const o=s.call[s.callSel], had=activePairs(), mix0=theMix(), slot=s.callSlot, got=takeCall(o,slot); if(slot&&WORK[slot][o.c]) toast('🎨 '+CALLERS[o.c].name+' built the '+WORK[slot][o.c][0].replace(/^The /,'')); if(theMix()&&theMix()!==mix0){ const M=MIXES[theMix()]; toast(M.e+' '+M.name.toUpperCase()+': '+M.desc); confetti(1.5); } msg='📞 '+(o.c?CALLERS[o.c].name+' is now level '+lvl(o.c):'Gift')+(got?'. '+got:'');
    activePairs().filter(k=>had.indexOf(k)<0).forEach(k=>{ toast(PAIRS[k].e+' '+PAIRS[k].name.toUpperCase()+' unlocked: '+PAIRS[k].desc); confetti(2); }); }
  if(s.poison&&s.poisonSel!=='none'){ POISONS[s.poisonSel].go(run.px); (run.px.list=run.px.list||[]).push(s.poisonSel); }
  run.bank=Math.min(run.bank,carryCap());
  if(!s.starter){ run.round++; run.er++; }
  const up=!s.starter && cabTier(run.round)>cabTier(run.round-1);
  run.shop=null; startRound(); run.spinsLeft+=s.bonus;
  if(run.bank<1 && !freeNow()){ run.bank=5*betOptions(run.er)[0]; msg='Broke. Mr. House fronts you '+run.bank+' caps'; }
  toast(msg); sfx('hit'); closeAll(); announce(Object.keys(run.leg).filter(k=>legs0.indexOf(k)<0)); saveBest(); settle();
  if(up){ toast('✨ CABINET UPGRADE: '+CABS[cabTier(run.round)].name); confetti(1.6); sfx('next'); const c=document.querySelector('.cabinet'); c.classList.remove('upgrade'); void c.offsetWidth; c.classList.add('upgrade'); }
}


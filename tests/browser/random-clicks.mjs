import {launch,build,page,GAME,ROOT,OUT} from '../lib.mjs'; build(GAME,'monkey.html'); const b=await launch(); const tot={}; const issues={}; const note=(k,x)=>{(issues[k]=issues[k]||new Set()).add(String(x).slice(0,160))};
const secs=+process.argv[2]||40;
await Promise.all([0,1].map(async w=>{const p=await page(b,'monkey.html',w?{width:390,height:844}:{width:1366,height:768}); const T=Date.now(); let reloads=0;
 while(Date.now()-T<secs*1000){
  const r=await p.evaluate(()=>new Promise(res=>{const t0=performance.now(),is=[],n={};let idleSince=performance.now(),last='';const E=__t.ev;
   if(!E('typeof __deep!=="undefined"'))0;
   const iv=setInterval(()=>{const r=__t.run;
     const txt=document.body.innerText;const m=txt.match(/.{0,30}(NaN|undefined|\[object|Infinity|null).{0,20}/);if(m&&!/Infinity Mirror/.test(m[0]))is.push(['bad text',m[0]]);
     if(!Number.isFinite(r.bank)||r.bank<0||!Number.isInteger(r.bank))is.push(['bank',r.bank]);
     const sig=[r.phase,r.round,r.spinsLeft,r.bank,__t.busy,r.don,JSON.stringify(r.shop&&[r.shop.selected,r.shop.callSel,r.shop.poisonSel])].join();if(sig!==last){last=sig;idleSince=performance.now()}else if(performance.now()-idleSince>12000){is.push(['stuck',sig]);idleSince=performance.now()}
     if(performance.now()-t0>7000){clearInterval(iv);res({is,n,round:r.round,phase:r.phase});return}
     if(Math.random()<.02&&r.phase==='play'&&!__t.busy){r.round=r.er=8+Math.random()*12|0;r.quota=E('quotaFor(run.er)');r.bank=Math.round(r.quota*(Math.random()*30));E('CALLER_IDS').forEach(k=>{if(Math.random()<.5)r.callers[k]=1+Math.random()*5|0});E('CHARM_IDS').forEach(k=>{if(Math.random()<.3)r.charms[k]=1+Math.random()*3|0});r.melt=Math.random()*101|0;E('SUPER_ORDER').forEach(k=>{if(Math.random()<.3)r.sup[k]=1});E('ARTISTS').forEach(k=>E('SLOT_IDS').forEach(s=>{if(Math.random()<.4){(r.art[k]=r.art[k]||{})[s]=1;r.paint[s]=k}}));E('buildReels()');E('rebuildStrips()');E('settle()');n.jumps=(n.jumps||0)+1}
     const sc=document.querySelector('.scrim.on')||document.querySelector('.wrap');
     const els=[...sc.querySelectorAll('button:not(:disabled),.ccard,.callcard,.charm-chip,.mpill,.cell')].filter(e=>e.offsetParent&&!['full-btn','fs-btn'].includes(e.id));if(!els.length)return;
     const w=e=>e.id==='lever'?14:e.id==='cash-btn'?5:e.id==='next-round-btn'?6:e.id==='reset-btn'?.05:e.classList.contains('cell')?.2:/mini/.test(e.className)?.3:1;let t=els.reduce((a,e)=>a+w(e),0)*Math.random(),e;for(e of els){t-=w(e);if(t<=0)break}
     if(e.id==='hp-collect'&&!E('hpDone'))return;n[e.id||e.className.split(' ')[0]]=(n[e.id||e.className.split(' ')[0]]||0)+1;try{e.click()}catch(x){is.push(['throw',x.message])}},35)}).catch(e=>({is:[['eval',e.message]],n:{}})));
  r.is.forEach(x=>note(x[0],x[1]));for(const k in r.n)tot[k]=(tot[k]||0)+r.n[k];
  const a=await p.evaluate(()=>localStorage.mrhouse_lucky38_v1);await p.reload();await p.waitForTimeout(150);reloads++;const c=await p.evaluate(()=>JSON.stringify(__t.run));
  const A=JSON.parse(a||'{}'),C=JSON.parse(c);for(const k of ['round','burns','totalWon'])if(A.phase&&A.phase!=='title'&&A[k]!==C[k])note('reload changed '+k,A[k]+'->'+C[k]+' '+A.phase);
 }
 p.errs.forEach(e=>note('page error',e));tot.reloads=(tot.reloads||0)+reloads;}));
console.log(JSON.stringify(tot));for(const k in issues)console.log('ISSUE',k,[...issues[k]].slice(0,5).join(' || '));if(!Object.keys(issues).length)console.log('NO ISSUES');await b.close();

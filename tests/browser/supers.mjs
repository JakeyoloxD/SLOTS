import {launch,build,page,GAME,ROOT,OUT} from '../lib.mjs'; build(GAME,'sup.html'); const b=await launch(); const mode='all';
const mk=async(w,h)=>{const p=await page(b,'sup.html',{width:w,height:h});await p.evaluate(()=>{window.__v=[];try{Object.defineProperty(navigator,'vibrate',{value:x=>{__v.push(x);return true},configurable:true})}catch(e){}});await p.click('#start-btn');await p.click('.ccard');await p.click('#next-round-btn');return p};
const K=['CHERRY','BELL','ACE','CAPS','DIAMOND','ROBOT','ATOM'];
let p=await mk(1280,900);
for(const k of K){await p.evaluate(k=>{Object.assign(__t.run,{charms:{overclock:3,mulligan:1,echo_call:2,shrooms:1},fin:{overclock:{gold:1}},leg:{},callers:{reactor:2,banker:1},sup:{[k]:1},bank:900,quota:1e9,spinsLeft:20,bet:2,melt:0,round:9,er:9,shroomed:[],locks:[],nukes:0});__t.ev(`rollGrid=()=>Array.from({length:run.cols},()=>Array(run.rows).fill('${k}'))`);__t.ev('react=g=>({steps:[],mutations:0})');__t.ev('lastJack=-1e9');__t.ev('rebuildStrips()');__t.ev('buildReels()');__t.ev('settle()')},k);
 await p.click('#lever');await p.waitForSelector('#scrim-handpay.on',{timeout:25000});const t0=Date.now();const vibs=()=>p.evaluate(()=>__v.length);
 if(k==='ATOM'){for(const [i,ms] of [[0,500],[1,1250],[2,1300],[3,1900],[4,1400]]){await p.waitForTimeout(ms);await p.screenshot({path:`n${i}.png`});}}else{await p.waitForTimeout(1500);await p.screenshot({path:`t_${k}.png`});}
 await p.waitForFunction(()=>!__t.busy,null,{timeout:20000});const s=await p.evaluate(()=>({sup:__t.run.sup,nukes:__t.run.nukes,charms:__t.run.charms,callers:__t.run.callers,fin:__t.run.fin,bank:__t.run.bank,saved:JSON.parse(localStorage.mrhouse_lucky38_v1).bank,cell:document.querySelector('.cell').textContent}));
 console.log(k,'lasted',Date.now()-t0+'ms vib',await vibs(),k==='ATOM'?JSON.stringify(s):'bank ok '+(s.bank===s.saved));}
console.log('errs',p.errs);await b.close();

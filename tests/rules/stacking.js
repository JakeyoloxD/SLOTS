const E=require('../eng.js'),ev=E.ev;const K={A:'ATOM',R:'ROBOT',D:'DIAMOND',C:'CAPS',S:'ACE',B:'BELL',H:'CHERRY'};const G=(...rows)=>[...rows[0]].map((_,c)=>rows.map(r=>K[r[c]]));
let bad=0;const ck=(t,ok,x='')=>{if(!ok){bad++;console.log('FAIL',t,x)}};
const grids=[G('RRRBH','BHSBC','HSDCD'),G('BHSBC','RRRBH','HSDCD'),G('RRRRR','BHSBC','HSDCD'),G('RRRBH','SSSCD','DDDCB'),G('RRRBR','BHSBC','RSDCR'),G('HHHBS','SBSRC','BSBCB'),G('AAABH','SHSBC','HSBCB'),G('CSCBH','SCSBD','HSDDB'),G('CSCBH','SCSBC','HSDDB'),G('DDDBH','SHSBC','HSBCB')];
const st=(id,n,fin)=>{const r=ev('freshRun()');E.setRun(r);Object.assign(r,{quota:1e9,bank:1,spinNo:21,streak:3,spinsLeft:1});r.charms[id]=n;if(fin)r.fin[id]=fin;ev('rebuildStrips()');return r};
const probe=(id,n,fin)=>{const out=[];for(const g of grids){global.g=g;st(id,n,fin);out.push(ev('score')(g,1000,{}).win)}st(id,n,fin);const s=ev('rebuildStrips()');
 return {score:out,spins:ev('roundSpins()'),luck:ev('luckLevel()'),int:+ev('interestRate()').toFixed(3),ins:ev('insuranceLeft()'),roller:ev('rollerPay()'),top:ev('allBets()').slice(-1)[0],strip:JSON.stringify(s),mull:ev("stk('"+id+"')")}};
for(const id in ev('CHARMS')){const a=[1,2,3,4].map(n=>probe(id,n));const gh=probe(id,1,{ghost:1}),gl=probe(id,1,{glass:1});
 ck(id+' ghost = 2 copies',JSON.stringify(gh)===JSON.stringify(a[1]));ck(id+' glass = 3 copies',JSON.stringify(gl)===JSON.stringify(a[2]));
 const keys=Object.keys(a[0]).filter(k=>k!=='mull');const grow=[1,2,3].map(i=>keys.some(k=>JSON.stringify(a[i][k])!==JSON.stringify(a[i-1][k])));
 const j=a[0].score.map((v,i)=>i).sort((x,y)=>a[3].score[y]/Math.max(1,a[0].score[y])-a[3].score[x]/Math.max(1,a[0].score[x]))[0];
 console.log(id.padEnd(14),grow.every(Boolean)?'stacks':'NO CHANGE at copy '+grow.map((x,i)=>x?'':i+2).filter(Boolean),'best grid',a.map(x=>x.score[j]).join(' '));}
console.log('bad',bad);

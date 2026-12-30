const E=require('../eng.js'),ev=E.ev;const K={A:'ATOM',R:'ROBOT',D:'DIAMOND',C:'CAPS',S:'ACE',B:'BELL',H:'CHERRY'};const G=(...rows)=>[...rows[0]].map((_,c)=>rows.map(r=>K[r[c]]));
let n=0,bad=0;const ck=(t,a,b)=>{n++;if(Math.abs(a-b)>Math.abs(b)*.002+1e-9){bad++;console.log('FAIL',t,'real',a,'card says',b)}};let r;
const mk=(id,k,o={})=>{r=ev('freshRun()');E.setRun(r);Object.assign(r,{quota:1e9,bank:1},o);if(id&&k)r.charms[id]=k;ev('rebuildStrips()')};
const L=G('RRRBH','BHSBC','HSDCD'),M=G('BHSBC','RRRBH','HSDCD'),W=G('RRRBH','SSSCD','DDDCB');const pay=(g)=>{global.g=g;return ev('score')(g,1e6,{}).win};const txt=(id,k)=>ev('STACK')[id](k),num=s=>+s.replace(/[^0-9.]/g,'').replace(/^\./,'')||0,mul=s=>{let m=s.match(/×([\d.,KMB]+)/);if(m)return +m[1].replace(/,/g,'');m=s.match(/\+(\d+)%/);return m?1+m[1]/100:1+ +s.match(/\+(\d+)/)[1]};
const mults={power_surge:[L,{spinNo:3}],lucky_seven:[L,{spinNo:7}],last_call:[L,{spinsLeft:0}],middle_man:[M],loner:[L],full_house:[W],corner_store:[G('RRRBR','BHSBC','RSDCR')],big_shapes:[G('RRRRR','BHSBC','HSDCD')],lucky_cat:[W]};
for(let k=1;k<=6;k++){for(const id in mults){const [g,o]=mults[id];mk(null,0,o);const a=pay(g);mk(id,k,o);ck(id+k,pay(g)/a,mul(txt(id,k)))}
 mk();const a=pay(L);for(const id of ['overclock']){mk(id,k);ck(id+k,pay(L)/a-1,num(txt(id,k)))}mk('snowball',k,{streak:1});ck('snowball'+k,pay(L)/a-1,parseInt(txt('snowball',k).slice(1)));mk('holy_pattern',k);ck('holy'+k,pay(L)/a-1,num(txt('holy_pattern',k)));mk('echo_call',k);ck('echo'+k,pay(L)/a-1,parseInt(txt('echo_call',k).slice(1)));
 mk('high_roller',k);ck('roller'+k,(pay(L)/a-1)*100,parseInt(txt('high_roller',k).slice(1)));
 mk();const s4=pay(G('CCCBH','SHSBD','HSDRB'));mk('scatter_caps',k);ck('cash'+k,pay(G('CCCBH','SHSBD','HSDRB'))/s4,mul(txt('scatter_caps',k)));
 mk('four_leaf',k);ck('leaf',ev('luckLevel()'),num(txt('four_leaf',k)));mk('rabbit_foot',k);ck('foot',ev('luckLevel()'),num(txt('rabbit_foot',k)));
 mk('deadline',k);ck('deadline',ev('roundSpins()')-10,num(txt('deadline',k)));mk('interest',k);ck('interest',ev('interestRate()')*100,num(txt('interest',k)));mk('insurance',k);ck('insurance',ev('insuranceLeft()'),num(txt('insurance',k)));mk('comp',k);let c=0;r.phase='play';while(ev('freeNow()')&&c<50){r.freeUsed++;c++}ck('comp',c,num(txt('comp',k)));
 mk('atom_surplus',k);ck('surplus',ev('rebuildStrips()').ATOM-2,parseInt(txt('atom_surplus',k).slice(1)));mk('loaded',k);const q=ev('rebuildStrips()');ck('loaded',q.ROBOT-3,num(txt('loaded',k)));ck('loaded2',6-q.BELL,Math.min(6,k));
 mk('shrooms',k);const b0=ev("symVal('ROBOT',0)");pay(W);ck('shrooms',ev("symVal('ROBOT',0)")/b0,mul(txt('shrooms',k)));
 mk('pentacle',k);const g5=G('RRRRR','RRRRR','RRRRR');pay(g5);ck('pentacle',2*r._pentacle,num(txt('pentacle',k)));
 mk('securitron',k);r.fed=0;let bites=0;for(let i=0;i<400;i++){const x=ev('doSpin(1)');x.steps.filter(s=>s.fx==='robot').forEach(s=>bites+=s.cells.length)}ck('securitron',r.fed/bites,num(txt('securitron',k)));
 mk('atom_infusion',k);ck('atom value',ev("symVal('ATOM',0)")/5,mul(txt('atom_infusion',k)));mk('cherry_bomb',k);ck('cherry value',(ev("symVal('CHERRY',0)")/ev('cherryBunch(0)'))-1,+txt('cherry_bomb',k).match(/\+(\d+) value/)[1]);
 mk();const d0=ev("symVal('DIAMOND',0)");mk('diamond_cut',k);const dn=ev('rebuildStrips()').DIAMOND;ck('diamond',ev("symVal('DIAMOND',0)")/d0/(4/dn),mul(txt('diamond_cut',k)));
}
// finishes together with real copies
for(const [f,w] of [['ghost',2],['glass',3]])for(const id in ev('CHARMS')){for(let c=1;c<=3;c++)for(let k=1;k<=c;k++){mk(id,c);r.fin[id]={[f]:k};const m=ev('CHARMS')[id].max||99;ck(id+' '+f,ev('stk')(id),Math.min(m,c+k*(w-1)))}}
// callers, perma + new levels, poisons, gifts, overkill, burns
for(const id of ev('CALLER_IDS')){mk();r.perma[id]=3;r.callers[id]=2;ck('perma+level '+id,ev('lvl')(id),5)}
mk();ev('POISONS').crack.go(r.px);ev('POISONS').rust.go(r.px);ev('POISONS').skulls.go(r.px);r.over=2;r.burns=1;r.inferno=1;{const v=pay(M);r.px.pay=1;r.over=0;r.burns=0;r.px.broken=[];ck('poison x overkill x burn',v/pay(M),4.1+.5)}
mk();ev('POISONS').shark.go(r.px);ev('POISONS').shark.go(r.px);{const q=ev('quotaFor(5)');r.px=ev('freshPx()');ck('two sharks',q/ev('quotaFor(5)'),1.96)}
console.log('stack checks',n,'failed',bad);

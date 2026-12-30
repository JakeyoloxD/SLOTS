const E=require('../eng.js'),ev=E.ev;let bad=0,n=0;const ck=(t,ok,x='')=>{n++;if(!ok){bad++;console.log('FAIL',t,x)}};
const K={A:'ATOM',R:'ROBOT',D:'DIAMOND',C:'CAPS',S:'ACE',B:'BELL',H:'CHERRY',x:'ASH',k:'SKULL'};
const G=(...rows)=>[...rows[0]].map((_,c)=>rows.map(r=>K[r[c]]));
let run;const mk=(o={})=>{run=ev('freshRun()');Object.assign(run,{bank:1,quota:1e9,bet:3},o);run.px=Object.assign({pay:1,broken:[]},o.px||{});E.setRun(run);ev('rebuildStrips()');return run};
const sc=(g,bet=1000,o={})=>{global.__g=g;return ev('score')(g,bet,o)};
const near=(a,b)=>Math.abs(a-b)<=Math.max(2,Math.abs(b)*1e-6);
const L=G('RRRBH','BHSBC','HSDCD'), L2=G('RRRBH','SHSBC','DDDCB'), NO=G('RHRBH','BHSBC','HSDCD');
const V=3500; // robot 3.5 x1 x1000
const T=(name,o,g,want,bet,so)=>{mk(o);const r=sc(g,bet,so);ck(name,near(r.win,want),r.win+' want '+want);return r};
T('line',{},L,V);T('no win',{},NO,0);
const c=(id,k=1)=>({charms:{[id]:k}});
T('overclock x2',c('overclock',2),L,V*7);T('snowball',{...c('snowball',2),streak:3},L,V*13);
T('surge on 3',{...c('power_surge'),spinNo:3},L,V*7);T('surge off',{...c('power_surge'),spinNo:4},L,V);T('surge x2',{...c('power_surge',2),spinNo:6},L,V*13);
T('seven',{...c('lucky_seven'),spinNo:14},L,V*16);T('seven off',{...c('lucky_seven'),spinNo:13},L,V);
T('last call',{...c('last_call'),spinsLeft:2},L,V*7);T('last call off',{...c('last_call'),spinsLeft:3},L,V);
T('middle miss',c('middle_man'),L,0);T('middle hit',c('middle_man'),G('BHSBC','RRRBH','HSDCD'),V*6);
T('loner',c('loner'),L,V*7);T('loner off',c('loner'),L2,V+2500);
T('full house',c('full_house'),G('RRRBH','SSSCD','DDDCB'),(3500+1300+2500)*6);
T('corner',c('corner_store'),G('RRRBR','BHSBC','RSDCR'),V*13);
T('holy x2',c('holy_pattern',2),L,V*11);T('echo x2',c('echo_call',2),L,V*3);T('big',c('big_shapes'),G('RRRRR','BHSBC','HSDCD'),V*3*2);T('big ignores 3',c('big_shapes'),L,V);
T('high roller x2',c('high_roller',2),L,V*1.5);T('lucky cat',c('lucky_cat'),G('RRRBH','SSSCD','DDDCB'),7300*4);
T('diamond base',{},G('DDDBH','SHSBC','HSBCB'),2500);T('diamond cut',c('diamond_cut'),G('DDDBH','SHSBC','HSBCB'),2500*1.5*4/3);
T('atom inf',c('atom_infusion',2),G('AAABH','SHSBC','HSBCB'),5000*2);
T('cherry 5',{},G('HHHBS','SBSHC','BSBCH'),1000*2*2);T('cherry bomb',c('cherry_bomb'),G('HHHBS','SBSRC','BSBCB'),2000*2);
T('5 loose caps pay nothing',{},G('CSCBH','SCSBC','HCDDB'),0);T('cash machine',c('scatter_caps'),G('CCCBH','SHSBD','HSDRB'),3200);{mk({charms:{scatter_caps:1}});ev('afterMath')(sc(G('CCCBH','SHSBD','HSDRB')),false);ck('cash bar',run.melt===3+1+12,run.melt)}
T('bell rings',{},G('BBBSC','RRRDH','SHDSD'),1000+3500*1.5);
T('ghost=2',{charms:{overclock:1},fin:{overclock:{ghost:1}}},L,V*7);T('glass=3',{charms:{overclock:1},fin:{overclock:{glass:1}}},L,V*10);T('gold +15%',{charms:{overclock:1},fin:{overclock:{gold:1}}},L,V*4*1.15);
T('poison pay',{px:{pay:2}},L,V*2);T('overkill +50%',{over:2},L,V*1.5);T('inferno multiplies the lot',{inferno:42,...c('overclock')},L,V*4*42);T('no inferno, no change',{inferno:1},L,V);T('all bonuses add',{px:{pay:3},over:2,burns:1,nukes:1,seven:1,leg:{supernova:1,infinity:1}},L,V*(3+.5+1+.5+2+1));T('supernova',{leg:{supernova:1}},L,V*3);T('infinity',{leg:{infinity:1}},L,V*2);
T('cathedral',{...c('holy_pattern'),leg:{cathedral:1}},G('RRRRR','BHSBC','HSDCD'),V*3*3*6);
T('heat',{callers:{arsonist:2},heat:3},L,V*(1+.4*3)*1);
run=mk({callers:{arsonist:2}});ck('arson small bet',near(sc(L,1).win,Math.round(3.5*.75)));
T('banker',{callers:{banker:2},bank:4e9},L,V*(1+.3*2));
{let a=0,N=4000;for(let i=0;i<N;i++){mk({callers:{mechanic:4}});a+=sc(L).win}ck('mechanic single+arc avg',Math.abs(a/N/V-.7*1.4)<.05,a/N/V);}
{mk({callers:{freezer:5}});run.locks=[{c:0,r:0,s:'ROBOT',left:3}];ck('shatter x2',near(sc(L).win,V*2));ck('spins -2',ev('roundSpins()')===8);}
{mk({callers:{banker:3,reactor:3},bank:2e9});const x=sc(G('AAABH','SHSBC','HSBCB'));ck('dirty bomb',near(x.win,5000*(1+1.5)*2*(1+.45*1)),x.win);}
{mk({callers:{mechanic:3,reactor:3}});const x=sc(NO,1000,{mut:4});ck('fusion core no win',x.win===0);let m=0;for(let i=0;i<200;i++){const y=sc(L,1000,{mut:4});m=y.stages.find(s=>s.e==='🔆').mul}ck('fusion core',near(m,1.2));}
{mk({callers:{freezer:3,mechanic:3}});run.locks=[{c:0,r:0,s:'ROBOT',left:3}];ck('superconductor',sc(L).wins.some(w=>w.kind==='arc'));}
{mk({callers:{arsonist:3,freezer:3}});ev('afterMath')({win:0,comboCount:0,wins:[]},false);ck('steam',run.heat===2);ev('afterMath')({win:5,comboCount:1,wins:[]},false);ck('heat resets',run.heat===0&&run.melt===4&&run.streak===1);}
{mk({callers:{banker:3,freezer:3}});ck('cold storage',near(ev('interestRate()')*100,30));}
{mk({callers:{freezer:3,reactor:3}});ck('cold fusion',ev('lockLife()')===5);}
{mk({charms:{shrooms:1,pentacle:1}});sc(G('RRRBH','SSSCD','DDDCB'));ck('shrooms',run._shrooms===1&&run._pentacle===0);ck('shroom doubles',near(sc(L).win,V*2));{const q=ev('rebuildStrips()');ck('worst turned',run.shroomed.length===1&&q[run.shroomed[0]]===0&&q.SHROOM===6,JSON.stringify(run.shroomed))}{mk({charms:{shrooms:3}});sc(G('RRRBH','SSSCD','DDDCB'));ck('2 max',run.shroomed.length===2&&ev('rebuildStrips()').SHROOM===12,JSON.stringify(run.shroomed))}}
{for(const [L_,want] of [[{four_leaf:1},2],[{rabbit_foot:9},7]]){mk({charms:L_});let eq=0;ck('luck cap '+want,Math.min(ev('luckLevel()'),ev('luckCap()'))===want);}mk({charms:{rabbit_foot:3},leg:{loaded_god:1}});ck('fix cap',ev('luckCap()')===11);}
{mk({charms:{mirror:2}});let ok=true;for(let i=0;i<50;i++){const g=ev('rollGrid()');if(g[4].join()!==g[0].join()||g[3].join()!==g[1].join())ok=false}ck('mirror',ok);}
{mk({});run.locks=[{c:2,r:1,s:'DIAMOND',left:3}];let ok=true;for(let i=0;i<300;i++){const r=ev('doSpin(1)');if(r.grid[2][1]!=='DIAMOND')ok=false}ck('locks hold through reactions',ok);}
{mk({px:{pay:1,broken:[[1,1]]}});let ok=true;for(let i=0;i<300;i++){const r=ev('doSpin(1)');if(r.grid[1][1]!=='BROKEN'||r.wins.some(w=>w.kind==='line'&&w.cells.some(m=>m.reel===1&&m.row===1)))ok=false}ck('broken cell never pays',ok);}
{mk({charms:{cherry_bomb:2,securitron:2}});ck('fusion',ev('checkFusions()')[0]==='juicer');let ok=true;for(let i=0;i<300;i++){const g=ev('rollGrid()'),r=ev('react')(g);r.steps.filter(s=>s.fx==='robot').forEach(s=>s.cells.forEach(x=>{if(x.s!=='ROBOT')ok=false}))}ck('juicer',ok&&run.fed>0);}
for(const [k,p] of Object.entries(ev('POISONS'))){mk({px:{pay:1,broken:[]}});const a=JSON.stringify([run.px,run.valx]);p.go(run.px);ck('poison '+k,JSON.stringify([run.px,run.valx])!==a);ev('rebuildStrips()')}
for(const k in ev('GIFTS')){mk({phase:'shop',shop:{}});const a=JSON.stringify(run);ev('GIFTS["'+k+'"].go()');ck('gift '+k,JSON.stringify(run)!==a)}
{mk({px:{pay:1,skull:3,broken:[]}});let k=0,N=20000;for(let i=0;i<N;i++)ev('rollGrid()').forEach(c=>c.forEach(x=>{if(x==='SKULL')k++}));ck('skull odds',Math.abs(k/N/15-3/33)<.004);}
{mk({charms:{overclock:3},roundWon:5e12,quota:1e9});const g=ev('overkill()');ck('overkill 3 prizes',g.length===3&&run.over===1&&Object.keys(run.leg).length===1&&run.fin.overclock&&run.anger===1,JSON.stringify(g));}
{mk({callers:{reactor:4,banker:2},charms:{overclock:5},grown:2,cols:6,rows:4,over:3,er:9,anger:50,px:{pay:9,broken:[[0,0]],debt:3}});ev("burnDown('reactor')");ck('burn',run.perma.reactor===4&&!run.callers.banker&&!Object.keys(run.charms).length&&run.cols===6&&run.over===3&&run.burns===1&&run.px.pay===1&&run.anger===1&&ev('lvl')('reactor')===4&&ev('burnAt()')===6);}
{mk({});let w=0,h=0,mx=0,N=3e5;for(let i=0;i<N;i++){const r=ev('doStakes(1000)');w+=r.win;if(r.win)h++;if(r.win&&r.win<2000)ck('hs line >=2x',false)}console.log('high stakes hit',(h/N*100).toFixed(1)+'%','return',(w/N/1000).toFixed(3));}
for(const d of [[5,3],[5,4],[6,4],[6,5]]){const P=ev('patternsFor')(...d);const s=new Set(P.map(p=>p.mask));ck('dupe shapes '+d,s.size===P.length,P.length-s.size);P.forEach(p=>ck('cells in grid',p.cells.every(m=>m.reel<d[0]&&m.row<d[1])))}
{let ok=true;for(let i=0;i<20000;i++){mk({charms:{overclock:2,holy_pattern:1,echo_call:1,rabbit_foot:2,power_surge:1},callers:{mechanic:5,reactor:3},spinNo:3});const r=ev('doSpin(25)');if(!Number.isFinite(r.win)||!Number.isInteger(r.win))ok=false;if(r.wins.length){const t=r.base*r.stages[r.stages.length-1].cum;if(Math.abs(t-r.win)>r.wins.length*1.01)ok=false}}ck('stage maths = payout',ok);}

// ---- super symbols
const S=(k,o={})=>({...o,sup:{[k]:1}});
T('chilli from 3',S('CHERRY'),G('HHHBS','SBSRC','BSBCB'),1000*2*2);T('chilli text matches: 2 is nothing',S('CHERRY'),G('HRRRS','SBHBC','BSBCB'),V);
T('spark +100%',S('BELL'),G('BBBSC','RRRDH','SHDSD'),2000+3500*2);T('hearts x2',S('ACE'),G('SSSRC','RBHDH','BHDCD'),2600);T('coin x2',S('CAPS'),G('CCCBH','SHSBD','HSDRB'),3200);
mk(S('CAPS'));ev('afterMath')(sc(G('CCCBH','SHSBD','HSDRB')),false);ck('coin bar x2',run.melt===16,run.melt);
T('crystal ball rarity',{...S('DIAMOND'),boost:{DIAMOND:8}},G('DDDBH','SHSBC','HSBCB'),2500*2*2);T('bomb x2',S('ROBOT'),L,V*2);T('nuke symbol x2',S('ATOM'),G('AAABH','SHSBC','HSBCB'),10000);
{mk({});const a=sc(G('AAAAA','AAAAA','AAAAA')).win;mk(S('ATOM'));const r=sc(G('AAAAA','AAAAA','AAAAA')),j=r.wins.find(w=>w.label==='JACKPOT');ck('nuke pays 5x jackpot',near(j.caps,5000*2*10*5),j.caps);ck('isNuke',ev('isNuke')(r));mk({});ck('plain is not a nuke',!ev('isNuke')(sc(G('AAAAA','AAAAA','AAAAA'))));mk(S('ROBOT'));ck('bomb grid is not a nuke',!ev('isNuke')(sc(G('RRRRR','RRRRR','RRRRR'))));}
{mk(S('ACE'));let c=0,n2=0;for(let i=0;i<30000;i++){const g=ev('rollGrid()'),b=g.map(x=>x.slice());run.sup={ACE:1};ev('react')(g);if(b[1][0]==='ACE'&&b[0][0]!=='ACE'){n2++;if(g[1][0]!=='ACE')c++}}ck('hearts copy half the time',Math.abs(c/n2-.5)<.09,(c/n2).toFixed(2));}
{mk(S('ATOM'));let a=0,m=0;for(let i=0;i<4000;i++){const g=G('BHDBC','HBADH','DHBDC');const r=ev('react')(g);a++;m+=r.mutations}ck('nuke symbol always mutates',m===a,m/a);}
{mk(S('ROBOT'));let bl=0;for(let i=0;i<4000;i++){const g=G('BHDBC','HBRDH','DHBDC');const f0=run.fed;ev('react')(g);bl+=g.flat().filter(x=>x==='ROBOT').length-1;ck('bombs feed',run.fed-f0===g.flat().filter(x=>x==='ROBOT').length-1)}ck('blast odds',Math.abs(bl/4000/8-.12)<.02,(bl/4000/8).toFixed(3));}
{let okN=true,okL=true,okF=true,same=0;for(let i=0;i<400;i++){mk({sup:{ATOM:1,ROBOT:1},charms:{overclock:4,mirror:1,rabbit_foot:2},fin:{overclock:{gold:2},rabbit_foot:{glass:1}},leg:{supernova:1},callers:{reactor:4,banker:2},perma:{freezer:3},boost:{ATOM:5,BELL:1},round:12});ev('fallout')(500);
 const n3=Object.values(run.charms).reduce((a,b)=>a+b,0),fn=Object.values(run.fin).flatMap(x=>Object.values(x)).reduce((a,b)=>a+b,0);if(n3!==7)okN=false;if(fn!==3)okF=false;if(Object.values(run.callers).sort().join()!=='2,4'||run.perma.freezer!==3)okL=false;if(run.charms.overclock===4)same++;for(const id in run.fin)if(Object.values(run.fin[id]).reduce((a,b)=>a+b,0)>run.charms[id])okF=false}
 ck('fallout keeps 7 charms',okN);ck('fallout keeps finishes',okF);ck('fallout keeps caller levels, spares burned-in one',okL);ck('fallout really scrambles',same<5,same);ck('atom back to normal',!run.sup.ATOM&&run.sup.ROBOT===1&&run.boost.ATOM===0&&run.boost.BELL===1);ck('x2 forever',near(ev('foreverMult()')-(run.leg.supernova?2:0)-(run.leg.infinity?1:0),2));
 run.phase='play';run.store={supers:0};ev('SUPER_ORDER').slice(0,3).forEach(k=>run.sup[k]=1);ck('cooldown',/cooling/.test(ev("superOpen('ATOM')")),ev("superOpen('ATOM')"));run.round=16;ck('then open',ev("superOpen('ATOM')")==='');delete run.sup.CHERRY;delete run.sup.ROBOT;ck('needs three',/1 more/.test(ev("superOpen('ATOM')")));run.store.supers=1;ck('a second one is fine',ev("superOpen('CAPS')")==='');run.store.supers=2;ck('two a round',ev("superOpen('CAPS')")==='2 a round');}
{mk({roundWon:1e12,nukeWon:1e12,quota:1e6});ev('overkill()');ck('nuke does not anger',run.anger===1);mk({roundWon:1e12,quota:1e6});ev('overkill()');const q0=ev('quotaFor(12)');run.anger=1e9;ck('winning big never raises the debt',run.anger===1e9&&ev('quotaFor(12)')===q0);}
{mk({sup:{CHERRY:1,ATOM:1}});ck('text swaps',ev('sx')('🍒 and ☢️ and 🔔')==='🌶️ and ☣️ and 🔔');}

// ---- the machine you build
const P=(s,a,o={})=>({...o,paint:{[s]:a}});
T('reef dry',P('scene','diver',{tide:0}),L,V);T('reef 1 row misses top line',P('scene','diver',{tide:1}),L,V);T('reef full',P('scene','diver',{tide:3}),L,V*1.6);
T('vines x2 spots',P('scene','guide',{vines:[[0,0],[1,0],[4,2]]}),L,V*1.4);T('conveyor on',P('scene','mechanic',{spinNo:3}),L,V*1.35);T('conveyor off',P('scene','mechanic',{spinNo:4}),L,V);
T('corner',P('frame','arsonist'),L,V*1.6);T('no corner',P('frame','arsonist'),G('BRRRH','BHSBC','HSDCD'),V);T('burning spot',P('reels','arsonist',{burning:[[1,0]]}),L,V*1.5);
T('anchor',P('lever','diver'),L,V*1.6);T('rope',P('lever','guide'),L,V*.8);T('crank',P('lever','mechanic',{pulls:5}),L,V*1.3);T('match',P('lever','arsonist'),L,V*1.8,1000,{match:1.8});
T('marimba 3',P('sound','diver'),L,V*1.3);T('marimba not 5',P('sound','diver'),G('RRRRR','BHSBC','HSDCD'),V*3);T('brass 5',P('sound','arsonist'),G('RRRRR','BHSBC','HSDCD'),V*3*1.3);T('drums 2',P('sound','guide'),L2,(V+2500)*1.08);
T('pearls',{callers:{diver:2},pearls:10},L,V*1.4);T('kinds',{callers:{guide:2},seen:{BELL:1,ACE:1}},L2,(V+2500)*1.24);T('one kind only',{callers:{guide:1}},L,V*.85);T('seven',{seven:2},L,V*2);
const M=(a,b,o={})=>({...o,paint:{scene:a,frame:a,lever:b,sound:b}});
{mk({paint:{scene:'diver',frame:'diver',reels:'arsonist',sound:'mechanic'}});ck('one part is no blend',ev('theMix()')==='');run.paint.lever='arsonist';ck('two and two blend',ev('theMix()')==='arsonist+diver');const f=()=>{run.lvl=0;return sc(G('BRRRH','BHSBC','HSDCD')).win};const a=f();run.wonYet=true;ck('geyser is first win only',near(a,2*f()),a);}
{mk({paint:{scene:'arsonist',frame:'arsonist',reels:'guide',lever:'guide'}});const a=ev('priceMul()');ck('slash and burn',near(a*100,90),a);mk(P('lever','diver'));ck('anchor spins',ev('roundSpins()')===7);mk(P('lever','guide'));ck('rope spins',ev('roundSpins()')===14);mk({paint:{scene:'diver',frame:'diver',reels:'guide',sound:'guide'}});ck('rainforest spin',ev('roundSpins()')===11);}
{mk(P('sound','mechanic'));const r=sc(L);ev('afterMath')(r,false);const a=run.melt;mk();ev('afterMath')(sc(L),false);ck('music box',a===Math.round(run.melt*1.5),a+' '+run.melt);}
{mk(P('scene','arsonist',{callers:{arsonist:1},heat:4}));ev('afterMath')(sc(L),false);ck('fire keeps heat',run.heat===3,run.heat);mk({callers:{arsonist:1},heat:4});ev('afterMath')(sc(L),false);ck('normal heat spent',run.heat===0);}
{mk(P('scene','diver'));const t=[];for(let i=0;i<9;i++){t.push(run.tide);ev('afterMath')(sc(i%2?L:NO),false)}ck('tide rises and drains',t.join('')==='012301230',t.join(''));}
{mk(P('scene','guide'));for(let i=0;i<12;i++)ev('afterMath')(sc(L),false);ck('six vines, no doubles',run.vines.length===6&&new Set(run.vines.map(String)).size===6);}
{mk(P('reels','arsonist'));ev('afterMath')(sc(L),false);ck('neighbours alight',run.burning.map(String).sort().join(' ')==='0,1 1,1 2,1 3,0',run.burning.map(String).sort().join(' '));ev('afterMath')(sc(NO),false);ck('fire goes out',!run.burning.length);}
{mk(P('frame','diver'));const r=sc(NO);ev('afterMath')(r,false);ck('coral holds one',run.locks.length===1&&run.locks[0].coral===1);const l={...run.locks[0]};for(let i=0;i<200;i++){const s=ev('doSpin(5)');if(s.grid[l.c][l.r]!==l.s){ck('coral moved',false);break}}mk(P('frame','diver',{callers:{freezer:2}}));for(let i=0;i<30;i++){const s=ev('doSpin(5)');ev('afterMath')(s,false);ev('autoFreeze')(s.grid);if(ev('iceCount()')>2||run.locks.filter(l=>l.coral).length>1){ck('coral takes a freeze slot',false);break}}ck('coral and freezer',ev('iceCount()')===2,ev('iceCount()'));}
{mk({callers:{diver:1}});ev('afterMath')(sc(L2),false);ck('pearl',run.pearls===1);ev('afterMath')(sc(L),false);ck('single shape, no pearl',run.pearls===1);for(let i=0;i<3;i++)ev('afterMath')(sc(NO),false);ck('pearl lost at 3 misses',run.pearls===0);run.pearls=50;ev('afterMath')(sc(L2),false);ck('pearl cap',run.pearls===50);}
{const F=G('BBBBB','BBBBB','BBBBB'),F2=G('RRRRR','RRRRR','RRRRR'),jk=x=>x.wins.filter(w=>w.label==='JACKPOT');mk();const a=sc(F);ck('first jackpot',a.jackpot);ev('afterMath')(a,false);const b=sc(F);ck('same symbol again: no jackpot',!b.jackpot);ck('but its other shapes still pay',b.wins.length===a.wins.length-1&&b.win>0);const d=sc(F2);mk();const e=sc(F2);ck('second symbol pays double',near(jk(d)[0].caps,2*jk(e)[0].caps));
 mk();ev('ORDER').forEach((s,i)=>{const g=Array.from({length:5},()=>[s,s,s]);const r=sc(g);ev('markJack')(r);if(i<6)ck('light '+s,run.lights[s]===1&&!r.sevenPay);else ck('all seven',r.sevenPay===run.quota*10&&run.seven===1&&!Object.keys(run.lights).length)});
 mk({jk:{ATOM:1},sup:{ATOM:1}});ck('plain atom jackpot does not block the nuke',ev('isNuke')(sc(G('AAAAA','AAAAA','AAAAA'))));mk({jk:{BELL:1}});ev('artRound()');ck('new round, jackpots back',ev("jackpotOpen('BELL')"));}
{mk({callers:{guide:5},phase:'play'});const c=ev('rebuildStrips()');ck('stampede',ev('ORDER').some(s=>c[s]===0));run.pulls=5;const d=ev('rebuildStrips()');ck('stampede ends',ev('ORDER').every(s=>d[s]>0));}
{mk({phase:'shop'});ev('takeCall')({c:'diver',g:'spins'},'reels');ck('part painted',run.paint.reels==='diver'&&run.art.diver.reels===1&&run.callers.diver===1);ev('takeCall')({c:'guide',g:'spins'},'reels');ck('painted over, old kept',run.paint.reels==='guide'&&run.art.diver.reels===1);run.er=9;run.callers.diver=3;ev('burnDown')('diver');ck('burn keeps the kept caller only',!run.paint.reels&&run.art.diver&&!run.art.guide);
 mk({paint:{scene:'diver'},art:{diver:{scene:1}},callers:{diver:3},sup:{ATOM:1}});ev('fallout')(5);ck('paint survives a nuke',run.paint.scene==='diver'&&run.art.diver.scene===1);}
{let hit={vine:0,climb:0,magnet:0,nudge:0},N=6000;for(const [s,a,k] of [['frame','guide','vine'],['reels','guide','climb'],['frame','mechanic','magnet'],['reels','mechanic','nudge']]){mk(P(s,a));let worse=0;for(let i=0;i<N;i++){const g=ev('rollGrid()'),b=g.map(c=>c.slice()),st=[];const n0=ev('shapeCount')(b);ev('artReact')(g,st);if(st.length)hit[k]++;if((k==='vine'||k==='nudge')&&st.length&&ev('shapeCount')(g)<=n0)worse++;if(k==='climb'||k==='nudge')g.forEach((c,j)=>{if(c.slice().sort().join()!==b[j].slice().sort().join())worse++})}ck(k+' only does its job',!worse,worse);}
 ck('odds',hit.vine/N<.27&&hit.vine/N>.2&&hit.climb/N<.27&&hit.magnet/N<.68&&hit.nudge/N<.42,JSON.stringify(hit));}

for(const [c,r] of [[5,3],[5,4],[6,4],[6,5]])for(const br of [[],[[1,1]],[[0,0],[4,2]],[[0,0],[1,1],[2,2],[4,0]]])for(const s of ev('ORDER').concat('SHROOM')){mk({cols:c,rows:r,px:{broken:br}});const g=Array.from({length:c},()=>Array(r).fill(s));br.forEach(b=>g[b[0]][b[1]]='BROKEN');const x=sc(g),j=x.wins.filter(w=>w.label==='JACKPOT');ck('jackpot '+c+'x'+r+' cracks '+br.length+' '+s,x.jackpot&&j.length===1&&j[0].cells.length===c*r-br.length);ev('markJack')(x);ck('  only once a round',!sc(g).jackpot);
 run.jk={};const o=s==='BELL'?'ACE':'BELL';g[2][1]=o;ck('  one symbol short is not a jackpot',br.some(b=>b[0]===2&&b[1]===1)||!sc(g).jackpot);}
{mk({paint:{reels:'diver'},cols:6,rows:5});let k=0;ev("rollGrid=()=>Array.from({length:6},(_,c)=>['ACE','BELL','BELL','BELL','BELL'])");ev("react=g=>({steps:[],mutations:0})");ev("rollSym=()=>'BELL'");for(let i=0;i<3;i++){run.jk={};const s=ev('doSpin(10)');if(s.jackpot&&!s.wins.some(w=>w.label==='JACKPOT')){k++;ck('chain jackpot adds up',near(s.win,s.wins.reduce((a,w)=>a+w.caps,0)+s.casc.reduce((a,x)=>a+x.res.win,0)));ev('afterMath')(s,false);ck('chain jackpot marked',run.jk.BELL===1)}}ck('chain jackpots happen',k===3,k)}

{mk();let ok=true;for(let r=2;r<=40;r++)if(ev('quotaFor('+r+')')<=ev('quotaFor('+(r-1)+')'))ok=false;ck('debt always climbs',ok);ck('round 11 debt is sane',ev('quotaFor(11)')<20000,ev('quotaFor(11)'));}
{mk({phase:'play',lives:2,quota:1001,bank:0,spinsLeft:0,er:5});ck('second chance',ev('secondChance()')&&run.lives===1&&run.quota===501&&run.spinsLeft>=6&&run.bank>=1);ev('secondChance()');ck('only two',run.lives===0&&!ev('secondChance()'));mk({lives:1,spinsLeft:9});ev('secondChance()');ck('never takes spins away',run.spinsLeft===9);}
for(const [c,r] of [[5,4],[6,4],[6,5]]){mk({cols:c,rows:r});let bad=0,three=0;for(let i=0;i<3000;i++){const x=ev('doStakes(100)');if(x.grid.length!==c||x.grid.some(q=>q.length!==r||q.includes(null)))bad++;const n=sc(x.grid,10,{}).wins.filter(w=>w.kind==='line').length;if(n!==x.wins.length)three++}ck('high stakes fills '+c+'x'+r,!bad&&!three,bad+' '+three);}
T('snowball stops at 10',{...c('snowball'),streak:40},L,V*21);T('bots stop at +300%',{fed:9999},L,V*4);T('mult x bonus',{...c('overclock',2),px:{pay:3}},L,V*7*3);T('value bonuses add',{...c('atom_infusion',2),callers:{reactor:3},valx:{ATOM:2},_shrooms:1},G('AAABH','SHSBC','HSBCB'),5000*(1+1+1.5+1+1));
// ---- the sacrifice, added up by hand
{const B=()=>mk({phase:'shop',shop:{},er:8,charms:{overclock:3,power_surge:2,holy_pattern:2},fin:{overclock:{gold:1,ghost:1}},leg:{supernova:1},sup:{CHERRY:1,BELL:1},callers:{reactor:4,banker:2,guide:1},px:{pay:1,broken:[],list:['rust','rust','jinx']}});B();
 const by=3*1+2*2+2*4+2*3+12+2*6+3*3+3*3;let p=ev("pyre('reactor')");ck('sacrifice by hand',p.pts===by&&p.held===0&&p.gain===Math.round(by/10),[p.pts,by]);ck('the list adds up',p.list.reduce((a,x)=>a+x.pts,0)===by);
 ck('saving a rare costs its worth',ev("pyre('reactor','holy_pattern')").pts===by-4);ck('keeping another caller burns the first',ev("pyre('guide')").pts===by-6*1+0-0+(4*3-3)-(0)+(6-0)-0-0||ev("pyre('guide')").pts===by+4*3-1*3);
 run.er=14;p=ev("pyre('reactor')");ck('six rounds held is +90%',Math.abs(p.hold-1.9)<1e-9&&p.gain===Math.round(by*1.9/10),p.gain);ck('next round is worth more',ev("pyre('reactor',null,1)").gain>p.gain);
 ev("burnDown('reactor','holy_pattern')");const g=Math.round((by-4)*1.9/10);ck('burned: multiplier, relic in Gold, caller kept',run.inferno===1+g&&JSON.stringify(run.charms)==='{"holy_pattern":1}'&&run.fin.holy_pattern.gold===1&&run.perma.reactor===4&&!Object.keys(run.leg).length&&!Object.keys(run.sup).length&&!run.px.list,[run.inferno,g]);
 run.er=10;run.charms.overclock=30;const h=ev("pyre('reactor')").gain;run.callers.reactor=1;const h2=ev("pyre('reactor')").gain;ev("burnDown('reactor')");ck('a second burn adds on',run.inferno===1+g+h2&&h2>0&&!Object.keys(run.charms).length,run.inferno);
 ck('fresh debt is small',ev('quotaFor(1)')<=20*9,ev('quotaFor(1)'));mk({phase:'shop',shop:{},er:8,callers:{guide:1}});ck('an empty build still gives something',ev("pyre('guide')").gain===1);
 mk({phase:'shop',shop:{},er:6,burns:4,inferno:200,charms:{overclock:9,mirror:1,loner:2},callers:{guide:4},perma:{guide:3}});const q=ev("pyre('guide',['overclock','mirror'])");ck('5th burn: stoked 5 times',q.pts===8*1+2*2&&q.gain===Math.round((8+4)/10*5),[q.pts,q.gain]);ck('two slots after 3 burns',ev('relicSlots()')===2);
 ev("burnDown('guide',['overclock','mirror','loner'])");ck('carries two out, never three',Object.keys(run.charms).sort().join()==='mirror,overclock'&&run.fin.mirror.gold===1);ck('a caller locks at 5, not 7',run.perma.guide===5&&ev("lvl('guide')")===5);
 run.er=6;run.callers={guide:3,reactor:1};ck('next time it suggests a caller that still gains',ev('topCaller()')==='reactor');let up=true,last=1;for(let i=0;i<12;i++){run.er=8;run.phase='shop';run.shop={};run.charms={overclock:20};run.callers={banker:2};const x0=run.inferno;ev("burnDown('banker')");if(!(run.inferno>x0)||run.perma.banker>5||ev('quotaFor(1)')<=0||ev('canBurn()'))up=false}ck('twelve more burns keep climbing',up&&run.burns===17,run.burns);
 ck('ranks in order',ev('FIRES').every((x,i,a)=>!i||x[0]>a[i-1][0])&&ev('fireRank(1)')===0&&ev('fireRank(10)')===2&&ev('fireRank(9.9)')===1&&ev('fireRank(1e9)')===ev('FIRES').length);}
console.log('checks',n,'failed',bad);

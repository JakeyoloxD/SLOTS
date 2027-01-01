let run = null, strips = null, busy = false, armed = null;      // the run in progress
// ---------- symbols ----------
// Every symbol has a super form, bought in the store. Upgrading swaps the whole symbol for the rest of the run.
const SUPER = {
  CHERRY: {e:'🌶️', name:'Chilli',       cost:.8, power:'Bunches explode from 3 on the grid instead of 5'},
  BELL:   {e:'💡', name:'Bright Spark', cost:.8, power:'Rings every other shape for +100% instead of +50%'},
  ACE:    {e:'♥️', name:'Heart',        cost:1, power:'Copies its left neighbour half the time, not a quarter'},
  CAPS:   {e:'🪙', name:'Gold Coin',    cost:1, power:'Fills the Lockdown bar twice as fast'},
  DIAMOND:{e:'🔮', name:'Crystal Ball', cost:1.3,power:'Always as rare as if you had 2, however many you own'},
  ROBOT:  {e:'💣', name:'Bomb',         cost:1.6,power:'Explodes. Each symbol around it can turn into another 💣'},
  ATOM:   {e:'☣️', name:'The Nuke',     cost:2,  power:'Always mutates a neighbour. Fill the grid with ☣️ for a NUKE and beat the House'}
};
const sup=s=>!!(run && run.sup && run.sup[s]);
function mkSym(id,e,name,does){ return { base:e, get e(){ return sup(id)?SUPER[id].e:e; }, get name(){ return sup(id)?SUPER[id].name:name; }, get does(){ return slotText(sup(id)?SUPER[id].power:does); } }; }
// game text is written with the plain symbols; this swaps in the ones you have upgraded
function sx(t){ t=slotText(t); if(run&&run.sup) for(const k in run.sup) if(SUPER[k]) t=t.split(SY[k].base).join(SUPER[k].e); return t; }
const SY = {
  ATOM:   mkSym('ATOM','☢️','Atom','Half the time, mutates a neighbour into ☢️'),
  ROBOT:  mkSym('ROBOT','🤖','Securitron','Eats a 🍒 next to it. Each one adds 2% to its value for the rest of the run'),
  DIAMOND:mkSym('DIAMOND','💎','Diamond','Worth more the fewer you have on your reels'),
  CAPS:   mkSym('CAPS','💰','Caps','Every 💰 shape fills the Lockdown bar an extra 6%'),
  ACE:    mkSym('ACE','♠️','Ace','1 in 4 chance to copy the symbol on its left'),
  BELL:   mkSym('BELL','🔔','Bell','Each 🔔 shape rings: every other shape in the spin pays +50%, up to 5 rings'),
  CHERRY: mkSym('CHERRY','🍒','Cherry','Explodes in bunches: ×2 at 5 on the grid, then one more for every 3 after that'),
  SHROOM: {e:'🍄', name:'Shroom',     does:'Grown by the Shrooms charm out of your worst symbol. Gone when the round ends'},
  // these never match anything
  ASH:    {e:'⚱️', name:'Ash', dead:true, does:'Burnt out by The Reactor. Matches nothing'},
  SKULL:  {e:'💀', name:'Skull', dead:true, does:'Matches nothing. 3 in one spin eat half your caps'},
  BROKEN: {e:'🚫', name:'Cracked', dead:true, does:'This spot is broken until you burn it all down'}
};
const ORDER = ['ATOM','ROBOT','DIAMOND','CAPS','ACE','BELL','CHERRY'];
const BASE_COUNTS = {ATOM:2,ROBOT:3,DIAMOND:4,CAPS:4,ACE:5,BELL:6,CHERRY:6};   // one reel, 30 stops
const SYMVAL = {ATOM:5, ROBOT:3.5, DIAMOND:2.5, CAPS:1.6, ACE:1.3, BELL:1, CHERRY:1, SHROOM:4};

// ---------- shapes, built for whatever size the machine is now ----------
const HUE_FOR_MULT = {1:205, 2:175, 3:140, 4:50, 6:95, 7:28, 8:320, 12:285, 15:260};
function mkPat(name,mult,cells,R){
  let mask=0; cells.forEach(c=>{ mask|=(1<<(c[0]*R+c[1])); });
  return {name, mult, mask, cells:cells.map(c=>({reel:c[0],row:c[1]})), hue:HUE_FOR_MULT[mult]||0, jack:false};
}
const PEAK=[[0,2],[1,1],[2,0],[3,1],[4,2]], VEE=[[0,0],[1,1],[2,2],[3,1],[4,0]];
const PAT_CACHE={};
function patternsFor(C,R){
  const key=C+'x'+R; if(PAT_CACHE[key]) return PAT_CACHE[key];
  const P=[], add=(n,m,cells)=>P.push(mkPat(n,m,cells,R));
  const line=(n,c,r,dc,dr,len,m)=>{ const x=[]; for(let i=0;i<len;i++){ const a=c+dc*i,b=r+dr*i; if(a<0||a>=C||b<0||b>=R) return; x.push([a,b]); } add(n,m,x); };
  const at=(shape,c,r)=>shape.map(x=>[x[0]+c,x[1]+r]);
  for(let c=0;c<C;c++) for(let r=0;r<R;r++){
    [3,4,5,6].forEach(len=>{ line('HOR'+len,c,r,1,0,len,len-2); });
    [3,4,5].forEach(len=>{ line('VER'+len,c,r,0,1,len,len-2); });
    [3,4,5].forEach(len=>{ line('DIAG'+len,c,r,1,1,len,len-2); line('DIAG'+len,c,r,1,-1,len,len-2); });
  }
  for(let c=0;c+5<=C;c++) for(let r=0;r+3<=R;r++){            // the CloverPit big five, anywhere they fit
    add('ZIG',4,at(PEAK,c,r)); add('ZAG',4,at(VEE,c,r));
    add('ABOVE',7,at(PEAK.concat([[1,2],[2,2],[3,2]]),c,r));
    add('BELOW',7,at(VEE.concat([[1,0],[2,0],[3,0]]),c,r));
    add('EYE',8,at([[1,0],[2,0],[3,0],[0,1],[1,1],[3,1],[4,1],[1,2],[2,2],[3,2]],c,r));
  }
  if(R>=4){                                                   // new shapes a bigger machine unlocks
    for(let c=0;c+3<=C;c++) for(let r=0;r+3<=R;r++){
      add('CROSS',3,at([[1,0],[0,1],[1,1],[2,1],[1,2]],c,r));
      add('BLOCK',6,at([[0,0],[1,0],[2,0],[0,1],[1,1],[2,1],[0,2],[1,2],[2,2]],c,r));
    }
    const f=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(!c||!r||c===C-1||r===R-1) f.push([c,r]);
    add('FRAME',15,f);
  }
  if(R>=5) for(let c=0;c+5<=C;c++){ const x=[]; for(let i=0;i<5;i++){ x.push([c+i,i]); if(i!==2) x.push([c+4-i,i]); } add('X',12,x); }
  const all=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) all.push([c,r]);
  const j=mkPat('JACKPOT',10*(1+((C*R-15)/3|0)),all,R); j.jack=true; j.hue=0; P.push(j);
  return PAT_CACHE[key]=P;
}

// ---------- growing the machine ----------
const GROW=[ {c:5,r:4,at:3,name:'4th row'}, {c:6,r:4,at:6,name:'6th reel'}, {c:6,r:5,at:9,name:'5th row'} ];
function nextGrow(){ return slotOn()?null:GROW[run.grown]||null; }      // a slot grows by itself as it comes apart

// ---------- economy: one currency, caps ----------
const START_BANK = 45, BASE_SPINS = 10;
const BET_TIERS = [ [1,2,3], [2,3,5], [3,5,10], [5,10,25], [10,25,60], [25,60,150] ];
function betTierIndex(round){ return round<2?0 : round<3?1 : round<5?2 : round<8?3 : round<12?4 : 5+Math.floor((round-12)/3); }
function tierBets(t){ const S=stakes(), L=plainBets(t); return S>1?L.map(v=>v*S):L; }
function plainBets(t){
  if(t<BET_TIERS.length) return BET_TIERS[t];
  return BET_TIERS[5].map(v=>{ const x=v*Math.pow(1.3,t-5), p=Math.pow(10,Math.floor(Math.log10(x))-1); return Math.round(x/p)*p; });
}
function betOptions(round){ return tierBets(betTierIndex(round)); }
function allBets(){
  const i=betTierIndex(run.er), out=[];
  for(let t=i; t<=i+stk('high_roller'); t++) tierBets(t).forEach(v=>{ if(out.indexOf(v)<0) out.push(v); });
  out.sort((a,b)=>a-b);
  return out.length>6 ? [out[0]].concat(out.slice(-5)) : out;
}
// er = rounds since the last burn. Every burn makes the climb steeper.
function quotaFor(er){
  if(slotOn()) return slotDebt(er);
  const table=[20,38,65,115,195,330]; let d=table[Math.min(er,6)-1];
  for(let r=7;r<=er;r++) d*=DEBT_G+DEBT_K*(r-6)*(run.burns?BURN_STEEP:1);
  d*=BURN_DEBT**run.burns*(run.px.debt||1); if(lvl('banker')>=5) d*=0.75;
  if(!(d<1e300)) return 1e300;
  if(d<1000) return Math.round(d);
  const p=Math.pow(10,Math.floor(Math.log10(d))-1); return Math.min(1e300,Math.round(d/p)*p);
}
const DEBT_G=1.6, DEBT_K=.1, BURN_DEBT=2, BURN_STEEP=1.3;      // gentle all the way to a first nuke, then a real climb for anyone who stays

// ---------- charms ----------
// s is always the effective number of copies: a Ghost copy counts as 2, a Glass copy as 3.
const CHARMS = {
  overclock:   {e:'⚡', name:'Overclock', rar:'common', price:14, desc:'+3 Mult.'},
  snowball:    {e:'☃️', name:'Snowball', rar:'common', price:14, desc:'Every win in a row adds +2 Mult, up to 10 wins. One miss melts it.'},
  power_surge: {e:'🔋', name:'Power Surge', rar:'uncommon', price:24, desc:'Every 3rd spin: +6 Mult.'},
  lucky_seven: {e:'7️⃣', name:'Lucky Seven', rar:'uncommon', price:20, desc:'Every 7th spin: +15 Mult.'},
  last_call:   {e:'🌙', name:'Last Call', rar:'uncommon', price:20, desc:'Your last 3 spins each round: +6 Mult.'},
  middle_man:  {e:'➖', name:'Middle Man', rar:'uncommon', price:20, desc:'Shapes that miss the middle row pay nothing. If any are left, +5 Mult.'},
  loner:       {e:'🐺', name:'Loner', rar:'uncommon', price:18, desc:'A spin with exactly one shape: +6 Mult.'},
  full_house:  {e:'🎪', name:'Full House', rar:'rare', price:26, desc:'Score with 3 different symbols in one spin: +5 Mult.'},
  corner_store:{e:'🏪', name:'Corner Store', rar:'uncommon', price:18, desc:'All 4 corners match: +12 Mult.'},
  mirror:      {e:'👯', name:'Mirror', rar:'rare', price:30, desc:'The last reel copies the first. Two copies: the reel next to it copies the second.', max:2},
  holy_pattern:{e:'🎯', name:'Holy Pattern', rar:'rare', price:32, desc:'+5 Mult.'},
  echo_call:   {e:'🔁', name:'Echo Call', rar:'rare', price:30, desc:'Your biggest shape each spin pays one extra time.'},
  big_shapes:  {e:'📐', name:'Big Shapes', rar:'uncommon', price:22, desc:'Shapes of 5+ symbols pay +100%.'},
  securitron:  {e:'🦾', name:'Hungry Bots', rar:'uncommon', price:18, desc:'🤖 also eats 🔔, and every bite counts for one more.'},
  diamond_cut: {e:'💠', name:'Diamond Cut', rar:'uncommon', price:18, desc:'Takes one 💎 off every reel, and 💎 is worth +50%.'},
  atom_infusion:{e:'⚗️', name:'Atom Infusion', rar:'rare', price:26, desc:'Each ☢️ mutates one more neighbour, and ☢️ is worth +50%.'},
  cherry_bomb: {e:'🧨', name:'Cherry Bomb', rar:'common', price:10, desc:'🍒 bunches count 2 bigger than they are, and 🍒 is worth +1.'},
  scatter_caps:{e:'💸', name:'Cash Machine', rar:'uncommon', price:18, desc:'💰 is worth +100%, and every 💰 shape fills the Lockdown bar an extra 6%.'},
  four_leaf:   {e:'🍀', name:'Four-Leaf Clover', rar:'uncommon', price:20, desc:'Luck +2: forces 2 more matching symbols each spin.'},
  rabbit_foot: {e:'🐇', name:"Rabbit's Foot", rar:'rare', price:28, desc:'Luck +4. Luck can force up to 30% of the grid.'},
  atom_surplus:{e:'🧪', name:'Atom Surplus', rar:'uncommon', price:20, desc:'+1 ☢️ on every reel.'},
  loaded:      {e:'🛠️', name:'Loaded Reels', rar:'uncommon', price:18, desc:'Swaps one 🔔 and one 🍒 on every reel for a 🤖 and a 💎.'},
  deadline:    {e:'⏱️', name:'Deadline Extension', rar:'common', price:14, desc:'+3 spins every round.'},
  mulligan:    {e:'♻️', name:'Mulligan', rar:'uncommon', price:16, desc:'A dead spin is re-spun for free. Once per copy, each round.'},
  comp:        {e:'🎟️', name:'House Comp', rar:'common', price:12, desc:'Your first spin each round is free. One spin per copy.'},
  interest:    {e:'📈', name:'Compound Interest', rar:'uncommon', price:18, desc:'Clear a round: gain 20% of the caps you keep.'},
  high_roller: {e:'🎩', name:'High Roller', rar:'rare', price:24, desc:'Every bet pays +25%, High Stakes included, and you unlock a bigger bet tier.'},
  insurance:   {e:'🛡️', name:'Jackpot Insurance', rar:'rare', price:24, desc:'When you would be foreclosed, get 5 free spins instead. One use per copy.'},
  lucky_cat:   {e:'🐱', name:'Lucky Cat', rar:'common', price:14, desc:'3+ shapes in one spin: +3 Mult.'},
  shrooms:     {e:'🍄', name:'Shrooms', rar:'uncommon', price:22, desc:'3+ shapes in one spin: every symbol is worth +100% for the rest of the round, and your worst symbol turns into 🍄 on every reel. A 2nd copy turns two.'},
  pentacle:    {e:'⭐', name:'Pentacle', rar:'rare', price:30, desc:'5+ shapes in one spin: +2 Mult for the rest of the round.'},
  // these change how the machine runs, and only turn up on machines that start as a real slot
  spare_key:   {e:'🗝️', name:'Spare Key', rar:'rare', price:28, desc:'A Lockdown gives one more pull before it closes, every time it resets.', max:2, slot:1},
  bag_man:     {e:'🧳', name:'Bag Man', rar:'common', price:14, desc:'+1 💰 on every reel.', slot:1},
  sweetener:   {e:'🍬', name:'Sweetener', rar:'uncommon', price:20, desc:'MINI, MINOR and MAJOR turn up twice as often in a Lockdown.', slot:1},
  sticky:      {e:'🍯', name:'Sticky Bells', rar:'uncommon', price:18, desc:'Up to 2 🔔 that did not win stay put for the next pull.', slot:1},
  nudge:       {e:'👉', name:'Nudge', rar:'uncommon', price:20, desc:'When the first two reels line up and the third misses, 1 time in 4 the third reel spins again.', max:3, slot:1}
};
const CHARM_IDS = Object.keys(CHARMS);
const FINISH = {
  gold:  {name:'Gold',  desc:'makes every win pay +15%'},
  ghost: {name:'Ghost', desc:'counts as 2 copies'},
  glass: {name:'Glass', desc:'counts as 3 copies, but each win has a 1 in 25 chance to shatter it'}
};
// offers are 'id' or 'id:finish'
const offId=o=>o.split(':')[0], offFin=o=>o.split(':')[1]||'';
function cnt(id){ return run.charms[id]||0; }
function finN(id,f){ return (run.fin[id]&&run.fin[id][f])||0; }
function stk(id){ const n=cnt(id); if(!n) return 0; const s=n+finN(id,'ghost')+2*finN(id,'glass'), m=CHARMS[id].max; return m?Math.min(m,s):s; }
function has(id){ return cnt(id)>0; }
// What s effective copies add up to, in plain words. Shown on cards and chips, and tested against the scoring.
const X=v=>'×'+fmtX(v);
const STACK = {
  overclock:s=>'+'+3*s, snowball:s=>'+'+2*s+' per win', power_surge:s=>'+'+6*s, lucky_seven:s=>'+'+15*s, last_call:s=>'+'+6*s, middle_man:s=>'+'+5*s,
  loner:s=>'+'+6*s, full_house:s=>'+'+5*s, corner_store:s=>'+'+12*s, mirror:s=>s>1?'2 reels':'1 reel', holy_pattern:s=>'+'+5*s, echo_call:s=>'+'+s+' pay'+(s>1?'s':''),
  big_shapes:s=>'+'+100*s+'%', securitron:s=>(1+s)+' per bite', diamond_cut:s=>'-'+s+' 💎, +'+50*s+'%', atom_infusion:s=>'+'+s+' mutation'+(s>1?'s':'')+', +'+50*s+'%',
  cherry_bomb:s=>'+'+2*s+' bunch, +'+s+' value', scatter_caps:s=>'+'+100*s+'%, +'+6*s+'% bar', four_leaf:s=>'+'+2*s+' Luck', rabbit_foot:s=>'+'+4*s+' Luck', atom_surplus:s=>'+'+s+' ☢️',
  loaded:s=>s+' swap'+(s>1?'s':''), deadline:s=>'+'+3*s+' spins', mulligan:s=>s+' re-spin'+(s>1?'s':''), comp:s=>s+' free spin'+(s>1?'s':''), interest:s=>20*s+'%',
  high_roller:s=>'+'+25*s+'%, '+s+' tier'+(s>1?'s':''), insurance:s=>s+' save'+(s>1?'s':''), lucky_cat:s=>'+'+3*s, shrooms:s=>'+'+100*s+'%, '+Math.min(2,s)+' to 🍄', pentacle:s=>'+'+2*s,
  spare_key:s=>'+'+s+' pull'+(s>1?'s':''), bag_man:s=>'+'+s+' 💰', sweetener:s=>(1+s)+' times as often', sticky:s=>'up to '+2*s+' 🔔', nudge:s=>25*s+'% of the time'
};
const MULT_CHARMS=['overclock','snowball','power_surge','lucky_seven','last_call','middle_man','loner','full_house','corner_store','holy_pattern','lucky_cat','pentacle'];
const stackTxt=(id,n)=>{ const t=STACK[id](n); return slotOn()&&MULT_CHARMS.indexOf(id)>=0 ? t.replace(/\+(\d+)/,(m,x)=>'+'+x*10+'%') : t; };
function stackNow(id){ return stackTxt(id,stk(id)); }
function stackLine(o){                       // what taking this offer would do
  const id=offId(o), f=offFin(o), n=stk(id), add=f==='ghost'?2:f==='glass'?3:1, m=CHARMS[id].max, to=m?Math.min(m,n+add):n+add;
  return n ? 'You have '+stackTxt(id,n)+' → <b>'+stackTxt(id,to)+'</b>' : add>1 ? 'Gives <b>'+stackTxt(id,to)+'</b>' : ''; }
function takeCharm(o){ const id=offId(o), f=offFin(o); run.charms[id]=cnt(id)+1;
  if(f){ run.fin[id]=run.fin[id]||{}; run.fin[id][f]=finN(id,f)+1; } rebuildStrips(); return checkFusions(); }

// ---------- fusions: own the ingredients and the legendary appears. You keep the ingredients. ----------
const LEGENDS = {
  supernova: {e:'🌋', name:'Supernova',       need:{overclock:3,power_surge:2},  desc:'Everything pays +200%.'},
  cathedral: {e:'⛪', name:'Cathedral',       need:{holy_pattern:2,big_shapes:2}, desc:'Shapes of 5+ symbols pay +200%.'},
  juicer:    {e:'🧃', name:'Juicer',          need:{cherry_bomb:2,securitron:2},  desc:'When 🤖 eats something, it leaves another 🤖 behind.'},
  third_eye: {e:'👁️', name:'Third Eye',       need:{shrooms:2,pentacle:1},        desc:'Shrooms and Pentacle never wear off.'},
  infinity:  {e:'♾️', name:'Infinity Mirror', need:{mirror:1,echo_call:2},        desc:'Everything pays +100%.'},
  loaded_god:{e:'🎰', name:'The Fix Is In',   need:{four_leaf:2,rabbit_foot:2},   desc:'Luck can force up to 45% of the grid. Jackpots pay ×3.'},
  bailout:   {e:'🏦', name:'Too Big To Fail', need:{insurance:1,interest:2},      desc:'Once every 5 rounds, foreclosure gives you 10 free spins instead.'}
};
function checkFusions(){ const got=[]; for(const id in LEGENDS){ if(run.leg[id]) continue; const n=LEGENDS[id].need;
  if(Object.keys(n).every(k=>cnt(k)>=n[k])){ run.leg[id]=1; got.push(id); } } return got; }
function fuseHint(id){ for(const l in LEGENDS){ const n=LEGENDS[l].need; if(n[id] && !run.leg[l]) return LEGENDS[l].e+' '+Object.keys(n).map(k=>CHARMS[k].e+Math.min(cnt(k),n[k])+'/'+n[k]).join(' '); } return ''; }

// ---------- the phone: five callers ----------
const CALLERS = {
  reactor: {e:'☢️', name:'The Reactor', hue:115, tag:'Mutation',
    gain:L=>(slotOn()?'☢️ on every reel: +'+Math.ceil(L/2)+'. ☢️ worth +'+20*L+'%':'+1 ☢️ on every reel. ☢️ worth +'+50*L+'%')+(L%2===0?', and mutates '+(L>>1)+' more neighbour'+(L>3?'s':''):'')+'.',
    price:'8% of mutations burn out into ⚱️ ash, which matches nothing.', ult:'CHAIN REACTION: fresh ☢️ mutate too.'},
  arsonist:{e:'🔥', name:'The Arsonist', hue:8, tag:'Risk',
    gain:L=>'High Stakes pay +'+20*L+'%. Each miss stores Heat (max 5). Your next win pays +'+20*L+'% per Heat.',
    price:'Any bet below your biggest pays 25% less.', ult:'PHOENIX: once a round, going broke leaves you half the debt in caps.'},
  freezer: {e:'❄️', name:'The Freezer', hue:195, tag:'Control',
    gain:L=>'Freeze up to '+Math.min(6,L)+' symbol'+(L>1?'s':'')+' in place for 3 spins. Tap symbols to choose, or it picks for you.',
    price:'1 fewer spin a round for every 2 levels.', ult:'SHATTER: shapes using a frozen symbol pay +100%.'},
  banker:  {e:'🏦', name:'The Banker', hue:46, tag:'Greed',
    gain:L=>'Wins pay +'+15*L+'% each time your caps double past the debt. +'+5*L+'% interest when you clear a round.',
    price:'The store costs 10% more per level.', ult:'CREDIT LINE: the debt drops by 25%.'},
  mechanic:{e:'🔧', name:'The Mechanic', hue:215, tag:'Combos',
    gain:L=>'Each extra shape in a spin pays +'+20*L+'% more than the last, for up to 5. '+Math.min(90,10*L)+'% chance a shape arcs and pays again.',
    get price(){ return slotOn()?'The store costs 5% more per level.':'Spins with only one shape pay 30% less.'; }, ult:'OVERLOAD: arcs can arc again, up to 5 times.'},
  diver:   {e:'🐠', name:'The Diver', hue:172, tag:'Patience',
    gain:L=>(slotOn()?'Every pull that wins':'Every pull with 2 or more shapes')+' leaves a pearl. Each pearl adds +'+2*L+'% to everything for the rest of the run, up to '+PEARL_MAX+' pearls.',
    price:'Three misses in a row and a pearl drifts away.', ult:'WHIRLPOOL: your first miss each round is sucked down and refilled.'},
  guide:   {e:'🐒', name:'The Jungle Guide', hue:78, tag:'Variety',
    gain:L=>'Every different symbol you have won with this round adds +'+6*L+'% to everything.',
    price:'Pulls that win with only one kind of symbol pay 15% less.', ult:'STAMPEDE: your worst symbol is trampled off the reels for the first 5 pulls of a round.'}
};
const CALLER_IDS=Object.keys(CALLERS), MAXL=5;
function lvl(id){ return (run.callers[id]||0)+(run.perma[id]||0); }
const PAIRS = {
  'arsonist+freezer': {e:'♨️', name:'Steam', desc:'Heat builds twice as fast.'},
  'freezer+reactor':  {e:'🧊', name:'Cold Fusion', desc:'Frozen symbols last 5 spins.'},
  'arsonist+reactor': {e:'🌪️', name:'Wildfire', desc:'Every Heat turns a random symbol into ☢️.'},
  'arsonist+banker':  {e:'🧾', name:'Insurance Fraud', desc:'A High Stakes miss refunds 20%.'},
  'arsonist+mechanic':{e:'💥', name:'Short Circuit', desc:'Each Heat adds 5% arc chance.'},
  'banker+freezer':   {e:'🏔️', name:'Cold Storage', desc:'Interest is doubled.'},
  'banker+mechanic':  {e:'⚙️', name:'Dividends', desc:'Arcs pay double.'},
  'banker+reactor':   {e:'☠️', name:'Dirty Bomb', desc:'☢️ shapes pay +100% while you can afford the debt.'},
  'freezer+mechanic': {e:'🧲', name:'Superconductor', desc:'Shapes using a frozen symbol always arc.'},
  'mechanic+reactor': {e:'🔆', name:'Fusion Core', desc:'Each mutation adds 5% to the whole spin.'}
};
function pair(a,b){ return lvl(a)>=3 && lvl(b)>=3; }
function activePairs(){ return Object.keys(PAIRS).filter(k=>{ const x=k.split('+'); return pair(x[0],x[1]); }); }
// each call also comes with a small gift, so the same caller is a different choice every time
const GIFTS = {
  low:   {t:'🍒 and 🔔 worth +50%', go:()=>valUp(['CHERRY','BELL'],1.5)},
  mid:   {t:'♠️ and 💰 worth +50%', go:()=>valUp(['ACE','CAPS'],1.5)},
  high:  {t:'💎 and 🤖 worth +50%', go:()=>valUp(['DIAMOND','ROBOT'],1.5)},
  small: {t:'3-symbol lines pay +50%', go:()=>{ run.perk.small=(run.perk.small||0)+1; }},
  big:   {t:'shapes of 5+ pay +50%', go:()=>{ run.perk.big=(run.perk.big||0)+1; }},
  luck:  {t:'+1 Luck', go:()=>{ run.perk.luck=(run.perk.luck||0)+1; }},
  spins: {t:'+1 spin every round', go:()=>{ run.perk.spins=(run.perk.spins||0)+1; }},
  trim:  {t:'one less 🍒 and 🔔 on every reel', go:()=>{ addBoost('CHERRY',-1); addBoost('BELL',-1); }},
  loan:  {t:()=>fmt(loanAmt())+' caps now', go:()=>{ run.bank+=loanAmt(); }},
  charm: {t:'a random charm', go:()=>{ const o=rollDraft(1)[0]; takeCharm(o); return CHARMS[offId(o)].e+' '+CHARMS[offId(o)].name; }}
};
ORDER.forEach(s=>{ GIFTS['more_'+s]={t:'+1 '+SY[s].base+' on every reel', go:()=>addBoost(s,1)}; });
function valUp(a,m){ a.forEach(s=>{ const v=run.valx[s]||1; run.valx[s]=m<1?v*m:v+m-1; }); }
function loanAmt(){ return Math.ceil(quotaFor(run.er+1)*0.4); }
function rollCall(){
  const n=run.round<3?3:run.round<6?4:5, ids=shuffle(CALLER_IDS.filter(id=>(run.callers[id]||0)<MAXL)), g=shuffle(Object.keys(GIFTS));
  const out=ids.slice(0,n).map((c,i)=>({c,g:g[i]}));
  return out.length ? out : [{c:null,g:g[0]},{c:null,g:g[1]},{c:null,g:g[2]}];     // everyone maxed: gifts only
}
function takeCall(o,slot){ if(o.c){ run.callers[o.c]=(run.callers[o.c]||0)+1; if(slot && artLeft(o.c).indexOf(slot)>=0) gainPart(o.c,slot); } const got=GIFTS[o.g].go(); rebuildStrips(); return got; }
function shuffle(a){ a=a.slice(); for(let i=a.length-1;i>0;i--){ const j=RNG.bounded(i+1), t=a[i]; a[i]=a[j]; a[j]=t; } return a; }

// ---------- your machine: five parts, painted by the callers you side with ----------
// Each level with one of these callers lets them redo one part of the machine. Paint over a part and the old one is kept, so you can swap back between rounds.
const ARTISTS=['diver','guide','arsonist','mechanic'];
const SLOTS={ scene:{e:'🖼️',name:'Scene'}, frame:{e:'🔲',name:'Frame'}, reels:{e:'🎰',name:'Reels'}, lever:{e:'🕹️',name:'Lever'}, sound:{e:'🎵',name:'Sound'} };
const SLOT_IDS=Object.keys(SLOTS);
const WORK={
  scene:{ diver:['Flooding Reef','The water rises a row every pull, then drains once the reels are full. Shapes touching it pay +20% per row flooded'],
          guide:['Growing Jungle','Each win overgrows a spot, up to 6 a round. Shapes pay +20% per overgrown spot they use'],
          arsonist:['City on Fire','Winning keeps half your Heat and adds 1, instead of using it all up'],
          mechanic:['Clockwork Factory','A conveyor lights one row and moves every pull. Shapes touching it pay +35%'] },
  frame:{ diver:['Coral Frame','Your most valuable symbol clings on for the next pull, every pull'],
          guide:['Vine Frame','One pull in four, a vine swings in a symbol you were one short of'],
          arsonist:['Molten Frame','Shapes touching a corner pay +60%'],
          mechanic:['Magnet Frame','Two pulls in three, the middle spot turns into the most common symbol on the grid'] },
  reels:{ diver:['Bubble Reels','Winners pop, new symbols float up, and any new shapes pay too. Up to 3 times'],
          guide:['Climbing Reels','One pull in four, your most common symbol climbs to the top of every reel'],
          arsonist:['Burning Reels','Winners set their neighbours alight. Next pull, shapes using a burning spot pay +50%'],
          mechanic:['Geared Reels','Two pulls in five, a reel nudges one step if that lines up more shapes'] },
  lever:{ diver:['The Anchor','3 fewer spins a round. Everything pays ×1.6'],
          guide:['The Rope','4 more spins a round. Everything pays ×0.8'],
          arsonist:['The Match','Every pull is a gamble: it pays ×1.8 or ×0.5'],
          mechanic:['The Crank','Everything pays +6% for each pull you have made this round'] },
  sound:{ diver:['Marimba','Shapes of exactly 3 pay +30%'],
          guide:['Jungle Drums','Each extra shape in a pull adds a drum, and +8% to the lot. Up to +40%'],
          arsonist:['Low Brass','Shapes of 5 or more pay +30%'],
          mechanic:['Music Box','The Lockdown bar fills 50% faster'] }
};
// two callers with two parts each blend into something new. Only one blend fits on a machine.
const MIXES={
  'arsonist+diver':   {e:'🌋',name:'Geyser',desc:'Your first win each round pays +100%.'},
  'diver+guide':      {e:'🌧️',name:'Rainforest',desc:'+1 spin every round.'},
  'diver+mechanic':   {e:'🚢',name:'Submarine',desc:'Pulls with 3 or more shapes pay +30%.'},
  'arsonist+guide':   {e:'🪵',name:'Slash and Burn',desc:'The store is 10% cheaper.'},
  'guide+mechanic':   {e:'🛖',name:'Treehouse',desc:'Every win fills the Lockdown bar an extra 3%.'},
  'arsonist+mechanic':{e:'🏭',name:'Furnace',desc:'Lockdowns pay +50%.'}
};
const NOUN={diver:'REEF',guide:'JUNGLE',arsonist:'INFERNO',mechanic:'CLOCKWORK'}, ADJ={diver:'SUNKEN',guide:'OVERGROWN',arsonist:'BURNING',mechanic:'GEARED'};
const on=(slot,who)=>!!run.paint && run.paint[slot]===who;
const isArtist=id=>ARTISTS.indexOf(id)>=0;
function artLeft(who){ const o=run.art[who]||{}; return isArtist(who) ? SLOT_IDS.filter(s=>!o[s]) : []; }
function partCount(who){ return SLOT_IDS.filter(s=>run.paint[s]===who).length; }
function theMix(){ if(!run.paint) return ''; const two=ARTISTS.filter(a=>partCount(a)>=2).sort(); return two.length===2 ? two.join('+') : ''; }
function gainPart(who,slot){ (run.art[who]=run.art[who]||{})[slot]=1; run.paint[slot]=who; }
function machineName(){
  const s=run.paint.scene, n=ARTISTS.map(a=>[a,partCount(a)]).filter(x=>x[1]); if(!n.length) return '';
  const other=n.filter(x=>x[0]!==s).sort((a,b)=>b[1]-a[1])[0];
  if(!s) return 'THE '+ADJ[other[0]]+' MACHINE'; if(!other) return 'THE '+(n[0][1]===5?'GRAND':'LITTLE')+' '+NOUN[s]; return 'THE '+ADJ[other[0]]+' '+NOUN[s];
}
function liveRow(){ return run.spinNo%run.rows; }
function iceCount(){ return run.locks.filter(l=>!l.coral).length; }
// what the paintwork adds to one shape
function artShape(cells){
  const n=cells.length, R=run.rows, C=run.cols; let m=0;
  if(on('scene','diver') && run.tide && cells.some(c=>c.row>=R-run.tide)) m+=.2*run.tide;
  if(on('scene','guide') && run.vines.length) m+=.2*cells.filter(c=>run.vines.some(v=>v[0]===c.reel&&v[1]===c.row)).length;
  if(on('scene','mechanic') && cells.some(c=>c.row===liveRow())) m+=.35;
  if(on('frame','arsonist') && cells.some(c=>(c.reel===0||c.reel===C-1)&&(c.row===0||c.row===R-1))) m+=.6;
  if(on('reels','arsonist') && run.burning.length && cells.some(c=>run.burning.some(v=>v[0]===c.reel&&v[1]===c.row))) m+=.5;
  if(on('sound','diver') && n===3) m+=.3;
  if(on('sound','arsonist') && n>=5) m+=.3;
  return m;
}
function leverMult(){ return on('lever','diver')?1.6:on('lever','guide')?.8:1; }
// the parts that move symbols: magnet, climb, then a vine or a nudge if the pull is still a miss
function shapeCount(g){ return matches(g).length; }
function commonest(g){ const n={}; g.forEach(c=>c.forEach(x=>{ if(!dead(x)) n[x]=(n[x]||0)+1; })); let t=null; for(const s in n) if(!t||n[s]>n[t]||(n[s]===n[t]&&SYMVAL[s]>SYMVAL[t])) t=s; return t; }
function artReact(g,steps){
  const C=run.cols,R=run.rows, open=(c,r)=>g[c][r]!=='BROKEN' && !isLocked(c,r);
  if(on('frame','mechanic') && RNG.chance(2/3)){ const t=commonest(g), c=C>>1, r=R>>1; if(t && open(c,r) && g[c][r]!==t){ g[c][r]=t; steps.push({fx:'magnet',cells:[{c,r,s:t}]}); } }
  if(on('reels','guide') && RNG.chance(.25)){ const t=commonest(g), ch=[]; if(t) for(let c=0;c<C;c++){ const rows=[]; for(let r=0;r<R;r++) if(open(c,r)) rows.push(r);
      const was=rows.map(r=>g[c][r]), now=was.filter(x=>x===t).concat(was.filter(x=>x!==t)); rows.forEach((r,i)=>{ if(g[c][r]!==now[i]){ g[c][r]=now[i]; ch.push({c,r,s:now[i]}); } }); } if(ch.length) steps.push({fx:'climb',cells:ch}); }
  if(on('frame','guide') && RNG.chance(.25)){ const near=[]; patternsFor(C,R).forEach(p=>{ if(p.cells.length!==3) return;
      for(let i=0;i<3;i++){ const m=p.cells[i], a=p.cells[(i+1)%3], b=p.cells[(i+2)%3], s=g[a.reel][a.row]; if(!dead(s) && s===g[b.reel][b.row] && g[m.reel][m.row]!==s && open(m.reel,m.row)) near.push({c:m.reel,r:m.row,s}); } });
    const n0=shapeCount(g), good=near.filter(x=>{ const was=g[x.c][x.r]; g[x.c][x.r]=x.s; const n=shapeCount(g); g[x.c][x.r]=was; return n>n0; });      // never at the cost of a shape you already had
    if(good.length){ const x=good[RNG.bounded(good.length)]; g[x.c][x.r]=x.s; steps.push({fx:'vine',cells:[x]}); } }
  if(on('reels','mechanic') && RNG.chance(.4)){ let best=shapeCount(g), pick=null; const tries=[]; for(let c=0;c<C;c++) for(const d of [-1,1]) tries.push([c,d]);
    shuffle(tries).forEach(([c,d])=>{ for(let r=0;r<R;r++) if(!open(c,r)) return; const was=g[c], now=d<0 ? was.slice(1).concat(was[0]) : [was[R-1]].concat(was.slice(0,R-1)); g[c]=now; const n=shapeCount(g); g[c]=was; if(n>best){ best=n; pick=[c,now]; } });
    if(pick){ g[pick[0]]=pick[1]; steps.push({fx:'nudge',cells:pick[1].map((s,r)=>({c:pick[0],r,s}))}); } }
}
// Bubble Reels: winners pop, what is left floats up, new symbols fill in from below. Frozen and cracked spots stay put.
function bubble(g,wins){
  const pop={}; wins.forEach(w=>w.cells.forEach(m=>{ pop[m.reel+','+m.row]=1; }));
  return g.map((col,c)=>{ const rows=[], out=col.slice(); col.forEach((x,r)=>{ if(x!=='BROKEN'&&!isLocked(c,r)) rows.push(r); });
    const keep=rows.filter(r=>!pop[c+','+r]).map(r=>col[r]); rows.forEach((r,i)=>{ out[r]= i<keep.length ? keep[i] : rollSym(); }); return out; });
}
const allLines=res=>res.wins.concat(...(res.casc||[]).map(x=>x.res.wins)).filter(w=>w.kind==='line');
// after a pull the paint moves on: water, vines, embers, coral, pearls
function artAfter(res,won){
  const C=run.cols,R=run.rows, lines=allLines(res), g=res.end||res.grid; run.pulls++; run.wonYet=run.wonYet||won;
  run.tide = run.tide>=R ? 0 : run.tide+1;
  if(won){ run.missRow=0; lines.forEach(w=>{ run.seen[w.symbol]=1; }); if(lvl('diver') && lines.length>=(slotOn()?1:2)) run.pearls=Math.min(PEARL_MAX,run.pearls+1); }
  else if(++run.missRow>=3){ run.missRow=0; if(run.pearls>0) run.pearls--; }
  if(won && on('scene','guide') && run.vines.length<6){ const f=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(g[c][r]!=='BROKEN'&&!run.vines.some(v=>v[0]===c&&v[1]===r)) f.push([c,r]); if(f.length) run.vines.push(f[RNG.bounded(f.length)]); }
  run.burning=[]; if(won && on('reels','arsonist')){ const hit={}; lines.forEach(w=>w.cells.forEach(m=>{ hit[m.reel+','+m.row]=1; })); const nb={}; Object.keys(hit).forEach(k=>{ const p=k.split(','); around(+p[0],+p[1]).forEach(q=>{ if(!hit[q]&&g[q[0]][q[1]]!=='BROKEN') nb[q]=q; }); }); run.burning=Object.values(nb); }
  if(on('frame','diver')){ let b=null; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(!dead(g[c][r])&&!isLocked(c,r)){ const v=symVal(g[c][r],3); if(!b||v>b.v) b={v,c,r}; } if(b) run.locks.push({c:b.c,r:b.r,s:g[b.c][b.r],left:1,coral:1}); }
  if(has('sticky')){ const hit={}; lines.forEach(w=>w.cells.forEach(m=>{ hit[m.reel+','+m.row]=1; })); const f=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(g[c][r]==='BELL'&&!hit[c+','+r]&&!isLocked(c,r)) f.push([c,r]); f.slice(0,2*stk('sticky')).forEach(p=>run.locks.push({c:p[0],r:p[1],s:'BELL',left:1,coral:1})); }
  if(lvl('guide')>=5) rebuildStrips();
}
const PEARL_MAX=50;
function artRound(){ run.tide=0; run.vines=[]; run.burning=[]; run.seen={}; run.pulls=0; run.wonYet=false; run.missRow=0; run.jk={}; }

// ---------- jackpots are an event: each symbol can only hit once a round, and each new one pays more ----------
function jackKey(s){ return s==='ATOM'&&sup('ATOM') ? 'NUKE' : s; }
function jackpotOpen(s){ return !run.jk[jackKey(s)]; }
function lightsOf(s){ return s==='SHROOM' ? run.shroomed.slice() : [s]; }
// the symbol filling every working spot, or ''
function fullOf(g){ let s=''; for(const c of g) for(const x of c){ if(x==='BROKEN') continue; if(dead(x)||(s&&x!==s)) return ''; s=x; } return s; }
function jackWin(res){ return allLines(res).find(w=>w.label==='JACKPOT'); }      // in the first grid or anywhere in a bubble chain
function markJack(res){
  const w=jackWin(res); if(!w) return;
  run.jk[jackKey(w.symbol)]=1; lightsOf(w.symbol).forEach(s=>{ run.lights[s]=1; });
  if(ORDER.every(s=>run.lights[s])){ run.lights={}; run.seven++; res.sevenPay=run.zen?77777:Math.min(1e300,run.quota*10); }      // all seven lit, over as many rounds as it takes
}

// ---------- pick your poison: from round 12, one curse with a prize every round. Burning cures them. ----------
const POISON_FROM=8;
const POISONS = {
  rust:     {e:'🦠', name:'Rust',        bad:'1 fewer spin every round',              good:'everything pays +60%', go:p=>{ p.spins=(p.spins||0)-1; p.pay+=.6; }},
  skulls:   {e:'💀', name:'Skulls',      bad:'a 💀 on every reel. 3 in a spin eat half your caps', good:'everything pays +150%', go:p=>{ p.skull=(p.skull||0)+1; p.pay+=1.5; }},
  inflation:{e:'🎈', name:'Inflation',   bad:'the store costs 50% more',              good:'+5 Mult', go:p=>{ p.price=(p.price||1)*1.5; p.pat=(p.pat||0)+1; }},
  crack:    {e:'🚫', name:'Cracked Glass', bad:'one spot on the machine breaks for good', good:'everything pays +100%', go:p=>{ breakCell(); p.pay+=1; }, ok:()=>run.px.broken.length<4},
  taxman:   {e:'🧛', name:'The Taxman',  bad:'lose 15% of your caps every round',     good:'+3 spins every round', go:p=>{ p.tax=1-(1-(p.tax||0))*.85; p.spins=(p.spins||0)+3; }},
  jinx:     {e:'🕷️', name:'Jinx',        bad:'Luck -2',                               good:'+10 Mult', go:p=>{ p.luck=(p.luck||0)-2; p.sym=(p.sym||0)+10; }},
  shark:    {e:'🦈', name:'Loan Shark',  bad:'the debt is 40% bigger',                good:'everything pays +100%', go:p=>{ p.debt=(p.debt||1)*1.4; p.pay+=1; }},
  blight:   {e:'🥀', name:'Blight',      bad:'🍒 is worth half',                      good:'☢️ and 🤖 are worth +100%', go:()=>{ valUp(['CHERRY'],.5); valUp(['ATOM','ROBOT'],2); }}
};
function rollPoison(){ return shuffle(Object.keys(POISONS).filter(k=>!POISONS[k].ok||POISONS[k].ok())).slice(0,3); }
function breakCell(){ const free=[]; for(let c=0;c<run.cols;c++) for(let r=0;r<run.rows;r++) if(!run.px.broken.some(b=>b[0]===c&&b[1]===r)) free.push([c,r]);
  const b=free[RNG.bounded(free.length)]; run.px.broken.push(b); run.locks=run.locks.filter(l=>l.c!==b[0]||l.r!==b[1]); }

// ---------- the cabinet itself: junk to diamond, by how deep the run is (looks only) ----------
const CABS=[ {at:1,name:'Junk'}, {at:4,name:'Patched Up'}, {at:7,name:'Chrome'}, {at:11,name:'Neon'}, {at:16,name:'Solid Gold'}, {at:24,name:'Diamond'} ];
function cabTier(r){ let t=0; CABS.forEach((c,i)=>{ if(r>=c.at) t=i; }); return t; }

// ---------- the road ahead: everything that opens later, and when ----------
function milestones(){
  const m=[], R=run.round; if(slotOn()) RULE_IDS.filter(k=>!rule(k)).forEach(k=>m.push({at:Math.max(R,R+ruleAt(k)-run.er),e:RULES[k].e,name:RULES[k].name,desc:RULES[k].desc+'. Buy it in the store',open:run.er>=ruleAt(k)})); if(slotOn()) STAGES.forEach((x,i)=>{ if(i>=(run.st||0)) m.push({at:Math.max(R,R+stageAt(i)-run.er),e:i?x.e:'❓',name:i?x.name.toLowerCase().replace(/^./,c=>c.toUpperCase()):'Something rattles',desc:i?x.desc:'This machine is not quite right',open:false}); });
  for(let i=run.grown;i<GROW.length&&!slotOn();i++) m.push({at:Math.max(R,growAt(GROW[i])), e:'🎰', name:GROW[i].name, desc:'Buy a '+GROW[i].name+' in the store', open:i===run.grown&&R>=growAt(GROW[i])});
  m.push({at:Math.max(R,R+burnAt()-run.er), e:'🔥', name:'Burn It Down', desc:'Sacrifice your build for a huge multiplier on your next climb, when you clear the round', open:run.er>=burnAt()});
  if(R<POISON_FROM) m.push({at:POISON_FROM, e:'🐍', name:'Poisons', desc:'A permanent curse every round, each with a big reward'});
  if(R<SUPER_FROM) m.push({at:SUPER_FROM, e:'🌶️', name:'Super symbols', desc:'Upgrade a symbol in the store: worth ×2, with a stronger power'});
  [[3,8,4],[6,10,5],[9,12,5]].forEach(x=>{ if(R<x[0]) m.push({at:x[0], e:'🃏', name:'More choices', desc:'Pick from '+x[1]+' charms and '+x[2]+' callers'}); });
  const nc=CABS[cabTier(R)+1]; if(nc) m.push({at:nc.at, e:'✨', name:nc.name+' cabinet', desc:'Your machine gets a new look'});
  return m.sort((a,b)=>a.at-b.at);
}

// ---------- state ----------
const SAVE_KEY = 'mrhouse_lucky38_v1', LIVES=2;
// miss the debt and the House gives you another go: half the debt, fresh spins
function secondChance(){ if(!(run.lives>0)) return false; run.lives--; run.quota=Math.max(1,Math.ceil(run.quota/2)); run.spinsLeft=Math.max(run.spinsLeft,6,Math.ceil(roundSpins()*.6)); run.bank=Math.max(run.bank,5*betOptions(run.er)[0]); run.don=0; return true; }
// Runs saved before everything added up: same position against the debt, readable numbers.
function shrinkSave(r){
  const t=[20,38,65,115,195,330]; let d=t[Math.min(r.er,6)-1];
  for(let k=7;k<=r.er;k++) d*=1.6+(.18*(k-6)+.4*Math.pow(Math.max(0,k-12),2))*(1+.8*r.burns);
  d=Math.min(1e300,d*Math.pow(25,r.burns)*(r.px.debt||1)); if(lvl('banker')>=5) d*=.75;
  const k=Math.min(1,quotaFor(r.er)/d);
  ['bank','quota','roundWon','totalWon','bestWin','nukeWon'].forEach(x=>{ r[x]=Math.ceil((r[x]||0)*k); });
  const up=(r.px.list||[]).reduce((a,p)=>a+({rust:.6,skulls:1.5,crack:1,shark:1}[p]||0),0); r.px.pay=1+up;
  for(const s in r.valx) if(r.valx[s]>1) r.valx[s]=1+.5*Math.round(Math.log(r.valx[s])/Math.log(1.5));
  r._pentacle=Math.min(50,r._pentacle||0); r.don=0; r.num=1; r.lives=LIVES;
  if(Math.abs(r.quota/quotaFor(r.er)-1)<.02) r.quota=quotaFor(r.er);
  r.bank=Math.max(r.bank,Math.ceil(quotaFor(r.er)/2));      // builds changed under their feet, so half the next debt is on the House
}
function freshPx(){ return {pay:1, broken:[]}; }
function freshRun(){
  return {
    v:2, num:1, round:1, er:1, burns:0, inferno:1, bank:START_BANK, quota:20, spinsLeft:BASE_SPINS,
    bet:2, charms:{}, fin:{}, leg:{}, callers:{}, perma:{}, px:freshPx(), lastPlays:[], totalWon:0, bestWin:0, phase:'title',
    mulls:0, freeUsed:0, freeSpins:0, insUsed:0, bailAt:-9, phoenix:false, shop:null, store:null,
    boost:{}, valx:{}, perk:{}, fed:0, heat:0, streak:0, spinNo:0, locks:[], autoLock:true, melt:0, don:0, over:0, roundWon:0, anger:1,
    lives:LIVES, grown:0, cols:5, rows:3, grid:null, _shrooms:0, _pentacle:0, shroomed:[], sup:{}, nukes:0, nukeWon:0, nukeAt:-9,
    paint:{}, art:{}, pearls:0, missRow:0, tide:0, vines:[], burning:[], seen:{}, pulls:0, wonYet:false, jk:{}, lights:{}, seven:0
  };
}

// ---------- reels ----------
function rebuildStrips(){
  const c=Object.assign({}, BASE_COUNTS), add=(s,n)=>{ c[s]=Math.max(0,(c[s]||0)+n); };
  for(const k in run.boost) add(k,run.boost[k]);
  add('ATOM', stk('atom_surplus')+(slotOn()?Math.ceil(lvl('reactor')/2):lvl('reactor'))); add('CAPS',stk('bag_man'));
  if(has('diamond_cut')) c.DIAMOND=Math.max(1,c.DIAMOND-stk('diamond_cut'));
  const l=stk('loaded'); if(l){ add('ROBOT',l); add('DIAMOND',l); add('BELL',-l); add('CHERRY',-l); }
  (run.shroomed||[]).forEach(s=>{ c.SHROOM=(c.SHROOM||0)+c[s]; c[s]=0; });
  if(lvl('guide')>=5 && run.phase==='play' && run.pulls<5 && strips){ let w=null; ORDER.forEach(s=>{ if(c[s]>0 && (!w||symVal(s,3)<symVal(w,3))) w=s; }); if(w) c[w]=0; }
  if(run.px.skull) c.SKULL=run.px.skull;
  capShare(c);
  const base=[]; for(const s in c) for(let i=0;i<c[s];i++) base.push(s);
  strips=base; return c;
}
// No symbol can take over the reels: past this share, more odds do nothing and the store says so
const MAX_SHARE=.4;
function capShare(c){ let t=0; for(const k in c) t+=c[k]; for(const k in c){ if(dead(k)||k==='SHROOM') continue; const rest=t-c[k], top=Math.floor(rest*MAX_SHARE/(1-MAX_SHARE)); if(rest>0&&c[k]>top){ t-=c[k]-top; c[k]=top; } } }
function symShare(s){ return strips.filter(x=>x===s).length/Math.max(1,strips.length); }
const oddsFull=s=>symChance(s,1)<=symChance(s)+1e-9;
function rollSym(){ return strips[RNG.bounded(strips.length)]; }
function symChance(sym, extra){
  const was=run.boost[sym]||0; run.boost[sym]=was+(extra||0);
  const c=rebuildStrips(); run.boost[sym]=was; rebuildStrips();
  let t=0; for(const k in c) t+=c[k]; return (c[isShroomed(sym)?'SHROOM':sym]||0)/t; }
function isShroomed(s){ return (run.shroomed||[]).indexOf(s)>=0; }
// the lowest-value symbols still on your reels become mushrooms
function growShrooms(){
  while(run.shroomed.length<Math.min(2,stk('shrooms'))){ const c=rebuildStrips(); let w=null; ORDER.forEach(s=>{ if(c[s]>0 && (!w || symVal(s,3)<symVal(w,3))) w=s; }); if(!w) break; run.shroomed.push(w); }
  rebuildStrips(); run.locks.forEach(l=>{ if(isShroomed(l.s)) l.s='SHROOM'; });
}
const pctTxt=x=>(x*100).toFixed(1)+'%';
function addBoost(sym,n){ run.boost[sym]=(run.boost[sym]||0)+n; rebuildStrips(); }
const ACE_COPY=.25, MUTATE=.5, BLAST=.12, SUPER_VAL=2, NUKE_PAY=5;
const dead=s=>!!(SY[s]&&SY[s].dead);
function luckLevel(){ return Math.max(0, 2*stk('four_leaf')+4*stk('rabbit_foot')+(run.perk.luck||0)+(run.px.luck||0)); }
function luckCap(){ return Math.floor(run.cols*run.rows*(run.leg.loaded_god?.45:.3)); }
function maxLocks(){ return Math.min(6,lvl('freezer')); }

// The grid you see when the reels stop: random stops, then Mirror, Luck and anything frozen.
function rollGrid(){
  const C=run.cols,R=run.rows,g=[]; for(let c=0;c<C;c++){ g.push([]); for(let r=0;r<R;r++) g[c].push(rollSym()); }
  const m=stk('mirror'); if(m>=1) g[C-1]=g[0].slice(); if(m>=2) g[C-2]=g[1].slice();
  run.locks.forEach(l=>{ g[l.c][l.r]=l.s; });
  run.px.broken.forEach(b=>{ g[b[0]][b[1]]='BROKEN'; });
  const L=Math.min(luckLevel(),luckCap()); if(L>0&&(!slotOn()||RNG.chance(.3))) applyLuck(g,L);
  if(run.zen && (run.bloom || RNG.bounded(90)===0)){ const o=ORDER.filter(s=>(run.boost[s]||0)>-99&&(s!=='ATOM'&&jackpotOpen(s)||s==='ATOM'&&!run.jk.ATOM)), s=o[RNG.bounded(o.length||1)]||'BELL'; return g.map(c=>c.map(()=>s)); }      // zen has no luck to build, so now and then the whole grid blooms
  return g;
}
function applyLuck(g,L){
  const n={}; g.forEach(col=>col.forEach(x=>{ if(!dead(x)) n[x]=(n[x]||0)+1; }));
  let t='ROBOT',best=-1; for(const s in n){ const v=n[s]*SYMVAL[s]; if(v>best){ best=v; t=s; } }
  let open=[]; g.forEach((col,c)=>col.forEach((x,r)=>{ if(x!==t && x!=='BROKEN' && !isLocked(c,r)) open.push([c,r]); }));
  shuffle(open).slice(0,L).forEach(p=>{ g[p[0]][p[1]]=t; });
}
function isLocked(c,r){ return run.locks.some(l=>l.c===c&&l.r===r); }
function around(c,r){ return [[c-1,r],[c+1,r],[c,r-1],[c,r+1]].filter(p=>p[0]>=0&&p[0]<run.cols&&p[1]>=0&&p[1]<run.rows); }

// Symbols act on each other. Returns steps for the screen: [{fx, cells:[{c,r,s}]}]
function react(g){
  const steps=[], C=run.cols, R=run.rows; let mutations=0;
  const open=(c,r)=>g[c][r]!=='BROKEN' && !isLocked(c,r);
  let ch=[];
  for(let c=1;c<C;c++) for(let r=0;r<R;r++) if(g[c][r]==='ACE' && open(c,r) && !dead(g[c-1][r]) && g[c-1][r]!=='ACE' && RNG.chance(sup('ACE')?.5:ACE_COPY)){ g[c][r]=g[c-1][r]; ch.push({c,r,s:g[c][r]}); }
  if(ch.length) steps.push({fx:'ace',cells:ch});
  const LR=lvl('reactor'), extra=stk('atom_infusion')+(LR>>1);
  const mutate=(src)=>{ const out=[]; src.forEach(p=>{ shuffle(around(p[0],p[1]).filter(q=>open(q[0],q[1])&&g[q[0]][q[1]]!=='ATOM'&&!dead(g[q[0]][q[1]]))).slice(0,extra+(sup('ATOM')||RNG.chance(slotOn()?.3:MUTATE)?1:0)).forEach(q=>{
      const s = LR && RNG.chance(.08) ? 'ASH' : 'ATOM'; g[q[0]][q[1]]=s; out.push({c:q[0],r:q[1],s}); if(s==='ATOM') mutations++; }); }); return out; };
  let atoms=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(g[c][r]==='ATOM') atoms.push([c,r]);
  ch=mutate(atoms); if(ch.length) steps.push({fx:'atom',cells:ch});
  if(LR>=5 && ch.length){ const more=mutate(ch.filter(x=>x.s==='ATOM').map(x=>[x.c,x.r])); if(more.length) steps.push({fx:'atom',cells:more}); }
  if(pair('arsonist','reactor') && run.heat>0){ const all=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(open(c,r)&&g[c][r]!=='ATOM') all.push([c,r]);
    const f=shuffle(all).slice(0,run.heat).map(p=>{ g[p[0]][p[1]]='ATOM'; mutations++; return {c:p[0],r:p[1],s:'ATOM'}; }); if(f.length) steps.push({fx:'fire',cells:f}); }
  const bots=[]; for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(g[c][r]==='ROBOT') bots.push([c,r]);
  const bite=stk('securitron'); ch=[];
  if(sup('ROBOT')){                       // bombs go off: everything touching one might become one
    const hit={}, chance=Math.min(.6,BLAST+.05*bite+(run.leg.juicer?.1:0));
    bots.forEach(p=>{ for(let a=-1;a<2;a++) for(let b=-1;b<2;b++){ const c=p[0]+a,r=p[1]+b; if((!a&&!b)||c<0||r<0||c>=C||r>=R||hit[c+','+r]) continue;
      if(open(c,r) && !dead(g[c][r]) && g[c][r]!=='ROBOT' && RNG.chance(chance)){ hit[c+','+r]=1; g[c][r]='ROBOT'; run.fed+=1+bite; ch.push({c,r,s:'ROBOT'}); } } });
    if(bots.length) steps.push({fx:'bomb',cells:ch,src:bots});
    return {steps,mutations};
  }
  bots.forEach(p=>{ const t=shuffle(around(p[0],p[1]).filter(q=>open(q[0],q[1])&&(g[q[0]][q[1]]==='CHERRY'||(bite&&g[q[0]][q[1]]==='BELL')))).slice(0,1);
    t.forEach(q=>{ run.fed+=1+bite; g[q[0]][q[1]]=run.leg.juicer?'ROBOT':rollSym(); ch.push({c:q[0],r:q[1],s:g[q[0]][q[1]]}); }); });
  if(ch.length) steps.push({fx:'robot',cells:ch});
  return {steps,mutations};
}

// ---------- what things are worth ----------
function cherryBunch(n){ n+=2*stk('cherry_bomb')+(sup('CHERRY')?2:0)-(slotOn()?2:0); return n<5 ? 1 : 2+Math.floor((n-5)/3); }
function fedMult(){ return Math.min(4,1+.02*run.fed); }
function symVal(sym, nCherry){
  let v=SYMVAL[sym]||0, up=run._shrooms||0; const x=run.valx[sym]||1;       // up = every "+% value", added together
  if(x<1) v*=x; else up+=x-1;
  if(sym==='CHERRY') v=(v+(x<1?x:1)*stk('cherry_bomb'))*cherryBunch(nCherry||0);
  if(sym==='ROBOT') up+=fedMult()-1;
  if(sym==='DIAMOND'){ const n0=Math.max(1,strips.filter(x=>x==='DIAMOND').length), n=sup('DIAMOND')?Math.min(2,n0):n0; v*=Math.max(.4,4/n); up+=.5*stk('diamond_cut'); }
  if(sym==='CAPS') up+=stk('scatter_caps');
  if(sym==='ATOM') up+=(slotOn()?.2:.5)*lvl('reactor')+.5*stk('atom_infusion');
  if(sup(sym)) v*=SUPER_VAL;
  return v*(1+up);
}
// Every flat bonus adds into one Mult. Nothing multiplies a multiplier, so the numbers stay readable.
function multG(){ return 1+MULT_STEP()*(3*stk('overclock')+2*stk('snowball')*snowStreak()+5*stk('holy_pattern')+2*(run._pentacle||0)+(run.px.sym||0)+5*(run.px.pat||0)); }
function foreverMult(){ return run.px.pay+.25*run.over+run.nukes+.5*run.seven+(run.leg.supernova?2:0)+(run.leg.infinity?1:0); }
function snowStreak(){ return Math.min(10,run.streak); }
function steadyMult(){ return multG()*foreverMult()*leverMult(); }   // multipliers that are always on
function rollerPay(){ return 1+.25*stk('high_roller'); }
function payUp(x){ return Math.min(1e300, Math.max(1, Math.round(x))); }

// Score a finished grid. Each shape has a base; then every charm, caller and curse multiplies the lot, one at a time.
function score(g, bet, o){
  o=o||{}; const C=run.cols,R=run.rows,P=patternsFor(C,R), trig=matches(g);
  let nCh=0,nSk=0; g.forEach((col,c)=>col.forEach((x,r)=>{ if(x==='CHERRY') nCh++; if(x==='SKULL') nSk++; }));
  const whole=fullOf(g); if(whole && g.some(c=>c.indexOf('BROKEN')>=0)){ const j=P[P.length-1]; trig.push({p:Object.assign({},j,{cells:j.cells.filter(m=>g[m.reel][m.row]!=='BROKEN')}),sym:whole}); }      // a cracked spot can't hold a symbol, so it doesn't count against a full grid
  let shapes=trig.filter(t=>!trig.some(u=>u.p!==t.p && !u.p.jack && (t.p.mask&u.p.mask)===t.p.mask && u.p.mask!==t.p.mask));
  const mid=Math.floor(R/2); if(has('middle_man')) shapes=shapes.filter(t=>t.p.cells.some(m=>m.row===mid));
  const bells=shapes.filter(t=>t.sym==='BELL').length, afford=run.bank>=run.quota;
  let wins=shapes.map(t=>{ const p=t.p, n=p.cells.length, frozen=!o.melt && p.cells.some(m=>isLocked(m.reel,m.row)); let b=symVal(t.sym,nCh)*p.mult*bet;
    const up=1+(n>=5?stk('big_shapes')+.5*(run.perk.big||0)+(run.leg.cathedral?2:0):n===3?.5*(run.perk.small||0):0)+(bells&&t.sym!=='BELL'?(sup('BELL')?1:.5)*Math.min(5,bells):0)+artShape(p.cells)+(t.sym==='ATOM'&&afford&&pair('banker','reactor')?1:0)+(frozen&&lvl('freezer')>=5?1:0);
    if(p.jack) b*=1+Object.keys(run.jk).length; if(p.jack && run.leg.loaded_god) b*=3;
    if(p.jack && t.sym==='ATOM' && sup('ATOM')) b*=NUKE_PAY;
    return {kind:'line',label:p.name,hue:p.hue,symbol:t.sym,cells:p.cells,base:b*up,raw:b,up,size:n,tier:p.mult,frozen}; });
  if(wins.some(w=>w.label==='JACKPOT')) wins=wins.filter(w=>w.label!=='JACKPOT'||jackpotOpen(w.symbol));
  wins.sort((a,b)=>(a.size-b.size)||(a.tier-b.tier)||(leftCol(a)-leftCol(b)));
  const nShapes=wins.length, LM=lvl('mechanic');
  if(nShapes && has('echo_call')){ const w=wins[nShapes-1]; for(let i=0;i<stk('echo_call');i++) wins.push(Object.assign({},w,{kind:'echo'})); }
  if(LM){ const arc=Math.min(.9,.1*LM)+(pair('arsonist','mechanic')?.05*run.heat:0), out=[];
    wins.forEach((w,i)=>{ w.up+=.2*LM*Math.min(i,5); w.base=w.raw*w.up; out.push(w); const lim=LM>=5?5:1;
      for(let k=0;k<lim;k++){ if(!((k===0&&w.frozen&&pair('freezer','mechanic'))||RNG.chance(arc))) break;
        out.push(Object.assign({},w,{kind:'arc',base:w.base*(pair('banker','mechanic')?2:1)})); } }); wins=out; }
  // the multiplier chain
  const F=[], add=(e,id,label,mul)=>{ if(Math.abs(mul-1)>1e-9) F.push({e,id,label,mul}); };
  if(wins.length){
    let q=1; const U=MULT_STEP(), pl=(e,id,n)=>{ if(n>0){ add(e,id,U<1?'+'+n*10+'%':'+'+n,(q+n*U)/q); q+=n*U; } };
    pl('⚡','overclock',3*stk('overclock')); pl('☃️','snowball',2*stk('snowball')*snowStreak()); pl('🎯','holy_pattern',5*stk('holy_pattern')); pl('⭐','pentacle',2*(run._pentacle||0)); pl('🕷️','',run.px.sym||0); pl('🎈','',5*(run.px.pat||0));
    if(has('power_surge') && run.spinNo%3===0) pl('🔋','power_surge',6*stk('power_surge'));
    if(has('lucky_seven') && run.spinNo%7===0) pl('7️⃣','lucky_seven',15*stk('lucky_seven'));
    if(has('last_call') && run.spinsLeft<3 && !o.melt) pl('🌙','last_call',6*stk('last_call'));
    if(has('middle_man') && nShapes) pl('➖','middle_man',5*stk('middle_man'));
    if(has('loner') && nShapes===1) pl('🐺','loner',6*stk('loner'));
    if(has('full_house') && new Set(shapes.map(t=>t.sym)).size>=3) pl('🎪','full_house',5*stk('full_house'));
    if(has('corner_store')){ const k=g[0][0]; if(!dead(k)&&g[0][R-1]===k&&g[C-1][0]===k&&g[C-1][R-1]===k) pl('🏪','corner_store',12*stk('corner_store')); }
    if(has('lucky_cat') && nShapes>=3) pl('🐱','lucky_cat',3*stk('lucky_cat'));
    // every percentage goes in one pool as well: a win is symbols, times Mult, times Bonus
    let p=1; const pc=(e,id,n)=>{ if(n>1e-9){ add(e,id,'+'+Math.round(n*100)+'%',(p+n)/p); p+=n; } };
    pc('🎩','high_roller',rollerPay()-1);
    let gold=0; for(const id in run.fin) gold+=finN(id,'gold'); pc('🥇','',.15*gold);
    const kinds=new Set(shapes.map(t=>t.sym)).size, LG=lvl('guide'), LD=lvl('diver'), mix=theMix();
    pc('🐠','@diver',.02*LD*(run.pearls||0));
    if(LG) pc('🐒','@guide',.06*LG*Object.keys(run.seen).length);
    if(on('lever','mechanic')) pc('⚙️','part-lever',.06*(run.pulls||0));
    if(on('sound','guide') && nShapes>1) pc('🥁','part-sound',.08*Math.min(5,nShapes-1));
    if(mix==='arsonist+diver' && !run.wonYet) pc('🌋','part-mix',1);
    if(mix==='diver+mechanic' && nShapes>=3) pc('🚢','part-mix',.3);
    if(mix==='arsonist+mechanic' && o.melt) pc('🏭','part-mix',.5);
    const LA=lvl('arsonist'), LB=lvl('banker'), LH=Math.max(LA,on('scene','arsonist')?1:0);
    if(LH) pc('🔥','@arsonist',.2*LH*(run.heat||0));
    if(LB && run.bank>run.quota) pc('🏦','@banker',.15*LB*Math.log2(run.bank/run.quota));
    if(o.mut && pair('mechanic','reactor')) pc('🔆','@mechanic',.05*o.mut);
    pc('🦠','',run.px.pay-1); pc('💫','',.25*run.over); pc('☣️','',run.nukes); pc('🌈','',.5*run.seven);
    if(run.leg.supernova) pc('🌋','!supernova',2);
    if(run.leg.infinity) pc('♾️','!infinity',1);
    // the only things that scale the whole lot: the lever, and what a caller costs you
    if(LG && kinds===1) add('🐒','@guide','×0.85',.85);
    if(LA && !o.melt && bet<allBets().slice(-1)[0]) add('🔥','@arsonist','×0.75',.75);
    if(LM && nShapes===1 && !slotOn()) add('🔧','@mechanic','×0.7',.7);
    if(leverMult()!==1) add('🕹️','part-lever','×'+leverMult(),leverMult());
    if(o.match) add('🔥','part-lever','×'+o.match,o.match);
    if(run.inferno>1&&!slotOn()) add('🔥','inferno','INFERNO ×'+fmtX(run.inferno),run.inferno);      // what you burned, on top of everything
  }
  F.sort((a,b)=>(a.mul<1?0:1)-(b.mul<1?0:1));      // anything that costs you comes off first, so the total on screen only ever climbs
  let M=1; F.forEach(f=>{ M*=f.mul; f.cum=M; });
  let baseSum=0; wins.forEach(w=>{ baseSum+=w.base; w.caps=payUp(w.base*M); });
  const res={grid:g, wins, stages:F, base:baseSum, comboCount:nShapes, jackpot:wins.some(w=>w.label==='JACKPOT'), skulls:nSk};
  res.win=Math.min(1e300,wins.reduce((a,w)=>a+w.caps,0));
  if(nShapes>=3 && has('shrooms')){ run._shrooms=Math.max(run._shrooms||0,stk('shrooms')); growShrooms(); }
  if(nShapes>=5 && has('pentacle')) run._pentacle=Math.min(50,(run._pentacle||0)+stk('pentacle'));
  return res;
}
function fmtX(x){ return x>=100?fmt(x):String(Math.round(x*100)/100); }
function leftCol(w){ let m=99; (w.cells||[]).forEach(c=>{ if(c.reel<m) m=c.reel; }); return m; }

function doSpin(bet){
  const raw=rollGrid(), g=raw.map(c=>c.slice()), bags=bagsIn(raw), hit=bags.length>=bagNeed(), ice=run.locks; if(hit) run.locks=ice.concat(bags.filter(b=>!isLocked(b[0],b[1])).map(b=>({c:b[0],r:b[1],s:'CAPS'})));      // enough 💰: nothing may touch them
  if(slotOn()) slotLines(raw).forEach(t=>t.p.cells.forEach(m=>{ if(!isLocked(m.reel,m.row)) run.locks=run.locks.concat({c:m.reel,r:m.row,s:t.sym}); }));      // a line you can see is a line you get paid for
  const re=react(g); artReact(g,re.steps); const landed=slotOn()?g.map(c=>c.slice()):null, pre=re.steps; if(landed){ re.steps=[]; nudge(g,re.steps); } run.locks=ice;
  const match=on('lever','arsonist') ? (RNG.chance(.5)?1.8:.5) : 0, res=score(g,bet,{mut:re.mutations,match});
  res.bet=bet; if(landed){ res.landed=landed; res.pre=pre; }
  if(hit) res.bags=bags; else if(landed&&bagsIn(g).length>=bagNeed()) res.bags=bagsIn(g);      // what you see land is what counts
  res.raw=raw; res.steps=re.steps; res.match=match;
  if(on('reels','diver') && res.win>0 && !res.jackpot){ res.casc=[]; let at=g, w=res.wins;
    for(let k=0;k<3;k++){ at=bubble(at,w); const x=score(at,bet,{casc:k+1,match}); res.casc.push({grid:at,res:x}); if(x.jackpot) res.jackpot=true; if(!x.win) break; res.win=Math.min(1e300,res.win+x.win); w=x.wins; if(x.jackpot) break; }
    res.end=at; }
  return res;
}
// ---------- HIGH STAKES: half or all of your caps, on your own machine, at Mr. House's odds ----------
const HS_WEIGHT={1:1, 2:3, 3:8, 4:10, 7:25, 8:30, 10:250};
let hsReel=null;
function hsPower(){ return 1+.25*Math.log10(Math.max(1,steadyMult())); }
const heatPay=()=>.2*Math.max(lvl('arsonist'),on('scene','arsonist')?1:0)*run.heat;      // same Heat bonus everywhere
function hsUnit(){ return 2*hsPower()*(rollerPay()+.2*lvl('arsonist')+heatPay()); }
function hsStake(kind){ return kind==='all' ? run.bank : Math.ceil(run.bank/2); }
function hsGrid(){ if(!hsReel){ hsReel=[]; ORDER.forEach(s=>{ for(let i=0;i<BASE_COUNTS[s];i++) hsReel.push(s); }); }
  return [0,1,2,3,4].map(()=>[0,1,2].map(()=>hsReel[RNG.bounded(hsReel.length)])); }
function hsPlace(small){
  const C=run.cols,R=run.rows; if(C===5&&R===3) return small;
  const P=patternsFor(C,R);
  for(let k=0;k<60;k++){ const oc=RNG.bounded(C-4), or=RNG.bounded(R-2), g=Array.from({length:C},()=>Array(R).fill(null)); let ok=true;
    small.forEach((col,c)=>col.forEach((x,r)=>{ g[c+oc][r+or]=x; }));
    const hit=(c,r)=>P.some(p=>p.cells.some(m=>m.reel===c&&m.row===r) && p.cells.every(m=>g[m.reel][m.row]===g[c][r]));
    for(let c=0;c<C&&ok;c++) for(let r=0;r<R&&ok;r++) if(!g[c][r]){ ok=false; for(const s of shuffle(ORDER)){ g[c][r]=s; if(!hit(c,r)){ ok=true; break; } } }
    if(ok) return g; }
  return null;
}
function doStakes(stake){
  if(slotOn()) return slotStakes(stake);
  let small=hsGrid(), g=hsPlace(small); while(!g){ small=hsGrid(); g=hsPlace(small); }
  const C=run.cols,R=run.rows,P=patternsFor(C,R), trig=[], unit=hsUnit();
  P.forEach(p=>{ const f=p.cells[0], s=g[f.reel][f.row]; for(const m of p.cells) if(g[m.reel][m.row]!==s) return; trig.push({p,sym:s}); });
  const wins=trig.filter(t=>!trig.some(u=>u.p!==t.p&&!u.p.jack&&(t.p.mask&u.p.mask)===t.p.mask&&u.p.mask!==t.p.mask)).map(t=>{ const b=stake*unit*(HS_WEIGHT[t.p.mult]||(t.p.jack?250:20));
    return {kind:'line',label:t.p.name,hue:t.p.hue,symbol:t.sym,cells:t.p.cells,base:b,caps:payUp(b),size:t.p.cells.length,tier:t.p.mult}; });
  wins.sort((a,b)=>(a.size-b.size)||(a.tier-b.tier)||(leftCol(a)-leftCol(b)));
  return {grid:g, raw:g, steps:[], stages:[], wins, comboCount:wins.length, win:Math.min(1e300,wins.reduce((a,w)=>a+w.caps,0)), base:0, skulls:0, jackpot:wins.some(w=>w.label==='JACKPOT'), classic:true};
}
// ---------- LOCKDOWN: 💰 lock in place, everything else keeps spinning. 3 pulls, and every new 💰 puts it back to 3 ----------
const LOCK_PULLS=3, BAG_NEED={15:5,20:6,24:7,25:7,30:8}, BAG_WAYS=[[1,50],[2,26],[3,14],[5,7],[10,3]], BAG_K={15:.6,20:.45,24:.2,25:.2,30:.19};
const PRIZES=[{id:'mini',name:'MINI',x:2.5,odds:260},{id:'minor',name:'MINOR',x:7,odds:90},{id:'major',name:'MAJOR',x:30,odds:18}], GRAND_X=120, BAG_RATE={15:.88,20:1.12,24:1.3,25:1.34,30:1.52};      // odds are per 10,000 💰
const bagNeed=()=>BAG_NEED[run.cols*run.rows]||6;
function bagsIn(g){ const L=[]; g.forEach((col,c)=>col.forEach((s,r)=>{ if(s==='CAPS') L.push([c,r]); })); return L; }
function meltReady(){ return run.melt>=100; }
// What an ordinary pull is worth on your machine right now, for every cap you bet. It plays a few dozen pulls on a copy of the run, so
// charms, callers and burns all count exactly as they do on the reels. The prizes on the board are multiples of this.
const WORTH_PULLS=80, SLOT_K={15:.3,20:.25,24:.16,25:.16,30:.14}, BAG_FILL=3;
function measureWorth(){
  const real=run, st=strips; let v=1; try{ const pack=JSON.stringify(real), W=[]; for(let i=0;i<WORTH_PULLS;i++){ if(i%20===0){ run=JSON.parse(pack); run.phase='play'; run.locks=[]; run.bloom=0; run.bank=Math.min(run.bank,run.quota); run.spinsLeft=5; rebuildStrips(); } run.spinNo++; const x=doSpin(1000); W.push(x.jackpot?0:x.win); }
    W.sort((a,b)=>a-b); const k=W.slice(0,Math.floor(W.length*.95)); v=k.reduce((a,b)=>a+b,0)/k.length/1000; } finally { run=real; strips=st; }
  return Math.max(.5,v); }
const worthKey=()=>JSON.stringify([run.charms,run.fin,run.leg,run.callers,run.perma,run.paint,run.sup,run.boost,run.px,run.perk,run.valx,run.cols,run.rows,run.inferno,run.over,run.nukes,run.seven,run.round]);
// measured again only when the build changes. Inside a round it never drops, so a prize on the board can't shrink while you look at it
function pullWorth(){ const k=worthKey(); if(!run.worth||run.worth.k!==k){ const was=run.worth, v=measureWorth(); run.worth={k,r:run.round,v:was&&was.r===run.round&&was.b===run.burns?Math.max(was.v,v):v,b:run.burns}; } return run.worth.v; }
// Major and Grand creep up with every pull until somebody wins them
function pot(id){ return id==='major'?1+(run.pot&&run.pot.major||0):id==='grand'?1+(run.pot&&run.pot.grand||0):1; }
function prizeOf(id,bet){ const x=id==='grand'?(slotOn()?GRAND_X/2:GRAND_X):PRIZES.find(p=>p.id===id).x; return payUp(x*pot(id)*bet*pullWorth()); }
function growPots(){ const P=run.pot||(run.pot={major:0,grand:0}); P.major=Math.min(2,P.major+.01); P.grand=Math.min(4,P.grand+.01); }
function newBag(bet,unit,won){
  let x=RNG.bounded(10000); const sw=1+(slotOn()?stk('sweetener'):0); for(const p of PRIZES){ if(x<p.odds*sw){ if(p.id!=='mini'&&won[p.id]) break; won[p.id]=1; return {prize:p.id,v:prizeOf(p.id,bet)}; } x-=p.odds*sw; }
  let t=RNG.bounded(100); for(const [w,o] of BAG_WAYS){ if(t<o) return {v:payUp(w*unit)}; t-=o; } return {v:payUp(unit)}; }
// the whole thing is decided here, before anything moves
function lockSpin(bet){
  const C=run.cols,R=run.rows,all=[],have={},won={}, broken=(c,r)=>run.px.broken.some(b=>b[0]===c&&b[1]===r); for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(!broken(c,r)) all.push([c,r]);
  const furnace=theMix()==='arsonist+mechanic'?1.5:1, unit=(slotOn()?SLOT_K[C*R]||.5:BAG_K[C*R]||.24)*bet*pullWorth()*furnace*(1+.5*stk('scatter_caps'))*(sup('CAPS')?1.5:1), bags=[], put=(p,t)=>{ have[p[0]+','+p[1]]=1; const b=Object.assign({c:p[0],r:p[1],t},newBag(bet,unit,won)); bags.push(b); return b; };
  let start=(run.bags||[]).filter(p=>all.some(q=>q[0]===p[0]&&q[1]===p[1])); if(start.length<bagNeed()) start=start.concat(shuffle(all.filter(q=>!start.some(p=>p[0]===q[0]&&p[1]===q[1]))).slice(0,bagNeed()-start.length)); start.forEach(p=>put(p,0));
  const rolls=[]; let left=lockPulls(); const lure=Math.min(1.6,.75+symShare('CAPS')*1.9), rate=lure*(BAG_RATE[C*R]||1.2)/all.length;
  while(left>0 && bags.length<all.length){ left--; const fresh=all.filter(p=>!have[p[0]+','+p[1]]&&RNG.chance(rate*(1+.6*bags.length/all.length))).map(p=>put(p,rolls.length+1)); if(fresh.length) left=lockPulls(); rolls.push({left,fresh}); }
  const full=bags.length>=all.length, grand=full?prizeOf('grand',bet):0; let win=grand; bags.forEach(b=>{ win=Math.min(1e300,win+b.v); });
  const g=Array.from({length:C},(_,c)=>Array.from({length:R},(_,r)=>broken(c,r)?'BROKEN':have[c+','+r]?'CAPS':'')); for(let c=0;c<C;c++) for(let r=0;r<R;r++) if(!g[c][r]){ do g[c][r]=rollSym(); while(g[c][r]==='CAPS'&&strips.some(s=>s!=='CAPS')); }
  if(won.major&&run.pot) run.pot.major=0; if(full&&run.pot) run.pot.grand=0; run.bags=null;
  const res={bags,rolls,full,grand,win,won:Object.keys(won),grid:g,jackpot:full,wins:full?[{kind:'line',label:'JACKPOT',symbol:'CAPS',cells:[]}]:[],lock:true}; if(full) markJack(res); return res;
}

// ---------- after a normal pull: heat, streaks, meter, glass ----------
function afterMath(res, hs){
  const won=res.win>0, LA=lvl('arsonist'); if(!hs) growPots();
  if(!hs) markJack(res);
  if(won){ run.heat=on('scene','arsonist')?(run.heat>>1)+1:0; if(!hs) run.streak++; run.melt=Math.min(100,run.melt+Math.round((on('sound','mechanic')?1.5:1)*(3+(theMix()==='guide+mechanic'?3:0)+Math.min(9,res.comboCount)+res.wins.filter(w=>w.kind==='line'&&w.symbol==='CAPS').length*6*(1+stk('scatter_caps'))*(sup('CAPS')?2:1)))); }
  else { if(LA||on('scene','arsonist')) run.heat=Math.min(5,run.heat+(pair('arsonist','freezer')?2:1)); if(!hs) run.streak=0; }
  if(slotOn()&&!hs) run.melt=Math.min(100,run.melt+BAG_FILL*bagsIn(res.landed||res.raw).length);
  if(res.bags){ run.bags=res.bags; run.melt=100; }
  if(!hs) rigCheck(res);
  res.shattered=[];
  if(won) for(const id in run.fin){ for(let i=finN(id,'glass');i>0;i--) if(RNG.bounded(25)===0){ run.fin[id].glass--; run.charms[id]--; res.shattered.push(id); } if(run.charms[id]<=0) delete run.charms[id]; }
  if(res.shattered.length){ trimInsurance(); rebuildStrips(); }
  if(!hs){ run.locks.forEach(l=>{ l.left--; }); run.locks=run.locks.filter(l=>l.left>0); artAfter(res,won); }
}
// Freezer picks for you: the symbol closest to a line, on its best row
function autoFreeze(g){
  const n=maxLocks(); if(!n || !run.autoLock || iceCount()>=n) return;
  let best=null; for(let r=0;r<run.rows;r++){ const by={}; for(let c=0;c<run.cols;c++){ const s=g[c][r]; if(!dead(s)) (by[s]=by[s]||[]).push(c); }
    for(const s in by){ const kept=run.locks.filter(l=>l.r===r&&l.s===s).length, v=(Math.min(n,by[s].length)+kept*2)*10+symVal(s,5); if(!best||v>best.v) best={v,r,s,cs:by[s]}; } }
  if(!best) return;
  best.cs.forEach(c=>{ if(iceCount()<n && !isLocked(c,best.r)) run.locks.push({c,r:best.r,s:best.s,left:lockLife()}); });
}
function lockLife(){ return pair('freezer','reactor')?5:3; }

// ---------- small getters ----------
function roundSpins(){ return Math.max(3, BASE_SPINS+3*stk('deadline')+(run.perk.spins||0)+(run.px.spins||0)-(lvl('freezer')>>1)-(on('lever','diver')?3:0)+(on('lever','guide')?4:0)+(theMix()==='diver+guide'?1:0)); }
function mullMax(){ return stk('mulligan')+(lvl('diver')>=5?1:0); }
function freeNow(){ return run.freeSpins>0 || stk('comp')>run.freeUsed; }
function insuranceLeft(){ return stk('insurance')-(run.insUsed||0); }
function trimInsurance(){ run.insUsed=Math.min(run.insUsed||0,stk('insurance')); }      // losing a used copy must not eat the next one
function interestRate(){ return (.2*stk('interest')+.05*lvl('banker'))*(pair('banker','freezer')?2:1); }

// ---------- offers ----------
function offerCount(){ return Math.min(12, 6+2*Math.floor(run.round/3)); }
function stockCount(){ return Math.min(8, offerCount()); }
function finishChance(){ return Math.min(.35, .05+.015*run.round); }
function rollDraft(n){
  const r=run.round, w={common:Math.max(1,6-Math.floor(r/2)), uncommon:3+Math.floor(r/4), rare:1+Math.floor(r/3)};
  const pool=CHARM_IDS.filter(id=>charmFits(id)&&!(CHARMS[id].max && stk(id)>=CHARMS[id].max)), pick=[];
  while(pick.length<n && pool.length){
    let t=0; pool.forEach(id=>{ t+=w[CHARMS[id].rar]; }); let x=RNG.bounded(t), i=0; while((x-=w[CHARMS[pool[i]].rar])>=0) i++;
    const id=pool.splice(i,1)[0]; pick.push(id+(RNG.chance(finishChance()) ? ':'+['gold','gold','gold','ghost','ghost','glass','glass'][RNG.bounded(7)] : ''));
  }
  return pick;
}

// ---------- overkill: caps won in ONE round, measured against the debt ----------
function overkill(){                     // applied when you pay up; returns what you got
  const x=run.roundWon/run.quota, got=[];
  if(x>=10){ const ids=Object.keys(run.charms).filter(id=>!CHARMS[id].max && cnt(id)>['gold','ghost','glass'].reduce((a,f)=>a+finN(id,f),0));
    if(ids.length){ const id=ids[RNG.bounded(ids.length)], f=RNG.chance(.5)?'ghost':'gold'; run.fin[id]=run.fin[id]||{}; run.fin[id][f]=finN(id,f)+1; got.push(['10×',CHARMS[id].e+' '+CHARMS[id].name+' turns '+FINISH[f].name]); } }
  if(x>=100){ run.over++; got.push(['100×','Everything pays +25% forever. Survives burning']); }
  if(x>=1000){ const l=Object.keys(LEGENDS).filter(k=>!run.leg[k]); if(l.length){ const k=l[RNG.bounded(l.length)]; run.leg[k]=1; got.push(['1000×',LEGENDS[k].e+' '+LEGENDS[k].name+', no ingredients needed']); } }
  rebuildStrips(); return got;
}

// ---------- burn it down ----------
function burnAt(){ return run.burns?6:8; }        // the first burn takes the longest. After that, burn as often as you like
function canBurn(){ return run.phase==='shop' && run.shop && !run.shop.starter && run.er>=burnAt() && !!topCaller(); }
const keepGain=id=>Math.min(MAXL-(run.perma[id]||0),run.callers[id]||0);      // a caller can be locked in up to level 5
function topCaller(){ let b=null; CALLER_IDS.forEach(id=>{ if((run.callers[id]||0)>0 && (!b || keepGain(id)>keepGain(b) || (keepGain(id)===keepGain(b)&&run.callers[id]>run.callers[b]))) b=id; }); return b; }
// Everything you burn feeds the fire. The rarer it is the hotter it burns, and every round you held on past the first chance makes the lot worth more.
const BURN_PTS={common:1,uncommon:2,rare:4,finish:3,legend:12,sup:6,level:3,poison:3}, HOLD=.15, STOKE=1;
// ranks: [multiplier needed, name, crest, three colours]. Each one has its own frame
const FIRES=[[1,'Campfire','🪵',['#8a5a2b','#d99a4e','#5a3515']],[10,'Bonfire','🔥',['#ff7a1c','#ffd07a','#8a2a00']],[25,'Wildfire','🌪️',['#ff4a00','#ffb347','#7a1200']],[50,'Firestorm','⚡',['#ff2d2d','#ffe14a','#6a0010']],[100,'Hellfire','😈',['#c4001a','#ff6a5a','#2a0008']],[200,'The Sun','☀️',['#ffc400','#fff6b0','#ff7a00']],
  [500,'Red Giant','🔴',['#ff3b1f','#ff9d7a','#5a0a00']],[1000,'Nova','💥',['#7fe9ff','#ffffff','#1b6fd6']],[2500,'Neutron Star','🌟',['#b7c8ff','#ffffff','#5a4bff']],[5000,'Black Hole','⚫',['#7a2cff','#ffb060','#05000c']],[10000,'Big Bang','🌌',['#ff4fd8','#7fffd4','#3a1aff']],[25000,'Eternity','♾️',['#ffd700','#ffffff','#ff4fd8']]];
const fireRank=x=>x>1?FIRES.reduce((a,f,i)=>x>=f[0]?i+1:a,0):0, fireName=x=>FIRES[Math.max(0,fireRank(x)-1)][1];
const relicSlots=()=>Math.min(6,1+Math.floor(run.burns/3));      // the more you have burned, the more you can carry out
function pyre(keep,relic,wait){
  const relics=[].concat(relic||[]), list=[], put=(e,name,n,each,kind)=>{ if(n>0) list.push({e,name,n,pts:n*each,kind}); };
  CHARM_IDS.forEach(id=>{ const n=cnt(id)-(relics.indexOf(id)>=0?1:0), c=CHARMS[id]; put(c.e,c.name,n,BURN_PTS[c.rar],c.rar); });
  let fin=0; for(const id in run.fin) for(const k in run.fin[id]) fin+=run.fin[id][k]; put('🥇','Gold, Ghost and Glass finishes',fin,BURN_PTS.finish,'finish');
  for(const id in run.leg) put(LEGENDS[id].e,LEGENDS[id].name,1,BURN_PTS.legend,'legendary');
  for(const s in run.sup) put(SUPER[s].e,SUPER[s].name,1,BURN_PTS.sup,'super');
  CALLER_IDS.forEach(id=>{ if(id!==keep) put(CALLERS[id].e,CALLERS[id].name,run.callers[id]||0,BURN_PTS.level,'caller'); });
  (run.px.list||[]).forEach(k=>{ const x=list.find(y=>y.poison===k); if(x){ x.n++; x.pts+=BURN_PTS.poison; } else list.push({e:POISONS[k].e,name:POISONS[k].name,n:1,pts:BURN_PTS.poison,kind:'poison',poison:k}); });
  const pts=list.reduce((a,x)=>a+x.pts,0), held=Math.max(0,run.er-burnAt())+(wait||0), hold=1+HOLD*held, shy=slotOn()&&(run.shy||[]).some(m=>(run.modes||[]).includes(m));
  return {list,pts,held,hold,shy,gain:Math.max(1,Math.round(pts*hold/10*(shy?SHY:1)*(1+STOKE*run.burns)))};
}
// walk: leave for another machine. Nothing is gained, nothing you already earned is lost, and it does not count as a burn
function burnDown(keep,relic,walk){
  const P=walk?{gain:0,list:[]}:pyre(keep,relic), slots=relicSlots(), stays=k=>k===keep||walk&&run.perma[k]; run.shy=walk?(run.modes||[]).slice():null; run.inferno=Math.max(1,run.inferno||1)+P.gain;
  run.lastBurn={gain:P.gain,rounds:run.er,pile:P.list.slice().sort((a,b)=>b.pts-a.pts).slice(0,18).map(x=>x.e)};
  if(!walk) run.perma[keep]=Math.max(run.perma[keep]||0,Math.min(MAXL,(run.perma[keep]||0)+(run.callers[keep]||0))); run.callers={};
  run.charms={}; run.fin={}; run.leg={}; run.boost={}; run.valx={}; run.perk={}; run.px=freshPx();
  run.fed=0; run.heat=0; run.streak=0; if(run.full) run.full.n=0; run.locks=[]; run.melt=0; run.bags=null; run.pot=null; run.insUsed=0; run._shrooms=0; run._pentacle=0; run.shroomed=[]; run.sup={};
  run.art=Object.fromEntries(Object.entries(run.art).filter(([k])=>stays(k))); SLOT_IDS.forEach(k=>{ if(!stays(run.paint[k])) delete run.paint[k]; }); run.pearls=0;
  if(!walk) run.burns++; run.er=0; run.anger=1; if(slotOn()){ plainSlot(); run.bank=SLOT_BANK*stakes(); } else run.bank=Math.max(START_BANK,Math.round(quotaFor(1)*1.5)); [].concat(relic||[]).slice(0,slots).forEach(id=>{ run.charms[id]=1; run.fin[id]={gold:1}; }); rebuildStrips();
  return P;
}

// ---------- the nuke ----------
// Fill the grid with ☣️. It pays a fortune, everything pays double for good, and then the fallout scrambles your whole build.
function isNuke(res){ const w=res.jackpot&&jackWin(res); return !run.zen && !!w && sup('ATOM') && w.symbol==='ATOM'; }
function fallout(won){
  run.nukes++; run.nukeAt=run.round; if(!run.nukeFirst) run.nukeFirst=run.round; run.nukeWon=Math.min(1e300,(run.nukeWon||0)+won);
  delete run.sup.ATOM; if(run.boost.ATOM>0) run.boost.ATOM=0;                // the reels cool back down to ☢️
  const n=Object.keys(run.charms).reduce((a,k)=>a+cnt(k),0), fins=[]; for(const id in run.fin) for(const f in run.fin[id]) for(let i=0;i<run.fin[id][f];i++) fins.push(f);
  const legs=Object.keys(run.leg).length; run.charms={}; run.fin={}; run.leg={};
  const pool=CHARM_IDS.filter(id=>!CHARMS[id].max&&charmFits(id));
  for(let i=0;i<n;i++){ const id=pool[RNG.bounded(pool.length)]; run.charms[id]=cnt(id)+1; if(i<fins.length){ run.fin[id]=run.fin[id]||{}; run.fin[id][fins[i]]=finN(id,fins[i])+1; } }
  shuffle(Object.keys(LEGENDS)).slice(0,legs).forEach(k=>{ run.leg[k]=1; });
  const ids=Object.keys(run.callers).filter(k=>run.callers[k]>0), lv=ids.map(k=>run.callers[k]), to=shuffle(CALLER_IDS); run.callers={}; lv.forEach((v,i)=>{ run.callers[to[i]]=v; });
  run.locks=[]; run.melt=0; run.bags=null; run.heat=0; run.shroomed=[]; run._shrooms=0; run._pentacle=0;
  run.insUsed=0; rebuildStrips(); checkFusions();
}
const SUPER_ORDER=['CHERRY','BELL','ACE','CAPS','DIAMOND','ROBOT','ATOM'];
const NUKE_WIN=1, NUKE_MAX=3;                 // one nuke beats the House. Two more upgrade the win
const SUPER_FROM=2, SUPER_BUYS=2, NUKE_NEEDS=3, NUKE_COOL=2;
function superOpen(sym){                    // '' when you can buy it, otherwise why not
  if(sup(sym)) return 'OWNED'; const R=run.round+(run.phase==='shop'?1:0); if(R<SUPER_FROM) return 'opens round '+SUPER_FROM;
  if(run.store&&run.store.supers>=SUPER_BUYS) return SUPER_BUYS+' a round';
  if(sym==='ATOM'){ const have=Object.keys(run.sup).filter(k=>k!=='ATOM').length; if(have<NUKE_NEEDS) return 'needs '+(NUKE_NEEDS-have)+' more super symbol'+(NUKE_NEEDS-have>1?'s':'');
    if(R-run.nukeAt<NUKE_COOL) return 'cooling down until round '+(run.nukeAt+NUKE_COOL); }
  return '';
}
function goSuper(sym){ run.sup[sym]=1; rebuildStrips(); }

// ---------- the store ----------
function newStore(){ run.store={stock:rollDraft(stockCount()), buys:0, boosts:0, restocks:0, spins:0, supers:0}; }
function storeDebt(){ return quotaFor(run.phase==='shop' && !(run.shop&&run.shop.starter) ? run.er+1 : run.er); }
const BOOST_COST={ATOM:.30,ROBOT:.24,DIAMOND:.20,CAPS:.16,ACE:.14,BELL:.12,CHERRY:.12};
function ladder(b,n){ return Math.pow(b,n*(n+1)/2); }      // each buy costs more than the last, and the steps get bigger
function priceMul(){ return (run.px.price||1)*(1+.1*lvl('banker')+(slotOn()?.05*lvl('mechanic'):0))*(theMix()==='arsonist+guide'?.9:1); }
function storePrice(kind,id){
  const d=storeDebt(), s=run.store, m=priceMul(), up=x=>Math.min(1e300,Math.ceil(x*m));
  if(kind==='charm'){ const c=CHARMS[offId(id)]; return up(Math.max(c.price, d*({common:.35,uncommon:.6,rare:1})[c.rar])*ladder(1.9,s.buys)*(offFin(id)?1.5:1)); }
  if(kind==='boost') return up(Math.max(50*BOOST_COST[id], d*BOOST_COST[id])*ladder(1.4,s.boosts));
  if(kind==='restock') return up(Math.max(5, d*.06)*ladder(1.6,s.restocks));
  if(kind==='grow') return up(d*.8);
  if(kind==='rule') return up(d*RULES[id].cost);
  if(kind==='super') return up(Math.max(40,d*SUPER[id].cost));
  if(kind==='reroll') return up(Math.max(6,d*.08)*ladder(1.5,run.shop.rerolls));
  return up(Math.max(12, d*.2)*ladder(2,s.spins));
}
function growOpen(){ const g=nextGrow(); return g && run.round+(run.phase==='shop'?1:0)>=growAt(g) ? g : null; }
const growAt=g=>g.at;
function growNow(){ const g=nextGrow(); run.cols=g.c; run.rows=g.r; run.grown++; run.locks=[]; }
// You can only walk away with so much. Spend the rest in the store before you leave.
const CARRY=8;
function carryCap(){ return quotaFor(run.er+1)*CARRY; }
function canBuy(p){ return run.bank-p >= 1; }

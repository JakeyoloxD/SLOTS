function stopCelebration(){
  coinsOff=true;
  hpTimers.forEach(t=>clearInterval(t)); hpTimers=[];
  cancelAnimationFrame(hpRAF); hpRAF=0;
  $('scrim-handpay').classList.remove('flash');
  document.body.classList.remove('noscroll');
  document.querySelector('.jp-inner').classList.remove('app-shake'); $('jp-ring').classList.remove('go');
  parts=parts.filter(p=>!p.spr); blasts=[]; bolts=[]; vib(0); FXCUR=FXCOL;                 // coins leave with the takeover
  $('scrim-handpay').classList.remove('nuking'); $('nuke').classList.remove('boom'); $('jp-ring').classList.remove('pulse');
}

// ---------- last play recall ----------
function recordPlay(res, bet, free){
  run.lastPlays.unshift({
    t:new Date().toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',second:'2-digit'}),
    reels:res.grid[0].map((_,k)=>res.grid.map(c=>SY[c[k]].e).join('')).join('<br>'),
    bet:free?'FREE':fmt(bet), win:res.win, run:res.comboCount,
    bankAfter:run.bank
  });
  if(run.lastPlays.length>5) run.lastPlays.pop();
}
function showRecall(){
  const b=$('recall-body');
  if(!run || run.lastPlays.length===0){ b.innerHTML='<p style="color:var(--dim)">No plays yet.</p>'; }
  else{
    b.innerHTML = run.lastPlays.map((p,i)=>(
      '<div style="border-bottom:1px solid rgba(255,215,0,.18);padding:7px 0">'+
      '<b>#'+(run.lastPlays.length-i)+'</b> &middot; '+p.t+'<br>'+
      '<span style="font-size:1.2rem">'+p.reels+'</span><br>'+
      'bet '+p.bet+' &middot; '+(p.win>0?('WIN +'+fmt(p.win)+' caps ('+p.run+' shape'+(p.run===1?'':'s')+')'):'no win')+
      ' &middot; caps after: '+fmt(p.bankAfter)+'</div>'
    )).join('');
  }
  openOnly('scrim-recall');
}

// ---------- paytable + info ----------
const fmtVal=v=> v>=1000 ? fmt(v) : String(Math.round(v*10)/10);
function buildPaytable(){
  let html='<tr><th>Sym</th><th>Chance</th><th>Value</th><th>What it does</th></tr>';
  ORDER.filter(s=>!isShroomed(s)).concat(run.shroomed.length||has('shrooms')?['SHROOM']:[]).forEach(s=>{ html+='<tr><td class="sym">'+SY[s].e+'</td><td>'+pctTxt(symChance(s))+'</td><td>'+fmtVal(symVal(s,0))+'</td><td class="nm">'+SY[s].does+'</td></tr>'; });
  html+='<tr><th colspan="4">Shapes on your '+run.cols+'×'+run.rows+' machine</th></tr>';
  const seen={}, C=run.cols, RR=run.rows;
  if(slotOn()){ const d=(on,t,m)=>{ let g=''; for(let y=0;y<RR;y++) for(let c=0;c<C;c++) g+='<i'+(on.some(p=>p[0]===c&&p[1]===y)?' class="on"':'')+'></i>'; html+='<tr><td><span class="shape" style="grid-template-columns:repeat('+C+',9px)">'+g+'</span></td><td colspan="2">'+t+'</td><td>×'+m+'</td></tr>'; }, M=RR>>1, line=L=>Array.from({length:L},(_,i)=>[i,M]);
    for(let L=3;L<=C;L++) d(line(L),L+' reels in a row from the first'+(rule('any')?' or second':''),LINE_PAY[L]); d([[0,0],[1,1],[2,2]],'Lines can step up or down one row at a time',1); d([[0,M],[1,M],[1,M-1],[2,M]],'Each extra match joined to a line','1.2');
    if(rule('col')) d([[1,0],[1,1],[1,2]],'3 in one reel',1); if(rule('square')) d([[1,0],[2,0],[1,1],[2,1]],'Square',3); if(rule('big')){ d([[0,2],[1,1],[2,0],[3,1],[4,2],[1,2],[2,2],[3,2]],'Triangle, either way up',40); d([[1,0],[2,0],[3,0],[0,1],[1,1],[3,1],[4,1],[1,2],[2,2],[3,2]],'The Eye',60); }
    const all=[]; for(let c=0;c<C;c++) for(let y=0;y<RR;y++) all.push([c,y]); d(all,'Jackpot: the whole grid',250); RULE_IDS.filter(k=>!rule(k)).forEach(k=>{ html+='<tr><td class="sym">🔒</td><td colspan="3">'+RULES[k].name+': '+RULES[k].desc+'. In the store from round '+Math.max(run.round,run.round+ruleAt(k)-run.er)+'</td></tr>'; }); $('pt-lead').textContent='Lines pay from the first reel. A win is the symbol\'s value, times the line, times your bet. Chance and value include your charms, calls and boosts.'; $('pt-note').textContent='On a fresh machine about 1 pull in 3 wins, and the reels alone pay back a bit less than you bet. Lockdowns, charms and broken rules are how you get ahead.'; $('paytable-tbl').innerHTML=html; return; }
  patternsFor(C,RR).forEach(p=>{ if(seen[p.name]) return; seen[p.name]=1;
    let g=''; for(let y=0;y<RR;y++) for(let c=0;c<C;c++) g+='<i'+(p.mask>>(c*RR+y)&1?' class="on"':'')+'></i>';
    html+='<tr><td colspan="3"><span class="shape" style="grid-template-columns:repeat('+C+',9px)">'+g+'</span></td><td>×'+p.mult+'</td></tr>'; });
  $('paytable-tbl').innerHTML=html;
}
function buildInfo(){
  const P=(t,x)=>'<p><b>'+t+'</b> '+x+'</p><br>';
  $('info-body').innerHTML =
    P('The debt.','Win caps, then CASH OUT to pay the round\'s debt. What is left carries over, up to '+CARRY+' times the next debt, so spend big in the store. Miss it and you lose a ❤️, but get half the debt and fresh spins. Miss it with none left and the run is over. There is no final round.')+
    P('Progress.','Tap ▤ or the round number for the progress page: your cabinet, machine, callers, fusions, and every unlock still ahead.')+
    P('The cabinet.','It starts as junk and gets better the deeper you go: '+CABS.map(c=>c.name+' (round '+c.at+')').join(', ')+'. Looks only.')+
    P('The symbols act.','When the reels stop, symbols change each other before anything pays. ♠️ copies, ☢️ mutates, 🤖 eats. The Symbols page (▤) says what each one does.')+
    (slotOn()?P('Lines.','A win is the same symbol on the first 3 reels or more, straight or stepping one row at a time. About 1 pull in 3 wins. When a line is still alive the next reel lights up and turns slower. The result is already decided, the machine just makes you wait for it. Symbols use their powers while the reels turn, so nothing changes once they stop.')+(run.st?P('The open board.',run.modes.map(m=>MODES[m].e+' '+MODES[m].name+': '+MODES[m].desc).join(' ')+' Turn it on with the '+MODES[rigMode()].e+' button and it opens between pulls. The reels deal the board, you work it. Matches pop, new symbols drop in from your reels, and it all pays at the bet you last pulled with. 4 pays much more than 3, and 5 much more than 4. You get '+RIG_START+' matches a round and '+RIG_MORE+' more for a line of 🍒, or '+rigNeed()+' of them anywhere. You can hold '+RIG_MAX+', and they carry over.')+P('Walk away.','If you don\'t like how this machine came apart, leave when you clear a round. You lose the build and gain nothing, but the next machine is always different.'):P('This machine.','It looks like a plain slot. Keep an eye on it.'))+P('Breaking the rules.','The store sells the rules themselves: columns, squares, lines from the second reel, then the big shapes. Each one switches on for the rest of the run.'):'')+
    P('Scoring.',slotOn()?'A win is the symbols, times the line, times your Mult, times your Bonus %. Charms add to Mult and Bonus, and nothing multiplies a multiplier.':'Matching symbols in any shape pay. A smaller shape inside a bigger one does not count, except under the Jackpot. A win is the symbols, times your Mult, times your Bonus %. Every +Mult adds to one number and every +% adds to the other.')+
    P('Callers.','Each round you take one call. The same caller again means a higher level, stronger powers and more of their colour on the machine. Two callers at level 3 unlock a pair bonus. Level 5 unlocks something big.')+
    P('Your machine.','🐠 🐒 🔥 🔧 are builders. Each time you side with one, they redo a part: scene, frame, reels, lever or sound. Painting over a part keeps the old one, so you can swap between rounds. Give two builders two parts each and they blend. Each scene also has its own tune, and your wins play it. The Sound part picks the instrument.')+
    P('Jackpots.','Fill the whole grid with one symbol. Cracked spots don\'t count. Each symbol can only jackpot once a round, and each extra one that round pays more. The seven lights stay lit all run, and lighting all seven pays 10 times the debt and makes everything pay +50% forever.')+
    P('Finishes and fusions.','Gold, Ghost and Glass charms carry a bonus. Own the right charms and they fuse into a legendary, and you keep the ingredients.')+
    P('Super symbols.','From round '+SUPER_FROM+' the store upgrades '+SUPER_BUYS+' symbols a round. A super symbol is worth ×2, has a stronger power and its own jackpot. Burning loses them.')+
    P('The nuke.','Own any '+NUKE_NEEDS+' other supers and you can buy ☣️. Fill the grid with it for a NUKE: '+NUKE_PAY+' times a normal jackpot, everything pays +100% for good. Then the fallout rerolls every charm and legendary, shuffles your caller levels, and turns ☣️ back into ☢️. One nuke beats the House. Two more in the same run upgrade your win picture.')+
    P('Lockdown.','Land enough 💰 in one pull (5 on the smallest machine, one more each time it grows) or fill the bar with wins'+(slotOn()?' and with every 💰 you see':'')+'. The 💰 lock in place and you get '+lockPulls()+' free pulls. Every new 💰 locks too and puts you back to '+lockPulls()+'. Then they all pay. Some hold a MINI, MINOR or MAJOR jackpot. Fill every spot for the GRAND.')+
    P('High Stakes.','Half or all of your caps on one pull at Mr. House\'s own odds, as often as you like. '+(slotOn()?'1 pull in 3 hits':'About 40% of pulls hit')+' and the rest lose the lot. A line at least doubles your stake.')+
    P('Double or nothing.','After a win you can flip a fair coin for it, as many times as you dare. If your last spin leaves you short, that flip is your last chance.')+
    P('Overkill.','Win 10, 100 or 1000 times the debt in one round for prizes you can\'t get any other way. The House never raises your debt for winning.')+
    P('Poison.','From round '+POISON_FROM+' you can take one permanent curse a round. Each one pays you for it, or say no.')+
    P('Burn It Down.','From round '+burnAt()+' of a climb you can sacrifice your build. Everything in it feeds the fire: rarer charms, legendaries, super symbols, caller levels, even curses. Every round you hold on past the first chance adds 15%. In return every win is multiplied for the rest of the run, and burns add up. Burn as often as you like: after the first, every '+6+' rounds. Each burn stokes the next one hotter, every third lets you save one more charm, and each rank has its own frame and picture. You keep the bigger machine, the charms you save and one caller. The debt starts low again, but twice as high as last time.')+
    P('Zen mode.','Beat the House once and it opens for good. No bets, no debt, no losing. It keeps its own save, so your run waits for you.')+
    P('Speed.','Mash space or the lever. The result is decided before the reels move, so speed never changes the odds. D flips the coin.')+
    '<div class="plate"><b>Compliance theatre (flavour only):</b> This cabinet pretends to meet the ANZ Gaming Machine National Standard Rev 12.1: the RNG is a CSPRNG with unbiased rejection sampling (§8.14–8.15), it shows a 12-hour clock, '+
    'stores the last 5 plays (Reg 7), and flashes MALFUNCTION VOIDS ALL PAYS AND PLAYS (Reg 5.30). Every charm you draft is a fresh violation. For amusement only. No real money. Don\'t submit this to a regulator.</div>';
}


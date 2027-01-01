// ---------- the slot rules for new runs: debts, stakes, High Stakes and the reels holding their breath. The shapes are the original ones ----------
// run.slot is set on every new run. Runs saved before this, and Zen, keep the old rules.
const slotOn=()=>!!(run&&run.slot);
const charmFits=id=>slotOn()||!CHARMS[id].slot;
const MULT_STEP=()=>slotOn()?.1:1;                // the same charms, but '+3 Mult' is worth +30%
const slotText=t=>slotOn()?t.replace(/\+(\d+) Mult\b/g,(m,n)=>'+'+n*10+'% Mult').replace('more matching symbols each spin','more matching symbols, 3 pulls in 10').replace('Half the time, mutates','3 times in 10, mutates').replace('×2 at 5 on the grid','×2 at 7 on the grid').replace('from 3 on the grid instead of 5','from 5 on the grid instead of 7'):t;
// Every shape on a grid that is all one symbol, before smaller ones inside bigger ones are dropped. The same shapes everywhere: on the reels, on the open board and in Zen.
const matches=g=>shapesIn(g,patternsFor(g.length,g[0].length));
function shapesIn(g,P){ const out=[]; P.forEach(p=>{ const f=p.cells[0], s=g[f.reel][f.row]; if(dead(s)) return; for(const m of p.cells) if(g[m.reel][m.row]!==s) return; out.push({p,sym:s}); }); return out; }
const biggest=T=>T.filter(t=>!T.some(u=>u.p!==t.p&&!u.p.jack&&(t.p.mask&u.p.mask)===t.p.mask&&u.p.mask!==t.p.mask));
// how long a row or diagonal is still growing now that reel c has stopped. This is what the reels hold their breath for
function alive(g,c){ let best=null; for(let r=0;r<run.rows;r++){ const s=g[c][r]; if(!dead(s)) for(const d of [0,1,-1]){ if(r+d<0||r+d>=run.rows) continue; let n=1; while(c-n>=0&&g[c-n][r-d*n]===s) n++; const v=n*100+SYMVAL[s]; if(n>1&&(!best||v>best.v)) best={v,n,s}; } } return best; }
// High Stakes on a slot: one pull in three wins, and it pays back a touch less than it takes. Same shapes, and the first one always doubles your stake
const HS_MORE=.55;
function slotStakes(stake){
  const C=run.cols,R=run.rows, win=RNG.chance(1/3), unit=rollerPay()+.2*lvl('arsonist')+heatPay(); let g,L;
  hsGrid(); for(let i=0;i<4000;i++){ g=Array.from({length:C},()=>Array.from({length:R},()=>hsReel[RNG.bounded(hsReel.length)])); L=biggest(matches(g)); if(!!L.length===win) break; } L.sort((a,b)=>b.p.mult-a.p.mult);
  const wins=L.map((t,i)=>{ const b=stake*unit*(i?HS_MORE*t.p.mult:2.7+HS_MORE*(t.p.mult-1)); return {kind:'line',label:t.p.name,hue:t.p.hue,symbol:t.sym,cells:t.p.cells,base:b,caps:payUp(b),size:t.p.cells.length,tier:t.p.mult}; }).sort((a,b)=>a.size-b.size||a.tier-b.tier);
  return {grid:g,raw:g,steps:[],stages:[],wins,comboCount:wins.length,win:wins.reduce((a,w)=>a+w.caps,0),base:0,skulls:0,jackpot:false,classic:true};
}
// Nudge: the first two reels lined up and the third let you down, so now and then it goes round again
function nudge(g,steps){ if(!has('nudge')||matches(g).length) return; const a=alive(g,1); if(!a||!RNG.chance(Math.min(.75,.25*stk('nudge')))) return; const ch=[]; for(let r=0;r<run.rows;r++) if(g[2][r]!=='BROKEN'&&!isLocked(2,r)){ g[2][r]=rollSym(); ch.push({c:2,r,s:g[2][r]}); } if(ch.length) steps.push({fx:'nudge',cells:ch}); }
const lockPulls=()=>LOCK_PULLS+(slotOn()?stk('spare_key'):0);
const SLOT_BANK=30, SLOT_DEBT=[38,95,320,900,3200,9500,25000,76000,210000,530000,1.35e6,8e6,2.6e7,7e7], SLOT_G=2.6, CLIMB=1.15, SHY=1.25;      // you start short of the first debt, so the first pull already matters
// what you have burned decides how rich a machine you sit down at. Bets, prizes and debts all go up by it, so round 1 stays round 1
const stakes=()=>slotOn()?Math.max(1,Math.round(run.inferno||1)):1;
function slotDebt(er){ const n=SLOT_DEBT.length; let d=SLOT_DEBT[Math.min(er,n)-1]; for(let r=n+1;r<=er;r++) d*=SLOT_G+.1*(r-n); d*=CLIMB**(run.burns||0)*(run.px.debt||1)*stakes(); if(lvl('banker')>=5) d*=.75; if(!(d<1e300)) return 1e300; if(d<1000) return Math.round(d); const p=Math.pow(10,Math.floor(Math.log10(d))-1); return Math.min(1e300,Math.round(d/p)*p); }

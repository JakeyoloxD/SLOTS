// ---------- the slot rules. New runs start as a real slot: lines from the first reel, about 1 pull in 3 wins. You buy your way out of the rules ----------
// run.slot is set on every new run. Runs saved before this, and Zen, keep the old rules.
const slotOn=()=>!!(run&&run.slot);
const LINE_PAY={3:1,4:1.5,5:3,6:6}, EXTRA_CELL=.2;      // what a line pays by how many reels it crosses. Each spare matching symbol joined on adds a fifth
const RULES={
  col:   {e:'📏', name:'Columns',     at:2, cost:.35, desc:'3 of a kind stacked in one reel pays too'},
  square:{e:'🧱', name:'Squares',     at:4, cost:.3,  desc:'4 of a kind in a 2×2 square pays ×3'},
  any:   {e:'🎯', name:'Second Start', at:6, cost:.6,  desc:'Lines can start on the second reel as well as the first'},
  big:   {e:'👁️', name:'Triangles and the Eye', at:8, cost:.4, desc:'The big shapes pay. Rare: ×40 for a triangle, ×60 for the Eye'}
};
const RULE_IDS=Object.keys(RULES), rule=k=>!!(run.rules&&run.rules[k]), ruleCount=()=>RULE_IDS.filter(rule).length;
const ruleOpen=k=>slotOn()&&!rule(k)&&run.er+(run.phase==='shop'?1:0)>=ruleAt(k);
function breakRule(k){ (run.rules=run.rules||{})[k]=1; }
// charms that need several shapes in one pull are no use to a machine that only pays lines, so they wait until you have broken 2 rules
const NEEDS_SHAPES=['lucky_cat','pentacle','shrooms','full_house','middle_man','corner_store','mirror','big_shapes'];
const charmFits=id=>slotOn() ? ruleCount()>=2||NEEDS_SHAPES.indexOf(id)<0 : !CHARMS[id].slot;
const MULT_STEP=()=>slotOn()?.1:1;                // the same charms, but '+3 Mult' is worth +30%
const slotText=t=>slotOn()?t.replace(/\+(\d+) Mult\b/g,(m,n)=>'+'+n*10+'% Mult').replace('more matching symbols each spin','more matching symbols, 3 pulls in 10').replace('Half the time, mutates','3 times in 10, mutates').replace('×2 at 5 on the grid','×2 at 7 on the grid').replace('from 3 on the grid instead of 5','from 5 on the grid instead of 7'):t;
// Every line of one symbol: the same symbol on reel after reel, straight or stepping one row at a time, never doubling back. Longest wins, and everything joined to it lights up.
function path(g,s,c0,c1,dir){ const S=[]; for(let c=c0;c<=c1;c++){ const col=[]; for(let r=0;r<run.rows;r++) if(g[c][r]===s&&(c===c0||S[S.length-1].some(q=>r===q||r===q+dir))) col.push(r); if(!col.length) break; S.push(col); }
  for(let i=S.length-2;i>=0;i--) S[i]=S[i].filter(r=>S[i+1].some(q=>q===r||q===r+dir)); return S; }
function longest(g,s,c0,c1){ const a=path(g,s,c0,c1,1), b=path(g,s,c0,c1,-1), n=Math.max(a.length,b.length), cells=[], seen={}; [a,b].forEach(S=>{ if(S.length===n) S.forEach((col,i)=>col.forEach(r=>{ const k=(c0+i)+','+r; if(!seen[k]){ seen[k]=1; cells.push([c0+i,r]); } })); }); return {n,cells:cells.sort((x,y)=>x[0]-y[0]||x[1]-y[1])}; }
function slotLines(g){
  const C=run.cols,R=run.rows,out=[], syms=new Set(); g.forEach(c=>c.forEach(s=>{ if(!dead(s)) syms.add(s); }));
  for(const s of syms) for(let c0=0;c0<=(rule('any')?1:0);c0++){ const x=longest(g,s,c0,C-1), L=x.n; if(L<3) continue;
    const p=mkPat('LINE'+L,LINE_PAY[L]*(1+EXTRA_CELL*(x.cells.length-L)),x.cells,R); p.hue=[0,0,0,205,50,320,285][L]; p.len=L; if(!out.some(o=>o.sym===s&&(o.p.mask&p.mask)===p.mask)) out.push({p,sym:s}); }
  return out;
}
const SLOT_SHAPES={};
function slotShapes(){            // the bought shapes that fit this machine
  const C=run.cols,R=run.rows,k=C+'x'+R+RULE_IDS.map(x=>rule(x)?1:0).join(''); if(SLOT_SHAPES[k]) return SLOT_SHAPES[k]; const P=[];
  patternsFor(C,R).forEach(p=>{ const v=p.name.slice(0,3)==='VER', m=v&&rule('col')?LINE_PAY[p.cells.length]:rule('big')&&(p.name==='ABOVE'||p.name==='BELOW')?40:rule('big')&&p.name==='EYE'?60:p.jack?250:0; if(m) P.push(Object.assign({},p,{mult:m})); });
  if(rule('square')) for(let c=0;c<C-1;c++) for(let r=0;r<R-1;r++){ const q=mkPat('SQUARE',3,[[c,r],[c,r+1],[c+1,r],[c+1,r+1]],R); q.hue=140; P.push(q); }
  return SLOT_SHAPES[k]=P;
}
// everything on this grid that matches, before smaller shapes inside bigger ones are dropped
function matches(g){ const P=slotOn()?slotShapes():patternsFor(run.cols,run.rows), out=slotOn()?slotLines(g):[];
  P.forEach(p=>{ const f=p.cells[0], s=g[f.reel][f.row]; if(dead(s)) return; for(const m of p.cells) if(g[m.reel][m.row]!==s) return; out.push({p,sym:s}); }); return out; }
// how far a line has got by the time reel c has stopped: the cells it is on, and its length. This is what the reels hold their breath for
function alive(g,c){ let best=null; for(let c0=0;c0<=(rule('any')?Math.min(1,c):0);c0++) new Set(g[c0]).forEach(s=>{ if(dead(s)) return; const x=longest(g,s,c0,c), v=x.n*100+SYMVAL[s]; if(x.n>1&&x.n===c-c0+1&&(!best||v>best.v)) best={v,n:x.n,s,cells:x.cells}; }); return best; }
// High Stakes on a slot: one pull in three wins, and it pays back a touch less than it takes
const HS_LINE={3:2,4:4,5:8,6:14};
function slotStakes(stake){
  const C=run.cols,R=run.rows, win=RNG.chance(1/3), unit=(rollerPay()+.2*lvl('arsonist')+heatPay()), had=run.rules; let g,L; run.rules={};
  hsGrid(); for(let i=0;i<4000;i++){ g=Array.from({length:C},()=>Array.from({length:R},()=>hsReel[RNG.bounded(hsReel.length)])); L=slotLines(g).sort((a,b)=>b.p.len-a.p.len).slice(0,1); if(!!L.length===win) break; } run.rules=had;
  const wins=L.map(t=>{ const b=stake*unit*HS_LINE[t.p.len]; return {kind:'line',label:t.p.name,hue:t.p.hue,symbol:t.sym,cells:t.p.cells,base:b,caps:payUp(b),size:t.p.cells.length,tier:LINE_PAY[t.p.len]}; });
  return {grid:g,raw:g,steps:[],stages:[],wins,comboCount:wins.length,win:wins.reduce((a,w)=>a+w.caps,0),base:0,skulls:0,jackpot:false,classic:true};
}
// Nudge: the first two reels lined up and the third let you down, so now and then it goes round again
function nudge(g,steps){ if(!has('nudge')||slotLines(g).length) return; const a=alive(g,1); if(!a||!RNG.chance(Math.min(.75,.25*stk('nudge')))) return; const ch=[]; for(let r=0;r<run.rows;r++) if(g[2][r]!=='BROKEN'&&!isLocked(2,r)){ g[2][r]=rollSym(); ch.push({c:2,r,s:g[2][r]}); } if(ch.length) steps.push({fx:'nudge',cells:ch}); }
const lockPulls=()=>LOCK_PULLS+(slotOn()?stk('spare_key'):0);
const SLOT_BANK=30, SLOT_DEBT=[34,46,125,580,2100,7000,20000,58000,170000,480000,1.35e6,5.2e6,1.6e7,4.8e7], SLOT_G=2.6, CLIMB=1.15, SHY=1.25;      // you start short of the first debt, so the first pull already matters
// what you have burned decides how rich a machine you sit down at. Bets, prizes and debts all go up by it, so round 1 stays round 1
const stakes=()=>slotOn()?Math.max(1,Math.round(run.inferno||1)):1;
function slotDebt(er){ const n=SLOT_DEBT.length; let d=SLOT_DEBT[Math.min(er,n)-1]; for(let r=n+1;r<=er;r++) d*=SLOT_G+.1*(r-n); d*=CLIMB**(run.burns||0)*(run.px.debt||1)*stakes(); if(lvl('banker')>=5) d*=.75; if(!(d<1e300)) return 1e300; if(d<1000) return Math.round(d); const p=Math.pow(10,Math.floor(Math.log10(d))-1); return Math.min(1e300,Math.round(d/p)*p); }

// The slot rules, round by round: how many get through, how close it is, how often a pull wins and how often Lockdown comes.
// node tests/balance/slot-rounds.js [seconds per player] [rounds]
const {play,ev}=require('./numbers.js'), secs=+process.argv[2]||8, R=+process.argv[3]||5, med=a=>a.slice().sort((x,y)=>x-y)[a.length>>1]||0;
for(const [n,o] of [['casual',{smart:1,mid:1,store:1}],['good',{smart:1,store:1,art:1}],['random, no store',{smart:0}]]){
  const S={},SW=[],g=r=>S[r]=S[r]||{start:0,done:0,first:0,pulls:0,win:0,lock:0,x:[],bank:[]}; let runs=0; const t=Date.now();
  while(Date.now()-t<secs*1000){ runs++; let last=0; const seen=(run)=>{ if(run.round!==last){ last=run.round; g(last).start++; g(last).lk=run.lives; } };
    const sw=[];const P=Object.assign({sweet:sw,slot:1,max:R+1,lk:[],count:(run,s)=>{ seen(run); const q=g(run.round); q.pulls++; if(s.win) q.win++; if(run.melt>=100) q.lock++; },done:run=>{ seen(run); const q=g(run.round); q.done++; q.x.push(run.roundWon/run.quota); q.bank.push(run.bank/run.quota); if(run.lives===2) q.first++; }},o); play(P); SW.push(...sw); }
  console.log(n,'runs',runs,'| Sweet Spots a run',(SW.length/runs).toFixed(1),'pay',(SW.reduce((a,b)=>a+b,0)/SW.length).toFixed(1)+'x the bet'); for(const r in S){ const q=S[r]; console.log('  round',String(r).padEnd(2),'debt',String(ev('SLOT_DEBT')[Math.min(5,r-1)]).padEnd(4),'reached',(q.start/runs*100).toFixed(0)+'%','cleared',(q.done/q.start*100).toFixed(0)+'%','both hearts left',(q.first/q.done*100).toFixed(0)+'%','| won',med(q.x).toFixed(1)+'x debt, ends with',med(q.bank).toFixed(1)+'x','| pulls that win',(q.win/q.pulls*100).toFixed(0)+'%','| Lockdowns a round',(q.lock/q.start).toFixed(2)); }
}

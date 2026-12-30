// Runs the tests and prints one line each.
//   node tests/run.mjs            everything that can pass or fail (about 5 minutes)
//   node tests/run.mjs rules      just the maths, no browser (under a minute)
//   node tests/run.mjs layout     just the ones whose name contains "layout"
//   node tests/run.mjs balance    the simulated players: how long runs last, how big numbers get
import {spawn} from 'child_process'; import fs from 'fs'; import path from 'path'; import {fileURLToPath} from 'url';
const T=path.dirname(fileURLToPath(import.meta.url)), want=process.argv[2]||'', out=path.join(T,'.out'); fs.mkdirSync(out,{recursive:true});
// a test passes when it finishes, says nothing that looks like a failure, and prints its own all-clear
const CLEAR={baseline:/failed 0/,unit:/failed 0/,cards:/failed 0/,stacking:/bad 0/i,pairs:/spins \d+/,shapes:/Missed by the game: 0 +Paid but not real: 0/,'screen-matches-pay':/"bad":\{\},"errs":\[\],"ex":\[\]/,'random-clicks':/NO ISSUES/,layout:/LAYOUT PROBLEMS 0/,supers:/errs \[\]/,sound:/./,'no-old-sounds':/errors \[\]/};
const BADLY=/^FAIL|BAD [1-9]|failed [1-9]|Error:/m;
const list=[]; for(const d of ['rules','browser','balance']) for(const f of fs.readdirSync(path.join(T,d))) list.push({d,f,n:f.replace(/\.m?js$/,'')});
const pick=list.filter(t=>want ? t.d===want||t.n.includes(want)&&t.d!=='balance' : t.d!=='balance'); if(!pick.length){ console.log('No test called '+want); process.exit(1); }
const run=t=>new Promise(res=>{ const t0=Date.now(), p=spawn(process.execPath,[path.join(T,t.d,t.f)],{cwd:out}); let s=''; p.stdout.on('data',x=>s+=x); p.stderr.on('data',x=>s+=x);
  const k=setTimeout(()=>{ s+='\nFAIL took longer than 8 minutes'; p.kill(); },480000);
  p.on('close',code=>{ clearTimeout(k); fs.writeFileSync(path.join(out,t.n+'.log'),s); if(t.d==='balance'){ console.log('\n=== '+t.n+'\n'+s); return res(true); }
    const ok=code===0&&!BADLY.test(s)&&(CLEAR[t.n]||/BAD 0/).test(s); console.log((ok?'PASS ':'FAIL ')+t.n.padEnd(20)+Math.round((Date.now()-t0)/1000)+'s'); if(!ok) console.log(s.split('\n').filter(l=>BADLY.test(l)).slice(0,8).map(l=>'     '+l.slice(0,300)).join('\n')+'\n     full log: tests/.out/'+t.n+'.log'); res(ok); }); });
const q=pick.slice(), bad=[]; await Promise.all(Array.from({length:want==='balance'?1:4},async()=>{ while(q.length){ const t=q.shift(); if(!await run(t)) bad.push(t.n); } }));
console.log(bad.length?'\n'+bad.length+' failed: '+bad.join(', '):'\nAll '+pick.length+' passed'); process.exit(bad.length?1:0);

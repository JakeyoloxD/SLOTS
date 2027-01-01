// The game's rules with no screen, for testing in Node. Reads src/ directly, so it is always the current code.
const fs=require('fs'),path=require('path'),J=f=>fs.readFileSync(path.join(__dirname,'../src/js',f+'.js'),'utf8');
const core=J('core'), code='const fmt=n=>String(Math.round(n));\n'+core.slice(core.indexOf('// ---------- RNG:'))+J('engine')+'\n'+J('slot')+'\n'+J('rig')+'\n'+J('boom')+'\nfunction gain(x){ run.bank=Math.min(1e300,run.bank+x); run.roundWon+=x; }\n'+'\n'+'\nmodule.exports={ev:s=>eval(s),setRun:r=>{run=r}};';
const m={exports:{}}; new Function('module','crypto',code)(m,globalThis.crypto); module.exports=m.exports;

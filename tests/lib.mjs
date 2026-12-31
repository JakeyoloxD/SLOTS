// Shared helpers for the browser tests. Pages open with window.__t, which can read and change the live run.
import fs from 'fs'; import path from 'path'; import {createRequire} from 'module'; import {fileURLToPath} from 'url';
const {chromium:cr}=createRequire(import.meta.url)("playwright");
export const ROOT=path.dirname(path.dirname(fileURLToPath(import.meta.url))), GAME=path.join(ROOT,'index.html'), OUT=path.join(ROOT,'tests/.out');
fs.mkdirSync(OUT,{recursive:true}); process.chdir(OUT);
// uses your own Chrome. Set CHROME=/path/to/chrome if it isn't found
const opt=o=>Object.assign({args:['--no-sandbox']},process.env.CHROME?{executablePath:process.env.CHROME}:{channel:'chrome'},o||{});
export const chromium={launch:o=>cr.launch(opt(o))}, launch=()=>cr.launch(opt());
export function build(src,dst){ let h=fs.readFileSync(src,'utf8'); const i=h.lastIndexOf('})();');
  h=h.slice(0,i)+'window.__t={get run(){return run},set run(v){run=v},get busy(){return busy},ev:s=>eval(s)};\n'+h.slice(i); fs.writeFileSync(path.join(OUT,dst),h); }
// on a phone, sound, flip and full screen are inside the menu: a click on one opens the menu first
// after cashing out the first tap looks and the second locks in, so choosing does both. Set p.oneTap to do it by hand
export function viaMenu(p){ const ck=p.click.bind(p); p.click=async(q,o)=>{ if(/^#(sound|hand|fs)-btn$/.test(q)&&!(await p.isVisible(q))&&await p.isVisible('#menu-btn')){ await ck('#menu-btn'); return ck('[data-top='+q.slice(1)+']',o); } if(q==='#marquee'&&!(await p.isVisible(q))&&await p.isVisible('#build-btn')){ await ck('#build-btn'); return ck('#build-machine',o); } const r=await ck(q,o); if(!p.oneTap&&/ccard|callcard|partbtn/.test(q)) await p.evaluate(()=>{ const e=document.querySelector('#scrim-shop.on .peek'); if(e) e.click(); }); return r; }; return p; }
export async function page(b,f,vp={width:390,height:844}){ const c=await b.newContext({viewport:{width:vp.width,height:vp.height}}); const p=await c.newPage();      // most tests are about the old rules, which old saves and Zen still use. Pass slot:1 for a new run
  p.errs=[]; viaMenu(p); p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto('file://'+path.join(OUT,f)); if(!vp.slot) await p.evaluate(()=>{ localStorage.setItem('mrhouse_rules','old'); }); await p.waitForTimeout(150); return p; }

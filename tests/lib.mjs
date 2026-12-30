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
export async function page(b,f,vp={width:390,height:844}){ const c=await b.newContext({viewport:vp}), p=await c.newPage(); p.errs=[]; p.on('pageerror',e=>p.errs.push(e.message));
  await p.goto('file://'+path.join(OUT,f)); await p.waitForTimeout(150); return p; }

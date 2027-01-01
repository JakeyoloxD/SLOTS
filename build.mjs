// Joins src/ into index.html, the one file the site serves.  node build.mjs
import fs from 'fs';
const S=new URL('./src/',import.meta.url), read=f=>fs.readFileSync(new URL(f,S),'utf8');
export const ORDER=['core','settings','engine','slot','rig','boom','ui','scenes','jackpots','burn','streak','lockdown','reels','panels','how','fx','sound','system','fullscreen','win','zen','playground','boot'];
// fonts and the wood grain go inside the page, so it stays one file and nothing waits on the network
const b64=f=>fs.readFileSync(new URL('./static/'+f,import.meta.url)).toString('base64');
const skin=()=>read('skin.css').replace(/FONT\(([\w.-]+)\)/g,(_,f)=>'url(data:font/woff2;base64,'+b64('fonts/'+f)+') format("woff2")').replace(/IMG\(([\w.-]+)\)/g,(_,f)=>'url(data:image/webp;base64,'+b64(f)+')');
const html=read('page.html').replace('/*STYLE*/',()=>read('style.css')+skin()).replace('/*SCRIPT*/',()=>ORDER.map(f=>read('js/'+f+'.js')).join(''));
fs.writeFileSync(new URL('./index.html',import.meta.url),html);
console.log('index.html',Math.round(html.length/1024)+' KB');

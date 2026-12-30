// Joins src/ into index.html, the one file the site serves.  node build.mjs
import fs from 'fs';
const S=new URL('./src/',import.meta.url), read=f=>fs.readFileSync(new URL(f,S),'utf8');
export const ORDER=['core','engine','ui','scenes','jackpots','burn','panels','fx','sound','system','fullscreen','win','zen','boot'];
const html=read('page.html').replace('/*STYLE*/',()=>read('style.css')).replace('/*SCRIPT*/',()=>ORDER.map(f=>read('js/'+f+'.js')).join(''));
fs.writeFileSync(new URL('./index.html',import.meta.url),html);
console.log('index.html',Math.round(html.length/1024)+' KB');

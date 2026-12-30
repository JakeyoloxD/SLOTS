// ---------- how the last pull was paid: the real numbers it was scored with ----------
let why=null;
function explain(o){ why=o; const b=$('banner'); b.disabled=!o; b.title=o?'See how this was worked out':''; }
function gridOf(g,cells){ const on={}; cells.forEach(m=>on[m.reel+','+m.row]=1); let h=''; for(let r=0;r<g[0].length;r++) for(let c=0;c<g.length;c++) h+='<i'+(on[c+','+r]?' class="on"':'')+'></i>'; return '<span class="shape" aria-hidden="true" style="grid-template-columns:repeat('+g.length+',9px)">'+h+'</span>'; }
function howPart(res,grid,head){
  const add=(l,v,c)=>'<div class="hrow'+(c?' '+c:'')+'"><span>'+l+'</span><b>'+v+'</b></div>';
  let h=head?'<h3>'+head+'</h3>':'', base=res.stages.length?res.wins.reduce((a,w)=>a+w.base,0):ownWin(res);
  const list=res.wins.slice(0,40); h+=list.map(w=>add(gridOf(grid,w.cells)+' '+(w.symbol&&SY[w.symbol]?SY[w.symbol].e:'')+' '+(w.kind==='echo'?'echo':w.kind==='arc'?'arc':w.cells.length+' in the shape'),fmt(res.stages.length?w.base:w.caps))).join('');
  if(res.wins.length>list.length) h+=add('and '+(res.wins.length-list.length)+' more shapes','');
  if(res.stages.length){ h+=add('Shapes added up',fmt(base),'sum'); res.stages.forEach((f,i)=>{ const own=f.id&&CHARMS[f.id]?CHARMS[f.id].name:f.id&&f.id[0]==='@'&&CALLERS[f.id.slice(1)]?CALLERS[f.id.slice(1)].name:f.id&&f.id[0]==='!'&&LEGENDS[f.id.slice(1)]?LEGENDS[f.id.slice(1)].name:({'part-lever':'Your lever','part-sound':'Your sound','part-mix':'Your blend'})[f.id]||''; h+=add(f.e+' '+(own?own+' ':'')+f.label,'= '+fmt(i===res.stages.length-1?ownWin(res):base*f.cum),f.mul<1?'less':''); }); }
  return h;
}
function openHow(){
  if(!why||busy||mashing()) return; const w=why, r=w.res, net=w.got-w.cost;
  let h=howPart(r,r.grid,''); (r.casc||[]).forEach((c,i)=>{ if(c.res.win) h+=howPart(c.res,c.grid,'🫧 Bubble '+(i+1)); });
  if(!r.win) h='<p class="lead">Nothing lined up in a row of 3 or more.</p>';
  h+='<div class="hsum"><div><small>PAID</small><b>'+fmt(w.got)+'</b></div><div><small>COST</small><b>'+(w.cost?fmt(w.cost):'FREE')+'</b></div><div class="'+(net<0?'dn':'up')+'"><small>'+(net<0?'DOWN':'UP')+'</small><b>'+fmt(Math.abs(net))+'</b></div></div><p class="lead">Caps: '+fmt(w.from)+' → <b>'+fmt(w.to)+'</b></p>'+(w.notes.length?'<p class="lead">'+w.notes.join('<br>')+'</p>':'');
  $('how-body').innerHTML=h; openOnly('scrim-how'); sfx('tick');
}

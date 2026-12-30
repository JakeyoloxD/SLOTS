// ---------- fullscreen ----------
// iPhones only let video go full screen, and previews or in-app browsers often block it, so there is always a way that works instead of a dead button.
const fsEl=()=>document.fullscreenElement||document.webkitFullscreenElement||null;
const installed=()=>navigator.standalone===true||matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches&&!fsEl();
function toggleFS(){
  const d=document.documentElement, D=document;
  if(fsEl()){ (D.exitFullscreen||D.webkitExitFullscreen||D.webkitCancelFullScreen).call(D); return; }
  const go=d.requestFullscreen||d.webkitRequestFullscreen||d.webkitRequestFullScreen, allowed=D.fullscreenEnabled!==undefined?D.fullscreenEnabled:D.webkitFullscreenEnabled;
  if(!go || allowed===false){ fsHelp(); return; }
  let p; try{ p=go.call(d); }catch(e){ fsHelp(); return; }
  if(p&&p.catch) p.catch(fsHelp); else setTimeout(()=>{ if(!fsEl()) fsHelp(); },1000);
}
function fsHelp(){
  const ua=navigator.userAgent, ios=/iPhone|iPod/.test(ua)||(/iPad|Macintosh/.test(ua)&&navigator.maxTouchPoints>1), inApp=/FBAN|FBAV|Instagram|Line\/|TikTok|musical_ly|Snapchat|Discord|; wv\)/.test(ua), framed=window.top!==window;
  const L=x=>'<ol class="fsl">'+x.map(s=>'<li>'+s+'</li>').join('')+'</ol>';
  $('fs-body').innerHTML = framed ? '<p>This preview isn\'t allowed to go full screen. Open the game in its own tab and the button will work.</p>'
    : inApp ? '<p>You\'re inside another app\'s browser, which blocks full screen.</p>'+L(['Open this app\'s menu','Choose <b>Open in '+(ios?'Safari':'Chrome')+'</b>','Tap the full screen button again'])
    : ios ? '<p>iPhones don\'t let websites go full screen. This does the same job, and you only do it once:</p>'+L(['Tap <b>Share</b> in your browser','Tap <b>Add to Home Screen</b>','Open Mr. House from its icon'])+'<p><small>The icon version keeps its own save, so finish this run here first.</small></p>'
    : '<p>This browser won\'t let the game go full screen. This does the same job:</p>'+L(['Open your browser\'s menu','Tap <b>Add to Home screen</b> or <b>Install</b>','Open Mr. House from its icon']);
  $('scrim-fs').classList.add('on'); setInert();      // sits on top, never closes what is underneath
}
['fullscreenchange','webkitfullscreenchange'].forEach(e=>document.addEventListener(e,()=>{ if(fsEl() && $('scrim-fs').classList.contains('on')) backFromFS(); }));
function backFromFS(){ $('scrim-fs').classList.remove('on'); setInert(); }

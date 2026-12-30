
(function(){
'use strict';

/* ============================================================
   MR. HOUSE — LUCKY 38  (roguelike slot cabinet)
   Fully client-side. Math tuned by simulation.
   ============================================================ */

// ---------- RNG: CSPRNG with unbiased rejection sampling (build-guide §2 / reg 8.14-8.15) ----------
const RNG = (function(){
  const buf = new Uint32Array(256); let idx = buf.length;
  function u32(){ if(idx>=buf.length){ (crypto||window.crypto).getRandomValues(buf); idx=0; } return buf[idx++]; }
  function bounded(n){ // uniform [0,n) no modulo bias
    if(n<=0) return 0;
    const limit = 0x100000000 - (0x100000000 % n);
    let x; do{ x=u32(); }while(x>=limit);
    return x % n;
  }
  return { bounded, chance:(p)=>bounded(1000000) < p*1000000 };
})();


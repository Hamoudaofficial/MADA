/* MADA Liquid Glass: specular highlight follows the pointer/finger, like
   iOS 26 light play. One rAF-throttled listener; writes CSS vars only on
   the touched glass surface, so there is no layout or paint storm. */
(()=>{try{const low=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||8)<=2||!!(navigator.connection&&navigator.connection.saveData);if(low)document.documentElement.dataset.perf="low"}catch(e){}
let scrollT=0;addEventListener("scroll",()=>{scrollT=Date.now()},{passive:true,capture:true});
const SEL="nav#nav,.tabs,.sh,.sb-sh,#toast,.sb-hero,.post,.card,.sb-pl,.ib";
let raf=0,last=null;
const reduced=()=>matchMedia("(prefers-reduced-motion:reduce)").matches;
function move(e){
  if(document.documentElement.dataset.glass!=="on"||reduced()||Date.now()-scrollT<120)return;
  const t=e.target.closest&&e.target.closest(SEL);if(!t)return;
  last={t,x:e.clientX,y:e.clientY};
  if(raf)return;
  raf=requestAnimationFrame(()=>{raf=0;if(!last||!last.t.isConnected)return;
    const r=last.t.getBoundingClientRect();if(!r.width||!r.height)return;
    last.t.style.setProperty("--lgx",(((last.x-r.left)/r.width)*100).toFixed(1)+"%");
    last.t.style.setProperty("--lgy",(((last.y-r.top)/r.height)*100).toFixed(1)+"%");
  });
}
document.addEventListener("pointermove",move,{passive:true});
document.addEventListener("pointerdown",move,{passive:true});
})();

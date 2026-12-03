export function layerOffsets(scroll,compact) {
  const offset=Math.max(0,scroll);
  const phase=Math.min(1,offset/(compact?118:190));
  const eased=phase*(2-phase);
  return {
    curtain:eased*(compact?40:76),
    portrait:eased*(compact?24:48),
    equipment:-eased*(compact?47:72),
  };
}

export function mountOpening(opening) {
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const compact=matchMedia('(max-width: 700px)');
  const zero={curtain:0,portrait:0,equipment:0};
  let frame=0;
  function paint() {
    frame=0;
    const offsets=reduce.matches?zero:layerOffsets(window.scrollY,compact.matches);
    for(const [layer,value] of Object.entries(offsets)){
      opening.style.setProperty('--'+layer+'-shift',value.toFixed(2)+'px');
    }
  }
  function queue(){if(!frame)frame=requestAnimationFrame(paint);}
  window.addEventListener('scroll',queue,{passive:true});
  compact.addEventListener('change',queue);
  reduce.addEventListener('change',queue);
  paint();
}

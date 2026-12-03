export function mountOpening(opening) {
  const header=document.querySelector('.top');
  const hero=opening.querySelector('.hero');
  const equipment=opening.querySelector('.equipment');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  let frame=0, headerHeight=0;

  function paint() {
    frame=0;
    const passed=headerHeight-equipment.getBoundingClientRect().top;
    const covered=!reduce.matches&&passed>=0;
    const drop=covered?Math.min(1,passed/52)*12:0;
    header.style.setProperty('--menu-drop',drop.toFixed(2)+'px');
    // Keep an active keyboard target intact when the visitor scrolls past it.
    hero.inert=covered&&!hero.contains(document.activeElement);
  }
  function queue() {
    if(!frame)frame=requestAnimationFrame(paint);
  }
  function measure() {
    headerHeight=header.offsetHeight;
    document.documentElement.style.setProperty('--header-height',headerHeight+'px');
    opening.style.setProperty('--hero-height',hero.offsetHeight+'px');
    queue();
  }
  const sizes=new ResizeObserver(measure);
  sizes.observe(header);
  sizes.observe(hero);
  window.addEventListener('scroll',queue,{passive:true});
  hero.addEventListener('focusout',queue);
  reduce.addEventListener('change',queue);
  measure();
}

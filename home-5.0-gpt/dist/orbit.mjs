export const wrap=(value,length)=>((value+length/2)%length+length)%length-length/2;

export function pose(offset,spacing,radius,lift=0) {
  const phase=offset*2*Math.asin(spacing/(2*radius));
  return {
    x:(radius+lift)*Math.sin(phase),
    z:(radius+lift)*Math.cos(phase)-radius,
    degrees:phase*180/Math.PI,
  };
}

export function approach(speed,target,dt,tau) {
  return speed+(target-speed)*-Math.expm1(-dt/tau);
}

export function mountOrbit(root,products,link) {
  const stage=root.querySelector('.stage');
  const controls=root.nextElementSibling;
  const dots=controls.querySelector('.dots');
  const pause=controls.querySelector('[data-pause]');
  const status=controls.querySelector('[data-status]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const mouse=matchMedia('(hover: hover) and (pointer: fine)');
  const cruise=.20;
  let position=0,velocity=cruise,target=null,hover=null,focus=null,pointer=null;
  let manuallyPaused=false,visible=true,lastFrame=0,suppressUntil=0,previousIndex=-1;
  let step=207,radius=670,edge=3.25;
  const tiles=products.map(({id,title,label,slug},i)=>{
    const holder=document.createElement('div');
    holder.className='tile';
    const a=document.createElement('a');
    a.className='tile-card';a.href=link('/katalog/'+slug);a.dataset.index=i;a.draggable=false;
    a.setAttribute('aria-label',title);
    const img=document.createElement('img');img.src='assets/'+id+'.webp';img.alt='';img.draggable=false;
    if(i>2&&i<products.length-2)img.loading='lazy';
    const name=document.createElement('span');name.className='tile-name';name.textContent=label;
    const media=document.createElement('span');media.className='tile-media';media.append(img);
    a.append(media,name);holder.append(a);stage.append(holder);
    const dot=document.createElement('button');dot.type='button';dot.setAttribute('aria-label',title);
    dot.addEventListener('click',()=>goTo(i));dots.append(dot);
    a.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&!pointer)hover=i;});
    a.addEventListener('pointerleave',()=>{if(hover===i)hover=null;});
    a.addEventListener('focus',()=>{focus=i;});
    a.addEventListener('blur',()=>{focus=null;});
    return {holder,a,dot,lift:0};
  });
  const indexAt=value=>((Math.round(value)%tiles.length)+tiles.length)%tiles.length;
  function paint(dt=0) {
    for(let i=0;i<tiles.length;i++){
      const tile=tiles[i];
      const offset=wrap(i-position,tiles.length);
      tile.lift=reduced.matches?0:approach(tile.lift,hover===i&&!pointer?29:0,dt,.105);
      const {x,z,degrees}=pose(offset,step,radius,tile.lift);
      const opacity=Math.max(0,Math.min(1,(edge-Math.abs(offset))/.75));
      const shown=opacity>.08 && (Math.abs(offset)<edge-.15 || focus===i);
      tile.holder.style.transform=`translate3d(${x.toFixed(2)}px,0,${z.toFixed(2)}px) rotateY(${degrees.toFixed(2)}deg)`;
      tile.holder.style.opacity=opacity.toFixed(3);
      if(focus!==i){tile.holder.setAttribute('aria-hidden',String(!shown));tile.a.tabIndex=shown?0:-1;}
    }
    const current=indexAt(position);
    if(current!==previousIndex){
      tiles[previousIndex]?.dot.removeAttribute('aria-current');
      tiles[current].dot.setAttribute('aria-current','true');
      previousIndex=current;
    }
  }
  function resize(){
    const width=root.clientWidth;
    const card=width<660?Math.max(156,Math.min(214,width*.46)):Math.min(242,Math.max(190,width*.178));
    step=card*(width<660?.9:.99);
    radius=step*3.13;
    edge=width<660?1.86:width<920?2.55:3.33;
    root.style.setProperty('--tile',card+'px');
    paint();
  }
  function syncPause(){
    pause.hidden=reduced.matches;
    pause.textContent=manuallyPaused?'▶':'II';
    const label=manuallyPaused?'Продолжить вращение':'Остановить вращение';
    pause.setAttribute('aria-label',label);pause.title=label;
  }
  function goTo(index) {
    const current=indexAt(position);
    target=position+wrap(index-current,tiles.length)+(Math.round(position)-position);
    if(reduced.matches){position=target;target=null;paint();}
    status.textContent=products[indexAt(index)].title;
  }
  function move(direction){goTo(indexAt((target??position)+direction));}
  controls.querySelector('[data-next]').addEventListener('click',()=>move(1));
  controls.querySelector('[data-prev]').addEventListener('click',()=>move(-1));
  pause.addEventListener('click',()=>{manuallyPaused=!manuallyPaused;velocity=0;syncPause();});
  root.addEventListener('keydown',e=>{
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();move(e.key==='ArrowRight'?1:-1);}
    if(e.key==='Home'||e.key==='End'){e.preventDefault();goTo(e.key==='Home'?0:tiles.length-1);}
  });
  root.addEventListener('pointerdown',e=>{
    if(!e.isPrimary||e.button!==0)return;
    target=null;hover=null;velocity=0;
    pointer={id:e.pointerId,x:e.clientX,y:e.clientY,last:e.clientX,time:e.timeStamp,speed:0,drag:false};
  });
  root.addEventListener('pointermove',e=>{
    if(!pointer){
      if(mouse.matches&&e.pointerType==='mouse'){
        const card=e.target.closest('.tile-card');hover=card?Number(card.dataset.index):null;
      }
      return;
    }
    if(pointer.id!==e.pointerId)return;
    const dx=e.clientX-pointer.x,dy=e.clientY-pointer.y;
    if(!pointer.drag){
      if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>9){pointer=null;return;}
      if(Math.abs(dx)<7)return;
      pointer.drag=true;root.setPointerCapture(e.pointerId);root.classList.add('dragging');
    }
    const delta=-(e.clientX-pointer.last)/step;
    const seconds=Math.max(.012,(e.timeStamp-pointer.time)/1000);
    position+=delta;pointer.speed=approach(pointer.speed,delta/seconds,seconds,.026);
    pointer.last=e.clientX;pointer.time=e.timeStamp;paint();
  });
  function release(e,cancel=false) {
    if(!pointer||e.pointerId!==pointer.id)return;
    if(pointer.drag){
      suppressUntil=performance.now()+360;
      const hold=(e.timeStamp-pointer.time)/1000;
      velocity=cancel||hold>.095?0:Math.min(7.5,Math.max(-7.5,pointer.speed));
      if(reduced.matches){position=Math.round(position);velocity=0;paint();}
    }
    pointer=null;root.classList.remove('dragging');
  }
  window.addEventListener('pointerup',e=>release(e));
  window.addEventListener('pointercancel',e=>release(e,true));
  root.addEventListener('pointerleave',()=>{hover=null;});
  stage.addEventListener('click',e=>{
    if(e.detail&&performance.now()<suppressUntil){e.preventDefault();e.stopImmediatePropagation();}
  },true);
  reduced.addEventListener('change',()=>{position=Math.round(position);target=null;syncPause();paint();});
  new ResizeObserver(resize).observe(root);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;}).observe(root);
  function frame(now) {
    const dt=Math.min(.04,(now-(lastFrame||now))/1000);
    lastFrame=now;
    if(visible&&!document.hidden&&!pointer&&!reduced.matches){
      if(target!==null){
        position=approach(position,target,dt,.12);
        if(Math.abs(position-target)<.002){position=target;target=null;velocity=0;}
      }else if(hover===null&&focus===null){
        velocity=approach(velocity,manuallyPaused?0:cruise,dt,.46);
        position+=velocity*dt;
      }
      paint(dt);
    }
    requestAnimationFrame(frame);
  }
  syncPause();resize();requestAnimationFrame(frame);
}

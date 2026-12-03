import { mountOrbit } from './orbit.mjs';
import { products } from './products.mjs';

const origin='https://skin-device-48-gpt.ruslan20061987.chatgpt.site';
const link=route=>origin+'/#'+route;
document.querySelectorAll('[data-route]').forEach(a=>{a.href=link(a.dataset.route);});
mountOrbit(document.querySelector('.orbit'),products,link);

const menu=document.querySelector('.menu-button');
const nav=document.querySelector('#primary');
function setMenu(open){menu.setAttribute('aria-expanded',String(open));nav.classList.toggle('open',open);}
menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
nav.addEventListener('click',()=>setMenu(false));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){setMenu(false);menu.focus();}});

const pointer=matchMedia('(hover: hover) and (pointer: fine)');
for(const article of document.querySelectorAll('.direction')){
  const toggle=article.querySelector('button');
  const content=document.getElementById(toggle.getAttribute('aria-controls'));
  function setOpen(open) {
    article.classList.toggle('is-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    content.inert=!open;
  }
  article.addEventListener('pointerenter',e=>{if(pointer.matches&&e.pointerType==='mouse')setOpen(true);});
  article.addEventListener('pointerleave',()=>{if(pointer.matches&&!content.contains(document.activeElement))setOpen(false);});
  toggle.addEventListener('click',e=>{if(!pointer.matches||!e.detail)setOpen(toggle.getAttribute('aria-expanded')!=='true');});
  article.addEventListener('keydown',e=>{if(e.key==='Escape'){toggle.focus();setOpen(false);}});
  article.addEventListener('focusout',e=>{if(!article.contains(e.relatedTarget))setOpen(false);});
}
const paths={
  truck:'M3 6h12v10H3z M15 10h4l3 4v2h-7 M7 18a2 2 0 1 0 0 .1 M18 18a2 2 0 1 0 0 .1',
  file:'M6 3h8l4 4v14H6z M14 3v5h4 M9 12h6 M9 16h6',
  shield:'M12 2l8 3v6c0 5-4 9-8 11-4-2-8-6-8-11V5z M8 11l3 3 5-5',
  card:'M3 6h18v13H3z M3 10h18 M6 15h4',
  tool:'M13 5l3 3 4-4a6 6 0 0 1-7 8l-7 8-3-3 8-7a6 6 0 0 1 8-7l-4 4',
  talk:'M4 13v-2a8 8 0 0 1 16 0v5a3 3 0 0 1-3 3h-5 M4 11h3v6H4z M17 11h3v6h-3z'
};
for(const el of document.querySelectorAll('[data-icon]')){
  el.innerHTML=`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[el.dataset.icon]}"/></svg>`;
}

const equip=document.querySelector('.equipment');
const still=matchMedia('(prefers-reduced-motion: reduce), (max-width: 700px)');
let pending=false;
function shift() {
  pending=false;
  const amount=still.matches?0:Math.min(38,Math.max(0,window.scrollY)*.18);
  equip.style.transform=amount?`translateY(-${amount}px)`:'';
}
window.addEventListener('scroll',()=>{if(!pending){pending=true;requestAnimationFrame(shift);}},{passive:true});
still.addEventListener('change',shift);
shift();

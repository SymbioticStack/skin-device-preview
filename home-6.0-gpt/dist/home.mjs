import { mountOrbit } from './orbit.mjs';
import { showcase } from './showcase.mjs';

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
mountOrbit(document.querySelector('.showcase'), showcase, reduced);

const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#main-nav');
const mobile = matchMedia('(max-width:660px)');
function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  nav.classList.toggle('open', open);
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
nav.addEventListener('click', event => { if (event.target.closest('a')) setMenu(false); });
mobile.addEventListener('change', () => setMenu(false));
document.addEventListener('click', event => {
  if (!event.target.closest('.topbar')) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape' || menu.getAttribute('aria-expanded') !== 'true') return;
  setMenu(false);
  menu.focus();
});

const tablist = document.querySelector('.direction-switch');
const tabs = [...tablist.querySelectorAll('[role=tab]')];
function activate(tab, focus = false) {
  tabs.forEach(item => {
    const selected = item === tab;
    item.setAttribute('aria-selected', String(selected));
    item.tabIndex = selected ? 0 : -1;
    const panel = document.getElementById(item.getAttribute('aria-controls'));
    panel.hidden = !selected;
    panel.classList.toggle('is-entering', selected);
  });
  if (focus) tab.focus();
}
tabs.forEach(tab => tab.addEventListener('click', () => activate(tab)));
tablist.addEventListener('keydown', event => {
  const index = tabs.indexOf(event.target);
  if (index < 0) return;
  const next = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: tabs.length - 1 }[event.key];
  if (next === undefined) return;
  event.preventDefault();
  activate(tabs[(next + tabs.length) % tabs.length], true);
});

const hero = document.querySelector('.hero');
const material = hero.querySelector('.hero-visual');
const cover = document.querySelector('.equipment');
let frame = 0;
function paintDepth() {
  frame = 0;
  const bounds = hero.getBoundingClientRect();
  const progress = reduced.matches ? 0 : Math.max(0, Math.min(1, (bounds.bottom - cover.getBoundingClientRect().top) / bounds.height));
  material.style.setProperty('--drift', `${(-progress * 24).toFixed(2)}px`);
  material.style.setProperty('--device-drift', `${(-progress * 7).toFixed(2)}px`);
  material.style.setProperty('--zoom', (1 + progress * .07).toFixed(3));
}
function scheduleDepth() {
  if (!frame) frame = requestAnimationFrame(paintDepth);
}
hero.addEventListener('focusin', event => {
  if (event.target.getBoundingClientRect().bottom >= cover.getBoundingClientRect().top) {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
});
addEventListener('scroll', scheduleDepth, { passive: true });
addEventListener('resize', scheduleDepth, { passive: true });
reduced.addEventListener('change', scheduleDepth);
scheduleDepth();

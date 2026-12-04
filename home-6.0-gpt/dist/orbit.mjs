const base = 'https://skin-device-48-gpt.ruslan20061987.chatgpt.site';
const route = product => `${base}/#/katalog/${product.slug}`;
const mod = (value, count) => ((value % count) + count) % count;
const two = value => String(value).padStart(2, '0');

export function mountOrbit(root, products, reduced) {
  const stage = root.querySelector('.orbit-stage');
  const rail = root.querySelector('.orbit-rail');
  const link = root.querySelector('#model-link');
  const category = root.querySelector('#model-category');
  const current = root.querySelector('#current-index');
  const total = root.querySelector('#total-index');
  const play = root.querySelector('[data-play]');
  const controls = [...root.querySelectorAll('[data-step]')];
  const status = root.querySelector('#orbit-status');
  const cards = products.map(product => {
    const card = document.createElement('a');
    const img = document.createElement('img');
    card.className = 'orbit-card';
    card.href = route(product);
    card.draggable = false;
    card.tabIndex = -1;
    card.setAttribute('aria-hidden', 'true');
    img.src = `assets/${product.id}.webp`;
    img.alt = '';
    img.draggable = false;
    img.decoding = 'async';
    img.loading = 'lazy';
    card.append(img);
    rail.append(card);
    return card;
  });

  const count = products.length;
  if (!count) return;
  let position = 0;
  let target = 0;
  let velocity = 0;
  let active = 0;
  let width = stage.clientWidth;
  let animation = 0;
  let frameTime = 0;
  let timer = 0;
  let visible = false;
  let hover = false;
  let focused = false;
  let playing = !reduced.matches;
  let drag;
  let suppressClickUntil = 0;
  total.textContent = two(count);
  controls.forEach(button => { button.disabled = count < 2; });

  function offset(index) {
    return mod(index - position + count / 2, count) - count / 2;
  }

  function render() {
    const angleStep = width <= 660 ? .56 : .48;
    const radius = Math.max(328, Math.min(780, width * .51));
    cards.forEach((card, index) => {
      const diff = offset(index);
      const angle = angleStep * diff;
      const x = radius * Math.sin(angle);
      const z = radius * (Math.cos(angle) - 1);
      const distance = Math.abs(diff);
      const opacity = Math.max(0, Math.min(1, (count / 2 - distance) * 2.45));
      card.style.transform = `translate3d(${x.toFixed(2)}px,${(distance * 6).toFixed(2)}px,${z.toFixed(2)}px) rotateY(${(-angle * 36).toFixed(2)}deg)`;
      card.style.opacity = opacity.toFixed(3);
      card.style.pointerEvents = opacity > .2 ? '' : 'none';
      card.classList.toggle('is-active', index === active);
    });
  }

  function animate(now) {
    const dt = frameTime ? Math.min((now - frameTime) / 16.67, 2) : 1;
    frameTime = now;
    velocity += (target - position) * .052 * dt;
    velocity *= Math.pow(.72, dt);
    position += velocity * dt;
    if (Math.abs(target - position) < .0015 && Math.abs(velocity) < .0015) {
      position = target;
      velocity = frameTime = animation = 0;
    } else {
      animation = requestAnimationFrame(animate);
    }
    render();
  }

  function scheduleAuto() {
    clearTimeout(timer);
    if (count < 2 || !playing || reduced.matches || !visible || document.hidden || hover || focused || drag) return;
    timer = setTimeout(() => select(target + 1), 5200);
  }

  function select(index, announce = false) {
    target = index;
    active = mod(index, count);
    const product = products[active];
    link.href = route(product);
    link.textContent = product.name;
    category.textContent = product.category;
    current.textContent = two(active + 1);
    if (announce) status.textContent = `${active + 1} из ${count}. ${product.title}`;
    if (reduced.matches) {
      cancelAnimationFrame(animation);
      position = target;
      velocity = frameTime = animation = 0;
      render();
    } else if (!animation) {
      animation = requestAnimationFrame(animate);
    }
    scheduleAuto();
  }

  function updatePlay() {
    play.disabled = count < 2 || reduced.matches;
    play.firstElementChild.className = playing && !reduced.matches ? 'pause' : 'play';
    play.setAttribute('aria-label', reduced.matches ? 'Автоматическая смена отключена настройками движения' : playing ? 'Остановить автоматическую смену' : 'Запустить автоматическую смену');
    scheduleAuto();
  }

  function endDrag(event) {
    if (!drag || drag.id !== event.pointerId) return;
    const gesture = drag;
    drag = undefined;
    stage.classList.remove('is-dragging');
    if (gesture.moved) {
      suppressClickUntil = performance.now() + 310;
      const recent = event.type === 'pointerup' && event.timeStamp - gesture.time < 110;
      const momentum = recent && !reduced.matches ? Math.max(-1.1, Math.min(1.1, gesture.speed * 160)) : 0;
      select(Math.round(position + momentum), true);
    } else {
      select(target);
    }
  }

  stage.addEventListener('pointerdown', event => {
    if (count < 2 || event.button !== 0 || !event.isPrimary) return;
    drag = { id: event.pointerId, start: event.clientX, startY: event.clientY, last: event.clientX, time: event.timeStamp, position, speed: 0, moved: false };
    scheduleAuto();
  });
  stage.addEventListener('pointermove', event => {
    if (!drag || drag.id !== event.pointerId) return;
    const dx = event.clientX - drag.start;
    if (!drag.moved && (Math.abs(dx) < 7 || Math.abs(dx) < Math.abs(event.clientY - drag.startY))) return;
    if (!drag.moved) {
      drag.moved = true;
      stage.setPointerCapture(event.pointerId);
      stage.classList.add('is-dragging');
      cancelAnimationFrame(animation);
      velocity = frameTime = animation = 0;
    }
    const step = Math.max(135, Math.min(315, width * .235));
    drag.speed = (drag.last - event.clientX) / step / Math.max(5, event.timeStamp - drag.time);
    drag.last = event.clientX;
    drag.time = event.timeStamp;
    const next = drag.position - dx / step;
    position = reduced.matches ? Math.round(next) : next;
    render();
  });
  stage.addEventListener('pointerleave', event => { if (!drag?.moved) endDrag(event); });
  ['pointerup', 'pointercancel'].forEach(name => stage.addEventListener(name, endDrag));
  stage.addEventListener('lostpointercapture', event => {
    if (event.target === stage) endDrag(event);
  });
  cards.forEach((card, index) => card.addEventListener('click', event => {
    if (performance.now() < suppressClickUntil || index !== active) {
      event.preventDefault();
      if (performance.now() >= suppressClickUntil) select(Math.round(position + offset(index)), true);
    }
  }));
  root.addEventListener('pointerenter', event => {
    if (event.pointerType !== 'mouse') return;
    hover = true;
    scheduleAuto();
  });
  root.addEventListener('pointerleave', () => { hover = false; render(); scheduleAuto(); });
  stage.addEventListener('pointerover', event => {
    if (event.pointerType !== 'mouse' || drag || reduced.matches) return;
    const card = event.target.closest('.orbit-card');
    if (card === cards[active]) card.style.setProperty('translate', '0 -5px 9px');
  });
  stage.addEventListener('pointerout', event => {
    event.target.closest('.orbit-card')?.style.removeProperty('translate');
  });
  root.addEventListener('focusin', () => { focused = true; scheduleAuto(); });
  root.addEventListener('focusout', event => { focused = root.contains(event.relatedTarget); scheduleAuto(); });
  root.addEventListener('keydown', event => {
    const steps = { ArrowLeft: -1, ArrowRight: 1 };
    if (!(event.key in steps)) return;
    event.preventDefault();
    select(target + steps[event.key], true);
  });
  controls.forEach(button => button.addEventListener('click', () => select(target + Number(button.dataset.step), true)));
  play.addEventListener('click', () => { playing = !playing; updatePlay(); });
  reduced.addEventListener('change', () => {
    playing = !reduced.matches && playing;
    select(target);
    updatePlay();
  });
  new IntersectionObserver(([entry]) => { visible = entry.intersectionRatio >= .42; scheduleAuto(); }, { threshold: .42 }).observe(stage);
  new ResizeObserver(() => { width = stage.clientWidth; render(); }).observe(stage);
  document.addEventListener('visibilitychange', scheduleAuto);
  select(0);
  render();
  updatePlay();
}

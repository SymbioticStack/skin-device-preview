/* SKIN DEVICE · Cosmetology & Education 1.1 — plain scroll, light effects */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rm = matchMedia("(prefers-reduced-motion: reduce)");

  /* reveal on scroll (content is visible without JS: .rv is only hidden under html.js) */
  const rv = $$(".rv");
  if ("IntersectionObserver" in window && !rm.matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    }), { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    rv.forEach((el) => io.observe(el));
  } else rv.forEach((el) => el.classList.add("in"));
  // safety: never leave content hidden
  setTimeout(() => rv.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in"); }), 1200);

  /* chapter state, header tint, dock CTA, parallax + iris (one rAF per scroll) */
  const edu = $("#obuchenie"), hdr = $(".hdr"), segs = $$(".seg-b"), ctas = $$("[data-cta]");
  const par = $$("[data-par]"), fl = $$(".fl"), veil = $(".iris-veil"), sheen = $(".iris-sheen");
  const shifts = [[-14, 12, 8], [15, -14, -12], [-12, -11, 11], [11, 12, 5]];
  let chapter = "", ticking = false;
  function setChapter(ch) {
    if (ch === chapter) return; chapter = ch;
    segs.forEach((a) => { const on = a.dataset.ch === ch; a.classList.toggle("is-on", on); a.toggleAttribute("aria-current", on); if (on) a.setAttribute("aria-current", "true"); });
    hdr.classList.toggle("on-edu", ch === "obuchenie");
    ctas.forEach((a) => {
      const isDock = a.classList.contains("dock-cta");
      a.href = ch === "obuchenie" ? "#zayavka" : "#zapis";
      a.textContent = ch === "obuchenie" ? (isDock ? "Заявка" : "Заявка на обучение") : (isDock ? "Запись" : "Записаться");
    });
  }
  function frame() {
    ticking = false;
    const vh = innerHeight, r = edu.getBoundingClientRect();
    setChapter(r.top < vh * 0.45 && r.bottom > vh * 0.45 ? "obuchenie" : "kosmetologiya");
    if (rm.matches) return;
    const y = scrollY;
    if (y < vh * 1.5) par.forEach((el) => { el.style.transform = `translate3d(0,${(y * Number(el.dataset.par)).toFixed(1)}px,0)`; });
    if (r.bottom > 0 && r.top < vh) {
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - vh)));
      const t = p * Math.PI * 1.4;
      fl.forEach((el, i) => {
        const [sx, sy, rot] = shifts[i];
        const dx = sx * Math.sin(t + i * 0.63) * 2.6, dy = sy * Math.cos(t + i * 0.46) * 2.7;
        el.style.transform = `translate3d(${dx.toFixed(1)}%,${dy.toFixed(1)}%,0) rotate(${(rot * Math.sin(t)).toFixed(1)}deg) scale(${(1 + 0.1 * Math.sin(t + i)).toFixed(3)})`;
        el.style.opacity = (0.74 + 0.2 * Math.sin(t + i)).toFixed(2);
      });
      veil.style.transform = `rotate(${(22 * p).toFixed(1)}deg) translate3d(${(-3 + 8 * p).toFixed(1)}%,0,0)`;
      sheen.style.transform = `translate3d(${(-28 + 55 * p).toFixed(1)}%,0,0)`;
    }
  }
  const req = () => { if (!ticking) { ticking = true; requestAnimationFrame(frame); } };
  addEventListener("scroll", req, { passive: true });
  addEventListener("resize", req);
  rm.addEventListener?.("change", () => { if (rm.matches) { par.concat(fl, [veil, sheen]).forEach((el) => (el.style.transform = "")); rv.forEach((el) => el.classList.add("in")); } req(); });
  frame();

  /* burger menu with focus trap */
  const burger = $(".burger"), menu = $("#menu");
  function openMenu(open) {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    menu.hidden = !open; document.body.classList.toggle("menu-open", open);
    if (open) $("a", menu).focus(); else burger.focus({ preventScroll: true });
  }
  burger.addEventListener("click", () => openMenu(menu.hidden));
  menu.addEventListener("click", (e) => { if (e.target.closest("a")) { burger.setAttribute("aria-expanded", "false"); menu.hidden = true; document.body.classList.remove("menu-open"); } });
  document.addEventListener("keydown", (e) => {
    if (menu.hidden) return;
    if (e.key === "Escape") openMenu(false);
    if (e.key === "Tab") {
      const f = [burger, ...$$("a", menu)], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  addEventListener("resize", () => { if (innerWidth >= 1080 && !menu.hidden) openMenu(false); });

  /* service card -> open matching price row */
  $$("[data-open]").forEach((a) => a.addEventListener("click", () => {
    const d = document.getElementById(a.dataset.open); if (!d) return;
    $$("#price-acc details").forEach((x) => (x.open = x === d));
    d.classList.add("flash"); setTimeout(() => d.classList.remove("flash"), 1600);
  }));
  // deep link to a price row opens it
  const h = location.hash && document.getElementById(location.hash.slice(1));
  if (h && h.tagName === "DETAILS") { h.open = true; }

  /* horizontal strips: arrow buttons */
  $$(".rb").forEach((b) => {
    const strip = document.getElementById("strip-" + b.dataset.strip);
    const upd = () => {
      const max = strip.scrollWidth - strip.clientWidth - 2;
      $$(`.rb[data-strip="${b.dataset.strip}"]`).forEach((x) => (x.disabled = x.dataset.dir === "-1" ? strip.scrollLeft <= 2 : strip.scrollLeft >= max));
    };
    b.addEventListener("click", () => {
      const card = strip.firstElementChild; const w = card ? card.getBoundingClientRect().width + 12 : 280;
      strip.scrollBy({ left: Number(b.dataset.dir) * w, behavior: rm.matches ? "auto" : "smooth" });
    });
    strip.addEventListener("scroll", upd, { passive: true }); addEventListener("resize", upd); upd();
  });

  /* education direction card -> prefill request form */
  const sel = $("#dir-select");
  $$(".card.dir").forEach((b) => b.addEventListener("click", () => {
    sel.value = b.dataset.dir;
    $("#zayavka").scrollIntoView({ behavior: rm.matches ? "auto" : "smooth" });
    history.replaceState(null, "", "#zayavka");
    sel.classList.add("picked"); setTimeout(() => sel.classList.remove("picked"), 1500);
  }));

  /* prototype forms: validate, never submit */
  $$("form[data-form]").forEach((f) => f.addEventListener("submit", (e) => {
    e.preventDefault();
    const err = $(".f-err", f), done = $(".f-done", f), msgs = [];
    const name = f.elements.name, phone = f.elements.phone, consent = f.elements.consent;
    name.setAttribute("aria-invalid", String(!name.value.trim()));
    const digits = phone.value.replace(/\D/g, "");
    phone.setAttribute("aria-invalid", String(digits.length < 10));
    if (!name.value.trim()) msgs.push("укажите имя");
    if (digits.length < 10) msgs.push("укажите телефон");
    if (!consent.checked) msgs.push("отметьте согласие");
    if (msgs.length) { err.textContent = "Чтобы продолжить: " + msgs.join(", ") + "."; err.hidden = false; done.hidden = true; return; }
    err.hidden = true; done.hidden = false;
  }));

  /* iOS keyboard: hide the dock while typing */
  const dock = $(".dock");
  document.addEventListener("focusin", (e) => { if (e.target.matches("input,select,textarea")) dock.classList.add("is-hidden"); });
  document.addEventListener("focusout", () => setTimeout(() => { if (!document.activeElement?.matches("input,select,textarea")) dock.classList.remove("is-hidden"); }, 50));
})();

/* SKIN DEVICE · landing pages — plain scroll, light effects, prototype forms */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const rm = matchMedia("(prefers-reduced-motion: reduce)");
  const root = document.documentElement;

  /* reveal on scroll: only hidden when JS is on, once, never for reduced motion */
  const rv = $$(".rv");
  if ("IntersectionObserver" in window && !rm.matches) {
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }), { rootMargin: "0px 0px -6% 0px", threshold: 0.06 });
    rv.forEach((el) => io.observe(el));
    setTimeout(() => rv.forEach((el) => { if (el.getBoundingClientRect().top < innerHeight) el.classList.add("in"); }), 1000);
  } else rv.forEach((el) => el.classList.add("in"));

  /* burger menu (focus trap, Esc, closes on link) */
  const burger = $(".menu-toggle"), panel = $("#nav-panel");
  function setMenu(open, refocus = true) {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
    burger.classList.toggle("is-open", open);
    panel.hidden = !open; root.classList.toggle("menu-open", open);
    if (open) $("a", panel).focus(); else if (refocus) burger.focus({ preventScroll: true });
  }
  burger.addEventListener("click", () => setMenu(panel.hidden));
  panel.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false, false); });
  document.addEventListener("keydown", (e) => {
    if (panel.hidden) return;
    if (e.key === "Escape") return setMenu(false);
    if (e.key === "Tab") {
      const f = [burger, ...$$("a", panel)], i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    }
  });
  addEventListener("resize", () => { if (innerWidth >= 1000 && !panel.hidden) setMenu(false, false); });

  /* section chips: highlight the section in view */
  const chips = $$(".subnav a[href^='#']");
  const map = new Map(chips.map((a) => [a.getAttribute("href").slice(1), a]));
  const sub = $(".subnav-in");
  function mark(id) {
    chips.forEach((a) => { const on = a.getAttribute("href") === "#" + id; a.classList.toggle("is-on", on); if (on) { a.setAttribute("aria-current", "true"); if (sub && sub.scrollWidth > sub.clientWidth) sub.scrollTo({ left: a.offsetLeft - (sub.clientWidth - a.offsetWidth) / 2, behavior: rm.matches ? "auto" : "smooth" }); } else a.removeAttribute("aria-current"); });
  }
  if ("IntersectionObserver" in window) {
    const vis = new Set();
    const so = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? vis.add(e.target.id) : vis.delete(e.target.id)));
      const first = [...map.keys()].find((id) => vis.has(id));
      mark(first || "");
    }, { rootMargin: "-30% 0px -55% 0px" });
    map.forEach((_, id) => { const s = document.getElementById(id); if (s) so.observe(s); });
  }

  /* floating CTA on phones: visible after the hero, hidden near forms/footer/typing */
  const fab = $(".fab");
  if (fab) {
    const hideZones = $$("[data-nofab]"); const hot = new Set();
    let typing = false, past = false;
    const upd = () => fab.classList.toggle("is-on", past && hot.size === 0 && !typing && panel.hidden);
    if ("IntersectionObserver" in window) {
      const o = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? hot.add(e.target) : hot.delete(e.target))); upd(); });
      hideZones.forEach((z) => o.observe(z));
    }
    addEventListener("scroll", () => { const p = scrollY > innerHeight * 0.6; if (p !== past) { past = p; upd(); } }, { passive: true });
    document.addEventListener("focusin", (e) => { if (e.target.matches("input,select,textarea")) { typing = true; upd(); } });
    document.addEventListener("focusout", () => setTimeout(() => { typing = !!document.activeElement?.matches("input,select,textarea"); upd(); }, 60));
  }

  /* cards that prefill a form */
  const topic = $("select[name=topic]");
  $$("[data-pick]").forEach((a) => a.addEventListener("click", () => {
    if (!topic) return;
    topic.value = a.dataset.pick;
    topic.classList.add("picked"); setTimeout(() => topic.classList.remove("picked"), 2200);
  }));

  /* prototype forms: validate, never submit */
  $$("form[data-form]").forEach((f) => {
    const err = $(".f-err", f), done = $(".f-done", f), fields = $(".f-fields", f);
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = f.elements.name, phone = f.elements.phone, consent = f.elements.consent, msgs = [];
      const digits = phone.value.replace(/\D/g, "");
      name.setAttribute("aria-invalid", String(!name.value.trim()));
      phone.setAttribute("aria-invalid", String(digits.length < 10));
      if (!name.value.trim()) msgs.push("укажите имя");
      if (digits.length < 10) msgs.push("укажите телефон");
      if (!consent.checked) msgs.push("отметьте согласие");
      if (msgs.length) { err.textContent = "Чтобы продолжить: " + msgs.join(", ") + "."; err.hidden = false; return; }
      err.hidden = true; fields.hidden = true; done.hidden = false; done.focus();
    });
    $(".f-again", f).addEventListener("click", () => { f.reset(); done.hidden = true; fields.hidden = false; $("input", f).focus(); });
  });
})();

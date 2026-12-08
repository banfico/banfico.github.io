/* Banfico / Open Banking and Identity Connect pages */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const noMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
  const DAY = 864e5;
  const today = () => { const d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); };
  const parse = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };

  /* ---------- Step through a list while it is on screen ---------- */
  $$("[data-pp-cycle]").forEach((wrap) => {
    const items = $$("[data-pp-step]", wrap);
    if (!items.length) return;
    const foot = $("[data-pp-foot]", wrap);
    const ms = +wrap.dataset.ms || 2200;
    let i = -1, t = 0;
    const step = () => {
      i = (i + 1) % items.length;
      items.forEach((el, k) => el.classList.toggle("is-on", k === i));
      if (foot && items[i].dataset.line) foot.textContent = items[i].dataset.line;
    };
    new IntersectionObserver((es) => es.forEach((e) => {
      clearInterval(t);
      if (!e.isIntersecting) return;
      if (noMotion()) { if (i < 0) step(); return; }
      step(); t = setInterval(step, ms);
    }), { threshold: 0.3 }).observe(wrap);
  });

  /* ---------- Deadlines: days left from today ---------- */
  $$("[data-days-to]").forEach((el) => {
    const n = Math.max(0, Math.round((parse(el.dataset.daysTo) - today()) / DAY));
    el.textContent = n;
    el.setAttribute("data-count", n);
  });

  /* ---------- Timeline: fill to today, between the milestones ---------- */
  const tl = $("[data-timeline]");
  if (tl) {
    const items = $$("[data-date]", tl);
    const track = $(".ic-tl-track", tl);
    const now = today();
    items.forEach((li) => li.classList.toggle("is-past", parse(li.dataset.date) <= now));
    const place = () => {
      const t = track.getBoundingClientRect();
      if (!t.width) return;
      const xs = items.map((li) => li.getBoundingClientRect().left + 8 - t.left);
      const ds = items.map((li) => parse(li.dataset.date));
      let x = xs[xs.length - 1];
      if (now <= ds[0]) x = xs[0];
      else for (let k = 0; k < ds.length - 1; k++) {
        if (now < ds[k + 1]) {
          x = xs[k] + (xs[k + 1] - xs[k]) * (now - ds[k]) / (ds[k + 1] - ds[k]);
          // keep the Today marker clear of the milestone dots on either side
          const GAP = 28;
          if (xs[k + 1] - xs[k] > GAP * 2) x = Math.min(Math.max(x, xs[k] + GAP), xs[k + 1] - GAP);
          break;
        }
      }
      tl.style.setProperty("--now", (x / t.width * 100).toFixed(2) + "%");
    };
    place();
    addEventListener("resize", place);
    if (document.fonts) document.fonts.ready.then(place);
  }
})();

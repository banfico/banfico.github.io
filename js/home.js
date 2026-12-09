/* Banfico home page interactions. Runs after main.js. */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const noMotion = () => reduce.matches || document.documentElement.classList.contains("no-motion");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  /* ---------- Hero: rotating focus area ---------- */
  const rot = $("[data-rot]");
  if (rot) {
    const items = $$(".hm-rot-i", rot);
    let k = 0;
    setInterval(() => {
      if (noMotion() || document.hidden) return;
      const cur = items[k];
      k = (k + 1) % items.length;
      cur.classList.replace("is-on", "is-out");
      setTimeout(() => cur.classList.toggle("is-out", false), 800);
      items[k].classList.add("is-on");
    }, 2800);
  }

  /* ---------- Hero: payment check loop ---------- */
  const hx = $("[data-hx]");
  if (hx) {
    const res = $("[data-hx-res]", hx), msg = $("[data-hx-msg]", hx);
    const pct = $("[data-hx-pct]", hx);
    let pctRaf = 0;
    const countTo = (dur) => {
      cancelAnimationFrame(pctRaf);
      const t0 = performance.now();
      const ease = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
      const tick = (t) => {
        const k = Math.min(1, (t - t0) / dur);
        pct.textContent = Math.round(ease(k) * 100);
        if (k < 1) pctRaf = requestAnimationFrame(tick);
      };
      pctRaf = requestAnimationFrame(tick);
    };
    // the markup holds the "checking" text; data-done holds the result text
    const steps = [
      { s: "0", r: res.textContent.trim(), m: msg.textContent.trim(), t: 3700 },
      { s: "1", r: res.dataset.done || "", m: msg.dataset.done || "", t: 3400 },
    ];
    let token = { dead: true };
    const run = async () => {
      const me = (token = { dead: false });
      while (!me.dead) {
        for (const st of steps) {
          if (me.dead) return;
          const step = noMotion() ? steps[1] : st;
          hx.dataset.stage = step.s; res.textContent = step.r; msg.textContent = step.m;
          if (step.s === "0") { pct.textContent = "0"; countTo(3400); } else { cancelAnimationFrame(pctRaf); pct.textContent = "100"; }
          await sleep(noMotion() ? 1000 : st.t);
        }
      }
    };
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && token.dead) run();
      else if (!e.isIntersecting) token.dead = true;
    }), { threshold: 0.25 }).observe(hx);
  }

  /* ---------- Founded: odometer year ---------- */
  const odo = $("[data-odo]");
  if (odo) {
    const target = odo.dataset.odo;
    odo.innerHTML = [...target].map((d, i) =>
      `<span class="odo-col" style="--k:${i};--d:${d}"><span>${"01234567890123456789".split("").map((n) => `<i>${n}</i>`).join("")}</span></span>`).join("");
    odo.setAttribute("aria-label", target);
  }
  /* ---------- Numbers: square matrix with twinkles and occasional waves ---------- */
  const matrix = $("[data-matrix]");
  if (matrix) {
    const COLS = 40, N = COLS * 8, frag = document.createDocumentFragment();
    for (let i = 0; i < N; i++) {
      const d = document.createElement("i");
      d.style.setProperty("--d", Math.round(Math.random() * 700 + (i % COLS) * 10));
      if (Math.random() < 0.34) d.className = "lit";
      frag.appendChild(d);
    }
    matrix.appendChild(frag);
    const cells = [...matrix.children];
    const ROWS = Math.ceil(N / COLS);
    const twinkle = () => {
      if (noMotion()) return;
      const d = cells[Math.floor(Math.random() * N)];
      d.classList.add("on");
      setTimeout(() => d.classList.remove("on"), 1600);
    };
    const shuffle = () => {
      if (noMotion()) return;
      const d = cells[Math.floor(Math.random() * N)];
      d.classList.toggle("lit");
    };
    // occasional sweep: from the left, diagonally or out from the centre
    // the three wave patterns take turns, one every 8 seconds
    let kind = 0;
    const wave = () => {
      if (noMotion()) return;
      const k = kind++ % 3, cx = (COLS - 1) / 2, cy = (ROWS - 1) / 2;
      cells.forEach((d, i) => {
        const c = i % COLS, r = Math.floor(i / COLS);
        const dist = k === 0 ? c : k === 1 ? c + r : Math.hypot(c - cx, (r - cy) * 1.6);
        setTimeout(() => { d.classList.add("wave"); setTimeout(() => d.classList.remove("wave"), 520); }, dist * 42);
      });
    };
    const APPEAR = 700 + COLS * 10 + 500; // squares finish popping in
    let timers = [], first = true;
    new IntersectionObserver((es) => es.forEach((e) => {
      timers.forEach((t) => { clearInterval(t); clearTimeout(t); }); timers = [];
      if (!e.isIntersecting || noMotion()) return;
      timers.push(setInterval(twinkle, 220), setInterval(shuffle, 900));
      // first wave 3s after the squares appear, then a different pattern every 8s
      const start = setTimeout(() => { wave(); timers.push(setInterval(wave, 8000)); }, first ? APPEAR + 3000 : 3000);
      timers.push(start);
      first = false;
    }), { threshold: 0.2 }).observe(matrix);
  }

  /* ---------- Platform: product list drives the shared stage ---------- */
  const plat = $("#platform .plat");
  if (plat) {
    const stage = $("[data-stage]", plat);
    const head = $("[data-pl-head]", stage), title = $("[data-pl-title]", stage), text = $("[data-pl-text]", stage);
    const link = $("[data-pl-link]", stage);
    const slides = $$(".pl-slide", stage);
    let current = null;
    const activate = (item, instant) => {
      if (!item || current === item) return;
      current = item;
      $$(".pl-item", item.parentElement).forEach((x) => x.classList.toggle("is-active", x === item));
      slides.forEach((sl) => sl.classList.toggle("is-active", sl.dataset.slide === item.dataset.slide));
      const apply = () => {
        title.innerHTML = item.dataset.title; text.textContent = item.dataset.text;
        link.href = item.dataset.href;
      };
      if (instant) apply();
      else { head.classList.add("swap"); setTimeout(() => { apply(); head.classList.remove("swap"); }, 220); }
    };
    /* on phones the list is a dropdown (main.js, .pl-drop): hovering must not switch products there */
    const phone = matchMedia("(max-width:767px)");
    $$(".pl-item", plat).forEach((item) => {
      item.addEventListener("click", () => activate(item));
      item.addEventListener("mouseenter", () => { if (!phone.matches) activate(item); });
    });
    // switching tabs shows another list: start from its first product
    const tones = $$(".pl-bg", stage);
    const setTone = (list) => { const k = list.id.replace("pl-", ""); tones.forEach((t) => t.classList.toggle("is-on", t.dataset.tone === k)); };
    $$(".pl-list", plat).forEach((l) => new MutationObserver(() => { if (!l.hidden) { setTone(l); activate($(".pl-item", l)); } })
      .observe(l, { attributes: true, attributeFilter: ["hidden"] }));
    activate($(".pl-item.is-active", plat), true);
  }

  /* drop stagger delays once a group has revealed, so hovers react instantly */
  $$(".aud, .ins-grid, .nb").forEach((g) => {
    const mo = new MutationObserver(() => {
      if (!g.classList.contains("in")) return;
      mo.disconnect();
      setTimeout(() => [...g.children].forEach((c) => c.style.setProperty("--i", 0)), 1400);
    });
    mo.observe(g, { attributes: true, attributeFilter: ["class"] });
  });

  /* ---------- Audiences: expanding panels ---------- */
  const aud = $("[data-aud]");
  if (aud) {
    const cards = $$(".aud-card", aud);
    const open = (card) => cards.forEach((c) => c.classList.toggle("is-open", c === card));
    cards.forEach((c) => {
      c.addEventListener("mouseenter", () => open(c));
      c.addEventListener("focus", () => open(c));
    });
  }

  /* ---------- Coverage: vector map with coverage countries ---------- */
  const vm = $("[data-vmap]");
  if (vm) {
    const svg = $("svg", vm), tip = $("[data-vmap-tip]", vm), pin = $("[data-vmap-pin]", vm);
    const select = $("[data-country]");
    const VW = 795;
    const covered = $$("path.c", svg);
    // reveal countries from west to east
    covered.map((p) => [p, p.getBBox().x]).sort((a, b) => a[1] - b[1]).forEach(([p], i) => p.style.setProperty("--i", i));
    const byIso = {};
    covered.forEach((p) => { byIso[p.dataset.iso] = p; });
    const near = { HKG: "CHN", SGP: "MYS", MLT: "ITA" };
    let hot = null, hovering = false;
    // anchor = centroid of the country's largest landmass (France without French Guiana, USA without Alaska...)
    const anchors = new Map();
    const anchor = (p) => {
      if (anchors.has(p)) return anchors.get(p);
      const m = /translate\(([-\d.]+)[ ,]+([-\d.]+)\)/.exec(p.getAttribute("transform") || "");
      const tx = m ? +m[1] : 0, ty = m ? +m[2] : 0;
      let best = null;
      p.getAttribute("d").split(/(?=M)/).forEach((sp) => {
        const n = (sp.match(/-?\d*\.?\d+/g) || []).map(Number);
        const pts = [];
        for (let i = 0; i + 1 < n.length; i += 2) pts.push([n[i], n[i + 1]]);
        if (pts.length < 3) return;
        let A = 0, cx = 0, cy = 0;
        for (let i = 0; i < pts.length; i++) {
          const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
          const f = x0 * y1 - x1 * y0;
          A += f; cx += (x0 + x1) * f; cy += (y0 + y1) * f;
        }
        if (!A) return;
        const area = Math.abs(A / 2);
        if (!best || area > best.area) best = { area, x: cx / (3 * A), y: cy / (3 * A) };
      });
      const r = best ? [tx + best.x, ty + best.y] : (() => { const b = p.getBBox(); return [tx + b.x + b.width / 2, ty + b.y + b.height / 2]; })();
      anchors.set(p, r);
      return r;
    };
    const place = (x, y) => {
      const k = svg.getBoundingClientRect().width / VW;
      const left = x * k + "px", top = y * k + "px";
      tip.style.left = left; tip.style.top = top; pin.style.left = left; pin.style.top = top;
    };
    const show = (iso, name, region, cov) => {
      const p = byIso[iso] || byIso[near[iso]];
      if (!p) return;
      if (hot) hot.classList.remove("is-hot");
      hot = p; p.classList.add("is-hot");
      const opt = select && select.querySelector(`option[value="${iso}"]`);
      const flag = opt && opt.dataset.flag ? `<img src="assets/flags/${opt.dataset.flag}.svg" alt="">` : "";
      tip.innerHTML = `${flag}<div><b>${name}</b><span>${region}${cov ? ` · ${cov} coverage` : ""}</span></div>`;
      place(...anchor(p));
      tip.classList.add("on"); pin.classList.add("on");
      if (select && select.value !== iso) { select.value = iso; select.dispatchEvent(new Event("countrysync")); }
    };
    const hide = () => { tip.classList.remove("on"); pin.classList.remove("on"); if (hot) hot.classList.remove("is-hot"); hot = null; };
    covered.forEach((p) => {
      p.addEventListener("pointerenter", () => { hovering = true; show(p.dataset.iso, p.dataset.name, p.dataset.region, p.dataset.cov); });
      p.addEventListener("pointerleave", () => { hovering = false; });
    });
    const showSelected = () => {
      const o = select && select.selectedOptions[0];
      if (o && o.value) show(o.value, o.textContent, o.dataset.region, o.dataset.cov); else hide();
    };
    // leaving the map returns to the chosen country (United Kingdom by default)
    svg.addEventListener("pointerleave", () => { hovering = false; showSelected(); });
    if (select) select.addEventListener("change", () => {
      const o = select.selectedOptions[0];
      if (!o || !o.value) { hide(); return; }
      hovering = true;
      show(o.value, o.textContent, o.dataset.region, o.dataset.cov);
      clearTimeout(select._t);
      select._t = setTimeout(() => { hovering = false; }, 6000);
    });
    // a small marker on every covered country
    const dots = covered.map((p) => {
      const d = document.createElement("span");
      d.className = "vmap-dot"; d.setAttribute("aria-hidden", "true");
      vm.insertBefore(d, pin);
      return [p, d];
    });
    const placeDots = () => {
      const k = svg.getBoundingClientRect().width / VW;
      dots.forEach(([p, d]) => { const [x, y] = anchor(p); d.style.left = x * k + "px"; d.style.top = y * k + "px"; });
    };
    placeDots();
    addEventListener("resize", () => { placeDots(); if (hot) place(...anchor(hot)); });
    showSelected();
  }

  /* ---------- Coverage: country dropdown with flags and search ---------- */
  const csel = $("[data-cselect]");
  if (csel) {
    const native = $("select", csel), btn = $(".cs-btn", csel), pop = $(".cs-pop", csel), list = $(".cs-list", csel);
    const search = $("[data-cs-search]", csel), empty = $(".cs-empty", csel);
    const label = $(".cs-label", btn), flagBox = $(".cs-flag", btn);
    const opts = [...native.options].filter((o) => o.value);
    list.innerHTML = opts.map((o) => `<li role="option" id="cs-${o.value}" data-value="${o.value}" aria-selected="false"><img src="assets/flags/${o.dataset.flag}.svg" alt="" loading="lazy">${o.textContent}</li>`).join("");
    const items = $$("li", list);
    let focus = -1;
    const visible = () => items.filter((li) => !li.hidden);
    const sync = () => {
      const o = native.selectedOptions[0];
      const has = o && o.value;
      label.textContent = has ? o.textContent : (native.options[0] ? native.options[0].textContent : "");
      flagBox.innerHTML = has ? `<img src="assets/flags/${o.dataset.flag}.svg" alt="">` : "";
      items.forEach((li) => li.setAttribute("aria-selected", String(!!has && li.dataset.value === o.value)));
    };
    const setFocus = (i) => {
      const v = visible();
      items.forEach((li) => li.classList.remove("is-focus"));
      if (!v.length) { focus = -1; return; }
      focus = (i + v.length) % v.length;
      v[focus].classList.add("is-focus");
      v[focus].scrollIntoView({ block: "nearest" });
      search.setAttribute("aria-activedescendant", v[focus].id);
    };
    const filter = () => {
      const q = search.value.trim().toLowerCase();
      items.forEach((li) => { li.hidden = !!q && !li.textContent.toLowerCase().includes(q); });
      empty.hidden = visible().length > 0;
      setFocus(0);
    };
    const open = (v) => {
      csel.classList.toggle("open", v);
      btn.setAttribute("aria-expanded", String(v));
      if (v) {
        pop.hidden = false;
        search.value = ""; filter();
        const cur = visible().findIndex((li) => li.dataset.value === native.value);
        setFocus(cur >= 0 ? cur : 0);
        requestAnimationFrame(() => search.focus({ preventScroll: true }));
      } else {
        setTimeout(() => { if (!csel.classList.contains("open")) pop.hidden = true; }, 250);
      }
    };
    const choose = (li) => {
      if (!li) return;
      native.value = li.dataset.value;
      native.dispatchEvent(new Event("change"));
      sync(); open(false); btn.focus({ preventScroll: true });
    };
    btn.addEventListener("click", () => open(!csel.classList.contains("open")));
    items.forEach((li) => li.addEventListener("click", () => choose(li)));
    search.addEventListener("input", filter);
    search.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") { e.preventDefault(); setFocus(focus + 1); }
      else if (e.key === "ArrowUp") { e.preventDefault(); setFocus(focus - 1); }
      else if (e.key === "Enter") { e.preventDefault(); choose(visible()[focus]); }
      else if (e.key === "Escape") { open(false); btn.focus(); }
    });
    btn.addEventListener("keydown", (e) => { if (e.key === "ArrowDown") { e.preventDefault(); open(true); } });
    document.addEventListener("click", (e) => { if (!csel.contains(e.target)) open(false); });
    native.addEventListener("countrysync", sync);
    native.addEventListener("change", sync);
    sync();
  }
})();

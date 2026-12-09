/* Banfico / Trust Directory page */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const noMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Run a callback on an interval only while the element is on screen */
  const whileVisible = (el, fn, ms) => {
    let t = 0;
    new IntersectionObserver((es) => es.forEach((e) => {
      clearInterval(t);
      if (e.isIntersecting && !noMotion()) t = setInterval(fn, ms);
    }), { threshold: 0.3 }).observe(el);
  };

  /* ---------- Hero: one record, synced to every scheme ---------- */
  const rec = $("[data-record]");
  if (rec && !rec.dataset.ready) {
    rec.dataset.ready = "1";
    const chips = $$("[data-r-scheme]", rec);
    const foot = $("[data-r-foot]", rec);
    const cert = $("[data-r-cert]", rec);
    // copy lives in the hidden .rec-src block of the card, so it is edited in the HTML
    const src = $(".rec-src", rec);
    const msg = (k) => { const el = src && $(`[data-msg="${k}"]`, src); return el ? el.textContent.trim() : ""; };
    const fmt = (k, label) => msg(k).replace("{label}", label).replace("{n}", chips.length);
    const updates = src ? $$("li", src).map((li) => li.textContent.trim()) : [];
    let u = 0, busy = false;
    const cycle = async () => {
      if (busy || !updates.length) return;
      busy = true;
      const label = updates[u++ % updates.length];
      foot.textContent = fmt("syncing", label);
      if (u === 1 && msg("cert")) cert.textContent = msg("cert");
      for (const c of chips) {
        c.classList.add("is-sync");
        await new Promise((r) => setTimeout(r, 260));
      }
      foot.textContent = fmt("synced", label);
      await new Promise((r) => setTimeout(r, 1800));
      chips.forEach((c) => c.classList.remove("is-sync"));
      foot.textContent = fmt("idle", label);
      busy = false;
    };
    setTimeout(() => { if (!noMotion()) cycle(); }, 1600);
    whileVisible(rec, cycle, 5200);
  }

  /* ---------- Roles: before and after ----------
     Each role button carries its own copy in a hidden .pl-src block
     (data-src-title / -before / -after), so the texts are edited in the HTML. */
  const rw = $("[data-roles]");
  if (rw && !rw.dataset.ready) {
    rw.dataset.ready = "1";
    const items = $$("[data-role]", rw);
    const text = (b, k) => ($(`[data-src-${k}]`, b) || {}).textContent || "";
    const roles = items.map((b) => ({ tone: b.dataset.tone, title: text(b, "title"), before: text(b, "before"), after: text(b, "after") }));
    const body = $("[data-role-body]", rw), head = $("[data-pl-head]", rw);
    const bgs = $$(".pl-bg", rw);
    const fill = (r) => {
      $("[data-role-before]", rw).textContent = r.before;
      $("[data-role-after]", rw).textContent = r.after;
      $("[data-role-title]", rw).textContent = r.title;
    };
    let cur = 0;
    const show = (i, focus) => {
      if (i === cur) return;
      cur = i;
      items.forEach((b, k) => {
        const on = k === i;
        b.classList.toggle("is-active", on);
        b.setAttribute("aria-selected", String(on));
        b.tabIndex = on ? 0 : -1;
      });
      if (focus) items[i].focus();
      bgs.forEach((b) => b.classList.toggle("is-on", b.dataset.tone === roles[i].tone));
      body.classList.add("swap"); head.classList.add("swap");
      setTimeout(() => { fill(roles[i]); body.classList.remove("swap"); head.classList.remove("swap"); }, 220);
    };
    fill(roles[0]);
    items.forEach((b, i) => {
      b.addEventListener("click", () => show(i));
      // on phones the list is a dropdown (main.js, .pl-drop): hovering must not switch roles there
      if (matchMedia("(hover: hover) and (pointer: fine)").matches) b.addEventListener("mouseenter", () => { if (!matchMedia("(max-width:767px)").matches) show(i); });
      b.addEventListener("keydown", (e) => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (step) { e.preventDefault(); show((i + step + items.length) % items.length, true); }
      });
    });
  }

  /* ---------- Why Banfico: square matrix, three rows (same motion as home) ---------- */
  const mx = $("[data-td-matrix]");
  if (mx) {
    const COLS = matchMedia("(max-width:767px)").matches ? 24 : 40, ROWS = 3, N = COLS * ROWS;
    const frag = document.createDocumentFragment();
    for (let i = 0; i < N; i++) {
      const d = document.createElement("i");
      d.style.setProperty("--d", Math.round(Math.random() * 700 + (i % COLS) * 10));
      if (Math.random() < 0.34) d.className = "lit";
      frag.appendChild(d);
    }
    mx.appendChild(frag);
    const cells = [...mx.children];
    const twinkle = () => { const d = cells[Math.floor(Math.random() * N)]; d.classList.add("on"); setTimeout(() => d.classList.remove("on"), 1600); };
    const shuffle = () => cells[Math.floor(Math.random() * N)].classList.toggle("lit");
    // the three wave patterns take turns, one every 8 seconds
    let kind = 0;
    const wave = () => {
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
    }), { threshold: 0.2 }).observe(mx);
  }

})();

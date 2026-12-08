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
  if (rec) {
    const chips = $$("[data-r-scheme]", rec);
    const foot = $("[data-r-foot]", rec);
    const cert = $("[data-r-cert]", rec);
    const updates = [
      ["Certificate renewed", "eIDAS QWAC · valid 365 days"],
      ["Endpoint updated", "eIDAS QWAC · valid 365 days"],
      ["Contact details changed", "eIDAS QWAC · valid 365 days"]
    ];
    let u = 0, busy = false;
    const cycle = async () => {
      if (busy) return;
      busy = true;
      const [label, certText] = updates[u++ % updates.length];
      foot.textContent = `${label} · syncing`;
      if (u === 1) cert.textContent = certText;
      for (const c of chips) {
        c.classList.add("is-sync");
        await new Promise((r) => setTimeout(r, 260));
      }
      foot.textContent = `${label} · synced to ${chips.length} schemes`;
      await new Promise((r) => setTimeout(r, 1800));
      chips.forEach((c) => c.classList.remove("is-sync"));
      foot.textContent = `Shared across ${chips.length} schemes`;
      busy = false;
    };
    setTimeout(() => { if (!noMotion()) cycle(); }, 1600);
    whileVisible(rec, cycle, 5200);
  }

  /* ---------- Roles: before and after ---------- */
  const roles = [
    { title: "For banks and ASPSPs", tone: "banks",
      before: "Every third-party provider request means manually checking certificates against EU Trust Lists and authorisation against dozens of national registers, or building the infrastructure to do it automatically.",
      after: "TPP authorisation and certificate validity confirmed in one real-time call, with no infrastructure to run." },
    { title: "For PSPs and EMIs", tone: "corp",
      before: "PSPs and EMIs carry the same compliance obligations as large banks, with a fraction of their technical team, capacity and budget.",
      after: "The same compliance obligations as large banks, met through a fully managed service at a fair price." },
    { title: "For central banks", tone: "cb",
      before: "Every new national scheme adds another directory, another onboarding process and another set of records to oversee.",
      after: "One authoritative view of every participant, with new national schemes launched on a foundation that already works." },
    { title: "For scheme operators", tone: "scheme",
      before: "Launching a new scheme means repeating onboarding, technical setup and support processes for participants you already know.",
      after: "Faster, cheaper launches by reusing verified participants, credentials and workflows." },
    { title: "For regulators", tone: "reg",
      before: "Regulatory decisions take time to reach every scheme, leaving gaps where a suspended entity can still operate.",
      after: "Suspensions and withdrawals take effect across every scheme at once, with a consistent audit trail." }
  ];
  const rw = $("[data-roles]");
  if (rw) {
    const items = $$("[data-role]", rw);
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
      if (matchMedia("(hover: hover) and (pointer: fine)").matches) b.addEventListener("mouseenter", () => { if (!matchMedia("(max-width:760px)").matches) show(i); });
      b.addEventListener("keydown", (e) => {
        const step = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
        if (step) { e.preventDefault(); show((i + step + items.length) % items.length, true); }
      });
    });
  }

  /* ---------- Why Banfico: square matrix, three rows (same motion as home) ---------- */
  const mx = $("[data-td-matrix]");
  if (mx) {
    const COLS = matchMedia("(max-width:760px)").matches ? 24 : 40, ROWS = 3, N = COLS * ROWS;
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

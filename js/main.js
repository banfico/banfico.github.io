/* Banfico site interactions (shared by all pages). Vanilla JS, no dependencies. */
(() => {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const mqReduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  const noMotion = () => mqReduce.matches || html.classList.contains("no-motion");
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const isDesktopNav = () => window.matchMedia("(min-width:1025px)").matches;
  const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  /* ---------- Menu layout: full width (default) or compact via ?menu=compact ---------- */
  html.dataset.menu = new URLSearchParams(location.search).get("menu") === "compact" ? "compact" : "full";

  /* ---------- Background videos: seamless crossfade loop, play only while visible ---------- */
  // Two copies of each video take turns: before one ends, the other starts from
  // the beginning and fades in, so the restart is never visible as a jump.
  const FADE = 1.6; // seconds of overlap
  const motionOff = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches || html.classList.contains("no-motion");
  const loops = [...document.querySelectorAll("[data-bg-video]")].map((a) => {
    const b = a.cloneNode(true);
    a.loop = b.loop = false;
    b.removeAttribute("autoplay");
    b.setAttribute("aria-hidden", "true");
    b.classList.add("xf-off");
    a.after(b);
    const st = { vids: [a, b], cur: 0, fading: false, visible: false };
    const handover = () => {
      if (st.fading) return;
      const v = st.vids[st.cur], next = st.vids[1 - st.cur];
      st.fading = true;
      next.currentTime = 0;
      next.play().catch(() => {});
      next.classList.remove("xf-off");
      v.classList.add("xf-off");
      setTimeout(() => { v.pause(); st.cur = 1 - st.cur; st.fading = false; }, FADE * 1000);
    };
    const tick = () => {
      const v = st.vids[st.cur];
      if (v.duration && v.currentTime >= v.duration - FADE) handover();
    };
    st.vids.forEach((v) => {
      v.addEventListener("timeupdate", tick);
      v.addEventListener("ended", () => { if (v === st.vids[st.cur]) handover(); });
    });
    setInterval(() => { if (st.visible) tick(); }, 200);
    return st;
  });
  const vio = new IntersectionObserver((es) => es.forEach((e) => {
    const st = loops.find((l) => l.vids[0] === e.target);
    if (!st) return;
    const v = st.vids[st.cur];
    st.visible = e.isIntersecting;
    if (e.isIntersecting && !motionOff()) {
      st.vids.forEach((x) => { if (x.preload === "none") { x.preload = "auto"; x.load(); } });
      v.play().catch(() => {});
      if (st.fading) st.vids[1 - st.cur].play().catch(() => {});
    } else st.vids.forEach((x) => x.pause());
  }), { threshold: 0.05 });
  loops.forEach((l) => vio.observe(l.vids[0]));

  /* ---------- No lone word on the last line of titles and subtitles ---------- */
  const phone = matchMedia("(max-width:767px)"), compact = matchMedia("(max-width:1024px)");
  $$("h1, h2, h3, h4, [class*='lede'], .hero-title .line").forEach((el) => {
    if (el.closest("template") || el.classList.contains("split")) return;
    // phones and tablets: a glued pair can be wider than the card and get cut off; text-wrap:balance handles titles there
    if (compact.matches && !el.matches("[class*='lede']")) return;
    const texts = [];
    const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n; while ((n = tw.nextNode())) if (n.textContent.trim()) texts.push(n);
    const last = texts[texts.length - 1];
    if (!last || el.textContent.trim().split(/\s+/).length < 3) return;
    const t = last.textContent.replace(/\s+$/, "");
    const at = t.search(/[ \t\n]+\S+$/);
    if (at >= 0) last.textContent = t.slice(0, at) + " " + t.slice(at).trim() + last.textContent.slice(t.length);
    else if (texts.length > 1 && !/\s/.test(t.trim())) {
      const prev = texts[texts.length - 2];
      prev.textContent = prev.textContent.replace(/[ \t\n]+$/, " ");
    }
  });


  /* ---------- Split headings into words ---------- */
  $$(".split").forEach((el) => {
    let i = 0;
    const wrap = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === 3) {
          const frag = document.createDocumentFragment();
          child.textContent.split(/([ \t\n\r\u00a0]+)/).forEach((part) => {
            if (!part) return;
            if (/^[ \t\n\r\u00a0]+$/.test(part)) { frag.appendChild(document.createTextNode(part.includes("\u00a0") ? "\u00a0" : " ")); return; }
            const w = document.createElement("span");
            w.className = "w";
            const inner = document.createElement("span");
            inner.style.setProperty("--i", i++);
            inner.textContent = part;
            w.appendChild(inner);
            frag.appendChild(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) {
          wrap(child);
        }
      });
    };
    wrap(el);
    /* keep the last two words together on one line */
    const ws = el.querySelectorAll(".w");
    if (ws.length >= 3) {
      const a = ws[ws.length - 2], b = ws[ws.length - 1], p = a.parentNode;
      const nw = document.createElement("span");
      nw.className = "nw";
      const dropSpaceAfter = (node) => { const s = node.nextSibling; if (s && s.nodeType === 3 && !s.textContent.trim()) s.remove(); };
      if (p === b.parentNode) {
        dropSpaceAfter(a); a.before(nw); nw.append(a, " ", b);
      } else if (p.parentNode === b.parentNode && p.lastElementChild === a) {
        dropSpaceAfter(p); dropSpaceAfter(a);
        const prev = a.previousSibling; if (prev && prev.nodeType === 3 && !prev.textContent.trim()) prev.remove();
        const shell = p.cloneNode(false); shell.append(a);
        p.after(document.createTextNode(" "), nw); nw.append(shell, " ", b);
      }
    }
    el.classList.add("is-split");
  });

  /* stagger indexes */
  $$(".stagger").forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));
  $$(".mega-inner, .mega-items").forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));
  $$(".mm-inner").forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));
  $$(".uc-grid").forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));
  $$(".cov-copy").forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));
  $$(".feat").forEach((g) => [...g.children].forEach((c, i) => c.style.setProperty("--i", i)));

  /* ---------- Bottom-anchored cards: titles start on one line across each row ---------- */
  const botCards = $$(".step, .adv-card, .ws-impact, .tw-pt").filter((c) => c.querySelector(":scope > h3"));
  const alignBottomCards = () => {
    botCards.forEach((c) => { c.style.paddingBottom = ""; });
    if (window.innerWidth < 768) return;
    const rows = new Map();
    botCards.forEach((c) => {
      const p = c.parentElement, top = Math.round(c.getBoundingClientRect().top + window.scrollY);
      const key = [...rows.keys()].find((k) => k.p === p && Math.abs(k.top - top) < 8) || { p, top };
      rows.set(key, [...(rows.get(key) || []), c]);
    });
    rows.forEach((row) => {
      if (row.length < 2) return;
      const tail = (c) => { const h = c.querySelector(":scope > h3"), last = c.lastElementChild; return last.getBoundingClientRect().bottom - h.getBoundingClientRect().top; };
      const max = Math.max(...row.map(tail));
      row.forEach((c) => { const d = max - tail(c); if (d > 0.5) c.style.paddingBottom = `calc(${getComputedStyle(c).paddingBottom} + ${d}px)`; });
    });
  };
  if (botCards.length) {
    alignBottomCards();
    document.fonts && document.fonts.ready.then(alignBottomCards);
    let bT; window.addEventListener("resize", () => { clearTimeout(bT); bT = setTimeout(alignBottomCards, 120); });
  }

  /* ---------- Read more / Show less ---------- */
  $$(".ws-pr-more").forEach((b) => {
    const box = document.getElementById(b.getAttribute("aria-controls"));
    if (!box) return;
    const more = b.textContent, less = b.dataset.moreLabel || "Show less";
    b.addEventListener("click", () => {
      const open = b.getAttribute("aria-expanded") !== "true";
      b.setAttribute("aria-expanded", String(open));
      box.hidden = !open;
      b.textContent = open ? less : more;
    });
  });

  /* ---------- Reveal on scroll ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
    });
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.02 });
  $$(".reveal, .split, .stagger, .bento-map").forEach((el) => io.observe(el));

  /* ---------- Counters ---------- */
  const countUp = (el) => {
    const end = +el.dataset.count, suffix = el.dataset.suffix || "";
    if (noMotion()) { el.textContent = end + suffix; return; }
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const p = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - p, 4);
      el.textContent = Math.round(end * e) + suffix;
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const cio = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (e.isIntersecting) { countUp(e.target); cio.unobserve(e.target); }
  }), { threshold: 0.6 });
  /* start counters at 0 so the final figure never flashes before counting */
  $$("main [data-count]").forEach((el) => { if (!noMotion()) el.textContent = "0" + (el.dataset.suffix || ""); cio.observe(el); });

  /* ---------- Scroll: progress, header state, parallax ---------- */
  const header = $("[data-header]");
  const parallax = $$("[data-parallax]");
  let ticking = false;
  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("is-scrolled", y > 0);
    if (!noMotion()) parallax.forEach((img) => {
      const r = img.parentElement.getBoundingClientRect();
      if (r.bottom < 0 || r.top > innerHeight) return;
      const off = (r.top + r.height / 2 - innerHeight / 2) * -0.1;
      img.style.setProperty("--py", off.toFixed(1) + "px");
    });
    ticking = false;
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* ---------- Pointer effects: spotlight cards ---------- */
  if (finePointer) {
    document.addEventListener("pointermove", (e) => {
      const card = e.target.closest && e.target.closest(".spot");
      if (!card) return;
      const r = card.getBoundingClientRect();
      card.style.setProperty("--sx", e.clientX - r.left + "px");
      card.style.setProperty("--sy", e.clientY - r.top + "px");
    }, { passive: true });
  }

  /* ---------- Nav hover pill ---------- */
  const nav = $(".nav");
  const navHover = $("[data-nav-hover]");
  const navItems = $$(".nav-trigger, .nav-link", nav);
  const placePill = (el) => {
    if (!el) { navHover.classList.remove("on"); return; }
    navHover.style.setProperty("--x", el.offsetLeft + "px");
    navHover.style.setProperty("--w", el.offsetWidth + "px");
    navHover.classList.add("on");
  };
  navItems.forEach((el) => {
    el.addEventListener("mouseenter", () => placePill(el));
    el.addEventListener("focus", () => placePill(el));
  });
  nav.addEventListener("mouseleave", () => { if (!mega.open) placePill(null); });

  /* ---------- Mega menu: one panel that morphs between menus ---------- */
  const megaEl = $("[data-mega]");
  const caret = $("[data-mega-caret]");
  const scrim = $("[data-mega-scrim]");
  const triggers = $$(".nav-trigger");
  const panels = Object.fromEntries($$(".mega-panel").map((p) => [p.dataset.panel, p]));
  const order = triggers.map((t) => t.dataset.menu);
  const mega = { open: false, current: null, pending: null, openTimer: 0, closeTimer: 0 };

  const layoutMega = (trigger, panel) => {
    const tr = trigger.getBoundingClientRect();
    const center = tr.left + tr.width / 2;
    if (html.dataset.menu === "full") {
      const vw = document.documentElement.clientWidth;
      megaEl.style.setProperty("--mw", vw + "px");
      megaEl.style.setProperty("--mx", "0px");
      megaEl.style.setProperty("--mh", panel.offsetHeight + "px");
      megaEl.style.setProperty("--cx", center + "px");
      return;
    }
    const w = panel.offsetWidth, h = panel.offsetHeight;
    const x = Math.max(16, Math.min(innerWidth - w - 16, center - w / 2));
    megaEl.style.setProperty("--mw", w + "px");
    megaEl.style.setProperty("--mh", h + "px");
    megaEl.style.setProperty("--mx", x + "px");
    megaEl.style.setProperty("--cx", center - x + "px");
  };

  const openMenu = (name) => {
    clearTimeout(mega.openTimer);
    clearTimeout(mega.closeTimer);
    mega.pending = null;
    const trigger = triggers.find((t) => t.dataset.menu === name);
    const panel = panels[name];
    if (!panel || mega.current === name) return;
    const prev = mega.current;
    const dir = prev ? Math.sign(order.indexOf(name) - order.indexOf(prev)) : 0;

    if (!mega.open) {
      // reopened while still fading out: no entrance, the panel is already on screen
      if (getComputedStyle(megaEl).visibility === "hidden") {
        Object.values(panels).forEach((p) => p.classList.remove("is-intro"));
        void megaEl.offsetWidth; // restart the entrance animation
        panel.classList.add("is-intro");
      }
      megaEl.classList.remove("is-ready");
      layoutMega(trigger, panel);
      void megaEl.offsetWidth;
      megaEl.classList.add("is-open");
      requestAnimationFrame(() => requestAnimationFrame(() => megaEl.classList.add("is-ready")));
    } else {
      layoutMega(trigger, panel);
    }
    Object.values(panels).forEach((p) => {
      if (p === panel) return;
      if (p.classList.contains("is-active")) { p.style.setProperty("--dir", -dir); p.classList.remove("is-active"); }
    });
    panel.style.setProperty("--dir", dir);
    void panel.offsetWidth;
    panel.classList.add("is-active");
    layoutMega(trigger, panel);
    if (name === "company") $$("[data-count]", panel).forEach(countUp);

    triggers.forEach((t) => t.setAttribute("aria-expanded", String(t === trigger)));
    megaEl.setAttribute("aria-hidden", "false");
    header.classList.add("menu-open");
    placePill(trigger);
    mega.open = true;
    mega.current = name;
  };

  const closeMenu = (immediate) => {
    clearTimeout(mega.openTimer);
    const run = () => {
      if (!mega.open) return;
      megaEl.classList.remove("is-open");
      header.classList.remove("menu-open");
      megaEl.setAttribute("aria-hidden", "true");
      triggers.forEach((t) => t.setAttribute("aria-expanded", "false"));
      Object.values(panels).forEach((p) => { p.style.setProperty("--dir", 0); p.classList.remove("is-active"); });
      mega.pending = null;
      placePill(null);
      mega.open = false;
      mega.current = null;
    };
    clearTimeout(mega.closeTimer);
    if (immediate) run(); else mega.closeTimer = setTimeout(run, 220);
  };

  triggers.forEach((t) => {
    t.addEventListener("mouseenter", () => {
      if (!isDesktopNav()) return;
      clearTimeout(mega.openTimer);
      clearTimeout(mega.closeTimer);
      // open or switch only when the pointer rests on an item, not while it sweeps across the header
      mega.pending = t.dataset.menu;
      mega.openTimer = setTimeout(() => openMenu(t.dataset.menu), mega.open ? 130 : 70);
    });
    t.addEventListener("click", () => {
      // sections have no page of their own: on desktop the trigger only opens its menu
      if (isDesktopNav()) { if (mega.current !== t.dataset.menu) openMenu(t.dataset.menu); return; }
      if (mega.current === t.dataset.menu) closeMenu(true);
      else openMenu(t.dataset.menu);
    });
    t.addEventListener("keydown", (e) => {
      if (e.key === "ArrowDown") {
        e.preventDefault();
        openMenu(t.dataset.menu);
        const first = $("a", panels[t.dataset.menu]);
        setTimeout(() => first && first.focus(), 60);
      }
    });
  });
  $$(".nav-link").forEach((l) => l.addEventListener("mouseenter", () => { mega.pending = null; closeMenu(); }));
  megaEl.addEventListener("mouseenter", () => {
    if (!mega.open) return;
    clearTimeout(mega.closeTimer);
    // went down into the panel before the switch fired: show the menu of the last hovered item
    if (mega.pending) openMenu(mega.pending);
  });
  megaEl.addEventListener("mouseleave", () => closeMenu());
  nav.addEventListener("mouseleave", (e) => { if (!megaEl.contains(e.relatedTarget)) closeMenu(); });
  scrim.addEventListener("click", () => closeMenu(true));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && mega.open) {
      const t = triggers.find((x) => x.dataset.menu === mega.current);
      closeMenu(true);
      t && t.focus();
    }
  });
  document.addEventListener("focusin", (e) => {
    if (mega.open && !header.contains(e.target)) closeMenu(true);
  });
  addEventListener("resize", () => {
    if (mega.open) layoutMega(triggers.find((t) => t.dataset.menu === mega.current), panels[mega.current]);
  });
  $$("a", megaEl).forEach((a) => a.addEventListener("click", () => closeMenu(true)));

  /* ---------- Mobile menu ---------- */
  const burger = $("[data-burger]");
  const mm = $("[data-mobile-menu]");
  const setMobile = (open) => {
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    mm.classList.toggle("is-open", open);
    mm.setAttribute("aria-hidden", String(!open));
    document.body.classList.toggle("mm-open", open);
    document.body.style.overflow = open ? "hidden" : "";
  };
  burger.addEventListener("click", () => setMobile(burger.getAttribute("aria-expanded") !== "true"));
  $$("a", mm).forEach((a) => a.addEventListener("click", () => setMobile(false)));
  $$(".mm-group", mm).forEach((d) => d.addEventListener("toggle", () => {
    if (d.open) $$(".mm-group", mm).forEach((o) => { if (o !== d) o.open = false; });
  }));
  addEventListener("resize", () => { if (isDesktopNav() && mm.classList.contains("is-open")) setMobile(false); });

  /* ---------- Platform list as a dropdown on phones (.plat.pl-drop) ----------
     Only the current item shows; a tap on it opens the list over the stage, a tap on any item
     (picked by the page's own click handler, which runs first) closes it. */
  const dropPhone = matchMedia("(max-width:767px)");
  $$(".pl-drop").forEach((drop) => {
    const lists = $(".pl-lists", drop);
    const setOpen = (list, open) => {
      if (open) {
        lists.style.height = lists.offsetHeight + "px";
        list.style.top = list.offsetTop - 8 + "px"; // its 8px padding keeps the current item in place
      } else { lists.style.height = ""; list.style.top = ""; }
      list.classList.toggle("is-open", open);
      $$(".pl-item", list).forEach((x) => x.removeAttribute("aria-expanded"));
      const act = $(".pl-item.is-active", list);
      if (act && dropPhone.matches) act.setAttribute("aria-expanded", String(open));
    };
    const closeAll = () => $$(".pl-list.is-open", drop).forEach((l) => setOpen(l, false));
    drop.addEventListener("click", (e) => {
      const item = e.target.closest(".pl-item");
      if (!item || !dropPhone.matches) return;
      const list = item.parentElement;
      setOpen(list, !list.classList.contains("is-open"));
    });
    document.addEventListener("click", (e) => { if (!drop.contains(e.target.closest(".pl-list"))) closeAll(); });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeAll(); });
    dropPhone.addEventListener("change", closeAll);
  });

  /* ---------- Hero: live verification sequence ---------- */
  if ($("[data-verify]")) {
  const vc = $("[data-verify]");
  const v = {
    sub: $("[data-v-sub]", vc), name: $("[data-v-name]", vc), iban: $("[data-v-iban]", vc),
    pill: $("[data-v-pill]", vc), result: $("[data-v-result]", vc),
    foot: $("[data-v-foot]", vc), footSub: $("[data-v-foot-sub]", vc),
  };
  // copy lives in the hidden .vc-src block of the card, so it is edited in the HTML
  const src = $(".vc-src", vc);
  const msg = (k, fb) => { const el = src && $(`[data-msg="${k}"]`, src); return el ? el.textContent.trim() : fb; };
  const checks = src ? $$("li", src).map((li) => {
    const c = (k) => { const el = $(`[data-c="${k}"]`, li); return el ? el.textContent.trim() : ""; };
    return { name: c("name"), iban: c("iban"), state: li.dataset.state || "match", label: c("label"), foot: c("foot"), footSub: c("foot-sub") };
  }) : [];
  const M = {
    subChecking: msg("sub-checking", "Checking payee details"), subDone: msg("sub-done", "Account check completed"),
    footChecking: msg("foot-checking", "Verification in progress"), footSubChecking: msg("foot-sub-checking", ""),
    waiting: msg("waiting", "Waiting"), checking: msg("checking", "Checking"),
  };
  const swapText = async (el, text) => {
    el.classList.add("fade-swap"); await sleep(220); el.textContent = text; el.classList.remove("fade-swap");
  };
  const typeInto = async (el, text, speed, token) => {
    el.classList.add("typing"); el.textContent = "";
    for (const ch of text) { if (token.dead) return; el.textContent += ch; await sleep(speed + Math.random() * 25); }
    el.classList.remove("typing");
  };
  let heroToken = { dead: true };
  const runHero = async () => {
    const token = (heroToken = { dead: false });
    let i = 0;
    await sleep(2600);
    while (!token.dead && checks.length) {
      if (noMotion()) { await sleep(1000); continue; }
      const c = checks[++i % checks.length];
      vc.classList.remove("is-match");
      v.pill.dataset.state = "idle";
      v.result.textContent = M.waiting;
      await Promise.all([swapText(v.sub, M.subChecking), swapText(v.foot, M.footChecking), swapText(v.footSub, M.footSubChecking)]);
      await typeInto(v.name, c.name, 38, token);
      await typeInto(v.iban, c.iban, 22, token);
      if (token.dead) return;
      v.pill.dataset.state = "checking"; v.result.textContent = M.checking;
      vc.classList.add("is-checking");
      await sleep(1300);
      vc.classList.remove("is-checking");
      v.pill.dataset.state = c.state; v.result.textContent = c.label;
      if (c.state === "match") vc.classList.add("is-match");
      await Promise.all([swapText(v.sub, M.subDone), swapText(v.foot, c.foot), swapText(v.footSub, c.footSub)]);
      await sleep(4200);
    }
  };
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting && heroToken.dead) runHero();
    else if (!e.isIntersecting) heroToken.dead = true;
  }), { threshold: 0.3 }).observe(vc);
  }

  /* ---------- How it works: active step cycle ---------- */
  if ($("[data-steps]")) {
  const stepsWrap = $("[data-steps]");
  const steps = $$(".step", stepsWrap);
  const stepsFill = $("[data-steps-fill]");
  let stepIdx = -1, stepTimer = 0, stepHover = false;
  const setStep = (i) => {
    stepIdx = i;
    steps.forEach((s, k) => s.classList.toggle("is-active", k === i));
    stepsFill.parentElement.style.setProperty("--f", 0);
    stepsFill.style.setProperty("--f", ((i + 1) / steps.length).toFixed(3));
  };
  const cycleSteps = () => {
    clearInterval(stepTimer);
    stepTimer = setInterval(() => { if (!stepHover && !noMotion()) setStep((stepIdx + 1) % steps.length); }, 2600);
  };
  steps.forEach((s, i) => {
    s.addEventListener("mouseenter", () => { stepHover = true; setStep(i); });
    s.addEventListener("mouseleave", () => { stepHover = false; });
    s.addEventListener("pointermove", (e) => {
      const r = s.getBoundingClientRect();
      s.style.setProperty("--sx", `${e.clientX - r.left}px`);
      s.style.setProperty("--sy", `${e.clientY - r.top}px`);
    });
  });
  new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { if (stepIdx < 0) setTimeout(() => setStep(0), 500); cycleSteps(); }
    else clearInterval(stepTimer);
  }), { threshold: 0.35 }).observe(stepsWrap);
  }

  let rz = 0;
  addEventListener("resize", () => { clearTimeout(rz); rz = setTimeout(() => tabs.forEach((t) => t.place(true)), 120); });

  /* ---------- Tabs (segmented + underline) ---------- */
  const tabs = [];
  $$("[data-tabs]").forEach((list) => {
    const btns = $$("[role=tab]", list);
    const ind = $(".seg-ind, .ul-ind", list);
    /* instant: jump into place (load, resize, font swap) instead of sliding */
    const place = (instant) => {
      const b = btns.find((x) => x.getAttribute("aria-selected") === "true");
      if (instant) ind.style.transition = "none";
      ind.style.setProperty("--x", b.offsetLeft + "px");
      ind.style.setProperty("--w", b.offsetWidth + "px");
      if (instant) { ind.offsetWidth; ind.style.transition = ""; }
    };
    const select = (b, focus) => {
      if (b.getAttribute("aria-selected") === "true") return;
      btns.forEach((x) => {
        const on = x === b;
        x.setAttribute("aria-selected", String(on));
        x.tabIndex = on ? 0 : -1;
        const panel = document.getElementById(x.getAttribute("aria-controls"));
        if (on) {
          panel.hidden = false;
          panel.classList.add("is-active", "is-entering");
          setTimeout(() => panel.classList.remove("is-entering"), 1200);
          if (panel.hasAttribute("data-demo")) runDemo(document.getElementById(panel.dataset.demo) || panel);
          panel.dispatchEvent(new CustomEvent("tabshow", { bubbles: true }));
        } else { panel.hidden = true; panel.classList.remove("is-active"); }
      });
      if (focus) b.focus();
      place();
    };
    btns.forEach((b, i) => {
      b.addEventListener("click", () => select(b));
      b.addEventListener("keydown", (e) => {
        if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
          e.preventDefault();
          const n = btns[(i + (e.key === "ArrowRight" ? 1 : -1) + btns.length) % btns.length];
          select(n, true);
        }
      });
    });
    tabs.push({ place });
    place(true);
  });
  if (document.fonts) document.fonts.ready.then(() => tabs.forEach((t) => t.place(true)));

  /* ---------- Coverage: payment form demo ---------- */
  let demoToken = { dead: true };
  async function runDemo(panel) {
    demoToken.dead = true;
    const token = (demoToken = { dead: false });
    const form = $(".payform", panel);
    const inputs = $$("[data-type]", form);
    const result = $("[data-result]", form);
    inputs.forEach((i) => { i.value = ""; i.classList.remove("is-typing"); });
    result.classList.remove("show");
    if (noMotion()) { inputs.forEach((i) => (i.value = i.dataset.type)); result.classList.add("show"); return; }
    await sleep(450);
    for (const inp of inputs) {
      if (token.dead) return;
      inp.classList.add("is-typing");
      for (const ch of inp.dataset.type) { if (token.dead) return; inp.value += ch; await sleep(32 + Math.random() * 30); }
      inp.classList.remove("is-typing");
      await sleep(120);
    }
    await sleep(500);
    if (token.dead) return;
    result.classList.add("show");
  }
  const covSection = $("[data-covplat]");
  if (covSection) {
    const stage = $(".pl-stage", covSection), head = $("[data-pl-head]", stage);
    covSection.addEventListener("tabshow", (e) => {
      const l = e.target;
      $$(".pl-bg", stage).forEach((b) => b.classList.toggle("is-on", b.dataset.tone === l.dataset.tone));
      $$(".pl-slide", stage).forEach((s) => s.classList.toggle("is-active", s.id === l.dataset.demo));
      head.classList.add("swap");
      setTimeout(() => {
        $("[data-pl-title]", head).textContent = l.dataset.title;
        head.classList.remove("swap");
      }, 220);
    });
    new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && demoToken.dead) runDemo($(".pl-slide.is-active", covSection));
    }), { threshold: 0.4 }).observe(covSection);
  }

  /* ---------- World map: tooltips + idle highlight ---------- */
  if ($("[data-map]")) {
  const mapWrap = $("[data-map]");
  const tip = $("[data-map-tip]", mapWrap);
  const covered = $$("path.c", mapWrap);
  covered.map((p) => [p, p.getBoundingClientRect().left]).sort((a, b) => a[1] - b[1]).forEach(([p], i) => p.style.setProperty("--i", i));
  let mapHover = false;
  const showTip = (p) => {
    const mr = mapWrap.getBoundingClientRect(), pr = p.getBoundingClientRect();
    tip.innerHTML = `<b>${p.dataset.name}</b><span>${p.dataset.region} · ${p.dataset.cov} coverage</span>`;
    tip.style.left = pr.left - mr.left + pr.width / 2 + "px";
    tip.style.top = pr.top - mr.top + Math.min(pr.height / 2, 30) + "px";
    tip.classList.add("on");
    covered.forEach((c) => c.classList.toggle("is-hot", c === p));
  };
  window.bfMap = { show: (p) => { mapHover = true; showTip(p); }, release: () => { mapHover = false; } };
  const hideTip = () => { tip.classList.remove("on"); covered.forEach((c) => c.classList.remove("is-hot")); };
  covered.forEach((p) => {
    p.addEventListener("mouseenter", () => { mapHover = true; showTip(p); });
    p.addEventListener("mouseleave", () => { mapHover = false; hideTip(); });
    p.addEventListener("click", () => showTip(p));
  });
  const idlePool = ["GBR", "USA", "BRA", "DEU", "IND", "ZAF", "AUS", "KEN", "CAN", "IDN"];
  let idleI = 0, idleTimer = 0;
  new IntersectionObserver((es) => es.forEach((e) => {
    clearInterval(idleTimer);
    if (e.isIntersecting) idleTimer = setInterval(() => {
      if (mapHover || noMotion()) return;
      const p = covered.find((c) => c.dataset.iso === idlePool[idleI++ % idlePool.length]);
      p && showTip(p);
    }, 2200);
    else hideTip();
  }), { threshold: 0.4 }).observe(mapWrap);
  }

  /* ---------- Testimonials slider ---------- */
  if ($("[data-quotes]")) {
  const qs = $("[data-quotes]");
  const qTrack = $("[data-q-track]", qs), qView = $("[data-q-viewport]", qs);
  const qCards = $$(".q-card", qs);
  const qCur = $("[data-q-cur]", qs), qTotal = $("[data-q-total]", qs), qBar = $("[data-q-bar]", qs);
  qTotal.textContent = String(qCards.length).padStart(2, "0");
  if (qCards.length < 2) {
    qs.classList.add("is-single");
    qCards.forEach((c) => { c.classList.add("is-active"); const bq = $("blockquote", c); bq.innerHTML = bq.textContent.split(" ").map((w, i) => `<span class="qw" style="--i:${i}">${w}</span>`).join(" "); });
  } else {
  qCards.forEach((c) => {
    const bq = $("blockquote", c);
    bq.innerHTML = bq.textContent.split(" ").map((w, i) => `<span class="qw" style="--i:${i}">${w}</span>`).join(" ");
  });
  let qIdx = 0, qTimer = 0, qVisible = false;
  const Q_DUR = 7000;
  const qGo = (i) => {
    qIdx = (i + qCards.length) % qCards.length;
    const step = qCards[0].offsetWidth + parseFloat(getComputedStyle(qTrack).gap || 0);
    qTrack.style.transform = `translateX(${-qIdx * step}px)`;
    qCards.forEach((c, k) => c.classList.toggle("is-active", k === qIdx));
    qCur.textContent = String(qIdx + 1).padStart(2, "0");
    qBar.classList.remove("run"); void qBar.offsetWidth;
    if (qVisible && !noMotion()) { qBar.style.setProperty("--qdur", Q_DUR + "ms"); qBar.classList.add("run"); }
    clearTimeout(qTimer);
    if (qVisible && !noMotion()) qTimer = setTimeout(() => qGo(qIdx + 1), Q_DUR);
  };
  $("[data-q-prev]", qs).addEventListener("click", () => qGo(qIdx - 1));
  $("[data-q-next]", qs).addEventListener("click", () => qGo(qIdx + 1));
  new IntersectionObserver((es) => es.forEach((e) => {
    qVisible = e.isIntersecting;
    if (qVisible) qGo(qIdx); else { clearTimeout(qTimer); qBar.classList.remove("run"); }
  }), { threshold: 0.4 }).observe(qs);
  addEventListener("resize", () => qGo(qIdx));
  // drag / swipe
  let dragX = null, dragDX = 0, baseX = 0;
  qView.addEventListener("pointerdown", (e) => {
    dragX = e.clientX; dragDX = 0;
    const m = /translateX\((-?[\d.]+)px\)/.exec(qTrack.style.transform); baseX = m ? +m[1] : 0;
    qView.classList.add("dragging"); qView.setPointerCapture(e.pointerId);
  });
  qView.addEventListener("pointermove", (e) => {
    if (dragX === null) return;
    dragDX = e.clientX - dragX;
    qTrack.style.transform = `translateX(${baseX + dragDX * 0.9}px)`;
  });
  const endDrag = () => {
    if (dragX === null) return;
    qView.classList.remove("dragging");
    if (Math.abs(dragDX) > 60) qGo(qIdx + (dragDX < 0 ? 1 : -1)); else qGo(qIdx);
    dragX = null;
  };
  qView.addEventListener("pointerup", endDrag);
  qView.addEventListener("pointercancel", endDrag);
  qGo(0);
  }
  }

  /* ---------- Contact form ---------- */
  const wireForm = (form) => {
    const note = $("[data-form-note]", form);
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      let ok = true;
      $$(".field, .cf-check", form).forEach((f) => {
        const inp = $("input, textarea, select", f);
        if (!inp || !inp.required) return;
        const v = inp.type === "checkbox" ? inp.checked : inp.value.trim();
        const valid = v && (inp.type !== "email" || /\S+@\S+\.\S+/.test(inp.value));
        f.classList.remove("err"); void f.offsetWidth;
        if (!valid) { f.classList.add("err"); ok = false; }
      });
      if (ok) {
        note.textContent = note.dataset.ok || "";
        note.classList.add("ok");
        form.reset();
      } else {
        note.textContent = note.dataset.error || "";
        note.classList.remove("ok");
      }
    });
  };
  /* ---------- Multi-select dropdown with tags (page form and its modal copy) ---------- */
  const msSync = (ms) => {
    const val = $(".cf-ms-val", ms);
    const picked = $$(".cf-ms-pop input:checked", ms).map((i) => i.value);
    val.textContent = picked.length ? picked.length + (picked.length === 1 ? " area selected" : " areas selected") : val.dataset.ph;
    val.classList.toggle("is-ph", !picked.length);
    const tags = $(".cf-ms-tags", ms);
    tags.textContent = "";
    picked.forEach((v) => {
      const li = document.createElement("li");
      li.className = "cf-ms-tag";
      const t = document.createElement("span");
      t.textContent = v;
      const x = document.createElement("button");
      x.type = "button";
      x.dataset.value = v;
      x.setAttribute("aria-label", "Remove " + v);
      x.innerHTML = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3 3l6 6M9 3 3 9"/></svg>';
      li.append(t, x);
      tags.appendChild(li);
    });
  };
  const msOpen = (ms, on) => {
    $(".cf-ms-pop", ms).hidden = !on;
    $(".cf-ms-btn", ms).setAttribute("aria-expanded", String(on));
  };
  $$("[data-multi]").forEach(msSync);
  document.addEventListener("click", (e) => {
    const rm = e.target.closest(".cf-ms-tag button");
    if (rm) {
      const ms = rm.closest("[data-multi]");
      const inp = $$(".cf-ms-pop input", ms).find((i) => i.value === rm.dataset.value);
      if (inp) inp.checked = false;
      msSync(ms);
      ($(".cf-ms-tag button", ms) || $(".cf-ms-btn", ms)).focus();
      return;
    }
    const btn = e.target.closest(".cf-ms-btn");
    $$("[data-multi]").forEach((ms) => {
      if (btn && ms.contains(btn)) msOpen(ms, $(".cf-ms-pop", ms).hidden);
      else if (!ms.contains(e.target)) msOpen(ms, false);
    });
  });
  document.addEventListener("change", (e) => { const ms = e.target.closest("[data-multi]"); if (ms) msSync(ms); });
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || !e.target.closest) return;
    const ms = e.target.closest("[data-multi]");
    if (ms && !$(".cf-ms-pop", ms).hidden) { e.preventDefault(); e.stopPropagation(); msOpen(ms, false); $(".cf-ms-btn", ms).focus(); }
  }, true);
  document.addEventListener("reset", (e) => setTimeout(() => $$("[data-multi]", e.target).forEach(msSync)), true);

  $$("[data-form]").forEach(wireForm);
  /* The dialog uses the contact form: the page's own, or a <template> on pages whose form is something else */
  const tpl = $("template[data-contact-form]");
  const pageForm = tpl ? $("form", tpl.content) : $("[data-form]:not([data-newsletter])");

  /* ---------- Copy buttons: data-copy holds the text, the next element announces the result ---------- */
  $$("[data-copy]").forEach((btn) => {
    const note = btn.nextElementSibling;
    let timer;
    btn.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(btn.dataset.copy); } catch (e) {
        // clipboard access refused: select the visible text and copy the selection
        const sel = getSelection();
        sel.selectAllChildren(btn.previousElementSibling);
        if (!document.execCommand("copy")) return; // the text stays selected, ready for Ctrl/Cmd+C
        sel.removeAllRanges();
      }
      btn.classList.add("is-done");
      note.textContent = "Copied";
      clearTimeout(timer);
      timer = setTimeout(() => { btn.classList.remove("is-done"); note.textContent = ""; }, 2000);
    });
  });

  /* ---------- Contact modal: every CTA opens the form in a dialog ---------- */
  if (pageForm && window.HTMLDialogElement) {
    const dlg = document.createElement("dialog");
    dlg.className = "cmodal";
    dlg.setAttribute("aria-labelledby", "m-title");
    const form = pageForm.cloneNode(true);
    $$("[id]", form).forEach((el) => { el.id = "m-" + el.id; });
    $$("label[for]", form).forEach((el) => { el.htmlFor = "m-" + el.htmlFor; });
    $$("[aria-controls], [aria-labelledby]", form).forEach((el) => ["aria-controls", "aria-labelledby"].forEach((k) => { if (el.hasAttribute(k)) el.setAttribute(k, "m-" + el.getAttribute(k)); }));
    $(".cform-title", form).id = "m-title";
    dlg.innerHTML = '<button class="cmodal-x" type="button" aria-label="Close"><svg viewBox="0 0 20 20" aria-hidden="true"><path d="M5 5l10 10M15 5 5 15"/></svg></button>';
    dlg.appendChild(form);
    document.body.appendChild(dlg);
    wireForm(form);
    const btnLabel = $("button[type=submit] span", form);
    const defLabel = btnLabel.textContent;
    const note = $("[data-form-note]", form);

    const open = (cta) => {
      const span = cta.matches(".btn") && $("span", cta);
      btnLabel.textContent = (span && span.textContent.trim()) || defLabel;
      note.textContent = ""; note.classList.remove("ok");
      $$(".err", form).forEach((f) => f.classList.remove("err"));
      dlg.classList.remove("is-closing");
      html.classList.add("modal-open");
      dlg.showModal();
    };
    const close = () => {
      if (!dlg.open || dlg.classList.contains("is-closing")) return;
      if (noMotion()) { dlg.close(); return; }
      dlg.classList.add("is-closing");
      setTimeout(() => dlg.close(), 220);
    };
    dlg.addEventListener("close", () => { dlg.classList.remove("is-closing"); html.classList.remove("modal-open"); });
    dlg.addEventListener("cancel", (e) => { e.preventDefault(); close(); });
    $(".cmodal-x", dlg).addEventListener("click", close);
    dlg.addEventListener("click", (e) => { if (e.target === dlg) close(); });
    document.addEventListener("click", (e) => {
      const a = e.target.closest('a[href="#contact"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      e.preventDefault();
      open(a);
    });
  }

  /* ---------- FAQ: smooth accordion, one answer open, fixed height ---------- */
  const faq = $("[data-faq]");
  if (faq) {
    const items = $$(".fa-item", faq);
    const setOpen = (it, on) => { it.classList.toggle("is-open", on); $(".fa-q", it).setAttribute("aria-expanded", String(on)); };
    items.forEach((it) => $(".fa-q", it).addEventListener("click", () => {
      const on = !it.classList.contains("is-open");
      items.forEach((o) => setOpen(o, o === it && on));
    }));
    // reserve the height of the longest answer so the card never jumps (not on phones: it leaves a blank area there)
    const fit = () => {
      if (phone.matches) { faq.style.minHeight = ""; return; }
      const was = items.map((it) => it.classList.contains("is-open"));
      faq.classList.add("measuring");
      faq.style.minHeight = "";
      let max = 0;
      items.forEach((it) => { items.forEach((o) => o.classList.toggle("is-open", o === it)); max = Math.max(max, faq.offsetHeight); });
      items.forEach((it, i) => it.classList.toggle("is-open", was[i]));
      void faq.offsetHeight;
      faq.classList.remove("measuring");
      faq.style.minHeight = max + "px";
    };
    fit();
    let rt = 0;
    addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(fit, 150); });
    if (document.fonts) document.fonts.ready.then(fit);
  }

  /* ---------- Leaving the page: drop open menus and their dark scrim at once,
     so the snapshot the next page crossfades from has no dimming in it ---------- */
  const leave = () => {
    html.classList.add("leaving");
    closeMenu(true);
    if (burger.getAttribute("aria-expanded") === "true") setMobile(false);
  };
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[href]");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank") return;
    if (a.origin === location.origin && a.pathname !== location.pathname) leave();
  });
  addEventListener("pageswap", leave);
  addEventListener("pageshow", (e) => { if (e.persisted) html.classList.remove("leaving"); });

  /* ---------- Boot done: let transitions run from here on ---------- */
  const unboot = () => document.documentElement.classList.remove("boot");
  requestAnimationFrame(() => requestAnimationFrame(unboot));
  setTimeout(unboot, 400); /* rAF is paused in background tabs */
})();

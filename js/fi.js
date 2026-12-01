/* Banfico / Fraud Intelligence page */
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const noMotion = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* Step through a list on an interval, only while it is on screen */
  const cycle = (wrap, items, ms, onStep) => {
    let i = -1, t = 0;
    const step = () => {
      i = (i + 1) % items.length;
      items.forEach((el, k) => el.classList.toggle("is-on", k === i));
      if (onStep) onStep(i);
    };
    new IntersectionObserver((es) => es.forEach((e) => {
      clearInterval(t);
      if (!e.isIntersecting) return;
      if (noMotion()) { items.forEach((el) => el.classList.add("is-on")); return; }
      step(); t = setInterval(step, ms);
    }), { threshold: 0.3 }).observe(wrap);
  };

  /* ---------- Hero: a report travels through the network ---------- */
  const rep = $("[data-fi-report]");
  if (rep) {
    const foot = $("[data-fi-foot]", rep);
    const lines = [
      "Participant reports confirmed fraud",
      "The hub shares it with every participant",
      "Account-holding institution sets the outcome",
      "Others add sightings and stay alerted"
    ];
    cycle(rep, $$("[data-fi-step]", rep), 2200, (i) => { foot.textContent = lines[i]; });
  }
})();

/* ---------- FRIDA network: elbow wires from each platform to the hub ---------- */
(() => {
  const net = document.querySelector(".fi-net");
  if (!net) return;
  const NS = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(NS, "svg");
  svg.classList.add("fi-net-wires");
  svg.setAttribute("aria-hidden", "true");
  svg.innerHTML = '<defs><linearGradient id="fiw-l" x1="0" x2="1"><stop offset="0" stop-color="#044D72"/><stop offset="1" stop-color="#2EB895"/></linearGradient><linearGradient id="fiw-r" x1="1" x2="0"><stop offset="0" stop-color="#044D72"/><stop offset="1" stop-color="#2EB895"/></linearGradient></defs>'
    + '<path data-w="l" stroke="url(#fiw-l)"/><path data-w="r" stroke="url(#fiw-r)"/>'
    + '<circle data-d="l" r="4" fill="#044D72"/><circle data-d="r" r="4" fill="#044D72"/>';
  net.appendChild(svg);
  net.classList.add("has-wires");
  const [p1, p2] = net.querySelectorAll(".fi-net-plat");
  const hub = net.querySelector(".fi-net-hub");
  /* x0,y0 = start at the card, x1,y1 = end at the hub; vertical step halfway */
  const elbow = (x0, y0, x1, y1) => {
    const mx = (x0 + x1) / 2, dy = y1 - y0, sx = Math.sign(x1 - x0), sy = Math.sign(dy) || 1;
    const r = Math.min(14, Math.abs(dy) / 2, Math.abs(x1 - x0) / 4);
    if (Math.abs(dy) < 1) return `M${x0} ${y0}H${x1}`;
    return `M${x0} ${y0}H${mx - sx * r}Q${mx} ${y0} ${mx} ${y0 + sy * r}V${y1 - sy * r}Q${mx} ${y1} ${mx + sx * r} ${y1}H${x1}`;
  };
  const draw = () => {
    const n = net.getBoundingClientRect();
    const a = p1.getBoundingClientRect(), b = p2.getBoundingClientRect(), h = hub.getBoundingClientRect();
    if (!(a.right < h.left && h.right < b.left)) return;
    const mid = (r) => r.top + r.height / 2 - n.top, hy = mid(h);
    svg.setAttribute("viewBox", `0 0 ${n.width} ${n.height}`);
    svg.querySelector('[data-w="l"]').setAttribute("d", elbow(a.right - n.left, mid(a), h.left - n.left, hy));
    svg.querySelector('[data-w="r"]').setAttribute("d", elbow(b.left - n.left, mid(b), h.right - n.left, hy));
    const dl = svg.querySelector('[data-d="l"]'), dr = svg.querySelector('[data-d="r"]');
    dl.setAttribute("cx", a.right - n.left); dl.setAttribute("cy", mid(a));
    dr.setAttribute("cx", b.left - n.left); dr.setAttribute("cy", mid(b));
  };
  draw();
  new ResizeObserver(draw).observe(net);
  if (document.fonts) document.fonts.ready.then(draw);
})();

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

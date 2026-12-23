/* Legal pages: mark the section being read in the side list */
(() => {
  const toc = document.querySelector("[data-lg-toc]");
  if (!toc) return;
  const links = [...toc.querySelectorAll("a")];
  const heads = links.map((a) => document.getElementById(a.getAttribute("href").slice(1)));
  let cur = -1;
  const sync = () => {
    let i = 0;
    heads.forEach((h, n) => { if (h.getBoundingClientRect().top <= 140) i = n; });
    if (innerHeight + scrollY >= document.documentElement.scrollHeight - 2) i = heads.length - 1;
    if (i === cur) return;
    cur = i;
    links.forEach((a, n) => { if (n === i) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
    const a = links[i];
    if (a.offsetTop < toc.scrollTop || a.offsetTop + a.offsetHeight > toc.scrollTop + toc.clientHeight) toc.scrollTop = a.offsetTop - toc.clientHeight / 2;
  };
  addEventListener("scroll", sync, { passive: true });
  addEventListener("resize", sync);
  sync();
})();

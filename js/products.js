/* Products overview: "Start with the problem" picker */
(() => {
  const pick = document.querySelector("[data-pick]");
  if (!pick) return;
  const items = [...pick.querySelectorAll(".pr-pick-q")];
  const body = pick.querySelector("[data-pick-body]");
  const ic = pick.querySelector("[data-pick-ic]");
  const name = pick.querySelector("[data-pick-name]");
  const name2 = pick.querySelector("[data-pick-name2]");
  const text = pick.querySelector("[data-pick-text]");
  const link = pick.querySelector("[data-pick-link]");
  let current = items[0], timer;

  const show = (el) => {
    if (el === current) return;
    current = el;
    items.forEach((i) => i.classList.toggle("is-active", i === el));
    clearTimeout(timer);
    body.classList.add("is-swap");
    timer = setTimeout(() => {
      ic.setAttribute("href", "#" + el.dataset.ic);
      name.textContent = name2.textContent = el.dataset.name;
      text.textContent = el.dataset.text;
      link.href = el.getAttribute("href");
      body.classList.remove("is-swap");
    }, 180);
  };

  items.forEach((el) => {
    el.addEventListener("pointerenter", () => show(el));
    el.addEventListener("focus", () => show(el));
  });
})();

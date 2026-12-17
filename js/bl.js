/* Blog: pagination */
(() => {
  const grid = document.querySelector("[data-bl-grid]");
  if (grid) {
    const PER = 9;
    const cards = [...grid.children];
    const pager = document.querySelector("[data-bl-pager]");
    const arrow = '<svg class="i-arrow" aria-hidden="true"><use href="#ic-arrow"/></svg>';
    let page = 1;
    const render = (scroll) => {
      const list = cards;
      const pages = Math.max(1, Math.ceil(list.length / PER));
      page = Math.min(page, pages);
      cards.forEach((c) => { c.hidden = true; });
      list.slice((page - 1) * PER, page * PER).forEach((c) => { c.hidden = false; });
      let h = "";
      if (pages > 1) {
        h += `<button class="bl-pg prev" type="button" data-pg="${page - 1}" aria-label="Previous page"${page === 1 ? " disabled" : ""}>${arrow}</button>`;
        for (let i = 1; i <= pages; i++) h += `<button class="bl-pg" type="button" data-pg="${i}"${i === page ? ' aria-current="page"' : ""}>${i}</button>`;
        h += `<button class="bl-pg next" type="button" data-pg="${page + 1}" aria-label="Next page"${page === pages ? " disabled" : ""}>${arrow}</button>`;
      }
      pager.innerHTML = h;
      if (scroll) document.getElementById("articles").scrollIntoView({ block: "start" });
    };
    pager.addEventListener("click", (e) => {
      const b = e.target.closest("[data-pg]");
      if (!b || b.disabled) return;
      page = +b.dataset.pg;
      render(true);
    });
    render(false);
  }

})();

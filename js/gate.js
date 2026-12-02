/* Password screen for the published site (GitHub Pages only). */
(() => {
  const html = document.documentElement;
  if (!html.classList.contains("locked")) return;
  const HASH = "9f93aeaadf8e4cb1a8ce1f5c8597149bf6e540f153d21cddf60cbdb553b863b2";
  const sha = async (s) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

  const build = () => {
    const g = document.createElement("div");
    g.className = "gate";
    g.innerHTML = `
      <form class="gate-card" novalidate>
        <img src="assets/logos/logo.svg" alt="Banfico" width="118" height="48">
        <h1>Enter password</h1>
        <p>This site is private. Enter the password you were given to continue.</p>
        <label class="gate-field"><span>Password</span><input type="password" name="pw" autocomplete="current-password" required autofocus></label>
        <p class="gate-err" aria-live="polite"></p>
        <button class="btn btn-primary" type="submit"><span>Continue</span><svg class="i-arrow" viewBox="0 0 20 20" aria-hidden="true"><path d="M4 10h12m-4-4 4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button>
      </form>`;
    document.body.appendChild(g);
    const form = g.querySelector("form"), input = form.pw, err = g.querySelector(".gate-err");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if ((await sha("banfico:" + input.value)) === HASH) {
        try { localStorage.setItem("bf-gate", HASH); } catch (x) {}
        html.classList.remove("locked");
        g.remove();
      } else {
        err.textContent = "Wrong password. Try again.";
        input.select();
      }
    });
  };
  if (document.body) build(); else document.addEventListener("DOMContentLoaded", build);
})();

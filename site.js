// Shared behaviour for every page: theme switch, text size, footer year, Substack.

// Paste your Substack address here once it exists, for example "https://karimzaky.substack.com".
// Leave it empty and the Writing page shows a "coming soon" note in place of the subscribe box.
const SUBSTACK_URL = "";

(function () {
  const root = document.documentElement;
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };

  // Theme: dark by default, remembers the visitor's choice.
  const themeBtn = document.getElementById("theme-toggle");
  function paintTheme() {
    const light = root.dataset.theme === "light";
    themeBtn.setAttribute("aria-label", light ? "Switch to dark mode" : "Switch to light mode");
    themeBtn.setAttribute("title", light ? "Dark mode" : "Light mode");
  }
  if (themeBtn) {
    paintTheme();
    themeBtn.addEventListener("click", function () {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      root.dataset.theme = next;
      store.set("theme", next);
      paintTheme();
    });
  }

  // Text size: steps of the root font size, remembered between visits.
  const steps = [87.5, 100, 112.5, 125, 137.5, 150];
  let idx = steps.indexOf(parseFloat(store.get("fontScale")));
  if (idx < 0) idx = 1;
  const down = document.getElementById("text-down");
  const up = document.getElementById("text-up");
  function applySize() {
    root.style.fontSize = steps[idx] + "%";
    store.set("fontScale", String(steps[idx]));
    if (down) down.disabled = idx === 0;
    if (up) up.disabled = idx === steps.length - 1;
  }
  if (down && up) {
    down.addEventListener("click", function () { if (idx > 0) { idx--; applySize(); } });
    up.addEventListener("click", function () { if (idx < steps.length - 1) { idx++; applySize(); } });
    applySize();
  }

  // Footer year.
  const y = document.getElementById("y");
  if (y) y.textContent = new Date().getFullYear();

  // Substack subscribe box on the Writing page.
  const box = document.getElementById("substack");
  if (box) {
    if (SUBSTACK_URL) {
      const url = SUBSTACK_URL.replace(/\/$/, "");
      box.innerHTML =
        '<h2>Get new posts by email</h2>' +
        '<p>I publish on Substack. Subscribe and new posts land in your inbox.</p>' +
        '<iframe src="' + url + '/embed" title="Subscribe on Substack" loading="lazy"></iframe>' +
        '<p><a href="' + url + '" target="_blank" rel="noopener">Read everything on Substack</a></p>';
    }
    document.querySelectorAll("[data-substack-link]").forEach(function (a) {
      if (SUBSTACK_URL) a.href = SUBSTACK_URL; else a.closest("[data-substack-wrap]")?.remove();
    });
  }
})();

// Resume: print or save as PDF
document.querySelectorAll("[data-print]").forEach(function (b) {
  b.addEventListener("click", function () { window.print(); });
});

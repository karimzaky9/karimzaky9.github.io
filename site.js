// Shared behaviour for every page: theme switch, text size, footer year, Substack.

// Paste your Substack address here once it exists, for example "https://karimzaky.substack.com".
// Leave it empty and the Writing page shows a "coming soon" note in place of the subscribe box.
const SUBSTACK_URL = "";

// Where the site lives, so search can read every page from any page (the 404 page included).
const SITE_BASE = (function () {
  try { return new URL(".", document.currentScript.src).href; } catch (e) { return new URL(".", location.href).href; }
})();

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
    const tc = document.querySelector('meta[name="theme-color"]');
    if (tc) tc.content = light ? "#ffffff" : "#0e1116";
  }
  if (themeBtn) {
    paintTheme();
    themeBtn.addEventListener("click", function () {
      const next = root.dataset.theme === "light" ? "dark" : "light";
      const apply = function () { root.dataset.theme = next; store.set("theme", next); paintTheme(); };
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || calm) { apply(); return; }
      // Grow the new theme out of the button as a circle.
      const r = themeBtn.getBoundingClientRect();
      const x = r.left + r.width / 2, y = r.top + r.height / 2;
      const end = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.classList.add("theme-switching");
      const t = document.startViewTransition(apply);
      t.ready.then(function () {
        root.animate({ clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + end + "px at " + x + "px " + y + "px)"] },
          { duration: 550, easing: "cubic-bezier(.4,0,.2,1)", pseudoElement: "::view-transition-new(root)" });
      }).catch(function () {});
      t.finished.finally(function () { root.classList.remove("theme-switching"); });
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
      const wrap = a.closest("[data-substack-wrap]");
      if (SUBSTACK_URL) { a.href = SUBSTACK_URL; if (wrap) wrap.hidden = false; } else if (wrap) wrap.remove();
    });
  }
})();


// Homepage stats: count up from zero the first time they scroll into view.
// Screen readers get the final number from a hidden copy; the animated number is hidden from them.
(function () {
  const nums = document.querySelectorAll(".stats b");
  if (!nums.length || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) return;
  const items = [];
  nums.forEach(function (b) {
    const m = b.textContent.trim().match(/^(\d+)(.*)$/);
    if (!m) return;
    const sr = document.createElement("span");
    sr.className = "sr-only";
    sr.textContent = b.textContent.trim();
    b.parentNode.insertBefore(sr, b);
    b.setAttribute("aria-hidden", "true");
    b.textContent = "0" + m[2];
    items.push({ el: b, target: parseInt(m[1], 10), suffix: m[2] });
  });
  const run = function () {
    const start = performance.now(), dur = 2600;
    const tick = function (now) {
      const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3);
      items.forEach(function (it) { it.el.textContent = Math.round(it.target * e) + it.suffix; });
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver(function (entries) {
    if (entries.some(function (en) { return en.isIntersecting; })) { io.disconnect(); run(); }
  }, { threshold: 0.5 });
  io.observe(document.querySelector(".stats"));
})();

// ---------- Interactions: progress bar, reveal on scroll, nav highlight, card glow, quick menu ----------
(function () {
  const root = document.documentElement;
  const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Reading progress bar along the top edge.
  const bar = document.createElement("div");
  bar.className = "progress";
  bar.setAttribute("aria-hidden", "true");
  document.body.appendChild(bar);
  let ticking = false;
  function paintProgress() {
    const max = document.documentElement.scrollHeight - innerHeight;
    bar.style.transform = "scaleX(" + (max > 0 ? Math.min(1, scrollY / max) : 0) + ")";
    ticking = false;
  }
  addEventListener("scroll", function () { if (!ticking) { ticking = true; requestAnimationFrame(paintProgress); } }, { passive: true });
  addEventListener("resize", paintProgress);
  paintProgress();

  // Fade sections in as they scroll into view.
  const targets = document.querySelectorAll("main section > h2, .card, .signpost, .timeline > li, .tool, .chips, .degree, .focus > div, .principles li, .posts .post, .subscribe");
  if (!calm && "IntersectionObserver" in window) {
    const seen = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("in"); seen.unobserve(en.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
    targets.forEach(function (el) {
      const sibs = Array.prototype.filter.call(el.parentNode.children, function (c) { return c.tagName === el.tagName; });
      el.style.setProperty("--d", Math.min(sibs.indexOf(el), 5) * 60 + "ms");
      el.classList.add("reveal");
      seen.observe(el);
    });
  }

  // Highlight the nav link for the section on screen (homepage).
  const navLinks = Array.prototype.slice.call(document.querySelectorAll('nav ul a[href*="#"]'));
  const watched = navLinks.map(function (a) { return document.getElementById(a.getAttribute("href").split("#")[1]); });
  if (watched.every(Boolean) && "IntersectionObserver" in window) {
    const inZone = new Set();
    function paintNav() {
      let pick = -1;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) pick = watched.length - 1;
      else watched.forEach(function (el, i) { if (inZone.has(el)) pick = i; });
      navLinks.forEach(function (a, i) {
        a.classList.toggle("here", i === pick);
        if (i === pick) a.setAttribute("aria-current", "location"); else a.removeAttribute("aria-current");
      });
    }
    const spy = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) inZone.add(en.target); else inZone.delete(en.target); });
      paintNav();
    }, { rootMargin: "-45% 0px -50% 0px" });
    watched.forEach(function (el) { spy.observe(el); });
    addEventListener("scroll", paintNav, { passive: true });
  }

  // Soft glow that follows the cursor across cards.
  if (window.matchMedia("(hover: hover)").matches) {
    document.querySelectorAll(".card, .signpost, .tool, .stats > div, .focus > div").forEach(function (el) {
      el.classList.add("spot");
      el.addEventListener("pointermove", function (e) {
        const r = el.getBoundingClientRect();
        el.style.setProperty("--mx", e.clientX - r.left + "px");
        el.style.setProperty("--my", e.clientY - r.top + "px");
      });
      el.addEventListener("pointerleave", function () { el.style.removeProperty("--mx"); el.style.removeProperty("--my"); });
    });
  }

  // Quick menu: Ctrl+K or Cmd+K, or the search button, to jump anywhere or search every page by keyword.
  const isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
  const keyHint = isMac ? "⌘K" : "Ctrl+K";
  const home = document.getElementById("about") ? "" : "index.html";
  const items = [
    { label: "Home", hint: "Page", href: "index.html" },
    { label: "About me", hint: "Section", href: home + "#about" },
    { label: "Work I'm proud of", hint: "Section", href: home + "#work" },
    { label: "Experience", hint: "Section", href: home + "#experience" },
    { label: "Career", hint: "Page", href: "career.html" },
    { label: "Writing", hint: "Page", href: "writing.html" },
    { label: "Contact", hint: "Section", href: home + "#contact" },
    { label: "Switch light or dark mode", hint: "Action", run: function () { const b = document.getElementById("theme-toggle"); if (b) b.click(); } },
    { label: "Make text larger", hint: "Action", run: function () { const b = document.getElementById("text-up"); if (b && !b.disabled) b.click(); } },
    { label: "Make text smaller", hint: "Action", run: function () { const b = document.getElementById("text-down"); if (b && !b.disabled) b.click(); } },
    { label: "LinkedIn", hint: "Link", href: "https://www.linkedin.com/in/karimzaky", ext: true },
    { label: "GitHub", hint: "Link", href: "https://github.com/karimzaky9", ext: true },
    { label: "Instagram", hint: "Link", href: "https://www.instagram.com/kayzaky/", ext: true }
  ];
  const dlg = document.createElement("dialog");
  dlg.className = "palette";
  dlg.setAttribute("aria-label", "Quick menu");
  dlg.innerHTML =
    '<div class="palette-box">' +
      '<input type="text" class="palette-input" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" aria-label="Search the site, or jump to a page, section or action" placeholder="Search the site or jump to a page" autocomplete="off" spellcheck="false">' +
      '<ul class="palette-list" id="palette-list" role="listbox" aria-label="Results"></ul>' +
      '<p class="palette-foot"><span>↑ ↓ to move</span><span>Enter to open</span><span>Esc to close</span></p>' +
    '</div>';
  document.body.appendChild(dlg);
  const input = dlg.querySelector(".palette-input");
  const list = dlg.querySelector(".palette-list");
  let shown = [], active = 0;

  // ---- Keyword search across every page ----
  // Reads Home, Career and Writing (once per visit), splits them into text blocks
  // and finds the blocks that contain every word typed.
  const PAGES = [
    { file: "index.html", name: "Home" },
    { file: "career.html", name: "Career" },
    { file: "writing.html", name: "Writing" }
  ];
  const BLOCKS = "h1, h2, h3, h4, p, li, dt, dd, blockquote, .stats > div, .focus > div, .meta > div, .timeline li > div, .tag, .role-chip";
  const GROUPS = ".card, .tool, .post, .timeline > li, .signpost, section, .page-head, .subscribe, .hero";
  const CACHE_KEY = "siteIndex:v1";
  const fold = function (t) { return t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, ""); };
  const clean = function (t) { return t.replace(/\s+/g, " ").trim(); };
  let index = null, loading = null;
  function pageOf(url) { const f = url.split("#")[0].split("?")[0].split("/").pop(); return f || "index.html"; }
  const here = pageOf(location.pathname);
  function blocksIn(main) {
    if (!main) return [];
    return Array.prototype.filter.call(main.querySelectorAll(BLOCKS), function (el) {
      if (el.closest("[hidden], [aria-hidden='true'], .sr-only, script, style, svg")) return false;
      if (el.querySelector(BLOCKS)) return false; // keep the innermost block only
      return clean(el.textContent).length > 1;
    });
  }
  function titleOf(el) {
    const g = el.parentElement && el.parentElement.closest(GROUPS);
    if (!g) return "";
    const h = g.querySelector(".role, h2, h3, h1");
    return h ? clean(h.textContent) : "";
  }
  function extract(doc, page) {
    return blocksIn(doc.querySelector("main")).map(function (el) {
      const text = clean(el.textContent);
      const heading = /^H[1-4]$/.test(el.tagName) || el.classList.contains("role");
      let where = heading ? "" : titleOf(el);
      if (where === text) where = "";
      return { page: page.file, pageName: page.name, text: text, f: fold(text), where: where, heading: heading };
    });
  }
  function loadIndex() {
    if (index) return Promise.resolve(index);
    if (loading) return loading;
    try { const c = sessionStorage.getItem(CACHE_KEY); if (c) { index = JSON.parse(c); return Promise.resolve(index); } } catch (e) {}
    loading = Promise.all(PAGES.map(function (pg) {
      return fetch(SITE_BASE + pg.file).then(function (r) { if (!r.ok) throw 0; return r.text(); })
        .then(function (html) { return extract(new DOMParser().parseFromString(html, "text/html"), pg); })
        .catch(function () { return pg.file === here ? extract(document, pg) : []; });
    })).then(function (parts) {
      index = [].concat.apply([], parts);
      try { sessionStorage.setItem(CACHE_KEY, JSON.stringify(index)); } catch (e) {}
      return index;
    });
    return loading;
  }
  function searchSite(q) {
    if (!index) return [];
    const fq = fold(q), words = fq.split(" ").filter(Boolean);
    if (!words.length || fq.length < 2) return [];
    const hits = [];
    index.forEach(function (b, i) {
      if (!words.every(function (w) { return b.f.indexOf(w) > -1; })) return;
      let score = 0;
      const at = b.f.indexOf(fq);
      if (at > -1) score += 20 + (at === 0 || /\W/.test(b.f[at - 1]) ? 10 : 0);
      if (b.heading) score += 15;
      if (b.page === here) score += 2;
      score -= Math.min(b.text.length / 60, 8);
      hits.push({ b: b, i: i, score: score });
    });
    hits.sort(function (a, z) { return z.score - a.score || a.i - z.i; });
    // One result per block, at most 8, skipping exact repeats (the same line on two pages).
    const seen = new Set(), out = [];
    hits.forEach(function (h) { const k = h.b.f; if (out.length < 8 && !seen.has(k)) { seen.add(k); out.push(h.b); } });
    return out;
  }
  function esc(t) { return t.replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  // A short window of the block around the first match, with every typed word marked.
  function snippet(text, q) {
    const words = fold(q).split(" ").filter(Boolean).sort(function (a, b) { return b.length - a.length; });
    const f = fold(text);
    let first = f.length;
    words.forEach(function (w) { const at = f.indexOf(w); if (at > -1 && at < first) first = at; });
    const max = 110;
    let start = 0, end = text.length;
    if (text.length > max) {
      start = Math.max(0, first - 35);
      if (start > 0) { const sp = text.indexOf(" ", start); if (sp > -1 && sp < first) start = sp + 1; }
      end = Math.min(text.length, start + max);
      if (end < text.length) { const sp = text.lastIndexOf(" ", end); if (sp > start + 40) end = sp; }
    }
    const part = text.slice(start, end), fp = fold(part);
    const marks = [];
    words.forEach(function (w) {
      let at = fp.indexOf(w);
      while (at > -1) { marks.push([at, at + w.length]); at = fp.indexOf(w, at + w.length); }
    });
    marks.sort(function (a, b) { return a[0] - b[0]; });
    let html = "", pos = 0;
    marks.forEach(function (m) {
      if (m[0] < pos) return;
      html += esc(part.slice(pos, m[0])) + "<mark>" + esc(part.slice(m[0], m[1])) + "</mark>";
      pos = m[1];
    });
    html += esc(part.slice(pos));
    return (start > 0 ? "… " : "") + html + (end < text.length ? " …" : "");
  }

  function render() {
    const raw = input.value.trim();
    const q = raw.toLowerCase();
    const nav = items.filter(function (it) { return !q || it.label.toLowerCase().indexOf(q) > -1 || it.hint.toLowerCase().indexOf(q) > -1; });
    const found = q ? searchSite(raw).map(function (b) { return { block: b, q: raw }; }) : [];
    shown = nav.concat(found);
    active = Math.min(active, Math.max(shown.length - 1, 0));
    list.innerHTML = "";
    if (!shown.length) {
      list.innerHTML = '<li class="palette-empty" role="presentation"></li>';
      list.firstChild.textContent = q && !index ? "Searching…" : "No matches";
    }
    shown.forEach(function (it, i) {
      if (it.block && (i === 0 || !shown[i - 1].block)) {
        const head = document.createElement("li");
        head.className = "palette-group";
        head.setAttribute("role", "presentation");
        head.textContent = "On the site";
        list.appendChild(head);
      }
      const li = document.createElement("li");
      li.id = "pal-" + i;
      li.setAttribute("role", "option");
      li.setAttribute("aria-selected", i === active ? "true" : "false");
      if (it.block) {
        const b = it.block;
        li.className = "palette-hit";
        li.innerHTML = '<small class="palette-where"></small><span class="palette-snip"></span>';
        li.firstChild.textContent = b.pageName + (b.where ? " · " + b.where : "");
        li.lastChild.innerHTML = snippet(b.text, it.q);
      } else {
        li.innerHTML = "<span></span><small></small>";
        li.firstChild.textContent = it.label;
        li.lastChild.textContent = it.hint;
      }
      li.addEventListener("mousemove", function () { if (active !== i) { active = i; mark(); } });
      li.addEventListener("click", function () { go(it); });
      list.appendChild(li);
    });
    mark();
  }
  function mark() {
    Array.prototype.forEach.call(list.querySelectorAll("[role=option]"), function (li) { li.setAttribute("aria-selected", li.id === "pal-" + active ? "true" : "false"); });
    if (shown.length) { input.setAttribute("aria-activedescendant", "pal-" + active); const el = document.getElementById("pal-" + active); if (el) el.scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  }
  function go(it) {
    close();
    if (it.block) { findOnPage(it.block, it.q); return; }
    if (it.run) { it.run(); return; }
    if (it.ext) { window.open(it.href, "_blank", "noopener"); return; }
    location.href = it.href;
  }
  function open() {
    if (dlg.open) return;
    input.value = ""; active = 0; render();
    dlg.showModal();
    input.focus();
    if (!index) loadIndex().then(function () { if (dlg.open && input.value.trim()) render(); });
  }

  // Jump to a block: same page scrolls there, another page opens and then scrolls.
  function findOnPage(b, q) {
    if (b.page !== here) {
      try { sessionStorage.setItem("siteFind", JSON.stringify({ page: b.page, text: b.text, q: q })); } catch (e) {}
      location.href = SITE_BASE + b.page;
      return;
    }
    const live = blocksIn(document.querySelector("main"));
    const fq = fold(q).split(" ").filter(Boolean);
    const el = live.filter(function (x) { return clean(x.textContent) === b.text; })[0] ||
      live.filter(function (x) { const t = fold(x.textContent); return fq.every(function (w) { return t.indexOf(w) > -1; }); })[0];
    if (!el) return;
    el.classList.add("in");
    el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
    flash(el, fq);
  }
  // Briefly mark the block and the words in it.
  let flashTimer;
  function flash(el, words) {
    document.querySelectorAll(".found").forEach(function (x) { x.classList.remove("found"); });
    void el.offsetWidth;
    el.classList.add("found");
    if (window.CSS && CSS.highlights && window.Highlight) {
      const ranges = [];
      const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        const t = fold(n.nodeValue);
        if (t.length !== n.nodeValue.length) continue; // characters that fold to a different length; skip marking
        words.forEach(function (w) {
          let at = t.indexOf(w);
          while (at > -1) { const r = new Range(); r.setStart(n, at); r.setEnd(n, at + w.length); ranges.push(r); at = t.indexOf(w, at + w.length); }
        });
      }
      CSS.highlights.set("site-find", new Highlight(...ranges));
    }
    clearTimeout(flashTimer);
    flashTimer = setTimeout(function () {
      el.classList.remove("found");
      if (window.CSS && CSS.highlights) CSS.highlights.delete("site-find");
    }, 4000);
  }
  // Arrived from a search on another page.
  try {
    const pending = JSON.parse(sessionStorage.getItem("siteFind") || "null");
    if (pending) {
      sessionStorage.removeItem("siteFind");
      if (pending.page === here) {
        const goThere = function () { setTimeout(function () { findOnPage({ page: here, text: pending.text }, pending.q); }, 60); };
        if (document.readyState === "complete") goThere(); else addEventListener("load", goThere, { once: true });
      }
    }
  } catch (e) {}
  function close() { if (dlg.open) dlg.close(); }
  input.addEventListener("input", function () { active = 0; render(); });
  input.addEventListener("keydown", function (e) {
    if (e.key === "ArrowDown") { e.preventDefault(); if (shown.length) { active = (active + 1) % shown.length; mark(); } }
    else if (e.key === "ArrowUp") { e.preventDefault(); if (shown.length) { active = (active - 1 + shown.length) % shown.length; mark(); } }
    else if (e.key === "Enter") { e.preventDefault(); if (shown[active]) go(shown[active]); }
  });
  dlg.addEventListener("click", function (e) { if (e.target === dlg) close(); });
  addEventListener("keydown", function (e) {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); dlg.open ? close() : open(); }
  });
  // Button in the header next to the display controls.
  const group = document.querySelector(".a11y");
  if (group) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.id = "palette-open";
    btn.setAttribute("aria-label", "Open quick menu (" + keyHint + ")");
    btn.title = "Quick menu (" + keyHint + ")";
    btn.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M20 20l-4.2-4.2"/></svg>';
    btn.addEventListener("click", open);
    group.insertBefore(btn, group.firstChild);
  }
})();

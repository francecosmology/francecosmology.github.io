/* France Cosmology: shared helpers. Exposes everything on window.FC. */
(function () {
  "use strict";
  const FC = window.FC || (window.FC = {});
  const t = FC.t || {};

  FC.$ = (sel, root = document) => root.querySelector(sel);
  FC.$$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  FC.esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[c]);
  FC.norm = (s) => String(s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");

  // Lookups built from the site data embedded by the layout (pages with `data: true`).
  if (FC.data) {
    const idx = (list) => Object.fromEntries((list || []).map((x) => [x.id, x]));
    FC.idx = {
      institutes: idx(FC.data.institutes),
      topics: idx(FC.data.topics),
      projects: idx(FC.data.projects),
      positions: idx(FC.data.positions),
      organisations: idx(FC.data.organisations),
      doctoral_schools: idx(FC.data.doctoral_schools),
    };
    // Temporary contracts: shown until contract_end + grace period, then hidden
    // until the person updates their entry. Dates themselves are never displayed.
    FC.isActive = (p) => {
      const pos = FC.idx.positions[p.position] || {};
      if (pos.permanent) return true;
      if (!p.contract_end) return false;
      const end = new Date(String(p.contract_end).slice(0, 10) + "T23:59:59");
      return end.getTime() + (FC.graceDays || 30) * 864e5 >= Date.now();
    };
    FC.allPeople = Object.entries(FC.data.people || {}).map(([id, p]) => Object.assign({ id }, p))
      .sort((a, b) => FC.norm(a.last_name).localeCompare(FC.norm(b.last_name)));
    FC.people = FC.allPeople.filter(FC.isActive);
    FC.peopleById = Object.fromEntries(FC.people.map((p) => [p.id, p]));
    FC.allPeopleById = Object.fromEntries(FC.allPeople.map((p) => [p.id, p]));
    FC.label = (kind, id) => {
      const item = FC.idx[kind][id];
      if (!item) return id;
      return item[FC.lang] || item.name || item.short || id;
    };
    FC.isRankA = (p) => !!(FC.idx.positions[p.position] || {}).rank_a;
    // Doctoral schools a person can supervise in: their own list, else their lab's.
    FC.personEDs = (p) => (p.doctoral_schools && p.doctoral_schools.length ? p.doctoral_schools
      : ((FC.idx.institutes[p.institute] || {}).doctoral_schools || []));
    FC.projectChip = (id) => {
      const pr = FC.idx.projects[id] || { name: id };
      return pr.url
        ? `<li><a class="chip chip-link" href="${FC.esc(pr.url)}" rel="noopener">${FC.esc(pr.name)} ↗</a></li>`
        : `<li><span class="chip">${FC.esc(pr.name)}</span></li>`;
    };
    FC.isPermanent = (p) => !!(FC.idx.positions[p.position] || {}).permanent;
    // People at a lab outside France use institute "external" + affiliation/country/affiliation_url
    FC.EXTERNAL = "external";
    FC.isAbroad = (p) => p.institute === FC.EXTERNAL;
    FC.personRegion = (p) => (FC.isAbroad(p) ? "International" : (FC.idx.institutes[p.institute] || {}).region);
    // perm-fr | perm-abroad | temp-fr | temp-abroad (directory card colours)
    FC.personGroup = (p) => `${FC.isPermanent(p) ? "perm" : "temp"}-${FC.isAbroad(p) ? "abroad" : "fr"}`;
  }

  // Light/dark toggle (the initial theme is set in head.html before first paint)
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const effective = () => root.getAttribute("data-theme") || (media.matches ? "dark" : "light");
  const syncTheme = () => {
    root.setAttribute("data-theme-effective", effective());
    FC.$$("[data-theme-toggle]").forEach((b) => b.setAttribute("aria-pressed", String(effective() === "dark")));
  };
  FC.$$("[data-theme-toggle]").forEach((b) => b.addEventListener("click", () => {
    const next = effective() === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("fc-theme", next); } catch (e) { /* private mode */ }
    syncTheme();
  }));
  media.addEventListener("change", syncTheme);
  syncTheme();

  // External links open in a new tab. Also applied on click, so links that
  // scripts add later (directory cards, map popups…) are covered too.
  const isExternalLink = (a) => /^https?:$/.test(a.protocol) && a.host !== location.host && !a.hasAttribute("download");
  const markExternal = (a) => {
    if (!isExternalLink(a) || a.target) return;
    a.target = "_blank";
    if (!/noopener/.test(a.rel)) a.rel = (a.rel + " noopener").trim();
  };
  FC.$$("a[href]").forEach(markExternal);
  ["click", "auxclick"].forEach((type) => document.addEventListener(type, (e) => {
    const a = e.target.closest && e.target.closest("a[href]");
    if (a) markExternal(a);
  }, true));

  // Jury selection, persisted in this browser only.
  const KEY = "fc-jury";
  FC.jury = {
    get() {
      try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; }
    },
    set(list) {
      localStorage.setItem(KEY, JSON.stringify(list));
      document.dispatchEvent(new CustomEvent("fc:jury"));
    },
    has(id) { return this.get().some((m) => m.id === id); },
    toggle(id) {
      const list = this.get();
      const i = list.findIndex((m) => m.id === id);
      if (i >= 0) list.splice(i, 1); else list.push({ id, role: "member" });
      this.set(list);
    },
  };

  // Mobile navigation
  const toggle = FC.$(".nav-toggle");
  const nav = FC.$("#site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", String(open));
    });
  }

  FC.plural = (n) => `${n} ${t.results || ""}`.trim();

  // Copy buttons (e.g. calendar link): <button data-copy="text" data-copied="Copied ✓">
  document.addEventListener("click", async (e) => {
    const b = e.target.closest && e.target.closest("[data-copy]");
    if (!b) return;
    const label = b.textContent;
    try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = b.dataset.copied || "✓"; }
    catch (err) { window.prompt("", b.dataset.copy); return; }
    setTimeout(() => { b.textContent = label; }, 1600);
  });
  // Close open dropdown menus (calendar) on outside click or Escape
  const closeMenus = (except) => FC.$$("details.cal-menu[open]").forEach((d) => { if (d !== except) d.open = false; });
  document.addEventListener("click", (e) => closeMenus(e.target.closest && e.target.closest("details.cal-menu")));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeMenus(null); });
})();

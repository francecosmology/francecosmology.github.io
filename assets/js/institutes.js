/* Institutes: Leaflet map + card filtering. Cards are rendered by Jekyll. */
(function () {
  "use strict";
  const FC = window.FC, t = FC.t, $ = FC.$, $$ = FC.$$, esc = FC.esc;
  const cards = $$(".institute-card");
  const markers = {};
  let map = null;

  // ----- Map -----
  const mapEl = $("#institute-map");
  if (mapEl && window.L) {
    map = L.map(mapEl, { scrollWheelZoom: false, zoomSnap: 0.5 }).setView([46.6, 2.4], 6);
    // Standard OpenStreetMap tiles (no API key), turned into a navy night map in CSS
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 18,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    }).addTo(map);
    // Marker = a small version of the logo: three rings around a bright core
    const icon = L.divIcon({
      className: "fc-marker", iconSize: [22, 22], iconAnchor: [11, 11], popupAnchor: [0, -10],
      html: '<span class="r1"></span><span class="r2"></span><span class="r3"></span><span class="core"></span>',
    });
    const bounds = [];
    cards.forEach((c) => {
      const lat = parseFloat(c.dataset.lat), lon = parseFloat(c.dataset.lon);
      if (isNaN(lat) || isNaN(lon)) return;
      const name = $(".card-sub", c).textContent;
      const m = L.marker([lat, lon], { icon, title: c.dataset.short, riseOnHover: true })
        .addTo(map)
        .bindTooltip(c.dataset.short, { direction: "right", offset: [12, 0], className: "fc-label" })
        .bindPopup(
        `<strong>${esc(c.dataset.short)}</strong>${esc(name)}<br>` +
        `<a href="#${esc(c.id)}" data-goto-card="${esc(c.id)}">${esc(t.see_card)} ↓</a>`
      );
      m.on("click", () => highlight(c.id, false));
      markers[c.id] = m;
      bounds.push([lat, lon]);
    });
    if (bounds.length) map.fitBounds(bounds, { padding: [30, 30], maxZoom: 7 });
    // Show labels permanently once zoomed in enough for them not to overlap
    const syncLabels = () => mapEl.classList.toggle("labels-on", map.getZoom() >= 9);
    map.on("zoomend", syncLabels); syncLabels();
  } else if (mapEl) {
    mapEl.parentElement.hidden = true;     // offline / no Leaflet
  }

  function highlight(id, scroll) {
    cards.forEach((c) => c.classList.toggle("is-highlight", c.id === id));
    const el = document.getElementById(id);
    if (el && scroll) el.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Card → map: scroll up, zoom in on the lab, open its popup.
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-show-on-map]");
    if (!btn || !map) return;
    const id = btn.dataset.showOnMap, m = markers[id];
    if (!m) return;
    highlight(id, false);
    $("#map").scrollIntoView({ behavior: "smooth", block: "start" });
    map.flyTo(m.getLatLng(), 12, { duration: 0.8 });
    map.once("moveend", () => m.openPopup());
  });

  // ----- Filters -----
  const bar = $(".filters[data-filter-target]");
  function apply() {
    const text = FC.norm($("[data-filter=text]", bar).value).trim();
    const region = $("[data-filter=region]", bar).value;
    const topic = $("[data-filter=topic]", bar).value;
    const project = $("[data-filter=project]", bar).value;
    let n = 0;
    cards.forEach((c) => {
      const ok = (!text || text.split(/\s+/).every((w) => FC.norm(c.dataset.text).includes(w)))
        && (!region || c.dataset.region === region)
        && (!topic || c.dataset.topic.split(" ").includes(topic))
        && (!project || c.dataset.project.split(" ").includes(project));
      c.hidden = !ok;
      if (ok) n++;
      const m = markers[c.id];
      if (m && map) { if (ok) m.addTo(map); else m.remove(); }
    });
    $(".filter-count", bar).textContent = `${n} / ${cards.length} ${t.results}`;
    $(".no-results").hidden = n > 0;
  }
  if (bar) { bar.addEventListener("input", apply); apply(); }

  if (location.hash && location.hash !== "#map") highlight(location.hash.slice(1), true);
  window.addEventListener("hashchange", () => highlight(location.hash.slice(1), true));
})();

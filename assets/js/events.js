/* Events: split upcoming/past using the visitor's clock, localise month names,
   expand recurring series (next session only) and filter. */
(function () {
  "use strict";
  const FC = window.FC, t = FC.t, $ = FC.$, $$ = FC.$$, esc = FC.esc;
  const parse = (s) => new Date(String(s).trim().replace(" ", "T"));
  const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const monthFmt = new Intl.DateTimeFormat(FC.lang, { month: "short" });
  const dayFmt = new Intl.DateTimeFormat(FC.lang, { weekday: "long" });
  const dayShort = new Intl.DateTimeFormat(FC.lang, { weekday: "short" });
  const longFmt = new Intl.DateTimeFormat(FC.lang, { weekday: "long", day: "numeric", month: "long" });
  const now = new Date();

  /* ----- Recurrence ----- */
  // Session dates of a series, in order: weekly / every 2 weeks / monthly on the same "nth weekday".
  function* sessions(first, every) {
    if (every === "month") {
      const wd = first.getDay(), nth = Math.ceil(first.getDate() / 7);
      for (let i = 0; i < 600; i++) {
        const d = new Date(first.getFullYear(), first.getMonth() + i, 1, first.getHours(), first.getMinutes());
        d.setDate(1 + ((wd - d.getDay() + 7) % 7) + 7 * (nth - 1));
        if (d.getMonth() === (first.getMonth() + i) % 12) yield d;   // skip months without a 5th <weekday>
      }
    } else {
      const step = every === "2weeks" ? 14 : 7;
      for (let i = 0; i < 2000; i++) {
        const d = new Date(first); d.setDate(first.getDate() + i * step); yield d;
      }
    }
  }

  // Next session that has not ended yet, or null when the series is over.
  function nextSession(li) {
    const first = parse(li.dataset.start), firstEnd = parse(li.dataset.end);
    const dur = firstEnd - first > 0 ? firstEnd - first : 0;
    const until = li.dataset.until ? parse(li.dataset.until + " 23:59") : null;
    const skip = new Set((li.dataset.skip || "").split(" ").filter(Boolean));
    for (const d of sessions(first, li.dataset.every)) {
      if (until && d > until) return null;
      if (skip.has(ymd(d))) continue;
      const end = new Date(d.getTime() + dur);
      if (end >= now) return { start: d, end };
    }
    return null;
  }

  function scheduleText(li) {
    const first = parse(li.dataset.start);
    const day = dayFmt.format(first);
    const key = { week: "every_week", "2weeks": "every_2weeks", month: "every_month" }[li.dataset.every] || "every_week";
    let s = (t[key] || "").replace("{day}", day).replace("{nth}", (t.nth || [])[Math.ceil(first.getDate() / 7) - 1] || "");
    s = s.charAt(0).toUpperCase() + s.slice(1);
    if (li.dataset.until) s += ` ${t.until} ${parse(li.dataset.until).toLocaleDateString(FC.lang, { day: "numeric", month: "long", year: "numeric" })}`;
    return s;
  }

  function setDateBox(li, d) {
    const box = $(".event-date", li);
    if (!box) return;
    $(".day", box).textContent = d.getDate();
    $(".month", box).textContent = monthFmt.format(d).replace(".", "");
    $(".year", box).textContent = d.getFullYear();
    box.setAttribute("datetime", ymd(d));
  }

  $$("[data-events]").forEach((root) => {
    const upcoming = $('[data-group="upcoming"]', root);
    const past = $('[data-group="past"]', root);
    const series = $('[data-group="series"]', root);
    const limit = parseInt(root.dataset.limit, 10) || Infinity;

    $$(".event-recurring", root).forEach((li) => {
      const sch = $("[data-schedule]", li);
      if (sch) sch.textContent = scheduleText(li);
      const next = nextSession(li);
      if (li.classList.contains("series-card")) {
        // Card: weekday in the date box, next session as text
        const box = $(".event-date", li), first = parse(li.dataset.start);
        $(".day", box).textContent = "↻";
        $(".month", box).textContent = dayShort.format(first).replace(".", "");
        $(".year", box).textContent = "";
        $("[data-next]", li).textContent = next ? longFmt.format(next.start) : t.series_ended;
        if (!next) li.classList.add("is-ended");
      } else if (next) {
        // List: becomes its next session
        li.dataset.start = next.start.toISOString(); li.dataset.end = next.end.toISOString();
        setDateBox(li, next.start);
      } else {
        li.remove();      // series over: it stays visible in the "Regular series" section
      }
    });

    $$(".event", upcoming).forEach((li) => {
      const start = parse(li.dataset.start);
      const m = $(".month", li);
      if (m && !isNaN(start) && !li.classList.contains("event-recurring")) m.textContent = monthFmt.format(start).replace(".", "");
      if (parse(li.dataset.end) < now) {
        if (past) past.prepend(li); else li.remove();   // most recent past event first
      }
    });

    // Re-sort: series sessions were moved in time
    $$(".event", upcoming).sort((a, b) => new Date(a.dataset.start) - new Date(b.dataset.start))
      .forEach((li) => upcoming.appendChild(li));
    $$(".event", upcoming).forEach((li, i) => { if (i >= limit) li.remove(); });

    if (!$(".event", upcoming)) {
      upcoming.insertAdjacentHTML("beforeend", `<li class="muted">${esc(t.no_results)}</li>`);
    }
    const pastHeading = $('[data-heading="past"]', root);
    if (past && !$(".event", past)) { past.hidden = true; if (pastHeading) pastHeading.hidden = true; }

    // Filters (full events page only)
    const form = $("[data-event-filters]", root);
    if (!form) return;
    const all = $$(".event", root).filter((li) => !li.classList.contains("series-card"));
    const cards = series ? $$(".series-card", series) : [];
    const seriesHeading = $('[data-heading="series"]', root);
    function apply() {
      const f = new FormData(form);
      const type = f.get("type"), region = f.get("region"), topic = f.get("topic"), project = f.get("project");
      const match = (li) => (!type || li.dataset.type === type)
        && (!region || li.dataset.region === region)
        && (!topic || li.dataset.topic.split(" ").includes(topic))
        && (!project || li.dataset.project.split(" ").includes(project));
      let n = 0;
      all.forEach((li) => { const ok = match(li); li.hidden = !ok; if (ok) n++; });
      cards.forEach((li) => { li.hidden = !match(li); });
      if (series) {
        const any = cards.some((li) => !li.hidden);
        series.hidden = !any; if (seriesHeading) { seriesHeading.hidden = !any; seriesHeading.nextElementSibling.hidden = !any; }
      }
      $(".filter-count", form).textContent = `${n} / ${all.length} ${t.results}`;
      if (past && pastHeading) {
        const anyPast = $$(".event", past).some((li) => !li.hidden);
        past.hidden = !anyPast; pastHeading.hidden = !anyPast;
      }
    }
    form.addEventListener("change", apply);
    apply();
  });
})();

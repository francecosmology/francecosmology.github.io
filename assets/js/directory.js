/* Directory: client-side filtering and rendering of people cards. */
(function () {
  "use strict";
  const FC = window.FC, t = FC.t, $ = FC.$, $$ = FC.$$, esc = FC.esc;
  const form = $("#directory-filters");
  const list = $("#directory-list");
  if (!form || !list) return;

  const PALETTE = ["#FF7A59", "#A78BFA", "#5CE1E6", "#FFB199", "#C9B8FF", "#9BEEF0"];
  const colour = (id) => PALETTE[[...id].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7) % PALETTE.length];
  const initials = (p) => ((p.first_name || "")[0] || "") + ((p.last_name || "")[0] || "");

  function searchText(p) {
    const inst = FC.idx.institutes[p.institute] || {};
    return FC.norm([
      p.first_name, p.last_name, p.team, inst.short, inst.name, inst.city, p.affiliation, p.country,
      (FC.idx.organisations[p.university] || {}).name,
      ...(p.topics || []).map((x) => FC.label("topics", x)),
      ...(p.projects || []).map((x) => FC.label("projects", x)),
    ].join(" "));
  }
  FC.people.forEach((p) => { p._text = searchText(p); });

  function card(p) {
    const inst = FC.idx.institutes[p.institute] || {};
    const pos = FC.idx.positions[p.position] || {};
    const inJury = FC.jury.has(p.id);
    const links = p.links || {};
    const badges = [
      p.hdr ? `<span class="badge badge-hdr"${p.hdr_university && FC.idx.organisations[p.hdr_university] ? ` title="${esc(FC.idx.organisations[p.hdr_university].name)}"` : ""}>${esc(t.hdr)}${p.hdr_year ? " " + esc(p.hdr_year) : ""}</span>` : "",
      pos.rank_a ? `<span class="badge badge-ranka">${esc(t.rank_a)}</span>` : "",
      p.jury_available ? `<span class="badge badge-jury">${esc(t.jury_available)}</span>` : "",
      p.sample ? `<span class="badge badge-sample">${esc(t.sample)}</span>` : "",
    ].join("");
    const linkHtml = [
      links.website ? `<a href="${esc(links.website)}" rel="noopener">${esc(t.personal_site)}</a>` : "",
      links.profile ? `<a href="${esc(links.profile)}" rel="noopener">${esc(t.institute_profile)}</a>` : "",
      links.orcid ? `<a href="${esc(links.orcid)}" rel="noopener">ORCID</a>` : "",
      links.ads ? `<a href="${esc(links.ads)}" rel="noopener">ADS</a>` : "",
    ].join("");
    const uni = FC.idx.organisations[p.university];
    const eds = FC.personEDs(p).map((id) => FC.idx.doctoral_schools[id]).filter(Boolean);
    const academic = [
      uni ? `<a href="${esc(uni.url)}" rel="noopener">${esc(uni.name)}</a>` : "",
      eds.map((ed) => `<a href="${esc(ed.url)}" rel="noopener" title="${esc(ed.name)}">ED ${esc(ed.number)}</a>`).join(", "),
    ].filter(Boolean).join(" · ");
    const teamUrl = links.team || ((inst.teams || []).find((x) => p.team && FC.norm(x.name) === FC.norm(p.team)) || {}).url;
    const teamHtml = p.team ? " · " + (teamUrl ? `<a href="${esc(teamUrl)}" rel="noopener">${esc(p.team)}</a>` : esc(p.team)) : "";
    const labHtml = FC.isAbroad(p)
      ? `${p.affiliation_url ? `<a href="${esc(p.affiliation_url)}" rel="noopener">${esc(p.affiliation)}</a>` : esc(p.affiliation || "")}${p.country ? ` <span class="muted">(${esc(p.country)})</span>` : ""}`
      : `<a href="${esc(FC.data.pages.institutes)}#${esc(p.institute)}" title="${esc(inst.name || "")}">${esc(inst.short || p.institute)}</a>`;
    const langs = (p.defence_languages || []).map((l) => l.toUpperCase()).join(" · ");
    return `
      <article class="card person-card person-${FC.personGroup(p)}" id="p-${esc(p.id)}">
        <div class="person-head">
          <span class="avatar" style="background:${colour(p.id)}" aria-hidden="true">${esc(initials(p))}</span>
          <div>
            <h3>${esc(p.first_name)} ${esc(p.last_name)}</h3>
            <p class="card-sub">${esc(pos[FC.lang] || p.position)} · ${labHtml}${teamHtml}</p>
          </div>
        </div>
        <div class="badges">${badges}</div>
        <ul class="chips">${(p.topics || []).map((x) => `<li class="chip">${esc(FC.label("topics", x))}</li>`).join("")}</ul>
        ${(p.projects || []).length ? `<ul class="chips chips-project">${p.projects.map(FC.projectChip).join("")}</ul>` : ""}
        ${academic ? `<p class="meta academic"><span class="muted">${esc(t.attached_to)}:</span> ${academic}</p>` : ""}
        ${langs ? `<p class="meta">${esc(t.defence_languages)}: ${esc(langs)}</p>` : ""}
        <footer class="card-actions">
          <span class="links">${linkHtml}</span>
          <button type="button" class="btn btn-small btn-ghost jury-btn${inJury ? " is-in" : ""}" data-jury="${esc(p.id)}">
            ${esc(inJury ? t.in_jury : t.add_to_jury)}</button>
        </footer>
      </article>`;
  }

  function state() {
    const f = new FormData(form);
    return {
      text: FC.norm(f.get("text")),
      topic: f.get("topic"), project: f.get("project"), institute: f.get("institute"),
      region: f.get("region"), status: f.get("status"), location: f.get("location"),
      university: f.get("university"), doctoral_school: f.get("doctoral_school"),
      hdr: f.has("hdr"), rank_a: f.has("rank_a"), jury: f.has("jury"),
    };
  }

  function matches(p, s) {
    const inst = FC.idx.institutes[p.institute] || {};
    if (s.text && !s.text.split(/\s+/).every((w) => p._text.includes(w))) return false;
    if (s.topic && !(p.topics || []).includes(s.topic)) return false;
    if (s.project && !(p.projects || []).includes(s.project)) return false;
    if (s.institute && p.institute !== s.institute) return false;
    if (s.region && FC.personRegion(p) !== s.region) return false;
    if (s.location === "fr" && FC.isAbroad(p)) return false;
    if (s.location === "abroad" && !FC.isAbroad(p)) return false;
    if (s.university && p.university !== s.university) return false;
    if (s.doctoral_school && !FC.personEDs(p).includes(s.doctoral_school)) return false;
    if (s.status === "permanent" && !FC.isPermanent(p)) return false;
    if (s.status === "non-permanent" && FC.isPermanent(p)) return false;
    if (s.hdr && !p.hdr) return false;
    if (s.rank_a && !FC.isRankA(p)) return false;
    if (s.jury && !p.jury_available) return false;
    return true;
  }

  function syncUrl(s) {
    const q = new URLSearchParams();
    if (s.text) q.set("q", form.elements.text.value);
    ["topic", "project", "institute", "region", "status", "location", "university", "doctoral_school"].forEach((k) => s[k] && q.set(k, s[k]));
    ["hdr", "rank_a", "jury"].forEach((k) => s[k] && q.set(k, "1"));
    const qs = q.toString();
    history.replaceState(null, "", location.pathname + (qs ? "?" + qs : ""));
  }

  function render() {
    const s = state();
    const shown = FC.people.filter((p) => matches(p, s));
    list.innerHTML = shown.map(card).join("");
    $(".filter-count", form).textContent = `${shown.length} / ${FC.people.length} ${t.results}`;
    $(".no-results").hidden = shown.length > 0;
    syncUrl(s);
  }

  function updateTray() {
    const n = FC.jury.get().length;
    const tray = $("#jury-tray");
    tray.hidden = n === 0;
    $(".jury-tray-count", tray).textContent = `${n} ${t.selected}`;
    const link = $("[data-jury-link]", tray);
    link.href = FC.data.pages.jury + "#jury-builder";
    link.textContent = `${t.go_to_jury} →`;
  }

  // Initial state from the URL (?q=, ?topic=, ?institute=, ?hdr=1, ?jury=1 …)
  const params = new URLSearchParams(location.search);
  if (params.has("q")) form.elements.text.value = params.get("q");
  ["topic", "project", "institute", "region", "status", "location", "university", "doctoral_school"].forEach((k) => {
    if (params.has(k)) form.elements[k].value = params.get(k);
  });
  ["hdr", "rank_a", "jury"].forEach((k) => { if (params.get(k) === "1") form.elements[k].checked = true; });

  form.addEventListener("input", render);
  form.addEventListener("change", render);
  $("[data-reset]", form).addEventListener("click", () => {
    form.reset();
    $$("input[type=checkbox]", form).forEach((c) => (c.checked = false));
    render();
  });
  list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-jury]");
    if (!btn) return;
    FC.jury.toggle(btn.dataset.jury);
    const inJury = FC.jury.has(btn.dataset.jury);
    btn.classList.toggle("is-in", inJury);
    btn.textContent = inJury ? t.in_jury : t.add_to_jury;
  });
  document.addEventListener("fc:jury", updateTray);

  render();
  updateTray();
})();

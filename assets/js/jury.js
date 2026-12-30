/* PhD / HDR jury builder: roles + approximate composition checks.
 *
 * "External" is estimated from the doctoral school and university:
 *   PhD: a member is internal if attached to the candidate's doctoral school
 *        or to the candidate's enrolment university.
 *   HDR: a member is internal if attached to the university awarding the HDR.
 * A member's university falls back to their lab's parent universities.
 */
(function () {
  "use strict";
  const FC = window.FC, t = FC.t, $ = FC.$, $$ = FC.$$, esc = FC.esc;
  const root = $("#jury-builder");
  if (!root) return;

  const KEY = "fc-jury-context";
  const listEl = $(".jury-list", root);
  const edSel = $("select[name=candidate_ed]", root);
  const uniSel = $("select[name=candidate_university]", root);

  const RULES = {
    phd: {
      roles: [["member", t.role_member], ["rapporteur", t.role_rapporteur], ["supervisor", t.role_supervisor]],
      size: (n) => n >= 4 && n <= 8, sizeLabel: t.check_size_phd,
      minRaps: 2, minExtRaps: 2, rapsLabel: t.check_rapporteurs_phd,
    },
    hdr: {
      roles: [["member", t.role_member], ["rapporteur", t.role_rapporteur], ["garant", t.role_garant]],
      size: (n) => n >= 5, sizeLabel: t.check_size_hdr,
      minRaps: 3, minExtRaps: 2, rapsLabel: t.check_rapporteurs_hdr,
    },
  };

  // ----- Context (mode, doctoral school, university) persisted locally -----
  const ctx = Object.assign({ mode: "phd", ed: "", university: "" },
    (() => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } })());
  const save = () => localStorage.setItem(KEY, JSON.stringify(ctx));
  $$("input[name=jury_mode]", root).forEach((r) => { r.checked = r.value === ctx.mode; });
  edSel.value = ctx.ed; uniSel.value = ctx.university;

  function personUniversities(p) {
    if (FC.isAbroad(p)) return [];
    if (p.university) return [p.university];
    const inst = FC.idx.institutes[p.institute] || {};
    return (inst.parents || []).filter((o) => (FC.idx.organisations[o] || {}).type === "university");
  }

  // true / false / null (unknown: context not set)
  function isExternal(p) {
    if (FC.isAbroad(p)) return true;          // a lab outside France is always external
    if (ctx.mode === "phd") {
      if (!ctx.ed && !ctx.university) return null;
      if (ctx.ed && FC.personEDs(p).includes(ctx.ed)) return false;
      if (ctx.university && personUniversities(p).includes(ctx.university)) return false;
      return true;
    }
    if (!ctx.university) return null;
    return !personUniversities(p).includes(ctx.university);
  }

  function members() {
    return FC.jury.get()
      .map((m) => Object.assign({}, m, { person: FC.peopleById[m.id] }))
      .filter((m) => m.person);
  }

  function render() {
    const rules = RULES[ctx.mode];
    $$("[data-mode-only]", root).forEach((el) => { el.hidden = el.dataset.modeOnly !== ctx.mode; });
    const ms = members();
    $(".jury-empty", root).hidden = ms.length > 0;
    listEl.innerHTML = ms.map((m) => {
      const p = m.person;
      const inst = FC.idx.institutes[p.institute] || {};
      const pos = FC.idx.positions[p.position] || {};
      const ext = isExternal(p);
      const role = rules.roles.some(([v]) => v === m.role) ? m.role : "member";
      const tags = [
        p.hdr ? `<span class="badge badge-hdr">${esc(t.hdr)}</span>` : "",
        pos.rank_a ? `<span class="badge badge-ranka">${esc(t.rank_a)}</span>` : "",
        ext === null ? "" : `<span class="badge ${ext ? "badge-jury" : "badge-warn"}">${esc(ext ? t.external : t.internal)}</span>`,
      ].join(" ");
      return `<li class="jury-member" data-id="${esc(m.id)}">
        <div class="who"><strong>${esc(p.first_name)} ${esc(p.last_name)}</strong>
          <span>${esc(pos[FC.lang] || p.position)} · ${esc(FC.isAbroad(p) ? `${p.affiliation || ""} (${p.country || ""})` : (inst.short || p.institute))}</span>
          <div>${tags}</div></div>
        <select data-role aria-label="${esc(t.jury_role)}">${rules.roles.map(([v, l]) =>
          `<option value="${v}"${role === v ? " selected" : ""}>${esc(l)}</option>`).join("")}</select>
        <button type="button" class="btn-link" data-remove>${esc(t.remove)}</button>
      </li>`;
    }).join("");
    check(ms, rules);
  }

  function setCheck(name, label, status, detail) {
    const li = $(`[data-check="${name}"]`, root);
    li.classList.remove("pass", "fail");
    if (status === true) li.classList.add("pass");
    if (status === false) li.classList.add("fail");
    li.innerHTML = `${esc(label)}<span class="detail">${esc(detail || "")}</span>`;
  }

  function check(ms, rules) {
    const n = ms.length;
    const st = (cond) => (n === 0 ? null : cond);   // neutral when empty
    const known = ctx.mode === "phd" ? (ctx.ed || ctx.university) : ctx.university;
    const ctxHint = `→ ${ctx.mode === "phd" ? t.candidate_ed : t.candidate_university}`;

    setCheck("size", rules.sizeLabel, st(rules.size(n)), `${n}`);

    const rankA = ms.filter((m) => FC.isRankA(m.person)).length;
    setCheck("rank_a", t.check_rank_a, st(rankA * 2 >= n), `${rankA} / ${n}`);

    if (!known) setCheck("external", t.check_external, null, ctxHint);
    else {
      const ext = ms.filter((m) => isExternal(m.person)).length;
      setCheck("external", t.check_external, st(ext * 2 >= n), `${ext} / ${n}`);
    }

    const raps = ms.filter((m) => m.role === "rapporteur");
    const qualified = raps.filter((m) => m.person.hdr || FC.isRankA(m.person));
    const extRaps = raps.filter((m) => isExternal(m.person) === true);
    const ok = raps.length >= rules.minRaps && qualified.length === raps.length
      && (ctx.mode === "phd" ? extRaps.length === raps.length : extRaps.length >= rules.minExtRaps);
    setCheck("rapporteurs", rules.rapsLabel, known ? st(ok) : null,
      known ? `${raps.length} · ${t.external}: ${extRaps.length} · HDR: ${qualified.length}` : ctxHint);
  }

  // ----- Events -----
  root.addEventListener("change", (e) => {
    if (e.target.name === "jury_mode") { ctx.mode = e.target.value; save(); render(); }
    if (e.target === edSel) {
      ctx.ed = edSel.value;
      // Suggest the doctoral school's lead university when none is chosen yet
      const ed = FC.idx.doctoral_schools[ctx.ed];
      if (ed && !ctx.university) { ctx.university = ed.universities[0]; uniSel.value = ctx.university; }
      save(); render();
    }
    if (e.target === uniSel) { ctx.university = uniSel.value; save(); render(); }
    if (e.target.matches("[data-role]")) {
      const id = e.target.closest("[data-id]").dataset.id;
      FC.jury.set(FC.jury.get().map((m) => (m.id === id ? Object.assign(m, { role: e.target.value }) : m)));
    }
  });
  listEl.addEventListener("click", (e) => {
    if (!e.target.matches("[data-remove]")) return;
    FC.jury.toggle(e.target.closest("[data-id]").dataset.id);
  });
  $("[data-clear]", root).addEventListener("click", () => FC.jury.set([]));
  $("[data-copy]", root).addEventListener("click", async (e) => {
    const roleLabel = Object.fromEntries(RULES[ctx.mode].roles);
    const text = members().map((m) => {
      const p = m.person, inst = FC.idx.institutes[p.institute] || {};
      const pos = FC.idx.positions[p.position] || {};
      const uni = FC.idx.organisations[personUniversities(p)[0]];
      return `${p.first_name} ${p.last_name}, ${pos[FC.lang] || p.position}, ${FC.isAbroad(p) ? `${p.affiliation || ""}, ${p.country || ""}` : (inst.short || p.institute)}` +
        `${uni ? " (" + uni.name + ")" : ""}${p.hdr ? ", HDR" : ""}: ${roleLabel[m.role] || roleLabel.member}`;
    }).join("\n");
    try { await navigator.clipboard.writeText(text); e.target.textContent = t.copied; }
    catch (err) { window.prompt("", text); }
    setTimeout(() => { e.target.textContent = t.copy_list; }, 1500);
  });
  document.addEventListener("fc:jury", render);
  render();
})();

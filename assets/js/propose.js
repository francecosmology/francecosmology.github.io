/* Proposal interface: schema-driven forms → YAML → pre-filled GitHub issue.
 *
 * Nothing is sent anywhere by this page. "Submit" opens
 *   <repo>/issues/new?template=submission.yml&changes=<yaml>&notes=…
 * and the `submission` workflow turns that issue into a pull request.
 * The YAML format must stay in sync with scripts/apply_submission.py.
 */
(function () {
  "use strict";
  const FC = window.FC, $ = FC.$, $$ = FC.$$, esc = FC.esc, L = FC.lang;
  const root = $("#propose");
  if (!root) return;

  // ---------------------------------------------------------------- labels
  const TXT = {
    en: {
      kind_person: "Person", kind_institute: "Institute", kind_event: "Event", kind_funding: "Funding", kind_project: "Project",
      project_hint: "Add a survey, mission or collaboration so that people, labs and events can refer to it. It becomes available in the other forms straight away (once in your pending changes).",
      project_missing: "Missing project? Add it in the Project tab first.",
      external_lab: "Outside France (other institute)",
      action: "Action", add: "Add new", update: "Update existing", delete: "Remove existing",
      existing: "Entry", choose: "Choose…", notes: "Notes for the maintainers (optional)",
      preview: "Preview", queue: "Add to pending changes", reset: "Reset form",
      required: "Required", pending: "pending change(s)", submit: "Submit on GitHub",
      copy: "Copy as text", copied: "Copied!", clear: "Clear all",
      remove: "Remove", none: "—", en: "English", fr: "French",
      queued: "Added to pending changes ✓", too_long: "This request is too long for a link. The text has been copied: paste it into the GitHub form that opens.",
      err_required: "Please fill in", err_url: "must start with https://", err_exists: "already exists",
      err_choose: "Choose the entry to change.",
      person_consent: "Only add yourself, or someone who has agreed to be listed. You will confirm this on GitHub.",
      indico_hint: "Give the event's web page. If it is an Indico page, you can leave the rest empty: the bot fills in the title, dates and place from Indico (your own values win).",
      title_add: "Add", title_update: "Update", title_delete: "Remove",
      hidden: "hidden: contract ended",
      gdpr_title: "Consent (GDPR)",
      gdpr_who: "Who is submitting?", self: "I am this person", on_behalf: "Someone else, with this person's explicit agreement",
      gdpr_consent: "I agree that the information above is published on the France Cosmology website and stored in its public GitHub repository, as described in the privacy notice. I can ask for it to be changed or removed at any time.",
      gdpr_note: `Your entry is only published after a maintainer has checked that it comes from you, or from someone with your agreement. <a href="${FC.baseurl}/en/privacy/" target="_blank" rel="noopener">Privacy notice</a>.`,
      err_consent: "Please give your consent to publication (GDPR box).", err_dates: "The contract end date must be after its start date.",
      contract_note: `Temporary position: give your contract dates. They are not shown on the site; your profile is hidden ${FC.graceDays} days after the end date unless you update it (e.g. with a new contract).`,
    },
    fr: {
      kind_person: "Personne", kind_institute: "Institut", kind_event: "Événement", kind_funding: "Financement", kind_project: "Projet",
      project_hint: "Ajoutez un relevé, une mission ou une collaboration pour que personnes, labos et événements puissent y faire référence. Il est proposé dans les autres formulaires dès qu'il est dans vos modifications en attente.",
      project_missing: "Projet manquant ? Ajoutez-le d'abord dans l'onglet Projet.",
      external_lab: "Hors de France (autre institut)",
      action: "Action", add: "Ajouter", update: "Modifier une entrée", delete: "Supprimer une entrée",
      existing: "Entrée", choose: "Choisir…", notes: "Remarques pour les mainteneur·es (facultatif)",
      preview: "Aperçu", queue: "Ajouter aux modifications en attente", reset: "Réinitialiser",
      required: "Obligatoire", pending: "modification(s) en attente", submit: "Envoyer sur GitHub",
      copy: "Copier le texte", copied: "Copié !", clear: "Tout effacer",
      remove: "Retirer", none: "—", en: "Anglais", fr: "Français",
      queued: "Ajouté aux modifications en attente ✓", too_long: "Cette demande est trop longue pour un lien. Le texte a été copié : collez-le dans le formulaire GitHub qui s'ouvre.",
      err_required: "Merci de remplir", err_url: "doit commencer par https://", err_exists: "existe déjà",
      err_choose: "Choisissez l'entrée à modifier.",
      person_consent: "Ajoutez-vous vous-même, ou une personne qui a accepté d'apparaître. Vous le confirmerez sur GitHub.",
      indico_hint: "Indiquez la page web de l'événement. Si c'est une page Indico, vous pouvez laisser le reste vide : le robot récupère le titre, les dates et le lieu depuis Indico (vos propres valeurs priment).",
      title_add: "Ajout", title_update: "Modification", title_delete: "Suppression",
      hidden: "masqué : contrat terminé",
      gdpr_title: "Consentement (RGPD)",
      gdpr_who: "Qui envoie cette demande ?", self: "Je suis cette personne", on_behalf: "Quelqu'un d'autre, avec l'accord explicite de cette personne",
      gdpr_consent: "J'accepte que les informations ci-dessus soient publiées sur le site France Cosmology et conservées dans son dépôt GitHub public, comme décrit dans la politique de confidentialité. Je peux demander leur modification ou leur suppression à tout moment.",
      gdpr_note: `Votre entrée n'est publiée qu'après vérification par un·e mainteneur·e qu'elle vient de vous, ou d'une personne ayant votre accord. <a href="${FC.baseurl}/fr/confidentialite/" target="_blank" rel="noopener">Politique de confidentialité</a>.`,
      err_consent: "Merci de donner votre consentement à la publication (case RGPD).", err_dates: "La date de fin de contrat doit être postérieure à la date de début.",
      contract_note: `Poste temporaire : indiquez les dates de votre contrat. Elles ne sont pas affichées sur le site ; votre profil est masqué ${FC.graceDays} jours après la date de fin, sauf mise à jour (par ex. nouveau contrat).`,
    },
  }[L];
  $$("[data-l]", root).forEach((el) => { el.textContent = TXT[el.dataset.l]; });
  $("[data-queue]", root).textContent = TXT.queue;
  $("[data-reset-form]", root).textContent = TXT.reset;
  const bar = $("#pending-bar");
  $("[data-submit]", bar).textContent = TXT.submit;
  $("[data-copy-pending]", bar).textContent = TXT.copy;
  $("[data-clear-pending]", bar).textContent = TXT.clear;

  // --------------------------------------------------------------- options
  const D = FC.data, I = FC.idx;
  const lbl = (o) => o[L] || o.en || o.name || o.short || o.id;
  const opt = {
    positions: D.positions.map((p) => [p.id, lbl(p)]),
    institutes: [...D.institutes].sort((a, b) => a.short.localeCompare(b.short)).map((i) => [i.id, `${i.short} (${i.city})`]),
    get person_institutes() { return this.institutes.concat([[FC.EXTERNAL, TXT.external_lab]]); },
    universities: D.organisations.filter((o) => o.type === "university").map((o) => [o.id, o.name]).sort((a, b) => a[1].localeCompare(b[1])),
    organisations: D.organisations.map((o) => [o.id, o.name]),
    doctoral_schools: [...D.doctoral_schools].sort((a, b) => a.number - b.number).map((e) => [e.id, `ED ${e.number} · ${e.name}`]),
    topics: D.topics.map((x) => [x.id, lbl(x)]),
    // Includes projects added in the pending changes, so they can be used right away
    get projects() {
      const queued = pending.get().filter((p) => p.c.kind === "project" && p.c.action === "add").map((p) => ({ id: p.c.id, name: p.c.data.name }));
      return [...D.projects, ...queued.filter((q) => !I.projects[q.id])].sort((a, b) => a.name.localeCompare(b.name)).map((x) => [x.id, x.name]);
    },
    regions: D.regions.map((r) => [r, r]),
    languages: [["fr", "Français"], ["en", "English"]],
    repeat: FC.lang === "fr"
      ? [["week", "Chaque semaine"], ["2weeks", "Toutes les deux semaines"], ["month", "Chaque mois (même jour, ex. 1er jeudi)"]]
      : [["week", "Every week"], ["2weeks", "Every two weeks"], ["month", "Every month (same day, e.g. 1st Thursday)"]],
    event_types: ["journal-club", "seminar", "workshop", "conference", "school", "other"].map((k) => [k, FC.t["type_" + k]]),
    scopes: [["national", FC.t.scope_national], ["european", FC.t.scope_european], ["mobility", FC.t.scope_mobility]],
    stages: ["phd", "postdoc", "early", "established", "mobility"].map((k) => [k, FC.t["stage_" + k]]),
    people: FC.people.map((p) => [p.id, `${p.first_name} ${p.last_name}`]),
    submitters: [["self", TXT.self], ["on_behalf", TXT.on_behalf]],
  };

  const isTemporary = (d) => !!d.position && !(I.positions[d.position] || {}).permanent;
  const isAbroad = (d) => d.institute === FC.EXTERNAL;
  const isIndico = (d) => /^https:\/\/indico\.[a-z0-9.-]+\/event\/\d+/.test(d.url || "");
  const projectHelp = { en: TXT.project_missing, fr: TXT.project_missing };

  // ---------------------------------------------------------------- schemas
  // f(key, type, label{en,fr}, extra). Dotted keys nest (links.website, title.fr).
  const f = (key, type, en, fr, extra = {}) => Object.assign({ key, type, label: L === "fr" ? fr : en }, extra);
  const SCHEMAS = {
    person: {
      existing: () => FC.allPeople.map((p) => [p.id, `${p.first_name} ${p.last_name}${FC.isActive(p) ? "" : ` (${TXT.hidden})`}`]),
      get: (id) => FC.allPeopleById[id],
      makeId: (d) => slug(`${d.first_name || ""} ${d.last_name || ""}`),
      label: (d) => `${d.first_name || ""} ${d.last_name || ""}`.trim(),
      intro: TXT.person_consent,
      fields: [
        f("first_name", "text", "First name", "Prénom", { required: true, half: true }),
        f("last_name", "text", "Last name", "Nom", { required: true, half: true }),
        f("position", "select", "Position", "Statut", { required: true, options: "positions", half: true }),
        f("institute", "select", "Laboratory", "Laboratoire", { required: true, options: "person_institutes", half: true }),
        f("affiliation", "text", "Institute outside France", "Institut hors de France", { half: true, showIf: isAbroad, requiredIf: isAbroad, placeholder: "University of …, Department of …" }),
        f("country", "text", "Country", "Pays", { half: true, showIf: isAbroad, requiredIf: isAbroad }),
        f("affiliation_url", "url", "Institute website", "Site de l'institut", { showIf: isAbroad }),
        f("_contract_note", "note", TXT.contract_note, TXT.contract_note, { showIf: isTemporary }),
        f("contract_start", "date", "Contract start", "Début du contrat", { half: true, showIf: isTemporary, requiredIf: isTemporary }),
        f("contract_end", "date", "Contract end", "Fin du contrat", { half: true, showIf: isTemporary, requiredIf: isTemporary }),
        f("team", "text", "Team (optional)", "Équipe (facultatif)", { half: true }),
        f("university", "select", "University (for juries)", "Université (pour les jurys)", { options: "universities", half: true, showIf: (d) => !isAbroad(d) }),
        f("doctoral_schools", "multi", "Doctoral school(s)", "École(s) doctorale(s)", { options: "doctoral_schools", showIf: (d) => !isAbroad(d) }),
        f("hdr", "check", "I hold an HDR", "Je suis titulaire de l'HDR", { half: true }),
        f("hdr_year", "number", "HDR year", "Année de l'HDR", { half: true, showIf: (d) => d.hdr }),
        f("hdr_university", "select", "HDR awarded by", "HDR délivrée par", { options: "universities", showIf: (d) => d.hdr }),
        f("topics", "multi", "Topics", "Thématiques", { required: true, options: "topics" }),
        f("projects", "multi", "Projects", "Projets", { options: "projects", help: projectHelp }),
        f("jury_available", "check", "Happy to be asked to sit on PhD/HDR juries", "D'accord pour être sollicité·e pour des jurys", {}),
        f("defence_languages", "multi", "Defence languages", "Langues de soutenance", { options: "languages" }),
        f("links.website", "url", "Personal website", "Site personnel", { half: true }),
        f("links.profile", "url", "Lab / institute profile page", "Page sur le site du labo", { half: true }),
        f("links.team", "url", "Team website (if not listed on the lab)", "Site de l'équipe (s'il n'est pas sur la fiche du labo)", { half: true }),
        f("links.orcid", "url", "ORCID URL", "URL ORCID", { half: true }),
        f("links.ads", "url", "ADS library / author query", "Bibliothèque ou requête ADS", { half: true }),
        f("_gdpr", "note", TXT.gdpr_title, TXT.gdpr_title, { html: TXT.gdpr_note, heading: true }),
        f("submitted_by", "select", TXT.gdpr_who, TXT.gdpr_who, { required: true, options: "submitters" }),
        f("consent", "check", TXT.gdpr_consent, TXT.gdpr_consent, { mustCheck: true, cls: "consent" }),
      ],
      // Sensible defaults when a lab is picked
      onChange(key, d, form) {
        if (key !== "institute") return;
        const inst = I.institutes[d.institute];
        if (!inst) return;
        const uni = (inst.parents || []).find((o) => (I.organisations[o] || {}).type === "university");
        if (uni && !d.university) setValue(form, "university", uni);
        if ((!d.doctoral_schools || !d.doctoral_schools.length) && inst.doctoral_schools) setValue(form, "doctoral_schools", inst.doctoral_schools);
      },
    },
    institute: {
      existing: () => opt.institutes,
      get: (id) => I.institutes[id],
      makeId: (d) => slug(d.short || d.name || ""),
      label: (d) => d.short || d.name || "",
      fields: [
        f("short", "text", "Acronym", "Sigle", { required: true, half: true }),
        f("name", "text", "Full name", "Nom complet", { required: true, half: true }),
        f("parents", "multi", "Parent organisations", "Tutelles", { options: "organisations" }),
        f("doctoral_schools", "multi", "Doctoral schools", "Écoles doctorales", { options: "doctoral_schools" }),
        f("city", "text", "City", "Ville", { required: true, half: true }),
        f("region", "select", "Region", "Région", { required: true, options: "regions", half: true }),
        f("lat", "number", "Latitude", "Latitude", { half: true, step: "any" }),
        f("lon", "number", "Longitude", "Longitude", { half: true, step: "any" }),
        f("url", "url", "Website", "Site web", { required: true }),
        f("teams", "textarea", "Teams (one per line: name | website)", "Équipes (une par ligne : nom | site web)", { teams: true,
          placeholder: "CosmoStat | https://www.cosmostat.org/\nLCEG | https://irfu.cea.fr/en/dap/cosmology-and-galaxy-evolution" }),
        f("topics", "multi", "Topics", "Thématiques", { options: "topics" }),
        f("projects", "multi", "Projects", "Projets", { options: "projects", help: projectHelp }),
        f("description.en", "textarea", "Description (English)", "Description (anglais)", { half: true }),
        f("description.fr", "textarea", "Description (French)", "Description (français)", { half: true }),
      ],
    },
    event: {
      existing: () => [...D.events].sort((a, b) => String(b.start).localeCompare(a.start))
        .map((e) => [e.id, `${String(e.start).slice(0, 10)} · ${(e.title || {})[L] || (e.title || {}).en}`]),
      get: (id) => D.events.find((e) => e.id === id),
      makeId: (d) => slug(`${(d.title && d.title.en) || (isIndico(d) ? "indico-" + (d.url.match(/event\/(\d+)/) || [])[1] : "")} ${(d.start || "").slice(0, 10)}`),
      label: (d) => (d.title && d.title.en) || d.url || "",
      intro: TXT.indico_hint,
      fields: [
        f("url", "url", "Event page (e.g. Indico)", "Page de l'événement (ex. Indico)", {}),
        f("type", "select", "Type", "Type", { required: true, options: "event_types", half: true }),
        f("region", "select", "Region", "Région", { options: "regions", half: true }),
        f("title.en", "text", "Title (English)", "Titre (anglais)", { requiredIf: (d) => !isIndico(d), half: true }),
        f("title.fr", "text", "Title (French)", "Titre (français)", { half: true }),
        f("start", "datetime", "Start (Paris time)", "Début (heure de Paris)", { requiredIf: (d) => !isIndico(d), half: true }),
        f("end", "datetime", "End", "Fin", { half: true }),
        f("repeat.every", "select", "Repeats (journal clubs, seminar series)", "Répétition (clubs de lecture, séries de séminaires)", { options: "repeat", half: true,
          help: { en: "For a series, give the date and times of the first session above.", fr: "Pour une série, indiquez ci-dessus la date et l'heure de la première séance." } }),
        f("repeat.until", "date", "Repeats until (optional)", "Jusqu'au (facultatif)", { half: true, showIf: (d) => d.repeat && d.repeat.every }),
        f("repeat.skip", "text", "Cancelled sessions (dates, comma-separated)", "Séances annulées (dates, séparées par des virgules)", { list: true, placeholder: "2026-12-24, 2026-12-31", showIf: (d) => d.repeat && d.repeat.every }),
        f("location", "text", "Location", "Lieu", { half: true }),
        f("institute", "select", "Host lab (optional)", "Labo d'accueil (facultatif)", { options: "institutes", half: true }),
        f("slack_channel", "text", "Slack channel (optional)", "Canal Slack (facultatif)", { half: true, slack: true, placeholder: "events-idf" }),
        f("topics", "multi", "Topics", "Thématiques", { options: "topics" }),
        f("projects", "multi", "Projects", "Projets", { options: "projects", help: projectHelp }),
        f("description.en", "textarea", "Description (English)", "Description (anglais)", { half: true }),
        f("description.fr", "textarea", "Description (French)", "Description (français)", { half: true }),
      ],
    },
    project: {
      existing: () => [...D.projects].sort((a, b) => a.name.localeCompare(b.name)).map((x) => [x.id, x.name]),
      get: (id) => I.projects[id],
      makeId: (d) => slug(d.name || ""),
      label: (d) => d.name || "",
      intro: TXT.project_hint,
      fields: [
        f("name", "text", "Name (as usually written, e.g. Euclid, Rubin / LSST)", "Nom (tel qu'il s'écrit, ex. Euclid, Rubin / LSST)", { required: true, half: true }),
        f("url", "url", "Official website", "Site officiel", { half: true }),
      ],
    },
    funding: {
      existing: () => D.funding.map((x) => [x.id, x.name]),
      get: (id) => D.funding.find((x) => x.id === id),
      makeId: (d) => slug(d.name || ""),
      label: (d) => d.name || "",
      fields: [
        f("name", "text", "Scheme name", "Nom du dispositif", { required: true }),
        f("scope", "select", "Scope", "Périmètre", { required: true, options: "scopes", half: true }),
        f("url", "url", "Official website", "Site officiel", { half: true }),
        f("stages", "multi", "Career stages", "Étapes de carrière", { options: "stages", required: true }),
        f("holders", "multi", "People who can share advice (with their agreement)", "Personnes pouvant partager leur expérience (avec leur accord)", { options: "people" }),
        f("timing.en", "textarea", "Typical timing (English)", "Calendrier type (anglais)", { half: true }),
        f("timing.fr", "textarea", "Typical timing (French)", "Calendrier type (français)", { half: true }),
        f("description.en", "textarea", "Description (English)", "Description (anglais)", { half: true }),
        f("description.fr", "textarea", "Description (French)", "Description (français)", { half: true }),
      ],
    },
  };

  // --------------------------------------------------------------- helpers
  function slug(s) {
    return FC.norm(s).replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  const getPath = (o, k) => k.split(".").reduce((x, p) => (x == null ? undefined : x[p]), o);
  function setPath(o, k, v) {
    const ps = k.split("."); let x = o;
    ps.slice(0, -1).forEach((p) => { x = x[p] = x[p] || {}; });
    x[ps[ps.length - 1]] = v;
  }
  const isEmpty = (v) => v == null || v === "" || (Array.isArray(v) && v.length === 0) || v === false;

  // Minimal YAML emitter (strings JSON-quoted when needed, flow lists).
  function scalar(v) {
    if (v && typeof v === "object") return `{ ${Object.entries(v).map(([k, x]) => `${k}: ${scalar(x)}`).join(", ")} }`;
    if (typeof v === "boolean" || typeof v === "number") return String(v);
    const s = String(v);
    return /^[\w À-ÿ.,'()\/–-]+$/.test(s) && !/^(true|false|null|yes|no|on|off|[-\d.]+)$/i.test(s) && !/^[\s-]/.test(s) && !/\s$/.test(s)
      ? s : JSON.stringify(s);
  }
  function toYaml(obj, indent = 0) {
    const pad = " ".repeat(indent);
    return Object.entries(obj).filter(([, v]) => !isEmpty(v) || v === false).map(([k, v]) => {
      if (Array.isArray(v)) return `${pad}${k}: [${v.map(scalar).join(", ")}]`;
      if (v && typeof v === "object") {
        const inner = toYaml(v, indent + 2);
        return inner ? `${pad}${k}:\n${inner}` : "";
      }
      return `${pad}${k}: ${scalar(v)}`;
    }).filter(Boolean).join("\n");
  }
  function changeYaml(c) {
    const head = `- kind: ${c.kind}\n  action: ${c.action}\n  id: ${scalar(c.id)}`;
    const data = c.data && Object.keys(c.data).length ? `\n  data:\n${toYaml(c.data, 4)}` : "";
    return head + data;
  }

  // ------------------------------------------------------------- rendering
  const form = $(".propose-form", root);
  const fieldsEl = $(".propose-fields", form);
  const preview = $(".yaml-preview", root);
  let kind = (location.hash.slice(1) in SCHEMAS) ? location.hash.slice(1) : "person";

  function fieldHtml(fd) {
    const id = `f-${fd.key.replace(/\./g, "-")}`;
    const req = fd.required ? ` <span class="req" title="${esc(TXT.required)}">*</span>` : "";
    const help = fd.help ? `<small class="field-help">${esc(fd.help[FC.lang] || fd.help.en)}</small>` : "";
    const wrap = (inner, cls = "") => `<div class="pf ${fd.half ? "half" : "full"} ${cls}" data-key="${fd.key}">${inner}${help}</div>`;
    switch (fd.type) {
      case "note":
        return wrap(fd.heading
          ? `<h4 class="form-section">${esc(fd.label)}</h4><p class="form-intro">${fd.html}</p>`
          : `<p class="form-intro">${esc(fd.label)}</p>`);
      case "select":
        return wrap(`<label class="field" for="${id}"><span>${esc(fd.label)}${req}</span>
          <select id="${id}" name="${fd.key}"><option value="">${esc(TXT.choose)}</option>
          ${opt[fd.options].map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("")}</select></label>`);
      case "multi":
        return wrap(`<fieldset class="field multi"><legend>${esc(fd.label)}${req}</legend><div class="multi-options">
          ${opt[fd.options].map(([v, l]) => `<label class="pill"><input type="checkbox" name="${fd.key}" value="${esc(v)}"><span>${esc(l)}</span></label>`).join("")}
          </div></fieldset>`);
      case "check":
        return wrap(`<label class="check${fd.cls ? " " + fd.cls : ""}"><input type="checkbox" id="${id}" name="${fd.key}" value="true"> <span>${esc(fd.label)}${fd.mustCheck ? ' <span class="req">*</span>' : ""}</span></label>`);
      case "textarea":
        return wrap(`<label class="field" for="${id}"><span>${esc(fd.label)}${req}</span><textarea id="${id}" name="${fd.key}" rows="3"${fd.placeholder ? ` placeholder="${esc(fd.placeholder)}"` : ""}></textarea></label>`);
      default: {
        const type = { url: "url", number: "number", datetime: "datetime-local", date: "date" }[fd.type] || "text";
        const extra = fd.placeholder ? ` placeholder="${esc(fd.placeholder)}"` : fd.type === "url" ? ' placeholder="https://"' : fd.step ? ` step="${fd.step}"` : "";
        return wrap(`<label class="field" for="${id}"><span>${esc(fd.label)}${req}</span><input id="${id}" type="${type}" name="${fd.key}"${extra}></label>`);
      }
    }
  }

  function renderForm() {
    const S = SCHEMAS[kind];
    $$(".tabs [data-kind]", root).forEach((b) => b.setAttribute("aria-selected", String(b.dataset.kind === kind)));
    const act = form.elements._action;
    act.innerHTML = ["add", "update", "delete"].map((a) => `<option value="${a}">${esc(TXT[a])}</option>`).join("");
    const ex = form.elements._existing;
    ex.innerHTML = `<option value="">${esc(TXT.choose)}</option>` + S.existing().map(([v, l]) => `<option value="${esc(v)}">${esc(l)}</option>`).join("");
    fieldsEl.innerHTML = (S.intro ? `<p class="form-intro">${esc(S.intro)}</p>` : "") + S.fields.map(fieldHtml).join("");
    form.elements._notes.value = "";
    syncAction();
  }

  function setValue(frm, key, v) {
    const els = $$(`[name="${key}"]`, frm);
    els.forEach((el) => {
      if (el.type === "checkbox" && els.length > 1) el.checked = Array.isArray(v) && v.includes(el.value);
      else if (el.type === "checkbox") el.checked = !!v;
      else if (el.type === "datetime-local") el.value = v ? String(v).replace(" ", "T").slice(0, 16) : "";
      else if (el.type === "date") el.value = v ? String(v).slice(0, 10) : "";
      else if (Array.isArray(v) && v.length && typeof v[0] === "object") el.value = v.map((x) => x.url ? `${x.name} | ${x.url}` : x.name).join("\n");
      else el.value = v == null ? "" : v;
    });
  }

  function readData() {
    const d = {};
    SCHEMAS[kind].fields.forEach((fd) => {
      if (fd.type === "note") return;
      const els = $$(`[name="${fd.key}"]`, form);
      let v;
      if (fd.type === "multi") v = els.filter((e) => e.checked).map((e) => e.value);
      else if (fd.type === "check") v = els[0].checked;
      else if (fd.type === "number") v = els[0].value === "" ? "" : Number(els[0].value);
      else if (fd.type === "datetime") v = els[0].value ? els[0].value.replace("T", " ") : "";
      else if (fd.list) v = els[0].value.split(/[,;\s]+/).map((x) => x.trim()).filter(Boolean);
      else if (fd.teams) v = els[0].value.split("\n").map((l) => l.split("|").map((x) => x.trim()))
        .filter(([n]) => n).map(([name, url]) => (url ? { name, url } : { name }));
      else if (fd.slack) v = els[0].value.trim().replace(/^#/, "").toLowerCase();
      else v = els[0].value.trim();
      setPath(d, fd.key, v);
    });
    // Values of fields hidden by showIf (e.g. contract dates of a permanent post) are not sent
    SCHEMAS[kind].fields.forEach((fd) => { if (fd.showIf && fd.type !== "note" && !fd.showIf(d)) setPath(d, fd.key, ""); });
    return d;
  }

  // keepFalse: on updates an explicit false switches a checkbox off; on additions it is just noise
  function prune(o, keepFalse) {
    Object.keys(o).forEach((k) => {
      if (o[k] && typeof o[k] === "object" && !Array.isArray(o[k])) { prune(o[k], keepFalse); if (!Object.keys(o[k]).length) delete o[k]; }
      else if (isEmpty(o[k]) && !(keepFalse && o[k] === false)) delete o[k];
    });
    return o;
  }

  function current() {
    const S = SCHEMAS[kind];
    const action = form.elements._action.value;
    const existing = form.elements._existing.value;
    const data = readData();
    const id = action === "add" ? S.makeId(data) : existing;
    const c = { kind, action, id, data: action === "delete" ? {} : prune(JSON.parse(JSON.stringify(data)), action === "update") };
    // Booleans: keep explicit false for checkboxes on update so they can be switched off
    if (action === "update") SCHEMAS[kind].fields.filter((fd) => fd.type === "check").forEach((fd) => setPath(c.data, fd.key, getPath(data, fd.key)));
    return { c, data, label: action === "add" ? S.label(data) : (S.existing().find(([v]) => v === existing) || [, existing])[1] };
  }

  function validate() {
    const S = SCHEMAS[kind];
    const { c, data } = current();
    const errs = [];
    if (c.action !== "add" && !c.id) errs.push(TXT.err_choose);
    if (c.action !== "delete") {
      S.fields.forEach((fd) => {
        const v = getPath(data, fd.key);
        if (fd.type === "note") return;
        const needed = fd.required || (fd.requiredUnless && isEmpty(getPath(data, fd.requiredUnless))) || (fd.requiredIf && fd.requiredIf(data));
        if (needed && isEmpty(v) && fd.type !== "check") errs.push(`${TXT.err_required}: ${fd.label}`);
        if (fd.type === "url" && v && !/^https?:\/\//.test(v)) errs.push(`${fd.label} ${TXT.err_url}`);
        if (fd.teams && Array.isArray(v) && v.some((x) => x.url && !/^https?:\/\//.test(x.url))) errs.push(`${fd.label} ${TXT.err_url}`);
        if (fd.mustCheck && !v) errs.push(TXT.err_consent);
      });
      if (c.action === "add" && c.id && S.get(c.id)) errs.push(`${c.id} ${TXT.err_exists}`);
      if (data.contract_start && data.contract_end && data.contract_end < data.contract_start) errs.push(TXT.err_dates);
    }
    return errs;
  }

  function updateVisibility() {
    const d = readData();
    SCHEMAS[kind].fields.forEach((fd) => {
      if (!fd.showIf) return;
      const el = $(`.pf[data-key="${fd.key}"]`, form);
      if (el) el.hidden = !fd.showIf(d);
    });
  }

  function refreshPreview() {
    updateVisibility();
    const { c } = current();
    preview.textContent = changeYaml(c);
  }

  function syncAction() {
    const action = form.elements._action.value;
    $("[data-existing]", form).hidden = action === "add";
    fieldsEl.hidden = action === "delete";
    refreshPreview();
  }

  function loadExisting() {
    const S = SCHEMAS[kind];
    const item = S.get(form.elements._existing.value);
    S.fields.forEach((fd) => setValue(form, fd.key, item ? getPath(item, fd.key) : ""));
    refreshPreview();
  }

  // --------------------------------------------------------------- pending
  const KEY = "fc-pending";
  const pending = {
    get() { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (e) { return []; } },
    set(list) { localStorage.setItem(KEY, JSON.stringify(list)); renderPending(); },
  };
  function renderPending() {
    const list = pending.get();
    bar.hidden = list.length === 0;
    document.body.classList.toggle("has-pending", list.length > 0);
    $(".pending-count", bar).textContent = `${list.length} ${TXT.pending}`;
    $(".pending-list", bar).innerHTML = list.map((p, i) =>
      `<li><span class="badge">${esc(TXT["kind_" + p.c.kind])}</span> ${esc(TXT["title_" + p.c.action])}: ${esc(p.label || p.c.id)}
       <button type="button" class="btn-link" data-remove-pending="${i}">${esc(TXT.remove)}</button></li>`).join("");
  }
  function requestBody(list) {
    return list.map((p) => changeYaml(p.c)).join("\n");
  }
  function requestNotes(list) {
    return list.map((p) => p.notes ? `- ${p.c.kind} ${p.c.id}: ${p.notes}` : "").filter(Boolean).join("\n");
  }
  function requestTitle(list) {
    if (list.length === 1) return `[submission] ${TXT["title_" + list[0].c.action]} ${list[0].c.kind}: ${list[0].label || list[0].c.id}`;
    return `[submission] ${list.length} changes`;
  }

  // ---------------------------------------------------------------- events
  $(".tabs", root).addEventListener("click", (e) => {
    const b = e.target.closest("[data-kind]");
    if (!b) return;
    kind = b.dataset.kind; history.replaceState(null, "", "#" + kind); renderForm();
  });
  form.addEventListener("change", (e) => {
    if (e.target.name === "_action") { syncAction(); return; }
    if (e.target.name === "_existing") { loadExisting(); return; }
    const S = SCHEMAS[kind];
    if (S.onChange) S.onChange(e.target.name, readData(), form);
    refreshPreview();
  });
  form.addEventListener("input", refreshPreview);
  $("[data-reset-form]", form).addEventListener("click", renderForm);
  $("[data-queue]", form).addEventListener("click", (e) => {
    const errs = validate();
    const box = $(".form-errors", form);
    box.hidden = !errs.length;
    box.innerHTML = errs.map(esc).join("<br>");
    if (errs.length) return;
    const { c, label } = current();
    pending.set(pending.get().filter((p) => !(p.c.kind === c.kind && p.c.id === c.id)).concat([{ c, label, notes: form.elements._notes.value.trim() }]));
    e.target.textContent = TXT.queued;
    setTimeout(() => { e.target.textContent = TXT.queue; }, 1600);
    renderForm();
  });
  bar.addEventListener("click", async (e) => {
    const rm = e.target.closest("[data-remove-pending]");
    if (rm) { const l = pending.get(); l.splice(+rm.dataset.removePending, 1); pending.set(l); return; }
    const list = pending.get();
    if (e.target.matches("[data-clear-pending]")) { pending.set([]); return; }
    const body = requestBody(list), notes = requestNotes(list);
    if (e.target.matches("[data-copy-pending]")) {
      await navigator.clipboard.writeText("```yaml\n" + body + "\n```" + (notes ? "\n\n" + notes : ""));
      e.target.textContent = TXT.copied; setTimeout(() => { e.target.textContent = TXT.copy; }, 1500);
      return;
    }
    if (e.target.matches("[data-submit]")) {
      const q = new URLSearchParams({ template: "submission.yml", title: requestTitle(list), changes: body });
      if (notes) q.set("notes", notes);
      let url = `${D.pages.repo}/issues/new?${q.toString()}`;
      if (url.length > 7500) {
        await navigator.clipboard.writeText(body);
        alert(TXT.too_long);
        url = `${D.pages.repo}/issues/new?${new URLSearchParams({ template: "submission.yml", title: requestTitle(list) })}`;
      }
      window.open(url, "_blank", "noopener");
    }
  });

  // Deep links: #person, #institute, #event, #funding
  window.addEventListener("hashchange", () => {
    const k = location.hash.slice(1);
    if (k in SCHEMAS && k !== kind) { kind = k; renderForm(); }
  });
  renderForm();
  renderPending();
})();

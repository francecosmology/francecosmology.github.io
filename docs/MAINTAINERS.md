# France Cosmology website: maintainer guide

Bilingual (EN/FR) community site for the France Cosmology network, built with Jekyll 4 and deployed to GitHub Pages through GitHub Actions.

> **Status: local prototype.** People and events are fictional samples (`sample: true`), and institute details are drafts (`verified: false`). Set `show_sample_banner: false` in `_config.yml` once real data is in.

## Run locally

```bash
bundle config set --local path vendor/bundle   # once
bundle install                                 # once
bundle exec jekyll serve                       # → http://127.0.0.1:4000
```

## How content is organised

Nearly all content lives in **data files**. Pages are thin wrappers around includes that render those files.

| What | Where | Notes |
|---|---|---|
| Institutes & labs | `_data/institutes.yml` | `lat`/`lon` for the map; `parents`, `doctoral_schools`, `topics`, `projects` use ids below |
| People (directory) | `_data/people/<firstname-lastname>.yml` | One file per person = no merge conflicts; opt-in only |
| Organisations | `_data/organisations.yml` | CNRS, CEA, universities… with URLs; `type: university` drives jury checks |
| Doctoral schools | `_data/doctoral_schools.yml` | Number, name, co-accrediting universities, URL |
| Regions | `_data/regions.yml` | Options in the proposal forms |
| Topics vocabulary | `_data/topics.yml` | Labels in EN + FR; used by filters |
| Projects / surveys | `_data/projects.yml` | |
| Positions | `_data/positions.yml` | `rank_a` drives the PhD-jury checks |
| Funding schemes | `_data/funding.yml` | `stages` for filters, `holders` = directory ids |
| Events | `_data/events.yml` | Also produces `/events.ics`; recurring series use `repeat: {every, until, skip}` (see the file header) |
| Resources | `_data/resources.yml` | Grouped sections; `page:` links to an internal page |
| UI strings | `_data/i18n.yml` | Every label used by layouts and JS, in `en` and `fr` |
| Navigation | `_data/nav.yml` | List of page `ref`s |
| Legal pages | `en/legal.md`, `en/privacy.md`, `en/code-of-conduct.md` (+ `fr/`) | Linked from the footer; `CODE_OF_CONDUCT.md` is the repo copy |

Bilingual text in data files uses `{en: …, fr: …}`.

## Temporary contracts (hiding stale profiles)

People in positions with `permanent: false` in `_data/positions.yml` (PhD, postdoc, CDD, ATER) must give `contract_start` and `contract_end`. The dates are **never displayed**. A profile is hidden everywhere (directory, jury builder, counts, funding contacts) once `contract_end + contract_grace_days` (`_config.yml`, default 30) has passed, until the person updates it on the "Add or update info" page.

- The browser applies the rule with the visitor's clock. Build-time counts are refreshed by a **daily scheduled rebuild** (`pages.yml`).
- `scripts/contract_report.py` lists profiles ending soon or hidden. `.github/workflows/contracts.yml` posts it weekly to a tracking issue, so maintainers can nudge people on Slack.
- Validation rejects temporary entries without dates, or with an end date before the start date.

## Bilingual pages

Each page exists twice, in `en/` and `fr/`, linked by a shared `ref:` in the front matter. The language switch, `hreflang` tags and nav all use `ref`, so French pages can have French URLs (`/fr/annuaire/` ↔ `/en/directory/`). The root `/` redirects according to the browser language.

To add a page: create `en/foo.md` and `fr/foo.md` with the same `ref: foo`, then add `foo` to `_data/nav.yml` if it should appear in the menu.

## Branding

Colours come from the logo (`assets/img/logo-wordmark-dark.png`, icon in `assets/img/`): navy `#0B0D21`, coral `#FF7A59`, lavender `#A78BFA`, cyan `#5CE1E6`, white `#F4F1FF`. Headings use **Space Grotesk**, self-hosted in `assets/fonts/` (SIL OFL), so no third-party font requests. The header logo (`_includes/logo.svg`) and favicon are SVG redraws of the icon.

**Animated logo.** `_includes/logo-animated.svg` (also `assets/img/logo-animated.svg`) animates the icon with CSS only: the lavender ring orbits inside the coral ring, the cyan ring and the dot orbit inside the lavender ring, and each ring breathes about its tangent point, so the rings always stay tangent. `--fc-period` sets the tempo; motion stops for visitors who prefer reduced motion. `assets/img/logo-animated.gif` (480 px, 20 s loop) and `logo-animated-240.gif` are exports for Slack and slides, recorded frame by frame in headless Chrome.

## Interactive bits (plain JS, no build step)

- `assets/js/institutes.js`: Leaflet map (OpenStreetMap tiles) and card filters
- `assets/js/directory.js`: directory filters, with URL parameters (`?topic=cmb&hdr=1&institute=iap`)
- `assets/js/jury.js`: PhD **and** HDR jury builder. "External" is computed from doctoral schools and universities (selection stored in `localStorage` only)
- `assets/js/propose.js`: the **Add or update info** page (`/en/propose/`, see below)
- `assets/js/events.js`: upcoming/past split using the visitor's clock, localised month names
- `assets/js/funding.js`: career-stage filter

Pages with `data: true` in their front matter get all directory data embedded as `window.FC.data`.

## Contributions: website → issue → pull request

```
"Add or update info" page (forms, dropdowns from _data) no secrets in the page
   └─ "Submit on GitHub" opens a pre-filled issue        template: submission.yml (label: submission)
        └─ .github/workflows/submission.yml               runs scripts/apply_submission.py
             ├─ parses & validates the YAML (safe loader, known fields only)
             ├─ fetches missing event details from Indico (if the event page is an Indico link)
             ├─ edits _data/… (round-trip YAML: comments and order kept)
             ├─ runs scripts/validate_data.py
             └─ opens/updates a PR "Closes #N" and comments on the issue (or explains what to fix)
```

- Contributors need a (free) GitHub account. Without one they can use "Copy as text" and send it to a maintainer.
- Several changes can be queued and sent as one request, and so as one PR.
- **Update** replaces every form field of the entry (the form is pre-filled with the current values). Hand-set fields such as `sample`, `verified` and `consent_date` are kept.
- Editing the issue re-runs the bot and updates the same PR branch.
- `scripts/validate_data.py` also runs on every PR (`.github/workflows/validate.yml`).
- **Every change is reviewed by a maintainer** before merging (see the review checklist in each bot PR). For people, the bot requires the GDPR consent box and records `consent_date`; submissions made *on behalf of* someone are flagged in the PR so the maintainer confirms with the person first.
- Ideas for new content go through the **idea** issue form (`.github/ISSUE_TEMPLATE/idea.yml`, label `idea`).
- **Projects** can be proposed like everything else (Project tab); a project queued in the same request can be used straight away by people, labs and events.
- **People outside France** use `institute: external` with `affiliation`, `country` and optional `affiliation_url`, and a `*-abroad` position (or postdoc/PhD). They always count as external in jury checks, show under region "International", and get their own card colour.
- **Light/dark mode** follows the system setting; the header toggle overrides it and remembers the choice in `localStorage` (`fc-theme`), applied in `_includes/head.html` before first paint. Dark styles go through the `dark-vars` / `dark` mixins in `main.scss`.
- **Calendar button** (`_includes/calendar-menu.html`, home and events pages): subscribe (webcal), Google Calendar, download or copy the `/events.ics` link. Feed URLs use `site.url`, so in a local preview they point at localhost.
- **External links** open in a new tab (done once in `assets/js/common.js`, so content and data files need no `target` attributes).
- When adding a field, update **both** `assets/js/propose.js` (form) and `scripts/fc_data.py` (`FIELDS`).

Test locally:

```bash
python -m venv .venv && .venv/bin/pip install "ruamel.yaml==0.18.*" ruamel.yaml.clib
.venv/bin/python scripts/validate_data.py
.venv/bin/python scripts/apply_submission.py --body-file issue.md --issue 1   # edits _data/ in place
```

## Deploying (when ready)

1. Push to `main` on `francecosmology/francecosmology.github.io`.
2. Settings → Pages → Source: **GitHub Actions** (the workflow is `.github/workflows/pages.yml`).
3. Settings → Actions → General → Workflow permissions: allow **"GitHub Actions to create and approve pull requests"**.
4. Create the labels `submission` (used by the issue form and the bot) and `idea`.
5. Protect `main` (require a review) so that bot PRs are always checked by a maintainer.
6. Note: PRs opened by the bot with `GITHUB_TOKEN` don't trigger other workflows, so the bot validates the data itself. To also run `validate.yml` on them, use a GitHub App token in `submission.yml`. Until then, **don't make "Validate" a required status check** on `main`: it never runs on bot PRs, so they could never be merged.
7. GitHub pauses scheduled workflows (daily rebuild, weekly contract report) in a public repo after 60 days without commits. If the repo goes quiet, re-enable them from the Actions tab.

## Testing on a fork

The Pages workflow builds for whichever repository it runs in (`_config.ci.yml` is generated with that repo's Pages address, sub-path and URL), so a fork works without editing `_config.yml`: links point at the fork's sub-path, and "Submit on GitHub" opens issues, and the bot opens pull requests, in the fork.

GitHub disables several things on forks. In the fork:

1. **Actions** tab → enable workflows.
2. **Settings → General → Features**: tick **Issues**.
3. **Settings → Pages → Source**: **GitHub Actions**.
4. **Settings → Actions → General → Workflow permissions**: *Read and write*, and tick *Allow GitHub Actions to create and approve pull requests*.
5. **Issues → Labels**: create `submission` and `idea` (the issue forms only apply labels that exist).
6. **Actions → Deploy site → Run workflow**. The site appears at `https://<account>.github.io/francecosmology.github.io/`.

Then try the flow end to end: *Add or update info* → queue a change → *Submit on GitHub* → the bot comments on the issue and opens a PR in the fork. Scheduled workflows (daily rebuild, weekly contracts report) don't run on forks unless enabled in the Actions tab.

## Before going public: checklist

- [ ] Verify every institute (name, URL, coordinates, topics, projects), ideally with someone in each lab
- [ ] Replace the sample people and events; set `show_sample_banner: false`
- [ ] Review the privacy notice (`en/privacy.md`, `fr/privacy.md`), e.g. with a DPO
- [ ] Check the PhD- and HDR-jury rule summaries against the current arrêtés (25 May 2016; 23 Nov 1988)
- [ ] Check doctoral-school links, co-accreditations and the lab → doctoral-school mapping
- [ ] Have the "Careers" page reread by someone who sits on hiring committees
- [ ] Confirm funding timings and URLs
- [ ] Fill in the legal notice (`en/legal.md`, `fr/legal.md`): publication director and a contact address; confirm the licences (CC BY 4.0 for content, MIT for code) and add a `LICENSE` file
- [ ] Add the same contact address to the code of conduct and the privacy notice
- [ ] Decide on a Slack invitation link (the current link only works for existing members)

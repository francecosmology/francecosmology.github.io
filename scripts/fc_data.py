"""Shared schema, loading and validation for the France Cosmology data files.

Used by:
  scripts/validate_data.py   (CI on every pull request)
  scripts/apply_submission.py (turns a website submission issue into file changes)

Keep FIELDS in sync with the forms in assets/js/propose.js.
"""
from __future__ import annotations

import datetime
import re
from pathlib import Path

from ruamel.yaml import YAML

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "_data"

yaml = YAML()                      # round-trip: keeps comments and order
yaml.preserve_quotes = True
yaml.indent(mapping=2, sequence=2, offset=0)
yaml.width = 4096
_ignore_aliases = yaml.representer.ignore_aliases
# The same date used twice (consent_date, updated) must not become a &id001 / *id001 anchor
yaml.representer.ignore_aliases = lambda data: isinstance(data, datetime.date) or _ignore_aliases(data)


def restyle(text: str, original: str) -> str:
    """Make ruamel's output follow the hand-written style of the original file,
    so a submission only shows the lines it really changes:
    - flow mappings written as `{ a: 1, b: 2 }` (spaces inside the braces)
    - one blank line between top-level `- id:` entries, if the file uses them."""
    if "{ " in original:
        text = re.sub(r"(?<=[:\-] )\{(?! )([^{}\n]*?)(?<! )\}(?=\s*(?:#.*)?$)", r"{ \1 }", text, flags=re.M)
    if re.search(r"\n\n- id: ", original):
        text = re.sub(r"\n+(?=- id: )", "\n\n", text)
    return text

ID_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,79}$")
URL_RE = re.compile(r"^https?://[^\s<>\"']+$")
DATETIME_RE = re.compile(r"^\d{4}-\d{2}-\d{2}( \d{2}:\d{2})?$")
DATE_RE = re.compile(r"^\d{4}-\d{2}-\d{2}$")
SLACK_RE = re.compile(r"^[a-z0-9][a-z0-9_-]{0,79}$")
INDICO_RE = re.compile(r"^https://(indico\.[a-z0-9.-]+)/event/(\d+)/?")
EXTERNAL = "external"           # person.institute value for labs outside France

# type: str | text (long) | int | float | bool | url | date | datetime | ref:<vocab> | refs:<vocab> | i18n (en/fr)
FIELDS = {
    "person": {
        "first_name": "str!", "last_name": "str!", "position": "ref:positions!", "institute": "ref:person_institutes!",
        "affiliation": "str", "country": "str", "affiliation_url": "url",
        "contract_start": "date", "contract_end": "date",
        "team": "str", "university": "ref:universities", "doctoral_schools": "refs:doctoral_schools",
        "hdr": "bool", "hdr_year": "int", "hdr_university": "ref:universities",
        "topics": "refs:topics!", "projects": "refs:projects", "jury_available": "bool",
        "defence_languages": "refs:languages", "links.website": "url", "links.profile": "url", "links.team": "url",
        "links.orcid": "url", "links.ads": "url",
        # Submission-only (not stored): explicit GDPR consent and who submitted
        "consent": "bool", "submitted_by": "ref:submitters",
    },
    "institute": {
        "short": "str!", "name": "str!", "parents": "refs:organisations", "doctoral_schools": "refs:doctoral_schools",
        "city": "str!", "region": "ref:regions!", "lat": "float", "lon": "float", "url": "url!", "teams": "teams",
        "topics": "refs:topics", "projects": "refs:projects", "description.en": "text", "description.fr": "text",
    },
    "event": {
        "type": "ref:event_types!", "region": "ref:regions", "title.en": "str", "title.fr": "str",
        "start": "datetime", "end": "datetime",
        "repeat.every": "ref:repeat", "repeat.until": "date", "repeat.skip": "dates", "location": "str", "institute": "ref:institutes", "url": "url",
        "slack_channel": "slack", "topics": "refs:topics", "projects": "refs:projects",
        "description.en": "text", "description.fr": "text",
    },
    "project": {
        "name": "str!", "url": "url",
    },
    "funding": {
        "name": "str!", "scope": "ref:scopes!", "url": "url", "stages": "refs:stages!", "holders": "refs:people",
        "timing.en": "text", "timing.fr": "text", "description.en": "text", "description.fr": "text",
    },
}
# Keys a maintainer may set by hand that submissions never touch.
PROTECTED = {"sample", "verified", "consent_date", "id"}
MAX_STR, MAX_TEXT = 200, 2000


def load(name):
    with open(DATA / f"{name}.yml", encoding="utf-8") as fh:
        return yaml.load(fh) or []


def load_people():
    out = {}
    for f in sorted((DATA / "people").glob("*.yml")):
        with open(f, encoding="utf-8") as fh:
            out[f.stem] = yaml.load(fh) or {}
    return out


def vocab():
    """All controlled vocabularies, as sets of ids."""
    ids = lambda lst: {x["id"] for x in lst}
    orgs = load("organisations")
    positions = load("positions")
    return {
        "positions": ids(positions),
        "temporary_positions": {p["id"] for p in positions if not p.get("permanent")},
        "institutes": ids(load("institutes")),
        "person_institutes": ids(load("institutes")) | {EXTERNAL},
        "organisations": ids(orgs),
        "universities": {o["id"] for o in orgs if o.get("type") == "university"},
        "doctoral_schools": ids(load("doctoral_schools")),
        "topics": ids(load("topics")),
        "projects": ids(load("projects")),
        "regions": set(load("regions")),
        "people": set(load_people()),
        "languages": {"fr", "en"},
        "submitters": {"self", "on_behalf"},
        "repeat": {"week", "2weeks", "month"},
        "event_types": {"journal-club", "seminar", "workshop", "conference", "school", "other"},
        "scopes": {"national", "european", "mobility"},
        "stages": {"phd", "postdoc", "early", "established", "mobility"},
    }


def get_path(d, key):
    for p in key.split("."):
        if not isinstance(d, dict) or p not in d:
            return None
        d = d[p]
    return d


def check_record(kind, rec, V, where=""):
    """Return a list of human-readable errors for one record."""
    errs = []
    spec = FIELDS[kind]
    allowed_top = {k.split(".")[0] for k in spec} | PROTECTED | {"hdr_year", "updated"}
    for k in rec:
        if k not in allowed_top:
            errs.append(f"{where}unknown field '{k}'")
    for key, typ in spec.items():
        required = typ.endswith("!")
        typ = typ.rstrip("!")
        v = get_path(rec, key)
        if v in (None, "", []):
            if required:
                errs.append(f"{where}missing required field '{key}'")
            continue
        if typ in ("str", "text"):
            if not isinstance(v, str) or len(v) > (MAX_TEXT if typ == "text" else MAX_STR):
                errs.append(f"{where}'{key}' must be text (max {MAX_TEXT if typ == 'text' else MAX_STR} characters)")
        elif typ == "url":
            if not isinstance(v, str) or not URL_RE.match(v):
                errs.append(f"{where}'{key}' must be an http(s) URL")
        elif typ == "bool":
            if not isinstance(v, bool):
                errs.append(f"{where}'{key}' must be true or false")
        elif typ == "int":
            if not isinstance(v, int) or isinstance(v, bool):
                errs.append(f"{where}'{key}' must be a whole number")
        elif typ == "float":
            if not isinstance(v, (int, float)) or isinstance(v, bool):
                errs.append(f"{where}'{key}' must be a number")
        elif typ == "date":
            if not DATE_RE.match(str(v)):
                errs.append(f"{where}'{key}' must be a date like 2027-09-30")
        elif typ == "teams":
            ok = isinstance(v, list) and all(
                isinstance(x, dict) and set(x) <= {"name", "url"} and isinstance(x.get("name"), str) and 0 < len(x["name"]) <= MAX_STR
                and (x.get("url") is None or (isinstance(x["url"], str) and URL_RE.match(x["url"]))) for x in v)
            if not ok:
                errs.append(f"{where}'{key}' must be a list like [{{name: CosmoStat, url: https://…}}]")
        elif typ == "slack":
            if not isinstance(v, str) or not SLACK_RE.match(v):
                errs.append(f"{where}'{key}' must be a Slack channel name like events-idf (lower case, no #)")
        elif typ == "dates":
            if not isinstance(v, list) or not all(DATE_RE.match(str(x)) for x in v):
                errs.append(f"{where}'{key}' must be a list of dates like [2026-12-24, 2026-12-31]")
        elif typ == "datetime":
            if not DATETIME_RE.match(str(v)):
                errs.append(f"{where}'{key}' must look like 2027-01-21 09:30")
        elif typ.startswith("ref:"):
            if v not in V[typ[4:]]:
                errs.append(f"{where}'{key}': unknown value '{v}'")
        elif typ.startswith("refs:"):
            if not isinstance(v, list):
                errs.append(f"{where}'{key}' must be a list")
            else:
                bad = [x for x in v if x not in V[typ[5:]]]
                if bad:
                    errs.append(f"{where}'{key}': unknown value(s) {', '.join(map(str, bad))}")
    if kind == "person" and rec.get("position") in V["temporary_positions"]:
        start, end = rec.get("contract_start"), rec.get("contract_end")
        if not start or not end:
            errs.append(f"{where}temporary position: 'contract_start' and 'contract_end' are required")
        elif str(end) < str(start):
            errs.append(f"{where}'contract_end' is before 'contract_start'")
    if kind == "person" and rec.get("institute") == EXTERNAL:
        for k in ("affiliation", "country"):
            if not rec.get(k):
                errs.append(f"{where}institute outside France: '{k}' is required")
    if kind == "event" and not INDICO_RE.match(str(get_path(rec, "url") or "")):
        for k in ("title.en", "start"):
            if not get_path(rec, k):
                errs.append(f"{where}missing '{k}' (or give an Indico link as the event page)")
    return errs

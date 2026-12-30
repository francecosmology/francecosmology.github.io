#!/usr/bin/env python3
"""Apply a website submission (GitHub issue) to the data files.

The issue body comes from .github/ISSUE_TEMPLATE/submission.yml, filled in by
assets/js/propose.js. It holds a YAML list of changes:

    - kind: person | institute | event | funding
      action: add | update | delete
      id: some-id
      data: { ...fields... }

Usage
    # in GitHub Actions (reads the issue from $GITHUB_EVENT_PATH)
    python scripts/apply_submission.py
    # locally
    python scripts/apply_submission.py --body-file issue.md --issue 12

The issue text is untrusted input: it is parsed with a safe YAML loader, only
known fields are accepted, ids are slugs, and every value is validated before
any file is written. Outputs (for the workflow) go to $GITHUB_OUTPUT, and a
Markdown report to submission-report.md.
"""
from __future__ import annotations

import argparse
import datetime as dt
import io
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

from ruamel.yaml import YAML
from ruamel.yaml.comments import CommentedMap, CommentedSeq
from ruamel.yaml.scalarstring import DoubleQuotedScalarString

from fc_data import DATA, FIELDS, ID_RE, INDICO_RE, check_record, get_path, load, load_people, restyle, vocab, yaml

LIST_FILES = {"project": "projects", "institute": "institutes", "event": "events", "funding": "funding"}
ORDER = ["project", "institute", "person", "event", "funding"]   # projects and labs first, so others can reference them
MAX_CHANGES = 20
REPORT = Path("submission-report.md")
TODAY = dt.date.today()          # a date, so YAML writes 2027-01-15 (unquoted), like the hand-written files


class SubmissionError(Exception):
    pass


def write_yaml(path: Path, data, original: str = "") -> None:
    """Dump with ruamel, then restore the file's hand-written style (see fc_data.restyle)."""
    buf = io.StringIO()
    yaml.dump(data, buf)
    path.write_text(restyle(buf.getvalue(), original), encoding="utf-8")


warnings: list[str] = []       # shown in the PR description for reviewers


# ----------------------------------------------------------------- parsing
def extract_changes(body: str) -> str:
    m = re.search(r"###\s*Changes\s*\n(.*?)(?=\n###\s|\Z)", body, re.S)
    section = m.group(1) if m else body
    fence = re.search(r"```(?:ya?ml)?\s*\n(.*?)```", section, re.S)
    return (fence.group(1) if fence else section).strip()


def parse(body: str) -> list[dict]:
    text = extract_changes(body)
    if not text or text == "_No response_":
        raise SubmissionError("The *Changes* section is empty.")
    try:
        changes = YAML(typ="safe", pure=True).load(text)
    except Exception as exc:  # noqa: BLE001
        raise SubmissionError(f"The *Changes* section is not valid YAML: {exc}") from None
    if not isinstance(changes, list) or not changes:
        raise SubmissionError("The *Changes* section must be a list of changes.")
    if len(changes) > MAX_CHANGES:
        raise SubmissionError(f"At most {MAX_CHANGES} changes per request, please.")
    for i, c in enumerate(changes, 1):
        if not isinstance(c, dict):
            raise SubmissionError(f"Change {i} is not a mapping.")
        if c.get("kind") not in FIELDS:
            raise SubmissionError(f"Change {i}: unknown kind '{c.get('kind')}'.")
        if c.get("action") not in ("add", "update", "delete"):
            raise SubmissionError(f"Change {i}: unknown action '{c.get('action')}'.")
        if not ID_RE.match(str(c.get("id") or "")):
            raise SubmissionError(f"Change {i}: invalid id '{c.get('id')}'.")
        data = c.get("data") or {}
        if not isinstance(data, dict):
            raise SubmissionError(f"Change {i}: 'data' must be a mapping.")
        allowed = set(FIELDS[c["kind"]])
        for key in flatten(data):
            if key not in allowed:
                raise SubmissionError(f"Change {i}: field '{key}' is not accepted for a {c['kind']}.")
        c["data"] = data
    return sorted(changes, key=lambda c: ORDER.index(c["kind"]))


def flatten(d, prefix=""):
    out = {}
    for k, v in d.items():
        key = f"{prefix}{k}"
        if isinstance(v, dict):
            out.update(flatten(v, key + "."))
        else:
            out[key] = v
    return out


def set_path(d, key, value):
    """Set a dotted key; empty values remove it (and any parent left empty)."""
    parts = key.split(".")
    chain = [d]
    for p in parts[:-1]:
        if p not in chain[-1] or not isinstance(chain[-1][p], dict):
            if value in (None, "", []):
                return
            chain[-1][p] = CommentedMap()
        chain.append(chain[-1][p])
    if value in (None, "", []):
        chain[-1].pop(parts[-1], None)
        for parent, p in zip(reversed(chain[:-1]), reversed(parts[:-1])):
            if not parent[p]:
                del parent[p]
    else:
        if isinstance(value, list) and any(isinstance(x, dict) for x in value):
            # Lists of mappings (teams): one "- { name: …, url: … }" per line
            seq = CommentedSeq()
            for x in value:
                # Quote values containing ":" (URLs): "{ url: https://… }" is ambiguous
                # inside braces and strict YAML parsers reject it
                m = CommentedMap((k, DoubleQuotedScalarString(v) if isinstance(v, str) and ":" in v else v)
                                 for k, v in x.items())
                m.fa.set_flow_style()
                seq.append(m)
            seq.fa.set_block_style()
            value = seq
        elif isinstance(value, list):        # match the files' [a, b] style
            seq = CommentedSeq(value)
            seq.fa.set_flow_style()
            value = seq
        chain[-1][parts[-1]] = value


def normalise(kind, data):
    flat = flatten(data)
    for k, v in list(flat.items()):
        if isinstance(v, str):
            v = v.strip()
            if FIELDS[kind].get(k, "").rstrip("!") == "datetime":
                v = v.replace("T", " ")[:16]
            flat[k] = v
    return flat


# ------------------------------------------------------------------ indico
def indico_details(url: str) -> dict:
    """Fill title/dates/place from a public Indico event (https://indico.*/event/<n>/)."""
    m = INDICO_RE.match(url)
    if not m:
        return {}
    api = f"https://{m.group(1)}/export/event/{m.group(2)}.json"
    try:
        with urllib.request.urlopen(api, timeout=15) as r:      # noqa: S310 (host checked above)
            res = json.load(r)["results"][0]
    except Exception as exc:  # noqa: BLE001
        raise SubmissionError(f"Could not read the Indico event ({exc}). Please fill in title and dates.") from None
    when = lambda d: f"{d['date']} {d['time'][:5]}"
    return {
        "title.en": res.get("title", "")[:200],
        "start": when(res["startDate"]),
        "end": when(res["endDate"]),
        "location": (res.get("location") or res.get("room") or "")[:200],
    }


# ------------------------------------------------------------------- apply
def new_map(kind, id_, flat):
    rec = CommentedMap()
    if kind != "person":
        rec["id"] = id_
    for key in FIELDS[kind]:                 # schema order
        if key in flat:
            set_path(rec, key, flat[key])
    return rec


def update_map(kind, rec, flat):
    for key in FIELDS[kind]:
        set_path(rec, key, flat.get(key))
    return rec


def apply(changes) -> list[str]:
    lists = {k: load(v) for k, v in LIST_FILES.items()}
    people_dir = DATA / "people"
    existing_people = set(load_people())
    summary = []
    touched = set()                 # only rewrite the list files that actually change
    warnings.clear()

    for c in changes:
        kind, action, id_ = c["kind"], c["action"], c["id"]
        flat = normalise(kind, c["data"])
        if kind == "event" and flat.get("slack_channel"):
            flat["slack_channel"] = str(flat["slack_channel"]).strip().lstrip("#").lower()
        if kind == "event" and flat.get("url") and action != "delete":
            for k, v in indico_details(flat["url"]).items():
                if not flat.get(k):              # the submitter's values win
                    flat[k] = v

        if kind == "person":
            path = people_dir / f"{id_}.yml"
            consent, by = flat.pop("consent", None), flat.pop("submitted_by", None)
            if action != "delete":
                if consent is not True:
                    raise SubmissionError(f"Person '{id_}': explicit consent to publication (GDPR box) is required.")
                if by not in ("self", "on_behalf"):
                    raise SubmissionError(f"Person '{id_}': please say who is submitting (the person, or someone with their agreement).")
                if by == "on_behalf":
                    warnings.append(f"- ⚠️ `{id_}` was submitted **on behalf of** the person: confirm their agreement directly before merging.")
            if action == "add":
                if id_ in existing_people:
                    raise SubmissionError(f"Person '{id_}' already exists: use *update*.")
                rec = new_map(kind, id_, flat)
                rec.pop("consent", None); rec.pop("submitted_by", None)
                rec["consent_date"] = TODAY
                rec["updated"] = TODAY
                # New files follow the style of the existing people files
                sample = next(iter(sorted(people_dir.glob("*.yml"))), None)
                write_yaml(path, rec, sample.read_text(encoding="utf-8") if sample else "")
                existing_people.add(id_)
            else:
                if id_ not in existing_people:
                    raise SubmissionError(f"Person '{id_}' does not exist.")
                if action == "delete":
                    path.unlink()
                    existing_people.discard(id_)
                else:
                    original = path.read_text(encoding="utf-8")
                    rec = yaml.load(original)
                    update_map(kind, rec, flat)
                    rec.pop("consent", None); rec.pop("submitted_by", None)
                    rec.pop("sample", None)
                    rec["consent_date"] = TODAY          # consent renewed with every update
                    rec["updated"] = TODAY
                    write_yaml(path, rec, original)
            summary.append(f"- **{action}** person `{id_}` → `_data/people/{id_}.yml`")
            continue

        lst = lists[kind]
        touched.add(kind)
        idx = next((i for i, x in enumerate(lst) if x.get("id") == id_), None)
        if action == "add":
            if idx is not None:
                raise SubmissionError(f"{kind.capitalize()} '{id_}' already exists: use *update*.")
            link = (flat.get("url") or "").rstrip("/")
            dup = next((x.get("id") for x in lst if link and link == str(x.get("url") or "").rstrip("/")), None)
            if dup:
                raise SubmissionError(f"This {kind} already seems to be listed as '{dup}' (same link).")
            lst.append(new_map(kind, id_, flat))
        elif idx is None:
            raise SubmissionError(f"{kind.capitalize()} '{id_}' does not exist.")
        elif action == "delete":
            del lst[idx]
        else:
            update_map(kind, lst[idx], flat)
        summary.append(f"- **{action}** {kind} `{id_}` → `_data/{LIST_FILES[kind]}.yml`")

    for kind in touched:
        path = DATA / f"{LIST_FILES[kind]}.yml"
        write_yaml(path, lists[kind], path.read_text(encoding="utf-8"))
    return summary


def validate_touched(changes) -> list[str]:
    V = vocab()
    errs = []
    people = load_people()
    lists = {k: {x.get("id"): x for x in load(v)} for k, v in LIST_FILES.items()}
    for c in changes:
        if c["action"] == "delete":
            continue
        rec = people.get(c["id"]) if c["kind"] == "person" else lists[c["kind"]].get(c["id"])
        errs += check_record(c["kind"], rec or {}, V, f"{c['kind']} `{c['id']}`: ")
    return errs


# -------------------------------------------------------------------- main
def output(**kw):
    path = os.environ.get("GITHUB_OUTPUT")
    if path:
        with open(path, "a", encoding="utf-8") as fh:
            for k, v in kw.items():
                fh.write(f"{k}={v}\n")
    else:
        print(kw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--body-file")
    ap.add_argument("--issue", type=int)
    args = ap.parse_args()
    if args.body_file:
        body, number, title = Path(args.body_file).read_text(encoding="utf-8"), args.issue or 0, "local"
    else:
        event = json.loads(Path(os.environ["GITHUB_EVENT_PATH"]).read_text(encoding="utf-8"))
        body, number, title = event["issue"]["body"] or "", event["issue"]["number"], event["issue"]["title"]

    try:
        changes = parse(body)
        summary = apply(changes)
        errs = validate_touched(changes)
        if errs:
            raise SubmissionError("Some values need fixing:\n" + "\n".join(f"- {e}" for e in errs))
    except SubmissionError as exc:
        REPORT.write_text(
            "⚠️ **This request could not be turned into a pull request yet.**\n\n"
            f"{exc}\n\nPlease edit the issue (or prepare it again on the website); "
            "the bot will try again automatically.\n", encoding="utf-8")
        output(ok="false")
        return 0

    # Single line only: a line break would let the title add extra workflow outputs
    clean_title = re.sub(r"\s+", " ", re.sub(r"^\[submission\]\s*", "", title)).strip()[:100] or f"Submission #{number}"
    REPORT.write_text(
        f"Automated pull request for #{number}.\n\n" + "\n".join(summary) +
        ("\n\n" + "\n".join(warnings) if warnings else "") +
        f"\n\nCloses #{number}\n\n### Review checklist\n"
        "- [ ] Values checked against official sources (institutes, funding, events)\n"
        "- [ ] For people: the submitter is the person, or their agreement has been confirmed\n"
        "- [ ] Nothing sensitive or out of scope (no emails, phone numbers, private information)\n",
        encoding="utf-8")
    output(ok="true", branch=f"submission/issue-{number}", title=f"Submission: {clean_title}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

#!/usr/bin/env python3
"""Validate every data file: ids, required fields and cross-references.

    python scripts/validate_data.py        # exit code 1 if anything is wrong
"""
import sys
from collections import Counter

from ruamel.yaml import YAML

from fc_data import DATA, FIELDS, ID_RE, check_record, load, load_people, vocab


def main():
    errs = []
    # Strict parse first: Jekyll is lenient, but other YAML tools (and GitHub's
    # file viewer) reject e.g. an unquoted URL inside { … }
    strict = YAML(typ="safe")   # the C parser (ruamel.yaml.clib) is the strict one
    for f in sorted(DATA.glob("*.yml")) + sorted((DATA / "people").glob("*.yml")):
        try:
            strict.load(f.read_text(encoding="utf-8"))
        except Exception as e:  # noqa: BLE001
            errs.append(f"{f.relative_to(DATA)}: not valid YAML: {str(e).splitlines()[0]}")
    if errs:
        print("\n".join(f"✗ {e}" for e in errs))
        return 1
    V = vocab()

    def dupes(name, ids):
        for i, n in Counter(ids).items():
            if n > 1:
                errs.append(f"{name}: duplicate id '{i}'")
            if not ID_RE.match(str(i)):
                errs.append(f"{name}: invalid id '{i}' (lowercase letters, digits and dashes only)")

    for name in ("institutes", "events", "funding", "organisations", "doctoral_schools", "topics", "projects", "positions"):
        dupes(name, [x.get("id") for x in load(name)])

    for pid, rec in load_people().items():
        if not ID_RE.match(pid):
            errs.append(f"people/{pid}.yml: file name must be lowercase-with-dashes")
        errs += check_record("person", rec, V, f"people/{pid}.yml: ")
    for kind, name in (("project", "projects"), ("institute", "institutes"), ("event", "events"), ("funding", "funding")):
        for rec in load(name):
            errs += check_record(kind, rec, V, f"{name}.yml [{rec.get('id')}]: ")

    for ed in load("doctoral_schools"):
        bad = [u for u in ed.get("universities", []) if u not in V["universities"]]
        if bad:
            errs.append(f"doctoral_schools.yml [{ed['id']}]: unknown universities {bad}")

    if errs:
        print("\n".join(f"✗ {e}" for e in errs))
        print(f"\n{len(errs)} problem(s) found.")
        return 1
    print(f"✓ Data valid: {len(V['people'])} people, {len(V['institutes'])} institutes, "
          f"{len(load('events'))} events, {len(load('funding'))} funding schemes.")
    return 0


if __name__ == "__main__":
    sys.exit(main())

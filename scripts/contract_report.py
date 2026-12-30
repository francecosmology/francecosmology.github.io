#!/usr/bin/env python3
"""List temporary-position profiles that are hidden or about to be hidden.

    python scripts/contract_report.py [--days 60]

Prints Markdown (used by .github/workflows/contracts.yml to update a tracking
issue), so maintainers can remind people on Slack to update their entry.
"""
import argparse
import datetime as dt

from fc_data import ROOT, load, load_people, yaml

config = yaml.load((ROOT / "_config.yml").read_text(encoding="utf-8")) or {}

ap = argparse.ArgumentParser()
ap.add_argument("--days", type=int, default=60, help="look-ahead window")
ap.add_argument("--grace", type=int, default=int(config.get("contract_grace_days", 30)))
args = ap.parse_args()

today = dt.date.today()
temporary = {p["id"] for p in load("positions") if not p.get("permanent")}
soon, hidden = [], []
for pid, p in sorted(load_people().items()):
    if p.get("position") not in temporary:
        continue
    end = p.get("contract_end")
    end = dt.date.fromisoformat(str(end)) if end else None
    name = f"{p.get('first_name', '')} {p.get('last_name', '')} (`{pid}`)"
    if end is None or end + dt.timedelta(days=args.grace) < today:
        hidden.append(f"- {name}: ended {end or 'unknown'}")
    elif end <= today + dt.timedelta(days=args.days):
        hidden_on = end + dt.timedelta(days=args.grace)
        soon.append(f"- {name}: contract ends {end}, hidden from {hidden_on}")

print(f"_Report of {today}. Profiles are hidden {args.grace} days after the contract end date "
      "until the person updates their entry on the Propose page._\n")
print(f"### Ending in the next {args.days} days\n")
print("\n".join(soon) or "None.")
print("\n### Currently hidden\n")
print("\n".join(hidden) or "None.")

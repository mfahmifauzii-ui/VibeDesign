#!/usr/bin/env python3
"""import_upm.py - bring ui-ux-pro-max (MIT, github.com/nextlevelbuilder/ui-ux-pro-max-skill) knowledge into dk.

  git clone --depth 1 https://github.com/nextlevelbuilder/ui-ux-pro-max-skill /tmp/upm
  python3 import_upm.py /tmp/upm/src/ui-ux-pro-max/data [--dry-run]

Idempotent and additive; it never overwrites a dk row.
  1. ux-guidelines.csv: adds guidelines dk does not have (dedupe by normalised issue + description prefix) as ux-upm-NNN.
  2. react-performance.csv -> dk-stack/data/react-performance.csv  (search domain `react`)
  3. app-interface.csv     -> dk-stack/data/app-interface.csv      (search domain `web`)
Not imported on purpose (schemas differ and dk gates depend on its own columns): products/colors/ui-reasoning, styles,
typography pairings, google-fonts (1935 rows, no class/tone), landing, icons, charts. Licence: dk-core/data/UPM-LICENSE.txt.
"""
import csv, re, sys, shutil
from pathlib import Path

SK = Path(__file__).resolve().parents[2]


def norm(x):
    return re.sub(r"[^a-z0-9]+", "", (x or "").lower())


def main():
    if len(sys.argv) < 2:
        print(__doc__); return 2
    src = Path(sys.argv[1]); dry = "--dry-run" in sys.argv
    ux_path = SK / "dk-ux/data/ux-guidelines.csv"
    dk = list(csv.DictReader(open(ux_path, encoding="utf-8")))
    cols = list(dk[0].keys())
    seen_issue = {norm(r["issue"]) for r in dk}
    seen_desc = {norm(r["description"])[:40] for r in dk}
    new = []
    for r in csv.DictReader(open(src / "ux-guidelines.csv", encoding="utf-8")):
        if norm(r["Issue"]) in seen_issue or norm(r["Description"])[:40] in seen_desc:
            continue
        new.append({"id": f"ux-upm-{len(dk) + len(new) + 1:03d}", "category": r["Category"], "issue": r["Issue"], "platform": r["Platform"], "description": r["Description"],
                    "do": r["Do"], "dont": r["Don't"], "code_good": r["Code Example Good"], "code_bad": r["Code Example Bad"], "severity": r["Severity"]})
    print(f"ux-guidelines: +{len(new)} baru dari ui-ux-pro-max (dk punya {len(dk)})")
    if new and not dry:
        with open(ux_path, "a", encoding="utf-8", newline="") as fh:
            w = csv.DictWriter(fh, fieldnames=cols); [w.writerow(r) for r in new]
    for name, dst in (("react-performance.csv", "react-performance.csv"), ("app-interface.csv", "app-interface.csv")):
        t = SK / "dk-stack/data" / dst
        n = sum(1 for _ in open(src / name, encoding="utf-8")) - 1
        print(f"{name}: {n} baris -> {t.relative_to(SK)}" + (" (ada, ditimpa dengan salinan terbaru)" if t.exists() else ""))
        if not dry:
            shutil.copyfile(src / name, t)
    return 0


if __name__ == "__main__":
    sys.exit(main())

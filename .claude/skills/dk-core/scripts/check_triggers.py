#!/usr/bin/env python3
"""DK trigger test v10. Checks which dk-* skill a prompt should trigger.
Cases: dk-core/tests/trigger-cases.csv (id, lang, prompt, expected = skill name or 'none').

Three modes:
  python3 SKILLS/dk-core/scripts/check_triggers.py
      Offline PROXY (default). Validates the case file, then matches each prompt against the
      keyword lists in every SKILL.md description ("Use when ..." / "Do NOT trigger for ...").
      This tests that descriptions contain the words users actually type. It is NOT the model's
      real skill choice.
  python3 SKILLS/dk-core/scripts/check_triggers.py --run-claude
      REAL test: runs `claude -p "<prompt>"` once per case in a temp project with the dk-* skills in
      .claude/skills/, records which Skill tool calls the model makes, writes trigger-results.jsonl,
      then grades. Needs a signed-in Claude Code CLI. Costs one model turn per case.
  python3 SKILLS/dk-core/scripts/check_triggers.py --results trigger-results.jsonl
      Grade results recorded elsewhere. One JSON per line: {"id": "t01", "invoked": ["dk-core"]}.

Pass rule: expected skill is among the dk-* skills invoked; for 'none', no dk-* skill is invoked.
Exit 0 = all pass, 1 = some fail, 2 = bad case file.
"""
import argparse, csv, json, re, shutil, subprocess, sys, tempfile
from pathlib import Path

HERE = Path(__file__).resolve().parent
SKILLS = HERE.parent.parent
CASES = HERE.parent / "tests" / "trigger-cases.csv"
STOP = set("a an the any and or of to for in on with when user asks asking names says use using building choosing "
           "needing like sub type such as e g it is this that before at end".split())
NEG_STRIP = set("pure only alone requests request without generic".split())


def toks(s):
    return re.findall(r"[a-z0-9]+", s.lower())


def frontmatter(p):
    t = p.read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---", t, re.S)
    meta = {}
    for line in (m.group(1) if m else "").splitlines():
        if ":" in line:
            k, v = line.split(":", 1)
            meta[k.strip()] = v.strip()
    return meta


def phrases(desc):
    pos, neg = [], []
    for sent in re.split(r"(?<=\.)\s+", desc):
        low = sent.strip().rstrip(".")
        is_neg = low.lower().startswith("do not trigger")
        if not (is_neg or low.lower().startswith("use ")):
            continue
        body = re.sub(r"^(do not trigger for|use (when|before|after)|use)\s*", "", low, flags=re.I)
        for ph in re.split(r",|;|:|\bor\b|\band\b|/|\+|\(|\)", body):
            w = [x for x in toks(ph) if x not in STOP and (not is_neg or x not in NEG_STRIP)]
            if w:
                (neg if is_neg else pos).append(w)
    return pos, neg


def hit(words, ptoks):
    def one(w):
        return any(t == w or (len(w) >= 4 and t.startswith(w)) for t in ptoks)
    return all(one(w) for w in words)


def proxy_predict(prompt, skills):
    pt = toks(prompt)
    out = {}
    for name, (pos, neg) in skills.items():
        score = sum(1 for ph in pos if hit(ph, pt))
        blocked = any(hit(ph, pt) for ph in neg)
        if score and not blocked:
            out[name] = score
    return out


def load_cases():
    if not CASES.exists():
        sys.exit(f"missing {CASES}")
    with open(CASES, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def validate(cases, names):
    errs = []
    ids = [c["id"] for c in cases]
    if len(ids) != len(set(ids)):
        errs.append("duplicate ids")
    if len(cases) < 20:
        errs.append(f"need >= 20 cases, have {len(cases)}")
    for c in cases:
        if c["expected"] != "none" and c["expected"] not in names:
            errs.append(f"{c['id']}: expected '{c['expected']}' is not a skill name")
        if c["lang"] not in ("id", "en"):
            errs.append(f"{c['id']}: lang must be id or en")
    langs = {c["lang"] for c in cases}
    if langs != {"id", "en"}:
        errs.append("need both id and en prompts")
    if sum(c["expected"] == "none" for c in cases) < 5:
        errs.append("need >= 5 negative ('none') cases")
    missing = names - {c["expected"] for c in cases}
    if missing:
        errs.append(f"no case expects: {', '.join(sorted(missing))}")
    return errs


def run_claude(cases, out_path, model):
    if not shutil.which("claude"):
        sys.exit("claude CLI not found")
    res = []
    with tempfile.TemporaryDirectory() as tmp:
        proj = Path(tmp)
        dst = proj / ".claude" / "skills"
        dst.mkdir(parents=True)
        for d in SKILLS.glob("dk-*"):
            shutil.copytree(d, dst / d.name)
        for c in cases:
            cmd = ["claude", "-p", c["prompt"], "--output-format", "stream-json", "--verbose", "--max-turns", "1",
                   "--setting-sources", "project"] + (["--model", model] if model else [])
            r = subprocess.run(cmd, cwd=proj, capture_output=True, text=True, timeout=300)
            invoked, err = [], None
            for line in r.stdout.splitlines():
                try:
                    o = json.loads(line)
                except ValueError:
                    continue
                if o.get("type") == "assistant":
                    for part in o["message"].get("content", []):
                        if part.get("type") == "tool_use" and part.get("name") == "Skill":
                            invoked.append(str(part["input"].get("skill", "")).split(":")[-1])
                if o.get("type") == "result" and o.get("is_error"):
                    err = str(o.get("result"))[:200]
            if err or (r.returncode and not invoked):
                sys.exit(f"claude run failed on {c['id']}: {err or r.stderr[-300:]}  (not graded)")
            res.append({"id": c["id"], "invoked": invoked})
            print(f"ran {c['id']}: {invoked or '-'}")
    Path(out_path).write_text("".join(json.dumps(x) + "\n" for x in res), encoding="utf-8")
    return {x["id"]: x["invoked"] for x in res}


def grade(cases, got, label):
    fails = []
    for c in cases:
        inv = [s for s in got.get(c["id"], []) if s.startswith("dk-")]
        ok = (not inv) if c["expected"] == "none" else (c["expected"] in inv)
        extra = [s for s in inv if s != c["expected"]]
        print(f"{'PASS' if ok else 'FAIL'} {c['id']} [{c['lang']}] expect={c['expected']} got={','.join(inv) or '-'}"
              + (f" (also: {','.join(extra)})" if ok and extra else "") + f"  | {c['prompt']}")
        if not ok:
            fails.append(c["id"])
    print(f"\n{label}: {len(cases) - len(fails)}/{len(cases)} pass, {len(fails)} fail")
    return fails


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--run-claude", action="store_true")
    ap.add_argument("--model", default="")
    ap.add_argument("--results", default="")
    ap.add_argument("--out", default="trigger-results.jsonl")
    a = ap.parse_args()

    metas = {frontmatter(p)["name"]: frontmatter(p) for p in SKILLS.glob("dk-*/SKILL.md")}
    cases = load_cases()
    errs = validate(cases, set(metas))
    for e in errs:
        print("CASE FILE ERROR: " + e)
    if errs:
        sys.exit(2)
    n_id = sum(c["lang"] == "id" for c in cases)
    print(f"case file OK: {len(cases)} cases ({n_id} id / {len(cases) - n_id} en, "
          f"{sum(c['expected'] == 'none' for c in cases)} negative)\n")

    if a.run_claude:
        fails = grade(cases, run_claude(cases, a.out, a.model), "REAL (claude -p)")
    elif a.results:
        got = {}
        for line in Path(a.results).read_text(encoding="utf-8").splitlines():
            if line.strip():
                o = json.loads(line)
                got[o["id"]] = o.get("invoked", [])
        fails = grade(cases, got, f"REAL (from {a.results})")
    else:
        skills = {n: phrases(m.get("description", "")) for n, m in metas.items()}
        got = {c["id"]: sorted(proxy_predict(c["prompt"], skills), key=lambda s: -proxy_predict(c["prompt"], skills)[s])
               for c in cases}
        fails = grade(cases, got, "PROXY (keyword match on descriptions, not the model)")
    sys.exit(1 if fails else 0)


if __name__ == "__main__":
    main()

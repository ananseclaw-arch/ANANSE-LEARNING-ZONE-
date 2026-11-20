#!/usr/bin/env python3
"""DAILY Learning Zone report card for Eb (9pm; Eb asked for daily, not weekly, 4 Oct 2026). Reads the progress snapshots Prince's app sends
to ~/AnanseHermes/progress/<profile>.json and prints ONE Telegram message. No AI - every number is counted
from the saved sessions. Prints nothing (silent) when he didn't use the app that week.
usage: learning_report_card.py [--days 1] [--file path.json]   (output -> stdout, the cron delivers it)"""
import json, os, re, sys, glob, time
from datetime import date, datetime, timedelta

REPO = os.path.expanduser("~/Documents/LIFE COACH/ANANSE-LEARNING-ZONE-")
PROG = os.path.expanduser("~/AnanseHermes/progress")
SUBJ = {"math": "Maths", "reading": "Reading", "english": "English", "comprehension": "Comprehension",
        "science": "Science", "history": "History"}

def arg(name, default=None):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default

def titles():
    t = {}
    try:
        rv = open(os.path.join(REPO, "reveal.js"), encoding="utf-8").read()
        for m in re.finditer(r'\{id:"(\d+-\d+)",u:\d+,t:"([^"]+)"', rv):
            t["reveal:" + m.group(1)] = "Lesson " + m.group(1) + " " + m.group(2)
        ls = open(os.path.join(REPO, "lessons.js"), encoding="utf-8").read()
        for m in re.finditer(r'id:"([^"]+)"[^{}]*?title:"([^"]+)"', ls):
            t[m.group(1)] = m.group(2)
    except Exception:
        pass
    return t

def pct(c, n):
    return f"{round(100 * c / n)}%" if n else "-"

def mark(c, n):
    if not n: return ""
    p = c / n
    return "🟢" if p >= 0.85 else ("🟡" if p >= 0.65 else "🔴")

def plain(v, n=160):
    """one short line, safe for Telegram Markdown (blanks become a box, no stray * _ ` [)"""
    if isinstance(v, list):
        v = "; ".join(str(x) for x in v)
    v = re.sub(r"_{2,}", "□", " ".join(str(v or "").split()))
    v = v.replace("*", "×").replace("_", " ").replace("`", "'").replace("[", "(").replace("]", ")")
    return v if len(v) <= n else v[:n - 1] + "…"

def slip_line(q):
    parts = [f"asked: {plain(q.get('shown') or q.get('q'))}"]
    if q.get("given") is not None:
        parts.append(f"he answered: {plain(q.get('given'), 100)}")
    if q.get("correct") is not None:
        parts.append(f"right answer: {plain(q.get('correct'), 100)}")
    ms = q.get("ms") or 0
    if ms:
        secs = round(ms / 1000)
        parts.append(f"{secs}s" + (" - fast - likely rushed" if ms < 15000 or q.get("rushed") else ""))
    elif q.get("rushed"):
        parts.append("fast - likely rushed")
    return " | ".join(parts)

def practice_lines(snap, since):
    """Workbook / Flashcards / Times tables section (added 2026-11-20). Reads snap["practice"], which older app
    versions do not send - then it returns [] and the card is exactly what it was before. Dates are YYYY-MM-DD."""
    pr = snap.get("practice")
    if not isinstance(pr, dict):
        return []
    sd = since.isoformat()
    out = []
    def D(v): return v if isinstance(v, dict) else {}
    def L(v): return [x for x in v if isinstance(x, dict)] if isinstance(v, list) else []
    # Workbook: lessons he worked on in the window
    wb = D(pr.get("workbook"))
    lessons, best = D(wb.get("lessons")), D(wb.get("best"))
    recent = [r for r in L(wb.get("recent")) if str(r.get("at", ""))[:10] >= sd]
    rows = []
    for lid, l in lessons.items():
        if not isinstance(l, dict): continue
        last = str(l.get("last", ""))[:10]
        if last < sd:
            continue
        mine = [r for r in recent if r.get("lesson") == lid]
        c, n = (sum(1 for r in mine if r.get("ok")), len(mine)) if mine else (l.get("right") or 0, l.get("answered") or 0)
        nm = plain(l.get("title") or T_FALLBACK.get(lid) or ("Lesson " + lid.replace("reveal:", "")), 60)
        b = best.get(lid)
        rows.append((last, f"{mark(c, n)} {nm}: {c} of {n} questions right" + (f" · best round score {b}" if b is not None else "") + f" · last on {nice_day(last)}"))
    if rows:
        out.append("*Workbook*")
        out += [r for _, r in sorted(rows, reverse=True)[:6]]
        out.append("")
    # Flashcards
    decks = [(str(d.get("at", ""))[:10], d) for d in D(pr.get("flash")).values() if isinstance(d, dict)]
    decks = [(a, d) for a, d in decks if a >= sd]
    if decks:
        out.append("*Homework flashcards*")
        for a, d in sorted(decks, key=lambda x: x[0], reverse=True)[:5]:
            tot = d.get("cards") or 0
            of = f" of {tot}" if tot else ""
            out.append(f"🗂️ {plain(d.get('title') or 'Flashcard deck', 60)}: knew {d.get('last')}{of} first time"
                       f" (best {d.get('best')}) · played {d.get('plays')} time{'s' if d.get('plays') != 1 else ''} · last on {nice_day(a)}")
        out.append("")
    # Times tables
    tt = D(pr.get("tt"))
    ss = [x for x in L(tt.get("sessions")) if str(x.get("date", ""))[:10] >= sd]
    if ss:
        out.append("*Times tables*")
        c, n = sum(x.get("correct") or 0 for x in ss), sum(x.get("total") or 0 for x in ss)
        mins = round(sum(x.get("durMs") or 0 for x in ss) / 60000)
        out.append(f"{mark(c, n)} {len(ss)} round{'s' if len(ss) != 1 else ''}: {c} of {n} right ({pct(c, n)})"
                   + (f" · about {mins} min" if mins else "") + f" · last on {nice_day(max(str(x.get('date'))[:10] for x in ss))}")
        if tt.get("factsSeen"):
            out.append(f"⭐ {tt.get('mastered') or 0} of {tt.get('factsSeen')} facts he has tried are mastered")
        tricky = [str(k).replace("x", " × ") for k in (tt.get("stillLearning") or [])][:5]
        if tricky:
            out.append("🎯 Still tricky: " + ", ".join(tricky))
        out.append("")
    return out

T_FALLBACK = {}

def nice_day(iso):
    try:
        return f"{date.fromisoformat(iso[:10]):%b %-d}"
    except Exception:
        return iso[:10]

def card(snap, days):
    since = date.today() - timedelta(days=days - 1)
    ss = [s for s in snap.get("sessions", []) if s.get("date") and date.fromisoformat(s["date"][:10]) >= since]
    prac = practice_lines(snap, since)
    if not ss and not prac:
        return ""
    T = titles()
    T_FALLBACK.update(T)
    name = snap.get("name") or "Prince"
    mins = round(sum(s.get("durMs") or 0 for s in ss) / 60000)
    used = len({s["date"][:10] for s in ss})
    C, N = sum(s.get("correct") or 0 for s in ss), sum(s.get("total") or 0 for s in ss)
    when = f"{date.today():%A %b %-d}" if days == 1 else f"{since:%b %-d} – {date.today():%b %-d}"
    usage = (f"📅 {len(ss)} session{'s' if len(ss) != 1 else ''} · about {mins} min" if days == 1
             else f"📅 Used it {used} of {days} days · {len(ss)} sessions · about {mins} min")
    out = [f"🦁 *{name}'s Learning Zone report*", when, ""]
    if ss:
        out += [usage, f"✅ {C} of {N} answers right ({pct(C, N)})", ""]
    # per subject (home practice)
    by = {}
    for s in ss:
        if s.get("lesson"): continue
        k = SUBJ.get(s.get("subject"), s.get("subject", "Other"))
        a = by.setdefault(k, [0, 0]); a[0] += s.get("correct") or 0; a[1] += s.get("total") or 0
    if by:
        out.append("*Practice by subject*")
        out += [f"{mark(c, n)} {k}: {c}/{n} ({pct(c, n)})" for k, (c, n) in sorted(by.items(), key=lambda x: -x[1][1])]
        out.append("")
    # lessons
    les = {}
    for s in ss:
        if not s.get("lesson"): continue
        a = les.setdefault(s["lesson"], [0, 0, 0]); a[0] += s.get("correct") or 0; a[1] += s.get("total") or 0; a[2] += 1
    if les:
        out.append("*Lessons*")
        for lid, (c, n, k) in les.items():
            nm = T.get(lid, lid.replace("reveal:", "Lesson "))
            out.append(f"{mark(c, n)} {nm}: {c}/{n}" + (f" ({k} tries)" if k > 1 else ""))
        out.append("")
    if prac:
        out += ["*Extra practice (Workbook, flashcards, times tables)*"] + prac
    # struggles (question log first, wrongLog fallback)
    ql = [q for q in snap.get("qlog", []) if q.get("t", 0) / 1000 >= time.mktime(since.timetuple())]
    tops = {}
    if ql:
        for q in ql:
            a = tops.setdefault(q.get("topic") or q.get("lesson") or "?", [0, 0]); a[1] += 1; a[0] += 1 if q.get("ok") else 0
        weak = sorted([(t, c, n) for t, (c, n) in tops.items() if n >= 3 and c / n < 0.7], key=lambda x: x[1] / x[2])[:3]
        strong = sorted([(t, c, n) for t, (c, n) in tops.items() if n >= 4 and c / n >= 0.9], key=lambda x: -x[2])[:3]
    else:
        wl = [w for w in snap.get("wrongLog", []) if w.get("date") and date.fromisoformat(w["date"][:10]) >= since]
        cnt = {}
        for w in wl: cnt[w.get("topic", "?")] = cnt.get(w.get("topic", "?"), 0) + 1
        weak = [(t, None, n) for t, n in sorted(cnt.items(), key=lambda x: -x[1])[:3]]
        strong = []
    if strong:
        out.append("💪 *Strong:* " + ", ".join(f"{t} ({c}/{n})" for t, c, n in strong))
    if weak:
        out.append("🎯 *Needs practice:* " + ", ".join(f"{t} ({c}/{n})" if c is not None else f"{t} ({n} missed)" for t, c, n in weak))
    # Eb 2026-11-03: the exact slips - what was asked, what he answered, the right answer (newer app logs only)
    slips = [q for q in ql if not q.get("ok") and (q.get("shown") or q.get("given") or q.get("correct"))]
    if slips:
        slips.sort(key=lambda q: -(q.get("t") or 0))
        out.append("")
        out.append(f"*Missed questions* (newest first{', ' + str(len(slips)) + ' in all' if len(slips) > 6 else ''})")
        for q in slips[:6]:
            out.append("❌ " + slip_line(q))
    focus = snap.get("schoolFocus") or []
    if focus:
        out.append("🏫 *School focus in the app:* " + ", ".join(focus))
    lv = snap.get("levels") or {}
    if lv:
        out.append("📈 *Levels now:* " + ", ".join(f"{SUBJ.get(k, k)} {v}" for k, v in lv.items()))
    return "\n".join(out).strip()

def main():
    days = int(arg("--days", "1"))
    files = [arg("--file")] if arg("--file") else sorted(glob.glob(os.path.join(PROG, "*.json")))
    msgs = []
    for f in files:
        try:
            snap = json.load(open(f))
        except Exception:
            continue
        if re.search(r"test", str(snap.get("name", "")), re.I):
            continue
        m = card(snap, days)
        if m: msgs.append(m)
    if msgs:
        text = "\n\n".join(msgs)
        print(text)
        # Eb 2026-10-08: Nicky gets the same report on Telegram (via Ananse bot, NOT Zuri)
        if "--no-nicky" not in sys.argv:
            try:
                import subprocess
                rcp = json.load(open("/Users/ananseclaw/.hermes/runtime-profiles/parent-aide/parent-aide-bot/family_recipients.json"))
                nid = rcp.get("nicky")
                if nid:
                    subprocess.run(["/Users/ananseclaw/.hermes/hermes-agent/venv/bin/python3", "-m", "hermes_cli.main", "send",
                                    "--to", f"telegram:{nid}", text, "--quiet"], check=True, capture_output=True, timeout=60)
            except Exception as e:
                print(f"\n(note: copy to Nicky failed: {str(e)[:80]})")

if __name__ == "__main__":
    main()

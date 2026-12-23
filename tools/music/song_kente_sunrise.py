"""S1 "Kente Sunrise" - Claude (job 1216-1515). Afrobeats / highlife feel, 104 BPM, A major.
Highlife guitar licks in thirds (call) answered by marimba (response), shakers, congas, rim, warm bass, brass stabs in the B section.
Form: intro 4 | A 8 | A' 8 | B 8 | break 4 | A'' 8 | B' 8 | tail 2 (loop body = 44 bars)."""
import json, sys, os
import numpy as np
from synth import *

g = Grid(104, swing_ms=9)
A, E, Fsm, D, Csm = 57, 52, 54, 50, 49   # chord roots (MIDI, low)
TRI = {A: [0, 4, 7], E: [0, 4, 7], Fsm: [0, 3, 7], D: [0, 4, 7], Csm: [0, 3, 7]}
progA = [A, A, E, E, Fsm, Fsm, D, D]
progB = [D, D, E, E, Csm, Csm, Fsm, Fsm]
INTRO = ["intro"] * 4
BODY = ["A"] * 8 + ["A2"] * 8 + ["B"] * 8 + ["brk"] * 4 + ["A3"] * 8 + ["B2"] * 8
TAIL = BODY[:2]
plan = INTRO + BODY + BODY + TAIL
mx = Mix(len(plan) * g.bar + 3)
SCALE = [57, 59, 61, 64, 66, 69, 71, 73, 76, 78, 81]   # A major pentatonic (+ 2nds) for the marimba answers


def chord_at(sec, k):
    return (progB if sec in ("B", "B2") else progA)[k % 8]


for bar, sec in enumerate(plan):
    k = (bar - 4) % len(BODY) if bar >= 4 else bar   # bar inside the body (deterministic per body bar)
    root = chord_at(sec, k) if sec != "intro" else progA[bar % 8]
    tri = [root + 12 + i for i in TRI[root]]
    full = sec not in ("intro",)
    # ---- drums
    if sec not in ("intro",):
        for st in (0, 6, 12):
            t0 = g.at(bar, st)
            mx.add(M(kick), t0, 0, 0.9)
            mx.kicks.append(t0)
        if sec != "brk":
            for st in (7, 12):
                mx.add(M(rim), g.at(bar, st), 0.15, 0.55, verb=0.15)
            if sec in ("B", "B2", "A3"):
                mx.add(M(clap), g.at(bar, 12), -0.05, 0.45, verb=0.25)
    for st in range(16):   # shakers: 16ths, offbeat accents
        v = 1.0 if st % 4 == 2 else (0.7 if st % 2 else 0.45)
        mx.add(M(shaker, round(v, 2)), g.at(bar, st), 0.35, 0.8 if full else 0.6)
    if full and sec != "brk" and bar % 2 == 1:
        mx.add(M(hat, True), g.at(bar, 14), -0.4, 0.25)
    # congas: answers in bars 4 and 8 of each 8, plus a steady low tumbao in A' / A''
    if full and (k % 8 in (3, 7) or sec == "brk"):
        for st, f, sl in ((10, 196, 0), (11, 262, 1), (13, 196, 0), (14, 262, 1), (15, 330, 0)):
            mx.add(M(conga, f, bool(sl)), g.at(bar, st), -0.45, 0.6, verb=0.1)
    if sec in ("A2", "A3", "B2"):
        for st, f in ((3, 220), (8, 196), (11, 220)):
            mx.add(M(conga, f, False), g.at(bar, st), -0.5, 0.35)
    # ---- bass
    if full and sec != "brk":
        r = root - 24
        for st, n, ln in ((0, r, 0.45), (6, r + 7, 0.25), (10, r + 12, 0.25), (14, r + (2 if k % 2 else -1), 0.18)):
            mx.add(M(bass, round(hz(n), 3), ln), g.at(bar, st), 0, 0.85, duck=True)
    # break: log-drum fill + talking-drum style bends
    if sec == "brk":
        for st, n in ((0, 45), (3, 45), (6, 52), (8, 50), (11, 47), (14, 45)):
            mx.add(M(log_drum, round(hz(n), 3), 0.38), g.at(bar, st), 0, 0.7)
        for st in (4, 12):
            mx.add(M(conga, 180.0, False, 0.4, 0.6), g.at(bar, st), 0.3, 0.6)
    # ---- highlife guitar (call): thirds on the chord, two-bar lick
    if sec != "brk":
        pat = [(0, 0), (3, 1), (6, 2), (8, 1), (10, 0), (13, 2)] if k % 2 == 0 else [(2, 1), (4, 2), (7, 0), (10, 1), (12, 2), (14, 1)]
        for st, idx in pat:
            n = tri[idx] + 12
            for nn in (n, n + (3 if (n - root) % 12 in (4, 11) else 4)):   # parallel thirds
                mx.add(M(guitar, round(hz(nn), 3), 0.42), g.at(bar, st), -0.3 if nn == n else -0.15, 0.55 if sec != "intro" else 0.7, verb=0.18)
    # ---- marimba (response) in the second bar of each pair
    if full and sec != "brk" and k % 2 == 1:
        ph = [(0, 5), (2, 4), (4, 3), (7, 4), (10, 6), (12, 5)] if (k // 2) % 2 == 0 else [(1, 7), (3, 6), (6, 5), (8, 4), (11, 3), (12, 2)]
        for st, si in ph:
            mx.add(M(marimba, round(hz(SCALE[si] + 12), 3)), g.at(bar, st), 0.35, 0.7, verb=0.22)
    # ---- brass stabs (B sections)
    if sec in ("B", "B2"):
        for st in (6, 14):
            mx.add(M(brass, tuple(round(hz(n + 12), 3) for n in tri)), g.at(bar, st), 0.1, 0.8, verb=0.2)
    # ---- warm pad
    if bar % 2 == 0 and sec != "brk":
        mx.add(M(pad, tuple(round(hz(n), 3) for n in tri), round(2 * g.bar, 4), 1500), g.at(bar, 0), 0, 0.9 if full else 0.6, verb=0.3, duck=True)

audio = mx.render(room=1.5, wet=0.2)
out, ls, le = loop_cut(audio, 4, len(BODY), 2, g)
od = sys.argv[1] if len(sys.argv) > 1 else "."
write_wav(os.path.join(od, "kente_sunrise.wav"), out)
json.dump({"id": "kente", "title": "Kente Sunrise", "by": "Claude", "bpm": 104, "key": "A major", "dur": round(out.shape[1] / SR, 4), "ls": round(ls, 6), "le": round(le, 6), "loop": 1}, open(os.path.join(od, "kente_sunrise.json"), "w"))
print("kente_sunrise", round(out.shape[1] / SR, 1), "s loop", round(ls, 3), round(le, 3))

"""S2 "Log Drum Lane" - Claude (job 1216-1515). Amapiano feel, 114 BPM, E minor: Em7 - Cmaj7 - G - D (moved from F minor so all four songs differ in key).
Melodic log-drum bass hook, soft four-on-the-floor kick, swung shaker 16ths, 3-3-2 rim clack, airy pad, e-piano off-beat stabs,
whistle lead in B, filter-sweep build. Form: intro 4 | A 8 | A' 8 | B 8 | build 4 | drop 8 | B' 8 | C (half-time) 4 | tail 2."""
import json, sys, os
import numpy as np
from synth import *

g = Grid(114, swing_ms=22)
Fm, Db, Ab, Eb = 52, 48, 55, 50   # Em, Cmaj7, G, D (names kept from the first draft in F minor)
CH = {Fm: [0, 3, 7, 10], Db: [0, 4, 7, 11], Ab: [0, 4, 7, 12], Eb: [0, 4, 7, 10]}
prog = [Fm, Fm, Db, Db, Ab, Ab, Eb, Eb]
INTRO = ["intro"] * 4
BODY = ["A"] * 8 + ["A2"] * 8 + ["B"] * 8 + ["build"] * 4 + ["drop"] * 8 + ["B2"] * 8 + ["C"] * 4
plan = INTRO + BODY + BODY + BODY[:2]
mx = Mix(len(plan) * g.bar + 3)
# log-drum hook: (step, semitones over the chord root, length s) - the tune of the song
HOOK = [[(0, 0, .30), (3, 0, .22), (6, 7, .30), (10, 12, .22), (11, 10, .20), (14, 7, .25)],
        [(0, 0, .30), (3, 3, .22), (6, 5, .25), (8, 7, .30), (12, 3, .22), (14, 0, .25)]]
LEAD = [64, 67, 69, 71, 74, 76, 79]   # E minor pentatonic-ish for the whistle
PHR = [[(0, 4, 3), (6, 3, 2), (8, 2, 4), (14, 1, 2)], [(0, 2, 2), (4, 3, 2), (8, 4, 6), (14, 5, 2)], [(0, 6, 3), (6, 5, 2), (8, 4, 3), (12, 3, 4)], [(0, 2, 6), (8, 1, 4), (12, 0, 4)]]

for bar, sec in enumerate(plan):
    k = (bar - 4) % len(BODY) if bar >= 4 else bar
    root = prog[k % 8] if sec != "intro" else prog[bar % 8]
    notes = [root + 12 + i for i in CH[root]]
    half = sec == "C"
    # kick: soft four on the floor (half-time in C, none in the intro, thinning out in the build)
    if sec not in ("intro",):
        steps = (0,) if half else ((0, 4, 8, 12) if sec != "build" else (0, 8) if k % 4 < 2 else ())
        for st in steps:
            t0 = g.at(bar, st)
            mx.add(M(kick, 0.42, 0.6), t0, 0, 0.75)
            mx.kicks.append(t0)
    # shakers: steady swung 16ths
    for st in range(16):
        v = 0.9 if st % 2 else 0.55
        mx.add(M(shaker, v), g.at(bar, st), -0.3, 0.75 if sec != "intro" else 0.6)
    if sec not in ("intro", "C"):
        for st in (2, 6, 10, 14):
            mx.add(M(hat), g.at(bar, st), 0.4, 0.3)
    # rim clack 3-3-2
    if sec not in ("intro",):
        for st in ((0, 3, 6, 8, 11, 14) if not half else (3, 11)):
            mx.add(M(rim), g.at(bar, st), 0.25, 0.42, verb=0.2)
        if sec in ("drop", "B2") and k % 2 == 1:
            mx.add(M(clap), g.at(bar, 12), 0, 0.4, verb=0.3)
    # build: clap roll getting denser
    if sec == "build":
        dens = [4, 4, 2, 1][k % 4]
        for st in range(0, 16, dens):
            mx.add(M(clap), g.at(bar, st), 0, 0.18 + 0.08 * (k % 4), verb=0.2)
    # the log drum: melodic hook (A/A'/drop/B'), sparse in B, two hits per bar in C
    if sec in ("A", "A2", "drop", "B2", "B"):
        hk = HOOK[(k // 2) % 2] if sec != "B" else [(0, 0, .3), (6, 7, .3), (10, 5, .25)]
        for st, semi, ln in hk:
            mx.add(M(log_drum, round(hz(root - 12 + semi), 3), ln, 2.4, 1.0 if sec != "A" else 0.8), g.at(bar, st), 0, 0.95, duck=False)
    if half:
        for st, semi in ((0, 0), (10, 7)):
            mx.add(M(log_drum, round(hz(root - 12 + semi), 3), 0.45), g.at(bar, st), 0, 0.85)
    # e-piano: off-beat chord stabs
    if sec not in ("intro", "build"):
        for st in ((2, 6, 10, 14) if not half else (6, 14)):
            for n in notes[1:]:
                mx.add(M(epiano, round(hz(n), 3), 0.5), g.at(bar, st), 0.3, 0.45, verb=0.3, duck=True)
    # airy pad (filter opens through the build)
    if bar % 2 == 0:
        cut = 1300 if sec != "build" else [700, 1100, 2000, 3600][k % 4]
        mx.add(M(pad, tuple(round(hz(n), 3) for n in notes), round(2 * g.bar, 4), cut, 0.6, 0.8), g.at(bar, 0), 0, 1.0, verb=0.45, duck=True)
    # whistle lead (B sections), kalimba sparkle in the drop
    if sec in ("B", "B2"):
        for st, li, ln in PHR[k % 4]:
            mx.add(M(whistle, round(hz(LEAD[li]), 3), round(ln * g.step * 1.6, 4)), g.at(bar, st), -0.15, 0.85, verb=0.35)
    if sec == "drop":
        for st, li in ((1, 3), (5, 5), (9, 4), (13, 6)):
            mx.add(M(kalimba, round(hz(LEAD[li] + 12), 3)), g.at(bar, st), 0.45, 0.4, verb=0.3)

audio = mx.render(room=2.0, wet=0.26, duck_depth=0.35)
out, ls, le = loop_cut(audio, 4, len(BODY), 2, g)
od = sys.argv[1] if len(sys.argv) > 1 else "."
write_wav(os.path.join(od, "log_drum_lane.wav"), out)
json.dump({"id": "logdrum", "title": "Log Drum Lane", "by": "Claude", "bpm": 114, "key": "E minor", "dur": round(out.shape[1] / SR, 4), "ls": round(ls, 6), "le": round(le, 6), "loop": 1}, open(os.path.join(od, "log_drum_lane.json"), "w"))
print("log_drum_lane", round(out.shape[1] / SR, 1), "s loop", round(ls, 3), round(le, 3))

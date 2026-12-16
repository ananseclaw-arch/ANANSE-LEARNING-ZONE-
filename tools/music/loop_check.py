"""loop_check.py: decode every assets/music/*.m4a and re-check loudness + the loop (on the DECODED audio) -> markdown table on stdout"""
import json, glob, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from analyze import load, loudness, loopcorr, tempo, key, SR
print("| song | by | dur s | BPM | key | LUFS | peak dBTP | loop | ls -> le (s) | decoded loop corr (100 ms, +-20 ms search) |\n|---|---|---|---|---|---|---|---|---|---|")
for f in ["kente_sunrise", "log_drum_lane", "starhaven_run", "midnight_mall_dash"]:
    p = f"assets/music/{f}.m4a"
    m = json.load(open(f"tools/music/meta_{f}.json"))
    x = load(p)
    I, TP = loudness(p)
    lc = loopcorr(x, m["ls"], m["le"], search=int(0.02 * SR)) if m.get("loop") else None
    b, _, _ = tempo(x.mean(0))
    print(f"| {m['title']} | {m['by']} | {x.shape[1]/SR:.1f} | {b:.1f} | {m.get('key') or key(x.mean(0))} | {I} | {TP} | {'loops' if m.get('loop') else 'plays through, fades, next song'} | {m['ls']:.3f} -> {m['le']:.3f} | {('%.4f (offset %d samples)' % lc) if lc else '-'} |")

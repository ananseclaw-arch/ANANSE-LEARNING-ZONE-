"""previews.py <out dir>: 30-s preview of each song, cut from its busiest 30 s after the intro (highest RMS), 0.3 s fades, .m4a + .mp3"""
import sys, os, json, subprocess
import numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from analyze import load, SR
OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
for n, (f, by) in enumerate([("kente_sunrise", "CLAUDE"), ("log_drum_lane", "CLAUDE"), ("starhaven_run", "GEMINI"), ("midnight_mall_dash", "GEMINI")], 1):
    x = load(f"assets/music/{f}.m4a")
    m = json.load(open(f"tools/music/meta_{f}.json"))
    e = np.convolve(x.mean(0) ** 2, np.ones(SR) / SR, "valid")[::SR // 10]   # 1-s RMS every 0.1 s
    s0 = max(8.0, m["ls"])
    best, bt = -1, s0
    for t in np.arange(s0, x.shape[1] / SR - 31, 0.5):
        v = e[int(t * 10): int((t + 30) * 10)].mean()
        if v > best:
            best, bt = v, t
    base = os.path.join(OUT, f"{n:02d}_{f}_{by}")
    af = "afade=t=in:d=0.3,afade=t=out:st=29.7:d=0.3"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{bt:.2f}", "-t", "30", "-i", f"assets/music/{f}.m4a", "-af", af, "-c:a", "aac_at", "-b:a", "96k", base + ".m4a"], check=True)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{bt:.2f}", "-t", "30", "-i", f"assets/music/{f}.m4a", "-af", af, "-c:a", "libmp3lame", "-b:a", "128k", base + ".mp3"], check=True)
    print(os.path.basename(base), "from", round(bt, 1), "s")

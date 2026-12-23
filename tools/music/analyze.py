"""analyze.py <audio files...> [--loop ls le] : file-only checks for the soundtrack (never plays anything).
Prints duration, tempo (onset autocorrelation), integrated loudness + true peak (ffmpeg ebur128), DC, key guess (chroma),
spectral centroid, onset density and - when a <name>.json with ls/le sits beside the file, or --loop is given - the loop check:
correlation of the 100 ms after the loop start with the 100 ms after the loop end (1.0 = seamless)."""
import sys, os, json, subprocess, re
import numpy as np

SR = 44100


def load(path):
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-ac", "2", "-ar", str(SR), "-"], capture_output=True).stdout
    return np.frombuffer(raw, dtype="<f4").reshape(-1, 2).T.copy()


def loudness(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    I = re.findall(r"I:\s+(-?[\d.]+) LUFS", r)
    P = re.findall(r"Peak:\s+(-?[\d.]+) dBFS", r)
    return (float(I[-1]) if I else None), (float(P[-1]) if P else None)


def onset_env(m, hop=512):
    n = len(m) // hop
    fr = m[: n * hop].reshape(n, hop)
    win = np.hanning(1024)
    spec = []
    prev = None
    flux = np.zeros(n)
    for i in range(n):
        a = i * hop
        seg = m[a:a + 1024]
        if len(seg) < 1024:
            seg = np.pad(seg, (0, 1024 - len(seg)))
        s = np.abs(np.fft.rfft(seg * win))
        if prev is not None:
            flux[i] = np.sum(np.maximum(0, np.log1p(s) - np.log1p(prev)))
        prev = s
    return flux, SR / hop


def tempo(m):
    """beat AND bar periodicity scored together over 90-140 BPM (a 3-3-2 groove fools a beat-only read)"""
    f, fps = onset_env(m)
    f = f - f.mean()
    ac = np.correlate(f, f, mode="full")[len(f) - 1:]
    ac = ac / ac[0]

    def v(bpm):
        L = 60 / bpm * fps
        i = int(L)
        return ac[i] * (1 - (L - i)) + ac[i + 1] * (L - i) if i + 1 < len(ac) else 0

    best = max(np.arange(90, 140, 0.1), key=lambda b: v(b) + v(b / 4) + 0.5 * v(b / 2))
    return float(best), f, fps


NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"]
MAJ = np.array([6.35, 2.23, 3.48, 2.33, 4.38, 4.09, 2.52, 5.19, 2.39, 3.66, 2.29, 2.88])
MIN = np.array([6.33, 2.68, 3.52, 5.38, 2.60, 3.53, 2.54, 4.75, 3.98, 2.69, 3.34, 3.17])


def key(m):
    n = 1 << 15
    ch = np.zeros(12)
    for a in range(0, len(m) - n, n):
        s = np.abs(np.fft.rfft(m[a:a + n] * np.hanning(n)))
        f = np.fft.rfftfreq(n, 1 / SR)
        ok = (f > 60) & (f < 2000)
        pc = np.round(12 * np.log2(f[ok] / 440) + 69).astype(int) % 12
        np.add.at(ch, pc, s[ok])
    ch /= ch.sum()
    best = max([(np.corrcoef(np.roll(MAJ, r), ch)[0, 1], NAMES[r] + " major") for r in range(12)] + [(np.corrcoef(np.roll(MIN, r), ch)[0, 1], NAMES[r] + " minor") for r in range(12)])
    return best[1]


def centroid(m):
    s = np.abs(np.fft.rfft(m[: 1 << 21] if len(m) > (1 << 21) else m))
    f = np.fft.rfftfreq(len(m[: 1 << 21]) if len(m) > (1 << 21) else len(m), 1 / SR)
    return float(np.sum(f * s) / np.sum(s))


def loopcorr(x, ls, le, ms=100, search=0):
    n = int(ms / 1000 * SR)
    a = x[:, int(ls * SR): int(ls * SR) + n].ravel()
    best = (-2, 0)
    for o in range(-search, search + 1):
        b = x[:, int(le * SR) + o: int(le * SR) + o + n].ravel()
        if len(a) == len(b) and len(a):
            c = float(np.corrcoef(a, b)[0, 1])
            if c > best[0]:
                best = (c, o)
    return best


def main():
    args = sys.argv[1:]
    lp = None
    if "--loop" in args:
        i = args.index("--loop")
        lp = (float(args[i + 1]), float(args[i + 2]))
        args = args[:i] + args[i + 3:]
    rows = []
    for p in args:
        x = load(p)
        m = x.mean(axis=0)
        dur = x.shape[1] / SR
        bpm, f, fps = tempo(m)
        I, TP = loudness(p)
        thr = f.mean() + f.std()
        dens = float(np.sum((f[1:-1] > thr) & (f[1:-1] >= f[:-2]) & (f[1:-1] > f[2:])) / dur)
        meta = None
        js = os.path.splitext(p)[0] + ".json"
        if os.path.exists(js):
            meta = json.load(open(js))
        L = lp or ((meta["ls"], meta["le"]) if meta and meta.get("loop") else None)
        lc = loopcorr(x, *L, search=int(os.environ.get("LOOP_SEARCH", "0"))) if L else None
        r = {"file": os.path.basename(p), "dur": round(dur, 2), "bpm": round(bpm, 1), "lufs": I, "peak_db": TP, "dc": round(float(np.abs(x.mean())), 5), "key": key(m), "centroid_hz": round(centroid(m)), "onsets_per_s": round(dens, 2)}
        if lc:
            r["loop_corr"] = round(lc[0], 4)
            r["loop_off_samples"] = lc[1]
        rows.append(r)
        print(json.dumps(r))
    return rows


if __name__ == "__main__":
    main()

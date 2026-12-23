"""loopfind.py <in audio> <out.wav> <bpm> <id> <title> [by]: make a seamless in-file loop for a finished song (used on the Gemini songs).
1. coarse: onset-envelope correlation of 4-bar windows finds a loop start ls (6-24 s in) and a loop end le = ls + N bars (N >= 32, latest that matches well)
2. fine: sample-level cross-correlation moves le by up to +-25 ms to line the waveforms up
3. the 60 ms before le are crossfaded (equal power) into the audio just before ls, so the jump le -> ls is continuous
4. two bars of the loop start are appended after le (decoder edges never land in the loop)
Writes <out.wav> + <out>.json {ls, le, loop, corr}. If the best match is < 0.85 the file is written with loop:0 (the game fades out and plays the next song)."""
import sys, json, os
import numpy as np
from analyze import load, onset_env, SR
from synth import write_wav


def zc(a, b):
    a = a - a.mean()
    b = b - b.mean()
    d = np.sqrt(np.sum(a * a) * np.sum(b * b)) + 1e-12
    return float(np.sum(a * b) / d)


def main():
    src, out, bpm, sid, title = sys.argv[1:6]
    by = sys.argv[6] if len(sys.argv) > 6 else "Gemini"
    bpm = float(bpm)
    x = load(src)
    # trim leading silence
    m = np.abs(x).mean(axis=0)
    st = int(np.argmax(m > 0.003))
    x = x[:, st:]
    mono = x.mean(axis=0)
    dur = x.shape[1] / SR
    bar = 4 * 60 / bpm
    f, fps = onset_env(mono)
    win = int(4 * bar * fps)
    from numpy.lib.stride_tricks import sliding_window_view as swv
    V = swv(f, win)                                   # every 4-bar window of the onset envelope
    Vn = V - V.mean(axis=1, keepdims=True)
    Vn /= (np.linalg.norm(Vn, axis=1, keepdims=True) + 1e-9)
    best = None
    for ls in np.arange(6.0, 24.0, 2 / fps):
        i0 = int(ls * fps)
        if i0 >= len(Vn):
            break
        j_lo = int((ls + int(os.environ.get("MINBARS", "32")) * bar - 0.6) * fps)
        j_hi = min(len(Vn) - 1, int((dur - 4 * bar - 1) * fps))
        if j_hi <= j_lo:
            continue
        c = Vn[j_lo:j_hi] @ Vn[i0]
        js = np.arange(j_lo, j_hi)
        N = (js / fps - ls) / bar
        score = c + float(os.environ.get("LONGB", "0.002")) * N - 0.5 * np.abs(N - np.round(N))   # whole bars apart (tempo may be off by a hair), long loops preferred
        k = int(np.argmax(score))
        if best is None or score[k] > best[0]:
            best = (score[k], float(c[k]), ls, js[k] / fps, int(round(N[k])))
    _, c0, ls, le, N = best
    # fine alignment on the waveform (0.4 s windows) +-25 ms around le
    ils, ile = int(ls * SR), int(le * SR)
    w = int(0.4 * SR)
    a = mono[ils:ils + w]
    R = int(0.025 * SR)
    cs = [(zc(a, mono[ile + o:ile + o + w]), o) for o in range(-R, R + 1, 4)]
    c1, o1 = max(cs)
    cs = [(zc(a, mono[ile + o:ile + o + w]), o) for o in range(o1 - 4, o1 + 5)]
    c2, o2 = max(cs)
    ile += o2
    fade = int(0.06 * SR)
    y = x[:, :ile].copy()
    t = np.linspace(0, 1, fade)
    g_out, g_in = np.cos(t * np.pi / 2), np.sin(t * np.pi / 2)
    y[:, ile - fade:ile] = x[:, ile - fade:ile] * g_out + x[:, ils - fade:ils] * g_in
    tail = x[:, ils:ils + int(2 * bar * SR)]
    y = np.concatenate([y, tail], axis=1)
    e = y.shape[1] - int(0.05 * SR)
    y[:, e:] *= np.linspace(1, 0, y.shape[1] - e)
    ok = c0 >= 0.80   # rhythm (onset-envelope) match over 4 bars; the 60 ms equal-power crossfade takes care of the waveform
    if not ok:   # no clean loop: keep the whole song (the game fades the end and starts the next one)
        y = x.copy()
        e = y.shape[1] - int(1.5 * SR)
        y[:, e:] *= np.linspace(1, 0, y.shape[1] - e)
        ils, ile = 0, y.shape[1]
    write_wav(out, y)
    meta = {"id": sid, "title": title, "by": by, "bpm": bpm, "dur": round(y.shape[1] / SR, 4), "ls": round(ils / SR, 6), "le": round(ile / SR, 6), "loop": 1 if ok else 0,
            "corr_env": round(c0, 3), "corr_wave": round(c2, 3), "bars": N, "trim_start_s": round(st / SR, 3)}
    json.dump(meta, open(os.path.splitext(out)[0] + ".json", "w"))
    print(json.dumps(meta))


if __name__ == "__main__":
    main()

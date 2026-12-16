"""Tiny numpy-only synth + sequencer for the Grand Fable GP soundtrack (job 1216-1515). No samples, no outside audio:
every sound is built from sine waves, noise and envelopes here, so the songs are original and copyright-free.
Instruments return mono float arrays; Mix places them on a stereo timeline with pan + gain and sends to a reverb bus."""
import numpy as np

SR = 44100
rfft, irfft = np.fft.rfft, np.fft.irfft


def hz(m):
    """MIDI note number -> Hz"""
    return 440.0 * 2 ** ((m - 69) / 12.0)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def fft_filter(x, lo=0.0, hi=SR / 2, soft=0.15):
    """band-pass by FFT with soft (raised-cosine, in octaves) edges"""
    n = len(x)
    N = 1 << int(np.ceil(np.log2(max(n, 2))))
    X = rfft(x, N)
    f = np.fft.rfftfreq(N, 1 / SR)
    g = np.ones_like(f)
    if lo > 0:
        r = np.log2(np.maximum(f, 1) / lo) / soft
        g *= np.clip(0.5 + 0.5 * r, 0, 1)
    if hi < SR / 2:
        r = np.log2(hi / np.maximum(f, 1)) / soft
        g *= np.clip(0.5 + 0.5 * r, 0, 1)
    return irfft(X * g, N)[:n]


class Rng:
    def __init__(s, seed):
        s.r = np.random.default_rng(seed)

    def noise(s, n):
        return s.r.uniform(-1, 1, n)


_R = Rng(1216)


def env_ad(n, a, d):
    """attack (s) then exponential decay with time constant d (s)"""
    t = np.arange(n) / SR
    e = np.exp(-t / max(d, 1e-4))
    na = int(a * SR)
    if na > 0:
        e[:na] *= np.linspace(0, 1, na)
    return e


# ---------------------------------------------------------------- drums / percussion
def kick(dur=0.42, punch=1.0):
    t = tt(dur)
    f = 46 + 80 * np.exp(-t * 32)
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t * 7.5)
    click = fft_filter(_R.noise(len(t)), 1500, 6000) * np.exp(-t * 300) * 0.4
    return np.tanh(1.6 * (body + click * punch)) * 0.95


def log_drum(f0, dur=0.42, drive=2.4, bright=1.0):
    """amapiano 'log drum': a sine that drops in pitch fast, saturated, woody decay"""
    t = tt(dur)
    f = f0 * (1 + 1.1 * np.exp(-t * 45))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.25 * np.sin(2 * ph) * np.exp(-t * 20) * bright
    x = np.tanh(drive * x) / np.tanh(drive)
    e = np.exp(-t * 6.5)
    e[: int(0.003 * SR)] *= np.linspace(0, 1, int(0.003 * SR))
    return fft_filter(x * e, 30, 1800 * bright) * 0.9


def rim(dur=0.08):
    t = tt(dur)
    n = fft_filter(_R.noise(len(t)), 1400, 4200) * np.exp(-t * 80)
    b = np.sin(2 * np.pi * 420 * t) * np.exp(-t * 90)
    return (n * 0.7 + b * 0.6) * 0.8


def clap(dur=0.25):
    t = tt(dur)
    e = np.zeros_like(t)
    for o in (0, 0.011, 0.022):
        k = int(o * SR)
        e[k:] += np.exp(-(t[: len(t) - k]) * 60)
    n = fft_filter(_R.noise(len(t)), 900, 5500) * e
    return n * 0.6


def shaker(vel=1.0, dur=0.09):
    t = tt(dur)
    x = np.diff(_R.noise(len(t) + 1))
    x = fft_filter(x, 4500, 14000)
    e = env_ad(len(t), 0.008, 0.028)
    return x * e * vel * 0.5


def hat(open_=False):
    dur = 0.28 if open_ else 0.06
    t = tt(dur)
    x = fft_filter(_R.noise(len(t)), 7000, 16000)
    return x * np.exp(-t * (14 if open_ else 70)) * 0.45


def conga(f0, slap=False, dur=0.35, bend=0.0):
    t = tt(dur)
    f = f0 * (1 + bend * np.exp(-t * 12))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) * np.exp(-t * 11) + 0.35 * np.sin(1.52 * ph) * np.exp(-t * 18)
    if slap:
        x += fft_filter(_R.noise(len(t)), 800, 5000) * np.exp(-t * 70) * 0.8
    return np.tanh(1.3 * x) * 0.6


# ---------------------------------------------------------------- tonal instruments
def guitar(f0, dur=0.5, bright=1.0):
    """clean highlife guitar pluck: decaying harmonics, a touch of inharmonicity, two slightly detuned voices"""
    t = tt(dur)
    x = np.zeros_like(t)
    for det in (1.0, 1.0035):
        for k in range(1, 10):
            fk = f0 * det * k * (1 + 0.0007 * k * k)
            if fk > 9000:
                break
            amp = (1.0 / k ** 1.15) * (bright if k > 3 else 1.0)
            x += amp * np.sin(2 * np.pi * fk * t + k) * np.exp(-t * (3.2 + 1.8 * k))
    x += fft_filter(_R.noise(len(t)), 1500, 6000) * np.exp(-t * 200) * 0.15
    return x * 0.22


def marimba(f0, dur=0.6):
    t = tt(dur)
    x = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 5.5) + 0.32 * np.sin(2 * np.pi * f0 * 3.93 * t) * np.exp(-t * 22) + 0.08 * np.sin(2 * np.pi * f0 * 9.2 * t) * np.exp(-t * 45)
    x[: 60] *= np.linspace(0, 1, 60)
    return x * 0.42


def kalimba(f0, dur=0.7):
    t = tt(dur)
    x = np.sin(2 * np.pi * f0 * t) * np.exp(-t * 4.0) + 0.22 * np.sin(2 * np.pi * f0 * 5.4 * t) * np.exp(-t * 30)
    x[: 40] *= np.linspace(0, 1, 40)
    return x * 0.36


def epiano(f0, dur=0.7, idx=2.2):
    t = tt(dur)
    I = idx * np.exp(-t * 6)
    x = np.sin(2 * np.pi * f0 * t + I * np.sin(2 * np.pi * f0 * t)) * np.exp(-t * 3.0)
    x[: 80] *= np.linspace(0, 1, 80)
    return x * 0.3


def brass(freqs, dur=0.22):
    """short punchy synth-brass stab (bright saw-ish harmonics, fast filter close)"""
    t = tt(dur)
    x = np.zeros_like(t)
    for f0 in freqs:
        for k in range(1, 12):
            if f0 * k > 8000:
                break
            x += (1 / k) * np.sin(2 * np.pi * f0 * k * t + 0.3 * k) * np.exp(-t * (6 + 2.2 * k))
    e = env_ad(len(t), 0.012, 0.12)
    return np.tanh(1.4 * x * e) * 0.22


def pad(freqs, dur, cut=1800, att=0.25, rel=0.6):
    """warm pad: detuned saws (additive, band-limited) through a low-pass, slow attack"""
    n = int(dur * SR)
    t = np.arange(n) / SR
    x = np.zeros(n)
    for f0 in freqs:
        for det in (0.996, 1.0, 1.004):
            for k in range(1, 14):
                if f0 * k > min(cut * 2.5, 9000):
                    break
                x += (1 / k) * np.sin(2 * np.pi * f0 * det * k * t + det * 7 * k)
    x = fft_filter(x, 80, cut, 0.4)
    e = np.ones(n)
    na, nr = int(att * SR), int(min(rel, dur * 0.5) * SR)
    e[:na] = np.linspace(0, 1, na)
    e[n - nr:] *= np.linspace(1, 0, nr)
    return x * e * 0.05 / max(1, len(freqs)) * 3


def bass(f0, dur=0.4, glide_from=None):
    t = tt(dur)
    f = np.full_like(t, f0)
    if glide_from:
        f = f0 + (glide_from - f0) * np.exp(-t * 40)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.08 * np.sin(3 * ph)
    e = env_ad(len(t), 0.006, dur * 0.7)
    rel = int(0.03 * SR)
    e[-rel:] *= np.linspace(1, 0, rel)
    return np.tanh(1.2 * x * e) * 0.5


def whistle(f0, dur=0.4, vib=5.5):
    """soft whistle / flute lead (wordless, no voice)"""
    t = tt(dur)
    f = f0 * (1 + 0.006 * np.sin(2 * np.pi * vib * t) * np.clip(t * 4, 0, 1))
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.12 * np.sin(2 * ph)
    br = fft_filter(_R.noise(len(t)), f0 * 0.8, f0 * 2.5) * 0.12
    e = env_ad(len(t), 0.03, 10)
    rel = int(min(0.08, dur / 3) * SR)
    e[-rel:] *= np.linspace(1, 0, rel)
    return (x + br) * e * 0.22


# ---------------------------------------------------------------- mixing
class Mix:
    def __init__(s, seconds):
        n = int(seconds * SR) + SR
        s.L = np.zeros(n)
        s.R = np.zeros(n)
        s.vL = np.zeros(n)   # reverb send
        s.vR = np.zeros(n)
        s.duckable = np.zeros((2, n))   # bus that gets side-chained by the kick
        s.kicks = []

    def add(s, x, at, pan=0.0, gain=1.0, verb=0.0, duck=False):
        i = int(at * SR)
        if i >= len(s.L):
            return
        x = x[: len(s.L) - i] * gain
        lg, rg = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
        if duck:
            s.duckable[0, i:i + len(x)] += x * lg
            s.duckable[1, i:i + len(x)] += x * rg
        else:
            s.L[i:i + len(x)] += x * lg
            s.R[i:i + len(x)] += x * rg
        if verb:
            s.vL[i:i + len(x)] += x * lg * verb
            s.vR[i:i + len(x)] += x * rg * verb

    def render(s, room=1.6, wet=0.22, duck_depth=0.45):
        n = len(s.L)
        # side-chain: dip the duck bus after every kick
        g = np.ones(n)
        rel = int(0.22 * SR)
        shape = 1 - duck_depth * np.exp(-np.arange(rel) / (0.07 * SR))
        for k in s.kicks:
            i = int(k * SR)
            if i < n:
                m = min(rel, n - i)
                g[i:i + m] = np.minimum(g[i:i + m], shape[:m])
        L = s.L + s.duckable[0] * g
        R = s.R + s.duckable[1] * g
        # reverb: FFT convolution with a decaying stereo noise tail (different noise per side = width)
        m = int(room * SR)
        tr = np.arange(m) / SR
        ir = np.exp(-tr * 6.9 / room)
        irL = fft_filter(np.random.default_rng(7).uniform(-1, 1, m), 200, 7000) * ir
        irR = fft_filter(np.random.default_rng(8).uniform(-1, 1, m), 200, 7000) * ir
        irL /= np.sqrt(np.sum(irL ** 2))
        irR /= np.sqrt(np.sum(irR ** 2))
        N = 1 << int(np.ceil(np.log2(n + m)))
        wL = irfft(rfft(s.vL, N) * rfft(irL, N), N)[:n]
        wR = irfft(rfft(s.vR, N) * rfft(irR, N), N)[:n]
        L = L + wet * wL
        R = R + wet * wR
        out = np.stack([L, R])
        out -= out.mean(axis=1, keepdims=True)   # no DC
        pk = np.max(np.abs(out)) + 1e-9
        out = np.tanh(1.3 * out / pk) / np.tanh(1.3)   # gentle limiter
        return out * 0.89


class Grid:
    """bar/step clock with swing (16th steps)"""

    def __init__(s, bpm, swing_ms=0.0):
        s.bpm = bpm
        s.beat = 60.0 / bpm
        s.bar = 4 * s.beat
        s.step = s.beat / 4
        s.sw = swing_ms / 1000.0

    def at(s, bar, step=0.0):
        st = int(step)
        return bar * s.bar + step * s.step + (s.sw if st % 2 == 1 else 0.0)


def write_wav(path, stereo):
    import wave
    x = np.clip(stereo.T, -1, 1)
    pcm = (x * 32767).astype("<i2")
    with wave.open(path, "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pcm.tobytes())


def loop_cut(stereo, intro_bars, body_bars, tail_bars, g):
    """The song is rendered as intro + body + body + tail. Keep intro + the SECOND body + tail: the second body was preceded by the
    first body's end, so the audio right after the loop end equals the audio right after the loop start (reverb tails included).
    Returns (audio, loop_start_s, loop_end_s)."""
    i0 = int(round(intro_bars * g.bar * SR))
    b = int(round(body_bars * g.bar * SR))
    tl = int(round(tail_bars * g.bar * SR))
    out = np.concatenate([stereo[:, :i0], stereo[:, i0 + b: i0 + 2 * b + tl]], axis=1)
    fade = int(0.012 * SR)   # tiny crossfade at the intro->body splice (only reverb tails differ there)
    a = stereo[:, i0:i0 + fade]
    bb = stereo[:, i0 + b:i0 + b + fade]
    w = np.linspace(0, 1, fade)
    out[:, i0:i0 + fade] = a * (1 - w) + bb * w
    end = out.shape[1] - int(0.05 * SR)
    out[:, end:] *= np.linspace(1, 0, out.shape[1] - end)
    return out, i0 / SR, (i0 + b) / SR


_MEMO = {}


def M(fn, *a, **k):
    """memoised one-shot: the same call always returns the identical sound (noise included), so repeated bars are sample-identical"""
    key = (fn.__name__, a, tuple(sorted(k.items())))
    if key not in _MEMO:
        _MEMO[key] = fn(*a, **k)
    return _MEMO[key]

# Grand Fable GP - Palm River Rush RACE BOATS (job 1216-2102-a505): six realistic powerboats, three hull families, built headless
# in Blender 4.2 LTS and exported to GLB (one per showroom car: "your car becomes its boat").
#   vee  (ember Ember Wave, tide Tide Skimmer)   deep-V offshore racer: sharp raked stem, flared bow, hard chines, two spray strakes a
#        side, two transverse steps, 22 deg deadrise aft, chrome rub rail, recessed cockpit with coaming, two bolster seats with a
#        helmeted driver + throttle man, dash, engine hatch with scoops, transom bracket with twin outboards (cowl, mid-section,
#        anti-cavitation plate, gearcase, skeg, 3-blade prop), trim tabs, cleats, grab rails, stern light, exhaust tips.
#        ember: raked wrap windscreen on a metal frame.  tide: enclosed canopy.
#   cat  (falcon Falcon Cat, formula Volta Cat)  tunnel-hull race catamaran: two stepped sponsons, tunnel roof, centre pod with an
#        enclosed fighter-style canopy, intakes, sponson tip fins.  falcon: twin outboards.  formula: one big outboard + tall rear wing.
#   jet  (kente Kente Star, shogun Shogun Jet)   sport jet boat: fuller flared bow, wrap-round framed windscreen, walk-through,
#        four seats, radar arch (shogun with a light bar, kente a low sport arch), swim platform, jet nozzle + reverse bucket, intakes.
# Run:  Blender -b -P tools/cars3d/build_boats.py -- [--out DIR] [--render DIR] [--json boats.json] [ids...]
# Game coordinates (x = boat's left, y up, z = bow, metres; y = 0 is the waterline at rest), mapped to Blender (x, -z, y) by
# build_fleet.py's helpers (executed above its "main" marker, nothing copied or changed). Node layout: boat_<id> (root) -> hull.
# Materials the game maps by name: paint (car colour), paint2 (second colour), bottom, deck, carbon, chrome, glass, seat, engine,
# prop, helmet, suit, tail, band (UV strip along both sides: kente / stripes), decal (number panels: UV 0..1 per panel).
# No text, logos or brand marks anywhere in the models - the number is drawn by the game on the decal panels.
import os, sys, math, json

HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "build_fleet.py")).read()
exec(compile(_src[:_src.index("# ================================================================ main")], "build_fleet.py", "exec"))
OUTDIR_B = OUTDIR if OUTDIR != os.path.join(ROOT, "assets", "cars3d") else os.path.join(ROOT, "assets", "cars3d")
JSON_B = JSON if (JSON and not JSON.endswith("fleet.json")) else os.path.join(OUTDIR_B, "boats.json")

SPECS = {
    "ember":   dict(hull="vee", L=8.2, Bm=2.40, paint="#e8421a", paint2="#f5f1e8", screen="wrap", seats=2, engines=2),
    "tide":    dict(hull="vee", L=8.2, Bm=2.36, paint="#0fa3b1", paint2="#f2c230", screen="canopy", seats=2, engines=2),
    "falcon":  dict(hull="cat", L=7.6, Bm=2.60, paint="#d1121c", paint2="#f5f1e8", engines=2, wing=False),
    "formula": dict(hull="cat", L=7.6, Bm=2.60, paint="#4a1c8c", paint2="#f2a900", engines=1, wing=True),
    "kente":   dict(hull="jet", L=7.0, Bm=2.50, paint="#f2c230", paint2="#1f7a3a", arch="sport", seats=4),
    "shogun":  dict(hull="jet", L=7.0, Bm=2.50, paint="#f4f4f2", paint2="#1d2430", arch="radar", seats=4),
}
ORDER_B = ["ember", "tide", "falcon", "formula", "kente", "shogun"]

def boat_mats(S):
    global M, MAT_ORDER
    M = {
        "paint": mat("paint", srgb(S["paint"]), 0.22, 0.05),
        "paint2": mat("paint2", srgb(S["paint2"]), 0.24, 0.05),
        "bottom": mat("bottom", srgb("#23262c"), 0.45, 0.05),
        "deck": mat("deck", srgb("#5d6066"), 0.85, 0.0),
        "carbon": mat("carbon", srgb("#16171b"), 0.4, 0.25),
        "chrome": mat("chrome", srgb("#e6e9ee"), 0.1, 1.0),
        "glass": mat("glass", srgb("#1a2a38"), 0.05, 0.2),
        "seat": mat("seat", srgb("#2a2d33"), 0.7, 0.0),
        "engine": mat("engine", srgb("#121316"), 0.2, 0.3),
        "prop": mat("prop", srgb("#b8bcc3"), 0.25, 1.0),
        "helmet": mat("helmet", srgb("#f4f4f2"), 0.2, 0.05),
        "suit": mat("suit", srgb("#1b1c22"), 0.7, 0.0),
        "tail": mat("tail", srgb("#b0000a"), 0.25, 0.0, emit=(1, 0.05, 0.03), emit_str=0.6),
        "band": mat("band", srgb(S["paint"]), 0.3, 0.0),
        "decal": mat("decal", (1, 1, 1), 0.35, 0.0),
    }
    MAT_ORDER = list(M.keys())

def ss(t): t = clamp(t); return t * t * (3 - 2 * t)

# ------------------------------------------------------------------ monohull (vee + jet)
def mono_hull(b, S, jet=False, ox=0.0, Bm=None, L=None, sponson=False, cockpit=True):
    """Lofted closed hull + deck. Returns helpers (sheer(u), beam(u), zof(u), deck_y(u,x))."""
    L = L or S["L"]; Bm = Bm or S["Bm"]
    steps = [] if jet else [0.30, 0.46]
    U = []
    n = 46
    for k in range(n + 1):
        u = k / n; u = u ** 1.0
        U.append((u, None))
    for st in steps:            # duplicate stations at each step: aft side (higher bottom) then forward side
        U.append((st, "a")); U.append((st, "f"))
    U.sort(key=lambda p: (p[0], 0 if p[1] == "a" else 1))
    U = [p for p in U if not (p[1] is None and any(abs(p[0] - s) < 1e-6 for s in steps))]
    full = 0.85 if jet else 0.55
    def beam(u):
        if u < 0.42: return Bm / 2 * (0.93 + 0.07 * math.sin(u / 0.42 * PI / 2))
        t = (u - 0.42) / 0.58
        return Bm / 2 * max(0.0, 1 - min(1.0, t) ** 2.0) ** full
    def sheer(u): return (0.86 if jet else 0.74) + (0.30 if jet else 0.36) * ss((u - 0.35) / 0.65) ** 1.4
    def keel(u):
        base = -0.34 if not jet else -0.30
        return base + (0.95 if not jet else 0.85) * ss((u - 0.55) / 0.45) ** 1.7
    def dead(u): return math.radians((18 if jet else 22) + (30 if jet else 26) * ss((u - 0.45) / 0.55))
    def zof(u): return -L / 2 + u * L
    cock = (0.18, 0.56) if not jet else (0.12, 0.60)
    if sponson: cock = None
    if not cockpit: cock = None
    def cw(u):
        if not cock: return 0.0
        a, c = cock
        w = (Bm / 2 - (0.36 if not jet else 0.26))
        return w * ss((u - a) / 0.05) * ss((c - u) / 0.07)
    def cd(u):
        if not cock: return 0.0
        a, c = cock
        return (0.55 if not jet else 0.62) * ss((u - a) / 0.04) * ss((c - u) / 0.05)
    R = []; mats = []
    for (u, tag) in U:
        bw = beam(u); yk = keel(u); d = dead(u); ysh = sheer(u)
        stepoff = 0.0
        for st in steps:
            if u < st or (abs(u - st) < 1e-6 and tag == "a"): stepoff += 0.035
        yk2 = yk + stepoff
        bc = bw * 0.90                              # chine half-beam
        yc = yk2 + math.tan(d) * bc
        if yc > ysh - 0.25: yc = ysh - 0.25
        rake = ss((u - 0.86) / 0.14) ** 2 * 0.55    # raked stem: lower points pulled aft near the bow
        z0 = zof(u)
        def P(x, y):
            f = (ysh - y) / max(0.01, ysh - yk2)
            return (ox + x, y, z0 - rake * f)
        dy = lambda x: yk2 + math.tan(d) * x
        flare = bw * (1.0 + (0.05 if not jet else 0.04) * ss((u - 0.5) / 0.5))
        hw = max(bw, 1e-4)
        crown = ysh + 0.08 + 0.12 * ss((u - 0.3) / 0.7)
        cwu = min(cw(u), hw * 0.86); cdu = cd(u)
        half = [
            (P(0.0, yk2), "bottom"),
            (P(0.30 * bc, dy(0.30 * bc)), "bottom"),
            (P(0.30 * bc + 0.025, dy(0.30 * bc) + 0.006), "bottom"),
            (P(0.62 * bc, dy(0.62 * bc) + 0.006), "bottom"),
            (P(0.62 * bc + 0.025, dy(0.62 * bc) + 0.012), "bottom"),
            (P(bc, yc + 0.012), "bottom"),
            (P(bc + 0.06 * hw / max(hw, 0.3), yc + 0.016), "paint2"),
            (P(bc + 0.065 * hw / max(hw, 0.3) + 0.01, yc + 0.09), "paint"),
            (P(lerp(bc, flare, 0.42) + 0.04 * min(1, hw), lerp(yc, ysh, 0.42)), "band"),
            (P(lerp(bc, flare, 0.66) + 0.04 * min(1, hw), lerp(yc, ysh, 0.64)), "paint"),
            (P(flare + 0.025 * min(1, hw * 3), ysh - 0.05), "chrome"),
            (P(flare + 0.03 * min(1, hw * 3), ysh), "chrome"),
            (P(flare - 0.02, ysh + 0.035), "paint"),
            (P(flare * 0.72, lerp(ysh + 0.035, crown, 0.6)), "paint"),
            (P(cwu + 0.10 * (cwu > 0.01), crown - 0.005), "carbon" if cwu > 0.01 else "paint"),
            (P(cwu + 0.04 * (cwu > 0.01), crown + 0.03 * (cwu > 0.01)), "deck" if cwu > 0.01 else "paint"),
            (P(cwu, crown - 0.04 * (cwu > 0.01)), "deck"),
            (P(cwu * 0.92, crown - cdu), "deck"),
            (P(0.0, crown - cdu), "deck"),
        ]
        # full ring: port half (x>0) from keel round to the centre of the deck, then starboard back down (mirrored)
        ring = [p for p, m in half]
        rm = [m for p, m in half]
        mir = [(2 * ox - p[0], p[1], p[2]) for p, m in reversed(half[1:-1])]
        R.append(ring + mir)
        mats.append(rm[:-1] + [rm[-2]] + [half[k][1] for k in range(len(half) - 3, -1, -1)])
    # loft with per-segment materials
    idx = [[b.vert(p) for p in ring] for ring in R]; nn = len(R[0])
    seg_m = mats[0]
    for a in range(len(idx) - 1):
        for i in range(nn):
            j = (i + 1) % nn
            m = seg_m[i] if i < len(seg_m) else "paint"
            q = [idx[a][i], idx[a][j], idx[a + 1][j], idx[a + 1][i]]
            if m == "band":
                pa, pb = R[a][i], R[a][j]; lo_i = pa[1] < pb[1]
                uv = [((R[a][i][2] + L / 2) / L, 0 if lo_i else 1), ((R[a][j][2] + L / 2) / L, 1 if lo_i else 0),
                      ((R[a + 1][j][2] + L / 2) / L, 1 if lo_i else 0), ((R[a + 1][i][2] + L / 2) / L, 0 if lo_i else 1)]
                b.face(q, m, uv=uv)
            else: b.face(q, m)
    b.face(list(reversed(idx[0])), "paint2")       # transom
    # bow: close with a fan to a stem point line (last ring is nearly zero width)
    last = idx[-1]; c = b.vert(tuple(sum(R[-1][i][k] for i in range(nn)) / nn for k in range(3)))
    for i in range(nn):
        j = (i + 1) % nn; b.face([last[i], last[j], c], "paint")
    H = dict(beam=beam, sheer=sheer, keel=keel, zof=zof, L=L, Bm=Bm, cw=cw, cd=cd, cock=cock,
             crown=lambda u: sheer(u) + 0.08 + 0.12 * ss((u - 0.3) / 0.7))
    return H

def number_panels(b, H, u, ox=0.0, size=0.62, both=True, fore=None):
    """flat decal quads on both bow sides (UV 0..1 so the number reads from outside) + optional foredeck panel"""
    z = H["zof"](u); bw = H["beam"](u); ysh = H["sheer"](u); yk = H["keel"](u)
    yc = lerp(yk + 0.3, ysh, 0.5) + 0.04
    for sd in (1, -1):
        x = ox + sd * (bw * 1.04 + 0.035)
        h = size / 2
        if sd > 0: q = [(x, yc - h, z + h), (x, yc - h, z - h), (x, yc + h, z - h), (x, yc + h, z + h)]
        else: q = [(x, yc - h, z - h), (x, yc - h, z + h), (x, yc + h, z + h), (x, yc + h, z - h)]
        ii = [b.vert(p) for p in q]
        b.face(ii, "decal", uv=[(0, 0), (1, 0), (1, 1), (0, 1)])
    if fore is not None:
        uf, sz = fore; z = H["zof"](uf); y = H["crown"](uf) + 0.012; h = sz / 2
        q = [(ox - h, y, z - h), (ox + h, y, z - h), (ox + h, y, z + h), (ox - h, y, z + h)]
        ii = [b.vert(p) for p in q]
        b.face(ii, "decal", uv=[(1, 0), (0, 0), (0, 1), (1, 1)])

def loft_x(b, prof, m, seg=12, cap=True):
    """body of revolution-ish loft: prof = [(z, cx, cy, rx, ry)] -> elliptical rings"""
    R = []
    for (z, cx, cy, rx, ry) in prof:
        R.append([(cx + math.cos(2 * PI * i / seg) * rx, cy + math.sin(2 * PI * i / seg) * ry, z) for i in range(seg)])
    b.rings(R, m, cap0=cap, cap1=cap)

def outboard(b, x, z, ytop, big=1.0, cowl="engine"):
    """an outboard motor hanging off the transom bracket at (x, z): cowl, mid-section, cavitation plate, gearcase, skeg, prop"""
    k = big
    # cowl: rounded box lofted front->back, slightly tapered top
    prof = []
    for t in (0.0, 0.08, 0.3, 0.6, 0.85, 1.0):
        zz = z - 0.08 - t * 0.66 * k
        w = 0.19 * k * (0.72 + 0.28 * math.sin(PI * min(1, t * 1.2)))
        h = 0.36 * k * (0.80 + 0.20 * math.sin(PI * min(1, t * 1.1)))
        prof.append((zz, x, ytop + 0.30 * k, w, h))
    loft_x(b, prof, cowl, seg=16)
    loft_x(b, [(p[0], p[1], p[2] + p[4] * 0.72, p[3] * 0.72, p[4] * 0.32) for p in prof[1:-1]], "paint2", seg=12)   # coloured top cap
    b.box((x, ytop - 0.06 * k, z - 0.40 * k), (0.34 * k, 0.1 * k, 0.6 * k), "engine")          # lower cowl band
    b.box((x, ytop + 0.12 * k, z - 0.85 * k), (0.12 * k, 0.05 * k, 0.05 * k), "chrome")          # rear grip
    # mid-section: a streamlined vertical leg (lofted horizontal sections down y)
    secs = []
    for t in (0.0, 0.3, 0.7, 1.0):
        y = ytop - 0.14 * k - t * 0.62 * k
        secs.append([(x + math.sin(2 * PI * i / 12) * 0.075 * k, y, z - 0.42 * k + math.cos(2 * PI * i / 12) * 0.20 * k) for i in range(12)])
    b.rings(secs, "engine", cap0=False, cap1=False)
    yp = ytop - 0.78 * k
    b.box((x, yp + 0.03, z - 0.42 * k), (0.36 * k, 0.018, 0.48 * k), "engine")                  # anti-cavitation plate
    loft_x(b, [(z - 0.12 * k, x, yp - 0.12 * k, 0.02, 0.02), (z - 0.2 * k, x, yp - 0.12 * k, 0.075 * k, 0.075 * k),
               (z - 0.5 * k, x, yp - 0.12 * k, 0.085 * k, 0.085 * k), (z - 0.72 * k, x, yp - 0.12 * k, 0.06 * k, 0.06 * k)], "engine", seg=12)   # gearcase torpedo
    b.box((x, yp - 0.3 * k, z - 0.5 * k), (0.025, 0.28 * k, 0.26 * k), "engine")                  # skeg
    # 3-blade prop behind the gearcase
    pz = z - 0.78 * k; py = yp - 0.12 * k
    b.cyl((x, py, pz), 0.05 * k, 0.16 * k, "prop", axis="z", seg=10)
    for i in range(3):
        a = 2 * PI * i / 3
        c, s_ = math.cos(a), math.sin(a)
        r0, r1 = 0.05 * k, 0.21 * k
        q = [(x + c * r0 - s_ * 0.05, py + s_ * r0 + c * 0.05, pz + 0.04), (x + c * r1 - s_ * 0.08, py + s_ * r1 + c * 0.08, pz + 0.02),
             (x + c * r1 + s_ * 0.06, py + s_ * r1 - c * 0.06, pz - 0.04), (x + c * r0 + s_ * 0.04, py + s_ * r0 - c * 0.04, pz - 0.05)]
        ii = [b.vert(p) for p in q]; b.face(ii, "prop"); b.face(list(reversed(ii)), "prop")
    return (x, py, pz)

def bracket(b, H, xs, ytop):
    z0 = H["zof"](0.0)
    for x in xs:
        b.box((x, ytop - 0.05, z0 - 0.08), (0.34, 0.5, 0.16), "carbon")
    b.box((sum(xs) / len(xs), ytop - 0.25, z0 - 0.05), (abs(xs[0] - xs[-1]) + 0.5, 0.08, 0.12), "chrome")

def crew(b, x, y, z, visor=True):
    """helmet + shoulders of a seated crew member (like the bike rider: no face, no logos)"""
    b.ellipsoid((x, y + 0.02, z), 0.26, 0.17, 0.2, "suit", seg=14, rings=8)
    b.ellipsoid((x, y + 0.36, z + 0.02), 0.145, 0.16, 0.16, "helmet", seg=16, rings=10)
    if visor:
        q = [(x - 0.11, y + 0.33, z + 0.155), (x + 0.11, y + 0.33, z + 0.155), (x + 0.10, y + 0.42, z + 0.135), (x - 0.10, y + 0.42, z + 0.135)]
        q = [(p[0], p[1], p[2]) for p in q]
        ii = [b.vert(p) for p in q]; b.face(list(reversed(ii)), "glass")

def seat(b, x, y, z, w=0.5):
    b.box((x, y + 0.08, z), (w, 0.16, 0.5), "seat")
    b.box((x, y + 0.42, z - 0.24), (w, 0.62, 0.14), "seat", rot_x=-0.18)
    for sd in (-1, 1): b.box((x + sd * (w / 2 - 0.04), y + 0.32, z - 0.05), (0.08, 0.36, 0.42), "seat")   # bolsters

def wrap_screen(b, H, u0, u1, ox=0.0, h=0.42, frame=True, rake=0.75, half=None):
    """a wrap-round windscreen: a strip following the coaming from one side round the front to the other, raked back"""
    a, c = H["cock"]
    zf = H["zof"](min(u1, c - 0.01)); y0 = H["crown"](c - 0.02) - 0.01
    hw = half or (H["cw"]((a + c) / 2) + 0.12)
    base, top = [], []
    for i in range(17):
        t = -1 + 2 * i / 16
        ang = t * PI / 2 * 0.92
        x = ox + math.sin(ang) * hw; z = zf - (1 - math.cos(ang)) * 0.55
        base.append((x, y0, z)); top.append((ox + math.sin(ang) * hw * 0.93, y0 + h, z - h / math.tan(rake + 0.6) * 0.9))
    ib = [b.vert(p) for p in base]; it = [b.vert(p) for p in top]
    for i in range(16):
        q = [ib[i], ib[i + 1], it[i + 1], it[i]]
        b.face(q, "glass"); b.face(list(reversed(q)), "glass")
    if frame:
        b.tube(top, 0.022, "chrome", seg=6)
        b.tube([base[0], top[0]], 0.025, "chrome", seg=6); b.tube([base[-1], top[-1]], 0.025, "chrome", seg=6)
        b.tube([base[8], top[8]], 0.018, "chrome", seg=6)

def canopy(b, x, y, z0, z1, w, h, frame_m="carbon"):
    """enclosed fighter-style canopy: glass bubble + frame hoops"""
    R = []
    n = 12
    for k in range(n + 1):
        t = k / n; z = lerp(z1, z0, t)
        f = math.sin(PI * min(1, 0.08 + t * 0.92)) ** 0.6 if t < 1 else 0.0
        f = max(f, 0.05)
        ring = []
        for i in range(13):
            a = PI * i / 12
            ring.append((x + math.cos(a) * w / 2 * f, y + math.sin(a) * h * f, z))
        R.append(ring)
    idx = [[b.vert(p) for p in r] for r in R]
    for a in range(n):
        for i in range(12):
            q = [idx[a][i], idx[a][i + 1], idx[a + 1][i + 1], idx[a + 1][i]]
            b.face(q, "glass")
    for kk in (3, 7):
        b.tube(R[kk], 0.022, frame_m, seg=5)
    b.tube([R[k][6] for k in range(1, n)], 0.02, frame_m, seg=5)

def rail(b, pts, r=0.018): b.tube(pts, r, "chrome", seg=6)

# ------------------------------------------------------------------ the three families
def build_vee(cid, S):
    b = MB(); H = mono_hull(b, S)
    L, Bm = S["L"], S["Bm"]; a, c = H["cock"]
    yc = H["crown"](0.36) - H["cd"](0.36)
    # dash + seats + crew
    b.box((0, H["crown"](c - 0.03) - 0.12, H["zof"](c - 0.035)), (H["cw"](c - 0.06) * 1.7, 0.3, 0.18), "carbon", rot_x=0.4)
    for i, sx in enumerate((-0.42, 0.42)):
        zz = H["zof"](0.36); seat(b, sx, yc, zz)
        crew(b, sx, yc + 0.48, zz + 0.04)
    b.box((0, yc + 0.3, H["zof"](0.43)), (0.12, 0.06, 0.3), "chrome", rot_x=0.5)   # throttle box
    if S["screen"] == "wrap":
        wrap_screen(b, H, a, c, h=0.42)
    else:
        canopy(b, 0, H["crown"](0.38) - 0.02, H["zof"](c + 0.01), H["zof"](a + 0.02), H["cw"](0.38) * 2 + 0.14, 0.78)
    # engine hatch with two air scoops
    zh0, zh1 = H["zof"](0.03), H["zof"](a - 0.01)
    loft_x(b, [(zh0, 0, H["crown"](0.05) - 0.02, 0.62, 0.02), (lerp(zh0, zh1, 0.2), 0, H["crown"](0.08), 0.7, 0.12),
               (lerp(zh0, zh1, 0.8), 0, H["crown"](0.15), 0.72, 0.16), (zh1, 0, H["crown"](0.17) - 0.02, 0.6, 0.03)], "paint2", seg=16)
    for sx in (-0.4, 0.4):
        loft_x(b, [(lerp(zh0, zh1, 0.35), sx, H["crown"](0.1) + 0.14, 0.13, 0.03), (lerp(zh0, zh1, 0.7), sx, H["crown"](0.13) + 0.2, 0.15, 0.1),
                   (lerp(zh0, zh1, 0.75), sx, H["crown"](0.13) + 0.2, 0.15, 0.1)], "carbon", seg=10)
    # transom bracket + twin outboards
    ytop = H["sheer"](0.0) + 0.05
    xs = (-0.48, 0.48); bracket(b, H, xs, ytop)
    props = [outboard(b, x, H["zof"](0.0) - 0.18, ytop) for x in xs]
    # trim tabs, exhaust tips, stern light, cleats, grab rails
    for sd in (-1, 1):
        b.box((sd * 0.85, H["keel"](0) + 0.12, H["zof"](0) - 0.12), (0.4, 0.02, 0.26), "engine")
        b.cyl((sd * 0.75, H["sheer"](0) - 0.3, H["zof"](0) - 0.02), 0.05, 0.12, "chrome", axis="z", seg=10)
        uu = 0.86; b.box((sd * H["beam"](uu) * 0.55, H["crown"](uu) + 0.03, H["zof"](uu)), (0.05, 0.04, 0.22), "chrome")
        rail(b, [(sd * (H["cw"](0.4) + 0.14), H["crown"](0.3) + 0.02, H["zof"](0.26)), (sd * (H["cw"](0.4) + 0.14), H["crown"](0.3) + 0.14, H["zof"](0.3)),
                 (sd * (H["cw"](0.4) + 0.14), H["crown"](0.3) + 0.14, H["zof"](0.44)), (sd * (H["cw"](0.4) + 0.14), H["crown"](0.45) + 0.02, H["zof"](0.48))])
    b.box((0, H["crown"](0.0) - 0.02, H["zof"](0.0) + 0.02), (0.5, 0.05, 0.03), "tail")
    rail(b, [(-0.22, H["crown"](0.96) - 0.02, H["zof"](0.93)), (-0.2, H["crown"](0.96) + 0.1, H["zof"](0.95)), (0.2, H["crown"](0.96) + 0.1, H["zof"](0.95)), (0.22, H["crown"](0.96) - 0.02, H["zof"](0.93))], 0.014)
    number_panels(b, H, 0.72, fore=(0.70, 0.62))
    return b, H, props

def build_jet(cid, S):
    b = MB(); H = mono_hull(b, S, jet=True)
    L, Bm = S["L"], S["Bm"]; a, c = H["cock"]
    yc = H["crown"](0.36) - H["cd"](0.36)
    b.box((0.45, H["crown"](c - 0.03) - 0.14, H["zof"](c - 0.04)), (0.75, 0.34, 0.24), "carbon", rot_x=0.4)   # helm console
    b.box((-0.45, H["crown"](c - 0.03) - 0.14, H["zof"](c - 0.04)), (0.75, 0.34, 0.24), "paint2", rot_x=0.4)
    rows = [(0.44, (-0.45, 0.45)), (0.24, (-0.45, 0.45))]
    for (uu, xs) in rows:
        for sx in xs: seat(b, sx, yc, H["zof"](uu), w=0.55)
    for sx in (-0.45, 0.45): crew(b, sx, yc + 0.48, H["zof"](0.44) + 0.04)
    wrap_screen(b, H, a, c, h=0.46, half=H["cw"](0.4) + 0.2)
    # radar arch / sport arch
    za = H["zof"](0.2); ya = H["crown"](0.2)
    hw = H["beam"](0.2) - 0.12
    if S["arch"] == "radar":
        for sd in (-1, 1):
            rail(b, [(sd * hw, ya, za - 0.15), (sd * (hw - 0.05), ya + 0.8, za - 0.05), (sd * (hw - 0.2), ya + 1.35, za + 0.05)], 0.07)
        rail(b, [(-(hw - 0.2), ya + 1.35, za + 0.05), (hw - 0.2, ya + 1.35, za + 0.05)], 0.07)
        b.box((0, ya + 1.45, za + 0.05), (1.5, 0.1, 0.36), "paint2")
        b.box((0, ya + 1.52, za + 0.2), (1.1, 0.06, 0.06), "chrome")      # light bar
        b.cyl((0, ya + 1.62, za), 0.2, 0.12, "engine", axis="y", seg=16)    # radar dome
    else:
        for sd in (-1, 1):
            rail(b, [(sd * hw, ya, za - 0.2), (sd * (hw - 0.08), ya + 0.55, za - 0.05), (sd * (hw - 0.25), ya + 0.85, za + 0.1)], 0.06)
        rail(b, [(-(hw - 0.25), ya + 0.85, za + 0.1), (hw - 0.25, ya + 0.85, za + 0.1)], 0.06)
    # swim platform + jet nozzle with a reverse bucket + side intakes
    z0 = H["zof"](0.0)
    b.box((0, H["sheer"](0.0) - 0.32, z0 - 0.35), (Bm * 0.86, 0.07, 0.7), "deck")
    for sd in (-1, 1): b.box((sd * Bm * 0.4, H["sheer"](0.0) - 0.15, z0 - 0.02), (0.06, 0.3, 0.06), "chrome")
    loft_x(b, [(z0 + 0.05, 0, -0.05, 0.22, 0.2), (z0 - 0.15, 0, -0.05, 0.18, 0.16), (z0 - 0.4, 0, -0.04, 0.13, 0.12)], "engine", seg=14)
    b.box((0, 0.02, z0 - 0.52), (0.34, 0.3, 0.05), "chrome", rot_x=0.35)
    for sd in (-1, 1):
        b.box((sd * (H["beam"](0.28) * 1.04), H["sheer"](0.28) - 0.25, H["zof"](0.28)), (0.03, 0.1, 0.5), "carbon")
        uu = 0.86; b.box((sd * H["beam"](uu) * 0.55, H["crown"](uu) + 0.03, H["zof"](uu)), (0.05, 0.04, 0.22), "chrome")
        rail(b, [(sd * H["beam"](0.62) * 0.92, H["crown"](0.62), H["zof"](0.62)), (sd * H["beam"](0.66) * 0.9, H["crown"](0.66) + 0.12, H["zof"](0.66)),
                 (sd * H["beam"](0.82) * 0.82, H["crown"](0.82) + 0.12, H["zof"](0.82)), (sd * H["beam"](0.86) * 0.8, H["crown"](0.86), H["zof"](0.86))])
    b.box((0, H["crown"](0.0) - 0.04, z0 + 0.02), (0.5, 0.05, 0.03), "tail")
    number_panels(b, H, 0.70, size=0.58, fore=(0.74, 0.55))
    props = [(0, -0.05, z0 - 0.45)]
    return b, H, props

def build_cat(cid, S):
    b = MB(); L, Bm = S["L"], S["Bm"]
    sw = 0.74; off = Bm / 2 - sw / 2
    HS = [mono_hull(b, S, ox=sd * off, Bm=sw, sponson=True) for sd in (-1, 1)]
    H0 = HS[0]
    # tunnel roof + deck between the sponsons
    zr0, zr1 = H0["zof"](0.02), H0["zof"](0.9)
    ytun = 0.28
    def ys(u): return H0["sheer"](u) - 0.02
    R = []
    for k in range(21):
        u = 0.02 + 0.88 * k / 20; z = H0["zof"](u); y0 = ys(u)
        xin = off - H0["beam"](u) * 0.6
        R.append([(xin, ytun + 0.1 * u, z), (xin, y0 + 0.04, z), (0, y0 + 0.14 + 0.08 * ss((u - 0.3) / 0.6), z), (-xin, y0 + 0.04, z), (-xin, ytun + 0.1 * u, z)])
    idx = [[b.vert(p) for p in r] for r in R]
    for a in range(20):
        for i in range(4):
            m = "bottom" if i in (0, 3) else "paint"
            b.face([idx[a][i], idx[a][i + 1], idx[a + 1][i + 1], idx[a + 1][i]], m)
        b.face([idx[a][4], idx[a][0], idx[a + 1][0], idx[a + 1][4]], "bottom")
    b.face(list(reversed(idx[0])), "paint2")
    # centre pod: lofted capsule with an enclosed canopy
    prof = []
    for (u, rx, ry) in ((0.06, 0.42, 0.26), (0.15, 0.5, 0.34), (0.3, 0.52, 0.38), (0.5, 0.5, 0.36), (0.68, 0.4, 0.27), (0.82, 0.24, 0.16), (0.9, 0.06, 0.05)):
        prof.append((H0["zof"](u), 0, ys(u) + 0.14, rx, ry))
    loft_x(b, prof, "paint2", seg=18)
    canopy(b, 0, ys(0.4) + 0.34, H0["zof"](0.62), H0["zof"](0.2), 0.86, 0.5)
    crew(b, 0, ys(0.38) + 0.28, H0["zof"](0.4))
    for sd in (-1, 1):   # pod intakes
        loft_x(b, [(H0["zof"](0.22), sd * 0.42, ys(0.2) + 0.42, 0.1, 0.08), (H0["zof"](0.12), sd * 0.4, ys(0.15) + 0.42, 0.12, 0.1)], "carbon", seg=10)
        b.box((sd * off, H0["sheer"](0.95) + 0.12, H0["zof"](0.9)), (0.03, 0.24, 0.5), "paint2")      # sponson tip fins
    ytop = H0["sheer"](0.0) + 0.05
    z0 = H0["zof"](0.0)
    if S["engines"] == 2:
        xs = (-0.5, 0.5); bracket(b, H0, xs, ytop); props = [outboard(b, x, z0 - 0.18, ytop) for x in xs]
    else:
        bracket(b, H0, (0.0,), ytop); props = [outboard(b, 0.0, z0 - 0.18, ytop, big=1.22)]
    if S.get("wing"):
        zw = z0 + 0.25; yw = ys(0.0) + 1.25
        for sd in (-1, 1):
            b.box((sd * (Bm / 2 - 0.35), yw - 0.45, zw), (0.04, 1.0, 0.7), "paint")                  # end plates
            b.box((sd * 0.6, yw - 0.5, zw + 0.1), (0.06, 0.95, 0.1), "carbon", rot_x=-0.25)            # struts
        b.box((0, yw, zw), (Bm - 0.62, 0.06, 0.5), "paint2", rot_x=0.12)
        b.box((0, yw + 0.12, zw - 0.28), (Bm - 0.62, 0.04, 0.22), "carbon", rot_x=0.5)
    b.box((0, ys(0.0) + 0.08, z0 + 0.02), (0.6, 0.05, 0.03), "tail")
    for k, H in enumerate(HS):
        number_panels(b, dict(H, beam=H["beam"]), 0.72, ox=(-off if k == 0 else off), size=0.5)
    # foredeck number on the tunnel deck
    uf = 0.75; z = H0["zof"](uf); y = ys(uf) + 0.14 + 0.08 * ss((uf - 0.3) / 0.6) + 0.015
    q = [(-0.3, y, z - 0.3), (0.3, y, z - 0.3), (0.3, y, z + 0.3), (-0.3, y, z + 0.3)]
    ii = [b.vert(p) for p in q]; b.face(ii, "decal", uv=[(1, 0), (0, 0), (0, 1), (1, 1)])
    H = dict(H0, Bm=Bm)
    return b, H, props

# ------------------------------------------------------------------ build + export + renders
VIEWS_B = {
    "chase": (0.0, 3.0, -12.5, 0.0, 0.6, 0.0),
    "rear34": (-6.5, 3.0, -8.0, 0.0, 0.6, 0.0),
    "front34": (6.8, 2.6, 7.8, 0.0, 0.5, 0.0),
    "side": (11.5, 1.4, 0.0, 0.0, 0.5, 0.0),
    "top": (0.0, 15.0, -0.8, 0.0, 0.0, 0.0),
}
def render_b(cid, d):
    os.makedirs(d, exist_ok=True)
    world = bpy.data.worlds.new("w"); scene.world = world; world.use_nodes = True
    bg = world.node_tree.nodes["Background"]; bg.inputs[0].default_value = (0.55, 0.65, 0.78, 1); bg.inputs[1].default_value = 1.0
    sun = bpy.data.lights.new("sun", "SUN"); sun.energy = 3.5
    so = bpy.data.objects.new("sun", sun); scene.collection.objects.link(so); so.rotation_euler = (math.radians(50), 0, math.radians(30))
    g = bpy.data.meshes.new("g"); g.from_pydata([(-40, -40, -0.02), (40, -40, -0.02), (40, 40, -0.02), (-40, 40, -0.02)], [], [(0, 1, 2, 3)])
    go = bpy.data.objects.new("water", g); scene.collection.objects.link(go)
    wm = mat("waterR", srgb("#2f5f58"), 0.08, 0.0); g.materials.append(wm)
    try: scene.render.engine = "BLENDER_EEVEE_NEXT"
    except Exception: scene.render.engine = "BLENDER_EEVEE"
    try: scene.eevee.taa_render_samples = 24
    except Exception: pass
    scene.render.resolution_x, scene.render.resolution_y = 900, 560
    scene.view_settings.view_transform = "Standard"
    cam = bpy.data.cameras.new("c"); cam.lens = 40
    co = bpy.data.objects.new("cam", cam); scene.collection.objects.link(co); scene.camera = co
    for nm, (x, y, z, tx, ty, tz) in VIEWS_B.items():
        co.location = B((x, y, z)); dv = B((tx, ty, tz)) - co.location
        co.rotation_euler = dv.to_track_quat("-Z", "Y").to_euler()
        scene.render.filepath = os.path.join(d, nm + ".png")
        bpy.ops.render.render(write_still=True)
    # second pass without the water so the whole hull shows
    go.hide_render = True
    co.location = B((9.0, 0.6, 2.0)); dv = B((0, 0.1, 0)) - co.location; co.rotation_euler = dv.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(d, "hull.png"); bpy.ops.render.render(write_still=True)

def build_boat(cid):
    S = SPECS[cid]
    bpy.ops.wm.read_factory_settings(use_empty=True)
    global scene
    scene = bpy.context.scene
    boat_mats(S)
    fam = S["hull"]
    b, H, props = (build_vee if fam == "vee" else build_jet if fam == "jet" else build_cat)(cid, S)
    ob = b.to_obj("hull", smooth_angle=34)
    root = bpy.data.objects.new("boat_" + cid, None); scene.collection.objects.link(root); ob.parent = root
    ob.data.calc_loop_triangles(); tris = len(ob.data.loop_triangles)
    out = os.path.join(OUTDIR_B, "boat_" + cid + ".glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_yup=True,
                              export_texcoords=True, export_normals=True, export_materials="EXPORT",
                              export_cameras=False, export_lights=False, export_animations=False)
    vs = [Vector(v) for v in b.v]
    xmin = min(v[0] for v in vs); xmax = max(v[0] for v in vs); zmin = min(v[2] for v in vs); zmax = max(v[2] for v in vs)
    ymax = max(v[1] for v in vs)
    u_bow = 0.97
    st = dict(hull=fam, len=round(zmax - zmin, 3), w=round(xmax - xmin, 3), zmin=round(zmin, 3), zmax=round(zmax, 3), top=round(ymax, 3),
              hullLen=S["L"], beam=S["Bm"], xf=round(S["L"] * 0.25, 2), xr=round(-S["L"] / 2, 2),
              deckY=round(H["crown"](0.5), 3), props=[[round(p[0], 3), round(p[1], 3), round(p[2], 3)] for p in props],
              bow=[round(H["zof"](0.9), 3), round(H["keel"](0.9) + 0.25, 3)], stern=round(H["zof"](0.0), 3),
              lightPos=[0, round(H["crown"](0.0), 3), round(H["zof"](0.0) + 0.02, 3)], tris=tris, bytes=os.path.getsize(out))
    print("BUILT", cid, st["bytes"], "bytes", tris, "tris", "len", st["len"], "w", st["w"])
    if RENDER: render_b(cid, os.path.join(RENDER, cid))
    return st

want = [i for i in IDS if i in SPECS] or ORDER_B
res = {}
if os.path.exists(JSON_B):
    try: res = json.load(open(JSON_B))
    except Exception: res = {}
for cid in want: res[cid] = build_boat(cid)
res = {k: res[k] for k in ORDER_B if k in res}
with open(JSON_B, "w") as f:
    f.write("{\n" + ",\n".join('  "%s": %s' % (k, json.dumps(v, separators=(",", ":"))) for k, v in res.items()) + "\n}\n")
print("BOATS", JSON_B, {k: (v["bytes"], v["tris"]) for k, v in res.items()})

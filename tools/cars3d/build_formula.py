# Grand Fable GP - the FORMULA FAMILY (job 1215-2231-a37f): four open-wheel race cars, each its own body shape.
#   formula (Volta Formula, #1)  balanced modern car, halo, medium sidepods, swan-neck rear wing
#   ember   (Ember GP, #27)      long needle nose, shark fin on the engine cover, slim high sidepods, swept end plates
#   tide    (Tide GP, #9)        low wide nose, wide undercut sidepods, no fin, wide rear wing with rounded end plates, wheel covers
#   zest    (Zest GP, #44)       short wheelbase, tall airbox, stepped nose, bargeboards, tall narrow rear wing + double beam wing
# Run (Blender 4.2, headless):
#   python3 tools/cars3d/formula_livery.py        # livery atlases (PIL) - once, or after changing a number/colour
#   Blender -b -P tools/cars3d/build_formula.py -- [--out assets/cars3d] [--render DIR] [--json assets/cars3d/fleet.json] [ids...]
# Reuses build_fleet.py's helpers (mesh builder MB, wheel_mesh, mat(), keys(), B(), export settings) by executing the part of
# that file above its "main" marker - nothing there is copied or changed. Same conventions as the fleet: game coords
# (x = car's left, y up, z = nose) mapped to Blender (x, -z, y); node layout <id> -> body, hub_FL/FR/RL/RR -> wheel_XX + caliper_XX.
# Materials the game recolours: paint (main body, garage paint works), stripe (spine stripe + tyre sidewall ring), carbon, glass,
# tyre/tyrewall, rim/rimdark/spoke/disc, caliper, tail (LEDs + rain light), exhaust. Kept as is: livery (per-car atlas from
# formula_livery.py: "GRAND FABLE" wordmark on the rear-wing flap and sidepods, the car number on the nose and end plates),
# helmet, suit. Extra fleet.json fields: rain [x, y, z, h] (the flashing rain light) and wingText 1.
# Only invented words on the cars: "GRAND FABLE" and the number. No real team, sponsor or brand marks.
import os, sys, math, json

HERE = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(HERE, "build_fleet.py")).read()
exec(compile(_src[:_src.index("# ================================================================ main")], "build_fleet.py", "exec"))
# (now in scope: bpy, bmesh, np, Vector, B, lerp, clamp, keys, Lin, srgb, mat, new_scene, MB, wheel_mesh, merge, prism,
#  BASE, REAL, OUTDIR, RENDER, JSON, IDS, render, VIEWS ...)

ORDER_F = ["formula", "ember", "tide", "zest"]

# ------------------------------------------------------------------ per-car specs
def base_spec(**kw):
    S = dict(BASE, wheel_style="aero", tread="slick", rimfrac=0.70, wseg=32, spokes=5, pivotY=0.25, wing=True, FLOOR=0.06,
             helmet="#f2dc12", suit="#1b1c22", acc="#f2dc12",
             WF=dict(z=1.70, r=0.36, w=0.36, x=0.80), WR=dict(z=-1.70, r=0.375, w=0.46, x=0.77),
             # tub (half width / bottom / top along z); nose tip; cockpit; airbox
             HW=[(-2.06, 0.10), (-1.75, 0.15), (-1.35, 0.22), (-0.95, 0.31), (-0.55, 0.36), (0.05, 0.37), (0.55, 0.31),
                 (0.95, 0.22), (1.45, 0.155), (1.95, 0.115), (2.30, 0.085), (2.46, 0.06)],
             YB=[(-2.06, 0.26), (-1.75, 0.20), (-1.35, 0.12), (-0.9, 0.09), (0.6, 0.09), (1.0, 0.12), (1.5, 0.17), (2.0, 0.19),
                 (2.46, 0.20)],
             YT=[(-2.06, 0.44), (-1.75, 0.54), (-1.35, 0.66), (-0.95, 0.86), (-0.66, 1.00), (-0.50, 0.98), (-0.43, 0.70),
                 (0.0, 0.64), (0.45, 0.68), (0.95, 0.60), (1.45, 0.50), (1.95, 0.40), (2.30, 0.335), (2.46, 0.30)],
             ZT=-2.06, ZN=2.46, COCK=(-0.42, 0.46),
             # sidepods: z stations front->back, centre x, half width, bottom, top, undercut (0 = none)
             POD=dict(z=[0.46, 0.30, -0.15, -0.70, -1.10, -1.38], cx=[0.50, 0.52, 0.51, 0.44, 0.34, 0.24],
                      hw=[0.15, 0.17, 0.17, 0.14, 0.10, 0.05], yb=[0.12, 0.11, 0.11, 0.11, 0.12, 0.14],
                      yt=[0.46, 0.52, 0.52, 0.46, 0.37, 0.26], under=0.5),
             fin=None, bargeboards=False,
             RW=dict(x=0.50, zl=-2.16, chord=0.34, y=0.84, flap_chord=0.24, top=1.10, z0=-1.98, z1=-2.60, sweep=0.0, round=0.0,
                     swan=True, beams=[(0.50, -2.36, 0.17)]),
             FW=dict(span=0.96, z=2.62),
             rain_h=0.30)
    S.update(kw); return S

SPECS = {
    "formula": base_spec(id="formula", n="Volta Formula", no="1", paint="#4a1c8c", acc="#f2dc12", helmet="#f2dc12"),
    "ember": base_spec(id="ember", n="Ember GP", no="27", paint="#e8421a", acc="#ffd21f", helmet="#fbfbfb", suit="#202024",
                       wheel_style="sport", spokes=10, rimfrac=0.70,
                       HW=[(-2.06, 0.10), (-1.75, 0.14), (-1.35, 0.20), (-0.95, 0.29), (-0.55, 0.35), (0.05, 0.36), (0.55, 0.29),
                           (0.95, 0.19), (1.45, 0.12), (1.95, 0.085), (2.40, 0.062), (2.70, 0.04)],
                       YB=[(-2.06, 0.26), (-1.75, 0.20), (-1.35, 0.12), (-0.9, 0.09), (0.6, 0.09), (1.0, 0.12), (1.6, 0.18), (2.2, 0.20),
                           (2.70, 0.21)],
                       YT=[(-2.06, 0.44), (-1.75, 0.54), (-1.35, 0.66), (-0.95, 0.86), (-0.66, 1.00), (-0.50, 0.98), (-0.43, 0.70),
                           (0.0, 0.64), (0.45, 0.68), (0.95, 0.58), (1.45, 0.46), (1.95, 0.37), (2.40, 0.31), (2.70, 0.28)],
                       ZN=2.70, FW=dict(span=0.96, z=2.80),
                       POD=dict(z=[0.42, 0.28, -0.15, -0.70, -1.10, -1.38], cx=[0.47, 0.48, 0.47, 0.41, 0.32, 0.23],
                                hw=[0.13, 0.14, 0.14, 0.12, 0.08, 0.04], yb=[0.16, 0.15, 0.15, 0.14, 0.14, 0.15],
                                yt=[0.60, 0.64, 0.62, 0.54, 0.42, 0.28], under=0.35),
                       fin=True,
                       RW=dict(x=0.50, zl=-2.18, chord=0.33, y=0.86, flap_chord=0.24, top=1.12, z0=-1.96, z1=-2.62, sweep=0.12,
                               round=0.0, swan=False, beams=[(0.50, -2.36, 0.17)])),
    "tide": base_spec(id="tide", n="Tide GP", no="9", paint="#0fa3b1", acc="#ffffff", helmet="#ffffff", suit="#0d3b40",
                      wheel_style="aero", rimfrac=0.70,
                      HW=[(-2.06, 0.11), (-1.75, 0.16), (-1.35, 0.23), (-0.95, 0.32), (-0.55, 0.37), (0.05, 0.38), (0.55, 0.33),
                          (0.95, 0.25), (1.45, 0.19), (1.95, 0.155), (2.25, 0.135), (2.40, 0.11)],
                      YB=[(-2.06, 0.26), (-1.75, 0.20), (-1.35, 0.12), (-0.9, 0.09), (0.6, 0.09), (1.0, 0.11), (1.5, 0.13), (2.0, 0.14),
                          (2.40, 0.14)],
                      YT=[(-2.06, 0.44), (-1.75, 0.53), (-1.35, 0.64), (-0.95, 0.84), (-0.66, 0.97), (-0.50, 0.95), (-0.43, 0.70),
                          (0.0, 0.63), (0.45, 0.66), (0.95, 0.55), (1.45, 0.42), (1.95, 0.32), (2.25, 0.27), (2.40, 0.245)],
                      ZN=2.40, FW=dict(span=1.0, z=2.60),
                      POD=dict(z=[0.50, 0.34, -0.15, -0.70, -1.10, -1.38], cx=[0.55, 0.57, 0.56, 0.47, 0.35, 0.24],
                               hw=[0.19, 0.21, 0.21, 0.17, 0.11, 0.05], yb=[0.10, 0.10, 0.10, 0.10, 0.12, 0.14],
                               yt=[0.48, 0.53, 0.52, 0.45, 0.36, 0.25], under=0.62),
                      RW=dict(x=0.58, zl=-2.20, chord=0.36, y=0.82, flap_chord=0.24, top=1.06, z0=-2.14, z1=-2.62, sweep=0.0,
                              round=0.12, swan=False, beams=[(0.48, -2.38, 0.18)])),
    "zest": base_spec(id="zest", n="Zest GP", no="44", paint="#f2c500", acc="#1d2a6b", helmet="#1d2a6b", suit="#1d2a6b",
                      wheel_style="mesh8", rimfrac=0.70,
                      WF=dict(z=1.52, r=0.36, w=0.36, x=0.80), WR=dict(z=-1.60, r=0.375, w=0.46, x=0.77),
                      HW=[(-1.96, 0.10), (-1.65, 0.15), (-1.28, 0.22), (-0.92, 0.31), (-0.55, 0.36), (0.05, 0.37), (0.50, 0.31),
                          (0.90, 0.23), (1.05, 0.18), (1.40, 0.15), (1.85, 0.11), (2.20, 0.08), (2.30, 0.06)],
                      YB=[(-1.96, 0.26), (-1.65, 0.20), (-1.30, 0.12), (-0.9, 0.09), (0.55, 0.09), (0.95, 0.12), (1.4, 0.17), (1.9, 0.19),
                          (2.30, 0.20)],
                      YT=[(-1.96, 0.44), (-1.65, 0.56), (-1.28, 0.72), (-0.92, 0.95), (-0.66, 1.12), (-0.52, 1.10), (-0.43, 0.72),
                          (0.0, 0.65), (0.42, 0.70), (0.86, 0.63), (0.98, 0.63), (1.08, 0.50), (1.45, 0.45), (1.85, 0.38),
                          (2.20, 0.33), (2.30, 0.30)],
                      ZT=-1.96, ZN=2.30, FW=dict(span=0.94, z=2.46),
                      POD=dict(z=[0.42, 0.28, -0.15, -0.65, -1.05, -1.30], cx=[0.50, 0.52, 0.51, 0.44, 0.34, 0.24],
                               hw=[0.16, 0.18, 0.18, 0.15, 0.10, 0.05], yb=[0.12, 0.11, 0.11, 0.11, 0.12, 0.14],
                               yt=[0.52, 0.58, 0.57, 0.50, 0.40, 0.27], under=0.45),
                      bargeboards=True,
                      RW=dict(x=0.43, zl=-2.06, chord=0.30, y=0.92, flap_chord=0.26, top=1.24, z0=-1.92, z1=-2.48, sweep=0.0,
                              round=0.0, swan=False, beams=[(0.46, -2.24, 0.15), (0.57, -2.30, 0.14)]),
                      rain_h=0.30),
}

# ------------------------------------------------------------------ geometry helpers
def shell(b, grid, m, uvg=None, th=0.004, nrm=None):
    """closed thin shell from a rows x cols grid of 3D points (outer face), pushed in by th along nrm(row,col) or the face normal"""
    R, Cn = len(grid), len(grid[0])
    def N(r, c):
        if nrm: return Vector(nrm(r, c)).normalized()
        a = Vector(grid[min(r + 1, R - 1)][c]) - Vector(grid[max(r - 1, 0)][c]); bb = Vector(grid[r][min(c + 1, Cn - 1)]) - Vector(grid[r][max(c - 1, 0)])
        return a.cross(bb).normalized()
    top = [[b.vert(grid[r][c]) for c in range(Cn)] for r in range(R)]
    bot = [[b.vert(tuple(Vector(grid[r][c]) - N(r, c) * th)) for c in range(Cn)] for r in range(R)]
    U = (lambda r, c: uvg[r][c]) if uvg else (lambda r, c: (0.5, 0.5))
    for r in range(R - 1):
        for c in range(Cn - 1):
            b.face([top[r][c], top[r][c + 1], top[r + 1][c + 1], top[r + 1][c]], m, [U(r, c), U(r, c + 1), U(r + 1, c + 1), U(r + 1, c)])
            b.face([bot[r + 1][c], bot[r + 1][c + 1], bot[r][c + 1], bot[r][c]], "carbon")
    ring = [(r, 0) for r in range(R)] + [(R - 1, c) for c in range(1, Cn)] + [(r, Cn - 1) for r in range(R - 2, -1, -1)] + [(0, c) for c in range(Cn - 2, 0, -1)]
    for k in range(len(ring)):
        (r0, c0), (r1, c1) = ring[k], ring[(k + 1) % len(ring)]
        b.face([top[r0][c0], bot[r0][c0], bot[r1][c1], top[r1][c1]], "carbon")

def plate_zy(b, poly, x0, x1, m, side_m=None):
    """flat plate in the z-y plane (polygon [(z, y)]) between x0 and x1 (closed)"""
    A = [b.vert((x0, y, z)) for (z, y) in poly]; Bv = [b.vert((x1, y, z)) for (z, y) in poly]; n = len(poly)
    b.face(A, m); b.face(list(reversed(Bv)), m)
    for i in range(n):
        j = (i + 1) % n; b.face([A[i], A[j], Bv[j], Bv[i]], side_m or m)

def slab_xz(b, poly, y0, y1, m):
    """flat plate in the x-z plane (polygon [(x, z)]) between heights y0 and y1 (closed)"""
    A = [b.vert((x, y0, z)) for (x, z) in poly]; Bv = [b.vert((x, y1, z)) for (x, z) in poly]; n = len(poly)
    b.face(A, m); b.face(list(reversed(Bv)), m)
    for i in range(n):
        j = (i + 1) % n; b.face([A[i], A[j], Bv[j], Bv[i]], m)

def airfoil(le, te, th, camber=0.0, n=9, flip=False):
    """closed (z, y) loop of a cambered airfoil from leading edge le to trailing edge te; returns (pts, n_upper)
    'upper' = the side whose normal has +y (for a steep flap that is the rear-facing side the chase camera sees)"""
    cz, cy = te[0] - le[0], te[1] - le[1]; L = math.hypot(cz, cy); nz, ny = -cy / L, cz / L
    if ny < 0: nz, ny = -nz, -ny
    if flip: nz, ny = -nz, -ny          # 'upper' = the downward/rear-facing side (steep flaps: what the chase camera sees)
    ts = [(1 - math.cos(math.pi * k / (n - 1))) / 2 for k in range(n)]
    def yt(t): return 5 * th * (0.2969 * math.sqrt(t) - 0.126 * t - 0.3516 * t * t + 0.2843 * t ** 3 - 0.1036 * t ** 4)
    up = []; lo = []
    for t in ts:
        c = camber * 4 * t * (1 - t)
        bz, by = le[0] + cz * t, le[1] + cy * t
        up.append((bz + nz * (c + yt(t)) * L, by + ny * (c + yt(t)) * L)); lo.append((bz + nz * (c - yt(t)) * L, by + ny * (c - yt(t)) * L))
    pts = list(reversed(up)) + lo[1:-1]       # TE (upper) -> LE -> lower -> (TE closes)
    return pts, n

def wing_x(b, prof, x0, x1, m, upper_m=None, uv_upper=None, nx=2):
    """extrude an airfoil (z, y) loop along x from x0 to x1; upper_m on the first n_upper-1 segments (TE->LE upper side)"""
    pts, nu = prof; P = len(pts); xs = [lerp(x0, x1, k / (nx - 1)) for k in range(nx)]
    R = [[b.vert((x, y, z)) for (z, y) in pts] for x in xs]
    for a in range(nx - 1):
        for i in range(P):
            j = (i + 1) % P; m_ = m; uv = None
            if upper_m and i < nu - 1:
                m_ = upper_m
                if uv_upper:
                    uv = [uv_upper(xs[a], i), uv_upper(xs[a], j), uv_upper(xs[a + 1], j), uv_upper(xs[a + 1], i)]
            b.face([R[a][i], R[a][j], R[a + 1][j], R[a + 1][i]], m_, uv)
    b.face(list(reversed(R[0])), m); b.face(R[-1], m)

def tube_s(b, path, r, m, seg=8, n=6):
    """tube along a smooth Catmull-Rom curve through path"""
    P = [Vector(p) for p in path]; out = []
    for k in range(len(P) - 1):
        p0, p1, p2, p3 = P[max(k - 1, 0)], P[k], P[k + 1], P[min(k + 2, len(P) - 1)]
        for s in range(n):
            t = s / n; t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[i] + (-p0[i] + p2[i]) * t + (2 * p0[i] - 5 * p1[i] + 4 * p2[i] - p3[i]) * t2 + (-p0[i] + 3 * p1[i] - 3 * p2[i] + p3[i]) * t3) for i in range(3)))
    out.append(tuple(P[-1])); b.tube(out, r, m, seg=seg)

def flat_bar(b, p0, p1, w, th, m):
    """streamlined suspension member: a flattened box from p0 to p1 (wide in the horizontal plane)"""
    a = Vector(p0); c = Vector(p1); d = c - a; mid = (a + c) / 2
    up = Vector((0, 1, 0)); side = d.cross(up)
    if side.length < 1e-6: side = Vector((1, 0, 0))
    side.normalize(); upv = side.cross(d).normalized()
    b.obox(tuple(mid), tuple(d / 2), tuple(side * w / 2), tuple(upv * th / 2), m)

# ------------------------------------------------------------------ the car
class F:
    def __init__(s, S):
        s.S = S; s.WF = S["WF"]; s.WR = S["WR"]; s.ZN, s.ZT, s.FLOOR = S["ZN"], S["ZT"], S["FLOOR"]
        s.glows = []; s.sticker = None; s.exh = []; s.rain = None; s.arms = []

def tub_half(S, z, n=15):
    hw = keys(S["HW"], z); yb = keys(S["YB"], z); yt = keys(S["YT"], z); yc = (yb + yt) / 2; hh = (yt - yb) / 2
    c0, c1 = S["COCK"]; out = []
    e = 2 / 3.4 if z > 0.6 else 2 / 3.0          # nose: squarer section; engine cover: rounder
    for k in range(n):
        th = -math.pi / 2 + math.pi * k / (n - 1); c, s_ = math.cos(th), math.sin(th)
        x = hw * (abs(c) ** e); y = yc + hh * math.copysign(abs(s_) ** e, s_)
        if c0 < z < c1 and x < hw * 0.70 and s_ > 0: y = min(y, 0.47)      # cockpit opening
        out.append((x, y))
    out[0] = (0.0, out[0][1]); out[-1] = (0.0, out[-1][1])
    return out

def tub_top_y(S, z, x):
    """height of the tub's upper surface at (x, z)"""
    h = tub_half(S, z); up = h[len(h) // 2:]; x = abs(x)
    for (x0, y0), (x1, y1) in zip(up, up[1:]):
        if x1 <= x <= x0: t = (x - x1) / max(1e-6, x0 - x1); return lerp(y1, y0, t)
    return up[0][1]

def build_tub(b, C):
    S = C.S; c0, c1 = S["COCK"]; zs = []; z = S["ZT"]
    while z < S["ZN"] - 1e-6:
        near = any(abs(z - q) < 0.06 for q in (c0, c1)) or (-0.7 < z < -0.36)
        zs.append(z); z += 0.02 if near else 0.05
    zs += [S["ZN"], c0, c1, c0 - 0.004, c1 + 0.004]; zs = sorted(set(round(v, 4) for v in zs))
    rings = []
    for z in zs:
        h = tub_half(S, z); R = [b.vert((x, y, z)) for (x, y) in h]; L = [b.vert((-x, y, z)) if x > 1e-6 else R[i] for i, (x, y) in enumerate(h)]
        rings.append((R, L, h, z))
    n = len(rings[0][2])
    for a in range(len(rings) - 1):
        R0, L0, h0, z0 = rings[a]; R1, L1, h1, z1 = rings[a + 1]; zc = (z0 + z1) / 2; hwz = keys(S["HW"], zc)
        for i in range(n - 1):
            m = "paint"
            if c0 < zc < c1 and h0[i][0] < hwz * 0.72 and h0[i][1] > 0.3 and h0[i + 1][0] < hwz * 0.73: m = "carbon"
            elif i < 4: m = "carbon"                                             # dark lower body
            elif i >= n - 2 and not (c0 - 0.02 < zc < c1 + 0.02): m = "stripe"   # white spine stripe (nose + engine cover)
            b.face([R0[i], R1[i], R1[i + 1], R0[i + 1]], m)
            b.face([L0[i + 1], L1[i + 1], L1[i], L0[i]], m)
    for (R_, L_, h_, z_), m in ((rings[0], "carbon"), (rings[-1], "paint")):
        b.face(R_ + list(reversed(L_[1:-1])), m)
    # cockpit rim (a soft carbon lip round the opening) + headrest pads
    for sd in (-1, 1):
        tube_s(b, [(sd * 0.25, 0.60, c1 - 0.02), (sd * 0.27, 0.62, 0.1), (sd * 0.25, 0.66, -0.25), (sd * 0.16, 0.72, c0 + 0.02)], 0.02, "carbon", seg=6, n=4)
        b.box((sd * 0.17, 0.70, -0.32), (0.10, 0.10, 0.16), "carbon", taper=0.8)

def pod_ring(P, sd, z, n=18):
    K = lambda L_: keys(list(zip(P["z"][::-1], L_[::-1])), z)
    cx, hw, yb, yt = K(P["cx"]), K(P["hw"]), K(P["yb"]), K(P["yt"]); yc = (yb + yt) / 2; hh = (yt - yb) / 2; u = P["under"]
    ring = []
    for i in range(n):
        th = 2 * math.pi * i / n; c, s_ = math.cos(th), math.sin(th)
        xo = hw * math.copysign(abs(c) ** (2 / 3.0), c)
        if c > 0 and s_ < 0: xo *= 1 - u * (-s_) ** 0.8           # undercut: the outer lower flank tucks in
        ring.append((sd * (cx + xo), yc + hh * math.copysign(abs(s_) ** (2 / 3.0), s_), z))
    return ring, (cx, yc, hw, hh)

def build_pods(b, C):
    S = C.S; P = S["POD"]; z0, z1 = P["z"][0], P["z"][-1]; NZ = 22; n = 18
    for sd in (-1, 1):
        R = [pod_ring(P, sd, lerp(z0, z1, (k / (NZ - 1)) ** 0.9), n)[0] for k in range(NZ)]
        idx = [[b.vert(p) for p in ring] for ring in R]
        for a in range(NZ - 1):
            for i in range(n):
                j = (i + 1) % n; th = 2 * math.pi * (i + 0.5) / n
                m = "carbon" if math.sin(th) < -0.25 else "paint"         # dark under-side of the undercut
                q = [idx[a][i], idx[a][j], idx[a + 1][j], idx[a + 1][i]]
                b.face(q if sd > 0 else q[::-1], m)
        # inlet: a dark recessed mouth with a paint lip
        ring0, (cx, yc, hw, hh) = pod_ring(P, sd, z0, n)
        inner = [b.vert((lerp(p[0], sd * cx, 0.18), lerp(p[1], yc, 0.18), z0 - 0.05)) for p in ring0]
        for i in range(n):
            j = (i + 1) % n; q = [idx[0][i], idx[0][j], inner[j], inner[i]]
            b.face(q[::-1] if sd > 0 else q, "paint")
        b.face(inner[::-1] if sd > 0 else inner, "carbon")
        b.face(idx[-1] if sd > 0 else idx[-1][::-1], "paint")
        # wordmark: thin shell over the upper outer flank, reads nose->tail on the left side (+x) and tail->nose on the right
        za, zb = -0.08, -0.82; rows, cols = 4, 12
        grid = []; uvg = []
        for r in range(rows):
            th = lerp(0.12, 0.95, r / (rows - 1)); g_ = []; u_ = []
            for c in range(cols):
                zz = lerp(za, zb, c / (cols - 1)); ring, (cx, yc, hw, hh) = pod_ring(P, sd, zz, n)
                cc, ss = math.cos(th), math.sin(th)
                x = cx + hw * (cc ** (2 / 3.0)) + 0.005; y = yc + hh * (ss ** (2 / 3.0))
                g_.append((sd * x, y, zz))
                uu = c / (cols - 1) if sd > 0 else 1 - c / (cols - 1)
                u_.append((uu, lerp(0.605, 0.775, r / (rows - 1))))
            grid.append(g_); uvg.append(u_)
        shell(b, grid, "livery", uvg, th=0.003, nrm=lambda r, c, sd=sd: (sd * 1.0, 0.25, 0.0))
    # bargeboards (zest): tall curved vanes ahead of the pods
    if S["bargeboards"]:
        for sd in (-1, 1):
            for k, (xo, zf) in enumerate(((0.40, 0.98), (0.46, 0.88))):
                plate_zy(b, [(zf, 0.08), (zf - 0.36, 0.08), (zf - 0.40, 0.36 - 0.04 * k), (zf - 0.10, 0.30 - 0.04 * k)],
                         sd * xo - 0.008, sd * xo + 0.008, "carbon")
    # engine-cover fin (ember)
    if S["fin"]:
        prism(b, [(-0.62, 0.98), (-1.95, 0.74), (-1.98, 0.52), (-1.2, 0.70), (-0.66, 0.90)], 0.008, "paint")
        for sd in (-1, 1):             # the car number on both sides of the fin
            uv = [[(0.0, 0.40), (0.5, 0.40)], [(0.0, 0.0), (0.5, 0.0)]] if sd > 0 else [[(0.5, 0.40), (0.0, 0.40)], [(0.5, 0.0), (0.0, 0.0)]]
            shell(b, [[(sd * 0.0095, y, z) for z in (-1.12, -1.48)] for y in (0.86, 0.66)], "livery", uv, th=0.002, nrm=lambda r, c, sd=sd: (sd, 0, 0))

def build_floor(b, C):
    S = C.S; zr = C.WR["z"]; zf = C.WF["z"]
    # floor plan (half outline), mirrored: narrow at the front, full width alongside the pods, tucked in ahead of the rear tyres
    half = [(0.16, zf - 0.55), (0.42, zf - 0.85), (0.66, 0.35), (0.70, -0.4), (0.70, zr + 0.70), (0.56, zr + 0.42), (0.50, zr + 0.25)]
    poly = [(x, z) for (x, z) in half] + [(-x, z) for (x, z) in reversed(half)]
    slab_xz(b, poly, 0.055, 0.085, "carbon")
    for sd in (-1, 1):                                   # raised floor edge (catches light from the chase view)
        b.box((sd * 0.69, 0.10, -0.15), (0.02, 0.05, 1.40), "carbon")
    b.box((0, 0.045, -0.2), (0.24, 0.02, 2.2), "carbon")       # plank
    # diffuser: a ramp from under the rear axle up to the crash structure, side fences and vertical strakes
    zA, zB, yA, yB, hx = zr + 0.25, S["ZT"] - 0.12, 0.07, 0.36, 0.50
    q = [b.vert((-hx, yA, zA)), b.vert((hx, yA, zA)), b.vert((hx, yB, zB)), b.vert((-hx, yB, zB)),
         b.vert((-hx, yA + 0.025, zA)), b.vert((hx, yA + 0.025, zA)), b.vert((hx, yB + 0.025, zB)), b.vert((-hx, yB + 0.025, zB))]
    for f in [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (2, 3, 7, 6), (1, 2, 6, 5), (0, 4, 7, 3)]: b.face([q[i] for i in f], "carbon")
    for sd in (-1, 1):
        plate_zy(b, [(zA, 0.05), (zB, 0.05), (zB, yB + 0.03), (zA, yA + 0.03)], sd * hx - 0.012, sd * hx + 0.012, "carbon")
    for xs in (-0.36, -0.22, -0.08, 0.08, 0.22, 0.36):
        plate_zy(b, [(zA + 0.12, yA - 0.01), (zB, yB - 0.13), (zB, yB), (zA + 0.12, yA + 0.03)], xs - 0.007, xs + 0.007, "carbon")   # strakes hang under the ramp only

def build_rear(b, C):
    S = C.S; W = dict(S["RW"]); zT = S["ZT"]
    _te = (W["zl"] - W["chord"], W["y"] + 0.07); W["top"] = max(W["top"], _te[1] + 0.03 + W["flap_chord"] * 0.84 + 0.03)   # end plates always reach above the flap
    # crash structure (tapered) + rain light + single exhaust above it
    R = []
    for k, (z, w, h, y) in enumerate(((zT + 0.15, 0.20, 0.20, 0.36), (zT - 0.05, 0.15, 0.16, 0.35), (zT - 0.30, 0.10, 0.12, 0.33))):
        R.append([(w / 2 * math.copysign(abs(math.cos(2 * math.pi * i / 12)) ** 0.6, math.cos(2 * math.pi * i / 12)),
                   y + h / 2 * math.copysign(abs(math.sin(2 * math.pi * i / 12)) ** 0.6, math.sin(2 * math.pi * i / 12)), z) for i in range(12)])
    b.rings(R, "carbon")
    zr_ = zT - 0.31; rh = S["rain_h"]; ry = 0.33 + 0.04 + rh / 2 - 0.08
    b.box((0, ry, zr_ + 0.01), (0.10, rh + 0.03, 0.03), "carbon")
    b.box((0, ry, zr_ - 0.008), (0.07, rh, 0.02), "tail")
    C.rain = [0.0, round(ry, 3), round(zr_ - 0.02, 3), rh]
    C.glows.append([0.0, round(ry, 3), 0.16, round(rh * 1.15, 3)])
    b.cyl((0, 0.52, zT - 0.08), 0.045, 0.22, "exhaust", axis="z", seg=12, r2=0.05)
    b.cyl((0, 0.52, zT - 0.19), 0.032, 0.02, "carbon", axis="z", seg=12)
    C.exh = [[0.0, 0.52, round(zT - 0.21, 3)]]
    # end plates: full chord at the top round the wing, a narrow leg down to the beam wing (the classic cut-out), optional
    # sweep (top pushed back) and a rounded top-rear corner
    x, top, sw, rd = W["x"], W["top"], W["sweep"], W["round"]
    zf_ = W["zl"] + 0.05; z1 = W["zl"] - W["chord"] - 0.13 - W["flap_chord"] * 0.3
    bot = min(bm[0] for bm in W["beams"]) - 0.06; leg = 0.20
    poly = [(zf_, W["y"] - 0.10), (zf_ - sw * 0.6, top - 0.03), (zf_ - sw * 0.6 - 0.04, top)]
    if rd:
        for k in range(6):
            a_ = math.pi / 2 * k / 5; poly.append((z1 - sw + rd - rd * math.sin(a_), top - rd + rd * math.cos(a_)))
    else: poly.append((z1 - sw, top))
    poly += [(z1, top - 0.25), (z1, bot), (z1 + leg, bot), (z1 + leg + 0.03, W["y"] - 0.14)]
    for sd in (-1, 1):
        plate_zy(b, poly, sd * x - 0.0125, sd * x + 0.0125, "carbon")
        b.box((sd * x, (top - 0.25 + bot) / 2 + 0.05, z1 - 0.004), (0.03, 0.30, 0.012), "tail")
        C.glows.append([sd * x, round((top - 0.25 + bot) / 2 + 0.05, 3), 0.10, 0.34])
        # number on the outer face (reads nose->tail on the left, tail->nose on the right)
        zc, yc, s_ = (zf_ + z1) / 2 - sw * 0.4, top - 0.17, 0.13
        g = [[(sd * (x + 0.0145), yc + dy, zc + dz) for dz in (s_, -s_)] for dy in (s_ * 0.8, -s_ * 0.8)]
        uv = [[(0.0, 0.40), (0.5, 0.40)], [(0.0, 0.0), (0.5, 0.0)]]
        if sd < 0: uv = [[(0.5, 0.40), (0.0, 0.40)], [(0.5, 0.0), (0.0, 0.0)]]
        shell(b, g, "livery", uv, th=0.002, nrm=lambda r, c, sd=sd: (sd, 0, 0))
    # main plane (paint) + steep flap carrying the GRAND FABLE band (rear-facing side) + gurney
    le = (W["zl"], W["y"]); te = (W["zl"] - W["chord"], W["y"] + 0.07)
    wing_x(b, airfoil(le, te, 0.12, camber=-0.03), -x + 0.012, x - 0.012, "paint", nx=3)
    fle = (te[0] + 0.05, te[1] + 0.03); fte = (fle[0] - W["flap_chord"] * 0.55, fle[1] + W["flap_chord"] * 0.84)
    def uvf(xx, i):        # u: reads left->right seen from behind (+x -> -x); v: TE (raised, top of the letters) .. LE (bottom, accent rule)
        return (lerp(0.0, 1.0, (x - 0.012 - xx) / (2 * x - 0.024)), lerp(0.995, 0.782, i / 8))
    wing_x(b, airfoil(fle, fte, 0.10, camber=0.02, flip=True), -x + 0.012, x - 0.012, "carbon", upper_m="livery", uv_upper=uvf, nx=3)
    b.box((0, fte[1] + 0.012, fte[0] - 0.004), (2 * x - 0.03, 0.025, 0.01), "carbon")
    C.sticker = [0.28, round(W["y"] + 0.05, 3), round(W["zl"] - W["chord"] * 0.4, 3), round(-math.pi / 2 - 0.2, 4)]
    # pylons: swan neck (hooks over the main plane) or twin straight pylons
    for sd in (-1, 1):
        if W["swan"]:
            tube_s(b, [(sd * 0.05, 0.40, zT + 0.05), (sd * 0.05, 0.62, zT - 0.05), (sd * 0.05, W["y"] + 0.12, W["zl"] - 0.05),
                       (sd * 0.05, W["y"] + 0.06, W["zl"] - W["chord"] * 0.45)], 0.018, "carbon", seg=6, n=4)
        else:
            b.box((sd * 0.06, (0.40 + W["y"]) / 2, W["zl"] - 0.10), (0.022, W["y"] - 0.40, 0.12), "carbon")
    # beam wing(s) between the end plates, above the diffuser exit
    for (yy, zz, ch) in W["beams"]:
        wing_x(b, airfoil((zz, yy), (zz - ch, yy + 0.035), 0.12, camber=-0.02), -x + 0.012, x - 0.012, "carbon", nx=2)
    # DRS pod on the main plane, T-cam style camera pod behind it
    b.box((0, W["y"] + 0.09, W["zl"] - W["chord"] * 0.55), (0.05, 0.08, 0.10), "carbon")

def build_front(b, C):
    S = C.S; F_ = S["FW"]; span = F_["span"]; z0 = F_["z"]
    els = [((z0, 0.085), (z0 - 0.30, 0.105), "carbon"), ((z0 - 0.20, 0.13), (z0 - 0.36, 0.175), "paint"),
           ((z0 - 0.30, 0.175), (z0 - 0.42, 0.235), "livery"), ((z0 - 0.38, 0.225), (z0 - 0.46, 0.30), "paint")]
    for k, (le, te, m) in enumerate(els):
        xin = 0.0 if k == 0 else 0.10
        for sd in (-1, 1):
            a, bb = (xin, span - 0.01) if sd > 0 else (-(span - 0.01), -xin)
            wing_x(b, airfoil(le, te, 0.10, camber=-0.02), a, bb, m, nx=4)     # livery faces default to uv (0.5, 0.5) = the accent swatch
    for sd in (-1, 1):
        plate_zy(b, [(z0 + 0.03, 0.05), (z0 - 0.50, 0.05), (z0 - 0.52, 0.30), (z0 - 0.30, 0.33), (z0 - 0.05, 0.20)],
                 sd * span - 0.01, sd * span + 0.01, "paint", "carbon")
        b.box((sd * span, 0.06, z0 - 0.22), (0.06, 0.02, 0.48), "carbon")            # foot plate
        # nose pylons
        b.box((sd * 0.07, 0.15, z0 - 0.34), (0.018, 0.12, 0.20), "carbon")
    # number on the nose top (reads from behind: digit tops toward the tip)
    zc = S["ZN"] - 0.62; sz = 0.15; grid = []; uvg = []
    for r in range(3):
        zz = zc + sz * lerp(1, -1, r / 2); g = []; u = []
        for c in range(3):
            xx = lerp(sz * 0.8, -sz * 0.8, c / 2); g.append((xx, tub_top_y(S, zz, xx) + 0.004, zz))
            u.append((0.5 + 0.5 * c / 2, lerp(0.385, 0.015, r / 2)))
        grid.append(g); uvg.append(u)
    shell(b, grid, "livery", uvg, th=0.002, nrm=lambda r, c: (0, 1, 0))

def build_cockpit(b, C):
    S = C.S
    # halo (carbon): two rear mounts, hoop, centre pillar to the front of the cockpit
    hp = [(0.31, 0.64, -0.40), (0.32, 0.83, -0.30), (0.29, 0.92, -0.08), (0.20, 0.95, 0.14), (0.0, 0.96, 0.30),
          (-0.20, 0.95, 0.14), (-0.29, 0.92, -0.08), (-0.32, 0.83, -0.30), (-0.31, 0.64, -0.40)]
    tube_s(b, hp, 0.034, "carbon", seg=10, n=5)
    tube_s(b, [(0.0, 0.96, 0.30), (0.0, 0.88, 0.44), (0.0, 0.70, 0.56)], 0.03, "carbon", seg=10, n=4)
    # driver: helmet with a dark visor band + an accent top stripe, shoulders in the race suit
    hc = (0.0, 0.79, -0.17); rx, ry, rz = 0.13, 0.14, 0.15; seg, rg = 20, 12
    Rr = []
    for k in range(1, rg):
        ph = -math.pi / 2 + math.pi * k / rg; R_ = []
        for i in range(seg):
            a = 2 * math.pi * i / seg
            R_.append((hc[0] + math.cos(a) * rx * math.cos(ph), hc[1] + math.sin(a) * ry * math.cos(ph), hc[2] + math.sin(ph) * rz))
        Rr.append(R_)
    idx = [[b.vert(p) for p in r] for r in Rr]
    for a in range(len(idx) - 1):
        for i in range(seg):
            j = (i + 1) % seg; p = [Rr[a][i], Rr[a][j], Rr[a + 1][j], Rr[a + 1][i]]
            cz = sum(q[2] for q in p) / 4 - hc[2]; cy = sum(q[1] for q in p) / 4 - hc[1]; cx = sum(q[0] for q in p) / 4
            m = "helmet"
            if cz > rz * 0.45 and -0.02 < cy < 0.07: m = "glass"
            elif abs(cx) < 0.025 and cy > 0.0: m = "livery"
            b.face([idx[a][i], idx[a][j], idx[a + 1][j], idx[a + 1][i]], m, (0.5, 0.5) if m == "livery" else None)
    p0 = b.vert((hc[0], hc[1], hc[2] - rz)); p1 = b.vert((hc[0], hc[1], hc[2] + rz))
    for i in range(seg):
        j = (i + 1) % seg; b.face([idx[0][j], idx[0][i], p0], "helmet"); b.face([idx[-1][i], idx[-1][j], p1], "helmet")
    b.ellipsoid((0, 0.55, -0.24), 0.22, 0.09, 0.12, "suit", seg=14, rings=7)
    # airbox intake above the helmet + roll-hoop camera pod
    yt = keys(S["YT"], -0.62)
    b.ellipsoid((0, yt - 0.07, -0.47), 0.085, 0.07, 0.035, "carbon", seg=14, rings=6)
    b.box((0, yt + 0.035, -0.70), (0.16, 0.035, 0.05), "livery", uv=(0.5, 0.5))
    # mirrors on stalks
    for sd in (-1, 1):
        tube_s(b, [(sd * 0.30, 0.62, 0.30), (sd * 0.42, 0.70, 0.28), (sd * 0.52, 0.74, 0.27)], 0.012, "carbon", seg=6, n=3)
        b.box((sd * 0.56, 0.75, 0.27), (0.15, 0.065, 0.07), "paint", taper=0.85)
        b.box((sd * 0.56, 0.75, 0.232), (0.13, 0.05, 0.008), "glass")
    C.eye = [0.0, 0.86, -0.10]

def build_suspension(b, C):
    """static wishbones + push/pull rods + track rods on the body (the hubs steer; the arm ends sit on the steering axis)"""
    for W_, front in ((C.WF, True), (C.WR, False)):
        zz = W_["z"]; yh = W_["r"]; xo = W_["x"] - W_["w"] / 2 + 0.035
        for sd in (-1, 1):
            hw = keys(C.S["HW"], zz) if abs(zz) < 2 else 0.14
            xi = max(0.10, min(hw * 0.9, 0.24 if not front else 0.15))
            for (dy, w_) in ((0.17, 0.05), (-0.14, 0.05)):
                y_ = yh + dy
                for dz in (0.20, -0.20):
                    zi = zz + dz; yi = y_ + (0.03 if dy > 0 else 0.0)
                    yi = min(yi, keys(C.S["YT"], zi) - 0.06) if dy > 0 else max(yi, keys(C.S["YB"], zi) + 0.04)   # inner pick-ups on the tub
                    p0, p1 = (sd * xi, yi, zi), (sd * xo, y_, zz)
                    flat_bar(b, p0, p1, w_ * 0.6, 0.018, "carbon"); C.arms.append((p0, p1))
            # push rod (front) / pull rod (rear) and track rod
            pr = ((sd * xo, yh - 0.12, zz), (sd * xi, yh + 0.20, zz + (0.12 if front else -0.12))) if front else \
                 ((sd * xo, yh + 0.14, zz), (sd * xi, yh - 0.12, zz + 0.10))
            flat_bar(b, pr[0], pr[1], 0.022, 0.022, "carbon"); C.arms.append(pr)
            tr = ((sd * xi, yh + 0.03, zz + (0.10 if front else -0.12)), (sd * xo, yh + 0.03, zz + (0.10 if front else -0.12)))
            flat_bar(b, tr[0], tr[1], 0.02, 0.016, "carbon"); C.arms.append(tr)

def steer_check(C):
    """CHECK: points of every arm vs the front tyre steered +/-25 deg (inside the tyre band = clip; inside the rim hollow = fine)"""
    worst = 0.0; hits = 0
    for sd in (-1, 1):
        W_ = C.WF; hx, hz, r, w = sd * W_["x"], W_["z"], W_["r"], W_["w"]; rr = r * C.S["rimfrac"]
        for ang in (-25, 0, 25):
            a = math.radians(ang); ca, sa = math.cos(a), math.sin(a)
            for (p0, p1) in C.arms:
                for k in range(21):
                    t = k / 20; p = [lerp(p0[i], p1[i], t) for i in range(3)]
                    dx, dy, dz = p[0] - hx, p[1] - r, p[2] - hz
                    lx = dx * ca - dz * sa; lz = dx * sa + dz * ca; rad = math.hypot(dy, lz)
                    if abs(lx) < w / 2 and rr * 0.95 < rad < r: hits += 1; worst = max(worst, r - rad)
    print("CHECK", C.S["id"], "steer +/-25 arm-vs-tyre hits", hits, "(0 = no clip)")
    return hits

def caliper_f1(W_, side, front, rimfrac):
    """upright + caliper + inboard brake-duct drum (rides on the hub: steers with the wheel, does not spin)"""
    r, tw = W_["r"], W_["w"]; mb = MB(); rr = r * rimfrac; xo = (-tw * 0.3 + 0.04) * side
    ang = math.radians(200 if front else 160)
    mb.box((xo, math.sin(ang) * rr * 0.62, math.cos(ang) * rr * 0.62), (0.055, rr * 0.55, rr * 0.33), "caliper")
    mb.cyl(((-tw / 2 - 0.035) * side, 0, 0), rr * 0.62, 0.07, "carbon", axis="x", seg=16)
    mb.box(((-tw / 2 - 0.05) * side, rr * 0.25, rr * 0.55), (0.05, 0.08, 0.12), "carbon")      # duct scoop (faces forward)
    return mb

def tyre_ring(S, W_, side):
    """thin coloured ring on the outer sidewall (stripe)"""
    r, tw = W_["r"], W_["w"]; rr = r * S["rimfrac"]; hw_ = tw / 2; mb = MB(); seg = 40
    rt = r - 0.065; wh = rt - rr; a0, a1 = rr + wh * 0.50, rr + wh * 0.64; x0, x1 = (hw_ + 0.0125) * side, (hw_ + 0.0175) * side
    prof = [(x0, a0), (x1, a0), (x1, a1), (x0, a1)]
    R = [[mb.vert((px, math.cos(2 * math.pi * i / seg) * pr, math.sin(2 * math.pi * i / seg) * pr)) for i in range(seg)] for (px, pr) in prof]
    for k in range(4):
        k2 = (k + 1) % 4
        for i in range(seg):
            j = (i + 1) % seg; q = [R[k][i], R[k][j], R[k2][j], R[k2][i]]; mb.face(q if side > 0 else q[::-1], "stripe")
    return mb

def add_wheels_f1(S, WF, WR):
    for name, W_, side in (("FL", WF, 1), ("FR", WF, -1), ("RL", WR, 1), ("RR", WR, -1)):
        hub = bpy.data.objects.new("hub_" + name, None); scene.collection.objects.link(hub)
        hub.location = B((side * W_["x"], W_["r"], W_["z"]))
        wm = wheel_mesh(S, W_, side); merge(wm, tyre_ring(S, W_, side))
        wm.to_obj("wheel_" + name, smooth_angle=35).parent = hub
        caliper_f1(W_, side, name[0] == "F", S["rimfrac"]).to_obj("caliper_" + name, smooth_angle=30).parent = hub

def new_scene_f(S):
    new_scene(S)
    M["helmet"] = mat("helmet", srgb(S["helmet"]), 0.2, 0.1); M["suit"] = mat("suit", srgb(S["suit"]), 0.7, 0.0)
    for k, (c_, r_, m_) in {"rim": ("#24262c", 0.3, 0.7), "spoke": ("#2b2d33", 0.35, 0.6)}.items():   # dark race wheels (the game uses the same numbers: GP_GLB matSet)
        bs = M[k].node_tree.nodes["Principled BSDF"]; bs.inputs["Base Color"].default_value = (*srgb(c_), 1)
        bs.inputs["Roughness"].default_value = r_; bs.inputs["Metallic"].default_value = m_
    M["livery"] = mat("livery", (1, 1, 1), 0.35, 0.05, tex=os.path.join(HERE, "formula_livery_%s.png" % S["id"]), alpha=True)
    for k in ("helmet", "suit", "livery"):
        if k not in MAT_ORDER: MAT_ORDER.append(k)

def build_f(cid):
    global CAM
    S = SPECS[cid]; new_scene_f(S)
    scene_ = bpy.context.scene
    C = F(S); b = MB()
    build_tub(b, C); build_pods(b, C); build_floor(b, C); build_rear(b, C); build_front(b, C); build_cockpit(b, C); build_suspension(b, C)
    steer_check(C)
    b.to_obj("body", smooth_angle=38)
    add_wheels_f1(S, C.WF, C.WR)
    root = bpy.data.objects.new(cid, None); scene_.collection.objects.link(root)
    for ob in list(scene_.collection.objects):
        if ob is not root and ob.parent is None: ob.parent = root
    tris = 0
    for ob in scene_.collection.objects:
        if ob.type == "MESH": ob.data.calc_loop_triangles(); tris += len(ob.data.loop_triangles)
    out = os.path.join(OUTDIR, cid + ".glb")
    bpy.ops.export_scene.gltf(filepath=out, export_format="GLB", export_apply=True, export_yup=True,
                              export_texcoords=True, export_normals=True, export_materials="EXPORT",
                              export_cameras=False, export_lights=False, export_animations=False)
    ys = [v[1] for v in b.v]; zs = [v[2] for v in b.v]
    wb = max(max(abs(v[0]) for v in b.v), C.WF["x"] + C.WF["w"] / 2 + 0.018, C.WR["x"] + C.WR["w"] / 2 + 0.018)
    tailz = min(v[2] for v in b.tris_of("tail"))
    st = dict(n=S["n"], bytes=os.path.getsize(out), tris=tris, len=round(max(zs) - min(zs), 3), w=round(2 * wb, 3), ride=S["FLOOR"],
              rad=C.WF["r"], radR=C.WR["r"], twF=C.WF["w"], twR=C.WR["w"], tyreX=round(C.WR["x"], 3), tyreXF=round(C.WF["x"], 3),
              xf=C.WF["z"], xr=C.WR["z"], tail=round(tailz, 3), nose=round(max(zs), 3), pivotY=S["pivotY"],
              roofY=round(max(1.0, keys(S["YT"], -0.62)), 3), glows=C.glows, sticker=C.sticker, wing=True, eye=C.eye, exh=C.exh,
              rain=C.rain, wingText=1, no=S["no"])
    print("BUILT", cid, st["bytes"], "bytes", tris, "tris", "len", st["len"], "w", st["w"])
    CAM = 1.0
    return st

def thumb(cid, d):
    """garage card picture: transparent front three-quarter view, 960x480 (downscaled to 480x240 webp outside Blender)"""
    os.makedirs(d, exist_ok=True)
    for ob in list(scene.collection.objects):
        if ob.name == "ground": bpy.data.objects.remove(ob)
    scene.render.film_transparent = True; scene.render.resolution_x, scene.render.resolution_y = 960, 480
    co = scene.camera; co.data.lens = 50; co.location = B((4.3, 1.55, 4.9)); dv = B((0.0, 0.38, 0.15)) - co.location
    co.rotation_euler = dv.to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(d, cid + ".png"); bpy.ops.render.render(write_still=True)

if True:
    THUMB = os.environ.get("FTHUMB")
    VIEWS.update({"top": (0.0, 9.0, -0.6, 0.0, 0.0, 0.0), "game": (0.0, 1.75, -6.2, 0.0, 0.62, 2.0)})
    want = [i for i in IDS if i in SPECS] or ORDER_F
    stats = {}
    for cid in want:
        st = build_f(cid); stats[cid] = st
        if RENDER: render(cid)
        if RENDER and THUMB: thumb(cid, THUMB)
    fleet = {}
    if os.path.exists(JSON):
        try: fleet = json.load(open(JSON))
        except Exception: fleet = {}
    fleet.update(stats)
    with open(JSON, "w") as f:
        f.write("{\n" + ",\n".join('  "%s": %s' % (k, json.dumps(v, separators=(",", ":"))) for k, v in fleet.items()) + "\n}\n")
    print("FLEET", JSON, {k: (v["bytes"], v["tris"]) for k, v in stats.items()})

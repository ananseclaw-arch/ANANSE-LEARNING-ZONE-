# Real World city - the two motorbikes (job 1224-2139): "sport" (the racing game's faired bike, rider split off into its own node) and
# "cruiser" (a low V-twin with pulled-back bars and an upright rider). Headless in Blender 4.2:
#   Blender -b --factory-startup -P tools/cars3d/build_citybikes.py -- --out DIR [--render DIR] [--json PATH]
# Then: pack with tools/cars3d/pack_glb.mjs (bake json from bake_light.py) into assets/realworld/bikes/.
# Same node layout as bike.glb plus one node: body -> rider (every rider mesh), so the city can show the bike without its rider.
import os, sys, math, json
HERE = os.path.dirname(os.path.abspath(__file__))
_b = open(os.path.join(HERE, "build_bike.py")).read()
exec(compile(_b[:_b.index("\nst = build_bike()")], "build_bike_helpers", "exec"))
_f = open(os.path.join(HERE, "build_fleet.py")).read(); exec(compile(_f[_f.index("def coil("):_f.index("def spare_tyre")], "build_fleet_parts", "exec"))
argv = sys.argv[sys.argv.index("--") + 1:]
STATS = argv[argv.index("--json") + 1] if "--json" in argv else None

def human(b, hips, chest, neck, head, sho, elb, hand, hipj, knee, ankle, toe, jacket="suit", pants="pants"):
    """a rider from smooth lofted limbs; joints given for the +x side, mirrored for the other"""
    def limb(P, R, m, seg=12):
        pts = [Vector(p) for p in P]; out = []; n = 5; R = [r if isinstance(r, tuple) else (r, r) for r in R]
        mix = lambda a, c, t: (lerp(a[0], c[0], t), lerp(a[1], c[1], t))
        for i in range(len(pts) - 1):
            for k in range(n):
                t = k / n; out.append((pts[i].lerp(pts[i + 1], t), mix(R[i], R[i + 1], t * t * (3 - 2 * t))))
        out.append((pts[-1], R[-1])); Q = [o[0] for o in out]
        for _ in range(2): Q = [Q[0]] + [(Q[i - 1] + Q[i] * 2 + Q[i + 1]) / 4 for i in range(1, len(Q) - 1)] + [Q[-1]]
        rings = []
        for k in range(len(Q)):
            t = (Q[min(k + 1, len(Q) - 1)] - Q[max(k - 1, 0)]).normalized(); up = Vector((0, 0, 1)) if abs(t.z) < 0.9 else Vector((1, 0, 0))
            u = t.cross(up).normalized(); w = t.cross(u).normalized(); rx, ry = out[k][1]
            rings.append([tuple(Q[k] + u * math.cos(2 * PI * i / seg) * rx + w * math.sin(2 * PI * i / seg) * ry) for i in range(seg)])
        b.rings(rings, m)
    # torso: an oval that follows the spine
    H, C_, N = Vector(hips), Vector(chest), Vector(neck); P = [H, H.lerp(C_, 0.35), H.lerp(C_, 0.7), C_, C_.lerp(N, 0.55), N]; W = [(0.165, 0.115), (0.16, 0.12), (0.185, 0.13), (0.215, 0.135), (0.165, 0.105), (0.062, 0.06)]
    R = []; seg = 18
    for k in range(len(P)):
        t = (P[min(k + 1, len(P) - 1)] - P[max(k - 1, 0)]).normalized(); u = Vector((1, 0, 0)); w = t.cross(u).normalized()
        R.append([tuple(P[k] + u * math.copysign(abs(math.cos(2 * PI * i / seg)) ** 0.85, math.cos(2 * PI * i / seg)) * W[k][0] + w * math.sin(2 * PI * i / seg) * W[k][1]) for i in range(seg)])
    b.rings(R, jacket); b.ellipsoid((hips[0], hips[1] - 0.03, hips[2]), 0.17, 0.11, 0.15, pants, seg=14, rings=8)
    for sd in (1, -1):
        m = lambda p: (sd * p[0], p[1], p[2])
        b.ellipsoid(m(sho), 0.082, 0.080, 0.082, jacket, seg=12, rings=8)
        limb([m(sho), m(elb), m(hand)], [0.066, 0.052, 0.036], jacket)
        b.ellipsoid(m(hand), 0.045, 0.042, 0.058, "interior", seg=10, rings=6)
        limb([m(hipj), m(knee), m(ankle)], [0.098, 0.070, 0.050], pants)
        limb([m((lerp(knee[0], ankle[0], 0.45), lerp(knee[1], ankle[1], 0.45), lerp(knee[2], ankle[2], 0.45))), m(ankle)], [0.066, 0.056], "interior")
        limb([m(ankle), m(toe)], [(0.05, 0.05), (0.045, 0.034)], "interior"); b.ellipsoid(m(toe), 0.046, 0.034, 0.06, "interior", seg=10, rings=6)
    k0 = len(b.v); helmet(b, head)
    for i in range(k0, len(b.v)): b.v[i] = tuple(head[q] + (b.v[i][q] - head[q]) * 0.92 for q in range(3))

def helmet(b, h, tilt=0.0):
    x, y, z = h
    b.ellipsoid((x, y, z), 0.125, 0.14, 0.15, "helmet", seg=22, rings=16)
    b.ellipsoid((x, y - 0.075, z + 0.045), 0.098, 0.072, 0.118, "helmet", seg=18, rings=10)                 # chin bar
    # visor: a curved dark band just outside the shell
    seg = 14; rows = []
    for (dy, k) in ((-0.045, 1.0), (0.0, 1.035), (0.05, 0.985)):
        row = []
        for i in range(seg + 1):
            a = lerp(-1.18, 1.18, i / seg); q = math.sqrt(max(0.05, 1 - (dy / 0.14) ** 2)) * 1.022
            row.append((x + math.sin(a) * 0.125 * q, y + dy, z + math.cos(a) * 0.152 * q))
        rows.append(row)
    ids = [[b.vert(p) for p in r] for r in rows]
    for a in range(2):
        for i in range(seg): b.face([ids[a][i], ids[a][i + 1], ids[a + 1][i + 1], ids[a + 1][i]], "glass")
    # a band over the crown
    prev = None
    for k in range(13):
        a = lerp(0.55, 2.9, k / 12); r1 = [(x + dx, y + math.sin(a) * 0.1425, z + math.cos(a) * 0.1525) for dx in (-0.018, 0.018)]
        ids = [b.vert(p) for p in r1]
        if prev: b.face([prev[0], prev[1], ids[1], ids[0]], "stripe")
        prev = ids

# ------------------------------------------------------------------ sport: the racer's bike, its rider replaced by the smoother one above
_src = _b[_b.index("def build_body():"):_b.index("def add_bike_wheels")]
_cut = _src.index("    # ---- rider in a sport tuck"); _end = _src.index("    return b, C, exh_tip")
exec(compile(_src[:_cut] + _src[_end:], "sport_body", "exec"))
sport_body = build_body
SPORT_FORK, SPORT_WF, SPORT_WR = fork_mesh, WF, WR
def sport_rider():
    b = MB(); human(b, (0, 0.945, -0.33), (0, 1.13, -0.02), (0, 1.20, 0.10), (0, 1.295, 0.185), (0.172, 1.13, 0.025), (0.285, 0.985, 0.15), (0.325, 0.945, 0.385),
                    (0.10, 0.915, -0.26), (0.265, 0.74, 0.06), (0.215, 0.44, -0.30), (0.215, 0.365, -0.20)); return b

# ------------------------------------------------------------------ cruiser
CWF = dict(z=0.90, r=0.335, w=0.13, rim=0.235); CWR = dict(z=-0.74, r=0.325, w=0.20, rim=0.195)
RAKE = (0.0, 0.66, -0.40)                                   # triple clamp, relative to the front axle (~31 deg)
TANK = [(-0.12, 0.05, 0.735, 0.80, 2.2), (0.00, 0.10, 0.715, 0.865, 2.4), (0.14, 0.145, 0.70, 0.915, 2.5), (0.28, 0.155, 0.70, 0.935, 2.5), (0.40, 0.125, 0.725, 0.925, 2.4), (0.47, 0.06, 0.77, 0.885, 2.2)]
def cruiser_fork():
    mb = MB()
    for sd in (1, -1):
        x = sd * 0.10; mb.tube([(x, 0, 0), (x, RAKE[1] * 0.5, RAKE[2] * 0.5)], 0.036, "chrome", seg=14); mb.tube([(x, RAKE[1] * 0.5, RAKE[2] * 0.5), (x, RAKE[1] * 1.04, RAKE[2] * 1.04)], 0.027, "rim", seg=14)
        mb.cyl((x, 0, 0), 0.03, 0.05, "chrome", axis="x", seg=12)
        # pulled-back bars turn with the fork
        mb.tube([(sd * 0.05, 0.70, -0.42), (sd * 0.09, 0.80, -0.44), (sd * 0.22, 0.855, -0.50), (sd * 0.36, 0.80, -0.68), (sd * 0.43, 0.775, -0.78)], 0.013, "chrome", seg=8)
        mb.tube([(sd * 0.375, 0.795, -0.70), (sd * 0.44, 0.772, -0.80)], 0.021, "interior", seg=10)
        mb.tube([(sd * 0.27, 0.85, -0.56), (sd * 0.33, 0.95, -0.58)], 0.007, "chrome", seg=6); mb.ellipsoid((sd * 0.35, 0.975, -0.58), 0.062, 0.042, 0.016, "chrome", seg=14, rings=6)
        mb.ellipsoid((sd * 0.17, 0.545, -0.27), 0.028, 0.028, 0.035, "caliper", seg=10, rings=6)      # indicators
    for y, z in ((0.60, -0.365), (0.70, -0.425)): mb.box((0, y, z), (0.27, 0.035, 0.07), "chrome", rot_x=0.5)
    arc_fender(mb, 0, 0, 0, CWF["r"] + 0.035, 0.165, "paint", a0=0.30, a1=PI - 0.75, th=0.016, n=16)
    mb.ellipsoid((0, 0.56, -0.235), 0.092, 0.092, 0.11, "chrome", seg=20, rings=10)                   # headlamp bucket
    mb.cyl((0, 0.56, -0.15), 0.088, 0.03, "chrome", seg=24)
    mb.cyl((0, 0.56, -0.140), 0.078, 0.02, "rim", seg=24); mb.cyl((0, 0.56, -0.134), 0.05, 0.02, "lamp", seg=18); mb.cyl((0, 0.56, -0.128), 0.077, 0.016, "lens", seg=24)
    return mb

def cruiser_body():
    b = MBX(); C = Ctx(); C.hl = [[0, round(0.56 + CWF["r"], 3), round(CWF["z"] - 0.12, 3), 0.17]]; b.C = C
    fr = "carbon"
    b.tube([(0, 0.94, 0.52), (0, 0.80, 0.42), (0, 0.72, 0.10), (0, 0.66, -0.22), (0, 0.55, -0.40)], 0.032, fr, seg=10)
    for sd in (1, -1):
        b.tube([(0, 0.82, 0.50), (sd * 0.10, 0.55, 0.52), (sd * 0.13, 0.24, 0.42), (sd * 0.13, 0.20, 0.10), (sd * 0.13, 0.24, -0.26), (sd * 0.12, 0.50, -0.38), (sd * 0.10, 0.64, -0.30)], 0.021, fr, seg=9)
        b.tube([(sd * 0.13, 0.30, -0.25), (sd * 0.135, 0.31, -0.50), (sd * 0.125, CWR["r"], CWR["z"])], 0.026, fr, seg=9)
        shock(b, (sd * 0.15, 0.64, -0.46), (sd * 0.145, 0.36, -0.68), 0.026, "chrome", 7)
        b.tube([(sd * 0.115, 0.66, -0.36), (sd * 0.125, 0.70, -0.62), (sd * 0.125, 0.71, -0.86)], 0.014, "chrome", seg=8)
    # engine: crankcase, two finned cylinders in a V, polished heads, round air cleaner, primary cover
    b.ellipsoid((0, 0.35, 0.10), 0.135, 0.15, 0.20, "exhaust", seg=16, rings=10); b.cyl((0.13, 0.35, 0.14), 0.115, 0.05, "chrome", axis="x", seg=24); b.cyl((0.125, 0.34, -0.10), 0.08, 0.05, "chrome", axis="x", seg=20)
    b.box((0.135, 0.345, 0.02), (0.035, 0.10, 0.24), "chrome"); b.cyl((-0.135, 0.34, 0.09), 0.085, 0.05, "chrome", axis="x", seg=20); b.cyl((0, 0.30, -0.18), 0.10, 0.20, "exhaust", axis="x", seg=16)
    for a in (0.40, -0.40):
        d = Vector((0, math.cos(a), math.sin(a))); o = Vector((0, 0.42, 0.10)); e1 = Vector((1, 0, 0)); e2 = d.cross(e1)
        def disc(t0, t1, r, m, n=18, sq=1.0):
            b.rings([[tuple(o + d * t + e1 * math.cos(2 * PI * i / n) * r + e2 * math.sin(2 * PI * i / n) * r * sq) for i in range(n)] for t in (t0, t1)], m)
        disc(0.02, 0.23, 0.062, "exhaust")
        for k in range(8): disc(0.045 + k * 0.024, 0.053 + k * 0.024, 0.086, "rim")
        disc(0.235, 0.275, 0.088, "chrome"); disc(0.275, 0.305, 0.064, "chrome")
    b.cyl((-0.15, 0.60, 0.10), 0.085, 0.05, "chrome", axis="x", seg=26); b.cyl((-0.178, 0.60, 0.10), 0.055, 0.012, "paint", axis="x", seg=22); b.tube([(0, 0.58, 0.10), (-0.13, 0.60, 0.10)], 0.035, "exhaust", seg=10)
    # two long pipes down the right side
    b.tube([(-0.05, 0.60, 0.25), (-0.13, 0.56, 0.33), (-0.17, 0.40, 0.36), (-0.185, 0.26, 0.24), (-0.19, 0.23, 0.0), (-0.19, 0.23, -0.30)], 0.026, "chrome", seg=12)
    b.tube([(-0.19, 0.23, -0.30), (-0.19, 0.235, -0.36), (-0.19, 0.25, -0.95)], 0.043, "chrome", seg=16)
    b.tube([(-0.05, 0.60, -0.04), (-0.13, 0.55, -0.09), (-0.18, 0.42, -0.14), (-0.20, 0.36, -0.26), (-0.20, 0.35, -0.40)], 0.026, "chrome", seg=12)
    b.tube([(-0.20, 0.35, -0.40), (-0.20, 0.352, -0.46), (-0.20, 0.36, -0.92)], 0.043, "chrome", seg=16)
    for y, z in ((0.25, -0.952), (0.36, -0.922)): b.cyl((-0.19 if y < 0.3 else -0.20, y, z), 0.033, 0.006, "carbon", seg=14)
    # teardrop tank with a cream flash, chrome cap, dash
    loft(b, TANK, TANK[0][0], TANK[-1][0], 26, lambda i, z: "stripe" if (i in (31, 0) or i in (15, 16)) and 0.02 < z < 0.44 else "paint", n=32)
    b.cyl((0, 0.935, 0.20), 0.034, 0.02, "chrome", axis="y", seg=16); b.ellipsoid((0, 0.985, 0.515), 0.055, 0.03, 0.055, "chrome", seg=16, rings=8); b.cyl((0, 1.012, 0.512), 0.042, 0.008, "interior", axis="y", seg=16)
    # seat: dished rider part + passenger pad on the fender
    b.ellipsoid((0, 0.725, -0.27), 0.17, 0.05, 0.22, "interior", seg=18, rings=10); b.ellipsoid((0, 0.765, -0.45), 0.145, 0.055, 0.09, "interior", seg=16, rings=8); b.ellipsoid((0, 0.765, -0.64), 0.10, 0.04, 0.17, "interior", seg=16, rings=8)
    arc_fender(b, 0, CWR["r"], CWR["z"], CWR["r"] + 0.045, 0.235, "paint", a0=-0.05, a1=PI - 0.72, th=0.018, n=20)
    b.box((0, 0.545, -1.135), (0.10, 0.055, 0.03), "tail"); b.box((0, 0.44, -1.145), (0.17, 0.11, 0.012), "stripe")
    for sd in (1, -1): b.ellipsoid((sd * 0.13, 0.60, -1.06), 0.028, 0.028, 0.035, "caliper", seg=10, rings=6)
    # side covers, forward foot boards, kick stand
    for sd in (1, -1):
        b.ellipsoid((sd * 0.12, 0.50, -0.24), 0.035, 0.10, 0.12, "paint", seg=16, rings=8)
        b.box((sd * 0.25, 0.262, 0.40), (0.12, 0.016, 0.26), "interior", rot_x=0.12); b.tube([(sd * 0.13, 0.25, 0.36), (sd * 0.22, 0.25, 0.38)], 0.012, "chrome", seg=8)
    b.cyl((0.105, 0.325, -0.74), 0.10, 0.02, "chrome", axis="x", seg=24); b.tube([(0.115, 0.42, -0.05), (0.115, 0.42, -0.74)], 0.012, "carbon", seg=6); b.tube([(0.115, 0.25, -0.05), (0.115, 0.23, -0.74)], 0.012, "carbon", seg=6)
    return b, C, [-0.19, 0.25, -0.96]
def cruiser_rider():
    b = MB(); hz = CWF["z"]; hy = CWF["r"]
    human(b, (0, 0.845, -0.30), (0, 1.20, -0.255), (0, 1.36, -0.225), (0, 1.465, -0.19), (0.178, 1.255, -0.245), (0.335, 1.055, -0.085), (0.408, 0.783 + hy, -0.75 + hz),
          (0.105, 0.815, -0.22), (0.265, 0.72, 0.21), (0.245, 0.335, 0.33), (0.25, 0.305, 0.47)); return b

SPEC = {"sport": (sport_body, sport_rider, SPORT_FORK, SPORT_WF, SPORT_WR, "#c8102e"), "cruiser": (cruiser_body, cruiser_rider, cruiser_fork, CWF, CWR, "#1d3b6e")}
out_stats = {}
for NAME, (fb, fr, ff, WF, WR, PAINT) in SPEC.items():
    new_scene(dict(paint=PAINT, stripe="#ece3cf", mats={"helmet": ("#ece3cf", 0.25, 0.1), "suit": ("#23262b", 0.6, 0.0), "pants": ("#26364d", 0.85, 0.0)}))
    fork_mesh = ff; b, C, tip = fb(); body = b.to_obj("body", smooth_angle=50); add_bike_wheels(body)
    rb = fr(); rb.to_obj("rider", smooth_angle=70, parent=body)
    root = bpy.data.objects.new(NAME, None); scene.collection.objects.link(root); body.parent = root; tris = 0
    for ob in scene.collection.objects:
        if ob.type == "MESH": ob.data.calc_loop_triangles(); tris += len(ob.data.loop_triangles)
    p = os.path.join(OUTDIR, NAME + ".glb")
    bpy.ops.export_scene.gltf(filepath=p, export_format="GLB", export_apply=True, export_yup=True, export_texcoords=False, export_normals=True, export_materials="EXPORT", export_cameras=False, export_lights=False, export_animations=False)
    zs = [v[2] for v in b.v]; out_stats[NAME] = dict(bytes=os.path.getsize(p), tris=tris, z=[min(zs), max(zs)], hl=C.hl, exh=tip, top=max(v[1] for v in rb.v)); print("BUILT", NAME, out_stats[NAME])
    if RENDER:
        CAM = 0.52; VIEWS.clear(); VIEWS.update({"side": (7.5, 1.4, 0.0, 0.0, 1.4, 0.0), "right": (-7.5, 1.6, 0.6, 0.0, 1.4, 0.0), "q": (3.6, 2.2, 5.2, 0.0, 1.3, 0.0), "back": (-2.6, 3.2, -6.0, 0.0, 1.4, 0.0)}); render(NAME)
if STATS: json.dump(out_stats, open(STATS, "w"), indent=1)

#!/usr/bin/env python3
"""gen_map.py - job 1220-1212 Real World: writes assets/realworld/rw_map.js from the short city spec below.

Fable City (made up). Metres, x east, z south, origin = city centre. Every road is a polyline; the script finds every
crossing, splits roads into edges between nodes, places building lots that keep clear of roads, and writes one data file.
A later district = add its roads/lots here (or a new spec block) + one entry in DISTRICTS + one districts/<id>.js file.

usage: python3 tools/realworld/gen_map.py [--png out.png]   (png needs PIL)
"""
import math, json, random, sys, os

HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "..", "..", "assets", "realworld", "rw_map.js")

LANE = 3.7
CLS = {  # half carriageway width, lanes each way, sidewalk width, median half width
    "hwy": dict(hw=13.0, lanes=3, sw=0.0, med=1.0),
    "art": dict(hw=7.4, lanes=2, sw=4.0, med=0.0),
    "street": dict(hw=4.0, lanes=1, sw=4.0, med=0.0),
}
BOUNDS = [-1700, -1400, 1700, 1400]
WALL = [-1585, -1290, 1585, 1290]          # soft invisible wall just outside the Ring Road
RIVER = [-1700, 780, 1700, 960]            # z band of the river (water at y -4)
PARK = [-400, -1040, 400, -520]            # Lion Park
LAKE = dict(x=-200, z=-800, rx=130, rz=110)
STADIUM = dict(x=1100, z=-260, rx=78, rz=108)
KORA_BRIDGE = dict(x=0, z0=745, z1=995, h=6.0, hw=11.4)

DISTRICTS = [
    dict(id="downtown", name="Skyline District", rects=[[-500, -520, 500, 400]]),
    dict(id="park", name="Wise Lion Park", rects=[[-500, -1080, 500, -520]]),
    dict(id="midtown", name="Lantern Quarter", rects=[[-1300, -1080, -500, 700], [500, -1080, 1300, 700], [-500, 400, 500, 700]]),
    dict(id="waterfront", name="Harbour Walk", rects=[[-1300, 700, 1300, 1080]]),
    dict(id="ringroad", name="Ring Road", rects=[[-1700, -1400, 1700, -1080], [-1700, 1080, 1700, 1400], [-1700, -1080, -1300, 1080], [1300, -1080, 1700, 1080]]),
]

AV_X = [-1200, -1000, -800, -600, -400, -200, 0, 200, 400, 600, 800, 1000, 1200]
ST_Z = [-910 + 130 * i for i in range(13)]  # -910 .. 650
WF_Z = 720                                   # Harbour Walk drive
NAMES_AV = {0: "Kora Avenue", -800: "Cloudcrest Road", 800: "Lake Petal Street"}
NAMES_ST = {0: "Fable Bay Boulevard"}


def ring_pts():
    """Ring Road: rounded rectangle x=+-1500, z=+-1200, corner radius 400, from (0,-1200) heading east (clockwise on the map)."""
    X, Z, R = 1500, 1200, 400
    pts = []
    def arc(cx, cz, a0, a1):
        n = 24
        for i in range(1, n):
            a = a0 + (a1 - a0) * i / n
            pts.append((cx + R * math.cos(a), cz + R * math.sin(a)))
    # north leg east, NE corner, east leg south, SE corner, south leg west, SW corner, west leg north, NW corner
    for x in range(0, X - R + 1, 100): pts.append((x, -Z))
    arc(X - R, -Z + R, -math.pi / 2, 0)
    for z in range(-Z + R, Z - R + 1, 100): pts.append((X, z))
    arc(X - R, Z - R, 0, math.pi / 2)
    for x in range(X - R, -X + R - 1, -100): pts.append((x, Z))
    arc(-X + R, Z - R, math.pi / 2, math.pi)
    for z in range(Z - R, -Z + R - 1, -100): pts.append((-X, z))
    arc(-X + R, -Z + R, math.pi, 1.5 * math.pi)
    for x in range(-X + R, 1, 100): pts.append((x, -Z))
    out = []
    for p in pts:
        if not out or math.hypot(p[0] - out[-1][0], p[1] - out[-1][1]) > 0.5: out.append(p)
    return out  # closed: last == first


def road_specs():
    R = []
    R.append(dict(name="Ring Road", cls="hwy", pts=ring_pts(), closed=True))
    R.append(dict(name="Kora Avenue", cls="art", pts=[(0, -1200), (0, 1200)]))
    R.append(dict(name="Cloudcrest Road", cls="art", pts=[(-800, -1200), (-800, WF_Z)]))
    R.append(dict(name="Lake Petal Street", cls="art", pts=[(800, -1200), (800, WF_Z)]))
    R.append(dict(name="Fable Bay Boulevard", cls="art", pts=[(-1500, 0), (1500, 0)]))
    R.append(dict(name="Harbour Walk Drive", cls="art", pts=[(-1200, WF_Z), (1200, WF_Z)]))
    for x in AV_X:
        if x in NAMES_AV: continue
        if abs(x) == 200:   # park: these avenues stop at the park's south edge
            R.append(dict(name=f"{abs(x)//200} {'West' if x<0 else 'East'} Avenue", cls="street", pts=[(x, -520), (x, WF_Z)]))
        else:
            R.append(dict(name=f"{abs(x)//200} {'West' if x<0 else 'East'} Avenue", cls="street", pts=[(x, -910), (x, WF_Z)]))
    for i, z in enumerate(ST_Z):
        if z in NAMES_ST: continue
        nm = f"{i+1}{'st' if i==0 else 'nd' if i==1 else 'rd' if i==2 else 'th'} Street"
        if z in (-910, -780, -650):   # cut by Lion Park
            R.append(dict(name=nm, cls="street", pts=[(-1200, z), (-400, z)]))
            R.append(dict(name=nm, cls="street", pts=[(400, z), (1200, z)]))
        elif z == -260:   # cut by the stadium block
            R.append(dict(name=nm, cls="street", pts=[(-1200, z), (1000, z)]))
        else:
            R.append(dict(name=nm, cls="street", pts=[(-1200, z), (1200, z)]))
    R.append(dict(name="Lantern Way", cls="street", pts=[(-1000, -780), (-600, -260)]))
    return R


def seg_inter(a, b, c, d):
    """intersection of segments ab, cd -> (t, u) or None (inclusive, small tolerance)"""
    r = (b[0] - a[0], b[1] - a[1]); s = (d[0] - c[0], d[1] - c[1])
    den = r[0] * s[1] - r[1] * s[0]
    if abs(den) < 1e-9: return None
    q = (c[0] - a[0], c[1] - a[1])
    t = (q[0] * s[1] - q[1] * s[0]) / den
    u = (q[0] * r[1] - q[1] * r[0]) / den
    e = 1e-6
    if -e <= t <= 1 + e and -e <= u <= 1 + e: return (t, u)
    return None


def build():
    roads = road_specs()
    # split points per road: (seg index + t)
    splits = [set() for _ in roads]
    for i, r in enumerate(roads):
        if not r.get("closed"):
            splits[i].add(0.0); splits[i].add(float(len(r["pts"]) - 1))
        else:
            splits[i].add(0.0)
    for i in range(len(roads)):
        for j in range(i + 1, len(roads)):
            A, B = roads[i]["pts"], roads[j]["pts"]
            for ai in range(len(A) - 1):
                for bj in range(len(B) - 1):
                    h = seg_inter(A[ai], A[ai + 1], B[bj], B[bj + 1])
                    if h:
                        splits[i].add(round(ai + h[0], 6)); splits[j].add(round(bj + h[1], 6))
    nodes = []
    def node_at(p):
        for k, n in enumerate(nodes):
            if math.hypot(n[0] - p[0], n[1] - p[1]) < 1.0: return k
        nodes.append([round(p[0], 1), round(p[1], 1)]); return len(nodes) - 1
    def at(pts, f):
        i = min(int(math.floor(f)), len(pts) - 2); t = f - i
        return (pts[i][0] + (pts[i + 1][0] - pts[i][0]) * t, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * t)
    edges = []
    road_out = []
    for i, r in enumerate(roads):
        P = r["pts"]; sp = sorted(splits[i])
        if r.get("closed"): sp = sp + [float(len(P) - 1)]
        # merge near-duplicate split params
        sp2 = []
        for f in sp:
            if not sp2 or abs(f - sp2[-1]) > 1e-4: sp2.append(f)
        eids = []
        for k in range(len(sp2) - 1):
            f0, f1 = sp2[k], sp2[k + 1]
            pa, pb = at(P, f0), at(P, f1)
            if math.hypot(pa[0] - pb[0], pa[1] - pb[1]) < 2: continue
            pts = [pa] + [P[q] for q in range(int(math.floor(f0)) + 1, int(math.ceil(f1)) if f1 != int(f1) else int(f1))] + [pb]
            clean = []
            for p in pts:
                if not clean or math.hypot(p[0] - clean[-1][0], p[1] - clean[-1][1]) > 0.5: clean.append(p)
            a, b = node_at(pa), node_at(pb)
            if a == b: continue
            C = CLS[r["cls"]]
            edges.append(dict(a=a, b=b, cls=r["cls"], road=i, pts=[[round(x, 1), round(z, 1)] for x, z in clean]))
            eids.append(len(edges) - 1)
        road_out.append(dict(name=r["name"], cls=r["cls"], e=eids))
    return nodes, edges, road_out


def dist_pt_seg(p, a, b):
    vx, vz = b[0] - a[0], b[1] - a[1]; L2 = vx * vx + vz * vz
    t = 0 if L2 == 0 else max(0, min(1, ((p[0] - a[0]) * vx + (p[1] - a[1]) * vz) / L2))
    return math.hypot(p[0] - a[0] - vx * t, p[1] - a[1] - vz * t)


def rect_clear(cx, cz, w, d, edges, nodes, margin):
    """True if the rectangle keeps `margin` beyond every road's carriageway + sidewalk"""
    # sample rectangle boundary + centre against road polylines (roads are long & straight-ish, rect is small)
    pts = [(cx, cz)]
    for fx in (-0.5, 0, 0.5):
        for fz in (-0.5, 0, 0.5):
            pts.append((cx + fx * w, cz + fz * d))
    rad = 0.5 * math.hypot(w, d)
    for e in edges:
        C = CLS[e["cls"]]; need = C["hw"] + C["sw"] + margin
        P = e["pts"]
        for k in range(len(P) - 1):
            a, b = P[k], P[k + 1]
            if dist_pt_seg((cx, cz), a, b) > rad + need + 1: continue
            # exact: rect vs fat segment, approximate by dense sampling of the segment
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 2))
            for q in range(n + 1):
                x = a[0] + (b[0] - a[0]) * q / n; z = a[1] + (b[1] - a[1]) * q / n
                dx = max(abs(x - cx) - w / 2, 0); dz = max(abs(z - cz) - d / 2, 0)
                if math.hypot(dx, dz) < need: return False
    return True


def in_rect(x, z, r): return r[0] <= x <= r[2] and r[1] <= z <= r[3]


def district_of(x, z):
    for D in DISTRICTS:
        for r in D["rects"]:
            if in_rect(x, z, r): return D["id"]
    return "ringroad"


RESERVED = [  # areas kept free of generic buildings (landmarks/plazas): x0,z0,x1,z1
    [-400, -1040, 400, -520],            # Lion Park
    [1010, -380, 1190, -140],            # Grand Fable Stadium
    [-190, -120, -10, -10],              # City Hall + plaza
    [10, -250, 190, -140],               # Fable Tower plaza (tower placed by hand)
    [-390, 140, -210, 250],              # clock tower square
    [-1300, WF_Z + 10, 1300, 1080],      # waterfront promenade / river / south bank
]


def gen_buildings(edges, nodes):
    rnd = random.Random(20261220)
    B = []
    xs = AV_X; zs = ST_Z + [WF_Z]
    for i in range(len(xs) - 1):
        for j in range(len(zs) - 1):
            x0, x1, z0, z1 = xs[i], xs[i + 1], zs[j], zs[j + 1]
            ix0, ix1, iz0, iz1 = x0 + 12, x1 - 12, z0 + 12, z1 - 12
            if xs[i] in NAMES_AV: ix0 = x0 + 15.5
            if xs[i + 1] in NAMES_AV: ix1 = x1 - 15.5
            W, Dd = ix1 - ix0, iz1 - iz0
            cxm, czm = (x0 + x1) / 2, (z0 + z1) / 2
            dist = district_of(cxm, czm)
            down = dist == "downtown"
            nx = rnd.choice([2, 3, 3, 4]) if not down else rnd.choice([2, 2, 3])
            nz = 1 if Dd < 80 else (2 if not down else rnd.choice([1, 2]))
            gx = 4 if not down else 8
            lw, ld = (W - gx * (nx - 1)) / nx, (Dd - gx * (nz - 1)) / nz
            for a in range(nx):
                for b in range(nz):
                    cx = ix0 + a * (lw + gx) + lw / 2; cz = iz0 + b * (ld + gx) + ld / 2
                    w = lw - rnd.uniform(0, 3); d = ld - rnd.uniform(0, 3)
                    if any(cx + w / 2 > r[0] and cx - w / 2 < r[2] and cz + d / 2 > r[1] and cz - d / 2 < r[3] for r in RESERVED): continue
                    if down:
                        rc = math.hypot(cx - 60, cz + 120)
                        if rnd.random() < 0.08: continue   # small plaza
                        h = max(55, 250 * math.exp(-(rc / 420) ** 2) * rnd.uniform(0.55, 1.0) + rnd.uniform(0, 40))
                        st = rnd.choice([0, 0, 4, 4, 1, 3]); tiers = 2 if h > 150 else (1 if h > 90 else 0)
                        w = min(w, rnd.uniform(34, 62)); d = min(d, rnd.uniform(34, 62))
                    elif dist == "midtown":
                        h = rnd.choice([10, 13, 16, 20, 24, 28, 34]) + rnd.uniform(0, 3)
                        if abs(cx) < 700 and abs(cz + 120) < 650 and rnd.random() < 0.3: h += rnd.uniform(15, 45)
                        st = rnd.choice([1, 2, 2, 3, 2]); tiers = 0
                    else:
                        h = rnd.uniform(8, 18); st = rnd.choice([2, 3]); tiers = 0
                    if not rect_clear(cx, cz, w, d, edges, nodes, 0.6): continue
                    B.append([round(cx, 1), round(cz, 1), round(w, 1), round(d, 1), round(h, 1), st, tiers])
    return B


def pois():
    LO = 1.85  # lane centre offset for a 1-lane street; arterial lanes at 1.85 / 5.55, highway (median 1) at 2.85/6.55/10.25
    T = [
        dict(id="downtown", name="Downtown", line="Fable Tower and City Hall", x=5.55, z=-60, yaw=math.pi, kind="travel"),
        dict(id="park", name="Wise Lion Park", line="Trees, the lake and the Wise Lion", x=5.55, z=-470, yaw=math.pi, kind="travel"),
        dict(id="harbour", name="Harbour Walk", line="Boardwalk, big wheel and lighthouse", x=620, z=WF_Z + 5.55, yaw=math.pi / 2, kind="travel"),
        dict(id="bridge", name="Kora Bridge", line="Drive over the river", x=-5.55, z=740, yaw=0.0, kind="travel"),
        dict(id="ring", name="Ring Road", line="The fast loop round the city", x=-600, z=-1200 + 2.85, yaw=math.pi / 2, kind="travel"),
        dict(id="stadium", name="Grand Fable Stadium", line="The big round stadium", x=1201.85, z=-260, yaw=math.pi, kind="travel"),
        dict(id="race", name="Street race", line="One lap of the Ring Road against 3 cars", x=300, z=-1200 + 6.55, yaw=math.pi / 2, kind="race"),
    ]
    L = [
        dict(id="fabletower", name="Fable Tower", x=100, z=-195, kind="landmark"),
        dict(id="cityhall", name="City Hall", x=-100, z=-80, kind="landmark"),
        dict(id="clock", name="Clock tower", x=-300, z=195, kind="landmark"),
        dict(id="stadiumL", name="Grand Fable Stadium", x=STADIUM["x"], z=STADIUM["z"], kind="landmark"),
        dict(id="lion", name="Wise Lion", x=-60, z=-560, kind="landmark"),
        dict(id="wheel", name="Big wheel", x=420, z=757, kind="landmark"),
        dict(id="lighthouse", name="Lighthouse", x=-520, z=1010, kind="landmark"),
        dict(id="arch", name="Race arch", x=600, z=-1200, kind="landmark"),
    ]
    for p in T + L:
        for k in ("x", "z", "yaw"):
            if k in p: p[k] = round(p[k], 3)
    return T + L


def landmark_statics():
    """colliders for hand-built landmarks: [kind, ...]  box = [cx,cz,hw,hd,yaw], circ = [x,z,r]"""
    S = []
    S.append(("box", [100, -195, 24, 24, 0]))        # Fable Tower base
    S.append(("box", [-100, -88, 42, 26, 0]))        # City Hall
    S.append(("box", [-300, 195, 7, 7, 0]))          # clock tower
    S.append(("circ", [-60, -560, 4.5]))             # Wise Lion plinth
    S.append(("box", [420, 757, 18, 4, 0]))          # big wheel base
    S.append(("circ", [-520, 1010, 7]))              # lighthouse
    S.append(("circ", [200, -800, 7]))               # bandstand
    # stadium bowl: ring of circles
    st = STADIUM
    for k in range(36):
        a = 2 * math.pi * k / 36
        S.append(("circ", [round(st["x"] + st["rx"] * math.cos(a), 1), round(st["z"] + st["rz"] * math.sin(a), 1), 10]))
    # park lake rim (low stone edge)
    for k in range(48):
        a = 2 * math.pi * k / 48
        S.append(("circ", [round(LAKE["x"] + (LAKE["rx"] + 1) * math.cos(a), 1), round(LAKE["z"] + (LAKE["rz"] + 1) * math.sin(a), 1), 8.5]))
    # race arch legs (outside the carriageway)
    S.append(("box", [600, -1200 - 14.5, 1.2, 1.2, 0])); S.append(("box", [600, -1200 + 14.5, 1.2, 1.2, 0]))
    return S


def water_statics(edges):
    """quay walls along both river banks (gaps where a bridge crosses) + bridge railings"""
    S = []
    ring = [e for e in edges if e["cls"] == "hwy"]
    def near_ring(x, z, r):
        for e in ring:
            P = e["pts"]
            for k in range(len(P) - 1):
                if dist_pt_seg((x, z), P[k], P[k + 1]) < r: return True
        return False
    for zq, side in ((RIVER[1], -1), (RIVER[3], 1)):
        x = -1700
        while x < 1700:
            cx = x + 5
            if abs(cx) > KORA_BRIDGE["hw"] + 5 and not near_ring(cx, zq, 18):
                S.append(("box", [round(cx, 1), zq + side * 0.0, 5.0, 0.6, 0]))
            x += 10
    # Kora Bridge railings
    for side in (-1, 1):
        z = KORA_BRIDGE["z0"]
        while z < KORA_BRIDGE["z1"]:
            S.append(("box", [side * (KORA_BRIDGE["hw"] + 0.3), round(z + 5, 1), 0.3, 5.0, 0])); z += 10
    # ring bridges over the river: railings along both edges of the ring where it crosses the water band
    for e in ring:
        P = e["pts"]
        for k in range(len(P) - 1):
            a, b = P[k], P[k + 1]
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 10))
            for q in range(n):
                t0, t1 = q / n, (q + 1) / n
                x0, z0 = a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0
                x1, z1 = a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1
                mx, mz = (x0 + x1) / 2, (z0 + z1) / 2
                if not (RIVER[1] - 25 < mz < RIVER[3] + 25): continue
                dx, dz = (x1 - x0) / max(1e-6, L / n), (z1 - z0) / max(1e-6, L / n)
                yaw = math.atan2(dx, dz)
                for side in (-1, 1):
                    rx, rz = -dz * side, dx * side
                    S.append(("box", [round(mx + rx * 13.6, 2), round(mz + rz * 13.6, 2), 0.3, round(L / n / 2 + 0.3, 2), round(yaw, 4)]))
    return S


def median_statics(edges, nodes):
    """Ring Road centre barrier: thin boxes along the median, with a 34 m gap at every junction"""
    S = []
    jn = set()
    for e in edges:
        if e["cls"] != "hwy":
            jn.add(e["a"]); jn.add(e["b"])
    for e in edges:
        if e["cls"] != "hwy": continue
        P = e["pts"]; acc = 0
        tot = sum(math.hypot(P[k + 1][0] - P[k][0], P[k + 1][1] - P[k][1]) for k in range(len(P) - 1))
        for k in range(len(P) - 1):
            a, b = P[k], P[k + 1]
            L = math.hypot(b[0] - a[0], b[1] - a[1]); n = max(1, int(L / 10))
            for q in range(n):
                s0 = acc + L * q / n; s1 = acc + L * (q + 1) / n
                if (e["a"] in jn and s0 < 34) or (e["b"] in jn and s1 > tot - 34): continue
                t0, t1 = q / n, (q + 1) / n
                x0, z0 = a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0
                x1, z1 = a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1
                yaw = math.atan2(x1 - x0, z1 - z0)
                S.append(("box", [round((x0 + x1) / 2, 2), round((z0 + z1) / 2, 2), 0.35, round(L / n / 2 + 0.2, 2), round(yaw, 4)]))
            acc += L
    return S


def main():
    nodes, edges, roads = build()
    B = gen_buildings(edges, nodes)
    st = landmark_statics() + water_statics(edges) + median_statics(edges, nodes)
    blds = {D["id"]: [] for D in DISTRICTS}
    for b in B: blds[district_of(b[0], b[1])].append(b)
    for e in edges:
        P = e["pts"]; m = P[len(P) // 2] if len(P) > 2 else [(P[0][0] + P[-1][0]) / 2, (P[0][1] + P[-1][1]) / 2]
        e["d"] = district_of(m[0], m[1])
        if e["cls"] == "hwy": e["d"] = "ringroad"
        C = CLS[e["cls"]]; e["lanes"] = [C["lanes"], C["lanes"]]
        e["name"] = roads[e["road"]]["name"]
    M = dict(v=1, name="Fable City", bounds=BOUNDS, wall=WALL, lane=LANE, cls=CLS, river=RIVER, park=PARK, lake=LAKE, stadium=STADIUM,
             koraBridge=KORA_BRIDGE, nodes=nodes, edges=edges, roads=[dict(name=r["name"], cls=r["cls"], e=r["e"]) for r in roads],
             water=[[[RIVER[0], RIVER[1]], [RIVER[2], RIVER[1]], [RIVER[2], RIVER[3]], [RIVER[0], RIVER[3]]],
                    [[round(LAKE["x"] + LAKE["rx"] * math.cos(2 * math.pi * k / 32), 1), round(LAKE["z"] + LAKE["rz"] * math.sin(2 * math.pi * k / 32), 1)] for k in range(32)]],
             parks=[[[PARK[0], PARK[1]], [PARK[2], PARK[1]], [PARK[2], PARK[3]], [PARK[0], PARK[3]]]],
             pois=pois(), statics=[[k] + v for k, v in st],
             districts=[dict(id=D["id"], name=D["name"], rects=D["rects"], file=f"districts/{D['id']}.js",
                             bounds=[min(r[0] for r in D["rects"]), min(r[1] for r in D["rects"]), max(r[2] for r in D["rects"]), max(r[3] for r in D["rects"])],
                             blds=blds[D["id"]]) for D in DISTRICTS],
             spawn=dict(x=5.55, z=-60, yaw=math.pi))
    js = ("/* rw_map.js - Fable City map data (job 1220-1212 Real World). GENERATED by tools/realworld/gen_map.py - edit the generator, not this file.\n"
          "   blds rows: [cx, cz, width x, depth z, height, facade style 0 glass 1 stone 2 brick 3 concrete 4 dark glass, setback tiers]\n"
          "   statics rows: ['box', cx, cz, half x, half z, yaw] | ['circ', x, z, r] */\n"
          "var RW_MAP=" + json.dumps(M, separators=(",", ":")) + ";\nif(typeof module!==\"undefined\")module.exports=RW_MAP;\n")
    open(OUT, "w").write(js)
    print(f"nodes {len(nodes)} edges {len(edges)} buildings {len(B)} statics {len(st)} bytes {len(js)}")
    if "--png" in sys.argv:
        png(M, sys.argv[sys.argv.index("--png") + 1])


def png(M, path):
    from PIL import Image, ImageDraw
    S = 0.25; W, H = int(3400 * S), int(2800 * S)
    im = Image.new("RGB", (W, H), (214, 222, 205)); d = ImageDraw.Draw(im)
    tx = lambda x, z: ((x + 1700) * S, (z + 1400) * S)
    for poly in M["parks"]: d.polygon([tx(*p) for p in poly], fill=(150, 196, 128))
    for poly in M["water"]: d.polygon([tx(*p) for p in poly], fill=(110, 160, 210))
    for D in M["districts"]:
        for b in D["blds"]:
            x, z, w, dd = b[0], b[1], b[2], b[3]
            c = 90 if b[4] > 60 else 140
            d.rectangle([tx(x - w / 2, z - dd / 2), tx(x + w / 2, z + dd / 2)], fill=(c, c, c + 10))
    for e in M["edges"]:
        C = M["cls"][e["cls"]]; wpx = max(1, int(2 * C["hw"] * S))
        col = {"hwy": (240, 170, 60), "art": (250, 250, 250), "street": (235, 235, 235)}[e["cls"]]
        d.line([tx(*p) for p in e["pts"]], fill=col, width=wpx)
    for s in M["statics"]:
        if s[0] == "box": d.point(tx(s[1], s[2]), fill=(60, 60, 60))
    for p in M["pois"]:
        x, y = tx(p["x"], p["z"]); col = (255, 140, 0) if p["kind"] != "landmark" else (200, 40, 40)
        d.ellipse([x - 5, y - 5, x + 5, y + 5], fill=col); d.text((x + 6, y - 6), p["name"], fill=(20, 20, 20))
    im.save(path)


if __name__ == "__main__":
    main()

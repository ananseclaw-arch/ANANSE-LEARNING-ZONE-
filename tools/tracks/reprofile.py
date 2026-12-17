#!/usr/bin/env python3
"""Grand Fable GP corner re-profiler (job 1216-1532): opens up tight corners on a circuit WITHOUT changing its segment list
(count, order, kinds, arc angles and tags stay identical, so GP_MEGA indexes, zones, jumps and heights still line up).

usage: reprofile.py <race3d.js> <spec.json> <out_dir> [--patch patch.py] [--only id,id]
spec: {"tracks":[{"id":"hakone","set":{"7":34,"8":34},"sc":1.0,"free":"auto"|[i,j],"protect":[i,...],"grow":{"i":metres}}]}
  set   = arc index -> new radius
  sc    = uniform scale of every length and radius first (keeps the loop closed exactly)
  grow  = straight index -> extra metres (e.g. room to land a jump before a bend)
  free  = the two straights that re-close the loop if a local fix can't ("auto" tries every pair, keeps the smallest change)
How a radius change is absorbed, best first:
  1. local: the arcs between two straights (one corner or an ess) change shape; the two straights either side are lengthened or
     shortened so the road after them is exactly where it was (2x2 solve; a single arc of angle t gives the textbook (R'-R)tan(t/2)).
     Not possible when the two straights are parallel and the change is sideways (180-degree hairpins), or a protected straight
     would get shorter.
  2. global: the two `free` straights are solved so the loop closes (design_tracks.close).
Protected straights (jumps, dunes, mega ramps, tunnels, bridges, fords, deep-sea dives...) may only get LONGER.
Checks: closure < 0.05 m; straights >= 38 m; self gap >= min(base, 40) m; lap length -5..+25 %; lake / mountain clearance."""
import json, math, os, sys, re, itertools
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import segs_io, design_tracks as D

PROT_Z = {"tunnel", "bridge", "ford", "arch", "dive", "leapup", "leapdown", "surface", "turtle", "octo", "whale", "manta", "shark"}

def opt(s):
    for x in s[1:]:
        if isinstance(x, dict): return x
    return {}

def seglen(s): return s[1] if s[0] == "S" else s[1] * math.radians(s[2])

def mega(src):
    m = re.search(r"const GP_MEGA=(\{.*?\});", src)
    return json.loads(re.sub(r'(\w+):', r'"\1":', m.group(1)))

def protected(segs, tid, megas, extra):
    P = set(extra)
    for i, s in enumerate(segs):
        if s[0] != "S": continue
        o = opt(s); zs = set([o["z"]] if isinstance(o.get("z"), str) else o.get("z", []))
        if any(k in o for k in ("j", "dn", "leap")) or zs & PROT_Z: P.add(i)
    for q in megas.get(tid, []): P.add(q[0])
    P.add(0); P.add(len(segs) - 1)   # start straight + grid straight
    return P

def end_of(segs):
    pts, dist, H = D.walk(segs)
    return pts[-1], pts, dist

def heading_before(segs, i):
    h = 0.0
    for s in segs[:i]:
        if s[0] != "S": h += (1 if s[0] == "R" else -1) * math.radians(s[2])
    return h

def disp(chain, h0):
    """displacement of a chain of segments starting at heading h0 (same convention as design_tracks.walk: x += sin h, z -= cos h)"""
    x = z = 0.0; h = h0
    for s in chain:
        if s[0] == "S":
            x += math.sin(h) * s[1]; z -= math.cos(h) * s[1]
        else:
            R, a = s[1], math.radians(s[2]); sg = 1 if s[0] == "R" else -1
            x += R * sg * (math.cos(h) - math.cos(h + sg * a)); z -= R * sg * (math.sin(h + sg * a) - math.sin(h))
            h += sg * a
    return x, z

def local_fix(segs, new, i, prot):
    """arc i (in a run of arcs) gets new radius; absorb with the straights either side of the run. returns True if done"""
    n = len(segs); a = i
    while a - 1 >= 0 and segs[a - 1][0] != "S": a -= 1
    b = i
    while b + 1 < n and segs[b + 1][0] != "S": b += 1
    p, q = a - 1, b + 1
    if p < 0 or q >= n: return False
    h0 = heading_before(new, a)
    old_chain = new[a:b + 1]; new_chain = [list(s) for s in old_chain]
    new_chain[i - a][1] = NEWR[i]
    ox, oz = disp(old_chain, h0); nx, nz = disp(new_chain, h0)
    dx, dz = nx - ox, nz - oz
    hp = h0; hq = heading_before(new, q)
    up = (math.sin(hp), -math.cos(hp)); uq = (math.sin(hq), -math.cos(hq))
    # dLp*up + dLq*uq = -(dx,dz)
    det = up[0] * uq[1] - up[1] * uq[0]
    if abs(det) < 0.05:
        # parallel straights: only an along-the-road change can be absorbed (an ess); split it evenly
        lat = -dx * up[1] + dz * up[0]
        if abs(lat) > 0.02: return False
        along = dx * up[0] + dz * up[1]
        sgn = up[0] * uq[0] + up[1] * uq[1]
        if sgn < 0: return False
        dLp = dLq = -along / 2
    else:
        rx, rz = -dx, -dz
        dLp = (rx * uq[1] - rz * uq[0]) / det; dLq = (up[0] * rz - up[1] * rx) / det
    Lp, Lq = new[p][1] + dLp, new[q][1] + dLq
    if (p in prot and dLp < -0.02) or (q in prot and dLq < -0.02): return False
    if Lp < 38 or Lq < 38: return False
    new[p][1] = round(Lp, 2); new[q][1] = round(Lq, 2); new[i][1] = NEWR[i]
    return True

def global_close(new, free, prot, base):
    n = len(new); S = [k for k, s in enumerate(new) if s[0] == "S"]
    pairs = [tuple(free)] if isinstance(free, list) else list(itertools.combinations(S, 2))
    best = None
    for (i, j) in pairs:
        t = [list(s) for s in new]; L0 = (t[i][1], t[j][1]); t[i][1] = "?"; t[j][1] = "?"
        try: L = D.close(t)
        except AssertionError: continue
        if not L or min(L) < 38: continue
        if (i in prot and L[0] < L0[0] - 0.02) or (j in prot and L[1] < L0[1] - 0.02): continue
        t[i][1], t[j][1] = L
        cost = abs(L[0] - L0[0]) + abs(L[1] - L0[1])
        pts, dist, _ = D.walk(t)
        g = D.self_gap(pts, dist, dist[-1])[0]
        if g < min(base["gap"], 40) - 2: continue
        if best is None or cost < best[0]: best = (cost, t, (i, j), L)
    return best

def clearance(src_c, segs, pts):
    """lake: smallest normalised ellipse distance of the road (>1.12 = dry land, <0.72 = deep water); mountains: tallest bump under the road"""
    n = len(pts); cx = sum(p[0] for p in pts) / n; cz = sum(p[1] for p in pts) / n
    out = {}
    lk = src_c.get("lake")
    if lk and not lk.get("sea"):
        out["lake"] = round(min(math.hypot((p[0] - cx - lk["x"]) / lk["rx"], (p[1] - cz - lk["z"]) / lk["rz"]) for p in pts), 3)
    if src_c.get("mtn"):
        out["mtn"] = round(max(sum(m["h"] * math.exp(-((p[0] - cx - m["x"]) ** 2 + (p[1] - cz - m["z"]) ** 2) / (m["r"] ** 2)) for m in src_c["mtn"]) for p in pts), 2)
    return out

def circuit_meta(src, tid):
    m = re.search(r'\{id:"%s",' % tid, src); a = m.start(); b = src.index("segs:[", a)
    head = src[a:b]; meta = {}
    lm = re.search(r'lake:(\{[^}]*\}|null)', head)
    if lm and lm.group(1) != "null": meta["lake"] = json.loads(re.sub(r'(\w+):', r'"\1":', lm.group(1)))
    mm = re.search(r'mtn:(\[[^\]]*\])', head)
    if mm: meta["mtn"] = json.loads(re.sub(r'(\w+):', r'"\1":', mm.group(1)))
    wm = re.search(r'\bW:([\d.]+)', head); meta["W"] = float(wm.group(1)) if wm else 7.6
    return meta

def overlay(tid, a, b, path, info):
    try: from PIL import Image, ImageDraw, ImageFont
    except ImportError: return
    pa, _, _ = D.walk(a); pb, _, _ = D.walk(b)
    na = len(pa); ca = (sum(p[0] for p in pa) / na, sum(p[1] for p in pa) / na)
    nb = len(pb); cb = (sum(p[0] for p in pb) / nb, sum(p[1] for p in pb) / nb)
    pa = [(p[0] - ca[0], p[1] - ca[1]) for p in pa]; pb = [(p[0] - cb[0], p[1] - cb[1]) for p in pb]
    allp = pa + pb; xs = [p[0] for p in allp]; zs = [p[1] for p in allp]; pad = 50
    S = 860 / max(max(xs) - min(xs), max(zs) - min(zs)); W = int((max(xs) - min(xs)) * S) + 2 * pad; H = int((max(zs) - min(zs)) * S) + 2 * pad + 60
    im = Image.new("RGB", (W, H), (24, 28, 36)); dr = ImageDraw.Draw(im)
    P = lambda p: (pad + (p[0] - min(xs)) * S, 60 + pad + (p[1] - min(zs)) * S)
    dr.line([P(p) for p in pa], fill=(230, 80, 70), width=9)
    dr.line([P(p) for p in pb], fill=(47, 211, 195), width=4)
    try: f = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial Bold.ttf", 20); fs = ImageFont.truetype("/System/Library/Fonts/Supplemental/Arial.ttf", 14)
    except Exception: f = fs = None
    dr.text((16, 10), f"{tid}: red = before, teal = after (centred)", fill=(255, 255, 255), font=f)
    dr.text((16, 36), info, fill=(190, 196, 210), font=fs)
    im.save(path)

NEWR = {}
def run(src, spec, out, only=None):
    os.makedirs(out, exist_ok=True); megas = mega(src); res = {}; ok_all = True
    for T in spec["tracks"]:
        tid = T["id"]
        if only and tid not in only: continue
        base, a, b = segs_io.get(src, tid); meta = circuit_meta(src, tid)
        prot = protected(base, tid, megas, T.get("protect", []))
        bp, bpts, bdist = end_of(base); btot = bdist[-1]
        binfo = {"gap": D.self_gap(bpts, bdist, btot)[0], "len": btot}
        sc = T.get("sc", 1.0)
        new = [list(s) for s in base]
        if sc != 1:
            for s in new: s[1] = round(s[1] * sc, 2)
        for k, v in T.get("grow", {}).items():
            new[int(k)][1] = round(new[int(k)][1] + v, 2)
        NEWR.clear(); NEWR.update({int(k): v for k, v in T.get("set", {}).items()})
        log = []; pending = []
        for i in sorted(NEWR):
            assert new[i][0] != "S", f"{tid}: seg {i} is a straight"
            if local_fix(new, new, i, prot): log.append(f"seg{i} R{base[i][1]}->{NEWR[i]} local")
            else: new[i][1] = NEWR[i]; pending.append(i); log.append(f"seg{i} R{base[i][1]}->{NEWR[i]} global")
        e, _, _ = end_of(new)
        how = "local"
        if math.hypot(*e) > 0.05:
            g = global_close(new, T.get("free", "auto"), prot, binfo)
            if not g: print(f"!! {tid}: no free pair closes the loop", log); ok_all = False; continue
            new = g[1]; how = f"global via straights {g[2]} -> {g[3]}"
        pts, dist, H = D.walk(new); tot = dist[-1]; gap = D.self_gap(pts, dist, tot)
        endE = math.hypot(*pts[-1])
        checks = []
        checks.append(("closure < 0.05 m", endE < 0.05, f"{endE:.3f}"))
        mn = min(s[1] for s in new if s[0] == "S"); checks.append(("straights >= 38 m", mn >= 38, f"{mn:.1f}"))
        checks.append(("self gap >= min(base,40)-2", gap[0] >= min(binfo["gap"], 40) - 2, f"{binfo['gap']:.0f} -> {gap[0]:.0f}"))
        dl = (tot / btot - 1) * 100; checks.append(("lap -5..+25 %", -5 <= dl <= 25, f"{btot:.0f} -> {tot:.0f} m ({dl:+.1f} %)"))
        shrunk = [i for i in prot if new[i][1] < base[i][1] * sc - 0.02]; checks.append(("protected straights not shorter", not shrunk, f"protected {sorted(prot)} shrunk {shrunk}"))
        same = len(new) == len(base) and all(n[0] == o[0] and (n[0] == "S" or n[2] == o[2]) and opt(n) == opt(o) for n, o in zip(new, base))
        checks.append(("segment kinds/angles/tags identical", same, f"{len(new)} segs"))
        cb = clearance(meta, base, bpts); ca = clearance(meta, new, pts)
        lakeTxt = None
        if "lake" in cb and ca["lake"] < min(cb["lake"], 1.12) - 0.02:
            # move the lake (centroid-relative, like the game) the least distance that keeps the road on dry land again
            best = None
            for r in range(5, 205, 5):
                for k in range(16):
                    ang = k / 16 * 2 * math.pi; m2 = dict(meta); lk = dict(meta["lake"]); lk["x"] = round(lk["x"] + r * math.cos(ang)); lk["z"] = round(lk["z"] + r * math.sin(ang)); m2["lake"] = lk
                    c2 = clearance(m2, new, pts)
                    if c2["lake"] >= min(cb["lake"], 1.2):
                        best = (r, lk, c2["lake"]); break
                if best: break
            if best:
                lakeTxt = best[1]; ca["lake"] = best[2]; log.append(f"lake moved {best[0]} m -> x {lakeTxt['x']}, z {lakeTxt['z']}")
        if "lake" in cb: checks.append(("lake clearance not worse", ca["lake"] >= min(cb["lake"], 1.12) - 0.02, f"{cb['lake']} -> {ca['lake']}"))
        if "mtn" in cb: checks.append(("mountain under road not taller", ca["mtn"] <= max(cb["mtn"], 2) + 1.0, f"{cb['mtn']} -> {ca['mtn']}"))
        good = all(c[1] for c in checks); ok_all &= good
        arcs_b = sorted(s[1] for s in base if s[0] != "S"); arcs_a = sorted(s[1] for s in new if s[0] != "S")
        info = f"{btot:.0f} -> {tot:.0f} m · min R {arcs_b[0]} -> {arcs_a[0]} · arcs R<36: {sum(r < 36 for r in arcs_b)} -> {sum(r < 36 for r in arcs_a)} · gap {gap[0]:.0f} m · {how}"
        rep = [f"# {tid}", info, "", "## changes"] + log + ["", "## straights changed"]
        for i, (o, n) in enumerate(zip(base, new)):
            if o[0] == "S" and abs(o[1] - n[1]) > 0.01: rep.append(f"seg{i}: {o[1]} -> {n[1]}" + (" (protected)" if i in prot else ""))
        rep += ["", "## checks"] + [f"- {'OK ' if c[1] else 'FAIL'} {c[0]}: {c[2]}" for c in checks]
        js = segs_io.to_js(new, quote=bool(re.search(r'\{"\w+":', src[a:b])) or not re.search(r'\{\w+:', src[a:b]))
        open(os.path.join(out, tid + ".txt"), "w").write("\n".join(rep) + "\n\nsegs:" + js + "\n")
        overlay(tid, base, new, os.path.join(out, tid + ".png"), info)
        print(("OK  " if good else "FAIL"), tid, info, *[f"[{c[0]}: {c[2]}]" for c in checks if not c[1]])
        res[tid] = {"old": src[a:b], "new": js, "ok": good, "segs": new, "lake": lakeTxt, "lakeOld": meta.get("lake")}
    return res, ok_all

if __name__ == "__main__":
    src = open(sys.argv[1]).read(); spec = json.load(open(sys.argv[2])); out = sys.argv[3]
    only = None
    if "--only" in sys.argv: only = sys.argv[sys.argv.index("--only") + 1].split(",")
    res, ok = run(src, spec, out, only)
    if "--patch" in sys.argv:
        pf = sys.argv[sys.argv.index("--patch") + 1]
        body = ["#!/usr/bin/env python3", "# c4_tracks.py (job 1216-1532, generated by tools/tracks/reprofile.py from reprofile_1216.json): re-profiled segs for the old tracks",
                "from lib import P", "p=P()"]
        for tid, r in res.items():
            if r["old"] != r["new"]: body.append(f"p.R({r['old']!r},{r['new']!r})  # {tid}")
            if r.get("lake"):
                lo, ln = r["lakeOld"], r["lake"]
                body.append(f"p.R('{{id:\"{tid}\",', '{{id:\"{tid}\",')  # anchor check")
                body.append(f"p.R('lake:{{x:{lo['x']},z:{lo['z']},rx:{lo['rx']},rz:{lo['rz']}}}','lake:{{x:{ln['x']},z:{ln['z']},rx:{ln['rx']},rz:{ln['rz']}}}')  # {tid}: lake moved off the wider hairpins")
        body.append("p.save()")
        open(pf, "w").write("\n".join(body) + "\n"); print("patch ->", pf)
    sys.exit(0 if ok else 1)

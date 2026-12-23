#!/usr/bin/env python3
"""Read/write a circuit's `segs:[...]` array straight from race3d.js (long-line safe).
get(src, id) -> (segs list, start, end) where src[start:end] is the exact JS text of the array.
to_js(segs) -> JS text in the file's own style (old tracks quote option keys)."""
import json, re

def _span(src, tid):
    m = re.search(r'\{id:"%s",' % re.escape(tid), src)
    if not m: raise KeyError(tid)
    a = src.index("segs:[", m.end()) + 5
    d = 0
    for k in range(a, len(src)):
        c = src[k]
        if c == "[": d += 1
        elif c == "]":
            d -= 1
            if d == 0: return a, k + 1
    raise ValueError("unbalanced")

def get(src, tid):
    a, b = _span(src, tid)
    txt = src[a:b]
    js = re.sub(r'([{,])\s*([A-Za-z_]\w*)\s*:', r'\1"\2":', txt)
    return json.loads(js), a, b

def num(v):
    if isinstance(v, float): return repr(round(v, 2))
    return json.dumps(v)

def to_js(segs, quote=True):
    out = []
    for s in segs:
        parts = [json.dumps(s[0])] + [num(x) for x in s[1:] if not isinstance(x, dict)]
        for x in s[1:]:
            if isinstance(x, dict):
                o = json.dumps(x, separators=(",", ":"))
                if not quote: o = re.sub(r'"(\w+)":', r'\1:', o)
                parts.append(o)
        out.append("[" + ",".join(parts) + "]")
    return "[" + ",".join(out) + "]"

def ids(src):
    a = src.index("const GP_CIRCUITS=[")
    b = src.index("\n];", a)
    return re.findall(r'\{id:"(\w+)",', src[a:b])

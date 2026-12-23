"""manifest.py: prints the GP_SONGS const for race3d.js from tools/music/meta_*.json (titles only in the game - no model names)"""
import json, os
D = os.path.dirname(os.path.abspath(__file__))
rows = []
for f in ["kente_sunrise", "log_drum_lane", "starhaven_run", "midnight_mall_dash"]:
    m = json.load(open(os.path.join(D, f"meta_{f}.json")))
    rows.append('{id:"%s",title:"%s",src:"assets/music/%s.m4a",dur:%.3f,ls:%.6f,le:%.6f,loop:%d}' % (m["id"], m["title"], f, m["dur"], m["ls"], min(m["le"], m["dur"]), m.get("loop", 0)))
print("const GP_SONGS=[" + ",\n ".join(rows) + "];")

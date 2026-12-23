# Real World - roadmap after Phase 1 (job 1220-1212)

Phase 1 (this branch): Fable City with 5 districts (Skyline District, Lantern Quarter, Wise Lion Park, Harbour Walk, Ring Road), the Baobab Trail SUV to 250 mph, 3 more cars, traffic at normal speeds (only the player reaches 250 mph), walking, map + fast travel. How to add a district: see HANDOFF.md "Real World".

## Next districts (each = one file in assets/realworld/districts/ + its roads/lots in tools/realworld/gen_map.py)
1. **Airport + runway** - a 3 km runway for top-speed runs, terminal, hangars, taxiing planes (no flights over people).
2. **Beach + pier** - sand you can drive on (slower grip), a pier with rides, lifeguard towers.
3. **Hills** - real elevation (needs `heightAt` from a height grid + car pitch/roll on slopes), a winding hill road, a lookout over the skyline.
4. **Suburbs** - houses, a school, a sports field, cul-de-sacs; quieter traffic.
5. **Docks / industrial** - cranes, containers, a freight yard (made-up company names only).
6. **Night market quarter** - lanterns, food stalls (made-up names), best at the night lighting from the racer.

## Features
- Night time and rain (reuse the racer's night and wet looks), street lights on at dusk.
- A real iPad tune: test on a physical iPad, then use the cut list in media/fps/FPS.md.
- DONE (job 1220-1355): traffic lights on screen (56 signal heads at the 14 signals, stop lines, amber). Still open: turn indicators blinking.
- "Show the way": A* route line on the minimap (RWS.route exists) + a light beam at the pin.
- Parked cars along the kerbs, knock-over cones/bins that respawn, moored boats that bob.
- A Blender-rigged walking character with outfits; walking into a few building lobbies (interiors).
- Missions for kids: deliver a pizza, find the 10 hidden lions, photo spots, a time-trial board (local only).
- More cars in the city garage (the Volta Formula was left out of Phase 1 on purpose), bikes and boats in the city.
- An elevated highway section, tunnels and a flyover junction on the Ring Road (no at-grade crossings at 250 mph).
- Photo mode.
- Friends in the same city (online) - only after a separate safety review (no chat, fixed emotes only).

## Tech debt
- District format v2: binary chunks, built in a Web Worker (no main-thread build slices).
- One merged building mesh per district today; split into 200 m cells if districts get much bigger.
- A minify step for assets/realworld (about 330 KB unminified incl. the 138 KB map data).
- The racer's `gpMerge` double-scales quantised normals (its traffic renders near-black); Real World renormalises after the merge. Fixing it in race3d.js changes the old tracks' look, so it needs its own job.

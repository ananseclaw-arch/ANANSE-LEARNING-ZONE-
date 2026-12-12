# HANDOFF — Grand Fable GP "Astra coastal-sunset" look job (1212)

Anyone (Astra/Codex or Claude) can continue cold from this file. Update it at the END of every pass and commit.

## Goal
Make Grand Fable GP (race3d.js) look & feel like the reference trailer: coastal sunset roads, glossy realistic cars,
drift smoke + skid marks, low lagging chase cam, speed feel, warm golden light on road+cars, sea/cliffs/stone pines.
Reference frames: `~/staging/racer-astra-1212/ref/f_2,7,12,17,22,26.jpg` (+ trailer.mp4).
Priority (Eb): 1 CAR look -> 2 HANDLING feel -> 3 LIGHT -> 4 TRACKSIDE.

## Hard rules
- Three.js r128 only. No real brand names/logos/sponsor decals. No voice/announcer. Game sounds OK but no new audio work.
- Don't touch P.gpCar / P.gpPaint / P.race save fields, storage keys, menus, lessons.
- iPad landscape touch, 64px+ buttons, pixel ratio <= 2, MEASURE fps. Races stay kid-finishable (Gentle default).
- Edit race3d.js, then run `python3 inline_lessons.py` (index.html carries an inlined copy). Commit both.
- Mac must stay silent: every Chrome gets `--mute-audio` + speechSynthesis stub. Max 3 test browsers; one heavy job at a time.
- Staging only: never push, never deploy.

## How to test
- Screens + numbers: `~/.hermes/hermes-agent/venv/bin/python3 ~/staging/gfgp-astra-1212-tools/race_measure.py ~/staging/gfgp-astra-1212 <outdir> falcon`
  (free ports + muted; `TRACK=coast` env picks a track). Writes w_start/w_fast/w_left/w_right/w_slow.jpg + crops.png.
- Drift/brake frame series (Wisdom): `python3 ~/staging/gfgp-astra-1212-tools/drift.py <repo> <outdir> falcon` -> d0_fast, d1-4_turn, d5_brake + roll/pitch/skid/smoke numbers.
- Driving + fps + touch sizes: `TRACK=coast TOUCH=1 python3 ~/staging/gfgp-astra-1212-tools/drive.py <repo> <outdir> falcon`
  (prints fps, draw calls, a 12000-step sim lap: done/laps/minSpeed/maxRoll/wall/drift; shots race.jpg + phone844/390/1180.jpg).
- Headless swiftshader runs ~3-6 fps; compare fps to the baseline measured the same way (fbase), not to 60.

## Passes
| pass | who | commit | what | rating vs ref |
|---|---|---|---|---|
| 1 | astra (high) | 7a8457d | falcon tail-light panel + quad exhausts, tyre grooves, sun cast shadow, warm paint rim, lower chase cam | CAR 7, LIGHT 5.5, HANDLING n/a, TRACKSIDE 3 |
| 2 | astra | astra pass 2: handling feel | body lean, dive and squat, drift plumes and darker skids, shake-free chase lag, FOV and edge streaks | f6a37c7 — Wisdom rating: CAR 7, HANDLING 7 (lean/skids/smoke visible, d2/grid.jpg), LIGHT 6, TRACKSIDE 3 |
| 3 | astra | astra pass 3: fleet finish and brake lights | warm paint edges, polished wheels, brighter brakes, 25% lower smoke alpha within 3.5 m (full by 6 m) | Arrow 3.15 fps / 213–323 calls, Comet 2.90 fps / 218–295 calls, zero JS errors — Wisdom rating: CAR 7.5, HANDLING 7 (d3/grid3.jpg: bright brake cores, car readable in smoke) |
| 4 | astra | astra pass 4: golden low sun and soft road shadows | golden-olive verges, baked shade across asphalt and dirt, glare and warm horizon haze, retained paint rim | Falcon Kawaguchi 3.01 fps / 260–288 calls, Coast 2.36 fps / 249–293 calls, zero JS errors |
| 5 | astra | astra pass 5: Coast Road trackside | Stone pines, cypress, flowering shrubs, pale gravel, steel rail, dry-stone wall, cliffs, villas, blue sea with glitter and lighthouse | Falcon Coast 2.49 fps / 238–276 calls, Gentle finished both laps, zero JS errors |
| 6 | astra (limit hit before commit; committed by claude) | astra pass 6: Coast Road polish | Rounded stone pines, ochre bluffs, sand-beige gravel, denser pink and white flowers, open sea and sun glitter | Falcon Coast 2.49 fps / 237–275 calls, Gentle finished both laps, zero JS errors |

Media: baseline `~/staging/gfgp-astra-1212-media/fbase` + `baseline/`, pass 1 `f1/` + `m1/`, pass 2 `f2/` + `m2/`.

Pass 2 checks (SwiftShader, falcon, zero JS errors in both runs)
- Coast drive.py with TOUCH=1 measured 2.81 fps and 274 calls. Gentle finished both laps (done:true, 3842 steps, minimum speed 20.76 m/s, max roll 9.04°). Drift sample had 8.31° lean, 32 skid segments and 34 live puffs.
- Default race_measure.py measured 228–288 calls and 53–64° FOV. Estimated gas-window fps was 2.97 vs 2.93 in pass 1. Both runs had 41 frames inferred from wheel phase (round each phase delta × radius / speed / 0.05 s) over 13.79 vs 13.97 s.
- iPad controls measured at least 112 px. Check existing 58 px steering buttons at 844×390 during item 5.

Pass 3 checks (SwiftShader, zero JS errors across three sequential runs)
- Default race_measure.py gas-window estimates using the pass 2 method: Arrow 43 frames / 13.67 s, Comet 40 / 13.79 s vs pass 2 Falcon 41 / 13.79 s (2.97 fps, 228–288 calls). Scene counts include different rival grids. No added meshes or passes. Glow visibility matched pass 2 across 1,216 simulated brake/release steps for all 19 models as player and rival.
- Falcon drift.py fast sample 3 fps / 241 calls. d3_turn shows 8.54° lean, 36 skid segments and 52 puffs with the rear wheel partly obscured. d5_brake shows six bright cores at 4.29° pitch.
- Media under ~/staging/gfgp-astra-1212-media/ in p3-arrow/, p3-comet/ and d3/.

Wisdom rating pass 4: LIGHT 7 (golden grass, glare, road shade; media p4-falcon-coast/grid4.jpg), CAR 7.5, HANDLING 7, TRACKSIDE 3 (coast still conifers+hay+dirt = farm).

Pass 4 checks (SwiftShader, Falcon, sequential race_measure.py runs, zero JS errors)
- Pass 3 → 4 using pass 2 gas-window estimates. Kawaguchi 42 / 13.99 s → 42 / 13.97 s (3.00 → 3.01 fps, 237–288 → 260–288 calls). Coast 33 / 13.90 s → 33 / 13.98 s (2.37 → 2.36 fps, 241–293 → 249–293 calls). Rival grids vary. No new shadow maps or full-screen passes.
- Compare ~/staging/gfgp-astra-1212-media/p{3,4}-falcon-{default,coast}/, especially default w_slow and coast w_start. Shade includes approximate hill and canopy strips baked once per track. Coral Deep keeps its underwater transition.

Wisdom rating pass 5: TRACKSIDE 6 (pines/cliffs/rail/lighthouse land; p5-falcon-coast/grid5.jpg), CAR 7.5, HANDLING 7, LIGHT 7. Still off: faceted low-poly pine canopies + cliffs, sea only in a corner of the highway view, grey-blue gravel.

Pass 5 checks (SwiftShader, Falcon, TRACK=coast, one muted browser at a time, zero JS errors)
- race_measure.py using the pass 2 gas-window estimate went from 33 frames / 13.98 s in pass 4 to 34 / 13.65 s. FPS went from 2.36 to 2.49 and draw calls from 249–293 to 238–276. Rival grids vary.
- drive.py measured 3.01 fps and 254 calls. Gentle completed both laps (done:true, 3780 steps).
- Media under ~/staging/gfgp-astra-1212-media/p5-falcon-coast/ includes w_start.jpg, w_slow.jpg, drive/race.jpg and fixed camera checks of the sea and highway in views/view1.jpg through views/view4.jpg.
- Visual changes are confined to Coast Road. Track IDs, segments, zones, grip and dust are unchanged.

Wisdom rating pass 6: TRACKSIDE 6.5 (round pines, ochre bluffs, sand gravel, flowers: p6-falcon-coast/grid6.jpg), CAR 7.5, HANDLING 7, LIGHT 7.
ChatGPT usage limit hit at end of pass 6 (resets 8:29 PM 2026-12-12) -> Claude continues item 5 from here.

Pass 6 checks (SwiftShader, Falcon, TRACK=coast, sequential muted browsers, zero JS errors in both benchmarks)
- race_measure.py recorded 237–275 calls against the pass 5 range of 238–276 and the 296-call ceiling. The pass 2 gas-window estimate stayed at 2.49 fps (34 frames / 13.676 s).
- drive.py measured 2.87 fps and 253 calls vs 3.01 fps and 254 calls in pass 5. Gentle finished both laps (done:true, 3778 steps, minimum speed 20.75 m/s).
- Coast visuals only. The instanced groves skip distant scenery behind the car. Track IDs, segments, zones and physics are unchanged.
- Media under ~/staging/gfgp-astra-1212-media/p6-falcon-coast/ includes w_start.jpg, w_slow.jpg and drive/race.jpg.

Pass 7 (claude, item 5 final checks, no game-code change):
- Frame cost, Metal M4, effects locked on, pr 1: after 4.2/5.0/4.5 ms median (kawaguchi/coast start/coast late) vs LIVE base 4.3/5.6/4.4 ms; calls 216/293/228 vs 209/284/181.
- WebKit (iPad 1180x820 + phone 844x390, dpr 2) via preview play.html: Coast race 75 fps, pr 2, effects on, 0 JS errors. Pale band at t~0.09 = the ford water zone (expected).
- drive.py TRACK=coast TOUCH=1: Gentle done:true, 2 laps, 0 JS errors; buttons iPad 112/159x186, phone 58 (unchanged from live); no HUD over the car at 390x844 / 844x390.
- check.py ALL CHECKS PASSED. Preview frozen at ~/staging/gp-visual/preview-astra (play.html guard: no plz_v1/plz_guard writes, no SW), served http://100.67.118.60:10762/play.html
- Media: ~/staging/gfgp-astra-1212-media/final/ (gfgp_astra_trailer.mp4 25 s 18.8 MB, shot1-4, before_after.jpg), SOURCES.md.
- Tools (claude): ~/staging/gfgp-astra-1212-tools/trailer.py (fixed-dt 30 fps recorder, Metal, muted) + pilot.js (autopilot), drift.py, make_play.py.

## Still off (next builder, if Eb wants more)
1. Sea is visible mainly from the jet-mode flyover; from the road the highway zone shows hills/trees, not open sea.
2. Pines/bushes still low-poly vs the reference's dense foliage; road texture plain.
3. Only Coast Road got the Mediterranean trackside; kawaguchi/tokyo/accra keep their themes (light/grade upgraded everywhere).

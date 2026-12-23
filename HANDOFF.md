# ASTRA • Grand Fable GP night circuit

Staging only. Game changes live in race3d.js and its generated inline copy in index.html. No lesson changes or storage migration. Use the standalone shell with Volta Formula, Realistic, Night, Easy and chase. Hold gas into the first bend, boost, turn and brake. Repeat on Low. Check the four garage models and the Sunset option.

## Measurement

Evidence lives next door in ../gfgp-formula-1215-media/astra. The local race_measure.py variant serves an isolated standalone shell pointing at this worktree, with mute.js and a speech stub. Run from this worktree with the following commands, using a new output name.

```sh
A="$PWD/../gfgp-formula-1215-media/astra"
P="$HOME/.hermes/hermes-agent/venv/bin/python"
"$P" -u "$A/race_measure.py" "$A/app" "$A/test" wk | tee "$A/test.log"
"$P" "$A/sheet.py" b test
node --check race3d.js && python3 inline_lessons.py && python3 check.py
```

Mac M4 Playwright WebKit, touch 1180×820 at DPR 2. Median and minimum of four one-second animation frame counts after a second of acceleration. Short samples fluctuate around the 75 Hz display limit. Logs give fps, effects level, render pixel ratio, calls and player speed. These are desktop proxies. Physical iPad Safari remains untested. Separate baseline headless Chrome Metal at DPR 1 was slow (12.6 High auto, 12.6 Low median, 0.log). WebKit is the comparison engine. Reference driven in muted headless Chrome (ref/). Sheets compare successive passes with supplied frames. Timing, opponents and camera can vary.

## 1. Car

Kept four distinct Blender bodies including wings, halo, steering and sidepods. Added flared diffuser shells, braces and exhaust, wear and sidewall marks, carbon twill, brighter wing lettering, city PMREM highlights, smaller aligned boost flame and softer running LEDs with brake and rain glow. See b/ and car2/ including replay angles, plus car2.jpg. Subjective car match 6 to 7.5 out of 10. The tall flat rear flap still hides some of the engine cover.

| Pass | High median / min | Low median / min |
|---|---|---|
| b | 74.85 / 73.9 | 74.95 / 74.0 |
| car2 | 75.1 / 74.9 | 74.95 / 74.1 |

Next fixes in order are 2. wet lighting, 3. speed and 4. trackside.

## 2. Lighting

High now renders night scenery into a 480×256 planar mirror, projected and broken up by asphalt grain. Local road height approximates slopes. Reflections exclude cars and drop on flight and automatic effect reduction. Tuned physically correct lighting, ACES exposure, fog, pools, bloom and vignette with the high-intensity city environment. Low retains asphalt sheen, drops mirror, bloom and multisample target. Night pixel ratio caps are 1.65 High and 1.15 Low. WebKit High 74.95 / 74.0, Low 75 / 73.9. See car2/ to light/ and light.jpg. Subjective lighting 6 to 8. Some bright windows still clip. Next 3. motion and 4. skyline and signs, including reversed right boards.

## 3. Speed

Closer chase with more sight over the wing, reduced sideways lag, capped 3° lean, stronger peripheral blur, less colour separation, 11° landscape boost kick and less pullback. New kerb map controls suspension-camera chatter and floor sparks. Wider Formula skid trails fade over seven seconds at night. No steering, speed or impact changes. See light/ to speed/ and speed.jpg. High 74.95 / 74.9, Low 75.05 / 73.9. Subjective speed 7 to 8. Next 4. improve tower and palm silhouettes, kerb contrast, grandstand lights and sign legibility.

## 4. Trackside and final checks

Added 96 close towers with setbacks, lit crowns, staggered windows, fictional vertical signs and varied floor lighting. Added feathered palm textures, denser street lamps and lighting rails over the existing crowd and pits. Corrected the reversed right-side board UVs, kerb stripes, fence mesh and excessively bright verge. Backed the stationary chase lens off 46 cm to clear the diffuser. See speed/ to final/, final.jpg and comparison.jpg. Subjective trackside match 6 to 8 out of 10. Background blocks and repeating suites remain visible.

Changed visible city labels to fictional names while preserving route and car IDs. This includes Fable Bay, Starhaven, Sunspire, Lake Petal, Cloudcrest, Kora V8 and the generic endurance class. Removed old game speech calls, including the host-only spoken countdown introduction. The standalone shim already silenced them. No changes to the shared engine loader or lesson content. Verified that removing the respective inline race3d.js from the old and new index.html leaves byte-identical pages.

| WebKit run | High median / min | Low median / min |
|---|---|---|
| Trackside before grid spacing adjustment | 74.95 / 74.1 | 75 / 73.9 |
| 25 one-second samples per mode before grid adjustment | 75 / 45 | 75 / 72 |
| Final four-second repeat | 75 / 74.7 | 75 / 74.9 |

Neither setting stepped down in WebKit. Use long in place of wk for the endurance run. After the rendered section, the harness uses 60 Hz simulation updates with gas and steering toward centre until the finish. Both runs completed two Easy laps with finite speed, kerb feedback and zero speech calls. This verifies reachability, not a human driving time or physical touch latency. All four Formula models loaded in both races. The fifth vehicle is the existing bike. See endurance.log and endurance/ for the grid, straight and flight. The last framing change is visible in final/grid_auto.jpg and final/grid_off.jpg.

Checks passed for node --check race3d.js, python3 inline_lessons.py, python3 check.py, node test_gpn_names.js and git diff --check. Rebuild with bash tools/build_standalone.sh ~/staging/gp-visual/standalone-formula and compare the served race3d.js to the worktree. Keep the host service worker unchanged for staging.

Separate headless Chrome Metal checks at DPR 1 over nine seconds (chrome.log) gave 13.6 / 9.4 High auto and 12.6 / 2.8 Low. High dropped from level 2 to 1. Both modes missed 40 in this browser. No JavaScript errors. To repeat, use formula instead of wk. The reported WebKit desktop figures cannot establish an iPad performance floor.

## Next fixes

1. Profile a full run on physical iPad Safari, including the ramp transition around the slowest High sample. Check touch input, heat and frame pacing.
2. Check headless Chrome GPU/compositor timing separately. Avoid assuming a renderer cause from animation frame counts alone.
3. Refine long-range block repetition and the planar approximation over crests if the tablet has room.

## Follow-up 1 · Formula contact and tyre detail

Starting point 36e9fc3 already contains the four initial passes. The following comparisons reuse the silent WebKit procedure above and report median / minimum fps. Drove the reference again in muted headless Chrome (revisit/). Updated race3d.js and its inline copy. Replaced the dotted sidewall pattern with rotating Fable Slick lettering and moved the contact shadows just above the raised kerbs. Inspect the left rear in replay and the first bend. See final/ → start2/ and start2.jpg. High 74.95 / 74.9, Low 75 / 74.9. Next 2. reflect rear lights, 3. reshape sparks, 4. fix crowded markers.

## Follow-up 2 · Wet light

Added a shared streak texture for the wing and centre lamps in race3d.js and regenerated index.html. The reflection follows the car, brightens on braking and disappears in flight or at reduced quality. Check the red streaks in light2/brake.jpg. See start2/ → light2/ and light2.jpg. High 75 / 74.9, Low 75 / 74.9. Next 3. replace the white kerb puffs, 4. improve marker placement.

## Follow-up 3 · Moving sparks

Night sparks now stretch along their projected velocity relative to the car. Their size is capped at 36 render pixels. Uses the same particle pool and one draw. Inspect the first kerb beside the left rear tyre in light2/ → speed2/ and speed2.jpg. High 75 / 74.9, Low 75 / 74.9. Files changed are race3d.js and its inline copy. Next 4. resolve competing braking boards and repeated tower signs.

## Follow-up 4 · Night circuit and verification

Three facade atlases now give 12 window layouts and six fictional signs without extra tower draws. The night course only shows braking markers for the next major bend. Compare the adjacent 100 and 300 markers on the first turn in speed2/ with city2/ and city2.jpg. High 75 / 74.9, Low 74.95 / 74.9. Files changed are race3d.js and its inline copy. The combined original-to-current sheet is comparison2.jpg and proof.jpg shows each follow-up with the references.

* long2.log, 25 one-second samples per setting with the same WebKit procedure above, recorded High 75 / 72.9 and Low 75 / 72.9. Both Easy simulations finished two laps with kerb feedback, finite speed and no speech. No connected physical iPad was available. These figures measure callback pacing on desktop WebKit.
* chrome2.log, headless Chrome on Apple M4 Metal at DPR 1, nine samples each, recorded High auto 13.1 / 10.3 and Low 11.8 / 7.1. High reduced effects. No JS errors. In a separate isolated Low diagnostic, profile.log, callbacks stayed at 12–15 fps after disabling WebGL draws and 12–14 after cancelling the race loop. This Chrome session missed 40 even idle. The cause remains unconfirmed.
* node --check race3d.js, python3 inline_lessons.py, python3 check.py, node test_gpn_names.js and git diff --check passed. Removing the embedded racer leaves index.html identical to 6befa62. No service worker change in the worktree.
* Test the staging copy at http://100.67.118.60:10765/ using the settings at the top. Next 1. measure sustained Low on the target iPad including the ramp, 2. retest Chrome with normal foreground frame scheduling.

## ASTRA pass 2 (job 1216-0927) · 275 mph, real racing, six-car showroom

Staging only, not shipped. Base b8b47db (local tag `pre-astra2-1216`). Commits: 38c0213 speed, 1f6d8ac racing, 74a1cef showroom, 38933f0 two taps. Evidence, sims and tools: `../gfgp-speed-1216-media` (RESULT.md, sims/FINAL.md, fps/FPS.md, fps/select_load.md, after/, before/) and `../gfgp-speed-1216-tools`.

Every new behaviour hangs off `GP_A2` in race3d.js: `vk` world speed 1.20, `topMph` 275, `brk` brake scale 1.15, `roster`/`field` (5 showroom rivals on every single-player grid), `show` (showroom), `rivK` rival pace per difficulty. Online rooms keep their own roster and a fixed dial factor.

1. Speed. Cars really are 20 % faster. The dial reads ~275 at the top on every difficulty (`gpMph`, per-car `top` 263–278), boost 1.10 → ~300, 8 gears, 0–300 scale ring on both dials. Brakes and the speed profile scale with `brk`; jumps keep their shape in metres (gravity × vk², climb × vk, flight time and trick time ÷ vk; sims/air.md). Lens opens later and wider, 26 speed lines plus 8 on boost, blur 0.46, small speed shake on High only (off with reduced motion). Easy: grip × 1.22 and AUTO BRAKE (`gpAssist`, never on Normal/Hard or online, cue text, no sound).
2. Racing. Default difficulty is Normal via a new key `gpPace2` (old `gpPace` is never read or written). Easy is one tap on the showroom. Rivals get start reactions, late-braking dives (some end in a lock-up), three mistake kinds with pressure, a one-move cover against rivals too, and a lighter band on Normal. `GP_RIVK` rows × new per-track factors, `GP_RBOOST` distances × vk.
3. Showroom (`gpShowroom`, Realistic + Cartoon looks; Storybook keeps the old garage). Six cars: Ember GP, Tide GP, Rosso Falcon, Volta Formula, Black Star Kente, Shogun GT. This is the plan's fallback roster: arrow/comet were NOT rebuilt in Blender. Studio turntable `gpShowTurn`: glossy floor + mirrored car, soft-box PMREM `fromScene`, race PBR path (`realRace`), lazy build + per-car cache, neighbours pre-fetched, paused off-screen. Chips are studio renders `assets/cars3d/show/*.webp` (`tools show_thumbs.js`). Retired saved cars READ as the nearest show car (`GP_CAR_MAP`, `test_gp_carmap.js`); nothing is written until a tap.
4. Title PLAY → RACE = 2 taps (was 3 + a 2,100–2,350 px scroll). Last track remembered (`gpTrack`). "Cars" on the finish panel is now "Change car". App shell title copy changed in the app worktree (4efb250).

Numbers. Dial before 160 Easy / 194 Normal → after 275 for a speed-5 car (Volta Formula 269, Ember 278), boost ~300. Normal + average bot: before 70 % wins, mean place 1.7 → after mean 3.17, median 3, 27 % wins, median gap to car ahead 0.18 s. Easy + sloppy: 45 % wins / 55 % podium (podium target 70 % missed). Easy + never-brakes: 10/10 finished, 9 wins. Hard + good: 14 % wins (target 20–45 % missed). WebKit High 75 / 73 and Low 75 / 71 (median / min), unchanged; headless Chrome rAF-capped as before. Select screen 37 → 14 requests, 2.05 → 1.70 MB, car on screen 330 → 228 ms cold.

Still off. Physical iPad. Easy podium and Hard win rate (levers: `GP_A2.rivK.gentle` 0.985 → ~0.97, `.hard` 0.97 → ~0.95). The Easy auto-brake makes never-braking stronger than sloppy braking. Shogun suits the bot better than Volta (mean place 2.2 vs 3.6 on Fable Bay). Select screen 1.7 MB (needs smaller GLBs). Rival mistakes ~10 a race (target 2–8; lever `GP_PACK.*.err`). Contact push up to 1.04 m, as before.

Re-run sims: `cd ../gfgp-speed-1216-tools; ./snap.sh NAME; SEED=5000 ./cell.sh $PWD/snap/NAME out.json normal decent 30 formula; python3 sumtab.py out.json --tracks`. Env `A2='{rivK:{gentle:0.97}}'`, `PACK=`, `RIVK=` override numbers per run. Never point a running sim at `app/` (live symlink). The swap guard kills headless Chrome when swap > 8.5 GB; it was above that all day, about 3 races per 10 minutes per lane. WebKit checks: `node wk_show.js app OUT`, `wk_flow.js`, `wk_saves.js`, `wk_top.js`, `wk_sweep.js`, `wk_selectload.js`. Every race3d.js edit is a replayable script in `patches/` (`commit.sh` rebuilds the commits from b8b47db and compares byte-for-byte).

## Tune 1216-1150 · Hard + Easy re-steered per track, showroom warm-up
- **Why per track:** the old global levers would have made the already-fine tracks a walkover. The losing tracks were pure pace gaps (0-2 wall hits, rivals' top speed above the player's), not crashes.
- **Numbers:** only `GP_RIVK[*][0]` (Easy) and `[*][2]` (Hard) changed; the Normal column is byte-identical. Multipliers on the d2c4fc9 values - Easy: kawaguchi 1.01, hakone 1.0, tokyo 1.03, city 0.975, accra 1.03, coast 1.03, desert 0.935, dakar 0.965, inaka 0.965, deep 0.94. Hard: kawaguchi 0.945, hakone 0.95, tokyo 0.985, city 0.922, accra 0.93, coast 0.99, desert 0.765, dakar 0.921, inaka 0.909, deep 0.9335. `GP_A2.rivK`, `GP_PACK`, `gpAssist` untouched.
- **Final table** (snap t1, fresh seeds, Volta Formula, 2 races per track): Hard + good 20 races mean 2.35, 45 % wins, 75 % podium, gap 0.38 s · Easy + sloppy 20 races mean 1.80, 60 % wins, 95 % podium, top-2 gap 0.29 s, 9 lead changes · Easy + nobrake 10/10 finished, 10 wins · Normal + decent (seed 5000) mean 2.40 before and after, 8/10 places identical (the 2 that differ also differ between reruns of the unchanged build). Noise about +-20 points at 20 races. Full table: `~/staging/gfgp-tune-1216-media/sims/FINAL.md`.
- **Known soft spot:** Hard desert still hard (places 4 and 6 in the final; rivals there needed x0.765). Easy deep 3rd/5th.
- **Rerun:** `cd ~/staging/gfgp-speed-1216-tools; ./snap.sh NAME; SEED=12000 ./cell.sh $PWD/snap/NAME out.json hard good 20 formula`; per-track steering: `python3 tune2.py $PWD/snap/NAME OUTDIR hard good 2.3 5 3 kawaguchi:1.0,...` (step cap 5 %, f clamp 0.88-1.03, env FMIN lowers the floor). `fin1216.sh` = the final table. Sims are near-deterministic per seed (timing jitter moves the odd place).
- **Showroom warm-up:** `gpShowWarm()` (race3d.js, next to `gpShowPreload`) fetches three.js, the model loader, the saved car's model and the 6 chip pictures in idle time; called at the end of the app's `renderHome()` (app-shim.js) and on pointer-down of the LZ "Grand Fable GP" row (`pitRow` got an optional 6th arg). `gpLoadGlb` now reuses an in-flight download (`window._gpGlbP`). Skipped on Save-Data. Car on screen after PLAY: 332 -> 175 ms (normal), 2656 -> 491 ms (slow net). Table: `~/staging/gfgp-tune-1216-media/select/select_load.md`.
- **Live smoke harness for this build:** `~/staging/gfgp-ship-1216/tools/smoke.sh <out> [LZ base] [APP base]` (6 races, 5 rivals, showroom 6-chip step, old-save asserts) + `live_saves.js <base> <out.md>`.

## Job 1216-1322 · LIVE bug "no opponents" + cornering + Grand Prix Circuit + Speedway 500
Evidence + tables: `~/staging/gfgp-rivals-1216-media` (cause/CAUSE.md, fix/, sims/, tracks/, SOURCES.md). Tools: `~/staging/gfgp-rivals-1216-tools` (route_wk.js player-route harness, matrix_live.sh, rivals_matrix.sh regression, upg.sh old-service-worker upgrade test, kidrun.sh + pack_gap.py `kid` driver, kidsum.py, newtracks.sh, trackshot.js, poster.js, patches/ = every race3d.js edit as a replayable script: r1 r2 r2b | c1 | t1..t8).
- **Cause 1:** saved `gpMode:"free"` + the v120 showroom's lone "Race ▶" = a solo drive. **Cause 2:** holding GAS beat braking (rivals brake to the grip limit, the player could wall-ride), so the player passed all 5 within ~5 s and never saw them again behind the chase camera.
- **Hotfix (branch gfgp-rivals-1216):** showroom start bar has a Race · 5 rivals / Free drive · no rivals switch and the big button says what starts (`gpShowMode`); `gpMode()` reads an old saved Free drive as Race until the player taps a mode on the new switch (`gpModeV:2`, written only on a tap); Free-drive finish panel has "Race 5 rivals"; `gpRivalFill` keeps the grid full; `gpBehindHud` = "▼ <car> 0.4 s" chip for the nearest rival behind (bottom centre). Tests: `node test_gp_mode.js`, `rivals_matrix.sh <LZ> <APP> <out>` (red on v120, green after).
- **Cornering (`GP_C3`, on:false = old handling; online rooms keep the old model):** player grip x1.06 Normal / 1.03 Hard, soft-knee over-limit push, corner-follow (share of the push cancelled while steering into the bend: Easy .6 / Normal .4 / Hard .15), steering authority -20 % at top speed, slides: Easy never, Normal at load 1.6 (after 0.3 s), angle capped 0.45 rad, 75 % speed kept, 2 s between slides, 60 % steering during a slide; corner help `gpAssist`: Easy auto brake from 0.5 x full brakes (cap 22), Normal "LIFT" (cap 12), Hard off; Options "Corner help: Auto/Off" (`gpHelp`); glancing wall contact = 8-12 % scrub, small bounce.
- **New tracks:** `gpcircuit` "Grand Prix Circuit" (3.38 km, 724 m pit straight, 150 deg hairpin, esses, chicane, sweeper) and `speedway` "Speedway 500" (3.5 km oval, four 90-deg turns R240 banked 10 deg, laps x2 via `lapK`, road half-width 10.5, `draftK` 1.11). Flags: `noAir` (no hill kickers, crest take-off blocked, jet pickup removed; trackshot.js asserts 0 air seconds), `intl` (no Japan sky band/torii/banners/cherries), `noOnline` (Firebase rules only allow the old 10 ids), `ridgeR`, segment tag `bank` (grip x (1+GP_BANK_K x sin bank), K 1.2, eased over ~40 m, also in vLim/vProf; chase camera rolls half the bank). Road surface itself is drawn flat. Stands along `stands` zones = one InstancedMesh. Posters = in-game captures (poster.js). Gantry picture still carries its flags (shared art).
- **Rerun:** `cd ~/staging/gfgp-rivals-1216-tools; ./snap.sh NAME; ./kidrun.sh NAME TAG` (kid driver, 10 tracks x 3 paces) / `./newtracks.sh NAME TAG 6`; `python3 kidsum.py ~/staging/gfgp-rivals-1216-media/sims/TAG_*.json`.
- **Status at job end:** hotfix SHIPPED (LZ 14b6b5f merge + f86889d sw v121; app 2f0fc63). Cornering + both tracks NOT shipped (staging, branch gfgp-corner-1216 = gfgp-formula-1215 tip). Final numbers `~/staging/gfgp-rivals-1216-media/sims/FINAL.md`: kid spins/lap Easy 1.65->0, Normal 2.65->0.55, Hard 2.35->0.50; walls/lap 1.85->0.55, 5.80->2.80, 4.35->3.35 (Hard misses the -50 % target); lap times -1.6..+1.9 %; Normal+decent mean 3.2 (20 % wins), Hard+good 50 % wins, Easy+sloppy 90 % podium, Easy+nobrake 10/10. New tracks: 0 air seconds in every sim, all finish, Speedway 22-34 lead changes. GP_RIVK gpcircuit [1.00,0.99,0.96], speedway [0.97,1.0,1.02] (speedway never re-steered). WebKit 1180x820 DPR2 proxy: gpcircuit/speedway 75-76 fps Low and High, 194-251 calls (kawaguchi 308-310). Physical iPad untested.
- **Open:** Hard wall-riding still cheap (kid wins Hard 9/10); road surface not tilted on the banking (camera roll only); oval rivals have no special two-wide lane logic (pack racing came from draft + equal pace); racing-line hint NOT built; gantry art has flags.

## Job 1216-1515 · City Chase track + Chase mode + Afrobeats soundtrack (STAGING, NOT shipped)
Evidence: `~/staging/gfgp-chase-1216-media`. It holds `shots/evidence` (phone + desktop zone frames, `portals/`), `chase/`, `shots/music`, `track/map.png`, `sims/FINAL.md` + `EASY_FINISH.md`, `fps/FPS.md`, `saves/`, `design/SOURCES.md`, `music/` and `RESULT.md`.
Tools: `~/staging/gfgp-chase-1216-tools`. These are copies of the 1216-1322 harness, plus:
- the patches: `patches/k1_track k1b_flat k2_world m1_music k4_chase k3_props k5_minimap k6_posters k7_showroom3`. `replay.sh` re-applies them on `pre-chase-1216` byte-identically.
- `zoneshot.js` (STOPS=…, phone/desk/iPad)
- `chase_route_wk.js` (picker → showroom → Chase ▶ → catch → finish → Lake Petal regression)
- `music_wk.js`, `lz_music_wk.js`, `saves_wk.js`
- `fps_stops.js`, `fps_chrome.py`
- `chase.sh` / `tunecell.sh` / `racetune.sh` + `sumchase.py`
- `gem_music.py` + `gem_music_fetch.py` (Gemini "Create music" through the Flow Chrome on CDP 9333: a muted tab, the mp4 from the player's src; that Chrome is NOT launched muted, so the fetch tab injects mute.js before load)

**Track `chase` "City Chase"**
- 7.18 km and 22 turns. The smallest radius is R70 (most are R120 or more). Road half-width `W:9.5`.
- `lapK:0.5` rounds to one long lap (Options 1/2/3 give 1/1/2 laps). The rule is `gpLapsFor(C)`, which is used for the race and the showroom card. Speedway still gives 2/4/6.
- `noJet` (no jet pickup) and `noKick` (no automatic hill kickers). The only air is the two tagged ramps: the canal bridge and the roof ramp.
- Lap story: square, avenue, park sweep, flyover, two city blocks, **Starhaven Galleria mall** (588 m indoors: corridor, a 140 m atrium with fountain + 2 escalators + glass roof), 630 m boulevard, bridge jump, tunnel, esses, shops, **Sunspire Centre car park** (480 m climbing to +7.5 m: pillars, parked cars, strip lights, arrows, ROOF signs), **rooftop** deck, roof-ramp jump back to the street.
- The route is in `tools/tracks/routes.json` (designer: closest pass 108 m, no crossing).
- The underpass and tunnel were planned as dips (−3.5 / −2 m). They are at street level now, because a road below the terrain put the camera under the grass. The "underpass" is a flyover deck over the road.
- Engine levers:
  - `GP_INDOOR` (no kickers, the jet flies low)
  - `R.roofH` per sample, which drives the roof-aware camera clamp in `gpRender` (`R3.camRoof`)
  - `gpIndoor()` light blend: sun ×0.2 indoors (atrium ×0.45), sky fill warm in the mall and cool in the car park, fog 650 m. It restores the stored values exactly at 0. Shadows stay on, because toggling them recompiles every shader.
  - `gpChaseCity()` builds the buildings. Each one is a Group, hidden when it is more than 450 m away.
  - The `inIndoor` helper stops street furniture inside the buildings. It only uses zones no older track has.
  - The traffic lane width follows `C.W` (identical on 7.6 m tracks).
- Shop names, all made up and checked against big real chains: Papaya Mart, Kente Corner, Star Scoop, Zuzu Toys, Sunspire Books, Fable Kicks, Blip Arcade, Cloudberry Sweets, Wavecrest Surf, Ember Grill, Moonbeam Music, Baobab Bakery, Comet Cycles, Lantern Lane Gifts.
- Street boards: Kora Avenue, Lake Petal Street, Cloudcrest Road, Fable Bay Boulevard. Billboard: "GRAND FABLE GP · CITY CHASE".

**Chase mode**
- `gpChaseOn(C)` = the track's `chase` tag + `gpMode()==="race"` + not online + `gpChase` ≠ 0. **`gpMode()` is unchanged.** `gpChase` is a new optional profile field, default on, and is written only from the showroom switch.
- The showroom shows Chase / Race / Free drive on City Chase and the usual two buttons elsewhere (`gpModeBtns`, `gpModeLabel`, `gpPickMode3`). On a phone the switch takes its own row.
- Grid: you on the front row; the "Golden Runner" (gold, `racer.runner`) 260 m up the road, rolling at 60% at GO; four "Chase Crew" (`racer.chaser`) two rows behind.
- `gpChaseBand`:
  - the Runner holds about 120 m ahead (`GP_CHASE.hold/keep/k`) until its catch window (`GP_CHASE.win` Easy .55 / Normal .72 / Hard .82), then runs at `GP_CHASE.late`.
  - the crew keep 0.55-1.55 s behind you.
- Catch: within 7 m and 2.6 m across for 0.25 s, or passing the Runner. This gives the CAUGHT! banner, +BOOST charges, the Runner's hazard lamp, and +10 XP.
- Roof lights: amber/teal at 1.5 Hz with 150 ms fades, steady under reduced motion. No sirens, no police wording, no fail state.
- Finish: stars (1 finished / 2 caught / 3 caught + 15 smashes or 3 near misses), "Chase again". It saves only `P.race.chase.cz={stars,caught}`.
- Props (`GP_PROPS`, `gpPropPlan`): about 70 soft boxes, cones, foam barrels, crates, ribbon banners and balloon arches. At least 55% of the road is always clear, with none in the first 150 m or near the ramps.
  - Hitting one is a Smash!: +120 points, −1.5% speed on Normal/Hard, none on Easy, and pooled debris.
  - Props respawn 400 m behind you.
- Traffic near misses: a gap under 1.1 m with no touch gives +350.
- Chase mode forces traffic on at 60%. `GP_RIVK.chase` sets the rivals' pace in plain Race (see the sims).

**Soundtrack (`GPM`, `GP_SONGS`, `GPA.sfx/mus` buses)**

| # | title | made by | BPM | key | length | file | loop | how it was made |
|---|---|---|---|---|---|---|---|---|
| 1 | Kente Sunrise | **Claude** | 104 | A major | 1:55 | 1.18 MB | in-file loop (decoded seam corr 0.996) | `tools/music/song_kente_sunrise.py` (numpy synth `synth.py`) |
| 2 | Log Drum Lane | **Claude** | 114 | E minor | 1:54 | 1.16 MB | in-file loop (0.995) | `tools/music/song_log_drum_lane.py` |
| 3 | Starhaven Run | **Gemini** | ~110 | Bb major | 2:01 | 1.23 MB | no clean loop (0.73): plays through, fades, next song | Gemini web "Create music", https://gemini.google.com/app/6ba5a0ce1a4e7131 |
| 4 | Midnight Mall Dash | **Gemini** | ~121 | F minor | 1:41 | 1.03 MB | 40-bar loop (rhythm match 0.905, decoded 0.926) | Gemini web "Create music", https://gemini.google.com/app/fccc5f21e89971ca |

- Each song is AAC-LC 80 kbps at −16 LUFS. All four total 4.6 MB in `assets/music/`.
- 30-s previews (.m4a + .mp3) and a README are in `~/staging/gfgp-formula-1215-media/music/`.
- Rebuild: `bash tools/music/render.sh && bash tools/music/encode.sh && python3 tools/music/loop_check.py && python3 tools/music/manifest.py`.
- Gemini picked its own keys and tempos. I asked for G major / 108 and D minor / 115.
- Settings: optional fields `gpMusicOn` (1), `gpMusicVol` (60) and `gpSong` (0). They are read with defaults and saved only on a tap. Options gets 🎵 Music on/off, a volume slider (live while dragging, saved on release), and ◀ song (n of 4) Next ▶.
- Each race starts the next song for that session only (not saved).
- Music is ducked under the countdown, bumps, boosts, laps, fanfares and smashes. It sits low under any video playing with sound, pauses when the page is hidden, and stops within 2 s of leaving the game (DOM watchdog).
- In the Learning Zone, `DB.sound===false` means no music.
- Title music starts on the first tap anywhere (browser autoplay rule). The app shell calls `GPM.want("menu")` from `renderHome()`.
- Save-Data means no song download until Music is tapped On.
- The race mute button mutes everything, as before.

**Sims** (`~/staging/gfgp-chase-1216-media/sims/FINAL.md`, `EASY_FINISH.md`)
- **Easy bot finished 30/30**, with 0 spins and 0 wall hits. It caught the Runner in every race, at 60% of the lap.
- Normal decent and Normal kid each catch 3/5 (60%). Hard good catches 4/5 (80%, target 30-70%). Hard is on a knife edge: a late pace of 1.015 gave 0/5.
- Plain Race on City Chase, mean place: Normal decent 3.4, Normal kid 3.6, Hard good 3.2, Easy sloppy 1.4.
- Speed: top 299-336 mph. The mall averages 260-296 mph, with a slowest moment of 220 mph. Average lap speed is about 121% of the Grand Prix Circuit's.
- Air only at the 2 ramps. The rival guard respawned nothing.
- Rerun: `cd ~/staging/gfgp-chase-1216-tools; ./snap.sh NAME; ./chase.sh NAME TAG; python3 sumchase.py TAG`. For a balance tweak, use `tunecell.sh` / `racetune.sh`.

**Frame rate** (`fps/FPS.md`). No physical iPad was tested.
- WebKit iPad proxy (1180x820 DPR2): Low and High both 75-76 fps median at all 8 stops (grid, park, flyover, block turn, mall corridor, atrium, car park, rooftop). That is WebKit's ceiling on this Mac.
- Full real-time lap: slowest second 75 on Low and 74 on High. High never stepped down.
- Headless Chrome is rAF-capped at 12-16 fps here, both Low and High.
- Draw calls go over the plan's budget at some stops (Low peaks at 402 at the flyover), and triangles are 290-450k. Neither moved the frame rate on the proxy. FPS.md lists what to cut if a real iPad struggles.

**Browser checks** (all WebKit, muted, `--mute-audio` for Chrome, speech stubbed, 0 speech calls)
- `music_wk.js` passes on phone + desktop against the preview: title tap starts music, one m4a per song, slider/Off/On/Next work, the race song is not saved, the countdown ducks the music, the loop wraps, and the music pauses when hidden.
- `chase_route_wk.js` passes on phone, landscape phone and desktop: picker card, 3-mode showroom, 6 cars, Runner ahead, crew behind, lights, CAUGHT!, finish stars, the cz record saved, and the Lake Petal 5-rival regression.
- `lz_music_wk.js`: in the Learning Zone build, music starts on the first tap, stops on the LZ home, and stays off with LZ sound off.
- `saves_wk.js`: an old app save changes only xp, race (+chase record) and gpTrack. The same save in the LIVE build still starts a showroom race with 5 rivals.

**Open / honest gaps**
- Traffic cars render almost black in headless WebKit. This is the same as live City Circuit (dark baked vertex colours × dark paint, no env map in tests). It is a pre-existing look and was not changed.
- Hard chase catch rate is 80% (target 30-70%).
- Draw calls and triangles are over the plan's budgets (fps fine on the proxy). No physical iPad was tested.
- `GP_CHASE` tuning was done with sim drivers only.
- Menu mode chips on the track picker were NOT given a third "Chase" chip. Tapping the City Chase card follows the saved `gpChase` (default Chase), and the showroom has the 3-way switch.
- The "pillar threading" bonus was not built (plan said so). The traffic near-miss gives points only (no nitro).
- The underpass and tunnel are flat (see Track). City Chase is excluded from online rooms (`noOnline`).
- Gemini songs' keys and tempos are not what was asked. Starhaven Run does not loop (it fades to the next song).
- In a brand-new test browser the Learning Zone's own boot writes an empty `plz_v1`; the guard script doesn't catch that path. This is test-harness only, and none of this job's code writes plz keys.

**Status: NOT shipped.** Branch `gfgp-formula-1215` also carries the unshipped 1216-1322 cornering + Grand Prix Circuit + Speedway 500. `sw.js` is not bumped. No pushes.

## Job 1216-1532 · old-track cornering + Palm River Rush boats (STAGING, NOT shipped)
Evidence: `~/staging/gfgp-river-1216-media` (RESULT.md index: cause/CAUSE.md, corner/CORNERING.md, corner/reprofile/, corner/sheets/, shots/, sims/EASY_FINISH.md + FINAL.md, fps/FPS.md, saves/, design/SOURCES.md). Tools: `~/staging/gfgp-river-1216-tools` (patches/ c4_tracks c4_engine c4_saves b1_boats b2_river b3_world b4_fx b5_ui c5_hard b6_tune b7_rivhard = every race3d.js edit; `replay_b.sh` rebuilds race3d.js byte-identically from local tag `pre-river-1216` = 77a032e; `commit.sh`). Design: `~/staging/design-inspo/20261216-183255/direction.md` (mock-ups failed on quota).

### Cornering on the old tracks
- **Cause (proven, CAUSE.md):** the number of hard-braking corners per lap at 275 mph. The handling model, corner help, wall model and camera are the same on every track. Old tracks have 2.8-9.1 corners under R70 per km (9-17 arcs of R16-R35 linked by 40 m straights); the new tracks have 2.4 / 0 / 0. A kid brakes too late or not at all for them and slides out (Normal threshold 1.9) or hits the wall: 75 % of wall incidents are at or just after an arc under R36. Air landings near bends add spins (V2). Coast dirt / Coral Deep wet a little (V6). Road width is cosmetic (normalised x).
- **What changed:**
  1. Geometry: `tools/tracks/reprofile.py` + `reprofile_1216.json` -> `c4_tracks`. Hairpins R16-20 -> R32, every other arc under R36 -> R42. Loops re-closed by the two straights that change least. Segment count, order, angles, tags, megas, jumps and zones are unchanged (`test_gp_tracks.js`). Lake Petal's lake moved 30 m. Laps +1..+23 % (`corner/reprofile/<track>.txt|.png`).
  2. Corner model (`GP_C3`, one model for every single-player track, online unchanged): `tight:{r0:45,k:.35}` grip bonus in tight corners folded into `bankF` (speed profile, rivals, auto-brake and player). Normal follow .5 -> .8, LIFT thr .8 -> .7 cap 16 -> 20, slide-out 1.9 -> 2.3. Hard (c5_hard): follow .3 -> .5, slide-out 1.7 -> 2.0, LIFT .9/10 -> .8/14 (the old Normal forgiveness; Hard stays harder than Normal). Rival pace (b6_tune): old tracks Normal column x1.03, Hard x1.02.
  3. Landing rule: no automatic hill kicker within 120 m before an R<=60 bend (only Inaka + Coral Deep had one).
  4. Best times: `GP_REPRO` (9 tracks: lap time moved > 3 % at some difficulty; not Dakar, max +1.2 %). An old record keeps place/skill/trap; its time moves to `time1` on the next finish there and the new record carries `g:2`. The track card hides an old-shape best. Nothing is written on load.
- **Before -> after (kid driver, same seeds):** 

| pace (kid, old tracks mean) | spins/lap | walls/lap | wall incidents/lap | slowest corner mph | PASS vs new tracks (rule: <= 1.2 x ref + 0.15 / + 0.5) |
|---|---|---|---|---|---|
| Normal (x4/track) | 0.44 -> 0.05 | 2.49 -> 0.82 | 1.19 -> 0.44 | 87 -> 120 | 7/10 (misses: City 1.00, Desert 1.50, Coral Deep 3.00 walls/lap vs limit 0.85) |
| Hard (x2/track) | 0.60 -> 0.55 | 3.38 -> 3.15 | 1.57 -> 1.00 | 89 -> 115 | 1/10 (Hard is meant to stay harder) |
| Easy (x2/track) | 0.00 -> 0.00 | 0.25 -> 0.00 | 0.12 -> 0.00 | 109 -> 152 | 10/10 |

  Per-track rows, lap times (+1..+15 %) and radii: `corner/CORNERING.md` (normal/easy rows from snap A2, hard from A3 = same corner model; final rival pace in 126bff8 does not change the player's cornering). The same model also helped the new tracks (GP Circuit walls 3.88 -> 0.88 on Normal), which tightens the reference. Rival balance: see Open.
- **Rerun:** `cd ~/staging/gfgp-river-1216-tools; ./snap.sh NAME; ./matrix.sh NAME TAG; python3 cornering_md.py TAG` (writes corner/CORNERING.md); `python3 corner.py file.json --worst`; variants `variant.sh NAME patch.py [base]`; `python3 vartab.py`; re-profile `~/.hermes/hermes-agent/venv/bin/python3 tools/tracks/reprofile.py race3d.js tools/tracks/reprofile_1216.json OUT --patch c4_tracks.py`.

### Palm River Rush (boats)
- **Track** `river` "Palm River Rush": 4.11 km, 18 bends (R70-R160), one long lap (`lapK:0.5` -> Options 1/2/3 = 1/1/2 laps), `W:13`, flags `boat, noAir, noJet, noKick, noOnline, intl`, `hills:0.001` (flat water), no `j` tags, no megas. Route in `tools/tracks/routes.json` (`river`), designer closest pass 106 m. Zones: `rtown` (start/finish market town), `jungle`, `span` x2 (bridges), `mangrove`, `stilt` (Nsuo Landing), `lagoon` (wide water + buoys + islets), `rapids`.
- **Boats = your car's boat** (nothing new is saved, `P.gpCar` stays a car id): `GP_BOATS` (ember Ember Wave · tide Tide Skimmer = "vee" offshore deep-V, falcon Falcon Cat · formula Volta Cat = "cat" catamaran, kente Kente Star · shogun Shogun Jet = "jet" jet boat), `GP_BOAT_HULL`, `gpBoatFor(car)` (fallback formula). Drawn in code (`gpBuildBoat`: lofted hull + painted deck + cockpit + screen/canopy + engines + number roundels + foam + stern light; one merged vertex-coloured mesh ~5 draws a boat). The Blender boat models were NOT built (plan cut order); the procedural hulls are the shipped boats.
- **Handling** `GP_BOAT` (one object): `vk .72` (dial ~150 mph via `gpMphK`), `accK`, `brk .75` (`gpBrk()` replaces the brake scale everywhere, cars unchanged), `grip .92`, `resp 2.8` (steering response), `drift 1.35` (outward push), no spin-outs on Easy/Normal (`spin`), corner-follow `.7/.55/.35`, AUTO SLOW cue on Easy, `pitchM 11` grid rows, wave `hop` (visual heave every 60 m in lagoon + rapids, Normal/Hard scrub 0.8 %, never sets `air`), `gears`, camera `cam` (+ phone `tallBack/tallUp`). Every hook is gated on `C.boat` / `R3.boat`.
- **World** `gpRiverWorld` (theme `river`): water ribbon (`gpRiverWater`: standard material + tileable normal map, 2nd normal layer + flow + bank tint + foam line on High; single scrolling normal on Low; Lambert waves in Storybook), mud/sand/grass bank ribbons (stone quays in town), river bed + banks in `groundAt`, buoys, palms/broadleaf/mangroves/reeds in 300 m culled cells, market (stalls with kente/striped awnings + made-up name boards, umbrellas, painted canoes, jetties, houses, Ghana flags, bunting across the river), stilt village, lagoon islets, rapids rocks + white water, hop foam lines, two bridges (rope footbridge 7.5 m, stone arch 7.2 m) with `roofH` so the camera stays under the decks, chevron boards on the banks. Circuit furniture, road, verges, gates, speed trap and warning boards are off on the river.
- **FX** wake = the skid-quad pool as white foam (`gpWakeTrail`), spray = river splash particles (rooster tail, turn sheet, hop burst, bank scrape), boat pose (`gpBoatPose`: lean into the bend, bow lift, bob, hop heave).
- **UI** picker card first with `NEW · BOATS` + poster; showroom "Pick your boat" + boat chips `assets/cars3d/show/boat_<car>.webp` + boat on the turntable + "goes with your <car>"; finish panel "Change boat"; camera views chase/far only on the river.
- **Names (all made up):** Palm River Rush, Ember Wave, Tide Skimmer, Falcon Cat, Volta Cat, Kente Star, Shogun Jet, Nsuo Landing, stall boards = the City Chase shop names + Mama Esi Fish, Volta Fruit, River Kenkey.


### River sims / fps / checks
- Easy finishes **30/30** (kid / never-brakes / sloppy, 0 spins, 0 bank hits, 0 air, ~97 s): `sims/EASY_FINISH.md`. Normal decent mean place 3.33 (9 lead changes), Normal kid 3.83 with 0 spins / 0 bank hits, Easy sloppy podium 100 %, rival mistakes 1-8/race, 0 rival respawns, cars on 3 other tracks unaffected: `sims/FINAL.md` (snap A2). River Hard re-steered after FINAL.md: 0.97, 1.00 and 1.005 = Hard good wins 6/6; 1.01 (shipped in staging) = places 2-3 with 2-9 lead changes, 0 wins; 1.02 = places 2-5. The 20-50 % win band falls between steps of this knob.
- fps (WebKit iPad proxy 1180x820 DPR2): Low 75-76 median / 75 min at all 9 stops, 91-147 calls, 195-260k triangles; High 75-76 / 74-75; real-time Low lap slowest second 75. **No physical iPad tested.** `fps/FPS.md`.
- Browser checks on the preview (WebKit, muted, speech stubbed - 0 speech calls): `river_route_wk.js` phone/desk/landscape all OK; all 14 tracks start (`alltracks_wk.js`); saves (`saves_river_wk.js`: old save unchanged on load, river race adds race.river only, gpCar stays a car id, re-profiled City time -> time1 + g:2; the same save in the LIVE build 2f0fc63 starts with 5 rivals); Learning Zone build (`lz_river_wk.js`) river card first, 6 boats, back home. Node tests: test_gp_mode, carmap, gpn_names, music, chase, **tracks**, **river** all pass; check.py green.

### Open / honest gaps
- Cornering: City, Desert and Coral Deep still miss the "within 20 %" wall target on Normal (Coral Deep's dive/leap/animal sections are its point); Hard misses on spins. The kid sim is noisy (3-4 races a cell). Online rooms keep the old handling model.
- Rival balance after the gentler corners (old tracks, 1 race per track x2): Normal decent mean place 3.65 before -> 1.90 with the new model -> **3.30 after the x1.03 re-steer** (target 2.2-3.6). Hard good wins 8/10 -> **6/10 after x1.02** (target 20-50 %: still a little easy; next step x1.01-1.02 more on the Hard column with `tune2.py`). River Hard good: 0 wins at 1.01 (see above).
- Boats are drawn in code; the Blender boat models (plan T7) were cut. No physical iPad. Upgrade picker after a river podium still says "car" (upgrades belong to the car that becomes the boat).
- A bug existed in commits e9d260a..e627921 (no race could build) - fixed in f5cc5ab; ship the branch tip only.

**Status: NOT shipped.** Branch `gfgp-formula-1215` also carries the unshipped 1216-1322 (cornering, GP Circuit, Speedway) and 1216-1515 (City Chase, soundtrack) work. `sw.js` not bumped. No pushes. LZ and app must ship together (old-track shapes changed; online rooms sync by lap fraction).

## Job 1216-2102 · Palm River Rush: realistic boats + longer race (STAGING, NOT shipped)
Eb (2026-12-16 ~19:10, verbatim): "The boats are too cartoonish make it more realistic and the race is too short".
Evidence: `~/staging/gfgp-river2-1216-media` (RESULT.md index). Tools: `~/staging/gfgp-river2-1216-tools` (patches/ r1_route r2_bridges r3_zones r4_boats r5_motion r6_water r7_ui r8_tune = every race3d.js edit, `order.txt`; `replay_r.sh` rebuilds race3d.js byte-identically from local tag `pre-river2-1216` = 9626d20). Blender work dir, sim snapshots and the test Chrome profile live on `/Volumes/Crucial X9/archive/staging/gfgp-river2-1216-work` (internal disk was 95 % full).

### Before -> after
| | before (9626d20) | after |
|---|---|---|
| river lap | 4.11 km, 18 bends, 2 bridges | **8.44 km**, 29 bends (R70-R220), 5 bridges, one long lap (Options 1/2/3 = 1/1/2 laps) |
| Normal decent race | 86.2 s | **175.5 s (2.9 min)** |
| Normal kid race | 87.8 s | **178.8 s** |
| Easy kid race | 97.2 s | **200.0 s** |
| boats | drawn in code (loft + boxes + spheres) | Blender models, 5.2-10.1k triangles, 101-157 KB each (meshopt) |
| blind "toy 1 - realistic 10" (fresh reviewer, images only) | 2/10 | 6/10 |

### Boats (`GP_BOAT_GLB`, `gpLoadBoats`, `gpBuildBoat`; fallback `gpBuildBoatDrawn` = the old drawn boats, Storybook look + model not loaded)
- Built by `tools/cars3d/build_boats.py` (Blender 4.2, reuses build_fleet.py helpers via exec, game coords x left / y up / z bow, y=0 = waterline). End to end: `~/staging/gfgp-river2-1216-tools/make_boats.sh [ids]` (build -> `bake_light.py` vertex light -> `pack_all.sh` with node dir `~/staging/gfgp-formula-1215-tools/node` -> `check_glb.mjs` -> renders to media/boats/blender). Blender: `/Volumes/Crucial X9/archive/staging/tools-blender/Blender.app/Contents/MacOS/Blender` (the old `~/staging/tools-blender` path is gone).
- Families (details in media/design/BOAT_REF.md): **vee** Ember Wave / Tide Skimmer 8.2 x 2.4 m deep-V (chines, strakes, 2 steps, cockpit, wrap screen / canopy, 2 crew, twin outboards with gearcase + 3-blade prop, rails, tabs); **cat** Falcon Cat / Volta Cat 7.6 x 2.6 m tunnel catamaran (stepped sponsons, pod with fighter canopy; twin outboards / one big outboard + rear wing); **jet** Kente Star / Shogun Jet 7.0 x 2.5 m sport jet boat (framed wrap screen, 4 seats, radar / sport arch, swim platform, jet nozzle + bucket).
- Materials mapped by name in the game: paint (car colour, clear-coat), paint2, bottom, deck, carbon, chrome, glass, seat, engine, prop, helmet, suit, tail (stern light = brake light), band (swept stripes in paint2 + white pin line, kente cloth on Kente Star), decal (number roundel drawn in the game; glTF textures need `flipY=false`). All opaque boat materials are double-sided: a few hull patches come out of Blender facing inward (normal recalc next to zero-width cockpit faces) - three.js flips back-face normals so lighting is right. **No words or logos on any boat.**
- Contact sizes `GP_BOAT_HULL.*.S` = the model hulls (vee 8.2/2.4, cat 7.6/2.6, jet 7.0/2.5), grid `GP_BOAT.pitchM` 13, chase camera `GP_BOAT.cam` back 3.4 / up 1.0 (phone tall 6.4 / 2.3). Showroom turntable scales the model to ~5.8 m.
- Info line shows the real hull kind ("Offshore racer", "Race catamaran", "Sport jet boat"). Chips `assets/cars3d/show/boat_<id>.webp?v=2` re-rendered from the models (`boat_thumbs.js`, ROT=-0.5), poster `assets/tracks/posters/river.webp` + card `assets/tracks/river.webp` (?v=2 for the river only) = boats racing at the red truss bridge.

### Motion, wake, water (drawing only)
- `gpBoatPose`: model boats sit 0.1 m low at rest and lift ~0.3 m onto the plane, ride bow-up ~3.7 deg, bow hump while getting on the plane, per-hull lean (`boatLean` vee .26 / jet .22 / cat .10 rad), chine walk on the vee hulls at the top end.
- Wake: `GP_WAKE` + `gpWakeV` (stern sample every 2.5 m, 44 per boat, 24 on Low) + `gpWakeVDraw` = ONE dynamic mesh for all boats: two foam arms spreading ~11 deg each side, fading over 5 s, churned prop wash down the middle (2.4 s). Replaces the tyre-skid foam stripes on the river (drawn boats still use `gpWakeTrail`).
- Bow wave: `gpBoatBow` two curved spray sheets at the bow (player + rivals; rivals off on Low), flaring on the outside of a turn. Rooster tail from the model's prop points, carried along with the boat (`cf .86`). River spray pool `gpRiverSpray` (320 High / 140 Low) fades droplets within ~12 m of the camera (no big blurry dots).
- Boat effects use their own random stream `gpFxR` (not Math.random).
- Water (`gpRiverWater`, High): roughness .19, env .58, three ripple layers with distance fade, per-zone colour + chop (vertex colour + `aChop`: mangrove darker, gorge deep green, lake blue-green + calmer, rapids/falls pale + rougher). The planar mirror reflection from the plan was CUT (iPad cost + time) - reflections stay the sky env map + Fresnel of the standard material.

### Longer river (`routes.json` `river`; old 4.1 km route kept as `river_v1` in routes_src.json)
- 8,443 m, 29 bends R70-R220, designer closest pass 110 m, lake/lagoon >= 458 m from any other part of the river. Lap story: rtown start -> jungle -> **bridge 1** rope -> mangrove -> stilt (Nsuo Landing) -> lagoon -> **bridge 2** stone -> **gorge** (rock walls 12-22 m, boulders) -> **falls** (three falls on a 26 m wall, plunge pool foam, drifting foam, mist) -> **lake** (+45 m wide, buoys, islets with palms, canoes, 2 anchored boats, lighthouse) -> **bridge 3** steel truss -> **harbour "Ananse Wharf"** (quays 6 m further out, warehouses, timber crane, crates/barrels, moored boats, market stalls) -> mangrove -> **bridge 4** concrete beam -> jungle -> rapids + **bridge 5** iron railway viaduct -> rtown finish.
- Ground under the river is sized to the loop (`gpRiverGS`: 2*max extent + 700 m; every other track keeps 1700/170 exactly). `ridgeR` 1750, fog 170-1500.
- **Bridges** (`gpRiverBridgeSpec(kind,bw)` = the numbers the builder and `test_gp_river.js` share): every support below the deck at >= 16.05 m from the centre line (limit 14.4 + 1.2), 1 (rope, stone) or 2 (truss, beam, rail) supports each side standing in the water + more on the banks, cutwaters / foam rings at the waterline, deck clearance >= 6.6 m over the whole channel, camera roof `roofH` = `under`. Bank pushed out by `GP_RIVER.spanW` 5 m at every span. Driven proof `bridges_wk.js` (drives from the start line through the real gpUpdate, no teleport): all 5 bridges pass on phone + desktop (camera under the deck, boat inside the channel, race clock 34-167 s).

### Sims (muted headless Chrome, one race at a time per browser, max 2 browsers)
Full table: media `sims/FINAL.md` (+ `BEFORE.md`, `EASY_FINISH.md`). Final balance `GP_RIVK.river = [1.0, 0.995, 1.014]` (was 1.0/1.0/1.01; r8_tune).
- Easy: 30/30 finish, 0 spins, 0 bank hits, 0 air, ~195-201 s; kid + sloppy podium 85 %.
- Normal decent (0.995): mean place 2.62, wins 1/8, lead changes median 18; at 1.0 it was 0/8 wins. Normal kid: 0 spins, 0 bank hits, mean place 4.75 (4.0 on the short river).
- Hard good (1.014): wins 1/10, podium 80 %, mean 2.9 (before 3/10, 90 %, 1.9 = a bit harder now). 1.01 = 4/10 wins, 1.012 = 3/10 wins + 100 % podium.
- Pack very close: 1st-6th within ~0.5-1.0 s at the line. Rival mistakes ~10 a race on Normal (target 2-8: a little high). 0 rival respawns.
- Visual-only check: `sims/T6_VISUAL_ONLY.md` - identical-result proof not possible (repeat runs of ONE build differ); effects now use their own random stream `gpFxR`.

### Frame cost / fps
`fps/FPS.md` (`framecost.js`: capped fps + uncapped frame cost at the same kind of place, old vs new build). WebKit iPad proxy (1180x820 DPR2): 69-75 fps at every place after the start (start second 45-49 on both builds); frame cost 5.7-8.0 ms -> 6.4-8.6 ms (Low max 1.31x = MISS of the 1.25x budget, High max 1.23x PASS). Headless Chrome (DPR1): 2.6-4.8 -> 4.7-5.7 ms (max 1.79x vs budget 1.6 = MISS). Calls/triangles (incl. shadow pass) went up ~1.5x. **No physical iPad tested.**

### Checks
- Node: test_gp_river (route 8.3-8.6 km, 11 zones, 5 bridges >= 200 m, pier rule per kind, six models exist <= 350 KB, L:B 2.8-4.2, drawn fallback kept), test_gp_mode, carmap, gpn_names, music, chase, tracks; check.py green.
- Browser (WebKit, muted, speech stubbed): on the preview (39d4c82): `river_route_wk.js` phone / desktop / landscape 17/17 each (card "8.4 km" + NEW · BOATS + v2 poster, 6 boat chips, model boat on the turntable, race with 6 boats, V-wake running, no air, finish "Change boat", Lake Petal still 5 rivals); `bridges_wk.js` phone + desktop 5/5 bridges each; `alltracks_wk.js` all tracks start; `saves_river_wk.js` 12/12 (old save untouched on load, river adds race.river only, gpCar kept, same save starts with rivals in the app worktree build a10431a); `lz_river_wk.js` 5/5 (only page errors = the LZ greeting's own voice fetch blocked by CORS, nothing played); `music_wk.js` OK; `show_boat.js` phone + desktop (hull kinds, back to cars on a car track). 0 racer page errors, speech stubbed.

### Harnesses (all in `~/staging/gfgp-river2-1216-tools`, base URL = a server for `app/` e.g. `python3 -m http.server 10767 --bind 127.0.0.1 --directory app`)
`snap.sh NAME` (frozen copy for sims), `cell.sh` / `river2.sh SNAP TAG` / `river_md.py TAG` (sims -> FINAL.md + EASY_FINISH.md; env RIVK / PREJS hooks), `before.sh`, `bridges_wk.js base out dev`, `motion_wk.js base out dev`, `at_river.js base prefix fracs dev`, `framecost.js base off|auto out.json [chrome]`, `boat_thumbs.js` (ROT env), `poster.js`, `galleries.js`, `probe_wake.js`, `probe_mats.js`, `make_boats.sh`.

### Open / honest gaps
- Cut (plan cut order): planar mirror reflection on High (reflections = sky env map + Fresnel); concept pictures (Gemini image quota off, Codex usage limit until Dec 19); old-track Hard nudge T10 (not attempted).
- Frame cost over budget on Low (1.31x) and headless Chrome (1.79x); draw calls/triangles up ~1.5x. Next lever if a real iPad struggles: rival bow sheets off, wake 24 samples on High, fewer harbour/gorge props, rival LOD for crew/chrome.
- Blind realism score 6/10 (from 2/10): hulls still read smooth at phone size; boats are a bit shorter than real offshore racers (fit 6 abreast).
- Normal kid finishes 4.75 on average (4.0 before); rival mistakes ~10 a race on Normal.
- Same-seed "identical race" proof not possible (sim not repeatable run to run); see sims/T6_VISUAL_ONLY.md.
- No centre piers (would need new collision + rival avoidance). The river stays hidden from online rooms. Upgrade picker after a river podium still says "car".
- No physical iPad tested.

**Status: NOT shipped.** `sw.js` not bumped, no pushes. This branch also carries the unshipped 1216-1322, 1216-1515 and 1216-1532 work; they ship together.

## Job 1219-1955 · Frostline Pass: new snowy mountain track (STAGING, NOT shipped)
Eb: "make one of the tracks in the racing game similar to this game" (reference clip in `~/staging/gfgp-astro-ref/`). Our own art only, nothing copied.
Evidence: `~/staging/gfgp-frost-1219-media` (RESULT.md index). Tools: `~/staging/gfgp-frost-1219-tools` (patches/ f1_track f2_light f3_world (+ frost_world.js) f4_road f5_neon f7_bloom f9_ui f10_tune = every race3d.js edit, `order.txt`; `replay.sh` rebuilds race3d.js byte-identically from local tag `pre-frost-1219` = 86249ab). Design: `~/staging/design-inspo/20261219-200602/direction.md` (mock-ups failed on image quota), media `design/SOURCES.md` + `design/LOOK.md`.

### What it is
- `frost` "Frostline Pass", theme `frost`, 4.34 km, 14 bends R100-R240, 2 laps (Options 1/2/3 = 1/2/3), `W:8.5`, flags `intl noOnline noKick noJet overcast neon`, climbs to +26 m, two route jump crests (`j` 2.8 / 3.0) = the purple ramps, each with >= 150 m of straight after the lip. Zones lodge, pines, cut, cliff, arch, ridge, lake. Route in `tools/tracks/routes.json`, pinned in `segs_base.json` (`test_gp_tracks.js` NEW list).
- Light (`overcast`): no golden hour in Realistic, cool hemisphere, no sun disc/glare, no Realistic fog clamp, neutral-cool grade; no sun shafts / Cartoon motes. Snow ground (near-white detail map, blue-grey hollows, rock on steep slopes), pale far plane, white tyre spray.
- `gpFrostWorld` (next to gpInakaWorld): central massif + 20 far peaks in the haze (14 on Low), lumpy snow banks + slush replace the verge, rock walls (inside of cut/cliff, both sides round the arch), rock arch (inside clearance 15 m), steel guard rail with snow line on the valley side, yellow/black chevron barriers on the outside of every bend tighter than R190, yellow diamond bend signs 90 m and 45 m before each bend, orange-topped snow stakes, ~1000 snowy pines (520 on Low, no shadows) in 8 culled sectors, lodge (3 cabins, warm windows, "FROSTLINE LODGE" board), frozen lake. Circuit furniture (white rails, kerbs, flags, delineators) is stripped on this track as on Dakar/river; gantry is slate/ice blue, "FROSTLINE PASS".
- Boost pads: `GP_PAD` {burst 1.5 s, x1.10 = the BOOST speed, 5.2 x 10 m}, `gpPadPlan(C)` (pure, rules: straight, >=150 m from start, on the road, not in a 140 m landing zone, >=120 m apart), `gpPadsBuild`, `gpPadsUpdate` (any car on the ground, player + rivals; player gets "BOOST PAD!" + GPA "boost"; BOOST charge untouched; the BOOST button still works during a pad burst). 7 pads from `C.pads`. Every other track: `gpPadPlan` = [].
- Ramp skins: translucent ribbed purple deck + violet fins + bright lip over each jump crest (visual only, physics = the existing jump code). Road glow strips (cyan after pads, violet before ramps) on High only.
- `neon`: hot pink boost flames (normal blending so they stay pink over snow), pink rival boost trails, pink/violet boost speed lines; Low draws 12 base lines (not 26); reduced motion = no boost lines. Glow (bloom) on this track weights saturated colour, so only the neon glows, not snow/sky (`uNeon`, 0 elsewhere = old maths).
- Snow: one Points cloud wrapped round the camera in the shader. Flakes: High 900, auto step-down 450, Low 220, reduced motion 140 (half speed), Storybook 150. Hidden in cockpit view. Road paint: dark wet asphalt, double yellow centre, pale edges, slush; wetter/shinier on High.
- UI: picker card first, tag `NEW · SNOW`, poster + card from the game (`poster2.js`), loading line "Heading up the mountain…". `GP_RIVK.frost = [1.0, 1.025, 1.03]`.

### Checks (all muted, speech stubbed, max 2 browsers)
- Node: test_gp_frost (new, 40+ asserts) + every old test green; check.py ALL CHECKS PASSED; index.html differs from 86249ab only by the inlined racer; sw `learning-zone-v122`.
- Guard frames: gpcircuit, tokyo, inaka, river, city (Realistic) + gpcircuit/tokyo (Cartoon) render pixel-identical before/after (max diff 10 on 4 pixels = anti-aliasing).
- Browser: pads_wk (driven, phone + desk) all OK; frost_route_wk phone / desk / landscape / iPad 15/15 each; alltracks_wk 15 tracks OK; saves_frost_wk 11/11 (old save untouched on load, frost adds race.frost only, live build 2f0fc63 ignores frost and races with 5 rivals); lz_frost_wk 5/5 (only errors = the LZ greeting's voice fetch blocked by CORS); snow_wk counts; preview_wk on the Tailscale link phone + desk.
- Sims (`sims/FINAL.md`): Easy 30/30 finished, 0 spins, 0 wall hits, all wins; Normal decent mean 2.88 (1/8 wins), Normal kid 3.25 (0 spins, 0 walls); Hard good 3/10 wins; 0 rival respawns; air only at the 2 ramps; pads ~12 a race for the player, ~9.5 for each rival. Lap ~66 s on Normal (2-lap race 2.2 min). Regression gpcircuit/tokyo/river same places/times within noise.
- FPS (`fps/FPS.md`, WebKit iPad proxy 1180x820 DPR 2): Low 75-77 median / 75 min at 8 stops, whole real-time race on Low median 75, slowest second 75; High median 75, slowest 74, never stepped down. Frame cost 1.01x GP Circuit (worst stop 1.07x). **No physical iPad tested.**

### Open / honest gaps
- No planar mirror reflections (sky sheen + glow strips instead); the cliff drop / valley terrain was cut (rail + open view instead); no tyre snow spray particles; reference-style pink ramps at dusk not done (purple only). The plan's absolute 260 calls / 300k triangle budget is not met as a number, but measured the same way Frostline equals GP Circuit (which holds 75 fps).
- Lap is 66 s, shorter than the plan's 80-100 s guess (plenty of race at 2 laps; lengthen the route if Eb wants longer).
- Hard win rate 3/10 sits at the low-middle of the band; sims are noisy (1.025/1.03 trial gave 3/8 Normal wins, final run 1/8).

**Status: NOT shipped.** Branch also carries the unshipped 1216 work (cornering, GP Circuit, Speedway, City Chase + soundtrack, Palm River Rush). Preview: `http://100.67.118.60:10768/` (`~/staging/gp-visual/standalone-frost`).

## Job 1220-1212 · Real World (open city) Phase 1 (STAGING, NOT shipped)
Eb: "a whole world ... drive an SUV through a city like a regular car but up to 250 mph ... switch cars ... get out and walk around ... called Real World".
Branch `gfgp-realworld` (from 0a8bdb6, local tag `pre-realworld-1220`), worktree `~/staging/gfgp-realworld`. App shell branch `gfgp-realworld` in `~/staging/gfgp-realworld-app` (from a10431a).
Evidence `~/staging/gfgp-realworld-media` (RESULT.md index). Tools `~/staging/gfgp-realworld-tools` (README.md). Preview `http://100.67.118.60:10769/` (`~/staging/gp-visual/standalone-realworld`, keep-alive `preview_keepalive.sh`).

### What it is
- A new menu entry "Real World" (track picker card above "Race a friend", a showroom top-bar button, a third title button in the app). It is its own small engine, loaded only when opened: `assets/realworld/rw_sim.js` (pure sim, Node-testable), `rw_map.js` (data, generated), `rw_ui.js` (HUD/sheets/map UI, every word in `RW_TEXT`), `rw.js` (renderer, loop, models), `districts/*.js`.
- race3d.js changes = 5 additive hunks from `patches/w1_entry.py` (GP_RW + gpRealWorld, the gpStop hook, the picker card, the showroom button, entry CSS). `replay.sh` rebuilds race3d.js byte-identically from `pre-realworld-1220`.
- **Fable City**: 3.4 x 2.8 km, true scale (mph = m/s x 2.237, honest dial). Ring Road 10.1 km (3 lanes each way, concrete median, two beam bridges), 13 x 13 grid with 4 arterials (Kora Avenue, Fable Bay Boulevard, Cloudcrest Road, Lake Petal Street), the diagonal Lantern Way, Harbour Walk Drive, Kora Bridge (suspension, deck arches to +6 m). 180 nodes, 332 road edges, 647 buildings, 14 traffic signals in the sim.
- **Districts** (`RW_MAP.districts`, one file each, loaded at 700 m / Low 450 m, built in <= 4 ms slices, hidden past 780 m, freed 20 s after 1.5 km): Skyline District (Fable Tower 320 m, City Hall + dome + fountain, clock tower), Lantern Quarter (shop fronts with the checked GP_SHOPS names in one atlas, roof tanks, Grand Fable Stadium), Wise Lion Park (lake, paths, bandstand, Wise Lion statue, gate), Harbour Walk (boardwalk, quays, Kora Bridge, big wheel turning 1 rev/90 s, lighthouse, boats, pavilions), Ring Road (median, river bridges, lights, 4 overhead signs).
- **Buildings**: one merged mesh per district with a procedural facade shader (5 styles: glass, stone, brick, concrete bands, dark glass; window grid fades with distance) - the same mesh near and far, so buildings never pop in. Furniture (trees, lamps, benches, bins) = global instanced pools refreshed in a 650 m window (Low 420 m).
- **Cars** (`RWS.RW_CARS`, NOT in GP_CARS): Baobab Trail SUV (new Blender model `assets/cars3d/suv.glb` 287 KB, `tools/cars3d/build_fleet.py` `car_suv`, chip `show/suv.webp`; `GP_GLB.suv` is only set after Real World loads), Rosso Falcon, Shogun GT, Black Star Kente. Accel a = a0 (1 - (v/1.02 top)^6): SUV 0-60 5.4 s, 250 mph after ~30 s / ~1.6 km from a Ring Road corner. Brakes 1.1 g, steering lock falls with speed, grip 1.45 g in town -> 1.05 g at speed (understeer, never spins), reverse = hold Brake at a stop (15 mph max).
- **Traffic**: lane graph from the map (820 lanes, 1994 junction connectors with conflict sets), IDM car-following, first-come junction reservations + signals, random turns; city 25-35 mph, Ring Road 55-65 mph in the two right lanes (left lane left for the player). Side roads wait at Ring Road junctions while the player comes fast. Pools High 36 / Low 16, spawned 110-330 m away, mostly toward the player, never in view closer than 300 m (180 m on the Ring Road at speed). Drawn from traffic.glb like gpTrafficBuild, with renormalised normals (see gaps).
- **On foot**: Get out (under 3 mph, kerb side) -> a little rigged kid in an orange racing jacket, drag stick / WASD, Run, camera drag; Get in within 4.5 m; "Bring my car here" from the map when the car is > 150 m away. Walkers (14 / 6) step aside, can't be hit (no collider + backstops).
- **Map**: full-screen map drawn from RW_MAP, 6 places, pin card "Go there" (fade, teleport into the right lane, clears traffic within 80 m); a places row (phone shows labels only on the selected pin); heading-up minimap.
- (The optional 250-mph Street race built in this job was removed in job 1220-1355: Eb meant "cars drive at regular speeds".)
- **Save**: one optional field `P.rw = {v, car, x, z, yaw, seen}` written only on a player action (car pick, Go there, coach marks done, leaving). A `race` field from an old preview save is ignored. Older builds ignore it (tested).

### Levers
`RWS.RW_CARS` (top, a0, grip, roll, camera), `gripG`/`steerLock` (handling), `trafficInit({n})` + spawn radii in `trafficSpawn`, `vDesired` (traffic speeds), `districtTick` LOAD/HIDE/FREE, furniture radius in `refreshFurniture`, `stepDown` (auto quality), `LOOK` (sky/sun/colours), `RW_TEXT` (all words).

### Add a district (5 steps)
1. In `tools/realworld/gen_map.py` add its roads (`road_specs`), its rects to `DISTRICTS`, reserved areas and any landmark colliders (`landmark_statics`).
2. `python3 tools/realworld/gen_map.py --png map.png` (writes rw_map.js; buildings are placed by the lot generator).
3. Write `assets/realworld/districts/<id>.js`: `RW.registerDistrict({id, name, *build(K){... K.box/cyl/cone/seg/board/atlas ... yield; ... K.flush(true);}, tick(group,S,dt){}})`.
4. `node test_gp_realworld.js` (map connectivity, lanes clear of colliders, district files, banned words).
5. `tools/build_standalone.sh <app>` and run `rw_tour_wk.js` + `rw_feat_wk.js`.

### Checks (all muted WebKit, speech stubbed, one browser at a time)
- Node: `test_gp_realworld.js` 122/122 (map, driving numbers, collisions, 10k random steps, traffic lanes/speeds/overlaps/signals/determinism, walker + pedestrians never hit, district files, banned words, no network calls); every old `test_gp_*` green; `check.py` ALL CHECKS PASSED (sw `learning-zone-v123`). `test_rebound_rescue.js` fails the same way at 0a8bdb6 (lesson test, not this job).
- Browser: `rw_feat_wk.js` on the Tailscale preview phone 26/26 + phone landscape 27/27 + desktop 27/27 (real taps: coach marks, Gas/steer/Brake, Get out refused at speed, walk by stick + keys, wall, Get in, 3 car swaps, map + Go there, minimap, 250 mph, Leave, then a normal 5-rival race; the 1212 run also had a Street race lap, since removed); `rw_traffic_wk.js` 7/7; `rw_tour_wk.js` 11 stops x 2 devices, 0 errors; `rw_regress_wk.js` 11/11 (save gets only `rw`, after Real World two tracks race normally, the pre-Real-World build reads the save and races, LZ card works and LZ home stops RW within 1 s); `alltracks_wk.js` 15/15; guard frames gpcircuit/inaka/river/city/frost identical (max diff 0-1), tokyo within its own run-to-run noise.
- FPS (`media/fps/FPS.md`, WebKit 1180x820 DPR 2): Low and High 60-61 fps (display cap) at all 8 stops; Low 96-142 calls / 241-282k tris, High 100-135 calls / 330-438k; 3-min Low drive slowest second 55, 2 frames > 33 ms. **No real iPad tested.**

### Open / honest gaps
- Turn indicators are not drawn (traffic lights are drawn since job 1220-1355); no parked cars; light props don't knock over; boats don't bob.
- The racer's `gpMerge` divides quantised normals a second time, which is why the race tracks' traffic looks almost black. Real World renormalises after the merge; race3d.js was not touched (fixing it changes the old tracks' look - its own job).
- Walker safety leans on backstops (step-back 77 times in a 120 s worst-case crossing test; pedestrian push 1 time in 60 s on a sidewalk at 40 mph) - nobody is ever touched, but turning cars come close.
- "Shogun GT" (existing car) looks close to a well-known Japanese GT and "Black Star Kente" echoes Ghana's team nickname - both pre-existing game cars, flagged by the blind review, not changed here.
- Kerbs are visual only (the car and walker stay at road height). No elevation except Kora Bridge. The SUV is a Phase 1 Blender model (hood a little lumpy).

**Status: NOT shipped.** Also carries all unshipped 1216-1219 work on this branch.

## Job 1220-1355 · Street race removed, traffic lights drawn (STAGING, NOT shipped)

Eb (2026-12-20): "I mean cars drive at regular speeds". Traffic was already at city/highway speeds; the optional 250-mph Street race (job 1220-1212's reading of the earlier brief) is gone. Only the player's car reaches 250 mph.

### Removed
- Map: the "Street race" pin (`kind:"race"`) and the "Race arch" landmark + its 2 leg colliders (`tools/realworld/gen_map.py`, regenerated `rw_map.js`: 13 pois, 1777 statics; every other key byte-equal).
- Sim: `raceInit/racePose/raceStep/plLane/racePlace`; `ringLoop` slimmed to `{P,len}` (kept: Ring Road district bridges/lights/signs + the length test), `ringProject` kept.
- UI: race words in `RW_TEXT`, `ORD`, race CSS, `#rwRace/#rwCount`, arch trigger, race pin/place styling, map/Get out/district-chip race guards, rival minimap dots, the whole race block. Engine: race draw/bump/step hooks, `__rw.race`. District: arch, "STREET RACE" boards, chequered strip.
- An old save's `P.rw.race` is ignored (no migration; regress case D).

### Traffic lights (drawn)
- `RWS.sigPhase(W,N)` -> `{ns,ew}` in `g/y/r`; amber = last 2 s of the existing go window, so traffic behaviour is unchanged (`sigGreen` untouched; a test proves they agree on every connector).
- `W.sigHeads` (56 = 14 signals x 4 approaches, built in `world()` after the furniture): far-side mast arm over the approach's lanes, pole on the far-right sidewalk corner (pole collider r 0.22 like street lamps), lenses face the approaching driver, stop line data.
- `buildSignals(S)` / `placeSignals(S)` in rw.js: 3 draw calls (merged poles/arms/housings/hoods, merged stop lines, one InstancedMesh of 336 lamps - 168 on Low, where the low pole-level heads are skipped). Lamp colours from the design-inspo palette (#ff3b30 / #ffcc00 / #34c759), unlit x0.12, `toneMapped=false`, `icol()` before the first draw. Per frame: 14 phase comparisons, colours only written on change.
- Test hooks: `__rw.signals`, `__rw.sigSlots(node,ns)`, `__rw.project(x,y,z)`.

### Checks (job 1220-1355)
- Node: `test_gp_realworld.js` **129/129** (groups map drive collide traffic peds walker norace signals districts text; new: no race pin/arch, no race code/words in any realworld file, every traffic car at every step <= 38.5 mph city / <= 68 Ring Road / <= 68 with the player at 250 (measured 33.3 / 62.4 / 63.3), 56 heads, phases vs sigGreen, 8 s green + 2 s amber, poles >= 2.8 m from every lane/turn path). Traffic fingerprint (`traffic_fp.js`) identical before / after removal / after lights. Every `test_gp_*` + `test_gpn_names` green; `check.py` ALL CHECKS PASSED; race3d.js, index.html, sw.js byte-identical to cf86ad4 (`learning-zone-v123`).
- Browser (preview, muted WebKit): `rw_feat_wk.js` phone 28/28 (re-run at the end, see media RESULT), landscape 29/29, desktop 29/29: 6 places + no race on the map, drive past the old arch spot -> no prompt/HUD/code, traffic max while the player does 250 = 61.6-63.7 mph Ring Road / 31.2-32.4 city, 56 heads, facing lamp red then green by pixel check, no north-south car enters on red (3-6 entries over 3 cycles, 0 on red). `rw_tour_wk.js` 12 stops x 2, 0 errors. `rw_regress_wk.js` 13/13 (+ D old race save). `alltracks_wk.js` 15/15 tracks, 6 cars each. Guard frames gpcircuit/frost/river max diff 1 vs the 1212 frames.
- `rw_traffic_wk.js` 6/7 desk + phone: ">= 6 distinct cars pass the crossing in 40 s" saw 2-5. The untouched pre-job build scores 3-5 on the same check (traffic sim fingerprint identical) - a flaky pre-existing threshold (random seed per launch), not a regression.
- FPS (`rw_fps.js off`, local server, same machine): 60-61 fps min at all 8 stops, tick 0.7-3.1 ms (old build 1.8-3.3 ms), +3-5k triangles, draw calls within run-to-run noise.

### Evidence + rollback
- `~/staging/gfgp-realworld-media/1355/RESULT.md` (shots, regress, design SOURCES.md). Design Step 0: `~/staging/design-inspo/20261220-140228/` (direction.md only, mockups failed: Gemini image quota 429).
- Local tags `pre-norace-1355` (LZ cf86ad4, app 75d12cf). Lights only: revert the lights commit and rebuild.
- Open: turn indicators, parked cars, no real iPad tested, the racer's black-traffic normals (race3d.js, own job).


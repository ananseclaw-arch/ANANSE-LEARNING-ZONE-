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

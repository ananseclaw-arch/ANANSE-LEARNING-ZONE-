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
- Driving + fps + touch sizes: `TRACK=coast TOUCH=1 python3 ~/staging/gfgp-astra-1212-tools/drive.py <repo> <outdir> falcon`
  (prints fps, draw calls, a 12000-step sim lap: done/laps/minSpeed/maxRoll/wall/drift; shots race.jpg + phone844/390/1180.jpg).
- Headless swiftshader runs ~3-6 fps; compare fps to the baseline measured the same way (fbase), not to 60.

## Passes
| pass | who | commit | what | rating vs ref |
|---|---|---|---|---|
| 1 | astra (high) | 7a8457d | falcon tail-light panel + quad exhausts, tyre grooves, sun cast shadow, warm paint rim, lower chase cam | CAR 7, LIGHT 5.5, HANDLING n/a, TRACKSIDE 3 |

Media: baseline `~/staging/gfgp-astra-1212-media/fbase` + `baseline/`, pass 1 `f1/`.

## Numbered must-fix list (next pass takes item 1 only, small passes)
1. HANDLING FEEL: visible body lean in corners + brake dive + gas squat from the chase cam; tyre smoke plumes + dark skid
   marks while drifting; chase cam that trails on turn-in then catches up; FOV kick + subtle edge speed streaks at
   speed. Steering stays smooth/kid-forgiving; drive.py sim lap must still finish (done:true).
2. OTHER CARS finish (arrow, comet, kei, ridge, bike…): tail lights that brighten on brake, tyre/wheel finish, warm rim
   light, like falcon — no extra draw calls per car.
3. LIGHT: golden low sun on every track grade: long tree/hill shadows across the road, warm glare toward the sun,
   warm haze gradient to the horizon, cloud-lit sky; grass warm golden not flat green.
4. TRACKSIDE coast (TRACK=coast "Coast Road", also accra/tokyo seaside): visible sea with sun glitter on one side,
   rocky cliffs/hills the road hugs, stone-pine + cypress + flowering bushes (instanced), steel guard rail + low stone
   wall, warm haze on far hills. Coast's dirt-lot/hay-bale section reads as a farm, not the reference. No new track ids.
5. Final: JS errors none, fps vs baseline, phone 390x844 + 844x390 shots without HUD overlap, inline_lessons.py.

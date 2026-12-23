# Fable City, real look: where everything comes from (job 1223-0821-fcad)

## Shipped files in assets/realworld/city/
| What | Made from | Licence |
|---|---|---|
| sky.webp, env.rgbe | Poly Haven `sunflowers_puresky` (1K HDR + tonemapped photo). Skyline blocks in env.rgbe are our own shader | CC0 |
| roadA, roadB | Poly Haven `asphalt_02`, `asphalt_04`, `clean_asphalt`; patches, cracks and wear are our own code | CC0 / own |
| walk, plaza | Poly Haven `concrete_wall_008`, `granite_tile_04`; slab joints own | CC0 / own |
| brick, conc, panel, stone, tan, white, glassA, glassB fronts | Poly Haven `red_brick`, `red_brick_03`, `factory_brick`, `beige_wall_001`, `white_stucco`, `concrete_wall_008`; windows, ledges, frames drawn by facades.py | CC0 / own |
| street (shopfronts, doors, signs) | drawn by street.py over the same scans. Shop names are invented generic words | CC0 / own |
| grass | Poly Haven `leafy_grass` | CC0 |
| bark | Poly Haven `bark_platanus` | CC0 |
| leaf | Poly Haven leaf cards from `island_tree_01`, `jacaranda_tree`; tree shapes own (trees.py) | CC0 / own |
| veh, kit.bin, kit.json | traffic cars, street furniture, people: own geometry from vehicles.py, props.py, trees.py | own |
| lots.json, shade.png, open.png | computed from our own map by world.py | own |
| basis_transcoder.js / .wasm | Binomial Basis Universal, taken from the three.js r160 package | Apache-2.0 (basis), MIT (three.js) |
| the six player cars | already in the racing game, unchanged | own |

Poly Haven licence: CC0, https://polyhaven.com/license . Notices for the transcoder: THIRD_PARTY.txt in the same folder.
No code, model or picture was copied from Strada, the rewind02 game, Aurora 5 Atelier or Spline-Rush. No real brand, badge, plate or shop name.

## Idea -> source
| Idea in our city | Where it came from |
|---|---|
| Scanned asphalt broken up at two scales, distance haze tinted by the sky | read in Strada (github.com/Leonxlnx/Strada, MIT); written again for three r128 |
| Buildings made from a small kit of reusable fronts, varied per lot | rewind02 picture (idea only; no police or crime content) |
| CC0 photo sky and scans kept inside a size budget | Aurora 5 Atelier description in the job brief (page not opened) |
| Clear-coat reflections, darker skyline in the reflection | tobi.jpg picture in inspo/ |
| Detail steps down by itself on a slow device | Spline-Rush quality tiers, read in its source |
| Rooms behind the window glass | known technique (interior mapping), own shader |
The design folder's direction.md was read. It mostly talks about HUD cards and fonts; the HUD was left alone because the request was about the 3D world.
No inspiration-gallery page is claimed as a source.

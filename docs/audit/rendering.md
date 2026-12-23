# Audit: rendering

## Leave alone

- The light pass in gfx/gpu.ts: sphere-traced wall shadows, occluder shadows, HDR rolloff and shock bending. Add inputs to it, do not rebuild it.
- The worker pipeline for the ground (gfx/crew.ts, groundworker.ts, plan in renderer.ts) with rough pieces fading into fine ones.
- The rule that painted sprites live in main-memory canvases (gfx/surface.ts, pen); it prevents stalls when reading pictures back.
- All shaders compiling at load, and the handling of lost contexts and software renderers.
- The regions of the open world, their colours, trees and laid pictures. They are the yardstick the city of a run should reach.
- Building fronts, roofs, shop windows and awnings in gfx/city.ts, and the Blender street props.
- The Blender effect sheets cut into hard colour bands, the pixel beams and the simulated fire ring (gfx/fxsheet.ts, beams.ts, firering.ts): bold and crisp as the owner wants.
- The draw order of a fight: blasts after the light at full brightness, the own Stray once more on top with an outline, texts that claim their space.
- The dressing of the Depths (gfx/divedress.ts); use it as the pattern for the city.
- The per-frame draw lists and three uploads per frame. They create some garbage, but the measured middle frame is 4.2 ms, so rewriting them would bring risk and no visible gain.
- The boss Silverback and all attack sizes, timings and numbers.
- world/map.ts generateCity: any change to its order of random numbers breaks saved nights and replays, so every visual fix belongs in the view.

## Findings

### R1. The start plaza is lit by lanterns that do not exist, and all of them blink like broken tubes
kind bug, player value 5/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: src/night/world/map.ts:356 says 'Paper lantern strings across market plazas', but lines 362-363 only push lights (r 40, #ff9f7a or #ffd27a, flicker) every 6 tiles; no lantern is placed. src/night/game/render.ts:1057-1058 drops every light with a flicker value to 35 % whenever sin(t*13+..) > 0.6, about twice a second for about 30 % of the time. In depths.jpg a regular row of warm and red pools lies along the top and bottom of the plaza with nothing above them. The sprite lantern_string (gfx/props.ts:255, atlas with 5 variants) is used only in world/hub.ts:110.

Proposal: In the run view, collect the plaza lights once at map load (lights with flicker, r 40 and one of the two lantern colours) and draw a lantern string sprite above each, with a post at both ends of the row and a cable between them, swaying 1-2 px with the wind. Draw them after the bodies so the player walks under them, and fade a string to 40 % when the player is behind it. Replace the hard blink with a slow breathing (a 0.88 to 1), and let only about one light in eight stutter now and then. Do not add map props and do not touch the rng; the lights stay where they are.

Files: src/night/game/render.ts, src/night/gfx/props.ts, src/night/gfx/streetprops.ts

Check: Start any run and take pictures at the top and bottom edge of the start plaza: every warm pool has a lantern above it. Record 5 seconds and check that at most a few lights stutter. Replay and map tests stay green because map.ts is unchanged.

### R2. City ground carries nothing but weeds: add litter and traces of use
kind look, player value 5/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: src/night/gfx/dressing.ts:116-123: for Sidewalk, Plaza, Alley, Yard and Quay the only thing painted is a weed in a joint (chance 0.1 to 0.3, times 0.7 away from walls); Road gets only a manhole. Grass, sand, snow, litter, path and soil each have several kinds of small things in the same function. boss-mothmother.jpg and cards.jpg show a screen-wide floor with green specks, world-woods.jpg shows the difference.

Proposal: Extend this branch with small painted things chosen by tile hash, no map rng. All paving: crushed cans, bottle caps, cigarette ends, leaflets, newspaper pages, chewing-gum spots, patched stones, small drains. Market: spilled fruit, straw, paper bags and rope ends within 3 tiles of stalls. Neon: wet flyers, glow sticks, cable runs taped to the floor. Spillway: rust runs, slime trails, hoses. Train Yard: oil, bolts, tyre marks, coal dust. Park: leaves, chalk paws, hopscotch. Use low-frequency noise so it gathers at kerbs, walls and stalls and leaves open middles calm. Keep it below pickup brightness and without outline, so nobody mistakes it for loot. Add tyre marks and paint wear to Road.

Files: src/night/gfx/dressing.ts

Check: Compare pictures of all five districts at the same seed before and after. Ask of each picture whether a pickup is still found at a glance. Watch chunk paint time in the worker: it should not grow by more than about 10 %.

### R3. Real puddles and wet stone instead of the stamped triangle of bars
kind look, player value 5/5, effort L, risk medium, touches the simulation: False, certain: True

Evidence: src/night/gfx/weather.ts:39-57 draws a 6 px glow and six 1 px bars below every light on any wet-type tile, whether or not a puddle is there, also under a clear sky (k 0.45). Puddles in src/night/gfx/city.ts:274-278 and 311-312 are only a static sky tint. The identical inverted triangle is visible under every stall in boss-mothmother.jpg and cards.jpg and in world-market.jpg. Nothing else (signs, fire, blasts, bodies) is mirrored.

Proposal: Let the chunk painter return a wet mask next to the emit layer it already returns: 1 in puddles, 0.25-0.5 in joints and low spots, scaled by the weather of the night. In the mix pass, for wet pixels, sample the lit picture above (step upward until the ground under a body or wall is found, at most about 40 steps, and mirror there), shift it by a small ripple in whole pixels, darken and tint it. Add a vertical streak of each light only where the mask is wet. Rain drops open rings in the puddles. Neon, fire rings, bosses and blasts then lie in the street by themselves. The simple light keeps today's bars, but clipped to the mask.

Files: src/night/gfx/city.ts, src/night/gfx/groundworker.ts, src/night/gfx/crew.ts, src/night/gfx/renderer.ts, src/night/gfx/gpu.ts, src/night/gfx/weather.ts

Check: Same seed with rain, mist and clear sky: puddles show the stall awnings, lamps and the fire ring upside down in crisp pixels, dry stone shows none. Compare the late-fight frame time before and after; the middle frame should stay under about 5 ms. Check the simple-light setting too.

### R4. Attack warnings are dimmed by the night and drawn as smooth thin vectors
kind feel, player value 5/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: src/night/game/render.ts:712-738 paints telegraph circles and lanes (alpha 0.18, 0.45, 0.9, one anti-aliased ellipse stroke) before r.under() at 806 and before r.lighting at 1112, so the ambient of about 40 % multiplies them. In run-mid.jpg the circles farther from the player's light are clearly darker than the near ones. The van circle at 700-709 has the same soft stroke (boss-mothmother.jpg, bottom left). Blasts are drawn after the light and stay bright.

Proposal: Keep the soft fill in the ground layer and draw the warning itself again after the lighting: a 2 px stepped pixel ring (pixEllipse or pixelRing exist) in the telegraph's colour with a dark 1 px outer line, plus the growing edge as a second pixel ring that turns white in the last 20 % of the time. Lanes get two bright pixel edges and marching arrow marks in the direction of the charge. Mask the ring where a body stands in front, or keep it thin enough to lie over feet. Radius, colour, timing and damage stay exactly as they are.

Files: src/night/game/render.ts, src/night/gfx/fxbook.ts

Check: Picture of each boss in wind-up at the edge of the screen: the ring is as bright there as next to the player. Zoom in: no half-transparent edge pixels. Run a wave 10 fight and see that rings do not cover the own Stray.

### R5. A boss entrance paints and reads back up to 32 poses in one frame
kind performance, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: src/night/main.ts:835-846 playArt asks for 8 looks into each of 4 animations at once (rig.frame paints or cuts a pose on first use), then artBox (803-810) creates a canvas and calls getImageData for each and scans every pixel. While the cut-in runs, each new pose is also cut and PNG-encoded with toDataURL (812-813, 853). 861-870 does the same for phase 2 at half health. In the fight, render.ts:1784 paints rig.frame and rig.flash together, so the white flash copy is built for every pose even when nobody hits. A search for warm or preload found no pre-painting of bosses. Read in code; that this is the measured 233 ms frame is very likely but was not profiled.

Proposal: Pre-paint: as soon as the next boss is known (the wave before), paint its poses in slices of 2-3 ms per frame, idle and entrance first, then the attacks; do the phase 2 rig during phase 1. The pattern exists as warmFigure in gfx/walker.ts. Compute the reach box once per rig inside that work and keep it. Show the cut-in on a canvas element with drawImage instead of an img with toDataURL. Return the flash picture lazily, only while the boss is flashing.

Files: src/night/main.ts, src/night/gfx/bossrig.ts, src/night/gfx/bossatlas.ts, src/night/gfx/enemies.ts, src/night/game/render.ts

Check: Log the longest frame from 1 s before to 4 s after each boss entrance and each phase change, for all bosses, with a cold cache. Goal: none above 33 ms. Compare the cut-in pictures before and after: same box, no jump between poses.

### R6. Big sword sweeps bake six huge pictures per direction and never free them
kind performance, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: src/night/gfx/fxbook.ts:412-441 sweepFx bakes 6 square frames of R*2+6 px at once per colour, radius, arc and one of 32 directions; the cache at line 50 is never trimmed. The evolved katana (src/night/game/skills.ts:2438-2445) pushes size 170*area every 0.9 s or faster, aimed at the nearest enemy. render.ts:1195 multiplies by 0.95, so the radius bucket is 180, or 240 with more area. Calculated from the code: about 0.8 to 1.4 million pixels painted in one frame for each new direction, 3.2 to 5.7 MB each, and 200 to 360 MB when both arcs have been seen in all 32 directions. Matador (2371) and the slash at skills.ts:95 add more. The cost is certain; that it causes the measured 33 ms late-fight frames is suspected.

Proposal: Bake only 8 directions and draw the other 24 by exact quarter turns of the canvas, which lose no pixel on a square picture. Crop each frame to its painted box. Bake frame by frame when it is first shown instead of six at once. For a full circle use one bake with 4 turns. Add a size-limited cache that drops the least recently used entry (about 60 MB).

Files: src/night/gfx/fxbook.ts, src/night/game/render.ts

Check: A scripted night with the evolved katana for 3 minutes, aiming all around: count baked bytes before and after and log the longest frame. Compare pictures of 32 directions: same look as before.

### R7. The five districts of a run look almost the same
kind look, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: src/night/game/render.ts:94: the ambients are #626a98, #58608e, #5a6a8a, #56708e, #66658a, all blue-grey and only about 14 steps apart per channel. Line 1112 takes the value of the current district directly, so there is no blend at a border. src/night/gfx/gpu.ts:69 grades every place with the same fixed numbers. In world-heights.jpg and world-woods.jpg each region has a colour of its own at first sight.

Proposal: Give each district a clear night colour at the same brightness as today: Market amber-brown shadows, Neon violet and cyan, Park deep green-blue, Spillway teal-green, Train Yard rust and steel. Blend ambient over about 1.5 s when the district changes. Pass three uniforms to the END shader (shadow tint, light tint, saturation) per district and weather, for example more contrast and cooler lights in rain. Keep the mean luminance within a few percent so readability and difficulty do not change.

Files: src/night/game/render.ts, src/night/gfx/gpu.ts

Check: One picture per district at the same seed side by side: a viewer can name the district without reading the label. Measure mean brightness of the pictures before and after. Walk over a border: no jump in colour.

### R8. Furniture for the edges and a layer above the player, drawing only
kind look, player value 5/5, effort L, risk medium, touches the simulation: False, certain: True

Evidence: src/night/world/map.ts:355-364 gives a plaza four stalls or planters and nothing else. boss-mothmother.jpg, cards.jpg and the sheet-run pictures show an empty screen with things only at the rim, and nothing hangs over or in front of the player in the city, while world-woods.jpg has trees at the front, light shafts and a lit tree house. The Depths already solve this without touching the rules in src/night/gfx/divedress.ts.

Proposal: Write gfx/citydress.ts after the pattern of divedress.ts with its own rng from the map seed. (1) Things that stand flush against walls and shop fronts or lie flat: crates and bags in alleys, bikes, menu boards, buckets, sleeping cats, carpets and cushions of the market, posters, boxes, small candles and neon tubes with little lights of their own. (2) A layer above the bodies: cables with bulbs and laundry between fronts, sign brackets, awning edges, moved slightly with the camera and faded near the player. Keep a distance to props, landmarks, objectives, chests and the spawn. Nothing on open ground may look solid, because it is not.

Files: src/night/gfx/citydress.ts, src/night/game/render.ts, src/night/gfx/divedress.ts, src/night/gfx/streetatlas.ts

Check: Replay and determinism tests stay green. Walk over every dressed kind: nothing one would expect to collide with stands on a walkable path. Pictures of 5 seeds per district. In a full wave every enemy and pickup is still visible under the upper layer.

### R9. Large bodies are lit only at their outline
kind look, player value 4/5, effort S, risk medium, touches the simulation: False, certain: True

Evidence: src/night/gfx/gpu.ts:24: a body pixel gets its normal from 16 silhouette samples at 1.6 and 3.2 px only, so everything deeper inside has normal 0. Line 25 gives the ground a normal from its painted luminance. On the 100-200 px high bosses and on stalls, cars and the gong (boss-mothmother.jpg, cards.jpg) a light passing by therefore changes only a thin edge.

Proposal: For body pixels add the luminance gradient of line 25 at about 35-45 % weight to the silhouette normal, plus a wide silhouette sample at 7 and 12 px for a soft overall roundness. Skip very bright pixels (eyes, lamps) so they keep their glow, and step the result into 4-5 levels so it stays pixel-like. Small enemies hardly change because their silhouette already dominates.

Files: src/night/gfx/gpu.ts

Check: Fire an explosion left and then right of each boss and of a stall: the lit side changes across the whole body. No crawling noise on walking figures. Compare the own Stray close up, his face must not get blotchy. Frame time unchanged within 0.3 ms.

### R10. Pictures laid in the paving for the plazas of a run
kind look, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: src/night/gfx/city.ts:309 can already lay a picture in stones (kinds paw, rose, scorch in gfx/terrain.ts), but only world/hub.ts:44 and world/settle.ts:96 set map.motifs. A run's map has none, so the plaza where every run begins is one even field of stones (boss-mothmother.jpg).

Proposal: In the run view, before r.setMap(run.map) at render.ts:196, fill map.motifs from the plazas by a hash of the seed: a gold paw or rose in the middle of the start plaza, worn differently each night; new kinds for the other districts, for example a fish wheel for the market, an eye for Neon, a drain star for Spillway. The field is optional, is used by the painter only and goes to the workers with the map; the save holds seed and inputs, not the map (main.ts:401-405).

Files: src/night/game/render.ts, src/night/gfx/terrain.ts, src/night/gfx/city.ts

Check: Pictures of the start plaza for 5 seeds. The simulation and replay tests stay green, and a night saved before the change loads and plays on. Chests, the gong and warnings stay readable on top of the gold.

### R11. A fight leaves no mark on the street
kind feel, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: src/night/game/render.ts:494-502: scorch and splat marks are particles and vanish with the particle's life; the comment in src/night/gfx/fxbook.ts:536-538 says 'fading over a few seconds'. In cards.jpg and run-late.jpg the ground after a long fight is as clean as at the start.

Proposal: Keep a decal layer per ground chunk: when a large mark (blast, boss slam, frost, slime, dead elite) fades, stamp it into a small canvas of that chunk at about 45 % with a dithered edge and draw it over the chunk. Stamp at most a few per second, merge near ones, limit to the loaded chunks and drop with them. Boss slams leave cracked stones, the closing fire ring leaves a burnt circle that stays for the night.

Files: src/night/game/render.ts, src/night/gfx/renderer.ts, src/night/gfx/fxbook.ts

Check: Play to wave 10 and return to the first arena: burnt ring, craters and slime are there. Warnings and pickups still stand out on them. Memory grows by no more than the chunk limit times one canvas.

### R12. The open world gets no relief on a weak machine
kind stability, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: src/night/main.ts:2020-2026 measures the frame time only inside 'if (run && view)'. src/night/game/hub.ts:372 sets r.low = false every frame, although gfx/skies.ts, gfx/life.ts and gfx/spots.ts ask for r.low. In both places the simple light is reached only by the player's own setting. The game starts in the town, so a slow laptop meets the heaviest place first.

Proposal: Move the measurement out of the run branch and give it to the shown view, hub or run. Two steps with the same wait times: first low (fewer particles, no occluder shadows, no bloom), then, if a frame still needs more than about 24 ms for 4 s, switch this session to the simple light and say so once in a small line that points to the setting. Keep the step when going from town to run. Never go back up within a fight. While at it, sort the lights before the cut at render.ts:1111 so that the player, bosses and fire are never the ones dropped.

Files: src/night/main.ts, src/night/game/hub.ts, src/night/game/render.ts

Check: Add an artificial 15 ms delay per frame in a test build: the town switches to low after about 1.3 s and to the simple light after about 4 s more; without the delay it returns after 8 s. No switching back and forth within a minute.

### R13. Canals and ponds stand still in a run
kind look, player value 3/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: src/night/gfx/city.ts:373-380 paints T.Water as a fixed picture into the ground chunk. A search for T.Water and water drawing in game/render.ts, gfx/ambience.ts and gfx/weather.ts found nothing that moves it in a run; only the hub's sky system animates water. Read in code, not seen in a picture, because all run pictures show the market plaza.

Proposal: Use the pools the renderer already collects for the open world, or the wet mask of the puddle finding, and draw over the still water: slow bands of light in whole pixels along the flow, glints where a lamp or sign stands near, rings from rain and from blasts at the edge, now and then a floating bottle or paper boat. No fish to catch and no rule attached.

Files: src/night/gfx/ambience.ts, src/night/gfx/skies.ts, src/night/game/render.ts

Check: Record 5 seconds at a canal and at the park pond in a run, in rain and under a clear sky: the water moves in crisp pixels and mirrors nearby lights. Frame time at the canal within 0.3 ms of before.

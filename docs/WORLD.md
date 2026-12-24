# The open world round the Undercity (22.12.)

Owner: "die lebendige Welt ist noch viel zu klein, 5 mal so groß, viel lebendiger, viel mehr zu entdecken, mehr Biome";
"fast travel indem man ein Skateboard rausholt, animiert, auch schnell"; "auch Kleinigkeiten viel besser machen";
"bei Sachen, die man nicht versteht, muss es einen Erklärtext geben oder was kleines Aufleuchtendes: das hier kannst du benutzen".

## The place
A night world of stray animals. The town (five quarters) lies in the middle; eight regions grow round it. Map 256 x 256 tiles
of 16 px, town at tiles 68..187 x 84..171. Everything outside is reached on foot or by skateboard, without loading.

| | west (x 6-68) | middle (x 68-188) | east (x 188-250) |
|---|---|---|---|
| north (y 6-84) | Frost: **The Cold Store** | Springs: **Blossom Springs** | Graves: **Nine Lives Cemetery** |
| middle (y 84-172) | Woods: **Whisper Woods** | the town | Heights: **Halfpipe Heights** |
| south (y 172-250) | Meadow: **Moon Meadow** | Beach: **Glimmer Beach** | Marsh: **Mirewood Marsh** |

- **The Cold Store**: an old ice factory leaks and froze everything round it. Snow, a frozen lake to slide on, firs, ice blocks with things in them, snowmen, a cocoa cart.
- **Blossom Springs**: steaming pools, cherry trees, bamboo, red bridges, nine stone lanterns to light, a bath house, a gate with cat ears.
- **Nine Lives Cemetery**: headstones of pets with short epitaphs (funny or tender), candles, iron fences, mist, bare trees, a crypt with a cat on it, a bell.
- **Whisper Woods**: dense dark wood, a giant hollow tree with lit windows, singing glowing mushrooms, logs, ferns, a campfire, owls.
- **Halfpipe Heights**: concrete skate park: ramps, rails, a big halfpipe, graffiti walls, water tower, tyres.
- **Moon Meadow**: farm at night: windmill, barn, hay, sunflowers and glowing moonflowers, wheat, scarecrow, a telescope.
- **Glimmer Beach**: sand, a sea that glows, lighthouse, wreck, palms, a beach bar, parasols, sand castles, messages in bottles.
- **Mirewood Marsh**: dark water, boardwalks, willows, mangroves, reeds, huts on stilts, a witch's cauldron, will-o'-the-wisps, frogs.

## The first rule: alive and authentic, never generic
Owner (22.12.): "nicht generisch oder in jeder Ecke was, sondern LEBENDIG UND AUTHENTISCH und einfach WOW".
- **Places, not decoration.** Everything is where it is for a reason one can read: who lives here, what happened, what is somebody in
  the middle of doing? A ladder leans on the roof that is being mended; the path is worn where people really walk; the bench looks at
  the water. No sprinkled props, no "one of each", nothing just to fill a corner.
- **One picture per region** that takes one's breath away when it comes into view, and two or three smaller ones to find. Everything
  else is quiet so that they can work: open ground, long views, dark wood. Emptiness is allowed and needed.
- **Many small beautiful things are welcome** (owner, right after): a cat asleep on a warm vent, a mug left on a wall, petals in a
  puddle, a lamp somebody mended with tape. What he finds dead boring is the old plaza: planters in even rows on a flat empty floor,
  everything symmetric, one of each, black gaps between the quarters. So: dense where people live, layered (something in front,
  something behind, something above), crooked, used, in motion; and never a grid.
- **Cause and effect.** Light has a source, water comes from somewhere and flows somewhere, smoke means somebody is home, animals live
  where they would live and do what they would do (feed, sleep, quarrel, raise young), people have an errand and a home. Things react
  to one another and to the player, not on a timer.
- **Rare moments.** Some things happen seldom and only in one place (a falling star over the meadow, the whole flock rising, the owl
  that finally flies). Better three unforgettable ones than thirty loops.
- Ask of everything: would somebody remember it tomorrow? If not, make it better or leave it out.

## Rules for everything in it
- **Our own ideas.** Never copy modes, names, characters or art of an existing game. Fishing (ruled out 23.10.) is wanted since 24.12.: Rope's End, the harbour on the beach. The line is a bell rope and one pulls on the beat; that part is ours.
- **Cosmetic only.** Nothing here gives strength, caps or gear for the Night Shift. No existing number changes.
- **Crisp pixel art.** Whole pixels, no blur, no smoothed scaling, no sub-pixel features. Letters only from the pixel font (`gfx/font.ts`), never modelled in Blender. Effects bold and readable.
- **It must belong together.** Night light from the upper left, violet shadows, the same scale as the town (a Stray is about 30 px tall, a bench 22 px wide). Nothing looks pasted in: things stand in the ground with moss, grass, snow or sand at their foot.
- **What can be used, glows** and explains itself in one plain sentence (English, no jargon). What cannot be used never glows like that.
- **60 frames.** Only touch what is on screen; no allocation storms; `r.onScreen` first. `lowFx`/`r.low` and `settings` are respected. Drawing never feeds back into the Night Shift simulation (that one is deterministic and has replays).
- **Sound** through `core/audio.ts` (synthesised cues), obeys the settings. Music is only the owner's song: add none.
- Works with keyboard, gamepad and touch. All text on screen in English.
- `tests/night.spec.ts` must stay green.

## How it is built
- `world/map.ts`: ground types `T.Snow, Ice, Sand, Mud, Litter, Soil, Canopy (solid), Cliff (solid)`, districts `Frost..Marsh`, prop kinds `w_*`, `CityMap.skate` (rails and ramps).
- `world/places.ts`: regions, `regionAt`, `Spot` (a thing one can use), `WorldSave` (in the profile as `world`).
- `world/hub.ts` + `world/wilds.ts`: put everything on the map. (lead)
- `gfx/city.ts, borders.ts, dressing.ts`: paint the ground. (lead)
- `game/hub.ts`: the running town. Each part of the world is a `HubSystem` in its own file (`step, floor, things, lights, glow, labels`), added to `hub.systems` in the constructor with one line.
- Blender models: modules in `art/street`, registered by name in `models.py`; `PROPS = {'w_name': (func, range(variants), w, h, ax, ay)}`. Origin (0,0,0) is the foot of the thing and lands on pixel (ax, ay) of its w x h picture. x right, y away from the viewer, z up, units are pixels; one unit of height is 0.84 px on screen.

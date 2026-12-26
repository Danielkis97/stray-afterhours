# Quality plan (23 December 2026)

What the whole game looked like on 23 December, what is worth changing, and in which order. Four readers went through
the code and today's pictures; the numbers were measured in Chrome at 1440x810 beside another running game.
Starting point: commit `03c0e87`, 200 tests green. Every step is small, tested and seen in pictures before it is called done.

## Rules for this work

- Nothing that works is taken away: no mechanic, enemy, item, skill, animation, key or save.
- A run replays exactly. Drawing, sound and interface may change freely; a changed rule of a run needs the rules number (G12),
  so that open nights and old records keep the old rule.
- Existing numbers are not rebalanced without the owner.
- "Done" means: seen in a picture or measured, and covered by a test where a test makes sense.

## Inventory

State: **good** = leave alone, **better** = worth improving, **faulty** = contains real faults, **careful** = risky to change.

| Area | State | Quality | Why |
|---|---|---|---|
| Rendering architecture | good | 9 | One small picture, real light on top; middle frame 4.2 ms everywhere |
| Canvas pipeline, pixel conversion | good | 9 | Whole-number pixels, sprites kept in main memory, survives a lost card |
| WebGL2 light and shadows | good | 9 | Light traced against walls, soft shadows of bodies, fallback without WebGL2 |
| Relief on large bodies | better | 6 | Bosses and stalls take light only at their outline (R9) |
| Bloom, grading | better | 7 | One look for all districts (R7) |
| Wetness, reflections | better | 4 | The same stamped bars under every lamp, puddles mirror nothing (R3) |
| Blender pipeline | good | 8 | Street, enemies, five bosses; six bosses were still painted and fell behind |
| Sprite atlas, assets | good | 8 | A few clipped plants |
| Heroes, townsfolk, creator | good | 9 | Since the anime figures; heroes stop without weight (W12) |
| Enemy animation | faulty | 5 | Attack pictures run on a free clock, ten kinds never show theirs (W1, W3) |
| World generation, chunks, workers | good | 9 | Painted ahead by workers, no hitch while walking |
| Open world, regions, weather, water | good | 9 | The yardstick for the rest |
| City of a run | better | 3 | An even floor with nothing on it (R1, R2, R8, R10) |
| Bosses | good | 9 | Moves, phases, entrances; faces and first-use hitches were the weak point |
| Combat feel | good | 8 | Stop, shake, numbers; hits sound alike (G13), deaths look alike (W6) |
| Skills and synergy | better | 6 | Elements only coexist (G4) |
| Progression, orders, cred | good | 8 | A loss could give more reason to return (G5) |
| Late game, heat | better | 7 | New tricks, a last stand and a rule per step of heat since 26 December (G10 done) |
| Items, workshop | good | 8 | Since 24 December: upgraded gear stays on (G2) |
| Head-up display, cards, passport, map | good | 9 | |
| Station menus | better | 4 | Web boxes over a pixel world (I4) |
| Sound mix | good | 7 | Plays on in a hidden tab, everything from the middle (I12) |
| Performance, memory | good | 9 | Single long frames at first use of an effect and at a boss entrance |
| Errors, safety of progress | faulty | 3 | One thrown error ends the picture (I5), failed saves are silent (I6) |
| Replays and saves | good, careful | 9 | |

## Order of work

Value for the player 1 to 5. R = rendering, W = world and figures, G = gameplay, I = interface.

### Round 1: faults, and the three things everyone sees

| Point | What | Files | Risk | Proof | Value |
|---|---|---|---|---|---|
| I1 | ULT button works from the start, hints name the real key | main.ts | low | test, touch | 5 |
| I2, G1 | A card key without a card can no longer freeze a run | main.ts, dive.ts | low | test | 5 |
| I3 | The town shows its messages; buttons answer | main.ts, night.html, style.css | low | test, picture | 5 |
| I5, I6, I10 | An error, a full storage, a second tab or a reload never cost a night | main.ts, loot.ts | medium | tests with broken storage | 5 |
| I9, G6 | A dash can no longer pick a card by accident | main.ts, pad.ts | low | test | 4 |
| R1, R2, R8, R10 | Lanterns, litter, cables, laundry, laid pictures: a city somebody lives in | render.ts, dressing.ts, citydress.ts | medium | pictures of five districts, replay check | 5 |
| R4 | Warnings of bosses bright and in hard pixels | render.ts | low | picture at the edge of the light | 5 |
| R7, R3, R9, R11, R13 | Colour of each district, real puddles, relief, marks of the fight, moving water | gpu.ts, weather.ts, city.ts | medium | pictures dry and wet, frame time | 4 |
| I4, I7, I8 | Shop, workshop, board, locker and codex become places; comparison with what you wear | main.ts, style.css, ui/ | medium | pictures at four sizes, specs | 5 |
| R5, R6 | Everything a fight draws is drawn once before the fight | warm.ts, bossrig.ts, fxbook.ts | low | trace before and after | 4 |
| Bosses | Silverback first, then the other five painted ones, from Blender with faces that hold up | art/figures, gfx/figures | low | pictures of every pose | 5 |

### Round 2: the fight moves right

| Point | What | Files | Risk | Proof | Value |
|---|---|---|---|---|---|
| W1, W3 | Enemies crouch while they aim, strike when they strike, and do not run on the spot | render.ts | low | contact sheet per kind | 5 |
| W2, G7 | Own Stray always readable; the boss bar no longer covers a head | render.ts | low | picture | 4 |
| W4, W12 | Ultimate to its landing, a hurt pose, weight in stop and turn | render.ts, hero.ts | low | contact sheet | 4 |
| W6 | Frozen breaks, burnt turns to ash, poisoned melts | render.ts, run.ts (picture data only) | low | replay check, picture | 4 |
| G3 | A stunned enemy keeps its warning | ai.ts, run.ts | low | test | 4 |
| G13 | Critical and heavy hits sound like it | audio.ts | low | cue list test | 3 |
| G9, G14 | Cards name fusions; three texts say what is true | main.ts, content.ts | low | test | 4 |

### Round 3: depth, behind a rules number (G12, G2, G8, G11 done on 24 December, G10 on 26 December; G4, G5 wait for the owner)

| Point | What | Files | Risk | Proof | Value |
|---|---|---|---|---|---|
| G12 | Rules number; a night that cannot be replayed is paid out | run.ts, main.ts | medium | old logs replay the same | 3 |
| G2, G8, G11 | Upgraded gear stays on; duels stay duels; bargains need a moment | run.ts, street.ts, loot.ts | low | tests old and new rule | 4 |
| G4 | Reactions between elements | run.ts, skills.ts | medium | tests, numbers before and after | 5 |
| G5 | The lost bag waits in the next night | run.ts, main.ts | medium | test, replay | 5 |
| G10 | Second-cycle bosses and named heat rules | bosses.ts, bossdefs.ts | medium | test, replay | 4 |

### Round 4: more reasons to walk through the world

W5 animals in the passport and things to carry, W7 banner below words, W8 three free walls, W9 a map at once,
W10 gate light that ends before the bridge, W11 living shopkeepers, W13 the rival on the end screen.
W14 (looks and bathing seen by others) waits for the decision about hosting.

## Left alone on purpose

Light pass, chunk workers, ground painting, replay and save design, boss moves and phases, the Depths, pick cards,
passport, world map, regions of the open world, townsfolk, every number of the simulation, The Pit.

# Stray Afterhours: Night Shift design

Status: working design for the `feat/night-shift-overhaul` branch. Reference game: Tollan Universe (researched 2026-10-22, sources in `docs/tollan-reference.md`).

## 1. Target

A browser bullet-heaven roguelite with Tollan's depth and Vampire Survivors' screen energy, set in the Stray Society city at night. Players connect a wallet, pick an owned Stray (or a test Stray), and fight 15 waves plus a Champion arena on a large city map.

Visual target: low-res pixel art. Figures are painted in code; since 2026-12-19 (owner: "highest Blender und beste Texturen") the street props, rooftop furniture, house fronts, wall and roof surfaces, gang structures, street events, lobby fixtures and stone ground are Blender renders brought down to the same pixel grid (see `art/street`). Since 2026-12-20 the ordinary enemies are too (see `art/figures`), and since 2026-12-21 the bosses where the 3D model looked much better (Fat Cat, Rat King, Gator King, Pigeon Queen, Mother Moth, Scrapjaw, Landlord); the other bosses and the playable Strays are still painted. Chibi Strays about 28-32 art pixels tall, rendered to a low-resolution buffer and scaled up with nearest-neighbour. Dark night streets with point lights, glowing additive effects, white hit flashes, knockback, damage numbers and an HP bar over every enemy.

## 2. What Tollan has and how we map it

| Tollan | Stray Afterhours |
|---|---|
| 2D top-down pixel bullet heaven, browser | Same, Canvas 2D low-res renderer |
| 15 waves + Champion Arena, timer, level cap 40 | 15 waves (about 60 s each) + Champion arena, level cap 40, XP past cap becomes bonus score |
| Elemental shields (Fire, Water, Wind, Energy). Only matching skills break them | Elements FIRE, FROST, VOLT, TOXIC. Each wave rolls 1-2 affinities; shielded enemies need the matching element |
| Skills to level 5, evolution at 6, max 2 evolutions per run, rerolls | 12 skills (3 per element), levels 1-5, evolution at 6, max 2 evolutions, 2 free rerolls per run |
| Subclasses with passives and drawbacks | Six species classes from the collection: cat, frog, robot, bear, bunny, devil |
| Six gear slots, element-bound items | Six slots: Hat, Shades, Jacket, Kicks, Charm, Gadget. Items have rarity, item level, element and real stat effects |
| Encampments with arrow towers that drop Shrine Keys, Shrines, Aura Towers, Cannon Towers, minimap | Gang Hideouts with Lookout towers (drop Keys), Lucky Cat Shrines, Pirate Radio masts (buff enemies until destroyed), Mortar rigs, minimap |
| Frodo: rare fleeing bonus enemy, jackpot chests | Golden Rat: rare fleeing enemy that drops Jackpot chests |
| Enemy roles: melee, lobbed archers with ground markers, bannerman buffers, berserkers, bosses with telegraphs | Rats, pigeons, alley hounds, slingers (lobbed with marker), hype-man (buffs), bruisers (enrage), animal-control catchers (nets), bosses with telegraphed attacks |
| Crowns, multipliers, ETH prize pool, passes, ERC-1155 item NFTs, Genesis VIP | Local-only now (see section 5). Economy hooks designed in, money not connected |

## 3. Architecture decisions

- **Deterministic simulation.** Fixed 60 Hz step, one seeded RNG per run, inputs recorded per tick. Any prize or token reward later needs the server to replay a run and confirm the score. Tollan validates scores by hand; we design for automatic replay from the start.
- **No physics engine.** Rapier is dropped for the new mode. Tile-grid collision plus a spatial hash for crowd separation handles hundreds of enemies and removes about 1.6 MB of WASM.
- **Low-res buffer.** The world renders at about 360 art pixels of height and scales by an integer factor. This keeps pixel art crisp and makes hundreds of sprites cheap.
- **Data-driven content.** Skills, enemies, classes, items and waves live in `src/night/data/*` so balancing does not touch engine code.
- **Generated sprites in code.** Sprites are painted procedurally with a small pixel-painting library (parts, palettes, automatic outlines and shading) and cached into atlases at load. Animation frames come from posed parts, not from 3D renders.
- **Street props from Blender.** `art/street` models them with procedural materials, renders them in Cycles from the game's angle and lets `pack.py` reduce them to clean tones with an ink outline. One unit is one art pixel. The atlas is inlined into the bundle so the private playtest exposes no art files. Colliders stay in `world/map.ts`; without the atlas the painted props in `gfx/streetprops.ts` stand in.
- **Enemies from Blender.** `art/figures` models every ordinary enemy (four legs, two legs, wings, machines) with real fur, cloth and metal and renders each frame of its walk and its move in Cycles. The poses are the painted ones: `quads.py` ports their joints, `joints.cjs` exports those of the two-legged gang to `thugs.json` (run it again after changing a pose in `gfx/thugs.ts`). Eyes are still set pixel by pixel. `gfx/figatlas.ts` cuts the sheet into sprites and adds the elite rim; what a move throws (spray, lasers, sparks, rings) is painted on top at run time. Hit circles and numbers are untouched. The wisp is pure light and stays painted; without the sheet every painted enemy stands in.
- **Bosses from Blender.** One module per boss in `art/figures` (`fatcat.py`, `ratking.py`, ...) builds the figure from the joints of its `gfx/boss_*.ts` and renders both phases; poses that make the same picture are rendered once. `pack_boss.py` makes `gfx/figures/boss_<kind>.png`, `gfx/bossatlas.ts` cuts it. Each boss keeps its painter as a fallback and gets an `fx()` that paints only what it throws and casts on top. A boss only moves to Blender when the new look is clearly better: the Silverback's 3D face and Madame Nine's tails were rejected and they stay painted. Pale cloth shows every dent, so the Landlord builds his limbs from closely spaced balls (`tube`) and his linen has almost no fold relief.
- **Gentle rendering.** Renders run only through `art/figures/quiet.ps1` (a queue, at most 3 Blender processes at idle priority, 1 beside a game, all paused while a heavy game runs) and single test frames through `test.ps1`, which waits for a free place. The owner games and streams on the same PC.

## 4. Roadmap

1. Engine, large procedural city (districts, streets, buildings, park, canal, train yard), camera, lighting, minimap.
2. Strays and enemies in the new pixel style with walk, attack, hurt and death animations.
3. Combat: elements and shields, 12 skills with evolutions, waves, bosses, Champion arena.
4. Map objectives (hideouts, keys, shrines, radio masts, mortars), random finds, chests, Golden Rat.
5. Gear with real stats, stash, class select, HUD and level-up cards in Tollan's layout, wallet NFT selection.
6. Later, after a legal and economic review: server replay validation, accounts, leaderboards, item minting, $STRAY.

## 5. Economy: open questions before anything touches money

1. **Gambling law.** Tollan sells score multipliers for Crowns, and 85% of that spend goes into an ETH prize pool and a jackpot. Paid entry plus chance plus prize is the core test for gambling under the German Glücksspielstaatsvertrag and most EU rules. A $STRAY version of that model needs a legal opinion before it ships.
2. **Cheating.** A browser client can report any score. Every reward must come from a server replay of the recorded inputs (section 3).
3. **Item NFTs.** Minting items found in-game needs a server signer that only signs drops it has verified. Without that, anyone can mint anything.
4. **Daily runs.** The current build limits everyone to 3 runs per UTC day. Tollan has no such limit (runs are free; multipliers cost). The limit is kept for now and can be revisited once the economy is decided.

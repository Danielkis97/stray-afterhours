# Night Shift at Steam level

Owner request (2026-12-21): build the game out until it holds up next to the best roguelites on Steam. This file keeps what the research said, what Night Shift already has, and the order of the remaining work.

## What the research says (2026-12-21)

- **Simple to play, deep between runs.** The hits pair simple controls with a deep meta layer that makes every run count, even a bad one. Progress should trickle, not spike. ([analysis](https://jboger.substack.com/p/the-secret-sauce-of-vampire-survivors), [howtomarketagame](https://howtomarketagame.com/2022/01/31/vampire-survivors-success-an-opportunity-in-the-steam-marketplace/))
- **The unlock pull.** The unlock screen, things you can see but do not have yet, keeps people playing. ([Loop & Ledger](https://loopandledger.beehiiv.com/p/the-overlooked-but-humble-magic-sauce-of-vampire-survivors))
- **Bring something of your own.** Most clones copy and add nothing; the ones that last have a hook of their own, as Deep Rock Survivor's digging does. ([howtomarketagame](https://howtomarketagame.com/2024/04/08/how-creating-a-spinoff-for-a-hot-genre-lead-to-success-for-deep-rock-galactic-survivor/))
- **What reviews complain about.** Grind and slow progression come first, then difficulty balance and too little build variety; lost progress after updates hurts most. ([steampageanalyzer](https://www.steampageanalyzer.com/blog/indie-action-rpg-mistakes-steam-reviews))
- **Expected on Steam.** Full controller support with every menu reachable without a mouse and button prompts that match the device; colour-blind safe readability; windowed and full screen; achievements. Cloud saves matter less. ([howtomarketagame](https://howtomarketagame.com/2021/09/28/implement-these-features-to-avoid-bad-reviews/), [bugnet](https://bugnet.io/blog/controller-support-what-pc-players-expect))
- **Too many meta currencies** turn the meta into a chore. ([GamesRadar](https://www.gamesradar.com/games/steam-expert-hails-pc-gaming-golden-age-of-rough-but-fun-games-that-devs-can-make-quickly-and-players-love-from-peak-to-megabonk-steam-players-want-fun-first))

**Steam and the token.** Valve's rules bar games that issue or allow exchange of cryptocurrencies or NFTs ([PC Gamer](https://pcgamer.com/steam-bans-nfts-cryptocurrencies-blockchain)). A Steam release would need a build without wallet, NFT and $STRAY features. "Steam level" here means the quality bar, not a store release.

## Night Shift today

Strong already: 12 playable Strays with their own signatures, 13 element skills with evolutions, fusions and ascension, arcana, class ultimates, elemental shields, 30 enemy kinds and 9 bosses with two phases, map objectives, gear with 5 rarities, a crafting workshop, a town hub with merchant, contracts and a codex, heat levels (1x to 3x), a combo counter, Blender-rendered art.

## Gaps, in order

| # | Gap | Status |
|---|---|---|
| 1 | Controller support: play, town and every menu by pad, pad glyphs in the hints | **done 21.12.** (`core/pad.ts`) |
| 2 | Settings: sound, screen shake, damage numbers, soft flashes, rumble, full screen | **done 21.12.** (`core/settings.ts`) |
| 2c | Interface size 90-130% for menus, HUD and town (Steam Deck, big screens) | **done 21.12.** |
| 2b | Key rebinding for every action (Escape stays fixed); key hints follow the bindings | **done 21.12.** (`core/keys.ts`) |
| 3 | Achievements with a trophy wall and toasts (59) | **done 21.12.** (`data/achievements.ts`) |
| 3b | Meta progression | already there: gear with workshop upgrades, the Stray unlock chain, skill unlocks in the codex, contracts. A separate stat shop would add a second power currency, which the research warns about; not built |
| 3c | Bestiary: every enemy, boss and landmark; met ones with picture, kills and story, unmet ones as a silhouette with their wave | **done 21.12.** (Codex ▶ Bestiary) |
| 3d | Save & quit: a run is saved every 30 s, on Save & quit and when the page closes; continuing replays its input log to the same moment (tested exact). Pausing when the pad disconnects | **done 21.12.** (`saveSuspend` / `resumeRun` in main.ts, `Run.replaySteps`) |
| 3e | Run history: the last 20 nights with Stray, wave, time, kills, score and what caught you; new achievements on the end screen | **done 21.12.** |
| 4 | First-run guidance: a tip the first time each system shows up (moving, shields, keys, van, boss, Golden Rat, ultimate) | **done 21.12.** (`coachStep` in main.ts) |
| 5 | Colour-blind safety: every element shield shows its own pixel shape (flame, snowflake, bolt, drop, coin) | **done 21.12.** (`elementMark` in render.ts) |
| 6 | Run variety: The Depths as a mode of its own | **done 22.12.**; more places are proposals |
| 7 | Night Orders: one seeded run per week, the same two arcana from the start, no gear, 1x heat, a weekly best; a shared leaderboard once there is a server | **done 21.12.** (`data/orders.ts`), leaderboard later |
| 8 | Save safety: daily backup, fallback when a save cannot be read, export and import in the settings | **done 21.12.** (game/loot.ts) |
| 10 | Real light with shadows, ambience, Street Cred, walled-off cells | **done 22.12.** (sections below) |
| 9 | Desktop build (Electron or Tauri) with window modes, only if a store release is wanted | owner decision |

Rules that stay: nothing copies another game's modes or names; numbers are not rebalanced without the owner; the simulation stays deterministic (settings change only the picture).

## The Depths (its own mode, rebuilt 22.12.)

Behind the left gate in town. Not a wave run: a dive goes room by room (`world/depths.ts`, `game/dive.ts`).

- **Shape:** floors of twelve rooms in six rows; every door shows its reward and its danger, doors not taken stay shut.
  A boss hall ends each floor (bosses take the health of their slot, so the city's curve stays). Under it waits a camp:
  the lift brings the loot home, a stall sells soup, rerolls and a chest, the shaft goes on down.
- **Rooms:** Ambush, The Den (elites), Overflow (flood water), Nests, The Vault (a trapped chest).
  Red valves let the player flood a channel. Own enemies: Sludge, Lamprey, Nest.
- **The Idol:** three stones, each with a bargain out of eight, one can be taken: a gift and a price for the rest of the dive
  (`PACTS` in dive.ts). **Blackout:** a dark room with four braziers; a lit one bursts and burns what stands near it,
  all four stun the room and pay a chest.
- **Five places, not one:** each floor has its own ground, walls and water (`DEEP` in `gfx/city.ts`): the tiled Cistern, the
  Rat Warrens of earth and stolen planks, the riveted steel of the Old Mains, the drowned bath house of The Outfall and the
  metro station of the Lost Line, where no water comes down the channel but the last train (same rules, `art/street/metro.py`).
- **Toys of the floor** (`Toy` in dive.ts): burrows in the Warrens (in at one, out at the other), vents in the Mains that hiss
  and scald, the plughole in The Outfall that drags everyone on foot into one heap, the train on the Lost Line. Each helps or
  hurts whoever stands there. They take 10 % at most, like the flood.
- **Dwellers** (`DWELLERS` in content.ts, `art/figures/dwellers.py`): the Kettle Crab of the Mains boils over, and broken while
  it whistles it goes off among its own; the Drowned Guest of The Outfall hauls you in with a wet towel, a dash tears it;
  the Conductor of the Lost Line calls a car that runs over everyone on the marked line. Lampreys and kettles take double
  damage while they gasp or cool down.
- **Mother Murk, the First Nest** guards the second hall: egg rain, bile, nests that burst, a breath that pulls only in front
  of her (`boss_broodmother.ts`, `art/figures/broodmother.py`). She is met nowhere else.
- **Furnished rooms:** every kind of room has its own things in it (`gfx/divedress.ts`, 26 props from
  `art/street/depths.py`); drawing only. Sludge, Lamprey and Nest are rendered in Blender (`art/figures/sewer.py`).
- **Walled-off cells:** cracked side walls that a dash or blast brings down; at least one per floor, holding a stash,
  pearls or a spring.
- **Notes from below:** every cell also holds a page of one of five stories (`data/notes.ts`, 15 in all, the floor's own
  first), kept for good in the Codex. The last one is about a gate with a chain on it: The Pit, still sealed.
- **Own air and own entrance:** each floor introduces itself by name; drops ring in the Cistern, eyes watch from the walls of
  the Warrens, the Mains leak steam, passengers who missed the train wait on the Lost Line between fights.
- **Own records:** deepest room, trophies, Sewer Pearls for the Workshop's Reforge tab. City records and contracts are
  untouched by it.
- The right gate (The Pit) stays sealed.

## Street Cred (22.12.)

Each Stray levels on its own (`data/mastery.ts`, cap 10): waves, kills and bosses pay cred, win or lose. Five slots ask
for one of two talents (start, dash, cards, fight, finale), free to swap before any run. No new currency. Night Orders are
played without talents. Talents are part of a run's record, so replays and saved nights stay exact.

## Bosses (22.12.)

- Fixed: since the boss engine every boss froze after its first leap or charge, for good in phase two. All leaps, charges and
  breaths now end; a test drives every move of every boss. Numbers were not touched, so bosses hit about twice as often as
  players are used to. Whether they should be softened is the owner's call.
- Every boss has a story and one trick (`data/tales.ts`): in the bestiary once beaten, and on the end screen of the night it
  won. The floor's own dangers explain themselves there too.
- Every boss has a voice of its own on wind-up and release.

## Interface (22.12.)

- Emoji are gone: trophy, lock and key are pixel signs. Achievements stand as chips on the end screen, numbers read the same
  in every country, the boss bar no longer covers the wave box on a phone, and the start button sticks to the bottom there.

## Light and sound (22.12.)

- `gfx/gpu.ts`: WebGL2 light. Walls throw soft shadows through a distance field, figures and posts throw short ones,
  stone has relief, bright things bloom, shockwaves bend the picture. Setting: Light, full or simple. Without WebGL2, with
  a software renderer or after a lost context the plain light takes over (tests run that way; `?gpu` forces the full one).
- `core/audio.ts`: city hum, rain and dripping tunnels under the effects slider; the song steps back in menus, in cleared
  rooms and at low health; menus tick and click.

## Strays and Awakening (22.12.)

- The twelve are anime fighters now (`gfx/anime.ts`, `gfx/strays_a|b|c.ts`): ears, horns and tails stay as accents, the
  kits are unchanged. The old `hero_*.ts` files remain the base for weapons, stances and attacks.
- `gfx/look.ts` reads the build and gives a rank from 0 to 3 and an element colour: lit eyes and weapon, burning hair and
  coat, then the awakened form (tails, wings, crown, spirit) with a ring of its element. Street Cred 5 and 10 start higher.

## Effects and cards from Blender (22.12.)

- `art/fx`: dust rings and fire as real volumes (the painted explosion and smoke looked better and stay); `pack.py` writes one data sheet, `gfx/fxsheet.ts` cuts
  it into each element's ramp at the exact size. Beside a game it renders on three idle threads, never on the card.
- `art/cards`: one rendered place per element behind the pick cards (`gfx/cardart.ts`).
- The painted versions stay as the fallback.

## Landmarks, boss entrances, crowds (22.12.)

- `game/landmarks.ts`, `gfx/markart.ts`, models in `art/street/marks.py`: one landmark per district, each with one use and a rest:
  the Big Gong (dash into it), the Last Dance (step on the lit tile, eight in a row), the Crow Oak, the Old Sluice and the
  Night Crane (stand there a moment). Their own random stream; damage follows the wave, not the build. All five in one
  night ring the Thirteenth Bell: ten seconds of stillness and a jackpot chest. Not in The Depths.
- Boss entrances: the lair fills the screen, the boss stands in it as a black shape until a flash gives it its colours. Phase two
  is short and leaves the ring in sight. The red band is gone.
- Crowds: enemies push each other apart about twice as hard, those on the same spot part, one shield or elite sign per spot.

## The Lost Ones (22.12.)

- `game/pals.ts`, `data/pals.ts`, `gfx/palart.ts`, figures in `art/figures/pals.py`, wagon and Shelter in `art/street/pound.py`.
  From wave 2 on Animal Control parks a pound wagon in the city, watched by dogs. Three dashes break the lock and one of
  eight strays tags along for the night, up to three at once. They cannot be hurt, gain two ranks over the waves and all
  act at once with the ultimate. Their own random stream; damage follows the wave, not the build. Not in The Depths.
- Every night together counts towards three hearts (1, 3, 6 nights). From the second heart on, one of them can be picked in
  the Shelter on the plaza and comes along from the start. Night Orders always start without one. Three achievements.
- Readability: the own figure is always on top of crowds and blasts with a light outline, damage numbers keep off it, and
  shop windows no longer burn out to white.

## Rivals (22.12.)

- `data/rivals.ts`, `game/rivals.ts`, `gfx/rivalart.ts`: another Stray waits in the city with a bag, fights with its own kit and
  ultimate, and gives up when beaten. Help it up or take the bag: a handshake brings it back once in need, theft makes the
  next meeting a grudge. Record in the profile, three achievements, own random stream, no new strength outside the run.

## Ground that belongs together (22.12.)

- `gfx/borders.ts`, `gfx/noise.ts`, `gfx/dressing.ts`: borders between grounds are decided per pixel (stones come loose one by one,
  asphalt crumbles, rounded kerbs, pond banks), and everything standing in the street leaves its mark on the ground.

## The open world (22.12., in work)
The town became the middle of a world five times its size with eight regions round it. The rules for every piece of it are in
`docs/WORLD.md`; the first one is the owner's: alive and authentic, never generic.
- Town with a round plaza, the Moon Gate (two stone cats hold the way into Night Shift, `gfx/moongate.ts`), cafe, band stand, pond and Shelter garden.
- Regions with their own ground, plants, landmark, animals, weather and people; trails, boardwalks, river and waterfall between them.
- Skateboard as the way to travel, with tricks and rails; markers and short texts on everything that can be used; world map; stamps to collect.
- Still open: new figures for the player and the townsfolk, second look at every region, frame times on a fast ride.
Everything out here is for the joy of it: looks, stories and stamps, no power for Night Shift.

## Checklist, next

- Blender pictures for Sludge, Lamprey and Nest, only if clearly better; judge the Landlord render the same way.
- The Pit: owner's decision.
- Desktop build for a store: owner's decision (needs a version without wallet, NFT and token).

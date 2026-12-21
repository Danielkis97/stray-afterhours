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
| 2b | Key rebinding for every action (Escape stays fixed); key hints follow the bindings | **done 21.12.** (`core/keys.ts`) |
| 3 | Achievements with a trophy wall and toasts (48) | **done 21.12.** (`data/achievements.ts`) |
| 3b | Meta progression | already there: gear with workshop upgrades, the Stray unlock chain, skill unlocks in the codex, contracts. A separate stat shop would add a second power currency, which the research warns about; not built |
| 3c | Bestiary: every enemy, boss and landmark; met ones with picture, kills and story, unmet ones as a silhouette with their wave | **done 21.12.** (Codex ▶ Bestiary) |
| 3d | Save & quit: a run is saved every 30 s, on Save & quit and when the page closes; continuing replays its input log to the same moment (tested exact). Pausing when the pad disconnects | **done 21.12.** (`saveSuspend` / `resumeRun` in main.ts, `Run.replaySteps`) |
| 4 | First-run guidance: a tip the first time each system shows up (moving, shields, keys, van, boss, Golden Rat, ultimate) | **done 21.12.** (`coachStep` in main.ts) |
| 5 | Colour-blind safety: every element shield shows its own pixel shape (flame, snowflake, bolt, drop, coin) | **done 21.12.** (`elementMark` in render.ts) |
| 6 | Run variety: more stages with their own enemies and boss (Rooftops, Sewers, Subway are planned in ROADMAP) | proposal, needs the owner |
| 7 | Night Orders: one seeded run per week, the same two arcana from the start, no gear, 1x heat, a weekly best; a shared leaderboard once there is a server | **done 21.12.** (`data/orders.ts`), leaderboard later |
| 8 | Save safety: daily backup, fallback when a save cannot be read, export and import in the settings | **done 21.12.** (game/loot.ts) |
| 9 | Desktop build (Electron or Tauri) with window modes, only if a store release is wanted | owner decision |

Rules that stay: nothing copies another game's modes or names; numbers are not rebalanced without the owner; the simulation stays deterministic (settings change only the picture).

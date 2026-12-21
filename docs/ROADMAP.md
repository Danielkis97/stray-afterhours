# Night Shift roadmap

The current plan is `docs/ECOSYSTEM_PLAN_V2.md` (milestones M0-M8). This file keeps the history of what is done.

## Done
- New engine: low-res pixel renderer with night lighting, 4096 px procedural city (5 districts), minimap, flow-field pathing.
- Six Stray classes with their own combat style and signature attack: Snapshot (ranged), Katana (melee), Hellfire (mage), Bass Drop (aura), Duck Army (summoner), Seed Gun (gatling).
- 13 element skills plus 5 signatures, levels 1-5, evolutions at 6 (2 per run), 12 passives, rerolls.
- Elemental shields per wave.
- Endless waves with progressive unlocks, swarm events (rings, stampedes, flocks, mimic ambushes).
- 27 enemy types, golden jackpot rat, 4 bosses rotating with tiers, map objectives (hideouts, keys, shrines, radios, mortars).
- Loot: breakables, chests, 6 gear slots, 5 rarities, stash.
- Animated 8-frame explosions per element, shockwave rings, melee slashes.
- Encrypted private playtest on straysociety.xyz.

## Now
1. Character unlocks: 2 starters (cat, bear), others unlocked by milestones, caps, or owning the NFT species.
2. Skill VFX pass: every level visibly bigger/denser; evolutions get their own look.
3. Level-up card redesign: ornate animated frames, element and rarity glow, larger art.
4. Balance pass with bot runs to wave 25+.

## Next (proposals, in suggested order)
1. **Class ultimates**: a charge meter from kills; one button unleashes a screen-filling class move (Flash Mob, Ronin Storm, Hellgate meteors, Concert crowd-surf quake, Duck Nuke, Juggernaut mech).
2. **Ascension tier for endgame**: after evolution, rare golden cards from bosses push a skill to "Ascended" with a completely different, much larger visual form (screen-wide slashes, full-screen bass quakes, meteor storms).
3. **Fusion evolutions** (Vampire Survivors style): two specific skills combine into one new weapon (Molotov + Hot Trail = Burning Man, Live Wire + Drones = Thunderdome, ...).
4. **Arcana every 10 waves**: pick one run-changing rule card (all projectiles bounce, crits explode, kills drop mini bombs, ...).
5. **Juice layer**: kill-streak combo counter with announcer callouts, hit-stop tiers, boss intro name cards, level-up shockwave, slow-motion on death, gem vacuum animation.
6. **WebGL renderer** (PixiJS) before the endgame push: Canvas 2D holds 380 enemies at 110-140 fps today, but "everything on screen" with max-level effects needs GPU batching and real glow shaders.
7. **Meta progression**: permanent upgrade shop for caps, achievements that unlock skills, characters and stages. *21.12.: 49 achievements, trophy wall and bestiary built (see STEAM_PLAN.md); gear, workshop and the unlock chain stay the power meta, no separate stat shop.*
8. **More stages**: Rooftops, Sewers, Subway, Casino, each with its own enemies and boss.
9. **Weekly seeded challenges and leaderboards** (Tollan weekly reset), then server replay validation. *21.12.: Night Orders built (one seed and two arcana per week, local best); the leaderboard waits for a server.*
10. **Economy, after a legal review**: on-chain items, $STRAY, prize pools (see DESIGN.md section 5).

## Art
- Character sprites are placeholders until the owner supplies final Stray sprites.
- Card and icon art can move to Blender-rendered pixel art if the procedural pixel look is not enough.

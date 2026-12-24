# Night Shift species kits

Each collection species is one playable character with its own sprite (`src/night/gfx/species.ts`), signature skill, perk, ultimate, species-exclusive find and ascension. Numbers are untuned; balance comes later.

| Species | Character | Role | Signature (evolution) | Exclusive find (evolution) | Ultimate | Ascension | Unlock |
|---|---|---|---|---|---|---|---|
| Cat | Hotshot | Ranged gunslinger | Snapshot (Paparazzi) | Fan the Hammer (Dead Eye) | Flash Mob | Red Carpet | Starter |
| Bear | Ronin | Melee blademaster | Katana (Thousand Cuts) | Iaido (Twin Iaido) | Ronin Storm | Moonlight Blade | Starter |
| Bunny | The Don | Duck summoner | Duck Army (Duck Tsunami) | Cement Shoes (Sleep With The Fishes) | Duck Nuke | Mother Duck | Backdraft: wave 12 |
| Devil | Backdraft | Fire mage | Hellfire (Brimstone) | Hellmouth (Seventh Circle) | Hellgate | Armageddon | Hotshot: wave 8 |
| Frog | Brother Bass | Sound aura | Bass Drop (Mic Drop) | Feedback Loop (Wall of Sound) | Mic Drop | World Tour | Ronin: beat Big Cheese |
| Robot | Rattlejack | Engineer | Seed Gun (Melon Turrets) | Pie Launcher (Food Fight) | Juggernaut | Melon Mech | Bareknuckle and Underdog: wave 18 |
| Human | Nightshade | Assassin, marks | Shadow Knives (Thousand Shadows) | Smoke Bomb (Vanish) | Lights Out | Eclipse | Grave Shift: wave 22 |
| Dog | Underdog | Companion, pack | Fetch! (Fetch Frenzy) | Big Bark (Howl) | Who Let The Dogs Out | Alpha | The Don: wave 15 |
| Bull | Bareknuckle | Berserker, rage | Wrecking Fists (Unchained) | Horn Charge (Running of the Bulls) | Frenzy | Avatar of Rage | Brother Bass: beat The Dogcatcher |
| Zombie | Grave Shift | Necromancer, ghosts | Soul Lantern (Ghost Legion) | Grave Hands (Mass Grave) | Night of the Dead | Lich King | Rattlejack: beat Chairman Fatcat |
| Dragon | Wyrm | Elemental breath | Dragon Breath (Prismatic Breath) | Wing Gust (Tailwind) | Inferno Dive | Elder Wyrm | Nightshade: beat Gnasher |
| Alien | Graviton | Gravity control | Singularity (Twin Wells) | Abduction Beam (Mothership) | Event Horizon | Collapse | Wyrm: wave 40, or 1,000,000 score |

Unlocks form a chain: each Stray is earned with an earlier one (`UNLOCKS` in `src/night/game/loot.ts`, records per Stray in `profile.perClass`). Owning a species as an NFT unlocks it immediately (cosmetic bonus only, never required).

## Core mechanics per species
- **Bareknuckle rage**: hits taken and low health build rage (up to +60% damage and lifesteal).
- **Grave Shift ghosts**: enemies that die within 2.5 s of a soul hit can rise as allies; cap grows with the signature.
- **Nightshade marks**: knife hits mark for 4 s (+25% damage taken); the shadow clone strikes marked enemies.
- **Underdog hound**: a permanent ally hound; Alpha ascension adds two more.
- **Graviton wells**: pull enemies in, collapse for +20% damage per enemy held (bosses only take the base hit).
- **Wyrm breath**: element cycles every 2.5 s; Prismatic picks the element matching a shield.

## Determinism
All gameplay randomness uses `run.rng`; cosmetic particles may use `Math.random`. Dev-only replay events 6, 8, 9 and 10 (ultimate grant, wave skip, skill level, passive level) exist for tests and must be rejected by any future server validation.

# Stray ecosystem plan v2

Date: 2026-10-22. Responds to the "Revised master development directive". Supersedes the roadmap, decision list and infrastructure timing in `ECOSYSTEM_ASSESSMENT.md`; the audit facts there remain valid.

Labels: **[Fact]** verified in the code, **[Proposal]** recommendation awaiting review.

---

## 1. What changed

| Topic | v1 assessment | v2 direction |
|---|---|---|
| Product shape | Night Shift first, ecosystem later | Account, character creator and local Undercity first; Night Shift becomes an expedition launched from the hub |
| Classes | Next classes by NFT holder count | 12 classes chosen for gameplay diversity, independent of NFT species |
| Avatar | Species sprite equals class | Player-made avatar; class is a combat kit layered onto it |
| Death | Run loot banked on death and on quit | Only unextracted run loot is lost; extraction every 5 waves |
| Infrastructure | Backend in M7 with a named stack | Deferred to M8; local adapters with migration-friendly data until then |
| Authentication | Guest accounts proposed as default | Open; comparison in section 9 |

### Decision status
| # | Decision | Status |
|---|---|---|
| 1 | Night Shift replaces the legacy game | Approved after M0 and regression tests; legacy entry stays until then |
| 2 | Walletless guest access | Proposal rejected; auth provider undecided (section 9) |
| 3 | Fusion before ascension | Open; recommendation in section 8 |
| 4 | Next classes | Human/Dog/Bull dropped; six archetypes proposed in F |
| 5 | Hosting and budget | Deferred |
| 6 | Extraction loss | Approved: only unextracted run loot |
| 7 | Ranked challenges | Open; options in section 9 |
| 8 | Legal review timing | Previous timing rejected; dependencies listed in section 9 |

---

## A. Character creator

### A.1 How it fits the existing pipeline [Fact]
- All Strays are painted in code into 36x40 frames, feet at y = 37, by `paintStray()` in `gfx/strays.ts`.
- Animation is already **pose-driven**: `pose(anim, frame)` returns bob, lean, foot offsets, hand position, blink and cast state. Body parts (legs, torso, arms, head, held item) are painted from those values in a fixed order, then a shared rim light and outline pass runs.
- Animations: idle 4 frames, run 6, cast 3, hurt 1. One view (three-quarter, facing right), mirrored for left.

This is close to a paper-doll system already. The creator turns the hard-coded species branches into **layers**.

### A.2 Proposed sprite structure [Proposal]
- **Skeleton**: keep one chibi body. `pose()` grows into a `Rig` that exposes anchor points per frame: head centre, neck, shoulders, hands, hips, feet, back. Every layer paints relative to those anchors, so a layer works in every animation for free.
- **Layer slots, fixed z-order**: back accessory, back arm, legs, shoes, torso, jacket, front arm, held item, head base (archetype), eyes, brows, mouth, nose, hair, headwear, face accessory, aura effect.
- **Layer definition**: `{ id, slot, archetypes: [...], views: [...], palette slots, paint(pix, rig, colors) }`. Colors are palette slots (base, shade, light) recoloured from the player's choices, so one painted layer covers every colour.
- **Views**: combat keeps the current side view (mirrored). The Undercity needs front and back as well, so each layer paints **3 views** (side, front, back). Side is mandatory; layers without front/back fall back to side in the hub.
- **Compatibility rules**: a layer lists the archetypes it fits; slots can exclude others (a full helmet hides hair; a hood hides ears).
- **Caching**: an appearance config (archetype + layer ids + colours) hashes to a key. The composer paints every frame of every animation and view once, 14 frames x 3 views = 42 small canvases, and caches them. Repainting happens only when the config changes. The cost is a few milliseconds at load.

### A.3 Initial archetypes [Proposal]
Start with **4 archetypes** that cover the collection's look without one per species:
1. **Whiskered**: pointed ears, tail slot (cats, dogs).
2. **Round**: round ears, short tail (bears, bulls with horn headwear).
3. **Long-ear**: tall ears, puff tail (bunnies).
4. **Smooth**: no ears, large eye sockets (frogs, devils, aliens, zombies via skin colours).

Each archetype differs only in the head base and ear/tail layers; body, clothing and animations are shared. A fifth humanoid archetype can follow once the layer set is stable.

### A.4 Creator features for the first slice [Proposal]
Archetype picker, colour pickers per palette slot, layer carousels per slot, randomise (respecting compatibility), name, live animated preview (idle and run, all three views), save, load, edit later at a mirror in the Undercity. Preset buttons recreate the six current Strays as starting points.

---

## B. Avatar identity versus combat classes

- **[Proposal, owner recommendation adopted] Hybrid.** In the Undercity everyone sees their own avatar. In Night Shift the player takes the **silhouette, weapon, animations and effects of the chosen class**, while compatible cosmetic layers of the avatar stay:
  - **Kept from the avatar**: head archetype, fur/skin colours, eyes, hair, headwear and face accessories, and an accent colour that tints the class outfit.
  - **From the class**: body proportions, outfit, held weapon, class-specific animation poses (e.g. the katana stance, the summoner's casting arms) and the effect palette.
  - **Why**: in a bullet heaven with hundreds of enemies the player's class must read instantly from its silhouette; the same holds for teammates in later co-op.
  - **Cost**: 12 class bodies, all built on the same rig anchors so avatar head layers fit every class. A class can also declare layers it hides (for example a full mask).
- The class contributes: signature skill, ultimate, class passive, base stats, class body and held weapon, effect colour.
- **Current gameplay is preserved [Fact]**: class mechanics live in `CLASSES` and `skills.ts`, keyed by species today. M0 renames the key to `classId` (6 ids, same data), so combat code never reads the avatar.
- **Species leaves combat entirely.** NFT species map to cosmetic unlocks only (for example, a Cat NFT unlocks the "Polaroid Cat" preset and gold aviators).
- **Avoiding combinatorial explosion**: animations are generated from the rig, so no animation is authored per combination. Effort scales with *layers x views*, not with combinations. Equipment shows through visual keys on item definitions that point to layers; a cosmetic override slot wins over gear visuals.

---

## C. Local Undercity

### C.1 Smallest functional prototype [Proposal]
- One handcrafted hub map about 2 x 2 screens, rendered with the existing tile renderer and lighting: a neon market cavern under the city.
- The avatar walks with the same input and collision code as Night Shift.
- Five interaction points, each a lit prop with an **E** prompt:
  1. **Night Shift portal**: opens expedition prep.
  2. **Locker**: stash and equipment.
  3. **Mirror**: character editor.
  4. **Class board**: classes, unlocks, mastery.
  5. **Workshop**: placeholder, labelled "coming soon".
- No fake players. NPCs are shopkeepers and clearly marked as NPCs.

### C.2 App flow
A small scene state machine:

`Boot → Profile select/create → Character creator → Undercity ⇄ Expedition prep → Night Shift run → Results → Undercity`

Each scene owns its input and drawing; they share the renderer, audio and storage.

### C.3 Portal and return
- Walking into the portal ring and pressing E opens the prep panel: class, loadout, expedition type, possible rewards. Start fades into the run.
- After extraction or death, the results screen shows what was secured or lost. "Return to Undercity" places the avatar at the portal with an arrival effect, and new items wait in the locker with a badge.

---

## D. Night Shift as an expedition

### D.1 What happens today [Fact]
- On death the run phase becomes `dead` and the results screen opens. `endRun()` then **adds every item found during the run to the stash**, adds caps and checks unlocks.
- "Bank loot & leave" in the pause menu does the same.
- So today **nothing is lost on death**. This contradicts the approved extraction rule and must change in M3.
- Items found mid-run auto-equip if better and change stats immediately.

### D.2 Wrapping the run [Proposal]
- **Input**: an `ExpeditionTicket` replaces the constructor's loose arguments. It holds account, character, class, a loadout snapshot (item instance ids and def versions), mode, seed and content version.
- **Output**: an `ExpeditionResult`. It holds the outcome (extracted, died, abandoned), wave reached, kills, time, secured loot, lost loot, mastery XP, achievements and the recorded inputs.
- **Run loot**: everything found is held in a run bag, marked *unsecured*. Found gear can still be used during the run.
- **Extraction**: after the boss block of each 5 waves (start of waves 6, 11, 16, ...), an **extraction van** appears at a marked spot for 45 seconds. Standing in its zone for 3 seconds while enemies keep coming extracts the player and ends the run. Ignoring it continues the run, with loot quality rising per block.
- **On death**: run bag lost. Mastery XP and achievements still count, so a death still advances the account, but no items.
- **Reused as-is**: the `Run` simulation, waves, loot rolls, objectives, the results screen layout and the stash UI.

---

## E. Shared inventory: gap analysis

| Need | Today [Fact] | Change |
|---|---|---|
| Instance identity | `id` from `Date.now()` and a random number | Instance `uid`, later server-issued |
| Definition vs instance | Name, slot and stats rolled into each item | `ItemDef` registry (base item, slot, visual layer, tags, mode effects) + instance (defId, defVersion, rolls, quality, upgrade level, origin) |
| Mode effects | Stats only, applied by Night Shift | `effects: { nightshift: [...], depths: [...] }` resolved by each mode's registry |
| Location / state | Stash array + `equipped` map on the profile | Instance `state` (stash, equipped, run bag, listed, locked) and `location` |
| Per-character equipment | One equipment set per profile | Equipment per character (and later per class loadout) |
| Materials | None | Stackable `MaterialStack` |
| Capacity | Hard cap of 400 | Explicit stash capacity with upgrades |
| NFT reference | None | Optional `chainRef`, cosmetic metadata only |
| Persistence | `localStorage` key `stray-night-profile-v2` | Versioned schema behind a storage interface with migrations |

---

## F. Six additional classes (not implemented)

Chosen to avoid overlap with the existing six (ranged bolts, melee arcs, homing fire magic, aura pulses, projectile summons, gatling turrets) and to each bring one new **mechanic**, not just a new element.

| Class | Archetype | Signature weapon | Core mechanic | Ultimate | Evolution | Possible ascension | Fit with existing skills | Complexity |
|---|---|---|---|---|---|---|---|---|
| **Alley Shade** | Assassin | Shadow Step: dash-strike between marked enemies | Marks, then blinks through marked targets; stealth after each step (enemies lose track briefly); backstab crits | **Lights Out**: screen goes dark, shadow clones execute every marked enemy | Thousand Shadows: each step leaves a clone that repeats it | Eclipse: a permanent shadow twin mirrors all attacks | Crit gear, dash passives, Frost slows (mark setup) | M-L (targeting, blink pathing) |
| **Night Clock** | Chronomancer | Rewind Bolt: bolts fly out and return along their path | Time bubbles slow enemies and projectiles; damage stacks "echo" and repeat after 1 s | **Stop Time**: world freezes 3 s, damage dealt resolves at once when time resumes | Paradox Orb: bubbles also speed you up | Loop: replays your last 5 s of attacks as echoes | Synergises with every projectile skill | L (time scale per entity) |
| **Graviton** | Gravity control | Singularity Grenade: pulls enemies into a point | Clumping; crush damage scales with how many enemies are packed together | **Event Horizon**: a black hole drags the whole screen in | Twin Wells: two linked wells with a damaging tether | Collapse: wells merge into a supernova | Huge synergy with area skills (Molotov, Sewer Bomb, Bass Drop) | M (reuses knockback forces) |
| **Grave Shift** | Necromancer | Raise: slain enemies can rise as ghost allies | Corpse economy: allies are temporary copies of what you killed, so the army changes with the wave | **Night of the Dead**: mass resurrection of the last 50 kills | Ghost Legion: allies explode on expiry | Lich Form: you become a ghost that cannot be touched for 8 s | Toxic/poison kills feed corpses; differs from Duck Army (ducks are projectiles, ghosts are units with enemy AI) | L (allied AI) |
| **Brawler** | Berserker | Wrecking Fists: short combo punches, third hit throws | Rage rises with damage taken and low HP; more rage means more damage and lifesteal | **Frenzy**: 6 s unstoppable rampage, every hit is a shockwave | Unchained: throws hit everything in the arc | Avatar of Rage: rage never decays | Armor and regen passives, Thick Skin | M |
| **Chem Lab** | Alchemist | Flask Barrage: two-element flasks | **Element reactions** on enemies: fire+toxic explodes, frost+volt shatters into chains, fire+frost steams (blind), volt+toxic corrodes shields | **Critical Mass**: every afflicted enemy reacts at once in a chain | Philosopher's Flask: reactions spread to neighbours | Grand Reaction: reactions trigger other reactions | Makes the existing element and shield system central; also the base for element Arcana | M-L (status combinations) |

Not chosen and why: Gunslinger (overlaps Snapshot), Engineer (overlaps Seed Gun turrets), Cryomancer (frost skills already cover it), Stormcaller (volt skills cover it). Suggested build order by complexity and reuse: Graviton, Brawler, Chem Lab, Alley Shade, Night Clock, Grave Shift.

---

## G. Updated roadmap

### G.1 New milestones with dependencies
| Milestone | Goal | Depends on | Acceptance |
|---|---|---|---|
| **M0 Foundation** | Determinism, input recording, replay test, cosmetic events, ItemDef/instance split, versioned storage interface with migration, `classId` instead of species in combat, species registry fix, content version, smoke tests, benchmarks in `tools/` | none | Replay reproduces score and kills; saves migrate; smoke tests green; no gameplay change |
| **M1 Character creator** | Rig with anchors, layer registry, 4 archetypes, 3 views, colours, randomiser, save/load, 6 presets that reproduce today's Strays | M0 storage | Presets match current sprites in screenshot comparison; config saves and reloads |
| **M2 Local Undercity** | Scene state machine, hub map, avatar walking, portal, locker, mirror, class board | M1 | Walk, open each station, enter and leave the creator |
| **M3 Expedition loop** | Ticket and result, prep panel, run bag, extraction van, death rule, results, return to hub, locker badge | M0 items, M2 | Full slice: create, hub, run, extract, loot, return, equip, run again |
| **M4 Combat excellence** | Juice, ultimates, Arcana, fusion, ascension, each as its own increment | M3 (class registry), modifier hooks | Each increment has tests and benchmark runs |
| **M5 Twelve classes** | The six classes in F, one at a time | M4 hooks, M1 props | Each class passes balance runs to wave 25 |
| **M6 Progression** | Mastery, crafting, materials, upgrades, collections | M0 items, M3 results | Local economy simulation shows sources and sinks balance |
| **M7 Endgame** | Nightmare, district mechanics, rare bosses, weekly seeds | M3, M4 | Seeded weekly run reproducible |
| **M8 Infrastructure** | Auth, accounts, DB, server rewards, replay validation, presence, NFT indexing | M0 determinism, M3 results format | Only now may valuable rewards or multiplayer go live |

### G.2 Compared with the v1 plan
- **Moved earlier**: item def/instance, per-character equipment and the `classId` rename (into M0), because M1 to M3 all depend on them.
- **New before combat polish**: creator, Undercity and expedition loop (M1-M3). Juice and ultimates move to M4.
- **Moved later**: backend, auth and hosting (from M7 to M8).
- **Unchanged**: determinism and input recording first, because both the weekly challenges (M7) and M8 validation depend on them.

### G.3 Avoiding unnecessary migrations
1. Do the `classId` rename and the rig refactor before ultimates; otherwise every ultimate would be written against species and rewritten later.
2. Make the 6 current Stray sprites the first creator presets, so the old painting code is retired once, not maintained in parallel.
3. Define `ExpeditionTicket` and `ExpeditionResult` in M0 as types, even before the hub exists; Night Shift can already return a result object to the current end screen.
4. Keep the storage interface synchronous-looking but promise-based from the start, so swapping `localStorage` for an API in M8 does not ripple through the UI.
5. Put the modifier hook layer (on hit, on kill, on spawn, on element apply) in place before Arcana, fusion and Chem Lab; all three use it.

---

## 8. Fusion versus ascension [Proposal]

How skills work today [Fact]: each skill is one branch in `skills.ts` with `level` (1-5) and a boolean `evo`. Visuals are scattered across `run.ts` and `render.ts`.

Recommendation:
1. **First, a "skill form" refactor**: replace `evo: boolean` with `form` (base, evolved, fused, ascended) and move per-form numbers into data. Both features need this.
2. **Fusion first**, as a mid-run choice. It combines two owned skills at level 5 into a new weapon and frees one skill slot. It reuses existing art and code paths, adds build depth immediately, and is testable with the bot.
3. **Ascension second**, as a rare boss reward that applies to the **class signature skill** only. Every class (including the six new ones) then has one spectacular, class-defining endgame form, which keeps the scope at 12 ascensions instead of 18+.
4. **Alternative paths per skill**: a skill can be fused or ascended, not both. This keeps stacking under control.

---

## 9. Open decisions: inputs for review

### Authentication options (decision 2)
| Option | Player experience | Pros | Cons |
|---|---|---|---|
| Wallet-only | Connect wallet to play at all | Simple identity, aligns with NFT features | Locks out most players; wallet loss means account loss |
| Wallet-first | Wallet is the main login; an email or social login can be added later | Web3 identity front and centre, recoverable | Two systems to maintain |
| Optional wallet | Any login (email, social, passkey); wallet linked later for NFT perks | Widest reach; NFTs enhance rather than gate | Needs account linking and merge rules |

The character and profile model in M0/M1 works with all three, because accounts reference wallets through a separate link record.

### Ranked challenges (decision 7)
- **Standardised ranked**: fixed class pool and normalised loadout; fair, comparable, replay-validatable.
- **Open gear board**: any equipment; shows progression but favours long-time players and NFT owners.
- **Hybrid**: weekly ranked uses normalised loadouts; a separate open board for fun with cosmetic rewards only.

### Legal and regulatory dependencies (decision 8)
These require review before activation, no timing proposed:
- Any paid entry combined with chance and a prize.
- Prize pools paid in money or crypto.
- Tradeable rewards with market value (on-chain items, marketplace with fees).
- Loot boxes or chests sold for money.
- Age gating and consumer-protection rules for in-game purchases.
- Data protection for accounts (GDPR) once real accounts exist.

---

## M0 status (2026-10-22)

| Item | Status |
|---|---|
| Deterministic RNG (all gameplay randomness through the run RNG) | Done |
| Input recording (quantized per-tick input, level-up, reroll and shrine events) | Done |
| Replay tests (cat, bear, frog reproduce score, kills, wave, ticks) | Done, `tests/night.spec.ts` |
| Content version stamp and `RunResult` | Done (`CONTENT_VERSION`) |
| ItemDef registry and item instance fields (defId, defVersion, origin, state) | Done |
| Versioned local persistence (schema v3, storage adapter, v2 migration + test) | Done |
| NFT species mapping (all 12 species, no cat fallback) | Done |
| `ExpeditionTicket` type | Done (used from M3) |
| Smoke tests | Done |
| Reproducible benchmarks and balance tooling in `tools/` with a stable bench build | Done; results in `tools/results/` |
| `classId` rename (combat keyed by class instead of species) | Moved to M1, where the class body/rig work touches the same code |
| Cosmetic event separation | Deferred to M8: the in-browser replay works without it; it becomes necessary for a headless server validator |

## 10. What happens next
- **Now (authorised)**: M0, in small verified commits, without gameplay changes.
- **For review before implementation**: A-C (creator, rig, Undercity flow), D (expedition rules), the six classes in F, and section 8.
- **After review**: M1 creator, then M2-M3 to reach the first vertical slice.

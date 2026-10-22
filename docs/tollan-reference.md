# Tollan Universe reference notes

Research summary, 2026-10-22. Facts come from the public docs (tollan.gitbook.io/docs), the hub (hub.tollan.io), the pinned X article of 2026-10-09, OpenSea and press coverage. Unverified items are marked.

## Game
- 2D top-down pixel bullet heaven in the browser. Movement only, auto-casting skills.
- Competitive mode: 15 waves plus a Champion Arena, timer, level cap 40 (XP past cap becomes bonus points). Casual mode costs credits per run.
- Elemental affinity: each wave has Fire, Water, Wind and/or Energy affinity; matching shields only break to skills of that element.
- Skills level 1-5, evolution at 6, only two evolutions per run. Rerolls cost Crowns after free ones.
- Subclasses: Phoenix, Scientist, Monk, Oceanus, Acolyte of Chaos, each with passives and drawbacks.
- Gear: Amulet, Ring, Boots, Helmet, Chestplate, Staff, often element-bound; auto-equip.
- Map objectives: three encampments whose arrow towers drop Shrine Keys; Shrines give buffs and points; Aura Towers buff enemies until destroyed and then grant a permanent bonus; Cannon Towers bombard the player; minimap.
- Enemies: skeletons, orcs, gnolls, berserkers that enrage, crossbowmen with lobbed shots and ground markers, bannermen that buff allies. Bosses with telegraphs (grab hands, shield bash, splitting on death, lava).
- "Frodo": rare fleeing enemy that drops chests and jackpot rolls.
- Look: dark-fantasy pixel art, chibi characters, small HP bars over every enemy, damage numbers, heavy glowing effects, red telegraph circles. HUD: score top-left, wave and affinity icons top-centre, minimap and objective top-right, full-width XP bar at the bottom.

## Economy
- No fungible token. Crowns are bought with ETH or earned.
- Sinks: score multipliers (100 Crowns per 1x, up to 200x), rerolls, passes.
- 85% of Crown spend funds a weekly ETH prize pool plus jackpot. The Powerboard pays the pool by score x multiplier; a separate Peak Run board ignores multipliers and pays chests.
- Weekly passes: VIP ($15), Hunter's Badge ($5), Loot Passes ($5/$10).
- NFTs: Genesis Avatars (ERC-721, about 1,348 items, 7.5% royalty, free weekly VIP for holders), Items (ERC-1155 cosmetic skins from in-game loot boxes). No revenue share for holders found.
- Randomness for chests and jackpots via Proof of Play VRF.

## Platform
- Browser hub (Next.js), Privy plus WalletConnect, MetaMask and Rabby. Moved to Robinhood Chain (4663) on 2026-10-16 after Abstract.
- Live, in active development, weekly balance changes. One reported week: about 8,000 runs and $13.5k paid out.
- Engine of the game client: unverified.

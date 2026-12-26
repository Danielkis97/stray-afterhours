> The text below describes the first prototype of October 2026. It is kept for the record; the game today is in the [README](../../README.md).

# Stray Afterhours — 2D endless survival

A standalone local browser roguelite prototype. The Market Race, main website and contracts are unchanged. This is a playable development build, not a finished commercial game or a live reward economy.

## Run locally

Use Node 22.12+ (tested with Node 24) and a modern Canvas 2D / WebAssembly browser.

```powershell
npm ci
npm run dev
```

Open http://127.0.0.1:3140/. Vite updates the preview when source files change. `npm run build` checks TypeScript and creates `dist/`. Stop the dev server before `npm run preview` on the same port.

## Play

- WASD / arrows / touch stick: move. Camera bolts automatically target enemies; pointing the mouse temporarily aims manually.
- Space: dash through enemies. Solid walls and props still block movement.
- Q: shockwave with a windup, area damage and knockback.
- E: open nearby chests or enter the north gate after defeating a Warden.
- Collect scraps for XP. Level-ups pause the fight and offer three upgrades. Surplus XP is retained.
- Escape or pause control: pause/resume. Losing focus also pauses an active run.
- Pause menu: restart, bank loot and leave, stash, controls and sound.

There are 18 upgrades and four two-weapon evolutions. Weapons include returning blades, chain lightning, orbit drones and grenades with visible flight. Fire, chill, critical hits, piercing, ricochets and mobility upgrades can be combined.

Threat increases every 30 seconds. Six enemy types include chargers, ranged attackers, exploding carriers, shields and recurring Wardens. Enemy attacks have visible warnings. The first Warden is due after 90 seconds; only one can be active. Defeating one continues the run and opens a district transition. The three district variations are Lantern Market, The Spillway and Last Train Yard. Runs have no victory timer.

Score is `floor(seconds × 12 + takedowns × 50 + Wardens × 1500)`. Difficulty increases while active enemies, projectiles and effects are bounded.

## Daily runs and local loot

**All runs are limited to three starts per UTC day**, resetting at 00:00 UTC. Restarting consumes another start. Pause/resume does not. There is no unlimited practice mode.

The prototype serializes local starts with Web Locks where available. The browser ledger is not an enforceable account-level entitlement: storage and device time can be manipulated. Production limits need server-side authentication and accounting.

Chests, elites and Wardens drop local demo collectibles in five rarity tiers. Warden loot is at least Rare. Item level and rolls scale with depth. Items currently do **not** modify combat stats.

Use **Bank loot & leave** before closing the tab. Defeat and restarting also bank collected loot. Reloading or closing an active run loses unbanked loot and does not refund the start. There is no run-resume save. The local stash retains the latest 500 items; clearing browser data removes it.

No $STRAY trades, token transfers, item minting, marketplace contracts or server-verified rewards are implemented. The inventory labels this explicitly. Production rewards require authoritative run validation and a separately implemented economy.

## Art and implementation

- `src/pixel-main.ts` is the active entrypoint; `src/pixel/` contains the game, rules, art, world, audio and loot ledger.
- Canvas 2D renders original programmatically drawn pixel sprites and city scenery. Walk, fire, cast, dash and hit poses, projectile trails, hit feedback, lighting and synthesized sound support combat.
- TypeScript drives gameplay. Rapier WASM provides fixed-step movement and obstacle collisions on a flat plane. Embedded WASM causes an expected large bundle warning (roughly 1.67 MB gzip).
- Original Stray Society wordmark and collection portraits are used. Characters interpret species rather than reproducing every NFT clothing trait.
- The older Three.js/Blender prototype remains for reference but is not the browser entrypoint. Its old test file is excluded from the current suite.

## MetaMask / NFT selection

The adapter discovers MetaMask through EIP-6963 and supports injected providers. It requests account access and reads Robinhood Chain **4663**, StrayNFT **0xdf4E30CBbBE43Db34f0eB8f97F81A103C7EAF6a8**. There are no transaction, signature or asset-approval requests.

Ownership lookup reads `balanceOf`, `ownerOf` and `tokenURI` across the bounded collection ID range, in batches. Metadata supports IPFS, HTTPS and inline JSON. Account/network changes invalidate selection. Three labelled test characters remain available without connecting a wallet.

Desktop MetaMask extension and an injected mobile wallet browser are supported; QR WalletConnect is not implemented. Wallet flows were checked with simulated providers, not a connected real user's wallet. Server-side wallet authentication and ownership verification remain production work.

## Validation

```powershell
npm run build
npm test
```

The current 20-check Playwright suite covers WASM collision/movement, dash and shockwave, upgrades, pause/resume, daily limits and UTC reset, concurrent local starts, loot persistence, chests, recurring bosses and district transitions, weapon arithmetic/evolutions, sprite differences, mobile layouts at 320/390/768 pixels and simulated MetaMask cases. Viewport checks emulate phones. Accelerated state checks use development hooks and do not establish gameplay balance.

Reports and screenshots are in ignored `work/`; `work/test-report.json` records the browser suite. The ten-minute pixel audit is an additional development aid; inspect its result before claiming it passed. Old 3D audit results do not validate the pixel version.

A development-only `window.__STRAY_GAME__` hook supports inspection. Production builds omit that exposure.

## Remaining work

Further art/animation, human balance tests, equipment effects, persistent meta-progression, secure daily entitlements and rewards, cloud saves, the $STRAY marketplace and physical-device testing remain unfinished. This build is local and has not been deployed.

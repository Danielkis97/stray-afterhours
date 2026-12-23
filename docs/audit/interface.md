# Audit: interface

## Leave alone

- Pick cards with parallax, foil and scene art: the look is finished, only the input around them needs a guard
- Passport book and the stone, wood and paper reading cards: use them as the base for the other menus, do not redesign them
- World map
- Boss entrance cut-in and the style of the boss bar
- HUD frames, digit style, HP chip and XP bar
- Save & quit by replaying the recorded inputs: exact and elegant, only its error paths need care
- Daily backup, export and import, and the migration from version 2 to 3
- Key rebinding with Escape kept fixed, pause on focus loss and on an unplugged pad
- Audio mix core (compressor, chatter limit, ducking), the owner's one song and the open-world region sounds
- Resize logic and half-step pixel scales in renderer.ts, including the guard for zero-size windows
- Stage and layout of the character creator (only the emoji on the random button and Escape are open)
- All ids and data attributes used by the tests
- Silverback, The Pit, and every number of the simulation

## Findings

### I1. The ULT button does nothing until the pause menu was opened once; on a phone the ultimate cannot be fired
kind bug, player value 5/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: main.ts:1342 `$("btn-ult").onclick = ...` stands inside openPause(); grep finds no other binding (key Q is main.ts:1883). The dash and pause buttons are bound at start. Trigger: start a night on a phone, charge the ultimate, tap ULT: nothing. The hint is also wrong: main.ts:673 always says "ULTIMATE READY · PRESS Q", even after rebinding, with a pad or on touch; coach tips name fixed keys too.

Proposal: Bind btn-ult at start next to btn-dash and remove the line from openPause. One helper that returns the right hint for the device and the current binding (key name, pad letter, or "tap ULT"), used by the ultready message and all coach tips. While charged, the button gets a hard two-step pixel pulse.

Files: H:/stray-afterhours/src/night/main.ts

Check: Touch test: start a run, charge the ultimate, tap #btn-ult without ever pausing, expect it to fire. Second test: rebind the ultimate and expect the new key in the message.

### I2. Pressing 4 at a level-up with three cards leaves the run frozen
kind bug, player value 5/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: main.ts keydown handler: `if (["1","2","3","4"].includes(k)) pick(Number(k) - 1)`. pick() calls closeOverlay() first and run.choose(i) after. run.ts choose(): `if (!c || this.phase !== "levelup") return`. There are only three cards unless luck is 0.3 or more (run.ts:1133). Result: cards gone, phase still "levelup", Escape and pause need phase "play". Only a reload helps (the save on leaving the page brings the cards back). By reading, the same happens with key 2 or 3 at a Triad card choice that offers fewer cards.

Proposal: In pick() and pickArcana(): return if there is no such choice, before anything closes. Safety net in frame(): phase levelup or arcana without an open overlay opens the cards again. The input log stays as it is.

Files: H:/stray-afterhours/src/night/main.ts

Check: Test: open a level-up with three choices, press 4, the cards must stay; press 1, the run goes on. Same for Triad cards with one choice left.

### I3. The town never shows its messages, and its menus barely answer a click
kind bug, player value 5/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: main.ts:143 `<div id="toasts">` lies inside `<section id="hud">` (from line 122). The town hides #hud (main.ts:414 and 510) and style.css:30 is `.hidden { display: none !important }`. So BOUGHT, CONTRACT DONE, pay, upgrade and salvage results and "NIGHT SAVED · CONTINUE IT FROM THE TOWN" (main.ts:416) are never seen there. In addition, `:active` exists in style.css only for `.cr-rot`, buying, claiming and upgrading play only the generic click, and openStash/openWorkshop rebuild the list without keeping scroll and focus (openBoards does keep it).

Proposal: Move #toasts out of #hud to the top level so it lies over town, prep and overlays; keep the id and the hush rules. Style.css:123, 540 and 652 use `.boss-bar ~ .toasts`, so replace that with a body class or :has(). Then: a hard 2-3 px press for every .btn, existing cues for coins, hammer, stamp and salvage, the bought item hops off the table, and lists keep scroll position and focus after each action.

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/style.css

Check: Test: buy an item in the shop and expect the message to be visible (toBeVisible, not only present). Test: scroll the workshop, upgrade, scrollTop is the same as before. Boss test: messages still sit below the boss bar.

### I4. Shop, workshop, contract board, locker and codex become places instead of web pages
kind look, player value 5/5, effort L, risk medium, touches the simulation: False, certain: True

Evidence: menu-shop.jpg: flat boxes, small icons, pale buttons brighter than the goods. menu-workshop.jpg: empty body without a hint. menu-contracts.jpg: "Open" looks like a button but is a status. menu-locker.jpg: empty text in a corner. menu-hub-codex.jpg: row of web buttons. Player text contains developer notes (server-side verification, local playtest economy). The passport and `.hub-read` materials in the same game show how it should look.

Proposal: One shared frame built from the existing stone, wood and paper materials, station by station. SHOP: Ma Bodega's stall with awning and wooden counter, she stands large at the left with a speech bubble, five goods as big pixel pictures with hanging paper price tags; sold = empty spot with a SOLD tag, too expensive = red tag with the missing amount. WORKSHOP: Kiln's bench, tools on a pegboard are the four tabs, materials in jars, the chosen item on the anvil with before, after and cost. BOARD: cork board with three pinned papers, progress bar, stamp DONE or PAID. LOCKER: open metal locker, your own Stray in the middle with six hooks around, shelf at the right; when empty, one centred sentence and "Start a night". CODEX: a book like the passport with tabs. The text buttons at the top of the town become a small row of pixel icons with a label on hover and focus. Real button elements stay, with all ids and data attributes (data-buy, data-claim, data-up, data-reforge, data-salv, data-craft, data-tab, data-filter, data-item, #shop-close, #ws-close, #contracts-close, #close, #hub-*), Escape/B and aria labels. Developer notes move to Settings.

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/style.css, H:/stray-afterhours/src/night/gfx/spotart.ts, H:/stray-afterhours/src/night/data/npcs.ts

Check: Existing merchant, board, workshop and shelter tests stay green without changed selectors. Pictures at 1440x810, 375x812, 844x390 and with 130 % UI size. Each station fully usable by keyboard only.

### I5. One thrown error ends the game silently
kind stability, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: frame() in main.ts calls requestAnimationFrame only as its last line, without try/catch; grep finds no window error or unhandledrejection handler in src/night. A comment in renderer.ts resize() tells of exactly this case ("the frame loop died and the game stayed black"). resumeRun(): the slice function has no try/catch, so an error leaves "RESTORING THE NIGHT" without a button. endRun() (main.ts:456-458) removes the saved night first and calls saveProfile last, so an error in between loses night and loot.

Proposal: Ask for the next frame first, then try/catch around step, draw and HUD. On an error: save the night, show a card in the game's look ("Something tripped. Your night is saved." with Continue, Back to town, Copy report); after several errors in a row stop instead of looping. Resume with try/catch and a way out. In endRun remove the saved night only after saveProfile. Contain extras such as feats and rivals each on their own, so that loot and caps are always booked.

Files: H:/stray-afterhours/src/night/main.ts

Check: Tests: view.draw throws once, the run goes on. view.draw always throws, the card appears and the saved night exists. A broken input log in the saved night leads to a card with buttons. An error inside a feat check still books the loot.

### I6. Progress can vanish without a word: two tabs, full or blocked storage
kind stability, player value 4/5, effort M, risk medium, touches the simulation: False, certain: True

Evidence: loot.ts localStore.write swallows every error; saveSuspend does the same ("storage full: the run just is not saved"). saveAndQuit (main.ts:409-418) then still sets run = null and says NIGHT SAVED, so with full storage the run is lost or falls back to an older save. With blocked storage loadProfile() returns empty(); endRun and the station menus call `profile = loadProfile()`, so character and caps are gone. No `storage` listener or BroadcastChannel exists, while the town keeps saving its copy in memory (main.ts:648, 1447, 1467): tab A in the town overwrites loot that tab B just banked.

Proposal: Store writes return true or false, and the last written value is kept in memory as a fallback for reads. saveSuspend returns success; if it fails, Save & quit stays in the pause menu and says why. One clear note: "This browser does not keep saves. Export yours." with the export button. A BroadcastChannel notes a second open game: the older tab stops saving and shows "Open in another tab" with "Play here", which loads the profile fresh. If the save was unreadable, say whether the backup was used and offer the broken text for download.

Files: H:/stray-afterhours/src/night/game/loot.ts, H:/stray-afterhours/src/night/main.ts

Check: Tests: setItem throws a quota error, Save & quit keeps the run. Storage fully blocked, character and caps survive opening the shop. Two pages in one context, loot from B survives an action in A. Broken save with and without backup.

### I7. No comparison with what you wear when buying, equipping, reforging or finding gear
kind interface, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: itemHtml, openShop, openStash, openWorkshop and lootCard in main.ts print only the item's own stats. menu-shop.jpg shows five offers without a hint whether they are better. The locker lists by newest only.

Proposal: One function itemCard(item, worn): green and red difference per stat, a line "worn: ...", an arrow for total power. Used in shop, locker, workshop, prep and on the loot card in a run. Locker gets sorting by newest, power and rarity. After a reforge show old and new side by side for a moment. No numbers change, it only shows them.

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/style.css

Check: Test: profile with one worn jacket, shop with a jacket on offer; the card shows the right sign and amount per stat. Picture at 375 px wide.

### I8. The prep screen hides the real decision below the fold
kind interface, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: menu-hub-portal.jpg at 1440x810: under the name come cred and dozens of small skill icons; perk, drawback, HP, speed, ultimate and EQUIPPED GEAR need scrolling. renderClass puts cred panel and arsenal before perk and drawback; the gear block follows after #class-info (main.ts:112-120).

Proposal: New order: name and one-line character, signature skill and ultimate with large icons, perk and drawback, HP and speed as pixel bars, then cred, then the arsenal behind one fold button. Gear slots move as six hooks around the large figure in the middle, where the player looks anyway. All ids stay (#start, #class-info, #gear, #picks, data attributes).

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/style.css

Check: Test: at 1440x810 perk, drawback, ultimate and all gear slots lie within the viewport without scrolling. Pictures at 375x812 and 844x390.

### I9. Controller: mashing dash takes a card, B does nothing in several menus, lists cannot be scrolled
kind feel, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: overlay() focuses the first card, padStep (main.ts:1984) turns A into a click, and A is also dash (main.ts:1991): one more dash press as the cards open takes card 1 while they are still being dealt. The Escape handler (keydown) knows only pause, settings, stash, help and wallet, so B does nothing on prep, shrine and in the creator. focusables() leaves out disabled buttons, so a workshop where nothing is affordable has hardly a target. Suspected, not tried: a finger on dash hits a card on phones, long lists do not scroll with a pad, and Escape in browser full screen leaves full screen instead of pausing.

Proposal: Guard of about 0.45 s after cards appear, for A, tap and click, until they are face up; number keys stay immediate. B and Escape: prep goes back to town, shrine means Not now, creator closes if a character exists. Right stick scrolls the open list. Rows are focusable even when their button is disabled and say what is missing.

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/core/pad.ts, H:/stray-afterhours/src/night/ui/creator.ts

Check: Tests with a fake gamepad: A pressed at 100 ms does not pick, at 600 ms it does. B leads back from every overlay. Workshop with 40 items and no caps can be scrolled to the end. Existing card tests may need a short wait.

### I10. The end of a night: Abandon is one click, and a reload undoes a death
kind bug, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: openPause: `$("quit").onclick` ends the run at once and loses the bag, right beside Save & quit, while offerResume asks twice for the same loss. After death openEnd runs only after 1700 ms (main.ts:697), and only its endRun() clears the saved night and books the result. saveSuspend skips the dead phase but leaves the last save, up to 30 s old. Trigger: die, press F5 within 1.7 s, choose "Continue the night". It works for Night Orders too. Closing the tab in that time books nothing until the night is picked up or dropped.

Proposal: Split endRun: book the result and clear the saved night the moment the run is over, show the end screen later as today. Abandon asks for a second click with the same wording as in the town ("Click again: lose its loot").

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/tests/night.spec.ts

Check: Test: kill the player, reload after 500 ms, no open night is offered and the history holds the run once. Test: one click on Abandon keeps the run, the second ends it. tests/night.spec.ts:374 and 701 click #quit once and need the second click.

### I11. Boss fights: messages are lost behind the entrance or stand where the boss stands
kind interface, player value 3/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: startWave (run.ts about 411-417) sends boss, wave name and new-foe notes together. They live 2.6 s (main.ts:974 setTimeout) while the entrance hides them (main.ts:795 hush, BOSS_CUT_SECONDS = 5 in bosses.ts:27), so they are gone before anyone can see them. style.css:123 puts messages at 186 px, straight below the boss bar in the fighting area. boss-silverback.jpg: the coach tip covers part of the fight; cards.jpg and sheet-run: the boss bar covers the Dogcatcher's head and chest.

Proposal: A small queue: while cards or an entrance are up, messages wait and their time starts when they become visible; at most two, outdated ones are dropped. During boss fights only big messages stay at the top, small ones go to the left edge. The coach tip waits until the first attack is over. The boss bar drops to about 35 % opacity in hard steps while a figure stands under it. Boss timing itself stays as it is.

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/style.css

Check: Test: jump to wave 5, wait for the end of the entrance, the wave message is visible afterwards. Pictures of the Dogcatcher right under the boss bar.

### I12. Sound: music plays on in a hidden tab, and all fight sounds come from the middle
kind sound, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: main.ts visibilitychange handler only calls saveSuspend(); core/audio.ts has no suspend of the audio context and the song is a looping source. The frame loop that sets sound.mood stops while hidden, so not even the pause volume arrives. The only StereoPanner in src/night is soundscape.ts:67 (open world); core/audio.ts has none.

Proposal: Hidden: fade the master within 0.2 s, then suspend the context; visible: resume and fade in. One setting "Sound in the background", off by default. Then an optional x position for play(): boss wind-ups, van horn, explosions, elites and chests are panned by their screen position, at most about 60 % to one side; own shots stay in the middle. The owner's song and the mix core stay untouched.

Files: H:/stray-afterhours/src/night/core/audio.ts, H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/core/settings.ts

Check: Test: set the page hidden, the context state becomes suspended, visible again gives running. Sound spy: a wind-up at the left edge gets a negative pan. Listening check by the owner.

### I13. The locker silently drops the oldest item above 400, even a worn one, and salvage goes one by one
kind bug, player value 3/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: loot.ts saveProfile: `p.stash = p.stash.slice(-400)` runs before the equipped marks are set and does not look at p.equipped. A legendary worn since the first night is the first to go. The workshop has one salvage button per item and rebuilds the list each time (main.ts:635).

Proposal: Never cut worn, legendary or locked items; cut the weakest common ones first and tell the player. Warn from 350 on, at the locker and on the end screen. Workshop: "Salvage all common / uncommon you do not wear" with the exact yield and a second click. A small lock mark protects favourites (optional field in the save, so old saves stay valid).

Files: H:/stray-afterhours/src/night/game/loot.ts, H:/stray-afterhours/src/night/game/workshop.ts, H:/stray-afterhours/src/night/main.ts

Check: Unit test: 401 items with the oldest one worn, after saving it is still there. Test: salvaging all common items gives exactly the sum of the single yields.

### I14. Tests are missing for exactly the places where progress or control can be lost
kind stability, player value 2/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: grep over tests/: no hit for getGamepads, suspend, resume-run, save-quit, exportProfile, importProfile, .bak, data-choice, data-set or data-bind. Ultimates are fired only through triggerUltimate() in the tests, never through the button, which is why the dead ULT button went unnoticed. Touch tests exist only for the open world and the skateboard.

Proposal: tests/safety.spec.ts: Save & quit and resume through the interface, save on leaving the page, broken save with and without backup, full and blocked storage, two tabs, export and import, reload right after death, an error in drawing and in replay. tests/input.spec.ts: every overlay closes with Escape and B, card keys without a card, rebinding and hints, gamepad through menus and a run, unplugging, blur, touch run with stick, dash, ULT and cards, resize during a run, town messages visible. Short runs only, no full nights.

Files: H:/stray-afterhours/tests/safety.spec.ts, H:/stray-afterhours/tests/input.spec.ts

Check: Write them first: they must fail today for the ULT button, key 4, hidden town messages, Save & quit with full storage, two tabs and reload after death, and pass after the fixes.

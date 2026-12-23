# Audit: gameplay

## Leave alone

- The boss engine (bosses.ts, bossdefs.ts): marked moves chosen by distance, feints, phase-only moves, voices, and the intro and fall staging
- The Depths' structure: doors with reward and danger, pacts, floor toys, dwellers, cells with notes, the lift
- Street happenings with their own random stream and their guard for the boss ring; the van that waits until the boss is down (run.ts:421-424)
- Landmarks and the Thirteenth Bell, rivals with the choice of hand or bag, the Lost Ones and their bonds
- The deck system (kits.ts drawDeck): every element is always covered and the fusion pair is always in hand
- The 12 dashes, 12 ultimates with levels and encore, and the ascension relic
- Arcana as gains with a price, earned from bosses, with one free reroll
- Street Cred as progress without a currency, daily contracts and shop, weekly Night Orders
- Damage numbers, white flash and hit stop limits: they are tuned so crowds stay readable
- The end screen: who caught you, the trick against it, and the damage table by source
- The replay architecture, the save backup and the export
- All balance numbers. Two questions for the owner only: the Rat King's hits are not scaled back per wave like the other bosses' (ai.ts:608 against bosses.ts:118), so in his second cycle, or on 3x Heat, single hits can come close to full health; and whether 3 runs per day should really return when TEST_PHASE is switched off (loot.ts:159, 225)

## Findings

### G1. Choice screens can freeze the run for good (key 4 on a normal level-up)
kind bug, player value 5/5, effort S, risk low, touches the simulation: True, certain: True

Evidence: main.ts:1877 accepts keys 1-4, but rollChoices deals 3 cards unless luck is at least 0.3 (run.ts:1132). pick() (main.ts:1317-1323) calls closeOverlay() first, then run.choose(3) returns silently because the card does not exist (run.ts:1153-1154). The phase stays 'levelup' with no overlay, step() returns at once (run.ts:1331), and Esc and the pause button need phase 'play'. Only a reload helps. The same happens on the arcana screen when fewer than 3 cards are left and key 3 is pressed (main.ts:1876, 1311-1316). Third case: a Depths door 'Arcana' while holding all 12. dive.ts:275 has no guard (the boss path at run.ts:917 does), so the screen has zero cards, and the saved night resumes into the same dead screen.

Proposal: Interface: in pick() and pickArcana() return when run.choices[i] or run.arcanaChoices[i] is missing, before closing anything. In frame(), as a safety net, reopen the matching overlay if the phase is levelup or arcana while overlayMode is empty. Simulation: in dive.pay, if no arcana is left, drop a rare chest instead and do not deal 'arcana' doors any more. Replays stay exact without a version: no recorded run ever got past the frozen state, and the key fix is outside the simulation. If the door deal itself changes, gate that part with the rules number.

Files: src/night/main.ts, src/night/game/dive.ts, src/night/game/run.ts

Check: Test: open a level-up with 3 choices, press 4, and expect the overlay to stay and a click on card 1 to work. Second test: Depths run with all 12 arcana pushed, pay('arcana'), and expect phase 'play' and a chest.

### G2. Weaker finds replace your upgraded gear without asking
kind bug, player value 4/5, effort S, risk low, touches the simulation: True, certain: True

Evidence: run.ts:1198-1200 wears any find with a higher itemPower. itemPower (loot.ts:58-60) counts only rarity, level and number of lines, not the Workshop upgrade, which adds 15 % per level (workshop.ts:36). Example: a legendary level 10 at +5 has power 59 and an effective scale of 11.2; a plain legendary level 20 has power 69 and a scale of 8.8, and is worn. Chests roll level 1 + 2 x wave (run.ts:1195), so this begins around wave 10. On extraction it also becomes the equipped item in the profile (main.ts:468). The prep screen's POWER (main.ts:283) does not rise with upgrades either.

Proposal: Add wornPower(item), which multiplies the level and rarity part by 1 + 0.15 x upgrade, and use it for auto-equip, the POWER number and the workshop sort. For auto-equip, gate it with an optional rules number in RunResult, Suspend and the Run constructor (missing = old comparison). Show on the loot card what was swapped and the two or three numbers that changed. The display parts are free.

Files: src/night/game/run.ts, src/night/game/loot.ts, src/night/main.ts

Check: Unit test: gear with an upgraded legendary, openChest with a forced weaker item, expect it to go to the bag. Replay an old recorded log without the rules field and expect the old result.

### G3. A stunned or frozen enemy attacks afterwards without any warning
kind bug, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: ai.ts:61 returns early while frozen or stunned, so the windup timer waits and e.tell is set to false for good; it is only set when the windup begins (hound ai.ts:94-102, bosses bosses.ts:147). updateTelegraphs (run.ts:1999-2005) keeps counting, so the ground mark is gone when the enemy thaws. A hound stunned 0.4 s in its 0.5 s windup charges about 0.4 s after its line vanished, and its attack pose is gone as well (render.ts:1974). Bosses take 30 % of every stun (run.ts:724) and lose the mark and the glow the same way. This hits frost, volt and stun builds hardest, which is most Strays.

Proposal: Give every mark that shows an enemy's own move the existing field own: e.id (ai.ts and the boss tele functions). In updateTelegraphs do not age a mark whose owner is frozen or stunned, as long as it has no onDone. In ai.ts keep tell on when the state is a windup. Marks without onDone and e.tell are only read by the renderer (checked by grep), so this is drawing-only and old replays stay exact. Leave marks with onDone alone: they deal the hit themselves and stay honest.

Files: src/night/game/run.ts, src/night/game/ai.ts, src/night/game/bosses.ts, src/night/game/bossdefs.ts

Check: Test: put a hound into windup, set stun 1, step until it charges, and expect a mark with own = its id on the tick before the charge. Compare kills, score and wave of an old log before and after.

### G4. Element reactions: let two elements on one enemy do something you can see
kind depth, player value 5/5, effort L, risk medium, touches the simulation: True, certain: True

Evidence: The states burn, poison, slow and freeze only coexist. All cross rules found are multipliers: Cold Blood, hellblood, mademan and x1.25 on frozen (run.ts:664-681), plus Dr. Spray's cloud (run.ts:848). There are 4 fusions for the whole game (content.ts:405-414), one per kit. run-late.jpg and run-mid.jpg show rich single effects but no moment where two skills answer each other.

Proposal: Four named reactions when a hit of one element meets the other state: fire on frozen = STEAM (small blast and a cloud), volt on slowed or frozen = SHORT CIRCUIT (arc to 3 neighbours), fire on poisoned = FLASH FIRE (blast that spreads the burn), frost on poisoned = BRITTLE (next hit counts as a crit). Consume the state, limit it to one reaction per enemy every 1.5 s, let bosses take a share, and use the big fx books plus the word in the air like BREAK. Tag damage as src 'reaction' so the end screen shows it, and add one coach tip and a Codex page. Replays: active only if the run record has the new rules number, no dice needed. The strength numbers need the owner's yes.

Files: src/night/game/run.ts, src/night/game/skills.ts, src/night/game/types.ts, src/night/main.ts

Check: Unit test per pair (state plus hit gives one reaction, the second within 1.5 s none). Bench of 12 Strays with and without it: kills per minute within a band the owner sets. Old logs without the field replay identically.

### G5. Your lost bag waits in the next night: a reason to press 'Go again'
kind depth, player value 5/5, effort M, risk medium, touches the simulation: True, certain: True

Evidence: On death everything found is gone (main.ts:466-475 pays only if secured; the end screen lists the items as LOST, main.ts:1515-1525). 'Go again' starts a new night with no connection to the last one. The game already knows who caught you (run.lastHit, main.ts:1532).

Proposal: After a death in the city, the best lost item stays in the next city night as a glowing bag about 500-700 px from the start, marked on the minimap and guarded by an elite of the kind that caught you, with its name ('Still has your jacket'). Reach it and the item is in your bag again, and it still has to be extracted. Die or leave without it and it is gone. One bag only, no currency. Replays: an optional field bag {item, by} in RunResult, Suspend and the constructor; the place comes from its own Rng stream off the seed; runs without the field are unchanged. It softens the extraction stake, so the owner decides.

Files: src/night/game/run.ts, src/night/game/loot.ts, src/night/main.ts, src/night/game/render.ts

Check: Test: die with 3 items, start again, expect one bag with the best one, pick it up, replay the log and compare found, score and kills. An abandoned run and Night Orders must not create or show a bag.

### G6. On a gamepad, a dash press picks the first card
kind feel, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: A is dash in a run (main.ts:1991) and 'press the focused button' in menus (main.ts:1984). overlay() focuses the first button one frame after a level-up opens (main.ts:1180), with no waiting time. Someone dashing out of a crowd exactly when the bar fills takes card 1 unseen, for the rest of the night; the same goes for arcana with their permanent price. The code path is certain; how often it happens I did not measure.

Proposal: Interface only: for level-up, arcana and shrine, ignore A and taps on cards for the first 0.4 s (the time the cards need to flip), swallow presses made before that, and show the armed state with a short glint on the focused card. Keys 1-4 may stay instant. The simulation stands still while choosing, so logs are not touched.

Files: src/night/main.ts, src/night/style.css

Check: Test with a faked pad: press A 100 ms after the overlay opens and expect no choice; press at 600 ms and expect card 1.

### G7. The boss bar covers the boss's head, and the Burning Man fire covers you
kind look, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: cards.jpg and the lower right of sheet-run.jpg: The Dogcatcher stands just above the player, and his whole head is behind the wave panel and the boss bar. sheet-boss.jpg: The Chairman's hat touches the bar. The camera is fixed on the player (render.ts:491). run-late.jpg: with the Burning Man fusion the own Stray is almost unreadable. playerOnTop (render.ts:1704-1719) looks only at enemies and particles, not at burningMan (render.ts:1494-1513).

Proposal: While run.boss lives, let the camera lean about a quarter of the way towards the boss, eased, at most 60 px sideways and 50 px up. Or move the boss bar to the lower edge above the XP line during the fight. For the fusion, count run.skill('burningman') as a reason in playerOnTop so the outlined Stray is drawn on top, and leave the front flames in place. inView uses fixed numbers around the player (run.ts:587), so none of this reaches the simulation.

Files: src/night/game/render.ts, src/night/style.css

Check: Pictures with the boss 100 px above the player for all ten bosses: head free. Picture of the fusion at rest and running: outline visible.

### G8. 'SURROUNDED!', stampedes and the Golden Rat burst into boss duels
kind bug, player value 4/5, effort S, risk low, touches the simulation: True, certain: True

Evidence: startWave rolls goldT (40 %, run.ts:418) and eventT (55 % from wave 4, run.ts:420) without looking at the boss, and run.ts:1351-1357 fires them. swarmEvent (run.ts:621-649) then sets 24 + 2 x wave foes in a ring, or a stampede. Yet run.ts:75-78 and 599 state the owner's rule for bosses without an entry (Gnasher, Madame Nine, Scrapjaw, The Landlord): 'a duel: nothing else comes'. In wave 20 that means 62 rats or roaches in Gnasher's ring. The Golden Rat appears more than 580 px away while the fire ring holds you, and the message still says 'CATCH IT!'. StreetLife and rivals already respect the ring.

Proposal: If a boss lives when eventT or goldT comes due, move it to 4 s after the K.O., like the van already waits (exfilPending, run.ts:424, 915), and drop it if the wave ends first. Gate it with the rules number so old nights keep their order of dice; do not change the rolls themselves.

Files: src/night/game/run.ts

Check: Test over 200 seeds with The Landlord alive for 60 s: no swarm and no goldrat until he falls, then both may come. An old log without the rules number replays identically.

### G9. Level-up cards hide the fusion and the price of an evolution
kind interface, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: The card note says only 'Evolves at level 5 into X' (main.ts:1277). Fusions need both parts at level 5 (run.ts:1115-1118), but no card of a part says so; the pair is named only as an icon in the prep panel (main.ts:261-262). Evolving a part first uses one of the two evolution slots, and the fusion does not give it back (run.ts:1166-1169 never lowers evos). With both slots used, further level-5 skills are finished, which a player learns only from a bracket on the level-5 card.

Proposal: Drawing only: on cards of the two parts add a second line with the partner's icon and level: 'Fuses with Live Wire (you have it, level 3)' or 'Fuses with Live Wire (in tonight's hand)'. Give the card a pink corner when you already own the partner. On the evolution card of a part: 'Keep the slot: this one can fuse instead'. In the HUD join the two slots with a small pink thread as soon as both are owned. Whether a fusion should give the slot back is the owner's question.

Files: src/night/main.ts, src/night/style.css

Check: Test: with one part owned, choiceCard of the other contains the partner's name and level. Picture of a level-up with a fusion part.

### G10. After wave 20 nothing new happens, and Heat only makes numbers bigger
kind depth, player value 4/5, effort L, risk medium, touches the simulation: True, certain: True

Evidence: The last enemy that joins is the Bin Mimic (content.ts:544, from: 18). From wave 21 five night events rotate on every second wave (content.ts:617). In the second boss cycle tier only raises health (run.ts:457) and adds II to the name; bosses.ts and bossdefs.ts never read it. Heat multiplies health, damage, spawn rate and score (run.ts:492, 600, 1029; the note at main.ts:306 says 'Enemies tougher, score x').

Proposal: Two steps from parts that exist. (1) Second-cycle bosses: from tier 1 they start with their phase-two moves mixed in and gain one borrowed, marked move (wave, drain or charge from bosses.ts) that their name card announces. (2) Heat gets one named rule per step shown at the choice, for example 1.5x 'Every elite brings a friend', 2x 'Elites carry two traits', 3x 'Bosses do not breathe between moves', instead of further numbers. Both only with the new rules number in the record, and new dice from an own stream. Contents and strength need the owner's yes.

Files: src/night/game/run.ts, src/night/game/bosses.ts, src/night/game/bossdefs.ts, src/night/game/street.ts, src/night/main.ts

Check: Bench: 12 Strays from wave 50 to 60 and each Heat step to wave 15; no hang, every borrowed move has a mark of at least 0.6 s, old logs identical.

### G11. The alley dealer's bargain is taken by running past
kind feel, player value 3/5, effort S, risk low, touches the simulation: True, certain: True

Evidence: street.ts:279: coming within 16 px takes a permanent trade at once (street.ts:52-59, e.g. +20 % damage for -15 max health, +25 % area for -8 % damage). He appears 100-180 px from a player who is usually fleeing (street.ts:129). The text above him is small (streetart.ts:169). Every other bargain needs a moment of standing: idol, claw machine, a rival's choice, van.

Proposal: Hold for 0.7 s within 20 px with the same filling ring the idol uses, and step out to cancel. Draw give in green and take in red on two lines above him while you are near. Gate the hold with the rules number; the two-line text is drawing only and can come first.

Files: src/night/game/street.ts, src/night/gfx/streetart.ts

Check: Test: cross the dealer at walking speed and expect no change of bless; stand 0.7 s and expect the trade once. Old logs without the rules number take it at once as before.

### G12. An update deletes the open night and its loot; add a rules number and pay it out
kind stability, player value 3/5, effort M, risk medium, touches the simulation: True, certain: True

Evidence: offerResume (main.ts:419-431) compares the full content version; if it differs, the text reads 'this night can no longer be restored. Its loot is lost'. The run record has optional fields per feature (run.ts:49-63) but no number for changed rules, so every fix in this list would otherwise break open nights.

Proposal: Add rules?: number to RunResult, Suspend and the Run constructor (missing = 0) and gate each changed rule with run.rules >= n. Compare only that number and the content tables that really changed. Store found items, caps, materials, wave and kills in the suspend data every 30 s as well. If a night cannot be replayed any more, pay it out as if the van had come, with an honest line: 'The city changed. Your bag made it home.'

Files: src/night/game/run.ts, src/night/main.ts

Check: Test: a saved night with rules 0 resumes after rules 1 exists, with the same wave, kills and score. A night with an unknown version puts its items into the stash exactly once.

### G13. A critical or killing hit sounds almost like any other
kind sound, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: dealDamage plays one cue 'hit' for every hit, crit or not, whatever the element or target (run.ts after line 726). It is a short, soft 160 Hz tone (audio.ts:134), and there is no 'crit' cue in the list (audio.ts:3). The picture does tell them apart: gold number, star, short stop on elites (run.ts:680, 711).

Proposal: Add two cues: 'crit' (a bright, short metal snap over the thud, at most every 0.12 s) and 'heavy' for hits on elites and bosses (a lower body, at most every 0.1 s). Colour the normal hit slightly by element: crackle for fire, tick for frost, snap for volt, wet for toxic. The budget for chatter sounds (audio.ts:18, 122) already keeps crowds quiet. play() does not touch the simulation, so logs are unaffected.

Files: src/night/core/audio.ts, src/night/game/run.ts

Check: Blind listen to 10 s of a boss fight with and without crits. Test that the chatter budget still allows at most 7 per 0.1 s. A replay of a log gives the same result.

### G14. Three texts promise something the game does not do
kind interface, player value 2/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: (1) Pockets: '+12% XP and caps' (content.ts:459), but only XP is raised (run.ts:383); caps are added unchanged in collect (run.ts:2034). (2) 'Maxed Out: Reach the level cap of 40' (achievements.ts:75), while the cap is 60, or 75 for Clown Bot (run.ts:390). (3) 'ULTIMATE READY · PRESS Q' is fixed text (main.ts:673), also on a gamepad (Y) or after the key was changed in the settings; the coach tip only handles the pad.

Proposal: (1) Change the text to '+12% XP', or raise caps too behind the rules number if the owner prefers. (2) Name it 'Reach level 40 in a run' and keep id and threshold, so earned ones stay. (3) Build the message with keyOf('ult') or the pad's Y, and drop the key on touch; do the same for WASD, SPACE and Q in the tips.

Files: src/night/data/content.ts, src/night/data/achievements.ts, src/night/main.ts

Check: Bind the ultimate to F, fill the meter, and expect 'PRESS F'. Text test: no passive claims caps unless collect uses it.

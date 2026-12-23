# Audit: world

## Leave alone

- Boss presentation as a whole (render.ts bossFrame, bossBody, bossAura, bossFx, phaseTwoFx, bossFall): anticipation, release, afterimages and deaths are already at the level the small enemies need. Silverback stays as he is.
- game/folk.ts and data/folk.ts: rounds, scenes, memory, Scuff's rail trick, reactions to rides and bosses. The best part of the town.
- game/life.ts, gfx/lifeart.ts and gfx/skies.ts: animals with homes and reasons, footprints, wind, tides, aurora. Only add a record of meeting them.
- The walker painter and the townsfolk work poses, including the uncommitted changes that solve children and elders in size, step and pace. Another session is working in these files.
- The single ideas in game/spots.ts: nine lanterns and the petal storm, singing mushrooms, lighthouse boat, telescope pictures, graves, letters, campfire stories.
- The marker and plate rules in spots.ts that keep signs off faces (tagLow, aboveSign).
- The finished world map with lifting clouds, drawn landmarks and route, and the region titles themselves (world-marsh.jpg, world-meadow.jpg, world-heights.jpg).
- Region art, ground and light of all eight regions, and the Moon Gate plaza (sheet-w1.jpg, sheet-w2.jpg, world-town.jpg).
- Hero designs, own attacks and the Awakening looks and halo. Only timing and follow-through need work, no redraw.
- run-over-attack mixing (species.ts runAttack) and the rule that a swing plays to its end (render.ts:1652-1657).
- Animation fields inside the run such as e.anim and castT: leave the numbers alone and solve everything in the view.
- The creator's free choice: do not lock anything that is free today, only add earned extras.
- The Pit gate stays sealed.

## Findings

### W1. Enemy attacks play at a random moment, strike in the walk pose, and ten kinds never show their attack at all
kind feel, player value 5/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: render.ts:1974 picks the attack frame with floor((this.t * 9 + e.id * 0.37) % (len + 2)), a free-running clock, not the start of the wind-up. The frames have a fixed order: critters.ts QUADS.rat.atk is crouch, crouch, lunge with open jaw, recover. So a hound can lunge while still aiming. When it charges, ai.ts:102 sets tell = false and the renderer falls back to the walk cycle; the skater's shred and the seagull's dive do the same. Only kettle, guest and conductor have a correct pose function (render.ts:165-170). In ai.ts the cases rat, pigeon, roach, moth, plaguerat, bandit, sludge, possum, ghostcat and hypeman never set e.tell, so the attack frames they have in gfx/figures/figures.json (rat 10 = 6 walk + 4 attack, hypeman 14 = 8 + 6) are never shown. The hit flash is always the silhouette of walk frame 0 (figatlas.ts:52, render.ts:1998), even over an attack pose.

Proposal: Give every small enemy a view record like bossView (render.ts:1721): start of the wind-up, its length (e.t or e.cd at the start), time of release. Write one foePose(e): the crouch frames stretch over the real wind-up, the strike frame appears at release and stays for the whole charge (states 2 of hound, skater, seagull), then the recover frame for 0.15 s. For contact kinds, play the four bite frames once when the enemy is within e.r + 12 px of the player, at most every 0.8 s per enemy. The hypeman shouts in time with his buff ring. Take the flash from the current frame with tinted(). Drawing only.

Files: H:/stray-afterhours/src/night/game/render.ts, H:/stray-afterhours/src/night/gfx/figatlas.ts

Check: Unit test foePose with fake enemies: hound at e.t 0.5, 0.25 and 0.01 gives crouch frames, state 2 gives the strike frame, state 3 the rest pose. Contact sheet of all kinds at 0, 50, 100 % wind-up and release. Replay tests must stay identical.

### W2. With Burning Man the own Stray disappears in its own flames for the rest of the night
kind bug, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: run-late.jpg: only a few hair pixels of the hero are visible inside the violet fire. burningMan() in render.ts:1494-1513 puts 3 blazes at double size, 10 blazes and 16 flames around run.py, depth-sorted so front flames cover the body on purpose. playerOnTop() (render.ts:1704-1711), which should draw the hero again with a bright outline, counts only enemies in front and boom or fx particles, never this aura. Trigger: own the fusion Burning Man (molotov + hottrail, the kit fusion of devil, dragon and bull in data/kits.ts:23-25) with no crowd in front.

Proposal: In playerOnTop treat run.skill('burningman') as reason enough (n = 2), so the outlined figure is always on top. In burningMan draw the blazes whose y lies in front of the player at the lower third of the body only (single-size flame instead of blaze), and keep the tall ones behind and at the sides, so the hero stands in a crown of fire instead of behind a curtain. The effect stays as big and bold as now.

Files: H:/stray-afterhours/src/night/game/render.ts

Check: Screenshot with burningman owned and no enemies near, standing and running: head, torso and outline fully visible in 10 of 10 frames.

### W3. Enemies walk on the spot when they stand, and their feet slide when they charge or are slowed
kind feel, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: ai.ts:40 advances e.anim by dt * 7 for every ground enemy whatever its speed. render.ts:1970-1971 calls an enemy moving unless it is frozen, stunned, a structure, a sleeping mimic or playing dead, without looking at its position. Cases that stand still with running legs: slinger between 100 and 150 px from the player (ai.ts, want 130), hypeman between 110 and 150, sniper between 160 and 240 while reloading, and the hound in state 3, whose own comment says it pants and stands still. A frost-slowed rat keeps its full step rate, and a hound charging at 3.6 times speed steps no faster than walking.

Proposal: Keep e.anim untouched (it belongs to the run). In the view keep last x, y and a step phase per enemy id; add travelled distance / stride length of the kind, and ignore knockback when |vx| + |vy| > 20. If it moved less than 0.15 px per frame for 4 frames, show frame 0 with a 1 px breathing lift, plus a fast pant for the hound at rest. Remove ids that are no longer alive. The bounce in render.ts:1975 uses the same phase.

Files: H:/stray-afterhours/src/night/game/render.ts

Check: Unit test: fixed position for 1 s gives a constant frame, speed x2 gives twice the steps, slow 0.5 half of them. Look at a slinger at 130 px and at a resting hound. Replay hashes unchanged.

### W4. Ultimate animation is cut off at its peak, and the hurt pose is hardly ever seen
kind feel, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: render.ts:1649 shows the ult animation only while run.castT > 0.3, and ultimates.ts:60 sets castT to 0.5. With the 0.3 s hit stop (run.ts:1337, time at 15 %) that is about 0.45 s, so at 12 fps it reaches frame 5 of 0-9 (heroes.ts:11-14 names 5 as the key pose) and snaps back to run or idle. The hang in the light and the landing (hero.ts:335-341) are never shown. Any skill that sets castT above 0.3 during the ultimate (e.g. skills.ts:478, 649, 723, 919) restarts the crouch from frame 0. Hurt: hurtT is 0.25 (run.ts:1044), the pose needs hurtT > 0.1, and while hurtT > 0.15 the white flash replaces it about two thirds of the time. Roughly 0.08 s of a 4-frame, 0.29 s animation remains.

Proposal: Give the view its own start times: when run.ultFlash jumps up, play all 10 ult frames once (0.83 s). If the player moves meanwhile, let legs run and arms play it, as runAttack already does. When run.hurtT jumps up, start a 0.29 s hurt animation: one white frame, then frames 0-3 over the idle, or its upper body over the run, with a 2-3 px push of the picture away from the nearest enemy that eases back. No numbers, no input lock.

Files: H:/stray-afterhours/src/night/game/render.ts, H:/stray-afterhours/src/night/gfx/heroes.ts, H:/stray-afterhours/src/night/gfx/species.ts

Check: Test a pure function (animation, frame) = pick(state, view clock): after an ultimate all frames 0-9 appear once, and a skill cast in between does not restart it. After a hit, frames 0-3 appear in order. Frame strips of three Strays.

### W5. Exploring leaves too few traces: record the animals you meet and earn things you can carry
kind depth, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: game/life.ts has 24 resident classes (fox, aurora, koi, crows, ghosts, squirrel, crabs, deep one, wisps and more), but nothing notes that one was met. The save already has an unused field critters?: string[] (world/places.ts:58, the only use in the project). The passport page of the marsh has a single fact, Canal and Hall have none (placetexts.ts:138-151). Rewards out there are mostly decks and trophies. The Mirror offers every garment from the first minute (walker_looks.ts:10-21), while about 28 hand-held things painted for townsfolk (night flowers, lamplighter's pole, watering can, suitcase, shell, ear trumpet: walker_props.ts:121-150) carry folk: true and are never offered.

Proposal: 1) Add a page Who Else Is Awake to the passport: about 20 animals as dark silhouettes, each with one hint line about its habit (e.g. it crosses the snow when nobody moves). Stay calm within sight for 2 seconds and its picture from lifeart is inked in with a small sound. Store ids in world.critters. 2) Finishing a region's facts, toys and animals gives one hand-held thing of that region in the Mirror, e.g. shell for the beach, night flowers for the cemetery. Take nothing away that is free today. 3) On a region's second visit let the line under its title name one open thing (Two stones still dark). Cosmetic only, no currency.

Files: H:/stray-afterhours/src/night/game/life.ts, H:/stray-afterhours/src/night/data/placetexts.ts, H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/gfx/walker_looks.ts, H:/stray-afterhours/src/night/ui/creator.ts, H:/stray-afterhours/src/night/gfx/avatar.ts, H:/stray-afterhours/src/night/data/achievements.ts

Check: Load an old save without critters: page opens empty. Test: a resident in view for 2 s adds its id once. sanitizeAppearance accepts the earned things from other players, and the creator shows them only when earned.

### W6. Every street enemy dies the same way, whatever killed it
kind feel, player value 4/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: render.ts:1202-1215 draws all corpses alike: hop, white flash of walk frame 0, squash flat, fade in 0.38 s. The particle in run.ts:843 carries vx: 0, vy: 0 and no element, although e.burnT, e.poisonT, e.freeze and the knockback e.vx, e.vy are known on that line. Ice shards exist only with the skill Cement Shoes (run.ts:875-880).

Proposal: Fill the existing particle with what is known: knockback direction and a cause taken from freeze, burnT, poisonT. Draw four short deaths from the current sprite in the same time: frozen = breaks into 6-8 hard ice pieces cut from the picture; burning = turns black from the feet up and blows away as ash in rows (bossFall already has the row technique); poisoned = melts into a green puddle; all others = thrown back along the hit, one spin, bounce, dust. Elites keep their gold puff. With over 60 enemies on screen use the present short pop. Only particle fields change: no random numbers, no counts.

Files: H:/stray-afterhours/src/night/game/render.ts, H:/stray-afterhours/src/night/game/run.ts

Check: Replay and saved-night tests give the same hashes. Frame strip of the four deaths for rat, thug and flyer. Frame time of a late fight compared before and after.

### W7. Region title covers prompts and speech bubbles
kind interface, player value 4/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: sheet-w1.jpg top right: the line of Blossom Springs lies across the plate Bench by the pond. sheet-w2.jpg bottom left and world-beach.jpg: the title lies over the beach bar next to a speech bubble. RegionBanner.labels (worldmap.ts:410-420) always draws at 14.5 % of the height for 4.4 s. The system is pushed last (main.ts:650), so it is painted over all bubbles and signs. It never asks where a sign or bubble is.

Proposal: Draw the banner before the labels of Spots and Folk, so words the player needs are always on top. Before it starts and while it runs, test its band against spotter.sign and the bubbles on screen. If something is there, use a small form: name at scale 2, no second line, under the top buttons. Hold it back while a talk or an action is open and show it afterwards. The big title stays for the first visit to a region.

Files: H:/stray-afterhours/src/night/gfx/worldmap.ts, H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/game/hub.ts, H:/stray-afterhours/src/night/game/spots.ts

Check: Screenshots at the pond bench and the beach bar in the first 4 s after entering: plate and bubble fully readable. Same on a phone width of 390 px.

### W8. Deck Wet Paint asks for 3 walls, but the world has only one
kind bug, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: data/boards.ts:105: how: Spray your mark on 3 walls, need: 3, have = Object.keys(world.tags).length. The only tag spot is The free wall in Halfpipe Heights (settle.ts:108) and always writes the same key wall (spots.ts:363). The other two keys are the snowman (tags.snow, spots.ts:319) and the lighthouse boat (tags.boat, spots.ts:290). A player who sprays stays at 1 of 3 forever and gets the deck by rolling a snowball. Decks already earned are stored in world.boards.

Proposal: Add two more free walls where the town has least to do: one on the canal quay and one on the back wall of Workshop Row. The painting code exists; key them wall, wall:canal and wall:workshop, and keep wall for old saves. Let have() count only keys that start with wall. Name the three walls on the passport pages of their quarters, and let Drizzle say where the next one is. This also gives Canal, which now has a stamp, one bench and two gates, something to do.

Files: H:/stray-afterhours/src/night/data/boards.ts, H:/stray-afterhours/src/night/world/settle.ts, H:/stray-afterhours/src/night/game/spots.ts, H:/stray-afterhours/src/night/data/placetexts.ts

Check: Test: a save with snow, boat and wall counts 1 of 3; three walls give the deck; a save that already owns the deck keeps it. Count of tag spots in the built map equals need.

### W9. Minimap shows DRAWING... instead of a map while the player is already riding
kind interface, player value 3/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: worldmap.ts:286 prints DRAWING... and returns until ready is true, and ready needs both the finished small map and its clouds (worldmap.ts:279). The work gets 2.5 ms per frame (main.ts:2060) and runs only while the town is shown. sheet-menu.jpg shows the empty map in the Gear up picture beside finished ones in the later pictures. I did not measure how long it takes.

Proposal: Draw a plain map at once: one colour per tile class from the existing ramps, 256 x 256 pixels scaled by 2, unknown regions as one dark cloud colour, with player arrow and spot dots on top. That is a single pass over 65,536 tiles. Replace it by the painted one with a short vertical wipe when ready. Also start the small map before the large one, give it 8 ms per frame while a menu, dialogue or loading picture is open, and later move it to the existing workers (gfx/crew.ts, groundworker.ts).

Files: H:/stray-afterhours/src/night/gfx/worldmap.ts, H:/stray-afterhours/src/night/main.ts

Check: First frame of the town shows coasts, roads and the arrow. The words DRAWING... no longer exist. Worst frame in the first 10 s not longer than before.

### W10. Light pillars of the sealed gates run straight across both canal bridges and over the player
kind look, player value 3/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: hub.ts:409-417: for each gate a column 12 px wide and 220 px high is drawn additively after the figures, with full strength up to a hard upper edge. The gates stand at town tiles (61,84) and (97,84), the bridges cover columns 57-62 and 96-101, rows 65-70 (world/hub.ts:96-97), so both bridges lie exactly in a pillar. The test onScreen(st.x, st.y - 60, 120) also makes the pillar pop in and out while the gate itself is off screen. hub.ts:394 lights the Depths gate violet (#a07aff) even when it is open and its veil is green.

Proposal: Make the pillar 56 px high from the keystone, 12 px wide at the bottom and 4 at the top, ending in three dithered steps with a few rising runes. Bold at the gate, gone long before the bridge. Draw it in the sorted list at the gate's feet, so figures south of the gate stand in front. Widen the visibility test to the real height, and take the light colour from the same expression as the veil (sealed, open, arena).

Files: H:/stray-afterhours/src/night/game/hub.ts

Check: Screenshots on both bridges and in front of both gates, with the Depths sealed and open: no violet column over the player, light and veil have the same colour.

### W11. Shopkeepers are statues beside living townsfolk
kind feel, player value 3/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: hub.ts:326-337 draws Ma Bodega, Kiln, Vault, Old Rivets, Professor Molt and Lady Clipz with the idle loop at 7 fps and a flip fixed at creation (hub.ts:128-131). hub.ts:442 shows a finished bubble within 70 px whose line depends on floor(n.t / 5), so it changes in mid-reading and ignores what the player does. The townsfolk next to them work, turn, greet and remember. In world-market.jpg the tag MA BODEGA - MERCHANT lies over the sign GEAR of her cart.

Proposal: Keep figures and texts. Turn to the player inside 90 px, play idle2 once as a greeting on the first approach of a visit, and between customers play a short work loop from existing frames (Kiln attack 0-3 with sparks, Vault idle2, Rivets looks at his gate). Show one line per approach, typed letter by letter like the townsfolk, chosen by state first: new stock, boss beaten, loot in the locker, gate now open. Hide the name tag while the station plate is shown.

Files: H:/stray-afterhours/src/night/game/hub.ts, H:/stray-afterhours/src/night/data/npcs.ts, H:/stray-afterhours/src/night/gfx/speech.ts

Check: Walk round Ma Bodega: she faces the player on both sides, greets once and keeps one line until the player leaves. Screenshot: tag and GEAR sign do not overlap.

### W12. Heroes stop and turn without weight: hair and coat never swing on
kind feel, player value 3/5, effort M, risk low, touches the simulation: False, certain: True

Evidence: render.ts:1658-1666 switches from run to idle in one frame, and render.ts:1693-1695 mirrors the picture instantly. Hair and cloth come only from the pose of the current frame (anime.ts:23: cloth * 1.3 + tail * 0.35), so a coat that flies at cloth 1.2 in the run hangs still in the next picture. MOTION has no stop or turn (hero.ts:303-345).

Proposal: Add two short shared moves to MOTION, painted on demand like all others: stop (3 frames, 0.18 s: front foot planted, lean back, cloth and tail swing past the body and settle) and turn (2 frames, 0.08 s: head and shoulders first, coat trailing the old way). Play them in the view only when nothing more important runs, and break them off at once when the player moves, casts or dashes. Input and position stay as they are. Show it first with the coat and long-hair Strays, where it is most visible.

Files: H:/stray-afterhours/src/night/gfx/hero.ts, H:/stray-afterhours/src/night/gfx/heroes.ts, H:/stray-afterhours/src/night/gfx/species.ts, H:/stray-afterhours/src/night/game/render.ts

Check: Contact sheet of stop and turn for all 12 Strays. In play: left, right, left quickly never shows a wrong-facing body for more than 2 frames. Replays unchanged.

### W13. Beaten by a rival Stray, the end screen shows a rat
kind bug, player value 2/5, effort S, risk low, touches the simulation: False, certain: True

Evidence: faces.png: the picture for rival is the crude old rat. ENEMIES has the kind rival (content.ts:570), but SPECS in enemies.ts does not, so foeSprite falls back to SPECS.rat (enemies.ts:434) and foeFace returns it. caughtBy (main.ts:1532-1539) uses foeFace(def.kind) with run.lastHit, and lastHit becomes rival for anything the rival does (run.ts:1453 sets src = e.kind, run.ts:1031 stores it). Trigger: lose the last health to a rival's attack. The name there is only A rival Stray.

Proposal: In caughtBy use the rival who is really there: rivalPicture(run.rivals.foe.id, 'strike', angry) with the name CLASSES[id].title and one trick line about their move. Do the same in the last-runs list. As a guard, let foeSprite warn in development when a kind has no picture, and add a test that every kind in ENEMIES except rival has its own.

Files: H:/stray-afterhours/src/night/main.ts, H:/stray-afterhours/src/night/gfx/enemies.ts, H:/stray-afterhours/src/night/gfx/rivalart.ts

Check: Set lastHit to rival in a test run and open the end screen: portrait and name of that Stray. Old history entries with by: rival still open.

### W14. Before the town goes online: a new look is not sent, and bathing throws players back to the shore
kind bug, player value 1/5, effort M, risk medium, touches the simulation: False, certain: True

Evidence: presence.ts:50 sends the look only in hello when the socket opens, and connect() returns at once while a socket exists (line 46). Saving in the Mirror calls enterHub and joinTown (main.ts:1599, 1918-1927), so others keep seeing the old look until a reconnect. The hot spring moves the player up to 7 tiles in one step (spots.ts:191), while the server allows 260 px/s * dt + 24 px on foot and answers fix (undercity.mjs:18 and 84). hub.ts:191 then puts the bather back on the shore while still in the bathing pose. No player sees this today because the server is not hosted.

Proposal: Add one message look with the same length limit as in hello, passed on to the others and cleaned there by sanitizeAppearance. Let the client send a rest state (sit, soak, fire) with its target; the server accepts one such step of up to 7 tiles after 0.5 s without movement and passes the state on, so others see bathing and fire poses, not only sitting. Do it together with the hosting decision, not before.

Files: H:/stray-afterhours/server/undercity.mjs, H:/stray-afterhours/src/night/net/presence.ts, H:/stray-afterhours/src/night/game/hub.ts, H:/stray-afterhours/src/night/game/spots.ts

Check: Server test with two fake clients: look change arrives, a soak step gives no fix, a 7-tile jump without the rest state still does.

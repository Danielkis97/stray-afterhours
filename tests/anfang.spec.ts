import { test, expect, type Page } from "@playwright/test";

// The first hour: what the pages say is true, the opening, the goal, and the tips at the right moment.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
test.setTimeout(150_000);
async function open(page: Page, query = "?undercity=", before?: string | (() => void)) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  if (before) await page.addInitScript(before);
  await page.goto(`/night.html${query}`, { timeout: 90_000, waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 });
  return errors;
}

test("every keeper is named with every place it is met, and those places are true", async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ "/src/night/" + f), B = await at("data/bell.ts"), L = await at("data/lore.ts"), C = await at("data/content.ts"), D = await at("game/dive.ts"), T = await at("game/tower.ts"), W = await at("world/tower.ts"), bad: string[] = [], all: string[] = [];
    for (let n = 1; n <= 11; n++) {
      const k = L.TOLLS[n - 1].keeper, places: { stage: string; text: string }[] = B.whereOf(n), of = (s: string) => Number(places.find((p) => p.stage === s)?.text.match(/\d+$/)?.[0] ?? 0); all.push(`${k}: ${places.map((p) => p.text).join(", ")}`);
      const city = places.find((p) => p.stage === "city")?.text; // nine of them in another order every night (rules 4), the Landlord last
      if (city !== (k === "landlord" ? "up top, wave 50" : C.BOSS_CYCLE.includes(k) ? "up top, by wave 46" : undefined)) bad.push(`${k} city ${city}`);
      if (of("depths") !== D.DEPTHS_BOSSES.indexOf(k) + 1) bad.push(`${k} depths ${of("depths")}`);
      const f = of("tower"); // the floor it says has a keeper, it is this one, and no floor before it has the same
      const on = (q: number) => W.fixedGoal(q - 1) === "boss" && T.towerKeeper(Math.floor((q - 1) / W.CLIMB), W.quarterOf(q - 1)) === k;
      if (T.TOWER_BOSSES.includes(k) ? !f || !on(f) || Array.from({ length: f - 1 }, (_, i) => on(i + 1)).some(Boolean) : f) bad.push(`${k} tower ${f}`);
    }
    return { bad, all, two: [B.whereOf(12), B.whereOf(13)].map((w) => w[0].text) };
  });
  expect(out.bad, out.all.join("\n")).toEqual([]); expect(out.two).toEqual(["the Tower, floor 12", "the Tower, floor 13"]);
  expect(out.all.join("\n")).toContain("dogcatcher: up top, by wave 46, the Depths, floor 6, the Tower, floor 43");
});

test("no two trophies share an id, and an old save keeps both that once did", async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ "/src/night/" + f), A = await at("data/achievements.ts"), { migrateProfile } = await at("game/loot.ts"), ids: string[] = A.ACHIEVEMENTS.map((a: { id: string }) => a.id);
    const old = migrateProfile({ version: 3, feats: { got: { "boss-broodmother": 77 } } }), fresh = A.checkAchievements(old).map((a: { id: string }) => a.id), nobody = migrateProfile({ version: 3 }); A.checkAchievements(nobody);
    return { twice: ids.filter((id, i) => ids.indexOf(id) !== i), got: A.feats(old).got["nest-broodmother"], told: fresh.includes("nest-broodmother"), none: A.feats(nobody).got["nest-broodmother"] ?? null };
  });
  expect(out).toEqual({ twice: [], got: 77, told: false, none: null });
});

test("nobody is told of sleeping Wakers while all twelve are open, and no page speaks of test builds", async ({ page }) => {
  const errors = await open(page);
  await page.waitForSelector("#cr-save", { state: "visible" }); await expect(page.locator(".creator")).not.toContainText("this device"); await expect(page.locator(".creator")).toContainText("Wakers goes out for you"); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  await expect(page.locator("#hub-net")).toHaveText("THE THIRTEENTH HOUR"); await page.evaluate(`${N}.enterPrep?.()`);
  const out = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ "/src/night/" + f), { heard } = await at("game/keepers.ts"), { NAMED_NPCS } = await at("data/npcs.ts"), A = await at("data/achievements.ts"), { migrateProfile } = await at("game/loot.ts"), g = { depths: false, tower: false, need: 10 };
    const p = migrateProfile({ version: 3, bestWave: 9, perClass: { cat: { runs: 2 }, dog: { runs: 1 }, bear: { runs: 1 }, frog: { runs: 1 } }, history: [{ at: 1, cls: "cat", wave: 9, score: 1, kills: 1, time: 1, how: "extracted" }] });
    const got = A.checkAchievements(p).map((a: { id: string }) => a.id);
    return { says: heard(p, "curator", g), lines: NAMED_NPCS.curator.lines.join(" "), four: got.includes("strays-4"), eight: got.includes("strays-8"), text: A.ACHIEVEMENTS.find((a: { id: string }) => a.id === "strays-4").text, page: document.body.innerText };
  });
  expect(out.says).not.toMatch(/awake|asleep|twitch/i); expect(out.lines).not.toMatch(/asleep|earn them/i); expect(out.four).toBe(true); expect(out.eight).toBe(false); expect(out.text).not.toContain("Unlock");
  expect(out.page).not.toMatch(/playtest|LOCAL/); expect(errors).toEqual([]);
});

test("a page says click to a mouse and tap to a finger", async ({ page }) => {
  await open(page); await page.waitForSelector("#cr-save", { state: "visible" }); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  await page.evaluate(() => document.querySelector<HTMLElement>("#hub-codex")!.click()); await page.mouse.move(4, 4); await expect(page.locator("#codex-tip")).toContainText("Click a skill");
  await page.keyboard.press("Escape");
  await page.evaluate(() => { document.body.dispatchEvent(new PointerEvent("pointerdown", { pointerType: "touch", bubbles: true })); document.getElementById("hub-codex")!.click(); }); await expect(page.locator("#codex-tip")).toContainText("Tap a skill");
});

// ---------------------------------------------------------------- the opening
const save = (p: object) => `localStorage.setItem("stray-night-profile-v3", JSON.stringify(${JSON.stringify(p)}))`;
const stored = (page: Page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "{}"), KEY);

test("the opening plays once for a new save, any key ends it, and it never comes back by itself", async ({ page }) => {
  const errors = await open(page, "?title&opening&undercity="); await page.locator("#wake").click(); await expect(page.locator(".opening")).toBeVisible();
  expect((await stored(page)).first).toEqual({ opening: true }); await expect(page.locator(".op-say")).toHaveText("The old clock of this city has thirteen strokes.");
  await page.waitForFunction(`${N}.opening && ${N}.opening.now() > 1`); await page.keyboard.press("Shift"); await expect(page.locator(".opening")).toBeVisible(); // a key that only helps other keys skips nothing
  await page.keyboard.press("k"); await expect(page.locator(".opening")).toHaveCount(0); await expect(page.locator("#cr-save")).toBeVisible();
  await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 }); await page.locator("#wake").click(); await expect(page.locator("#cr-save")).toBeVisible(); await expect(page.locator(".opening")).toHaveCount(0);
  expect(errors).toEqual([]);
});

test("a save that has been out before is not made to watch it, and neither is a test", async ({ page, browser }) => {
  await open(page, "?title&opening&undercity=", save({ version: 3, stash: [], caps: 0, runs: 3, bestWave: 4 })); expect((await stored(page)).runs).toBe(3);
  await page.locator("#wake").click(); await expect(page.locator("#cr-save")).toBeVisible(); await expect(page.locator(".opening")).toHaveCount(0);
  const other = await browser.newContext(), fresh = await other.newPage(); await open(fresh); await expect(fresh.locator("#cr-save")).toBeVisible(); await expect(fresh.locator(".opening")).toHaveCount(0); await other.close();
});

test("it plays to its end in under forty seconds, every sentence is said, and a tap or a pad button ends it too", async ({ page }) => {
  await page.addInitScript(() => { const p = { id: "Test pad", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; Object.assign(window, { __pad: p }); Object.defineProperty(navigator, "getGamepads", { value: () => [p], configurable: true }); });
  const errors = await open(page); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  const play = async () => { await page.evaluate(() => { const w = window as unknown as { __over: number; __night: { playOpening(f: () => void): void } }; w.__over = 0; w.__night.playOpening(() => { w.__over = 1; }); }); await expect(page.locator(".opening")).toBeVisible(); await page.waitForTimeout(600); }, over = () => page.waitForFunction("window.__over === 1");
  await play(); await page.mouse.click(300, 300); await over(); await expect(page.locator(".opening")).toHaveCount(0);
  await play(); await page.evaluate(() => { (window as unknown as { __pad: { buttons: object[] } }).__pad.buttons[1] = { pressed: true, touched: true, value: 1 }; }); await over(); await page.evaluate(() => { (window as unknown as { __pad: { buttons: object[] } }).__pad.buttons[1] = { pressed: false, touched: false, value: 0 }; });
  const O = await page.evaluate(async () => { const m = await import(/* @vite-ignore */ "/src/night/ui/opening.ts" as string); return { long: m.LENGTH as number, says: (m.SAYS as { at: number; to: number; still: number; text: string }[]) }; });
  expect(O.long).toBeGreaterThan(30); expect(O.long).toBeLessThan(40);
  await play(); const seen: number[] = [];
  for (const s of O.says) { expect(s.to - s.at, s.text).toBeGreaterThan(s.text.length / 22); await page.evaluate((t) => (window as unknown as { __night: { opening: { at(t: number): void } } }).__night.opening.at(t), s.still); await expect(page.locator(".op-say")).toHaveText(s.text.replace(/<[^>]+>/g, "")); seen.push(await inked(page)); }
  expect(Math.min(...seen)).toBeGreaterThan(20); expect(errors).toEqual([]);
});
/** How many different colours the picture shows. */
const inked = (page: Page) => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#op-art")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, s = new Set<number>(); for (let i = 0; i < d.length; i += 4 * 37) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size; });

test("on a screen four times as fast every button of a pad still skips it", async ({ page }) => {
  await page.addInitScript(() => {
    const p = { id: "Test pad", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; Object.assign(window, { __pad: p }); Object.defineProperty(navigator, "getGamepads", { value: () => [p], configurable: true });
    window.requestAnimationFrame = (f) => window.setTimeout(() => f(performance.now()), 4); window.cancelAnimationFrame = (n) => clearTimeout(n);
  });
  const errors = await open(page); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`, undefined, { polling: 50 });
  const hold = (i: number, on: boolean) => page.evaluate(([i, on]) => { (window as unknown as { __pad: { buttons: object[] } }).__pad.buttons[i as number] = { pressed: on, touched: on, value: on ? 1 : 0 }; }, [i, on] as const);
  for (const i of [2, 4, 5, 7, 12, 2, 5, 13]) { // X, the bumpers, a trigger, the cross: none of them is a key of any page
    await page.evaluate(`${N}.playOpening(() => {})`); await expect(page.locator(".opening")).toBeVisible(); await page.waitForTimeout(600); await hold(i, true); await page.waitForTimeout(300); expect(await page.locator(".opening").count(), `button ${i}`).toBe(0); await hold(i, false); await page.waitForTimeout(80);
  }
  expect(errors).toEqual([]);
});

test("whoever watched it from the settings of the title is not made to watch it a second time", async ({ page }) => {
  const errors = await open(page, "?title&opening&undercity="); await page.click("#title-set"); await page.locator('[data-set="opening"]').click(); await expect(page.locator(".opening")).toBeVisible(); await page.waitForTimeout(600); await page.keyboard.press("k");
  await expect(page.locator('[data-set="opening"]')).toBeVisible(); await page.click("#set-done"); await page.locator("#wake").click(); await expect(page.locator("#cr-save")).toBeVisible(); await expect(page.locator(".opening")).toHaveCount(0); expect(errors).toEqual([]);
});

test("the opening can be watched again from the codex and the settings, and gives back what was open", async ({ page }) => {
  const errors = await open(page); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  await page.evaluate(() => document.querySelector<HTMLElement>("#hub-codex")!.click()); await page.click("#to-opening"); await expect(page.locator(".opening")).toBeVisible(); await page.waitForTimeout(600); await page.click("#op-skip"); await expect(page.locator("#to-opening")).toBeVisible();
  await page.keyboard.press("Escape"); await page.click("#hub-settings"); await page.locator('[data-set="opening"]').click(); await expect(page.locator(".opening")).toBeVisible(); await page.waitForTimeout(600); await page.keyboard.press("Escape"); await expect(page.locator('[data-set="opening"]')).toBeVisible();
  expect(errors).toEqual([]);
});

test("whoever wants no movement gets still pictures", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await open(page); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  const same = await page.evaluate(async () => {
    const n = (window as unknown as { __night: { playOpening(f: () => void): void; opening: { at(t: number): void } } }).__night, two = () => new Promise<void>((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok()))); n.playOpening(() => {});
    const c = document.querySelector<HTMLCanvasElement>("#op-art")!, look = async (t: number) => { n.opening.at(t); await two(); return c.toDataURL(); }; return [(await look(17.5)) === (await look(24)), (await look(3)) === (await look(24))];
  });
  expect(same).toEqual([true, false]);
});

// ---------------------------------------------------------------- the goal
test("the town says how many strokes are home and which is next, and makes room for a pinned story", async ({ page }) => {
  const errors = await open(page); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`); const goal = page.locator("#hub-goal");
  await expect(goal).toBeVisible(); await expect(goal).toContainText("0 of 13 strokes home"); await expect(goal).toContainText("Next: a new keeper, up top, from wave 5");
  await expect(page.locator("#quest-note.word.in")).toContainText("You live down here", { timeout: 15_000 }); await expect(page.locator("#quest-note")).toContainText("Wakers goes out for you"); expect((await stored(page)).first.molt).toBe(true);
  const at = (bosses: string[], hung: number[], told = 0) => page.evaluate(([b, h, n]) => { const q = (window as unknown as { __night: { hub: { quests: { link: { profile(): Record<string, unknown>; changed(): void } } } } }).__night.hub.quests.link, p = q.profile(); p.bosses = b; p.bell = { hung: h, told: n }; q.changed(); }, [bosses, hung, told] as const);
  await at(["ratking"], []); await expect(goal).toContainText("One lies at the foot of the bell. Hang it up.");
  await at(["ratking"], [1]); await expect(goal).toContainText("1 of 13 strokes home"); await expect(goal).toContainText("Go and see him in the Hall"); // the story comes first
  await at(["ratking"], [1], 1); await expect(goal).toContainText("Next: a new keeper, up top, from wave 5");
  await page.evaluate(`(() => { const h = ${N}.hub, p = h.quests.link.profile(); p.world.seen = ["met:poppet"]; h.quests.refresh(); const q = h.folk.people.find((f) => f.d.id === "poppet"); h.x = q.x + 18; h.y = q.y + 6; h.quests.talk(q); })()`);
  await page.keyboard.press("Escape"); await expect(page.locator(".tk-ways button")).toHaveCount(2); await page.waitForTimeout(500); await page.keyboard.press("1"); await expect(page.locator("#hub-quest")).toBeVisible(); await expect(goal).toBeHidden();
  await page.keyboard.press("j"); await page.click("[data-pin]"); await page.keyboard.press("Escape"); await expect(page.locator("#hub-quest")).toBeHidden(); await expect(goal).toBeVisible();
  await goal.click(); await expect(page.locator(".stn-bell")).toBeVisible(); expect(errors).toEqual([]);
});

test("the word from the hall waits for the welcome and never lies on the goal it speaks of", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-settings", JSON.stringify({ ui: 1.3 }))); await page.setViewportSize({ width: 1280, height: 720 }); const errors = await open(page); await page.click("#cr-save");
  await page.waitForSelector("#quest-note.word.in", { timeout: 20_000 }); expect(await page.locator("#toasts .toast").count(), "a banner over the word").toBe(0);
  for (const [w, h] of [[1280, 720], [1100, 700], [1440, 810], [844, 390], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(450); // it slides in
    const [n, g] = await page.evaluate(() => ["quest-note", "hub-goal"].map((id) => { const b = document.getElementById(id)!.getBoundingClientRect(); return { l: b.left, t: b.top, r: b.right, b: b.bottom }; }));
    expect(n.l < g.r && g.l < n.r && n.t < g.b && g.t < n.b, `${w}x${h}: ${JSON.stringify([n, g])}`).toBe(false); expect(n.l >= 0 && n.r <= w && n.b <= h, `${w}x${h}: out of the window`).toBe(true);
  }
  expect(errors).toEqual([]);
});

test("the goal is never empty, from the first stroke to a bell of gold, and names nobody who is still a rumour", async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ "/src/night/" + f), { goalOf } = await at("ui/goal.ts"), { TOLLS } = await at("data/lore.ts"), { migrateProfile } = await at("game/loot.ts"), all = Array.from({ length: 13 }, (_, i) => i + 1);
    const p = (n: number, more = {}) => migrateProfile({ version: 3, bosses: TOLLS.slice(0, Math.min(n, 11)).map((t: { keeper: string }) => t.keeper), bell: { hung: all.slice(0, n) }, ...more });
    const whole = (gold: number[]) => goalOf(p(11, { feats: { got: {}, tower: 13, climbs: 1 }, bell: { hung: all, gold } })); // no landmark woken: keepsakes are missing everywhere
    return { steps: all.slice(0, 11).map((n) => goalOf(p(n)).next as string), eleven: goalOf(p(11)), dull: whole([]), four: whole(all.filter((n) => n !== 4)), last: whole(all.slice(0, 12)).next, gold: whole(all) };
  });
  expect(out.dull).toEqual({ count: "The bell is whole · 0 of 13 gold", next: "Gold: Big Cheese, on a wound night" }); expect(out.four).toEqual({ count: "The bell is whole · 12 of 13 gold", next: "Gold: Gnasher, on a wound night" });
  expect(out.last).toBe("Gold: beat yourself on a wound night"); expect(out.gold).toEqual({ count: "The bell is whole · 13 of 13 gold", next: "Every stroke is gold. The hour is yours." });
  for (const s of out.steps) expect(s).toMatch(/^Next: .+, .+ \d+$/); expect(out.steps[7]).toBe("Next: Madame Nine, up top, by wave 46"); expect(out.steps[8]).toBe("Next: The Landlord, up top, wave 50"); expect(out.eleven).toEqual({ count: "11 of 13 strokes home", next: "Next: nobody knows who, the Tower, floor 12" });
});

// ---------------------------------------------------------------- the first nights: radios, tips, plain words
const R = `${N}.run`, KNOWN = (...ids: string[]) => `localStorage.setItem("stray-night-tips", ${JSON.stringify(JSON.stringify(ids))})`;
/** `full`: a night with all three radios and at least one mortar. From rules 4 on every night has something else: one radio, or no mortar at all. */
async function night(page: Page, full = false) {
  await page.waitForSelector("#cr-save", { state: "visible" }); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  await page.evaluate(async (full) => {
    const n = (window as unknown as { __night: { startRun(): void } }).__night; if (!full) return n.startRun();
    const { tonightsWork } = await import(/* @vite-ignore */ "/src/night/game/deeds.ts" as string), { RULES } = await import(/* @vite-ignore */ "/src/night/game/run.ts" as string), clock = Date.now, dice = Math.random; let seed = 0;
    for (let s = 1; s < 500 && !seed; s++) { const w = tonightsWork({ rules: RULES, seed: s }); if (w.radio === 3 && w.mortar > 0 && w.hideout > 0) seed = s; } if (!seed) throw new Error("no such night");
    Date.now = () => seed; Math.random = () => 0; try { n.startRun(); } finally { Date.now = clock; Math.random = dice; } // the night takes its number from the clock and one throw
  }, full); await page.waitForFunction(`${R} && ${R}.phase === "play"`); await page.evaluate(`(() => { const r = ${R}; r.hurtPlayer = () => {}; r.xp = -1e9; })()`);
}

test("a radio says that it is on the air, an arrow leads to it, and it stops in the middle of a word", async ({ page }) => {
  const errors = await open(page, "?undercity=", KNOWN("move", "shield", "mark-gong", "mark-deck", "mark-oak", "mark-sluice", "mark-crane")); await night(page, true);
  const list = page.locator("#objectives"), feed = page.locator("#intel .radio"); await expect(list.locator(".ob-air")).toHaveText("On the air: enemies hit harder, last longer and run faster."); await expect(list).not.toContainText("?");
  await page.evaluate(`${R}.time = 12`); await expect(feed.first()).toContainText("ON THE AIR", { timeout: 20_000 }); await expect(page.locator("#coach")).toHaveAttribute("data-tip", "radio", { timeout: 20_000 }); await expect(page.locator("#coach")).toContainText("Follow the pink arrow");
  // the arrow: drawn while the nearest radio is out of sight, gone while a boss is about and once all are silent
  const arrow = (boss = false) => page.evaluate(async (boss) => {
    const real = (window as unknown as { __night: { run: { px: number; py: number } } }).__night.run, r = boss ? Object.create(real, { boss: { value: {} } }) as typeof real : real, { radioSigns } = await import(/* @vite-ignore */ "/src/night/gfx/objart.ts" as string), c = Object.assign(document.createElement("canvas"), { width: 480, height: 270 }), x = c.getContext("2d")!, ox = r.px - 240, oy = r.py - 135;
    radioSigns(x, { w: 480, h: 270, ox, oy, onScreen: (a: number, b: number, m = 0) => a > ox - m && a < ox + 480 + m && b > oy - m && b < oy + 270 + m }, r, 1); return x.getImageData(0, 0, 480, 270).data.reduce((n, v, i) => n + (i % 4 === 3 && v ? 1 : 0), 0);
  }, boss);
  expect(await arrow()).toBeGreaterThan(200); expect(await arrow(true)).toBe(0);
  // at the mast it complains, and with the mast goes its line in the list
  const buff = await page.evaluate(`(() => { const r = ${R}, o = r.objectives.filter((q) => q.kind === "radio").sort((a, b) => Math.hypot(a.x - r.px, a.y - r.py) - Math.hypot(b.x - r.px, b.y - r.py))[0]; globalThis.__o = o; r.px = o.x + 60; r.py = o.y + 40; return o.buff; })()`) as "damage" | "hp" | "speed";
  await expect(feed.filter({ hasText: "PIRATE RADIO" })).toHaveCount(1, { timeout: 20_000 }); expect(await arrow()).toBeGreaterThan(60);
  await page.evaluate("globalThis.__o.enemies.forEach((e) => { e.dead = true; })"); await expect(feed.filter({ hasText: "OFF THE AIR" })).toHaveCount(1, { timeout: 20_000 });
  await expect(list.locator(".ob-air")).not.toContainText({ damage: "hit harder", hp: "last longer", speed: "run faster" }[buff]);
  await page.evaluate(`${R}.objectives.forEach((o) => { if (o.kind === "radio") o.enemies.forEach((e) => { e.dead = true; }); })`); await expect(list.locator(".ob-air")).toHaveCount(0); expect(await arrow()).toBe(0);
  expect(errors).toEqual([]);
});

test("mortar and hideout explain themselves when you come close, once per save", async ({ page }) => {
  const errors = await open(page, "?undercity=", KNOWN("move", "shield", "radio", "mark-gong", "mark-deck", "mark-oak", "mark-sluice", "mark-crane")); await night(page, true);
  for (const [kind, word] of [["mortar", "has you in range"], ["hideout", "drop shrine keys"]]) {
    await page.evaluate(`(() => { const r = ${R}, o = r.objectives.find((q) => q.kind === "${kind}"); r.px = o.x + 90; r.py = o.y + 90; document.getElementById("coach").classList.add("hidden"); })()`);
    await expect(page.locator("#coach")).toContainText(word, { timeout: 25_000 }); await expect(page.locator("#coach img")).toHaveCount(1);
  }
  const seen = await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-tips")!) as string[]); expect(seen).toEqual(expect.arrayContaining(["mortar", "hideout"])); expect(errors).toEqual([]);
});

test("the first hand of cards, the first evolution, fusion and arcana explain themselves above the cards, and only once", async ({ page }) => {
  const errors = await open(page); await night(page); const tip = page.locator(".page-tip");
  const hand = (put: string) => page.evaluate(`(() => { const r = ${R}, was = r.rollChoices; r.rollChoices = function () { const c = was.call(this); ${put}; return c; }; r.pendingLevels = 1; r.openLevelUp(); })()`), take = async () => { await page.waitForTimeout(500); await page.evaluate(`(() => { const r = ${R}; delete r.rollChoices; })()`); await page.keyboard.press("1"); await expect(page.locator(".levelup")).toHaveCount(0); };
  const clear = async (what: string) => { // it stands above the cards, touches none of them, and nothing leaves the window
    const b = await page.evaluate(() => { const q = (s: string) => [...document.querySelectorAll(s)].map((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }); return { tip: q(".page-tip")[0], cards: q(".levelup .ecard"), go: q(".levelup .modal-actions")[0], w: innerWidth, h: innerHeight }; });
    for (const c of b.cards) expect(b.tip.b, what).toBeLessThanOrEqual(c.t + 1); expect(b.tip.l, what).toBeGreaterThanOrEqual(0); expect(b.tip.r, what).toBeLessThanOrEqual(b.w); expect(b.tip.t, what).toBeGreaterThanOrEqual(0); expect(b.go.b, what).toBeLessThanOrEqual(b.h);
  };
  const large = async (ui: number) => { await page.evaluate(async (ui) => { const S = await import(/* @vite-ignore */ "/src/night/core/settings.ts" as string); S.settings.ui = ui; S.applyUi(); dispatchEvent(new Event("resize")); }, ui); await page.waitForTimeout(250); };
  const EVO = "const s = this.skills[0]; s.level = 5; c[0] = { type: 'skill', id: s.id, level: 6, evo: true }", sizes: [number, number][] = [[1422, 800], [1280, 720], [844, 390], [390, 844]];
  await hand(""); await expect(tip).toHaveAttribute("data-tip", "c-first"); await expect(tip).toContainText("The same card again");
  await page.waitForTimeout(500); await page.keyboard.press("r"); await expect(tip).toHaveAttribute("data-tip", "c-first"); await take(); // dealt again, still the same hand
  await hand(EVO); await expect(tip).toHaveAttribute("data-tip", "c-evo"); await page.waitForTimeout(900); for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await clear(`evolution ${w}x${h}`); }
  for (const ui of [1.15, 1.3]) for (const [w, h] of sizes.slice(0, 2)) { await page.setViewportSize({ width: w, height: h }); await large(ui); await clear(`evolution ${w}x${h}, interface ${ui}`); } // the largest interface: the button to deal again stays in reach
  await large(1); await page.setViewportSize({ width: 1422, height: 800 }); await take();
  const fuse = await page.evaluate(async () => { const C = await import(/* @vite-ignore */ "/src/night/data/content.ts" as string); return { id: C.FUSIONS[0] as string, parts: C.SKILLS[C.FUSIONS[0]].fusion as string[] }; });
  await hand(`for (const id of ${JSON.stringify(fuse.parts)}) if (!this.skill(id)) this.skills.push({ id, level: 5, cd: 1, evo: false, t: 0, data: [] }); c[1] = { type: "skill", id: "${fuse.id}", level: 6, evo: true, fuse: true }`); await expect(tip).toHaveAttribute("data-tip", "c-fuse"); await expect(tip.locator("img")).toHaveCount(2); await take();
  await hand(""); await expect(tip).toHaveCount(0); await take();
  await page.evaluate(`${R}.openArcana()`); await expect(tip).toHaveAttribute("data-tip", "c-arcana"); await page.waitForTimeout(900); for (const [w, h] of sizes) { await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(250); await clear(`arcana ${w}x${h}`); }
  await page.setViewportSize({ width: 844, height: 390 }); await large(1.3); expect(await page.evaluate(() => { const b = document.querySelector(".page-tip")!.getBoundingClientRect(); return b.left >= 0 && b.right <= innerWidth; }), "a phone with the largest interface").toBe(true); await large(1); await page.setViewportSize({ width: 1422, height: 800 }); await page.keyboard.press("1"); await expect(page.locator(".levelup")).toHaveCount(0);
  await page.evaluate(`${R}.openArcana()`); await expect(page.locator(".arcana-pick")).toBeVisible(); await expect(tip).toHaveCount(0); expect(errors).toEqual([]);
});

test("whoever switched the tips off gets none, and the radios still speak", async ({ page }) => {
  await open(page, "?undercity=", `localStorage.setItem("stray-night-settings", JSON.stringify({ ...JSON.parse(localStorage.getItem("stray-night-settings") ?? "{}"), tips: false }))`); await night(page);
  await page.evaluate(`${R}.time = 12`); await expect(page.locator("#intel .radio").first()).toContainText("ON THE AIR", { timeout: 20_000 }); await expect(page.locator("#coach")).toBeHidden();
  await page.evaluate(`(() => { const r = ${R}; r.pendingLevels = 1; r.openLevelUp(); })()`); await expect(page.locator(".levelup .ecard").first()).toBeVisible(); await expect(page.locator(".page-tip")).toHaveCount(0);
});

test("a radio is heard before it is seen, and not across the city", async ({ page }) => {
  await open(page, "?undercity=", `localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: true, music: false, sfxVol: 0, musicVol: 0 }))`); await night(page); // no volume, but the engine runs
  await page.mouse.click(700, 500);
  const at = (dx: number) => page.evaluate(`(async () => { const { Sound } = await import("/src/night/core/audio.ts"), s = Sound.now, r = ${R}, o = r.objectives.find((q) => q.kind === "radio" && !q.done); r.px = o.x + ${dx}; r.py = o.y; await new Promise((ok) => setTimeout(ok, 900)); const word = s.word; await new Promise((ok) => setTimeout(ok, 1800)); return { on: s.layers.get("air")?.gain.value ?? 0, words: s.word - word, state: s.ctx?.state }; })()`) as Promise<{ on: number; words: number; state: string }>;
  await expect.poll(async () => (await at(300)).state, { timeout: 20_000 }).toBe("running"); const near = await at(-60), mid = await at(300), far = await at(2600);
  expect(near.on).toBeGreaterThan(mid.on); expect(mid.on).toBeGreaterThan(0.001); expect(mid.words).toBeGreaterThan(1); expect(far.on).toBeLessThan(0.0005); expect(far.words).toBe(0);
});

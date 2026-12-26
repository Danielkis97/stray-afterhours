import { test, expect, type Page } from "@playwright/test";

// The first hour: what the pages say is true, the opening, the goal, and the tips at the right moment.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
test.setTimeout(150_000);
async function open(page: Page, query = "?undercity=", before?: () => void) {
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
      if (of("city") !== (C.BOSS_CYCLE.indexOf(k) + 1) * 5) bad.push(`${k} city ${of("city")}`);
      if (of("depths") !== D.DEPTHS_BOSSES.indexOf(k) + 1) bad.push(`${k} depths ${of("depths")}`);
      const f = of("tower"); // the floor it says has a keeper, it is this one, and no floor before it has the same
      const on = (q: number) => W.fixedGoal(q - 1) === "boss" && T.towerKeeper(Math.floor((q - 1) / W.CLIMB), W.quarterOf(q - 1)) === k;
      if (T.TOWER_BOSSES.includes(k) ? !f || !on(f) || Array.from({ length: f - 1 }, (_, i) => on(i + 1)).some(Boolean) : f) bad.push(`${k} tower ${f}`);
    }
    return { bad, all, two: [B.whereOf(12), B.whereOf(13)].map((w) => w[0].text) };
  });
  expect(out.bad, out.all.join("\n")).toEqual([]); expect(out.two).toEqual(["the Tower, floor 12", "the Tower, floor 13"]);
  expect(out.all.join("\n")).toContain("dogcatcher: up top, wave 10, the Depths, floor 6, the Tower, floor 43");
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
  await page.click("#hub-codex"); await page.mouse.move(4, 4); await expect(page.locator("#codex-tip")).toContainText("Click a skill");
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
  await open(page, "?title&opening&undercity="); await page.evaluate(save({ version: 3, runs: 3, bestWave: 4 })); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!(${N} && ${N}.startRun)`, undefined, { timeout: 90_000 });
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

test("the opening can be watched again from the codex and the settings, and gives back what was open", async ({ page }) => {
  const errors = await open(page); await page.click("#cr-save"); await page.waitForFunction(`!!${N}.hub`);
  await page.click("#hub-codex"); await page.click("#to-opening"); await expect(page.locator(".opening")).toBeVisible(); await page.waitForTimeout(600); await page.click("#op-skip"); await expect(page.locator("#to-opening")).toBeVisible();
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
  await expect(goal).toBeVisible(); await expect(goal).toContainText("0 of 13 strokes home"); await expect(goal).toContainText("Next: Big Cheese, up top, wave 5");
  await expect(page.locator("#quest-note.word.in")).toContainText("You live down here", { timeout: 15_000 }); await expect(page.locator("#quest-note")).toContainText("Wakers goes out for you"); expect((await stored(page)).first.molt).toBe(true);
  const at = (bosses: string[], hung: number[]) => page.evaluate(([b, h]) => { const q = (window as unknown as { __night: { hub: { quests: { link: { profile(): Record<string, unknown>; changed(): void } } } } }).__night.hub.quests.link, p = q.profile(); p.bosses = b; p.bell = { hung: h }; q.changed(); }, [bosses, hung] as const);
  await at(["ratking"], []); await expect(goal).toContainText("One lies at the foot of the bell. Hang it up.");
  await at(["ratking"], [1]); await expect(goal).toContainText("1 of 13 strokes home"); await expect(goal).toContainText("Dogcatcher, up top, wave 10");
  await page.evaluate(`(() => { const h = ${N}.hub, p = h.quests.link.profile(); p.world.seen = ["met:poppet"]; h.quests.refresh(); const q = h.folk.people.find((f) => f.d.id === "poppet"); h.x = q.x + 18; h.y = q.y + 6; h.quests.talk(q); })()`);
  await page.keyboard.press("Escape"); await expect(page.locator(".tk-ways button")).toHaveCount(2); await page.waitForTimeout(500); await page.keyboard.press("1"); await expect(page.locator("#hub-quest")).toBeVisible(); await expect(goal).toBeHidden();
  await page.keyboard.press("j"); await page.click("[data-pin]"); await page.keyboard.press("Escape"); await expect(page.locator("#hub-quest")).toBeHidden(); await expect(goal).toBeVisible();
  await goal.click(); await expect(page.locator(".stn-bell")).toBeVisible(); expect(errors).toEqual([]);
});

test("the goal is never empty, from the first stroke to a bell of gold, and names nobody who is still a rumour", async ({ page }) => {
  await open(page);
  const out = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ "/src/night/" + f), { goalOf } = await at("ui/goal.ts"), { TOLLS } = await at("data/lore.ts"), { migrateProfile } = await at("game/loot.ts"), all = Array.from({ length: 13 }, (_, i) => i + 1);
    const p = (n: number, more = {}) => migrateProfile({ version: 3, bosses: TOLLS.slice(0, Math.min(n, 11)).map((t: { keeper: string }) => t.keeper), bell: { hung: all.slice(0, n) }, ...more });
    return { steps: all.slice(0, 11).map((n) => goalOf(p(n)).next as string), eleven: goalOf(p(11)) };
  });
  for (const s of out.steps) expect(s).toMatch(/^Next: .+, .+ \d+$/); expect(out.eleven).toEqual({ count: "11 of 13 strokes home", next: "Next: nobody knows who, the Tower, floor 12" });
});

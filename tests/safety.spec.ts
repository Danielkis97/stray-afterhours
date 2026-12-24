import { test, expect, type Page } from "@playwright/test";

// Nothing a player has earned may get lost, and no fault may end the game without a word. Each test starts its own game.
type Item = { id: string; rarity: string; slot: string; upgrade?: number; locked?: boolean };
type Save = { version: number; caps: number; runs: number; stash: Item[]; equipped: Record<string, string>; characters: { name: string }[]; history?: { how: string; wave: number }[] };
const KEY = "stray-night-profile-v3", NIGHT = "stray-night-suspend", N = "(window.__night)";
const run = <T>(page: Page, f: string) => page.evaluate(`((r) => (${f}))(${N}.run)`) as Promise<T>;
const until = (page: Page, f: string) => page.waitForFunction(`((r) => (${f}))(${N}.run)`, undefined, { timeout: 30_000 });
const save = (page: Page, key = KEY) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? "null"), key) as Promise<Save>;
const overlay = (page: Page) => page.locator("#overlay");
test.setTimeout(120_000);

async function open(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140/, () => {}); // nobody else's save reloads this page
  await page.addInitScript(() => { try { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); } catch { /* a test that blocks the storage */ } });
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  return errors;
}
const inTown = (page: Page) => expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
async function town(page: Page) {
  const errors = await open(page);
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 });
  await page.click("#cr-save"); await inTown(page);
  return errors;
}
async function night(page: Page) {
  const errors = await town(page);
  await page.evaluate(`${N}.startRun()`);
  await safe(page);
  return errors;
}
/** Unhurt for the length of the test, and a little way into the night. */
async function safe(page: Page) {
  await page.evaluate(`clearInterval(window.__safe); window.__safe = setInterval(() => { const r = ${N}.run; if (r && r.phase === "play") { r.hp = r.stats.maxHp; r.iframes = 1; } }, 50)`);
  await until(page, "r && r.phase === 'play' && r.time > 0.5");
}
const die = (page: Page) => page.evaluate(`clearInterval(window.__safe); ${N}.run.iframes = 0; ${N}.run.dashT = 0; ${N}.run.hp = 1; ${N}.run.hurtPlayer(9999, { x: 0, y: 0 })`);
/** From now on every write fails, as in a browser whose storage is full. */
const full = (page: Page) => page.evaluate(() => { Storage.prototype.setItem = () => { throw new DOMException("full", "QuotaExceededError"); }; });

test("save & quit, and the same night again from the town", async ({ page }) => {
  const errors = await night(page);
  await until(page, "r.time > 2");
  await page.keyboard.press("Escape");
  const was = await run<{ seed: number; tick: number; kills: number }>(page, "({ seed: r.seed, tick: r.tick, kills: r.kills })");
  await page.click("#save-quit"); await inTown(page);
  expect(await page.evaluate((k) => !!localStorage.getItem(k), NIGHT)).toBe(true);
  await page.reload(); await page.click("#resume-run", { timeout: 60_000 });
  await expect(page.locator("#resume")).toBeVisible({ timeout: 30_000 });
  expect(await run(page, "({ seed: r.seed, tick: r.tick, kills: r.kills })")).toEqual(was);
  await page.click("#resume"); await until(page, `r.phase === 'play' && r.tick > ${was.tick}`);
  expect(errors).toEqual([]);
});

test("a restore can be called off and tried again", async ({ page }) => {
  await night(page);
  await page.keyboard.press("Escape"); await page.click("#save-quit"); await inTown(page);
  await page.reload(); await expect(page.locator("#resume-run")).toBeVisible({ timeout: 60_000 });
  // Escape before the first slice of the replay has run.
  const bar = await page.evaluate(() => { document.getElementById("resume-run")!.click(); const there = !!document.getElementById("resume-bar"); dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })); return there; });
  expect(bar).toBe(true);
  await expect(overlay(page)).toBeHidden(); await inTown(page);
  await page.evaluate(() => new Promise((ok) => setTimeout(ok, 120))); // longer than the replay would have needed to begin
  expect(await page.evaluate(`${N}.run`)).toBeNull();
  await page.click("#hub-portal"); await page.click("#resume-run");
  await expect(page.locator("#resume")).toBeVisible({ timeout: 30_000 });
});

test("leaving the page puts the night away", async ({ page }) => {
  await night(page);
  await until(page, "r.time > 1");
  expect(await page.evaluate((k) => localStorage.getItem(k), NIGHT)).toBeNull();
  await page.reload();
  await expect(page.locator("#resume-run")).toBeVisible({ timeout: 60_000 });
});

test("a torn record of a night gives a way out", async ({ page }) => {
  await night(page);
  await page.keyboard.press("Escape"); await page.click("#save-quit"); await inTown(page);
  await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)!); s.inputs = "%%%"; localStorage.setItem(k, JSON.stringify(s)); }, NIGHT);
  await page.reload(); await page.click("#resume-run", { timeout: 60_000 });
  await expect(page.locator("#copy-report")).toBeVisible({ timeout: 30_000 });
  await page.click("#drop-run"); await expect(page.locator("#drop-run")).toBeVisible(); // it asks twice
  await page.click("#drop-run"); await expect(overlay(page)).toBeHidden();
  expect(await page.evaluate((k) => localStorage.getItem(k), NIGHT)).toBeNull();
});

test("with full storage save & quit keeps the night and says why", async ({ page }) => {
  await night(page);
  await full(page);
  await page.keyboard.press("Escape"); await page.click("#save-quit");
  await expect(page.locator("#save-why")).toBeVisible();
  await expect(page.locator("#savenote")).toBeVisible();
  expect(await run(page, "r.phase")).toBe("paused");
  // Whoever goes anyway finds the night in this tab.
  await page.click("#save-quit"); await inTown(page);
  await page.click("#hub-portal");
  await page.click("#resume-run"); await expect(page.locator("#resume")).toBeVisible({ timeout: 30_000 });
});

test("with blocked storage character and caps survive a visit to the shop", async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(window, "localStorage", { get() { throw new DOMException("blocked", "SecurityError"); } }); });
  await town(page);
  await expect(page.locator("#savenote")).toBeVisible();
  const name = await page.locator("#hub-name").textContent();
  await page.evaluate(`${N}.openShop()`); await page.keyboard.press("Escape");
  await expect(overlay(page)).toBeHidden();
  await page.evaluate(`${N}.openCharacter()`); await expect(page.locator("#cr-save")).toBeVisible();
  await page.click("#cr-save");
  await expect(page.locator("#hub-name")).toHaveText(name!);
});

test("a second tab takes over, and what it earns is not written over", async ({ context, page: a }) => {
  await town(a);
  const b = await context.newPage(); await open(b); await inTown(b);
  await expect(a.locator("#play-here")).toBeVisible();
  // B earns something; A, which still has the old numbers in hand, tries to save them.
  await b.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); p.caps = 4321; localStorage.setItem(k, JSON.stringify(p)); }, KEY);
  await a.evaluate(async () => { const path = "/src/night/game/loot.ts", l = await import(/* @vite-ignore */ path); const p = l.loadProfile(); p.caps = 1; l.saveProfile(p); });
  expect((await save(b)).caps).toBe(4321);
  await a.click("#play-here"); await inTown(a);
  await expect(b.locator("#play-here")).toBeVisible();
  expect((await save(a)).caps).toBe(4321);
});

test("a broken save falls back to the daily copy and says so", async ({ page }) => {
  await town(page);
  await page.evaluate((k) => { const s = localStorage.getItem(k)!, p = JSON.parse(s); p.caps = 777; localStorage.setItem(k + ".bak", JSON.stringify(p)); localStorage.setItem(k, s.slice(0, 200)); }, KEY);
  await page.reload(); await inTown(page);
  await expect(page.locator("#savenote")).toContainText("daily copy");
  await page.click("#note-ok"); await expect(page.locator("#savenote")).toBeHidden();
  expect((await save(page)).caps).toBe(777);
  expect((await page.evaluate((k) => localStorage.getItem(k + ".broken"), KEY))?.length).toBe(200);
});

test("a broken save without a copy starts fresh and hands out the torn one", async ({ page }) => {
  await page.addInitScript((k) => { if (!sessionStorage.getItem("torn")) { sessionStorage.setItem("torn", "1"); localStorage.setItem(k, "{\"version\":3,\"caps\":"); } }, KEY);
  await open(page);
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 });
  await expect(page.locator("#savenote")).toContainText("fresh start");
  const got = page.waitForEvent("download"); await page.click("#note-get");
  expect((await got).suggestedFilename()).toContain("torn");
});

test("export and import bring a save back", async ({ page }) => {
  await town(page);
  const r = await page.evaluate(async (k) => {
    const path = "/src/night/game/loot.ts", l = await import(/* @vite-ignore */ path);
    const p = l.loadProfile(); p.caps = 555; l.saveProfile(p); const text = l.exportProfile();
    p.caps = 1; l.saveProfile(p);
    const no = l.importProfile("{\"hello\":1}"), yes = l.importProfile(text), caps = l.loadProfile().caps, kept = JSON.parse(localStorage.getItem(k + ".bak")!).caps;
    // A file from somebody else: nothing in it can become a piece of the page.
    const bad = JSON.parse(text); bad.world = { ...bad.world, fish: { perch: ["<img src=x onerror=alert(1)>", 2] } }; const took = l.importProfile(JSON.stringify(bad)), tags = /[<>]/.test(l.exportProfile());
    return { no, yes, caps, kept, took, tags };
  }, KEY);
  expect(r).toEqual({ no: false, yes: true, caps: 555, kept: 1, took: true, tags: false });
});

test("a full locker gives the weakest away, never what is worn, legendary or locked", async ({ page }) => {
  await town(page);
  const r = await page.evaluate(async () => {
    const path = "/src/night/game/loot.ts", l = await import(/* @vite-ignore */ path);
    const p = l.loadProfile(), it = (id: string, rarity: string, more = {}) => ({ id, defId: "x", defVersion: 1, origin: null, state: "stash", slot: "hat", name: id, rarity, level: 1, element: null, stats: [], found: 1, ...more });
    p.stash = [it("worn", "common"), it("gold", "legendary"), it("mine", "common", { locked: true }), it("made", "common", { upgrade: 2 }), it("weak", "common"), it("weak2", "common")];
    while (p.stash.length < 401) p.stash.push(it(`u${p.stash.length}`, "uncommon"));
    p.stash.push(it("new", "common")); p.equipped = { hat: "worn" };
    let told = 0; l.onStashTrim((g: unknown[]) => { told = g.length; });
    l.saveProfile(p);
    const ids = p.stash.map((i: { id: string }) => i.id), left = ["worn", "gold", "mine", "made", "new"].filter((q) => ids.includes(q));
    return { n: ids.length, left: left.length, weak: ids.includes("weak") || ids.includes("weak2"), told };
  });
  expect(r).toEqual({ n: 400, left: 5, weak: false, told: 2 });
});

test("death is booked at once: a reload neither loses it nor brings the night back", async ({ page }) => {
  await night(page);
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await page.keyboard.press("Escape"); await page.click("#save-quit"); await inTown(page); // an open night is on the disk
  await page.click("#hub-portal"); await page.click("#resume-run"); await page.click("#resume", { timeout: 30_000 });
  await safe(page); await die(page); await until(page, "r.phase === 'dead'");
  await expect.poll(async () => (await save(page)).history?.length).toBe(1);
  await page.reload(); await inTown(page);
  await expect(page.locator("#resume-run")).toHaveCount(0);
  const p = await save(page); expect(p.history).toHaveLength(1); expect(p.history![0].how).toBe("died"); expect(p.runs).toBe(1);
});

test("one click on Abandon keeps the night, the second ends it, once", async ({ page }) => {
  await night(page);
  await page.keyboard.press("Escape"); await page.click("#quit");
  expect(await run(page, "r.phase")).toBe("paused");
  await expect(page.locator("#quit")).toContainText("again");
  await page.click("#quit"); await expect(page.locator(".end-screen")).toBeVisible();
  expect((await save(page)).history).toHaveLength(1);
  await page.click("#home"); await inTown(page);
  expect((await save(page)).history).toHaveLength(1);
});

test("one bad picture is skipped, the night goes on", async ({ page }) => {
  const errors = await night(page);
  const t = await run<number>(page, "r.tick");
  await run(page, "void (r.districtName = () => { delete r.districtName; throw new Error('one bad picture'); })"); // asked for by the HUD only
  await until(page, `r.tick > ${t} + 30 && r.phase === 'play'`);
  expect(errors.join()).toContain("one bad picture");
  await expect(page.locator("#trip-on")).toHaveCount(0);
});

test("a picture that always fails stops the game, saves the night and offers it again", async ({ page }) => {
  await night(page);
  await until(page, "r.time > 1");
  await run(page, "void (r.districtName = () => { throw new Error('always'); })");
  await expect(page.locator("#trip-on")).toBeVisible();
  const saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), NIGHT);
  expect(saved.time).toBeGreaterThan(0.9);
  await page.keyboard.press("Escape"); await expect(page.locator("#trip-on")).toBeVisible(); // not to be closed by accident
  await page.click("#trip-on");
  await expect(page.locator("#resume")).toBeVisible({ timeout: 30_000 });
  await page.click("#resume"); await until(page, "r.phase === 'play' && r.time > 1.1");
});

test("a fault inside a step throws away that one step", async ({ page }) => {
  await night(page);
  await run(page, "void (r.updateParticles = () => { throw new Error('torn step'); })");
  await expect(page.locator("#trip-town")).toBeVisible();
  const s = await page.evaluate((k) => { const s = JSON.parse(localStorage.getItem(k)!); return atob(s.inputs).length / 3; }, NIGHT);
  expect(s).toBe(await run<number>(page, "r.tick - 1"));
  await page.click("#trip-town"); await inTown(page);
  await expect(overlay(page)).toBeHidden();
  expect(await page.evaluate((k) => !!localStorage.getItem(k), NIGHT)).toBe(true);
});

test("a fault in the trophies still books loot and caps", async ({ page }) => {
  await night(page);
  await run(page, "void (r.caps = 60, r.score = 50000, Object.defineProperty(r, 'killsBy', { get() { throw new Error('no trophies'); } }), r.phase = 'extracted')");
  await expect.poll(async () => (await save(page)).history?.length).toBe(1);
  const p = await save(page); expect(p.caps).toBeGreaterThanOrEqual(160); expect(p.history![0].how).toBe("extracted");
});

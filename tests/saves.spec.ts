import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

// Three saves on the title (ui/slots) and the file that carries one of them (game/saves). What must never happen: a save that
// is lost, that lands in the wrong slot, or that a bad file breaks. The first slot is the save everybody already had.
test.setTimeout(180_000);
const P = "stray-night-profile-v3", N = "stray-night-suspend", W = "window.__night";
const LOOK = async (page: Page) => page.evaluate(async () => (await import(/* @vite-ignore */ "/src/night/gfx/avatar.ts" as any)).DEFAULT_APPEARANCE);
/** A save as it was written before there were slots: only the old names, and fields the game of today does not know. */
const old = (look: unknown, more = {}) => JSON.stringify({ version: 3, accountId: "local-old", stash: [{ id: "hat-1", defId: "x", defVersion: 1, origin: null, state: "equipped", slot: "hat", name: "Old Hat", rarity: "rare", level: 4, element: null, stats: [{ stat: "armor", value: 2 }], found: 5 }], equipped: { hat: "hat-1" }, caps: 777, best: 4200, runs: 9, wins: 1, days: {}, bestWave: 14, unlocked: ["cat", "bear"], bosses: ["ratking"], kills: 321,
  characters: [{ id: "char-1", name: "Marla", appearance: look, created: 1 }], activeCharacter: "char-1", unseen: 0, history: [{ at: 1, cls: "cat", wave: 9, score: 900, kills: 90, time: 3725, how: "died" }], somethingOld: { keep: [1, 2, 3] }, ...more });
const all = (page: Page) => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).sort().map((k) => [k, localStorage.getItem(k)!])));
async function quiet(page: Page) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => { if (!localStorage.getItem("stray-night-sound")) localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); });
  return errors;
}
const title = async (page: Page) => { await page.goto("/night.html?all&title&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#wake")).toBeFocused({ timeout: 90_000 }); };
const town = (page: Page) => expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 });
/** Puts things on the disk without a game running that could write over them. */
async function seed(page: Page, put: Record<string, string>) { await page.goto("/favicon.svg", { waitUntil: "domcontentloaded" }).catch(() => {}); await page.evaluate((put) => { localStorage.clear(); for (const [k, v] of Object.entries(put)) localStorage.setItem(k, v); }, put); }
const SOUND = JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 });

test("the save everybody has is slot one, byte for byte, and a second bed starts with the same settings", async ({ page }) => {
  const errors = await quiet(page); await title(page); const oldest = old(await LOOK(page));
  const was: Record<string, string> = { [P]: oldest, "stray-night-settings": JSON.stringify({ shake: 0.4, ui: 1.15, calmFlash: true }), "stray-night-keys": JSON.stringify({ x: " " }), "stray-night-sound": SOUND, "stray-night-tips": "[\"gem\"]" };
  await seed(page, was); await title(page);
  const one = page.locator("[data-slot='1']"); await expect(one).toContainText("Marla"); await expect(one).toContainText("1 of 13"); await expect(one).toContainText("1 h 02 min"); await expect(one).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("[data-slot='2']")).toContainText("Empty bed"); 
  // The town adds what is new to the save it plays, as it always did, and lays the old one aside untouched. Nothing else moves.
  const met = await all(page), first = met[P]; expect(JSON.parse(first)).toMatchObject(JSON.parse(oldest)); expect(met[`${P}.bak`]).toBe(oldest); was[P] = first; for (const [k, v] of Object.entries(was)) expect(met[k]).toBe(v); expect(Object.keys(met).filter((k) => /\.s[23]$|slot/.test(k))).toEqual([]);
  // Somebody else lies down in the second bed.
  await page.click("[data-slot='2']"); await expect(page.locator("[data-slot='2']")).toHaveAttribute("aria-pressed", "true"); await expect(page.locator("#wake")).toBeFocused();
  let now = await all(page); for (const [k, v] of Object.entries(was)) expect(now[k]).toBe(v); // nothing of the first has moved
  expect(JSON.parse(now["stray-night-settings.s2"])).toMatchObject({ shake: 0.4, ui: 1.15, calmFlash: true }); expect(now["stray-night-keys.s2"]).toBe(was["stray-night-keys"]); expect(JSON.parse(now["stray-night-sound.s2"])).toMatchObject({ enabled: false, sfxVol: 0 });
  await page.click("#wake"); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); await page.fill("#cr-name", "Odd"); await page.click("#cr-save"); await town(page);
  await page.evaluate(() => { const path = "/src/night/game/loot.ts"; return import(/* @vite-ignore */ path).then((l) => { const p = l.loadProfile(); p.caps = 5; l.saveProfile(p); }); });
  now = await all(page); expect(now[P]).toBe(first); expect(JSON.parse(now[`${P}.s2`])).toMatchObject({ caps: 5, characters: [{ name: "Odd" }] }); expect(now["stray-night-slot"]).toBe("2");
  // The next evening the game knows which bed it was, and the way back leads to the old save as it was left.
  await page.click("#hub-settings"); await page.click("[data-set='title']"); await expect(page.locator("#wake")).toBeVisible({ timeout: 90_000 }); await expect(page.locator("[data-slot='2']")).toHaveAttribute("aria-pressed", "true"); await expect(page.locator("[data-slot='2']")).toContainText("Odd");
  await page.click("[data-slot='1']"); await expect(page.locator(".title-menu > small")).toContainText("Marla"); expect((await all(page))[P]).toBe(first); expect((await all(page))["stray-night-slot"]).toBeUndefined();
  await page.click("#wake"); await town(page); await expect(page.locator("#hub-name")).toHaveText("Marla", { timeout: 60_000 }); /* another save: the page is loaded anew behind the closed eye */ await expect(page.locator("#wake")).toHaveCount(0);
  const p = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)!), P); expect(p).toMatchObject({ caps: 777, somethingOld: { keep: [1, 2, 3] }, kills: 321 }); expect(errors).toEqual([]);
});

test("a save goes home to the slot it was read from, whatever is chosen meanwhile", async ({ page }) => {
  await quiet(page); await title(page); const look = await LOOK(page); await seed(page, { [P]: old(look), [`${P}.s2`]: old(look, { caps: 2 }), "stray-night-sound": SOUND }); await title(page);
  const r = await page.evaluate(async (k) => {
    const l = await import(/* @vite-ignore */ "/src/night/game/loot.ts" as any), { kept } = await import(/* @vite-ignore */ "/src/night/core/store.ts" as any);
    const mine = l.loadProfile(); kept.use(2); mine.caps = 1000; l.saveProfile(mine); const two = l.loadProfile(); two.caps = 3; kept.use(1); l.saveProfile(two);
    return [JSON.parse(localStorage.getItem(k)!).caps, JSON.parse(localStorage.getItem(k + ".s2")!).caps];
  }, P); expect(r).toEqual([1000, 3]);
});

test("emptying a bed asks twice, a double click is no answer, and it can be taken back", async ({ page }) => {
  await quiet(page); await title(page); const look = await LOOK(page);
  let was: Record<string, string> = { [P]: old(look), [`${P}.bak`]: old(look, { caps: 1 }), [`${P}.s2`]: old(look, { caps: 2 }), "stray-night-sound": SOUND, [N]: "{\"v\":0}", "stray-night-played": "7200" };
  await seed(page, was); await title(page); await expect(page.locator("[data-slot='1']")).toContainText("2 h 00 min"); const bin = page.locator("[data-wipe='1']"); was = await all(page);
  await bin.dblclick(); await expect(bin).toContainText("Click again"); expect(await all(page)).toEqual(was);
  await page.focus("#title-set"); await expect(bin).not.toContainText("Click again"); await bin.click(); expect(await all(page)).toEqual(was); await page.waitForTimeout(600); await bin.click();
  await expect(page.locator("[data-slot='1']")).toContainText("Empty bed"); const gone = await all(page); expect(gone[P]).toBeUndefined(); expect(gone[N]).toBeUndefined(); expect(gone[`${P}.bak`]).toBeUndefined(); expect(gone[`${P}.s2`]).toBe(was[`${P}.s2`]); // the neighbour sleeps on
  await expect(page.locator("[data-undo='1']")).toBeFocused(); await page.click("[data-undo='1']"); await expect(page.locator("[data-slot='1']")).toContainText("Marla");
  const back = await all(page); for (const [k, v] of Object.entries(was)) expect(back[k], k).toBe(v);
});

test("the file holds everything: records, the open night, settings, keys and sound, and plays on in another bed", async ({ page }) => {
  const errors = await quiet(page); await title(page); await seed(page, { [P]: old(await LOOK(page)), "stray-night-sound": SOUND, "stray-night-settings": JSON.stringify({ shake: 0.3, numbers: "crits" }), "stray-night-keys": JSON.stringify({ x: " " }), "stray-night-played": "4000" });
  await page.goto("/night.html?all&undercity=", { waitUntil: "domcontentloaded" }); await town(page); await page.evaluate(`${W}.startRun()`); await page.waitForFunction(`${W}.run?.phase === "play" && ${W}.run.time > 1.5`, null, { timeout: 30_000 });
  await page.keyboard.press("Escape"); await page.click("#settings"); const at = await page.evaluate(`${W}.run.tick`) as number, got = page.waitForEvent("download"); await page.click("[data-set='export']"); const file = await (await got).path(), text = readFileSync(file, "utf8"), d = JSON.parse(text);
  expect(d).toMatchObject({ game: "thirteen-tolls", save: 1, profile: { caps: 777, somethingOld: { keep: [1, 2, 3] } }, night: { v: 1 }, set: { settings: { shake: 0.3, numbers: "crits" }, keys: { x: " " }, sound: { enabled: false } } }); expect(d.played).toBeGreaterThanOrEqual(4000); expect(Buffer.from(d.night.inputs, "base64").length / 3).toBe(at); // up to this very step
  // Into the third bed, while a night is open here: it must not write over the one that comes in.
  await page.click("[data-set='title']"); await expect(page.locator("#wake")).toBeVisible({ timeout: 90_000 }); await expect(page.locator(".title-menu > small")).toContainText("a night is still open"); const first = await all(page);
  await page.click("[data-slot='3']"); await page.click("#title-set"); await page.setInputFiles("#set-file", file); await expect(page.locator("[data-slot='3']")).toContainText("Marla", { timeout: 90_000 }); await expect(page.locator("[data-slot='3']")).toContainText("1 h 06 min");
  const now = await all(page); expect(JSON.parse(now[`${P}.s3`])).toEqual(d.profile); expect(JSON.parse(now[`${N}.s3`])).toEqual(d.night); expect(JSON.parse(now["stray-night-keys.s3"])).toEqual({ x: " " }); for (const k of [P, N, "stray-night-settings", "stray-night-keys"]) expect(now[k], k).toBe(first[k]);
  await page.click("#wake"); await page.click("#resume-run", { timeout: 90_000 }); await expect(page.locator("#resume")).toBeVisible({ timeout: 60_000 }); expect(await page.evaluate(`${W}.run.tick`)).toBe(at); expect(errors).toEqual([]);
});

test("a night on the screen does not write over the one that comes with a file", async ({ page }) => {
  await quiet(page); await title(page); await seed(page, { [P]: old(await LOOK(page)), "stray-night-sound": SOUND }); await page.goto("/night.html?all&undercity=", { waitUntil: "domcontentloaded" }); await town(page);
  const start = async (t: number) => { await page.evaluate(`${W}.startRun()`); await page.waitForFunction(`${W}.run?.phase === "play" && ${W}.run.time > ${t}`, null, { timeout: 30_000 }); await page.keyboard.press("Escape"); await page.click("#settings"); };
  await start(1); const got = page.waitForEvent("download"); await page.click("[data-set='export']"); const file = await (await got).path(), d = JSON.parse(readFileSync(file, "utf8")); await page.click("#set-done"); await page.click("#save-quit"); await town(page);
  await start(2); await page.setInputFiles("#set-file", file); await expect(page.locator("#resume-run")).toBeVisible({ timeout: 90_000 }); const n = JSON.parse((await all(page))[N]); expect(n.seed).toBe(d.night.seed); expect(n.inputs).toBe(d.night.inputs);
});

test("a file from before still loads, a broken one is refused with a reason and changes nothing", async ({ page }) => {
  const errors = await quiet(page); await title(page); const look = await LOOK(page); await seed(page, { [P]: old(look, { caps: 10 }), [N]: "{\"v\":0}", "stray-night-sound": SOUND, "stray-night-settings": "{\"shake\":0.2}" }); await title(page);
  await page.click("#title-set"); const good = JSON.parse(old(look)), pack = (o: object) => JSON.stringify({ game: "thirteen-tolls", save: 1, profile: good, night: null, set: {}, ...o }), night = { v: 1, content: "x", classId: "cat", gear: {}, seed: 1, heat: 1, locked: [], orders: null, inputs: "AAAA", events: [], savedAt: 1, wave: 1, time: 1 };
  const bad: [string, string][] = [["", "not a Thirteen Tolls save"], ["just words", "not a Thirteen Tolls save"], ["{\"hello\":1}", "not a Thirteen Tolls save"], ["[1,2]", "not a Thirteen Tolls save"], ["null", "not a Thirteen Tolls save"], [old(look).slice(0, 300), "torn"], [pack({}).slice(0, -40), "torn"], [pack({ profile: undefined }), "locker is missing"], [pack({ save: 9 }), "newer version"], [JSON.stringify({ ...good, version: 4 }), "newer version"],
    [JSON.stringify({ ...good, caps: "many" }), "damaged"], [JSON.stringify({ ...good, stash: [{ id: "x" }] }), "piece in the locker"], [JSON.stringify({ ...good, characters: [{ id: "a", name: "b" }] }), "Waker"], [JSON.stringify({ ...good, bosses: 3 }), "damaged"], [pack({ night: { ...night, inputs: "??" } }), "open night"], [pack({ night: { ...night, classId: "nobody" } }), "open night"], [pack({ night: { ...night, gear: { hat: 5 } } }), "open night"]];
  const was = await all(page);
  for (const [text, says] of bad) {
    await page.evaluate(() => document.querySelectorAll(".toast").forEach((t) => t.remove())); await page.setInputFiles("#set-file", { name: "save.json", mimeType: "application/json", buffer: Buffer.from(text) });
    await expect(page.locator(".toast"), text.slice(0, 40)).toContainText(new RegExp(says, "i")); await expect(page.locator(".toast")).toContainText(/nothing was changed/i); expect(await all(page), text.slice(0, 40)).toEqual(was); await expect(page.locator("#set-done")).toBeVisible();
  }
  // The file the game wrote until today: the records alone. It brings those and leaves the rest as it is.
  await page.setInputFiles("#set-file", { name: "save.json", mimeType: "application/json", buffer: Buffer.from("\uFEFF" + old(look)) }); await expect(page.locator("[data-slot='1']")).toContainText("Marla", { timeout: 90_000 });
  const now = await all(page); expect(JSON.parse(now[P])).toMatchObject(good); expect(JSON.parse(now[`${P}.bak`]).caps).toBe(10); expect(now[N]).toBe(was[N]); expect(now["stray-night-settings"]).toBe(was["stray-night-settings"]); expect(errors).toEqual([]);
});

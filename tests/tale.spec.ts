import { test, expect, type Page } from "@playwright/test";

// The story of the game: six chapters told in the town, what they change there, and what old saves make of it
// (src/night/data/tale.ts, game/taletown.ts, gfx/taleart.ts, the first page of ui/journal.ts).
const N = "(window.__night)", KEY = "stray-night-profile-v3", ALL = ["ratking", "dogcatcher", "fatcat", "gatorking", "pigeonqueen", "silverback", "scrapjaw", "mothmother", "madamenine", "broodmother", "landlord"];
test.setTimeout(180_000);
async function town(page: Page, save: object) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(([k, s]) => {
    localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 }));
    if (!sessionStorage.getItem("once")) { sessionStorage.setItem("once", "1"); localStorage.setItem(k, s); }
  }, [KEY, JSON.stringify(save)] as const);
  await page.goto("/night.html", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(`(() => { if (${N}?.hub) return true; const b = document.querySelector("#cr-save"); if (b?.offsetParent) b.click(); return false; })()`, undefined, { timeout: 90_000 }); return errors;
}
const base = { version: 3, stash: [], caps: 400, runs: 12, bestWave: 24, feats: { got: {} } };

test("chapters come one after the other, the strokes have to hang in the bell, and every save finds its place", async ({ page }) => {
  await town(page, base);
  const out = await page.evaluate(async (ALL) => {
    const P = "/src/night/", { dueChapter, tellChapter, sayOf } = await import(P + "game/taletown.ts"), { CHAPTERS, LAST, TOWN, VISITS } = await import(P + "data/tale.ts"), { hungOf, toldOf } = await import(P + "data/bell.ts"), { loadProfile } = await import(P + "game/loot.ts"), { FOLK } = await import(P + "data/folk.ts"), { TOLLS } = await import(P + "data/lore.ts");
    const make = (home: number, more: object = {}) => ({ ...structuredClone(loadProfile()), bosses: ALL.slice(0, Math.min(11, home)), feats: { got: {}, tower: home >= 12 ? 12 : 0, climbs: home >= 13 ? 1 : 0 }, bell: { hung: Array.from({ length: home }, (_, i) => i + 1), ...more } });
    const walk = (p: any) => { const seen: string[] = []; for (let c; (c = tellChapter(p)); ) seen.push(c.title); return seen; };
    const none = make(0), old = make(13), plain: any = { ...make(4) }; delete plain.bell; const odd = make(4, { told: "x" }), far = make(3, { told: 99 }), lying = make(4, { hung: [] });
    // The Tower first: twelve and thirteen are home, but only three keepers. The story waits for its places in the bell.
    const tower = { ...make(3), feats: { got: {}, tower: 13, climbs: 1 }, bell: { hung: [1, 2, 3, 12, 13] } };
    const twelve = CHAPTERS[4]; const flags = (() => { const p: any = make(4); tellChapter(p); tellChapter(p); return p.world.seen.filter((s: string) => s.startsWith("f:tale")); })();
    return { none: dueChapter(none), old: walk(old), after: dueChapter(old), told: toldOf(old), plain: dueChapter(plain), odd: walk(odd), far: [toldOf(far), dueChapter(far)], lying: [dueChapter(lying), hungOf(lying).length], tower: walk(tower), flags,
      steps: [1, 3, 4, 6, 7, 10, 11, 12, 13].map((n) => walk(make(n)).length), late: [sayOf(twelve, [12]).length, sayOf(twelve, [12, 13]).length, sayOf(twelve, [12]) === twelve.say, JSON.stringify(sayOf(twelve, [12, 13])).includes("above my chair")],
      who: CHAPTERS.every((c: any) => FOLK.some((f: any) => f.id === c.who)), last: TOLLS.filter((t: any) => t.keeper && t.n < 12).every((t: any) => LAST[t.keeper]), towns: [...Object.keys(TOWN), ...Object.keys(VISITS)].every((id) => FOLK.some((f: any) => f.id === id)) };
  }, ALL);
  expect(out).toEqual({ none: null, old: ["One", "Four", "Seven", "Eleven", "Twelve", "Thirteen"], after: null, told: 6, plain: null, odd: ["One", "Four"], far: [6, null], lying: [null, 0], tower: ["One"], flags: ["f:tale1", "f:tale2"], steps: [1, 1, 2, 2, 3, 3, 4, 5, 6], late: [6, 6, true, true], who: true, last: true, towns: true });
});

test("Rascal tells the first chapter: his mark, the talk, a lamp that burns, and the first page of the journal", async ({ page }) => {
  const errors = await town(page, { ...base, bosses: ["ratking"], bell: { hung: [1] } });
  await expect.poll(() => page.evaluate(`${N}.hub.tale.due?.title ?? ""`)).toBe("One");
  await page.keyboard.press("j"); await expect(page.locator(".jr-first")).toContainText("Somebody wants a word"); await expect(page.locator(".jr-now")).toContainText("Rascal"); await page.keyboard.press("Escape"); await expect(page.locator(".journal")).toBeHidden();
  await page.waitForFunction(`${N}.hub.folk.people.find((q) => q.d.id === "rascal").x > 200`);
  await page.evaluate(`(() => { const h = ${N}.hub, q = h.folk.people.find((q) => q.d.id === "rascal"); h.x = q.x + 20; h.y = q.y + 6; })()`); await page.waitForTimeout(700); await page.keyboard.press("e");
  await expect(page.locator(".tk")).toBeVisible(); await expect(page.locator(".tk")).toContainText("Thirteen Tolls");
  await expect.poll(async () => { await page.keyboard.press("Enter"); return page.locator(".tk").count(); }, { timeout: 40_000, intervals: [160] }).toBe(0);
  await expect.poll(() => page.evaluate(`JSON.parse(localStorage.getItem("${KEY}")).bell.told`)).toBe(1); expect(await page.evaluate(`[${N}.hub.tale.told, ${N}.hub.tale.due]`)).toEqual([1, null]);
  await page.keyboard.press("j"); await page.click('[data-q="toll"]'); await expect(page.locator(".jr-toll")).toContainText("thirteen, every night"); await expect(page.locator(".jr-last")).toContainText("cheese"); await expect(page.locator(".jr-now")).toContainText("Old Rivets");
  await page.keyboard.press("Escape"); await page.reload({ waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!${N}?.hub`, undefined, { timeout: 90_000 });
  await expect.poll(() => page.evaluate(`[${N}.hub.tale.told, ${N}.hub.tale.due]`)).toEqual([1, null]); expect(errors).toEqual([]);
});

test("everything told: the bell in all its trimmings is drawn, Perpetua sits there, and nobody has to walk through her", async ({ page }) => {
  const errors = await town(page, { ...base, bosses: ALL, feats: { got: {}, tower: 13, climbs: 1 }, bell: { hung: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13], told: 6, ends: ["12", "13", "all"] } });
  await expect.poll(() => page.evaluate(`${N}.hub.tale.told`)).toBe(6);
  await page.evaluate(`(() => { const h = ${N}.hub; h.x = h.tale.snail.x + 6; h.y = h.tale.snail.y + 20; })()`); await page.waitForTimeout(1200); await expect(page.locator("#hub-prompt")).toContainText("Perpetua");
  await page.keyboard.down("w"); await page.waitForTimeout(700); await page.keyboard.up("w"); expect(await page.evaluate(`${N}.hub.y > ${N}.hub.tale.snail.y`)).toBe(true);
  expect(errors).toEqual([]);
});

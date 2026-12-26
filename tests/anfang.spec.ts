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

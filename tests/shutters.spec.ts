import { expect, test, type Page } from "@playwright/test";
import { freshlyOpen, shutSign, tileOpen, SHOPS, TILES } from "../src/night/game/shutters";
import { migrateProfile, type Profile } from "../src/night/game/loot";

// The town of a new save opens step by step (game/shutters); a save that was there before keeps every door it had.
const save = (more: object) => migrateProfile({ version: 3, stash: [], caps: 0, runs: 0, ...more }) as Profile;
const shut = (p: Profile) => [...Object.keys(SHOPS).filter((s) => shutSign(p, s)), ...Object.keys(TILES).filter((t) => !tileOpen(p, t))];

test("a new save opens with the nights, and every step is told once", () => {
  const p = save({ first: { molt: true, steps: true } });
  expect(shut(p)).toEqual(["merchant", "board", "workshop", "shelter", "codex", "journal", "trophies", "passport", "orders"]); expect(freshlyOpen(p)).toBeNull();
  p.runs = 1; expect(shut(p)).toEqual(["workshop", "shelter", "passport", "orders"]); expect(freshlyOpen(p)?.title).toBe("Two shutters go up"); expect(freshlyOpen(p)).toBeNull();
  p.pals = { bond: { mochi: 1 } } as never; expect(shut(p)).toEqual(["workshop", "passport", "orders"]); // somebody freed in the first night waits in the Shelter
  p.runs = 2; expect(shut(p)).toEqual([]); expect(freshlyOpen(p)?.title).toBe("The whole town is awake"); expect(freshlyOpen(p)).toBeNull();
});
test("whoever played before finds nothing shut and hears nothing about it", () => {
  for (const runs of [0, 1, 7]) { const p = save({ runs, first: { opening: true, molt: true } }); expect(shut(p)).toEqual([]); expect(freshlyOpen(p)).toBeNull(); }
  expect(shut(save({ runs: 5 }))).toEqual([]);
});

async function town(page: Page, p: object) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript((s) => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); if (!localStorage.getItem("stray-night-profile-v3")) localStorage.setItem("stray-night-profile-v3", s); }, JSON.stringify(p));
  await page.goto("/night.html?undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => { if ((window as any).__night?.hub) return true; const b = document.querySelector<HTMLElement>("#cr-save"); if (b?.offsetParent) b.click(); return false; }, undefined, { timeout: 90_000 }); return errors;
}
test("in the town a shut shop says when it opens, and an old save finds its merchant", async ({ page, context }) => {
  test.setTimeout(150_000);
  const errors = await town(page, { version: 3, stash: [], caps: 0, runs: 0, first: { opening: true } });
  await expect(page.locator("#hub-portal")).toBeVisible(); await expect(page.locator("#hub-locker")).toBeVisible(); await expect(page.locator("#hub-codex")).toBeHidden(); await expect(page.locator("#hub-orders")).toBeHidden();
  const sign = (p: Page) => p.evaluate(() => (window as any).__night.hub.stations.filter((s: any) => s.shut).map((s: any) => s.id)); expect(await sign(page)).toEqual(["merchant", "board", "workshop", "shelter"]);
  await page.evaluate(() => { const h = (window as any).__night.hub, s = h.stations.find((q: any) => q.id === "merchant"); h.x = s.x; h.y = s.y + 14; });
  await expect(page.locator("#hub-prompt")).toContainText("Closed. Opens after your first night"); await expect(page.locator("#hub-prompt")).not.toContainText("Browse");
  const other = await (await context.browser()!.newContext()).newPage(), more = await town(other, { version: 3, stash: [], caps: 50, runs: 6, first: { opening: true, molt: true } });
  await expect(other.locator("#hub-codex")).toBeVisible(); await expect(other.locator("#hub-orders")).toBeVisible(); expect(await sign(other)).toEqual([]); expect([...errors, ...more]).toEqual([]);
});

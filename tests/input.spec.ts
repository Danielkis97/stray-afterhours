import { test, expect, type Page } from "@playwright/test";

// Everything a player can press: keys, a gamepad, a finger. Each test starts its own game and waits for states, not for times.
type Foe = { x: number; y: number; hp: number; max: number };
type AnyRun = {
  phase: string; time: number; level: number; wave: number; ult: number; ultT: number; rerolls: number; px: number; py: number; hp: number; iframes: number; keys: number; bossIntro: number; dashCd: number;
  stats: { maxHp: number }; choices: unknown[]; arcanaChoices: string[]; arcana: string[]; boss: Foe | null; objectives: { kind: string; x: number; y: number; used?: boolean }[];
  openLevelUp(): void; openArcana(): void; spawnBoss(kind: string, tier: number): void; devSkipWave(n: number): void; onEvent(kind: string, text: string, data?: unknown): void;
};
type Night = { run: AnyRun | null; hub: { x: number; y: number } | null; startRun(): void; input: { pad: { active: boolean } } };
const N = "(window.__night)";
const run = <T>(page: Page, f: string) => page.evaluate(`((r) => (${f}))(${N}.run)`) as Promise<T>;
const until = (page: Page, f: string) => page.waitForFunction(`((r, n) => (${f}))(${N}.run, ${N})`, undefined, { timeout: 30_000 });
const overlay = (page: Page) => page.locator("#overlay");
const LEVEL = "(r.pendingLevels = 1, r.openLevelUp())";
test.setTimeout(120_000);

async function town(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140/, () => {}); // nobody else's save reloads this page
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 });
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.tap("#cr-save"); else await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  return errors;
}
/** Straight into a night, unhurt for the length of the test. */
async function night(page: Page) {
  const errors = await town(page);
  await page.evaluate(`${N}.startRun(); setInterval(() => { const r = ${N}.run; if (r && r.phase === "play") { r.hp = r.stats.maxHp; r.iframes = 1; } }, 50)`);
  await until(page, "r && r.phase === 'play' && r.time > 0.3");
  return errors;
}
/** A gamepad the test holds: press(i) goes down for a few pictures and up again. */
async function pad(page: Page) {
  await page.addInitScript(() => {
    const p = { id: "Test pad", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) };
    (window as unknown as { __pad: unknown }).__pad = p;
    Object.defineProperty(navigator, "getGamepads", { value: () => [(window as unknown as { __pad: unknown }).__pad], configurable: true });
  });
  const frames = (n: number) => page.evaluate((n) => new Promise<void>((ok) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : ok()); go(); }), n);
  return {
    frames,
    async press(i: number) {
      for (const on of [true, false]) { await page.evaluate(([i, on]) => { (window as unknown as { __pad: { buttons: object[] } }).__pad.buttons[i as number] = { pressed: on, touched: on, value: on ? 1 : 0 }; }, [i, on]); await frames(3); }
    },
    async axis(i: number, v: number) { await page.evaluate(([i, v]) => { (window as unknown as { __pad: { axes: number[] } }).__pad.axes[i] = v; }, [i, v]); await frames(2); },
  };
}
const A = 0, B = 1, Y = 3, MENU = 9;

test("the ultimate button works from the first second", async ({ page }) => {
  const errors = await night(page);
  await run(page, "void (r.ult = 1)");
  await page.click("#btn-ult");
  await until(page, "r.ult < 1");
  expect(errors).toEqual([]);
});

test("the hint for the ultimate names the key the player bound", async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem("stray-night-keys", JSON.stringify({ x: "q" })));
  await night(page);
  await run(page, "void (r.ult = 1, r.onEvent('ultready', ''))");
  await expect(page.locator("#toasts")).toContainText("PRESS X");
  await page.keyboard.press("x");
  await until(page, "r.ult < 1");
});

test("a card key without a card leaves the cards on the table", async ({ page }) => {
  await night(page);
  await run(page, `void ${LEVEL}`);
  await expect(page.locator("[data-choice]")).toHaveCount(3);
  await page.keyboard.press("4");
  await expect(page.locator("[data-choice]")).toHaveCount(3);
  expect(await run(page, "r.phase")).toBe("levelup");
  await page.keyboard.press("1");
  await until(page, "r.phase === 'play'");
  await expect(overlay(page)).toBeHidden();
});

test("a missing Triad card is no card either, and lost cards come back", async ({ page }) => {
  await night(page);
  await run(page, "void (r.openArcana(), r.arcanaChoices.splice(1))");
  await page.keyboard.press("3");
  await expect(page.locator(".arcana-pick")).toBeVisible();
  expect(await run(page, "r.phase")).toBe("arcana");
  await page.keyboard.press("1");
  await until(page, "r.phase === 'play' && r.arcana.length === 1");
  // Cards that were lost on the way (nobody drew them): the night asks again instead of standing still.
  await run(page, "void (r.keep = r.onEvent, r.onEvent = () => {}, r.pendingLevels = 1, r.openLevelUp(), r.onEvent = r.keep)");
  await expect(page.locator("[data-choice]")).toHaveCount(3);
});

test("the town shows its messages, over the menus too", async ({ page }) => {
  await town(page);
  await page.evaluate((k) => { const p = JSON.parse(localStorage.getItem(k)!); p.caps = 99_999; localStorage.setItem(k, JSON.stringify(p)); }, "stray-night-profile-v3");
  await page.evaluate(`${N}.openShop()`);
  await page.locator("[data-buy]:not([disabled])").first().click();
  await expect(page.locator("#toasts .toast").first()).toBeVisible();
  // Nothing lies over it: the topmost element there is the message or lets the click through to what is under it.
  expect(await page.evaluate(() => Number(getComputedStyle(document.getElementById("toasts")!).zIndex) > Number(getComputedStyle(document.getElementById("overlay")!).zIndex))).toBe(true);
});

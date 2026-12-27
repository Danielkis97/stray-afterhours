import { expect, test, type Page } from "@playwright/test";
import { closest } from "../src/night/data/codex";

// The last page of a night is a slip of the toll office: what is on it is true, nothing lies over it, and whoever caught you
// stands on the other side. And a stone that is picked up sparkles.
test.setTimeout(150_000);
const N = "window.__night";
async function night(page: Page, w: number, h: number) {
  await page.routeWebSocket(/:3140/, () => {}); await page.setViewportSize({ width: w, height: h });
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); await page.click("#cr-save"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  await page.evaluate(`${N}.startRun()`); await page.waitForFunction(`${N}.run?.phase === "play"`, undefined, { timeout: 30_000 });
}
const fall = (page: Page, by: string) => page.evaluate((by) => { const r = (window as any).__night.run; Object.assign(r, { score: 48210, kills: 1312, level: 31, time: 803, caps: 220, bossKills: 2 }); r.hurtPlayer = () => {}; r.lastHit = by; r.phase = "dead"; r.onEvent("dead", ""); }, by);
const boxes = (page: Page) => page.evaluate(() => { const q = (s: string) => { const r = document.querySelector(s)!.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; }; return { slip: q(".slip"), seal: q(".slip-stamp"), last: q(".slip .report + .report div:last-child b"), foe: document.querySelector(".end-foe") ? q(".end-foe") : null }; });
const apart = (a: { l: number; t: number; r: number; b: number }, b: typeof a) => a.r <= b.l || b.r <= a.l || a.b <= b.t || b.b <= a.t;

test("the slip says what the night was, the stamp lies on no number, and the Rat King stands opposite", async ({ page }) => {
  const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message)); await night(page, 1422, 800); await fall(page, "ratking");
  await expect(page.locator(".slip")).toBeVisible({ timeout: 20_000 }); await expect(page.locator(".slip.sealed.fell")).toBeVisible({ timeout: 8000 });
  await expect(page.locator(".slip h2")).toHaveText("Not your last life."); const said = await page.locator(".slip .report b").allTextContents(); expect(said.slice(0, 2).concat(said.slice(3, 6))).toEqual(["48,210", "13:23", "1,312", "31", "2"]);
  await page.waitForTimeout(900); const b = await boxes(page); expect(apart(b.seal, b.last)).toBe(true); expect(b.seal.b).toBeLessThanOrEqual(b.slip.b); expect(b.foe).not.toBeNull(); expect(apart(b.foe!, b.slip)).toBe(true); expect(b.foe!.r).toBeLessThanOrEqual(1422);
  // News of a trophy may hang over the picture, never over the slip.
  const over = await page.evaluate(() => { const s = document.querySelector(".slip")!.getBoundingClientRect(); return [...document.querySelectorAll(".tro-new")].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.left < s.right && r.right > s.left && r.top < s.bottom && r.bottom > s.top; }).length; }); expect(over).toBe(0);
  // On a phone there is no room beside it: the slip alone, inside the window.
  await page.setViewportSize({ width: 390, height: 844 }); await expect(page.locator(".end-foe")).toBeHidden(); const p = await boxes(page); expect(p.slip.l).toBeGreaterThanOrEqual(0); expect(p.slip.r).toBeLessThanOrEqual(390); expect(apart(p.seal, p.last)).toBe(true); expect(errs).toEqual([]);
});

test("a click goes straight to the last figure, and with calm motion everything is there at once", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" }); await night(page, 1280, 720); await fall(page, "bandit");
  await expect(page.locator(".slip.calm.sealed")).toBeVisible({ timeout: 20_000 }); expect((await page.locator(".slip .report b").allTextContents())[0]).toBe("48,210"); await expect(page.locator(".end-foe")).toBeVisible();
  const quick = await page.evaluate(async () => { const { runSlip, slipHtml } = await import("/src/night/ui/tollslip.ts" as any), box = document.createElement("div"); document.body.append(box); const s = { how: "home", no: 7, who: "Hotshot", over: "x", title: "y", rows: Array.from({ length: 8 }, (_, i) => [`R${i}`, "9,999"]), small: "z" }; box.innerHTML = slipHtml(s); const cues: string[] = []; runSlip(box, s, [], [], false, (c: string) => cues.push(c));
    const b = box.querySelector(".report b")!, before = b.textContent; dispatchEvent(new PointerEvent("pointerdown")); const after = b.textContent, sealed = !!box.querySelector(".slip.sealed.home"); box.remove(); return { before, after, sealed, cues }; });
  expect(quick).toEqual({ before: "\u00a0", after: "9,999", sealed: true, cues: ["heavy"] });
});

test("a stone that is picked up opens in its colour and lights the edge of whoever took it; what still lies there does not", async ({ page }) => {
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  const seen = await page.evaluate(async () => { const { Glints } = await import("/src/night/gfx/glints.ts" as any), g = new Glints(), p = { kind: "xp", v: 60, x: 0, y: 0, age: 1, pulled: true }, lies = { kind: "xp", v: 1, x: 0, y: 0, age: 1 }; const out: unknown[] = [];
    g.step([p, lies], 0.016); out.push(g.list.length); p.age = -1; g.step([lies], 0.016); out.push(g.list.length, g.list[0].col, g.rim.k > 0.8); lies.age = -1; g.step([], 0.016); out.push(g.list.length); for (let i = 0; i < 30; i++) g.step([], 0.016); out.push(g.list.length, g.rim.k); return out; });
  expect(seen).toEqual([0, 1, "#ffd25c", true, 1, 0, 0]);
});
test("the last page names the skill that is closest, and stops when all are earned", () => {
  const none = closest("cat", { bestWave: 0, bosses: [] })!; expect([none.goal.text, none.have, none.left]).toEqual(["Finish a night", 0, 8]);
  const near = closest("cat", { bestWave: 13, bosses: ["ratking"], runs: 6, kills: 900, bestEvos: 1 })!; expect([near.goal.text, near.have, near.goal.need, near.left]).toEqual(["Reach wave 15", 13, 15, 3]);
  expect(closest("cat", { bestWave: 40, bosses: ["a", "b", "c"], runs: 60, kills: 9000, bestEvos: 4 })).toBeNull();
});

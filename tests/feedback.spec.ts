import { expect, test, type Page } from "@playwright/test";

// What testers wrote on 28 December: sliders out of line, the title starting over, hair that would not take a colour, a
// hat that would not come off, a choice one had to scroll through, and houses one runs into without seeing why.
test.use({ viewport: { width: 1422, height: 800 } });
const quiet = async (page: Page) => { await page.routeWebSocket(/:3141/, () => {}); await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 }))); };
const town = async (page: Page) => { await quiet(page); await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" }); await page.click("#cr-save", { timeout: 60_000 }); await page.click("#hub-portal", { timeout: 60_000 }); await expect(page.locator("#lobby")).toBeVisible(); };

test("settings: all sliders begin and end at the same place and tell their number", async ({ page }) => {
  await town(page); await page.click("#open-settings"); await expect(page.locator("#set-shake")).toBeVisible();
  const at = await page.locator(".settings .vols input").evaluateAll((l) => l.map((i) => { const r = i.getBoundingClientRect(); return `${Math.round(r.left)}-${Math.round(r.right)}`; }));
  expect(at).toHaveLength(3); expect(new Set(at).size).toBe(1);
  await page.locator("#set-shake").fill("0.3"); await expect(page.locator("#set-shake + output")).toHaveText("30%"); await expect(page.locator("#set-shake").locator("xpath=..")).toContainText("SHAKE");
});

test("the title does not start over after settings or help", async ({ page }) => {
  await quiet(page); await page.goto("/night.html?all&title&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#wake")).toBeFocused({ timeout: 90_000 }); await page.waitForTimeout(1500);
  const moving = () => page.evaluate(() => document.getAnimations().filter((a) => (a.effect as KeyframeEffect | null)?.target?.closest(".title-page") && Number((a.effect as KeyframeEffect).getComputedTiming().iterations) < 5 && a.playState === "running").length);
  const light = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#title-art")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 64) n += d[i] + d[i + 1] + d[i + 2]; return n / (d.length / 64); });
  const was = await light();
  for (const [open, id] of [["#title-set", "#set-done"], ["#title-how", ""]] as const) {
    await page.click(open); if (id) await page.click(id); else await page.keyboard.press("Escape");
    await expect(page.locator(".title-page")).toHaveClass(/still/); expect(await moving()).toBe(0); expect(await light()).toBeGreaterThan(was * 0.8); await expect(page.locator(open)).toBeFocused();
  }
});

test("mirror: a colour for the hair is seen at once, a hat comes off, and one can start over", async ({ page }) => {
  await quiet(page); await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 60_000 });
  const pic = () => page.evaluate(async () => { await new Promise((r) => setTimeout(r, 500)); return [...document.querySelectorAll<HTMLCanvasElement>(".cr-opts button[aria-pressed='true'] canvas")].map((c) => { const d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data; let r = 0, b = 0; for (let i = 0; i < d.length; i += 4) { r += d[i]; b += d[i + 2]; } return b - r; })[0]; });
  await page.click('[data-opt="hair:none"]'); const before = await pic(); await page.click('[data-color="hair:#4a8af0"]');
  await expect(page.locator(".cr-slot.on em")).toHaveText("Dyed crop"); expect(await pic()).toBeGreaterThan(before + 20_000);
  await page.click('[data-rail="extras"]'); await page.click('[data-opt="headwear:witch"]'); await expect(page.locator('[data-off="headwear"]')).toBeVisible();
  await page.click('[data-rail="stray"]'); await page.click('[data-step="hair:1"]'); await expect(page.locator("#cr-hat")).toBeVisible();
  await page.click('[data-rail="extras"]'); await page.click('[data-off="headwear"]'); await expect(page.locator(".cr-slot.on em")).toHaveText("None"); await expect(page.locator('[data-off="headwear"]')).toHaveCount(0);
  await page.click("#cr-undo"); await expect(page.locator("#cr-undo")).toBeDisabled();
  await page.click('[data-rail="stray"]'); await page.click('[data-arch="smooth"]'); await expect(page.locator('[data-color^="fur:"]')).toHaveCount(0); await page.click('[data-arch="whiskered"]'); await expect(page.locator('[data-color^="fur:"]').first()).toBeVisible();
});

for (const [w, h] of [[1422, 800], [1280, 720], [1920, 1080]] as const) test(`choosing somebody fits one screen at ${w}x${h}, on every page and for everybody`, async ({ page }) => {
  await page.setViewportSize({ width: w, height: h }); await town(page); await page.click('[data-heat="3"]');
  const over = await page.evaluate(() => { const q = <T extends HTMLElement>(s: string) => document.querySelector<T>(s)!, out: string[] = []; for (const sp of [...document.querySelectorAll<HTMLElement>("#picks [data-sp]")].map((b) => b.dataset.sp)) { q(`[data-sp="${sp}"]`).click(); for (const t of ["who", "skills", "cred"]) { q(`[data-prep="${t}"]`).click(); for (const s of ["#lobby", ".prep-page", ".hero"]) { const e = q(s); if (e.scrollHeight > e.clientHeight + 1) out.push(`${sp} ${t} ${s} ${e.scrollHeight}/${e.clientHeight}`); } } } return out; });
  expect(over).toEqual([]); await expect(page.locator("#start")).toBeInViewport({ ratio: 1 }); await expect(page.locator("#picks [data-sp]").last()).toBeInViewport({ ratio: 1 });
});

test("a turned phone or another window: the faces still fill their frames", async ({ page }) => {
  await town(page); const fills = () => page.locator("#picks img[data-face]").evaluateAll((l) => Math.min(...l.map((i) => i.getBoundingClientRect().width / i.parentElement!.clientWidth)));
  for (const [w, h] of [[1024, 600], [390, 844], [844, 390], [1024, 768], [1422, 800]]) { await page.setViewportSize({ width: w, height: h }); await expect.poll(fills, { message: `${w}x${h}` }).toBeGreaterThan(0.94); }
});

test("who runs into a house sees the edge that holds him, and only then", async ({ page }) => {
  await town(page); await page.click("#start"); await page.waitForFunction("window.__night.run?.phase === 'play' && window.__night.run.time > 0.3");
  const on = () => page.evaluate(async () => { const m = await import("/src/night/gfx/bump.ts" as any); return m.bump.on as number; });
  await page.evaluate(() => { const r = (window as any).__night.run, b = r.map.buildings.find((b: any) => b.w >= 8 && [-30, -15, 0, 15, 30].every((k) => !r.col.circleBlocked((b.x + b.w / 2) * 16 + k, b.y * 16 - 14, 6))); r.px = (b.x + b.w / 2) * 16; r.py = b.y * 16 - 9; r.iframes = 99; });
  expect(await on()).toBe(0); await page.keyboard.down("s"); await expect.poll(on, { timeout: 15_000 }).toBeGreaterThan(0.9); await page.keyboard.up("s"); await expect.poll(on, { timeout: 15_000 }).toBe(0);
});

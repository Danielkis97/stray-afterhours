import { expect, test, type Page } from "@playwright/test";

// The large map of a night (ui/nightmap, gfx/nightmap): it stops the night and nothing else, closes the way it opened, hides
// what nobody has seen, names the work with its pay, and fits every window. In the Depths and the Tower it is their own plan.
const N = "window.__night";
async function start(page: Page, how = "city", seed = 23758) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 }));
    const p = { id: "Xbox 360 Controller (XInput STANDARD GAMEPAD)", index: 0, connected: true, mapping: "standard", timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }; (window as any).__pad = p; Object.defineProperty(navigator, "getGamepads", { value: () => [(window as any).__pad], configurable: true }); });
  await page.goto("/night.html?all&depths&tower&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => { if ((window as any).__night?.hub) return true; const b = document.querySelector<HTMLElement>("#cr-save"); if (b?.offsetParent) b.click(); return false; }, null, { timeout: 90_000 });
  await page.evaluate(([how, seed]) => { const n = (window as any).__night; if (how === "deep") n.dive(); else if (how === "tower") n.climb(); else n.startRun({ seed, arcana: [] }); }, [how, seed] as const);
  await page.waitForFunction(`${N}.run?.phase === "play" && ${N}.run.time > 0.3`, null, { timeout: 60_000 }); await page.evaluate(`{ const r = ${N}.run; r.hurtPlayer = () => {}; r.spawnTick = () => {}; r.xp = -1e9; }`); return errors;
}
const frames = (page: Page, n: number) => page.evaluate((n) => new Promise<void>((ok) => { const go = () => (n-- > 0 ? requestAnimationFrame(go) : ok()); go(); }), n);
const map = (page: Page) => page.locator("#night-map"), state = (page: Page) => page.evaluate(`[${N}.run.phase, ${N}.run.tick, ${N}.run.log.events.length]`) as Promise<[string, number, number]>;

test("M, the small map and the pad open it; the night stands still under it, and it closes the same ways", async ({ page }) => {
  test.setTimeout(180_000); const errors = await start(page), push = async () => { for (const on of [true, false]) { await page.evaluate((on) => { (window as any).__pad.buttons[8] = { pressed: on, touched: on, value: on ? 1 : 0 }; }, on); await frames(page, 3); } };
  const open = [() => page.keyboard.press("m"), () => page.click("#minimap"), push], close = [() => page.keyboard.press("m"), () => page.keyboard.press("Escape"), push, () => page.click("#nm-close")];
  for (let i = 0; i < 4; i++) {
    await open[i % 3](); await expect(map(page)).toBeVisible(); const a = await state(page); expect(a[0]).toBe("paused"); await frames(page, 15); expect(await state(page)).toEqual(a); // not one step, nothing in the log
    await close[i](); await expect(map(page)).toHaveCount(0); expect((await state(page))[0]).toBe("play"); await page.waitForFunction(([t]) => (window as any).__night.run.tick > t, [a[1]], { timeout: 10_000 });
  }
  await page.keyboard.press("Escape"); await expect(page.locator("#resume")).toBeVisible(); await page.keyboard.press("m"); await expect(map(page)).toHaveCount(0); // over the pause page there is no map
  expect(errors).toEqual([]);
});

test("the plan by name, the work with its pay, clouds over what nobody has seen, and a sign says what it is", async ({ page }) => {
  test.setTimeout(180_000); const errors = await start(page); await page.keyboard.press("m"); await expect(map(page)).toBeVisible(); await frames(page, 5);
  const plan = await page.evaluate(`[${N}.run.map.plan.name, ${N}.run.deeds.list.length]`) as [string, number]; await expect(page.locator(".nmap h2")).toHaveText(plan[0]); await expect(page.locator("[data-deed]")).toHaveCount(plan[1]);
  for (const r of await page.locator("[data-deed]").all()) { await expect(r.locator(".nm-pay i").first()).not.toBeEmpty(); await expect(r.locator("small")).not.toBeEmpty(); }
  await page.locator("[data-deed]").first().hover(); await expect(page.locator(".nm-tip.on b")).toHaveText(await page.locator("[data-deed] b").first().innerText());
  const colours = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#night-map")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, s = new Set<number>(); for (let i = 0; i < d.length; i += 28) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return s.size; });
  const few = await colours(); await page.keyboard.press("m"); await page.evaluate(`${N}.run.revealed.fill(1)`); await page.keyboard.press("m"); await expect(map(page)).toBeVisible(); await frames(page, 5); expect(await colours()).toBeGreaterThan(few + 40);
  expect(errors).toEqual([]);
});

for (const [w, h, touch] of [[1422, 800, false], [1280, 720, false], [2560, 1440, false], [844, 390, true], [390, 844, true]] as const) test(`it fits ${w} by ${h} in whole pixels`, async ({ browser }) => {
  test.setTimeout(180_000); const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 }), page = await ctx.newPage(), errors = await start(page); await page.evaluate(`${N}.run.revealed.fill(1)`);
  await page.keyboard.press("m"); await expect(map(page)).toBeVisible(); await frames(page, 5);
  const q = await page.evaluate(() => { const o = document.querySelector("#overlay")!, c = document.querySelector<HTMLCanvasElement>("#night-map")!, r = c.getBoundingClientRect(), s = document.querySelector(".nmap aside")!.getBoundingClientRect(), wide = [...document.querySelectorAll<HTMLElement>(".nmap aside *")].filter((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).display !== "inline" && e.clientWidth > 0).map((e) => e.className || e.tagName); return { c: [r.left, r.top, r.right, r.bottom], s: [s.left, s.right], px: (r.width * devicePixelRatio) / c.width, over: o.scrollWidth - o.clientWidth, wide }; });
  expect(q.c[0]).toBeGreaterThanOrEqual(0); expect(q.c[1]).toBeGreaterThanOrEqual(0); expect(q.c[2]).toBeLessThanOrEqual(w); expect(q.c[3]).toBeLessThanOrEqual(h); expect(q.s[1]).toBeLessThanOrEqual(w + 1); expect(q.over).toBeLessThanOrEqual(1); expect(q.wide).toEqual([]);
  expect(Math.abs(q.px - Math.round(q.px))).toBeLessThan(0.02); expect(errors).toEqual([]); await ctx.close();
});

for (const how of ["deep", "tower"]) test(`below and in the Tower it is their own plan, large: ${how}`, async ({ page }) => {
  test.setTimeout(180_000); const errors = await start(page, how); await page.keyboard.press("m"); await expect(map(page)).toBeVisible(); await frames(page, 5);
  expect(await page.evaluate(`${N}.run.stage`)).toBe(how === "deep" ? "depths" : "tower");
  const q = await page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#night-map")!, d = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data, s = new Set<number>(); for (let i = 0; i < d.length; i += 4) s.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]); return { w: c.width, n: s.size }; });
  expect(q.w).toBeGreaterThanOrEqual(480); expect(q.n).toBeGreaterThan(3); await page.keyboard.press("Escape"); expect((await state(page))[0]).toBe("play"); expect(errors).toEqual([]);
});

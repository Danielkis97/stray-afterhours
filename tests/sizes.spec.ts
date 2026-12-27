import { expect, test, type Page } from "@playwright/test";
import { fourUi, roomUi } from "../src/night/core/settings";

// How large the interface is: by itself from the window, by the player on top of it, and nothing on a desktop too small to read.
test.setTimeout(200_000);
const N = "window.__night";

test("a page never gets less room than it was fitted for, and phones stay as they are", () => {
  expect([[1280, 800], [1422, 800], [1920, 1080], [2560, 1440], [3440, 1440], [2560, 1600], [3840, 2160], [844, 390], [390, 844], [1024, 1366]].map(([w, h]) => roomUi(w, h))).toEqual([1, 1, 1, 1.5, 1.5, 1.5, 2.5, 1, 1, 1]);
  // Four cards of a level-up always fit side by side (or two by two on an upright tablet): cards, the gaps between them, the edge of the page.
  for (let w = 760; w <= 2000; w += 1) for (const [h, k] of [[600, 2], [700, w < 1240 ? 2 : 2.5], [1100, w < 1240 ? 2 : 3]]) { const how = fourUi(w, h, k), s = how === "2x2" ? 2 : Number(how), across = how === "2x2" ? 2 : 4; expect(across * 128 * s + (across - 1) * (s === 1.35 ? 12 : 18) + 32, `${w}x${h}: ${how}`).toBeLessThanOrEqual(w); }
  const bad: string[] = []; for (let w = 300; w < 7000; w += 37) for (let h = 300; h < 4000; h += 41) { const r = roomUi(w, h); if (r < 1 || r > 4 || (r > 1 && (w / r < 1360 || h / r < 800))) bad.push(`${w}x${h}: ${r}`); } expect(bad).toEqual([]);
});

async function town(page: Page, w: number, h: number, ui = 1) {
  await page.routeWebSocket(/:3140/, () => {}); await page.setViewportSize({ width: w, height: h });
  await page.addInitScript((ui) => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); if (!localStorage.getItem("stray-night-settings")) localStorage.setItem("stray-night-settings", JSON.stringify({ ui })); }, ui);
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); await page.click("#cr-save"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 }); await expect(page.locator("#overlay")).toBeHidden();
}
/** Everything one could read right now that is set smaller than 12 px of the screen, and what sticks out of the window at the sides. */
const small = (page: Page) => page.evaluate(() => {
  const o = document.querySelector("#overlay:not(.hidden)"), out = new Set<string>(), w = document.createTreeWalker(o ?? document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode());) {
    const e = n.parentElement!; if (!n.nodeValue!.trim() || /STYLE|SCRIPT/.test(e.tagName) || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true } as CheckVisibilityOptions)) continue;
    const r = document.createRange(); r.selectNodeContents(n); const b = r.getBoundingClientRect(); if (b.width < 1 || b.right < 0 || b.left > innerWidth) continue;
    const px = parseFloat(getComputedStyle(e).fontSize) * ((e as unknown as { currentCSSZoom?: number }).currentCSSZoom ?? 1); if (px < 11.95) out.add(`${e.tagName}.${e.className} ${px.toFixed(1)} "${n.nodeValue!.trim().slice(0, 24)}"`);
  }
  return [...out];
});
/** Three cards with the most to read on them that a night can deal. */
const deal = (page: Page, n: number) => page.evaluate((n) => { const r = (window as any).__night.run; r.phase = "levelup"; r.choices = [{ type: "skill", id: "drones", level: 5, evo: false }, { type: "skill", id: "sewerbomb", level: 5, evo: false }, { type: "skill", id: "livewire", level: 1, evo: false }, { type: "skill", id: "slushie", level: 5, evo: false }].slice(0, n); r.onEvent("levelup", ""); }, n);
const cards = (page: Page) => page.evaluate(() => { const o = document.querySelector("#overlay")!; return { over: [o.scrollWidth - o.clientWidth, o.scrollHeight - o.clientHeight], cut: [...document.querySelectorAll<HTMLElement>(".levelup .ec-text")].filter((t) => [...t.children].reduce((q, e) => q + (e as HTMLElement).offsetHeight, 0) + (t.children.length - 1) * parseFloat(getComputedStyle(t).rowGap) > t.clientHeight + 1).length }; });

test("on a desktop nothing is written smaller than 12 pixels, page by page, down to the small print of a card", async ({ page }) => {
  const errors: string[] = [], over = page.locator("#overlay"); page.on("pageerror", (e) => errors.push(e.message)); await town(page, 1280, 800); expect(await small(page), "town").toEqual([]);
  for (const id of ["codex", "journal", "passport", "orders", "trophies", "settings", "locker"]) { await page.click(`#hub-${id}`); await expect(over).toBeVisible(); await page.waitForTimeout(250); expect(await small(page), id).toEqual([]); await page.keyboard.press("Escape"); await expect(over).toBeHidden(); }
  for (const id of ["bestiary", "notes", "sights", "rivals", "kept", "bell"]) { await page.click("#hub-codex"); await page.click(`#to-${id}`); await page.waitForTimeout(250); expect(await small(page), id).toEqual([]); for (let i = 0; i < 3 && await over.isVisible(); i++) { await page.keyboard.press("Escape"); await page.waitForTimeout(80); } await expect(over).toBeHidden(); }
  await page.click("#hub-journal"); for (const t of await page.locator("#overlay [data-tab]").all()) { await t.click(); expect(await small(page), "journal").toEqual([]); } await page.keyboard.press("Escape"); await expect(over).toBeHidden(); await page.click("#hub-mirror"); await expect(page.locator("#cr-save")).toBeVisible(); expect(await small(page), "mirror").toEqual([]); await page.click("#cr-cancel"); await expect(over).toBeHidden();
  for (const f of ["openShop", "openWorkshop", "openContracts", "openBoards", "openHelp"]) { await page.evaluate(`void ${N}.${f}()`); await expect(over).toBeVisible(); await page.waitForTimeout(250); expect(await small(page), f).toEqual([]); await page.keyboard.press("Escape"); await expect(over).toBeHidden(); }
  await page.click("#hub-portal"); await expect(page.locator("#start")).toBeEnabled(); expect(await small(page), "before a night").toEqual([]);
  await page.click("#start"); await page.waitForFunction(`${N}.run?.phase === "play"`, null, { timeout: 60_000 }); expect(await small(page), "the night").toEqual([]);
  await page.keyboard.press("Escape"); await expect(over).toBeVisible(); expect(await small(page), "pause").toEqual([]); await page.keyboard.press("Escape"); await expect(over).toBeHidden();
  for (const [w, h] of [[1280, 800], [1280, 720], [1422, 800]]) { await page.setViewportSize({ width: w, height: h }); for (const n of [3, 4]) { await deal(page, n); await expect(page.locator(".levelup .ecard")).toHaveCount(n); expect(await small(page), `${n} cards, ${w}x${h}`).toEqual([]); expect(await cards(page), `${n} cards, ${w}x${h}`).toEqual({ over: [0, 0], cut: 0 }); } }
  expect(errors).toEqual([]);
});

test("a large screen draws the interface larger, the player's own size counts on top, and pictures of the window stay whole", async ({ page }) => {
  const errors: string[] = [], over = page.locator("#overlay"); page.on("pageerror", (e) => errors.push(e.message)); await town(page, 2560, 1440); const ui = () => page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue("--ui"));
  const size = (q: string) => page.evaluate((q) => { const e = document.querySelector(q)!; return parseFloat(getComputedStyle(e).fontSize) * ((e as unknown as { currentCSSZoom?: number }).currentCSSZoom ?? 1); }, q);
  expect(await ui()).toBe("1.5"); await page.click("#hub-settings"); await expect(page.locator("[data-set='ui-1']")).toHaveAttribute("aria-pressed", "true"); await page.click("[data-set='ui-1.15']"); expect(+(await ui())).toBeCloseTo(1.725); await page.click("[data-set='ui-1']"); await page.keyboard.press("Escape"); await expect(over).toBeHidden();
  // The stations grow by the pixels of their set already: they must not grow twice.
  await page.evaluate(`void ${N}.openShop()`); await expect(over).toBeVisible(); const big = await size(".stn"); await page.keyboard.press("Escape"); await page.setViewportSize({ width: 1280, height: 720 }); await page.evaluate(`void ${N}.openShop()`); expect(big / (await size(".stn"))).toBeCloseTo(2, 1); await page.keyboard.press("Escape"); await expect(over).toBeHidden(); expect(await ui()).toBe("1");
  await page.setViewportSize({ width: 2560, height: 1440 }); expect(await ui()).toBe("1.5"); // the window grew: nobody has to reload
  await page.click("#hub-portal"); await expect(page.locator("#start")).toBeInViewport({ ratio: 1 }); await page.click("#start"); await page.waitForFunction(`${N}.run?.phase === "play" && ${N}.run.time > 0.4`, null, { timeout: 60_000 });
  await page.evaluate(`void (${N}.run.ult = 1)`); await page.keyboard.press("q"); await expect(page.locator("#ult-cut")).toBeVisible();
  const band = await page.evaluate(() => { const r = document.querySelector("#ult-cut")!.getBoundingClientRect(), c = document.querySelector<HTMLCanvasElement>("#ult-band")!, b = c.getBoundingClientRect(); return { fits: Math.round(r.width) === innerWidth && Math.round(r.height) === innerHeight, whole: Number.isInteger(Math.round((b.width / c.width) * 1000) / 1000), wide: b.width - innerWidth }; }); expect(band.fits).toBe(true); expect(band.whole).toBe(true); expect(Math.abs(band.wide)).toBeLessThan(12);
  await deal(page, 3); expect(await cards(page)).toEqual({ over: [0, 0], cut: 0 });
  // A very wide window shows no more of a night than a common one: houses stand at its sides, and the town has all of it.
  const world = () => page.evaluate(() => { const c = document.querySelector<HTMLCanvasElement>("#world")!, r = c.getBoundingClientRect(); return { left: r.left, right: innerWidth - r.right, k: r.width / c.width, houses: [...document.querySelectorAll(".wings canvas")].filter((e) => (e as HTMLElement).checkVisibility()).length }; });
  await page.setViewportSize({ width: 3440, height: 1440 }); await expect.poll(async () => (await world()).houses).toBe(2); expect(await world()).toEqual({ left: 376, right: 376, k: 1, houses: 2 }); expect(await ui()).toBe("1.5");
  await page.setViewportSize({ width: 1920, height: 1080 }); await expect.poll(world).toEqual({ left: 0, right: 0, k: 1, houses: 0 }); expect(errors).toEqual([]);
});

test("a boss enters between two bars of the same height on every screen, and all its words stand between them", async ({ page }) => {
  test.setTimeout(180_000); const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await town(page, 1280, 720);
  // The entrance as it stands in the middle of its time, with the longest name and no waiting for a real boss.
  const look = (w: number, h: number, ui: number) => page.evaluate(`(async () => { const S = await import("/src/night/core/settings.ts"); S.settings.ui = ${ui}; S.applyUi();
    document.querySelector("#hud").classList.remove("hidden"); const c = document.querySelector("#boss-cut"); c.className = "bcut play"; document.querySelector("#boss-cut-wave").textContent = "BOSS \u00b7 WAVE 20"; document.querySelector("#boss-cut-name").innerHTML = "BIG CHEESE II".split(" ").map((t, i) => '<span style="--i:' + i + '">' + t + "</span>").join(" "); document.querySelector("#boss-cut-title").textContent = "The Rat King";
    for (const a of c.getAnimations({ subtree: true })) { a.pause(); a.currentTime = 2400; }
    const r = (q) => c.querySelector(q).getBoundingClientRect(), top = r(".bc-bar.top"), bot = r(".bc-bar.bot"), t = r(".bc-txt"); c.className = "bcut hidden";
    return { bar: Math.round(top.height / innerHeight * 1000) / 10, over: t.top >= top.bottom, under: t.bottom <= bot.top, inside: t.right <= innerWidth }; })()`);
  for (const [w, h, ui] of [[1280, 720, 1], [1280, 720, 1.3], [1422, 800, 1], [2560, 1440, 1], [2560, 1440, 1.3], [3840, 2160, 1]]) {
    await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(150);
    expect(await look(w, h, ui), `${w}x${h} at ${ui}`).toEqual({ bar: 8.5, over: true, under: true, inside: true });
  }
  expect(errors).toEqual([]);
});

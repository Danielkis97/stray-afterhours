import { test, expect, type Page } from "@playwright/test";

// Small manners of the town: keepers who have heard about the last run, a map from the first moment, a title that makes room.
const N = "(window.__night)", KEY = "stray-night-profile-v3";
test.setTimeout(120_000);
async function town(page: Page) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140|:3150/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" }); await page.waitForSelector("#cr-save", { state: "visible", timeout: 90_000 }); await page.click("#cr-save"); await page.waitForFunction(`!!(${N}.hub && ${N}.hub.named.length)`, undefined, { timeout: 60_000 });
  return errors;
}

test("every keeper has something to say about every kind of run, and nothing in it is broken", async ({ page }) => {
  await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" }); await page.waitForFunction(`!!${N}`, undefined, { timeout: 90_000 });
  const out = await page.evaluate(async () => {
    const P = "/src/night/", { heard } = await import(P + "game/keepers.ts"), { NAMED_NPCS } = await import(P + "data/npcs.ts"), { ENEMIES } = await import(P + "data/content.ts"), ids = Object.keys(NAMED_NPCS), lines = new Set<string>(), bad: string[] = [];
    const base = { caps: 10, bestWave: 4, bosses: [], unlocked: ["cat"], unseen: 0, materials: {}, history: [] as unknown[] }, run = { at: 1, cls: "cat", wave: 7, score: 1, kills: 1, time: 1, how: "died" };
    const cases = [base, { ...base, history: [run] }, ...[...Object.keys(ENEMIES), "floor", "nonsense"].map((by) => ({ ...base, history: [{ ...run, by }] })), { ...base, history: [{ ...run, how: "extracted" }], caps: 1200, unseen: 1 }, { ...base, history: [{ ...run, how: "extracted" }], unseen: 3, materials: { scrap: 40 }, unlocked: Array(12).fill("x") }, { ...base, history: [{ ...run, depths: true }] }, { ...base, history: [{ ...run, tower: 5 }] }, { ...base, history: [{ ...run, cls: "gone", how: "abandoned" }], materials: undefined }];
    for (const p of cases) for (const id of ids) for (const g of [{ depths: false, tower: false, need: 10 }, { depths: true, tower: false, need: 10 }, { depths: true, tower: true, need: 10 }]) { const l = heard(p, id, g); if (l === null) continue; lines.add(l); if (/undefined|null|NaN|\[object/.test(l) || l.length > 150) bad.push(`${id}: ${l}`); }
    return { bad, n: lines.size, one: heard({ ...base, history: [run], unseen: 1 }, "banker", { depths: false, tower: false, need: 10 }), many: heard({ ...base, history: [run], unseen: 3 }, "banker", { depths: false, tower: false, need: 10 }) };
  });
  expect(out.bad).toEqual([]); expect(out.n).toBeGreaterThan(40); expect(out.one).toMatch(/^1 new thing in/); expect(out.many).toMatch(/^3 new things in/);
});

test("a keeper keeps one line for a visit, tells the news once, and the name of a place gives way to it", async ({ page }) => {
  const errors = await town(page);
  const out = await page.evaluate(async () => {
    const h = (window as any).__night.hub, n = h.named.find((q: any) => q.npc.id === "merchant"), wait = (ms: number) => new Promise((r) => setTimeout(r, ms)), said: string[] = [];
    const go = async (far: boolean) => { h.x = n.x + (far ? 260 : 24); h.y = n.y + (far ? 60 : 20); await wait(500); };
    h.news = ((first) => () => (first ? ((first = false), "NEWS") : null))(true);
    await go(true); const none = n.line; await go(false); said.push(n.line); await wait(900); said.push(n.line); await go(true); await go(false); said.push(n.line); await go(true); await go(false); said.push(n.line);
    const P = "/src/night/", { WorldMap } = await import(P + "gfx/worldmap.ts"), m = new WorldMap(h, { seen: () => [], mark() {}, stamps: () => [], ride: () => false, close() {}, sound() {} }), c = document.createElement("canvas"); c.width = 180; c.height = 132; const x = c.getContext("2d", { willReadFrequently: true })!; m.mini(x, 180, 132, 0.06);
    const d = x.getImageData(0, 0, 180, 132).data, cols = new Set<number>(); for (let i = 0; i < d.length; i += 4) cols.add((d[i] << 16) | (d[i + 1] << 8) | d[i + 2]);
    // Bigger than a stop sign: where the sign stands, the band is busy; far away from everything it is free.
    const s = h.spotter, r = { w: 720, h: 405, ox: h.x - 360, oy: h.y - 200, onScreen: () => true }; s.sign = { x: 300, y: 60, w: 100, h: 20, t: s.t }; const busy = s.reads(r, 50, 110); h.x = 40; h.y = 40; s.sign.t = -1; const free = s.reads({ ...r, ox: -9000, oy: -9000, onScreen: () => false }, 50, 110);
    return { none, said, painted: m.ready, cols: cols.size, busy, free, own: n.npc.lines };
  });
  expect(out.none).toBeFalsy(); expect(out.said[0]).toBe("NEWS"); expect(out.said[1]).toBe("NEWS"); expect(out.own).toContain(out.said[2]); expect(out.own).toContain(out.said[3]); expect(out.said[3]).not.toBe(out.said[2]);
  expect(out.painted).toBe(false); expect(out.cols).toBeGreaterThan(14); expect(out.busy).toBe(true); expect(out.free).toBe(false); expect(errors).toEqual([]);
});

test("on a phone every service of the town keeps its buttons on the screen, held sideways or upright", async ({ page }) => {
  test.setTimeout(240_000); const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => { localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })); Object.defineProperty(window, "devicePixelRatio", { configurable: true, get: () => 3 }); });
  await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); await page.click("#cr-save"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 60_000 });
  await page.addStyleTag({ content: ".stn, .stn * { animation: none !important; }" }); const lost: string[] = []; // a station slides in, and only where it stands counts
  for (const [w, h] of [[844, 390], [740, 360], [667, 375], [720, 320], [390, 844]]) {
    await page.setViewportSize({ width: w, height: h });
    for (const [name, call] of [["stall", "openShop()"], ["contracts", "openContracts()"], ["locker", "openStash()"], ["upgrade", 'openWorkshop("upgrade")'], ["craft", 'openWorkshop("craft")'], ["reforge", 'openWorkshop("reforge")'], ["salvage", 'openWorkshop("salvage")'], ["works", 'openWorkshop("works")'], ["bell", "hub.bell.link.open()"], ["board rack", "openBoards()"]]) {
      await page.evaluate(`window.__night.${call}`); if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/phone-${w}-${name.replace(" ", "")}.png` }); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
      lost.push(...(await page.evaluate(([w, h]) => {
        const rolls = (e: Element) => { for (let q = e.parentElement; q; q = q.parentElement) if (/auto|scroll/.test(getComputedStyle(q).overflowY) && q.scrollHeight > q.clientHeight + 2) return true; return false; };
        return Array.from(document.querySelectorAll<HTMLElement>("#overlay button")).filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.top < -1 || r.right > w + 1 || r.bottom > h + 1) && !rolls(b); }).map((b) => b.textContent!.trim() || b.id);
      }, [w, h])).map((t) => `${w}x${h} ${name}: ${t}`));
    }
  }
  expect(lost).toEqual([]); expect(errors).toEqual([]);
});

test("the books of the town fit the width of a phone: nothing of them stands out to the side", async ({ page }) => {
  test.setTimeout(180_000); const errors = await town(page), lost: string[] = [];
  for (const [w, h] of [[390, 844], [360, 740], [740, 360]]) for (const tab of ["Journal", "Passport", "Orders", "Trophies", "Codex"]) {
    await page.setViewportSize({ width: w, height: h }); await page.evaluate(() => document.querySelector<HTMLElement>("#overlay")!.replaceChildren()); await page.keyboard.press("Escape");
    await page.evaluate((tab) => Array.from(document.querySelectorAll<HTMLButtonElement>(".hub-actions button")).find((b) => b.textContent!.trim().startsWith(tab))!.click(), tab); await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/book-${w}-${tab}.png` });
    lost.push(...(await page.evaluate((w) => Array.from(document.querySelectorAll<HTMLElement>("#overlay > *, #overlay > * > *")).filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < -1 || r.right > w + 1); }).map((e) => e.className || e.tagName), w)).map((t) => `${w}x${h} ${tab}: ${t}`));
  }
  expect(lost).toEqual([]); expect(errors).toEqual([]);
});

import { test, expect, type Page } from "@playwright/test";

// Fishing at Rope's End (game/fishing). The test keeps the clock itself: it takes the step of the world out of the loop and
// makes it sixty times a second of its own, so that a slow machine misses no beat.
type Trip = { phase: string; t: number; x: number; y: number; ax: number; ay: number; bite: number; beads: { t: number }[]; fish: { id: string } | null; got: number; out: number; s: { id: string } };
type Swimmer = { shade: string; x: number; y: number };
type World = { fish?: Record<string, [number, number]>; float?: string };
type Hub = { x: number; y: number; step(dt: number, mx: number, my: number): void; spots: { id: string; kind: string; n?: number; x: number; y: number; face?: number }[]; col: { circleBlocked(x: number, y: number, r: number): boolean };
  spotter: { pick(z: number): { name: string; use: string } | null; press(u: unknown): void; host: { world(): World } }; fishing: { trip: Trip | null; busy: boolean; pools: Map<string, Swimmer[]>; press(): void } };
declare global { interface Window { hub: Hub; real: Hub["step"] } }
const SLOW = { timeout: 60_000 };
test.setTimeout(240_000);

async function enter(page: Page, world?: World) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all", { timeout: 90_000, waitUntil: "domcontentloaded" }); await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 });
  if (await page.evaluate(() => navigator.maxTouchPoints > 0)) await page.tap("#cr-save"); else await page.click("#cr-save");
  await expect(page.locator("#hub-portal")).toBeVisible(SLOW);
  await page.evaluate((w) => { const h = (window.hub = (window as unknown as { __night: { hub: Hub } }).__night.hub); if (w) Object.assign(h.spotter.host.world(), w); window.real = h.step.bind(h); h.step = () => {}; }, world);
  return errors;
}
/** Walks up to a water and takes the rod. */
const start = (page: Page, n: number) => page.evaluate((n) => {
  const h = window.hub, s = h.spots.find((q) => q.kind === "fish" && q.n === n)!; h.x = s.x; h.y = s.y + 4; for (let i = 0; i < 60; i++) window.real(1 / 60, 0, 0);
  const u = h.spotter.pick(9); if (!u) return "nothing in reach"; h.spotter.press(u); for (let i = 0; i < 240 && !h.fishing.busy; i++) window.real(1 / 60, 0, 0); return h.fishing.trip?.phase ?? "no rod";
}, n);
/** Throws beside a shadow, waits for the bite and pulls on every beat; `miss` pulls between them instead. */
const fish = (page: Page, shade: string, miss = false) => page.evaluate(([shade, miss]) => {
  const h = window.hub, F = h.fishing, step = () => window.real(1 / 60, 0, 0); let f = F.trip!; for (let i = 0; i < 30; i++) step();
  if (f.phase === "aim") { const l = F.pools.get(f.s.id)!, q = l.find((x) => x.shade === shade); if (!q) return "no such shadow"; const off = shade === "still" ? 0 : 16; f.x = f.ax = q.x + off; f.y = f.ay = q.y; F.press(); }
  for (let i = 0; i < 3600 && !(f.bite > 0); i++) step(); if (!(f.bite > 0)) return "no bite"; for (let i = 0; i < 12; i++) step(); F.press(); if (F.trip!.phase !== "fight") return "not hooked";
  for (let i = 0; i < 6000 && F.trip?.phase === "fight"; i++) { f = F.trip; const at = f.beads.some((b) => Math.abs(b.t - 0.95) < 0.012), between = f.beads.length > 0 && f.beads.every((b) => Math.abs(b.t - 0.95) > 0.22); if (miss ? between && i % 20 === 0 : at) F.press(); step(); }
  for (let i = 0; i < 80; i++) step(); return `${F.trip?.phase}:${F.trip?.fish?.id ?? ""}`;
}, [shade, miss] as const);
const log = (page: Page) => page.evaluate(() => window.hub.spotter.host.world().fish ?? {});

test("all five waters can be reached on foot, and each hands out a rod", async ({ page }) => {
  const errors = await enter(page);
  const reach = await page.evaluate(() => { // flood over the ground from the square to every bucket, in steps of half a tile
    const h = window.hub, spots = h.spots.filter((s) => s.kind === "fish"), key = (x: number, y: number) => x * 4096 + y, S = 8, seen = new Set<number>(), x0 = Math.round(h.x / S), y0 = Math.round(h.y / S), q = [[x0, y0]]; seen.add(key(x0, y0));
    while (q.length) { const [x, y] = q.pop()!; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const a = x + dx, b = y + dy, k = key(a, b); if (seen.has(k) || a < 0 || b < 0 || a > 512 || b > 512 || h.col.circleBlocked(a * S, b * S, 6)) continue; seen.add(k); q.push([a, b]); } }
    return spots.map((s) => { let ok = false; for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) ok ||= seen.has(key(Math.round(s.x / S) + i, Math.round(s.y / S) + j)); return ok; });
  });
  expect(reach).toEqual([true, true, true, true, true]);
  for (let n = 0; n < 5; n++) { expect(await start(page, n)).toMatch(/aim|throw/); await page.evaluate(() => { const h = window.hub, f = h.fishing.trip!; const face = (h.spots.find((s) => s.id === f.s.id)!.face ?? 1); for (let i = 0; i < 200 && h.fishing.busy; i++) window.real(1 / 60, -face, 0); }); expect(await page.evaluate(() => window.hub.fishing.busy), `the rod can be put away at ${n}`).toBe(false); }
  expect(errors).toEqual([]);
});

test("throw beside a shadow, pull on the beat: it lands in the book, and the book shows it", async ({ page }) => {
  const errors = await enter(page); await start(page, 2);
  const got = await fish(page, "broad"); expect(got).toMatch(/^show:/); const id = got.split(":")[1], first = await log(page);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("stray-night-profile-v3")!).world.fish), "it is in the save").toEqual(first); expect(first[id][0]).toBe(1); expect(first[id][1]).toBeGreaterThan(0); await expect(page.locator("#hub-read")).toBeVisible(SLOW);
  await page.evaluate(() => { const h = window.hub; h.fishing.press(); for (let i = 0; i < 40; i++) window.real(1 / 60, 0, 0); });
  expect(await fish(page, "small")).toMatch(/^show:/); const two = await log(page), kinds = Object.keys(two).length; expect(Object.values(two).reduce((n, v) => n + v[0], 0), "whoever is nearer bites, so it may be the same kind again").toBe(2);
  await page.evaluate(() => { const h = window.hub; h.fishing.press(); for (let i = 0; i < 260 && h.fishing.busy; i++) window.real(1 / 60, -1, 0); });
  await page.evaluate(() => (window.hub.spotter.host as unknown as { fish(): void }).fish()); await expect(page.locator(".pp-fish button")).toHaveCount(25, SLOW); await expect(page.locator(".pp-fish button.met")).toHaveCount(kinds);
  expect(errors).toEqual([]);
});

test("whoever pulls between the beats loses the line and keeps everything else", async ({ page }) => {
  const errors = await enter(page, { fish: { x_old: [1, 1] } }); await start(page, 0); const got = await fish(page, "broad", true); expect(got).not.toMatch(/^show/); expect(Object.keys(await log(page))).toEqual(["x_old"]); expect(errors).toEqual([]);
});

test("the great one comes only to those who know the water; the ice needs no throw", async ({ page }) => {
  const errors = await enter(page); await start(page, 4); expect(await page.evaluate(() => window.hub.fishing.pools.get(window.hub.fishing.trip!.s.id)!.some((q) => q.shade === "toll"))).toBe(false);
  expect(await fish(page, "any")).toMatch(/^show:/);
  // Four of the five are in the book: now it has heard of you.
  const seen = await page.evaluate(() => { const h = window.hub, F = h.fishing, w = h.spotter.host.world(); w.fish = { penny: [1, 9], tabby: [1, 20], neon: [1, 60], doorbell: [1, 9] }; F.pools.clear(); const s = h.spots.find((q) => q.kind === "fish" && q.n === 0)!; (F as unknown as { stop(): void }).stop(); h.x = s.x; h.y = s.y + 4; for (let i = 0; i < 120; i++) window.real(1 / 60, 0, 0); return F.pools.get(s.id)!.filter((q) => q.shade === "toll").length; });
  expect(seen).toBe(1); expect(errors).toEqual([]);
});

test("the fish book pays: a deck for ten kinds, trophies for the first, the still ones, the great ones and the long one", async ({ page }) => {
  const errors = await enter(page);
  const out = await page.evaluate(async () => {
    const at = (f: string) => import(/* @vite-ignore */ "/src/night/" + f), A = await at("data/achievements.ts"), B = await at("data/boards.ts"), F = await at("data/fish.ts"), L = await at("game/loot.ts"), W = await at("world/places.ts");
    const p = L.loadProfile(), w = (p.world = W.emptyWorld()); p.feats = undefined; const won = () => A.checkAchievements(p, 1).map((a: { id: string }) => a.id).filter((id: string) => id.startsWith("fish")), deck = () => B.claimDecks(p).includes("scales"), all = F.FISH as { id: string; size: number[] }[], got: unknown[] = [];
    got.push(won()); F.keep(w, all[0].id, 9); got.push(won(), deck()); for (const q of all.slice(1, 10)) F.keep(w, q.id, q.size[0]); got.push(deck(), deck());
    for (const q of all.slice(10)) F.keep(w, q.id, q.size[0]); got.push(won()); F.keep(w, "lighthouse", 201); for (let i = 0; i < 80; i++) F.keep(w, "penny", 8); got.push(won()); return got;
  });
  expect(out).toEqual([[], ["fish-1"], false, true, false, ["fish-13", "fish-25", "fish-still", "fish-great"], ["fish-long", "fish-100"]]); expect(errors).toEqual([]);
});

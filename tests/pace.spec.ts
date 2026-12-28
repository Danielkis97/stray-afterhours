import { expect, test, type Page } from "@playwright/test";
import { Pace, budget } from "../src/night/core/pace";

// How the pictures come: a limit the player sets, a computer that is judged by its work and not by the clock, and motion that is
// even on every screen while the night itself stays the same to the last number (core/pace, game/between).
test.setTimeout(120_000);

/** A screen of `hz`, a little uneven like real ones: how many pictures are due in ten seconds. */
const shown = (hz: number, limit: number) => { const p = new Pace(); let n = 0; for (let i = 1; i <= hz * 10; i++) if (p.due((i * 1000) / hz + Math.sin(i * 7.3) * 0.25, limit)) n++; return n / 10; };
test("a frame limit holds on every screen, and none means none", () => {
  for (const hz of [60, 75, 120, 144, 240]) for (const limit of [30, 40, 60, 90, 120, 0]) {
    const want = limit ? Math.min(hz, limit) : hz, got = shown(hz, limit);
    expect(got, `${limit} on a screen of ${hz}`).toBeGreaterThan(want * 0.97); expect(got, `${limit} on a screen of ${hz}`).toBeLessThan(want * 1.03);
  }
  // After a long pause the pictures do not come in a bunch.
  const p = new Pace(); for (let t = 0; t < 1000; t += 4) p.due(t, 40); let n = 0; for (let t = 9000; t < 9100; t += 4) if (p.due(t, 40)) n++; expect(n).toBeLessThanOrEqual(5);
});

/** So many seconds of pictures that each cost `ms` and come at `fps`; what became of the effects. */
const live = (p: Pace, seconds: number, fps: number, ms: number, more: { limit?: number; calm?: boolean; late?: boolean } = {}) => { let simple = false; for (let i = 0; i < seconds * fps; i++) simple = p.judge(1 / fps, more.calm ?? true, more.limit ?? 0, more.late ?? false, ms) || simple; return { low: p.low, simple }; };
test("a Deck set to forty pictures is not taken for a slow computer, a slow one still is", () => {
  expect(live(new Pace(), 120, 40, 7)).toEqual({ low: false, simple: false });
  expect(live(new Pace(), 120, 30, 7)).toEqual({ low: false, simple: false });
  const slow = new Pace(); expect(live(slow, 1, 50, 19).low).toBe(false); expect(live(slow, 4, 50, 19)).toEqual({ low: true, simple: false }); // fewer effects, the light stays
  expect(live(slow, 6, 60, 8, { calm: false }).low).toBe(true); expect(live(slow, 9, 60, 8).low).toBe(false); // back in a quiet moment only
  expect(live(slow, 4, 50, 19).low).toBe(true); expect(live(slow, 20, 60, 8).low).toBe(true); // it did not last: the next try waits longer
  expect(live(new Pace(), 12, 28, 34)).toEqual({ low: true, simple: true });
  // The work is small, but the graphics card is never done in time: slow as well. Being late alone is not.
  expect(live(new Pace(), 6, 30, 5, { late: true }).low).toBe(true); expect(live(new Pace(), 60, 60, 5, { late: true }).low).toBe(false);
  // Whoever asks for thirty gives every picture more time.
  expect(budget(30)).toBeGreaterThan(33); expect(live(new Pace(), 20, 30, 24, { limit: 30 }).low).toBe(false);
});

async function night(page: Page) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message)); await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all&undercity=", { timeout: 90_000, waitUntil: "domcontentloaded" });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); await page.click("#cr-save"); await expect(page.locator("#hub-portal")).toBeVisible({ timeout: 45_000 });
  await page.evaluate(() => (window as any).__night.startRun()); await page.waitForFunction(() => { const r = (window as any).__night.run; return r?.phase === "play" && r.time > 0.4; }, null, { timeout: 30_000 });
  return errors;
}
test("a picture between two steps shows everything on its way, and puts every number back", async ({ page }) => {
  const errors = await night(page);
  const out = await page.evaluate(() => {
    const N = (window as any).__night, r = N.run, B = N.between, near = (a: number, b: number) => Math.abs(a - b) < 1e-9;
    const state = () => JSON.stringify([r.px, r.py, r.lift, [r.enemies, r.shots, r.pickups, r.particles, r.allies, r.zones, r.telegraphs, r.rings, r.pals.crew].map((l: any[]) => l.map((q) => [q.x, q.y, q.r, q.boss?.z]))]);
    // Another city every night: walk across one of its open places, with nothing in the way.
    const o = r.map.plan?.opens[0]; if (o) { r.px = o.x - 200; r.py = o.y; r.col.grid.fill(0); }
    for (let i = 0; i < 90; i++) r.step(1 / 60, 1, 0, i === 0);
    r.addEnemy("bruiser", r.px + 90, r.py); const foe = r.enemies.at(-1); foe.spawn = 0;
    r.shots.push({ kind: "bolt", x: r.px, y: r.py - 40, vx: 300, vy: 0, r: 4, damage: 0, el: null, life: 9, pierce: 9, hit: new Set(), hostile: true, t: 0 }); const shot = r.shots.at(-1);
    r.drop("xp", r.px + 60, r.py, 1); const gem = r.pickups.at(-1); gem.pulled = true;
    r.step(1 / 60, 1, 0, false);
    const was = { px: r.px, foe: foe.x, shot: shot.x, gem: gem.x }; B.mark(r); r.step(1 / 60, 1, 0, false);
    const before = state(), way: boolean[] = [], moved = { px: r.px - was.px, foe: foe.x - was.foe, shot: shot.x - was.shot, gem: gem.x - was.gem };
    for (const k of [0, 0.25, 0.5, 0.9]) B.show(r, k, () => way.push(near(r.px, was.px + moved.px * k), near(foe.x, was.foe + moved.foe * k), near(shot.x, was.shot + moved.shot * k), near(gem.x, was.gem + moved.gem * k)));
    const same = state() === before;
    // A picture that fails half way puts everything back as well.
    try { B.show(r, 0.3, () => { throw new Error("torn"); }); } catch { /* as planned */ } const torn = state() === before;
    // Whoever is carried off, or was not there before, is there at once.
    B.mark(r); r.px += 400; foe.x -= 300; r.addEnemy("bruiser", r.px + 50, r.py); const fresh = r.enemies.at(-1), at = [r.px, foe.x, fresh.x]; let jump: number[] = []; B.show(r, 0.5, () => { jump = [r.px, foe.x, fresh.x]; }); r.px -= 400; foe.x += 300;
    // Another night, and the fall at the end, are drawn as they are.
    let end = 0; B.mark(r); r.px += 5; r.phase = "dead"; B.show(r, 0.5, () => { end = r.px; }); const dead = end === r.px; r.phase = "play"; r.px -= 5;
    return { moved, way, same, torn, jump: jump.join() === at.join(), dead };
  });
  for (const v of Object.values(out.moved)) expect(Math.abs(v)).toBeGreaterThan(0.05);
  expect(out.way.every(Boolean)).toBe(true); expect(out).toMatchObject({ same: true, torn: true, jump: true, dead: true }); expect(errors).toEqual([]);
});

test("walking looks even and the player stands still in the picture, at any limit, and the night replays exactly", async ({ page }) => {
  await page.setViewportSize({ width: 1442, height: 810 }); const errors = await night(page); // an odd number of pixels both ways
  const walk = (fps: number) => page.evaluate(async (fps) => {
    const w = window as any, N = w.__night, { RunView } = await import(/* @vite-ignore */ "/src/night/game/render.ts" as any), { settings } = await import(/* @vite-ignore */ "/src/night/core/settings.ts" as any);
    settings.fps = fps; const seen: { t: number; x: number; sx: number; sy: number }[] = [], draw = RunView.prototype.draw;
    RunView.prototype.draw = function (this: any, dt: number) { const s = N.run.shake; N.run.shake = 0; draw.call(this, dt); N.run.shake = s; seen.push({ t: performance.now(), x: N.run.px, sx: Math.round(N.run.px - this.r.ox), sy: Math.round(N.run.py - this.r.oy) }); };
    // Left and right by turns, so that no wall ends the walk.
    let n = 0; const turn = setInterval(() => { N.input.stick.x = n++ % 2 ? -1 : 1; N.input.stick.y = n % 4 < 2 ? 0.4 : -0.4; }, 500); await new Promise((ok) => setTimeout(ok, 4200)); clearInterval(turn); N.input.stick.x = N.input.stick.y = 0; RunView.prototype.draw = draw;
    const spots = new Set(seen.slice(5).map((s) => `${s.sx},${s.sy}`)), sec = (seen.at(-1)!.t - seen[0].t) / 1000, steps = seen.slice(1).map((s, i) => Math.abs(s.x - seen[i].x)), going = steps.filter((d) => d > 0.01).length / steps.length;
    settings.fps = 0; return { fps: (seen.length - 1) / sec, spots: spots.size, going, phase: N.run.phase };
  }, fps);
  const free = await walk(0), slow = await walk(30);
  expect(free.spots).toBe(1); expect(slow.spots).toBe(1); // not one pixel of trembling
  expect(free.going).toBeGreaterThan(0.8); // however many pictures: nearly every one has moved on
  expect(slow.fps).toBeLessThan(32); if (free.fps > 45) expect(slow.fps).toBeGreaterThan(25);
  const check = await page.evaluate(() => (window as any).__night.replayCheck()); expect(check.match, JSON.stringify(check)).toBe(true); expect(errors).toEqual([]);
});

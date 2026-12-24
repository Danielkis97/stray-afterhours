import { test, expect as plain, type Page } from "@playwright/test";

// The skateboard in the open world (src/night/game/skate.ts). The town's step() is driven by hand where time matters, so
// the results do not depend on how fast the machine draws.
const expect = plain.configure({ timeout: 30_000 }); // a busy machine loads slowly
test.setTimeout(240_000);
type Skate = {
  mode: string; on: boolean; v: number; z: number; ang: number; go: number; air: boolean; held: boolean; rail: unknown; deck: string;
  line: { n: number; sum: number }; points: number; rails: { x: number; y: number; ux: number; uy: number; len: number }[]; ramps: { x: number; y: number; w: number; h: number; dir: string }[]; pipes: { x: number; y: number }[]; pipe: unknown;
  take(): void; stow(now?: boolean): void; pop(): void; toggle(): void;
};
type Town = {
  x: number; y: number; travel: { x: number; y: number } | null; skate: Skate; near: { id: string } | null; col: { circleBlocked(x: number, y: number, r: number): boolean };
  map: { tiles: Uint8Array; spawn: { x: number; y: number } }; stations: { id: string; x: number; y: number }[]; spots: { kind: string; region: string; x: number; y: number }[];
  step(dt: number, mx: number, my: number): void; travelTo(x: number, y: number): void;
};
const hook = () => (window as unknown as { __night: { hub: Town; openBoards(): void } }).__night;

async function town(page: Page, query = "") {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.routeWebSocket(/:3140/, () => {}); // no live reload: a file saved meanwhile must not restart the page
  await page.goto(`/night.html?undercity=${query}`, { timeout: 150_000 });
  await expect(page.locator("#cr-save")).toBeVisible({ timeout: 90_000 }); // first visit: the town opens once the Stray is saved
  await page.click("#cr-save");
  await page.waitForFunction(() => !!(window as unknown as { __night?: { hub: unknown } }).__night?.hub, null, { timeout: 60_000 });
  expect(errors, "the page broke while the town opened").toEqual([]);
  await expect(page.locator("#hubhud")).toBeVisible();
  await page.evaluate(`window.__town = (${hook.toString()})().hub`);
  return errors;
}

test("B takes the board out and puts it away again; the button and the help say so", async ({ page }) => {
  const errors = await town(page);
  await expect(page.locator("#hub-board")).toContainText("Skate");
  await page.keyboard.press("b");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __town: Town }).__town.skate.mode)).toBe("ride");
  await expect(page.locator("#hub-board")).toContainText("Put away");
  await expect(page.locator(".hub-help")).toContainText("jump");
  await page.click("#hub-board");
  await expect.poll(() => page.evaluate(() => (window as unknown as { __town: Town }).__town.skate.mode)).toBe("off");
  await expect(page.locator(".hub-help")).toContainText("skateboard");
  expect(errors).toEqual([]);
});

test.describe("the ride itself", () => {
  let page: Page; // one page for all of these: each puts the Stray where it needs it
  test.beforeAll(async ({ browser }) => { test.setTimeout(240_000); page = await browser.newPage(); await town(page); });
  test.afterAll(() => page.close());
  test("it is far faster than walking, keeps rolling, and stops by itself", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town, s = h.skate, x0 = h.map.spawn.x, y0 = h.map.spawn.y + 40;
      h.x = x0; h.y = y0; for (let i = 0; i < 60; i++) h.step(1 / 60, 1, 0); const walked = h.x - x0;
      h.x = x0; h.y = y0; s.take(); for (let i = 0; i < 40; i++) h.step(1 / 60, 0, 0); const mode = s.mode;
      let top = 0; for (let i = 0; i < 75; i++) { h.step(1 / 60, 1, 0); top = Math.max(top, s.v); } const ridden = h.x - x0, x1 = h.x;
      for (let i = 0; i < 20; i++) h.step(1 / 60, 0, 0); const rolled = h.x - x1; for (let i = 0; i < 900; i++) h.step(1 / 60, 0, 0);
      return { walked, mode, top, ridden, rolled, end: s.v };
    });
    expect(r.mode).toBe("ride");
    expect(r.walked).toBeLessThan(110);
    expect(r.top).toBeGreaterThan(250); expect(r.top).toBeLessThan(345);
    expect(r.ridden).toBeGreaterThan(200);
    expect(r.rolled).toBeGreaterThan(40);
    expect(r.end).toBe(0);
  });
  test("never through or into a wall, wherever and however one rides", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town, s = h.skate; let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      let inside = 0, solid = 0, far = 0, still = 0; const where: string[] = [], starts = [...h.stations, ...h.spots].filter((q) => !h.col.circleBlocked(q.x, q.y + 14, 6));
      for (let k = 0; k < 60; k++) {
        const p = starts[Math.floor(rnd() * starts.length)]; s.stow(true); h.travel = null; h.x = p.x; h.y = p.y + 14; s.take(); let a = rnd() * 6.28, n = 0, moved = 0;
        for (let i = 0; i < 600; i++) {
          if (n-- < 0) { a += (rnd() - 0.5) * 4; n = 10 + rnd() * 50; } if (rnd() < 0.03) s.pop(); s.held = rnd() < 0.5; const x = h.x, y = h.y, dt = rnd() < 0.05 ? 0.1 : 1 / 60, was = !!(s.rail || s.pipe);
          h.step(dt, Math.cos(a), Math.sin(a)); const d = Math.hypot(h.x - x, h.y - y); moved += d;
          if (d > 345 * dt + 14 && !was && !s.rail && !s.pipe) far++;
          if (!s.air && !s.rail && !s.pipe && s.z === 0 && h.col.circleBlocked(h.x, h.y, 5.9)) { inside++; if (where.length < 5) where.push(`${Math.round(h.x)},${Math.round(h.y)} ${s.mode}`); }
          const t = h.map.tiles[Math.floor(h.y / 16) * 256 + Math.floor(h.x / 16)]; if (t === 10 || t === 0) solid++; // houses and nothing at all
        }
        if (moved < 200) { // pushed into a corner all the time, or caught? Whoever is not caught can ride home
          h.travelTo(h.map.spawn.x, h.map.spawn.y); for (let i = 0; i < 2400 && h.travel; i++) h.step(1 / 60, 0, 0);
          if (Math.hypot(h.x - h.map.spawn.x, h.y - h.map.spawn.y) > 40) still++;
        }
      }
      return { inside, solid, far, still, where };
    });
    expect(r).toEqual({ inside: 0, solid: 0, far: 0, still: 0, where: [] });
  });
  test("a far place picked on the map: rides there alone, arrives and puts the board away", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town, out: { to: string; off: number; time: number; mode: string; fast: boolean }[] = [];
      for (const q of h.spots.filter((s) => s.kind === "stamp")) {
        h.skate.stow(true); h.x = h.map.spawn.x; h.y = h.map.spawn.y + 30; h.travelTo(q.x, q.y + 14); let n = 0, top = 0; const d = Math.hypot(q.x - h.x, q.y - h.y);
        while (h.travel && n < 3600) { h.step(1 / 60, 0, 0); top = Math.max(top, h.skate.v); n++; } for (let i = 0; i < 60; i++) h.step(1 / 60, 0, 0);
        out.push({ to: q.region, off: Math.round(Math.hypot(q.x - h.x, q.y + 14 - h.y)), time: n / 60, mode: h.skate.mode, fast: d < 700 || (top > 240 && d / (n / 60) > 130) });
      }
      return out;
    });
    expect(r.length).toBeGreaterThan(8);
    for (const q of r) { expect(q.off, q.to).toBeLessThan(40); expect(q.time, q.to).toBeLessThan(20); expect(q.mode, q.to).toBe("off"); expect(q.fast, q.to).toBe(true); }
  });
  test("any input takes over from the ride to a place", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town; h.travelTo(h.map.spawn.x + 900, h.map.spawn.y); for (let i = 0; i < 60; i++) h.step(1 / 60, 0, 0);
      const before = !!h.travel; h.step(1 / 60, 0, -1); return { before, after: !!h.travel, mode: h.skate.mode };
    });
    expect(r).toEqual({ before: true, after: false, mode: "ride" });
  });
  test("jump, tricks, a rail: they count, chain into a line, and the best one is saved", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town, s = h.skate; const go = (n: number, mx: number, my = 0) => { for (let i = 0; i < n; i++) h.step(1 / 60, mx, my); };
      h.x = h.map.spawn.x - 60; h.y = h.map.spawn.y + 40; s.take(); go(70, 1); s.held = true; s.pop(); go(4, 1); const up = s.air; s.pop(); go(50, 1); s.held = false;
      const flips = s.line.n, points = s.points; s.pop(); go(3, 1); s.pop(); go(1, 0, -1); go(45, 1); const more = s.points; go(200, 0);
      // a rail, taken along its line: the longest one with room before and behind it
      const q = s.rails.filter((k) => { for (let d = -110; d < k.len + 80; d += 6) if ((d < -4 || d > k.len + 4) && h.col.circleBlocked(k.x + k.ux * d, k.y + k.uy * d, 7)) return false; return true; }).sort((a, b) => b.len - a.len)[0]; s.stow(true); h.x = q.x - q.ux * 100; h.y = q.y - q.uy * 100; s.take(); go(35, 0); s.ang = s.go = Math.atan2(q.uy, q.ux); s.v = 230; let slid = 0, popped = false;
      for (let i = 0; i < 90; i++) { if (!popped && Math.hypot(q.x - h.x, q.y - h.y) < 60) { s.pop(); popped = true; } h.step(1 / 60, q.ux, q.uy); if (s.rail) slid++; }
      go(300, 0); return { up, flips, points, more, slid, over: s.line.n, blocked: h.col.circleBlocked(h.x, h.y, 5.9) };
    });
    expect(r.up).toBe(true);
    expect(r.flips).toBe(2);
    expect(r.points).toBeGreaterThan(200);
    expect(r.more).toBeGreaterThan(r.points);
    expect(r.slid).toBeGreaterThan(5);
    expect(r.over).toBe(0);
    expect(r.blocked).toBe(false);
    const best = await page.evaluate(() => { for (const k of Object.keys(localStorage)) { try { const v = JSON.parse(localStorage.getItem(k)!); if (v?.world?.best) return v.world.best as number; } catch { /* not a save */ } } return 0; });
    expect(best).toBeGreaterThanOrEqual(r.more);
  });
  test("a ramp sets one down on the rail behind it; with Space held it throws one high over it", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town, s = h.skate, q = s.ramps[0], d = q.dir === "w" ? -1 : 1, out: { top: number; air: number; slid: number; flew: number }[] = [];
      for (const held of [false, true]) {
        s.stow(true); h.x = (d > 0 ? q.x : q.x + q.w) - d * 40; h.y = q.y + q.h / 2; s.take(); for (let i = 0; i < 32; i++) h.step(1 / 60, 0, 0);
        s.ang = s.go = d > 0 ? 0 : Math.PI; s.v = 240; s.held = held; let top = 0, air = 0, slid = 0, flew = 0; // flew: how long in the air before the first rail
        for (let i = 0; i < 120; i++) { h.step(1 / 60, d, 0); top = Math.max(top, s.z); if (s.air) { air++; if (!slid) flew++; } if (s.rail) slid++; }
        s.held = false; out.push({ top, air: air / 60, slid, flew: flew / 60 });
      }
      return out;
    });
    expect(r[0].slid).toBeGreaterThan(5); expect(r[0].flew).toBeLessThan(0.4);
    // High over the first two of the three joined rails; the end of the third may catch it.
    expect(r[1].flew).toBeGreaterThan(0.6); expect(r[1].slid).toBeLessThan(r[0].slid / 2); expect(r[1].top).toBeGreaterThan(40); expect(r[1].air).toBeGreaterThan(0.5);
  });
  test("the half pipe: in at the open side, over both lips with a trick, out again below", async () => {
    const r = await page.evaluate(() => {
      const h = (window as unknown as { __town: Town }).__town, s = h.skate, q = s.pipes[0]; s.stow(true); h.x = q.x; h.y = q.y + 110; s.take(); for (let i = 0; i < 32; i++) h.step(1 / 60, 0, 0);
      let into = false, left = 0, right = 0, points = 0, was = false, n = 0; for (let i = 0; i < 60 && !s.pipe; i++) h.step(1 / 60, 0, -1); into = !!s.pipe;
      for (let i = 0; i < 480; i++) { const x = h.x; h.step(1 / 60, Math.cos(s.go), 0); if (s.air && !was) { s.pop(); n++; } was = s.air; if (s.z > 45) { if (x < q.x) left = Math.max(left, s.z); else right = Math.max(right, s.z); } points = Math.max(points, s.points); }
      for (let i = 0; i < 120 && s.pipe; i++) h.step(1 / 60, 0, 1); const out = !s.pipe; for (let i = 0; i < 10; i++) h.step(1 / 60, 0, 1);
      return { into, left, right, n, points, out, z: s.z, below: h.y > q.y + 14, blocked: h.col.circleBlocked(h.x, h.y, 5.9) };
    });
    expect(r.into).toBe(true);
    expect(r.left).toBeGreaterThan(60); expect(r.right).toBeGreaterThan(60);
    expect(r.n).toBeGreaterThan(3); expect(r.points).toBeGreaterThan(500);
    expect({ out: r.out, z: r.z, below: r.below, blocked: r.blocked }).toEqual({ out: true, z: 0, below: true, blocked: false });
  });
});

test("using a station puts the board away", async ({ page }) => {
  await town(page);
  await page.evaluate(() => { const h = (window as unknown as { __town: Town }).__town, s = h.stations.find((q) => q.id === "locker")!; h.x = s.x; h.y = s.y + 16; h.skate.take(); });
  await expect.poll(() => page.evaluate(() => (window as unknown as { __town: Town }).__town.near?.id)).toBe("locker");
  await page.keyboard.press("e");
  await expect(page.locator("#overlay")).toBeVisible();
  expect(await page.evaluate(() => (window as unknown as { __town: Town }).__town.skate.mode)).toBe("off");
});

test("the rack shows sixteen decks, says how to earn them, and remembers the choice", async ({ page }) => {
  const errors = await town(page);
  await page.evaluate(() => {
    const key = Object.keys(localStorage).find((k) => { try { return "bestWave" in JSON.parse(localStorage.getItem(k)!); } catch { return false; } })!; const p = JSON.parse(localStorage.getItem(key)!); p.bestWave = 12; localStorage.setItem(key, JSON.stringify(p));
    (window as unknown as { __night: { openBoards(): void } }).__night.openBoards();
  });
  await expect(page.locator(".boards article")).toHaveCount(16);
  await expect(page.locator(".boards .locked")).toHaveCount(14);
  await page.click('[data-deck="milk"]');
  await expect(page.locator(".boards article.on b").first()).toHaveText("Moon Milk");
  await page.click("#close");
  expect(await page.evaluate(() => (window as unknown as { __town: Town }).__town.skate.deck)).toBe("milk");
  await page.reload();
  await page.waitForFunction(() => !!(window as unknown as { __night?: { hub: { skate: unknown } } }).__night?.hub?.skate);
  expect(await page.evaluate(() => (window as unknown as { __night: { hub: Town } }).__night.hub.skate.deck)).toBe("milk");
  expect(errors).toEqual([]);
});

test.describe("on a phone", () => {
  test.use({ hasTouch: true, isMobile: true, viewport: { width: 844, height: 390 } });
  test("one button takes the board out, the other one jumps", async ({ page }) => {
    const errors = await town(page);
    await expect(page.locator("#hub-pop")).toBeHidden();
    await page.tap("#hub-board");
    await expect.poll(() => page.evaluate(() => (window as unknown as { __town: Town }).__town.skate.mode)).toBe("ride");
    const box = (await page.locator("#hub-pop").boundingBox())!;
    expect(box.width).toBeGreaterThan(60);
    await page.evaluate(() => { const s = (window as unknown as { __town: Town; __high: number }); s.__high = 0; setInterval(() => { s.__high = Math.max(s.__high, s.__town.skate.z); }, 8); });
    await page.tap("#hub-pop");
    await expect.poll(() => page.evaluate(() => (window as unknown as { __high: number }).__high)).toBeGreaterThan(8);
    await page.tap("#hub-board");
    await expect.poll(() => page.evaluate(() => (window as unknown as { __town: Town }).__town.skate.mode)).toBe("off");
    expect(errors).toEqual([]);
  });
});

test("the town server lets riders be fast, walkers not, and passes a clean ride on", async () => {
  const path = "../server/undercity.mjs", { start, DECKS } = await import(path), { DECK_IDS } = await import("../src/night/data/boards");
  expect(DECKS).toEqual(DECK_IDS); // the two lists have to stay the same
  const lib = "ws", { WebSocket } = await import(lib), wss = start(3151);
  type Msg = { t: string; ps?: unknown[][]; x?: number; players?: unknown[] };
  const join = async (x: number) => { const ws = new WebSocket("ws://127.0.0.1:3151"), got: Msg[] = []; ws.on("message", (m: unknown) => got.push(JSON.parse(String(m)))); await new Promise((r) => ws.on("open", r)); ws.send(JSON.stringify({ t: "hello", name: "a", x, y: 2000 })); await expect.poll(() => got.length).toBeGreaterThan(0); return { ws, got }; };
  const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
  try {
    const a = await join(2000), b = await join(2100), move = (x: number, r?: unknown) => a.ws.send(JSON.stringify({ t: "move", x, y: 2000, f: 1, m: 1, r })), rows = () => b.got.filter((m) => m.t === "state").flatMap((m) => m.ps!);
    let x = 2000; for (let i = 0; i < 5; i++) { await wait(200); x += 85; move(x, ["koi", 2, 9, 14]); } // 425 px/s
    await wait(250);
    expect(a.got.some((m) => m.t === "fix")).toBe(false);
    expect(rows().at(-1)!.slice(1)).toEqual([x, 2000, 1, 1, ["koi", 2, 9, 14]]);
    move(x + 5, ["gold", 2, 9, 14]); await wait(250); // no such deck: that one walks
    expect(rows().at(-1)!).toHaveLength(5);
    for (let i = 0; i < 4; i++) { await wait(200); move(x + 5 + 120 * (i + 1)); } // on foot that is too fast
    await wait(100);
    expect(a.got.some((m) => m.t === "fix")).toBe(true);
    // the whole map is open, its outer two tiles are not
    const c = await join(10); await expect.poll(() => b.got.filter((m) => m.t === "join").length).toBeGreaterThan(0); expect((b.got.filter((m) => m.t === "join").at(-1) as unknown as { p: { x: number } }).p.x).toBe(32); c.ws.close(); a.ws.close(); b.ws.close();
  } finally { wss.close(); }
});

test("another player on a board: the deck and the jump arrive, and the name goes up with it", async ({ page, baseURL }) => {
  process.env.ORIGINS ??= new URL(baseURL!).origin; const path = "../server/undercity.mjs?names", { start } = await import(path), lib = "ws", { WebSocket } = await import(lib), wss = start(3154);
  type Ride = { deck: string; z: number } | null; type Net = { others: Map<number, { name: string; x: number; y: number; ride: Ride }>; update(): void };
  try {
    const errors = await town(page, "ws://127.0.0.1:3154"), at = await page.evaluate(() => { const t = (window as unknown as { __town: Town }).__town; return { x: Math.round(t.x), y: Math.round(t.y) }; });
    const ws = new WebSocket("ws://127.0.0.1:3154"), move = (r?: unknown) => ws.send(JSON.stringify({ t: "move", x: at.x + 40, y: at.y, f: 1, m: 0, r })); await new Promise((r) => ws.on("open", r)); ws.send(JSON.stringify({ t: "hello", name: "Alpha", x: at.x + 40, y: at.y }));
    const seen = () => page.evaluate(() => { const o = [...(window as unknown as { __town: { net: Net } }).__town.net.others.values()][0]; return o ? { name: o.name, ride: o.ride } : null; });
    await expect.poll(seen).toEqual({ name: "Alpha", ride: null }); // on foot at first
    move(["koi", 2, 9, 60]); await expect.poll(seen).toEqual({ name: "Alpha", ride: { deck: "koi", eighth: 2, pose: 9, z: 60 } });
    // Only the height changes now: the rows of the white letters have to follow it.
    const rows = await page.evaluate(async () => {
      const t = (window as unknown as { __town: Town & { net: Net } }).__town, o = [...t.net.others.values()][0]; t.net.update = () => {}; const P = CanvasRenderingContext2D.prototype, was = P.fillRect; let hits: number[] = [];
      P.fillRect = function (x, y, w, h) { if (w === 1 && h === 1 && this.fillStyle === "#ffffff") hits.push(y); was.call(this, x, y, w, h); };
      const f = () => new Promise((r) => requestAnimationFrame(r)), top = async (z: number) => { o.ride!.z = z; await f(); await f(); hits = []; await f(); await f(); let best = 0, at = 0; for (const y of new Set(hits)) { const k = hits.filter((q) => q >= y && q < y + 5).length; if (k > best) { best = k; at = y; } } return { at, best }; };
      try { return [await top(0), await top(60), await top(0)]; } finally { P.fillRect = was; }
    });
    for (const r of rows) expect(r.best).toBeGreaterThan(20); // the letters were really found
    expect(Math.abs(rows[0].at - rows[1].at - 60)).toBeLessThanOrEqual(2); expect(Math.abs(rows[0].at - rows[2].at)).toBeLessThanOrEqual(2); expect(errors).toEqual([]); ws.close();
  } finally { wss.close(); }
});

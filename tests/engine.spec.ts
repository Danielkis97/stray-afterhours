import { expect, test, type Page } from "@playwright/test";
// The painters in the background (src/night/gfx/crew, groundworker): the same pixels as in the page, never a hole for
// long, never more pieces than there is room for, and a game that still runs where workers are not to be had.

test.describe.configure({ timeout: 240_000 });

/** An empty page of the dev server: the modules of the game without the game. */
async function bare(page: Page) {
  page.on("console", (m) => { if (m.type() !== "debug" && m.type() !== "info") console.log(`[page ${m.type()}] ${m.text().slice(0, 400)}`); });
  await page.routeWebSocket(/:3140/, () => {});
  await page.route("**/engine-bare", (r) => r.fulfill({ contentType: "text/html", body: "<!doctype html><title>engine</title><canvas id=world></canvas>" }));
  await page.goto("/engine-bare");
}
/** The game in the open world; `R` in the page is its renderer. */
async function town(page: Page, query = "?all", init?: () => void) {
  const errors: string[] = []; page.on("pageerror", (e) => errors.push(e.message));
  await page.routeWebSocket(/:3140/, () => {});
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  if (init) await page.addInitScript(init);
  await page.goto(`/night.html${query}`);
  await page.waitForFunction(() => (window as any).__night, null, { timeout: 90_000 });
  const save = page.locator("#cr-save"); await page.waitForTimeout(400); if (await save.isVisible().catch(() => false)) await save.click();
  await page.waitForFunction(() => (window as any).__night.hub, null, { timeout: 30_000 });
  await page.evaluate(() => new Promise<void>((ok) => { const w = window as any, hub = w.__night.hub, d = hub.draw; w.firstHoles = -1; hub.draw = function (r: any, dt: number) { w.R = r; hub.draw = d; d.call(this, r, dt); w.firstHoles = r.holes; ok(); }; }));
  return errors;
}

test("the workers paint exactly what the page paints: city, depths, town and open world, ground and water", async ({ page }) => {
  await bare(page);
  const out = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ `/src/night/${p}.ts`);
    const [city, { Crew }, street, pools, { generateCity }, { generateDepths }, { generateHub }] = await Promise.all([at("gfx/city"), at("gfx/crew"), at("gfx/streetatlas"), at("gfx/pools"), at("world/map"), at("world/depths"), at("world/hub")]);
    await street.loadStreet();
    const run = (it: Generator) => { let r = it.next(); while (!r.done) r = it.next(); return r.value as any; };
    const px = (i: any) => { if (!i) return null; const c = document.createElement("canvas"); c.width = i.width; c.height = i.height; const x = c.getContext("2d", { willReadFrequently: true })!; x.drawImage(i, 0, 0); return new Uint32Array(x.getImageData(0, 0, c.width, c.height).data.buffer); };
    const off = (a: any, b: any) => { if (!a || !b) return a === b || (!a && !b) ? 0 : -1; if (a.length !== b.length) return -2; let n = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) n++; return n; };
    const crew = new Crew(), got = new Map<string, any>(); let ring = () => {};
    crew.onChunk = (key: number, base: any, emit: any, rough: any) => { got.set("c" + key, { base, emit, rough }); ring(); }; crew.onPool = (key: number, p: any) => { got.set("p" + key, p); ring(); };
    const all = async (kind: "chunk" | "pool", list: [number, number][]) => {
      got.clear(); if (new Set(list.map(String)).size < list.length) throw new Error("a piece is asked for twice"); crew.want(kind, list.map(([cx, cy], i) => ({ key: cy * 1000 + cx, cx, cy, due: i / 100 })));
      const until = performance.now() + 60000; while (got.size < list.length) { if (!crew.on || performance.now() > until) throw new Error(`the crew did not deliver (${got.size} of ${list.length}, on: ${crew.on})`); await new Promise<void>((ok) => { ring = ok; setTimeout(ok, 500); }); }
    };
    const rows: { where: string; base: number; emit: number; rough: number; colours: number }[] = [];
    const ground = async (name: string, map: any, list: [number, number][]) => {
      await all("chunk", list);
      for (const [cx, cy] of list) { const w = got.get("c" + (cy * 1000 + cx)), p = run(city.chunkJob(map, cx, cy)), a = px(w.base)!; rows.push({ where: `${name} ${cx},${cy}`, base: off(a, px(p.base)), emit: off(px(w.emit), px(p.emit)), rough: off(w.rough, p.rough), colours: new Set(a).size }); }
    };
    const C = city.CHUNK, busy = (map: any, n: number) => { const c = new Map<string, number>(); for (const b of map.buildings) { const k = `${Math.floor(b.x / C)},${Math.floor(b.y / C)}`; c.set(k, (c.get(k) ?? 0) + 1); } return [...c].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k]) => k.split(",").map(Number) as [number, number]); };
    const night = generateCity(4242); crew.setMap(night); await ground("city", night, busy(night, 3));
    const deep = generateDepths(4242, 1), sp: [number, number] = [Math.floor(deep.spawn.x / 512), Math.floor(deep.spawn.y / 512)]; crew.setMap(deep); await ground("depths", deep, [sp, [sp[0], sp[1] + 1], [Math.max(0, sp[0] - 1), sp[1] + 1]]);
    // A wall comes down: the tiles change, everybody gets to know.
    const i0 = Math.floor(deep.spawn.y / 16) * 256 + Math.floor(deep.spawn.x / 16), wall = deep.tiles.findIndex((t: number, i: number) => i > i0 - 256 * 8 && t !== deep.tiles[i0]); deep.tiles[wall] = deep.tiles[i0]; crew.change(); await ground("depths, a wall less", deep, [[Math.floor((wall % 256) / C), Math.floor(wall / 256 / C)]]);
    const hub = generateHub() as any, map = hub.map ?? hub; crew.setMap(map); await ground("open world", map, [[3, 3], [4, 3], [0, 0], [7, 1], [2, 7], [6, 6], [1, 4]]);
    const kinds = new Map<number, [number, number][]>(); for (let cy = 0; cy < 32; cy++) for (let cx = 0; cx < 32; cx++) { const k = pools.poolKind(map, cx, cy); if (k) kinds.set(k, [...(kinds.get(k) ?? []), [cx, cy]]); }
    const some = [...kinds.values()].flatMap((l) => [l[0], l[l.length >> 1], l[l.length - 1]]); await all("pool", some); let foam = 0;
    for (const [cx, cy] of some) { const w = got.get("p" + (cy * 1000 + cx)), p = run(pools.poolJob(map, cx, cy)); if (p.foam) foam++; rows.push({ where: `water ${cx},${cy}`, base: off(px(w.mask), px(p.mask)), emit: off(px(w.foam), px(p.foam)), rough: off(w.far, p.far), colours: 99 }); }
    return { rows, foam, size: crew.size, kinds: [...kinds.keys()] };
  });
  console.log(`${out.size} workers`, out.rows.map((r) => `${r.where}: ${r.base}/${r.emit}/${r.rough}`).join("; "));
  for (const r of out.rows) { expect([r.base, r.emit, r.rough], r.where).toEqual([0, 0, 0]); expect(r.colours, r.where).toBeGreaterThan(20); }
  expect(out.rows.length).toBeGreaterThan(18); expect(out.foam).toBeGreaterThan(0);
});

test("the first picture is complete, and a run does not start before its ground is there", async ({ page }) => {
  const errors = await town(page), hub = await page.evaluate(() => ({ holes: (window as any).firstHoles, on: (window as any).R.crew.on }));
  expect(hub).toEqual({ holes: 0, on: true });
  const run = await page.evaluate(async () => {
    const w = window as any, R = w.R, seen: { time: number; holes: number }[] = []; let waited = 0; const g = R.ground, q = R.waiting;
    R.waiting = function () { const v = q.call(this); if (v) { waited++; if (w.__night.run.time > 0) throw new Error("the run moved"); } return v; };
    R.ground = function () { g.call(this); seen.push({ time: w.__night.run?.time ?? -1, holes: this.holes }); };
    w.__night.startRun(); const t0 = performance.now(); while (seen.length < 30 && performance.now() - t0 < 60000) await new Promise((r) => setTimeout(r, 30));
    return { waited, n: seen.length, first: seen[0], holes: Math.max(...seen.map((s) => s.holes)) };
  });
  expect(run.n).toBeGreaterThanOrEqual(30); expect(run.waited).toBeGreaterThan(0); expect(run.holes).toBe(0); expect(run.first.time).toBeLessThan(0.2); expect(errors).toEqual([]);
});

test("a fast ride over the whole map: no hole stays, and no more pieces than there is room for", async ({ page }) => {
  const errors = await town(page);
  const out = await page.evaluate(async () => {
    const w = window as any, R = w.R, hub = w.__night.hub, sk = hub.skate, legs = [[300, 500], [3800, 500], [3800, 2000], [300, 2000], [300, 3500], [3800, 3500]]; let leg = 0, most = 0, holes = 0, frames = 0, since = 0, worst = 0, done = false;
    hub.x = legs[0][0]; hub.y = legs[0][1]; sk.mode = "ride"; sk.lastX = hub.x; sk.lastY = hub.y; let go = false; const g = R.ground;
    sk.drive = (dt: number) => {
      let left = go ? 300 * dt : 0; while (left > 0) { const to = legs[leg + 1]; if (!to) { done = true; break; } const dx = to[0] - hub.x, dy = to[1] - hub.y, d = Math.hypot(dx, dy); if (d <= left) { hub.x = to[0]; hub.y = to[1]; left -= d; leg++; } else { hub.x += (dx / d) * left; hub.y += (dy / d) * left; left = 0; } }
      sk.v = 300; sk.lastX = hub.x; sk.lastY = hub.y; hub.moving = true; return true;
    };
    await new Promise((r) => setTimeout(r, 4000)); // the jump to the start
    R.ground = function () { g.call(this); const t = performance.now(); frames++; most = Math.max(most, this.chunks.size); if (this.holes) { holes++; since ||= t; worst = Math.max(worst, t - since); } else since = 0; };
    go = true; const t0 = performance.now(); while (!done && performance.now() - t0 < 150000) await new Promise((r) => setTimeout(r, 100));
    return { done, frames, most, limit: R.limit, holes, worst: Math.round(worst), tally: R.crew.tally, on: R.crew.on };
  });
  console.log(JSON.stringify(out));
  expect(out.done).toBe(true); expect(out.on).toBe(true); expect(out.most).toBeLessThanOrEqual(out.limit + 1); expect(out.worst).toBeLessThan(700); expect(errors).toEqual([]);
});

test("without workers the page paints by itself: refused, broken, or switched off", async ({ page }) => {
  const errors = await town(page, "?all", () => { (window as any).Worker = class { constructor() { throw new Error("forbidden"); } }; });
  expect(await page.evaluate(() => ({ on: (window as any).R.crew.on, holes: (window as any).firstHoles }))).toEqual({ on: false, holes: 0 });
  // One that breaks in the middle of its work: the rest is painted in the page.
  await page.evaluate(() => { const w = window as any; w.__night.hub.x = 900; w.__night.hub.y = 900; w.__night.hub.skate.lastX = 900; w.__night.hub.skate.lastY = 900; });
  await expect.poll(() => page.evaluate(() => (window as any).R.holes), { timeout: 60_000 }).toBe(0);
  expect(errors).toEqual([]);
});

test("without workers a change of the light repaints a night piece by piece: the old ground stays, and no picture waits for the new one", async ({ page }) => {
  await bare(page);
  const out = await page.evaluate(async () => {
    const at = (p: string) => import(/* @vite-ignore */ `/src/night/${p}`); (window as any).Worker = class { constructor() { throw new Error("forbidden"); } };
    const [{ Renderer }, { generateCity }, { loadStreet }, { pickLight }] = await Promise.all([at("gfx/renderer.ts"), at("world/map.ts"), at("gfx/streetatlas.ts"), at("core/settings.ts")]); await loadStreet(); pickLight("full");
    const R = new Renderer(document.getElementById("world")), map = generateCity(4711), b = map.buildings.find((q: any) => q.wall >= 3 && q.x > 40 && q.y > 40), tick = () => new Promise((f) => requestAnimationFrame(f)); R.setMap(map); R.resize?.(); R.follow((b.x + b.w / 2) * 16, (b.y + b.h) * 16);
    for (let i = 0; i < 2000 && R.waiting(); i++) await tick(); R.ground(); const full = [R.full, R.crew.on, R.holes, R.chunks.size], old = new Map(R.chunks);
    pickLight("simple"); let worst = 0, holes = 0, first = 0, n = 0; const seen = [...old.keys()].filter((k: any) => R.dueOf(k) < 1);
    for (; n < 3000 && seen.some((k: any) => R.chunks.get(k)?.base === (old.get(k) as any).base); n++) { const t = performance.now(); R.warm(0, 0); R.ground(); const ms = performance.now() - t; if (!n) first = ms; worst = Math.max(worst, ms); holes += R.holes; await tick(); }
    return { full, simple: R.full, first: Math.round(first), worst: Math.round(worst), holes, n, seen: seen.length, left: R.stale.size };
  });
  console.log(JSON.stringify(out)); expect(out.full.slice(0, 3)).toEqual([true, false, 0]); expect(out.simple).toBe(false); expect(out.seen).toBeGreaterThan(0); expect(out.holes).toBe(0); expect(out.n).toBeGreaterThan(5); expect(out.n).toBeLessThan(3000); expect(out.first).toBeLessThan(120);
});

// gfx/warm: every kind of drawing once before the first night, and the next boss painted long before it comes.
test("the warm-up runs through, reaches no screen, leaves nothing behind and does not change a night", async ({ page }) => {
  // Step by step over a still page: whatever is on its sheets at that moment, the picture stays the same to the pixel.
  await bare(page);
  await page.evaluate(async () => {
    const w = window as any, at = (p: string) => import(/* @vite-ignore */ `/src/night/${p}`); await at("style.css"); const { Warm } = await at("gfx/warm.ts");
    document.body.innerHTML = '<div style="position:fixed;inset:0;background:linear-gradient(90deg,#000,#fff)"></div><div style="position:fixed;inset:40% 0 0;background:linear-gradient(90deg,#07060d,#5af0ff,#ff8a3a)"></div>'; document.head.insertAdjacentHTML("beforeend", "<style>*{caret-color:transparent}</style>");
    const big = '<div style="position:absolute;inset:0;background:#fff"></div><div style="position:absolute;inset:0 0 50%;background:#000"></div>', cut = '<div class="bcut play" style="--ult:#ffd25c"><i class="bc-scene"></i><i class="bc-shade"></i><i class="bc-slash"></i><i class="bc-flash"></i></div>';
    w.warm = new Warm(() => [{ html: big, at: [0] }, { html: cut, at: [0.05, 0.19, 0.5] }]);
    w.step = async (n: number) => { for (let i = 0; i < n && !w.warm.done; i++) { w.warm.step(); await new Promise((r) => requestAnimationFrame(r)); } return { done: w.warm.done, ...w.warm.log, there: document.querySelectorAll("[inert]").length }; };
  });
  const clean = await page.screenshot(); let s = await page.evaluate(() => (window as any).step(1)), looks = 0, shown = 0;
  while (!s.done && looks < 60) { s = await page.evaluate(() => (window as any).step(5)); shown += s.there; expect((await page.screenshot()).equals(clean), `after ${s.steps} steps`).toBe(true); looks++; }
  expect(s).toMatchObject({ done: true, failed: "", there: 0 }); expect(shown).toBeGreaterThan(5);
  await page.unrouteAll();

  // In the game: done by itself in the town, its copies of the page never to be found; then a night up to its first boss.
  const errors = await town(page);
  await page.waitForFunction(() => (window as any).__night.warm.done, null, { timeout: 60_000 });
  expect(await page.evaluate(() => ({ failed: (window as any).__night.warm.log.failed, left: document.querySelectorAll("[inert]").length, cuts: document.querySelectorAll(".bcut").length }))).toEqual({ failed: "", left: 0, cuts: 1 });
  const night = await page.evaluate(async () => {
    const N = (window as any).__night, wait = async (f: () => unknown, ms = 60000) => { const t = performance.now(); while (!f() && performance.now() - t < ms) await new Promise((r) => setTimeout(r, 20)); return !!f(); };
    N.startRun(); await wait(() => N.run?.time > 0.5); const before = N.replayCheck(); await wait(() => N.ahead && !N.ahead.it); const kind = N.ahead?.kind, ready = !!N.ahead && !N.ahead.it;
    N.run.devSkipWave(4); await wait(() => N.run.boss); const boss = N.run.boss?.kind; await new Promise((r) => setTimeout(r, 900));
    const cv = document.getElementById("boss-art") as HTMLCanvasElement, d = new Uint32Array(cv.getContext("2d")!.getImageData(0, 0, cv.width, cv.height).data.buffer); let ink = 0; for (const v of d) if (v) ink++;
    const t = N.run.time; await wait(() => N.run.time > t + 6 || N.run.phase !== "play", 20000); return { before: before.match, ready, kind, boss, ink, after: N.replayCheck().match };
  });
  expect(night).toMatchObject({ before: true, ready: true, after: true }); expect(night.kind).toBe(night.boss); expect(night.ink).toBeGreaterThan(2000); expect(errors).toEqual([]);
});

test("a crowd that falls in one blow stays within the budget, a bright flash is no ultimate, and the next room of the Tower is painted before its stairs", async ({ page }) => {
  const errors = await town(page, "?all&tower");
  const out = await page.evaluate(async () => {
    const w = window as any, N = w.__night, P = "/src/night/", { RunView } = await import(/* @vite-ignore */ P + "game/render.ts"), { startUltimate } = await import(/* @vite-ignore */ P + "game/ultimates.ts"), D = await import(/* @vite-ignore */ P + "gfx/dial.ts"), T = await import(/* @vite-ignore */ P + "world/tower.ts");
    const wait = async (ok: () => unknown, ms: number) => { const t0 = performance.now(); while (!ok()) { if (performance.now() - t0 > ms) return false; await new Promise((r) => setTimeout(r, 30)); } return true; };
    let view: any = null; const draw = RunView.prototype.draw; RunView.prototype.draw = function (...a: unknown[]) { view = this; return draw.apply(this, a); };
    N.climb(); await wait(() => view && N.run?.tower && N.run.time > 0.5, 40000);
    const run = N.run, step = run.step; run.step = () => {}; run.enemies.length = 0; run.particles.length = 0;
    const lay = (n: number, el: string | undefined) => { run.particles.length = 0; for (let i = 0; i < n; i++) run.particles.push({ x: run.px - 90 + (i % 15) * 12, y: run.py - 50 + Math.floor(i / 15) * 12, vx: 0, vy: 0, life: 9, max: 9, color: "#ffffff", size: 1, kind: "corpse", text: "rat", el }); return [...run.particles]; };
    const longs = async (n: number, el?: string) => { const all = lay(n, el); await wait(() => all.every((p) => view.longFall.has(p)), 9000); return all.filter((p) => view.longFall.get(p)).length; };
    const falls = { few: await longs(12, "fire"), burnt: await longs(120, "fire"), plain: await longs(120) }; run.particles.length = 0;
    const at = view.ultAt; run.ultFlash = 1; await new Promise((r) => setTimeout(r, 200)); const flash = view.ultAt === at; startUltimate(run); await wait(() => view.ultAt !== at, 3000); const ult = view.ultAt !== at;
    run.step = step;
    const ready = await wait(() => { const s = T.roomSize(T.fixedGoal(1) ?? "swarm"); return D.dialAhead(T.quarterOf(1), s.rx * 16, s.ry * 16, 0); }, 30000);
    // Painted in slices or at once: the same picture.
    const px = (c: HTMLCanvasElement) => c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data.join(); let turns = 0; while (!D.dialAhead(3, 100, 80, 1)) turns++;
    const a = px(D.dialPicture(3, 100, 80).img); D.dialAhead(3, 104, 80, 0.5); const b = D.dialPicture(3, 104, 80); return { falls, flash, ult, ready, turns, size: [b.w, b.h], painted: /[1-9]/.test(a) };
  });
  expect(out.falls.few).toBe(12); expect(out.falls.burnt).toBeGreaterThan(36); expect(out.falls.burnt).toBeLessThan(42); expect(out.falls.plain).toBe(120);
  expect(out).toMatchObject({ flash: true, ult: true, ready: true, painted: true }); expect(out.turns).toBeGreaterThan(1); expect(errors).toEqual([]);
});

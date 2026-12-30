import { expect, test } from "@playwright/test";
import { load, shut } from "./bare";
import type * as HitsArt from "../src/night/gfx/hits";
import type * as Form from "../src/night/gfx/form";
import type * as Content from "../src/night/data/content";

// What a blow does to a body (gfx/hits): where it came from and what he is made of. No page: only numbers.
let H: typeof HitsArt, F: typeof Form, D: typeof Content;
test.beforeAll(async () => { H = await load("gfx/hits"); F = await load("gfx/form"); D = await load("data/content"); });
test.afterAll(shut);

const foe = (o = {}) => ({ x: 100, y: 100, r: 8, vx: 0, vy: 0, burnT: 0, poisonT: 0, ...o });
const shot = (o = {}) => ({ x: 0, y: 0, vx: 0, vy: 0, r: 0, color: null as string | null, ...o });
const side = (e: ReturnType<typeof foe>, was: { vx: number; vy: number } | null, causes: ReturnType<typeof shot>[], px = 100, py = 200) => H.sideOf(e, was, causes, causes.length, px, py, 1 / 60, { x: 0, y: 0, color: null, slow: false });
const near = (s: { x: number; y: number }, x: number, y: number) => { expect(s.x).toBeCloseTo(x, 1); expect(s.y).toBeCloseTo(y, 1); expect(Math.hypot(s.x, s.y)).toBeCloseTo(1, 5); };

test("everybody is made of something, and every keeper has a place where his blow gathers", () => {
  const stuffs = new Set(["metal", "glass", "stone", "wet", "fur", "cloth", "plume", "haze"]);
  for (const [kind, def] of Object.entries(D.ENEMIES)) {
    const s = H.STUFF[kind as Content.EnemyKind]; expect(s, kind).toBeTruthy(); for (const q of s) expect(stuffs.has(q), `${kind}: ${q}`).toBe(true);
    if (def.boss && kind !== "rival") expect(H.HEART[kind as Content.EnemyKind], kind).toBeTruthy();
  }
  expect(Object.keys(H.STUFF).filter((k) => !(k in D.ENEMIES))).toEqual([]);
});

test("the light comes from where the blow came from", () => {
  near(side(foe({ vx: 90 }), { vx: 0, vy: 0 }, []), -1, 0); // pushed to the right: struck from the left
  near(side(foe({ vx: 90, vy: 0 }), { vx: 100, vy: 0 }, [], 100, 200), 0, 1); // an old push that only runs out is no blow: whoever fights stands below
  near(side(foe(), null, [shot({ x: 108, y: 92, vx: -300, color: "#ff7a3a" })]), 1, 0); // a shot that flies to the left came from the right
  expect(side(foe(), null, [shot({ x: 108, y: 92, vx: -300, color: "#ff7a3a" })]).color).toBe("#ff7a3a");
  near(side(foe(), null, [shot({ x: 400, y: 92, vx: -300 })]), 0, 1); // one far away has nothing to do with it
  near(side(foe(), null, [shot({ x: 70, y: 100, r: 60 })]), -1, 0); // a blast to the left
  near(side(foe(), null, [shot({ x: 70, y: 100, r: 60 }), shot({ x: 104, y: 100, vx: -300 })]), 1, 0); // a shot that touches him counts more than a blast
  near(side(foe(), null, [], 40, 100), -1, 0);
  near(side(foe(), null, [], 100, 100), 0, 1); // he stands on the very spot
});

test("fire that only eats at him strikes nobody back", () => {
  const s = side(foe({ burnT: 1 }), { vx: 0, vy: 0 }, []); expect(s.slow).toBe(true); expect(s.color).toBe(D.ELEMENT_COLOR.fire); near(s, 0, 1);
  expect(side(foe({ poisonT: 1 }), null, []).color).toBe(D.ELEMENT_COLOR.toxic);
  expect(side(foe({ burnT: 1, vx: 90 }), { vx: 0, vy: 0 }, []).slow).toBe(false);
  expect(side({ ...foe({ burnT: 1 }), boss: {} } as ReturnType<typeof foe>, null, []).slow).toBe(false); // a keeper always burns with something: he is struck
});

test("it strikes the edge on the side of the blow, and feels whether that is shiny", () => {
  const w = 40, px = new Uint32Array(w * 3), skin = (shiny: boolean, x: number) => { const v = shiny ? 34 : 2, m = x % 3; return (0xff000000 | ((120 & ~3) | (v & 3)) | (((100 & ~3) | ((v >> 2) & 3)) << 8) | (((90 & ~15) | m | ((v >> 4) << 2)) << 16)) >>> 0; };
  for (let y = 0; y < 3; y++) for (let x = 10; x < 30; x++) px[y * w + x] = skin(x >= 20, x);
  expect(F.read(px[25])).toEqual([34, 25 % 3]);
  const out = () => ({ x: 0, shiny: false, r: 0, g: 0, b: 0 }), l = H.touch(px, w, 3, -1, out())!, r = H.touch(px, w, 3, 1, out())!;
  expect(l.x).toBeLessThan(13); expect(l.shiny).toBe(false); expect(r.x).toBeGreaterThan(26); expect(r.shiny).toBe(true);
  expect(H.touch(px, w, 3, 0, out())!.x).toBeCloseTo(20, -1); expect(H.touch(new Uint32Array(w * 3), w, 3, 1, out())).toBeNull();
  expect(l.r).toBeGreaterThan(100); expect(l.b).toBeLessThan(110);
});

// Enough of a canvas for a module that reads three rows of a picture and copies figures.
type Rec = { fillStyle: string; globalAlpha: number; rects: { w: number; h: number; col: string }[]; pics: number };
const pretend = () => {
  const px = new Uint32Array(64 * 3).fill(0xff808c96), sheet = () => { const c: Record<string, unknown> & Rec = { fillStyle: "", globalAlpha: 1, rects: [], pics: 0, fillRect(_x: number, _y: number, w: number, h: number) { c.rects.push({ w, h, col: c.fillStyle }); }, clearRect() {}, setTransform() {}, getTransform: () => ({}), drawImage() { c.pics++; }, getImageData: () => ({ data: { buffer: px.slice().buffer } }) }; return c; };
  class Fake { pen = sheet(); constructor(public width: number, public height: number) {} getContext() { return this.pen; } }
  (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = Fake; return { img: new Fake(64, 64) as unknown as HTMLCanvasElement, pen: sheet() };
};
const still = <T>(o: T): T => { if (o && typeof o === "object" && !Object.isFrozen(o)) { Object.freeze(o); for (const k of Object.keys(o)) still((o as Record<string, unknown>)[k]); } return o; };
const body = (kind: string, o = {}) => ({ id: 1, kind, def: { ...D.ENEMIES[kind as Content.EnemyKind] }, x: 100, y: 100, r: 9, vx: 0, vy: 0, burnT: 0, poisonT: 0, freeze: 0, stun: 0, shield: null, flash: 0.06, face: 1, tell: false, state: 1, ...o });
const stance = { ax: 32, ay: 56, w: 64, reach: 20, high: 44, scale: 1, lift: 0, seen: true };
const look = (full: boolean) => ({ ox: 0, oy: 0, w: 320, h: 180, full });

test("nothing of it reaches the run: struck, winding up, falling, all of it may be made of stone", () => {
  const was = (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas, { img, pen } = pretend(), h = new H.Hits();
  try {
    const rat = body("rat"), keeper = body("silverback", { id: 2, x: 180, boss: { phase: 0 }, tell: true });
    const run = still({ px: 100, py: 200, rng: new Proxy({}, { get() { throw new Error("the dice of the run were touched"); } }), enemies: [rat, keeper], particles: [{ kind: "ring", x: 70, y: 100, size: 60, life: 0.5, max: 0.5, color: "#ffffff" }, { kind: "corpse", x: 180, y: 100, size: 1, life: 1.3, max: 1.3, color: "#ffffff", text: "silverback", big: true }], shots: [{ x: 90, y: 90, vx: 300, vy: 0, el: "fire", hostile: false }] });
    const before = JSON.stringify({ ...run, rng: 0 }); let fell = 0;
    for (let i = 0; i < 4; i++) {
      h.begin(run as never, look(true), 1 / 60, false, false);
      h.foe(rat as never, img, stance, 100, 100); h.body(img, 100, 100, 1, 1, -32, -56, 64, 64);
      if (i < 2) { h.foe(keeper as never, img, stance, 180, 100); h.wind(keeper as never, 180, 100, stance, 0.6, "#3a8aff", i); h.body(img, 100, 100, 1, 1, -32, -56, 64, 64); expect(h.n).toBe(2); expect(h.wn).toBe(1); }
      else if (h.last(run.particles[1] as never, 180, 100)) { fell++; h.body(img, 100, 100, 1, 1, -32, -56, 64, 64); expect(h.holds(run.particles[1] as never)).toBe(true); }
      h.stands(run as never, []); h.end(run as never); h.draw(pen as never, false, 1 / 60); h.draw(pen as never, true, 1 / 60);
    }
    expect(fell).toBe(2); expect(h.flying).toBeGreaterThan(0); expect((h.sheet as unknown as { pen: Rec }).pen.pics).toBe(8); // each of them once in every picture
    expect(JSON.stringify({ ...run, rng: 0 })).toBe(before);
  } finally { (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = was; }
});

test("a wind-up only grows in calm light, and beats before the blow in the other", () => {
  const was = (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas, { img } = pretend(), h = new H.Hits(), run = { px: 0, py: 0, enemies: [], particles: [], shots: [] }, e = body("silverback", { boss: { phase: 0 }, tell: true });
  try {
    const glow = (calm: boolean, k: number, t: number) => { h.begin(run as never, look(true), 1 / 60, false, calm); h.wind(e as never, 100, 100, stance, k, "#ffffff", t); void img; return h.winds[4]; };
    const at = (calm: boolean) => new Set(Array.from({ length: 60 }, (_, i) => glow(calm, 0.95, (i + 1) / 60).toFixed(4))).size;
    expect(at(true)).toBe(1); expect(at(false)).toBe(2);
    let last = 0; for (let k = 0.02; k <= 1; k += 0.02) { const g = glow(true, k, k * 0.7); expect(g).toBeGreaterThan(last); last = g; }
  } finally { (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = was; }
});

test("simple light: the pieces fly as well, but no hard star on top of the pale flash", () => {
  const was = (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas, run = { px: 0, py: 0, enemies: [], particles: [], shots: [] };
  try {
    for (const full of [true, false]) {
      const { img, pen } = pretend(), h = new H.Hits(); h.begin(run as never, look(full), 1 / 60, false, false); h.foe(body("k9") as never, img, stance, 100, 100); h.end(run as never);
      expect(h.n).toBe(full ? 1 : 0); expect(h.flying).toBe(full ? 6 : 5); h.draw(pen as never, true, 1 / 60); expect(pen.rects.some((q) => q.w > 5 || q.h > 5)).toBe(full); expect(pen.rects.length).toBeGreaterThan(5);
    }
  } finally { (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = was; }
});

test("in the game: lit from the side of the blow, he alone, seen in a heap, and 200 enemies cost next to nothing", async ({ page }) => {
  const errs: string[] = []; page.on("pageerror", (e) => errs.push(e.message)); page.on("console", (m) => { if (/GL_|WebGL|GPU light/.test(m.text())) errs.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => localStorage.setItem("stray-night-sound", JSON.stringify({ enabled: false, music: false, sfxVol: 0, musicVol: 0 })));
  await page.goto("/night.html?all"); await page.waitForFunction(() => { const n = (window as any).__night; if (n?.hub) return true; const b = document.querySelector<HTMLElement>("#cr-save"); if (b?.offsetParent) b.click(); return false; }, null, { timeout: 60000 });
  await page.evaluate(() => (window as any).__night.startRun()); await page.waitForFunction(() => { const n = (window as any).__night; return n?.run?.phase === "play" && n.view; }, null, { timeout: 40000 }); await page.waitForTimeout(1000);
  const got = await page.evaluate(async () => {
    const n = (window as any).__night, r = n.run, v = n.view, wait = (ms: number) => new Promise((f) => setTimeout(f, ms)), S = await import("/src/night/core/settings.ts" as string); S.pickLight("full"); S.settings.calmFlash = false;
    const X = r.px, Y = r.py + 40; let mine = new Set<any>(), hidden = true; const home = [r.px, r.py]; r.eventT = 1e9; r.hurtPlayer = () => {}; Object.defineProperty(v, "showPlayer", { get: () => !hidden, set: () => {} }); Object.defineProperty(v, "lowFx", { get: () => false, set: () => {} }); Object.defineProperty(r, "sky", { value: "clear" });
    const keep = setInterval(() => { r.hp = r.stats.maxHp; [r.px, r.py] = home; r.shots.length = 0; r.pickups.length = 0; for (const s of r.skills ?? []) s.cd = 9; for (const e of r.enemies) if (!mine.has(e)) e.dead = true; for (const e of mine) { e.x = e.at[0]; e.y = e.at[1]; e.stun = 1; } if (r.phase === "levelup") { r.choose(0); document.getElementById("overlay")?.classList.add("hidden"); } }, 8);
    const put = (k: string, x: number, y: number) => { const e = r.addEnemy(k, x, y); e.at = [x, y]; e.hp = e.maxHp = 1e7; mine.add(e); return e; };
    // The same picture twice, with the blow and without it: what is left is its light alone. Recoil, numbers, tufts, lamps and whoever stands beside him are in both.
    let W = 80, H = 64, cx = X, cy = Y; // x of a light is counted from the middle of his own body in that very picture
    const dark = (f: () => void) => { Object.defineProperty(v.r, "blows", { get: () => null, set: () => {}, configurable: true }); f(); Object.defineProperty(v.r, "blows", { value: null, writable: true, configurable: true, enumerable: true }); };
    const grab = () => { v.draw(0); const R = v.r, cv = document.querySelector<HTMLCanvasElement>("#world")!, z = cv.width / R.w, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.imageSmoothingEnabled = false; g.drawImage(cv, (Math.round(cx - R.ox) - W / 2) * z, (Math.round(cy - R.oy) - H + 8) * z, W * z, H * z, 0, 0, W, H); return g.getImageData(0, 0, W, H).data; };
    const minus = (a: Uint8ClampedArray, b: Uint8ClampedArray) => { const o = new Float64Array(W * H); for (let i = 0; i < a.length; i++) if (i % 4 < 3) o[i >> 2] += a[i] - b[i]; return o; };
    const alone = () => { const a = grab(), again = grab(); let b = a; dark(() => { b = grab(); }); const out = minus(a, b); let noise = 0; for (let i = 0; i < a.length; i++) noise += Math.abs(a[i] - again[i]); return { out, noise, b }; };
    const strike = (e: any, kx: number, ky: number) => { e.vx = e.vy = 0; e.flash = -1; v.draw(0); r.dealDamage(e, 1, null, { kx, ky, knock: 60, noCrit: true }); };
    const middle = (w: ArrayLike<number>) => { let n = 0, x = 0, y = 0; for (let i = 0; i < w.length; i++) if (w[i] > 0) { n += w[i]; x += w[i] * (i % W); y += w[i] * Math.floor(i / W); } return { x: +(x / n).toFixed(2), y: +(y / n).toFixed(2), n: Math.round(n) }; };
    const full = v.r.full as boolean, sides: Record<string, Record<string, { x: number; y: number; n: number }>> = {}; let noise = 0, darker = 0;
    for (const kind of ["sludge", "bruiser"]) {
      mine = new Set(); const one = put(kind, X, Y), lit: (typeof sides)[string] = {}, body = new Float64Array(W * H); await wait(650);
      for (const [name, kx, ky] of [["left", 1, 0], ["right", -1, 0], ["behind", 0, 1], ["before", 0, -1]] as const) { await wait(200); strike(one, kx, ky); const q = alone(); noise += q.noise; const all = r.enemies; let gone = q.b; r.enemies = []; dark(() => { gone = grab(); }); r.enemies = all; const his = minus(q.b, gone); let x0 = W, x1 = 0; for (let i = 0; i < W * (H - 12); i++) if (Math.abs(his[i]) > 60) { x0 = Math.min(x0, i % W); x1 = Math.max(x1, i % W); } for (let i = 0; i < body.length; i++) { if (q.out[i] < -24) darker++; if (q.out[i] > 24) body[i] = 1; else q.out[i] = 0; } lit[name] = middle(q.out); lit[name].x = +(lit[name].x - (x0 + x1) / 2).toFixed(2); }
      lit.body = middle(body); sides[kind] = lit;
    }
    // The player right beside a struck rat, and a neighbour nobody struck, both over it and under it: every lit pixel is one that is gone when the rat is gone.
    hidden = false; [cx, cy] = home; mine = new Set(); const rat = put("rat", home[0] + 13, home[1] + 3); put("bruiser", home[0] + 33, home[1] - 2); put("rat", home[0] + 27, home[1] + 9); await wait(700); strike(rat, 1, 0);
    const q = alone(), all = r.enemies; r.enemies = all.filter((e: any) => e !== rat); let gone = q.b; dark(() => { gone = grab(); }); r.enemies = all; const his = minus(q.b, gone); let own = 0, others = 0; for (let i = 0; i < his.length; i++) if (q.out[i] > 24) { let near = false; for (const d of [0, 1, -1, W, -W]) near ||= Math.abs(his[i + d] ?? 0) > 6; if (near) own++; else others++; }
    // Sixty in a heap, eight of them struck: each of the eight is lit.
    hidden = true; W = 330; H = 190; cx = X; cy = Y + 40; mine = new Set(); const heap: any[] = [], K = ["rat", "bruiser", "hound", "officer", "sludge", "k9", "catcher", "rat", "skunk", "bandit"]; for (let i = 0; i < 60; i++) heap.push(put(K[(i * 7) % 10], X + ((i % 12) - 5.5) * 25 + ((i * 13) % 9), Y + (Math.floor(i / 12) - 3) * 21 + ((i * 5) % 7))); await wait(900);
    const some = [3, 14, 21, 28, 34, 41, 47, 55].map((i) => heap[i]); for (const e of some) { e.vx = e.vy = 0; e.flash = -1; } v.draw(0); some.forEach((e, i) => r.dealDamage(e, 1, null, { kx: i % 2 ? 1 : -1, ky: 0, knock: 60, noCrit: true })); const heapLit = alone().out, seen = some.map((e) => { const x0 = e.at[0] - cx + W / 2, y0 = e.at[1] - cy + H - 8; let n = 0; for (let y = Math.max(0, Math.round(y0 - 40)); y <= y0; y++) for (let x = Math.round(x0 - 20); x <= x0 + 20; x++) if (heapLit[y * W + x] > 60) n++; return n; });
    // A keeper: he glows out of himself while he winds up, the more the closer the blow, and he is lit when he is struck.
    mine = new Set(); W = 220; H = 200; cy = Y + 30; r.spawnBoss("silverback"); const boss = r.enemies.filter((e: any) => e.boss).pop(); boss.at = [X, Y + 30]; boss.hp = boss.maxHp = 1e7; mine.add(boss); await wait(200); r.bossIntro = 0; await wait(300); boss.boss.inv = 0; boss.boss.z = 0; boss.state = 1; boss.t = 9; boss.tell = true; boss.spawn = 0; boss.flash = -1;
    const beat = v.bossBeat, keeper: Record<string, number> = {}, count = () => alone().out.reduce((n, q) => n + (q > 45 ? 1 : 0), 0); for (const [name, k] of [["low", 0.3], ["high", 0.95], ["none", 0]] as const) { v.bossBeat = function (e: any) { return { ...beat.call(this, e), wind: k, rel: 0, shift: false }; }; keeper[name] = count(); } boss.tell = false; strike(boss, 1, 0); keeper.struck = count(); delete v.bossBeat; r.arena = null; boss.dead = true; r.enemies = r.enemies.filter((e: any) => e !== boss);
    // Two hundred of them, struck all the time.
    mine = new Set(); const kinds = ["rat", "bruiser", "hound", "officer", "crow", "gator", "k9", "sludge"]; for (let i = 0; i < 200; i++) put(kinds[i % 8], X + ((i % 25) - 12) * 18, Y + (((i / 25) | 0) - 4) * 22); await wait(900);
    // The clock of a page is coarse, so it is the sum over many pictures that counts, without what the measuring itself costs.
    const h = v.hits, P = Object.getPrototypeOf(h), cost: Record<string, number> = {}, N = 160; let calls = 0, most = 0, was = 0, before = 0; const blocks: [number, number][] = []; for (const k of ["begin", "foe", "body", "wind", "last", "draw", "end", "stands"]) { cost[k] = 0; h[k] = function (...a: unknown[]) { const t = performance.now(), q = P[k].apply(this, a); cost[k] += performance.now() - t; calls++; return q; }; }
    const g = v.r.gpu, up = g.upload, put10 = g.instances; cost.card = 0; g.upload = function (t: unknown, src: unknown, same: unknown) { const t0 = performance.now(); up.call(g, t, src, same); if (src === h.sheet) { cost.card += performance.now() - t0; calls++; } }; g.instances = function (...a: unknown[]) { const t0 = performance.now(); put10.apply(g, a); if (g.at === "blow") { cost.card += performance.now() - t0; calls++; } };
    let struck = 0; for (let f = 0; f < N; f++) { let i = 0; for (const e of mine) if (e.flash < -0.12 && (i++ + f) % 3) r.dealDamage(e, 1, null, { kx: 1, ky: 0, knock: 40, noCrit: true }); v.draw(0.016); most = Math.max(most, h.n); struck += h.n / N; if (f % 10 === 9) { const all = Object.values(cost).reduce((a, b) => a + b, 0); blocks.push([all - was, calls - before]); was = all; before = calls; } await new Promise(requestAnimationFrame); }
    const nothing = { f() {} }; let idle = 0; for (let i = 0; i < calls; i++) { const t = performance.now(); nothing.f.apply(nothing, []); idle += performance.now() - t; }
    // The middle one of sixteen blocks of ten pictures: what the machine does besides in one of them is not the cost of a blow. The mean is printed as well.
    const net = blocks.map(([ms, n]) => (ms - (idle * n) / calls) / 10).sort((a, b) => a - b), each = (net[7] + net[8]) / 2, mean = net.reduce((a, b) => a + b, 0) / net.length; for (const k in cost) cost[k] = +(cost[k] / N).toFixed(3);
    clearInterval(keep); return { full, sides, noise, darker, own, others, seen, keeper, each: +each.toFixed(3), mean: +mean.toFixed(3), worst: +net[15].toFixed(3), cost, most, struck: Math.round(struck) };
  });
  console.log(JSON.stringify(got)); expect(errs).toEqual([]);
  if (got.full) {
    expect(got.noise, "the same picture twice").toBe(0); expect(got.darker, "a blow only adds light").toBe(0);
    for (const [kind, s] of Object.entries(got.sides)) {
      expect(s.body.n, `${kind}: pixels a blow can light`).toBeGreaterThan(300);
      expect(s.left.x, `${kind} struck from the left`).toBeLessThan(-2); expect(s.right.x, `${kind} struck from the right`).toBeGreaterThan(2); expect(s.behind.y, `${kind} struck from behind`).toBeLessThan(s.before.y - 2);
    }
    expect(got.own, "the struck rat beside the player").toBeGreaterThan(15); expect(got.others, "nobody struck these").toBe(0);
    expect(Math.min(...got.seen), `lit pixels of each struck one in the heap: ${got.seen}`).toBeGreaterThan(20);
  }
  if (got.full) { expect(got.keeper.none).toBe(0); expect(got.keeper.low, "a wind-up is seen from its beginning").toBeGreaterThan(20); expect(got.keeper.high, "and grows").toBeGreaterThan(got.keeper.low * 1.5); expect(got.keeper.struck, "a struck keeper").toBeGreaterThan(300); }
  expect(got.most).toBeGreaterThan(20); expect(got.each, "milliseconds a picture").toBeLessThan(0.4);
});

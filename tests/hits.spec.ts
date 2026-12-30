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

// Enough of a canvas for a module that reads the pixels of a picture and copies figures.
type Rec = { fillStyle: string; globalAlpha: number; rects: { w: number; h: number; col: string }[]; pics: number };
const pretend = () => {
  const px = new Uint32Array(64 * 64).fill(0xff808c96), sheet = () => { const c: Record<string, unknown> & Rec = { fillStyle: "", globalAlpha: 1, rects: [], pics: 0, fillRect(_x: number, _y: number, w: number, h: number) { c.rects.push({ w, h, col: c.fillStyle }); }, clearRect() {}, setTransform() {}, getTransform: () => ({}), drawImage() { c.pics++; }, getImageData: () => ({ data: { buffer: px.slice().buffer } }) }; return c; };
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

test("a blow is whole for two pictures and gone after three; in calm light it is half as strong and comes and goes softly; small ones get more", () => {
  const was = (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas, { img } = pretend(), run = { px: 0, py: 0, enemies: [], particles: [], shots: [] };
  try {
    const row = (calm: boolean, o = {}, s = stance) => { const h = new H.Hits(), e = body("rat", o); return Array.from({ length: 12 }, (_, i) => { h.begin(run as never, look(true), 1 / 60, false, calm); e.flash = 0.06 - i / 60; h.foe(e as never, img, s, 100, 100); return h.n ? h.list[7] : 0; }); };
    const hard = row(false), soft = row(true), jump = soft.map((v, i) => Math.abs(v - (i ? soft[i - 1] : 0))), top = hard[0];
    expect(top).toBeGreaterThan(0.35); expect(top).toBeLessThan(0.65); expect(hard[1]).toBe(top); expect(hard[2]).toBeGreaterThan(0); expect(hard[2]).toBeLessThan(top / 2); expect(hard[3]).toBe(0);
    expect(Math.max(...soft)).toBeCloseTo(top / 2, 2); expect(Math.max(...jump), `${soft}`).toBeLessThan(top * 0.27); expect(soft[11]).toBe(0);
    expect(row(false, {}, { ...stance, high: 16, reach: 12 })[0]).toBeGreaterThan(top); expect(row(false, { kind: "silverback", boss: { phase: 0 } })[0]).toBeLessThan(top / 2);
  } finally { (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas = was; }
});

test("struck again: the push of the blow before is long gone and does not turn the light round", () => {
  const was = (globalThis as { OffscreenCanvas?: unknown }).OffscreenCanvas, run = { px: 100, py: 0, enemies: [], particles: [], shots: [] };
  try {
    const { img } = pretend(), h = new H.Hits(), e = body("sludge") as unknown as { flash: number; vx: number; vy: number };
    const frame = (n: number) => { for (let i = 0; i < n; i++) { h.begin(run as never, look(true), 1 / 60, false, false); h.foe(e as never, img, stance, 100, 100); h.end(run as never); } };
    e.vx = 40; e.vy = 0; e.flash = 0.06; frame(1); expect(h.list[8], "from the left").toBeLessThan(-0.9);
    e.flash = -1; e.vx = 0; frame(30); e.vx = 16; e.flash = 0.06; frame(1); expect(h.list[8], "half a second later, a weak one, from the left again").toBeLessThan(-0.9);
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
    const alone = () => { const a = grab(), again = grab(); let b = a; dark(() => { b = grab(); }); const out = minus(a, b); let noise = 0; for (let i = 0; i < a.length; i++) noise += Math.abs(a[i] - again[i]); return { out, noise, a, b }; };
    // Single dots: pixels that are lighter or darker than all eight round them.
    const dots = (d: Uint8ClampedArray) => { const l = (x: number, y: number) => { const i = (y * W + x) * 4; return d[i] + d[i + 1] + d[i + 2]; }; let n = 0; for (let y = 1; y < H - 9; y++) for (let x = 1; x < W - 1; x++) { const c = l(x, y); let lo = 1e9, hi = -1e9; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) if (i || j) { const q = c - l(x + i, y + j); lo = Math.min(lo, q); hi = Math.max(hi, q); } if (lo > 40 || hi < -40) n++; } return n; };
    // The night runs slower than the clock on a busy machine, and nobody can be struck while he still rises: wait for the run itself, never for milliseconds.
    const until = async (what: string, done: () => boolean) => { const t = performance.now(); while (!done()) { if (performance.now() - t > 15000) throw new Error(`waited 15 s for: ${what}`); await wait(8); } };
    const ran = (s: number) => { const t = r.time; return until(`${s} s of the run`, () => r.time >= t + s); }, stand = async () => { const all = [...mine]; await until("everybody stands", () => all.every((e) => !(e.spawn > 0))); await ran(0.12); };
    const refused: string[] = [], strike = (e: any, kx: number, ky: number) => { e.vx = e.vy = 0; e.flash = -1; v.draw(0); if (!r.dealDamage(e, 1, null, { kx, ky, knock: 60, noCrit: true })) refused.push(`${e.kind} (still rising: ${e.spawn}, state ${e.state})`); };
    const middle = (w: ArrayLike<number>) => { let n = 0, x = 0, y = 0; for (let i = 0; i < w.length; i++) if (w[i] > 0) { n += w[i]; x += w[i] * (i % W); y += w[i] * Math.floor(i / W); } return { x: +(x / n).toFixed(2), y: +(y / n).toFixed(2), n: Math.round(n) }; };
    const full = v.r.full as boolean, sides: Record<string, Record<string, { x: number; y: number; n: number }>> = {}; let noise = 0, darker = 0;
    for (const kind of ["sludge", "bruiser"]) {
      mine = new Set(); const one = put(kind, X, Y), lit: (typeof sides)[string] = {}, body = new Float64Array(W * H); await stand();
      for (const [name, kx, ky] of [["left", 1, 0], ["right", -1, 0], ["behind", 0, 1], ["before", 0, -1]] as const) { await ran(0.12); strike(one, kx, ky); const q = alone(); noise += q.noise; const all = r.enemies; let gone = q.b; r.enemies = []; dark(() => { gone = grab(); }); r.enemies = all; const his = minus(q.b, gone); let x0 = W, x1 = 0; const col = new Uint8Array(W); for (let i = 0; i < W * (H - 12); i++) if (Math.abs(his[i]) > 60) col[i % W]++; col.forEach((c, i) => { if (c > 2) { x0 = Math.min(x0, i); x1 = Math.max(x1, i); } }); /* one drop of rain beside him is not his edge */ for (let i = 0; i < body.length; i++) { if (q.out[i] < -24) darker++; if (q.out[i] > 24) { body[i] = 1; q.out[i] /= Math.max(60, 690 - q.b[i * 4] - q.b[i * 4 + 1] - q.b[i * 4 + 2]); } else q.out[i] = 0; } const third = [...q.out].filter((d) => d > 0).sort((a, b) => b - a), cut = third[Math.floor(third.length / 3)]; for (let i = 0; i < body.length; i++) if (q.out[i] <= cut) q.out[i] = 0; lit[name] = middle(q.out); lit[name].x = +(lit[name].x - (x0 + x1) / 2).toFixed(2); }
      lit.body = middle(body); sides[kind] = lit;
    }
    // The player right beside a struck rat, and a neighbour nobody struck, both over it and under it: every lit pixel is one that is gone when the rat is gone.
    hidden = false; [cx, cy] = home; mine = new Set(); const rat = put("rat", home[0] + 13, home[1] + 3); put("bruiser", home[0] + 33, home[1] - 2); put("rat", home[0] + 27, home[1] + 9); await stand(); strike(rat, 1, 0);
    const q = alone(), all = r.enemies; r.enemies = all.filter((e: any) => e !== rat); let gone = q.b; dark(() => { gone = grab(); }); r.enemies = all; const his = minus(q.b, gone); let own = 0, others = 0; for (let i = 0; i < his.length; i++) if (q.out[i] > 24) { let near = false; for (const d of [0, 1, -1, W, -W]) near ||= Math.abs(his[i + d] ?? 0) > 6; if (near) own++; else others++; }
    // How far a blow lifts him on the way the pale flash went that was here before (nine tenths of pale paper over the body), in light and in the dark, and nobody beside him.
    hidden = true; W = 120; H = 64; cy = Y; const rise: Record<string, number[]> = {}, li = v.r.lighting; let amb: string | null = null; v.r.lighting = function (a: string, l: unknown[], ...rest: unknown[]) { return li.call(this, amb ?? a, amb ? [] : l, ...rest); };
    const on = (f: () => Uint8ClampedArray, mask: Uint8Array) => { const d = f(); let n = 0, sum = 0; for (let i = 0; i < mask.length; i++) if (mask[i]) { n++; sum += (d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3; } return sum / n; };
    const his1 = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d")!; g.drawImage(v.hits.sheet, Math.round(cx - v.r.ox) - W / 2, Math.round(cy - v.r.oy) - H + 8, W, H, 0, 0, W, H); const d = g.getImageData(0, 0, W, H).data, m = new Uint8Array(W * H); for (let i = 0; i < m.length; i++) m[i] = d[i * 4 + 3] > 250 ? 1 : 0; return m; };
    const paper = (img: HTMLCanvasElement) => { const c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const g = c.getContext("2d")!; g.drawImage(img, 0, 0); g.globalCompositeOperation = "source-in"; g.fillStyle = "#fff6ea"; g.fillRect(0, 0, c.width, c.height); return c; };
    const proto = Object.getPrototypeOf(v.hits), asBefore = (f: () => void) => { const P = proto.body; proto.body = function (...a: any[]) { const own = this.own; P.apply(this, a); if (own) { const c = v.r.ctx; c.globalAlpha = 0.9; c.drawImage(paper(a[0]), a[5], a[6], a[7], a[8]); c.globalAlpha = 1; } }; dark(f); proto.body = P; }; // never delete anything from an object that is measured afterwards: it stays slow for good
    const spots: Record<string, number[]> = {}; let beside = 0, halo = -99;  for (const kind of ["rat", "pigeon", "gator", "officer", "hound", "bruiser", "sludge", "wisp"]) {
      mine = new Set(); const one = put(kind, X, Y); put("rat", X + 48, Y + 2); await stand(); rise[kind] = [];
      for (const a of ["#d8d4cc", "#34344a"]) {
        amb = a; await ran(0.12); strike(one, 1, 0); const q = alone(), mask = his1(); spots[kind] = [...(spots[kind] ?? []), dots(q.b), dots(q.a)]; let n = 0, sum = 0; for (let y = H - 30; y < H - 4; y++) for (let x = W - 24; x < W; x++) { n++; sum += Math.abs(q.out[y * W + x]) / 3; } beside = Math.max(beside, sum / n);
        const was = on(() => q.b, mask), now = on(grab, mask); let old = 0, img = q.b; asBefore(() => { old = on(() => (img = grab()), mask); }); const glow = (d: Float64Array) => { let m = 0; for (let i = 0; i < W * (H - 9); i++) if (!mask[i]) m = Math.max(m, d[i] / 3); return m; }; /* above his feet: below them the wet street mirrors him, struck or not */ halo = Math.max(halo, glow(q.out) - glow(minus(img, q.b))); rise[kind].push(Math.round(was), Math.round(now), Math.round(old), +((now - was) / (old - was)).toFixed(2));
      }
      amb = null;
    }
    // Sixty in a heap, eight of them struck: each of the eight is lit.
    W = 330; H = 190; cx = X; cy = Y + 40; mine = new Set(); const heap: any[] = [], K = ["rat", "bruiser", "hound", "officer", "sludge", "k9", "catcher", "rat", "skunk", "bandit"]; for (let i = 0; i < 60; i++) heap.push(put(K[(i * 7) % 10], X + ((i % 12) - 5.5) * 25 + ((i * 13) % 9), Y + (Math.floor(i / 12) - 3) * 21 + ((i * 5) % 7))); await stand();
    const some = [3, 14, 21, 28, 34, 41, 47, 55].map((i) => heap[i]); for (const e of some) { e.vx = e.vy = 0; e.flash = -1; } v.draw(0); some.forEach((e, i) => r.dealDamage(e, 1, null, { kx: i % 2 ? 1 : -1, ky: 0, knock: 60, noCrit: true })); const heap1 = alone(); let pale = heap1.b; asBefore(() => { pale = grab(); });
    const lit = (d: Float64Array) => some.map((e) => { const x0 = e.at[0] - cx + W / 2, y0 = e.at[1] - cy + H - 8; let n = 0; for (let y = Math.max(0, Math.round(y0 - 40)); y <= y0; y++) for (let x = Math.round(x0 - 20); x <= x0 + 20; x++) if (d[y * W + x] > 60) n++; return n; }), seen = lit(heap1.out), seenBefore = lit(minus(pale, heap1.b));
    // A keeper: he glows out of himself while he winds up, the more the closer the blow, and he is lit when he is struck.
    mine = new Set(); W = 220; H = 200; cy = Y + 30; r.spawnBoss("silverback"); const boss = r.enemies.filter((e: any) => e.boss).pop(); boss.at = [X, Y + 30]; boss.hp = boss.maxHp = 1e7; mine.add(boss); await wait(200); r.bossIntro = 0; await wait(300); boss.boss.inv = 0; boss.boss.z = 0; boss.state = 1; boss.t = 9; boss.tell = true; boss.spawn = 0; boss.flash = -1;
    const views = Object.getPrototypeOf(v), beat = views.bossBeat, keeper: Record<string, number> = {}, count = (name: string) => { const q = alone(); spots[`keeper ${name}`] = [dots(q.b), dots(q.a)]; return q.out.reduce((n, d) => n + (d > 45 ? 1 : 0), 0); }; for (const [name, k] of [["low", 0.3], ["high", 0.95], ["none", 0]] as const) { views.bossBeat = function (e: any) { return { ...beat.call(this, e), wind: k, rel: 0, shift: false }; }; keeper[name] = count(name); } boss.tell = false; strike(boss, 1, 0); keeper.struck = count("struck"); views.bossBeat = beat; r.arena = null; boss.dead = true; r.enemies = r.enemies.filter((e: any) => e !== boss);
    // Two hundred of them, struck all the time.
    mine = new Set(); const kinds = ["rat", "bruiser", "hound", "officer", "crow", "gator", "k9", "sludge"]; for (let i = 0; i < 200; i++) put(kinds[i % 8], X + ((i % 25) - 12) * 18, Y + (((i / 25) | 0) - 4) * 22); await stand();
    // The clock of a page is coarse, so it is the sum over many pictures that counts, without what the measuring itself costs.
    const h = v.hits, P = Object.getPrototypeOf(h), cost: Record<string, number> = {}, N = 240; let calls = 0, most = 0, was = 0, before = 0; const blocks: [number, number][] = []; for (const k of ["begin", "foe", "body", "wind", "last", "draw", "end", "stands"]) { cost[k] = 0; h[k] = function (...a: unknown[]) { const t = performance.now(), q = P[k].apply(this, a); cost[k] += performance.now() - t; calls++; return q; }; }
    const g = v.r.gpu, up = g.upload, put10 = g.instances; cost.card = 0; g.upload = function (t: unknown, src: unknown, same: unknown) { const t0 = performance.now(); up.call(g, t, src, same); if (src === h.sheet) { cost.card += performance.now() - t0; calls++; } }; g.instances = function (...a: unknown[]) { const t0 = performance.now(); put10.apply(g, a); if (g.at === "blow") { cost.card += performance.now() - t0; calls++; } };
    let struck = 0; for (let f = 0; f < N; f++) { let i = 0; for (const e of mine) if (e.flash < -0.12 && (i++ + f) % 3) r.dealDamage(e, 1, null, { kx: 1, ky: 0, knock: 40, noCrit: true }); v.draw(0.016); most = Math.max(most, h.n); struck += h.n / N; if (f % 10 === 9) { const all = Object.values(cost).reduce((a, b) => a + b, 0); blocks.push([all - was, calls - before]); was = all; before = calls; } await new Promise(requestAnimationFrame); }
    const nothing = { f() {} }; let idle = 0; for (let i = 0; i < calls; i++) { const t = performance.now(); nothing.f.apply(nothing, []); idle += performance.now() - t; }
    // The middle one of 24 blocks of ten pictures: what the machine does besides in one of them is not the cost of a blow. The mean is printed as well.
    const net = blocks.map(([ms, n]) => (ms - (idle * n) / calls) / 10).sort((a, b) => a - b), each = (net[11] + net[12]) / 2, mean = net.reduce((a, b) => a + b, 0) / net.length; for (const k in cost) cost[k] = +(cost[k] / N).toFixed(3);
    clearInterval(keep); return { full, refused, sides, noise, darker, own, others, rise, beside: +beside.toFixed(2), halo: +halo.toFixed(1), spots, seen, seenBefore, keeper, each: +each.toFixed(3), mean: +mean.toFixed(3), worst: +net[23].toFixed(3), cost, most, struck: Math.round(struck) };
  });
  console.log(JSON.stringify(got)); expect(errs).toEqual([]); expect(got.refused, "blows the run did not take").toEqual([]);
  if (got.full) {
    expect(got.noise, "the same picture twice").toBe(0); expect(got.darker, "a blow only adds light").toBe(0);
    for (const [kind, s] of Object.entries(got.sides)) {
      for (const [from, q] of Object.entries(s)) expect(q.n, `${kind}, ${from}: pixels lit; 0 says that the blow was not lit at all`).toBeGreaterThan(50);
      expect(s.body.n, `${kind}: pixels a blow can light`).toBeGreaterThan(300);
      expect(s.left.x, `${kind} struck from the left`).toBeLessThan(-2); expect(s.right.x, `${kind} struck from the right`).toBeGreaterThan(2); expect(s.behind.y, `${kind} struck from behind`).toBeLessThan(s.before.y - 2);
    }
    expect(got.own, "the struck rat beside the player").toBeGreaterThan(15); expect(got.others, "nobody struck these").toBe(0);
    for (const [kind, [was, now, , way, was2, now2, , way2]] of Object.entries(got.rise)) for (const [where, a, b, w] of [["in the light", was, now, way], ["in the dark", was2, now2, way2]] as const) { expect(b, `${kind} ${where}: brighter`).toBeGreaterThan(a + 12); expect(w, `${kind} ${where}: how far on the way of the old pale flash`).toBeGreaterThan(0.35); }
    expect(got.beside, "the neighbour nobody struck").toBeLessThan(1); expect(got.halo, "no more haze round him than the old flash had").toBeLessThan(4);
    got.seen.forEach((n, i) => got.seenBefore[i] > 40 && expect(n, `struck one ${i} in the heap: lit where the old flash was seen (${got.seenBefore[i]} pixels)`).toBeGreaterThan(got.seenBefore[i] * (got.seenBefore[i] > 150 ? 0.45 : 0.2))); /* of one nearly covered little more than his dark edge shows, and that stays dark */ expect(got.seen.filter((n) => n > 100).length).toBeGreaterThan(4);
    for (const [kind, n] of Object.entries(got.spots)) for (let i = 0; i < n.length; i += 2) expect(n[i + 1], `${kind}: single dots, ${n[i]} without the blow`).toBeLessThanOrEqual(n[i] * 1.15 + 6);
  }
  if (got.full) { expect(got.keeper.none).toBe(0); expect(got.keeper.low, "a wind-up is seen from its beginning").toBeGreaterThan(20); expect(got.keeper.high, "and grows").toBeGreaterThan(got.keeper.low * 1.5); expect(got.keeper.struck, "a struck keeper").toBeGreaterThan(300); }
  expect(got.most).toBeGreaterThan(20); expect(got.each, "milliseconds a picture").toBeLessThan(0.4);
});

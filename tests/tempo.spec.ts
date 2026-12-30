import { expect, test } from "@playwright/test";
import { load, shut } from "./bare";
import * as plain from "./ref/pixline";
import { plainSpots } from "./ref/ringspot";

// What was made faster has to look as it did. The simple painter stands in tests/ref or here, the fast one is the game's.
test.beforeAll(() => { doc.document = { createElement: () => { let s: Sheet | null = null; const cv = { width: 0, height: 0, get s() { return (s ??= new Sheet(cv.width, cv.height)); }, getContext: () => cv.s }; return cv; } }; });
test.afterAll(async () => { delete doc.document; await shut(); });
const doc = globalThis as { document?: unknown }; // enough of a page for the painters that keep pictures
type Pen = CanvasRenderingContext2D;
/** A pretend canvas: grey pixels that blend as the real ones do, and a count of what was asked of it. */
class Sheet {
  n = 0; px: Float64Array; a: Float64Array; globalAlpha = 1; globalCompositeOperation = "source-over"; fillStyle = "#000000"; canvas: { width: number; height: number };
  constructor(w: number, h: number, private dx = 0, private dy = 0) { this.canvas = { width: w, height: h }; this.px = new Float64Array(w * h); this.a = new Float64Array(w * h); }
  getTransform() { return { a: 1, b: 0, c: 0, d: 1, e: this.dx, f: this.dy }; }
  createImageData(w: number, h: number) { return { data: new Uint8ClampedArray(w * h * 4) }; }
  putImageData() {}
  clearRect() { this.px.fill(0); this.a.fill(0); }
  private dot(x: number, y: number, v: number, al: number) { const { width: w, height: h } = this.canvas; if (x < 0 || y < 0 || x >= w || y >= h || !al) return; const k = y * w + x, add = this.globalCompositeOperation === "lighter", A = al + this.a[k] * (1 - al); this.px[k] = add ? this.px[k] + v * al : (v * al + this.px[k] * this.a[k] * (1 - al)) / A; this.a[k] = add ? 1 : A; }
  fillRect(x: number, y: number, w: number, h: number) { this.n++; const s = this.fillStyle, v = parseInt(s.slice(1, 7), 16) / 0xffffff, al = this.globalAlpha * (s.length > 7 ? parseInt(s.slice(7), 16) / 255 : 1); x += this.dx; y += this.dy; for (let j = Math.max(0, y); j < Math.min(this.canvas.height, y + h); j++) for (let i = Math.max(0, x); i < Math.min(this.canvas.width, x + w); i++) this.dot(i, j, v, al); }
  drawImage(img: { s: Sheet }, sx: number, sy: number, w: number, h: number, dx: number, dy: number) { this.n++; const s = img.s; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = (sy + j) * s.canvas.width + sx + i; this.dot(dx + i, dy + j, s.px[k], s.a[k] * this.globalAlpha); } }
}
const same = (a: Sheet, b: Sheet) => a.px.every((v, i) => Math.abs(v - b.px[i]) < 1e-9);
const dice = (seed: number) => { const r = () => ((seed = (seed * 1103515245 + 12345) & 0x7fffffff) >>> 8) / 0x7fffff; return { r, pick: <T,>(l: T[]) => l[Math.floor(r() * l.length) % l.length] }; };

test("rings, bands, lines and shocks: only what is on the picture is painted, and it is the same picture", async () => {
  const fast = await load<typeof plain>("gfx/pixline"), { r, pick } = dice(11), W = 160, H = 100, bad: string[] = []; let before = 0, now = 0;
  const both = (name: string, f: (m: typeof plain, c: Pen) => void) => {
    const e = pick([0, 0, 7, -13]), al = pick([1, 1, 0.5]), mode = pick(["source-over", "source-over", "lighter"]), [a, b] = [0, 1].map(() => { const s = new Sheet(W, H, e, 0); s.fillRect(-20, 0, W + 40, H); s.n = 0; s.globalAlpha = al; s.globalCompositeOperation = mode; return s; });
    f(plain, a as unknown as Pen); f(fast, b as unknown as Pen); before += a.n; now += b.n; if (!same(a, b)) bad.push(name);
  };
  for (let i = 0; i < 1500; i++) {
    const p = () => pick([Math.round, (v: number) => v])(r() * 260 - 50), x = p(), y = p() * 0.7, u = p(), v = p() * 0.7, R = pick([r() * 12, r() * 90, 40 + r() * 300, Math.round(r() * 250)]), ry = R * pick([1, 0.7, 0.5]), w = pick([1, 1, 2, 3, 5]), col = pick(["#c84aff", "#ffd25c", "#5af0a080"]), a = pick([0, -Math.PI / 2, r() * 9]), z = a + pick([Math.PI * 2, r() * 6]);
    const dash = pick<[number, number] | undefined>([undefined, [10, 7], [30, 9], [3, 3]]), run = pick([0, r() * 900 - 450]), k = r(), t = r() * 5, thin = r() < 0.3, way = Array.from({ length: 5 }, () => ({ x: p(), y: p() * 0.7 }));
    both("pixArc", (m, c) => m.pixArc(c, x, y, R, ry, w, col, a, z, dash, run)); both("pixBand", (m, c) => m.pixBand(c, x, y, R + 3, ry + 3, w * 3, col)); both("pixOval", (m, c) => m.pixOval(c, x, y, R, ry, col)); both("pixShock", (m, c) => m.pixShock(c, x, y, R, ry, 1 + w, k, col, t));
    both("pixLine", (m, c) => m.pixLine(c, x, y, u, v, w, col, thin)); both("pixPath", (m, c) => m.pixPath(c, way, w, col));
  }
  expect(bad).toEqual([]); expect(now, `${before} calls before`).toBeLessThan(before / 2);
});

test("numbers over a fight: a few pieces of one sheet, the same as dot by dot", async () => {
  const { floating } = await load<typeof import("../src/night/gfx/numbers")>("gfx/numbers"), { ctxText } = await load<typeof import("../src/night/gfx/font")>("gfx/font"), { r, pick } = dice(3), cols = Array.from({ length: 40 }, () => "#" + Math.floor(r() * 0xffffff).toString(16).padStart(6, "0")); let bad = 0, before = 0, now = 0;
  for (let i = 0; i < 1500; i++) {
    const t = pick([String(Math.floor(r() * 99999)), "CRIT!", "Dodge?", "+12", "WAVE 23 IS OVER"]), s = pick([1, 1, 2, 3]), x = r() * 90 - 10, y = r() * 40 - 5, col = pick(i < 700 ? cols.slice(0, 6) : cols), al = pick([1, 1, 0.4]), [a, b] = [0, 1].map(() => { const q = new Sheet(120, 40); q.fillStyle = "#336699"; q.fillRect(0, 0, 120, 40); q.n = 0; q.globalAlpha = al; return q; });
    const c = a as unknown as Pen; ctxText(c, t, x + s, y + s, "#16121f", s); ctxText(c, t, x, y, col, s); floating(b as unknown as Pen, t, x, y, col, s); before += a.n; now += b.n; if (!same(a, b)) bad++;
  }
  expect(bad).toBe(0); expect(now, `${before} calls before`).toBeLessThan(before / 4);
});

test("the steps of the flood and the fog are the old sums, in whole numbers", async () => {
  const { waterSteps, fogSteps } = await load<typeof import("../src/night/gfx/ringgl")>("gfx/ringgl"), l = new Int32Array(1536); let bad = 0;
  for (const rr of [199.5, 283.3333333, 300.017]) {
    waterSteps(l, rr); for (let m = 0; m < 256; m += 5) for (let dd = 0; dd < 3e5; dd += 37) { const d = Math.sqrt(dd) - rr + (m - 128) / 24, want = [0, 2, 5, 16, 44].filter((T) => d >= T).length; if ([0, 1, 2, 3, 4].filter((k) => dd >= l[k * 256 + m]).length !== want) bad++; }
    for (const R0 of [116, 180.5, 326]) { fogSteps(l, rr, R0); for (let m = 0; m < 256; m += 9) for (let y = -230; y < 230; y += 11) for (let x = -400; x < 400; x += 11) { const dq = x * x + (y * 1.2) ** 2, e = 25 * x * x + 36 * y * y, dd = x * x + y * y, d = Math.sqrt(dd) - rr + (m - 118) / 7; for (let k = 0; k < 4; k++) { const T = R0 + 27 * (k - (m - 128) / 46); if (dq <= (T < 0 ? -1 : T * T) !== e <= l[k * 256 + m]) bad++; } if (d > 0 !== dd >= l[1024 + m] || d >= 3 !== dd >= l[1280 + m]) bad++; } }
  }
  expect(bad).toBe(0);
});

test("the wall of fire burns as it did, and makes up for two ticks at most after a hitch", async () => {
  const { FireRing } = await load<typeof import("../src/night/gfx/firering")>("gfx/firering"), S = 1536, H = 54, heat = new Uint8Array(S * H); let seed = 12345, t = 0; const throwIt = () => (seed = (seed * 1103515245 + 12345) >>> 0) >>> 16;
  const tick = () => { // as it was written first
    for (let i = 0; i < S; i++) { const wave = Math.sin(i * 0.045 + t * 2.1) * 0.5 + Math.sin(i * 0.11 - t * 3.7) * 0.35 + Math.sin(i * 0.007 + t * 0.8) * 0.3, base = wave > -0.25 ? 36 : 26; heat[i * H] = (throwIt() & 15) === 0 ? base - 12 : base; }
    for (let i = 0; i < S; i++) for (let y = 1; y < H; y++) { const r = throwIt(), src = heat[i * H + y - 1], cool = (r & 7) === 0 ? 2 : (r >> 3) & 1, dst = (i + S + ((r >> 3) % 3) - 1) % S; heat[dst * H + y] = src > cool ? src - cool : 0; }
  };
  const ring = new FireRing() as unknown as { heat: Uint8Array; ticks: number; update(dt: number): void }; for (let i = 0; i < 90; i++) { t += 1 / 39; tick(); ring.update(1 / 39); while (ring.ticks > i + 1) { tick(); i++; } }
  expect(ring.ticks).toBeGreaterThan(80); expect(Buffer.compare(Buffer.from(heat), Buffer.from(ring.heat))).toBe(0);
  const n = ring.ticks; ring.update(0.4); expect(ring.ticks - n).toBeLessThanOrEqual(2);
});

test("high water, fog and fire: the graphics card paints what the JavaScript painted", async ({ page }) => {
  await page.goto("/night.html?all"); await page.waitForFunction(() => (window as unknown as { __night?: { hub?: unknown } }).__night, null, { timeout: 60_000 });
  const out = await page.evaluate(async () => {
    const at = (s: string) => import(/* @vite-ignore */ `/src/night/gfx/${s}.ts`), { ringGl } = await at("ringgl"), { AirArt } = await at("airart"), { FireRing } = await at("firering"), gl = ringGl(); if (!gl) return null;
    const W = 720, H = 405, cv = document.createElement("canvas"); cv.width = W; cv.height = H; const c = cv.getContext("2d", { willReadFrequently: true })!, look = (f: () => void) => { c.globalAlpha = 1; c.fillStyle = "#4a5a48"; c.fillRect(0, 0, W, H); f(); return c.getImageData(0, 0, W, H).data; };
    const far = (f: () => void) => { gl.ok = true; const a = look(f); gl.ok = false; const b = look(f); gl.ok = true; let n = 0, most = 0; for (let i = 0; i < a.length; i++) { const d = Math.abs(a[i] - b[i]); if (d > 2) n++; most = Math.max(most, d); } return { n, most, pixels: W * H }; };
    const art = new AirArt() as { water(...a: unknown[]): void }, fire = new FireRing(); for (let i = 0; i < 80; i++) fire.update(1 / 40);
    return { water: [300.3, 210, 150.5].map((rr, i) => far(() => art.water(c, 300 + i * 40, 190 - i * 20, rr, W, H, i * 2.7 + 1))), fire: [0, 1, 2].flatMap((part) => [280, 140].map((rr, i) => far(() => fire.draw(c, 350.4 - i * 90, 200.7, rr, W, H, part)))),
      // The two halves: where only one of them burns they are the whole ring, on the card and in JavaScript; on the middle row stands the front.
      halves: [true, false].map((card) => { gl.ok = card; const bare = look(() => {}), [all, back, front] = [0, 1, 2].map((part) => look(() => fire.draw(c, 350.4, 200.7, 130, W, H, part))); gl.ok = true; let bad = 0, b = 0, f = 0, low = 0; for (let i = 0; i < all.length; i += 4) { const on = (d: Uint8ClampedArray) => d[i] !== bare[i] || d[i + 1] !== bare[i + 1] || d[i + 2] !== bare[i + 2], B = on(back), F = on(front), src = B && !F ? back : F && !B ? front : null; if (B) { b++; low = Math.max(low, Math.floor(i / 4 / W)); } if (F) f++; if (B && F) continue; for (let k = 0; k < 3; k++) if (all[i + k] !== (src ?? bare)[i + k]) { bad++; break; } } return { bad, b, f, low }; }) };
  });
  test.skip(!out, "no graphics card in this browser");
  for (const q of out!.water) expect(q.n, JSON.stringify(out)).toBe(0);
  for (const q of out!.fire) expect(q.n, JSON.stringify(out)).toBe(0);
  for (const q of out!.halves) { expect(q.bad, JSON.stringify(out)).toBe(0); expect(q.b).toBeGreaterThan(2000); expect(q.f).toBeGreaterThan(2000); expect(q.low).toBeLessThan(202); }
});

test("the ring painter is ready before the first fight, and the graphics card refuses nothing of it", async ({ page }) => {
  const said: string[] = []; page.on("console", (m) => { if (/GL_INVALID|ring painter/.test(m.text())) said.push(m.text()); });
  await page.goto("/night.html?all"); await page.waitForFunction(() => (window as unknown as { __night?: { warm?: { done?: boolean } } }).__night?.warm?.done, null, { timeout: 60_000 });
  const out = await page.evaluate(async () => {
    const at = (s: string) => import(/* @vite-ignore */ `/src/night/gfx/${s}.ts`), { RingGl, ringGl } = await at("ringgl"), { noise } = await at("airart"); if (!ringGl()) return null;
    const own = ringGl().gl.getError(), fresh = new RingGl(), gl = fresh.gl as WebGL2RenderingContext, errs: number[] = []; for (const key of ["fog", "water"]) { fresh.ready(key, noise()); errs.push(gl.getError()); }
    (window as unknown as { fresh: unknown }).fresh = fresh; return { own, errs };
  });
  test.skip(!out, "no graphics card in this browser"); await page.waitForTimeout(200);
  expect(said).toHaveLength(0); expect(out!.own).toBe(0); expect(out!.errs).toEqual([0, 0]);
  // Two kinds of table on one unit: that is what a refused draw looks like, so that it is known to be seen here.
  expect(await page.evaluate(() => { const r = (window as unknown as { fresh: { use(k: string): void; u(n: string): WebGLUniformLocation; gl: WebGL2RenderingContext } }).fresh, gl = r.gl; r.use("fog"); gl.uniform1i(r.u("L"), 0); gl.drawArrays(gl.TRIANGLES, 0, 3); return gl.getError(); })).toBe(1282);
});

test("the ring of a keeper lies where the plain search puts it, down to the order of ties", async () => {
  const { generateCity, MAP_W, MAP_H, TILE } = await load<typeof import("../src/night/world/map")>("world/map"), { Collision, CELL } = await load<typeof import("../src/night/world/collision")>("world/collision"), fast = await load<typeof import("../src/night/game/ringspot")>("game/ringspot");
  const W = MAP_W * TILE, H = MAP_H * TILE, old = plainSpots(CELL, W / CELL, H / CELL); let s = 77; const dice = () => ((s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8) / 2 ** 24, reaches = new Set<number>();
  for (let town = 0; town < 5; town++) {
    const col = new Collision(generateCity(1000 + town * 7919)); if (town === 4) for (let i = 0; i < col.grid.length; i++) if (dice() < 0.06) col.grid[i] = 1; // the last one is full of rubble, so that the search has to go far
    for (let q = 0; q < 24; q++) { // at the four edges of the map, and anywhere, walls too
      const e = q % 6, px = e === 0 ? dice() * 90 : e === 1 ? W - dice() * 90 : dice() * W, py = e === 2 ? dice() * 90 : e === 3 ? H - dice() * 90 : dice() * H, a = old.ringSpot(col, px, py), b = fast.ringSpot(col, px, py);
      expect(b, `town ${town}, from ${px} ${py}`).toEqual(a); reaches.add(a.r);
      for (const r of [90, 157.5, 300]) { const x = a.x + dice() * 60, y = a.y - dice() * 60, one = new Set<number>(), two = new Set<number>(); expect(fast.walkFloor(col, x, y, r, px, py, two)).toBe(old.walkFloor(col, x, y, r, px, py, one)); expect([...two].join()).toBe([...one].join()); }
    }
  }
  expect(reaches.size).toBeGreaterThan(1);
  // Somebody who stands on a car, a bench or a crate (rules 6): what is low counts as floor round them, in both searches.
  const map = generateCity(4711), col = new Collision(map), low = map.props.filter((p) => col.under(p.x, p.y - 2)).slice(0, 400).filter((_, i) => i % 40 === 0); expect(low.length).toBeGreaterThan(5); let apart = 0;
  for (const p of low) {
    const bare = fast.ringSpot(col, p.x, p.y - 2); col.stand(p.x, p.y - 2); expect(col.perched).not.toBeNull(); const a = old.ringSpot(col, p.x, p.y - 2), b = fast.ringSpot(col, p.x, p.y - 2);
    expect(b, `on a ${p.kind} at ${p.x} ${p.y}`).toEqual(a); if (JSON.stringify(a) !== JSON.stringify(bare)) apart++;
    for (const r of [90, 220]) { const one = new Set<number>(), two = new Set<number>(); expect(fast.walkFloor(col, p.x, p.y, r, p.x, p.y, two)).toBe(old.walkFloor(col, p.x, p.y, r, p.x, p.y, one)); expect([...two].join()).toBe([...one].join()); }
    col.stand(-1e5, -1e5);
  }
  expect(apart).toBeGreaterThan(0); // and it does make a difference, so this is worth asking
});

test("a flipbook is painted one picture at a time, and work that can wait only gets what a picture has left over", async () => {
  const { lazily } = await load<typeof import("../src/night/gfx/lazy")>("gfx/lazy"), seen: number[] = [], book = lazily(8, (f) => { seen.push(f); return { f }; });
  expect(book.length).toBe(8); expect(seen).toEqual([]); expect(book[3].f).toBe(3); expect(book[3]).toBe(book[3]); expect(seen).toEqual([3]); expect([...book].map((q) => q.f)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]); expect(seen.length).toBe(8);
  const { Pace } = await load<typeof import("../src/night/core/pace")>("core/pace"), p = new Pace(), real = performance.now; let now = 100;
  try { performance.now = () => now; p.begin(); now += 2; expect(p.room(2)).toBe(2); now += 5.5; expect(p.room(2)).toBeCloseTo(0.83, 1); now += 9; expect(Array.from({ length: 8 }, () => p.room(2)).filter((v) => v > 0)).toEqual([0.5, 0.5]); now += 30; expect(Array.from({ length: 8 }, () => p.room(2)).some((v) => v > 0)).toBe(false); } finally { performance.now = real; }
});

test("every pose of a fight is painted ahead, one at a time, and none a second time", async () => {
  const S = await load<typeof import("../src/night/gfx/species")>("gfx/species"), page = doc.document as { createElement: () => unknown }, make = page.createElement; let made = 0; page.createElement = () => { made++; return make(); };
  try {
    for (const [sp, aims] of [["dog", 0], ["cat", 7 * 9 * 8]] as const) {
      const a = S.speciesAtlas(sp), F = S.SP_FRAMES, all = F.run + F.attack + F.stop + F.hurt + F.dash + F.ult + F.run * F.attack + aims; let n = 0, worst = 0;
      const early = a.runAttack(3, 2); while (n < 2000) { const was = made; if (!a.aimAhead()) break; n++; worst = Math.max(worst, made - was); }
      expect(n, `${sp}: poses painted ahead`).toBe(all - 1); expect(a.runAttack(3, 2)).toBe(early); // the one that was there already is passed over
      const one = made; a.aimAhead(); for (let k = 0; k < F.attack; k++) for (let r = 0; r < F.run; r++) { a.runAttack(r, k); if (aims) for (let s = -3; s <= 3; s++) a.aimed(r, k, s); } for (const m of ["run", "attack", "stop", "hurt", "dash", "ult"] as const) for (let i = 0; i < F[m]; i++) void a.frames[m][i];
      expect(made, `${sp}: nothing is painted in the fight`).toBe(one); expect(worst, `${sp}: canvases for one pose`).toBeLessThan(4);
    }
  } finally { page.createElement = make; }
});

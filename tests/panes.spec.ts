import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

test.afterAll(shut);
type P = { x: number; y: number; w: number; h: number; foot: number };
test("windows near a big blast flicker, a few burst and shed their glass once, small and far blasts and those behind the house do nothing, and in the end all are lit again", async () => {
  const page = await room(`(async () => { globalThis.Q = { P: await globalThis.load("gfx/panes") }; })()`);
  const out = await page.evaluate(() => {
    const { Panes } = (globalThis as any).Q.P, all: P[] = []; for (let i = 0; i < 24; i++) all.push({ x: 100 + (i % 12) * 14, y: 150 + Math.floor(i / 12) * 16, w: 7, h: 9, foot: 200 });
    const near = (x0: number, y0: number, x1: number, y1: number, each: (p: P) => void) => { for (const p of all) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) each(p); };
    const nil = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D, look = (q: any, calm = false) => { let n = 0; q.draw(nil, (v: number) => v, (v: number) => v, () => true, calm, () => n++); return n; };
    const run = (x: number, y: number, size: number, calm = false) => { const q = new Panes(), of = {}; let glass = 0, most = 0, soon = 0; q.push(of, x, y, size, near); q.push(of, x, y, size, near); const burst = q.burst;
      for (let i = 0; i < 60 * 80; i++) { q.step(1 / 60, () => glass++); const n = look(q, calm); if (i < 60) most = Math.max(most, n); if (i === 120) soon = n; } return { burst, glass, most, soon, end: look(q), left: q.burst }; };
    return { big: run(180, 212, 110), calm: run(180, 212, 110, true), small: run(180, 212, 40), far: run(180, 520, 110), behind: run(180, 120, 110) };
  });
  expect(out.big.burst).toBeGreaterThan(1); expect(out.big.burst).toBeLessThan(14); expect(out.big.glass).toBe(out.big.burst); expect(out.big.most).toBeGreaterThan(out.big.burst); expect(out.big.soon).toBe(out.big.burst); expect([out.big.end, out.big.left]).toEqual([0, 0]);
  expect(out.calm.most).toBe(out.calm.burst); // nothing flickers in calm light
  for (const q of [out.small, out.far, out.behind]) expect([q.burst, q.glass, q.most]).toEqual([0, 0, 0]);
});

test("the stroke of the bell runs along the walls: windows near its middle blink before those far off, each only once, and none in calm light", async () => {
  const page = await room(`(async () => { globalThis.Q = { P: await globalThis.load("gfx/panes") }; })()`);
  const out = await page.evaluate(() => {
    const { Panes } = (globalThis as any).Q.P, all: P[] = []; for (let i = 0; i < 40; i++) all.push({ x: 100 + i * 14, y: 150, w: 7, h: 9, foot: 200 });
    const near = (x0: number, y0: number, x1: number, y1: number, each: (p: P) => void) => { for (const p of all) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) each(p); };
    const nil = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D;
    const run = (calm: boolean) => { const q = new Panes(), first = new Map<number, number>(), last = new Map<number, number>(), toll = { x: 100, y: 200, r: 0 }; for (let i = 0; i < 200; i++) { toll.r = i * 6; q.bell(i < 150 ? toll : null, 0, 0, 900, 400, near); q.step(1 / 60, () => { throw new Error("glass"); }); q.draw(nil, (v: number) => v, (v: number) => v, () => true, calm, (x: number) => { if (!first.has(x)) first.set(x, i); last.set(x, i); }); } return { first, last, burst: q.burst }; };
    const a = run(false), xs = [...a.first.keys()].sort((x, y) => x - y), at = xs.map((x) => a.first.get(x)!); return { n: xs.length, sorted: at.every((v, i) => !i || v >= at[i - 1]), late: at[at.length - 1] - at[0], long: Math.max(...xs.map((x) => a.last.get(x)! - a.first.get(x)!)), burst: a.burst, calm: run(true).first.size };
  });
  expect(out.n).toBeGreaterThan(18); expect(out.n).toBeLessThan(36); expect(out.sorted).toBe(true); expect(out.late).toBeGreaterThan(40); expect(out.long).toBeLessThan(18); expect(out.burst).toBe(0); expect(out.calm).toBe(0);
});

test("the painter of the houses tells where the lit windows are: inside the front, above the pavement, every one in one piece only", async () => {
  const page = await room(`(async () => { globalThis.OffscreenCanvas = class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return new Proxy({}, { get: (_, k) => k === 'createImageData' || k === 'getImageData' ? (...a) => { const [w, h] = a.slice(-2); return { data: new Uint8ClampedArray(w * h * 4), width: w, height: h }; } : () => {}, set: () => true }); } }; globalThis.Q = { C: await globalThis.load("gfx/city"), M: await globalThis.load("world/map") }; })()`);
  const out = await page.evaluate(() => {
    const { C, M } = (globalThis as any).Q, map = M.generateCity(4711), all: number[][] = [];
    for (let cy = 2; cy < 4; cy++) for (let cx = 2; cx < 4; cx++) { const q = C.paintChunkArt(map, cx, cy).panes as Int16Array; for (let i = 0; i < q.length; i += 5) all.push([...q.slice(i, i + 5)]); }
    const inside = all.every(([x, y, w, h, f]) => map.buildings.some((b: any) => x >= b.x * 16 && x + w <= (b.x + b.w) * 16 && y >= (b.y + b.h - b.wall) * 16 && y + h <= f && f === (b.y + b.h) * 16));
    return { n: all.length, once: new Set(all.map((q) => q.slice(0, 2).join())).size, inside, big: Math.max(...all.map((q) => q[2])), tall: Math.max(...all.map((q) => q[3])) };
  });
  expect(out.n).toBeGreaterThan(10); expect(out.once).toBe(out.n); expect(out.inside).toBe(true); expect(out.big).toBeLessThan(18); expect(out.tall).toBeLessThan(14);
});

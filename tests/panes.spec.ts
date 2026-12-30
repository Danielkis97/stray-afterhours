import { expect, test } from "@playwright/test";
import { load, room, shut } from "./bare";
import { picture, sheets } from "./canvas";

test.afterAll(shut);
type P = { x: number; y: number; w: number; h: number; foot: number; rows: number[]; at: number };
const FULL = new Array(12).fill(127);
test("windows near a big blast flicker, a few burst and shed their glass once, small and far blasts and those behind the house do nothing, and in the end all are lit again", async () => {
  const page = await room(`(async () => { globalThis.Q = { P: await globalThis.load("gfx/panes") }; })()`);
  const out = await page.evaluate((rows) => {
    const { Panes } = (globalThis as any).Q.P, all: P[] = []; for (let i = 0; i < 24; i++) all.push({ x: 100 + (i % 12) * 14, y: 150 + Math.floor(i / 12) * 16, w: 7, h: 9, foot: 200, rows, at: 0 });
    const near = (x0: number, y0: number, x1: number, y1: number, each: (p: P) => void) => { for (const p of all) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) each(p); };
    const nil = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D, look = (q: any, calm = false) => { let n = 0; q.draw(nil, (v: number) => v, (v: number) => v, () => true, calm, () => n++); return n; };
    const run = (x: number, y: number, size: number, calm = false) => { const q = new Panes(), of = {}; let glass = 0, most = 0, soon = 0; q.push(of, x, y, size, near); q.push(of, x, y, size, near); const burst = q.burst;
      for (let i = 0; i < 60 * 80; i++) { q.step(1 / 60, () => glass++); const n = look(q, calm); if (i < 60) most = Math.max(most, n); if (i === 120) soon = n; } return { burst, glass, most, soon, end: look(q), left: q.burst }; };
    return { big: run(180, 212, 110), calm: run(180, 212, 110, true), small: run(180, 212, 40), far: run(180, 520, 110), behind: run(180, 120, 110) };
  }, FULL);
  expect(out.big.burst).toBeGreaterThan(1); expect(out.big.burst).toBeLessThan(14); expect(out.big.glass).toBe(out.big.burst); expect(out.big.most).toBeGreaterThan(out.big.burst); expect(out.big.soon).toBe(out.big.burst); expect([out.big.end, out.big.left]).toEqual([0, 0]);
  expect(out.calm.most).toBe(out.calm.burst); // nothing flickers in calm light
  for (const q of [out.small, out.far, out.behind]) expect([q.burst, q.glass, q.most]).toEqual([0, 0, 0]);
});

test("the stroke of the bell runs along the walls: windows near its middle blink before those far off, each only once, and none in calm light", async () => {
  const page = await room(`(async () => { globalThis.Q = { P: await globalThis.load("gfx/panes") }; })()`);
  const out = await page.evaluate((rows) => {
    const { Panes } = (globalThis as any).Q.P, all: P[] = []; for (let i = 0; i < 40; i++) all.push({ x: 100 + i * 14, y: 150, w: 7, h: 9, foot: 200, rows, at: 0 });
    const near = (x0: number, y0: number, x1: number, y1: number, each: (p: P) => void) => { for (const p of all) if (p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1) each(p); };
    const nil = new Proxy({}, { get: () => () => {}, set: () => true }) as CanvasRenderingContext2D;
    const run = (calm: boolean) => { const q = new Panes(), first = new Map<number, number>(), last = new Map<number, number>(), toll = { x: 100, y: 200, r: 0 }; for (let i = 0; i < 200; i++) { toll.r = i * 6; q.bell(i < 150 ? toll : null, 0, 0, 900, 400, near); q.step(1 / 60, () => { throw new Error("glass"); }); q.draw(nil, (v: number) => v, (v: number) => v, () => true, calm, (x: number) => { if (!first.has(x)) first.set(x, i); last.set(x, i); }); } return { first, last, burst: q.burst }; };
    const a = run(false), xs = [...a.first.keys()].sort((x, y) => x - y), at = xs.map((x) => a.first.get(x)!); return { n: xs.length, sorted: at.every((v, i) => !i || v >= at[i - 1]), late: at[at.length - 1] - at[0], long: Math.max(...xs.map((x) => a.last.get(x)! - a.first.get(x)!)), burst: a.burst, calm: run(true).first.size };
  }, FULL);
  expect(out.n).toBeGreaterThan(18); expect(out.n).toBeLessThan(36); expect(out.sorted).toBe(true); expect(out.late).toBeGreaterThan(40); expect(out.long).toBeLessThan(18); expect(out.burst).toBe(0); expect(out.calm).toBe(0);
});

test("only glass goes dark: what hangs before a window and the bars between its panes stay as they are", async () => {
  const { Panes } = await load<any>("gfx/panes"), q = new Panes(), rows = [0b1110111, 0b1110111, 0, 0b0000111, 0b1111111]; // a bar down the middle, one across, a sign over half of a row
  const near = (_a: number, _b: number, _c: number, _d: number, each: (p: P) => void) => each({ x: 50, y: 60, w: 7, h: 5, foot: 90, rows: [9, 9, ...rows], at: 2 }), hit = new Set<string>(), out = new Set<string>();
  const pen = { fillStyle: "", globalAlpha: 1, fillRect: (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) hit.add(`${x + i},${y + j}`); } };
  for (let n = 0; n < 60 && !q.burst; n++) q.push({}, 53, 92, 200, near); expect(q.burst).toBe(1); for (let i = 0; i < 60; i++) q.step(1 / 60, () => {});
  q.draw(pen, (v: number) => v, (v: number) => v, () => true, false, (x: number, y: number, w: number, h: number) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) out.add(`${x + i},${y + j}`); });
  const want = new Set<string>(); rows.forEach((m, j) => { for (let i = 0; i < 7; i++) if ((m >> i) & 1) want.add(`${50 + i},${60 + j}`); }); expect([...hit].sort()).toEqual([...want].sort()); expect([...out].sort()).toEqual([...want].sort());
});

test("the painter of the houses tells which glass can be seen, with the real pictures: it shines, it is nobody else's, and signs and awnings are not part of it", async () => {
  sheets(); const A = await load<any>("gfx/streetatlas"), C = await load<any>("gfx/city"), M = await load<any>("world/map"), { PANE } = await load<any>("gfx/panes"), F = await load<any>("gfx/font");
  A.takeArt(picture("gfx/street/atlas.png"), picture("gfx/street/glow.png"), picture("gfx/street/ground.png")); expect(A.frontArt("win", 2)).toBeTruthy();
  const map = M.generateCity(4711), S = C.CHUNK * 16, taken = new Set<string>(), signs = map.buildings.filter((b: any) => b.sign && b.w >= 3).map((b: any) => { const w = b.w * 16, tw = F.textWidth(b.sign) + 6; return [b.x * 16 + Math.max(2, Math.floor((w - tw) / 2)) - 2, (b.y + b.h) * 16 - 32, tw + 4, 13]; });
  let n = 0, dull = 0, twice = 0, under = 0, outside = 0, wide = 0;
  const many = new Map<string, number>(); for (const b of map.buildings) if (b.wall > 1) { const key = `${Math.floor((b.x * 16) / S)},${Math.floor(((b.y + b.h - 2) * 16) / S)}`; many.set(key, (many.get(key) ?? 0) + b.w * (b.wall - 1) + (b.sign ? 40 : 0)); }
  for (const [key] of [...many].sort((a, b) => b[1] - a[1]).slice(0, 4)) { const [cx, cy] = key.split(",").map(Number);
    const { panes: q, emit } = C.paintChunkArt(map, cx, cy);
    for (let i = 0; i < q.length; i += PANE) {
      const [x, y, w, h, foot] = q.slice(i, i + 5); n++; wide = Math.max(wide, w); if (!map.buildings.some((b: any) => x >= b.x * 16 && x + w <= (b.x + b.w) * 16 && y >= (b.y + b.h - b.wall) * 16 && y + h <= foot && foot === (b.y + b.h) * 16)) outside++;
      for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
        if (!((q[i + 5 + j] >> k) & 1)) continue; const X = x + k, Y = y + j, u = X - cx * S, v = Y - cy * S, key = `${X},${Y}`; if (taken.has(key)) twice++; taken.add(key);
        if (u < S && v < S && !emit.data[(v * S + u) * 4 + 3]) dull++; if (signs.some(([a, b, c, d]: number[]) => X >= a && X < a + c && Y >= b && Y < b + d && map.buildings.some((o: any) => foot === (o.y + o.h) * 16 && o.sign && X >= o.x * 16 && X < (o.x + o.w) * 16))) under++;
      }
    }
  }
  expect(n).toBeGreaterThan(60); expect({ dull, twice, under, outside }).toEqual({ dull: 0, twice: 0, under: 0, outside: 0 }); expect(wide).toBeLessThan(12);
});

test("a tree that is part of the ground keeps the shadow painted into it, whatever light the page has: the workers know of no light", async () => {
  sheets(); const A = await load<any>("gfx/streetatlas"), C = await load<any>("gfx/city"), H = await load<any>("world/hub");
  A.takeArt(picture("gfx/street/atlas.png"), picture("gfx/street/glow.png"), picture("gfx/street/ground.png")); const { map } = H.generateHub(), S = C.CHUNK * 16, count = new Map<string, number>();
  for (const t of map.baked) { const k = `${Math.floor(t.x / S)},${Math.floor(t.y / S)}`; count.set(k, (count.get(k) ?? 0) + 1); } const [cx, cy] = [...count].sort((a, b) => b[1] - a[1])[0][0].split(",").map(Number), paint = (moon: boolean) => { A.underMoon(moon); return C.paintChunkArt(map, cx, cy).base.data as Uint8ClampedArray; };
  try { const a = paint(false), b = paint(true); let apart = 0; for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) apart++; expect(apart).toBe(0); expect(A.moonKey()).toBe(""); } finally { A.underMoon(false); }
});

import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Trees and posts do not catch (world/glide): somebody walks a thousand straight lines through parks and streets, once as
// under rules 3 and once as now, and it is counted how often he stands still though nothing wide is in front of him.
const SETUP = `(async () => {
  const [{ Run }, { Rng }, { glide }, { T }] = await Promise.all(["game/run", "core/rng", "world/glide", "world/map"].map((p) => globalThis.load(p)));
  globalThis.G = { Run, Rng, glide, T, make: (seed, rules = 4) => new Run("cat", {}, seed, 1, [], [], "city", [], null, rules) };
})()`;
test.afterAll(shut);

test("a thousand straight lines through parks and streets: no trunk, lamp or hydrant stops anybody", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, T = G.T, rng = new G.Rng(77), sum = { old: { thin: 0, wide: 0, wall: 0, way: 0 }, now: { thin: 0, wide: 0, wall: 0, way: 0 } }, bad: string[] = [], at: number[][] = []; let lines = 0, met = 0;
    const cities = [5, 4242, 90210, 311, 77, 2026, 880, 12345].map((s) => G.make(s));
    while (lines < 1000) { const r = cities[lines % 8], c = r.col, m = r.map, tx = 20 + rng.int(216), ty = 20 + rng.int(216), t = m.tiles[ty * 256 + tx], green = lines % 2 === 0;
      if (green ? t !== T.Grass : t !== T.Road && t !== T.Sidewalk && t !== T.Plaza) continue; const x0 = tx * 16 + rng.next() * 16, y0 = ty * 16 + rng.next() * 16; if (c.circleBlocked(x0, y0, 6)) continue; lines++;
      const a = rng.chance(0.6) ? rng.int(8) * (Math.PI / 4) : rng.next() * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), v = 128 / 60; let touched = false;
      for (const how of ["old", "now"] as const) { const e = { x: x0, y: y0 }; let still = 0, told = false; const was: number[] = []; for (let i = 0; i < 150; i++) { const x = e.x, y = e.y; if (how === "old") c.move(e, ux * v, uy * v, 6); else G.glide(c, e, ux * v, uy * v, 6);
          const got = Math.hypot(e.x - x, e.y - y); sum[how].way += (e.x - x) * ux + (e.y - y) * uy; if (got > v * 1.06 + 0.4) bad.push(`a step of ${got.toFixed(1)}`); was.push(e.x, e.y); const o = was.length - 32; still = o >= 0 && Math.hypot(e.x - was[o], e.y - was[o + 1]) < v * 15 * 0.2 ? still + 1 : 0; // a quarter of a second without getting anywhere
          if (how === "now" && r.map.tiles[(e.y >> 4) * 256 + (e.x >> 4)] === T.Building) bad.push("in a house");
          if (still === 1 && !told) { told = true; // what is in front of him
            let thin = 0, wide = 0, wall = 0; for (const k of [7, 11]) for (const s of [-5, 0, 5]) { const X = e.x + ux * k - uy * s, Y = e.y + uy * k + ux * s; if (!c.blocked(X, Y)) continue; const q = m.tiles[(Y >> 4) * 256 + (X >> 4)]; if (q === T.Building || q === T.Water || q === T.Void) wall++; else if (c.thin(X, Y)) thin++; else wide++; }
            sum[how][wall ? "wall" : wide ? "wide" : "thin"]++; if (how === "now" && !wall && !wide) at.push([r.map.seed, Math.round(e.x), Math.round(e.y), Math.round(a * 57.3)]); if (thin) touched = true; } } }
      if (touched) met++; }
    return { lines, met, sum: { old: { ...sum.old, way: Math.round(sum.old.way / lines) }, now: { ...sum.now, way: Math.round(sum.now.way / lines) } }, bad: bad.slice(0, 5), at, n: bad.length }; });
  console.log(JSON.stringify(out)); expect(out.bad).toEqual([]); expect(out.sum.old.thin).toBeGreaterThan(15); expect(out.sum.now.thin).toBe(0); expect(out.sum.now.wide).toBeLessThan(out.sum.old.wide * 0.7); expect(out.sum.now.way).toBeGreaterThan(out.sum.old.way);
});

test("somebody who runs straight at a lamp comes past it, from every side and without a jump", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, r = G.make(4242), c = r.col, late: string[] = []; let n = 0;
    for (const p of r.map.props) { if (!["lamp", "tree", "hydrant"].includes(p.kind) || n >= 240) continue; let free = true; for (let j = -5; j <= 5; j++) for (let i = -6; i <= 6; i++) if ((i || j) && c.blocked(p.x + i * 8, p.y - 2 + j * 8)) free = false; if (!free) continue; n++;
      for (let k = 0; k < 16; k++) for (const off of [0, 2.5]) { const a = (k / 16) * Math.PI * 2, ux = Math.cos(a), uy = Math.sin(a), e = { x: p.x - ux * 34 - uy * off, y: p.y - 2 - uy * 30 + ux * off }; let t = 0; while (t < 60 && (e.x - p.x) * ux + (e.y - p.y + 2) * uy < 16) { G.glide(c, e, ux * 2.1, uy * 2.1, 6); t++; } if (t > 34) late.push(`${p.kind} ${k} ${off}: ${t}`); } }
    return { n, late: late.slice(0, 6), of: late.length }; });
  console.log(JSON.stringify(out)); expect(out.n).toBeGreaterThan(40); expect(out.late).toEqual([]);
});

test("a wall is still a wall, and a night from before walks as it always did", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, r = G.make(4242), old = G.make(4242, 3), T = r.map.tiles; let walls = 0, moved = 0;
    for (const b of r.map.buildings) { if (b.w < 6 || walls >= 60) continue; const x = (b.x + b.w / 2) * 16, y = (b.y + b.h) * 16 + 12; if (r.col.circleBlocked(x, y, 6) || r.col.circleBlocked(x + 20, y, 6) || r.col.circleBlocked(x - 20, y, 6)) continue; walls++; const e = { x, y }; for (let i = 0; i < 60; i++) G.glide(r.col, e, 0, -2.1, 6); if (Math.abs(e.x - x) > 1 || T[(Math.floor(e.y / 16)) * 256 + Math.floor(e.x / 16)] === 10) moved++; }
    const a = { x: old.px, y: old.py }, b = { x: old.px, y: old.py }; for (let i = 0; i < 4000; i++) { const w = Math.sin(i / 37) * 3; old.walk(a, Math.cos(w) * 2, Math.sin(w) * 2); old.col.move(b, Math.cos(w) * 2, Math.sin(w) * 2, 6); }
    return { walls, moved, same: a.x === b.x && a.y === b.y }; });
  console.log(JSON.stringify(out)); expect(out.walls).toBeGreaterThan(20); expect(out.moved).toBe(0); expect(out.same).toBe(true);
});

test("nobody trembles in a niche: whoever holds a key against stepped walls slides or stands, he is not thrown back and forth", async () => {
  test.setTimeout(120_000); const page = await room(SETUP);
  const out = await page.evaluate(() => { const G = (globalThis as any).G, rng = new G.Rng(9), n = { now: 0, before: 0 }; let holds = 0;
    const shakes = (r: any, x: number, y: number, ux: number, uy: number, steady: boolean) => { const e = { x, y }; let turns = 0, last = 0; for (let i = 0; i < 150; i++) { const a = e.x, b = e.y; G.glide(r.col, e, ux * 2.13, uy * 2.13, 6, steady); const d = (e.x - a) * uy - (e.y - b) * ux; if (i > 60 && Math.abs(d) > 0.5) { if (d * last < 0) turns++; last = d; } } return turns > 20; };
    const r = G.make(501, 5), one = [shakes(r, 2575.7, 3043, Math.SQRT1_2, -Math.SQRT1_2, false), shakes(r, 2575.7, 3043, Math.SQRT1_2, -Math.SQRT1_2, true)];
    for (const s of [501, 77, 4242]) { const q = G.make(s, 5); for (let k = 0; k < 900; k++) { const x = (24 + rng.next() * 208) * 16, y = (24 + rng.next() * 208) * 16; if (q.col.circleBlocked(x, y, 6)) continue; holds++; const a = rng.int(8) * Math.PI / 4; if (shakes(q, x, y, Math.cos(a), Math.sin(a), true)) n.now++; if (shakes(q, x, y, Math.cos(a), Math.sin(a), false)) n.before++; } }
    return { one, holds, n }; });
  console.log(JSON.stringify(out)); expect(out.one).toEqual([true, false]); expect(out.n.before).toBeGreaterThan(8); expect(out.n.now).toBeLessThan(out.n.before * 0.15);
});

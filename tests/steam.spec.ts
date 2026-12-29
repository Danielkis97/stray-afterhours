import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Steam from the lids and rings under feet (gfx/steam): where and how many, no page.
const SETUP = `(async () => { const S = await globalThis.load("gfx/steam"), M = await globalThis.load("world/map"), P = await globalThis.load("world/plans"); globalThis.G = { S, M, P }; })()`;
test.afterAll(shut);

test("a ring is drawn every few steps, whoever stands still draws none, and old ones go", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { S } = (globalThis as any).G, p = new S.Paces(), me = { x: 0, y: 0 }, boss = { x: 100, y: 0 }, alive = () => { let n = 0; for (let i = 0; i < S.PACES; i++) if (p.list[i * 4 + 3] > 0) n++; return n; };
    for (let i = 0; i < 60; i++) p.step(1 / 60, [me, boss], boss); const still = alive(); for (let i = 0; i < 60; i++) { me.x += 2; boss.x += 1; p.step(1 / 60, [me, boss], boss); } const run = alive(), big = Math.max(...p.list.filter((_: number, i: number) => i % 4 === 3)); for (let i = 0; i < 60; i++) p.step(1 / 60, [me, boss], boss); return { still, run, big, end: alive(), most: S.PACES }; });
  expect(out.still).toBe(0); expect(out.run).toBeGreaterThan(4); expect(out.run).toBeLessThanOrEqual(out.most); expect(out.big).toBeCloseTo(1.8, 3); expect(out.end).toBe(0);
});

test("lids lie in the middle of a street, away from things, never in the park, and no more columns than the picture can carry", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { S, M } = (globalThis as any).G, map = M.generateCity(7), a = new S.Steam(map), b = new S.Steam(map); let bad = 0, near = 0;
    for (const l of a.lids) { const i = M.idx(l.x >> 4, l.y >> 4), t = map.tiles[i]; if (t !== map.tiles[i + 1] || t !== map.tiles[i - 1] || map.district[i] === 2) bad++; if (map.props.some((p: any) => Math.hypot(p.x - l.x, p.y - l.y) < 16)) near++; }
    let most = 0; for (const l of a.lids) { a.step(3, l.x - 720, l.y - 405, 1440, 810, true, () => 0); most = Math.max(most, a.count); } return { n: a.lids.length, same: JSON.stringify(a.lids) === JSON.stringify(b.lids), bad, near, most, room: S.VENTS }; });
  expect(out.n).toBeGreaterThan(12); expect(out.same).toBe(true); expect(out.bad).toBe(0); expect(out.near).toBe(0); expect(out.most).toBeGreaterThan(0); expect(out.most).toBeLessThanOrEqual(out.room);
});

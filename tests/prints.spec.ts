import { expect, test } from "@playwright/test";
import { room, shut } from "./bare";

test.afterAll(shut);
test("a walk through snow leaves prints left and right of the way, none on stone and none after a leap, and they are gone after a while", async () => {
  const page = await room(`(async () => { globalThis.Q = { P: await globalThis.load("gfx/prints"), M: await globalThis.load("world/map") }; })()`);
  const out = await page.evaluate(() => {
    const { P, M } = (globalThis as any).Q, tiles = new Uint8Array(M.MAP_W * M.MAP_H).fill(M.T.Snow); for (let y = 0; y < M.MAP_H; y++) for (let x = 40; x < 60; x++) tiles[M.idx(x, y)] = M.T.Road;
    const p = new P.Prints({ tiles }), me = { x: 100, y: 300 }, go = (to: number, by = 2) => { while (me.x < to) { me.x += by; p.step(1 / 60, [me]); } }; go(300); const snow = p.count, ys = (p as any).list.map((q: { y: number }) => q.y - 300);
    me.x = 41 * 16; p.step(1 / 60, [me]); const leap = p.count; go(58 * 16); const stone = p.count; me.x = 700; for (let i = 0; i < 60 * 40; i++) p.step(1 / 60, []);
    return { snow, both: ys.some((v: number) => v > 1) && ys.some((v: number) => v < -1), leap, stone, end: p.count, fresh: P.Prints.left(M.T.Snow, 1), old: P.Prints.left(M.T.Snow, 40), road: P.Prints.left(M.T.Road, 0) };
  });
  expect(out.snow).toBeGreaterThan(15); expect(out.snow).toBeLessThan(24); expect(out.both).toBe(true); expect(out.leap).toBe(out.snow); expect(out.stone).toBe(out.snow); expect(out.end).toBe(0); expect([out.fresh, out.old, out.road]).toEqual([1, 0, 0]);
});

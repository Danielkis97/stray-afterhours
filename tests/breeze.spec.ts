import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// Plants in the city of a night (gfx/breeze): wind, whoever runs through them, blasts and the bell. No page; the stand-in canvas only notes which rows went where.
const SETUP = `(async () => { globalThis.document ??= { createElement: () => { const c = { width: 0, height: 0, rows: [] }; c.getContext = () => ({ drawImage: (_i, _x, y, _w, h, dx) => { for (let r = y; r < y + h; r++) c.rows[r] = dx - 8; } }); return c; } }; globalThis.G = { B: await globalThis.load("gfx/breeze") }; })()`;
test.afterAll(shut);

test("a blast pushes plants away from it, the near ones first and most, and all of them come to rest again", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { B } = (globalThis as any).G, b = new B.Breeze(), blast = {}; b.push(blast, 0, 0, 60); b.push(blast, 0, 0, 60); const rows: number[][] = [];
    for (let i = 0; i < 180; i++) { b.step(1 / 60, "clear", null, []); rows.push([b.at(30, 0), b.at(-30, 0), b.at(120, 0), b.at(400, 0)]); }
    const first = (k: number) => rows.findIndex((r) => Math.abs(r[k]) > 0.05), most = (k: number) => Math.max(...rows.map((r) => Math.abs(r[k])));
    return { right: rows[8][0], left: rows[8][1], order: [first(0), first(2)], most: [most(0), most(2), most(3)], end: Math.max(...rows[179].map(Math.abs)) }; });
  expect(out.right).toBeGreaterThan(1); expect(out.left).toBeCloseTo(-out.right, 5); expect(out.order[0]).toBeLessThan(out.order[1]); expect(out.most[0]).toBeGreaterThan(out.most[1]); expect(out.most[0]).toBeLessThan(8); expect(out.most[2]).toBe(0); expect(out.end).toBe(0);
});

test("only plants bend, the foot stays where it is, every bend is painted once, and leaves never pile up", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { B } = (globalThis as any).G, img = (globalThis as any).document.createElement("canvas"); img.width = 40; img.height = 60; const s = { img, ax: 20, ay: 58 }, b = new B.Breeze(); let most = 0; const seen = new Set<any>();
    for (let i = 0; i < 600; i++) { if (i % 20 === 0) b.push({}, 10, 0, 90); b.step(1 / 60, "rain", null, []); const q = b.bend("tree", 0, 0, s, 2); seen.add(q.img); most = Math.max(most, b.falling); if (q !== s && q.ax !== 28) throw new Error("the foot moved"); }
    const bent = [...seen].filter((c) => c !== img); return { same: b.bend("car", 0, 0, s) === s, kinds: seen.size, foot: bent.every((c) => c.rows.length === 60 && c.rows[57] === 0), head: bent.every((c) => c.rows[0] !== 0 && Math.abs(c.rows[0]) <= 7), most }; });
  expect(out.same).toBe(true); expect(out.kinds).toBeGreaterThan(4); expect(out.kinds).toBeLessThanOrEqual(15); expect(out.foot).toBe(true); expect(out.head).toBe(true); expect(out.most).toBeGreaterThan(0); expect(out.most).toBeLessThanOrEqual(70);
});

test("the stroke of the bell runs through the plants once, soft ones give way to whoever walks through them", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { B } = (globalThis as any).G, b = new B.Breeze(); b.step(1 / 60, "clear", { x: 0, y: 0, r: 100, k: 1 }, []); const before = b.at(200, 0); b.step(1 / 60, "clear", { x: 0, y: 0, r: 240, k: 1 }, []); const during = [b.at(200, 0), b.at(-200, 0)]; b.step(1 / 60, "clear", null, []); const after = b.at(200, 0);
    const img = (globalThis as any).document.createElement("canvas"); img.width = 20; img.height = 16; const s = { img, ax: 10, ay: 15 }; const lean = (who: any[]) => { const c = new B.Breeze(); c.step(1 / 60, "mist", null, who); const q = c.bend("w_flowers", 50, 50, s); return q === s ? 0 : q.img.rows[0]; };
    return { before, during, after, still: lean([]), left: lean([{ x: 46, y: 50 }]), right: lean([{ x: 54, y: 50 }]) }; });
  expect(out.before).toBe(0); expect(out.during[0]).toBeGreaterThan(1); expect(out.during[1]).toBeCloseTo(-out.during[0], 5); expect(out.after).toBe(0); expect(out.left).toBeGreaterThan(out.still + 2); expect(out.right).toBeLessThan(out.still - 2);
});

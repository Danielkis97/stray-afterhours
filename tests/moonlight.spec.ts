import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// The moon, the bell and the lamps (gfx/moonlight): numbers only, no page.
const SETUP = `(async () => { const M = await globalThis.load("gfx/moonlight"); globalThis.G = { M, place: (o = {}) => ({ sky: "clear", hour: 0, amb: [0.4, 0.4, 0.5], district: 0, x: 500, y: 500, calm: false, ...o }) }; })()`;
test.afterAll(shut);

test("the shadows of the city wander from the left to the right over thirteen strokes and always fall towards us", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, side: number[] = [], up: number[] = [];
    const m = new M.Moonlight(); for (let h = 0; h < 13; h++) { for (let i = 0; i < 300; i++) m.step(1 / 60, place({ hour: h })); side.push(-m.moon.x); up.push(m.moon.y); }
    return { side, up }; });
  for (let i = 1; i < 13; i++) expect(out.side[i]).toBeGreaterThan(out.side[i - 1]);
  expect(out.side[0]).toBeLessThan(-0.6); expect(out.side[12]).toBeGreaterThan(0.6); expect(Math.max(...out.up)).toBeLessThan(-0.4);
});

test("a stroke: the front runs outward once, the shadows swing and come to rest, and the lamps burn as before in the end", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, m = new M.Moonlight(), lamp = { x: 520, y: 470, h: 38, r: 70, color: "#ffffff", a: 1 };
    for (let i = 0; i < 60; i++) m.step(1 / 60, place()); const quiet = m.air.toll; const r: number[] = [], a: number[] = [], bright: number[] = [];
    for (let i = 0; i < 260; i++) { const s = m.step(1 / 60, place({ hour: 1 })); if (s.air.toll) r.push(s.air.toll.r); a.push(Math.atan2(-m.moon.y, -m.moon.x)); const l = [lamp]; m.lamps(l); bright.push(l[0].a); }
    const l = [lamp]; m.lamps(l); return { quiet, rising: r.every((v, i) => !i || v > r[i - 1]), n: r.length, far: r[r.length - 1], span: Math.max(...a) - Math.min(...a), rest: Math.abs(a[259] - a[230]), top: Math.max(...bright), low: Math.min(...bright), same: l[0] === lamp }; });
  expect(out.quiet).toBeNull(); expect(out.rising).toBe(true); expect(out.n).toBeGreaterThan(90); expect(out.far).toBeGreaterThan(1300);
  expect(out.span).toBeGreaterThan(0.4); expect(out.rest).toBeLessThan(0.01); expect(out.top).toBeGreaterThan(1.1); expect(out.low).toBeLessThan(0.95); expect(out.same).toBe(true);
});

test("under the ground there is no moon, in calm light no lightning is hard, and a keeper puts the lamps out only once", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { M, place } = (globalThis as any).G, m = new M.Moonlight(), shut = m.step(1 / 60, place({ shut: true })).moon, peak = (calm: boolean) => { const q = new M.Moonlight(); q.step(1 / 60, place({ sky: "rain", calm })); const base = q.moon.color[2]; q.flash(1); let top = 0, jumps = 0, last = 0; for (let i = 0; i < 90; i++) { q.step(1 / 60, place({ sky: "rain", calm })); const v = q.moon.color[2]; if (i && v - last > 0.3) jumps++; last = v; top = Math.max(top, v); } return { base, top, jumps, end: q.moon.color[2] }; };
    const k = new M.Moonlight(), lamp = { x: 100, y: 100, h: 38, a: 1 }, run = (id: number | null) => { k.keeper(id); let low = 9; for (let i = 0; i < 260; i++) { k.step(1 / 60, place()); const l = [{ ...lamp }]; k.lamps(l); low = Math.min(low, l[0].a); } return low; };
    return { shut, hard: peak(false), calm: peak(true), first: run(7), again: run(7), none: run(null), next: run(8) }; });
  expect(out.shut).toBeNull(); expect(out.hard.top).toBeGreaterThan(1); expect(out.hard.jumps).toBeLessThanOrEqual(2); expect(out.hard.end).toBeCloseTo(out.hard.base, 3);
  expect(out.calm.top).toBeLessThan(0.45); expect(out.calm.jumps).toBe(0); expect(out.first).toBeLessThan(0.2); expect(out.again).toBe(1); expect(out.none).toBe(1); expect(out.next).toBeLessThan(0.2);
});

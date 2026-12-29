import { test, expect } from "@playwright/test";
import { room, shut } from "./bare";

// What a fight leaves in the street (gfx/scars): a list and small pictures, no page.
const SETUP = `(async () => { globalThis.OffscreenCanvas ??= class { constructor(w, h) { this.width = w; this.height = h; } getContext() { return { createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData() {}, drawImage() {} }; } }; globalThis.ImageData ??= class { constructor(d, w, h) { this.data = d; this.width = w; this.height = h; } }; globalThis.G = await globalThis.load("gfx/scars"); })()`;
test.afterAll(shut);

test("a blast is marked once, the same spot does not pile up, small ones and water are left alone, and the list has an end", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { Scars } = (globalThis as any).G, s = new Scars(), one = {}, res: unknown[] = [];
    res.push(s.mark(one, 100, 100, 40, "fire", true), s.count, s.mark(one, 100, 100, 40, "fire", true), s.count); // the same blast, seen in every frame
    res.push(s.mark({}, 106, 102, 30, "fire", true), s.count, s.mark({}, 104, 100, 60, "fire", true), s.count, s.mark({}, 104, 100, 40, "frost", true), s.count);
    res.push(s.mark({}, 900, 900, 8, "fire", true), s.mark({}, 900, 900, 40, "fire", false), s.count);
    for (let i = 0; i < 500; i++) s.mark({}, i * 120, 40, 30, "toxic", true); res.push(s.count); return res; });
  expect(out).toEqual([true, 1, true, 1, true, 1, true, 1, true, 2, false, false, 2, 64]);
});

test("a scar glows, cools down, stays for a while and goes; rime goes first", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { Scars } = (globalThis as any).G, look = (el: string) => { const s = new Scars(); s.mark({}, 0, 0, 40, el, true); let glow = 0, last = 0, rising = 0, before = 9; const alpha: number[] = [], c = { globalAlpha: 1, drawImage() { alpha.push(this.globalAlpha); } };
      for (let t = 0; t < 130 && s.count; t += 0.25) { let a = 0; s.draw(c, (v: number) => v, (v: number) => v, () => true, 0.25, (_i: unknown, _x: number, _y: number, k: number) => { a = k; }); if (a) { glow = t; if (a > before) rising++; before = a; } last = t; } return { glow, last, rising, lo: Math.min(...alpha), hi: Math.max(...alpha), left: s.count }; };
    return { fire: look("fire"), frost: look("frost") }; });
  expect(out.fire.glow).toBeGreaterThan(5); expect(out.fire.glow).toBeLessThan(8); expect(out.fire.rising).toBe(0); expect(out.fire.last).toBeGreaterThan(100); expect(out.fire.left).toBe(0); expect(out.fire.hi).toBeLessThanOrEqual(0.9); expect(out.fire.lo).toBeLessThan(0.3);
  expect(out.frost.glow).toBe(0); expect(out.frost.last).toBeLessThan(30);
});

test("of a crate, a barrel and a bin something is left, of nothing else, and once each", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { Scars, wreck } = (globalThis as any).G, s = new Scars(), box = { x: 5, y: 5, kind: "crate" }; let n = 0; s.broke(box); s.broke(box); s.broke({ x: 50, y: 5, kind: "bench" }); s.draw({ globalAlpha: 1, drawImage() { n++; } }, (v: number) => v, (v: number) => v, () => true, 0.1, null); return { n, some: ["crate", "barrel", "trash"].map((k) => !!wreck(k, 1)), none: wreck("bench", 0) }; });
  expect(out).toEqual({ n: 1, some: [true, true, true], none: null });
});

test("what glows gives light, never more than twelve at once, and cold ones give none", async () => {
  const page = await room(SETUP);
  const out = await page.evaluate(() => { const { Scars } = (globalThis as any).G, s = new Scars(), n = () => { const l: { a: number }[] = []; s.lights((q: { a: number }) => l.push(q), () => true); return [l.length, l.length ? l[0].a : 0]; }, pass = (t: number) => s.draw({ globalAlpha: 1, drawImage() {} }, (v: number) => v, (v: number) => v, () => false, t, null);
    for (let i = 0; i < 30; i++) s.mark({}, i * 200, 0, 40, i % 3 ? "fire" : "dust", true); const a = n(); pass(4); const b = n(); pass(4); return { a, b, c: n() }; });
  expect(out.a[0]).toBe(12); expect(out.b[0]).toBe(12); expect(out.b[1]).toBeLessThan(out.a[1]); expect(out.c).toEqual([0, 0]);
});

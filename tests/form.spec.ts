import { expect, test } from "@playwright/test";
import { load, shut } from "./bare";
import type * as Form from "../src/night/gfx/form";
import type * as Pixel from "../src/night/gfx/pixel";
import type * as RigArt from "../src/night/gfx/rig";
import type * as Hero from "../src/night/gfx/hero";

// Which way a body faces lies in the lowest bits of its colours (docs/FORM.md, gfx/form). No page: only numbers.
let F: typeof Form, P: typeof Pixel;
test.beforeAll(async () => { F = await load("gfx/form"); P = await load("gfx/pixel"); });
test.afterAll(shut);

/** Colours and holes without a pattern, the same every time. */
function noise(w: number, h: number, see = true) {
  const p = new P.Pix(w, h); let s = 12345; const next = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0) >>> 8;
  for (let i = 0; i < p.data.length; i++) { const r = next(), a = !see || r % 7 ? 255 : r % 2 ? 0 : 120; p.data[i] = ((a << 24) | (next() & 0xffffff)) >>> 0; }
  return p;
}
const parts = (c: number) => [c & 255, (c >>> 8) & 255, (c >>> 16) & 255, c >>> 24];

test("a code is the nearest of the 32 directions", () => {
  expect(F.DIRS.length).toBe(32); let worst = 0;
  for (let k = 0; k < 4000; k++) {
    const a = k * 2.399963, z = 1 - (k + 0.5) / 4000, r = Math.sqrt(1 - z * z), v = [r * Math.cos(a), r * Math.sin(a), z], dot = (d: readonly number[]) => v[0] * d[0] + v[1] * d[1] + v[2] * d[2];
    worst = Math.max(worst, Math.max(...F.DIRS.map(dot)) - dot(F.DIRS[F.code(v[0], v[1], v[2])]));
  }
  expect(worst).toBeLessThan(0.02); // the table is coarse, only a border between two directions may shift a little
  F.DIRS.forEach((d, i) => expect(F.code(d[0], d[1], d[2])).toBe(i));
  F.DIRS.forEach((d, i) => expect(F.code(d[0] * 7, d[1] * 7, d[2] * 7)).toBe(i));
  expect(F.code(1, 0, -3)).toBe(18); expect(F.code(0, 0, 0)).toBe(0); expect(F.code(0, 0, -1)).toBe(0);
});

test("what was written is read back, and no colour moves by more than it must", () => {
  const p = noise(67, 50), was = p.data.slice(), dirs = Uint8Array.from(was, (_, i) => (i * 7) % 64); F.carry(p, dirs);
  for (let i = 0; i < was.length; i++) {
    if (was[i] >>> 24 < 255) { expect(p.data[i]).toBe(was[i]); continue; }
    const [v, mark] = F.read(p.data[i]), a = parts(was[i]), b = parts(p.data[i]);
    if (v !== dirs[i] || mark !== (i % 67) % 3 || b[3] !== 255) throw new Error(`pixel ${i}: ${v} ${mark}`);
    for (const c of [0, 1]) if (Math.abs(a[c] - b[c]) > (a[c] < 2 || a[c] > 253 ? 3 : 2)) throw new Error(`red or green ${a[c]} became ${b[c]}`);
    if (Math.abs(a[2] - b[2]) > (a[2] < 8 || a[2] > 247 ? 15 : 8)) throw new Error(`blue ${a[2]} became ${b[2]}`);
  }
  const once = p.data.slice(); F.carry(p, dirs); expect(p.data).toEqual(once); // a second time changes nothing
});

test("the marks run through a row without a jump and fall in the mirror", () => {
  const p = noise(40, 30, false); F.carry(p, null);
  for (let y = 0; y < 30; y++) for (let x = 0; x < 39; x++) {
    const a = F.read(p.data[y * 40 + x])[1], b = F.read(p.data[y * 40 + x + 1])[1]; if ((a + 1) % 3 !== b) throw new Error(`${x},${y}: ${a} ${b}`);
  }
  // The shader sees falling marks and turns x round: that is what the mirrored direction must be.
  for (let v = 0; v < 64; v++) { const d = F.DIRS[v & 31], m = F.DIRS[F.mirrored(v) & 31]; expect(F.mirrored(v) & 32).toBe(v & 32); expect(-d[0] * m[0] + d[1] * m[1] + d[2] * m[2]).toBeGreaterThan(0.93); }
  expect(F.mirrored(F.UNKNOWN)).toBe(F.UNKNOWN); expect(F.mirrored(F.NOTHING)).toBe(F.NOTHING);
});

test("the dark edge takes the direction beside it, light carries nothing", () => {
  const p = new P.Pix(12, 12); p.rect(3, 3, 6, 6, "#a06040"); p.form = new Uint8Array(144).fill(F.UNKNOWN); for (let y = 3; y < 9; y++) for (let x = 3; x < 9; x++) p.form[y * 12 + x] = x < 6 ? 40 : 9;
  p.outline("#120e1c"); F.carry(p); const at = (x: number, y: number) => F.read(p.data[y * 12 + x]);
  expect(at(2, 5)).toEqual([40, 2]); expect(at(9, 5)).toEqual([9, 0]); expect(at(4, 4)).toEqual([40, 1]);
  const q = new P.Pix(12, 12); q.rect(0, 0, 12, 12, "#5af0ff"); p.draw(F.light(q), 0, 0); F.carry(p); expect(at(5, 5)[1]).toBe(3);
  const back = F.carried(p.data); expect(back[5 * 12 + 5]).toBe(F.NOTHING);
});

test("what a painter cut out of paper gets its curve from the figure, and no pixel stands alone", () => {
  const p = new P.Pix(40, 40); p.disc(20, 20, 16, "#8a7a9a"); p.form = Uint8Array.from(p.data, (c) => (c ? F.FLAT | F.SHINY : F.UNKNOWN)); p.form[20 * 40 + 20] = 7; // one that looks to the right
  F.carry(p); const at = (x: number, y: number) => F.read(p.data[y * 40 + x])[0]; expect(at(20, 20) & 31).toBe(at(19, 20) & 31);
  expect(at(15, 20) & 32).toBe(32); expect(F.DIRS[at(5, 20) & 31][0]).toBeLessThan(-0.4); expect(F.DIRS[at(35, 20) & 31][0]).toBeGreaterThan(0.4);
});

test("a figure laid on another keeps its directions, a silhouette loses them", () => {
  const a = new P.Pix(8, 8); a.rect(1, 1, 5, 5, "#808080"); a.form = new Uint8Array(64).fill(18); // to the right
  const b = new P.Pix(10, 10); b.draw(a, 1, 1, true); expect(b.form![4 * 10 + 5] & 31).toBe(25); expect(F.DIRS[25][0]).toBeLessThan(-0.9);
  b.silhouette("#fff6ea"); expect(b.form).toBeNull();
});

test("a guess reads as a body: flat in the middle, the sides turn away, parts are round on their own", () => {
  const p = new P.Pix(44, 44); p.disc(21, 21, 18, "#8a7a9a"); p.outline("#14111f"); const g = F.guess(p), at = (x: number, y: number) => F.DIRS[g[y * 44 + x] & 31];
  expect(at(21, 21)[2]).toBeGreaterThan(0.85); expect(at(4, 21)[0]).toBeLessThan(-0.5); expect(at(38, 21)[0]).toBeGreaterThan(0.5); expect(at(21, 4)[1]).toBeLessThan(-0.5); expect(at(21, 38)[1]).toBeGreaterThan(0.3);
  let flat = 0, all = 0; for (let i = 0; i < g.length; i++) if (p.data[i]) { all++; expect(g[i]).toBeLessThan(32); if (F.DIRS[g[i]][2] > 0.85) flat++; } expect(flat / all).toBeGreaterThan(0.4); // no balloon
  const q = new P.Pix(44, 30); q.rect(2, 2, 40, 26, "#8a7a9a"); q.vline(22, 2, 26, "#1a1626"); const h = F.guess(q), side = (x: number) => F.DIRS[h[15 * 44 + x] & 31][0]; // an arm in front of a chest
  expect(side(21)).toBeLessThan(0.95); expect(side(21)).toBeGreaterThan(0.3); expect(side(23)).toBeLessThan(-0.3);
});

test("the painters that build from surfaces say it themselves", async () => {
  const { Rig } = await load<typeof RigArt>("gfx/rig"), { tones } = await load<typeof Hero>("gfx/hero"), g = new Rig(40, 40); g.ox = 20; g.oy = 20;
  g.begin(1); g.blob(0, 0, 14, 14, g.mat(tones("#7a7090"))); g.begin(2); g.blob(0, 0, 4, 4, g.mat(tones("#c8d0e0"), 4));
  const p = g.render("#7a98ff", 0.4), at = (x: number, y: number) => p.form![(20 + y) * 40 + 20 + x];
  expect(F.DIRS[at(-12, 0) & 31][0]).toBeLessThan(-0.6); expect(F.DIRS[at(12, 0) & 31][0]).toBeGreaterThan(0.6); expect(F.DIRS[at(0, -12) & 31][1]).toBeLessThan(-0.6);
  expect(at(0, 0) & 32).toBe(32); expect(at(-9, 0) & 32).toBe(0);
});

test("the painted-in light has a factor for every direction: bright towards the lamp of the render, dark away from it", () => {
  // The warm key lights of art/figures/fig.py and art/street/kit.py, seen through their cameras.
  for (const [t, x, y, z] of [[F.BAKED_FIG, -0.5, -0.64, 0.93], [F.BAKED_PROP, -0.62, -0.18, 0.87]] as const) {
    expect(t.length).toBe(32); for (const k of t) { expect(k).toBeGreaterThan(0.4); expect(k).toBeLessThan(1.6); } expect(t[F.code(x, y, z)]).toBeGreaterThan(1.08 * t[F.code(-x, -y, z)]);
  }
});

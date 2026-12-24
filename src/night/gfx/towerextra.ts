// How the newer rooms of the Tower look: the hours that strike, the scales, the flame and its lamps, the eye of the night
// watch and its locks, the hour that is painted wrong and the table behind it, the shadow of a Gnomon, the way back of a
// Turnback, and everything Perpetua does to the dial. Rules in game/hours, game/towergames, game/clockwork, game/winder.
// Drawing only; the Tower's own art (gfx/towerart) calls in with one line each.
import type { Pix } from "./pixel";
import { ctxText, textWidth } from "./font";
import { disk, facing, THEME, tone, tones } from "./dial";
import { lit, pic, ramp, tag } from "./diveart";
import { bossRig, RIG_FOOT } from "./bossrig";
import { hoop, pool, put, ROMAN } from "./towerart";
import { AFTER, type Hour } from "../game/hours";
import { BURN, EVEN, OUT, SIGHT } from "../game/towergames";
import { HEEL, LIE, SHADE, shadowOf } from "../game/clockwork";
import { MEMORY, STOP_R } from "../game/winder";
import { dialAt, type TowerMap } from "../world/tower";
import type { Tower } from "../game/tower";
import type { Run } from "../game/run";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type List = (y: number, draw: () => void) => void;
type L = { x: number; y: number; r: number; color: string; a?: number; own?: boolean };
type On = (x: number, y: number, m: number) => boolean;
const TAU = Math.PI * 2, HOUR = TAU / 12, hex = (a: number) => Math.round(Math.max(0, Math.min(1, a)) * 255).toString(16).padStart(2, "0");

/** A slice of the dial in whole pixels: between two rays, from one ellipse to a larger one. `odd` leaves a woven pattern. */
function slice(c: Ctx, cx: number, cy: number, d: TowerMap, a: number, half: number, from: number, to: number, step = 2, odd = -1) {
  // Seen as a circle the slice is an angle, so every row is one run between two straight lines, minus the middle.
  const x1 = Math.cos(a - half), y1 = Math.sin(a - half), x2 = Math.cos(a + half), y2 = Math.sin(a + half), ry = d.ry;
  for (let j = -Math.ceil(ry * to); j <= ry * to; j += step) {
    if (odd >= 0 && ((j / step) & 1) === odd) continue;
    const v = (j + step / 2) / ry; if (Math.abs(v) >= to) continue;
    let lo = -Math.sqrt(to * to - v * v), hi = -lo;
    // Left of the far ray and right of the near one: cross products, linear in u.
    const cut = (px: number, py: number, s: number) => { const k = -py * s, m = v * px * s; if (Math.abs(k) < 1e-6) { if (m < 0) hi = lo; return; } const u = -m / k; if (k > 0) lo = Math.max(lo, u); else hi = Math.min(hi, u); }; // x1 * v - y1 * u >= 0
    cut(x1, y1, 1); cut(x2, y2, -1);
    if (hi <= lo) continue;
    const bar = (p: number, q: number) => { const l = Math.round(cx + p * d.rx), r = Math.round(cx + q * d.rx); if (r > l) c.fillRect(l, cy + j, r - l, step); };
    if (Math.abs(v) >= from) { bar(lo, hi); continue; }
    const m = Math.sqrt(from * from - v * v); if (lo < -m) bar(lo, Math.min(hi, -m)); if (hi > m) bar(Math.max(lo, m), hi);
  }
}
const ray = (c: Ctx, cx: number, cy: number, d: TowerMap, a: number, from: number, to: number, size: number, gap = 0, run = 0) => { const n = Math.round((to - from) * d.rx / 2); for (let i = 0; i < n; i++) { if (gap && (i + Math.floor(run)) % gap === 0) continue; const f = from + ((to - from) * i) / n; c.fillRect(Math.round(cx + Math.cos(a) * d.rx * f) - (size >> 1), Math.round(cy + Math.sin(a) * d.ry * f) - (size >> 1), size, size); } };
const bow = (c: Ctx, cx: number, cy: number, d: TowerMap, a: number, half: number, f: number, size: number) => { const n = Math.max(4, Math.round((half * 2 * d.rx * f) / 2)); for (let i = 0; i <= n; i++) { const b = a - half + (half * 2 * i) / n; c.fillRect(Math.round(cx + Math.cos(b) * d.rx * f) - (size >> 1), Math.round(cy + Math.sin(b) * d.ry * f) - (size >> 1), size, size); } };

/** An hour that is about to strike fills up from the middle; when it is full it goes off. */
function hours(c: Ctx, cx: number, cy: number, tw: Tower, t: number) {
  const d = tw.dial;
  for (const q of tw.hours.list as Hour[]) {
    const a = q.h * HOUR - Math.PI / 2, half = q.w * HOUR - 0.012;
    if (q.hit > 0) {
      const k = q.hit / AFTER; c.fillStyle = q.color; c.globalAlpha = 0.62 * k; slice(c, cx, cy, d, a, half, q.from, q.to); c.fillStyle = "#fff6d8"; c.globalAlpha = 0.85 * k * k; slice(c, cx, cy, d, a, half * 0.7, q.from + 0.05, q.to - 0.03, 2, 0);
      c.globalAlpha = k; bow(c, cx, cy, d, a, half, q.to - (1 - k) * 0.03, 3); continue;
    }
    const k = Math.min(1, q.t / q.max), late = k > 0.72 && Math.floor(t * 14) & 1;
    c.fillStyle = q.color; c.globalAlpha = 0.13; slice(c, cx, cy, d, a, half, q.from, q.to);
    c.globalAlpha = late ? 0.5 : 0.34; slice(c, cx, cy, d, a, half, q.from, q.from + (q.to - q.from) * k, 2, 1);
    c.fillStyle = late ? "#fff0c0" : q.color; c.globalAlpha = 0.9; ray(c, cx, cy, d, a - half, q.from, q.to, 2, 4, t * 16); ray(c, cx, cy, d, a + half, q.from, q.to, 2, 4, t * 16); bow(c, cx, cy, d, a, half, q.to, 2);
    c.globalAlpha = 1; bow(c, cx, cy, d, a, half, q.from + (q.to - q.from) * k, 2);
  }
  c.globalAlpha = 1;
}

// ---- pictures
const IRON = "#667084", BR = ["#c08a34", "#b07848", "#a88a50", "#d0a848"];
const brass = (q: number) => ramp(BR[q], "#1a0c08", "#fff0b0", 0.86, 0.6);
/** A shallow brass pan with a red felt lining; it hangs in a well in the floor. */
const pan = (q: number) => { const T = THEME[q].trim, F = tones(...ramp("#7a2438", "#1a060c", "#ff9aa0")); return disk(`pan${q}`, 25, 19, 5, T, (u, v, e, x, y) => (e > 0.9 ? tone(T, 0.85 - Math.abs(u) * 0.3, x, y) : e > 0.78 ? tone(T, facing(-u * 0.8, -v * 0.8) + 0.02, x, y) : e > 0.72 ? tone(T, 0.05, x, y) : tone(F, facing(-u * 0.5, -v * 0.5) - 0.2 + (e < 0.3 ? 0.08 : 0), x, y))); };
/** One pound of iron with a ring to lift it by. */
const iron = (n: number) => lit(`iron${n}`, 30, 30, 15, 25, (g) => {
  const st = g.mat(ramp(IRON, "#080a16", "#e0ecff", 0.84, 0.6), 4), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.6), 5);
  g.begin(1); g.slab([[-10, 0], [10, 0], [7, -13], [-7, -13]], st, 2); g.begin(2); g.limb(-4, -14, 4, -14, 2, 2, st); g.begin(3); for (let k = 0; k < 12; k++) { const a = (k / 12) * TAU; g.blob(Math.cos(a) * 3.6, -18 + Math.sin(a) * 3.4, 1.2, 1.2, br); }
  for (let i = 0; i < n; i++) g.line(-2 + i * 4 - (n - 1), -10, -2 + i * 4 - (n - 1) + 1, -4, { em: "#d8ecff" });
});
/** The balance on the hub: it says which side is heavier, from anywhere in the room. */
const balance = (k: number, q: number) => lit(`balance${k}${q}`, 116, 84, 58, 78, (g) => {
  const br = g.mat(brass(q), 5), st = g.mat(ramp(IRON, "#080a16", "#e0ecff", 0.84, 0.6), 4), red = g.mat(ramp("#9a2c44", "#1a060c", "#ffb0b8"), 1), a = k * 0.085, c = Math.cos(a), s = Math.sin(a), Y = -58;
  g.begin(1); g.slab([[-14, 1], [14, 1], [11, -5], [-11, -5]], br, 1.6); g.begin(1.5); g.slab([[-8, -4], [8, -4], [5, -10], [-5, -10]], st, 1.4); g.begin(2); g.limb(0, -9, 0, Y, 2.8, 2, br); for (const y of [-18, -34, -48]) g.blob(0, y, 3.6, 2, br);
  g.begin(4); g.limb(-44 * c, Y - 44 * s, 0, Y - 2, 1.5, 2.6, br); g.limb(0, Y - 2, 44 * c, Y + 44 * s, 2.6, 1.5, br); g.begin(5); g.blob(0, Y - 2, 4.4, 4.4, br); g.blob(0, Y - 9, 2.2, 3, st);
  g.begin(4.5); g.limb(0, Y - 2, s * 26, Y + 22, 0.9, 0.7, st); // the pointer
  for (const d of [-1, 1]) { const x = d * 44 * c, y = Y + d * 44 * s; for (const o of [-9, 0, 9]) { g.begin(3 + Math.abs(o) * 0.01); g.limb(x, y, x + o, y + 25, 0.6, 0.6, st); } g.begin(3.5); g.blob(x, y + 27, 12, 3.6, br); g.begin(3.7); g.blob(x, y + 25.6, 9.4, 1.8, red); g.begin(5); g.blob(x, y, 2, 2, br); }
});
/** A gas lamp on a post, out or lit. */
const lamp = (on: boolean, q: number) => lit(`tlamp${on}${q}`, 34, 70, 17, 64, (g) => {
  const br = g.mat(brass(q), 5), st = g.mat(ramp("#4a5468", "#080a16", "#d0e0ff", 0.84, 0.6), 3), gl = g.mat(on ? ["#7a3a10", "#c8641c", "#f09a34", "#ffc860", "#ffe898", "#fffbe0"] : ramp("#2c3a54", "#0a0c18", "#a8c8f0"), 5);
  g.begin(1); g.slab([[-10, 1], [10, 1], [7, -5], [-7, -5]], st, 1.4); g.begin(1.5); g.limb(0, -4, 0, -36, 2.4, 1.8, st); for (const y of [-10, -22]) g.blob(0, y, 3.4, 1.8, br); g.begin(2); g.limb(-6, -34, 6, -34, 1.4, 1.4, br);
  g.begin(3); g.slab([[-7, -37], [7, -37], [9, -52], [-9, -52]], gl, 2); g.begin(3.6); for (const d of [-1, 1]) g.limb(d * 7, -37, d * 9, -52, 0.8, 0.8, br); g.limb(0, -37, 0, -52, 0.6, 0.6, br); g.begin(4); g.slab([[-11, -52], [11, -52], [5, -59], [-5, -59]], br, 1.6); g.blob(0, -61, 2, 2.2, br);
  if (on) { g.disc(0, -43, 3, { em: "#fff6c8" }); g.lights.push({ x: 0, y: -44, z: 14, c: "#ffb04a", p: 1, r: 34 }); }
});
/** Where the flame lives: a brazier on three paws. */
const brazier = (q: number) => lit(`brazier${q}`, 40, 40, 20, 34, (g) => {
  const br = g.mat(brass(q), 5), st = g.mat(ramp("#4a4452", "#0a0810", "#d8d0f0", 0.84, 0.5), 3); for (const d of [-1, 0, 1]) { g.begin(d ? 1 : 3); g.limb(d * 7, -16, d * 12, 0, 2, 1.8, br); g.blob(d * 12.6, 0, 2.6, 1.8, br); }
  g.begin(2); g.slab([[-14, -22], [14, -22], [9, -12], [-9, -12]], st, 2); g.begin(2.5); g.limb(-14, -23, 14, -23, 2, 2, br); for (const x of [-8, -3, 2, 7]) g.px(x, -23, { em: "#ff9a3a" }); g.lights.push({ x: 0, y: -30, z: 12, c: "#ff8a3a", p: 0.9, r: 26 });
});
const FLAME = ["#7a1c14", "#d8481a", "#ff8a2a", "#ffc24a", "#fff0a0", "#ffffff"];
/** The flame itself, eight pictures of it. */
const flame = (f: number, s = 1) => pic(`tflame${f}${s}`, 20 * s, 28 * s, (p) => {
  const ph = (f / 8) * TAU, W = 20 * s, H = 28 * s;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const v = 1 - (y + 0.5) / H, u = (x + 0.5) / W - 0.5 - Math.sin(v * 5 - ph) * 0.13 * v - Math.sin(v * 9 + ph * 2) * 0.05 * v, w = 0.42 * Math.pow(Math.max(0, 1 - v), 0.62) * Math.min(1, v * 4 + 0.35), k = 1 - Math.abs(u) / Math.max(0.02, w), tip = Math.sin(v * 13 - ph * 2 + x) * 0.12;
    if (k <= 0) continue; const h = Math.min(5, Math.floor((k * 0.85 + (1 - v) * 0.35 + tip * v) * 5.2)); if (h >= 0) p.set(x, y, FLAME[h]);
  }
});
/** The night watch: an eye as big as a head on a brass collar. `a`: where it looks, in sixteenths. */
const eye = (a: number, shut: number, q: number, mad: boolean) => lit(`teye${a}${shut}${q}${mad}`, 56, 74, 28, 66, (g) => {
  const br = g.mat(brass(q), 6), st = g.mat(ramp(IRON, "#080a16", "#e0ecff", 0.84, 0.6), 4), wh = g.mat(["#5a4a6a", "#8a7a94", "#bcb0be", "#e2dcdc", "#f8f4ec", "#ffffff", "#ffffff"], 7), b = (a / 16) * TAU, ux = Math.cos(b), uy = Math.sin(b), Y = -40;
  g.begin(1); g.slab([[-15, 1], [15, 1], [11, -6], [-11, -6]], br, 1.8); g.begin(1.5); g.limb(0, -5, 0, -20, 4.4, 5.4, st); for (const y of [-9, -14]) { g.begin(1.7); g.limb(-5, y, 5, y, 1.5, 1.5, br); } g.begin(2); g.slab([[-14, -20], [14, -20], [18, -27], [-18, -27]], br, 1.8);
  g.begin(3); g.blob(0, Y, 17, 17, wh, 0, 1); const ix = ux * 9, iy = Y + uy * 8 + 1, far = uy < -0.35, col = mad ? ["#5a1008", "#c8301c", "#ff7a3a", "#ffd08a"] : ["#1c3a10", "#5a9a1c", "#b0e03a", "#f0ff9a"];
  for (let y = -10; y <= 10; y++) for (let x = -10; x <= 10; x++) { const px = ix + x, py = iy + y; if (Math.hypot(px, py - Y) > 15.6) continue; const e = Math.hypot(x / (9 - Math.abs(ux) * 2.4), y / (9 - Math.abs(uy) * 2)); if (e > 1) continue; g.px(px, py, { em: e > 0.9 ? col[0] : e > 0.45 ? (Math.floor(Math.atan2(y, x) * 5) & 1 ? col[1] : col[2]) : e > 0.4 ? col[3] : "#0a0610" }); }
  g.px(ix - 3, iy - 4, { em: "#ffffff" }); g.px(ix - 2, iy - 4, { em: "#ffffff" }); g.px(ix - 3, iy - 3, { em: "#ffffff" }); void far;
  for (let i = 0; i < 9; i++) { const v = -14 + i * 3; g.px(-14 + (i % 3), Y + v * 0.8, { em: "#d87a7a80" }); }
  // Two lids of riveted brass.
  g.begin(4); for (let y = -18; y <= 18; y++) for (let x = -18; x <= 18; x++) { const e = Math.hypot(x, y); if (e > 18.2) continue; const lid = y < -9 + shut * 9 || y > 12 - shut * 6; if (lid || e > 16.6) g.px(x, Y + y, { mat: br, make: true, tone: y === Math.round(-9 + shut * 9) - 1 ? -0.4 : (e > 16.6 ? 0.1 : 0) - y * 0.012 }); }
  for (let i = -3; i <= 3; i++) { const x = i * 4.4, y = Y - Math.sqrt(Math.max(0, 15.4 ** 2 - x * x)); g.px(x, y, { tone: 0.4 }); } g.begin(5); g.blob(0, Y - 19, 3.4, 2.4, br);
  g.lights.push({ x: ix, y: iy, z: 20, c: mad ? "#ff6a3a" : "#c8f04a", p: 0.6, r: 26 });
});
/** A lock as big as a door: shut, or open with its bow up. */
const lock = (open: boolean, q: number) => lit(`tlock${open}${q}`, 42, 56, 21, 48, (g) => {
  const br = g.mat(brass(q), 6), st = g.mat(ramp(IRON, "#080a16", "#e0ecff", 0.84, 0.6), 6), up = open ? 9 : 0; g.begin(1); for (let k = 0; k <= 14; k++) { const a = Math.PI + (k / 14) * Math.PI, x = Math.cos(a) * 9, y = -26 - up + Math.sin(a) * 10; g.blob(x, y, 2.4, 2.4, st); } g.limb(-9, -26 - up, -9, -18, 2.4, 2.4, st); g.limb(9, -26 - up, 9, open ? -29 : -18, 2.4, 2.4, st);
  g.begin(2); g.slab([[-15, 0], [15, 0], [16, -22], [-16, -22]], br, 2.6); g.begin(2.6); for (const [x, y] of [[-12, -3], [12, -3], [-13, -19], [13, -19]]) g.blob(x, y, 1.5, 1.5, st);
  g.begin(3); g.blob(0, -13, 6, 6, st); g.disc(0, -14, 2, { em: open ? "#8affa0" : "#0a0610" }); g.line(0, -13, 0, -8, { em: open ? "#8affa0" : "#0a0610" }); g.line(1, -13, 1, -8, { em: open ? "#8affa0" : "#0a0610" });
  if (open) g.lights.push({ x: 0, y: -13, z: 12, c: "#6aff8a", p: 0.8, r: 20 });
});
/** The hour that is not on any other clock, on an enamel plate that somebody has screwed on a little crooked. */
const thirteenth = () => pic("xiii", 58, 34, (p) => {
  for (let y = 0; y < 34; y++) for (let x = 0; x < 58; x++) { const u = (x - 28.5) / 28, v = (y - 16.5) / 16, e = u * u + v * v; if (e > 1) continue; p.set(x, y, e > 0.93 ? "#1a0e14" : e > 0.8 ? (u + v < 0 ? "#f0c860" : "#a86e22") : e > 0.74 ? "#5a3a1a" : ((x * 7 + y * 13) % 29 === 0 ? "#cfc4b0" : v < -0.25 ? "#fffaf0" : "#ece2d0")); }
  const y0 = 8, H = 18, ink = "#241a34", X = (x: number) => { for (let i = 0; i < H; i++) { const a = x + (i * 9) / (H - 1), b = x + 9 - (i * 9) / (H - 1); p.rect(Math.round(a), y0 + i, 3, 1, ink); p.set(Math.round(b) + 1, y0 + i, ink); } p.hline(x - 1, y0, 5, ink); p.hline(x + 8, y0, 5, ink); p.hline(x - 1, y0 + H - 1, 5, ink); p.hline(x + 8, y0 + H - 1, 5, ink); };
  X(11); for (const x of [27, 34, 41]) { p.rect(x + 1, y0, 3, H, ink); p.hline(x, y0, 5, ink); p.hline(x, y0 + H - 1, 5, ink); }
  p.line(44, 24, 49, 13, "#b0a48e"); p.line(46, 19, 50, 20, "#b0a48e"); for (const x of [5, 52]) { p.disc(x, 16, 1, "#8a5a1c"); p.set(x, 15, "#fff0a8"); }
});
/** The table of the missing minute: a clock face for a top, laid for six. */
const table = () => lit("minutetable", 150, 100, 75, 84, (g) => {
  const wood = g.mat(ramp("#8a5030", "#1a0a0a", "#ffd8a0"), 2), cloth = g.mat(["#4a3c54", "#6a5a70", "#8e7e8c", "#b0a29c", "#cebfa8", "#eadcc0"], 0), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.6), 6), ch = g.mat(["#2a3a64", "#4a64a0", "#88a8dc", "#c8dcf4", "#f4faff", "#ffffff"], 6), red = g.mat(ramp("#a83a40", "#1a060c", "#ffc0a8"), 1), T = -30;
  for (const x of [-40, 40]) { g.begin(1); g.limb(x, T + 6, x * 0.92, 0, 4, 3, wood); g.blob(x * 0.92, 0, 4.4, 2.4, br); } g.begin(1.2); g.limb(0, T + 12, 0, 2, 6, 5, wood); g.blob(0, 2, 9, 3, wood);
  g.begin(2); g.blob(0, T + 3, 62, 27, wood, 0, 0.4); g.begin(2.4); g.blob(0, T, 60, 25, cloth, 0, 0.3);
  for (let i = 0; i < 60; i++) { const a = (i / 60) * TAU, r = i % 5 ? 0.93 : 0.88; for (let k = 0; k < (i % 5 ? 1 : 4); k++) g.px(Math.cos(a) * (55 * r + k * 1.2), T + Math.sin(a) * (22.6 * r + k * 0.5), { em: i % 5 ? "#8a7a9a" : "#4a3a64" }); }
  for (let i = 0; i < 14; i++) { const a = 0.25 + (i / 13) * (Math.PI - 0.5), x = Math.cos(a) * 60, y = T + Math.sin(a) * 25; g.begin(2.2); g.limb(x, y, x * 1.01, y + 8 + (i % 2) * 2, 4, 2.4, cloth); }
  for (const [x, y] of [[-40, -4], [40, -4], [-26, 11], [26, 11], [0, -15], [0, 16]]) { g.begin(4 + (y + 20) * 0.02); g.blob(x, T + y, 8.4, 3.8, ch); g.begin(4.4 + (y + 20) * 0.02); g.blob(x, T + y - 0.6, 5, 2, red); g.line(x + 10, T + y + 2, x + 12, T + y - 3, { em: "#d8e4f8" }); }
  g.begin(6); g.blob(0, T - 4, 13, 8, ch); g.begin(6.4); g.blob(0, T - 9, 13.4, 3.6, br); g.begin(6.8); g.blob(0, T - 11.6, 9, 3.4, ch); g.blob(0, T - 16, 2.4, 2.2, br); for (const d of [-1, 1]) g.blob(d * 14, T - 6, 2.4, 2, br);
  for (const x of [-22, 22]) { g.begin(5); g.blob(x, T - 3, 4, 1.8, br); g.limb(x, T - 4, x, T - 13, 1.2, 1.6, cloth); g.disc(x, T - 16, 1.4, { em: "#ffcf6a" }); g.px(x, T - 18, { em: "#fff6d0" }); g.lights.push({ x, y: T - 16, z: 16, c: "#ffb04a", p: 1, r: 40 }); }
  g.begin(5.4); g.blob(10, T + 6, 4, 2, wood); g.blob(12, T + 5, 3, 1.8, wood);
});

// ---------------------------------------------------------------- on the floor
export function extraGround(c: Ctx, X: Num, Y: Num, tw: Tower, run: Run, t: number) {
  const d = tw.dial, q = tw.quarter, cx = X(d.cx), cy = Y(d.cy), back = tw.state === "rewind", live = tw.state === "stroke" || tw.state === "keeper";
  if (tw.odd && tw.state !== "clear") { const o = dialAt(d, tw.odd, 0.84); put(c, thirteenth(), X(o.x), Y(o.y)); if (tw.state === "stroke" && tw.length - tw.t < 4) hoop(c, X(o.x), Y(o.y), 25, "#fff0a8", 1, 1, 3, t); }
  if (tw.goal === "minute") { const T = THEME[3].trim; pool(c, cx, cy - 14, 118, "#2a1430"); pool(c, cx, cy - 14, 112, "#5a1f3c"); hoop(c, cx, cy - 14, 108, "#d8a040", 1, 2, 5); hoop(c, cx, cy - 14, 102, "#ffcf6a", 1, 1, 0); pool(c, cx, cy - 14, 98, "#6a2444"); void T; }
  hours(c, cx, cy, tw, t);
  // The look of the watch sweeps the dial.
  if (tw.watch && !back) {
    const w = tw.watch, bad = w.locks.some((l) => l.p < 1 && run.tower && Math.hypot(run.px - l.x, (run.py - l.y) * 1.3) < 25 && w.sees(tw, l.x, l.y)), col = bad ? "#ff6a3a" : "#d8f040"; c.fillStyle = col;
    c.globalAlpha = 0.12; slice(c, cx, cy, d, w.a, SIGHT, 0.08, 0.94); c.globalAlpha = 0.13; slice(c, cx, cy, d, w.a, SIGHT * 0.62, 0.08, 0.94); c.globalAlpha = 0.1; slice(c, cx, cy, d, w.a, SIGHT * 0.3, 0.08, 0.94, 2, 1);
    c.globalAlpha = 0.75; ray(c, cx, cy, d, w.a - SIGHT, 0.12, 0.94, 1, 3, -t * 8); ray(c, cx, cy, d, w.a + SIGHT, 0.12, 0.94, 1, 3, -t * 8); bow(c, cx, cy, d, w.a, SIGHT, 0.94, 2); c.globalAlpha = 1;
  }
  for (const l of tw.watch?.locks ?? []) { const x = X(l.x), y = Y(l.y); pool(c, x, y, 23, "#00000070"); hoop(c, x, y, 26, "#241a2a", 1, 4); for (let i = 0; i < 12; i++) { const b = (i / 12) * TAU - Math.PI / 2, on = l.p * 12 >= i + 1; c.fillStyle = on ? (l.p >= 1 ? "#8affa0" : "#d8f040") : "#3a3450"; c.fillRect(Math.round(x + Math.cos(b) * 26) - 2, Math.round(y + Math.sin(b) * 20) - 2, 4, 3); } if (l.by > 1) hoop(c, x, y, 30, "#e8ff8a", 1, 1, 3, t * 3); }
  // The pans hang in their wells.
  tw.scales?.pans.forEach((p, i) => {
    const s = tw.scales!, x = X(p.x), y = Y(p.y), sink = Math.round((p.k - 0.5) * 12), ok = s.even > 0; pool(c, x, y + 4, 29, "#07040a"); hoop(c, x, y + 3, 29, ok ? "#8affa0" : "#6a4a2a", 1, 2, 0); put(c, pan(q), x, y + 3 + sink);
    if (p.iron) { const m = iron(p.iron); c.drawImage(m.img, x - m.ax, y + 3 + sink - m.ay - 5); } if (ok) hoop(c, x, y + 3, 33, "#e8ffe8", Math.min(1, s.even / EVEN), 3); else if (s.load(i) < s.load(1 - i)) hoop(c, x, y + 3, 33, "#ff9a4a", 1, 2, 4, t * 0.6);
  });
  if (tw.flame) {
    const f = tw.flame; pool(c, X(f.home.x), Y(f.home.y), 18, "#00000070"); if (f.atHome) hoop(c, X(f.home.x), Y(f.home.y), 22 + Math.round(Math.sin(t * 5)), "#ffb04a", 1, 2, 4, t);
    for (const l of f.lamps) { const x = X(l.x), y = Y(l.y); pool(c, x, y, 16, "#00000070"); hoop(c, x, y, 25, l.lit ? "#ffd27a" : "#8a6a4a", 1, l.lit ? 2 : 1, l.lit ? 0 : 3, t * 0.4); }
    if (f.by < 0 && !f.atHome) { const x = X(f.x), y = Y(f.y); pool(c, x, y, 15, "#00000080"); hoop(c, x, y, 19, "#ff8a3a", 1 - f.lie / OUT, 3); }
  }
  for (const e of run.enemies) {
    if (e.dead) continue;
    if (e.kind === "gnomon" && e.spawn <= 0) { // a cold strip that points where the hand points
      const a = shadowOf(run), ux = Math.cos(a), uy = Math.sin(a) * 0.8, l = Math.hypot(ux, uy), dx = ux / l, dy = uy / l, n = SHADE * (e.t2 ?? 0);
      for (let pass = 0; pass < 2; pass++) for (let p = 6; p < n; p += 2) { const w = Math.max(1, Math.round((p > n - 22 ? ((n - p) / 22) * 11 : 7) + (pass ? 0 : 1))), x = X(e.x + dx * p), y = Y(e.y + dy * p); if (Math.hypot((e.x + dx * p - d.cx) / d.rx, (e.y + dy * p - d.cy) / d.ry) > 0.97) break; c.globalAlpha = pass ? 1 : 0.95; c.fillStyle = pass ? (((p >> 1) + Math.floor(t * 8)) % 7 ? "#0a1030" : "#16246a") : "#6ab4ff"; c.fillRect(x - w, y - Math.round(w * 0.8), w * 2, Math.round(w * 1.6)); }
      c.globalAlpha = 1;
    }
    if (e.kind === "turnback" && e.state === 9) { // how long it lies there, how near the heel must come, and where it will be
      const k = Math.max(0, e.t / LIE), x = X(e.x), y = Y(e.y), hx = X(e.ax ?? e.x), hy = Y(e.ay ?? e.y), n = Math.max(1, Math.round(Math.hypot(hx - x, hy - y) / 7)); c.fillStyle = "#8ae0ff"; for (let i = 1; i < n; i++) if ((i + Math.floor(t * 9)) % 3) c.fillRect(Math.round(x + ((hx - x) * i) / n) - 1, Math.round(y + ((hy - y) * i) / n) - 1, 2, 2);
      hoop(c, hx, hy, 10, "#8ae0ff", 1, 1, 3, -t * 3); hoop(c, x, y, HEEL + 3, k < 0.35 && Math.floor(t * 10) & 1 ? "#ffffff" : "#ffe08a", k, 3); hoop(c, x, y, HEEL - 2, "#ffe08a", 1, 1, 3, t * 2);
    }
    if (e.kind === "regulator" && e.spawn <= 0) hoop(c, X(e.x), Y(e.y) + 1, 24, "#ff8a5a", 1, 2, 4, Math.floor(t / 0.45) * 0.26);
  }
  const r = tw.recall; if (r && live) { // where she was a moment ago
    const x = X(r.x), y = Y(r.y), k = Math.min(1, r.t / r.max); if (r.stopped) { pool(c, x, y, STOP_R + 4, "#0c2a18c0"); hoop(c, x, y, STOP_R + 5, "#8affa0", 1, 3); }
    else { pool(c, x, y, STOP_R + 4, "#0a2036b0"); hoop(c, x, y, STOP_R + 5, "#8ae0ff", 1 - k, 3); hoop(c, x, y, STOP_R - 4, "#e0f8ff", 1, 2, 3, -t * 4); if (r.hold > 0) hoop(c, x, y, STOP_R + 10, "#8affa0", r.hold / 0.3, 3); for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU; c.fillStyle = i % 3 ? "#5aa8d8" : "#e0f8ff"; c.fillRect(Math.round(x + Math.cos(a) * 15) - 1, Math.round(y + (Math.sin(a) * 15) / 1.3) - 1, 2, 2); } const a = -t * 9; for (let i = 0; i < 12; i++) { c.fillStyle = "#ffffff"; c.fillRect(Math.round(x + Math.cos(a) * i), Math.round(y + (Math.sin(a) * i) / 1.3), 2, 1); } }
  }
  const m = tw.turning; if (m && m.wait > 0) for (const s of [0, Math.PI]) for (let k = 1; k <= 12; k++) { // both ends, and which way they will go
    const b = m.a + s + Math.sign(m.v) * k * 0.07; c.globalAlpha = (1 - k / 13) * ((Math.floor(t * 14) + 24 - k) % 4 ? 0.35 : 0.8); c.fillStyle = "#ff8a3a"; for (let f = 0.12; f < 0.92; f += 0.034) c.fillRect(Math.round(cx + Math.cos(b) * d.rx * f) - 1, Math.round(cy + Math.sin(b) * d.ry * f) - 1, 2, 2);
  }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------- standing up
export function extraObjects(list: List, c: Ctx, X: Num, Y: Num, tw: Tower, run: Run, t: number, on: On) {
  const q = tw.quarter, d = tw.dial, stand = (s: { img: HTMLCanvasElement; ax: number; ay: number }, x: number, y: number, tall: number, wide: number) => { const hides = Math.abs(run.px - x) < wide && run.py < y - 4 && run.py > y - tall; if (hides) c.globalAlpha = 0.5; c.drawImage(s.img, X(x) - s.ax, Y(y) - s.ay); c.globalAlpha = 1; };
  if (tw.scales) list(d.cy + 2, () => stand(balance(Math.round(tw.scales!.tilt * 4), q), d.cx, d.cy + 2, 70, 50));
  if (tw.watch) { const w = tw.watch, a = ((Math.round((w.a / TAU) * 16) % 16) + 16) % 16, wink = t % 4.7 < 0.14 ? 2 : t % 4.7 < 0.2 ? 1 : 0, mad = w.locks.some((l) => l.caught > 0.9); list(d.cy + 2, () => stand(eye(a, wink, q, mad), d.cx, d.cy + 2, 60, 24)); }
  for (const l of tw.watch?.locks ?? []) if (on(l.x, l.y, 60)) list(l.y - 5, () => { const s = lock(l.p >= 1, q), dx = l.by && l.p < 1 ? Math.round(Math.sin(t * 40)) : 0; c.drawImage(s.img, X(l.x) - s.ax + dx, Y(l.y) - 4 - s.ay); });
  if (tw.flame) { const f = tw.flame, b = brazier(q); list(f.home.y - 3, () => c.drawImage(b.img, X(f.home.x) - b.ax, Y(f.home.y) - 2 - b.ay)); for (const l of f.lamps) if (on(l.x, l.y, 70)) list(l.y - 4, () => stand(lamp(l.lit, q), l.x, l.y - 3, 60, 14)); }
  if (tw.goal === "minute") list(d.cy - 6, () => stand(table(), d.cx, d.cy - 6, 40, 40));
  const r = tw.recall; if (r && !r.stopped && run.boss) list(r.y, () => { // the keeper she was
    const g = bossRig("winder", run.boss!.boss?.phase ? 1 : 0)!.pix("idle", Math.floor(t * 8) % 8).canvas(), left = r.x > run.px, x = X(r.x), y = Y(r.y); c.save(); c.translate(x, y + 2); if (left) c.scale(-1, 1); c.globalAlpha = 0.26 + 0.12 * Math.sin(t * 9); c.drawImage(g, -RIG_FOOT.x, -RIG_FOOT.y); c.restore(); c.globalAlpha = 1;
  });
}

// ---------------------------------------------------------------- light
export function extraLights(lights: L[], tw: Tower, run: Run, t: number) {
  const d = tw.dial, at = (x: number, y: number, r: number, color: string, a: number, own = false) => lights.push({ x, y, r, color, a, own });
  for (const q of tw.hours.list) if (q.hit > 0 || q.t / q.max > 0.4) { const p = dialAt(d, q.h || 12, 0.62); at(p.x, p.y, q.hit > 0 ? 70 : 48, q.color, q.hit > 0 ? 0.55 : 0.22 * (q.t / q.max)); }
  if (tw.scales) { for (const p of tw.scales.pans) at(p.x, p.y, 54, tw.scales.even > 0 ? "#7aff9a" : "#ffb45a", 0.7); at(d.cx, d.cy - 50, 60, "#ffd89a", 0.5); }
  if (tw.watch) { const w = tw.watch; at(d.cx, d.cy - 38, 60, "#c8f04a", 0.8); for (const f of [0.35, 0.62, 0.86]) at(d.cx + Math.cos(w.a) * d.rx * f, d.cy + Math.sin(w.a) * d.ry * f, 34 + f * 56, "#d8f040", 0.5); for (const l of w.locks) at(l.x, l.y - 14, 48, l.p >= 1 ? "#7aff9a" : "#ffd89a", l.p >= 1 ? 0.8 : 0.45); }
  if (tw.flame) { const f = tw.flame, k = 0.85 + 0.15 * Math.sin(t * 17) * Math.sin(t * 11); at(f.x, f.y - (f.by >= 0 ? 34 : 20), 96, "#ff9a3a", k, f.by === 0); at(f.home.x, f.home.y - 20, 44, "#ff7a2a", 0.5); for (const l of f.lamps) if (l.lit) at(l.x, l.y - 44, 88, "#ffc86a", 0.9); else at(l.x, l.y - 40, 30, "#8aa8d8", 0.3); }
  if (tw.goal === "minute") { at(d.cx, d.cy - 40, 150, "#ffc27a", 0.6); at(d.cx - 22, d.cy - 50, 50, "#ffd89a", 0.4); at(d.cx + 22, d.cy - 50, 50, "#ffd89a", 0.4); }
  if (tw.odd && tw.state === "stroke") { const o = dialAt(d, tw.odd, 0.84); at(o.x, o.y, 34, "#fff0a8", 0.35 + 0.2 * Math.sin(t * 2)); }
  if (tw.recall) at(tw.recall.x, tw.recall.y - 14, 80, tw.recall.stopped ? "#7aff9a" : "#6ac8ff", 0.9);
  if (tw.turning) for (const s of [0, Math.PI]) for (const f of [0.4, 0.75]) at(d.cx + Math.cos(tw.turning.a + s) * d.rx * f, d.cy + Math.sin(tw.turning.a + s) * d.ry * f, 44, "#ff7a2a", 0.7);
  for (const e of run.enemies) if (!e.dead) { if (e.kind === "regulator") at(e.x, e.y - 50, 60, "#ffb45a", 0.7, true); if (e.kind === "turnback" && e.state === 9) at(e.x, e.y - 4, 34, "#8ae0ff", 0.7, true); }
}

// ---------------------------------------------------------------- over the light
export function extraGlow(c: Ctx, X: Num, Y: Num, tw: Tower, run: Run, t: number, on: On) {
  const d = tw.dial, say = (s: string, x: number, y: number, col: string, scale = 1) => { const w = textWidth(s, scale); ctxText(c, s, X(x) - (w >> 1) + scale, Y(y) + scale, "#0a0814", scale); ctxText(c, s, X(x) - (w >> 1), Y(y), col, scale); }, live = tw.state === "stroke" || tw.state === "keeper";
  if (tw.scales && live) { const s = tw.scales; s.pans.forEach((p, i) => say(`${s.load(i)}`, p.x, p.y - 42, s.even > 0 ? "#8affa0" : s.load(i) >= s.need ? "#fff0c0" : "#ffb070", 2)); say(s.even > 0 ? "HOLD IT" : `${s.need} OR MORE ON EACH`, d.cx, d.cy + 12, s.even > 0 ? "#8affa0" : "#ffe0a0"); }
  if (tw.flame) {
    const f = tw.flame, held = f.by >= 0, y = Y(f.y) - (held ? 66 : f.atHome ? 52 : 26), x = X(f.x); c.globalCompositeOperation = "lighter"; const img = flame(Math.floor(t * 14) % 8); c.globalAlpha = 0.35; c.drawImage(flame(Math.floor(t * 14 + 3) % 8), x - 14, y - 9, 28, 37); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.drawImage(img, x - 10, y - 2);
    for (let i = 0; i < 6; i++) { const u = (t * 1.3 + i / 6) % 1; c.globalAlpha = 1 - u; c.fillStyle = i & 1 ? "#ffc24a" : "#ff8a2a"; c.fillRect(x + Math.round(Math.sin(i * 2.1 + t * 5) * 6), y + 4 - Math.round(u * 20), 1, 2); } c.globalAlpha = 1;
    if (held && live) { const k = 1 - f.hot / BURN, hot = k < 0.35; c.fillStyle = "#0a0814"; c.fillRect(x - 15, y + 29, 30, 6); c.fillStyle = hot && Math.floor(t * 10) & 1 ? "#ffffff" : hot ? "#ff4a2a" : "#ffb04a"; c.fillRect(x - 13, y + 31, Math.round(26 * k), 2); if (f.by === 0 && hot) say("PASS IT ON", f.x, f.y - 82, "#ff8a5a"); }
    f.lamps.forEach((l) => { if (l.lit && on(l.x, l.y, 60)) { c.globalCompositeOperation = "lighter"; c.globalAlpha = 0.16 + 0.05 * Math.sin(t * 13 + l.x); c.fillStyle = "#ffb04a"; for (const r of [16, 11, 7]) c.fillRect(X(l.x) - r, Y(l.y) - 48 - r, r * 2, r * 2); c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; } });
  }
  if (tw.watch && live) { const w = tw.watch; if (w.on === 0) say("IT IS LOOKING AT YOU", d.cx, d.cy - 72, "#d8f040"); for (const l of w.locks) if (l.p < 1 && l.by > 0) say(`${Math.floor(l.p * 100)}%${l.by > 1 ? ` x${l.by}` : ""}`, l.x, l.y - 58, "#e8ff8a"); }
  const r = tw.recall; if (r && live) tag(c, r.stopped ? "JAMMED" : "STAND HERE", X(r.x), Y(r.y) + 26, r.stopped ? "#8affa0" : "#8ae0ff");
  for (const s of tw.selves) if (on(s.x, s.y, 10)) { if (s.held > 0) say("HELD", s.x, s.y - 70, "#8ad8ff"); else if (s.turned > 0) say("NOT YOURS", s.x, s.y - 70, "#ff5a6a"); }
  if (tw.odd && tw.state === "stroke" && Math.floor(t * 0.7) % 3 === 0) { const o = dialAt(d, tw.odd, 0.84), u = (t * 0.7) % 1, x = X(o.x) - 18 + Math.round(u * 36), y = Y(o.y) - 8; c.globalAlpha = Math.sin(u * Math.PI); c.fillStyle = "#ffffff"; c.fillRect(x - 2, y, 5, 1); c.fillRect(x, y - 2, 1, 5); c.globalAlpha = 1; }
  if (tw.stolen > 0 && live) say(`-${tw.stolen} S`, d.cx, d.cy - 24, "#8af4ff");
  void ROMAN; void MEMORY;
}

/** The pictures on the signs, 14x14, for the new rooms and works. */
export const EXTRA_ICONS: Record<string, (p: Pix) => void> = {
  scales: (p) => { p.vline(7, 1, 11, "#ffcf6a"); p.hline(4, 13, 7, "#a86a20"); p.hline(5, 12, 5, "#ffcf6a"); p.line(1, 5, 13, 3, "#ffe8a0"); for (const [x, y] of [[2, 5], [12, 3]]) { p.line(x, y, x - 2, y + 4, "#a86a20"); p.line(x, y, x + 2, y + 4, "#a86a20"); p.hline(x - 2, y + 4, 5, "#8affa0"); p.hline(x - 1, y + 5, 3, "#3a9a58"); } p.set(7, 1, "#ffffff"); },
  flame: (p) => { p.poly([[7, 0], [11, 6], [11, 10], [8, 13], [5, 13], [2, 10], [3, 6]], "#ff7a2a"); p.poly([[7, 4], [9, 8], [8, 12], [5, 12], [4, 9]], "#ffc24a"); p.rect(6, 9, 2, 3, "#fff6c8"); p.set(2, 4, "#ffb04a"); p.set(12, 3, "#ffb04a"); },
  watch: (p) => { p.ellipse(7, 7, 7, 4, "#fff8e8"); p.disc(7, 7, 3, "#8ac020"); p.disc(7, 7, 1, "#0a0610"); p.set(6, 6, "#ffffff"); p.line(0, 7, 4, 3, "#ffcf6a"); p.line(4, 3, 9, 3, "#ffcf6a"); p.line(9, 3, 13, 7, "#ffcf6a"); p.line(3, 11, 10, 11, "#a86a20"); p.vline(7, 0, 2, "#d8f040"); p.set(2, 1, "#d8f040"); p.set(12, 1, "#d8f040"); },
  counter: (p) => { for (let i = 0; i < 26; i++) { const a = -0.3 - (i / 26) * 5; p.rect(7 + Math.round(Math.cos(a) * 5), 7 + Math.round(Math.sin(a) * 5), 2, 2, i > 19 ? "#ffffff" : "#8ae0ff"); } p.poly([[13, 2], [13, 8], [8, 6]], "#8ae0ff"); p.vline(7, 5, 3, "#ffe8a0"); p.hline(5, 7, 3, "#ffe8a0"); },
  minute: (p) => { p.disc(7, 7, 6, "#fff0a8"); p.disc(7, 7, 5, "#2a1a3a"); p.poly([[7, 7], [7, 1], [10, 2]], "#fff0a8"); p.set(7, 7, "#ffffff"); },
};

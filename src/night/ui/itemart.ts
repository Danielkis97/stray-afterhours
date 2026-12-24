// Every piece of gear has a picture of its own, 32 x 32 hard pixels, in the colour of its rarity.
import { Pix, mix, type Color } from "../gfx/pixel";
import { RARITY_COLOR, type Rarity, type Slot } from "../data/content";
import type { Item } from "../game/types";
import { TOLL_ART, TOLL_KEY } from "./tollart";

export const ITEM_PX = 32;
type Tones = { c: Color; l: Color; d: Color; dd: Color };
type Paint = (p: Pix, t: Tones) => void;
const INK = "#16121f", CREAM = "#f4ead2", CREAM_D = "#c8b48e", STEEL = "#c4cce0", STEEL_D = "#767f9c", DARK = "#2c2a3e", GOLD = "#ffcf4a", GOLD_L = "#fff3b8", GOLD_D = "#b8741a", GLASS = "#1b2238";
const tones = (c: Color): Tones => ({ c, l: mix(c, "#ffffff", 0.5), d: mix(c, "#2a1c4a", 0.36), dd: mix(c, "#1a1030", 0.62) });
const dots = (p: Pix, c: Color, ...at: [number, number][]) => { for (const [x, y] of at) p.set(x, y, c); };

const hat: Paint[] = [
  (p, t) => { // snapback
    p.ball(14, 15, 11, 11, t.c, t.l, t.d); wipe(p, 0, 20, 32, 12);
    p.poly([[13, 6], [22, 9], [25, 20], [13, 20]], t.l); p.poly([[14, 8], [21, 11], [23, 20], [14, 20]], mix(t.c, t.l, 0.35)); p.vline(13, 5, 15, t.d); p.line(6, 9, 4, 19, t.d); p.rect(12, 3, 4, 2, t.d);
    p.rect(3, 18, 23, 3, t.dd); p.poly([[13, 20], [27, 20], [31, 24], [31, 26], [13, 24]], t.c); p.line(14, 20, 28, 20, t.l); p.poly([[14, 24], [31, 26], [31, 27], [16, 27]], t.dd); p.disc(28, 22.5, 1.4, GOLD);
    p.rect(16, 11, 5, 6, CREAM); p.rect(17, 12, 3, 1, t.dd); p.rect(17, 14, 3, 1, t.dd); p.set(17, 13, t.dd); p.set(19, 15, t.dd); p.rect(17, 16, 3, 1, t.dd);
  },
  (p, t) => { // beanie
    p.ball(16, 17, 11, 12, t.c, t.l, t.d); wipe(p, 0, 21, 32, 11); for (let i = -4; i <= 4; i++) p.line(16 + i * 1.1, 7, 16 + i * 2.6, 20, i % 2 ? t.d : t.c);
    p.rect(4, 19, 24, 8, t.c); for (let x = 4; x < 28; x += 3) { p.vline(x, 19, 8, t.d); p.vline(x + 1, 19, 8, t.l); } p.hline(4, 19, 24, t.l); p.hline(4, 26, 24, t.dd); p.ball(16, 5, 4, 3.6, CREAM, "#ffffff", CREAM_D); p.rect(19, 21, 5, 4, CREAM); p.rect(20, 22, 3, 2, t.dd);
  },
  (p, t) => { // bucket hat
    p.poly([[9, 6], [23, 6], [26, 18], [6, 18]], t.c); p.poly([[9, 6], [14, 6], [12, 18], [6, 18]], t.l); p.poly([[20, 6], [23, 6], [26, 18], [22, 18]], t.d); p.hline(9, 6, 14, t.l); p.rect(6, 16, 20, 3, t.dd); p.hline(6, 16, 20, CREAM);
    p.poly([[6, 19], [26, 19], [31, 27], [1, 27]], t.c); p.poly([[6, 19], [12, 19], [9, 27], [1, 27]], t.l); p.poly([[21, 19], [26, 19], [31, 27], [25, 27]], t.d); for (const y of [21, 23, 25]) p.hline(4, y, 24, mix(t.c, t.dd, 0.4)); p.hline(1, 27, 30, t.dd); dots(p, INK, [11, 11], [11, 12], [21, 11], [21, 12]);
  },
  (p, t) => { // trucker cap
    p.ball(14, 15, 11, 11, t.c, t.l, t.d); wipe(p, 0, 20, 32, 12); for (let y = 6; y < 20; y += 2) for (let x = 4 + ((y >> 1) & 1); x < 13; x += 2) if (p.solid(x, y)) p.set(x, y, t.dd);
    p.poly([[13, 5], [20, 7], [25, 14], [25, 20], [13, 20]], CREAM); p.poly([[22, 9], [25, 14], [25, 20], [23, 20]], CREAM_D); p.vline(13, 4, 16, t.dd); p.rect(12, 3, 4, 2, t.d);
    p.disc(19, 13.5, 3.4, t.c); p.disc(18.4, 13, 1.4, t.l); p.rect(3, 18, 23, 2, t.dd); p.poly([[13, 20], [26, 20], [31, 25], [30, 28], [24, 25], [13, 24]], t.c); p.line(14, 20, 27, 20, t.l); p.line(17, 24, 29, 27, t.dd);
  },
  (p, t) => { // bandana
    p.poly([[3, 11], [27, 9], [28, 16], [15, 28], [4, 18]], t.c); p.poly([[3, 11], [27, 9], [27, 12], [4, 14]], t.l); p.poly([[28, 16], [15, 28], [14, 25], [26, 14]], t.d);
    p.poly([[26, 9], [31, 4], [31, 9], [28, 12]], t.l); p.poly([[27, 12], [31, 13], [30, 19], [26, 15]], t.d); p.disc(27, 11.5, 2, t.c);
    for (const [x, y] of [[8, 16], [13, 15], [18, 15], [23, 14], [11, 20], [16, 20], [20, 19], [15, 24]] as const) { p.set(x, y, CREAM); p.set(x + 1, y, CREAM); p.set(x, y + 1, CREAM); p.set(x + 1, y + 1, t.dd); }
  },
  (p, t) => { // crown
    p.poly([[3, 9], [9, 16], [11, 6], [16, 14], [21, 6], [23, 16], [29, 9], [27, 26], [5, 26]], t.c); p.poly([[3, 9], [9, 16], [8, 24], [5, 24]], t.l); p.poly([[29, 9], [23, 16], [25, 24], [27, 24]], t.d); p.poly([[11, 6], [14, 12], [13, 20], [10, 20]], t.l); p.poly([[21, 6], [22, 20], [19, 20], [18, 12]], t.d);
    p.rect(4, 21, 24, 7, t.c); p.hline(4, 21, 24, t.l); p.rect(4, 26, 24, 2, t.dd); p.rect(6, 23, 3, 2, "#ff5a7a"); p.rect(14, 22, 4, 4, "#5af0ff"); p.set(14, 22, "#ffffff"); p.set(15, 23, "#ffffff"); p.rect(23, 23, 3, 2, "#ff5a7a"); for (const [x, y] of [[3, 8], [11, 5], [21, 5], [29, 8]] as const) p.ball(x, y, 1.8, 1.8, GOLD, GOLD_L, GOLD_D); p.disc(16, 12, 1, GOLD_L);
  },
];
const lens = (p: Pix, pts: number[][], a: Color, b: Color, hi: Color) => { p.poly(pts, a); const ys = pts.map((q) => q[1]), y0 = Math.min(...ys), y1 = Math.max(...ys), m = (y0 + y1) / 2; for (let y = Math.ceil(m); y < y1; y++) for (let x = 0; x < 32; x++) if (p.get(x, y) && inside(pts, x + 0.5, y + 0.5)) p.set(x, y, b); const x0 = Math.min(...pts.map((q) => q[0])); for (let i = 0; i < 4; i++) { const x = x0 + 3 + i, y = m + 1 - i; if (inside(pts, x + 0.5, y + 0.5)) { p.set(x, y, hi); if (inside(pts, x + 1.5, y + 0.5)) p.set(x + 1, y, hi); } } };
const shades: Paint[] = [
  (p, t) => { // aviators
    for (const f of [0, 1]) { const X = (x: number) => (f ? 32 - x : x); lens(p, [[2, 11], [14, 11], [14, 16], [11, 22], [6, 23], [3, 19]].map(([x, y]) => [X(x), y]), t.d, t.c, t.l); p.line(X(2) - f, 10, X(14) - f, 10, GOLD); p.line(X(14) - f, 10, X(14) - f, 16, GOLD); p.line(X(14) - f, 17, X(11) - f, 22, GOLD_D); p.line(X(11) - f, 23, X(6) - f, 23, GOLD_D); p.line(X(2) - f, 11, X(3) - f, 19, GOLD); p.line(X(3) - f, 20, X(6) - f, 23, GOLD_D); }
    p.hline(14, 8, 4, GOLD); p.hline(13, 9, 2, GOLD); p.hline(17, 9, 2, GOLD); p.hline(14, 12, 4, GOLD_L); p.rect(1, 8, 2, 3, GOLD_D); p.rect(29, 8, 2, 3, GOLD_D);
  },
  (p, t) => { // round specs
    for (const x of [8.5, 23.5]) { p.disc(x, 16, 7, STEEL); p.disc(x, 16, 5.6, t.d); p.disc(x, 17.4, 4.2, t.c); p.line(x - 3, 17, x, 13, t.l); p.line(x - 2, 18, x + 1, 14, t.l); for (let a = 0; a < 9; a++) p.set(Math.round(x + Math.cos(0.4 + a * 0.2) * 7 - 0.5), Math.round(16 + Math.sin(0.4 + a * 0.2) * 7 - 0.5), STEEL_D); } p.rect(14, 13, 4, 2, STEEL); p.hline(14, 15, 4, STEEL_D); p.rect(0, 13, 2, 2, STEEL_D); p.rect(30, 13, 2, 2, STEEL_D);
  },
  (p, t) => { // visor
    p.poly([[1, 11], [31, 11], [30, 19], [25, 22], [19, 22], [16, 19], [13, 22], [7, 22], [2, 19]], GLASS); p.poly([[2, 12], [30, 12], [29, 18], [25, 20], [19, 20], [16, 17], [13, 20], [7, 20], [3, 18]], t.d); p.rect(3, 13, 26, 3, t.c); p.rect(5, 13, 10, 1, "#ffffff"); p.rect(17, 13, 4, 1, t.l); p.line(6, 19, 10, 14, t.l); p.line(8, 19, 12, 14, t.l); p.line(21, 19, 25, 14, t.l); p.rect(1, 9, 30, 2, DARK); p.hline(1, 9, 30, STEEL_D); p.rect(0, 10, 2, 7, STEEL); p.rect(30, 10, 2, 7, STEEL_D);
  },
  (p, t) => { // night goggles
    p.rect(0, 14, 32, 5, t.dd); p.hline(0, 14, 32, t.d); p.rect(3, 9, 26, 14, DARK); p.hline(3, 9, 26, STEEL_D); for (const x of [9.5, 22.5]) { p.disc(x, 16, 7.4, STEEL_D); p.disc(x, 16, 6.4, DARK); p.disc(x, 16, 5, t.d); p.disc(x, 16, 3.6, t.c); p.disc(x - 1.2, 14.6, 1.6, "#ffffff"); p.set(Math.round(x + 2), 18, t.l); } p.rect(14, 5, 4, 5, STEEL); p.rect(15, 3, 2, 3, "#ff5a4a"); p.set(15, 3, "#ffffff"); p.vline(17, 5, 5, STEEL_D);
  },
  (p, t) => { // cat eyes
    for (const f of [0, 1]) { const X = (x: number) => (f ? 32 - x : x); p.poly([[0, 7], [6, 10], [15, 12], [15, 18], [12, 22], [6, 22], [3, 18]].map(([x, y]) => [X(x), y]), t.c); p.poly([[5, 12], [13, 14], [13, 17], [11, 20], [7, 20], [5, 17]].map(([x, y]) => [X(x), y]), GLASS); p.line(X(1), 8, X(7), 11, t.l); p.line(X(7), 21, X(12), 21, t.d); p.line(X(7), 18, X(9), 15, "#9fd8ff"); p.set(X(3) - f, 11, "#ffffff"); p.set(X(4) - f, 12, "#ffffff"); } p.rect(14, 13, 4, 2, t.l); p.rect(14, 15, 4, 1, t.d);
  },
  (p, t) => { // monocle
    p.disc(13, 13, 10, GOLD); p.disc(13, 13, 8.4, GOLD_D); p.disc(13, 13, 7.6, t.d); p.disc(12.4, 14, 6, t.c); p.line(8, 14, 13, 8, "#ffffff"); p.line(9, 16, 15, 9, t.l); p.line(10, 17, 16, 10, t.l); for (let a = 0; a < 7; a++) p.set(Math.round(12.5 - Math.cos(0.5 + a * 0.18) * 9.6), Math.round(12.5 - Math.sin(0.5 + a * 0.18) * 9.6), GOLD_L);
    for (const [x, y] of [[21, 20], [23, 22], [24, 24], [24, 26], [22, 28], [20, 29], [18, 28], [27, 26], [28, 28]] as const) { p.set(x, y, GOLD); p.set(x + 1, y, GOLD_D); } p.rect(21, 17, 3, 3, GOLD_L);
  },
];
// The common cut of a jacket seen from the front: body, two arms, neck.
function coat(p: Pix, body: Tones, arm: Tones, long = 28) {
  for (const f of [0, 1]) { const X = (x: number) => (f ? 32 - x : x); p.poly([[9, 5], [4, 8], [1, 21], [2, 25], [7, 25], [10, 13]].map(([x, y]) => [X(x), y]), arm.c); p.line(X(4) - f, 9, X(1) - f, 21, f ? arm.d : arm.l); p.line(X(8) - f, 14, X(7) - f, 23, arm.dd); }
  p.poly([[10, 4], [22, 4], [25, 8], [24, long], [8, long], [7, 8]], body.c); p.poly([[10, 4], [12, 4], [11, long], [8, long], [7, 8]], body.l); p.poly([[22, 5], [25, 8], [24, long], [21, long]], body.d); p.hline(8, long - 1, 16, body.dd);
}
const cream: Tones = { c: CREAM, l: "#ffffff", d: CREAM_D, dd: "#8f7a5a" };
const jacket: Paint[] = [
  (p, t) => { // hoodie
    coat(p, t, t); p.poly([[8, 9], [10, 2], [22, 2], [24, 9], [20, 12], [12, 12]], t.c); p.poly([[8, 9], [10, 2], [13, 2], [11, 10]], t.l); p.poly([[12, 5], [20, 5], [21, 9], [16, 12], [11, 9]], t.dd); p.vline(13, 10, 7, CREAM); p.vline(18, 10, 6, CREAM); p.set(13, 17, GOLD); p.set(18, 16, GOLD);
    p.poly([[11, 19], [21, 19], [23, 25], [9, 25]], t.d); p.line(11, 19, 21, 19, t.l); p.rect(8, 26, 16, 2, t.dd); p.rect(1, 23, 6, 2, t.dd); p.rect(25, 23, 6, 2, t.dd);
  },
  (p, t) => { // bomber
    coat(p, t, t, 26); p.rect(8, 25, 16, 3, t.dd); for (let x = 9; x < 24; x += 2) p.vline(x, 25, 3, "#ff9a3a"); p.rect(1, 23, 6, 3, t.dd); p.rect(25, 23, 6, 3, t.dd); p.rect(10, 3, 12, 4, t.dd); p.rect(12, 3, 8, 3, "#ff9a3a"); p.rect(15, 6, 2, 19, STEEL); p.vline(16, 6, 19, STEEL_D); p.line(10, 18, 12, 22, t.dd); p.line(21, 18, 19, 22, t.dd); p.rect(26, 12, 3, 4, t.dd); p.vline(27, 12, 3, "#ff9a3a");
  },
  (p, t) => { // tux
    const k: Tones = { c: "#34314c", l: "#5a5680", d: "#232036", dd: "#14121f" }; coat(p, k, k); p.poly([[11, 3], [21, 3], [19, 18], [16, 22], [13, 18]], "#ffffff"); p.poly([[17, 9], [21, 3], [19, 18], [16, 22]], "#cfd6ea"); p.poly([[8, 5], [11, 3], [13, 12], [16, 22], [14, 23], [8, 13]], t.c); p.poly([[24, 5], [21, 3], [19, 12], [16, 22], [18, 23], [24, 13]], t.d); p.line(8, 6, 8, 12, t.l); p.line(9, 14, 13, 21, t.dd); p.vline(16, 22, 6, k.dd);
    p.poly([[11, 4], [16, 7], [11, 10]], "#ff5a6a"); p.poly([[21, 4], [16, 7], [21, 10]], "#c8344a"); p.rect(15, 6, 2, 3, "#ffc0c0"); dots(p, INK, [16, 12], [16, 15], [16, 18]); p.rect(20, 14, 4, 1, "#ffffff"); p.set(21, 13, "#ffffff"); dots(p, GOLD, [14, 25], [18, 25]); p.rect(1, 23, 6, 1, "#ffffff"); p.rect(25, 23, 6, 1, "#cfd6ea");
  },
  (p, t) => { // raincoat
    coat(p, t, t, 30); p.poly([[8, 9], [11, 2], [21, 2], [24, 9], [20, 11], [12, 11]], t.c); p.poly([[8, 9], [11, 2], [14, 2], [12, 9]], t.l); p.poly([[13, 4], [19, 4], [20, 8], [16, 10], [12, 8]], t.dd); p.vline(16, 10, 20, t.dd); for (const y of [13, 18, 23]) { p.rect(13, y, 6, 2, CREAM); p.set(13, y, "#ffffff"); p.set(18, y + 1, CREAM_D); } p.rect(9, 21, 4, 4, t.d); p.rect(20, 21, 4, 4, t.dd); p.line(10, 12, 10, 18, "#ffffff"); dots(p, "#ffffff", [3, 14], [3, 15], [2, 18]); p.rect(1, 23, 6, 2, t.d); p.rect(25, 23, 6, 2, t.dd);
  },
  (p, t) => { // varsity
    coat(p, t, cream, 26); p.rect(8, 25, 16, 3, t.dd); p.hline(8, 26, 16, CREAM); p.rect(1, 23, 6, 3, t.dd); p.hline(1, 24, 6, CREAM); p.rect(25, 23, 6, 3, t.dd); p.hline(25, 24, 6, CREAM); p.rect(10, 3, 12, 3, t.dd); p.hline(10, 4, 12, CREAM); p.vline(16, 6, 19, t.dd); dots(p, GOLD, [17, 9], [17, 13], [17, 17], [17, 21]);
    p.rect(10, 9, 5, 7, CREAM); for (const [x, y, w] of [[11, 10, 3], [11, 12, 3], [11, 14, 3]] as const) p.hline(x, y, w, t.dd); p.set(11, 11, t.dd); p.set(13, 13, t.dd); p.rect(20, 18, 2, 4, t.dd);
  },
  (p, t) => { // puffer
    for (const f of [0, 1]) for (let i = 3; i >= 0; i--) { const x = f ? 26.4 + i * 0.5 : 5.6 - i * 0.5, y = 9.4 + i * 4.6; p.ellipse(x, y + 0.6, 4, 3, t.dd); p.ellipse(x, y, 4, 2.6, f ? t.d : t.c); p.rect(Math.round(x - 2), Math.round(y - 2), f ? 3 : 4, 1, f ? t.c : t.l); }
    for (let i = 4; i >= 0; i--) { const y = 6 + i * 4.6; p.rect(7, Math.round(y), 18, 5, t.dd); p.rect(7, Math.round(y), 18, 4, t.c); p.rect(8, Math.round(y), 9, 1, t.l); p.rect(8, Math.round(y) + 1, 3, 1, t.l); p.rect(21, Math.round(y) + 1, 4, 3, t.d); }
    p.rect(10, 2, 12, 5, t.d); p.rect(10, 2, 12, 2, t.l); p.rect(10, 6, 12, 1, t.dd); p.vline(16, 3, 26, "#ffffff"); p.vline(17, 3, 26, t.dd); p.rect(20, 12, 3, 2, "#ffffff"); p.rect(8, 28, 16, 2, t.dd);
  },
];
const sole = (p: Pix, y: number, h: number, c: Color, d: Color, x = 2, w = 28) => { p.rect(x, y, w, h, c); p.hline(x, y + h - 1, w, d); };
const kicks: Paint[] = [
  (p, t) => { // high-tops
    p.poly([[5, 3], [16, 3], [17, 13], [25, 17], [29, 21], [29, 25], [4, 25], [5, 14]], t.c); p.poly([[5, 3], [8, 3], [8, 24], [4, 24], [5, 14]], t.d); p.poly([[24, 17], [29, 21], [29, 25], [22, 25]], CREAM); p.line(24, 17, 28, 20, "#ffffff"); p.rect(4, 3, 13, 2, t.dd); for (const [x, y] of [[13, 7], [13, 10], [15, 13], [18, 15], [21, 17]] as const) { p.hline(x, y, 4, "#ffffff"); p.set(x + 3, y + 1, CREAM_D); }
    p.disc(9.5, 11.5, 3.4, "#ffffff"); p.poly([[9.5, 8.6], [10.6, 11], [12.4, 11.4], [11, 13], [11.4, 14.6], [9.5, 13.6], [7.6, 14.6], [8, 13], [6.6, 11.4], [8.4, 11]], t.d); sole(p, 25, 4, "#ffffff", CREAM_D, 3, 27); p.hline(3, 26, 27, "#ff5a5a");
  },
  (p, t) => { // slides
    p.poly([[2, 20], [8, 18], [30, 20], [30, 26], [2, 26]], CREAM_D); p.poly([[2, 20], [8, 18], [30, 20], [29, 22], [3, 22]], CREAM); p.rect(2, 24, 28, 3, "#5a4a5e"); p.hline(2, 24, 28, "#8a7690"); p.poly([[11, 20], [13, 10], [21, 9], [27, 14], [28, 21], [24, 22], [15, 22]], t.c); p.poly([[11, 20], [13, 10], [21, 9], [22, 11], [15, 13], [14, 21]], t.l); p.poly([[25, 14], [28, 21], [24, 22], [23, 15]], t.d); p.rect(17, 14, 6, 5, "#ffffff"); p.rect(18, 15, 1, 3, t.dd); p.rect(20, 15, 1, 3, t.dd); p.hline(18, 16, 4, t.dd);
  },
  (p, t) => { // runners
    p.poly([[3, 9], [9, 8], [12, 12], [18, 12], [28, 19], [30, 23], [3, 23]], t.c); p.poly([[3, 9], [9, 8], [10, 11], [5, 14], [4, 22], [3, 22]], t.d); p.poly([[10, 11], [18, 12], [23, 16], [14, 16]], t.l); p.poly([[23, 17], [28, 19], [30, 23], [22, 23]], CREAM); for (const [x, y] of [[13, 11], [16, 12], [19, 14]] as const) { p.line(x, y + 2, x + 3, y, "#ffffff"); }
    p.poly([[6, 21], [10, 17], [21, 21], [14, 21], [10, 20]], "#ffffff"); p.poly([[1, 23], [31, 23], [31, 25], [28, 28], [4, 28], [1, 26]], "#ffffff"); p.poly([[1, 25], [14, 25], [18, 28], [4, 28], [1, 26]], "#ff7a4a"); p.hline(4, 28, 25, CREAM_D); p.rect(3, 8, 6, 2, t.dd);
  },
  (p, t) => { // boots
    const B: Tones = { c: "#7a4a30", l: "#b07850", d: "#52301f", dd: "#2f1a14" }; p.poly([[6, 2], [18, 2], [18, 14], [27, 18], [30, 22], [30, 25], [5, 25], [6, 14]], B.c); p.poly([[6, 2], [9, 2], [9, 24], [5, 24]], B.d); p.poly([[24, 17], [27, 18], [30, 22], [30, 25], [22, 25]], B.l); p.rect(5, 2, 14, 4, t.c); p.hline(5, 2, 14, t.l); p.hline(5, 5, 14, t.d);
    for (const y of [8, 11, 14]) { p.line(13, y + 1, 18, y, t.c); p.set(12, y + 1, GOLD); p.set(18, y, GOLD); } p.line(19, 16, 22, 18, t.c); sole(p, 25, 4, B.dd, "#14101a", 4, 27); for (let x = 5; x < 30; x += 4) p.rect(x, 27, 2, 2, "#14101a"); p.rect(4, 25, 27, 1, "#c89a5a"); p.rect(6, 15, 4, 5, t.d);
  },
  (p, t) => { // skate shoes
    p.poly([[3, 10], [11, 9], [14, 13], [21, 14], [28, 18], [30, 21], [30, 24], [3, 24]], t.c); p.poly([[3, 10], [6, 10], [6, 23], [3, 23]], t.d); p.poly([[11, 10], [14, 13], [21, 14], [18, 17], [12, 15]], t.l); for (const [x, y] of [[13, 12], [16, 13], [19, 14]] as const) p.line(x - 1, y + 3, x + 2, y, "#ffffff"); for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) p.rect(7 + i * 3, 18 + j * 2, 2, 2, (i + j) % 2 ? "#ffffff" : t.dd); p.poly([[24, 17], [28, 18], [30, 21], [30, 24], [23, 24]], t.d); p.rect(3, 9, 8, 2, t.dd); sole(p, 24, 5, "#e0a060", "#8a5428", 2, 29); p.hline(2, 24, 29, "#ffd090");
  },
  (p, t) => { // platforms
    p.poly([[5, 4], [14, 4], [16, 9], [24, 11], [28, 14], [28, 17], [5, 17]], t.c); p.poly([[5, 4], [8, 4], [8, 16], [5, 16]], t.d); p.poly([[14, 6], [16, 9], [24, 11], [20, 13], [13, 11]], t.l); p.rect(9, 9, 6, 2, GOLD); p.set(9, 9, GOLD_L); for (const [y, c] of [[17, "#ffffff"], [19, "#ff6aa8"], [21, "#ffd25c"], [23, "#5af0c8"], [25, "#6ab4ff"], [27, "#c39bff"]] as const) p.rect(4, y, 25, 2, c); p.rect(4, 28, 25, 1, "#6a4aa8"); p.vline(28, 17, 12, "#4a3a78"); p.vline(4, 17, 12, "#ffffff"); p.rect(15, 26, 6, 3, INK); p.hline(16, 25, 4, INK);
  },
];
const charm: Paint[] = [
  (p, t) => { // lucky coin
    p.disc(16, 16, 13.4, t.dd); p.disc(15.4, 15.4, 12.8, t.c); p.disc(15.4, 15.4, 10.6, t.d); p.disc(15.8, 15.8, 10, t.c); for (let a = 0; a < 12; a++) p.set(Math.round(15 + Math.cos(2.5 + a * 0.16) * 12), Math.round(15 + Math.sin(2.5 + a * 0.16) * 12), "#ffffff");
    p.poly([[8, 7], [13, 11], [19, 11], [24, 7], [24, 18], [20, 23], [12, 23], [8, 18]], t.l); p.poly([[19, 11], [24, 7], [24, 18], [20, 23], [17, 23], [21, 17]], t.d); p.rect(10, 10, 2, 2, "#ff8aa8"); p.rect(20, 10, 2, 2, "#ff8aa8"); p.rect(11, 14, 3, 3, t.dd); p.rect(18, 14, 3, 3, t.dd); p.set(11, 14, "#ffffff"); p.set(18, 14, "#ffffff"); p.rect(15, 18, 2, 1, "#ff5a7a"); p.set(14, 20, t.dd); p.set(17, 20, t.dd); p.rect(15, 19, 2, 1, t.dd); p.hline(5, 17, 3, t.l); p.hline(24, 17, 3, t.l); p.hline(5, 19, 3, t.l); p.hline(24, 19, 3, t.l);
  },
  (p, t) => { // rubber duck
    p.ball(15, 21, 12, 7.4, t.c, t.l, t.d); p.poly([[3, 14], [8, 17], [6, 22], [3, 19]], t.c); p.ball(20, 11, 7, 7, t.c, t.l, t.d); p.poly([[26, 10], [31, 11], [31, 13], [26, 15]], "#ff8a3a"); p.hline(27, 12, 4, "#b8481a"); p.rect(21, 8, 3, 4, INK); p.set(21, 8, "#ffffff"); p.set(22, 9, "#ffffff"); p.poly([[9, 18], [18, 18], [16, 23], [11, 23]], t.d); p.line(9, 18, 17, 18, t.l); p.set(24, 14, "#ff9ab8"); p.rect(13, 16, 14, 2, "#ff5a6a"); p.rect(19, 17, 3, 3, GOLD);
  },
  (p, t) => { // fish bone
    p.line(4, 26, 24, 9, CREAM, 2); for (const [x, y] of [[9, 21], [13, 18], [17, 15]] as const) { p.line(x - 3, y - 5, x, y, "#ffffff", 2); p.line(x + 1, y + 1, x + 5, y + 5, CREAM_D, 2); } p.poly([[2, 21], [6, 24], [9, 29], [3, 29]], CREAM); p.poly([[20, 6], [26, 3], [30, 7], [28, 13], [22, 13]], CREAM); p.line(21, 6, 26, 3, "#ffffff"); p.rect(24, 7, 3, 3, INK); p.set(24, 7, t.l); p.line(27, 12, 30, 9, CREAM_D);
    for (let a = 0; a < 26; a++) { const q = a * 0.242, x = 9 + Math.cos(q) * 6, y = 8 + Math.sin(q) * 5; p.rect(Math.round(x) - 1, Math.round(y) - 1, 2, 2, Math.sin(q) + Math.cos(q) < -0.3 ? t.l : Math.sin(q) > 0.5 ? t.d : t.c); }
  },
  (p, t) => { // dice
    const die = (x: number, y: number, a: [number, number][], b: [number, number][]) => { p.poly([[x, y + 4], [x + 8, y], [x + 16, y + 4], [x + 8, y + 8]], t.l); p.poly([[x, y + 4], [x + 8, y + 8], [x + 8, y + 18], [x, y + 13]], t.c); p.poly([[x + 16, y + 4], [x + 8, y + 8], [x + 8, y + 18], [x + 16, y + 13]], t.d); for (const [i, j] of a) p.rect(x + i, y + j, 2, 2, "#ffffff"); for (const [i, j] of b) p.rect(x + i, y + j, 2, 2, "#ffffff"); p.rect(x + 7, y + 3, 2, 2, INK); };
    die(14, 12, [[2, 8], [5, 13]], [[10, 9], [13, 11], [11, 13]]); die(1, 1, [[2, 7], [5, 9], [2, 11], [5, 14]], [[11, 10]]);
  },
  (p, t) => { // bell collar
    p.ellipse(16, 11, 14, 8, t.c); hole(p, 16, 9, 11.4, 5.4); for (const [x, y] of [[4, 12], [8, 15], [24, 15], [28, 12]] as const) { p.set(x, y, "#ffffff"); p.set(x + 1, y, STEEL_D); } for (let x = 5; x < 27; x++) for (let y = 14; y < 20; y++) if (p.solid(x, y) && !p.solid(x, y + 1)) p.set(x, y, t.dd); p.hline(9, 3, 14, t.d);
    p.rect(14, 17, 4, 3, STEEL); p.ball(16, 24, 6, 6, GOLD, GOLD_L, GOLD_D); p.hline(10, 24, 12, GOLD_D); p.hline(10, 25, 12, GOLD_L); p.rect(15, 27, 2, 3, INK); p.disc(16, 27.4, 1.2, INK);
  },
  (p, t) => { // four leaf
    p.line(16, 16, 22, 30, t.dd, 2); p.line(17, 17, 23, 30, t.d); const leaf = (x: number, y: number, a: Color, b: Color) => { p.disc(x - 3, y, 4, a); p.disc(x + 3, y, 4, a); p.disc(x, y - 3, 4, a); p.disc(x, y + 3, 4, a); p.set(Math.round(x - 3), Math.round(y - 3), b); p.set(Math.round(x - 2), Math.round(y - 3), b); p.set(Math.round(x - 4), Math.round(y - 2), b); };
    leaf(9, 9.5, t.c, "#ffffff"); leaf(22.5, 9.5, t.c, t.l); leaf(9, 22, t.c, t.l); leaf(22.5, 22, mix(t.c, t.d, 0.5), t.l); for (const [x0, y0, x1, y1] of [[15, 15, 9, 9], [16, 15, 22, 9], [15, 16, 9, 22], [16, 16, 22, 22]] as const) p.line(x0, y0, x1, y1, t.dd); p.disc(16, 16, 1.6, t.l);
  },
];
const gadget: Paint[] = [
  (p, t) => { // walkman
    p.rect(3, 6, 26, 22, t.c); p.hline(3, 6, 26, t.l); p.vline(3, 6, 22, t.l); p.rect(27, 7, 2, 21, t.d); p.rect(3, 26, 26, 2, t.dd); p.rect(7, 9, 19, 12, GLASS); p.rect(8, 10, 17, 10, "#e8dcc0"); p.rect(8, 10, 17, 3, "#ff7a4a"); p.rect(10, 11, 9, 1, "#ffffff"); p.rect(10, 14, 13, 5, DARK); for (const x of [12.5, 20.5]) { p.disc(x, 16.5, 2, "#ffffff"); p.disc(x, 16.5, 0.6, INK); } for (const [x, c] of [[7, "#ff5a5a"], [12, STEEL], [17, STEEL], [22, STEEL]] as const) p.rect(x, 23, 4, 2, c); p.rect(8, 3, 4, 3, STEEL_D); p.rect(14, 4, 8, 2, STEEL);
    p.set(29, 11, "#ff9a4a"); p.rect(29, 12, 2, 9, "#5a5670"); p.ball(30, 23, 2, 2.4, "#ff9a4a", "#ffe0b0", "#b8481a");
  },
  (p, t) => { // polaroid
    p.rect(3, 8, 26, 14, CREAM); p.hline(3, 8, 26, "#ffffff"); p.rect(2, 20, 28, 5, t.c); p.hline(2, 20, 28, t.l); p.hline(2, 24, 28, t.dd); p.rect(6, 4, 9, 4, DARK); p.rect(7, 5, 7, 2, "#fff6c0"); p.rect(20, 5, 6, 3, DARK); p.rect(21, 6, 3, 1, "#7ad8ff"); p.disc(16, 14.4, 6.2, DARK); p.disc(16, 14.4, 4.8, STEEL_D); p.disc(16, 14.4, 3.8, GLASS); p.disc(16.4, 15, 2.2, t.d); p.rect(14, 12, 2, 2, "#ffffff"); for (const [i, c] of ["#ff5a5a", "#ffb04a", "#fff07a", "#6ae08a", "#5ab4ff"].entries()) p.vline(4 + i, 9, 11, c); p.rect(25, 11, 3, 3, "#ff5a5a"); p.set(25, 11, "#ffc0b0");
    p.rect(8, 25, 16, 5, "#ffffff"); p.rect(10, 25, 12, 4, "#4a5aa8"); p.disc(18, 26.4, 1.2, "#fff6c0"); p.rect(10, 27, 12, 2, "#2a2f66");
  },
  (p, t) => { // pager
    p.rect(3, 8, 26, 17, t.c); p.hline(3, 8, 26, t.l); p.vline(3, 8, 17, t.l); p.rect(27, 9, 2, 16, t.d); p.rect(3, 23, 26, 2, t.dd); p.rect(6, 11, 20, 7, INK); p.rect(7, 12, 18, 5, "#9fe86a"); p.hline(7, 12, 18, "#d8ffb0"); for (const [x, on] of [[9, 1], [13, 3], [17, 1], [21, 3]] as const) { p.vline(x + (on === 1 ? 1 : 2), 13, 3, "#1f3a1a"); if (on === 3) { p.hline(x, 13, 2, "#1f3a1a"); p.hline(x, 14, 2, "#3f6a2a"); p.hline(x, 15, 2, "#1f3a1a"); } } p.rect(7, 20, 4, 2, "#ffffff"); p.rect(13, 20, 4, 2, "#ffffff"); p.disc(23, 21, 1.6, "#ff5a5a"); p.rect(8, 5, 16, 3, STEEL_D); p.hline(8, 5, 16, STEEL);
    p.line(28, 4, 30, 2, GOLD); p.line(29, 6, 31, 6, GOLD); p.line(25, 3, 25, 1, GOLD);
  },
  (p, t) => { // lighter
    p.rect(8, 16, 14, 14, t.c); p.vline(8, 16, 14, t.l); p.vline(9, 16, 14, t.l); p.rect(19, 16, 3, 14, t.d); p.rect(8, 28, 14, 2, t.dd); p.hline(8, 16, 14, "#ffffff"); p.rect(10, 11, 9, 5, STEEL); p.rect(12, 12, 1, 3, STEEL_D); p.rect(15, 12, 1, 3, STEEL_D); p.poly([[22, 16], [22, 13], [29, 8], [31, 11], [31, 17]], t.d); p.line(23, 13, 29, 9, t.l); p.rect(12, 19, 5, 6, t.dd); p.poly([[14.5, 18.5], [17, 22], [14.5, 25.5], [12, 22]], GOLD);
    p.poly([[14, 0], [18, 5], [18, 9], [15, 11], [12, 11], [10, 8], [11, 5]], "#ff7a3a"); p.poly([[14, 3], [17, 7], [15, 11], [12, 11], [11, 8]], "#ffc84a"); p.poly([[14, 6], [15, 9], [14, 11], [12, 10]], "#fff8d0");
  },
  (p, t) => { // spray nozzle
    p.rect(8, 13, 14, 17, t.c); p.rect(8, 13, 3, 17, t.l); p.rect(19, 13, 3, 17, t.d); p.rect(8, 28, 14, 2, STEEL_D); p.poly([[8, 13], [11, 9], [19, 9], [22, 13]], STEEL); p.line(9, 12, 11, 10, "#ffffff"); p.rect(12, 5, 6, 4, "#ffffff"); p.rect(12, 8, 6, 1, STEEL_D); p.rect(17, 6, 2, 1, INK); p.rect(8, 17, 14, 7, CREAM); p.disc(15, 20.5, 2.6, t.d); p.poly([[13, 21], [17, 21], [15, 26]], t.d); p.vline(20, 18, 5, t.d);
    for (const [x, y, r] of [[23, 6, 1.4], [26, 5, 2], [28.6, 8, 2]] as const) p.disc(x, y, r, t.l); dots(p, t.c, [24, 3], [27, 1], [30, 3], [25, 9], [29, 12], [30, 6], [22, 9]);
  },
  (p, t) => { // pocket radio
    p.line(25, 8, 30, 0, STEEL); p.line(26, 8, 31, 1, STEEL_D); p.set(30, 0, "#ff5a5a"); p.rect(3, 8, 26, 20, t.c); p.hline(3, 8, 26, t.l); p.vline(3, 8, 20, t.l); p.rect(27, 9, 2, 19, t.d); p.rect(3, 26, 26, 2, t.dd); p.disc(11, 18, 6.6, t.dd); p.disc(11, 18, 5.6, DARK); for (let y = 13; y < 24; y += 2) for (let x = 6; x < 17; x += 2) if ((x - 11) ** 2 + (y - 18) ** 2 < 26) p.set(x, y, STEEL_D); p.disc(11, 18, 1.8, t.c); p.rect(18, 11, 9, 5, "#fff0c0"); p.hline(18, 15, 9, "#c8a860"); for (let x = 19; x < 27; x += 2) p.vline(x, 11, 2, "#7a5a2a"); p.vline(23, 11, 5, "#ff3a3a"); p.disc(20.5, 21.5, 2.4, STEEL); p.set(20, 20, INK); p.disc(25, 21.5, 1.8, STEEL_D); p.set(25, 21, INK);
  },
];
function wipe(p: Pix, x: number, y: number, w: number, h: number) { for (let j = Math.max(0, y); j < Math.min(p.h, y + h); j++) p.data.fill(0, j * p.w + Math.max(0, x), j * p.w + Math.min(p.w, x + w)); }
function hole(p: Pix, cx: number, cy: number, rx: number, ry: number) { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (((x + 0.5 - cx) / rx) ** 2 + ((y + 0.5 - cy) / ry) ** 2 <= 1) p.data[y * p.w + x] = 0; }
function inside(pts: number[][], x: number, y: number) { let on = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const [ax, ay] = pts[i], [bx, by] = pts[j]; if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on; } return on; }

const ART: Record<Slot, Paint[]> = { hat, shades, jacket, kicks, charm, gadget };
const KEYS: Record<Slot, string[]> = {
  hat: ["snapback", "beanie", "bucket-hat", "trucker-cap", "bandana", "crown"], shades: ["aviators", "round-specs", "visor", "night-goggles", "cat-eyes", "monocle"], jacket: ["hoodie", "bomber", "tux-jacket", "raincoat", "varsity", "puffer"],
  kicks: ["high-tops", "slides", "runners", "boots", "skate-shoes", "platforms"], charm: ["lucky-coin", "rubber-duck", "fish-bone", "dice", "bell-collar", "four-leaf"], gadget: ["walkman", "polaroid", "pager", "lighter", "spray-nozzle", "pocket-radio"],
};
for (const s of Object.keys(ART) as Slot[]) { ART[s].push(TOLL_ART[s]); KEYS[s].push(TOLL_KEY(s)); } // Tollwork, the seventh of each
const done = new Map<string, HTMLCanvasElement>(), urls = new Map<string, string>(), feet = new Map<string, number>();
/** The picture of a piece of gear. `tone` paints it in one flat colour, for empty hooks and gaps. */
export function gearSprite(slot: Slot, kind: number, rarity: Rarity, tone?: Color): HTMLCanvasElement {
  const key = `${slot}${kind}${tone ?? rarity}`, hit = done.get(key); if (hit) return hit;
  const p = new Pix(ITEM_PX, ITEM_PX); ART[slot][kind](p, tones(RARITY_COLOR[rarity]));
  if (tone) p.silhouette(tone); else p.outline(INK);
  const c = p.canvas(); done.set(key, c); return c;
}
export const kindOf = (i: Pick<Item, "slot" | "defId">) => Math.max(0, KEYS[i.slot].indexOf(i.defId.split(".")[1]));
export const itemSprite = (i: Pick<Item, "slot" | "defId" | "rarity">) => gearSprite(i.slot, kindOf(i), i.rarity);
export function itemPicture(i: Pick<Item, "slot" | "defId" | "rarity">): string { const key = `${i.slot}${kindOf(i)}${i.rarity}`; let u = urls.get(key); if (!u) urls.set(key, (u = itemSprite(i).toDataURL())); return u; }
/** Empty rows under the picture, so that a thing can stand on a table. */
export function itemFoot(i: Pick<Item, "slot" | "defId" | "rarity">): number { const key = `${i.slot}${kindOf(i)}`; let n = feet.get(key); if (n === undefined) { const c = itemSprite(i), d = c.getContext("2d")!.getImageData(0, 0, ITEM_PX, ITEM_PX).data; n = 0; while (n < ITEM_PX - 1 && !d.subarray((ITEM_PX - 1 - n) * ITEM_PX * 4, (ITEM_PX - n) * ITEM_PX * 4).some((v) => v)) n++; feet.set(key, n); } return n; }
/** The outline of what belongs on an empty hook. */
export function slotShape(slot: Slot, tone = "#5a5684"): string { const key = `${slot}~${tone}`; let u = urls.get(key); if (!u) urls.set(key, (u = gearSprite(slot, 0, "common", tone).toDataURL())); return u; }

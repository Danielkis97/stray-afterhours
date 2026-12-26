// The signs of the eight odd nights (data/oddnights): one enamel plate each with a picture that says the rule. Dark until the
// night has been mastered, then its tubes burn. Whole pixels, light from the upper left.
import { LAWS, type LawId } from "../data/oddnights";
import { darken, mix, Pix } from "./pixel";
import { text } from "./font";
import { art, type Art } from "./questart";
import { lit, ramp } from "./diveart";

type Tones = { a: string; b: string; c: string; d: string; w: string };
const heart = (p: Pix, x: number, y: number, t: Tones, full = true) => { const M = [".aa.bb.", "aabbbbb", "aabbbbc", "abbbbbc", ".bbbbc.", "..bbc..", "...c..."]; M.forEach((r, j) => { for (let i = 0; i < 7; i++) { const k = r[i]; if (k !== ".") p.set(x + i, y + j, full ? (k === "a" ? t.a : k === "b" ? t.b : t.c) : t.d); } }); if (full) p.set(x + 1, y + 1, t.w); };
const DRAW: Record<LawId, (p: Pix, t: Tones) => void> = {
  dark: (p, t) => { p.disc(16, 13, 7, t.b); p.disc(14, 11, 4, t.a); p.set(12, 9, t.w); p.set(13, 8, t.w); p.rect(13, 19, 7, 2, t.c); for (const y of [21, 23, 25]) { p.hline(13, y, 7, t.a); p.hline(13, y + 1, 7, t.d); } p.hline(15, 27, 3, t.d); p.line(14, 18, 15, 12, t.d); p.line(18, 18, 17, 12, t.d); p.hline(15, 12, 3, t.d); p.line(6, 26, 26, 5, t.d, 3); p.line(6, 26, 26, 5, t.w); },
  dash: (p, t) => { p.poly([[13, 12], [26, 12], [24, 27], [15, 27]], t.b); p.poly([[13, 12], [16, 12], [17, 27], [15, 27]], t.a); p.hline(13, 12, 14, t.w); p.line(16, 12, 17, 7, t.c); p.line(23, 12, 22, 7, t.c); p.hline(17, 7, 6, t.c); p.ellipse(20, 20, 3, 4, t.w); p.set(21, 22, t.a); for (const [x, y, l] of [[4, 13, 7], [2, 17, 8], [5, 21, 7], [3, 25, 9]] as const) { p.hline(x, y, l, t.a); p.hline(x + 2, y + 1, l - 3, t.c); } },
  lives: (p, t) => { heart(p, 4, 6, t); heart(p, 20, 6, t); heart(p, 12, 11, t); text(p, "X3", 11, 21, t.w); },
  staff: (p, t) => { p.poly([[3, 20], [28, 20], [31, 26], [0, 26]], t.c); p.hline(3, 20, 26, t.a); for (const [x, k] of [[5, 0], [14, 1], [23, 0]] as const) { p.rect(x, 13, 5, 7, k ? t.b : t.c); p.disc(x + 2, 10, 2.6, k ? t.a : t.b); p.set(x, 7 - k, t.w); p.set(x + 2, 6 - k, t.w); p.set(x + 4, 7 - k, t.w); p.hline(x, 8 - k, 5, t.a); p.set(x + 1, 10, t.d); p.set(x + 3, 10, t.d); } p.rect(10, 22, 4, 2, t.w); p.rect(19, 23, 4, 2, t.w); },
  fast: (p, t) => { p.disc(17, 16, 11, t.c); p.disc(17, 16, 9, t.w); p.disc(17, 16, 8, t.a); for (let i = 0; i < 12; i++) p.set(17 + Math.round(Math.cos(i * 0.5236) * 7), 16 + Math.round(Math.sin(i * 0.5236) * 7), t.d); p.line(17, 16, 22, 11, t.d, 2); p.line(17, 16, 13, 14, t.d, 2); p.rect(16, 15, 3, 3, t.c); p.rect(15, 2, 5, 3, t.b); for (const [x, y, l] of [[0, 9, 5], [1, 15, 4], [0, 21, 5]] as const) p.hline(x, y, l, t.b); },
  hand: (p, t) => { const card = (x: number, s: number, c: string) => { for (let y = 0; y < 17; y++) p.hline(Math.round(x + ((16 - y) * s) / 9), 7 + y + (s ? 2 : 0), 10, y === 0 || y === 16 ? t.d : c); for (let y = 1; y < 16; y++) { const q = Math.round(x + ((16 - y) * s) / 9); p.set(q, 7 + y + (s ? 2 : 0), t.d); p.set(q + 9, 7 + y + (s ? 2 : 0), t.d); } }; card(6, -3, t.c); card(16, 3, t.b); card(11, 0, t.w); p.poly([[16, 11], [19, 15], [16, 20], [13, 15]], t.b); p.set(15, 14, t.a); p.rect(10, 24, 13, 4, t.a); p.hline(10, 24, 13, t.w); p.disc(16, 25, 2.4, t.c); },
  gold: (p, t) => { p.ellipse(15, 18, 9, 6, t.b); p.ellipse(13, 16, 6, 3, t.a); p.disc(23, 15, 4, t.b); p.disc(21, 10, 2.6, t.a); p.set(21, 10, t.c); p.disc(26, 11, 2, t.a); p.set(24, 14, t.d); p.set(27, 16, t.d); p.line(6, 19, 2, 13, t.c); p.line(2, 13, 4, 9, t.c); p.rect(10, 23, 3, 3, t.c); p.rect(18, 23, 3, 3, t.c); p.set(11, 14, t.w); p.set(10, 15, t.w); p.disc(8, 26, 2.6, t.w); p.set(8, 26, t.c); p.disc(26, 25, 2.6, t.w); p.set(26, 25, t.c); },
  rivals: (p, t) => { for (const s of [-1, 1]) { const X = (x: number) => 16 + s * x, col = s < 0 ? t.b : t.a; p.poly([[X(1), 11], [X(8), 9], [X(10), 12], [X(10), 18], [X(8), 20], [X(1), 19]], col); p.poly([[X(10), 12], [X(15), 11], [X(15), 20], [X(10), 18]], s < 0 ? t.c : t.b); for (const y of [12, 14, 17]) p.line(X(2), y, X(6), y, t.d); } p.line(16, 3, 16, 7, t.w); p.line(10, 4, 12, 8, t.w); p.line(22, 4, 20, 8, t.w); p.line(16, 23, 16, 27, t.w); p.line(11, 26, 13, 22, t.w); p.line(21, 26, 19, 22, t.w); },
};
/** The plate, 40 by 38. `lit`: mastered, its tubes burn. */
export const oddSign = (id: LawId, lit: boolean): Art => art(`odd${id}${lit}`, 40, 38, (p) => {
  const c = LAWS[id].color, t: Tones = lit ? { a: mix(c, "#ffffff", 0.45), b: c, c: darken(c, 0.4), d: "#140e22", w: "#fffdf0" } : { a: "#77738f", b: "#5a5674", c: "#423f5a", d: "#1a1728", w: "#9b97b2" };
  p.rect(1, 0, 38, 37, "#0c0816"); p.rect(0, 1, 40, 35, "#0c0816"); p.rect(1, 1, 38, 35, lit ? darken(c, 0.55) : "#33304a"); p.rect(3, 3, 34, 31, lit ? "#1a1430" : "#211d33"); p.hline(2, 1, 36, lit ? mix(c, "#ffffff", 0.3) : "#57536e"); p.vline(1, 2, 33, lit ? c : "#4a4662"); p.hline(2, 35, 36, "#0c0816");
  for (const [x, y] of [[2, 2], [37, 2], [2, 34], [37, 34]]) p.set(x, y, lit ? "#fff6d8" : "#8a86a4");
  const q = new Pix(33, 30); DRAW[id](q, t); q.outline("#0c0816"); for (let y = 0; y < 30; y++) for (let x = 0; x < 33; x++) { const v = q.get(x, y); if (v) p.data[(y + 3) * p.w + x + 4] = v; }
}, 20, 37, false);
const urls = new Map<string, string>();
export const oddUrl = (id: LawId, lit: boolean) => { const k = `${id}${lit}`; let u = urls.get(k); if (!u) urls.set(k, (u = oddSign(id, lit).img.toDataURL())); return u; };
/** The board they hang on: two posts, planks, a little roof with a lamp under it. Foot in the middle at the bottom. */
export const oddFrame = () => lit("oddframe", 196, 128, 98, 122, (g) => {
  const wood = g.mat(ramp("#7a4e34", "#140a0c", "#f0b478", 0.84, 0.5), 1), dark = g.mat(ramp("#4a3028", "#0e080c", "#b07a54", 0.84, 0.5), 1), tin = g.mat(ramp("#4a5a8a", "#0c1024", "#c8d8ff", 0.84, 0.56), 3), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5);
  for (const s of [-1, 1]) { g.begin(1); g.slab([[s * 78 - 5, 0], [s * 78 + 5, 0], [s * 78 + 5, -108], [s * 78 - 5, -108]], wood, 2); g.begin(1.4); g.slab([[s * 78 - 8, 1], [s * 78 + 8, 1], [s * 78 + 7, -6], [s * 78 - 7, -6]], dark, 1.6); }
  for (let i = 0; i < 6; i++) { g.begin(2 + i * 0.05); g.slab([[-88, -22 - i * 14], [88, -22 - i * 14], [88, -35 - i * 14], [-88, -35 - i * 14]], i % 2 ? dark : wood, 1.4); }
  g.begin(4); g.slab([[-98, -104], [98, -104], [90, -114], [-90, -114]], tin, 2); g.begin(4.4); g.slab([[-90, -113], [90, -113], [82, -118], [-82, -118]], tin, 1.4);
  for (const s of [-1, 1]) { g.begin(5); g.limb(s * 44, -112, s * 44, -120, 1.2, 1.2, br); g.limb(s * 44, -120, s * 40, -122, 1, 1, br); }
});

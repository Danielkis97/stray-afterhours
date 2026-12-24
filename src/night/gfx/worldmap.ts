// The drawn map of the world: the small one in the corner, the large one on the whole screen, and the name of a region
// when one walks into it. Everything is painted from the map data itself (tiles, houses, props, spots), so it is right
// whatever stands out there. Two drawings are made in small slices while one walks about: two and four pixels a tile.
import { Pix, darken, lighten, rgba, type Color } from "./pixel";
import { ctxText, text, textWidth } from "./font";
import { VO, vn, vor } from "./noise";
import type { Renderer } from "./renderer";
import type { Hub, HubSystem } from "../game/hub";
import { District as D, MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";
import { REGIONS, regionAt, type RegionId, type SpotKind } from "../world/places";
import { TALE } from "../data/folk";
import { hash2 } from "../core/rng";
import { pen } from "./surface";

const INK = "#1a1430", GOLD = "#ffd25c";
export const WILD: RegionId[] = ["frost", "springs", "graves", "woods", "heights", "meadow", "beach", "marsh"];
type Ctx = CanvasRenderingContext2D;
const memo = new Map<string, HTMLCanvasElement>();
const once = (k: string, f: () => Pix) => { let c = memo.get(k); if (!c) memo.set(k, (c = f().canvas())); return c; };

// ---------------------------------------------------------------- letters and small pictures
/** Twice as large with the corners taken off: diagonal steps become slopes, nothing is smoothed. */
function twice(p: Pix): Pix {
  const o = new Pix(p.w * 2, p.h * 2);
  for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) {
    const e = p.get(x, y), a = p.get(x, y - 1), b = p.get(x - 1, y), c = p.get(x + 1, y), d = p.get(x, y + 1); let e0 = e, e1 = e, e2 = e, e3 = e;
    if (a !== d && b !== c) { if (b === a) e0 = b; if (a === c) e1 = c; if (b === d) e2 = b; if (d === c) e3 = c; }
    const i = y * 2 * o.w + x * 2; o.data[i] = e0; o.data[i + 1] = e1; o.data[i + o.w] = e2; o.data[i + o.w + 1] = e3;
  }
  return o;
}
/** A word in large letters of the pixel font: size 2 or 4, light from above, a dark edge and a shadow below. */
export function bigText(s: string, size: 2 | 4, col: Color, ink: Color = "#120e1c"): HTMLCanvasElement {
  return once(`T${size}${col}${ink}${s}`, () => {
    let p = new Pix(textWidth(s) + 2, 7); text(p, s, 1, 1, "#ffffff"); p = twice(p); if (size === 4) p = twice(p);
    const pad = 2, o = new Pix(p.w + pad * 2, p.h + pad * 2 + (size >> 1)), top = lighten(col, 0.6), mid = col, low = darken(col, 0.28), H = p.h;
    const put = (dx: number, dy: number, f: (y: number) => Color) => { for (let y = 0; y < p.h; y++) for (let x = 0; x < p.w; x++) if (p.data[y * p.w + x]) o.set(x + pad + dx, y + pad + dy, f(y)); };
    for (let j = -1; j <= 1 + (size >> 1); j++) for (let i = -1; i <= 1; i++) put(i, j, () => ink);
    put(0, 0, (y) => { const k = (y - size) / (H - size * 2); return k < 0.3 ? top : k < 0.68 ? mid : low; }); return o;
  });
}
const SIGNS: Record<string, string[]> = {
  frost: ["....#....", ".#..#..#.", "..#.#.#..", "...###...", "#########", "...###...", "..#.#.#..", ".#..#..#.", "....#...."], springs: ["...###...", "...###...", "##..#..##", "###ooo###", ".##ooo##.", "...ooo...", "..##.##..", ".###.###.", ".##...##."],
  graves: ["..#####..", ".#######.", ".##o#o##.", ".#######.", ".##ooo##.", ".##ooo##.", ".#######.", ".#######.", "#########"], woods: ["....#....", "...###...", "..#####..", "...###...", "..#####..", ".#######.", "....o....", "....o....", "...ooo..."],
  heights: [".........", "#.......#", "##.....##", ".#######.", "..#####..", "..oo.oo..", "..oo.oo..", ".........", "........."], meadow: ["...###...", ".###.....", ".##....o.", "##.......", "##...o...", "##.......", ".##.....#", ".###..##.", "...####.."],
  beach: ["o...#...o", ".o.###.o.", "...ooo...", "...###...", "...#.#...", "...###...", "..##.##..", "..#####..", ".#######."], marsh: ["....#....", "...##....", "..###.#..", ".#######.", ".##ooo##.", ".##ooo##.", "..#####..", "...###...", "o.......o"],
  hall: ["....#....", "....#....", "...###...", "#########", ".#######.", "..#####..", ".###.###.", ".##...##.", "#.......#"], plaza: ["..#####..", ".##...##.", "##.ooo.##", "#.o...o.#", "#.o.o.o.#", "#.o...o.#", "##.ooo.##", ".##...##.", "..#####.."],
  market: ["....#....", "..#####..", ".#.ooo.#.", ".#ooooo#.", ".#ooooo#.", ".#.ooo.#.", "..#####..", "....#....", "...#.#..."], workshop: ["...#.#...", ".#.###.#.", "..#####..", "###...###", ".##.o.##.", "###...###", "..#####..", ".#.###.#.", "...#.#..."], canal: ["....#....", "....##...", "....###..", "....####.", "....#....", "#########", ".#######.", "o.ooooo.o", ".o.....o."],
  portal: [".#####.", "##...##", "#..o..#", "#.o.o.#", "#..o..#", "##...##", ".#####."], merchant: ["..##...", ".#..#..", "#######", "#ooooo#", "#ooooo#", "#ooooo#", "#######"], locker: [".#####.", "#ooooo#", "#oo#oo#", "#oo#oo#", "#oo#oo#", "#ooooo#", ".#####."], board: ["######.", "#oooo#.", "#o##o#.", "#oooo#.", "#o##o#.", "#oooo#.", "######."],
  gear: ["..#.#..", ".#####.", "##...##", ".#.o.#.", "##...##", ".#####.", "..#.#.."], mirror: ["#.....#", "##...##", ".##.##.", "..###..", ".##.##.", "o.o.o.o", ".o...o."], shelter: ["..#.#..", "#.#.#.#", "#.....#", "..###..", ".#####.", ".#####.", "..#.#.."], gate: [".#####.", "##.#.##", "#.#.#.#", "#.#.#.#", "#.#.#.#", "#.#.#.#", "#.#.#.#"], statue: ["...#...", "...#...", "#######", ".#####.", "..###..", ".##.##.", "#.....#"],
  fish: [".......", "..##..#", ".####.#", "#o#####", ".####.#", "..##..#", "......."], stamp: ["..###..", "..###..", "...#...", "..###..", "#######", "#######", "ooooooo"], campfire: ["...#...", "..##...", ".###.#.", ".#####.", "###o###", "##ooo##", ".#ooo#."], food: ["..o.o..", ".o.o...", "######.", "######o", "######o", "######.", ".####.."], telescope: [".....##", "...####", ".#####.", "####...", ".#.#...", ".#..#..", "#....#."],
  beacon: ["o..#..o", ".o###o.", "..###..", "...#...", "..###..", "..###..", ".#####."], cauldron: ["..o.o..", ".o.o...", "#######", ".#####.", ".#####.", "..###..", ".#...#."], soak: [".o.o.o.", "o.o.o..", ".o.o.o.", ".......", "#######", "#######", ".#####."], bell: ["...#...", "..###..", ".#####.", ".#####.", ".#####.", "#######", "...o..."], boards: [".......", "#.....#", ".#####.", "..o.o..", ".......", "#.....#", ".#####."], tag: ["..##...", "..##.o.", ".####.o", ".#oo#o.", ".#oo#..", ".####..", ".####.."], snowman: ["..###..", "..#o#..", "..###..", ".#####.", "#######", "#######", ".#####."],
  pin: [".####..", "#oooo#.", "#oooo##", "#oooo##", ".####..", "#......", "#......"], cross: ["#.....#", ".#...#.", "..#.#..", "...#...", "..#.#..", ".#...#.", "#.....#"], plus: [".......", "...#...", "...#...", ".#####.", "...#...", "...#...", "......."], minus: [".......", ".......", ".......", ".#####.", ".......", ".......", "......."],
};
function sign(k: string, a: Color, b: Color, p?: Pix, x = 0, y = 0): Pix { const r = SIGNS[k], q = p ?? new Pix(r[0].length, r.length); r.forEach((l, j) => { for (let i = 0; i < l.length; i++) if (l[i] !== ".") q.set(x + i, y + j, l[i] === "#" ? a : b); }); return q; }
/** The mark of a region, as large as two letters. */
export const emblem = (r: RegionId) => once(`E${r}`, () => { const s = twice(sign(r, REGIONS[r].color, "#fff8e4")), o = new Pix(22, 22); o.draw(s, 2, 2); o.outline("#120e1c", false); return o; });
/** A round plate with a sign on it. */
const badge = (k: string, col: Color, dim = false) => once(`B${k}${col}${dim}`, () => { const p = new Pix(15, 16), base = dim ? "#3a3852" : darken(col, 0.62); p.disc(7, 8, 6.4, "#120e1c"); p.disc(7, 7, 6.4, "#120e1c"); p.disc(7, 7, 5.6, dim ? "#6a6888" : col); p.disc(7, 7, 4.8, base); sign(k, dim ? "#8a88a8" : lighten(col, 0.45), dim ? "#b0aec8" : "#ffffff", p, 4, 4); p.hline(5, 1, 5, dim ? "#a8a6c0" : lighten(col, 0.6)); return p; });
const STATION: Record<string, [sign: string, col: Color]> = { portal: ["portal", "#c39bff"], merchant: ["merchant", "#ff9a4a"], locker: ["locker", "#ffd25c"], board: ["board", "#8ce0b4"], workshop: ["gear", "#5af0ff"], mirror: ["mirror", "#ff8ad0"], shelter: ["shelter", "#ffb46a"], depths: ["gate", "#a07aff"], arena: ["gate", "#ff6a3a"] };
const SPOT: Partial<Record<SpotKind, [sign: string, col: Color]>> = { stamp: ["stamp", "#ffd25c"], fish: ["fish", "#7ad0ff"], campfire: ["campfire", "#ff9a4a"], food: ["food", "#ffc08a"], telescope: ["telescope", "#8cc8ff"], beacon: ["beacon", "#fff0b0"], cauldron: ["cauldron", "#9aff6a"], soak: ["soak", "#ffa8d0"], bell: ["bell", "#e8c878"], boards: ["boards", "#ff5a9a"], tag: ["tag", "#c39bff"], snowman: ["snowman", "#c8e8ff"] };

// ---------------------------------------------------------------- the glyphs that stand on the map
type G = { p: Pix; ax: number; ay: number };
const glyphs = new Map<string, G | null>();
const LIT = "#ffd98a";
/** A small house: roof, wall, lit windows. */
function hut(p: Pix, x: number, y: number, w: number, h: number, roof: Color, wall: Color, win = 2) {
  const rh = Math.max(3, Math.round(h * 0.55)); p.rect(x + 1, y + rh, w - 2, h - rh, wall); p.vline(x + w - 2, y + rh, h - rh, darken(wall, 0.3));
  for (let j = 0; j < rh; j++) { const i = Math.max(0, Math.round((rh - 1 - j) * 0.7)); p.hline(x + i, y + j, w - i * 2, j < 1 ? lighten(roof, 0.4) : j === rh - 1 ? darken(roof, 0.35) : roof); }
  for (let i = 0; i < win; i++) p.rect(x + 2 + Math.round((i * (w - 5)) / Math.max(1, win - 1 || 1)), y + rh + 1, 2, 2, LIT);
}
const LAND: Record<string, [w: number, h: number, draw: (p: Pix, v: number) => void]> = {
  portal: [15, 16, (p) => { p.ellipse(7, 7, 6, 7, "#5a4a8a"); p.ellipse(7, 7, 4, 5, "#c39bff"); p.ellipse(7, 7, 2, 3, "#fff0ff"); p.rect(1, 12, 13, 3, "#7a6aaa"); }],
  fountain: [13, 10, (p) => { p.ellipse(6, 6, 6, 3, "#8a86b0"); p.ellipse(6, 5, 5, 2, "#5ac8ff"); p.vline(6, 0, 5, "#d8f6ff"); p.set(4, 2, "#a8e8ff"); p.set(8, 2, "#a8e8ff"); }],
  shelter: [17, 13, (p) => { hut(p, 0, 0, 17, 12, "#3a8ad8", "#a8744a", 3); p.rect(7, 3, 3, 3, GOLD); }], gate: [15, 17, (p, v) => { const c = v ? "#ff6a3a" : "#a07aff"; p.rect(0, 2, 15, 14, "#4a4664"); p.hline(1, 1, 13, "#7a7698"); p.ellipse(7, 9, 4, 6, darken(c, 0.3)); p.rect(3, 9, 9, 7, darken(c, 0.3)); p.vline(7, 4, 12, c); p.vline(5, 6, 10, c); p.vline(9, 6, 10, c); }],
  statue: [5, 8, (p) => { p.rect(0, 6, 5, 2, "#8a84ac"); p.rect(1, 1, 3, 5, GOLD); p.set(1, 0, "#fff0b0"); p.set(3, 0, "#fff0b0"); }], stall: [8, 7, (p, v) => { const c = ["#ff9a4a", "#9a5af0", "#e84a5a", "#5ac85a"][v & 3]; p.rect(0, 0, 8, 3, c); p.vline(2, 0, 3, "#fff3d6"); p.vline(6, 0, 3, "#fff3d6"); p.rect(1, 3, 6, 3, "#7a4a30"); p.hline(1, 3, 6, LIT); }],
  w_house: [13, 12, (p, v) => hut(p, 0, 0, 13, 12, ["#c85a4a", "#4a7ab8", "#8a5ab0", "#4a9a7a"][v & 3], "#e0c8a0")], w_cabin: [13, 11, (p) => { hut(p, 0, 0, 13, 11, "#7a4a34", "#a8744a"); p.rect(9, 0, 2, 3, "#8a86a0"); }], w_farmhouse: [16, 14, (p) => { hut(p, 0, 1, 16, 13, "#a84a3a", "#f0dcb4", 3); p.rect(12, 0, 2, 4, "#9a6a50"); }], w_barn: [20, 16, (p) => { hut(p, 0, 0, 20, 16, "#5a3a4a", "#c8483a", 0); p.rect(7, 10, 6, 6, "#f0dcb4"); p.line(7, 10, 12, 15, "#8a2a2a"); p.line(12, 10, 7, 15, "#8a2a2a"); p.rect(9, 5, 2, 2, LIT); }],
  w_silo: [7, 16, (p) => { p.rect(0, 4, 7, 12, "#aab0c8"); p.ellipse(3, 4, 3, 3, "#d8e0f0"); p.vline(5, 5, 11, "#7a80a0"); }], w_windmill: [23, 25, (p) => { p.poly([[8, 25], [15, 25], [13, 9], [10, 9]], "#f0e4c8"); p.vline(13, 13, 12, "#c0ac90"); p.poly([[8, 10], [15, 10], [11, 4]], "#a84a3a"); p.rect(10, 18, 3, 3, LIT); for (const [a, b] of [[2, 0], [21, 1], [20, 19], [1, 18]]) { p.line(11, 9, a, b, "#fff6e0", 2); } p.disc(11, 9, 1, "#6a4a3a"); }],
  w_lighthouse: [17, 31, (p) => { p.poly([[4, 30], [13, 30], [11, 8], [6, 8]], "#f6f0ff"); for (const y of [11, 18, 25]) p.rect(5, y, 7, 3, "#e84a5a"); p.vline(11, 10, 20, "#b8a8c8"); p.rect(5, 3, 7, 5, "#fff4b0"); p.rect(4, 7, 9, 1, "#4a4468"); p.poly([[4, 3], [13, 3], [8, 0]], "#c83a4a"); p.line(3, 5, 0, 3, "#fff4b0"); p.line(14, 5, 16, 3, "#fff4b0"); }],
  w_wreck: [19, 14, (p) => { p.poly([[0, 7], [18, 4], [15, 13], [4, 13]], "#7a4a34"); p.line(1, 8, 17, 5, "#b07a50"); p.line(8, 7, 6, 0, "#5a3a30", 2); p.line(6, 2, 11, 5, "#d8ccb0"); p.set(10, 10, LIT); p.set(13, 9, LIT); }], w_beachbar: [17, 13, (p) => { hut(p, 0, 0, 17, 12, "#d8a850", "#8a5a3a", 3); p.hline(2, 9, 13, LIT); }], w_witchhut: [17, 20, (p) => { p.line(5, 14, 3, 19, "#5a3a4a", 2); p.line(11, 14, 13, 19, "#5a3a4a", 2); hut(p, 0, 4, 17, 11, "#4a2a6a", "#6a5a4a"); p.poly([[4, 6], [12, 6], [11, 0]], "#4a2a6a"); p.rect(4, 11, 2, 2, "#b4ff6a"); p.rect(10, 11, 2, 2, "#b4ff6a"); }], w_stilthut: [13, 15, (p) => { p.vline(3, 10, 5, "#5a4030"); p.vline(9, 10, 5, "#5a4030"); hut(p, 0, 0, 13, 11, "#8a9a4a", "#8a6a4a"); }],
  w_giant: [31, 33, (p) => { p.poly([[10, 32], [21, 32], [18, 18], [13, 18]], "#7a5238"); p.line(11, 31, 6, 32, "#7a5238", 2); p.line(20, 31, 25, 32, "#7a5238", 2); p.vline(13, 19, 13, "#a87850"); p.ball(8, 14, 8, 7, "#3a8a52", "#6ac06a", "#205a40"); p.ball(23, 14, 8, 7, "#3a8a52", "#6ac06a", "#205a40"); p.ball(15, 8, 10, 8, "#46985a", "#84d47a", "#266646"); for (const [x, y] of [[14, 22], [17, 27], [13, 28]]) p.rect(x, y, 2, 2, LIT); p.rect(15, 29, 2, 3, "#3a2430"); }],
  w_icefactory: [30, 22, (p) => { p.rect(0, 8, 30, 14, "#5a6a98"); p.hline(0, 8, 30, "#a8c4f0"); for (let i = 0; i < 3; i++) p.poly([[i * 10, 8], [i * 10 + 10, 8], [i * 10, 3]], "#8aa4dc"); p.rect(23, 0, 4, 9, "#7a88b8"); p.hline(23, 0, 4, "#d8e8ff"); for (const x of [3, 8, 13, 18]) p.rect(x, 13, 3, 3, "#c8f0ff"); p.rect(22, 15, 5, 7, "#2a3462"); for (const x of [2, 6, 11, 17, 20]) p.vline(x, 9, 2, "#e8f8ff"); }], w_bathhouse: [29, 21, (p) => { hut(p, 2, 5, 25, 16, "#b8485a", "#f0dcc0", 4); p.hline(0, 12, 29, "#7a2a42"); hut(p, 8, 0, 13, 9, "#c85a68", "#f0dcc0", 2); p.rect(12, 16, 5, 5, "#5a8ad0"); }], w_teahouse: [16, 12, (p) => hut(p, 0, 0, 16, 12, "#4a7a5a", "#e8d4b0", 3)],
  w_eargate: [15, 14, (p) => { p.rect(0, 5, 15, 2, "#e8503a"); p.rect(2, 3, 11, 2, "#ff7a5a"); p.rect(3, 6, 2, 8, "#e8503a"); p.rect(10, 6, 2, 8, "#e8503a"); p.poly([[2, 4], [6, 4], [3, 0]], "#ff7a5a"); p.poly([[9, 4], [13, 4], [12, 0]], "#ff7a5a"); }], w_crypt: [19, 16, (p) => { hut(p, 0, 0, 19, 16, "#5a7a88", "#8aa0a8", 0); p.rect(7, 9, 5, 7, "#1e3a40"); p.rect(8, 11, 3, 5, "#8affc0"); }], w_catangel: [11, 17, (p) => { p.rect(1, 13, 9, 4, "#8a9ab0"); p.ball(5, 9, 3, 5, "#c8d8e4", "#ffffff", "#8a9ab0"); p.poly([[3, 4], [3, 0], [6, 3]], "#c8d8e4"); p.poly([[7, 4], [7, 0], [5, 3]], "#c8d8e4"); p.disc(5, 4, 2, "#dce8f2"); p.poly([[2, 8], [0, 3], [0, 10]], "#ffffff"); p.poly([[9, 8], [11, 3], [11, 10]], "#b8c8d8"); }],
  w_chapel: [15, 20, (p) => { hut(p, 0, 7, 15, 13, "#4a5a78", "#a8b4c0"); p.rect(5, 3, 5, 8, "#a8b4c0"); p.poly([[4, 4], [11, 4], [7, -3]], "#4a5a78"); p.rect(7, 6, 1, 2, LIT); }], w_belltower: [9, 20, (p) => { p.rect(1, 5, 7, 15, "#98a4b8"); p.vline(7, 5, 15, "#6a7690"); p.poly([[0, 6], [9, 6], [4, 0]], "#4a5a78"); p.rect(3, 8, 3, 4, "#2a3448"); p.rect(4, 9, 1, 2, GOLD); }],
  w_halfpipe: [27, 13, (p) => { p.poly([[0, 1], [5, 1], [8, 8], [19, 8], [22, 1], [27, 1], [27, 12], [0, 12]], "#6a66a0"); p.line(5, 1, 8, 8, "#d8d4ff"); p.hline(8, 8, 11, "#d8d4ff"); p.line(19, 8, 22, 1, "#a8a4d8"); p.hline(0, 1, 5, "#ff5a9a"); p.hline(22, 1, 5, "#ff5a9a"); }], w_skateshop: [18, 14, (p) => { p.rect(0, 3, 18, 11, "#6a4a8a"); p.rect(0, 1, 18, 4, "#ff5a9a"); p.hline(0, 1, 18, "#ffb0d0"); p.rect(2, 7, 9, 4, "#8ae8ff"); p.rect(13, 7, 3, 7, "#2a2042"); p.hline(4, 3, 9, "#ffffff"); }], w_watertower: [13, 21, (p) => { p.line(3, 10, 1, 20, "#6a5a6a"); p.line(9, 10, 11, 20, "#6a5a6a"); p.line(2, 15, 10, 15, "#6a5a6a"); p.rect(2, 3, 9, 8, "#a87a5a"); p.vline(9, 3, 8, "#7a5240"); p.poly([[1, 4], [12, 4], [6, -1]], "#5a4a70"); }],
  w_tent: [11, 8, (p, v) => { p.poly([[0, 8], [11, 8], [5, 0]], v ? "#4a9ac8" : "#e8843a"); p.poly([[4, 8], [7, 8], [5, 3]], LIT); }], w_campfire: [6, 7, (p) => { p.hline(0, 6, 6, "#6a4430"); p.poly([[1, 6], [5, 6], [3, 0]], "#ff8a3a"); p.rect(2, 4, 2, 2, "#fff0a0"); }], w_pavilion: [15, 14, (p) => { p.poly([[0, 6], [15, 6], [7, 0]], "#c85a4a"); p.hline(0, 6, 15, "#ffd98a"); for (const x of [1, 5, 9, 13]) p.vline(x, 7, 5, "#f4ead6"); p.rect(0, 12, 15, 2, "#8a6a50"); }], w_greenhouse: [12, 9, (p) => { p.poly([[0, 4], [12, 4], [6, 0]], "#c8ffe8"); p.rect(0, 4, 12, 5, "#7ad0a8"); p.vline(4, 1, 8, "#4a8a78"); p.vline(8, 1, 8, "#4a8a78"); }],
  w_igloo: [12, 8, (p) => { p.ellipse(5, 6, 5, 6, "#e4f2ff"); p.rect(0, 7, 12, 3, "#e4f2ff"); p.rect(7, 4, 3, 4, "#ffc88a"); p.hline(1, 4, 6, "#a8c4e8"); }], w_snowman: [6, 9, (p) => { p.disc(2, 6, 2, "#ffffff"); p.disc(2, 2, 1.5, "#ffffff"); p.set(4, 2, "#ff9a4a"); }], w_standing: [5, 8, (p) => { p.poly([[0, 8], [5, 8], [4, 0], [1, 1]], "#8a9ab0"); p.set(2, 4, "#8affd0"); }], w_tomb: [4, 5, (p) => { p.rect(0, 1, 4, 4, "#b0bccc"); p.hline(1, 0, 2, "#dce8f4"); p.vline(3, 1, 4, "#7a88a0"); }], w_bigshroom: [6, 6, (p, v) => { p.rect(2, 3, 2, 3, "#f0e4f4"); p.ellipse(2.5, 2, 3, 2, ["#9a8aff", "#6af0ff", "#ff8ad0"][v % 3]); p.set(2, 1, "#ffffff"); }], w_scarecrow: [7, 10, (p) => { p.vline(3, 3, 7, "#7a5238"); p.hline(0, 5, 7, "#c8503a"); p.rect(2, 1, 3, 3, "#f0c878"); p.hline(1, 1, 5, "#a87a3a"); }],
  w_parasol: [9, 9, (p, v) => { p.vline(4, 3, 6, "#f4ead6"); p.ellipse(4, 3, 4, 3, ["#ff5a7a", "#5ac8ff", "#ffd25c", "#8cf0a0"][v & 3]); p.vline(4, 0, 4, "#ffffff"); }], container: [13, 8, (p, v) => { const c = ["#c85a3a", "#3a7ab0", "#5a9a5a"][v % 3]; p.rect(0, 0, 13, 8, c); p.hline(0, 0, 13, lighten(c, 0.4)); for (let x = 2; x < 13; x += 3) p.vline(x, 2, 6, darken(c, 0.3)); }], wagon: [17, 9, (p) => { p.rect(0, 0, 17, 7, "#7a4a6a"); p.hline(0, 0, 17, "#b880a0"); for (const x of [2, 7, 12]) p.rect(x, 2, 3, 2, LIT); p.disc(4, 7, 1, "#2a2438"); p.disc(12, 7, 1, "#2a2438"); }], w_boatmoored: [13, 8, (p, v) => { p.poly([[0, 3], [13, 3], [11, 8], [2, 8]], ["#8a4a3a", "#3a5a8a", "#4a7a5a"][v % 3]); p.hline(0, 3, 13, "#f0dcb4"); p.rect(4, 0, 5, 3, "#e8d4b0"); p.rect(6, 1, 1, 1, LIT); }],
  w_flood: [5, 11, (p) => { p.vline(2, 3, 8, "#8a86a8"); p.rect(0, 0, 5, 3, "#f4fbff"); }], w_telescope: [7, 8, (p) => { p.line(1, 7, 3, 4, "#6a4a3a"); p.line(5, 7, 3, 4, "#6a4a3a"); p.line(0, 4, 6, 0, "#d8b060", 2); }], w_cauldron: [6, 6, (p) => { p.ellipse(2.5, 3, 3, 3, "#3a3450"); p.hline(1, 1, 4, "#9aff6a"); p.set(3, 0, "#d8ffb0"); }], w_well: [6, 8, (p) => { p.rect(0, 4, 6, 4, "#98a0b0"); p.poly([[0, 3], [6, 3], [3, 0]], "#a84a3a"); }], w_clock: [4, 9, (p) => { p.vline(1, 4, 5, "#5a5478"); p.disc(1, 2, 1.6, "#fff4d0"); }], w_iceshard: [5, 8, (p) => { p.poly([[0, 8], [5, 8], [3, 0]], "#8ad8ff"); p.vline(2, 2, 6, "#e8faff"); }], w_hay: [5, 4, (p) => { p.rect(0, 0, 5, 4, "#e0b050"); p.hline(0, 0, 5, "#ffe090"); }], w_sandcastle: [6, 5, (p) => { p.rect(0, 2, 6, 3, "#e8c890"); p.rect(0, 0, 2, 3, "#fff0c0"); p.rect(4, 0, 2, 3, "#fff0c0"); }], w_lifeguard: [6, 9, (p) => { p.line(1, 4, 0, 8, "#f4ead6"); p.line(4, 4, 5, 8, "#f4ead6"); p.rect(0, 0, 6, 4, "#ff6a5a"); }], w_cart: [7, 7, (p, v) => { p.rect(0, 0, 7, 3, ["#ff8a5a", "#5ac8a0", "#ffd25c", "#c39bff"][v & 3]); p.rect(1, 3, 5, 3, "#8a5a3a"); p.set(2, 4, LIT); }], w_cafe: [6, 6, (p) => { p.ellipse(2.5, 2, 3, 2, "#ff8a7a"); p.vline(2, 3, 3, "#f4ead6"); }],
  w_canoe: [9, 3, (p) => { p.rect(1, 0, 7, 2, "#a8744a"); p.hline(0, 0, 9, "#d8a878"); }], w_rowboat: [8, 4, (p) => { p.rect(1, 0, 6, 3, "#c86a4a"); p.hline(0, 0, 8, "#f0dcb4"); }], w_buoy: [3, 5, (p) => { p.rect(0, 1, 3, 3, "#ff5a4a"); p.set(1, 0, "#fff0a0"); }], w_grindrail: [9, 3, (p, v) => { if (v) { p.vline(4, 0, 3, "#d8d4ff"); } else { p.hline(0, 0, 9, "#d8d4ff"); p.set(1, 1, "#8a86b0"); p.set(7, 1, "#8a86b0"); } }], w_funbox: [9, 5, (p) => { p.poly([[0, 5], [9, 5], [7, 0], [2, 0]], "#8a84b8"); p.hline(2, 0, 5, "#e8e4ff"); }], w_tagwall: [10, 6, (p, v) => { p.rect(0, 0, 10, 6, "#7a7694"); p.line(1, 4, 4, 1, ["#ff5a9a", "#5af0ff", "#ffd25c"][v % 3], 2); p.line(5, 4, 8, 2, ["#5af0ff", "#8cf05a", "#ff5a9a"][v % 3], 2); }], w_jetty: [2, 3, (p) => p.rect(0, 0, 2, 3, "#8a6a4a")],
};
const DOTS: Record<string, Color[]> = { w_moonflower: ["#c8e0ff", "#ffffff"], w_flowers: ["#ff9ac8", "#ffe28a", "#b8a8ff", "#ff8a7a"], w_flowerbed: ["#ff9ac8", "#ffe28a"], w_sunflower: ["#ffcc3a"], w_wheat: ["#e8c45a", "#d0a840"], w_corn: ["#a8c84a", "#ffe06a"], w_pumpkin: ["#ff8a3a"], w_cabbage: ["#8ad07a"], w_lily: ["#5ab07a", "#ffc0e0"], w_shroom: ["#8af0ff", "#ff9ad0"], w_starfish: ["#ff8a6a"], w_shell: ["#fff0e0"], w_reed: ["#8aa050"], w_graveLamp: ["#a8ffd0"], w_bug: ["#d8ff8a"], lamp: ["#ffe0a0"], w_stonelantern: ["#ffd08a"], w_tiki: ["#ffa04a"], w_candles: ["#ffc070"], w_stump: ["#a87850"], w_rock: ["#a8a8bc"], w_boulder: ["#a8a8bc"], w_mossrock: ["#90a890"], w_snowrock: ["#e8f2ff"], w_searock: ["#8a90a8"], w_iceblock: ["#c8f0ff"], w_shrub: ["#4a8a5a"] };
const TREE: Record<string, [kind: "ball" | "fir" | "palm" | "bare" | "cane", a: Color, light: Color, dark: Color]> = {
  w_oak: ["ball", "#3e8a50", "#78c070", "#225a42"], w_birch: ["ball", "#7aa858", "#b4d880", "#4a7248"], w_maple: ["ball", "#c8703a", "#f4a85a", "#84403a"], w_cherry: ["ball", "#f08ab8", "#ffd0e4", "#a8508a"], w_willow: ["ball", "#6a9a5a", "#a4cc80", "#3e664a"], w_apple: ["ball", "#5a9a4a", "#98d070", "#356a40"], w_mangrove: ["ball", "#4a7a4a", "#80a860", "#2a4c3c"], w_fir: ["fir", "#2a6a50", "#58a070", "#17443e"], w_snowfir: ["fir", "#a8c4e4", "#f2f9ff", "#5a7aa8"], w_snowtree: ["ball", "#cadcf2", "#ffffff", "#8aa4cc"], w_palm: ["palm", "#4aa860", "#90e080", "#2a6a4a"], w_dead: ["bare", "#8a7a88", "#b8a8b0", "#54465c"], w_bamboo: ["cane", "#8ac860", "#c8f090", "#4a8048"],
};
/** Trees are drawn for each size of the map; everything else is drawn once and enlarged with clean corners. */
function glyph(kind: string, v: number, k: number): G | null {
  const key = `${kind}:${v % 6}:${k}`, hit = glyphs.get(key); if (hit !== undefined) return hit; let g: G | null = null; const t = TREE[kind], l = LAND[kind];
  if (t) {
    const [f, a, li, dk] = t, big = k > 2, j = v % 3, w = big ? [9, 11, 8][j] : [5, 6, 5][j], h = big ? [11, 13, 10][j] : [7, 7, 6][j], p = new Pix(w + 4, h + 4), cx = (w - 1) / 2; p.ox = p.oy = 2;
    if (f === "ball") { p.vline(Math.round(cx), h - (big ? 4 : 2), big ? 4 : 2, "#6a4a3a"); p.ball(cx, (h - (big ? 3 : 2)) / 2, w / 2 - 0.4, (h - (big ? 3 : 2)) / 2 - 0.3, a, li, dk); if (kind === "w_apple") p.set(cx - 1, 2, "#ff5a4a"); }
    else if (f === "fir") { p.vline(Math.round(cx), h - 2, 2, "#5a4038"); for (let y = 0; y < h - 1; y++) { const r = Math.min(cx, ((y % (big ? 4 : 3)) + (y / h) * (big ? 4 : 2.4)) * 0.62); p.hline(Math.round(cx - r), y, Math.round(r * 2) + 1, a); p.set(Math.round(cx - r), y, li); p.set(Math.round(cx + r), y, dk); if (big) p.set(Math.round(cx - r) + 1, y, li); } }
    else if (f === "palm") { p.line(cx, h, cx + 1, 2, "#b08a5a"); for (const [x, y] of [[-3, 1], [3, 1], [-2, -1], [2, -1], [-3, 3], [4, 3]]) p.line(cx + 1, 2, cx + 1 + x * (big ? 1.4 : 0.8), 2 + y * (big ? 1.1 : 0.7), y < 1 ? li : a); }
    else if (f === "bare") { p.line(cx, h, cx, 2, a, 1); p.line(cx, h * 0.6, 0, h * 0.2, a); p.line(cx, h * 0.5, w - 1, h * 0.15, li); if (big) p.line(cx, h * 0.75, w - 1, h * 0.45, dk); }
    else for (let i = 0; i < (big ? 4 : 2); i++) { const x = i * 2 + (big ? 1 : 1); p.vline(x, (i * 3) % 4, h - ((i * 3) % 4), i & 1 ? a : li); p.set(x + 1, ((i * 3) % 4) + 1, dk); }
    p.outline(INK, true); g = { p, ax: Math.round(cx) + 2, ay: h + 1 };
  } else if (l) { let p = new Pix(l[0] + 2, l[1] + 5); p.ox = 1; p.oy = 4; l[2](p, v); if (k > 2) p = twice(p); p.outline(INK, true); g = { p, ax: p.w >> 1, ay: p.h - (k > 2 ? 2 : 1) }; }
  glyphs.set(key, g); return g;
}

// ---------------------------------------------------------------- the drawing itself
const enum K { Water, Marsh, Land, Way, Plank, Ice, Wood, Rock, Paved, Soil, Sand, Mud, Snow, Yard, Litter }
const R4 = (...c: Color[]) => c.map(rgba);
const RAMP: Record<number, number[]> = {
  [K.Water]: R4("#101c46", "#15265a", "#1b3270", "#254386"), [K.Marsh]: R4("#122a30", "#17343a", "#1e4244", "#2a5650"), [K.Way]: R4("#a88c68", "#c0a67c", "#d6bd90", "#ead6aa"), [K.Plank]: R4("#7a5440", "#946a4c", "#b0835c", "#cba074"), [K.Ice]: R4("#6cb0e2", "#8cc8ee", "#aedcf8", "#dcf3ff"), [K.Wood]: R4("#16382f", "#1c4438", "#235040", "#2c5c48"), [K.Rock]: R4("#46456a", "#565580", "#6a6a96", "#8482ae"),
  [K.Paved]: R4("#4c4670", "#5b5582", "#6b6594", "#7f79a8"), [K.Soil]: R4("#64422e", "#775238", "#8c6444", "#a67c56"), [K.Sand]: R4("#bc9468", "#d4ae7a", "#e8c890", "#f8e0ae"), [K.Mud]: R4("#363e2c", "#434c34", "#525c3e", "#66704c"), [K.Snow]: R4("#92aed8", "#b0c8ea", "#cfe0f6", "#edf5ff"), [K.Yard]: R4("#5e587e", "#6e688e", "#807aa0", "#9690b4"), [K.Litter]: R4("#28463a", "#335540", "#426648", "#567a54"),
};
const GRASS: Record<number, number[]> = { [D.Springs]: R4("#2c6a5a", "#3a7e66", "#4c9474", "#6aac88"), [D.Graves]: R4("#30505a", "#3c6068", "#4c7478", "#628c8a"), [D.Heights]: R4("#3c565e", "#486668", "#597a72", "#729480"), [D.Meadow]: R4("#5e7438", "#768c40", "#90a24c", "#b0bc62"), [D.Beach]: R4("#3a7858", "#4a8c62", "#60a270", "#80ba84"), [D.Marsh]: R4("#38482e", "#465836", "#576a42", "#6e8250"), [D.Woods]: R4("#22503e", "#2c6048", "#3a7252", "#4e8660"), [D.Frost]: R4("#7a9ac0", "#94b0d2", "#b0c8e2", "#d0e0f2") };
const TOWNGRASS = R4("#2c5a54", "#386a5e", "#487c6a", "#5e907a"), BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const kindOf = (t: number, d: number): K => {
  const wild = d >= D.Frost;
  switch (t) { case T.Water: return d === D.Marsh ? K.Marsh : K.Water; case T.Bridge: return K.Plank; case T.Ice: return K.Ice; case T.Canopy: return K.Wood; case T.Cliff: case T.Rock: return K.Rock; case T.Soil: return K.Soil; case T.Sand: return K.Sand; case T.Mud: return K.Mud; case T.Snow: return K.Snow; case T.Litter: return K.Litter; case T.Path: return K.Way; case T.Gravel: return wild && d !== D.Heights ? K.Way : K.Yard; case T.Plaza: return wild ? K.Way : K.Paved; case T.Road: return wild ? K.Way : K.Paved; case T.Yard: return K.Yard; case T.Grass: return K.Land; default: return K.Paved; }
};
const shadeV = (v: number, m: number) => ((255 << 24) | (Math.min(255, ((v >>> 16) & 255) * m) << 16) | (Math.min(255, ((v >>> 8) & 255) * m) << 8) | Math.min(255, (v & 255) * m)) >>> 0;
const mixv = (a: number, b: number, t: number) => { const c = (s: number) => (((a >>> s) & 255) * (1 - t) + ((b >>> s) & 255) * t) | 0; return ((255 << 24) | (c(16) << 16) | (c(8) << 8) | c(0)) >>> 0; };

export class MapPaint {
  readonly size: number; canvas: HTMLCanvasElement | null = null; private job: Generator<void, void, void>;
  constructor(readonly map: CityMap, readonly k: 2 | 4) { this.size = MAP_W * k; this.job = this.paint(); }
  /** Paints for a few milliseconds; true once the drawing is finished. */
  warm(ms: number): boolean { if (this.canvas) return true; const t0 = performance.now(); while (performance.now() - t0 < ms) if (this.job.next().done) return true; return false; }
  private *paint(): Generator<void, void, void> {
    const { map, k, size: S } = this, cls = new Uint8Array(S * S), reg = new Uint8Array(S * S), out = new Pix(S, S), px = out.data, { tiles, district } = map;
    // What lies where: every edge wavers a little, as if drawn by hand.
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = (x + 0.5) / k, v = (y + 0.5) / k, wx = (vn(x, y, 5 * k * 0.5, 401) - 0.5) * 1.5 + (vn(x, y, 2 * k * 0.5, 403) - 0.5) * 0.7, wy = (vn(x, y, 5 * k * 0.5, 402) - 0.5) * 1.5 + (vn(x, y, 2 * k * 0.5, 404) - 0.5) * 0.7;
        let i = idx(Math.max(0, Math.min(MAP_W - 1, Math.floor(u + wx))), Math.max(0, Math.min(MAP_H - 1, Math.floor(v + wy)))); const h = idx(Math.floor(u), Math.floor(v)); if (tiles[i] === T.Building || tiles[h] === T.Building || tiles[h] === T.Bridge || tiles[i] === T.Bridge) i = h;
        cls[y * S + x] = kindOf(tiles[i], district[i]); reg[y * S + x] = district[i];
      }
      if (!(y & 7)) yield;
    }
    // How far from the shore, for the rings the sea is drawn with.
    const far = new Uint8Array(S * S).fill(255), wet = (c: number) => c === K.Water || c === K.Marsh; let q: number[] = [];
    for (let i = 0; i < S * S; i++) if (!wet(cls[i])) { far[i] = 0; const x = i % S; if ((x > 0 && wet(cls[i - 1])) || (x < S - 1 && wet(cls[i + 1])) || (i >= S && wet(cls[i - S])) || (i < S * S - S && wet(cls[i + S]))) q.push(i); } yield;
    for (let d = 1; d < 9 * k; d++) { const n: number[] = []; for (const i of q) { const x = i % S; for (const j of [x > 0 ? i - 1 : -1, x < S - 1 ? i + 1 : -1, i - S, i + S]) if (j >= 0 && j < S * S && far[j] === 255) { far[j] = d; n.push(j); } } q = n; if (!(d & 3)) yield; }
    // Colour: four tones for each ground, set in a dot pattern; light comes from the upper left.
    const ink = rgba("#1c1636"), foam = rgba("#6fd4e8"), glow = rgba("#4af0dc"), rim = rgba("#fff0c8");
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x, c = cls[i], d = reg[i], ramp = c === K.Land ? GRASS[d] ?? TOWNGRASS : RAMP[c], big = vn(x, y, 16 * k * 0.5, 411), n = big * 0.55 + vn(x, y, 6 * k * 0.5, 412) * 0.3 + vn(x, y, 2.4, 413) * 0.15;
        const b = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16; let f = (n - 0.24) * 5.4, v: number;
        if (wet(c)) {
          const m = far[i], w = vn(x, y, 7, 414); f = 0.4 + (big - 0.4) * 3 - Math.min(2, m / (6 * k)) + 0.9; v = ramp[Math.max(0, Math.min(3, Math.floor(f + b)))];
          const shine = d === D.Beach || d === D.Meadow;
          if (m === 1) v = ink; else if (m === 2) v = mixv(v, shine ? glow : foam, 0.75); else if ((m === 2 + k * 2 || m === 2 + k * 4 && k > 1) && w > 0.42) v = mixv(v, shine ? glow : foam, m < 3 + k * 2 ? 0.5 : 0.26);
          else if (m > 4 * k && ((x + ((y * 5) % 23)) % (11 * k)) < 3 + (y % 2) && y % (4 * k) === 0 && vn(x, y, 9, 415) > 0.55) v = mixv(v, foam, 0.34);
        } else {
          v = ramp[Math.max(0, Math.min(3, Math.floor(f + b)))];
          const up = y ? cls[i - S] : c, dn = y < S - 1 ? cls[i + S] : c, lf = x ? cls[i - 1] : c, rt = x < S - 1 ? cls[i + 1] : c;
          if (c === K.Way || c === K.Plank) { if ((up !== c && up !== K.Plank && up !== K.Way) || (lf !== c && lf !== K.Plank && lf !== K.Way)) v = mixv(v, rim, 0.4); if (c === K.Plank) { if ((x + y) % (k + 1) === 0) v = shadeV(v, 0.78); if (dn !== c && dn !== K.Way || rt !== c && rt !== K.Way) v = ink; } }
          else if (dn === K.Way || rt === K.Way || lf === K.Way || up === K.Way) v = shadeV(v, up === K.Way ? 0.6 : 0.74);
          if (c === K.Paved && ((x + (((y / (k + 1)) | 0) & 1) * k) % (k * 2) === 0 || y % (k + 1) === 0) && n > 0.42) v = shadeV(v, 0.88);
          if (c === K.Soil && y % (k === 2 ? 3 : 4) === 0) v = shadeV(v, 0.74);
          if (c === K.Ice && (x * 2 + y) % 29 < 2 && vn(x, y, 5, 416) > 0.5) v = rgba("#ffffff");
          if ((c === K.Snow || c === K.Sand || c === K.Ice) && (wet(dn) || wet(rt))) v = shadeV(v, 0.8);
          if (c !== K.Ice && dn === K.Ice || lf === K.Ice && c !== K.Ice || rt === K.Ice && c !== K.Ice) v = shadeV(v, 0.66);
          if (c === K.Wood && (up !== c || lf !== c || rt !== c || dn !== c)) v = shadeV(v, 0.72);
        }
        px[i] = v;
      }
      if (!(y & 7)) yield;
    }
    // Railway, then everything that stands, from the back to the front.
    const list: { x: number; y: number; g?: G; f?: () => void }[] = [], put = (kind: string, v: number, wx: number, wy: number) => { const g = glyph(kind, v, k); if (g) list.push({ x: Math.round((wx / TILE) * k), y: Math.round((wy / TILE) * k), g }); };
    const step = k === 2 ? 2 : 1.7; // closed woods: one crown beside the other
    const woods: Record<number, string[]> = { [D.Frost]: ["w_snowfir", "w_snowfir", "w_snowtree"], [D.Springs]: ["w_cherry", "w_oak", "w_bamboo", "w_cherry"], [D.Graves]: ["w_fir", "w_dead", "w_fir"], [D.Woods]: ["w_oak", "w_fir", "w_birch", "w_fir"], [D.Heights]: ["w_birch", "w_oak"], [D.Meadow]: ["w_oak", "w_birch", "w_maple"], [D.Beach]: ["w_oak", "w_birch"], [D.Marsh]: ["w_mangrove", "w_willow", "w_mangrove"] };
    for (let y = 0.6; y < MAP_H; y += step) { for (let x = 0.6; x < MAP_W; x += step) {
      const h = hash2(Math.round(x * 10), Math.round(y * 10), 71), u = x + (h - 0.5) * step * 0.9, v = y + (hash2(Math.round(x * 10), Math.round(y * 10), 72) - 0.5) * step * 0.7, i = idx(Math.max(0, Math.min(MAP_W - 1, Math.floor(u))), Math.max(0, Math.min(MAP_H - 1, Math.floor(v)))), t = tiles[i], d = district[i];
      if (t === T.Canopy) { const l = woods[d] ?? ["w_oak"], z = vn(u, v, 13, 421); put(l[Math.min(l.length - 1, Math.floor((z * 0.8 + h * 0.2) * l.length))], Math.floor(h * 97), u * TILE, (v + 0.6) * TILE); }
      else if (t === T.Cliff && Math.round(y / step) % 2 === 0 && h > 0.35) { const big = hash2(Math.round(x), Math.round(y), 73) > 0.5, X = Math.round(u * k), Y = Math.round((v + 1.4) * k), hh = (big ? 9 : 6) * (k / 2), ww = hh * 0.8, snow = d === D.Frost || d === D.Springs && h > 0.7; list.push({ x: X, y: Y, f: () => peak(out, X, Y, ww, hh, snow, h) }); }
    } yield; }
    for (const p of map.props) {
      const dots = DOTS[p.kind]; if (dots) { const X = Math.round((p.x / TILE) * k), Y = Math.round((p.y / TILE) * k), c = dots[Math.abs(p.variant) % dots.length]; list.push({ x: X, y: Y, f: () => { out.rect(X, Y - 1, k > 2 ? 2 : 1, k > 2 ? 2 : 1, c); if (k > 2) out.set(X, Y - 2, lighten(c, 0.5)); out.set(X + (k > 2 ? 2 : 1), Y, "#1a143080"); } }); continue; }
      if (LAND[p.kind] || TREE[p.kind]) put(p.kind, p.variant, p.x, p.y);
    }
    for (const b of map.buildings) { const X = b.x * k, Y = b.y * k, W = b.w * k, H = b.h * k; list.push({ x: X, y: Y + H, f: () => house(out, X, Y, W, H, b.seed, k) }); }
    list.sort((a, b) => a.y - b.y); yield;
    let n = 0; for (const o of list) { if (o.g) out.draw(o.g.p, o.x - o.g.ax, o.y - o.g.ay); else o.f!(); if (!(++n & 63)) yield; }
    const c = document.createElement("canvas"); c.width = c.height = S; const g = pen(c), strip = 32 * k; for (let y = 0; y < S; y += strip) { const im = g.createImageData(S, strip); new Uint32Array(im.data.buffer).set(px.subarray(y * S, (y + strip) * S)); g.putImageData(im, 0, y); yield; }
    this.canvas = c;
  }
}
/** A mountain: a lit side, a side in shadow, and a cap of snow where it is cold. */
function peak(p: Pix, x: number, y: number, w: number, h: number, snow: boolean, r: number) {
  const a = rgba(snow ? "#8aa0d0" : "#7a78a8"), b = rgba(snow ? "#56689c" : "#4c4a74"), s = rgba("#f0f7ff"), s2 = rgba("#b8cef0"), o = rgba(INK);
  for (let j = 0; j <= h; j++) { const half = (j / h) * w, mid = Math.round((r - 0.5) * 3 * (j / h)) + (j & 1 ? 1 : 0); for (let i = -Math.ceil(half) - 1; i <= half + 1; i++) { const X = x + i, Y = Math.round(y - h + j); if (X < 0 || Y < 0 || X >= p.w || Y >= p.h) continue; const edge = i < -half || i > half; p.data[Y * p.w + X] = edge ? o : j < 1 ? o : snow && j < h * 0.42 + ((i * 7) & 1) ? (i < mid ? s : s2) : i < mid ? a : b; } }
}
/** A house of the town from above and a little from the front: roof, edge, a row of lit windows. */
function house(p: Pix, x: number, y: number, w: number, h: number, seed: number, k: number) {
  const roof = ["#8a4a5a", "#4a5a8e", "#6a4a86", "#3e6e74", "#8e6044", "#54527e"][seed % 6], wall = darken(roof, 0.42), f = Math.max(3, Math.round(k * 2)), H = h - f;
  p.rect(x, y, w, h, INK); p.rect(x + 1, y + 1, w - 2, H - 1, roof); p.hline(x + 1, y + 1, w - 2, lighten(roof, 0.4)); p.vline(x + 1, y + 1, H - 1, lighten(roof, 0.22)); p.vline(x + w - 2, y + 2, H - 2, darken(roof, 0.25)); p.hline(x + 1, y + H - 1, w - 2, darken(roof, 0.35)); if (w > 10 && H > 6) { p.rect(x + 3 + (seed % Math.max(1, w - 9)), y + 3, k + 1, k, darken(roof, 0.3)); p.hline(x + 3 + (seed % Math.max(1, w - 9)), y + 3, k + 1, lighten(roof, 0.5)); }
  p.rect(x + 1, y + H, w - 2, f - 1, wall); for (let i = 0; i < Math.floor((w - 3) / (k + 1)); i++) if ((seed >> i % 16) & 1 || i % 3 === 0) p.rect(x + 2 + i * (k + 1), y + H + 1, k > 2 ? 2 : 1, k > 2 ? 3 : 1, i % 4 === 2 ? "#8ae8ff" : "#ffd98a");
}

// ---------------------------------------------------------------- night clouds over what nobody has seen yet
// One sheet for the whole world, painted from noise: a calm sea of cloud with the moon on it, frayed where it ends, and its
// shadow on the land. The sheet lies in hexagons (owner 23.12.): only the one somebody stands in breaks up, and it is gone for
// good. The town is always clear. A hexagon is kept in the save as `hex:<number>` next to the other things seen.
/** From the middle of a hexagon to its tips, in tiles; the rows lie one and a half of that apart. */
const HEX = 10, HEX_W = HEX * Math.sqrt(3), HEX_H = HEX * 1.5, HEX_N = 16, CELLS = HEX_N * 19;
const hexMid = (h: number): [number, number] => { const r = Math.floor(h / HEX_N); return [((h % HEX_N) + (r & 1) / 2) * HEX_W, r * HEX_H]; };
/** The hexagon a point lies in (tiles): the one whose middle is nearest. */
export function hexAt(u: number, v: number): number {
  let b = 0, d = 1e9; const r0 = Math.floor(v / HEX_H);
  for (let r = Math.max(0, r0); r <= Math.min(18, r0 + 1); r++) { const q = Math.max(0, Math.min(HEX_N - 1, Math.round(u / HEX_W - (r & 1) / 2))), x = (q + (r & 1) / 2) * HEX_W - u, y = r * HEX_H - v, n = x * x + y * y; if (n < d) { d = n; b = r * HEX_N + q; } }
  return b;
}
const NIGHT = R4("#121029", "#181536", "#1f1c44", "#282553", "#343165", "#45427c", "#5e5c98"), RIM = rgba("#6f6dab"), LIFT = 2.4;
class Clouds {
  readonly size: number; private tone: Uint8Array; private cell: Uint16Array; private order: Uint8Array; private limit = new Int16Array(CELLS + 1).fill(-1); private job: Generator<void, void, void>; private done = false; private cv: HTMLCanvasElement | null = null;
  constructor(private map: CityMap, readonly k: 2 | 4) { const n = (this.size = MAP_W * k) ** 2; this.tone = new Uint8Array(n); this.cell = new Uint16Array(n); this.limit[0] = 256; this.order = new Uint8Array(n); this.job = this.paint(); }
  warm(ms: number): boolean { const t0 = performance.now(); while (!this.done && performance.now() - t0 < ms) if (this.job.next().done) this.done = true; return this.done; }
  private *paint(): Generator<void, void, void> {
    const { size: S, k, map, tone, cell, order } = this, home = new Uint8Array(MAP_W * MAP_H), bank = [new Float32Array(S * S), new Float32Array(S * S)];
    for (let y = 0; y < MAP_H; y++) { for (let x = 0; x < MAP_W; x++) home[y * MAP_W + x] = WILD.indexOf(regionAt(map, x * TILE + 8, y * TILE + 8).id) + 1; if (!(y & 7)) yield; }
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const u = x / k, v = y / k, i = y * S + x, tu = Math.floor(u + (vn(u, v, 9, 501) - 0.5) * 9 + (vn(u, v, 3.2, 502) - 0.5) * 4), tv = Math.floor(v + (vn(u, v, 9, 503) - 0.5) * 8 + (vn(u, v, 3.2, 504) - 0.5) * 3.4);
        cell[i] = home[Math.max(0, Math.min(MAP_H - 1, tv)) * MAP_W + Math.max(0, Math.min(MAP_W - 1, tu))] ? hexAt(u, v) + 1 : 0; // 0: the town
        // Banks: slow swells, with round heads of all sizes along their rims.
        for (let n = 0; n < 2; n++) {
          const a = u * 0.74 + (vn(u, v, 13, 520 + n) - 0.5) * 7, b = v + n * 61; vor(a, b, 8.5, 530 + n); const dome = (d: number) => Math.max(0, 1 - d * d), p = dome(VO.d1 / 7), big = VO.id; vor(a, b, 3.6, 540 + n);
          bank[n][i] = vn(u * 0.55, v, 24, 550 + n) * 0.95 + vn(u * 0.6, v, 9, 560 + n) * 0.25 + p * (0.14 + big * 0.2) + dome(VO.d1 / 2.9) * 0.075 - (n ? 0.9 : 0.77);
        }
        order[i] = Math.min(255, (vn(u, v, 11, 510) * 0.62 + vn(u, v, 3, 511) * 0.38) * 255);
      }
      if (!(y & 3)) yield;
    }
    const at = (n: number, x: number, y: number) => bank[n][Math.max(0, Math.min(S - 1, y)) * S + Math.max(0, Math.min(S - 1, x))];
    for (let y = 0; y < S; y++) {
      for (let x = 0; x < S; x++) {
        const i = y * S + x, u = x / k, v = y / k, calm = vn(u, v, 38, 512); let f = 0.55 + vn(u * 0.6, v, 12, 513) * 1.3;
        for (let n = 0; n < 2; n++) {
          const h = bank[n][i];
          if (h > 0) { // on the bank: the moon lies on what looks up and to the left, and dies away further in
            const rim = Math.max(0, 1 - h * (n ? 5 : 4.4)), up = Math.max(0, Math.min(1, 0.5 + (h - at(n, x - k, y - Math.round(1.6 * k))) * 6)); f = (n ? 1.9 : 1.1) + calm * 0.8 + vn(u * 0.7, v, 7, 514 + n) * 0.7 + rim * rim * up * 3.4 - rim * (1 - up) * 0.9;
            if (at(n, x, y - 1) <= 0) f = n ? 5.5 : 4.4;
          } else if (at(n, x - Math.round(1.2 * k), y - Math.round(2.2 * k)) > 0) f -= 1.3; // in its shadow
        }
        tone[i] = Math.max(0, Math.min(6, Math.floor(f + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16)));
      }
      if (!(y & 7)) yield;
    }
  }
  /** The sheet as it stands: `gone` says for a hexagon how far it has broken up, 0 to 1. Only what changed is painted anew. */
  sheet(gone: (cell: number) => number): HTMLCanvasElement | null {
    if (!this.done) return null; const { size: S, k, limit } = this, first = !this.cv, cv = (this.cv ??= Object.assign(document.createElement("canvas"), { width: S, height: S })), c = pen(cv), todo: number[] = [];
    for (let h = 0; h < CELLS; h++) { const g = gone(h), l = g >= 1 ? 256 : g <= 0 ? -1 : Math.round(g * 48) * 4 + 24; if (l !== limit[h + 1]) { limit[h + 1] = l; todo.push(h); } }
    if (first) this.patch(c, 0, 0, S, S); else for (const h of todo) { const [u, v] = hexMid(h), r = HEX + 3; this.patch(c, Math.floor((u - r) * k), Math.floor((v - r) * k), Math.ceil((u + r) * k), Math.ceil((v + r + 1) * k)); }
    return cv;
  }
  private patch(c: Ctx, x0: number, y0: number, x1: number, y1: number) {
    const { size: S, k, tone, cell, order, limit } = this; x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(S, x1); y1 = Math.min(S, y1); const w = x1 - x0, h = y1 - y0; if (w <= 0 || h <= 0) return;
    const im = c.createImageData(w, h), px = new Uint32Array(im.data.buffer), on = (x: number, y: number) => { const i = Math.min(S - 1, Math.max(0, y)) * S + Math.min(S - 1, Math.max(0, x)); return order[i] > limit[cell[i]]; }, sx = 2 * k, sy = 3 * k;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = y * S + x, o = (y - y0) * w + x - x0; if (order[i] > limit[cell[i]]) { let t = tone[i]; if (!on(x - 1, y - 1) || !on(x, y - 1)) { px[o] = RIM; continue; } if (!on(x - k, y - k)) t = Math.min(6, t + 2); else if (!on(x + k, y + k)) t = Math.max(0, t - 2); px[o] = NIGHT[t]; }
      else if (on(x - sx, y - sy) && BAYER[(y & 3) * 4 + (x & 3)] < 9) px[o] = 0xa0230f12;
    }
    c.putImageData(im, x0, y0);
  }
}

/** What the map needs from the app. */
export type MapLink = { seen(): string[]; stamps(): string[]; mark(flag: string): void; ride(x: number, y: number): boolean; close(): void; sound(c: "click" | "whoosh" | "tick" | "level"): void };
type Place = { x: number; y: number; name: string; line: string; color: string; sign: string; dim?: boolean };
type Btn = { x: number; y: number; w: number; h: number; act: () => void };

export class WorldMap {
  readonly small: MapPaint; readonly large: MapPaint; private mist: Clouds; private fog: Clouds; // the clouds for either size
  private t = 0; private hexes = new Set<number>(); private lift = new Map<number, number>(); // what is open, and how long those have been lifting that nobody has watched yet
  // the large map
  open = false; private cv: HTMLCanvasElement | null = null; private s = 2; private css = 2; private W = 0; private H = 0; private near = 0; cx = 0; cy = 0; // cx, cy: tile in the middle
  private mx = -1; private my = -1; private inside = false; private drag: { x: number; y: number; cx: number; cy: number; moved: boolean; id: number } | null = null; private touch = false; private pick: { x: number; y: number } | null = null; private btns: Btn[] = [];
  private fingers = new Map<number, { x: number; y: number }>(); private span = 0; private no = 0; private leave = 0; private pad = false; private keys = new Set<string>(); private route: number[] = []; private asked = ""; private askT = 0; private names = new Map<RegionId, { x: number; y: number }>();
  constructor(private hub: Hub, private link: MapLink) {
    this.small = new MapPaint(hub.map, 2); this.large = new MapPaint(hub.map, 4); this.mist = new Clouds(hub.map, 2); this.fog = new Clouds(hub.map, 4);
    for (const r of WILD) { let n = 0, x = 0, y0 = 999, y1 = 0; const m = hub.map; for (let ty = 2; ty < MAP_H; ty += 4) for (let tx = 2; tx < MAP_W; tx += 4) { const t = m.tiles[idx(tx, ty)]; if (t === T.Water || regionAt(m, tx * TILE, ty * TILE).id !== r) continue; n++; x += tx; y0 = Math.min(y0, ty); y1 = Math.max(y1, ty); } this.names.set(r, { x: x / Math.max(1, n), y: y0 + (y1 - y0) * (r === "beach" ? 0.62 : 0.17) }); }
    for (const f of link.seen()) if (f.startsWith("hex:")) this.hexes.add(+f.slice(4));
    // Saves from before the hexagons: whoever stamped the passport somewhere has stood at that post.
    for (const s of hub.spots) if (s.kind === "stamp" && WILD.includes(s.region) && link.stamps().includes(s.region)) this.hexes.add(hexAt(s.x / TILE, s.y / TILE));
  }
  /** Called every frame of the town: a few milliseconds of drawing until both maps are done. */
  warm(ms: number) { void (this.mist.warm(ms) && this.small.warm(ms) && this.fog.warm(ms) && this.large.warm(ms)); }
  get ready() { return !!this.small.canvas && this.mist.warm(0); }
  known(r: RegionId) { return !WILD.includes(r) || this.link.seen().includes(`region:${r}`); }
  /** Has somebody stood in the hexagon round this point? The town is no secret. */
  clear(x: number, y: number) { return this.hexes.has(hexAt(x / TILE, y / TILE)) || !WILD.includes(regionAt(this.hub.map, x, y).id); }
  /** Every step of the town: the hexagon underfoot is discovered, and no other. */
  walk() { const { x, y } = this.hub, h = hexAt(x / TILE, y / TILE); if (this.hexes.has(h) || !WILD.includes(regionAt(this.hub.map, x, y).id)) return; this.hexes.add(h); this.lift.set(h, 0); this.link.mark(`hex:${h}`); }

  // ---------------------------------------------------------------- the small one
  mini(c: Ctx, w: number, h: number, dt: number) {
    this.t += dt; const hub = this.hub, k = 2, img = this.small.canvas; c.imageSmoothingEnabled = false; c.fillStyle = "#101c46"; c.fillRect(0, 0, w, h);
    const ox = Math.round(Math.max(0, Math.min(MAP_W * k - w, hub.x / TILE * k - w / 2))), oy = Math.round(Math.max(0, Math.min(MAP_H * k - h, hub.y / TILE * k - h / 2)));
    // The painted map wipes in from above over the plain one that was there from the first moment.
    this.came = this.ready ? Math.min(1, this.came + dt * 2.2) : 0; const line = Math.round(this.came * h);
    if (line < h) { if (!this.rough) this.rough = this.plain(); c.drawImage(this.rough, ox / k, oy / k, w / k, h / k, 0, 0, w, h); }
    if (img && line) { c.save(); c.beginPath(); c.rect(0, 0, w, line); c.clip(); c.drawImage(img, ox, oy, w, h, 0, 0, w, h); }
    const X = (x: number) => Math.round((x / TILE) * k) - ox, Y = (y: number) => Math.round((y / TILE) * k) - oy, on = (x: number, y: number, m = 6) => x > -m && y > -m && x < w + m && y < h + m;
    if (img && line) { this.clouds(c, ox, oy, k, dt); c.restore(); this.rough = line < h ? this.rough : null; if (line < h) { c.fillStyle = "#cfe6ff"; c.fillRect(0, line, w, 1); } }
    const dot = (x: number, y: number, col: string, r = 1) => { if (!on(x, y)) return; c.fillStyle = "#120e1c"; c.fillRect(x - r, y - r, r * 2 + 2, r * 2 + 2); c.fillStyle = col; c.fillRect(x - r + 1, y - r + 1, r * 2, r * 2); };
    for (const s of hub.spots) { const q = SPOT[s.kind]; if (q && this.clear(s.x, s.y)) dot(X(s.x), Y(s.y), s.kind === "stamp" && this.link.stamps().includes(s.region) ? "#7a7698" : q[1]); }
    for (const s of hub.stations) { if (s.id === "statue") continue; const x = X(s.x), y = Y(s.y); if (on(x, y, 9)) { const b = badge(STATION[s.id][0], STATION[s.id][1], !!s.soon); c.drawImage(b, x - 7, y - 9); } }
    for (const p of hub.folk.people) if (this.clear(p.x, p.y)) { const x = X(p.x), y = Y(p.y); if (on(x, y)) { c.fillStyle = "#120e1c"; c.fillRect(x - 1, y - 1, 3, 3); c.fillStyle = p.d.star ? GOLD : "#e8dcff"; c.fillRect(x, y, 1, 1); } }
    for (const o of hub.net?.others.values() ?? []) dot(X(o.x), Y(o.y), "#ffffff");
    hub.quests.pins(c, X, Y, w, h, k, false);
    if (hub.travel) this.flag(c, X(hub.travel.x), Y(hub.travel.y));
    this.arrow(c, X(hub.x), Y(hub.y));
  }
  private rough: HTMLCanvasElement | null = null; private came = 0;
  /** One colour for every tile, one pass: coasts, roads and roofs, and plain dark clouds where nobody has been. */
  private plain(): HTMLCanvasElement {
    const m = this.hub.map, cv = Object.assign(document.createElement("canvas"), { width: MAP_W, height: MAP_H }), c = pen(cv), im = c.createImageData(MAP_W, MAP_H), px = new Uint32Array(im.data.buffer), roof = R4("#2c2748", "#3a3460"), mist = R4("#2a3a6c", "#32447a", "#3c5088"), open = new Map<number, boolean>();
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Water : m.tiles[idx(x, y)]);
    for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
      const i = idx(x, y), t = m.tiles[i], d = m.district[i], k = kindOf(t, d), h = hexAt(x + 0.5, y + 0.5); let free = open.get(h); if (free === undefined) open.set(h, (free = this.hexes.has(h)));
      if (!free && !(x & 3) && !(y & 3) && !WILD.includes(regionAt(m, x * TILE + 8, y * TILE + 8).id)) free = true;
      if (!free && !WILD.includes(regionAt(m, (x & ~3) * TILE + 8, (y & ~3) * TILE + 8).id)) free = true;
      const ramp = t === T.Building ? roof : k === K.Land ? GRASS[d] ?? TOWNGRASS : RAMP[k], shore = (k === K.Water || k === K.Marsh) && at(x, y - 1) !== T.Water ? 3 : hash2(x, y, 77) > 0.6 ? 2 : 1;
      px[i] = free ? (t === T.Building ? roof[at(x, y + 1) === T.Building ? 1 : 0] : ramp[shore]) : mist[hash2(x >> 1, y >> 1, 78) > 0.72 ? 2 : (x + y) & 1];
    }
    c.putImageData(im, 0, 0); return cv;
  }
  private flag(c: Ctx, x: number, y: number) { const b = once("flag", () => { const p = new Pix(11, 14); p.vline(2, 1, 12, "#f4ead6"); p.poly([[3, 1], [10, 4], [3, 7]], "#ff5a7a"); p.hline(3, 1, 3, "#ffb0c0"); p.outline("#120e1c", false); return p; }); c.drawImage(b, x - 2, y - 13 - (Math.sin(this.t * 6) > 0 ? 1 : 0)); }
  /** Oneself: an arrow with a face, turned the way one looks. */
  private arrow(c: Ctx, x: number, y: number) {
    const h = this.hub, d = h.view === "back" ? 0 : h.view === "front" ? 2 : h.flip ? 3 : 1, b = once(`arrow${d}`, () => { const p = new Pix(13, 13), pts = [[6, 1], [11, 10], [6, 8], [1, 10]].map(([a, e]) => { let u = a - 6, v = e - 6; for (let i = 0; i < d; i++) [u, v] = [-v, u]; return [u + 6.5, v + 6.5]; }); p.poly(pts, "#5af0a0"); p.outline("#0c1a18", false); p.set(6, 6, "#ffffff"); return p; });
    const k = (this.t * 0.9) % 1; c.globalAlpha = 1 - k; c.strokeStyle = "#8affc8"; ring(c, x, y, Math.round(4 + k * 9)); c.globalAlpha = 1; c.drawImage(b, x - 6, y - 6);
  }
  private clouds(c: Ctx, ox: number, oy: number, k: number, dt: number) {
    // The large map shows how the new ones lift, the small one is simply clear.
    if (this.open) for (const [h, l] of this.lift) if (l + dt > LIFT) this.lift.delete(h); else this.lift.set(h, l + dt);
    const s = (k > 2 ? this.fog : this.mist).sheet((h) => (!this.hexes.has(h) ? 0 : this.open ? (this.lift.get(h) ?? LIFT) / LIFT : 1)); if (s) c.drawImage(s, -ox, -oy);
  }

  // ---------------------------------------------------------------- the large one
  show(host: HTMLElement) {
    this.open = true; this.leave = 0; this.no = 0; this.route = []; this.asked = ""; this.keys.clear(); this.pick = null; this.pad = false; this.inside = false; this.near = 0; this.cx = this.hub.x / TILE; this.cy = this.hub.y / TILE; this.touch = matchMedia("(pointer: coarse)").matches;
    const cv = document.createElement("canvas"); cv.id = "world-map"; host.replaceChildren(cv); this.cv = cv; this.size();
    const at = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * this.W, y: ((e.clientY - r.top) / r.height) * this.H }; };
    cv.onpointerdown = (e) => { cv.setPointerCapture(e.pointerId); const q = at(e); this.touch = e.pointerType === "touch"; this.pad = false; this.fingers.set(e.pointerId, q); this.mx = q.x; this.my = q.y; this.inside = true; if (this.fingers.size === 2) { const [a, b] = [...this.fingers.values()]; this.span = Math.hypot(a.x - b.x, a.y - b.y); this.drag = null; } else this.drag = { ...q, cx: this.cx, cy: this.cy, moved: false, id: e.pointerId }; };
    cv.onpointermove = (e) => { const q = at(e); this.pad = false; this.mx = q.x; this.my = q.y; this.inside = true; if (this.fingers.has(e.pointerId)) this.fingers.set(e.pointerId, q); if (this.fingers.size === 2) { const [a, b] = [...this.fingers.values()], n = Math.hypot(a.x - b.x, a.y - b.y); if (n > this.span * 1.35 && !this.near) this.zoom(1, (a.x + b.x) / 2, (a.y + b.y) / 2), (this.span = n); else if (n < this.span * 0.72 && this.near) this.zoom(-1, (a.x + b.x) / 2, (a.y + b.y) / 2), (this.span = n); return; } const d = this.drag; if (!d) return; if (Math.hypot(q.x - d.x, q.y - d.y) > (this.touch ? 6 : 3)) d.moved = true; if (d.moved) { this.cx = d.cx - (q.x - d.x) / this.k; this.cy = d.cy - (q.y - d.y) / this.k; this.clamp(); } };
    const up = (e: PointerEvent) => { this.fingers.delete(e.pointerId); const d = this.drag; this.drag = null; if (!d || d.moved || e.type === "pointercancel") return; this.tap(d.x, d.y); };
    cv.onpointerup = up; cv.onpointercancel = up; cv.onpointerleave = () => { if (!this.drag) this.inside = false; };
    cv.onwheel = (e) => { e.preventDefault(); this.zoom(e.deltaY < 0 ? 1 : -1, this.mx, this.my); };
    this.link.sound("whoosh");
  }
  hide() { this.open = false; this.cv?.remove(); this.cv = null; this.fingers.clear(); }
  private get k() { return this.near ? 4 : 2; }
  private size() { const d = Math.min(3, devicePixelRatio || 1), w = innerWidth * d, h = innerHeight * d; this.s = Math.max(1, Math.floor(Math.min(w, h) / (Math.min(w, h) / d < 640 ? 360 : 440))); this.css = this.s / d; this.W = Math.ceil(w / this.s); this.H = Math.ceil(h / this.s); const c = this.cv!; c.width = this.W; c.height = this.H; c.style.width = `${(this.W * this.s) / d}px`; c.style.height = `${(this.H * this.s) / d}px`; this.clamp(); }
  private clamp() { const k = this.k, m = 14, f = (v: number, n: number, max: number, end: number) => (max * k + m + end <= n ? max / 2 : Math.max((n / 2 - m) / k, Math.min(max - (n / 2 - end) / k, v))); this.cx = f(this.cx, this.W, MAP_W, m); this.cy = f(this.cy, this.H, MAP_H, this.css >= 1.5 ? 70 : 120); }
  private zoom(d: number, x: number, y: number) { const n = d > 0 ? 1 : 0; if (n === this.near || (n && !(this.fog.warm(4000) && this.large.warm(4000)))) return; const u = this.cx + (x - this.W / 2) / this.k, v = this.cy + (y - this.H / 2) / this.k; this.near = n; this.cx = u - (x - this.W / 2) / this.k; this.cy = v - (y - this.H / 2) / this.k; this.clamp(); this.link.sound("tick"); }
  private get ox() { return Math.round(this.cx * this.k - this.W / 2); }
  private get oy() { return Math.round(this.cy * this.k - this.H / 2); }
  /** Where a tile lies in the window, in CSS pixels (also for tests). */
  screen(wx: number, wy: number) { return { x: ((wx / TILE) * this.k - this.ox + 0.5) * this.css, y: ((wy / TILE) * this.k - this.oy + 0.5) * this.css }; }
  private tap(x: number, y: number) {
    for (const b of this.btns) if (x >= b.x && y >= b.y && x < b.x + b.w && y < b.y + b.h) { this.link.sound("click"); b.act(); return; }
    const q = this.snap(x, y); if (!q) return; if (this.touch) { this.pick = q; this.link.sound("tick"); } else this.go(q);
  }
  private snap(x: number, y: number): { x: number; y: number } | null { const p = this.place(x, y); if (p) return { x: p.x, y: p.y }; const u = (x + this.ox) / this.k, v = (y + this.oy) / this.k; return u < 0 || v < 0 || u >= MAP_W || v >= MAP_H ? null : { x: u * TILE, y: v * TILE }; }
  private go(q: { x: number; y: number }) { if (this.leave) return; if (!this.link.ride(q.x, q.y)) { this.no = 1.4; this.link.sound("tick"); return; } this.pick = q; this.leave = 0.32; this.link.sound("whoosh"); }
  key(k: string) { if (k === "+" || k === "=") this.zoom(1, this.W / 2, this.H / 2); else if (k === "-") this.zoom(-1, this.W / 2, this.H / 2); else if (k === "enter" || k === " " || k === "e") { const q = this.pick ?? (this.pad || !this.inside ? this.snap(this.pad ? this.mx : this.W / 2, this.pad ? this.my : this.H / 2) : this.snap(this.mx, this.my)); if (q) this.go(q); } else this.keys.add(k); }
  keyUp(k: string) { this.keys.delete(k); }
  /** The stick moves the hand over the map; at the rim the map moves along. */
  stick(x: number, y: number, dt: number) { if (!x && !y) return; if (!this.pad) { this.pad = true; this.inside = true; const s = this.screen(this.hub.x, this.hub.y); this.mx = s.x / this.css; this.my = s.y / this.css; } this.pick = null; this.mx += x * 170 * dt; this.my += y * 170 * dt; const m = 46; let dx = 0, dy = 0; if (this.mx < m) dx = this.mx - m; if (this.mx > this.W - m) dx = this.mx - this.W + m; if (this.my < m) dy = this.my - m; if (this.my > this.H - m) dy = this.my - this.H + m; const a = this.cx, b = this.cy; this.cx += dx / this.k; this.cy += dy / this.k; this.clamp(); this.mx = Math.max(4, Math.min(this.W - 4, this.mx - (this.cx - a) * this.k)); this.my = Math.max(4, Math.min(this.H - 4, this.my - (this.cy - b) * this.k)); }
  padZoom(d: number) { this.zoom(d, this.pad ? this.mx : this.W / 2, this.pad ? this.my : this.H / 2); }

  private places(): Place[] {
    const out: Place[] = [], st = this.link.stamps(); for (const s of this.hub.stations) if (s.id !== "statue") out.push({ x: s.x, y: s.y + 26, name: s.label, line: s.hint ?? s.prompt, color: STATION[s.id][1], sign: STATION[s.id][0], dim: !!s.soon });
    const h = this.hub.stations.filter((s) => s.id === "statue"); if (h.length) out.push({ x: h.reduce((a, s) => a + s.x, 0) / h.length, y: h.reduce((a, s) => a + s.y, 0) / h.length + 34, name: "Hall of Wakers", line: "Twelve statues. Walk up to one to play as that Waker.", color: GOLD, sign: "statue" });
    for (const s of this.hub.spots) { const q = SPOT[s.kind]; if (!q || !this.clear(s.x, s.y)) continue; const got = s.kind === "stamp" && st.includes(s.region); out.push({ x: s.x, y: s.y + 14, name: s.name, line: s.kind === "stamp" ? (got ? "You have this stamp in your passport." : "Your passport still misses this one.") : s.hint, color: q[1], sign: q[0], dim: s.kind === "stamp" && !got }); }
    return out;
  }
  private place(x: number, y: number): Place | null { let b: Place | null = null, d = this.touch ? 15 : 9; for (const p of this.places()) { const u = (p.x / TILE) * this.k - this.ox, v = (p.y / TILE) * this.k - this.oy - 6, n = Math.hypot(u - x, v - y); if (n < d) { d = n; b = p; } } return b; }

  draw(dt: number) {
    const cv = this.cv; if (!cv || !this.open) return; dt = Math.min(0.1, dt); this.t += dt; this.no = Math.max(0, this.no - dt); if (this.leave && (this.leave -= dt) <= 0) { this.leave = 0; this.link.close(); return; }
    const dpr = Math.min(3, devicePixelRatio || 1); if (Math.abs(this.W * this.s - innerWidth * dpr) > this.s || Math.abs(this.H * this.s - innerHeight * dpr) > this.s) this.size();
    let vx = 0, vy = 0; for (const k of this.keys) { if (k === "a" || k === "arrowleft") vx--; if (k === "d" || k === "arrowright") vx++; if (k === "w" || k === "arrowup") vy--; if (k === "s" || k === "arrowdown") vy++; } if (vx || vy) { this.cx += (vx * 190 * dt) / this.k; this.cy += (vy * 190 * dt) / this.k; this.clamp(); this.pick = null; }
    void (this.mist.warm(1000) && this.small.warm(1000) && this.fog.warm(8) && this.large.warm(8));
    const c = cv.getContext("2d")!, { W, H, k, ox, oy } = this, X = (x: number) => Math.round((x / TILE) * k) - ox, Y = (y: number) => Math.round((y / TILE) * k) - oy; c.imageSmoothingEnabled = false; c.globalAlpha = 1;
    c.fillStyle = "#0b0a1a"; c.fillRect(0, 0, W, H); c.fillStyle = "#2a2850"; for (let i = 0; i < 90; i++) { const x = Math.floor(hash2(i, 1, 91) * W), y = Math.floor(hash2(i, 2, 91) * H); if (Math.sin(this.t * 0.8 + i) > -0.6) c.fillRect(x, y, 1, 1); }
    const img = this.near ? this.large.canvas! : this.small.canvas!; c.drawImage(img, -ox, -oy);
    // The rim of the sheet.
    const S = MAP_W * k; for (const [i, col] of [[1, "#120e1c"], [2, "#c8964a"], [3, "#ffd98a"], [4, "#6a4a30"], [5, "#120e1c"]] as [number, string][]) { c.fillStyle = col; c.fillRect(-ox - i, -oy - i, S + i * 2, 1); c.fillRect(-ox - i, -oy + S + i - 1, S + i * 2, 1); c.fillRect(-ox - i, -oy - i, 1, S + i * 2); c.fillRect(-ox + S + i - 1, -oy - i, 1, S + i * 2); }
    const hover = this.inside && !this.drag?.moved && !this.leave ? this.snap(this.mx, this.my) : null, aim = this.pick ?? (this.touch ? null : hover);
    this.way(c, aim, dt, X, Y);
    const all = this.places(), hp = hover && !this.touch ? this.place(this.mx, this.my) : this.pick ? all.find((p) => p.x === this.pick!.x && p.y === this.pick!.y) ?? null : null;
    for (const p of all) { const x = X(p.x), y = Y(p.y) - 6; if (x < -9 || y < -9 || x > W + 9 || y > H + 9) continue; const sel = hp && hp.x === p.x && hp.y === p.y, b = badge(p.sign, p.color, p.dim); c.drawImage(b, x - 7, y - 8 - (sel ? 2 : 0)); if (sel) { c.strokeStyle = "#ffffff"; ring(c, x, y - 3, 9); } }
    for (const p of this.hub.folk.people) if (this.hub.folk.has(`met:${p.d.id}`) && this.clear(p.x, p.y)) { const x = X(p.x), y = Y(p.y); c.fillStyle = "#120e1c"; c.fillRect(x - 2, y - 2, 4, 4); c.fillStyle = p.d.star ? GOLD : "#f0e4ff"; c.fillRect(x - 1, y - 1, 2, 2); }
    for (const o of this.hub.net?.others.values() ?? []) { const x = X(o.x), y = Y(o.y); c.fillStyle = "#120e1c"; c.fillRect(x - 2, y - 2, 5, 5); c.fillStyle = "#ffffff"; c.fillRect(x - 1, y - 1, 3, 3); }
    this.clouds(c, ox, oy, k, dt);
    for (const r of WILD) { const n = this.names.get(r)!, ok = this.known(r), t = ok ? bigText(REGIONS[r].name.toUpperCase(), 2, REGIONS[r].color) : bigText("? ? ?", 2, "#8a88c0"), x = Math.max(4, Math.min(S - t.width - 4, Math.round(n.x * k) - (t.width >> 1))) - ox, y = Math.max(26, Math.round(n.y * k)) - oy; c.drawImage(t, x, y); if (ok) { const e = emblem(r); c.drawImage(e, x + (t.width >> 1) - 11, y - 21); } }
    this.hub.quests.pins(c, X, Y, W, H, k, true);
    if (aim) this.flag(c, X(aim.x), Y(aim.y)); this.arrow(c, X(this.hub.x), Y(this.hub.y));
    this.chrome(c, W, H, aim, hp);
  }
  /** Dots along the way one would ride. */
  private way(c: Ctx, aim: { x: number; y: number } | null, dt: number, X: (x: number) => number, Y: (y: number) => number) {
    const f = this.hub.folk, key = aim ? `${Math.floor(aim.x / TILE)},${Math.floor(aim.y / TILE)}` : ""; this.askT -= dt;
    if (key !== this.asked && this.askT <= 0) { this.asked = key; this.askT = 0.12; this.route = []; if (aim) f.ask(this.hub.x, this.hub.y, aim.x, aim.y); } if (this.asked && !this.route.length) this.route = f.answer(5000) ?? [];
    const q = this.route, gap = this.near ? 2 : 3, off = Math.floor(this.t * 5) % gap; for (let i = off; i < q.length; i += gap) { const x = X((q[i] % MAP_W) * TILE + 8), y = Y(Math.floor(q[i] / MAP_W) * TILE + 8); c.fillStyle = "#120e1c"; c.fillRect(x - 1, y - 1, 4, 4); c.fillStyle = "#fff6d8"; c.fillRect(x, y, 2, 2); }
  }
  private panel(c: Ctx, x: number, y: number, w: number, h: number, col = "#c8964a") { c.fillStyle = "#120e1c"; c.fillRect(x + 1, y - 1, w - 2, h + 2); c.fillRect(x - 1, y + 1, w + 2, h - 2); c.fillRect(x, y, w, h); c.fillStyle = col; c.fillRect(x + 2, y, w - 4, 1); c.fillRect(x + 2, y + h - 1, w - 4, 1); c.fillRect(x, y + 2, 1, h - 4); c.fillRect(x + w - 1, y + 2, 1, h - 4); c.fillRect(x + 1, y + 1, 1, 1); c.fillRect(x + w - 2, y + 1, 1, 1); c.fillRect(x + 1, y + h - 2, 1, 1); c.fillRect(x + w - 2, y + h - 2, 1, 1); c.fillStyle = "#1d1836"; c.fillRect(x + 2, y + 2, w - 4, h - 4); c.fillRect(x + 2, y + 1, w - 4, 1); c.fillRect(x + 2, y + h - 2, w - 4, 1); c.fillRect(x + 1, y + 2, 1, h - 4); c.fillRect(x + w - 2, y + 2, 1, h - 4); }
  private chrome(c: Ctx, W: number, H: number, aim: { x: number; y: number } | null, hp: Place | null) {
    this.btns = []; const fine = this.css >= 1.5, ts = fine ? 1 : 2, B = fine ? 22 : 40, seen = WILD.filter((r) => this.known(r)).length, tales = this.hub.folk.known, m = fine ? 10 : 8;
    // What one has so far.
    const rows: [string, string, string][] = [["REGIONS", `${seen}/8`, "#8ce0b4"], ["STAMPS", `${this.link.stamps().length}/13`, GOLD], ["STORY", `${tales}/8`, "#ff9ac8"]], pw = fine ? 92 : 134, ph = fine ? 48 : 58; this.panel(c, m, m, pw, ph); const t = bigText("WORLD MAP", 2, "#ffe0a0"); if (fine) { c.drawImage(t, m + 8, m + 4); rows.forEach(([a, b, col], i) => { ctxText(c, a, m + 10, m + 22 + i * 8, "#a8a4d0"); ctxText(c, b, m + pw - 8 - b.length * 4, m + 22 + i * 8, col); }); } else rows.forEach(([a, b, col], i) => { ctxText(c, a, m + 9, m + 8 + i * 16, "#a8a4d0", 2); ctxText(c, b, m + pw - 8 - b.length * 8, m + 8 + i * 16, col, 2); });
    const btn = (x: number, y: number, k: string, act: () => void, off = false) => { this.panel(c, x, y, B, B, off ? "#4a4468" : "#c8964a"); const s = once(`btn${k}${off}${fine}`, () => { const p = sign(k, off ? "#5a5678" : "#ffe0a0", "#ffffff"); return fine ? p : twice(p); }); c.drawImage(s, x + ((B - s.width) >> 1), y + ((B - s.height) >> 1)); this.btns.push({ x, y, w: B, h: B, act }); };
    btn(W - m - B, m, "cross", () => this.link.close()); btn(W - m - B, m + B + 5, "plus", () => this.zoom(1, W / 2, H / 2), !!this.near); btn(W - m - B, m + B * 2 + 10, "minus", () => this.zoom(-1, W / 2, H / 2), !this.near);
    // The card: where the hand is, what is there, and what a click does.
    let name = "", line = "", col = "#ffffff", act = ""; const reg = aim ? regionAt(this.hub.map, aim.x, aim.y) : null, verb = this.pad ? "A" : this.touch ? "" : "CLICK";
    if (this.no > 0) { name = "No way there"; line = "Neither on foot nor on wheels. Pick a place on dry ground."; col = "#ff8a7a"; } else if (hp) { name = hp.name; line = hp.line; col = hp.color; act = "RIDE THERE"; } else if (reg && aim && !this.clear(aim.x, aim.y)) { name = this.known(reg.id) ? reg.name : "Somewhere else"; line = "Nobody has drawn this yet. Go and look."; col = "#a8a6e0"; act = "RIDE THERE"; } else if (reg) { name = reg.name; const story = Object.values(TALE).find((q) => q!.region === reg.id); line = story && this.hub.folk.has(`tale:${reg.id}`) ? story.note : reg.line; col = reg.color; act = "RIDE THERE"; } else { name = "Where to?"; line = this.touch ? "Tap a place. Two fingers zoom, one finger moves the map." : "Point at a place. The wheel zooms, dragging moves the map."; col = "#ffe0a0"; }
    const cw = Math.min(W - 16, fine ? 236 : 360), wrap = Math.floor((cw - 20) / (4 * ts)), ls: string[] = []; let cur = ""; for (const w of line.toUpperCase().split(" ")) { if ((cur + " " + w).trim().length > wrap) { ls.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } ls.push(cur);
    const bh = act ? (this.touch ? 36 : 15) : 0, ch = 22 + ls.length * 7 * ts + 5 + bh, cx = Math.round((W - cw) / 2), cy = H - ch - (fine ? 12 : 16); this.panel(c, cx, cy, cw, ch); c.fillStyle = col; c.fillRect(cx + 5, cy + 5, 2, ch - 10); const big = bigText(name.toUpperCase(), 2, col); c.drawImage(big, cx + 9, cy + 4); ls.forEach((l, i) => ctxText(c, l, cx + 12, cy + 22 + i * 7 * ts, "#d8d4f0", ts));
    if (act && this.touch) { const w = 180, x = Math.round((W - w) / 2), y = cy + ch - 34; c.fillStyle = "#120e1c"; c.fillRect(x - 1, y - 1, w + 2, 30); c.fillStyle = "#e8a83a"; c.fillRect(x, y, w, 28); c.fillStyle = "#ffe08a"; c.fillRect(x, y, w, 2); c.fillStyle = "#a86a1e"; c.fillRect(x, y + 26, w, 2); ctxText(c, act, x + 50, y + 9, "#241c30", 2); this.btns.unshift({ x: x - 4, y: y - 8, w: w + 8, h: 42, act: () => this.pick && this.go(this.pick) }); }
    else if (act) { const y = cy + ch - 13; c.fillStyle = "#e8a83a"; const n = verb.length * 4 + 5; c.fillRect(cx + 11, y - 1, n, 9); c.fillStyle = "#ffe08a"; c.fillRect(cx + 11, y - 1, n, 1); ctxText(c, verb, cx + 14, y + 1, "#241c30"); ctxText(c, act, cx + 16 + n, y + 1, "#ffe0a0"); const far = this.route.length ? `${this.route.length} STEPS` : ""; ctxText(c, far, cx + cw - 9 - far.length * 4, y + 1, "#8a86b8"); }
    if (this.pad) { const x = Math.round(this.mx), y = Math.round(this.my); c.fillStyle = "#120e1c"; c.fillRect(x - 7, y - 1, 15, 3); c.fillRect(x - 1, y - 7, 3, 15); c.fillStyle = "#ffffff"; c.fillRect(x - 6, y, 13, 1); c.fillRect(x, y - 6, 1, 13); }
  }
}
/** A circle of whole pixels. */
function ring(c: Ctx, x: number, y: number, r: number) { c.fillStyle = c.strokeStyle; let u = r, v = 0, e = 1 - r; while (u >= v) { for (const [a, b] of [[u, v], [v, u], [-u, v], [-v, u], [u, -v], [v, -u], [-u, -v], [-v, -u]]) c.fillRect(x + a, y + b, 1, 1); v++; if (e < 0) e += 2 * v + 1; else { u--; e += 2 * (v - u) + 1; } } }

// ---------------------------------------------------------------- the name of a place when one walks into it
/** Shows the name and the line of a region once, large, and notes that one has been there. */
export class RegionBanner implements HubSystem {
  private at: RegionId | null = null; private stay = 0; private t = 99; private show: RegionId | null = null; private last = new Map<RegionId, number>(); private clock = 0;
  private small = false; private line = ""; // on a later visit one open thing of its page
  /** `words`: does anything one has to read (a sign, a bubble, a name) stand between these two lines of the picture? `wait`: somebody is talking. */
  constructor(private hub: Hub, private seen: () => string[], private mark: (flag: string) => void, private sound: () => void, private words: (r: Renderer, y0: number, y1: number) => boolean = () => false, private wait: () => boolean = () => false, private todo: (id: RegionId) => string | null = () => null) {}
  /** The region one stands in, for the line under the small map. */
  get region() { return REGIONS[this.at ?? "plaza"]; }
  step(dt: number) {
    this.clock += dt; this.t += dt; const r = regionAt(this.hub.map, this.hub.x, this.hub.y).id;
    if (r !== this.at) { this.at = r; this.stay = 0; } this.stay += dt; if (this.stay < 0.7 || this.stay - dt >= 0.7) return;
    const wild = WILD.includes(r), fresh = wild && !this.seen().includes(`region:${r}`), before = this.last.get(r) ?? -999; if (fresh) this.mark(`region:${r}`);
    this.last.set(r, this.clock); if (this.clock < 2 && !wild) return; if (!fresh && this.clock - before < (wild ? 240 : 600)) return;
    this.show = r; this.t = 0; this.small = false; this.line = (!fresh && this.todo(r)) || REGIONS[r].line; if (fresh) this.sound();
  }
  labels(r: Renderer) {
    const L = 4.4; if (!this.show || this.t > L) return; if (this.t < 0.2 && this.wait()) { this.t = 0; return; }
    const band = Math.round(r.h * (r.w < 460 ? 0.27 : 0.145)); if (!this.small && this.words(r, band - 24, band + 62)) this.small = true;
    if (this.small) return this.short(r, L); const c = r.ctx, g = REGIONS[this.show], inn = Math.min(1, this.t / 0.5), out = Math.min(1, (L - this.t) / 0.55), e = 1 - (1 - inn) ** 3, cx = r.w >> 1, y = Math.round(r.h * (r.w < 460 ? 0.27 : 0.145)), wild = WILD.includes(this.show); let t = bigText(g.name.toUpperCase(), wild ? 4 : 2, g.color); if (t.width > r.w - 16) t = bigText(g.name.toUpperCase(), 2, g.color);
    const half = Math.round((t.width / 2 + 16) * e * out), ly = y + t.height + 4; c.globalAlpha = 1;
    // A line grows out of the middle, the name rises over it and the words come below.
    c.fillStyle = "#120e1c"; c.fillRect(cx - half - 1, ly - 1, half * 2 + 2, 3); c.fillStyle = g.color; c.fillRect(cx - half, ly, half * 2, 1); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { c.fillStyle = i === 3 ? "#120e1c" : g.color; const x = cx + s * (half + 3); if (i < 3) c.fillRect(x - i, ly - 2 + i, i * 2 + 1, 5 - i * 2); }
    c.save(); c.beginPath(); c.rect(0, y - 26, r.w, ly - y + 24); c.clip(); const dy = Math.round((1 - e) * t.height + (1 - out) * t.height); c.drawImage(t, cx - (t.width >> 1), y + dy); const em = emblem(this.show); c.drawImage(em, cx - 11, y - 23 + dy); c.restore();
    const s = innerWidth / r.w < 1.5 ? 2 : 1, words = this.line.toUpperCase(), n = Math.floor(Math.max(0, this.t - 0.45) * 52), max = Math.floor((r.w - 24) / (4 * s)), ls: string[] = []; let cur = ""; for (const w of words.split(" ")) { if ((cur + " " + w).trim().length > max) { ls.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } ls.push(cur); let left = n; c.globalAlpha = out;
    ls.forEach((l, i) => { const q = l.slice(0, Math.max(0, left)), x = cx - l.length * 2 * s, yy = ly + 8 + i * 8 * s; for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctxText(c, q, x + a * s, yy + b * s, "#120e1c", s); ctxText(c, q, x, yy, "#fff3d6", s); left -= l.length; }); c.globalAlpha = 1;
  }
  /** Only the name, small and high up, while there is something to read further down. */
  private short(r: Renderer, L: number) {
    const c = r.ctx, g = REGIONS[this.show!], e = Math.min(1, this.t / 0.35, (L - this.t) / 0.45), t = bigText(g.name.toUpperCase(), 2, g.color), em = emblem(this.show!), w = t.width + 26, x = (r.w - w) >> 1, y = Math.round(r.w < 460 ? r.h * 0.255 : 32) - Math.round((1 - e) * 10);
    c.globalAlpha = Math.max(0, e) * 0.82; c.fillStyle = "#120e1c"; c.fillRect(x - 6, y, w + 12, 22); c.globalAlpha = Math.max(0, e); c.fillStyle = g.color; c.fillRect(x - 6, y + 21, w + 12, 1); c.drawImage(em, x, y); c.drawImage(t, x + 26, y + ((22 - t.height) >> 1)); c.globalAlpha = 1;
  }
}

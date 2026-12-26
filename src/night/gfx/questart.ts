// Pictures for the stories of Lowbell (rules in game/quests, words in data/quests): Monday the dog, the forty-first lamp,
// forty feet of boat in one piece and in two, a whole door, the long wall, and the small things one finds on the way.
// Every picture is painted once and kept. Whole pixels, dark edges, light from the upper left.
import { pixOval } from "./pixline";
import { Pix, darken, lighten, mix, type Color } from "./pixel";
import { text, textWidth } from "./font";
import { strip, type Beast } from "./lifeart";
import { deckFrame } from "./skateart";
import { hash2 } from "../core/rng";
import type { QuestId, KeepId } from "../data/quests";

type Ctx = CanvasRenderingContext2D;
export type Art = { img: HTMLCanvasElement; ax: number; ay: number };
const INK = "#120e1c", memo = new Map<string, unknown>();
export function once<T>(k: string, make: () => T): T { let v = memo.get(k) as T | undefined; if (v === undefined) memo.set(k, (v = make())); return v; }
export const art = (k: string, w: number, h: number, paint: (p: Pix) => void, ax = w >> 1, ay = h - 2, ink = true): Art => once(k, () => { const p = new Pix(w, h); paint(p); if (ink) p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax, ay }; });
const rows = (p: Pix, l: string[], pal: Record<string, Color>, x = 1, y = 1) => l.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) p.set(x + i, y + j, c); } });

// ---------------------------------------------------------------- Monday
const FUR: Record<string, string> = { b: "#b07c50", B: "#d8a870", d: "#744a34", w: "#f6e8d2", W: "#d8c4ae", k: "#140c12", n: "#1c1018", r: "#d8423a", R: "#8a2430", y: "#ffd25c", e: "#ffffff" };
const TRUNK = `
  .........................dd.......
  ........................dBBBBB....
  .d......................dBBBBBBB..
  .bd....................ddBBBkBBwnn
  .bb....................ddbBBBBwwww
  ..bb..................bdd.bbwwwww.
  ..bbb.BBBBBBBBBBBBBB.BbbdrrRwww...
  ...bbBbbbbbbbbbbbbbBBbbbbrywww....
  ....bbbbbbbbbbbbbbbbbbbbbbwwww....
  ....bbbbbbbbbbbbbbbbbbbbbwwww.....
  ....bbbbbbbbbbbbbbbbbbbbwwww......
  ....bbbdbbwwwwwwwbbbbbbbbww.......
  .....bbbdWWWWWWWWWWbbbbbb.........`;
const LOW = `
  ..................................
  ..................................
  .d................................
  .bd...............................
  .bb...............................
  ..bb..............................
  ..bbb.BBBBBBBBBBBBBB..............
  ...bbBbbbbbbbbbbbbbBBBBB..........
  ....bbbbbbbbbbbbbbbbbbbbbdd.......
  ....bbbbbbbbbbbbbbbbbbbbrrdBB.....
  ....bbbbbbbbbbbbbbbbbbbbrydBBBB...
  ....bbbdbbwwwwwwwbbbbbbb.ddBBBBB..
  .....bbbdWWWWWWWWWWbbbbb.ddBBkBBw.`;
const LEGS = [`
  ......bbb..........bbbbb..........
  .....dbbbb........bbb.dbb.........
  ....dd...bb......bb.....bb........
  ....d.....bb.....b.......bb.......
  ....ww.....ww...ww........ww......`, `
  .......dbbb........dbbbb..........
  .......dbbb........dbbb...........
  ........dbb.........dbb...........
  ........dbb.........db.b..........
  ........wwww........wwwww.........`, `
  .......bbb..........bbbb..........
  .......bbdd.........bbbd..........
  .......bb.d.........bb.d..........
  .......bb..d........bb..d.........
  .......www.ww.......www.ww........`, `
  ......bbbd.........bbbdd..........
  .....bbb.dd.......bbb..dd.........
  ....bb.....d.....bb......d........
  ....b......d.....b.......d........
  ....ww.....ww....ww......ww.......`];
const SNIFF = [`
  .......bbb..........bbbb..dbBBBBww
  .......bbdd.........bbbd...bwwwwwn
  .......bb.d.........bb.d....wwwww.
  .......bb..d........bb..d.........
  .......www.ww.......www.ww........`, `
  .......bbb..........bbbb..dbBBBBww
  .......bbdd.........bbbd...bwwwww.
  .......bb.d.........bb.d....wwwwwn
  .......bb..d........bb..d.........
  .......www.ww.......www.ww........`];
const SIT = (tail: string[], eye: string) => `
  ..................dd..............
  .................dBBBBB...........
  .................dBBBBBBB.........
  ................ddBBB${eye}BBwnn.......
  ................ddbBBBBwwww.......
  ................dd.bbwwwww........
  ...............bbdrrRwww..........
  ..............BbbbbryBww..........
  .............Bbbbbbbbwwww.........
  ............Bbbbbbbbbwwww.........
  ...........Bbbbbbbbbbbwww.........
  ..........Bbbbbbbbbbbbwww.........
  ..........bbbbbdbbbbbbwwb.........
  ${tail[0]}bbbbbbbdbbbb.bb..........
  ${tail[1]}bbbbbbbbdbbb.bb..........
  ${tail[2]}bbbbbbbbbdbb..bb.........
  ....bbbbbbbbbbbbbbbbb..bb.........
  ......bbbbbddddwwwwww..www........`;
const LIE = (y: string) => `
  .......................dd.........
  ......................dBBBBB......
  ......................dBBBBBBB....
  .......BBBBBBBBBBB...ddBB${y}BBwnn..
  .....BBbbbbbbbbbbbBBBddbBBBwwww...
  ...BBbbbbbbbbbbbbbbbbdrrbwwwwww...
  ..bbbbbbbbdbbbbbbbbbbbrywwwWbbbww.
  .bbbbbbbbbbdbbbbbbbbbbbbbbbbbbbww.
  bbb.dbbbbbbddddWWWWWWWWW..........`;
const RUN = [`
  ..................................
  .d.......................ddd......
  .bbb....................ddBBBBBB..
  ...bbbBBBBBBBBBBBBBBB...ddBBBkBBwn
  .....bbbbbbbbbbbbbbbBBBddbBBBwwwww
  ......bbbbbbbbbbbbbbbbbbrrbwwwwww.
  .....bbbbbbbbbbbbbbbbbbbrybwww....
  ...bbbbbdWWWWWWWWWbbbbbbbwww......
  .dbb.....................bbbb.....
  dd.........................dbbb...
  w.............................ww..`, `
  .........................ddd......
  ..dd....................ddBBBBBB..
  ...bbbBBBBBBBBBBBBBBB...ddBBBkBBwn
  .....bbbbbbbbbbbbbbbBBBddbBBBwwwww
  ......bbbbbbbbbbbbbbbbbbrrbwwwwww.
  ......bbbbbbbbbbbbbbbbbbrybwww....
  .......bbdWWWWWWWWbbbbbbbwww......
  ........dbbb.........dbbbb........
  ..........dbbb.....ddbb...........
  ............www..www..............
  ..................................`];
function pose(t: string): Pix { const l = t.split("\n").filter((r) => r.trim()).map((r) => r.trim()), p = new Pix(38, 22); rows(p, l, FUR, 2, 21 - l.length); p.selout(INK, 0.4, 0.2); return p; }
const walkOf = (legs: string[], low = false) => legs.map((l) => pose((low ? LOW : TRUNK) + l));
/** Monday: brown, one white side, a red collar that says THURSDAY (he ate the first one). */
export const monday = (): Beast => once("monday", () => ({ w: 38, h: 22, ax: 18, ay: 20, a: {
  walk: strip(walkOf(LEGS)), sniff: strip(walkOf(SNIFF, true)), stand: strip([walkOf([LEGS[2]])[0]]), run: strip(RUN.map(pose)),
  sit: strip([pose(SIT(["..b......", "..bb.....", "...bbb..b"], "k")), pose(SIT(["..b......", "..bb.....", "...bbb..b"], "k")), pose(SIT(["..b......", "..bb.....", "...bbb..b"], "d"))]),
  wag: strip([pose(SIT(["..b......", "..bb.....", "...bbb..b"], "k")), pose(SIT([".b.......", ".bbb.....", "...bbb..b"], "k"))]),
  lie: strip([pose(LIE("d")), pose(LIE("d"))]), up: strip([pose(LIE("k"))]),
} }));
export function drawBeastAt(c: Ctx, b: Beast, anim: string, frame: number, x: number, y: number, face: number, z = 0) {
  c.fillStyle = "#0b0c1677"; pixOval(c, x, y, 14 - Math.min(6, z * 0.2), 3.5, c.fillStyle as string);
  const s = b.a[anim] ?? b.a.stand, f = face < 0 ? s.l : s.r; c.drawImage(f[((Math.floor(frame) % f.length) + f.length) % f.length], Math.round(x - (face < 0 ? b.w - 1 - b.ax : b.ax)), Math.round(y - b.ay - z));
}
export const blanket = () => art("blanket", 44, 14, (p) => { p.ellipse(22, 8, 19, 4.5, "#8a4a6a"); for (let x = 5; x < 40; x += 6) p.vline(x, 5, 7, "#c86a8a"); p.hline(6, 6, 32, "#e8a0b0"); p.ellipse(22, 11, 17, 1.5, "#5a2c4a"); }, 22, 9);

// ---------------------------------------------------------------- a moth that likes light too much
const MOTH = [["w.......w", "ww.....ww", "wWw.k.wWw", ".wWwkwWw.", "..wWkWw..", "...wkw...", "....k...."], [".........", ".........", "wwww.wwww", "WWWwkwWWW", ".wwWkWww.", "...wkw...", "....k...."], [".........", ".........", "....k....", "..wwkww..", ".wWwkwWw.", ".wW.k.Ww.", "ww..k..ww"]];
export const mothSprite = (f: number, warm = true): Art => art(`moth${f % 3}${warm}`, 11, 9, (p) => rows(p, MOTH[f % 3], warm ? { w: "#ffe0a0", W: "#ffb45a", k: "#5a3a2a" } : { w: "#ffc8ec", W: "#ff6ac0", k: "#4a2440" }), 5, 4);

// ---------------------------------------------------------------- the forty-first lamp
export type Flame = "dark" | "moth" | "flame" | "pink";
export const oldLamp = (s: Flame): Art => art(`lamp${s}`, 28, 62, (p) => {
  const I = "#3a3a52", L = "#6a6a8a", D = "#24223a", glass = s === "pink" ? "#ff9ad8" : s === "flame" ? "#ffd88a" : "#3a4462";
  p.rect(12, 24, 4, 30, I); p.vline(12, 24, 30, L); p.vline(15, 24, 30, D); p.rect(10, 52, 8, 3, I); p.rect(8, 55, 12, 4, I); p.hline(8, 55, 12, L); p.rect(10, 34, 8, 2, L); p.rect(10, 26, 8, 2, I);
  p.poly([[7, 9], [21, 9], [18, 24], [10, 24]], I); p.poly([[9, 11], [19, 11], [17, 22], [11, 22]], glass); p.poly([[5, 9], [23, 9], [18, 4], [10, 4]], I); p.hline(10, 4, 8, L); p.hline(6, 8, 16, D); p.rect(13, 1, 2, 3, L);
  if (s === "pink") { p.line(12, 20, 16, 13, "#ffffff", 2); p.set(12, 12, "#ffe0f4"); } else if (s === "flame") { p.ellipse(14, 18, 2, 3.5, "#fff6d0"); p.set(13, 13, "#fff6d0"); } else { p.vline(11, 12, 6, "#5a6484"); p.set(12, 11, "#7a86a8"); }
  if (s === "moth") { rows(p, MOTH[2], { w: "#c8a478", W: "#8a6a4a", k: "#2a1c1c" }, 10, 14); }
  p.vline(14, 10, 13, mix(I, glass, 0.35));
}, 14, 58);

// ---------------------------------------------------------------- forty feet of boat
export const HULL_W = 196, HULL_H = 98;
type HullState = { name?: string; lit?: boolean; boards?: number; sea?: boolean };
function hullPix(o: HullState): Pix {
  const p = new Pix(HULL_W, HULL_H), O = "#a86c40", O2 = "#c88a54", O3 = "#6e4230", C = "#ecdcbc", C2 = "#b89c7c", G = o.lit ? "#ffe08a" : "#2c3450", T = "#3a7478", T2 = "#5a9c9a", T3 = "#234a56";
  const sheer = (x: number) => Math.round(47 - 3 * Math.sin((x / 180) * 3.1) - Math.max(0, x - 118) ** 2 * 0.0055), keel = (x: number) => Math.round(x < 24 ? 72 + (x - 12) * 0.9 : x < 134 ? 84 : 84 - (x - 134) ** 2 * 0.0145);
  for (let x = 12; x < 188; x++) { const a = sheer(x), b = keel(x); if (b <= a) continue; for (let y = a; y <= b; y++) { const k = (y - a) / (b - a), plank = Math.floor((y - a) / 5); let c = plank % 2 ? O : mix(O, O2, 0.4); if ((y - a) % 5 === 4) c = O3; else if (hash2(x >> 3, plank, 9) > 0.86) c = O2; if (k > 0.72) c = mix(c, "#7a2430", 0.75); if (x < 16) c = darken(c, 0.25); if (x > 150 && k > 0.4) c = darken(c, (x - 150) * 0.006); p.set(x, y, c); } }
  for (let x = 12; x < 188; x++) { const a = sheer(x); p.set(x, a - 2, C); p.set(x, a - 1, C); p.set(x, a, C2); } // the rail
  for (let x = 28; x < 176; x += 21) for (let j = 0; j < 4; j++) { p.set(x, sheer(x) + 3 + j * 6, "#4a2c24"); } // nails
  // the cabin, its round windows and the stove that is always on
  p.rect(28, 20, 56, 26, T); p.hline(28, 20, 56, T2); p.rect(78, 21, 6, 25, T3); p.rect(24, 15, 64, 6, C); p.hline(24, 15, 64, lighten(C, 0.4)); p.hline(24, 20, 64, C2);
  for (const x of [38, 54]) { p.disc(x, 32, 6, C2); p.disc(x, 32, 5, INK); p.disc(x, 32, 4, G); p.vline(x, 28, 9, C2); if (o.lit) p.set(x - 2, 30, "#fff8e0"); }
  p.rect(66, 25, 11, 21, "#8a4a34"); p.rect(67, 26, 9, 19, "#a8603e"); p.rect(69, 28, 5, 6, G); p.set(74, 37, "#ffd25c"); p.rect(33, 5, 6, 10, "#3a3448"); p.rect(31, 3, 10, 3, "#5a5470"); p.vline(34, 6, 9, "#6a6484");
  // mast, lantern, ropes, a flag made of an apron
  p.rect(112, 3, 3, 41, "#8a5a3a"); p.vline(112, 3, 41, "#b07c50"); p.line(114, 6, 184, 26, "#4a4258"); p.line(112, 6, 88, 18, "#4a4258"); p.rect(110, 0, 7, 7, "#3a3448"); p.rect(111, 1, 5, 5, o.lit ? "#fff2c0" : "#6a5a3a"); p.poly([[116, 10], [136, 14], [131, 19], [137, 24], [116, 22]], "#e86a3a"); p.hline(117, 11, 8, "#ffa070"); p.rect(121, 14, 4, 4, "#ffe0b0");
  p.disc(98, 41, 5, C); p.disc(98, 41, 2, "#c8443a"); for (let i = 0; i < 4; i++) p.set(98 + [0, 4, 0, -4][i], 41 + [-4, 0, 4, 0][i], "#c8443a"); // a life belt
  for (let x = 126; x < 178; x += 8) p.rect(x, sheer(x) - 8, 1, 7, C2); for (let x = 126; x < 178; x++) p.set(x, sheer(x) - 9, C);
  if (o.name) { const w = textWidth(o.name) + 6, x = 152 - w; p.rect(x, 51, w, 9, "#f4e8cc"); p.hline(x, 59, w, "#b89c7c"); text(p, o.name, x + 3, 53, "#3a2a34"); }
  return p;
}
function under(p: Pix, x: number, board: boolean, k: number) { // what she stands on: a dead skateboard, or a beam until there is one
  if (!board) { p.rect(x - 6, 84, 13, 9, "#5a4a44"); p.hline(x - 6, 84, 13, "#8a7464"); p.vline(x, 85, 8, "#3a2e30"); return; }
  const c = ["#c8443a", "#3a8ac8", "#e8a030", "#5ab87a", "#c86ab0", "#e8e0d0"][k % 6]; p.rect(x - 11, 86, 23, 3, c); p.hline(x - 11, 86, 23, lighten(c, 0.35)); p.set(x - 12, 85, c); p.set(x + 12, 85, c); for (const u of [-7, 7]) { p.disc(x + u, 91, 2, "#ece4d0"); p.set(x + u, 91, "#4a4658"); }
}
const crop = (s: Pix, x: number, w: number, h = s.h) => { const q = new Pix(w, h); q.draw(s, -x, 0); return q; };
/** The whole boat in the yard; `boards` of nine are under her. */
export const hullYard = (boards: number): Art => once(`hull${boards}`, () => { const p = hullPix({}); for (let i = 0; i < 6; i++) under(p, 30 + i * 21, i < boards - 3, i); p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax: 98, ay: 92 }; });
const waterline = (p: Pix, y: number) => { for (let j = y; j < p.h; j++) for (let x = 0; x < p.w; x++) p.data[j * p.w + x] = 0; };
/** Afloat: what lies under the water is not painted, the sea does that itself. */
export const hullSea = (name: string): Art => once(`sea${name}`, () => { const p = hullPix({ name, lit: true }); waterline(p, 78); p.selout(INK, 0.4, 0.2); waterline(p, 78); return { img: p.canvas(), ax: 98, ay: 76 }; });
/** The front half, with nothing behind it. */
export const bowSea = (name: string): Art => once(`bow${name}`, () => { const q = crop(hullPix({ name, lit: true }), 92, 104); for (let y = 45; y < 78; y++) { q.set(0, y, "#f0cc94"); q.set(1, y, (y >> 1) % 3 ? "#e0b478" : "#c08a54"); q.set(2, y, "#5a3828"); } waterline(q, 78); q.selout(INK, 0.4, 0.2); waterline(q, 78); return { img: q.canvas(), ax: 46, ay: 76 }; });
/** The back half in the yard: a stove, a lamp, and where the rest was the biggest window in Lowbell. */
export const sternHome = (): Art => once("stern", () => {
  const q = new Pix(116, HULL_H); q.draw(crop(hullPix({ lit: true }), 0, 93), 0, 0);
  q.rect(90, 24, 5, 62, "#8a5a3a"); q.vline(90, 24, 62, "#c88a54"); q.vline(94, 24, 62, "#5a3828"); q.rect(84, 24, 8, 22, "#ffdf92"); q.rect(86, 26, 4, 18, "#fff4cc"); q.hline(84, 34, 8, "#8a5a3a"); q.poly([[86, 18], [102, 22], [102, 26], [86, 24]], "#e86a3a"); q.hline(88, 20, 10, "#ffa070");
  q.rect(100, 80, 13, 4, "#a86c40"); q.hline(100, 80, 13, "#d8a070"); q.rect(101, 84, 2, 8, "#6e4230"); q.rect(110, 84, 2, 8, "#6e4230"); q.rect(103, 74, 5, 6, "#3a7478"); q.rect(104, 71, 1, 3, "#5ab87a"); q.set(103, 70, "#ff8ab0"); q.set(105, 69, "#ffd25c"); // a seat with a flower on it
  for (let i = 0; i < 3; i++) under(q, 28 + i * 22, i > 0, i + 2); q.selout(INK, 0.4, 0.2); return { img: q.canvas(), ax: 58, ay: 92 };
});
/** Bubbles and light along the waterline, drawn on every frame. */
export function wake(c: Ctx, x: number, y: number, w: number, t: number) { for (let i = 0; i < w; i += 7) { const k = Math.sin(t * 1.6 + i * 0.31) * 2, a = 0.35 + 0.3 * Math.sin(t * 2.1 + i); if (a < 0.2) continue; c.globalAlpha = a; c.fillStyle = i % 3 ? "#8ab4e8" : "#d8ecff"; c.fillRect(Math.round(x + i + k), Math.round(y + (i % 4 ? 0 : 1)), 5, 1); } c.globalAlpha = 1; }

// ---------------------------------------------------------------- the wall on the quay
export const quayWall = (open: boolean): Art => once(`quay${open}`, () => {
  const p = new Pix(82, 54), brick = (x: number, y: number, w: number, h: number, ok = (_x: number, _y: number) => true) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!ok(x + i, y + j)) continue; const row = Math.floor(j / 5), off = (row % 2) * 5, m = j % 5 === 4 || (i + off) % 10 === 9, n = hash2(Math.floor((i + off) / 10), row, 5); p.set(x + i, y + j, m ? "#3a2a38" : j % 5 === 0 ? "#b06a5a" : n > 0.7 ? "#84443e" : n < 0.2 ? "#a85a4a" : "#964e44"); } };
  if (!open) {
    brick(3, 12, 76, 32); p.rect(1, 8, 80, 5, "#8a86a0"); p.hline(1, 8, 80, "#c0bcd0"); p.hline(1, 12, 80, "#54506c"); for (let x = 12; x < 80; x += 14) p.vline(x, 9, 3, "#54506c");
    text(p, "12 FT", 9, 18, "#f0e8d8"); p.hline(9, 26, 18, "#f0e8d8"); p.set(10, 25, "#f0e8d8"); p.set(10, 27, "#f0e8d8"); p.set(25, 25, "#f0e8d8"); p.set(25, 27, "#f0e8d8"); // Odessa measured. Fuse drew.
    p.line(44, 18, 56, 32, "#8cf05a", 2); p.line(56, 18, 44, 32, "#8cf05a", 2); text(p, "HERE", 60, 30, "#8cf05a"); p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax: 41, ay: 44 };
  }
  const edge = (x: number, y: number) => (x < 40 ? x < 20 - (y - 12) * 0.12 + hash2(x >> 1, y >> 2, 3) * 5 : x > 62 + (y - 12) * 0.1 - hash2(x >> 1, y >> 2, 4) * 5);
  // planks down to the water: something wide has left here
  for (let j = 0; j < 22; j++) p.rect(18 - (j >> 2), 30 + j, 46 + (j >> 1), 1, j % 5 === 4 ? "#3a2830" : j % 5 === 0 ? "#a8794e" : "#8a5e40"); for (const x of [24, 40, 56]) p.vline(x, 30, 22, "#6a4632");
  brick(3, 12, 76, 32, edge); for (let x = 1; x < 81; x++) if (edge(x, 12)) { for (let y = 8; y < 13; y++) p.set(x, y, y === 8 ? "#c0bcd0" : y === 12 ? "#54506c" : "#8a86a0"); }
  for (const [x, y, r] of [[22, 43, 4], [29, 46, 3], [60, 42, 4], [67, 46, 3], [53, 47, 2]]) p.ball(x, y, r, r * 0.8, "#964e44", "#c07060", "#5a2c34"); text(p, "FT", 5, 18, "#f0e8d8"); p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax: 41, ay: 44 };
});

// ---------------------------------------------------------------- a whole door
export const doorSprite = (s: "leaf" | "frame" | "whole" | "open"): Art => art(`door${s}`, 44, 72, (p) => {
  const D = "#3a8a78", D2 = "#62bca0", D3 = "#235a58", O = "#9a6a42", O2 = "#c89058", O3 = "#5e3c2c";
  if (s !== "leaf") { p.rect(5, 5, 34, 61, O); p.hline(4, 4, 36, O2); p.rect(3, 5, 38, 4, O); p.hline(3, 8, 38, O3); p.vline(5, 9, 57, O2); p.vline(38, 9, 57, O3); for (let i = 0; i < 5; i++) p.hline(35, 60 - i * 7 - (i > 3 ? 5 : 0), 3, "#f0e0c0"); } // five lines, the last one very tall
  if (s === "frame") { for (let y = 10; y < 66; y++) for (let x = 9; x < 35; x++) p.data[y * p.w + x] = 0; return; }
  if (s === "open") { for (let y = 10; y < 66; y++) p.hline(9, y, 26, mix("#8af0e0", "#2a3a7a", Math.abs(y - 36) / 34)); for (let i = 0; i < 14; i++) p.set(11 + Math.floor(hash2(i, 1, 6) * 22), 12 + Math.floor(hash2(i, 2, 6) * 50), "#ffffff"); p.poly([[35, 10], [41, 14], [41, 70], [35, 65]], D3); return; }
  p.rect(9, 10, 26, 56, D); p.vline(9, 10, 56, D2); p.hline(9, 10, 26, D2); p.vline(34, 11, 55, D3);
  for (const [x, y, w, h] of [[12, 30, 9, 14], [23, 30, 9, 14], [12, 48, 9, 14], [23, 48, 9, 14]]) { p.rect(x, y, w, h, D3); p.rect(x + 1, y + 1, w - 1, h - 1, mix(D, D2, 0.25)); }
  p.disc(22, 20, 6, O3); p.disc(22, 20, 5, "#ffd88a"); p.vline(22, 15, 11, O3); p.hline(17, 20, 11, O3); p.disc(31, 42, 2, "#ffd25c"); p.set(30, 41, "#fff4c8"); p.rect(20, 27, 4, 2, "#ffd25c");
}, 22, 66);
export const doorMat = () => art("mat", 46, 14, (p) => { p.ellipse(23, 7, 21, 5, "#6a4a3a"); p.rect(4, 3, 38, 8, "#8a5e42"); p.hline(4, 3, 38, "#b08058"); text(p, "YOU AGAIN", 6, 5, "#2e1e22"); }, 23, 6);

// ---------------------------------------------------------------- windows
/** Number thirteen: a light, a curtain that has been bought, and a suitcase with something growing in it. */
export const windowHome = (): Art => art("win13", 34, 34, (p) => {
  p.rect(5, 2, 24, 20, "#4a3440"); p.rect(7, 4, 20, 16, "#ffd488"); p.rect(8, 5, 18, 7, "#ffeab8"); p.vline(17, 4, 16, "#6a4634"); p.hline(7, 11, 20, "#6a4634"); p.poly([[7, 4], [12, 4], [7, 15]], "#c86a8a"); p.poly([[27, 4], [22, 4], [27, 15]], "#c86a8a"); p.rect(13, 13, 5, 7, "#5a3a4a"); p.disc(15, 12, 2, "#5a3a4a"); // his hat
  p.rect(6, 22, 22, 8, "#8a5a3a"); p.hline(6, 22, 22, "#c08a58"); p.rect(8, 22, 2, 8, "#5a3828"); p.rect(24, 22, 2, 8, "#5a3828"); p.rect(15, 25, 4, 2, "#ffd25c"); for (let i = 0; i < 9; i++) { p.vline(8 + i * 2, 18 + (i % 3), 4, "#4a9a5a"); p.set(8 + i * 2, 17 + (i % 3), ["#ff8ab0", "#ffe27a", "#c8a0ff"][i % 3]); }
}, 17, 30, false);
export const windowLantern = (): Art => art("winlamp", 28, 26, (p) => { p.rect(3, 2, 22, 21, "#3a2c3a"); p.rect(5, 4, 18, 17, "#6a4838"); p.rect(5, 4, 18, 9, "#8a6248"); p.disc(14, 14, 6, "#ffc870"); p.disc(14, 14, 4, "#ffe8b0"); p.rect(11, 9, 6, 2, "#4a4a5a"); p.rect(12, 11, 4, 6, "#fff8d8"); p.rect(11, 17, 6, 2, "#4a4a5a"); p.set(16, 14, "#c08a3a"); p.vline(14, 5, 4, "#4a4a5a"); p.vline(4, 2, 21, "#5a4650"); p.hline(2, 23, 24, "#8a7484"); }, 14, 24, false);

// ---------------------------------------------------------------- the shelf, the board at the stall, a chair, a candle
export const shelf = (n: number): Art => art(`shelf${n}`, 44, 50, (p) => {
  p.rect(4, 6, 36, 40, "#7a4e34"); p.rect(7, 9, 30, 34, "#3a2430"); p.hline(4, 6, 36, "#b07c50"); p.vline(4, 6, 40, "#a87048"); p.rect(2, 3, 40, 4, "#96623e"); p.hline(2, 3, 40, "#c89058"); for (const y of [20, 32]) { p.rect(7, y, 30, 2, "#96623e"); p.hline(7, y, 30, "#c89058"); }
  const C = ["#d8584a", "#4a8ac8", "#e8b040", "#6ab87a", "#b06ac8", "#f0e0c0", "#3ab0b0", "#e88ab0"]; let k = 0; for (const y of [9, 22, 34]) { let x = 8; while (x < 34) { const w = 2 + (hash2(x, y, 11) > 0.6 ? 1 : 0), h = 7 + Math.floor(hash2(x, y, 12) * 3); if (k < n * 6) { const c = C[Math.floor(hash2(x, y, 13) * C.length)]; p.rect(x, y + 11 - h - (y > 30 ? 2 : 0), w, h, c); p.vline(x, y + 11 - h - (y > 30 ? 2 : 0), h, lighten(c, 0.3)); } k++; x += w + (hash2(x, y, 14) > 0.85 ? 2 : 0); } }
  p.rect(10, 44, 24, 5, "#f0e4c8"); text(p, "READ", 14, 44, "#8a3a4a");
}, 22, 47);
export const soupBoard = (): Art => art("soup", 34, 40, (p) => { p.poly([[5, 4], [29, 4], [32, 37], [2, 37]], "#8a5e40"); p.poly([[8, 7], [26, 7], [28, 33], [6, 33]], "#2a3440"); text(p, "SUNDAY", 6, 9, "#ffe0a0"); text(p, "SOUP", 10, 16, "#ffb45a"); p.ellipse(17, 28, 7, 3, "#f0e8d8"); p.ellipse(17, 26, 6, 2, "#e8a050"); p.set(14, 26, "#7ae08a"); p.set(19, 27, "#fff8e8"); p.vline(14, 21, 3, "#c8d0e0"); p.vline(19, 20, 4, "#c8d0e0"); p.hline(5, 4, 24, "#c89058"); }, 17, 37);
export const pot = (): Art => art("pot", 40, 34, (p) => { p.rect(8, 27, 4, 5, "#3a3448"); p.rect(28, 27, 4, 5, "#3a3448"); p.ellipse(20, 19, 15, 11, "#5a5a74"); p.ellipse(17, 17, 9, 7, "#74748e"); p.ellipse(20, 10, 15, 4.5, "#8a8aa4"); p.ellipse(20, 10, 13, 3.2, "#c8843a"); p.ellipse(16, 9, 5, 1.2, "#e8b060"); p.set(24, 11, "#7ae08a"); p.set(12, 10, "#7ae08a"); p.line(26, 9, 36, 0, "#a87048", 2); p.rect(3, 14, 3, 4, "#3a3448"); p.rect(34, 14, 3, 4, "#3a3448"); }, 20, 31);
export const chair = (): Art => art("chair", 20, 26, (p) => { p.rect(4, 2, 12, 12, "#a86c40"); p.rect(6, 4, 8, 3, "#5e3c2c"); p.rect(6, 9, 8, 3, "#5e3c2c"); p.rect(3, 14, 14, 4, "#c08a54"); p.hline(3, 14, 14, "#e0ac74"); p.rect(4, 18, 2, 6, "#7a4e34"); p.rect(14, 18, 2, 6, "#7a4e34"); }, 10, 24);
export const candle = (i: number): Art => art(`candle${i % 3}`, 11, 15, (p) => { const h = [6, 4, 7][i % 3]; p.rect(3, 13 - h, 5, h, "#f0e4cc"); p.vline(3, 13 - h, h, "#ffffff"); p.vline(7, 13 - h, h, "#c0a890"); p.vline(5, 10 - h, 3, "#ffd25c"); p.set(5, 9 - h, "#fff8d8"); }, 5, 13);

// ---------------------------------------------------------------- the long wall
type Panel = (p: Pix, x: number, y: number) => void;
const sky = (p: Pix, x: number, y: number, a: string, b: string) => { for (let j = 0; j < 20; j++) p.hline(x, y + j, 20, mix(a, b, Math.floor(j / 4) / 4)); };
const PANEL: Record<QuestId | "you", Panel> = {
  monday: (p, x, y) => { sky(p, x, y, "#3a4a8a", "#8a6ab0"); p.rect(x, y + 14, 20, 6, "#4a9a5a"); p.rect(x + 14, y + 4, 6, 13, "#f0e8d8"); p.vline(x + 16, y + 4, 13, "#b0a498"); p.ellipse(x + 7, y + 13, 5, 3, "#c08a58"); p.disc(x + 11, y + 8, 3, "#d8a870"); p.set(x + 12, y + 8, INK); p.set(x + 14, y + 9, INK); p.line(x + 3, y + 11, x + 1, y + 7, "#c08a58", 2); p.rect(x + 9, y + 11, 4, 1, "#e8443a"); },
  lamp: (p, x, y) => { sky(p, x, y, "#1a1c3a", "#4a3a6a"); p.disc(x + 10, y + 8, 7, "#7a4a7a"); p.disc(x + 10, y + 8, 5, "#ff8ad0"); p.disc(x + 10, y + 8, 3, "#ffe0f4"); p.rect(x + 9, y + 13, 2, 7, "#2a2438"); rows(p, MOTH[0], { w: "#ffe0a0", W: "#ffb45a", k: INK }, x + 6, y + 5); },
  boat: (p, x, y) => { sky(p, x, y, "#ff9a6a", "#ffd89a"); p.rect(x, y + 14, 20, 6, "#2a6a9a"); p.hline(x + 2, y + 16, 6, "#7ac0e8"); p.poly([[x + 1, y + 9], [x + 18, y + 7], [x + 15, y + 15], [x + 4, y + 15]], "#a86c40"); p.rect(x + 4, y + 5, 6, 5, "#3a7478"); p.vline(x + 13, y + 1, 7, "#5a3828"); p.poly([[x + 14, y + 1], [x + 19, y + 3], [x + 14, y + 5]], "#e8443a"); },
  suitcase: (p, x, y) => { sky(p, x, y, "#5a3a6a", "#c86a7a"); p.rect(x + 3, y + 8, 14, 9, "#b07c50"); p.rect(x + 7, y + 5, 6, 3, "#5a3828"); p.rect(x + 8, y + 6, 4, 2, "#c86a7a"); p.vline(x + 6, y + 8, 9, "#6e4230"); p.vline(x + 13, y + 8, 9, "#6e4230"); p.rect(x + 9, y + 10, 2, 2, "#ffd25c"); p.set(x + 10, y + 3, "#ffe27a"); p.set(x + 5, y + 5, "#ff8ab0"); p.set(x + 15, y + 4, "#ff8ab0"); },
  page: (p, x, y) => { sky(p, x, y, "#e8a0c0", "#ffe0c8"); p.poly([[x + 1, y + 6], [x + 9, y + 8], [x + 9, y + 18], [x + 1, y + 15]], "#fff8ec"); p.poly([[x + 19, y + 6], [x + 10, y + 8], [x + 10, y + 18], [x + 19, y + 15]], "#f4e6d2"); for (let i = 0; i < 3; i++) { p.hline(x + 3, y + 10 + i * 2, 5, "#a08a9a"); } text(p, "7", x + 13, y + 10, "#c8443a"); p.disc(x + 14, y + 3, 1, "#ffd25c"); },
  soup: (p, x, y) => { sky(p, x, y, "#2a4a5a", "#5a8a7a"); p.ellipse(x + 10, y + 13, 8, 5, "#e8443a"); p.ellipse(x + 10, y + 10, 8, 3, "#f0e0c8"); p.ellipse(x + 10, y + 10, 6, 2, "#e8a050"); p.set(x + 8, y + 10, "#7ae08a"); for (let i = 0; i < 3; i++) { p.set(x + 6 + i * 4, y + 5, "#e8f0f8"); p.set(x + 7 + i * 4, y + 3, "#e8f0f8"); p.set(x + 6 + i * 4, y + 1, "#c8d8e8"); } },
  door: (p, x, y) => { sky(p, x, y, "#d8c08a", "#8ab87a"); p.rect(x + 5, y + 2, 10, 17, "#6e4230"); p.rect(x + 6, y + 3, 8, 16, "#3a8a78"); p.disc(x + 10, y + 7, 2, "#ffe0a0"); p.set(x + 12, y + 12, "#ffd25c"); for (let i = 0; i < 3; i++) p.line(x + 1, y + 6 + i * 3, x + 3, y + 7 + i * 3, "#4a3a4a"); },
  verse: (p, x, y) => { sky(p, x, y, "#2a5a4a", "#a8d86a"); for (let i = 0; i < 4; i++) p.hline(x, y + 5 + i * 3, 20, "#f0f0d0"); for (const [u, v] of [[3, 12], [7, 9], [16, 7]]) { p.disc(x + u, y + v, 1.5, INK); p.vline(x + u + 1, y + v - 6, 6, INK); } p.rect(x + 10, y + 4, 4, 11, mix("#2a5a4a", "#a8d86a", 0.5)); },
  lantern: (p, x, y) => { sky(p, x, y, "#1c1a30", "#3a2c4a"); p.disc(x + 10, y + 11, 8, "#5a4430"); p.disc(x + 10, y + 11, 6, "#c8843a"); p.rect(x + 7, y + 6, 7, 10, "#3a3448"); p.rect(x + 8, y + 8, 5, 6, "#ffe8a0"); p.rect(x + 9, y + 3, 3, 3, "#5a5470"); p.vline(x + 13, y + 9, 3, "#8a6a4a"); },
  you: (p, x, y) => { sky(p, x, y, "#ffd25c", "#ff8a5a"); p.disc(x + 10, y + 12, 6, "#2a2038"); p.poly([[x + 4, y + 10], [x + 5, y + 2], [x + 9, y + 7]], "#2a2038"); p.poly([[x + 16, y + 10], [x + 15, y + 2], [x + 11, y + 7]], "#2a2038"); p.set(x + 8, y + 11, "#fff8d0"); p.set(x + 12, y + 11, "#fff8d0"); p.rect(x + 2, y + 17, 16, 3, "#2a2038"); },
};
const ORDER: (QuestId | "you")[] = ["monday", "lamp", "boat", "suitcase", "page", "soup", "door", "verse", "lantern", "you"];
/** Ten fields; what has not happened yet is a chalk line. */
export const longWall = (done: string[]): Art => once(`wall${done.join()}`, () => {
  const p = new Pix(126, 66); for (let j = 0; j < 50; j++) for (let i = 0; i < 118; i++) { const r = Math.floor(j / 6), o = (r % 2) * 7, m = j % 6 === 5 || (i + o) % 14 === 13; p.set(4 + i, 12 + j, m ? "#3a3650" : j % 6 === 0 ? "#76708e" : hash2(Math.floor((i + o) / 14), r, 8) > 0.7 ? "#58536e" : "#625d7a"); }
  p.rect(2, 7, 122, 6, "#8a86a0"); p.hline(2, 7, 122, "#b8b4c8"); p.hline(2, 12, 122, "#4a4660");
  ORDER.forEach((id, i) => { const x = 8 + (i % 5) * 22, y = 15 + Math.floor(i / 5) * 23; if (done.includes(id)) { p.rect(x - 1, y - 1, 22, 22, "#2a2038"); PANEL[id](p, x, y); if (i % 3 === 1) p.vline(x + 4, y + 20, 3, "#ff8ad0"); } else for (let k = 0; k < 20; k += 3) { p.set(x + k, y, "#c8c4d8"); p.set(x + k, y + 19, "#c8c4d8"); p.set(x, y + k, "#c8c4d8"); p.set(x + 19, y + k, "#c8c4d8"); } });
  p.selout(INK, 0.4, 0.2); return { img: p.canvas(), ax: 63, ay: 61 };
});
export const panelPicture = (id: QuestId | "you"): string => once(`pan${id}`, () => { const p = new Pix(22, 22); p.rect(0, 0, 22, 22, "#2a2038"); PANEL[id](p, 1, 1); return p.url(); });

// ---------------------------------------------------------------- small things
const STONES: [number, number][] = [[20, 9], [17, 8], [15, 7], [12, 7], [10, 6], [8, 6]];
export const stone = (i: number): Art => { const [w, h] = STONES[i % 6]; return art(`stone${i % 6}`, w + 4, h + 4, (p) => { p.ball(2 + w / 2, 2 + h / 2, w / 2, h / 2, ["#7a7690", "#8a8278", "#6e6a88"][i % 3], ["#b0acc4", "#c0b6a4", "#a09cb8"][i % 3], "#46425e"); }, (w + 4) >> 1, h + 2); };
export const stoneH = (i: number) => STONES[i % 6][1] - 1;
const small: Record<string, () => Art> = {
  towel: () => art("towel", 28, 16, (p) => { p.rect(4, 5, 20, 8, "#f0e8dc"); p.hline(4, 5, 20, "#ffffff"); p.hline(4, 9, 20, "#c8b8b0"); p.hline(4, 12, 20, "#b0a0a0"); p.vline(8, 5, 8, "#e87a8a"); p.vline(10, 5, 8, "#e87a8a"); for (let i = 0; i < 4; i++) { p.data[(5 + i * 2) * 28 + 23] = 0; p.data[(6 + i * 2) * 28 + 22] = 0; } text(p, "7", 15, 6, "#8a4a5a"); }),
  hole: () => art("hole", 46, 22, (p) => { for (const [x, y, r] of [[16, 11, 12], [35, 14, 8]]) { p.ellipse(x, y, r, r * 0.5, "#6a4636"); p.ellipse(x, y - 1, r - 1, r * 0.45, "#8a6044"); p.ellipse(x, y, r - 4, r * 0.32, "#1c121c"); p.ellipse(x + 1, y + 1, r - 6, r * 0.2, "#0c0810"); } p.ball(5, 15, 3, 2, "#8a6044", "#b08058", "#4a3028"); p.ball(27, 6, 2, 2, "#8a6044", "#b08058", "#4a3028"); }, 20, 14),
  bowl: () => art("bowl", 22, 13, (p) => { p.ellipse(11, 7, 8, 4, "#4a7ab8"); p.ellipse(11, 5, 8, 3, "#8ab4e0"); p.ellipse(11, 5, 6, 2, "#dce8f4"); p.hline(5, 9, 12, "#e8f0f8"); p.set(9, 5, "#a8c0d8"); }),
  leaves: () => art("leaves", 50, 24, (p) => { for (let i = 0; i < 110; i++) { const a = hash2(i, 1, 21) * 6.28, r = 0.55 + hash2(i, 2, 21) * 0.45, c = ["#b0602c", "#d8893a", "#8a4a2c", "#c8a040", "#a83a2c"][Math.floor(hash2(i, 3, 21) * 5)], x = 25 + Math.cos(a) * 20 * r, y = 13 + Math.sin(a) * 8 * r; p.rect(x, y, 3, 2, c); p.set(x, y, lighten(c, 0.35)); } p.ellipse(25, 13, 10, 3.5, "#5a3428"); p.ellipse(25, 12, 8, 2.4, "#6e4230"); }, 25, 14),
  frame: () => art("frame", 40, 34, (p) => { for (const [x, y, u, v] of [[2, 2, 1, 1], [37, 2, -1, 1], [2, 31, 1, -1], [37, 31, -1, -1]]) for (let i = 0; i < 8; i++) { p.set(x + i * u, y, "#fff8e0"); p.set(x, y + i * v, "#fff8e0"); } p.hline(17, 16, 6, "#ff6a5a"); p.vline(19, 14, 6, "#ff6a5a"); }, 20, 48),
  board: () => { const f = deckFrame("tag", 2); return { img: f.img, ax: f.ax, ay: f.ay }; },
  mint: () => art("mint", 18, 18, (p) => { p.vline(9, 6, 10, "#4a8a6a"); for (const [x, y] of [[5, 5], [12, 4], [4, 10], [13, 9], [9, 2]]) { p.ellipse(x, y, 2.4, 1.8, "#7ae0b0"); p.set(x - 1, y - 1, "#e0fff0"); p.set(x, y, "#3a9a7a"); } }),
  salt: () => art("salt", 22, 11, (p) => { p.ellipse(11, 7, 9, 3, "#c8d0e4"); p.ellipse(10, 6, 7, 2, "#ffffff"); for (let i = 0; i < 6; i++) p.set(3 + i * 3, 3 + (i % 3), "#ffffff"); }),
  leaf: () => leafSprite(0), pot,
  tube: () => art("tube", 24, 14, (p) => { p.line(4, 10, 19, 4, "#ff8ad8", 4); p.line(4, 9, 19, 3, "#ffe0f6", 2); p.rect(2, 8, 4, 5, "#8a8aa4"); p.set(2, 13, "#c8c8d8"); p.set(20, 2, "#ffffff"); p.set(21, 5, "#ffffff"); }),
  book: () => art("book", 20, 18, (p) => { p.poly([[2, 5], [14, 2], [18, 12], [6, 16]], "#c84a6a"); p.poly([[3, 6], [13, 3], [14, 5], [4, 8]], "#ff8aa0"); p.poly([[6, 16], [18, 12], [18, 14], [6, 17]], "#f8f0e0"); text(p, "7", 9, 7, "#ffe08a"); }),
  jar: () => art("jar", 16, 20, (p) => { p.rect(4, 5, 8, 12, "#8ab8c8"); p.rect(3, 7, 10, 10, "#a0ccd8"); p.vline(4, 7, 9, "#f0ffff"); p.vline(11, 7, 9, "#5a8aa0"); p.rect(4, 3, 8, 2, "#c8e8f0"); p.hline(4, 16, 8, "#4a7a90"); }),
  jarlid: () => art("jarlid", 16, 20, (p) => { p.rect(3, 7, 10, 10, "#a0ccd8"); p.vline(4, 7, 9, "#f0ffff"); p.vline(11, 7, 9, "#5a8aa0"); p.rect(3, 2, 10, 4, "#d8a040"); p.hline(3, 2, 10, "#ffe090"); p.hline(4, 16, 8, "#4a7a90"); }),
  pencil: () => art("pencil", 16, 10, (p) => { p.line(4, 7, 11, 4, "#f0b840", 3); p.line(4, 6, 11, 3, "#ffe08a"); p.rect(2, 6, 2, 3, "#e87a8a"); p.set(13, 3, "#f0d8b0"); p.set(14, 2, INK); }),
  pan: () => art("pan", 32, 16, (p) => { p.ellipse(12, 9, 9, 5, "#b0603a"); p.ellipse(12, 7, 9, 3.5, "#e89a5a"); p.ellipse(12, 7, 7, 2.4, "#7a3a2c"); p.set(7, 6, "#ffe0b0"); p.rect(20, 7, 10, 2, "#c87a48"); p.set(28, 7, "#4a2c28"); }, 14, 13),
  king: () => art("king", 12, 20, (p) => { p.rect(5, 1, 2, 5, "#ffffff"); p.rect(4, 2, 4, 2, "#ffffff"); p.ball(6, 8, 3, 3, "#e8e4dc", "#ffffff", "#a8a0b0"); p.rect(4, 11, 4, 5, "#e8e4dc"); p.vline(7, 11, 5, "#a8a0b0"); p.rect(2, 15, 8, 3, "#e8e4dc"); p.hline(2, 15, 8, "#ffffff"); }),
  key: () => art("key", 16, 10, (p) => { p.disc(4, 5, 3, "#d8b050"); p.disc(4, 5, 1, "#2a2038"); p.rect(7, 4, 7, 2, "#d8b050"); p.rect(10, 6, 1, 2, "#d8b050"); p.rect(13, 6, 1, 2, "#d8b050"); p.hline(7, 4, 7, "#ffe8a0"); p.line(1, 8, 3, 9, "#e8443a", 2); }),
  umbrella: () => art("umb", 14, 34, (p) => { p.poly([[7, 2], [11, 20], [3, 20]], "#c8323a"); p.poly([[7, 2], [8, 20], [5, 20]], "#f0605a"); p.rect(6, 20, 2, 9, "#7a4e34"); p.line(7, 29, 10, 31, "#7a4e34", 2); p.set(10, 28, "#7a4e34"); }),
  umbrellaOpen: () => art("umbo", 48, 58, (p) => { p.rect(23, 14, 2, 42, "#7a4e34"); p.vline(23, 14, 42, "#b07c50"); for (let x = 2; x < 46; x++) { const k = (x - 24) / 22, y = Math.round(20 - Math.sqrt(1 - k * k) * 18), s = Math.floor((x - 2) / 8.8) % 2; p.vline(x, y, 20 - y + Math.round(Math.abs(Math.sin(((x - 2) / 8.8) * 3.14)) * -2 + 2), s ? "#e8484a" : "#b82a38"); p.set(x, y, "#ff9a8a"); } p.rect(23, 0, 2, 3, "#e8d0a0"); }, 24, 56),
  snail: () => art("snail", 22, 15, (p) => { p.rect(3, 11, 15, 2, "#c8a878"); p.rect(15, 8, 4, 4, "#d8bc8c"); p.vline(16, 5, 3, "#d8bc8c"); p.vline(19, 5, 3, "#d8bc8c"); p.set(16, 4, INK); p.set(19, 4, INK); p.ball(9, 7, 5, 5, "#b0604a", "#e89a70", "#6a3040"); p.disc(9, 7, 2, "#6a3040"); p.set(9, 7, "#e89a70"); }),
  wood: () => art("wood", 40, 24, (p) => { for (const [a, b, c, d] of [[6, 20, 30, 12], [10, 12, 34, 20], [14, 21, 24, 5], [27, 21, 17, 5]]) { p.line(a, b, c, d, "#6e4a38", 4); p.line(a, b - 1, c, d - 1, "#a07850", 1); } p.disc(6, 20, 2, "#c89a68"); p.disc(34, 20, 2, "#c89a68"); }, 20, 21),
  cup: () => art("cup", 16, 18, (p) => { p.poly([[3, 6], [13, 6], [11, 16], [5, 16]], "#f0e0c8"); p.rect(2, 4, 12, 3, "#8a4a3a"); p.hline(2, 4, 12, "#c07a5a"); p.rect(4, 9, 8, 4, "#e87a5a"); p.set(7, 10, "#fff4e0"); p.set(9, 10, "#fff4e0"); }),
  kite: () => art("kite", 26, 32, (p) => { p.poly([[13, 1], [24, 12], [13, 28], [2, 12]], "#e8443a"); p.poly([[13, 1], [13, 28], [2, 12]], "#ff7a5a"); p.poly([[13, 12], [24, 12], [13, 28]], "#ffd25c"); p.vline(13, 1, 28, "#5a2c34"); p.hline(2, 12, 23, "#5a2c34"); p.set(13, 29, "#5a2c34"); }, 13, 14),
  stones: () => stone(0),
  chalk: () => art("chalk", 14, 12, (p) => { p.line(3, 8, 9, 4, "#f8f0e8", 3); p.set(11, 9, "#ffffff"); p.set(2, 4, "#ffffff"); }),
  parcel: () => art("parcel", 22, 20, (p) => { p.rect(3, 5, 16, 12, "#b88a58"); p.rect(3, 3, 16, 4, "#d8ac74"); p.rect(10, 3, 3, 14, "#e8443a"); p.hline(3, 10, 16, "#e8443a"); p.rect(14, 12, 4, 3, "#f8f0e0"); }),
};
export const smallArt = (k: string): Art | null => small[k]?.() ?? null;
/** A shy leaf: 0 shut, 1 thinking about it, 2 open. */
export function leafSprite(s: number): Art { return art(`leaf${s}`, 32, 26, (p) => { p.vline(16, 12, 12, "#3a7a5a"); p.vline(17, 12, 12, "#2a5a4a"); const L = "#5ac87a", H = "#b0f0a0", D = "#2a7a5a"; if (s === 0) { p.ellipse(16, 9, 2.5, 7, L); p.vline(15, 4, 8, H); p.vline(18, 5, 8, D); } else { const w = s === 1 ? 6 : 12; p.poly([[16, 14], [16 - w, 8 - s], [16 - w * 0.5, 2], [16, 8]], L); p.poly([[17, 14], [17 + w, 8 - s], [17 + w * 0.5, 2], [17, 8]], mix(L, D, 0.35)); p.line(16, 13, 16 - w + 2, 7 - s, H); p.line(17, 13, 17 + w - 2, 7 - s, D); if (s === 2) { p.disc(16, 6, 2, "#ffe08a"); p.set(16, 5, "#ffffff"); } } }, 16, 23); }
/** The signpost of the woods: up, left, at whoever reads it, right. */
export const signSprite = (d: number): Art => art(`sign${d}`, 52, 58, (p) => {
  p.rect(24, 14, 4, 40, "#7a5238"); p.vline(24, 14, 40, "#a87850"); p.vline(27, 14, 40, "#4a3028"); const W = "#c89a68", H = "#e8c490", D = "#7a5238";
  if (d === 0) { p.poly([[21, 36], [31, 36], [31, 10], [26, 3], [21, 10]], W); p.vline(21, 10, 26, H); for (let i = 0; i < 7; i++) text(p, "LOWBELL"[i], 25, 9 + i * 0 + i * 4 - (i > 5 ? 0 : 0), "#3a2430"); }
  else if (d === 2) { p.poly([[9, 16], [43, 16], [43, 28], [26, 34], [9, 28]], W); p.hline(9, 16, 34, H); text(p, "LOWBELL", 12, 20, "#3a2430"); }
  else { const r = d === 3; p.poly(r ? [[12, 16], [42, 16], [49, 22], [42, 28], [12, 28]] : [[40, 16], [10, 16], [3, 22], [10, 28], [40, 28]], W); p.hline(r ? 12 : 10, 16, 30, H); p.hline(r ? 12 : 10, 27, 30, D); text(p, "LOWBELL", 12 + (r ? 2 : 0), 20, "#3a2430"); }
}, 26, 54);
/** The bicycle of the Cold Store, sixty years later. */
export const bicycle = (): Art => art("bike", 46, 32, (p) => { for (const x of [11, 34]) { p.disc(x, 21, 8, "#c8ccd8"); p.disc(x, 21, 6.6, INK); for (let y = 13; y < 30; y++) for (let i = x - 8; i < x + 9; i++) if (Math.hypot(i + 0.5 - x, y + 0.5 - 21) < 6) p.data[y * p.w + i] = 0; p.hline(x - 6, 21, 12, "#8a8ea4"); p.vline(x, 15, 12, "#8a8ea4"); } p.line(11, 21, 18, 10, "#e85a4a", 2); p.line(18, 10, 31, 10, "#e85a4a", 2); p.line(22, 22, 31, 10, "#c8323a", 2); p.line(18, 10, 22, 22, "#c8323a", 2); p.line(11, 21, 22, 22, "#c8323a", 2); p.line(31, 7, 34, 21, "#e85a4a", 2); p.rect(14, 7, 8, 2, "#4a3028"); p.rect(28, 5, 7, 2, "#4a3028"); p.disc(35, 8, 2, "#ffd25c"); p.rect(36, 9, 7, 6, "#a8784a"); }, 23, 29);

// ---------------------------------------------------------------- signs over heads and on the map
export type Sign = "!" | "?" | "...";
const BANG = ["..ooooo..", ".ohhhhgo.", ".ohggggo.", ".ohggggo.", ".ohggggo.", ".oohggoo.", "..ohggo..", "..ohgo...", "..oooo...", ".oohgoo..", ".ohhggo..", ".oggggo..", "..oooo..."], HOOK = ["..ooooo..", ".ohhhggo.", "ohhooggGo", "oggo.oggo", ".oo.ohggo", "...ohggo.", "..ohggo..", "..ohgo...", "..oooo...", "..ohgo...", "..oggo...", "..oooo..."];
export const questSign = (s: Sign, col: Color): HTMLCanvasElement => once(`sign${s}${col}`, () => { const p = new Pix(13, 17); rows(p, s === "!" ? BANG : HOOK, { o: INK, h: lighten(col, 0.6), g: col, G: darken(col, 0.3) }, 2, 2); return p.canvas(); });
/** The pin on the map: a drop in the colour of the story with a dark heart. */
export const mapPin = (col: Color, big = true): HTMLCanvasElement => once(`pin${col}${big}`, () => { const p = big ? new Pix(15, 19) : new Pix(9, 11); if (big) { p.disc(7, 7, 6, col); p.poly([[2, 9], [13, 9], [7.5, 18]], col); p.disc(5.5, 5, 2, lighten(col, 0.6)); p.disc(7, 7, 2.5, INK); p.outline(INK, false); } else { p.disc(4, 4, 3, col); p.poly([[2, 5], [7, 5], [4.5, 10]], col); p.set(4, 4, INK); p.set(3, 3, "#ffffff"); p.outline(INK, false); } return p.canvas(); });
/** Keepsakes for the page of the journal. */
export const keepPicture = (k: KeepId): string => once(`keep${k}`, () => { const p = new Pix(20, 20); if (k === "moth") rows(p, MOTH[0], { w: "#ffe0a0", W: "#ffb45a", k: "#5a3a2a" }, 6, 6); else if (k === "crane") rows(p, CRANE[0], CR, 4, 5); else if (k === "notes") { for (const [x, y] of [[5, 13], [12, 10]]) { p.disc(x, y, 2, "#a8e07a"); p.vline(x + 2, y - 8, 8, "#a8e07a"); } p.hline(7, 4, 8, "#a8e07a"); p.line(7, 5, 14, 2, "#a8e07a", 2); } else if (k === "glow") { p.disc(10, 10, 7, "#6a4a2a"); p.disc(10, 10, 5, "#d8933a"); p.disc(10, 10, 3, "#fff0b0"); } else { for (let i = 0; i < 3; i++) for (let y = 0; y < 13; y++) p.set(5 + i * 5 + Math.round(Math.sin(y * 0.8 + i) * 1.4), 3 + y, mix("#ffffff", "#ffc080", y / 13)); } p.outline(INK); return p.url(); });
const CRANE = [["...ww.......", "...wWw......", "w...wWw.....", "wWw.wWWw....", ".wWwwWWWw.wo", "..wWWWWWWww.", "...wWWWww...", "....www....."], ["............", "............", "w...........", "wWw......wo.", ".wWwwwwwww..", "..wWWWWWw...", "...wWWWw....", "....wWw....."]], CR = { w: "#ffffff", W: "#dcd4e8", o: "#e8443a" };
export const crane = (f: number): Art => art(`crane${f % 2}`, 14, 10, (p) => rows(p, CRANE[f % 2], CR), 7, 5);

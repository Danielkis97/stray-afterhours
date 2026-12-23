// The small furniture of the streets, painted by hand: sleeping cats, rubbish bags, menu boards, steamers, blade signs,
// washing, carpets. Placed by gfx/citydress. The bigger things there come out of Blender (gfx/streetatlas).
import { Pix, mix } from "./pixel";

const INK = "#16121f";
/** ax, ay: where its foot is. emit: what shines by itself. */
export type Piece = { img: HTMLCanvasElement; ax: number; ay: number; emit?: HTMLCanvasElement };
const cache = new Map<string, Piece>();
function make(key: string, w: number, h: number, paint: (p: Pix, e: Pix) => void, o: { lit?: boolean; bare?: boolean; ax?: number; ay?: number } = {}): Piece {
  let s = cache.get(key); if (s) return s; const p = new Pix(w, h), e = new Pix(w, h); paint(p, e); if (!o.bare) p.outline(INK);
  s = { img: p.canvas(), ax: o.ax ?? w >> 1, ay: o.ay ?? h - 1, emit: o.lit ? e.canvas() : undefined }; cache.set(key, s); return s;
}
const rows = (p: Pix, x: number, y: number, art: string[], pal: Record<string, string>) => art.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const c = pal[r[i]]; if (c) p.set(x + i, y + j, c); } });
const shadow = (p: Pix, cx: number, y: number, rx: number) => { for (let v = -2; v <= 2; v++) for (let u = -rx; u <= rx; u++) if ((u * u) / (rx * rx) + (v * v) / 5 <= 1) p.set(cx + u + 1, y + v, "#05060c66"); };

// ---- Cats. They were here first.
const COATS = [["#d8863c", "#f2b26a", "#9a5426"], ["#6a6e82", "#a0a6ba", "#42465c"], ["#363248", "#5c5672", "#201c2c"], ["#d8c8ac", "#f4ead6", "#9c8870"], ["#c8a088", "#f0e4d8", "#6a4a40"]];
const CAT = ["..k...k...........", ".kBk.kBk.kkkkk....", ".kBBkBBkkLLLLLkk..", "kBBBBBBBkLLLBBBBk.", "kBeBBeBBBBBBBBBBBk", "kBBBBBBBBBBBBBSBBk", ".kBBpBBBBBBBSSBBBk", ".kkBBBBkSSSSSBBBk.", "kBBkkkkBBBBBBBBk..", "kLBBBBBBBBSSSkk...", ".kkkkkkkkkkkk....."];
/** A cat curled up; it breathes, and lifts a lid when somebody comes close. */
export const cat = (coat: number, breath: number, awake: boolean, flip: boolean) => make(`cat${coat}${breath}${awake}${flip}`, 22, 15, (p) => {
  const [B, L, S] = COATS[coat % COATS.length], q = new Pix(18, 12); shadow(p, 10, 12, 9);
  rows(q, 0, breath ? 0 : 1, breath ? CAT : [...CAT.slice(0, 5), ...CAT.slice(6)], { k: INK, B, L, S, e: awake ? "#c8f06a" : S, p: "#e89a9a" }); if (coat === 4) for (const [x, y] of [[10, 3], [11, 3], [12, 4], [3, 2], [14, 5]]) q.set(x, y, "#3a2a30"); p.draw(q, 2, 2, flip);
}, { bare: true, ay: 12 });

// ---- What leans against a wall.
export const bags = (v: number) => make(`bags${v}`, 30, 20, (p) => {
  const T = [["#2e2c3e", "#565572", "#191722"], ["#2c3e4e", "#527088", "#182430"], ["#4a4438", "#76705c", "#2a261e"]][v % 3]; shadow(p, 14, 17, 12);
  const bag = (x: number, y: number, r: number) => { p.ball(x, y, r, r * 0.86, T[0], T[1], T[2]); p.poly([[x - 2, y - r * 0.8], [x - 3, y - r - 3], [x, y - r - 1], [x + 3, y - r - 3], [x + 2, y - r * 0.8]], T[1]); p.set(x - Math.round(r * 0.5), y - Math.round(r * 0.3), "#a8a8c4"); p.line(x - r * 0.5, y - r * 0.1, x - r * 0.65, y + r * 0.3, T[1]); p.line(x + 1, y - r * 0.6, x + r * 0.5, y + r * 0.2, T[2]); };
  if (v % 2 === 0) bag(20, 11, 6); bag(9, 11, 6); if (v > 2) bag(15, 12, 5);
});
export const menuBoard = (v: number) => make(`menu${v}`, 18, 24, (p) => {
  shadow(p, 8, 21, 7); p.poly([[2, 21], [4, 3], [14, 3], [16, 21]], "#7a5234"); p.line(3, 20, 4, 3, "#b08050"); p.poly([[4, 18], [5, 5], [13, 5], [14, 18]], "#22303a"); const C = ["#ffd98a", "#8af0e0", "#ffa8c8"][v % 3];
  p.hline(6, 7, 6, C); p.hline(6, 8, 4, C); for (let y = 11; y < 17; y += 2) { p.hline(6, y, 4 - ((y + v) % 3), "#d8d4c8"); p.set(12, y, C); } p.rect(4, 21, 2, 1, "#4a3222"); p.rect(13, 21, 2, 1, "#4a3222");
}, { ay: 21 });
export const steamer = (v: number) => make(`steam${v}`, 22, 24, (p) => {
  shadow(p, 10, 21, 9); const n = 2 + (v % 2); for (let q = 0; q < n; q++) { const y = 20 - q * 5; p.rect(3, y - 4, 15, 5, "#b88848"); p.hline(3, y - 4, 15, "#ecc88c"); p.hline(3, y, 15, "#7a5230"); for (let x = 5; x < 18; x += 3) p.vline(x, y - 3, 3, "#946a38"); p.vline(3, y - 3, 3, "#ddb070"); }
  const y = 20 - n * 5; p.ellipse(10.5, y, 7, 2.6, "#d8b070"); p.ellipse(9.5, y - 0.6, 5, 1.6, "#f2d8a4"); p.rect(9, y - 4, 3, 2, "#946a38");
}, { ay: 21 });
export const bottles = (v: number) => make(`bottles${v}`, 22, 19, (p) => {
  const [a, b, d] = [["#b83a34", "#e86a52", "#6e1e28"], ["#c8962c", "#f0c858", "#7c5418"], ["#2f6ca8", "#5ca0d8", "#1c3c68"]][v % 3]; shadow(p, 10, 16, 9);
  for (let q = 0; q < 5; q++) { const x = 4 + q * 3, c = (q + v) % 3 ? "#3f7a4c" : "#8a5a2c"; p.rect(x, 3, 2, 4, c); p.set(x, 3, "#c8b060"); p.set(x, 5, "#a8d8a0"); } p.rect(2, 6, 17, 10, a); p.hline(2, 6, 17, b); p.vline(2, 6, 10, b); p.vline(18, 7, 9, d); p.hline(2, 15, 17, d); p.rect(7, 9, 7, 2, d); p.hline(4, 13, 13, d);
}, { ay: 16 });
export const potted = (v: number) => make(`pot${v}`, 24, 30, (p) => {
  shadow(p, 11, 27, 7); p.poly([[6, 18], [17, 18], [15, 28], [8, 28]], ["#9a5638", "#5a6a88", "#8a7a4a"][v % 3]); p.hline(6, 18, 12, "#d8a070"); p.hline(7, 19, 10, "#3a2a28"); p.vline(8, 20, 7, "#c8825a");
  const L = v % 3 === 1 ? ["#3c7a64", "#6cb490", "#235046"] : ["#4a8a48", "#86bc5c", "#2a5638"]; for (let i = 0; i < 11; i++) { const a = -2.8 + i * 0.25, n = 9 + ((i * 7 + v * 3) % 6), x1 = 11.5 + Math.cos(a) * n * 0.95, y1 = 17 + Math.sin(a) * n * 1.2; p.line(11.5, 17, x1, y1, L[i % 2 ? 0 : 2]); p.line(x1, y1, x1 + Math.sign(Math.cos(a)) * 2, y1 + 2, L[1]); p.set(x1, y1, L[1]); }
}, { ay: 27 });
export const pallet = (v: number) => make(`pallet${v}`, 28, 22, (p) => { shadow(p, 13, 19, 12); for (let q = 0; q < 5; q++) { const y = 3 + q * 3; p.rect(2, y, 23, 2, q === (v % 5) ? "#6a4a34" : "#9a744c"); p.hline(2, y, 23, "#c09a68"); p.set(4, y + 1, "#3a2a24"); p.set(22, y + 1, "#3a2a24"); } for (const x of [3, 13, 22]) p.rect(x, 16, 3, 3, "#6a4a34"); for (const x of [3, 13, 23]) for (let q = 0; q < 4; q++) p.set(x, 5 + q * 3, "#4a3428"); }, { ay: 19 });
export const NEONS = ["#ff5cb8", "#5af0ff", "#b98aff", "#ffd25c"];
/** Neon tubes nobody has hung up yet. */
export const tube = (v: number) => make(`tube${v}`, 16, 30, (p, e) => {
  const c = NEONS[v % 4], l = mix(c, "#ffffff", 0.72); shadow(p, 7, 27, 5); for (const [x0, y0, x1, y1] of [[4, 27, 7, 3], ...(v & 1 ? [[10, 27, 9, 9]] : [])]) { p.line(x0, y0, x1, y1, c, 3); p.line(x0, y0, x1, y1, l); e.line(x0, y0, x1, y1, c, 3); e.line(x0, y0, x1, y1, l); p.rect(x1 - 1, y1 - 1, 3, 2, "#5a6070"); p.rect(x0 - 1, y0 - 1, 3, 2, "#5a6070"); }
}, { lit: true, ay: 27 });

// ---- Signs that stick out of a wall, each with a picture everybody can read.
const ICON: Record<string, string[]> = {
  paw: [".x.x.", "x.x.x", ".xxx.", "xxxxx", ".x.x."], fish: ["...xx..x", ".xxxxxxx", "xx.xxxx.", ".xxxxxxx", "...xx..x"], bowl: ["..x..x..", "...x..x.", "xxxxxxxx", ".xxxxxx.", "..xxxx.."], cup: ["xxxxx..", "xxxxxxx", "xxxxx.x", "xxxxxx.", ".xxx..."],
  moon: ["..xxx.", ".xx...", "xx....", "xx....", ".xx..x", "..xxx."], star: ["...x...", "..xxx..", "xxxxxxx", ".xxxxx.", ".xx.xx."], eye: ["..xxxx..", ".x.xx.x.", "x..xx..x", ".x.xx.x.", "..xxxx.."], note: ["..xxxx", "..x..x", "..x..x", "xxx.xx", "xx..xx"], bolt: ["..xxx", ".xxx.", "xxxxx", "..xx.", ".xx..", "xx..."],
};
export const SIGN = Object.keys(ICON);
export const bladeSign = (icon: string, v: number) => make(`blade${icon}${v}`, 22, 40, (p, e) => {
  const c = NEONS[v % 4], d = NEONS[(v + 1) % 4], l = mix(c, "#ffffff", 0.55); for (const y of [4, 31]) { p.rect(0, y, 5, 2, "#5a6070"); p.hline(0, y, 5, "#98a0b4"); }
  p.rect(4, 2, 16, 34, "#1c1628"); p.rect(5, 3, 14, 32, "#2c2240"); for (const q of [p, e]) { q.hline(6, 4, 12, c); q.hline(6, 33, 12, c); q.vline(6, 4, 30, c); q.vline(17, 4, 30, c); q.set(6, 4, l); q.set(17, 33, l); const a = ICON[icon], w = a[0].length; a.forEach((r, j) => { for (let i = 0; i < w; i++) if (r[i] === "x") q.set(12 - (w >> 1) + i, 8 + j, d === c ? "#ffffff" : j < 2 ? mix(d, "#ffffff", 0.5) : d); }); for (let k = 0; k < 4; k++) { q.hline(9, 17 + k * 4, 6 - ((k + v) % 3), k % 2 ? d : l); q.hline(9, 18 + k * 4, 4 + ((k * 2 + v) % 3), k % 2 ? d : l); } }
}, { lit: true, ax: 0, ay: 60 });

// ---- Washing. Frame 0 to 2: hanging straight, or blown to one side.
const CLOTH = [["#c85a52", "#e88a74", "#8a3444"], ["#5a86b8", "#8cb8dc", "#365480"], ["#d8d0bc", "#f4eedc", "#a49a8c"], ["#6a9a68", "#9cc48a", "#42684c"], ["#c8a04a", "#ecc878", "#8a6a34"], ["#8a68a8", "#b898d0", "#5a4278"], ["#3c4056", "#626a86", "#262838"]];
export const CLOTHES = 6;
export const cloth = (kind: number, colour: number, sway: number) => make(`cloth${kind}${colour}${sway}`, 24, 22, (p) => {
  const [B, L, S] = CLOTH[colour % CLOTH.length], q = new Pix(24, 22), D = CLOTH[(colour + 2) % CLOTH.length][0];
  switch (kind % CLOTHES) {
    case 0: q.poly([[7, 2], [17, 2], [21, 6], [18, 9], [17, 7], [17, 15], [7, 15], [7, 7], [6, 9], [3, 6]], B); q.hline(10, 2, 4, S); q.vline(7, 3, 12, L); q.vline(16, 7, 8, S); q.rect(10, 7, 4, 3, D); break;
    case 1: q.rect(8, 2, 9, 3, B); q.rect(8, 5, 4, 12, B); q.rect(13, 5, 4, 12, B); q.vline(8, 2, 15, L); q.vline(16, 3, 14, S); q.vline(11, 6, 11, S); q.hline(8, 2, 9, S); break;
    case 2: for (const x of [6, 12]) { q.rect(x, 2, 3, 7, B); q.rect(x, 7, 5, 3, B); q.hline(x, 3, 3, D); q.hline(x, 9, 5, S); } break;
    case 3: q.rect(6, 2, 12, 15, B); for (let y = 4; y < 16; y += 4) { q.hline(6, y, 12, L); q.hline(6, y + 1, 12, D); } q.vline(17, 2, 15, S); break;
    case 4: q.poly([[8, 2], [16, 2], [15, 7], [19, 17], [5, 17], [9, 7]], B); q.line(9, 8, 6, 16, L); q.line(13, 8, 14, 16, S); q.hline(9, 7, 7, D); break;
    default: q.rect(3, 2, 18, 16, B); q.vline(3, 2, 16, L); for (let x = 6; x < 21; x += 5) { q.vline(x, 3, 15, S); q.vline(x + 1, 3, 15, L); } q.hline(3, 17, 18, S);
  }
  for (let y = 0; y < 22; y++) for (let x = 0; x < 24; x++) { const v = q.get(x, y); if (v >>> 24) { const X = x + Math.round((sway * y) / 7); if (X >= 0 && X < 24) p.data[y * 24 + X] = v; } } p.rect(8, 0, 1, 3, "#e8c88a"); p.rect(15, 0, 1, 3, "#e8c88a");
}, { ay: 1 });

// ---- Flat things.
export const carpet = (v: number) => make(`carpet${v}`, 58, 32, (p) => {
  const [a, b, c, d] = [["#8a2f38", "#d8a04a", "#2f3a62", "#e8d0a0"], ["#2f5a6a", "#d8b060", "#7a2f48", "#d8e0d0"], ["#5a3a72", "#e08a5a", "#28404a", "#ecd8b0"], ["#44683c", "#e0b858", "#7a3a30", "#e8e0b8"]][v % 4];
  for (let y = 3; y < 29; y += 2) { p.hline(1, y, 3, d); p.hline(54, y, 3, d); } p.rect(4, 2, 50, 28, a); p.rect(6, 4, 46, 24, b); p.rect(7, 5, 44, 22, c); p.rect(10, 8, 38, 16, a);
  for (let x = 8; x < 50; x += 4) { p.set(x, 6, d); p.set(x + 1, 6, b); p.set(x, 25, d); p.set(x + 1, 25, b); } for (let y = 9; y < 24; y += 4) { p.set(8, y, d); p.set(49, y, d); }
  for (let y = 8; y < 24; y++) for (let x = 10; x < 48; x++) { const m = Math.abs(x - 28.5) / 1.7 + Math.abs(y - 15.5), q = Math.floor(m); if (q < 11 && q % 3 !== 1) p.set(x, y, q < 3 ? d : q < 6 ? b : c); else if ((x + y) % 6 === 0 && (x - y + 60) % 6 === 0) p.set(x, y, b); }
}, { bare: true, ay: 16 });
export const cushion = (v: number) => make(`cushion${v}`, 15, 12, (p) => { const [B, L, S] = CLOTH[v % 6]; p.ellipse(7.5, 7.5, 6, 3.6, "#05060c55"); p.ellipse(7, 6, 6, 4, B); p.ellipse(6, 5, 3.5, 1.8, L); p.hline(3, 9, 8, S); p.set(7, 6, S); }, { bare: true, ay: 6 });
export const mat = (v: number) => make(`mat${v}`, 22, 9, (p) => { const c = ["#7a5a3a", "#5a4a5e", "#3e5a52"][v % 3]; p.rect(1, 1, 20, 7, c); for (let x = 2; x < 20; x += 2) p.vline(x, 1, 7, mix(c, "#16121f", 0.25)); p.hline(1, 1, 20, mix(c, "#ffffff", 0.2)); rows(p, 9, 2, ["x.x", ".x.", "xxx", "x.x"], { x: "#d8c8a0" }); }, { bare: true, ay: 1 });

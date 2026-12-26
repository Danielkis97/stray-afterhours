// The bell of Lowbell and everything that crosses between the worlds, in pixels: the bell in its thirteen pieces and the
// belfry it hangs in, the medals of the strokes, the keepsakes and the works, and what stands on the ground in a run
// (game/crossings). Drawing only: nothing in here feeds back into the game.
import { pixOval } from "./pixline";
import { KEEP, type KeepId } from "../data/bell";
import type { WorksId } from "../data/works";
import type { Crossings, Thing } from "../game/crossings";
import type { Run } from "../game/run";
import { facing, tone, tones } from "./dial";
import { lit, pic, plate, ramp, tag } from "./diveart";
import { ctxText, text, textWidth } from "./font";
import { mix, Pix, type Color } from "./pixel";
import { atlasFrame } from "./streetatlas";
import { pen, surface } from "./surface";
import { ROMAN } from "./towerart";

type Num = (v: number) => number;
type List = (y: number, draw: () => void) => void;
type Ctx = CanvasRenderingContext2D;
type On = (x: number, y: number, m: number) => boolean;
type L = { x: number; y: number; r: number; color: string; a?: number; own?: boolean };
const TAU = Math.PI * 2, INK = "#120c18";

// ---------------------------------------------------------------- the bell, in thirteen pieces
const BRASS = tones("#1c0a10", "#4a2016", "#8a4a1e", "#c8842e", "#f0b850", "#fff0b4"), GOLD = tones("#3a1604", "#8a4a08", "#d08a14", "#ffc838", "#ffe682", "#fffbe0"), GONE = tones("#0b0a16", "#111022", "#17152c", "#1e1b38", "#262244", "#322c56");
/** Half the width of the bell from its crown (0) to its lip (1). */
const CURVE = [[0, 0.3], [0.05, 0.47], [0.12, 0.55], [0.3, 0.585], [0.5, 0.63], [0.68, 0.71], [0.82, 0.83], [0.91, 0.96], [0.95, 1], [1, 0.98]];
const half = (v: number) => { for (let i = 1; i < CURVE.length; i++) if (v <= CURVE[i][0]) { const [a, p] = CURVE[i - 1], [b, q] = CURVE[i], k = (v - a) / (b - a); return p + (q - p) * k * k * (3 - 2 * k); } return 0.98; };
/** Where the pieces sit: stroke n is the n-th. The first four are the lip, the last two the shoulders. */
const SEEDS = [[-0.8, 0.88], [-0.26, 0.86], [0.27, 0.89], [0.8, 0.86], [-0.74, 0.62], [-0.22, 0.6], [0.3, 0.63], [0.78, 0.6], [-0.62, 0.36], [0.02, 0.35], [0.66, 0.37], [-0.38, 0.12], [0.36, 0.13]];
const wob = (a: number, b: number) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
function pieceAt(u: number, v: number) {
  const x = u + (wob(Math.floor(v * 13), 3) - 0.5) * 0.16, y = v + (wob(Math.floor(u * 6 + 9), 7) - 0.5) * 0.07; let best = 0, bd = 9;
  for (let i = 0; i < 13; i++) { const d = ((x - SEEDS[i][0]) * 0.86) ** 2 + ((y - SEEDS[i][1]) * 1.35) ** 2; if (d < bd) { bd = d; best = i; } }
  return best + 1;
}
export type BellLook = { hung: readonly number[]; gold: readonly number[] };
const bells = new Map<string, { img: HTMLCanvasElement; id: Uint8Array; w: number; h: number }>();
/** The bell, `r` pixels from its middle to the lip. Pieces at home are brass and mended with gold; the others are a hole in the night. */
export function bellSprite(r: number, look: BellLook) {
  const key = `${r}|${[...look.hung].sort((a, b) => a - b).join()}|${[...look.gold].join()}`, hit = bells.get(key); if (hit) return hit;
  const W = r * 2 + 4, H = Math.round(r * 2.06), id = new Uint8Array(W * H), px = new Uint32Array(W * H), cx = W / 2, bow = r * 0.11, top = Math.round(r * 0.13), tall = H - top - bow - 2;
  const at = (x: number, y: number) => { let v = (y + 0.5 - top) / tall; for (let i = 0; i < 2; i++) { const u = (x + 0.5 - cx) / (r * half(Math.max(0, Math.min(1, v)))); if (Math.abs(u) > 1) return null; v = (y + 0.5 - top - bow * Math.sqrt(1 - u * u) * Math.min(1, v + 0.25)) / tall; } if (v < 0 || v > 1) return null; return { u: (x + 0.5 - cx) / (r * half(v)), v }; };
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const q = at(x, y); if (q && Math.abs(q.u) <= 1) id[y * W + x] = pieceAt(q.u, q.v); }
  const home = new Set(look.hung), gold = new Set(look.gold);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, n = id[i]; if (!n) continue; const { u, v } = at(x, y)!, has = home.has(n), R = !has ? GONE : gold.has(n) ? GOLD : BRASS;
    let k = facing(u * 0.93, v > 0.86 ? 0.35 - (v - 0.86) * 3 : -0.12 - (0.3 - Math.min(0.3, v)) * 1.6);
    for (const [b, w] of [[0.17, 0.022], [0.215, 0.012], [0.74, 0.014], [0.79, 0.022]]) if (Math.abs(v - b) < w) k += v < b ? 0.2 : -0.24;
    if (v > 0.95) k -= 0.16; if (Math.abs(u + 0.42) < 0.07 && v > 0.22) k += 0.16; // the long light down its left side
    if (!has) k = 0.2 + k * 0.6;
    const right = x + 1 < W ? id[i + 1] : 0, down = y + 1 < H ? id[i + W] : 0;
    let seam = 0; for (const o of [right, down]) if (o && o !== n) seam = Math.max(seam, has && home.has(o) ? 3 : has || home.has(o) ? 2 : 1);
    px[i] = seam === 3 ? (r > 30 ? tone(GOLD, k * 0.7 + 0.42, x, y) : tone(R, k - 0.22, x, y)) : seam === 2 ? 0xff100810 : seam === 1 ? ((x + y) & 1 ? tone(GONE, k + 0.5, x, y) : tone(GONE, k, x, y)) : tone(R, k, x, y);
  }
  // One hard line round it, a thin light on what is missing so that the whole shape stays readable.
  const out = px.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (px[i]) continue; const n = (x && id[i - 1]) || (x < W - 1 && id[i + 1]) || (y && id[i - W]) || (y < H - 1 && id[i + W]) || 0; if (n) out[i] = 0xff100a12; }
  const img = surface(W, H), c = pen(img), d = c.createImageData(W, H); new Uint32Array(d.data.buffer).set(out); c.putImageData(d, 0, 0);
  crown(c, cx, top, BRASS);
  if (r > 40) for (let i = 0; i < 13; i++) { const [u, v] = SEEDS[i], n = i + 1, s = ROMAN[n], w = textWidth(s), x = Math.round(cx + u * r * half(v) * 0.94 - w / 2), y = Math.round(top + v * tall + bow * Math.sqrt(1 - u * u) * 0.9 - 3); if (home.has(n)) { const dark = u > 0.25; for (const [a, b] of dark ? [[-1, 0], [1, 0], [0, -1], [0, 1]] : [[0, 1]]) ctxText(c, s, x + a, y + b, dark ? "#2a0e0a" : gold.has(n) ? "#fff6c8" : "#e8a850"); ctxText(c, s, x, y, dark ? "#ffd890" : "#4a1c10"); } else ctxText(c, s, x, y, "#6a62a0"); }
  const s = { img, id, w: W, h: H }; if (bells.size > 24) bells.clear(); bells.set(key, s); return s;
}
/** Swings by whole pixels, row by row: `s` from -1 to 1. */
export function swingBell(c: Ctx, img: HTMLCanvasElement, x: number, y: number, s: number, far: number) {
  if (Math.abs(s * far) < 0.6) { c.drawImage(img, x, y); return; }
  // Only sideways: rows pushed up as well would swallow a line of the numbers cast into it.
  let from = 0, by = 0; for (let j = 1; j <= img.height; j++) { const d = j < img.height ? Math.round(s * far * (j / img.height)) : NaN; if (d === by) continue; c.drawImage(img, 0, from, img.width, j - from, x + by, y + from, img.width, j - from); from = j; by = d; }
}
/** What it hangs from: a round eye in the middle and a loop on either side, cast in one piece with a collar. */
function crown(c: Ctx, cx: number, top: number, R: typeof BRASS) {
  const T = top + 3, w = Math.ceil(T * 2.3), x0 = Math.round(cx) - w, d = c.getImageData(x0, 0, w * 2, Math.ceil(T * 1.2)), px = new Uint32Array(d.data.buffer), ring = (x: number, y: number, a: number, b: number, hole: number) => { const q = Math.hypot(x / a, y / b); return q <= 1 && q >= hole ? 1 - ((q - (1 + hole) / 2) / ((1 - hole) / 2)) ** 2 : -1; };
  const at = (x: number, y: number) => { const X = (x + 0.5 + x0 - cx) / T, Y = (y + 0.5) / T, a = Math.max(ring(X, Y - 0.56, 0.86, 0.56, 0.42), ring(Math.abs(X) - 1.3, Y - 0.72, 0.72, 0.4, 0.36)); return Y > 0.94 && Y < 1.16 && Math.abs(X) < 1.95 - (Y - 0.94) ? 0.5 + (Y < 1.02 ? 0.3 : -0.1) - X * 0.12 : a < 0 ? null : 0.2 + a * 0.42 + (0.5 - Y) * 0.34 - X * 0.09; };
  for (let y = 0; y < d.height; y++) for (let x = 0; x < d.width; x++) { const k = at(x, y); if (k !== null) px[y * d.width + x] = tone(R, k, x, y); else if (at(x - 1, y) !== null || at(x + 1, y) !== null || at(x, y - 1) !== null || at(x, y + 1) !== null) px[y * d.width + x] = 0xff100a12; }
  c.putImageData(d, x0, 0);
}
const IRON = tones("#0e0c18", "#282c40", "#474e68", "#74809c", "#a6b2cc", "#e6eeff"), balls = new Map<number, HTMLCanvasElement>();
/** The clapper under the lip: a cast iron ball on its rod, with the pin below. `r` is its half width, x and y its middle. */
export function clapper(c: Ctx, x: number, y: number, r: number) {
  let img = balls.get(r);
  if (!img) {
    const W = r * 2 + 4, H = r * 4, cx = W / 2, cy = r * 2.4, rod = Math.max(1, r * 0.3), pin = Math.max(1, r * 0.38); img = surface(W, H); const g = pen(img), d = g.createImageData(W, H), px = new Uint32Array(d.data.buffer);
    const at = (i: number, j: number) => { const X = i + 0.5 - cx, Y = j + 0.5 - cy, q = Math.hypot(X, Y) / r; if (q <= 1) return Math.abs(Y) < Math.max(0.6, r * 0.09) ? 0.16 : facing(X / r, Y / r); if (Y < 0 && Math.abs(X) < rod) return 0.5 - X / rod * 0.3; if (Y > 0 && Math.hypot(X, Y - r) < pin) return 0.45 - X / pin * 0.25; return null; };
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const k = at(i, j); if (k !== null) px[j * W + i] = tone(IRON, k, i, j); else if (at(i - 1, j) !== null || at(i + 1, j) !== null || at(i, j - 1) !== null || at(i, j + 1) !== null) px[j * W + i] = 0xff180c12; }
    g.putImageData(d, 0, 0); balls.set(r, img);
  }
  c.drawImage(img, Math.round(x) - (img.width >> 1), Math.round(y - r * 2.4));
}

/** The belfry in the Hall: two stone pillars, a beam as thick as a cart, a small roof. The bell hangs in it by itself. */
export const belfry = () => lit("belfry", 176, 176, 88, 166, (g) => {
  const st = g.mat(ramp("#8a86a8", "#12101f", "#fff2dc", 0.84, 0.5), 1), dk = g.mat(ramp("#5c5878", "#0c0a18", "#d8d0f0", 0.84, 0.4), 1), wood = g.mat(ramp("#8a5636", "#180a0a", "#ffd8a0", 0.86, 0.5), 1), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5), tile = g.mat(ramp("#4a4a8a", "#0a0820", "#c8c0ff", 0.84, 0.44), 1);
  for (const s of [-1, 1]) {
    const x = s * 60; g.begin(1); g.slab([[x - 18, 2], [x + 18, 2], [x + 18, -6], [x - 18, -6]], st, 2); g.begin(1.3); g.slab([[x - 14, -5], [x + 14, -5], [x + 13, -13], [x - 13, -13]], dk, 1.6);
    g.begin(2); g.slab([[x - 10, -12], [x + 10, -12], [x + 9, -112], [x - 9, -112]], st, 3); for (const y of [-30, -48, -66, -84, -100]) g.line(x - 9, y, x + 9, y, { tone: -0.24 }); for (const [y, q] of [[-39, 2], [-57, -3], [-75, 3], [-92, -2]]) g.line(x + q, y - 8, x + q, y + 8, { tone: -0.2 });
    g.begin(3); g.slab([[x - 13, -110], [x + 13, -110], [x + 15, -119], [x - 15, -119]], br, 2); g.begin(2.6); g.limb(x - s * 7, -92, x - s * 25, -118, 3, 3, wood);
  }
  g.begin(4); g.slab([[-80, -118], [80, -118], [80, -132], [-80, -132]], wood, 2.6); g.line(-78, -125, 78, -125, { tone: -0.2 }); for (const x of [-74, -48, 48, 74]) { g.begin(4.6); g.slab([[x - 3, -117], [x + 3, -117], [x + 3, -133], [x - 3, -133]], br, 1.4); }
  g.begin(5); g.slab([[-86, -131], [86, -131], [52, -152], [-52, -152]], tile, 2); for (let i = 0; i < 3; i++) g.line(-80 + i * 11, -136 - i * 5, 80 - i * 11, -136 - i * 5, { tone: -0.26 }); for (let x = -72; x <= 72; x += 12) g.line(x, -132, x * 0.68, -151, { tone: -0.12 });
  g.begin(5.4); g.limb(-52, -153, 52, -153, 2.4, 2.4, br); g.begin(6); g.limb(0, -154, 0, -161, 1.4, 1, br); g.blob(0, -162, 2.6, 2.6, br);
});
/** The plinth nobody could put a name on. */
export const plinthArt = (named: boolean) => lit(`plinth13${named}`, 52, 34, 26, 27, (g) => {
  const st = g.mat(ramp("#9a96b8", "#12101f", "#fff4e0", 0.84, 0.5), 1), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5);
  g.begin(1); g.slab([[-23, 2], [23, 2], [23, -4], [-23, -4]], st, 1.8); g.begin(2); g.slab([[-18, -3], [18, -3], [17, -17], [-17, -17]], st, 2); g.begin(3); g.slab([[-21, -16], [21, -16], [21, -21], [-21, -21]], st, 1.6);
  if (named) { g.begin(4); g.slab([[-11, -5], [11, -5], [11, -13], [-11, -13]], br, 1.2); }
});

// ---------------------------------------------------------------- pictures for the panels
const TONE = (c: Color) => ({ c, l: mix(c, "#ffffff", 0.5), d: mix(c, "#2a1c4a", 0.36), dd: mix(c, "#1a1030", 0.64) });
const dots = (p: Pix, c: Color, ...at: [number, number][]) => { for (const [x, y] of at) p.set(x, y, c); };
const urls = new Map<string, string>(), url = (k: string, img: () => HTMLCanvasElement) => { let u = urls.get(k); if (!u) urls.set(k, (u = img().toDataURL())); return u; };
/** A stroke as a medal: brass at home, gold when it was won twice, a dark hole as long as somebody else has it. */
export const strokeMedal = (n: number, st: "gone" | "home" | "gold") => pic(`stroke${n}${st}`, 30, 30, (p) => {
  const t = st === "gone" ? { c: "#2a2648", l: "#4a447a", d: "#1c1934", dd: "#131126" } : TONE(st === "gold" ? "#ffcc40" : "#c8842e");
  p.disc(15, 15, 13, t.dd); p.disc(15, 14.4, 12.4, t.c); p.disc(15, 15, 10.4, t.d); p.disc(15, 15, 9.4, st === "gone" ? "#1a1730" : mix(t.c, t.d, 0.25));
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, up = -Math.sin(a) * 0.7 - Math.cos(a) * 0.7; if (up > 0.2) p.set(Math.round(14.6 + Math.cos(a) * 12), Math.round(14.2 + Math.sin(a) * 12), t.l); }
  for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU - Math.PI / 2; p.set(Math.round(14.5 + Math.cos(a) * 11.4), Math.round(14.5 + Math.sin(a) * 11.4), i < n ? (st === "gone" ? "#6a62a0" : "#fff6d0") : t.dd); }
  const s = ROMAN[n], w = textWidth(s); if (st !== "gone") text(p, s, Math.round(15 - w / 2), 14, t.l); text(p, s, Math.round(15 - w / 2), 13, st === "gone" ? "#8a82c0" : "#3a140c"); p.outline(INK);
});
export const medalUrl = (n: number, st: "gone" | "home" | "gold") => url(`medal${n}${st}`, () => strokeMedal(n, st));

const KEEP_ART: Record<KeepId, (p: Pix) => void> = {
  cellkey: (p) => { const t = TONE("#a86a44"); p.disc(9, 9, 7, t.c); p.disc(8, 8, 6, t.l); p.disc(9, 9, 5.4, t.c); p.disc(9, 9, 3, "#000001"); p.line(13, 13, 26, 26, t.c, 4); p.line(13, 12, 26, 25, t.l); p.line(14, 16, 25, 27, t.dd); p.poly([[21, 25], [24, 22], [20, 18], [17, 21]], t.d); p.poly([[26, 30], [30, 26], [27, 22], [22, 27]], t.d); dots(p, "#d8f0a0", [5, 13], [18, 18], [24, 24]); dots(p, "#5a3020", [10, 4], [6, 10], [20, 21]); },
  tooth: (p) => { const c = "#f0e4c4", d = "#b89a6a"; p.poly([[6, 5], [13, 2], [20, 2], [26, 6], [25, 14], [21, 18], [18, 30], [14, 29], [13, 19], [7, 14]], c); p.poly([[20, 3], [26, 6], [25, 14], [21, 18], [18, 30], [17, 29], [19, 16]], d); p.line(9, 6, 14, 4, "#ffffff", 2); p.line(15, 20, 16, 27, "#fff8e0"); p.rect(5, 8, 22, 3, "#c89038"); p.hline(5, 8, 21, "#ffe49a"); p.hline(5, 11, 21, "#6a3c14"); p.disc(16, 9.5, 2.4, "#5affc8"); p.set(15, 8, "#ffffff"); p.line(18, 14, 15, 18, "#8a6a44"); },
  watch: (p) => { const t = TONE("#7ea4c8"); p.rect(13, 1, 6, 4, "#c8d0e4"); p.rect(14, 1, 2, 4, "#ffffff"); p.disc(16, 18, 13, t.dd); p.disc(16, 17.5, 12.4, t.c); p.disc(16, 18, 10, "#f6ecd0"); p.disc(16.6, 18.8, 9, "#e2d2a8"); p.disc(15.6, 17.4, 8.6, "#fbf4de"); for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU - Math.PI / 2; p.set(Math.round(15.5 + Math.cos(a) * 8), Math.round(17.5 + Math.sin(a) * 8), i ? "#7a5a40" : "#d8402e"); } p.line(16, 18, 16, 11, "#1a1424", 2); p.line(16, 18, 12, 13, "#1a1424", 2); p.disc(16, 18, 1.6, "#d8402e"); p.line(6, 12, 10, 7, "#e8f6ff", 2); p.line(19, 12, 22, 16, "#ffffff"); p.line(22, 16, 21, 22, "#c8b890"); },
  seconds: (p) => { p.rect(6, 2, 20, 4, "#c89038"); p.hline(6, 2, 20, "#ffe49a"); p.rect(6, 27, 20, 4, "#c89038"); p.hline(6, 27, 20, "#ffe49a"); p.hline(6, 30, 20, "#6a3c14"); p.poly([[8, 6], [24, 6], [23, 11], [17, 16], [23, 22], [24, 27], [8, 27], [9, 22], [15, 16], [9, 11]], "#5a86b0"); p.poly([[10, 7], [22, 7], [21, 11], [16, 15], [11, 11]], "#8ac0e8"); p.poly([[12, 10], [20, 10], [16, 14]], "#fff0a8"); p.vline(16, 14, 8, "#fff6d0"); p.poly([[10, 26], [16, 19], [22, 26]], "#ffe07a"); p.poly([[10, 26], [16, 19], [16, 26]], "#fff6c8"); p.line(10, 8, 11, 11, "#ffffff"); p.line(10, 22, 10, 25, "#d8f0ff"); dots(p, "#ffffff", [28, 9], [29, 8], [28, 7], [27, 8], [3, 20], [4, 19], [3, 18], [2, 19]); },
  token: (p) => { const t = TONE("#e0a030"); p.disc(16, 16, 13.4, t.dd); p.disc(16, 15.4, 13, t.c); p.disc(16, 16, 10.6, t.d); p.disc(16, 15.6, 10, t.c); p.disc(12, 11, 3, t.l); p.rect(14, 8, 4, 12, "#6a3208"); p.poly([[9, 18], [23, 18], [16, 25]], "#6a3208"); p.rect(14, 8, 1, 10, "#a8601a"); for (let i = 0; i < 16; i++) { const a = (i / 16) * TAU; p.set(Math.round(15.5 + Math.cos(a) * 11.8), Math.round(15 + Math.sin(a) * 11.8), i % 2 ? t.l : t.d); } p.line(24, 6, 27, 11, "#fff8d8"); },
  ball: (p) => { p.vline(16, 0, 5, "#c8d0e4"); p.rect(14, 3, 5, 3, "#8a92ac"); const C = ["#ff8ae8", "#8af4ff", "#fff0a8", "#b48aff", "#ffffff"]; for (let y = 0; y < 26; y++) for (let x = 0; x < 26; x++) { const u = (x - 12.5) / 12.5, v = (y - 12.5) / 12.5, r = Math.hypot(u, v); if (r > 1) continue; const col = Math.floor((u / Math.max(0.2, Math.sqrt(1 - v * v))) * 4.4 + 9), row = Math.floor(y / 3.4), s = facing(u, v), h = wob(col, row); const edge = y % 3.4 < 0.9; p.set(3 + x, 5 + y, mix(mix("#241a48", h > 0.72 ? C[Math.floor(h * 97) % 5] : "#9aa4d0", Math.min(1, s * 1.25)), "#0c0818", edge ? 0.45 : 0)); } p.disc(11, 12, 2, "#ffffff"); dots(p, "#ffffff", [27, 5], [28, 4], [27, 3], [26, 4], [27, 4], [3, 27], [2, 26], [3, 25], [4, 26], [3, 26]); },
  clapper: (p) => { const t = TONE("#8a90a8"); p.disc(16, 4, 3.4, t.c); p.disc(16, 4, 1.4, "#000001"); p.rect(14, 7, 4, 13, t.c); p.vline(14, 7, 13, t.l); p.vline(17, 7, 13, t.dd); p.disc(16, 23, 7.4, t.dd); p.disc(16, 22.4, 7, t.c); p.disc(14, 20, 2.6, t.l); p.disc(13, 19, 1, "#ffffff"); p.rect(9, 23, 14, 2, "#c89038"); p.hline(10, 23, 12, "#ffe49a"); for (const s of [-1, 1]) { p.line(16 + s * 11, 15, 16 + s * 13, 20, "#ffd27a"); p.line(16 + s * 13, 20, 16 + s * 12, 26, "#ffd27a"); } },
  crowkey: (p) => { const t = TONE("#d8a83a"); p.poly([[2, 14], [8, 4], [20, 1], [28, 4], [20, 6], [22, 10], [14, 9], [15, 14], [8, 12]], "#2a2348"); p.line(3, 13, 27, 4, "#6a5ca0"); p.line(9, 6, 19, 2, "#8a7cc8"); p.line(10, 10, 14, 8, "#4a3f78"); p.disc(11, 21, 6, t.c); p.disc(10, 20, 5, t.l); p.disc(11, 21, 4.4, t.c); p.disc(11, 21, 2.2, "#000001"); p.line(16, 23, 29, 27, t.c, 3); p.line(16, 22, 29, 26, t.l); p.rect(24, 27, 2, 4, t.d); p.rect(28, 28, 2, 3, t.d); },
  hook: (p) => { p.rect(11, 0, 10, 8, "#ff9a3a"); p.hline(11, 0, 10, "#ffd08a"); p.rect(11, 6, 10, 2, "#a8501a"); for (let i = 0; i < 3; i++) p.line(12 + i * 4, 7, 15 + i * 4, 1, "#1a1424"); const S = "#a8b2cc", Lh = "#eef4ff", D = "#5c6684"; p.rect(14, 8, 4, 5, D); p.disc(16, 21, 9.4, S); p.disc(15.4, 20.4, 5.4, "#000001"); p.poly([[3, 8], [15, 13], [15, 20], [5, 21]], "#000001"); p.rect(13, 11, 5, 5, S); p.vline(13, 9, 6, Lh); p.line(23, 15, 25, 22, D, 2); p.line(22, 27, 12, 29, D, 2); p.poly([[5, 23], [9, 18], [11, 24]], S); p.line(6, 22, 9, 19, Lh); p.line(17, 12, 22, 16, Lh); },
  tide: (p) => { p.rect(13, 1, 6, 5, "#b07a4a"); p.hline(13, 1, 6, "#e8b880"); p.rect(12, 5, 8, 3, "#8ac0d8"); p.poly([[12, 8], [20, 8], [21, 12], [27, 17], [27, 28], [24, 31], [8, 31], [5, 28], [5, 17], [11, 12]], "#4a86a8"); p.poly([[7, 19], [12, 17], [18, 20], [25, 17], [25, 28], [23, 29], [9, 29], [7, 28]], "#1a5ab0"); p.poly([[7, 21], [11, 19], [17, 22], [25, 19], [25, 22], [18, 25], [11, 22], [7, 24]], "#4aa8f0"); dots(p, "#ffffff", [9, 19], [10, 18], [11, 18], [17, 21], [18, 21], [23, 18], [24, 18]); p.line(8, 17, 12, 12, "#e8f8ff", 2); p.vline(7, 18, 9, "#b8e8ff"); dots(p, "#c8f0ff", [13, 27], [20, 26], [16, 25]); p.poly([[17, 27], [20, 25], [20, 29]], "#ffb04a"); p.disc(15, 27, 1.6, "#ffb04a"); },
};
export const keepSprite = (id: KeepId, dark = false) => pic(`keep:${id}${dark}`, 32, 32, (p) => { KEEP_ART[id](p); for (let i = 0; i < p.data.length; i++) if (p.data[i] === 0xff010000) p.data[i] = 0; if (dark) p.silhouette("#322c62"); p.outline(dark ? "#7a70c0" : INK); });
export const keepUrl = (id: KeepId, dark = false) => url(`keep${id}${dark}`, () => keepSprite(id, dark));

const WORKS_ART: Record<WorksId | "hour", (p: Pix) => void> = {
  clock: (p) => { const t = TONE("#d89a34"); for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU; p.disc(15.5 + Math.cos(a) * 11.6, 15.5 + Math.sin(a) * 11.6, 2.2, t.c); } p.disc(16, 16, 11, t.dd); p.disc(15.6, 15.4, 10.6, t.c); p.disc(16, 16, 7.4, "#2a1220"); for (let i = 0; i < 3; i++) { const a = (i / 3) * TAU + 0.5; p.line(16, 16, 16 + Math.cos(a) * 7, 16 + Math.sin(a) * 7, t.c, 2); } p.disc(16, 16, 3, t.l); p.disc(16, 16, 1.4, "#d8402e"); p.line(8, 10, 12, 6, "#fff8d8", 2); },
  tide: (p) => { p.disc(16, 17, 12.4, "#1a5a70"); p.disc(16, 16.4, 12, "#2a8a9a"); p.poly([[4, 18], [9, 14], [15, 18], [21, 14], [28, 18], [27, 23], [22, 27], [16, 29], [9, 27], [5, 23]], "#1a6ab8"); p.poly([[4, 18], [9, 14], [15, 18], [21, 14], [28, 18], [27, 20], [21, 17], [15, 21], [9, 17], [5, 20]], "#8af0ff"); p.disc(16, 11, 4.6, "#e8fff6"); p.disc(17, 12, 3.6, "#a8e8d0"); p.disc(14.6, 9.6, 1.4, "#ffffff"); p.line(7, 11, 10, 7, "#c8fff0", 2); },
  neon: (p) => { p.disc(16, 16, 12.6, "#3a1450"); p.disc(16, 15.6, 12, "#54206e"); p.poly([[18, 2], [8, 17], [14, 17], [12, 29], [24, 12], [17, 12]], "#ff6ae0"); p.poly([[17, 5], [11, 15], [16, 15], [14, 24], [21, 14], [15, 14]], "#ffd8f8"); p.rect(4, 14, 3, 5, "#c8d0e4"); p.rect(25, 13, 3, 5, "#c8d0e4"); p.vline(4, 14, 5, "#ffffff"); p.vline(25, 13, 5, "#ffffff"); },
  hour: (p) => { const C = ["#ffcf6a", "#8ff0c8", "#ff6ae0"]; for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU - Math.PI / 2; p.disc(15.5 + Math.cos(a) * 12.6, 15.5 + Math.sin(a) * 12.6, 1.8, C[i % 3]); } p.disc(16, 16, 9.6, "#fff0b8"); p.disc(16, 16, 8, "#1a1434"); p.line(16, 16, 16, 9, "#ffffff", 2); p.line(16, 16, 20, 19, "#ffffff", 2); p.disc(16, 16, 1.6, "#ffcf6a"); },
};
export const worksSprite = (id: WorksId | "hour") => pic(`works:${id}`, 32, 32, (p) => { WORKS_ART[id](p); p.outline(INK); });
export const worksUrl = (id: WorksId | "hour") => url(`works${id}`, () => worksSprite(id));

// ---------------------------------------------------------------- in a run: what stands there
const strongbox = (open: boolean) => lit(`sbox${open}`, 60, 62, 30, 50, (g) => {
  const st = g.mat(ramp("#56627e", "#080a16", "#dfeaff", 0.84, 0.56), 4), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5), dk = g.mat(ramp("#1c1a2c", "#05050c", "#6a6a9a"));
  g.begin(1); for (const x of [-15, 15]) g.slab([[x - 4, 2], [x + 4, 2], [x + 4, -4], [x - 4, -4]], br, 1.2);
  g.begin(2); g.slab([[-21, -2], [21, -2], [21, -38], [-21, -38]], st, 3); for (const [x, y] of [[-17, -6], [17, -6], [-17, -34], [17, -34]]) { g.begin(2.4); g.blob(x, y, 1.8, 1.8, br); }
  if (!open) { g.begin(3); g.slab([[-14, -7], [14, -7], [14, -33], [-14, -33]], st, 2); g.begin(4); g.blob(0, -21, 6.4, 6.4, br); for (let i = 0; i < 4; i++) { const a = i * (Math.PI / 2) + 0.4; g.begin(4.4); g.limb(0, -21, Math.cos(a) * 9, -21 + Math.sin(a) * 9, 1.1, 1.1, br); } g.rect(-1, -23, 2, 5, { em: "#2a0c10" }); }
  else { g.begin(3); g.slab([[-14, -7], [14, -7], [14, -33], [-14, -33]], dk, 1); for (const [x, y] of [[-6, -10], [2, -11], [8, -9], [-2, -14]]) { g.begin(3.6); g.blob(x, y, 3, 2, br); } g.begin(5); g.slab([[14, -5], [27, -1], [27, -31], [14, -35]], st, 2); }
  g.begin(5); g.slab([[-24, -37], [24, -37], [21, -43], [-21, -43]], br, 1.6);
});
const streetClock = (h: number) => lit(`sclock${h}`, 48, 92, 24, 82, (g) => {
  const st = g.mat(ramp("#3c5a7a", "#060a18", "#c8e8ff", 0.84, 0.52), 4), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5), face = g.mat(ramp("#f0e4c4", "#5a4030", "#ffffff"));
  g.begin(1); g.slab([[-12, 2], [12, 2], [10, -5], [-10, -5]], st, 1.6); g.begin(1.6); g.slab([[-8, -4], [8, -4], [6, -12], [-6, -12]], st, 1.4); g.begin(2); g.limb(0, -10, 0, -52, 2.8, 2.4, st); for (const y of [-18, -46]) { g.begin(2.6); g.limb(-4, y, 4, y, 1.7, 1.7, br); }
  g.begin(3); g.blob(0, -64, 16, 16, br); g.begin(4); g.blob(0, -64, 13, 13, face, 0, 0.2); for (let i = 0; i < 13; i++) { const a = (i / 13) * TAU - Math.PI / 2; g.px(Math.round(Math.cos(a) * 11), Math.round(-64 + Math.sin(a) * 11), { em: i ? "#4a3428" : "#d8402e" }); }
  const a = (h / 12) * TAU - Math.PI / 2; g.line(0, -64, Math.cos(a) * 9, -64 + Math.sin(a) * 9, { em: "#1a1424" }, 2); g.line(0, -64, -4, -69, { em: "#1a1424" }, 2); g.disc(0, -64, 1.4, { em: "#d8402e" }); g.begin(5); g.slab([[-7, -79], [7, -79], [4, -84], [-4, -84]], br, 1.2);
});
const font = (full: boolean) => lit(`font${full}`, 56, 48, 28, 40, (g) => {
  const st = g.mat(ramp("#8a86a8", "#12101f", "#fff2dc", 0.84, 0.5), 1), br = g.mat(ramp("#c89038", "#1a0c08", "#fff0b0", 0.86, 0.62), 5);
  g.begin(1); g.slab([[-12, 2], [12, 2], [10, -4], [-10, -4]], st, 1.6); g.begin(2); g.limb(0, -3, 0, -16, 5, 6, st); g.begin(3); g.slab([[-22, -24], [22, -24], [13, -13], [-13, -13]], st, 3); g.begin(4); g.limb(-22, -26, 22, -26, 2.6, 2.6, br);
  for (let y = -30; y <= -26; y++) for (let x = -19; x <= 19; x++) if ((x / 19) ** 2 + ((y + 28) / 2.6) ** 2 <= 1) g.px(x, y, { em: full ? ((x * 3 + y * 5) % 11 < 3 ? "#c8f4ff" : (x + y) % 5 < 2 ? "#5ac8ff" : "#2a8ae0") : "#1a1626" });
});
const crate = (open: boolean) => lit(`xcrate${open}`, 56, 52, 28, 44, (g) => {
  const w = g.mat(ramp("#a8703e", "#1a0c0a", "#ffe0a8", 0.86, 0.5), 1), d = g.mat(ramp("#7a4a2a", "#140808", "#e8b880", 0.86, 0.4), 1), or = g.mat(ramp("#ff9a3a", "#2a0c08", "#fff0c0", 0.86, 0.5), 2);
  g.begin(1); g.slab([[-20, 2], [20, 2], [20, open ? -16 : -28], [-20, open ? -16 : -28]], d, 2); for (const y of open ? [-3, -11] : [-4, -12, -20]) { g.begin(1.4); g.slab([[-19, y + 3], [19, y + 3], [19, y - 3], [-19, y - 3]], w, 1.2); }
  g.begin(2); for (const x of [-17, 17]) g.slab([[x - 3, 2], [x + 3, 2], [x + 3, open ? -17 : -29], [x - 3, open ? -17 : -29]], w, 1.4); if (!open) { g.begin(2.4); g.limb(-13, -2, 13, -24, 2, 2, w); g.begin(3); g.slab([[-22, -28], [22, -28], [22, -33], [-22, -33]], or, 1.4); }
});
const ART: Record<Thing["kind"], (used: boolean, t: number) => { img: HTMLCanvasElement; ax: number; ay: number }> = {
  strongbox: (u) => strongbox(u), clock: (u, t) => streetClock(u ? Math.floor(t * 4) % 12 : 0), font: (u) => font(!u), crate: (u) => crate(u), stone: () => stoneArt(),
};
const stoneArt = () => lit("barg", 32, 34, 16, 26, (g) => { const st = g.mat(ramp("#7a7498", "#0e0c1c", "#fff0dc", 0.84, 0.5), 1); g.begin(1); g.slab([[-12, 2], [12, 2], [11, -4], [-11, -4]], st, 1.6); g.begin(2); g.slab([[-8, -3], [8, -3], [7, -13], [-7, -13]], st, 1.6); g.begin(3); g.slab([[-10, -12], [10, -12], [9, -16], [-9, -16]], st, 1.2); });
const NAME: Record<Thing["kind"], string> = { strongbox: "STRONGBOX", clock: "STREET CLOCK", font: "THE FONT", crate: "CITY GOODS", stone: "" };
const UP: Record<Thing["kind"], number> = { strongbox: 56, clock: 92, font: 46, crate: 48, stone: 44 };

function hoop(c: Ctx, x: number, y: number, r: number, col: string, k = 1, gap = 0, turn = 0) {
  const n = Math.max(12, Math.round(r * 2.2)); c.fillStyle = col;
  for (let i = 0; i < n * k; i++) { if (gap && i % gap === 0) continue; const a = (i / n) * TAU - Math.PI / 2 + turn; c.fillRect(Math.round(x + Math.cos(a) * r) - 1, Math.round(y + (Math.sin(a) * r) / 1.3) - 1, 2, 2); }
}
const colorOf = (q: Thing) => q.pact?.color ?? KEEP[q.keep].color;
/** On the ground: the ring one stands in, and the cold light of a clock that holds the street. */
export function crossGround(c: Ctx, X: Num, Y: Num, k: Crossings, run: Run, t: number, on: On) {
  for (const q of k.things) {
    if (!on(q.x, q.y, 60) || q.gone || q.t >= 0) continue; const x = X(q.x), y = Y(q.y), col = colorOf(q); c.globalAlpha = 0.4; c.fillStyle = "#08060e"; pixOval(c, x, y + 1, 26, 17, c.fillStyle as string); c.globalAlpha = 1;
    hoop(c, x, y + 1, 25, col, 1, 3, t * 0.7); if (q.hold > 0) hoop(c, x, y + 1, 29, "#fffbe0", Math.min(1, q.hold / q.need));
  }
  // The strike of the clockwork, being wound: thirteen dots round the feet of whoever wears it.
  if (k.n.clock && run.phase === "play") { const n = Math.floor(k.beat), x = X(run.px), y = Y(run.py), full = k.beat >= 13; for (let i = 0; i < 13; i++) { const b = (i / 13) * TAU - Math.PI / 2, lit = i < n; c.globalAlpha = lit ? (full ? 0.65 + 0.35 * Math.sin(t * 10) : 0.7) : 0.22; c.fillStyle = lit ? (k.fused ? ["#ffcf6a", "#8ff0c8", "#ff6ae0"][i % 3] : "#ffcf6a") : "#4a4060"; c.fillRect(Math.round(x + Math.cos(b) * 17), Math.round(y + (Math.sin(b) * 17) / 1.5), 2, 2); } c.globalAlpha = 1; }
}
export function crossObjects(add: List, c: Ctx, X: Num, Y: Num, k: Crossings, t: number, on: On) {
  const idol = k.things.find((q) => q.kind === "stone" && !q.gone);
  if (idol && on(idol.x, idol.y, 120)) { const s = k.things.filter((q) => q.kind === "stone"), mid = s[Math.floor(s.length / 2)], f = atlasFrame("d_idol", 0); if (f) add(mid.y - 46, () => c.drawImage(f.img, X(mid.x) - f.ax, Y(mid.y - 46) - f.ay)); }
  for (const q of k.things) if (on(q.x, q.y, 100)) add(q.y, () => {
    const s = ART[q.kind](q.t >= 0, q.t), x = X(q.x), y = Y(q.y), drop = q.kind === "crate" && q.t < 0 ? Math.round(Math.sin(t * 1.6) * 2) - 9 : 0; // the crate still hangs on its rope
    if (q.kind === "crate" && q.t < 0) { c.globalAlpha = 0.35; c.fillStyle = "#000000"; c.fillRect(x - 17, y - 3, 34, 6); c.globalAlpha = 1; c.fillStyle = "#120c18"; c.fillRect(x - 1, y - 260, 3, 262 - 34 + drop); c.fillStyle = "#c8b48e"; for (let j = y - 260; j < y - 34 + drop; j += 4) c.fillRect(x, j, 1, 2); c.drawImage(keepSprite("hook"), x - 16, y - 66 + drop); }
    if (q.gone) c.globalAlpha = 0.5; c.drawImage(s.img, x - s.ax, y - s.ay + drop); c.globalAlpha = 1;
  });
}
export function crossLights(lights: L[], k: Crossings, t: number, on: On) {
  if (k.held > 0) lights.push({ x: k.heldAt.x, y: k.heldAt.y - 20, r: 250 + Math.sin(t * 2) * 6, color: "#9ad8ff", a: Math.min(1, k.held) * 0.8 });
  for (const q of k.things) if (!q.gone && on(q.x, q.y, 140)) lights.push({ x: q.x, y: q.y - (q.kind === "clock" ? 62 : 18), r: q.t >= 0 ? 44 : 64 + Math.sin(t * 3) * 4 + q.hold * 30, color: colorOf(q), a: q.t >= 0 ? 0.5 : 0.9 });
}
/** Over the light: signs, what a stone gives and takes. */
export function crossGlow(c: Ctx, X: Num, Y: Num, k: Crossings, run: Run, t: number, on: On) {
  // Thirteen seconds of quiet, one light each, going out one by one.
  if (k.held > 0) for (let i = 0; i < 13; i++) { const b = (i / 13) * TAU - Math.PI / 2, lit = i < k.held, x = Math.round(X(k.heldAt.x) + Math.cos(b) * 64), y = Math.round(Y(k.heldAt.y) + (Math.sin(b) * 64) / 1.3); c.fillStyle = "#0c1020"; c.fillRect(x - 3, y - 3, 6, 6); c.fillStyle = lit ? (i + 1 > k.held ? "#ffffff" : "#9ad8ff") : "#2a3c60"; c.fillRect(x - 2, y - 2, 4, 4); }
  for (const q of k.things) {
    if (q.gone || q.t >= 0 || !on(q.x, q.y, 90)) continue; const x = X(q.x), y = Y(q.y), near = Math.hypot(run.px - q.x, run.py - q.y) < 74, bob = Math.round(Math.sin(t * 2.4 + q.x) * 2);
    if (q.pact) { const w = 20; c.drawImage(plate(w, q.pact.color), x - w / 2, y - UP.stone - 12 + bob); c.fillStyle = q.pact.color; c.fillRect(x - 3, y - UP.stone - 3 + bob, 6, 6); c.fillStyle = "#ffffff"; c.fillRect(x - 2, y - UP.stone - 2 + bob, 2, 2); if (Math.hypot(run.px - q.x, run.py - q.y) < 30) { tag(c, q.pact.name.toUpperCase(), x, y - UP.stone - 40, q.pact.color); tag(c, q.pact.give.toUpperCase(), x, y - UP.stone - 31, "#8af0a0"); tag(c, q.pact.take.toUpperCase(), x, y - UP.stone - 22, "#ff8a8a"); } continue; }
    if (near) tag(c, NAME[q.kind], x, y - UP[q.kind] - 12, colorOf(q)); else if (q.kind !== "crate") { const s = keepSprite(q.keep); c.globalAlpha = 0.92; c.drawImage(s, x - 16, y - UP[q.kind] - 30 + bob); c.globalAlpha = 1; }
  }
}
/** Where the arrows at the edge of the screen point: only to what is within a short walk. */
export const crossTargets = (k: Crossings, run: Run) => (run.boss ? [] : k.things.filter((q) => q.t < 0 && !q.gone && (q.kind !== "stone" || q === k.things.filter((o) => o.kind === "stone")[1]) && Math.hypot(q.x - run.px, q.y - run.py) < 900).map((q) => ({ x: q.x, y: q.y, color: colorOf(q) })));

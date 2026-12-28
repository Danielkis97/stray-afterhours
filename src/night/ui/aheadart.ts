import type { EnemyKind } from "../data/content";
import type { AirKind } from "../game/airs";
import { foeFace } from "../gfx/enemies";

// Who is on the way, as one meets him first: a large black shape in front of a street that is lit in his colour. Painted
// once a wave, in whole pixels that are shown twice as large.
export const AHEAD_W = 176, AHEAD_H = 36;
type RGB = [number, number, number];
const rgb = (h: string): RGB => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
const mix = (a: RGB, b: RGB, k: number): RGB => a.map((v, i) => Math.round(v + (b[i] - v) * k)) as RGB, css = (c: RGB) => `rgb(${c.join()})`;
const NIGHT: RGB = [10, 11, 24], WHITE: RGB = [255, 250, 232], INK: RGB = [5, 5, 11];

/** His shape as a mask, head and shoulders: `w` by `h` at most, the feet cut off, a long one from the side of its head. */
function shape(kind: EnemyKind, w: number, h: number): { m: Uint8Array; w: number; h: number } {
  const f = foeFace(kind), d = f.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, f.width, f.height).data;
  let x0 = f.width, x1 = 0, y0 = f.height, y1 = 0; for (let y = 0; y < f.height; y++) for (let x = 0; x < f.width; x++) if (d[(y * f.width + x) * 4 + 3] > 150) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1, long = bw > bh * 1.4, k = long ? h / bh : h / (bh * 0.66), mw = Math.min(w, Math.ceil(bw * k)), left = long ? x1 + 1 - mw / k : x0 + (bw - mw / k) / 2, m = new Uint8Array(mw * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < mw; x++) { let n = 0, on = 0; for (let sy = Math.floor(y0 + y / k); sy < y0 + (y + 1) / k; sy++) for (let sx = Math.floor(left + x / k); sx < left + (x + 1) / k; sx++) { n++; if (sx >= 0 && sx < f.width && sy < f.height && d[(sy * f.width + sx) * 4 + 3] > 150) on++; } if (on * 2 >= n) m[y * mw + x] = 1; }
  return { m, w: mw, h };
}

export function aheadPic(kinds: readonly EnemyKind[], color: string, air: AirKind): HTMLCanvasElement {
  const c = document.createElement("canvas"); c.width = AHEAD_W; c.height = AHEAD_H; const g = c.getContext("2d")!, own = rgb(color), px = (col: RGB, x: number, y: number, w = 1, h = 1) => { g.fillStyle = css(col); g.fillRect(x, y, w, h); };
  px(mix(NIGHT, own, 0.16), 0, 0, AHEAD_W, AHEAD_H);
  // The light behind him, in three steps with a hard edge each; it reaches into the street as a paler and paler band.
  const cx = kinds.length > 1 ? 38 : 30, cy = 17; for (const [r, k, w] of [[46, 0.3, 0], [34, 0.55, 0], [24, 1, 0.12]] as const) for (let y = 0; y < AHEAD_H; y++) { const s = r * r - ((y - cy) * 1.15) ** 2; if (s <= 0) continue; const half = Math.round(Math.sqrt(s)); px(mix(mix(NIGHT, own, k), WHITE, w), cx - half, y, half * 2, 1); }
  // Roofs at the far end, and what the air is up to.
  const roof = mix(NIGHT, own, 0.24); for (let x = 74, i = 0; x < AHEAD_W; i++) { const w = 9 + ((i * 7) % 11), h = 5 + ((i * 5) % 9); px(roof, x, AHEAD_H - h, w, h); if (i % 2) px(mix(NIGHT, own, 0.5), x + 3, AHEAD_H - h + 3, 2, 2); x += w + (i % 3 ? 0 : 3); }
  const put = kinds.map((k) => shape(k, kinds.length > 1 ? 40 : 58, AHEAD_H - 2)), rim = mix(own, WHITE, 0.4); let x = kinds.length > 1 ? 2 : Math.max(1, cx - Math.round(put[0].w / 2));
  const places = put.map((p, i) => { const at = x; x += Math.round(p.w * (i ? 1 : 0.6)); return at; });
  for (let i = put.length - 1; i >= 0; i--) { const p = put[i], at = (xx: number, yy: number) => xx >= 0 && yy >= 0 && xx < p.w && yy < p.h && !!p.m[yy * p.w + xx]; for (let yy = 0; yy < p.h; yy++) for (let xx = 0; xx < p.w; xx++) if (at(xx, yy)) px(!at(xx, yy - 1) || !at(xx + 1, yy) || !at(xx - 1, yy) ? rim : INK, places[i] + xx, 2 + yy); }
  if (air === "cordon") for (let q = 0; q < AHEAD_W; q++) px(((q + 400) >> 2) % 2 ? [24, 20, 28] : [255, 210, 58], q, AHEAD_H - 4 - Math.round(Math.sin(q / 26) * 1.2), 1, 3);
  if (air === "flood") for (let q = 0; q < AHEAD_W; q++) { const y = AHEAD_H - 5 - (Math.sin(q / 5) > 0.2 ? 1 : 0); px([22, 74, 96], q, y, 1, 8); px([140, 226, 236], q, y); }
  if (air === "fog") for (const [y, a, w] of [[26, 0, 120], [30, 24, 152], [33, 0, 176]] as const) for (let q = a; q < w; q++) if ((q * 7 + y) % 19) px(mix(mix(NIGHT, own, 0.3), [200, 214, 232], 0.42), q, y, 1, 2);
  if (air === "fire") for (let i = 0; i < 16; i++) px(i % 3 ? [255, 122, 26] : [255, 214, 106], (i * 37 + 9) % AHEAD_W, (i * 23 + 5) % (AHEAD_H - 4), 1, i % 4 ? 1 : 2);
  return c;
}

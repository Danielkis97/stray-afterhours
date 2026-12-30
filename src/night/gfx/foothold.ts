// Where can I walk? The last coat on every piece of the night city, painted once with it. Three things say it without a
// word: what is a roof is dark, dull and quiet; a house stands on a black foot line and throws its shadow on the ground;
// and wherever a kerb or a quay ends, a steady light line runs along it. Nothing here moves or decides anything.
import type { Pix } from "./pixel";
import { MAP_H, MAP_W, T, TILE, idx, type Building, type CityMap } from "../world/map";

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const px = (r: number, g: number, b: number) => ((255 << 24) | ((b > 255 ? 255 : b) << 16) | ((g > 255 ? 255 : g) << 8) | (r > 255 ? 255 : r)) >>> 0;
const FOOT = px(9, 7, 18), FAR = [196, 190, 204], WET = [176, 206, 226];
/** Ground that is a step up from the road, ground with a level of its own, and water. */
const UP = new Uint8Array(64), WATER = new Uint8Array(64), OPEN = new Uint8Array(64), LIFT = new Float32Array(64).fill(1);
for (const t of [T.Sidewalk, T.Plaza, T.Quay]) UP[t] = 1;
for (const t of [T.Water, T.Void]) WATER[t] = 1;
for (const t of [T.Road, T.Sidewalk, T.Plaza, T.Grass, T.Path, T.Bridge, T.Gravel, T.Rail, T.Alley, T.Parking, T.Quay, T.Yard]) OPEN[t] = 1;
// The darkest ground is lifted until it is lighter than any roof; what is light already stays as it is.
LIFT[T.Road] = 1.16; LIFT[T.Parking] = 1.2; LIFT[T.Alley] = 1.46; LIFT[T.Gravel] = 1.12; LIFT[T.Rail] = 1.08; LIFT[T.Yard] = 1.1; LIFT[T.Grass] = 1.08; LIFT[T.Water] = 0.8;

/** One roof colour made quiet: a third of its colour gone, no light thing on it lighter than the ground. */
export function calmRoof(v: number) {
  const r = v & 255, g = (v >>> 8) & 255, b = (v >>> 16) & 255, l = r * 0.3 + g * 0.59 + b * 0.11, k = 0.78 / (1 + l / 190);
  return px((l + (r - l) * 0.66) * k + 5, (l + (g - l) * 0.66) * k + 5, (l + (b - l) * 0.66) * k + 13);
}
/** The far picture's word for a roof, and for the ground. */
export const calmFar = (v: number) => calmRoof(v), liftFar = (v: number, t: number) => { const k = LIFT[t]; return k === 1 ? v : px((v & 255) * k, ((v >>> 8) & 255) * k, ((v >>> 16) & 255) * k); };

/** Whether a moon throws the shadows of the houses (gfx/moonlight). In simple light there is none, so the long shadow is painted into the ground. */
let moon = true;
export const houseMoon = (on: boolean) => { moon = on; };
export const readable = (map: CityMap) => !map.dive && !map.baked && map.buildings.length > 0;

/** `mat`: which ground lies under every pixel (0 under a house). `size`: pixels on a side. Runs in small steps. */
export function* foothold(P: Pix, map: CityMap, x0: number, y0: number, mat: Uint8Array, size: number): Generator<void, void, void> {
  const D = P.data, here = (b: Building, m: number) => b.x * TILE < x0 + size + m && b.y * TILE < y0 + size + m && (b.x + b.w) * TILE > x0 - m && (b.y + b.h) * TILE > y0 - m;
  const at = (x: number, y: number) => { // the ground under any pixel, also just outside of this piece
    const i = x - x0, j = y - y0; if (i >= 0 && j >= 0 && i < size && j < size) return mat[j * size + i]; const tx = x >> 4, ty = y >> 4; return tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H ? T.Void : map.tiles[idx(tx, ty)] === T.Building ? 0 : map.tiles[idx(tx, ty)];
  };
  // The ground first: a little lighter where it was as dark as a roof.
  for (let y = 0; y < size; y++) {
    for (let i = y * size, e = i + size; i < e; i++) { const k = LIFT[mat[i]]; if (k === 1) continue; const v = D[i], warm = mat[i] === T.Alley ? 4 : 0; D[i] = px((v & 255) * k + warm, ((v >>> 8) & 255) * k + (warm >> 1), ((v >>> 16) & 255) * k); }
    if (y % 128 === 127) yield;
  }
  // The light line along everything one can step off: steady, one pixel, never dotted. Water gets the colder one.
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x, m = mat[i]; if (!OPEN[m]) continue; const X = x0 + x, Y = y0 + y;
      const n = y > 0 ? mat[i - size] : at(X, Y - 1), s = y < size - 1 ? mat[i + size] : at(X, Y + 1), w = x > 0 ? mat[i - 1] : at(X - 1, Y), e = x < size - 1 ? mat[i + 1] : at(X + 1, Y);
      const wet = WATER[n] && n ? 1 : (WATER[s] && s) || (WATER[w] && w) || (WATER[e] && e) ? 1 : 0;
      if (!wet && !(UP[m] && (n === T.Road || s === T.Road || w === T.Road || e === T.Road))) continue;
      const c = wet ? WET : FAR, o = D[i], k = wet ? 0.72 : 0.68; D[i] = px((o & 255) * (1 - k) + c[0] * k, ((o >>> 8) & 255) * (1 - k) + c[1] * k, ((o >>> 16) & 255) * (1 - k) + c[2] * k);
    }
    if (y % 96 === 95) yield;
  }
  // Where a house meets the ground it is dark all round, in hard steps like every other here. Its long shadow is not painted: the moon throws that one, and it wanders (gfx/moonlight).
  const dim = (x: number, y: number, k: number) => { if (x < 0 || y < 0 || x >= size || y >= size) return; const i = y * size + x; if (!mat[i]) return; if (k >= 1) { D[i] = FOOT; return; } const q = Math.floor(k * 8 + (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16) / 8, v = D[i]; D[i] = px((v & 255) * (1 - q) + 9 * q, ((v >>> 8) & 255) * (1 - q) + 7 * q, ((v >>> 16) & 255) * (1 - q) + 20 * q); };
  for (const b of map.buildings) {
    if (!here(b, 16)) continue; const l = b.x * TILE - x0, t = b.y * TILE - y0, r = l + b.w * TILE, u = t + b.h * TILE, S = moon ? 6 : 11, E = moon ? 4 : 9;
    if (!moon) { // away from a moon in the north west, as ever
      for (let j = 0; j < S; j++) for (let x = Math.max(0, l + j); x < Math.min(size, r + Math.min(E, j)); x++) dim(x, u + j, j === 0 ? 1 : j === 1 ? 0.86 : 0.7 - j * 0.05);
      for (let i = 0; i < E; i++) for (let y = Math.max(0, t + 5 + i); y < Math.min(size, u); y++) dim(r + i, y, i === 0 ? 1 : 0.62 - i * 0.055);
      for (let x = Math.max(0, l); x < Math.min(size, r); x++) { dim(x, t - 1, 1); dim(x, t - 2, 0.4); }
      for (let y = Math.max(0, t); y < Math.min(size, u); y++) { dim(l - 1, y, 1); dim(l - 2, y, 0.4); }
      continue;
    }
    for (let j = 0; j < S; j++) for (let x = Math.max(0, l - Math.min(E, j) + 1); x < Math.min(size, r + Math.min(E, j)); x++) dim(x, u + j, j === 0 ? 1 : j === 1 ? 0.8 : 0.62 - j * 0.09);
    for (let i = 0; i < E; i++) for (let y = Math.max(0, t + i); y < Math.min(size, u); y++) { dim(r + i, y, i === 0 ? 1 : 0.5 - i * 0.12); dim(l - 1 - i, y, i === 0 ? 1 : 0.5 - i * 0.12); }
    for (let x = Math.max(0, l); x < Math.min(size, r); x++) { dim(x, t - 1, 1); dim(x, t - 2, 0.4); }
  }
  yield;
  // Roofs last: quiet, and framed by one thin rim, dimmer than any kerb.
  for (const b of map.buildings) {
    if (!here(b, 0)) continue; const l = b.x * TILE - x0, t = b.y * TILE - y0, w = b.w * TILE, h = (b.h - b.wall) * TILE;
    for (let y = Math.max(0, -t); y < h && t + y < size; y++) for (let x = Math.max(0, -l); x < w && l + x < size; x++) {
      const i = (t + y) * size + l + x, rim = Math.min(x, y, w - 1 - x, h - 1 - y); D[i] = rim === 0 ? px(98, 95, 118) : rim === 1 ? px(56, 53, 72) : rim === 2 ? px(12, 11, 21) : calmRoof(D[i]);
    }
  }
}

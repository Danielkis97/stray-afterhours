// The water of the open world, pixel by pixel, one piece of 128 pixels at a time: where it is, how far the shore is, and
// the surf on the beach. Painted by the workers (gfx/groundworker) or, without them, in slices in the page; gfx/skies
// lets it move.
import { hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, TILE, idx, type CityMap } from "../world/map";
import { Borders } from "./borders";
import { vn } from "./noise";
import { Pix, rgba } from "./pixel";

const mod = (v: number, m: number) => ((v % m) + m) % m;
const tone = (hex: string, a: number) => ((Math.round(a * 255) << 24) | (rgba(hex) & 0xffffff)) >>> 0;

/** A piece is CT tiles or CPX pixels wide; the surf has FOAM_N pictures. */
export const CT = 8, CPX = CT * TILE, FOAM_N = 20;
const M = 32, G = CPX + M * 2;
/** One wave runs up the beach and back in this many seconds. */
export const SWELL = 7;
type Picture = HTMLCanvasElement | ImageBitmap;
/** Where there is water, how far it is to the shore, and the surf: its FOAM_N pictures side by side in one strip. */
export type Pool = { mask: Picture | null; far: Uint8Array; foam: Picture | null };
/** How far up the beach the water stands (pixels, positive = on land) at a moment of the wave. */
export const swell = (u: number) => { const k = mod(u, 1); return k < 0.38 ? -7 + 18 * Math.sin((k / 0.38) * Math.PI * 0.5) : 11 - 18 * (1 - Math.cos(((k - 0.38) / 0.62) * Math.PI)) * 0.5; };
export const lag = (x: number, y: number) => vn(x, y, 96, 401) * 0.3; // the wave does not arrive everywhere at once
/** What a piece holds: water (1), sand of the beach in or right beside it (2), both, or nothing to paint (0). */
export function poolKind(map: CityMap, cx: number, cy: number) {
  const tx0 = cx * CT - 2, ty0 = cy * CT - 2, n = CT + 4; let k = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x = tx0 + i, y = ty0 + j; if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) continue; const t = map.tiles[idx(x, y)];
    if (t === T.Water && i > 1 && j > 1 && i < n - 2 && j < n - 2) k |= 1; else if (t === T.Sand && ty0 > 198 && map.district[idx(x, y)] === District.Beach) k |= 2;
  }
  return k;
}
export function* poolJob(map: CityMap, cx: number, cy: number): Generator<void, Pool, void> {
  const tx0 = cx * CT - 2, ty0 = cy * CT - 2, n = CT + 4, at = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : map.tiles[idx(x, y)]);
  const kind = poolKind(map, cx, cy), any = !!(kind & 1), sand = kind > 1;
  if (!any && !sand) return { mask: null, far: new Uint8Array(0), foam: null };
  const wet = new Uint8Array(G * G), E = new Borders(map, tx0, ty0, n); yield;
  const hard = (t: number) => t !== T.Water && t !== T.Bridge, below = (x: number, y: number) => at(x, y) === T.Bridge && (map.under?.[idx(x, y)] ?? T.Water) === T.Water;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const tx = tx0 + i, ty = ty0 + j; if (at(tx, ty) !== T.Water) { if (below(tx, ty)) for (let y = 0; y < 16; y++) wet.fill(1, (j * 16 + y) * G + i * 16, (j * 16 + y) * G + i * 16 + 16); continue; } const mixed = E.mixed(tx, ty), up = !mixed && hard(at(tx, ty - 1)) ? 5 : 0, dn = !mixed && hard(at(tx, ty + 1)) ? 3 : 0, le = !mixed && hard(at(tx - 1, ty)) ? 2 : 0, ri = !mixed && hard(at(tx + 1, ty)) ? 2 : 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
        if (mixed) { E.at(tx * 16 + x, ty * 16 + y); if (E.t !== T.Water) continue; } else if (y < up || y > 15 - dn || x < le || x > 15 - ri) continue;
        wet[(j * 16 + y) * G + i * 16 + x] = 1;
      }
    }
    if (j & 1) yield;
  }
  for (const b of map.baked ?? []) { // crowns painted into the ground hang over it
    const u = b.x - tx0 * 16, v = b.y - 44 - ty0 * 16; if (u < -40 || v < -44 || u > G + 40 || v > G + 44) continue;
    for (let y = Math.max(0, v - 36); y < Math.min(G, v + 38); y++) for (let x = Math.max(0, u - 30); x < Math.min(G, u + 31); x++) if (((x - u) / 30) ** 2 + ((y - v) / 37) ** 2 < 1) wet[y * G + x] = 0;
  }
  yield;
  // Distance to the shore: over 100 on the water, under 100 on land, 0 far inland.
  const D = new Uint8Array(G * G);
  const field = (on: number) => {
    const d = new Uint8Array(G * G); for (let i = 0; i < d.length; i++) d[i] = wet[i] === on ? 240 : 0;
    for (let y = 1; y < G - 1; y++) for (let x = 1; x < G - 1; x++) { const i = y * G + x; if (d[i]) d[i] = Math.min(d[i], d[i - 1] + 3, d[i - G] + 3, d[i - G - 1] + 4, d[i - G + 1] + 4); }
    for (let y = G - 2; y > 0; y--) for (let x = G - 2; x > 0; x--) { const i = y * G + x; if (d[i]) d[i] = Math.min(d[i], d[i + 1] + 3, d[i + G] + 3, d[i + G + 1] + 4, d[i + G - 1] + 4); }
    return d;
  };
  const inn = field(1); yield; const out = field(0); yield;
  for (let i = 0; i < D.length; i++) D[i] = wet[i] ? 100 + Math.min(80, Math.ceil(inn[i] / 3)) : Math.max(0, 100 - Math.ceil(out[i] / 3));
  const far = new Uint8Array(CPX * CPX), m = new Pix(CPX, CPX);
  // Planks lie over the water: nothing of it shows on them.
  const dry = new Uint8Array(CPX * CPX);
  for (let y = 0; y < CPX; y++) for (let x = 0; x < CPX; x++) { const u = cx * CT + (x >> 4), v = cy * CT + (y >> 4); if (at(u, v) === T.Bridge && !map.under?.[idx(u, v)]) dry[y * CPX + x] = 1; }
  for (const k of map.decks ?? []) {
    const X0 = cx * CPX, Y0 = cy * CPX, R = k.w / 2 + 2; if (k.x1 + R < X0 || k.y1 + R < Y0 || k.x0 - R > X0 + CPX || k.y0 - R > Y0 + CPX) continue;
    for (const [px, py] of k.pts) { const a = Math.round(px - X0), b = Math.round(py - Y0); if (a < -R || b < -R || a > CPX + R || b > CPX + R) continue; for (let y = Math.max(0, Math.floor(b - R)); y < Math.min(CPX, b + R); y++) for (let x = Math.max(0, Math.floor(a - R)); x < Math.min(CPX, a + R); x++) if ((x - a) ** 2 + (y - b) ** 2 < R * R) dry[y * CPX + x] = 1; }
  }
  for (let y = 0; y < CPX; y++) for (let x = 0; x < CPX; x++) { const v = D[(y + M) * G + x + M], o = y * CPX + x; far[o] = v; if (v > 100 && !dry[o]) m.data[o] = 0xffffffff; }
  let foam: HTMLCanvasElement | null = null;
  if (sand) {
    const band: [number, number, number, number, number][] = [], ox = cx * CPX, oy = cy * CPX;
    for (let y = 0; y < CPX; y++) for (let x = 0; x < CPX; x++) {
      const v = far[y * CPX + x]; if (v < 84 || v > 148) continue; const wx = ox + x, wy = oy + y; let t = at(wx >> 4, wy >> 4); if (t === T.Bridge) t = map.under?.[idx(wx >> 4, wy >> 4)] ?? t; if ((t !== T.Sand && t !== T.Water) || dry[y * CPX + x] || wy < 205 * TILE) continue;
      band.push([y * CPX + x, v - 100, lag(wx, wy), (vn(wx, wy, 23, 403) - 0.5) * 7 + (vn(wx, wy, 6, 405) - 0.5) * 3, vn(wx, wy, 5, 407) * 0.6 + hash2(wx, wy, 9) * 0.4]);
    }
    const strip = new Pix(band.length ? CPX * FOAM_N : 1, CPX), d = strip.data;
    if (band.length) for (let f = 0; f < FOAM_N; f++) {
      for (const [at, s, l, w, h] of band) {
        const i = (at - (at % CPX)) * FOAM_N + f * CPX + (at % CPX);
        const u = f / FOAM_N - l, k = mod(u, 1), edge = -swell(u) + w * 0.6, z = s - edge; // z: how far behind the running edge
        if (z >= 0 && z < 1.6) d[i] = 0xf0fffffa; else if (z >= 1.6 && z < 3 && h > 0.42) d[i] = 0xc0fff4e0;
        else if (z >= 3 && z < 11 && h > 0.6 + z * 0.02) d[i] = 0x90ffeed0; // lace behind it
        else if (z >= 0 && s < 1) d[i] = 0x7a8c6428; // thin water over sand
        else if (z < 0 && s < 1 && s > -11 + w * 0.6 && k > 0.38) d[i] = tone("#24485c", 0.42 * (1 - (k - 0.38) / 0.66)); // still wet
        const br = 30 - k * 26 + w; // the next wave coming in
        if (s > 6 && Math.abs(s - br) < 1.1 && h > 0.32) d[i] = k > 0.25 ? 0xb0fff6e6 : 0x60ffe8c8;
      }
      if (f % 3 === 2) yield;
    }
    if (band.length) foam = strip.canvas();
  }
  return { mask: any ? m.canvas() : null, far, foam };
}

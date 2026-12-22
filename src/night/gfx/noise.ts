// The noise everything in the city is painted from: value noise and Voronoi cells, both read from one table of random
// values (a lookup instead of a hash per corner: one piece of ground is a quarter of a million pixels, each with several octaves).
import { hash2 } from "../core/rng";

export const LAT = (() => { const t = new Float32Array(65536); for (let i = 0; i < 65536; i++) t[i] = hash2(i & 255, i >> 8, 9173); return t; })();
/** Value noise, 0 to 1, one lattice step every s pixels. The seed shifts where in the lattice we read. */
export function vn(x: number, y: number, s: number, seed: number) {
  const fx0 = x / s, fy0 = y / s, gx = Math.floor(fx0), gy = Math.floor(fy0), fx = fx0 - gx, fy = fy0 - gy;
  const u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
  const ox = gx + ((seed * 37) | 0), oy = gy + ((seed * 59) | 0), r0 = (oy & 255) << 8, r1 = ((oy + 1) & 255) << 8, c0 = ox & 255, c1 = (ox + 1) & 255;
  const A = LAT[r0 | c0], B = LAT[r0 | c1], Cc = LAT[r1 | c0], D = LAT[r1 | c1];
  return A + (B - A) * u + (Cc - A) * v + (A - B - Cc + D) * u * v;
}
/** Voronoi cells: the nearest and second-nearest jittered point, the cell's id and which way its centre lies. */
export const VO = { id: 0, d1: 0, d2: 0, dx: 0, dy: 0 };
export function vor(x: number, y: number, s: number, seed: number) {
  const gx = Math.floor(x / s), gy = Math.floor(y / s), o = (seed * 37) | 0;
  let d1 = 1e9, d2 = 1e9, bi = 0, bx = 0, by = 0;
  for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
    const cx = gx + i, cy = gy + j, k = (((cy + o) & 255) << 8) | ((cx + o) & 255);
    const px = (cx + 0.15 + LAT[k] * 0.7) * s, py = (cy + 0.15 + LAT[k ^ 0x5a5a] * 0.7) * s, dx = px - x, dy = py - y, d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; bi = k; bx = dx; by = dy; } else if (d < d2) d2 = d;
  }
  VO.id = LAT[bi ^ 0x3c3c]; VO.dx = bx; VO.dy = by; VO.d1 = Math.sqrt(d1); VO.d2 = Math.sqrt(d2);
}
export const fbm = (x: number, y: number, seed: number) => vn(x, y, 37, seed) * 0.5 + vn(x, y, 13, seed + 1) * 0.3 + vn(x, y, 5, seed + 2) * 0.2;

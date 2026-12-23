// Pictures for the paving of the squares, laid stone by stone (gfx/terrain asks for the middle of every stone): two koi
// that never catch each other, a cat in the moon, an eye that watches the market, and waves far away from any sea.
// Runs in the workers: numbers in, numbers out.
import { hash2 } from "../core/rng";
import { TILE, type CityMap, type Motif } from "../world/map";

type RGB = [number, number, number];
const C = (s: string): RGB => [parseInt(s.slice(1, 3), 16), parseInt(s.slice(3, 5), 16), parseInt(s.slice(5, 7), 16)];
const GOLD = C("#c0925a"), PALE = C("#b2a6c4"), CREAM = C("#d6c6a8"), NIGHT = C("#352c4a"), RED = C("#a8493c"), SEA = C("#3a6f80"), DEEP = C("#2c4664"), GREEN = C("#7d9a50"), INK = C("#211a2a");
const el = (u: number, v: number, x: number, y: number, a: number, b: number) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 < 1;
const S = { c: GOLD, a: 0, k: 0 }, say = (c: RGB, a = 0.62, k = 0.03) => { S.c = c; S.a = a; S.k = k; return S; };

/** u, v: -1 to 1 across the picture, r: how far from its middle. Null: this stone is not part of it. */
export function mosaic(kind: Motif["kind"], u: number, v: number, r: number) {
  if (r > 0.97) return null;
  if (kind === "koi") {
    for (let s = 0; s < 2; s++) {
      const q = ((((Math.atan2(v, u) + s * Math.PI - 0.25) / (Math.PI * 2)) % 1) + 1) % 1 / 0.42, o = r - 0.55; if (q > 1) continue;
      const w = q < 0.72 ? 0.23 * Math.sqrt(Math.sin(Math.PI * Math.min(1, q * 1.12 + 0.13))) : 0.05 + ((q - 0.72) / 0.28) * 0.2, fin = q > 0.24 && q < 0.42 ? 0.13 : 0; if (o > w + fin || o < -w - fin * 0.6 || (q > 0.88 && Math.abs(o) < 0.06)) continue;
      if (q < 0.13 && Math.abs(o) < 0.09) return say(INK, 0.8); if (o > w || o < -w || q > 0.72) return say(s ? GOLD : CREAM, 0.6);
      return say(s ? (q > 0.3 && q < 0.5 && o > 0 ? CREAM : RED) : q > 0.18 && q < 0.36 && o < 0.05 ? RED : q > 0.5 && q < 0.66 && o > -0.05 ? RED : CREAM, 0.7);
    }
    return Math.floor(r * 8) % 3 === 0 ? say(SEA, 0.55, 0) : say(DEEP, 0.5, -0.02);
  }
  if (kind === "moon") {
    if (el(u, v, 0.18, 0.2, 0.17, 0.25) || el(u, v, 0.18, -0.12, 0.13, 0.12) || el(u, v, 0.09, -0.25, 0.05, 0.09) || el(u, v, 0.27, -0.25, 0.05, 0.09) || el(u, v, 0.4, 0.34, 0.16, 0.07)) return say(INK, 0.85, 0);
    if (el(u, v, -0.04, 0, 0.72, 0.72) && !el(u, v, 0.24, -0.12, 0.6, 0.6)) return say(GOLD, 0.72, 0.05);
    for (const [x, y] of [[0.42, -0.62], [0.72, -0.3], [0.62, 0.24], [0.05, -0.55], [-0.66, 0.62], [0.36, 0.76]]) if (el(u, v, x, y, 0.075, 0.075)) return say(CREAM, 0.75, 0.05);
    return say(NIGHT, 0.5, 0);
  }
  if (kind === "eye") {
    const lid = 0.6 * (1 - (u / 0.94) ** 2), a = Math.abs(v), i = Math.hypot(u, v);
    if (a < lid) { if (i < 0.5) return Math.abs(u) < 0.14 * (1 - (v / 0.5) ** 2) + 0.02 ? say(INK, 0.88, 0) : i > 0.4 ? say(GOLD, 0.7) : say(GREEN, 0.72); return a > lid - 0.1 ? say(GOLD, 0.7) : say(CREAM, 0.55); }
    return r > 0.66 && Math.floor(((Math.atan2(v, u) + Math.PI) / (Math.PI * 2)) * 24) % 2 ? say(PALE, 0.42) : say(NIGHT, 0.45, 0);
  }
  // Waves: rows of scales, every row lying on the one behind it.
  const W = 0.62, R = W / 2; for (let j = Math.ceil((1 + R) / (R / 1.6)); j > -12; j--) { const cy = j * (R / 1.6), sh = (j & 1) * R, cx = Math.round((u - sh) / W) * W + sh, d = Math.hypot(u - cx, v - cy); if (d > R || v > cy) continue; const z = Math.floor((d / R) * 3.2); return z === 3 ? say(CREAM, 0.6) : z === 1 ? say(PALE, 0.42) : say(z ? SEA : DEEP, 0.62, 0); }
  return say(DEEP, 0.5, 0);
}
/** Every square of the night has its picture; which one, the map knows. */
export function laid(map: CityMap): Motif[] {
  const kinds: Motif["kind"][] = ["koi", "moon", "eye", "waves", "paw", "rose"], from = Math.floor(hash2(map.seed | 0, 91, 5) * 6);
  return map.plazas.map((p, i) => ({ kind: kinds[(from + i) % 6], x: Math.round((p.x + p.w / 2) * TILE), y: Math.round((p.y + p.h / 2) * TILE), r: Math.round(Math.min(p.w, p.h) * TILE * 0.4) }));
}

// The last hand on a painted piece of ground: what grows, falls and gathers there. Grass blades hang over the edge of a
// path and throw a thin shadow, weeds stand in the joints, daisies come in patches, leaves lie under their own tree, paw
// prints cross the bare earth, and everything that stands in the street has left its mark on the ground around it.
// Decided from world coordinates alone, so two neighbouring pieces always fit together, and looks only.
import { hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, idx, type CityMap, type Prop } from "../world/map";
import type { Borders } from "./borders";
import { isNatural, isSoft } from "./borders";
import { litter } from "./litter";
import { vn } from "./noise";
import type { Pix } from "./pixel";

type RGB = [number, number, number];
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cl = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
const BLADE = [C("#3f6a48"), C("#4d7c4c"), C("#5f8f50"), C("#2f5a44")], TIP = [C("#7fae5c"), C("#94bd68"), C("#6fa468")];
const PETAL = [C("#f4e8f4"), C("#f0a0c8"), C("#f6dc7c"), C("#9cc4f4"), C("#f08a6a"), C("#c8a0f4")], HEART = C("#ffd25c");
const EARTH = C("#4a3a32"), STONE = C("#76727e"), STICK = C("#6a5040"), PAW = C("#2e241f"), STRAW = C("#c8a860");
/** What each tree of the atlas drops: round green, olive, spruce needles, slim green, slim olive, cherry petals. */
export const LEAF: RGB[][] = [[C("#5aa05a"), C("#3f8448"), C("#a8b04a")], [C("#c0b040"), C("#a89a34"), C("#d88a3a")], [C("#4a7a72"), C("#3a6260"), C("#7a6a48")], [C("#54a45c"), C("#408a4a"), C("#c0a83c")], [C("#ccb844"), C("#b0963a"), C("#e09a40")], [C("#f4b0cc"), C("#e890b4"), C("#fcd4e4")]];
/** The same for the trees of the open world: colours by variant, and how far they fall. */
const PINK = [C("#f4b8d0"), C("#e890b8"), C("#fbe0ea")], WHITE = [C("#f4e4ec"), C("#e8c0d4"), C("#fdf4f8")];
const DROP: Record<string, { c: RGB[][]; n: number; r: number; float?: boolean }> = {
  w_oak: { c: [[C("#4c8a44"), C("#6a9a44"), C("#3a6e3c")], [C("#a8963a"), C("#c0ac48"), C("#7c7a34")], [C("#3c7a70"), C("#56907c"), C("#2e5e5a")]], n: 46, r: 34 }, w_birch: { c: [[C("#8aa04a"), C("#c0b04c"), C("#d8c45a")], [C("#c89a34"), C("#e0b040"), C("#a87a30")]], n: 34, r: 28 },
  w_maple: { c: [[C("#c8402e"), C("#e0603a"), C("#98302c")], [C("#d8842e"), C("#eca03c"), C("#a85c28")]], n: 170, r: 44, float: true }, w_cherry: { c: [WHITE, PINK, PINK], n: 300, r: 52, float: true }, w_blossom: { c: [PINK, WHITE], n: 80, r: 26, float: true }, w_apple: { c: [[C("#4c8a44"), C("#6a9a44"), C("#c84a3a")]], n: 30, r: 28 },
  w_willow: { c: [[C("#6a8c48"), C("#86a04c"), C("#4c6e44")]], n: 40, r: 36, float: true }, w_bamboo: { c: [[C("#7a9a48"), C("#a8a85a"), C("#5a7a3c")], [C("#c0a850"), C("#a08a3c"), C("#d8c470")], [C("#4c8a78"), C("#6aa88c"), C("#3a6e60")]], n: 60, r: 26 }, w_fir: { c: [[C("#3a5a48"), C("#5a5038"), C("#2c4638")]], n: 54, r: 26 },
  w_mangrove: { c: [[C("#4a5a30"), C("#6a6a34"), C("#38462a")]], n: 24, r: 30, float: true }, w_dead: { c: [[C("#5a4a3a"), C("#463a34"), C("#6e5c48")]], n: 12, r: 30 }, w_palm: { c: [[C("#8a7c44"), C("#6a6a38"), C("#a8945a")]], n: 9, r: 26 }, w_giant: { c: [[C("#4c8a44"), C("#7a9a44"), C("#c0a848")]], n: 420, r: 120 },
};
/** The bare ground round the foot of something, by what it stands on. */
const BARE: Record<number, RGB> = { [T.Snow]: C("#66789e"), [T.Sand]: C("#7c6a4c"), [T.Mud]: C("#2a281c"), [T.Litter]: C("#30281f"), [T.Ice]: C("#8aa6c4") };
export const cssOf = (c: RGB) => `rgb(${c[0]},${c[1]},${c[2]})`;
const WEEDS: Record<number, number> = { [District.Market]: 0.16, [District.Neon]: 0.1, [District.Park]: 0.5, [District.Spillway]: 0.2, [District.TrainYard]: 0.3 };

export function* dress(P: Pix, map: CityMap, tx0: number, ty0: number, mat: Uint8Array, B: Borders): Generator<void, void, void> {
  const W = P.w, H = P.h, x0 = tx0 * 16, y0 = ty0 * 16, seed = map.seed | 0, D = P.data;
  const tAt = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : map.tiles[idx(x, y)]);
  const at = (x: number, y: number) => { // in pixels of this piece; asks the borders beyond its rim
    if (x >= 0 && y >= 0 && x < W && y < H) return mat[y * W + x];
    const wx = x0 + x, wy = y0 + y, tx = wx >> 4, ty = wy >> 4, t = tAt(tx, ty);
    if (!isSoft(t) || !B.mixed(tx, ty)) return t; B.at(wx, wy); return B.t;
  };
  const put = (x: number, y: number, c: RGB, a = 1) => { // world pixels
    x -= x0; y -= y0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x, m = mat[i]; if (!m || m === T.Water) return;
    if (a >= 1) { D[i] = ((255 << 24) | (cl(c[2]) << 16) | (cl(c[1]) << 8) | cl(c[0])) >>> 0; return; }
    const o = D[i], r = o & 255, g = (o >>> 8) & 255, b = (o >>> 16) & 255;
    D[i] = ((255 << 24) | (cl(b + (c[2] - b) * a) << 16) | (cl(g + (c[1] - g) * a) << 8) | cl(r + (c[0] - r) * a)) >>> 0;
  };
  const NIGHT: RGB = [14, 11, 32], dim = (x: number, y: number, a: number) => put(x, y, NIGHT, a);
  const ground = (wx: number, wy: number) => at(wx - x0, wy - y0);
  const tuft = (x: number, y: number, size: number, h: number) => { // three to five blades out of one root
    const n = size > 1 ? 5 : 3; dim(x - 1, y, 0.3); dim(x, y, 0.35); dim(x + 1, y, 0.3); dim(x + 2, y, 0.2);
    for (let i = 0; i < n; i++) {
      const lean = i - (n >> 1), len = (size > 1 ? 5 : 3) - Math.abs(lean) + (hash2(x + i, y, 71) > 0.5 ? 1 : 0), col = BLADE[Math.floor(hash2(x, y + i, 73) * 4)];
      for (let k = 0; k < len; k++) put(x + lean + (k > 1 ? Math.sign(lean) : 0), y - k, k === len - 1 ? TIP[Math.floor(h * 97) % 3] : col);
    }
  };

  // --- Grass that hangs over, stones that stand proud.
  for (let y = -1; y < H + 4; y++) {
    if ((y & 31) === 0) yield;
    const ty = (y0 + y) >> 4;
    for (let x = 0; x < W; x++) {
      const tx = (x0 + x) >> 4; if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) continue;
      if (!B.mixed(tx, ty)) { x |= 15; continue; }
      const m = at(x, y); if (!m || m === T.Water) continue;
      const wx = x0 + x, wy = y0 + y;
      if (m === T.Grass) {
        const up = at(x, y - 1);
        if (up !== T.Grass && up && up !== T.Building) { const n = Math.floor(hash2(wx, wy >> 1, 81) * 4.4); for (let b = 1; b <= n; b++) put(wx, wy - b, b === n ? TIP[(wx + wy) % 3] : BLADE[(wx * 7 + b) & 3], 0.92); }
        const dn = at(x, y + 1); if (dn !== T.Grass && dn && isSoft(dn)) { dim(wx, wy + 1, 0.42); dim(wx, wy + 2, 0.2); }
        if (at(x + 1, y) !== T.Grass) dim(wx + 1, wy, 0.16);
      } else if (!isNatural(m) && isSoft(m)) { const dn = at(x, y + 1); if (isNatural(dn)) { dim(wx, wy + 1, 0.3); dim(wx + 1, wy + 1, 0.12); } }
    }
  }
  yield;

  // --- What grows and lies about, tile by tile.
  for (let j = -1; j <= H / 16; j++) for (let i = -1; i <= W / 16; i++) {
    const tx = tx0 + i, ty = ty0 + j, t = tAt(tx, ty); if (!isSoft(t)) continue;
    const X = tx * 16, Y = ty * 16, a = hash2(tx, ty, seed + 601), b = hash2(tx, ty, seed + 603), e = hash2(tx, ty, seed + 605), px = X + Math.floor(b * 16), py = Y + Math.floor(e * 16), m = ground(px, py), d = map.district[idx(tx, ty)];
    if (m === T.Grass) {
      if (a < 0.62) tuft(px, py, a < 0.2 ? 2 : 1, a);
      if (a > 0.3 && a < 0.8) { const qx = X + Math.floor(e * 16), qy = Y + Math.floor(a * 16); if (ground(qx, qy) === T.Grass) tuft(qx, qy, 1, b); }
      const bloom = vn(X, Y, 83, seed + 607); // daisies, buttercups, bellflowers: each patch its own kind
      if (bloom > 0.62) { const kind = Math.floor(vn(X, Y, 131, seed + 609) * 17) % 6, n = Math.floor((bloom - 0.6) * 16) + 1; for (let q = 0; q < n; q++) {
        const fx = X + Math.floor(hash2(tx * 9 + q, ty, seed + 611) * 16), fy = Y + Math.floor(hash2(tx, ty * 9 + q, seed + 613) * 16); if (ground(fx, fy) !== T.Grass) continue;
        const c = PETAL[kind], big = hash2(fx, fy, 3) > 0.45; dim(fx, fy + 2, 0.3); put(fx, fy + 1, BLADE[1]);
        if (big) { put(fx - 1, fy, c); put(fx + 1, fy, c); put(fx, fy - 1, c); put(fx, fy + 1, c); put(fx, fy, kind === 2 ? C("#e89a3a") : HEART); } else { put(fx, fy, c); put(fx + 1, fy, c, 0.6); }
      } }
      if (a > 0.985) { const c = b > 0.5 ? C("#c85a4a") : C("#b89a78"); for (const [u, v, s] of [[0, 0, 2], [4, 2, 1], [-3, 3, 1]]) { const fx = px + u, fy = py + v; dim(fx - 1, fy + 1, 0.3); dim(fx + 1, fy + 1, 0.3); put(fx, fy, C("#e0d8c0")); put(fx, fy + 1, C("#a89a80")); for (let q = -s; q <= s; q++) put(fx + q, fy - 1, c); for (let q = 1 - s; q < s; q++) put(fx + q, fy - 2, q === 0 ? C("#f4e8d8") : c); } } // mushrooms
      else if (a > 0.955) { for (let v = 0; v < 3; v++) for (let u = 0; u < 5 - v; u++) put(px + u, py - v, v === 2 ? C("#9a96a4") : v === 1 ? STONE : C("#565260")); dim(px, py + 1, 0.4); dim(px + 1, py + 1, 0.4); dim(px + 2, py + 1, 0.4); dim(px + 5, py, 0.35); } // a stone
    } else if (m === T.Snow) {
      if (a < 0.05) { for (let q = -2; q <= 2; q++) { const len = 5 - Math.abs(q); for (let k = 0; k < len; k++) put(px + q + (k > 2 ? Math.sign(q) : 0), py - k, k === len - 1 ? C("#c8b478") : C("#8a7a54")); } dim(px, py + 1, 0.25); dim(px + 1, py + 1, 0.2); } // last year's grass
      else if (a > 0.96) { for (let v = 0; v < 4; v++) for (let u = v; u < 9 - v; u++) put(px + u, py - v, v === 3 || u === v ? C("#d4e0f4") : C("#a4b4d4")); for (let u = 1; u < 11; u++) dim(px + u, py + 1, 0.22); } // a hump
      else if (a > 0.945) for (let q = 0; q < 7; q++) { put(px + q, py - (q >> 1), STICK); put(px + q, py - (q >> 1) - 1, C("#d4e0f4"), 0.7); dim(px + q, py - (q >> 1) + 1, 0.2); }
    } else if (m === T.Ice) {
      if (a < 0.022) { for (let u = -4; u <= 4; u++) for (let v = -1; v <= 1; v++) if (Math.abs(u) + Math.abs(v) * 2 < 5) put(px + u, py + v, C("#1e4058"), 0.75); put(px + 5, py - 1, C("#1e4058"), 0.7); put(px + 5, py + 1, C("#1e4058"), 0.7); put(px - 2, py, C("#cfe8f4"), 0.7); } // a fish that was not quick enough
      else if (a > 0.98) { const c = LEAF[1][Math.floor(b * 3)]; put(px, py, c, 0.7); put(px + 1, py, c, 0.7); put(px + 1, py + 1, c, 0.6); put(px - 1, py - 1, STICK, 0.6); }
      else if (a > 0.95) for (let q = 0; q < 5; q++) { const u = px + Math.floor(hash2(q, tx, 61) * 9), v = py - q * 3; put(u, v, C("#d8f0fa"), 0.7); if (q < 3) { put(u + 1, v, C("#a8d4e8"), 0.6); put(u, v + 1, C("#a8d4e8"), 0.6); } } // bubbles on their way up
    } else if (m === T.Sand) {
      if (a < 0.05) { const c = b > 0.6 ? C("#f0dcc8") : b > 0.3 ? C("#d8a0a0") : C("#c8b8d8"); put(px, py, c); put(px + 1, py, c, 0.9); put(px, py - 1, C("#fff4e4")); dim(px + 1, py + 1, 0.3); dim(px, py + 1, 0.3); }
      else if (a > 0.965) { for (let v = 0; v < 2; v++) for (let u = 0; u < 4 - v; u++) put(px + u, py - v, v ? C("#a89c90") : C("#7a7068")); dim(px, py + 1, 0.35); dim(px + 1, py + 1, 0.35); dim(px + 4, py, 0.3); }
      else if (B.mixed(tx, ty) && a > 0.4 && a < 0.72) for (let q = 0; q < 6; q++) { const lean = (q - 2.5) * 0.7, len = 5 + Math.floor(hash2(px + q, py, 63) * 5); for (let k = 0; k < len; k++) put(px + q + Math.round(lean * k * 0.3), py - k, k > len - 3 ? C("#c8bc7c") : C("#7c8448")); dim(px + q + 2, py + 1, 0.16); } // marram grass where the dunes begin
    } else if (m === T.Mud) {
      if (a < 0.14) for (let q = 0; q < 4; q++) { const len = 3 + Math.floor(hash2(px + q, py, 65) * 5); for (let k = 0; k < len; k++) put(px + q * 2, py - k, k === len - 1 ? C("#a8a05a") : C("#5c6a34")); }
      else if (a > 0.955) { for (let q = 0; q < 8; q++) put(px + q, py - (q >> 2), C("#4a3c2c")); put(px + 3, py - 3, C("#4a3c2c")); put(px + 4, py - 4, C("#4a3c2c")); }
    } else if (m === T.Litter) {
      if (a < 0.05) { const c = b > 0.5 ? C("#b8694a") : C("#c8b088"); for (const [u, v] of [[0, 0], [4, 1], [2, -3]]) { const fx = px + u, fy = py + v; put(fx, fy, C("#d8ccb0")); put(fx - 1, fy - 1, c); put(fx, fy - 1, c); put(fx + 1, fy - 1, c); put(fx, fy - 2, C("#e8d4b8")); dim(fx + 1, fy + 1, 0.35); } }
      else if (a > 0.92) { const dx = b > 0.5 ? 1 : -1; for (let q = 0; q < 9; q++) { put(px + q * dx, py - (q >> 1), STICK); dim(px + q * dx, py - (q >> 1) + 1, 0.35); } put(px + 4 * dx, py - 3, STICK); put(px + 5 * dx, py - 4, STICK); }
      else if (a > 0.6 && a < 0.72) tuft(px, py, 1, b);
    } else if (m === T.Soil) {
      if (a < 0.34) { const c = b > 0.5 ? C("#6aa04a") : C("#8ab85a"); put(px, py, c); put(px - 1, py - 1, c); put(px + 1, py - 1, c); dim(px + 1, py + 1, 0.3); }
    } else if (m === T.Path) {
      if (a < 0.16) { const s = a < 0.05 ? 3 : 2; for (let v = 0; v < s; v++) for (let u = 0; u <= s; u++) put(px + u, py - v, v === s - 1 ? C("#8a7e74") : C("#6a5e56")); dim(px, py + 1, 0.35); dim(px + 1, py + 1, 0.35); dim(px + s + 1, py, 0.3); }
      else if (a > 0.93) { const dx = b > 0.5 ? 1 : -1; for (let q = 0; q < 7; q++) { put(px + q * dx, py - (q >> 1), STICK); dim(px + q * dx, py - (q >> 1) + 1, 0.3); } }
      else if (a > 0.86 && B.mixed(tx, ty)) tuft(px, py, 1, b);
    } else if (m === T.Sidewalk || m === T.Plaza || m === T.Alley || m === T.Yard || m === T.Quay) {
      const wall = tAt(tx, ty - 1) === T.Building || tAt(tx + 1, ty) === T.Building || tAt(tx - 1, ty) === T.Building;
      if (a < (WEEDS[d] ?? 0.1) * (wall ? 1.7 : 0.7)) { // a weed in the nearest joint
        const jx = m === T.Sidewalk ? X + (b > 0.5 ? 8 : 0) : px, jy = m === T.Sidewalk ? Y + (e > 0.5 ? 8 : 15) : wall && tAt(tx, ty - 1) === T.Building ? Y + 2 : py;
        for (let q = -2; q <= 2; q++) if (hash2(jx + q, jy, 83) > 0.35) put(jx + q, jy, BLADE[3], 0.7);
        tuft(jx, jy, b > 0.8 ? 2 : 1, e);
      }
    } else if (m === T.Gravel) {
      if (a < 0.12) tuft(px, py, a < 0.04 ? 2 : 1, b);
      else if (a > 0.95) for (let v = 0; v < 3; v++) for (let u = 0; u < 5 - v; u++) put(px + u, py - v, v === 2 ? C("#8e8680") : v === 1 ? C("#6a645e") : C("#3e3a38"));
    } else if (m === T.Road && a > 0.984 && b > 0.3 && tAt(tx - 1, ty) === T.Road && tAt(tx + 1, ty) === T.Road && tAt(tx, ty - 1) === T.Road && tAt(tx, ty + 1) === T.Road) { // a manhole cover
      for (let v = -5; v <= 5; v++) for (let u = -6; u <= 6; u++) { const r = (u * u) / 40 + (v * v) / 27; if (r > 1) continue; put(X + 8 + u, Y + 8 + v, r > 0.72 ? (v < 0 ? C("#5e6270") : C("#20222c")) : (u + v * 2) % 3 === 0 ? C("#4c505e") : C("#30333f")); }
    }
  }
  yield;

  if (!map.baked) yield* litter(map, x0, y0, W, H, put, dim, ground); // the open world is swept
  // --- The marks of what stands here.
  const near = (p: Prop, r: number) => p.x > x0 - r && p.y > y0 - r && p.x < x0 + W + r && p.y < y0 + H + r;
  const scatter = (p: Prop, n: number, rx: number, ry: number, dy: number, f: (x: number, y: number, k: number, h: number) => void) => {
    for (let q = 0; q < n; q++) { const s = Math.round(p.x) * 31 + q, a = hash2(s, Math.round(p.y), 91) * 6.283, r = Math.sqrt(hash2(s, Math.round(p.y), 93)); f(Math.round(p.x + Math.cos(a) * r * rx), Math.round(p.y + dy + Math.sin(a) * r * ry), r, hash2(s, Math.round(p.y), 97)); }
  };
  const stain = (p: Prop, rx: number, ry: number, dy: number, c: RGB, a: number, rough = 0.5) => {
    for (let v = -ry; v <= ry; v++) for (let u = -rx; u <= rx; u++) { const X = Math.round(p.x) + u, Y = Math.round(p.y + dy) + v, r = (u * u) / (rx * rx) + (v * v) / (ry * ry) + (vn(X, Y, 6, 611) - 0.5) * rough * 2; if (r < 1) put(X, Y, c, a * Math.min(1, (1 - r) * 2.4)); }
  };
  const floats = (x: number, y: number, c: RGB, a: number) => { x -= x0; y -= y0; if (x < 0 || y < 0 || x >= W || y >= H) return; const i = y * W + x, o = D[i]; if (mat[i] !== T.Water) return; D[i] = ((255 << 24) | (cl(((o >>> 16) & 255) * (1 - a) + c[2] * a) << 16) | (cl(((o >>> 8) & 255) * (1 - a) + c[1] * a) << 8) | cl((o & 255) * (1 - a) + c[0] * a)) >>> 0; };
  const shed = (p: Prop) => { // what a tree of the open world has dropped, thick by the trunk; petals and leaves lie on water too
    const q = DROP[p.kind]; if (!q) return false; const L = q.c[p.variant % q.c.length], m = ground(Math.round(p.x), Math.round(p.y)), snow = m === T.Snow; stain(p, p.kind === "w_giant" ? 60 : 12, p.kind === "w_giant" ? 24 : 6, 0, BARE[m] ?? EARTH, 0.7, 0.7);
    scatter(p, snow ? q.n >> 2 : q.n, q.r, q.r * 0.6, 3, (x, y, r, h) => { if (h < r * 0.4) return; const c = L[Math.floor(h * 41) % 3], X = x - x0, Y = y - y0; if (q.float && X >= 0 && Y >= 0 && X < W && Y < H && mat[Y * W + X] === T.Water) { floats(x, y, c, 0.8); floats(x + 1, y, c, 0.6); return; } put(x, y, c, 0.92); if (h > 0.5) put(x + (h > 0.75 ? 1 : 0), y + (h > 0.75 ? 0 : 1), c, 0.7); dim(x, y + 1 + (h > 0.75 ? 0 : 1), 0.2); });
    return true;
  };
  for (const p of map.props) {
    if (!near(p, 140)) continue;
    if (p.kind.startsWith("w_")) {
      if (shed(p)) continue; const g = ground(Math.round(p.x), Math.round(p.y) + 1); if (!isNatural(g) || !(p.r > 0 || p.w)) continue; const half = (p.w ?? p.r * 2) >> 1;
      if (half <= 16 && p.w && (p.h ?? 9) <= 5) { if (g === T.Grass) { tuft(Math.round(p.x) - 9, Math.round(p.y), 1, 0.4); tuft(Math.round(p.x) + 6, Math.round(p.y) + 1, 2, 0.7); } else stain(p, half, 3, 0, BARE[g] ?? EARTH, 0.4); continue; } // a fence: the scythe never gets that close
      stain(p, half + 7, Math.max(4, Math.min(12, (p.h ?? p.r) >> 1)), 2, BARE[g] ?? EARTH, 0.62, 0.8); continue;
    }
    const m = ground(Math.round(p.x), Math.round(p.y)), wild = isNatural(m);
    switch (p.kind) {
      case "tree": {
        const L = LEAF[p.variant % 6], pine = p.variant % 6 === 2;
        if (!wild && m) { // a street tree in its own bed, edged with stones
          for (let v = -9; v <= 8; v++) for (let u = -13; u <= 12; u++) { const rim = v === -9 || v === 8 || u === -13 || u === 12, in2 = v === -8 || v === 7 || u === -12 || u === 11; put(Math.round(p.x) + u, Math.round(p.y) - 1 + v, rim ? (v === -9 || u === -13 ? C("#8a8694") : C("#3e3a48")) : in2 ? C("#5e5a68") : EARTH, rim || in2 ? 1 : 0.8 + hash2(u, v, 7) * 0.2); }
          tuft(Math.round(p.x) - 8, Math.round(p.y) + 4, 1, 0.3); tuft(Math.round(p.x) + 7, Math.round(p.y) - 4, 1, 0.6);
        } else stain(p, 13, 7, 0, EARTH, 0.75, 0.6);
        for (const s of [-1, 1]) for (let q = 2; q < 9; q++) { put(Math.round(p.x) + s * q, Math.round(p.y) + (q >> 2), STICK, 0.9 - q * 0.07); dim(Math.round(p.x) + s * q, Math.round(p.y) + (q >> 2) + 1, 0.3); } // roots
        scatter(p, pine ? 34 : 52, 32, 19, 3, (x, y, r, h) => { if (h < r * 0.55) return; const c = L[Math.floor(h * 41) % 3]; put(x, y, c, 0.92); if (!pine && h > 0.5) put(x + (h > 0.75 ? 1 : 0), y + (h > 0.75 ? 0 : 1), c, 0.7); dim(x, y + 1 + (h > 0.75 ? 0 : 1), 0.22); });
        break;
      }
      case "bush": if (wild) { stain(p, 9, 4, 0, EARTH, 0.6); scatter(p, 9, 14, 7, 1, (x, y, _r, h) => put(x, y, LEAF[0][Math.floor(h * 31) % 3], 0.8)); } break;
      case "bench": if (wild) stain(p, 15, 6, 6, EARTH, 0.8, 0.8); else scatter(p, 5, 16, 7, 7, (x, y, _r, h) => put(x, y, h > 0.5 ? C("#d8d0c0") : C("#a8703a"), 0.8)); break;
      case "lamp": case "neon": case "bollard": case "billboard": if (wild) stain(p, 7, 4, 0, EARTH, 0.7); else { stain(p, 6, 3, 0, NIGHT, 0.35, 0.3); if (hash2(p.x, p.y, 5) > 0.4) tuft(Math.round(p.x) + 4, Math.round(p.y) + 1, 1, 0.4); } break;
      case "hydrant": stain(p, 14, 7, 4, C("#2e3a5e"), 0.5, 0.9); break;
      case "dumpster": case "trash": stain(p, p.kind === "trash" ? 9 : 19, 7, 3, C("#1c1a22"), 0.45, 0.8); scatter(p, 7, p.kind === "trash" ? 14 : 24, 9, 4, (x, y, _r, h) => { const c = [C("#d8d0c0"), C("#c85a4a"), C("#e8c84a"), C("#6a9ac8")][Math.floor(h * 37) % 4]; put(x, y, c, 0.9); put(x + 1, y, c, 0.7); dim(x, y + 1, 0.3); }); break;
      case "container": case "wagon": stain(p, 26, 6, 3, C("#5a3a2a"), 0.3, 0.9); break;
      case "vending": case "phone_booth": scatter(p, 4, 12, 5, 6, (x, y, _r, h) => { put(x, y, h > 0.5 ? C("#e85a5a") : C("#6ac8e8"), 0.9); put(x + 1, y, C("#c8ccd8"), 0.9); dim(x, y + 1, 0.35); }); break;
      case "planter": scatter(p, 9, 15, 5, 3, (x, y, _r, h) => put(x, y, h > 0.6 ? EARTH : PETAL[Math.floor(h * 61) % 6], 0.85)); break;
      case "stall": case "merchant": scatter(p, 30, 26, 12, 6, (x, y, _r, h) => { put(x, y, STRAW, 0.75); if (h > 0.4) put(x + 1, y + (h > 0.7 ? 1 : 0), STRAW, 0.6); }); break;
      case "statue": stain(p, 19, 8, 1, NIGHT, 0.28, 0.3); if (p.variant >= 0) scatter(p, 8, 18, 7, 6, (x, y, _r, h) => { const c = PETAL[(p.variant + Math.floor(h * 7) % 2) % 6]; put(x, y, c, 0.95); put(x + 1, y, c, 0.6); dim(x, y + 1, 0.3); }); break;
      case "fountain": stain(p, 40, 16, 0, C("#2e3a5e"), 0.42, 0.5); break;
      case "shelter": { // trodden bare where they come and go, straw carried out, prints in all directions
        stain(p, 52, 15, 8, EARTH, 0.85, 0.7);
        scatter(p, 60, 54, 15, 9, (x, y, _r, h) => { put(x, y, STRAW, 0.7); if (h > 0.5) put(x + 1, y, STRAW, 0.55); });
        break;
      }
      default: if (wild && (p.r > 0 || p.w)) stain(p, Math.max(8, (p.w ?? p.r * 2) >> 1), 5, 1, EARTH, 0.6);
    }
  }
  yield;

  // --- Paw prints: short trails over earth, always somebody else's.
  for (let gy = Math.floor((y0 - 80) / 96); gy <= Math.floor((y0 + H) / 96); gy++) for (let gx = Math.floor((x0 - 80) / 96); gx <= Math.floor((x0 + W) / 96); gx++) {
    const r = hash2(gx, gy, seed + 631); if (r > 0.75) continue;
    let x = gx * 96 + hash2(gx, gy, seed + 633) * 96, y = gy * 96 + hash2(gx, gy, seed + 635) * 96, a = hash2(gx, gy, seed + 637) * 6.283; const n = 7 + Math.floor(r * 10);
    for (let q = 0; q < n; q++) {
      const s = q & 1 ? 1 : -1, X = Math.round(x + Math.cos(a + 1.57) * 2 * s), Y = Math.round(y + Math.sin(a + 1.57) * 2 * s);
      if (ground(X, Y) === T.Path || ground(X, Y) === T.Gravel) { put(X, Y, PAW, 0.6); put(X + 1, Y, PAW, 0.6); put(X, Y + 1, PAW, 0.45); put(X + 1, Y + 1, PAW, 0.45); const ux = Math.round(Math.cos(a) * 2.4), uy = Math.round(Math.sin(a) * 2.4); put(X + ux, Y + uy, PAW, 0.6); put(X + ux + (uy ? 2 : 0), Y + uy + (uy ? 0 : 2), PAW, 0.6); }
      x += Math.cos(a) * 7; y += Math.sin(a) * 7; a += (hash2(gx + q, gy, seed + 639) - 0.5) * 0.7;
    }
  }
}

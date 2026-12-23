// The grounds of the open world round the Undercity: snow with wind drifts, ice one can look into, rippled sand, mud, the
// floor of a wood, ploughed soil, and cliffs. Every region has its own grass, earth and water. gfx/city.ts asks here.
import { hash2 } from "../core/rng";
import { MAP_H, MAP_W, T, idx, type CityMap, type Motif } from "../world/map";
import { mosaic } from "./mosaics";
import { VO, fbm, vn, vor } from "./noise";
import type { Pix } from "./pixel";

type RGB = [number, number, number];
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mixc = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Per district: town (five), Frost, Springs, Graves, Woods, Heights, Meadow, Beach, Marsh.
const TOWN = C("#33503d");
const GRASS: RGB[] = [TOWN, TOWN, TOWN, TOWN, TOWN, C("#5a7488"), C("#3e7050"), C("#33504c"), C("#2c4a34"), C("#485440"), C("#526a34"), C("#6a7448"), C("#3e5230")];
const GRASS_A: RGB[] = [C("#4a6238"), C("#4a6238"), C("#4a6238"), C("#4a6238"), C("#4a6238"), C("#7488a0"), C("#648a44"), C("#46584a"), C("#445a2e"), C("#5c5c44"), C("#74803a"), C("#84885a"), C("#565e2c")];
const GRASS_B: RGB[] = [C("#28503f"), C("#28503f"), C("#28503f"), C("#28503f"), C("#28503f"), C("#466078"), C("#2c6a5c"), C("#26443e"), C("#1e4030"), C("#3a4a40"), C("#3c6038"), C("#56684a"), C("#2c4a30")];
export function grassOf(pick: (p: RGB[]) => RGB, big: number): RGB { return mixc(pick(GRASS), pick(big > 0.5 ? GRASS_A : GRASS_B), Math.min(1, Math.abs(big - 0.5) * 1.5)); }
const EARTH: Record<number, RGB> = { 5: C("#7a86a0"), 6: C("#6c5650"), 7: C("#4a4a46"), 8: C("#4c3e30"), 9: C("#5a5450"), 10: C("#6e5538"), 11: C("#8a7450"), 12: C("#40382a") };
export const soilOf = (d: number, town: RGB): RGB => EARTH[d] ?? town;
/** The same where two regions meet: the earth of the one reaches into the other in tongues and crumbs, never along a tile. */
export function soilNear(map: CityMap, wx: number, wy: number, seed: number, town: RGB): RGB {
  const x = wx + (vn(wx, wy, 23, seed + 145) - 0.5) * 38 + (vn(wx, wy, 5, seed + 147) - 0.5) * 12 + (hash2(wx, wy, seed + 149) - 0.5) * 7, y = wy + (vn(wx, wy, 23, seed + 151) - 0.5) * 38 + (vn(wx, wy, 5, seed + 153) - 0.5) * 12 + (hash2(wx, wy, seed + 155) - 0.5) * 7;
  return EARTH[map.district[idx(Math.max(0, Math.min(MAP_W - 1, x >> 4)), Math.max(0, Math.min(MAP_H - 1, y >> 4)))]] ?? town;
}
const WATER: Record<number, RGB> = { 5: C("#2c4c74"), 6: C("#1f5a62"), 7: C("#1c3438"), 8: C("#18383c"), 9: C("#1c3048"), 10: C("#1a3a58"), 11: C("#125064"), 12: C("#26321e") };
const CANAL = C("#173048");
/** Water takes its colour from the region, and where two of them meet the one runs into the other. */
export function waterOf(map: CityMap, wx: number, wy: number, seed: number): RGB {
  const at = (x: number, y: number) => map.district[idx(Math.max(0, Math.min(MAP_W - 1, x >> 4)), Math.max(0, Math.min(MAP_H - 1, y >> 4)))], d = at(wx, wy);
  if (at(wx - 72, wy) === d && at(wx + 72, wy) === d && at(wx, wy - 72) === d && at(wx, wy + 72) === d) return WATER[d] ?? CANAL;
  const jx = (vn(wx, wy, 37, seed + 141) - 0.5) * 70, jy = (vn(wx, wy, 37, seed + 143) - 0.5) * 70; let r = 0, g = 0, b = 0;
  for (let v = -2; v <= 2; v++) for (let u = -2; u <= 2; u++) { const c = WATER[at(wx + jx + u * 26, wy + jy + v * 26)] ?? CANAL; r += c[0]; g += c[1]; b += c[2]; }
  return [r / 25, g / 25, b / 25];
}

const SNOW = C("#8c9cbc"), SNOW_B = C("#7486ac"), SNOW_L = C("#b4c2dc"), ICE = C("#5f94b4"), ICE_D = C("#34607e"), CRACK = C("#b8e0f0"), SAND = C("#a08a62"), SAND_D = C("#7e6a50"), SAND_L = C("#bca67a"), WET = C("#5c5648");
const MUD = C("#443c2a"), MUD_D = C("#2c2a1e"), GLINT = C("#7c8a70"), LITTER = C("#42392a"), LEAVES = [C("#6a4a2c"), C("#7c5a30"), C("#54402a"), C("#5e5a30"), C("#8a5a34"), C("#3a3424")], MOSS = C("#3c5832"), SOIL = C("#4c3626"), SOIL_L = C("#6a4c34");

/** Colour and light of one pixel of wild ground. `wet` says how close water lies. */
export function wildGround(t: number, d: number, wx: number, wy: number, seed: number, h: number, wet: number): [RGB, number] {
  if (t === T.Snow) { // drifts lit from the upper left, blue in their lee, and here and there a crystal that catches the light
    const u = wx + wy * 0.34, v = wy * 1.5 - wx * 0.3, a = vn(u, v, 71, seed + 701) * 0.8 + vn(u, v, 31, seed + 703) * 0.2, b = vn(u + 3, v + 5, 71, seed + 701) * 0.8 + vn(u + 3, v + 5, 31, seed + 703) * 0.2;
    const slope = (a - b) * 4.4, big = vn(wx, wy, 90, seed + 705); let c = mixc(SNOW, big > 0.5 ? SNOW_B : SNOW_L, Math.abs(big - 0.5) * 0.9), k = Math.max(-0.2, Math.min(0.2, slope)) + (vn(wx, wy, 5, seed + 707) - 0.5) * 0.05;
    if (k < -0.05) c = mixc(c, SNOW_B, Math.min(0.6, -k * 4));
    const rip = Math.sin((v + (vn(wx, wy, 37, seed + 709) - 0.5) * 60) * 0.62); if (vn(wx, wy, 43, seed + 710) > 0.56) k += rip > 0.8 ? 0.07 : rip < -0.8 ? -0.07 : 0; // where the wind combed it
    if (h > 0.9975) return [C("#f4faff"), 0.2]; if (wet > 0.45) c = mixc(c, ICE, (wet - 0.45) * 1.4);
    return [c, k];
  }
  if (t === T.Ice) {
    const deep = vn(wx, wy, 41, seed + 711); let c = mixc(ICE, ICE_D, Math.max(0, Math.min(1, (deep - 0.3) * 1.6))), k = (vn(wx + wy, wy - wx, 23, seed + 713) - 0.5) * 0.18;
    // Plates that broke and froze together again: long calm cracks that fade out and come back, with their shadow down in the
    // ice; finer ones off them here and there. Never jagged and never bright, or a frozen lake looks like lightning.
    const jx = (vn(wx, wy, 31, seed + 714) - 0.5) * 16, jy = (vn(wx, wy, 31, seed + 716) - 0.5) * 16, show = Math.max(0, Math.min(1, (vn(wx, wy, 67, seed + 712) - 0.3) * 2.6)); vor(wx + jx - 2, wy + jy - 3, 74, seed + 715); const under = VO.d2 - VO.d1; vor(wx + jx, wy + jy, 74, seed + 715); const big = VO.d2 - VO.d1, plate = VO.id; k += (plate - 0.5) * 0.1; vor(wx + jx, wy + jy, 23, seed + 717); const fine = VO.d2 - VO.d1;
    if (big < 0.9) c = mixc(c, CRACK, 0.16 + show * 0.42); else if (under < 1.6) c = mixc(c, ICE_D, 0.2 + show * 0.35); else if (big < 4.5) c = mixc(c, CRACK, 0.07 * show); else if (fine < 0.8 && vn(wx, wy, 47, seed + 718) > 0.6) c = mixc(c, CRACK, 0.2);
    const gl = (((wx + wy) % 74) + 74) % 74, on = vn(wx - wy, 5, 60, seed + 719) > 0.55; if (on && gl < 7 && gl !== 4) { c = mixc(c, C("#d8f0fa"), 0.24); } // the sky lying on it in slanting bands
    const px = wx % 9, py = wy % 9; if (hash2(Math.floor(wx / 9), Math.floor(wy / 9), seed + 721) > 0.93 && px > 2 && px < 6 && py > 2 && py < 6 && !(px === 4 && py === 4)) { c = mixc(c, CRACK, 0.45); } // bubbles
    const blown = vn(wx * 0.6 + wy * 0.3, wy * 1.3, 19, seed + 723) * 0.8 + vn(wx, wy, 4, seed + 725) * 0.2; if (blown > 0.68) { c = mixc(c, SNOW, blown > 0.72 ? 0.7 : 0.34); k += 0.04; } // blown snow
    return [c, k];
  }
  if (t === T.Sand) {
    const bend = vn(wx, wy, 53, seed + 731) * 46, r = Math.sin((wy * 1.0 + bend + wx * 0.16) * 0.72), dune = vn(wx, wy * 1.5, 71, seed + 733), dune2 = vn(wx + 4, (wy + 4) * 1.5, 71, seed + 733);
    let c = mixc(SAND, dune > 0.5 ? SAND_L : SAND_D, Math.abs(dune - 0.5) * 0.8), k = Math.max(-0.13, Math.min(0.16, (dune - dune2) * 2.4)) + (h - 0.5) * 0.07; const soft = vn(wx, wy, 29, seed + 735);
    if (soft > 0.42 && wet < 0.35) k += r > 0.72 ? 0.1 : r < -0.72 ? -0.1 : 0;
    if (h > 0.994) { c = C("#e8dcc0"); k = 0.1; } else if (h < 0.004) { c = C("#6a5440"); k = -0.1; }
    if (wet > 0.16) { const z = Math.min(1, (wet - 0.16) * 3); c = mixc(c, WET, z * 0.75); k = k * (1 - z * 0.7) - z * 0.04; if (vn(wx, wy * 2.4, 11, seed + 737) > 0.72) { c = mixc(c, C("#6a90a0"), 0.35 * z); k += 0.06; } }
    return [c, k];
  }
  if (t === T.Mud) {
    const p = vn(wx, wy, 21, seed + 741) * 0.7 + vn(wx, wy, 7, seed + 743) * 0.3; let c = mixc(MUD, MUD_D, Math.min(1, Math.max(0, wet * 1.2))), k = (fbm(wx, wy, seed + 745) - 0.5) * 0.4 + (h - 0.5) * 0.06;
    if (p > 0.68) { const up = vn(wx, wy - 1, 21, seed + 741) * 0.7 + vn(wx, wy - 1, 7, seed + 743) * 0.3; c = mixc(MUD_D, C("#2a4038"), 0.6); k = up <= 0.68 ? -0.2 : p < 0.7 ? 0.2 : 0.02; if (vn(wx * 0.5, wy * 2, 7, seed + 747) > 0.76) { c = GLINT; k = -0.1; } }
    else if (vn(wx, wy, 9, seed + 749) > 0.68) { c = mixc(c, C("#4c5a2c"), 0.6); }
    return [c, k];
  }
  if (t === T.Litter) {
    let c = mixc(LITTER, vn(wx, wy, 61, seed + 751) > 0.5 ? C("#4c4028") : C("#30342a"), Math.abs(vn(wx, wy, 61, seed + 751) - 0.5) * 1.5), k = (fbm(wx, wy, seed + 753) - 0.5) * 0.36;
    // Fallen leaves in two layers, each two or three pixels, lying any way they fell; thinner where the wind swept.
    const thick = 0.3 + vn(wx, wy, 19, seed + 763) * 0.6;
    for (let q = 0; q < 2; q++) {
      const X = wx + q * 3, Y = wy + q * 2, gx = Math.floor(X / 5), gy = Math.floor(Y / 5), a = hash2(gx, gy, seed + 755 + q); if (a > thick) continue;
      const b = hash2(gx, gy, seed + 757 + q), u = X - gx * 5 - Math.floor(b * 3), v = Y - gy * 5 - Math.floor(((b * 7) % 1) * 4), way = Math.floor((b * 13) % 1 * 3);
      const on = way === 0 ? v === 0 && u >= 0 && u < 3 : way === 1 ? u >= 0 && u < 2 && v >= 0 && v < 2 && !(u === 1 && v === 1) : (u === 0 && v === 0) || (u === 1 && v === 1);
      if (on) { c = mixc(LEAVES[Math.floor(a * 97) % 6], c, q ? 0.2 : 0.45); k += u === 0 ? 0.12 : 0.02; } else if (v === (way === 1 ? 2 : 1) && u >= 0 && u < 2 && q) k -= 0.1;
    }
    const m = vn(wx, wy, 26, seed + 759) * 0.75 + vn(wx, wy, 6, seed + 761) * 0.25; if (m > 0.64) { c = mixc(c, MOSS, Math.min(0.85, (m - 0.62) * 9)); k += (h - 0.5) * 0.18; }
    return [c, k];
  }
  // Soil: furrows with a lit back and a dark groove, clods in them.
  const row = (((wy + Math.round((vn(wx, 3, 40, seed + 771) - 0.5) * 5)) % 7) + 7) % 7; let c = mixc(SOIL, SOIL_L, row < 3 ? 0.5 : 0), k = [0.16, 0.08, 0, -0.08, -0.2, -0.3, -0.12][row] + (fbm(wx, wy, seed + 773) - 0.5) * 0.3 + (h - 0.5) * 0.08;
  if (hash2(wx >> 1, wy >> 1, seed + 775) > 0.94 && row < 4) { c = SOIL_L; k += 0.12; } void d;
  return [c, k];
}

// ---- Cliffs
type Rock = { top: RGB; topB: RGB; face: RGB; faceB: RGB; dark: RGB; lip: RGB };
const rock = (top: string, topB: string, face: string, faceB: string, dark: string, lip: string): Rock => ({ top: C(top), topB: C(topB), face: C(face), faceB: C(faceB), dark: C(dark), lip: C(lip) });
const ROCKS: Record<number, Rock> = {
  5: rock("#98a8c8", "#7e90b8", "#5a6684", "#6c7a98", "#262c44", "#d0dcf0"), 6: rock("#4a6446", "#5a744c", "#6a5e60", "#7a6c6a", "#2a2430", "#8aa06a"), 7: rock("#3a524c", "#48605a", "#4c5458", "#5a646a", "#1e222c", "#74887a"),
  8: rock("#2e4a34", "#3e5a38", "#4a4a46", "#58584e", "#1c1e20", "#5e7a4a"), 9: rock("#4c4c54", "#5a5a64", "#54505c", "#64606e", "#22202c", "#8a8698"), 10: rock("#56703a", "#6a7e40", "#6a5a48", "#7a6a52", "#2c241e", "#94a45a"),
  11: rock("#8c7e5c", "#a08e68", "#6e6256", "#827464", "#2e2830", "#c0ac80"), 12: rock("#3c5030", "#4a5e34", "#3e3c32", "#4c4a3c", "#1a1c18", "#66783e"),
};
const FACE = 30; // how high the wall of rock stands, in pixels
const cl = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
/** Paints every cliff of one piece of ground: a top with a broken rim, and below it the face in ledges and cracks. */
export function cliffs(P: Pix, map: CityMap, tx0: number, ty0: number, mat: Uint8Array) {
  const W = P.w, H = P.h, seed = map.seed | 0, x0 = tx0 * 16, y0 = ty0 * 16, near = 2; let any = false;
  const G = (W >> 4) + near * 2 + 2, F = new Float32Array(G * (G + 2)), on = (x: number, y: number) => (map.tiles[idx(Math.max(0, Math.min(MAP_W - 1, x)), Math.max(0, Math.min(MAP_H - 1, y)))] === T.Cliff ? 1 : 0);
  for (let j = 0; j < G + 2; j++) for (let i = 0; i < G; i++) { const x = tx0 - near + i, y = ty0 - near - 1 + j; F[j * G + i] = (on(x, y) * 4 + (on(x - 1, y) + on(x + 1, y) + on(x, y - 1) + on(x, y + 1)) * 2 + on(x - 1, y - 1) + on(x + 1, y - 1) + on(x - 1, y + 1) + on(x + 1, y + 1)) / 16; if (F[j * G + i] > 0) any = true; }
  if (!any) return;
  const D = P.data, edge = new Float32Array(W + 2);
  const field = (px: number, py: number) => { // pixels of this piece; how far inside the rock
    const a = px / 16 - 0.5 + near, b = py / 16 - 0.5 + near + 1, i = Math.floor(a), j = Math.floor(b); if (i < 0 || j < 0 || i + 1 >= G || j + 1 >= G + 2) return 0; const fx = a - i, fy = b - j, g = j * G + i;
    const v = F[g] * (1 - fx) * (1 - fy) + F[g + 1] * fx * (1 - fy) + F[g + G] * (1 - fx) * fy + F[g + G + 1] * fx * fy; if (v <= 0.02) return 0; if (v >= 0.98) return 1;
    vor(px + x0, py + y0, 15, seed + 781); return v + (VO.id - 0.5) * 0.3 + (vn(px + x0, py + y0, 7, seed + 783) - 0.5) * 0.16;
  };
  const last = new Int32Array(W + 2).fill(-999); void edge;
  const put = (x: number, y: number, c: RGB, k: number) => { const t = Math.min(1, Math.abs(k)), S = k < 0 ? [14, 11, 32] : [255, 238, 204]; D[y * W + x] = ((255 << 24) | (cl(c[2] + (S[2] - c[2]) * t) << 16) | (cl(c[1] + (S[1] - c[1]) * t) << 8) | cl(c[0] + (S[0] - c[0]) * t)) >>> 0; };
  for (let y = -FACE - 8; y < H; y++) {
    const jj = Math.floor((y + FACE) / 16) + near + 1; let row = false; if (jj >= 0 && jj < G + 2) for (let i = 0; i < G; i++) if (F[Math.max(0, jj - 1) * G + i] > 0 || F[jj * G + i] > 0 || F[Math.min(G + 1, jj + 1) * G + i] > 0) { row = true; break; }
    for (let x = 0; x < W; x++) {
      const f = row ? field(x, y + FACE) : 0; let top = f > 0.5;
      if (top) last[x] = y;
      if (y < 0) continue;
      const wx = x + x0, wy = y + y0, depth = y - last[x]; if (!top && depth > FACE + 12) continue;
      const tx = Math.min(MAP_W - 1, Math.max(0, (wx + (vn(wx, wy, 11, seed + 803) - 0.5) * 60) >> 4)), ty = Math.min(MAP_H - 1, Math.max(0, (wy + (top ? FACE : 0) + (vn(wx, wy, 11, seed + 805) - 0.5) * 60) >> 4)), R = ROCKS[map.district[idx(tx, ty)]] ?? ROCKS[9], i = y * W + x, h = hash2(wx, wy, seed + 785);
      if (top) {
        const a = vn(wx, wy, 33, seed + 787) * 0.6 + vn(wx, wy, 11, seed + 789) * 0.4, b = vn(wx + 3, wy + 3, 33, seed + 787) * 0.6 + vn(wx + 3, wy + 3, 11, seed + 789) * 0.4; let c = mixc(R.top, R.topB, a), k = Math.max(-0.14, Math.min(0.14, (a - b) * 1.7)) + (h - 0.5) * 0.08; vor(wx, wy, 19, seed + 791);
        if (VO.id > 0.8 - (0.98 - Math.min(0.98, f)) * 0.5) { c = mixc(c, R.faceB, 0.75); k += VO.d2 - VO.d1 < 1.6 ? -0.34 : VO.dx + VO.dy > 3 ? 0.18 : VO.dx + VO.dy < -4 ? -0.16 : 0.02; }
        if (f < 0.56) { c = R.lip; k = 0.1 + (h - 0.5) * 0.1; }
        put(x, y, c, k); mat[i] = 0; continue;
      }
      if (depth <= FACE + Math.floor((vn(wx, 9, 9, seed + 793) - 0.5) * 9)) { // broken rock: leaning slabs, each with its own light, black gaps between, stained where water runs down
        const sx = wx + (vn(wx, depth, 9, seed + 795) - 0.5) * 7 + depth * 0.22, sy = depth * 0.72 + (vn(wx, 7, 13, seed + 797) - 0.5) * 12; vor(sx, sy + (last[x] >> 6) * 40, 12, seed + 799); const gap = VO.d2 - VO.d1, id = VO.id, lx = VO.dx, ly = VO.dy;
        let c = mixc(R.face, R.faceB, id), k = 0.08 - (depth / FACE) * 0.34 + (id - 0.5) * 0.24 + (lx * 0.018 + ly * 0.034) + (vn(wx, wy, 3, seed + 800) - 0.5) * 0.14; if (gap < 0.8) { c = R.dark; k = 0; } else if (gap < 2) k += lx + ly > 0 ? 0.16 : -0.16;
        const run = vn(wx, 3, 5, seed + 804); if (run > 0.74 && gap >= 0.8) { c = mixc(c, R.dark, 0.32); if (h > 0.9) c = mixc(c, R.lip, 0.4); } // damp streaks, a little moss in them
        if (depth < 4) { if (vn(wx, 2, 4, seed + 801) * 6 > depth) { c = R.lip; k = 0.02 - depth * 0.05; } else k -= 0.14; } // turf or snow hanging over the rim
        put(x, y, c, k); mat[i] = 0;
      } else { const o = D[i], sh = Math.max(0, 0.5 - (depth - FACE) * 0.05); D[i] = ((255 << 24) | (cl(((o >>> 16) & 255) * (1 - sh) + 32 * sh) << 16) | (cl(((o >>> 8) & 255) * (1 - sh) + 11 * sh) << 8) | cl((o & 255) * (1 - sh) + 14 * sh)) >>> 0; } // its shadow on the ground
    }
  }
}

/** Grass at the edge of the snow: rime on the blades, and crusts of old snow lying in it. */
export function frosted(c: RGB, snow: number, wx: number, wy: number, seed: number): [RGB, number] {
  const n = vn(wx, wy, 6, seed + 811) * 0.6 + hash2(wx, wy, seed + 813) * 0.4; if (n + snow * 1.1 > 0.88) return [mixc(c, SNOW, 0.82), 0.06]; return [mixc(c, SNOW_B, snow * 0.6), 0];
}

// ---- Pictures laid into paving, and paint on concrete
const GOLD = C("#b48a5a"), PALE = C("#a89ab8"), DARKSTONE = C("#3a3248"), SOOT = C("#17121c"), EMBER = C("#c8582a");
const el = (u: number, v: number, x: number, y: number, a: number, b: number) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 < 1;
const paw = (u: number, v: number) => el(u, v, 0, 0.3, 0.4, 0.34) || el(u, v, -0.22, 0.44, 0.24, 0.2) || el(u, v, 0.22, 0.44, 0.24, 0.2) || el(u, v, -0.62, -0.06, 0.16, 0.23) || el(u, v, -0.23, -0.42, 0.17, 0.26) || el(u, v, 0.23, -0.42, 0.17, 0.26) || el(u, v, 0.62, -0.06, 0.16, 0.23);
const MZ = { c: GOLD, a: 0, k: 0 };
/** Which colour a stone of the plaza has when a picture runs through it (x, y: the middle of the stone). */
export function motifAt(list: Motif[], x: number, y: number, wx: number, wy: number) {
  for (const m of list) {
    if (m.kind === "mural") continue; const u = (x - m.x) / m.r, v = (y - m.y) / (m.r * 0.86), r = Math.hypot(u, v); if (r > 1.12) continue;
    if (m.kind === "scorch") { const z = Math.max(0, 1 - r) * 1.5 * (0.7 + 0.6 * hash2(Math.round(x), Math.round(y), 5)); if (z < 0.05) return null; MZ.c = SOOT; MZ.a = Math.min(0.8, z); MZ.k = 0; if (r < 0.5 && hash2(wx, wy, 9) > 0.985) { MZ.c = EMBER; MZ.a = 1; } return MZ; }
    if (r > 0.97 && r < 1.07) { MZ.c = GOLD; MZ.a = 0.62; MZ.k = 0.03; return MZ; }
    if (m.kind === "koi" || m.kind === "moon" || m.kind === "eye" || m.kind === "waves") { const z = mosaic(m.kind, u, v, r); if (z) return z; continue; }
    if (m.kind === "paw") { if (paw(u * 1.14, v * 1.14 + 0.06)) { MZ.c = GOLD; MZ.a = 0.66; MZ.k = 0.04; return MZ; } if (r < 0.97) { MZ.c = DARKSTONE; MZ.a = 0.34; MZ.k = 0; return MZ; } }
    else if (r < 0.95) { const a = Math.atan2(v, u), tip = (n: number, o: number) => { const q = ((((a + o) / (Math.PI * 2)) * n) % 1 + 1) % 1; return [1 - Math.abs(q - 0.5) * 2, q]; }, [t4, q4] = tip(4, Math.PI / 4), [t8, q8] = tip(4, 0); const long = r < 0.22 + 0.74 * t4 ** 2.4, short = r < 0.2 + 0.46 * t8 ** 2; if (long || short) { MZ.c = (long ? q4 : q8) > 0.5 ? GOLD : PALE; MZ.a = 0.62; MZ.k = 0.02; return MZ; } MZ.c = DARKSTONE; MZ.a = 0.3; MZ.k = 0; return MZ; }
  }
  return null;
}
const CONC = C("#6e6c78"), CONC_D = C("#565462"), WAX = C("#2e2c38"), PAINT = [C("#e0568e"), C("#f0a04a"), C("#f0d264"), C("#4ac0c8"), C("#6a5ad0")];
/** The poured concrete of Halfpipe Heights: big smooth fields, wheels have polished it, and somebody painted all over it. */
export function concrete(wx: number, wy: number, seed: number, h: number, motifs?: Motif[]): [RGB, number] {
  const ax = ((wx % 64) + 64) % 64, ay = ((wy % 64) + 64) % 64, slab = hash2(Math.floor(wx / 64), Math.floor(wy / 64), seed + 821), big = vn(wx, wy, 61, seed + 823);
  let c = mixc(CONC, CONC_D, Math.min(1, slab * 0.5 + big * 0.5)), k = (fbm(wx, wy, seed + 825) - 0.5) * 0.16 + (h - 0.5) * 0.05;
  if (motifs) for (const m of motifs) {
    if (m.kind !== "mural") continue; const u = (wx - m.x) / m.r, v = (wy - m.y) / (m.r * 0.62), r = Math.hypot(u, v); if (r > 1) continue;
    const wear = vn(wx, wy, 9, seed + 827) * 0.55 + vn(wx, wy, 27, seed + 829) * 0.45; if (wear > 0.63 || h > 0.93) continue; // chipped off
    const wave = v + Math.sin(u * 5.2 + 0.6) * 0.16; let q: RGB | null = null;
    if (el(u, v, 0.3, -0.28, 0.27, 0.42)) q = PAINT[2]; else if (paw((u + 0.32) * 2.4, (v - 0.12) * 1.7)) q = C("#efe6f4"); else { const s = Math.floor((wave + 1) * 5.4); q = PAINT[((s * 2) % 5 + 5) % 5]; }
    if (r > 0.95) q = C("#efe6f4"); c = mixc(c, q, 0.56); k *= 0.7;
  }
  if (ax === 0 || ay === 0) k -= 0.3; else if (ax === 1 || ay === 1) k += 0.1;
  const crack = Math.abs(vn(wx, wy, 31, seed + 831) - 0.5); if (crack < 0.007 && slab > 0.55) { k -= 0.34; if (h > 0.7) c = C("#3c5a32"); }
  for (let q = 0; q < 2; q++) { const w = vn(wx * (q ? 0.24 : 1), wy * (q ? 1 : 0.24), 19, seed + 833 + q); if (Math.abs(w - 0.5) < 0.006 && vn(wx, wy, 37, seed + 837 + q) > 0.6) c = mixc(c, WAX, 0.5); } // long curved marks of wheels
  return [c, k];
}

// ---- Boardwalks
const PLANK = [C("#6e5440"), C("#7c6048"), C("#64503f"), C("#86694c"), C("#5a463a")], GAP = C("#1c1620"), POST = C("#4a382c"), POST_L = C("#8a6a4c");
/** Planks laid across the line of every boardwalk, no two of the same length, on posts where there is water below. */
export function decks(P: Pix, map: CityMap, tx0: number, ty0: number, mat: Uint8Array) {
  const W = P.w, H = P.h, x0 = tx0 * 16, y0 = ty0 * 16, D = P.data; let near: Float32Array | null = null, along: Float32Array | null = null, side: Int8Array | null = null; const seed = map.seed | 0;
  for (let q = 0; q < map.decks!.length; q++) {
    const d = map.decks![q], R = d.w / 2, m = R + 14; if (d.x1 < x0 - m || d.y1 < y0 - m || d.x0 > x0 + W + m || d.y0 > y0 + H + m) continue;
    near ??= new Float32Array(W * H); along ??= new Float32Array(W * H); side ??= new Int8Array(W * H); near.fill(999); let s = 0;
    for (let i = 0; i + 1 < d.pts.length; i++) {
      const [ax, ay] = d.pts[i], [bx, by] = d.pts[i + 1], ux = bx - ax, uy = by - ay, len = Math.hypot(ux, uy) || 1, X0 = Math.max(0, Math.floor(Math.min(ax, bx) - x0 - m)), X1 = Math.min(W - 1, Math.ceil(Math.max(ax, bx) - x0 + m)), Y0 = Math.max(0, Math.floor(Math.min(ay, by) - y0 - m)), Y1 = Math.min(H - 1, Math.ceil(Math.max(ay, by) - y0 + m));
      for (let y = Y0; y <= Y1; y++) for (let x = X0; x <= X1; x++) {
        const px = x + x0 + 0.5 - ax, py = y + y0 + 0.5 - ay, t = Math.max(0, Math.min(1, (px * ux + py * uy) / (len * len))), e =  Math.hypot(px - ux * t, py - uy * t), g = y * W + x;
        if (e < near[g]) { near[g] = e; along[g] = s + t * len; side[g] = ux * py - uy * px > 0 ? 1 : -1; }
      }
      s += len;
    }
    const E = d.pts, last = E.length - 1, A = E[0], A2 = E[Math.min(3, last)], Z = E[last], Z2 = E[Math.max(0, last - 3)], past = (x: number, y: number, a: number) => (a < 20 && (x - A[0]) * (A2[0] - A[0]) + (y - A[1]) * (A2[1] - A[1]) < 0) || (a > s - 20 && (x - Z[0]) * (Z[0] - Z2[0]) + (y - Z[1]) * (Z[1] - Z2[1]) > 0);
    const dark = (g: number, a: number) => { const o = D[g]; D[g] = ((255 << 24) | (cl(((o >>> 16) & 255) * (1 - a) + 30 * a) << 16) | (cl(((o >>> 8) & 255) * (1 - a) + 12 * a) << 8) | cl((o & 255) * (1 - a) + 14 * a)) >>> 0; };
    const inside = (g: number) => { const row = Math.floor(along![g] / 5), z = hash2(row, q * 2 + (side![g] > 0 ? 1 : 0), seed + 841); return near![g] < R + (z - 0.5) * 5 - 1; };
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const g = y * W + x, e = near[g]; if (e > R + 12) continue; if (past(x + x0, y + y0, along[g])) { near[g] = 999; continue; } const a = along[g], row = Math.floor(a / 5), in5 = a - row * 5, id = hash2(row, q, seed + 843), wx = x + x0, wy = y + y0;
      if (!inside(g)) { // the shade below, and posts in the water
        const wet = (map.under?.[idx(Math.min(MAP_W - 1, wx >> 4), Math.min(MAP_H - 1, wy >> 4))] || map.tiles[idx(Math.min(MAP_W - 1, wx >> 4), Math.min(MAP_H - 1, wy >> 4))]) === T.Water, u = ((a % 46) + 46) % 46;
        if (wet && u < 5 && e < R + 4) { D[g] = 0; const c = u < 1.5 ? POST_L : u > 4 ? GAP : POST; P.data[g] = ((255 << 24) | (c[2] << 16) | (c[1] << 8) | c[0]) >>> 0; continue; }
        let up = 0; for (let v = 1; v <= (wet ? 8 : 4); v++) { if (y - v < 0) break; const h = g - v * W - (v >> 1); if (h >= 0 && near[h] < R + 5 && inside(h)) { up = v; break; } }
        if (up) dark(g, wet ? 0.62 - up * 0.04 : 0.44 - up * 0.07); continue;
      }
      mat[g] = 0; const broken = id > 0.985 && e < R * 0.55; let c = PLANK[Math.floor(id * 41) % 5], k = (id - 0.5) * 0.12 + (vn(e * (side[g] > 0 ? 1 : -1) * 0.4 + row * 31, row * 7, 5, seed + 845) - 0.5) * 0.2 + (hash2(wx, wy, seed + 847) - 0.5) * 0.06;
      if (in5 < 0.9) { c = GAP; k = 0; } else if (in5 < 1.9) k += 0.16; else if (in5 > 4.2) k -= 0.12; if (broken) { c = GAP; k = 0.02; }
      if (!broken && in5 > 2 && in5 < 3.2 && Math.abs(e - (R - 6)) < 0.7) { c = C("#b8a890"); k = 0; } // nails
      if (e < R * 0.5 && !broken && in5 >= 0.9) k += 0.05; if (y + 1 < H && near[g + W] < 900 && !inside(g + W)) { c = GAP; k = 0.06; }
      const t = Math.min(1, Math.abs(k)), S = k < 0 ? [14, 11, 32] : [255, 238, 204]; D[g] = ((255 << 24) | (cl(c[2] + (S[2] - c[2]) * t) << 16) | (cl(c[1] + (S[1] - c[1]) * t) << 8) | cl(c[0] + (S[0] - c[0]) * t)) >>> 0;
    }
  }
}

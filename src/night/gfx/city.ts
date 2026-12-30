// The city at night, painted pixel by pixel (owner 21.11.: "richtig heftige Pixelgrafik, hol das Maximum raus").
// Ground: every pixel is shaded from world-space noise, so no tile ever repeats: asphalt with aggregate, cracks, tar
// seams and rain puddles; concrete slabs with joints and raised kerbs; flagstones with moss; grass blades; gravel;
// rails on wooden ties; water with banks and glints. Buildings: lit from the upper left like the figures, parapets
// with coping, a roof material per district, rooftop furniture as small 3/4 boxes with cast shadows, facades with
// brick, cornices and ledges, framed windows with life behind them, shop fronts with awnings and neon. Everything that
// glows is also written to an emission layer the renderer adds after the night has darkened the frame.
import { hash2, Rng } from "../core/rng";
import { Pix, rgba } from "./pixel";
import { lay, pen, pixelsOf } from "./surface";
import { text, textWidth } from "./font";
import { VO, fbm, vn, vor } from "./noise";
import { Borders, groundOf, isNatural, isSoft } from "./borders";
import { cliffs, concrete, decks, frosted, grassOf, motifAt, soilNear, soilOf, waterOf, wildGround } from "./terrain";
import { propSprite } from "./props";
import { dress } from "./dressing";
import { calmFar, foothold, liftFar, readable } from "./foothold";
import { GROUND, MORTAR, TILE_PX, asPainted, frontArt, roofArt, type Stamp } from "./streetatlas";
import { PANE, PANE_ROWS } from "./panes";
import { District, MAP_H, MAP_W, T, TILE, idx, type Building, type CityMap, type Prop } from "../world/map";

export const CHUNK = 32; // tiles per chunk side
const CHUNK_PX = CHUNK * TILE;

// --- Colour maths ------------------------------------------------------------------------------------------------
type RGB = [number, number, number];
const C = (c: string): RGB => { const v = rgba(c); return [v & 255, (v >>> 8) & 255, (v >>> 16) & 255]; };
const SHADE: RGB = [14, 11, 32], LIGHT: RGB = [255, 238, 204];
const lerp = (a: RGB, b: RGB, t: number): RGB => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
// Shadows lean cool and violet, lights warm: the hue shift pixel artists use instead of plain black and white.
const tone = (c: RGB, k: number): RGB => (k < 0 ? lerp(c, SHADE, Math.min(1, -k)) : lerp(c, LIGHT, Math.min(1, k)));
const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Ordered dithering: smooth light falls into hard pixel steps with a Bayer pattern between them.
const dq = (k: number, x: number, y: number, step = 0.06) => Math.floor(k / step + (B4[((y & 3) << 2) | (x & 3)] + 0.5) / 16) * step;
const cl = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);
// Shade and pack in one go, without building intermediate arrays (the ground runs this a quarter million times).
const tpack = (c: RGB, k: number) => { const t = k < 0 ? Math.min(1, -k) : Math.min(1, k), T2 = k < 0 ? SHADE : LIGHT; return ((255 << 24) | (cl(c[2] + (T2[2] - c[2]) * t) << 16) | (cl(c[1] + (T2[1] - c[1]) * t) << 8) | cl(c[0] + (T2[0] - c[0]) * t)) >>> 0; };
const pack = (c: RGB, a = 255) => ((a << 24) | (cl(c[2]) << 16) | (cl(c[1]) << 8) | cl(c[0])) >>> 0;
const unpack = (v: number): RGB => [v & 255, (v >>> 8) & 255, (v >>> 16) & 255];

// A drawing surface over Pix with an optional emission twin.
class Surf {
  readonly p: Pix; readonly e: Pix; readonly w: number; readonly h: number; lit = false;
  constructor(w: number, h: number) { this.p = new Pix(w, h); this.e = new Pix(w, h); this.w = w; this.h = h; }
  ok(x: number, y: number) { return x >= 0 && y >= 0 && x < this.w && y < this.h; }
  put(x: number, y: number, c: RGB, a = 1) {
    x = Math.floor(x); y = Math.floor(y);
    if (!this.ok(x, y)) return;
    const i = y * this.w + x;
    if (a >= 1) { this.p.data[i] = pack(c); this.e.data[i] = 0; return; } // whatever is put in front of a light hides it
    const o = this.p.data[i];
    this.p.data[i] = (o >>> 24) === 0 ? pack(c, Math.round(a * 255)) : pack(lerp(unpack(o), c, a));
  }
  get(x: number, y: number): RGB { return unpack(this.p.data[Math.floor(y) * this.w + Math.floor(x)] ?? 0); }
  dim(x: number, y: number, k: number) { x = Math.floor(x); y = Math.floor(y); if (!this.ok(x, y)) return; const o = this.p.data[y * this.w + x]; if (o >>> 24) this.p.data[y * this.w + x] = pack(tone(unpack(o), k)); }
  rect(x: number, y: number, w: number, h: number, c: RGB, a = 1) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, c, a); }
  shade(x: number, y: number, w: number, h: number, k: number) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.dim(x + i, y + j, k); }
  hl(x: number, y: number, w: number, c: RGB, a = 1) { for (let i = 0; i < w; i++) this.put(x + i, y, c, a); }
  vl(x: number, y: number, h: number, c: RGB, a = 1) { for (let j = 0; j < h; j++) this.put(x, y + j, c, a); }
  glow(x: number, y: number, c: RGB, a = 1) { this.put(x, y, c); x = Math.floor(x); y = Math.floor(y); if (!this.ok(x, y)) return; const i = y * this.w + x; const o = this.e.data[i]; this.e.data[i] = pack(o >>> 24 ? lerp(unpack(o), c, 0.5) : c, Math.round(255 * a)); this.lit = true; }
  line(x0: number, y0: number, x1: number, y1: number, c: RGB, a = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) this.put(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), c, a);
  }
  // A rendered sprite, its baked shadow and its glow.
  stamp(s: Stamp, x: number, y: number) {
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      const v = s.px[j * s.w + i], a = v >>> 24, X = x - s.ax + i, Y = y - s.ay + j;
      if (!a || !this.ok(X, Y)) continue;
      this.put(X, Y, unpack(v), a / 255);
      const g = s.glow?.[j * s.w + i] ?? 0;
      if (g >>> 24) this.glow(X, Y, unpack(g), 0.8);
    }
  }
  // A part of a house front: grey takes the trim colour, white light the window's colour, and it throws a short shadow.
  front(s: Stamp, x: number, y: number, trim: RGB, glass: RGB) {
    const solid = (i: number, j: number) => i >= 0 && j >= 0 && i < s.w && j < s.h && s.px[j * s.w + i] >>> 24 > 128;
    for (let j = 0; j < s.h + 2; j++) for (let i = 0; i < s.w + 2; i++) if (!solid(i, j)) { const k = solid(i - 1, j - 1) ? -0.34 : solid(i - 2, j - 2) ? -0.18 : 0; if (k) this.dim(x - s.ax + i, y - s.ay + j, k); }
    for (let j = 0; j < s.h; j++) for (let i = 0; i < s.w; i++) {
      if (!solid(i, j)) continue;
      const X = x - s.ax + i, Y = y - s.ay + j, g = s.glow?.[j * s.w + i] ?? 0, on = g >>> 24 > 0, c = unpack(on ? g : s.px[j * s.w + i]);
      const hi = Math.max(...c), plain = hi - Math.min(...c) < hi * (on ? 0.2 : 0.24), l = (c[0] + c[1] + c[2]) / 3, by = on ? glass : trim, m = l / (on ? 225 : 185);
      const q: RGB = plain ? [by[0] * m, by[1] * m, by[2] * m] : c;
      if (on) this.glow(X, Y, q, 0.8); else this.put(X, Y, q);
    }
  }
  // A 3/4 box: lit top face, front face in shade, a one-pixel ink edge and a cast shadow to the lower right.
  box(x: number, y: number, w: number, d: number, h: number, c: RGB, shadow = true) {
    if (shadow) for (let j = 2; j < d + h + 3; j++) for (let i = 2; i < w + Math.min(4, h) + 1; i++) this.dim(x + i, y + j, -0.32);
    for (let j = 0; j < d; j++) for (let i = 0; i < w; i++) this.put(x + i, y + j, tone(c, dq(0.1 + (i === 0 || j === 0 ? 0.14 : 0) - (j / d) * 0.08, x + i, y + j)));
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.put(x + i, y + d + j, tone(c, dq(-0.18 - (j / h) * 0.14 + (i === 0 ? 0.06 : 0) - (i === w - 1 ? 0.12 : 0), x + i, y + d + j)));
    const ink: RGB = tone(c, -0.75);
    this.hl(x, y - 1, w, ink); this.hl(x, y + d + h, w, ink); this.vl(x - 1, y, d + h, ink); this.vl(x + w, y, d + h, ink);
  }
  // Upright cylinder seen from above and in front: elliptical top, body shaded across its width.
  cyl(cx: number, y: number, r: number, h: number, c: RGB, shadow = true) {
    const ry = Math.max(1, Math.round(r * 0.5));
    if (shadow) for (let j = 0; j < ry * 2 + h + 3; j++) for (let i = -r + 2; i <= r + 3; i++) this.dim(cx + i, y + j + 2, -0.3);
    for (let j = 0; j < h; j++) for (let i = -r; i <= r; i++) { const t = i / r; this.put(cx + i, y + ry + j, tone(c, dq(-0.05 - t * 0.32 - (t < -0.6 ? 0.12 : 0) - j / h * 0.06, cx + i, y + j))); }
    for (let j = -ry; j <= ry; j++) for (let i = -r; i <= r; i++) if ((i * i) / (r * r) + (j * j) / (ry * ry) <= 1) this.put(cx + i, y + ry + j, tone(c, dq(0.14 - (i + j) / (r * 4), cx + i, y + j)));
    for (let i = -r; i <= r; i++) { this.put(cx + i, y + ry + h, tone(c, -0.75)); }
  }
}

// --- Ground --------------------------------------------------------------------------------------------------------
// The first five are the districts of the night city, then the regions of the open world: Frost, Springs, Graves, Woods,
// Heights, Meadow, Beach, Marsh.
const ROAD: RGB[] = [C("#2f2c35"), C("#272939"), C("#2b2f35"), C("#283037"), C("#2e2b2f"), C("#4a566c"), C("#3a3440"), C("#2c3434"), C("#2e322c"), C("#3a3844"), C("#38342e"), C("#4a4438"), C("#2a302a")];
const WALK: RGB[] = [C("#62606a"), C("#555a6e"), C("#646660"), C("#5a6468"), C("#625c5a"), C("#7484a0"), C("#70606e"), C("#56625e"), C("#5a5e50"), C("#6c6a7a"), C("#6a6250"), C("#847458"), C("#50584a")];
const FLAG: RGB[] = [C("#6e5d56"), C("#4c4560"), C("#6a6458"), C("#56606a"), C("#665a50"), C("#6e7e9a"), C("#74626e"), C("#4e5c58"), C("#545a4a"), C("#62606e"), C("#6c6450"), C("#86785c"), C("#4c5644")];
const GRASS: RGB = C("#33503d"), DIRT: RGB = C("#5a4a42"), GRAVEL: RGB = C("#4e4842"), WOOD: RGB = C("#5a4434");
const STEEL: RGB = C("#9aa0ac"), WATER: RGB = C("#173048"), SKY: RGB = C("#2e3a5e"), MOSS: RGB = C("#3a5a3a");
const ALLEY: RGB = C("#3a3b48"), YARD: RGB = C("#4c505a"), QUAY: RGB = C("#535866"), PAINT: RGB = C("#d8c27a"), WHITE: RGB = C("#c8c6bc");
// Blender-made stones (art/street/ground.py); the noise laid over them hides that the tile repeats.
const stoneAt = (t: Float32Array, wx: number, wy: number) => t[(((wy % TILE_PX) + TILE_PX) % TILE_PX) * TILE_PX + (((wx % TILE_PX) + TILE_PX) % TILE_PX)];
// The same, but jumping to another part of the tile from patch to patch, so that the eye finds no repeat.
const wild = (t: Float32Array, wx: number, wy: number, seed: number, grid = 1) => { const q = Math.floor(vn(wx, wy, 43, seed) * 6); return stoneAt(t, wx + q * 40 * grid, wy + q * 24 * grid); };
const RUSTY: RGB = C("#6a5a50"), ASH: RGB = C("#46444c");
const TUNNEL: RGB = C("#4a4c4e"), SLIME: RGB = C("#3e5a36"), MURK: RGB = C("#1e2a26"), SEWAGE: RGB = C("#2a3424"), SCUM: RGB = C("#4a5434");
const IRON: RGB = C("#5a5e66"), RUST: RGB = C("#6a4232"), TILE_A: RGB = C("#8a8a7a"), TILE_B: RGB = C("#5e6c6a"), GROUT: RGB = C("#2e2e30");
const BRICK: RGB = C("#5e3c32"), WALLTOP: RGB = C("#141218");
const FLOWERS = [C("#e8a0c8"), C("#f0e0a0"), C("#a0c8f0"), C("#f08a6a")];

// The five floors of The Depths, each built by other hands: a tiled Victorian cistern, a burrow of earth and stolen planks,
// a hall of riveted steel, a drowned bath house, a forgotten metro station. Floor 0 is painted in shadeGround itself.
type Deep = { slab: RGB; slime: RGB; murk: RGB; water: RGB; scum: RGB; foam: RGB; wall: RGB; wallB: RGB; wallC: RGB; joint: RGB; coping: RGB; lip: RGB };
const deep = (slab: string, slime: string, murk: string, water: string, scum: string, foam: string, wall: string, wallB: string, wallC: string, joint: string, coping: string, lip: string): Deep => ({
  slab: C(slab), slime: C(slime), murk: C(murk), water: C(water), scum: C(scum), foam: C(foam), wall: C(wall), wallB: C(wallB), wallC: C(wallC), joint: C(joint), coping: C(coping), lip: C(lip) });
const DEEP: Deep[] = [
  { slab: TUNNEL, slime: SLIME, murk: MURK, water: SEWAGE, scum: SCUM, foam: C("#c8c8a0"), wall: BRICK, wallB: C("#6e4436"), wallC: C("#4e3a34"), joint: GROUT, coping: C("#7d7a80"), lip: C("#6a6e66") },
  deep("#5a4836", "#55602c", "#2c2416", "#3a2f1c", "#5c4e2a", "#c8b48a", "#5a4630", "#6e5638", "#46402c", "#241a12", "#8a7454", "#7a6444"),
  deep("#4c5664", "#7a4a2c", "#182230", "#182c40", "#34506a", "#a8d0e8", "#465262", "#566476", "#3a4656", "#1a2028", "#8292a4", "#8a9aac"),
  deep("#47625e", "#3f7a58", "#14403e", "#12504e", "#2c7a70", "#d8fff0", "#6c8478", "#80988a", "#587068", "#2c423e", "#a8bcae", "#9ab4a8"),
  deep("#565054", "#6a4430", "#221c20", "#1c181c", "#4a3428", "#b08a68", "#b4aa9a", "#c8beac", "#8e8478", "#4a4240", "#9a8c84", "#8c7c74"),
];
const COPPER: RGB = C("#b0683c"), PATINA: RGB = C("#4a9a86"), LINE: RGB = C("#d8a434"), CREAM: RGB = C("#8e8272"), RED_T: RGB = C("#6c3a34"), JADE: RGB = C("#5c9a8c"), IVORY: RGB = C("#a8b4a4"), NAVY: RGB = C("#2e5a68"), PLANK: RGB = C("#7a5a3c"), STRAW: RGB = C("#a89050");
const DEEP_WALLS: ("block" | "panel" | "brick" | undefined)[] = ["brick", "block", undefined, "block", undefined];
/** A floor tile of the lower floors: the walkway (hall = false) or the middle of a room (hall = true). */
function deepFloor(f: number, hall: boolean, wx: number, wy: number, seed: number, h: number, wall: boolean): [RGB, number] {
  const D = DEEP[f], soft = (fbm(wx, wy, seed + 361) - 0.5) * 0.28;
  let c = D.slab, k = soft;
  if (f === 1) {
    if (hall) { // boards from everywhere, nailed down as they came; earth shows where one is missing
      const lane = Math.floor(wx / 9), ax = ((wx % 9) + 9) % 9, off = Math.floor(hash2(lane, 5, seed + 363) * 40), len = 34 + Math.floor(hash2(lane, 9, seed + 365) * 26), row = Math.floor((wy + off) / len), ay = (((wy + off) % len) + len) % len, b = hash2(lane, row, seed + 367);
      if (b > 0.88) { c = D.slab; k = soft - 0.2 + (GROUND.dirt ? wild(GROUND.dirt, wx, wy, seed + 369) * 0.24 : 0); if (ax === 0 || ay === 0) k -= 0.2; }
      else {
        c = lerp(PLANK, b > 0.6 ? C("#8c7350") : b > 0.3 ? C("#5e4630") : C("#6a5a4a"), 0.6); k = (b - 0.4) * 0.2 + soft * 0.6 + (GROUND.plank ? stoneAt(GROUND.plank, wy + off, wx) * 0.3 : (h - 0.5) * 0.1);
        if (ax === 0) k = -0.5; else if (ax === 1) k += 0.13; else if (ax === 8) k -= 0.12;
        if (ay === 0) k = -0.5; else if ((ay === 3 || ay === len - 3) && (ax === 2 || ax === 6)) { c = IRON; k = 0.3; }
      }
    } else { // trodden earth with straw and pebbles in it
      k = soft * 1.3 + (GROUND.dirt ? wild(GROUND.dirt, wx, wy, seed + 371) * 0.34 : (h - 0.5) * 0.12);
      if (vn(wx, wy, 15, seed + 373) > 0.6 && hash2(Math.floor((wx + wy) / 5), wy - wx, seed + 375) > 0.93) { c = STRAW; k = 0.05; }
      if (vn(wx, wy, 23, seed + 377) > 0.78) { c = lerp(c, D.murk, 0.5); k -= 0.05; }
    }
    return [c, k];
  }
  if (f === 2) {
    if (hall) { // deck plates, riveted, with a raised tread; some are copper gone green
      const P2 = 32, px = Math.floor(wx / P2), py = Math.floor(wy / P2), ax = ((wx % P2) + P2) % P2, ay = ((wy % P2) + P2) % P2, b = hash2(px, py, seed + 381);
      c = b > 0.86 ? lerp(COPPER, PATINA, vn(wx, wy, 9, seed + 383) > 0.46 ? 0.8 : 0.25) : lerp(D.slab, C("#64748a"), b * 0.5); k = (b - 0.5) * 0.12 + soft * 0.8;
      if (ax === 0 || ay === 0) k = -0.55; else if (ax === 1 || ay === 1) k += 0.2; else if (ax === 31 || ay === 31) k -= 0.18;
      else if ((ax === 4 || ax === 27) && (ay === 4 || ay === 15 || ay === 27)) { k += 0.42; } else if ((ax === 5 || ax === 28) && (ay === 5 || ay === 16 || ay === 28)) k -= 0.3;
      else if (ax > 6 && ax < 26 && ay > 6 && ay < 26 && b < 0.7) { const q = (wx >> 2) + (wy >> 2), on = (q & 1) === 0; const u = wx & 3, v = wy & 3; if (on ? u === v : u === 3 - v) k += 0.17; else if (on ? u === v + 1 : u === 4 - v) k -= 0.12; }
      if (vn(wx, wy, 12, seed + 385) > 0.76) { c = lerp(c, RUST, 0.7); k -= 0.04; }
    } else { // concrete with a grid of iron let into it
      const ax = wx & 31, ay = wy & 15; k = soft + (GROUND.conc ? wild(GROUND.conc, wx, wy, seed + 387) * 0.18 : (h - 0.5) * 0.06);
      if (ay === 0) k -= 0.3; else if (ay === 1) k += 0.1;
      if (ax < 3) { c = IRON; k = ax === 0 ? 0.2 : ax === 1 ? 0 : -0.35; if (ay === 8 && ax === 1) k = 0.45; if (vn(wx, wy, 5, seed + 389) > 0.66) c = RUST; }
      if (vn(wx, wy, 19, seed + 391) > 0.78) { c = lerp(c, D.murk, 0.6); k -= 0.02; }
    }
    return [c, k];
  }
  if (f === 3) {
    if (hall) { // six-sided bath tiles laid in flowers, salt creeping over them
      const w = 8, hh = 7, row = Math.floor(wy / hh), sx = wx + (row & 1) * 4, col = Math.floor(sx / w), ax = ((sx % w) + w) % w, ay = ((wy % hh) + hh) % hh, b = hash2(col, row, seed + 393);
      const m = ((col + (row >> 1)) % 3 + 3) % 3, heart = m === 0 && ((row % 3) + 3) % 3 === 0;
      c = heart ? NAVY : m === ((row % 3) + 3) % 3 ? JADE : IVORY; k = (b - 0.5) * 0.16 + soft * 0.8;
      const gap = ay === 0 || (ax === 0 && ay > 1) || (ay === 1 && (ax < 2 || ax > 6));
      if (gap) { c = D.joint; k = -0.05; } else if (ay === 1 || (ax === 1 && ay > 1)) k += 0.16; else if (ay === 6) k -= 0.12;
      if (b > 0.94) { c = D.joint; k = -0.2; }
      if (vn(wx, wy, 21, seed + 395) > 0.74) { c = lerp(c, D.murk, 0.6); k += 0.02; } else if (vn(wx, wy, 11, seed + 397) > 0.8 && h > 0.35) { c = lerp(c, C("#e0f0e4"), 0.55); k = 0.08; }
    } else { // sea-worn cobbles with moss between them
      k = soft + (GROUND.cobble ? stoneAt(GROUND.cobble, wx, wy) * 0.46 : (h - 0.5) * 0.1);
      if (vn(wx, wy, 10, seed + 399) > 0.68) { c = lerp(c, D.slime, 0.65); k -= 0.02; }
      if (vn(wx, wy, 23, seed + 401) > 0.78) { c = lerp(c, D.murk, 0.55); k = k * 0.4; }
    }
    return [c, k];
  }
  if (hall) { // the station hall: a chequer of cream and oxblood with a border every eight tiles
    const ax = ((wx % 12) + 12) % 12, ay = ((wy % 12) + 12) % 12, gx = Math.floor(wx / 12), gy = Math.floor(wy / 12), b = hash2(gx, gy, seed + 403);
    c = (gx + gy) & 1 ? CREAM : RED_T; k = (b - 0.5) * 0.14 + soft * 0.9;
    if (ax === 0 || ay === 0) { c = D.joint; k = -0.14; } else if (ax === 1 || ay === 1) k += 0.13; else if (ax === 11 || ay === 11) k -= 0.12;
    if (b > 0.93) { c = D.slab; k = -0.24 + (h - 0.5) * 0.12; } else if (Math.abs(vn(wx, wy, 14, seed + 405) - 0.5) < 0.012) k -= 0.3;
    if (vn(wx, wy, 27, seed + 407) > 0.76) { c = lerp(c, D.murk, 0.55); k -= 0.04; }
  } else { // the platform: worn slabs, and the yellow line one should stand behind
    const ax = wx & 31, ay = wy & 31; k = soft + (GROUND.slab ? stoneAt(GROUND.slab, wx, wy) * 0.16 : (h - 0.5) * 0.06);
    if (ax === 0 || ay === 0) k -= 0.28; else if (ax === 1 || ay === 1) k += 0.08;
    if (vn(wx, wy, 17, seed + 409) > 0.78) { c = lerp(c, D.murk, 0.6); k -= 0.04; }
  }
  void wall; return [c, k];
}
/** The lit face of a wall on the lower floors: ly 0 is its top edge. */
function deepWall(f: number, wx: number, wy: number, ly: number, tx: number, ty: number, seed: number): [RGB, number] {
  const D = DEEP[f], soft = (fbm(wx, wy, seed + 411) - 0.5) * 0.22;
  let c = D.wall, k = soft;
  if (f === 2) { // steel panels, and a copper main running along all of them
    const ax = ((wx % 24) + 24) % 24, b = hash2(Math.floor(wx / 24), ty, seed + 413); c = lerp(D.wall, D.wallB, b); k += (b - 0.5) * 0.14;
    if (ax === 0) k = -0.5; else if (ax === 1) k += 0.16; else if ((ax === 3 || ax === 21) && (ly === 1 || ly === 13)) k += 0.4;
    if (vn(wx, wy * 0.4, 6, seed + 415) > 0.76) { c = RUST; k -= 0.05; }
    if (ly >= 4 && ly <= 9) { c = vn(wx, 3, 13, seed + 417) > 0.6 ? lerp(COPPER, PATINA, 0.7) : COPPER; k = [0.05, 0.42, 0.18, -0.05, -0.25, -0.5][ly - 4]; const q = ((wx % 40) + 40) % 40; if (q < 4) { c = IRON; k = [0.2, 0.5, 0.25, 0, -0.2, -0.45][ly - 4]; } } else if (ly === 10) k -= 0.32;
    return [c, k];
  }
  if (f === 4) { // glazed white metro tiles with a red band and a worn line of yellow
    const row = ly >> 2, off = (row & 1) * 5, ax = (((wx + off) % 10) + 10) % 10, ay = ly & 3, b = hash2(Math.floor((wx + off) / 10), row + ty * 9, seed + 419);
    c = row === 1 ? C("#8a3a30") : lerp(D.wall, b > 0.5 ? D.wallB : D.wallC, 0.5); k = (b - 0.5) * 0.12 + soft;
    if (ax === 0 || ay === 0) { c = D.joint; k = -0.1; } else if (ay === 1) k += 0.18;
    if (b > 0.93) { c = D.slab; k = -0.3; }
    if (vn(wx, wy * 0.45, 8, seed + 421) > 0.77) { c = lerp(c, D.slime, 0.65); k -= 0.1; }
    return [c, k];
  }
  // Field stones in mud (1), salt-white blocks with weed hanging down (3).
  const tex = GROUND[DEEP_WALLS[f] ?? "block"], bh = hash2(Math.floor(wx / 11), Math.floor(wy / 7), seed + 423);
  c = lerp(D.wall, bh > 0.5 ? D.wallB : D.wallC, 0.5); k = soft * 1.2 + (tex ? stoneAt(tex, wx, wy) * 0.42 : (bh - 0.5) * 0.24);
  if (f === 1) { const q = ((wx % 48) + 48) % 48; if (q < 6) { c = PLANK; k = [0.24, 0.1, 0.02, -0.04, -0.16, -0.42][q] + (hash2(wx, wy >> 2, seed) - 0.5) * 0.12; } else if (ly < 3) { c = PLANK; k = [0.22, 0, -0.36][ly]; } } // propped up with beams
  const hang = vn(wx, 7, 5, seed + 425) * 13;
  if (f === 3 && ly < hang - 4) { c = D.slime; k = (hash2(wx, wy >> 1, seed + 427) - 0.5) * 0.3 - 0.02; }
  else if (vn(wx, wy * 0.5, 7, seed + 429) > 0.82) { c = D.slime; k = -0.1; }
  void tx; return [c, k];
}
/** Do the planks of a bridge lie across a way that runs left to right? */
function bridgeAcross(tAt: (x: number, y: number) => number, tx: number, ty: number) {
  let a = 0, b = 0, u = 0, v = 0; while (a < 9 && tAt(tx - a - 1, ty) === T.Bridge) a++; while (b < 9 && tAt(tx + b + 1, ty) === T.Bridge) b++; while (u < 9 && tAt(tx, ty - u - 1) === T.Bridge) u++; while (v < 9 && tAt(tx, ty + v + 1) === T.Bridge) v++;
  if (a + b === u + v) return tAt(tx, ty - u - 1) === T.Water || tAt(tx, ty + v + 1) === T.Water; return a + b > u + v;
}
function shadeGround(P: Pix, map: CityMap, tx0: number, ty0: number, B: Borders, mat: Uint8Array, j0 = 0, j1 = CHUNK) {
  const seed = map.seed | 0, W = P.w, data = P.data;
  const tAt = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : groundOf(map, idx(x, y)));
  const raised = (t: number) => t === T.Sidewalk || t === T.Plaza || t === T.Quay;
  for (let j = j0; j < j1; j++)
    for (let i = 0; i < CHUNK; i++) {
      const tx = tx0 + i, ty = ty0 + j;
      if (tx >= MAP_W || ty >= MAP_H) continue;
      const t = tAt(tx, ty);
      if (t === T.Building) continue;
      const mix = B.mixed(tx, ty), own = map.district[idx(tx, ty)];
      const N = tAt(tx, ty - 1), S = tAt(tx, ty + 1), Wt = tAt(tx - 1, ty), E = tAt(tx + 1, ty);
      const th = hash2(tx, ty, seed + 3), square = t === T.Plaza && !map.baked ? map.plazas.find((p) => tx >= p.x && ty >= p.y && tx < p.x + p.w && ty < p.y + p.h) : undefined;
      // Which way a channel of The Depths runs here, and how many tiles in from its first bank this one lies.
      let chH = true, chV = 0;
      if (t === T.Sewage || t === T.Grate) {
        const ch = (x: number, y: number) => { const q = tAt(x, y); return q === T.Sewage || q === T.Grate; };
        let a = 0, b = 0, u = 0; while (a < 4 && ch(tx - a - 1, ty)) a++; while (b < 4 && ch(tx + b + 1, ty)) b++; while (u < 4 && ch(tx, ty - u - 1)) u++;
        chH = a + b > 2; chV = chH ? u : a;
      }
      for (let ly = 0; ly < 16; ly++)
        for (let lx = 0; lx < 16; lx++) {
          const wx = tx * 16 + lx, wy = ty * 16 + ly, h = hash2(wx, wy, seed + 7);
          let c: RGB, k = 0, m = t, d = own, q = 0, g = 1;
          if (mix) { B.at(wx, wy); m = B.t; d = B.d; q = B.q; g = B.grass; }
          mat[(j * 16 + ly) * W + i * 16 + lx] = m;
          // Inside a mixed tile the borders are drawn already: open neighbours count as more of the same.
          const wat = m === T.Water, NN = mix && (wat ? isNatural(N) : isSoft(N)) ? m : N, SS = mix && (wat ? isNatural(S) : isSoft(S)) ? m : S, WW = mix && (wat ? isNatural(Wt) : isSoft(Wt)) ? m : Wt, EE = mix && (wat ? isNatural(E) : isSoft(E)) ? m : E;
          const pal = (p: RGB[]) => (mix ? B.tint(p) : p[d] ?? p[0]);
          if (mix && B.edge) { // a kerb or an edging stone
            c = lerp(pal(WALK), C("#8a8894"), 0.22); k = B.k + (h - 0.5) * 0.07 + (fbm(wx, wy, seed + 31) - 0.5) * 0.16;
          } else switch (m) {
            case T.Road:
            case T.Parking: {
              c = pal(ROAD);
              k = (fbm(wx, wy, seed) - 0.5) * 0.42 + (GROUND.asphalt ? wild(GROUND.asphalt, wx, wy, seed + 201) * 0.2 : h > 0.95 ? 0.17 : h < 0.05 ? -0.14 : 0);
              if (Math.abs(vn(wx, wy, 23, seed + 11) - 0.5) < 0.011) k -= 0.32; // hairline cracks
              const seam = Math.abs(vn(wx + 911, wy, 71, seed + 13) - 0.5);
              if (seam < 0.009) k = seam < 0.004 ? -0.22 : -0.34; // glossy tar sealing
              const pd = vn(wx, wy, 27, seed + 17) * 0.7 + vn(wx, wy, 8, seed + 19) * 0.3;
              if (pd > 0.72) { // a rain puddle: the night sky in it, a bright lip on its far edge
                const up = vn(wx, wy - 1, 27, seed + 17) * 0.7 + vn(wx, wy - 1, 8, seed + 19) * 0.3;
                const dn = vn(wx, wy + 1, 27, seed + 17) * 0.7 + vn(wx, wy + 1, 8, seed + 19) * 0.3;
                c = lerp(c, SKY, 0.32); k = -0.12 + (pd - 0.72) * 0.5;
                if (up <= 0.72) k = 0.22; else if (dn <= 0.72) k = -0.3;
                if (vn(wx * 3, wy, 7, seed + 23) > 0.78) k += 0.16;
              }
              if (raised(NN) && ly < 2) k -= ly === 0 ? 0.34 : 0.16; // the kerb's own shadow
              if (raised(WW) && lx < 2) k -= lx === 0 ? 0.3 : 0.12;
              if (q > 0.02) { c = lerp(c, DIRT, Math.min(0.5, q * 0.9)); k -= q * 0.16; } // dust and grit blown over the edge
              if (raised(N) && th < 0.08 && lx > 3 && lx < 12 && ly > 0 && ly < 4) { c = C("#1a1a24"); k = lx % 2 ? 0.25 : -0.2; } // storm drain
              if (t === T.Parking && tx % 3 === 0 && lx === 0 && ly < 12 && h > 0.2) { c = WHITE; k = (fbm(wx, wy, seed + 5) - 0.5) * 0.3 - 0.1; }
              if (t === T.Parking && th > 0.85 && (lx - 8) ** 2 / 20 + (ly - 9) ** 2 / 8 < 1) { c = C("#1c1a22"); k = hash2(wx >> 1, wy, seed) > 0.8 ? 0.25 : 0; } // oil
              break;
            }
            case T.Sidewalk: {
              c = pal(WALK);
              const sx = wx >> 3, sy = wy >> 3, ax = wx & 7, ay = wy & 7;
              k = (hash2(sx, sy, seed + 29) - 0.5) * 0.14 + (h - 0.5) * 0.08 + (fbm(wx, wy, seed + 31) - 0.5) * 0.2;
              if (GROUND.slab) k = stoneAt(GROUND.slab, wx, wy) * 0.3 + (hash2(sx, sy, seed + 29) - 0.5) * 0.12 + (fbm(wx, wy, seed + 31) - 0.5) * 0.24;
              else if (ax === 0 || ay === 0) k -= 0.3; else if (ax === 1 || ay === 1) k += 0.08; else if (ax === 7 || ay === 7) k -= 0.06;
              if (h > 0.997) k -= 0.4; // gum
              if (Math.abs(vn(wx, wy, 9, seed + 37) - 0.5) < 0.01 && hash2(sx, sy, seed + 41) < 0.25) k -= 0.25;
              if (q > 0.02) { c = lerp(c, MOSS, Math.min(0.45, q * 0.7)); k -= q * 0.1; }
              break;
            }
            case T.Plaza: {
              // Crazy paving: irregular flagstones from a Voronoi field, each lit on its upper-left lip, mossy joints.
              vor(wx, wy, 11, seed + 41);
              const sh = VO.id, edge = VO.d2 - VO.d1;
              c = lerp(pal(FLAG), sh > 0.5 ? C("#7a6a62") : C("#55505e"), (sh % 0.5) * 0.55);
              k = (sh - 0.5) * 0.14 + (h - 0.5) * 0.05 + (fbm(wx, wy, seed + 47) - 0.5) * 0.2;
              if (edge < 1.3) { k = -0.3; if (hash2(wx, wy, seed + 53) > 0.8 - q * 1.3) { c = MOSS; k = -0.08; } }
              else if (edge < 2.6) k += VO.dx + VO.dy > 0 ? 0.11 : -0.1;
              if (sh > 0.93 && edge > 4) k -= 0.08; // a worn dip
              if (square) { // trodden pale where everybody crosses it, mended with small cobbles where stones went missing
                const off = Math.min(Math.abs(wx - (square.x + square.w / 2) * 16 + (vn(wx, wy, 90, seed + 63) - 0.5) * 60), Math.abs(wy - (square.y + square.h / 2) * 16 + (vn(wx, wy, 90, seed + 65) - 0.5) * 60)), mend = vn(wx, wy, 52, seed + 67) * 0.8 + vn(wx, wy, 11, seed + 69) * 0.2;
                if (off < 34) { const z = 1 - off / 34; c = lerp(c, C("#857468"), z * 0.3); k += z * 0.07; }
                if (mend > 0.73) { c = lerp(pal(FLAG), RUSTY, 0.55); k = mend < 0.742 ? -0.34 : (GROUND.cobble ? stoneAt(GROUND.cobble, wx, wy) * 0.4 : (h - 0.5) * 0.1) + (fbm(wx, wy, seed + 71) - 0.5) * 0.2; }
              }
              if (map.motifs && edge >= 1.3) { const z = motifAt(map.motifs, wx + VO.dx, wy + VO.dy, wx, wy); if (z) { c = lerp(c, z.c, z.a); k += z.k; } } // a picture laid in stones
              if (q > 0.02) { c = lerp(c, MOSS, Math.min(0.4, q * 0.55)); k += 0.03; }
              { const pw = vn(wx, wy, 23, seed + 57) * 0.75 + vn(wx, wy, 7, seed + 59) * 0.25; // rainwater standing in the hollows
                if (pw > 0.79) { c = lerp(c, SKY, 0.32); k = (vn(wx, wy - 1, 23, seed + 57) * 0.75 + vn(wx, wy - 1, 7, seed + 59) * 0.25) <= 0.79 ? 0.18 : -0.04 + (edge < 1.3 ? -0.12 : 0); } }
              break;
            }
            case T.Alley:
            case T.Yard: {
              if (t === T.Alley) { // wet cobbles
                const row = Math.floor(wy / 5), off = (row & 1) * 3, col = Math.floor((wx + off) / 6), ax = (wx + off) % 6, ay = wy % 5;
                c = ALLEY; k = (hash2(col, row, seed + 59) - 0.5) * 0.2 + (fbm(wx, wy, seed + 61) - 0.5) * 0.3;
                if (GROUND.cobble) k = stoneAt(GROUND.cobble, wx, wy) * 0.42 + (fbm(wx, wy, seed + 61) - 0.5) * 0.3 - 0.04;
                else if (ax === 0 || ay === 0 || (ax === 5 && ay === 4)) k -= 0.36; else if (ax === 1 && ay === 1) k += 0.22; else if (ax === 4 || ay === 4) k -= 0.1;
                if (vn(wx, wy, 19, seed + 67) > 0.7) { c = lerp(c, SKY, 0.35); k += 0.05; }
              } else if (d === 9) [c, k] = concrete(wx, wy, seed, h, map.motifs);
              else {
                c = YARD; const ax = wx & 31, ay = wy & 31;
                k = (fbm(wx, wy, seed + 71) - 0.5) * 0.34 + (GROUND.conc ? wild(GROUND.conc, wx, wy, seed + 205) * 0.11 : (h - 0.5) * 0.06) + (hash2(wx >> 5, wy >> 5, seed + 73) - 0.5) * 0.08;
                if (ax === 0 || ay === 0) k -= 0.28; else if (ax === 1 || ay === 1) k += 0.08;
                if (vn(wx, wy, 13, seed + 79) > (map.baked ? 0.84 : 0.74)) { c = C("#2a2a30"); k = -0.1; }
                if (!map.baked && th > 0.8 && ly >= 7 && ly <= 8 && h > 0.25) { c = C("#b89a3a"); k = -0.12; }
              }
              break;
            }
            case T.Grass:
            case T.Path: {
              if (m === T.Path) {
                c = mix && map.baked ? soilNear(map, wx, wy, seed, DIRT) : soilOf(d, DIRT); k = (fbm(wx, wy, seed + 107) - 0.5) * 0.36 + (GROUND.dirt ? wild(GROUND.dirt, wx, wy, seed + 207) * 0.26 : h > 0.9 ? 0.18 : h < 0.08 ? -0.18 : 0);
                if (vn(wx, wy, 11, seed + 109) > 0.73) k -= 0.12; // ruts
                break;
              }
              c = d > 4 || B.has(5) ? grassOf(mix ? (p) => B.tint(p) : (p) => p[d] ?? p[0], vn(wx, wy, 71, seed + 95)) : lerp(GRASS, vn(wx, wy, 71, seed + 95) > 0.5 ? C("#4a6238") : C("#28503f"), Math.abs(vn(wx, wy, 71, seed + 95) - 0.5) * 1.3); k = (fbm(wx, wy, seed + 97) - 0.5) * 0.34;
              { const worn = (1 - g) * 0.8 + (1 - q) * 0.35 * (mix ? 1 : 0); if (worn > 0.02) c = lerp(c, C("#5c6138"), Math.min(0.6, worn)); }
              if (vn(wx, wy, 7, seed + 101) > 0.7) k -= 0.14; // clumps
              if (B.snow > 0.01) { const z = frosted(c, B.snow, wx, wy, seed); c = z[0]; k += z[1]; }
              // Tufts on a 4 px lattice, each at a random spot in its cell: a lit tip, two lit blades, a shadow under.
              const gx4 = wx >> 2, gy4 = wy >> 2, tf = hash2(gx4, gy4, seed + 89), ddx = wx - ((gx4 << 2) + Math.floor(tf * 4)), ddy = wy - ((gy4 << 2) + Math.floor(hash2(gx4, gy4, seed + 91) * 4));
              if (GROUND.grass) k += wild(GROUND.grass, wx, wy, seed + 209) * 0.3;
              else if (tf > 0.25) { if (ddx === 0 && ddy === 0) k += 0.24; else if (Math.abs(ddx) === 1 && ddy === 1) k += 0.1; else if (ddx === 0 && ddy === 1) k -= 0.14; }
              if (h > 0.9985) { c = FLOWERS[Math.floor(hash2(wx, wy, seed + 103) * 4)]; k = 0.05; }
              if (!isSoft(NN) && NN !== T.Water && ly < 3) k -= (3 - ly) * 0.12;
              break;
            }
            case T.Gravel: {
              const ax = wx % 3, ay = wy % 3, ph = hash2(Math.floor(wx / 3), Math.floor(wy / 3), seed + 113);
              c = lerp(GRAVEL, ph > 0.6 ? C("#6a625a") : C("#3e3a3a"), 0.4);
              k = (ph - 0.5) * 0.3 + (ax === 0 && ay === 0 ? 0.2 : ax === 2 && ay === 2 ? -0.28 : 0) + (fbm(wx, wy, seed + 117) - 0.5) * 0.2;
              if (GROUND.gravel) { // real stones, with patches of rust dust and oil between the tracks
                const big = fbm(wx, wy, seed + 117), v = stoneAt(GROUND.gravel, wx, wy);
                c = lerp(GRAVEL, big > 0.5 ? RUSTY : ASH, Math.min(0.7, Math.abs(big - 0.5) * 3));
                k = v * 0.5 + (big - 0.5) * 0.16;
                if (d > 4) { c = lerp(c, soilOf(d, GRAVEL), 0.6); k = v * 0.3 + (big - 0.5) * 0.1; }
              }
              break;
            }
            case T.Rail: {
              const ax = wx % 3, ay = wy % 3, ph = hash2(Math.floor(wx / 3), Math.floor(wy / 3), seed + 113);
              c = GRAVEL; k = GROUND.gravel ? stoneAt(GROUND.gravel, wx, wy) * 0.46 - 0.1 : (ph - 0.5) * 0.3 + (ax === 0 && ay === 0 ? 0.15 : ax === 2 && ay === 2 ? -0.25 : 0) - 0.08;
              const tie = (wx % 6) < 4;
              if (tie && ly >= 1 && ly <= 14) { c = WOOD; k = (vn(wx * 0.5, wy * 4, 5, seed + 127) - 0.5) * 0.3 + ((wx % 6) === 0 ? 0.12 : (wx % 6) === 3 ? -0.2 : 0) - 0.05; }
              if (ly === 3 || ly === 11) { c = STEEL; k = 0.25; } else if (ly === 4 || ly === 12) { c = STEEL; k = -0.25; } else if (ly === 5 || ly === 13) k -= 0.3;
              if (tie && (ly === 2 || ly === 10) && (wx % 6) === 1) { c = STEEL; k = -0.1; }
              break;
            }
            case T.Water: {
              c = map.baked ? waterOf(map, wx, wy, seed) : WATER; k = (vn(wx, wy * 3, 17, seed + 131) - 0.5) * 0.24 + (vn(wx, wy, 41, seed + 137) - 0.5) * 0.2;
              if (vn(wx * 0.35, wy, 4, seed + 139) > 0.82) { c = lerp(c, SKY, 0.45); k = 0.08; }
              if (NN !== T.Water && NN !== T.Bridge) { if (ly < 4) k -= 0.5 - ly * 0.06; else if (ly === 4) { c = C("#5a8aa0"); k = 0.1; } }
              if (WW !== T.Water && WW !== T.Bridge && lx < 2) k -= 0.4;
              if (EE !== T.Water && EE !== T.Bridge && lx > 13) k -= 0.3;
              if (mix && B.mud < 0.8 && (isNatural(N) || isNatural(S) || isNatural(Wt) || isNatural(E))) { const z = (0.8 - B.mud) / 0.18; c = lerp(c, C("#35584c"), z * 0.6); k += z * 0.06; if (B.mud < 0.645) { c = C("#7fa8a8"); k = 0; } } // shallow by the bank, and where it laps
              if (SS !== T.Water && SS !== T.Bridge && ly > 13) { c = C("#3a6a84"); k = ly === 15 ? 0.15 : 0; }
              break;
            }
            case T.Bridge: {
              const across = map.baked || map.plan ? bridgeAcross(tAt, tx, ty) : N === T.Water || S === T.Water, u = across ? wx : wy, v = across ? wy : wx, row = u >> 2, ay = u & 3;
              c = WOOD; k = (vn(v, row * 13, 7, seed + 149) - 0.5) * 0.3 + (hash2(Math.floor(v / 24), row, seed + 151) - 0.5) * 0.14;
              if (GROUND.plank) k = stoneAt(GROUND.plank, v, u) * 0.34 + (fbm(wx, wy, seed + 211) - 0.5) * 0.24;
              else if (ay === 0) k = -0.5; else if (ay === 1) k += 0.14; else if (ay === 3) k -= 0.1;
              if (!GROUND.plank && ay === 2 && v % 24 === 2) { c = STEEL; k = 0; }
              if (across && (map.baked || map.plan)) { if (N !== T.Bridge && ly < 3) { c = C("#3a2c24"); k = ly === 1 ? 0.35 : -0.2; } if (S !== T.Bridge && ly > 10) { c = C("#3a2c24"); k = ly === 11 ? 0.32 : ly < 14 ? 0.02 : -0.5; } }
              else {
              if (Wt !== T.Bridge && lx < 3) { c = C("#3a2c24"); k = lx === 1 ? 0.35 : -0.2; }
              if (E !== T.Bridge && lx > 12) { c = C("#3a2c24"); k = lx === 14 ? 0.25 : -0.3; }
              if (map.baked && S !== T.Bridge && isNatural(S) === false && ly > 12) k -= 0.3;
              }
              break;
            }
            case T.Quay: {
              // Big granite slabs of the harbour edge: wide and square, soft joints, salt-stained (a running bond of small
              // blocks read as a brick wall from above).
              const row = Math.floor(wy / 20), off = 0, ax = wx % 20, ay = wy % 20, sh = hash2(Math.floor(wx / 20), row, seed + 157);
              c = lerp(QUAY, sh > 0.5 ? C("#5e6270") : C("#4a5060"), 0.5); k = (sh - 0.5) * 0.12 + (GROUND.conc ? wild(GROUND.conc, wx, wy, seed + 213) * 0.12 : (h - 0.5) * 0.06) + (fbm(wx, wy, seed + 163) - 0.5) * 0.24;
              if (ax === 0 || ay === 0) k = -0.22; else if (ax === 1 || ay === 1) k += 0.08; else if (ax === 19 || ay === 19) k -= 0.07;
              void off;
              if (vn(wx, wy, 9, seed + 167) > 0.78) k += 0.1; // salt bloom
              if (S === T.Water && ly >= 13) { k = ly === 13 ? 0.32 : -0.4; }
              break;
            }
            // ---- The Depths (world/depths.ts)
            case T.Tunnel: {
              // Wet concrete walkway slabs, slime in the joints, a gutter lip where it meets the channel.
              const ax = wx & 15, ay = wy & 15, D = DEEP[d] ?? DEEP[0];
              if (d) [c, k] = deepFloor(d, false, wx, wy, seed, h, N === T.Rock); else {
              c = TUNNEL; k = (fbm(wx, wy, seed + 301) - 0.5) * 0.3 + (GROUND.conc ? wild(GROUND.conc, wx, wy, seed + 303) * 0.16 : (h - 0.5) * 0.06);
              if (ax === 0 || ay === 0) { k -= 0.26; if (hash2(wx >> 2, wy >> 2, seed + 305) > 0.7) { c = SLIME; k = -0.05; } } else if (ax === 1 || ay === 1) k += 0.07;
              if (vn(wx, wy, 21, seed + 307) > 0.76) { c = lerp(c, MURK, 0.5); k = -0.06; } // standing water
              if (vn(wx * 0.4, wy, 6, seed + 309) > 0.86) { c = SLIME; k = -0.12; } // green streaks
              }
              const nearCh = (t2: number) => t2 === T.Sewage || t2 === T.Grate;
              if (nearCh(E) && lx > 12) { c = D.lip; k = lx === 13 ? 0.3 : lx === 14 ? 0.05 : -0.35; }
              if (nearCh(Wt) && lx < 3) { c = D.lip; k = lx === 2 ? 0.3 : lx === 1 ? 0.05 : -0.35; }
              if (nearCh(S) && ly > 12) { c = D.lip; k = ly === 13 ? 0.32 : ly === 14 ? 0.02 : -0.4; }
              if (nearCh(N) && ly < 2) k -= 0.3;
              break;
            }
            case T.Sewage: {
              // Slow brown-green water: streaks along the flow, scum and foam drifting on it.
              const D = DEEP[d] ?? DEEP[0], along = chH; // a horizontal channel
              const u = along ? wx : wy, v = along ? wy : wx;
              c = D.water; k = (vn(u * 0.3, v * 2, 9, seed + 311) - 0.5) * 0.3 + (vn(wx, wy, 37, seed + 313) - 0.5) * 0.16;
              if (vn(u * 0.5, v * 1.5, 5, seed + 317) > 0.8) { c = D.scum; k = 0.05; }
              if (h > 0.996) { c = D.foam; k = 0.1; } // foam
              if (d === 4) { // no water here: ballast, sleepers and the two rails of the Lost Line
                const q = chV * 16 + (along ? ly : lx), tie = ((u % 11) + 11) % 11;
                c = C("#3a3434"); k = GROUND.gravel ? stoneAt(GROUND.gravel, wx, wy) * 0.4 - 0.12 : (h - 0.5) * 0.3;
                if (tie < 5 && q > 5 && q < 43) { c = C("#4e3828"); k = tie === 0 ? 0.2 : tie === 4 ? -0.4 : (hash2(q >> 2, Math.floor(u / 11), seed + 431) - 0.5) * 0.24; }
                const rail = q > 23 ? q - 34 : q - 11;
                if (rail >= 0 && rail < 4) { c = rail === 3 ? C("#0c0a10") : rail === 2 ? RUST : C("#a8b0bc"); k = rail === 0 ? 0.3 : rail === 1 ? 0.05 : -0.2; }
              }
              if (N !== T.Sewage && N !== T.Grate && ly < 3) k -= 0.45 - ly * 0.1;
              if (Wt !== T.Sewage && Wt !== T.Grate && lx < 2) k -= 0.35;
              break;
            }
            case T.Grate: {
              // Iron grating over the channel: bars every 3 px, the sewage dark between them, rust on the frame.
              const across = N === T.Sewage || S === T.Sewage || N === T.Grate || S === T.Grate ? 0 : 1;
              const bar = (across ? wy : wx) % 3;
              if (bar === 0) { c = IRON; k = 0.18 + (fbm(wx, wy, seed + 321) - 0.5) * 0.2; if (vn(wx, wy, 6, seed + 323) > 0.7) { c = RUST; k = 0; } }
              else if (bar === 1) { c = IRON; k = -0.2; }
              else { c = (DEEP[d] ?? DEEP[0]).water; k = -0.4; }
              if ((across ? lx : ly) === 0 || (across ? lx : ly) === 15) { c = RUST; k = -0.1; }
              if (d === 4) { const q = chV * 16 + (chH ? ly : lx), rail = q > 23 ? q - 34 : q - 11; if (rail >= 0 && rail < 3) { c = C("#a8b0bc"); k = rail === 0 ? 0.3 : rail === 1 ? 0.05 : -0.5; } }
              break;
            }
            case T.Chamber: {
              if (d) { [c, k] = deepFloor(d, true, wx, wy, seed, h, false); break; }
              // An old Victorian hall: square glazed tiles, half of them cracked or gone, mortar between.
              const ax = wx & 7, ay = wy & 7, cell = hash2(wx >> 3, wy >> 3, seed + 331);
              c = cell > 0.55 ? TILE_A : TILE_B; k = (cell - 0.5) * 0.12 + (fbm(wx, wy, seed + 333) - 0.5) * 0.22;
              if (ax === 0 || ay === 0) { c = GROUT; k = -0.1; } else if (ax === 1 || ay === 1) k += 0.1;
              if (cell > 0.93) { c = GROUT; k = -0.25 + (h - 0.5) * 0.1; } // a missing tile
              if (Math.abs(vn(wx, wy, 13, seed + 337) - 0.5) < 0.012) k -= 0.3; // a crack across
              if (vn(wx, wy, 25, seed + 339) > 0.78) { c = lerp(c, MURK, 0.55); k = -0.05; } // flood water
              break;
            }
            case T.Rock: {
              // Brick: a lit wall face where the floor is below, the dark top of the wall mass elsewhere.
              const row = Math.floor(wy / 4), off = (row & 1) * 4, bx = (wx + off) % 8, by = wy % 4, bh = hash2(Math.floor((wx + off) / 8), row, seed + 341);
              const face = S !== T.Rock && S !== T.Void, D = DEEP[d] ?? DEEP[0];
              c = face ? lerp(BRICK, bh > 0.5 ? C("#6e4436") : C("#4e3a34"), 0.5) : WALLTOP;
              k = face ? (bh - 0.5) * 0.2 + (fbm(wx, wy, seed + 343) - 0.5) * 0.2 : (fbm(wx, wy, seed + 345) - 0.5) * 0.18;
              if (face && d) { [c, k] = deepWall(d, wx, wy, ly, tx, ty, seed); if (ly > 12) k -= (ly - 12) * 0.12; } else if (face) {
                if (GROUND.brick && MORTAR) { // the Blender brick of the house walls, mortar and all
                  const m = MORTAR[(((wy % TILE_PX) + TILE_PX) % TILE_PX) * TILE_PX + (((wx % TILE_PX) + TILE_PX) % TILE_PX)];
                  k = stoneAt(GROUND.brick, wx, wy) * 0.36 + (bh - 0.5) * 0.08; if (m) { c = GROUT; k -= 0.08; }
                } else if (bx === 0 || by === 0) { c = GROUT; k = -0.2; } else if (by === 1) k += 0.1;
                if (ly > 12) k -= (ly - 12) * 0.12; // the foot of the wall is wet and dark
                if (vn(wx, wy * 0.5, 7, seed + 347) > 0.8) { c = SLIME; k = -0.08; } // slime running down
                if (hash2(tx, ty, seed + 349) > 0.9 && ly > 3 && ly < 7) { c = IRON; k = ly === 4 ? 0.25 : -0.1; } // a pipe along the wall
              } else {
                // The top of a wall ends in a coping of worn stone, so walls and pillars read as standing up, not as holes.
                const free = (q: number) => q !== T.Rock && q !== T.Void;
                const edge = Math.min(free(N) ? ly : 99, free(Wt) ? lx : 99, free(E) ? 15 - lx : 99, free(tAt(tx, ty + 2)) ? 15 - ly : 99);
                if (edge < 5) { c = lerp(D.wall, D.coping, 0.75); k = edge === 0 ? 0.16 : edge === 4 ? -0.34 : (hash2(Math.floor((wx + wy) / 9), 3, seed + 351) - 0.5) * 0.22; }
                else if ((free(Wt) || free(tAt(tx - 2, ty))) && (free(E) || free(tAt(tx + 2, ty)))) { c = lerp(D.wall, C("#5a5760"), d ? 0.55 : 0.8); k = (hash2(Math.floor(wx / 6), Math.floor(wy / 6), seed + 353) - 0.5) * 0.14 - 0.12; }
                else if (bx === 0 || by === 0) k -= 0.06;
              }
              break;
            }
            case T.Snow: case T.Ice: case T.Sand: case T.Mud: case T.Litter: case T.Soil:
              [c, k] = wildGround(m, d, wx, wy, seed, h, mix ? B.mud : 0); break;
            default:
              c = C("#0b0c16"); k = 0;
          }
          if (mix && !B.edge) k += B.k;
          if (m !== T.Water && m !== T.Sand && m !== T.Snow && m !== T.Ice && mix && B.mud > 0.22 && isNatural(m)) { c = lerp(c, C("#2c2a22"), Math.min(0.6, (B.mud - 0.22) * 1.6)); } // wet earth by the water
          if ((N === T.Building || (N === T.Rock && t !== T.Rock)) && ly < 7) k -= (7 - ly) * 0.065;
          if ((Wt === T.Building || Wt === T.Rock) && lx < 4 && t !== T.Rock) k -= (4 - lx) * 0.06;
          if (E === T.Building && lx > 13) k -= (lx - 13) * 0.04;
          data[(j * 16 + ly) * W + i * 16 + lx] = tpack(c, dq(k, wx, wy));
        }
    }
}

// --- Buildings -----------------------------------------------------------------------------------------------------
type Mat = "brick" | "stone" | "plaster" | "panel" | "metal";
type Roof = "tar" | "tile" | "gravel" | "metal" | "green" | "saw" | "slate";
type Look = { wall: RGB; roof: RGB; trim: RGB; mat: Mat; rmat: Roof; glass: RGB[]; sign: RGB[]; awn: RGB[] };
const hexes = (a: string[]) => a.map(C);
const LOOKS: Record<number, { walls: string[]; mats: Mat[]; roofs: [Roof, string][]; trim: string; glass: string[]; sign: string[]; awn: string[] }> = {
  [District.Market]: { walls: ["#9a5646", "#a8744e", "#c09a74", "#8a6656", "#b0826a", "#7e5a4c"], mats: ["brick", "brick", "plaster", "stone"], roofs: [["tile", "#a85a3c"], ["tar", "#4a3f3c"], ["tile", "#8a4a36"], ["gravel", "#5a5048"]], trim: "#e2c89a", glass: ["#ffd48a", "#ffb870", "#ffe6a8"], sign: ["#ff7a5c", "#ffc35c", "#ff9eb5", "#8de0c0"], awn: ["#c8443a", "#2e7a5a", "#d89a2a", "#5a4aa0", "#c85a8a"] },
  [District.Neon]: { walls: ["#352f4e", "#2a3450", "#40345a", "#2c2f46", "#38405a", "#46364e"], mats: ["panel", "panel", "metal", "brick"], roofs: [["tar", "#2a2c3c"], ["metal", "#3a3e52"], ["gravel", "#33333f"]], trim: "#7f86b8", glass: ["#a8e6ff", "#ff9ee6", "#c4b0ff", "#9affd8"], sign: ["#ff4fd8", "#3ff0ff", "#b6ff5c", "#ff5c7a", "#ffe45c"], awn: ["#ff4fd8", "#3ff0ff", "#7a5aff"] },
  [District.Park]: { walls: ["#8a8070", "#7a7c6e", "#9a8a72", "#86786a", "#a09078"], mats: ["stone", "plaster", "brick"], roofs: [["green", "#46663e"], ["slate", "#4a4f60"], ["slate", "#545866"]], trim: "#d8d0b0", glass: ["#ffe2a0", "#ffd080"], sign: ["#ffd27a", "#9ae0a0"], awn: ["#3a6a4a", "#8a5a3a", "#3a4a7a"] },
  [District.Spillway]: { walls: ["#4f6a6c", "#6b5a4f", "#466070", "#5e6a5e", "#705a48"], mats: ["metal", "metal", "plaster", "brick"], roofs: [["metal", "#56686a"], ["metal", "#6a5a50"], ["tar", "#3a4448"]], trim: "#a8cac0", glass: ["#b8f0d8", "#ffe2a0", "#8fd8e8"], sign: ["#7af0d0", "#ffd27a"], awn: ["#2e6a7a", "#c8643a"] },
  [District.TrainYard]: { walls: ["#7a4a3c", "#6a5048", "#7e5e48", "#5e4a44", "#6c5a50"], mats: ["brick", "brick", "metal"], roofs: [["saw", "#4e4a4c"], ["tar", "#403a3a"], ["metal", "#5a5048"]], trim: "#d0a070", glass: ["#ffcf80", "#ffb060"], sign: ["#ffb066", "#ffd25c"], awn: ["#c8783a", "#4a4a5a"] },
};
function lookOf(b: Building, r: Rng): Look {
  const L = LOOKS[b.district] ?? LOOKS[District.Market];
  const rf = L.roofs[b.style % L.roofs.length];
  return { wall: C(L.walls[(b.style + r.int(3)) % L.walls.length]), roof: C(rf[1]), rmat: rf[0], trim: C(L.trim), mat: L.mats[r.int(L.mats.length)], glass: hexes(L.glass), sign: hexes(L.sign), awn: hexes(L.awn) };
}

// What a building shows to the street, decided without painting so the lights can be collected cheaply.
type Front = { kind: "shop" | "neon" | "garage" | "door"; sign?: { x: number; y: number; w: number; col: string }; lamps: { x: number; y: number }[] };
function frontOf(b: Building): Front {
  const r = new Rng(b.seed ^ 0x51ed), w = b.w * TILE, h = b.h * TILE;
  const L = LOOKS[b.district] ?? LOOKS[District.Market];
  const wide = w >= 48;
  const kind: Front["kind"] = !wide ? "door"
    : b.district === District.Neon ? "neon"
    : b.district === District.Market ? "shop"
    : (b.district === District.TrainYard || b.district === District.Spillway) && r.chance(0.55) ? "garage"
    : r.chance(0.35) ? "shop" : "door";
  const f: Front = { kind, lamps: [] };
  if (b.sign && (kind === "shop" || kind === "neon")) { const tw = textWidth(b.sign) + 6; f.sign = { x: Math.max(2, Math.floor((w - tw) / 2)), y: h - TILE - 14, w: tw, col: L.sign[r.int(L.sign.length)] }; }
  if (kind === "door" || kind === "garage") for (let x = 10; x < w - 10; x += 34 + r.int(20)) f.lamps.push({ x: x + 4, y: h - TILE + 1 });
  return f;
}

export type SignLight = { x: number; y: number; color: string; r: number; flicker?: number };
function frontLights(b: Building): SignLight[] {
  const f = frontOf(b), w = b.w * TILE, h = b.h * TILE, L = LOOKS[b.district] ?? LOOKS[District.Market], out: SignLight[] = [];
  if (f.sign) out.push({ x: f.sign.x + f.sign.w / 2, y: f.sign.y + 4, color: f.sign.col, r: 44, flicker: hash2(b.seed, 3, 1) < 0.18 ? hash2(b.seed, 4, 1) : undefined });
  if (f.kind === "shop" || f.kind === "neon") out.push({ x: w / 2, y: h - 6, color: L.glass[0], r: 42 });
  for (const l of f.lamps) out.push({ x: l.x, y: l.y + 4, color: "#ffd690", r: 26 });
  return out;
}

type Art = { img: Pix; emit: Pix | null; /** the lit windows of the upper floors, PANE numbers each (gfx/panes), inside the picture of the house */ panes: number[] };
// The houses painted last: a house lies on up to four pieces of ground, and nobody needs a whole city of them.
const artCache = new Map<Building, Art>(), HOUSES = 72;
const SIGN_WORDS = ["AWAKE", "24/7", "NOODLE", "RAMEN", "LOTTO", "BAR", "HOTEL", "VIDEO", "PAWN", "ARCADE"];

function roofPixel(rm: Roof, base: RGB, x: number, y: number, rh: number, s: number): [RGB, number] {
  const h = hash2(x, y, s), n = fbm(x, y, s + 3);
  // Real surfaces from Blender (art/street/walls.py); the patterns below stand in when the pictures did not load.
  const tex = rm === "tile" ? GROUND.rtile : rm === "slate" ? GROUND.slate : rm === "metal" ? GROUND.seam : rm === "green" ? GROUND.sedum : rm === "tar" ? GROUND.tar : rm === "gravel" ? GROUND.gravel : null;
  if (tex) {
    const v = stoneAt(tex, x + (s % 15) * 8, y + (s % 5) * 24), soft = (n - 0.5) * 0.26;
    if (rm === "tile" || rm === "slate") {
      const ridge = Math.round(rh * 0.42), d = y - ridge;
      if (Math.abs(d) <= 2) return [base, (d === -2 ? 0.34 : d === -1 ? 0.22 : d === 0 ? 0.06 : d === 1 ? -0.16 : -0.42) - (x % 7 === 0 ? 0.16 : 0)]; // ridge tiles
      return [base, Math.max(-0.4, Math.min(0.5, v)) * 0.34 + soft + (d < 0 ? -0.16 : 0.04)]; // rows of tiles, not a grid of dark holes
    }
    if (rm === "metal" && vn(x, y * 0.15, 6, s + 9) > 0.7) return [lerp(base, C("#8a4a2a"), 0.55), v * 0.34 - 0.05]; // rust runs
    if (rm === "green") return [vn(x, y, 11, s + 11) > 0.66 ? lerp(base, C("#8a7a44"), 0.45) : base, v * 0.42 + soft];
    if (rm === "tar") {
      const wet = vn(x, y, 23, s + 17);
      if (wet > 0.74) return [lerp(base, SKY, 0.4), v * 0.05 + (vn(x, y - 1, 23, s + 17) <= 0.74 ? 0.2 : -0.06)]; // a puddle
    }
    return [base, v * (rm === "gravel" ? 0.32 : 0.3) + soft];
  }
  switch (rm) {
    case "tile": case "slate": {
      const tall = rm === "tile" ? 4 : 5, row = Math.floor(y / tall), ay = y % tall, off = (row & 1) * (rm === "tile" ? 2 : 3), cw = rm === "tile" ? 4 : 6, ax = (x + off) % cw;
      const ridge = Math.round(rh * 0.42), th = hash2(Math.floor((x + off) / cw), row, s + 5);
      let k = (th - 0.5) * 0.16 + (n - 0.5) * 0.14 + (y < ridge ? -0.16 : 0.04);
      if (ay === tall - 1) k -= 0.32; else if (ay === 0) k += 0.16;
      if (ax === 0) k -= rm === "tile" ? 0.12 : 0.2;
      if (rm === "tile" && ax === 1 && ay === 1) k += 0.12;
      if (Math.abs(y - ridge) <= 1) k = y === ridge - 1 ? 0.34 : y === ridge ? 0.12 : -0.3;
      if (th > 0.96) k -= 0.2; // a darker replaced tile
      return [base, k];
    }
    case "gravel": return [base, (h - 0.5) * 0.36 + (n - 0.5) * 0.24 + (hash2(x >> 1, y >> 1, s) > 0.85 ? 0.12 : 0)];
    case "metal": {
      const ax = x % 4; let k = ax === 0 ? 0.22 : ax === 1 ? 0.06 : ax === 2 ? -0.08 : -0.26; k += (n - 0.5) * 0.18;
      if (y % 40 === 0) k = -0.35; else if (y % 40 === 1) k += 0.15;
      if (vn(x, y * 0.15, 6, s + 9) > 0.7) return [lerp(base, C("#8a4a2a"), 0.55), k - 0.05]; // rust runs
      return [base, k];
    }
    case "green": {
      const ay = (y + Math.floor(hash2(x, 0, s) * 3)) % 3;
      let k = (n - 0.5) * 0.5 + (ay === 0 ? 0.14 : ay === 2 ? -0.1 : 0) + (h > 0.97 ? 0.2 : 0);
      if (vn(x, y, 7, s + 11) > 0.7) k -= 0.18;
      return [base, k];
    }
    case "saw": {
      const band = 14, ay = y % band;
      if (ay < 4) return [C("#2a3a5a"), ay === 0 ? -0.4 : (x % 6 === 0 ? -0.3 : 0.1 - ay * 0.05)];
      return [base, 0.2 - ((ay - 4) / (band - 4)) * 0.45 + (n - 0.5) * 0.14 + (x % 12 === 0 ? -0.1 : 0)];
    }
    default: { // tar membrane with lapped seams, patches and the odd puddle
      let k = (n - 0.5) * 0.34 + (h > 0.95 ? 0.12 : h < 0.04 ? -0.12 : 0);
      if (y % 22 === 0) k += 0.12; else if (y % 22 === 1) k -= 0.16;
      const pc = hash2(Math.floor(x / 26), Math.floor(y / 18), s + 13);
      if (pc > 0.86) k += 0.08; else if (pc < 0.1) k -= 0.08;
      const pd = vn(x, y, 23, s + 17) * 0.8 + hash2(Math.floor(x / 23), Math.floor(y / 23), s + 19) * 0.2;
      if (pd > 0.8) return [lerp(base, SKY, 0.4), vn(x, y - 1, 23, s + 17) * 0.8 + hash2(Math.floor(x / 23), Math.floor((y - 1) / 23), s + 19) * 0.2 <= 0.8 ? 0.2 : -0.1];
      return [base, k];
    }
  }
}

function wallPixel(m: Mat, base: RGB, x: number, y: number, s: number): [RGB, number] {
  const n = fbm(x, y, s + 21), h = hash2(x, y, s + 23);
  const tex = m === "brick" ? GROUND.brick : m === "stone" ? GROUND.block : m === "plaster" ? GROUND.stucco : m === "panel" ? GROUND.panel : GROUND.corr;
  if (tex && MORTAR) {
    const tx = x + (s % 10) * 24, ty = y + (s % 7) * 8, v = stoneAt(tex, tx, ty), soft = (n - 0.5) * 0.2;
    if (m === "brick") return MORTAR[(ty % TILE_PX) * TILE_PX + (tx % TILE_PX)] ? [lerp(base, C("#8a8274"), 0.4), v * 0.16 - 0.1 + soft] : [base, v * 0.34 + 0.03 + soft];
    if (m === "plaster") {
      const bare = (a: number, b: number) => vn(a, b, 9, s + 29) > 0.78; // flaked off down to the brick
      if (bare(x, y)) { const q = wallPixel("brick", lerp(base, C("#9a5646"), 0.6), x, y, s); return [q[0], q[1] - (bare(x, y - 1) && bare(x - 1, y) ? 0.06 : 0.36)]; }
      return [base, v * 0.2 + soft + (bare(x, y + 1) || bare(x + 1, y) ? 0.16 : 0)];
    }
    if (m === "metal" && vn(x, y * 0.12, 5, s + 33) > 0.68) return [lerp(base, C("#8a4a2a"), 0.5), v * 0.34];
    return [base, v * 0.32 + 0.02 + soft];
  }
  switch (m) {
    case "brick": {
      const row = Math.floor(y / 3), off = (row & 1) * 3, bx = (x + off) % 6, by = y % 3, bh = hash2(Math.floor((x + off) / 6), row, s + 25);
      if (by === 2 || bx === 5) return [lerp(base, C("#8a8274"), 0.45), -0.12 + (n - 0.5) * 0.1];
      return [base, (bh - 0.5) * 0.22 + (bx === 0 && by === 0 ? 0.08 : 0) + (bh < 0.06 ? -0.2 : 0) + (n - 0.5) * 0.14];
    }
    case "stone": {
      const row = Math.floor(y / 6), off = (row & 1) * 6, bx = (x + off) % 12, by = y % 6, bh = hash2(Math.floor((x + off) / 12), row, s + 27);
      if (by === 5 || bx === 11) return [base, -0.3];
      return [base, (bh - 0.5) * 0.14 + (bx === 0 || by === 0 ? 0.12 : 0) + (n - 0.5) * 0.12 + (h - 0.5) * 0.05];
    }
    case "plaster": {
      if (vn(x, y, 9, s + 29) > 0.76) return wallPixel("brick", lerp(base, C("#9a5646"), 0.6), x, y, s); // flaked off
      return [base, (n - 0.5) * 0.24 + (h - 0.5) * 0.05 + (Math.abs(vn(x, y, 14, s + 31) - 0.5) < 0.01 ? -0.25 : 0)];
    }
    case "panel": {
      const ax = x % 16, ay = y % 12;
      if (ax === 0 || ay === 0) return [base, -0.34];
      return [base, 0.12 - (ay / 12) * 0.2 + (ax === 1 || ay === 1 ? 0.12 : 0) + ((ax === 2 || ax === 14) && (ay === 2 || ay === 10) ? 0.25 : 0) + (n - 0.5) * 0.1];
    }
    default: { // corrugated metal cladding
      const ax = x % 4; let k = ax === 0 ? 0.2 : ax === 1 ? 0.05 : ax === 2 ? -0.08 : -0.28; k += (n - 0.5) * 0.16;
      if (vn(x, y * 0.12, 5, s + 33) > 0.68) return [lerp(base, C("#8a4a2a"), 0.5), k];
      return [base, k];
    }
  }
}

// Footprint on the roof (width, height in pixels) and the model's name where it differs.
const ROOF_ART: Record<string, [number, number, string?]> = {
  ac: [28, 20], vent: [11, 14], chimney: [13, 25], stair: [24, 27], tank: [26, 44], skylight: [22, 19, "sky"], dish: [15, 18], antenna: [12, 34, "mast"],
  solar: [31, 21], garden: [25, 18], laundry: [36, 17], pipe: [62, 11],
};
/** What shines of one window, as it was painted: which pixels, and how. */
type Glass = [at: number, v: number][];
/** One window has just been painted: `mine` says which pixels in this part of the front are its own. */
function shines(S: Surf, x0: number, y0: number, w: number, h: number, to: Glass[], mine?: (x: number, y: number) => boolean) {
  const g: Glass = []; for (let y = Math.max(0, y0); y < Math.min(S.h, y0 + h); y++) for (let x = Math.max(0, x0); x < Math.min(S.w, x0 + w); x++) { const at = y * S.w + x, v = S.e.data[at]; if (v >>> 24 && (!mine || mine(x, y))) g.push([at, v]); }
  if (g.length > 12) to.push(g);
}
/** The front is finished: what is left of every window, now that signs, awnings, flowers and iron hang before them. One that is more than half hidden is left out. */
function seenPanes(S: Surf, all: Glass[]): number[] {
  const out: number[] = [];
  for (const g of all) {
    const left = g.filter(([at, v]) => S.e.data[at] === v); if (left.length < g.length * 0.5 || left.length <= 12) continue;
    let a = 1e9, b = 1e9, c = 0, d = 0; for (const [at] of left) { const x = at % S.w, y = (at / S.w) | 0; a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); }
    if (c - a > 14 || d - b >= PANE_ROWS) continue; const rows = new Array<number>(PANE_ROWS).fill(0); for (const [at] of left) rows[((at / S.w) | 0) - b] |= 1 << (at % S.w - a);
    out.push(a, b, c - a + 1, d - b + 1, 0, ...rows);
  }
  return out;
}
function paintBuilding(b: Building): Art {
  const hit = artCache.get(b);
  if (hit) { artCache.delete(b); artCache.set(b, hit); return hit; }
  if (artCache.size >= HOUSES) artCache.delete(artCache.keys().next().value!);
  const w = b.w * TILE, h = b.h * TILE, wallH = b.wall * TILE, roofH = h - wallH;
  const S = new Surf(w, h), r = new Rng(b.seed ^ 0x2b9a), look = lookOf(b, new Rng(b.seed)), s = b.seed % 100000;
  const front = frontOf(b), glass: Glass[] = [];
  const pitched = look.rmat === "tile" || look.rmat === "slate";

  // Roof surface.
  for (let y = 0; y < roofH; y++) for (let x = 0; x < w; x++) {
    const [c, k0] = roofPixel(look.rmat, look.roof, x, y, roofH, s);
    let k = k0 + (1 - (x / w + y / roofH) / 2) * 0.08 - 0.04;
    if (!pitched) { if (y < 7) k -= (7 - y) * 0.045; if (x < 5) k -= (5 - x) * 0.04; } // the parapet's shadow
    S.p.data[y * w + x] = tpack(c, dq(k, x, y));
  }
  if (!pitched) { // parapet with coping stones
    const cap = tone(look.wall, 0.1);
    for (let x = 0; x < w; x++) for (let y = 0; y < 3; y++) { const j = x % 9 === 0; S.put(x, y, tone(cap, j ? -0.3 : y === 0 ? 0.32 : y === 1 ? 0.12 : -0.2)); S.put(x, roofH - 3 + y, tone(cap, j ? -0.3 : y === 0 ? 0.2 : y === 1 ? 0.04 : -0.3)); }
    for (let y = 0; y < roofH; y++) for (let x = 0; x < 3; x++) { const j = y % 9 === 0; S.put(x, y, tone(cap, j ? -0.3 : x === 0 ? 0.3 : x === 1 ? 0.12 : -0.18)); S.put(w - 3 + x, y, tone(cap, j ? -0.35 : x === 0 ? 0.06 : x === 1 ? -0.12 : -0.42)); }
    S.hl(3, 3, w - 6, tone(look.wall, -0.15)); S.hl(3, 4, w - 6, tone(look.wall, -0.35)); // inner face of the far parapet
  } else { // eaves: a rim of tiles and a gutter
    for (let x = 0; x < w; x++) { S.put(x, 0, tone(look.roof, 0.28)); S.put(x, roofH - 2, tone(look.roof, -0.1)); S.put(x, roofH - 1, C("#2a2a32")); }
    for (let y = 0; y < roofH; y++) { S.dim(0, y, 0.2); S.dim(w - 1, y, -0.4); }
  }

  // Rooftop furniture, placed without overlap.
  const used: number[][] = [];
  const spot = (bw: number, bh: number) => {
    for (let t = 0; t < 14; t++) {
      const x = 6 + r.int(Math.max(1, w - bw - 12)), y = 8 + r.int(Math.max(1, roofH - bh - 14));
      if (x + bw > w - 4 || y + bh > roofH - 4) continue;
      if (used.some((u) => x < u[0] + u[2] + 3 && x + bw + 3 > u[0] && y < u[1] + u[3] + 3 && y + bh + 3 > u[1])) continue;
      used.push([x, y, bw, bh]); return [x, y];
    }
    return null;
  };
  const metal = C("#8a909c"), dark = C("#2a2d38");
  const items = Math.min(9, Math.max(1, Math.floor((w * roofH) / 2200)));
  const pool: string[] = pitched ? ["chimney", "chimney", "dish", "skylight", "antenna"]
    : b.district === District.Neon ? ["ac", "ac", "billboard", "dish", "vent", "antenna", "pipe", "ac"]
    : b.district === District.Market ? ["ac", "garden", "laundry", "tank", "vent", "stair", "chimney"]
    : b.district === District.Park ? ["garden", "garden", "solar", "skylight", "chimney"]
    : b.district === District.Spillway ? ["vent", "pipe", "tank", "ac", "stair"]
    : ["tank", "vent", "pipe", "stair", "ac"];
  if (look.rmat === "saw") pool.splice(0, pool.length, "vent", "tank");
  const lamps: { x: number; y: number; c: RGB }[] = [];
  for (let n = 0; n < items; n++) {
    const kind = pool[r.int(pool.length)];
    // Blender-made furniture (art/street/roof.py); the drawings below stand in when the atlas did not load.
    const foot = ROOF_ART[kind];
    if (foot) {
      let v = r.int(6), bw = foot[0];
      if (kind === "chimney" && pitched) v = r.chance(0.7) ? 0 : 2;
      if (kind === "pipe") { v = w >= 84 ? r.int(2) : 1; bw = v ? 38 : 62; }
      const art = roofArt(foot[2] ?? kind, v);
      if (art) {
        if (bw > w - 12 || foot[1] > roofH - 12) continue;
        const p = spot(bw, foot[1]); if (!p) continue;
        S.stamp(art, p[0] + (bw >> 1), p[1] + foot[1] - 1);
        if (kind === "stair") lamps.push({ x: p[0] + (bw >> 1) + 1, y: p[1] + foot[1] - 10, c: C("#ffe0a0") });
        if (kind === "antenna") lamps.push({ x: p[0] + (bw >> 1), y: p[1] + 2, c: C("#ff3a3a") });
        continue;
      }
    }
    if (kind === "ac") { const p = spot(16, 14); if (!p) continue; const [x, y] = p; S.box(x, y, 16, 9, 5, metal); for (let a = 0; a < 6; a++) { const ang = a * 1.05; S.line(x + 8, y + 4, x + 8 + Math.round(Math.cos(ang) * 3), y + 4 + Math.round(Math.sin(ang) * 2), dark); } S.put(x + 8, y + 4, C("#d0d4dc")); for (let i = 1; i < 15; i += 2) S.vl(x + i, y + 10, 3, tone(metal, -0.4)); }
    else if (kind === "vent") { const p = spot(10, 10); if (!p) continue; const [x, y] = p; S.cyl(x + 4, y, 3, 4, metal); S.put(x + 4, y + 3, dark); S.put(x + 3, y + 3, dark); S.put(x + 5, y + 3, dark); }
    else if (kind === "chimney") { const p = spot(8, 16); if (!p) continue; const [x, y] = p; S.box(x, y, 7, 5, 9, pitched ? C("#8a4a3a") : look.wall); S.rect(x + 1, y + 1, 5, 3, C("#141018")); for (let i = 0; i < 7; i++) S.put(x + i, y + 7, tone(C("#8a4a3a"), -0.2 - (i % 3) * 0.1)); }
    else if (kind === "stair") { const p = spot(20, 22); if (!p) continue; const [x, y] = p; S.box(x, y, 18, 8, 12, tone(look.wall, -0.05)); S.rect(x + 7, y + 11, 6, 9, C("#1e2230")); S.vl(x + 7, y + 11, 9, C("#3a4058")); S.glow(x + 10, y + 9, C("#ffe0a0")); lamps.push({ x: x + 10, y: y + 9, c: C("#ffe0a0") }); }
    else if (kind === "tank") { const p = spot(20, 30); if (!p) continue; const [x, y] = p; for (const lx of [x + 3, x + 15]) { S.vl(lx, y + 16, 10, C("#2a2420")); S.vl(lx + 1, y + 16, 10, C("#4a3a30")); } S.line(x + 3, y + 25, x + 15, y + 18, C("#2a2420")); S.cyl(x + 9, y + 3, 8, 12, C("#7a5a44")); for (let i = -7; i <= 7; i += 3) S.vl(x + 9 + i, y + 8, 11, tone(C("#7a5a44"), -0.3)); S.hl(x + 1, y + 11, 17, C("#3a3a44")); S.hl(x + 1, y + 16, 17, C("#3a3a44")); for (let j = 0; j < 5; j++) S.hl(x + 9 - (5 - j) * 2, y + j - 1, (5 - j) * 4, tone(C("#5a4a40"), 0.2 - j * 0.08)); }
    else if (kind === "skylight") { const p = spot(18, 14); if (!p) continue; const [x, y] = p; S.box(x, y, 16, 9, 2, C("#3a3e4a")); const lit = r.chance(0.5); for (let j = 1; j < 9; j++) for (let i = 1; i < 15; i++) { const g = lit ? tone(C("#ffd8a0"), 0.1 - j * 0.04) : tone(C("#2c4a64"), (i - j) % 7 === 0 ? 0.35 : -0.05 - j * 0.03); if (lit) S.glow(x + i, y + j, g, 0.8); else S.put(x + i, y + j, g); } S.vl(x + 8, y, 9, C("#2a2d38")); if (lit) lamps.push({ x: x + 8, y: y + 4, c: C("#ffd8a0") }); }
    else if (kind === "dish") { const p = spot(12, 12); if (!p) continue; const [x, y] = p; S.vl(x + 6, y + 5, 6, dark); for (let j = -4; j <= 4; j++) for (let i = -5; i <= 5; i++) if ((i * i) / 25 + (j * j) / 16 <= 1) S.put(x + 6 + i, y + 5 + j, tone(C("#c8ccd4"), dq(0.1 - (i + j) * 0.05, i, j))); S.put(x + 6, y + 5, dark); S.dim(x + 9, y + 11, -0.3); }
    else if (kind === "antenna") { const p = spot(8, 26); if (!p) continue; const [x, y] = p; S.vl(x + 3, y, 24, C("#3a3e4a")); S.vl(x + 4, y + 2, 22, C("#6a707c")); for (let k = 0; k < 3; k++) S.hl(x, y + 5 + k * 5, 8, C("#4a4e5a")); S.glow(x + 3, y - 1, C("#ff3a3a")); lamps.push({ x: x + 3, y: y - 1, c: C("#ff3a3a") }); S.line(x + 5, y + 24, x + 9, y + 25, C("#1a1a22"), 0.5); }
    else if (kind === "solar") { const p = spot(26, 14); if (!p) continue; const [x, y] = p; for (let k = 0; k < 3; k++) { S.box(x + k * 9, y, 8, 10, 2, C("#1e3050")); for (let j = 1; j < 10; j += 3) S.hl(x + k * 9, y + j, 8, C("#3a5a8a")); S.vl(x + k * 9 + 4, y, 10, C("#2a4066")); S.put(x + k * 9 + 1, y + 1, C("#9ac0ff")); } }
    else if (kind === "garden") { const p = spot(22, 14); if (!p) continue; const [x, y] = p; S.box(x, y, 20, 8, 4, C("#6a4a34")); for (let k = 0; k < 9; k++) { const gx = x + 2 + r.int(16), gy = y + 1 + r.int(6), rr = 1 + r.int(2); for (let j = -rr; j <= rr; j++) for (let i = -rr - 1; i <= rr + 1; i++) if (i * i + j * j * 2 <= rr * rr + 2) S.put(gx + i, gy + j - 1, tone(C(r.pick(["#4f7a4a", "#6a9a55", "#3f6a45"])), dq(0.15 - (i + j) * 0.12, gx + i, gy + j))); if (r.chance(0.3)) S.put(gx, gy - 2, FLOWERS[r.int(4)]); } }
    else if (kind === "laundry") { const p = spot(30, 12); if (!p) continue; const [x, y] = p; S.vl(x, y, 10, dark); S.vl(x + 29, y, 10, dark); for (let i = 1; i < 29; i++) { const sag = Math.round(Math.sin((i / 29) * Math.PI) * 2); S.put(x + i, y + 1 + sag, C("#20202a")); if (i % 5 === 2 && i < 27) { const cc = C(r.pick(["#e8e0d0", "#c84a4a", "#4a7ac8", "#e8c84a", "#5a9a6a"])); S.rect(x + i, y + 2 + sag, 3, 4 + r.int(2), tone(cc, -0.05)); S.vl(x + i + 2, y + 2 + sag, 4, tone(cc, -0.3)); S.shade(x + i + 2, y + 7 + sag, 3, 2, -0.25); } } }
    else if (kind === "pipe") { const p = spot(Math.min(60, w - 20), 6); if (!p) continue; const [x, y] = p, len = Math.min(60, w - 20); for (let i = 0; i < len; i++) { S.put(x + i, y, tone(metal, -0.05)); S.put(x + i, y + 1, tone(metal, -0.25)); S.put(x + i, y + 2, tone(metal, -0.5)); S.dim(x + i + 1, y + 3, -0.3); S.dim(x + i + 2, y + 4, -0.2); if (i % 14 === 0) S.rect(x + i, y - 1, 2, 5, tone(metal, -0.5)); } }
    else if (kind === "billboard") { const p = spot(Math.min(48, w - 16), 22); if (!p) continue; const [x, y] = p, bw = Math.min(48, w - 16); for (const lx of [x + 6, x + bw - 7]) S.vl(lx, y + 14, 8, dark); S.box(x, y, bw, 2, 14, C("#20202c")); const col = look.sign[r.int(look.sign.length)], word = SIGN_WORDS[r.int(SIGN_WORDS.length)], tw = textWidth(word); for (let j = 4; j < 15; j++) for (let i = 2; i < bw - 2; i++) S.glow(x + i, y + j, tone(lerp(C("#14101c"), col, 0.35), (j % 2) * -0.1), 0.55); const tp = new Pix(tw, 5); text(tp, word, 0, 0, "#ffffff"); for (let j = 0; j < 5; j++) for (let i = 0; i < tw; i++) if (tp.data[j * tw + i] >>> 24) S.glow(x + Math.floor((bw - tw) / 2) + i, y + 7 + j, lerp(col, C("#ffffff"), 0.5)); lamps.push({ x: x + bw / 2, y: y + 9, c: col }); }
  }
  // Cables slung between the taller things on the roof.
  if (used.length >= 2 && !pitched) for (let k = 0; k < Math.min(2, used.length - 1); k++) { const a = used[k], c2 = used[k + 1]; const x0 = a[0] + a[2] / 2, y0 = a[1] + 2, x1 = c2[0] + c2[2] / 2, y1 = c2[1] + 2, n = Math.max(4, Math.abs(x1 - x0)); for (let i = 0; i <= n; i++) { const t = i / n; S.put(x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + Math.sin(t * Math.PI) * 4, C("#12121a"), 0.8); } }
  if (b.district === District.Neon && !pitched) { const col = look.sign[r.int(look.sign.length)]; for (let x = 3; x < w - 3; x++) S.glow(x, roofH - 2, col, 0.9); }

  // Facade.
  const wy = roofH, floors = Math.max(0, b.wall - 1), gy = h - TILE;
  for (let y = wy; y < h; y++) for (let x = 0; x < w; x++) {
    const [c, k0] = wallPixel(look.mat, look.wall, x, y, s);
    let k = k0 - 0.06;
    if (y - wy < 6) k -= (6 - (y - wy)) * 0.05; // under the cornice
    if (h - y < 8) k -= (8 - (h - y)) * 0.03;
    if (x < 2) k += 0.06; if (x > w - 3) k -= 0.2;
    S.p.data[y * w + x] = tpack(c, dq(k, x, y));
  }
  // Grime streaks running down from the roof.
  for (let x = 2; x < w - 2; x++) if (hash2(x, 7, s + 41) > 0.9) { const len = 6 + Math.floor(hash2(x, 9, s) * wallH * 0.6); for (let j = 0; j < len; j++) S.dim(x, wy + 3 + j, -0.1 * (1 - j / len)); }
  // Cornice.
  const cor = frontArt("cor"), kit = !!cor;
  if (cor && !pitched) for (let x = 6; x < w + 6; x += 12) S.front(cor, x, wy + 3, look.trim, look.trim);
  else if (!pitched) { const cc = tone(look.trim, -0.1); S.hl(0, wy, w, tone(cc, 0.3)); S.hl(0, wy + 1, w, tone(cc, 0.05)); S.hl(0, wy + 2, w, tone(cc, -0.4)); for (let x = 0; x < w; x += 6) S.put(x + 2, wy + 2, tone(cc, -0.1)); }
  else { S.hl(0, wy, w, C("#1a1a22")); S.shade(0, wy + 1, w, 2, -0.3); }
  // Upper floors.
  const shutters = kit && look.mat !== "panel" && (b.district === District.Market || b.district === District.Park) && r.chance(0.4), shutCol = tone(C(r.pick(["#4a8a72", "#5a7ab0", "#a85a4a", "#8a9a5a"])), 0.1);
  const pitch = look.mat === "panel" ? 12 : shutters ? 20 : b.district === District.TrainYard ? 18 : 14, ww = look.mat === "panel" ? 9 : 7;
  const cols = Math.max(1, Math.floor((w - 8) / pitch)), mx = Math.floor((w - (cols * pitch - (pitch - ww))) / 2);
  const litP = b.district === District.Neon ? 0.6 : b.district === District.Market ? 0.5 : 0.42;
  for (let f = 0; f < floors; f++) {
    const fy = wy + 4 + f * TILE;
    if (f > 0) { const up = kit ? 1 : 0; S.hl(0, fy - 3 + up, w, tone(look.wall, 0.16)); S.hl(0, fy - 2 + up, w, tone(look.wall, -0.3)); }
    for (let ci = 0; ci < cols; ci++) {
      const x = mx + ci * pitch, lit = r.chance(litP), gl = r.pick(look.glass), scene = r.int(8), gh = 9;
      const win = frontArt(look.mat === "panel" ? "pan" : "win", lit ? [2, 2, 3, 4, 5, 6, 7, 2][scene] : scene & 1);
      if (win) {
        const cx = x + (ww >> 1) + 1, sy = fy + gh + 1, shut = shutters ? frontArt("shut") : null, flowers = look.mat !== "panel" && (b.district === District.Market || b.district === District.Park) && r.chance(0.25), ac = !flowers && r.chance(0.12);
        if (shut) S.front(shut, cx, sy, shutCol, gl);
        S.front(win, cx, sy, look.trim, gl); if (lit) shines(S, cx - win.ax, sy - win.ay, win.w, win.h, glass, (px, py) => (win.glow?.[(py - sy + win.ay) * win.w + px - cx + win.ax] ?? 0) >>> 24 > 0);
        const extra = flowers ? frontArt("box", r.int(3)) : ac ? frontArt("ac") : null;
        if (extra) S.front(extra, cx, sy + 1, C("#c8ccd4"), gl);
        continue;
      }
      S.rect(x - 1, fy - 1, ww + 2, gh + 2, tone(look.trim, -0.45)); // frame
      if (look.mat === "brick") for (let i = -1; i <= ww; i++) S.put(x + i, fy - 2, tone(look.trim, i % 2 ? -0.2 : -0.05)); // soldier course
      for (let j = 0; j < gh; j++) for (let i = 0; i < ww; i++) {
        let g: RGB;
        if (lit) {
          g = tone(gl, 0.12 - j * 0.035);
          if (scene === 0 && (i === 0 || i === ww - 1)) g = tone(C(r.pick(["#a84a4a", "#4a6aa8", "#c8a04a"])), -0.1 - (j % 2) * 0.1);
          if (scene === 1 && j % 2 === 1) g = tone(gl, -0.35);
          if (scene === 2 && j > gh - 4 && i < 4 && (i + j) % 3 !== 0) g = tone(C("#3f6a45"), -0.2 + (j === gh - 4 ? 0.2 : 0));
          if (scene === 3 && ((j > 3 && i > 1 && i < ww - 2) || (j > 1 && j < 4 && i > 2 && i < ww - 3))) g = tone(gl, -0.62);
          if (scene === 4) g = tone(C("#7ab0ff"), 0.05 - j * 0.03);
          if (j === 0 || i === 0) g = tone(g, -0.25);
          S.glow(x + i, fy + j, g, scene === 3 ? 0.6 : 0.85);
        } else {
          g = tone(C("#1c2236"), -0.05 + ((i - j + 20) % 6 === 0 && j < gh - 2 ? 0.28 : 0));
          if (j === 0 || i === 0) g = tone(g, -0.35);
          if (scene === 0 && (i === 0 || i === ww - 1)) g = tone(C("#4a3a40"), -0.2);
          S.put(x + i, fy + j, g);
        }
      }
      if (lit) shines(S, x, fy, ww, gh, glass);
      if (look.mat !== "panel") { S.hl(x - 2, fy + gh + 1, ww + 4, tone(look.trim, 0.25)); S.hl(x - 1, fy + gh + 2, ww + 2, tone(look.wall, -0.4)); } // sill
      if ((b.district === District.Market || b.district === District.Park) && r.chance(0.25)) { S.rect(x - 1, fy + gh + 1, ww + 2, 2, C("#6a4a34")); for (let i = 0; i < ww + 2; i += 2) S.put(x - 1 + i, fy + gh, FLOWERS[(i + f) % 4]); for (let i = 0; i < ww + 2; i++) if (i % 2) S.put(x - 1 + i, fy + gh, C("#4f7a4a")); }
      else if (r.chance(0.12) && fy + gh + 8 < gy) { S.box(x, fy + gh + 2, ww, 2, 4, C("#b8bcc4"), true); }
      if (b.district === District.Market && look.mat !== "panel" && r.chance(0.3)) for (const sx of [x - 4, x + ww + 1]) for (let j = 0; j < gh + 1; j++) for (let i = 0; i < 3; i++) S.put(sx + i, fy - 1 + j, tone(C("#3a6a5a"), j % 2 ? -0.25 : 0.05 - i * 0.05));
    }
  }
  // Fire escape.
  if (floors >= 2 && look.mat === "brick" && r.chance(0.55)) {
    const fx = 3 + r.int(Math.max(1, w - 30)), fw = 26, iron = C("#262a36"), esc = frontArt("esc");
    if (esc) for (let f = front.kind === "shop" ? 0 : 1; f < floors - (front.kind === "shop" ? 1 : 0); f++) S.front(esc, fx + 14, wy + 4 + f * TILE + 11, C("#4a5268"), look.trim);
    else for (let f = 1; f < floors; f++) {
      const py = wy + 4 + f * TILE + 9;
      for (let i = 0; i < fw; i++) { S.dim(fx + i + 2, py + 2, -0.35); S.dim(fx + i + 2, py + 3, -0.2); S.put(fx + i, py, tone(iron, i % 2 ? 0.2 : 0)); S.put(fx + i, py + 1, tone(iron, -0.3)); S.put(fx + i, py - 5, iron); if (i % 3 === 0) { S.vl(fx + i, py - 5, 5, iron); S.dim(fx + i + 1, py - 3, -0.2); } }
      for (let i = 0; i < 12; i++) { S.put(fx + 4 + i, py - 1 - Math.round(i * 1.1), tone(iron, 0.1)); S.dim(fx + 5 + i, py - Math.round(i * 1.1) + 1, -0.25); }
    }
    for (let j = 0; j < 8; j += 2) S.hl(fx + fw - 5, gy - 8 + j, 4, iron);
  }
  // Drainpipe.
  const pipe = frontArt("pipe");
  if (pipe) { if (r.chance(0.7)) { const px = r.chance(0.5) ? 2 : w - 3; for (let y = wy + 10; y < h + 4; y += 12) S.front(pipe, px, y, C("#8a92a4"), look.trim); } }
  else if (r.chance(0.7)) { const px = r.chance(0.5) ? 1 : w - 4; for (let y = wy; y < h - 1; y++) { S.put(px, y, tone(C("#5a5e6a"), 0.2)); S.put(px + 1, y, tone(C("#5a5e6a"), -0.2)); S.dim(px + 2, y, -0.3); if ((y - wy) % 12 === 4) S.hl(px - 1, y, 4, C("#2a2d38")); } }
  // Ivy in the park.
  if (b.district === District.Park && r.chance(0.6)) for (let y = wy + 2; y < h; y++) for (let x = 0; x < w; x++) { const v = vn(x, y, 6, s + 51), reach = vn(x, 0, 23, s + 53) * wallH * 1.3; if (v > 0.56 && h - y < reach) S.put(x, y, tone(C("#3f6a45"), dq((v - 0.6) * 1.4 + (hash2(x, y, s) > 0.8 ? 0.2 : 0) - 0.1, x, y))); }

  // Ground floor.
  const L = LOOKS[b.district] ?? LOOKS[District.Market];
  if (front.kind === "shop" || front.kind === "neon") {
    const gl = look.glass[0], sdoor = frontArt("sdoor"), n = Math.floor((w - 24) / 24);
    const sx = sdoor ? (w >> 1) - 7 - n * 12 : 5, sw = sdoor ? 14 + n * 24 : w - 10;
    if (sdoor) { // shop windows left and right of the door, each shop with its own range of goods
      const a = r.int(6), z = (a + 1 + r.int(5)) % 6, mid = w >> 1;
      for (let i = 0; i < n; i++) for (const q of [-1, 1]) S.front(frontArt("shop", (i + (q > 0 ? 1 : 0)) % 2 ? z : a)!, mid + q * (13 + i * 12), h - 1, look.trim, gl);
      S.front(sdoor, mid, h - 1, look.trim, gl);
    } else {
    S.rect(sx - 1, gy + 1, sw + 2, 15, tone(look.trim, -0.5));
    for (let j = 0; j < 13; j++) for (let i = 0; i < sw; i++) {
      let g = tone(gl, 0.08 - j * 0.02);
      if (j === 5 || j === 9) g = tone(gl, -0.4); // shelves
      if ((j === 4 || j === 8) && hash2(i, j, s) > 0.45) g = tone(C(["#e85a5a", "#5ae0a0", "#ffd25c", "#5a9aff", "#ffffff"][Math.floor(hash2(i, j + 1, s) * 5)]), -0.05);
      if (j > 9) g = tone(gl, -0.2);
      if ((i + 13 - j) % 17 === 0 && j < 11) g = tone(g, 0.3); // a reflection streak across the glass
      if (j < 2) g = tone(g, -0.45); // under the awning
      S.glow(sx + i, gy + 3 + j, g, 0.75);
    }
    for (let x = sx + 12; x < sx + sw - 4; x += 14) { S.vl(x, gy + 3, 13, tone(look.trim, -0.55)); S.vl(x + 1, gy + 3, 13, tone(look.trim, -0.2)); }
    const door = sx + Math.floor(sw / 2) - 4;
    S.rect(door - 1, gy + 4, 10, 12, tone(look.trim, -0.6)); for (let j = 0; j < 11; j++) for (let i = 0; i < 8; i++) S.glow(door + i, gy + 5 + j, tone(gl, -0.2 - j * 0.02 + ((i + 11 - j) % 9 === 0 ? 0.3 : 0)), 0.6); S.put(door + 6, gy + 10, look.trim);
    }
    if (front.kind === "shop") { // striped awning, lit on top, scalloped hem, shadow beneath
      const awn = look.awn[r.int(look.awn.length)], cloth = frontArt("awn");
      if (cloth) for (let x = sx - 3; x < sx + sw + 3; x++) {
        const st = Math.floor((x - sx + 3) / 4) % 2 ? awn : C("#ece0c8"), i = (x - sx + 3) % cloth.w;
        let low = 0;
        for (let j = 0; j < cloth.h; j++) {
          const v = cloth.px[j * cloth.w + i]; if (v >>> 24 < 128) continue;
          const c = unpack(v), m = (c[0] + c[1] + c[2]) / 3 / 190; S.put(x, gy - 4 + j, [st[0] * m, st[1] * m, st[2] * m]); low = j;
        }
        S.dim(x, gy - 3 + low, -0.45); S.dim(x, gy - 2 + low, -0.25);
      } else {
      for (let x = sx - 3; x < sx + sw + 3; x++) {
        const st = Math.floor((x - sx + 3) / 4) % 2 ? awn : C("#ece0c8");
        for (let j = 0; j < 6; j++) S.put(x, gy - 4 + j, tone(st, 0.18 - j * 0.07 - (x === sx - 3 ? 0 : 0)));
        if ((x - sx + 3) % 4 !== 3) S.put(x, gy + 2, tone(st, -0.3)); S.dim(x, gy + 3, -0.3);
      }
      S.hl(sx - 3, gy - 5, sw + 6, tone(awn, -0.5));
      }
    } else { const col = look.sign[r.int(look.sign.length)]; for (let x = sx - 1; x < sx + sw + 1; x++) { S.glow(x, gy + 1, col); S.glow(x, gy + 16 - 1, tone(col, -0.2), 0.7); } for (let y = gy + 1; y < h; y++) { S.glow(sx - 1, y, col); S.glow(sx + sw, y, col); } }
    if (front.sign) { // the shop's name in lit letters on a dark board
      const { x: tx, y: ty, w: tw, col } = front.sign, sc = C(col);
      S.rect(tx - 2, ty - 2, tw + 4, 13, C("#0d0f1a")); S.rect(tx - 1, ty - 1, tw + 2, 11, C("#181c2c")); S.hl(tx - 1, ty - 1, tw + 2, C("#2a3048")); S.shade(tx, ty + 11, tw + 4, 2, -0.35);
      const tp = new Pix(tw, 7); text(tp, b.sign!, 3, 1, "#ffffff");
      for (let j = 0; j < 7; j++) for (let i = 0; i < tw; i++) {
        if (tp.data[j * tw + i] >>> 24) S.glow(tx + i, ty + 1 + j, lerp(sc, C("#ffffff"), 0.3));
        else if ((tp.data[j * tw + i + 1] ?? 0) >>> 24 || (tp.data[j * tw + i - 1] ?? 0) >>> 24 || (tp.data[(j + 1) * tw + i] ?? 0) >>> 24 || (tp.data[(j - 1) * tw + i] ?? 0) >>> 24) S.put(tx + i, ty + 1 + j, tone(sc, -0.72)); // dark halo: the light pass makes the glow, the letters stay readable
      }
    }
  } else if (front.kind === "garage") {
    const gx = 6, gw = Math.min(w - 20, 40), roller = frontArt("gar", gw < 40 ? 1 : 0);
    if (roller) { S.front(roller, gx + (gw >> 1), h - 1, look.trim, look.glass[0]); if (w - gw - 14 > 12) S.front(frontArt("door", 1)!, gx + gw + 11, h - 1, look.trim, look.glass[0]); }
    else {
    S.rect(gx - 2, gy - 1, gw + 4, 17, tone(look.wall, -0.5));
    for (let j = 0; j < 15; j++) for (let i = 0; i < gw; i++) S.put(gx + i, gy + j, tone(C("#5a5e6a"), j % 3 === 0 ? 0.2 : j % 3 === 2 ? -0.3 : -0.05 - (j / 15) * 0.1));
    for (let i = 0; i < gw; i++) S.put(gx + i, gy + 15, tone(C(i % 6 < 3 ? "#e8c84a" : "#1a1a22"), -0.05));
    if (w - gw - 14 > 10) { const dx = gx + gw + 6; S.rect(dx, gy + 3, 8, 13, C("#1e2230")); S.vl(dx, gy + 3, 13, C("#3a4058")); S.hl(dx - 1, gy + 2, 10, tone(look.trim, 0.1)); }
    }
  } else {
    const look3 = r.int(3);
    for (const l of front.lamps) {
      const leaf = frontArt("door", (look3 + front.lamps.indexOf(l)) % 3);
      if (leaf) { S.front(leaf, l.x, h - 1, look.trim, look.glass[0]); continue; }
      const dx = l.x - 4;
      S.rect(dx - 1, gy + 2, 10, 14, tone(look.wall, -0.55)); S.rect(dx, gy + 3, 8, 13, C("#2a2030")); for (let j = 0; j < 13; j++) S.put(dx, gy + 3 + j, C("#3a2e40"));
      S.rect(dx + 2, gy + 5, 4, 4, tone(C("#ffd690"), -0.3)); S.put(dx + 6, gy + 10, C("#d8c27a"));
      S.hl(dx - 2, gy + 15, 12, tone(look.trim, 0.2)); // step
      S.glow(l.x, l.y, C("#fff0c0")); S.glow(l.x - 1, l.y, C("#ffd690"), 0.7); S.glow(l.x + 1, l.y, C("#ffd690"), 0.7);
    }
    if (b.district === District.Neon || b.district === District.TrainYard) for (let x = 6; x < w - 14; x += 26) { const lx = x + 12; if (front.lamps.some((l) => Math.abs(l.x - lx) < (kit ? 16 : 12))) continue; const low = frontArt("pan", r.chance(0.3) ? 4 : r.int(2)); if (low) { S.front(low, lx + 4, gy + 12, look.trim, r.pick(look.glass)); continue; } S.rect(lx, gy + 4, 9, 7, C("#1c2236")); for (let i = 0; i < 9; i += 2) S.vl(lx + i, gy + 4, 7, C("#4a4e5a")); }
  }
  // Paste-ups and tags at street level.
  const clean = kit && (front.kind === "shop" || front.kind === "neon"); // nothing pasted over the shop windows
  if (r.chance(0.4) && w > 40 && !clean) {
    const px = 4 + r.int(w - 20), py = gy + 2 + r.int(4), pc = C(r.pick(["#e8d8b0", "#c8e0f0", "#f0c8c8", "#ffe08a"]));
    for (let j = 0; j < 9; j++) for (let i = 0; i < 7; i++) if (!(j === 8 && i % 3 === 1) && !(i === 6 && j < 2)) S.put(px + i, py + j, tone(pc, -0.15 - (j / 9) * 0.15 + (hash2(i, j, s) > 0.8 ? -0.1 : 0)));
    S.rect(px + 1, py + 1, 5, 3, tone(C(r.pick(["#c84a4a", "#4a4ac8", "#2a2a2a"])), -0.1)); S.hl(px + 1, py + 5, 5, C("#3a3a3a")); S.hl(px + 1, py + 6, 3, C("#3a3a3a"));
  }
  if (r.chance(0.4) && w > 40 && !clean) {
    const word = r.pick(["AWAKE", "RAT", "NITE", "404", "MEOW", "ZZZ", "OK!"]), tw = textWidth(word), tp = new Pix(tw + 2, 7), col = C(r.pick(["#ff5cae", "#5cf0ff", "#b6ff5c", "#ffd25c", "#ff7a5c"]));
    text(tp, word, 1, 1, "#ffffff"); const gx = 3 + r.int(Math.max(1, w - tw - 8)), gyy = gy + 4 + r.int(5);
    for (let j = 0; j < 7; j++) for (let i = 0; i < tw + 2; i++) { const on = tp.data[j * (tw + 2) + i] >>> 24; if (on) { S.put(gx + i, gyy + j, tone(col, j < 3 ? 0.15 : -0.05)); if (hash2(i, j, s + 61) > 0.9) for (let d = 1; d < 3; d++) S.put(gx + i, gyy + j + d, tone(col, -0.2), 0.8); } else if (tp.data[j * (tw + 2) + i + 1] >>> 24 || tp.data[j * (tw + 2) + i - 1] >>> 24 || (tp.data[(j + 1) * (tw + 2) + i] ?? 0) >>> 24) S.put(gx + i, gyy + j, C("#14111f"), 0.85); }
  }
  void L;
  // Base contact shadow.
  S.hl(0, h - 1, w, C("#0e0f18"));
  for (const l of lamps) void l;
  const art: Art = { img: S.p, emit: S.lit ? S.e : null, panes: seenPanes(S, glass) };
  artCache.set(b, art);
  return art;
}

export function buildingArt(b: Building, lights?: SignLight[]): HTMLCanvasElement {
  if (lights) lights.push(...frontLights(b));
  return paintBuilding(b).img.canvas();
}

// --- Chunks --------------------------------------------------------------------------------------------------------
/** `rough`: the same piece at one pixel a tile, for the moment it has to be painted again. */
export type ChunkArt = { base: HTMLCanvasElement; emit: HTMLCanvasElement | null; rough: Uint32Array; /** the lit windows that begin in this piece (gfx/panes) */ panes: Int16Array };
// Painting a chunk takes a while (every pixel is shaded), so it runs as a job the renderer advances a few
// milliseconds per frame while you walk; a chunk needed right now is simply finished on the spot.
export function paintChunkArt(map: CityMap, cx: number, cy: number): ChunkArt {
  const job = chunkJob(map, cx, cy);
  let r = job.next();
  while (!r.done) r = job.next();
  return r.value;
}
export function* chunkJob(map: CityMap, cx: number, cy: number): Generator<void, ChunkArt, void> {
  const P = new Pix(CHUNK_PX, CHUNK_PX);
  const tx0 = cx * CHUNK, ty0 = cy * CHUNK, seed = map.seed | 0;
  const B = new Borders(map, tx0, ty0, CHUNK), mat = new Uint8Array(CHUNK_PX * CHUNK_PX); yield;
  for (let j = 0; j < CHUNK; j += 2) { shadeGround(P, map, tx0, ty0, B, mat, j, j + 2); yield; }
  // Road paint, worn and chipped.
  const tAt = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : map.tiles[idx(x, y)]);
  const nearV = (x: number) => map.roadsV.some((r) => Math.abs(r - x) <= 2);
  const nearH = (y: number) => map.roadsH.some((r) => Math.abs(r - y) <= 2);
  const paint = (x: number, y: number, w: number, h: number, col: RGB) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const px = x + i, py = y + j, wx = tx0 * 16 + px, wy = ty0 * 16 + py;
      if (px < 0 || py < 0 || px >= CHUNK_PX || py >= CHUNK_PX || mat[py * CHUNK_PX + px] !== T.Road || hash2(wx, wy, seed + 211) < 0.1 || vn(wx, wy, 7, seed + 213) < 0.16) continue;
      const o = unpack(P.data[py * CHUNK_PX + px]), lum = (o[0] + o[1] + o[2]) / 3 / 60;
      P.data[py * CHUNK_PX + px] = pack(tone(lerp(o, col, 0.78), (lum - 0.7) * 0.3 + (j === 0 || i === 0 ? 0.06 : 0)));
    }
  };
  for (let j = 0; j < CHUNK; j++)
    for (let i = 0; i < CHUNK; i++) {
      const x = tx0 + i, y = ty0 + j;
      if (tAt(x, y) !== T.Road) continue;
      const ox = i * TILE, oy = j * TILE, inV = nearV(x), inH = nearH(y);
      if (inV && !inH && map.roadsV.includes(x) && y % 2 === 0) paint(ox + 7, oy + 2, 2, 10, PAINT);
      if (inH && !inV && map.roadsH.includes(y) && x % 2 === 0) paint(ox + 2, oy + 7, 10, 2, PAINT);
      if (inV && !inH && (nearH(y - 1) || nearH(y + 1)) && !(nearH(y - 1) && nearH(y + 1))) for (let k = 2; k < 16; k += 8) paint(ox + k, oy + 2, 4, 12, WHITE);
      if (inH && !inV && (nearV(x - 1) || nearV(x + 1)) && !(nearV(x - 1) && nearV(x + 1))) for (let k = 2; k < 16; k += 8) paint(ox + 2, oy + k, 12, 4, WHITE);
    }
  // The streets of a drawn city (world/plan) run at any angle: their dashes and crossings are laid along the line.
  if (map.plan) for (let q = map.plan.paint, n = 0; n < q.length; n += 5) {
    const cx1 = q[n] - tx0 * TILE, cy1 = q[n + 1] - ty0 * TILE, w = q[n + 4]; if (cx1 < -w || cy1 < -w || cx1 > CHUNK_PX + w || cy1 > CHUNK_PX + w) continue;
    const a = q[n + 2] / 1000, ca = Math.cos(a), sa = Math.sin(a), stripes = q[n + 3] === 1, hl = stripes ? 6 : 5, hw = stripes ? w / 2 - 2 : 1, R = Math.ceil(Math.hypot(hl, hw)), col = stripes ? WHITE : PAINT;
    for (let y = Math.floor(cy1 - R); y <= cy1 + R; y++) for (let x = Math.floor(cx1 - R); x <= cx1 + R; x++) { const dx = x + 0.5 - cx1, dy = y + 0.5 - cy1, u = dx * ca + dy * sa, v = -dx * sa + dy * ca; if (Math.abs(u) <= hl && Math.abs(v) <= hw && (!stripes || (((v + 400) % 8) + 8) % 8 < 4)) paint(x, y, 1, 1, col); }
  }
  if (!map.dive) yield* dress(P, map, tx0, ty0, mat, B);
  if (map.baked) { yield; cliffs(P, map, tx0, ty0, mat); }
  if (map.decks) { yield; decks(P, map, tx0, ty0, mat); }
  let E: Pix | null = null; const panes: number[] = [];
  const x0 = cx * CHUNK_PX, y0 = cy * CHUNK_PX;
  for (const b of map.buildings) {
    const bx = b.x * TILE - x0, by = b.y * TILE - y0;
    if (bx >= CHUNK_PX || by >= CHUNK_PX || bx + b.w * TILE <= 0 || by + b.h * TILE <= 0) continue;
    if (!artCache.has(b)) yield;
    const art = paintBuilding(b);
    lay(P.data, CHUNK_PX, CHUNK_PX, art.img.data, art.img.w, art.img.h, bx, by);
    for (let i = 0, q = art.panes; i < q.length; i += PANE) { const x = bx + q[i], y = by + q[i + 1]; if (x >= 0 && y >= 0 && x < CHUNK_PX && y < CHUNK_PX) panes.push(x0 + x, y0 + y, q[i + 2], q[i + 3], (b.y + b.h) * TILE, ...q.slice(i + 5, i + PANE)); }
    if (art.emit) { E ??= new Pix(CHUNK_PX, CHUNK_PX); lay(E.data, CHUNK_PX, CHUNK_PX, art.emit.data, art.emit.w, art.emit.h, bx, by); }
  }
  // Trees deep in a closed wood: nobody walks behind them, so they are part of the picture.
  if (map.baked) { yield; let n = 0; for (const t of map.baked) {
    const X = t.x - x0, Y = t.y - y0; if (X < -70 || Y < -4 || X > CHUNK_PX + 70 || Y > CHUNK_PX + 110) continue;
    const s = asPainted(() => propSprite({ kind: t.kind, variant: t.variant, x: t.x, y: t.y, r: 0 })); lay(P.data, CHUNK_PX, CHUNK_PX, pixelsOf(s.img), s.img.width, s.img.height, X - s.ax, Y - s.ay); if (++n % 24 === 0) yield;
  } }
  if (readable(map)) { yield; yield* foothold(P, map, x0, y0, mat, CHUNK_PX); }
  yield; const rough = shrink(P); yield;
  return { base: P.canvas(), emit: E?.canvas() ?? null, rough, panes: Int16Array.from(panes) };
}
export function paintChunk(map: CityMap, cx: number, cy: number): HTMLCanvasElement { return paintChunkArt(map, cx, cy).base; }

/** The mean colour of every tile of a painted piece. */
function shrink(P: Pix) {
  const out = new Uint32Array(CHUNK * CHUNK);
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
    let r = 0, g = 0, b = 0;
    for (let y = 1; y < TILE; y += 2) for (let x = (y >> 1) & 1, k = (j * TILE + y) * CHUNK_PX + i * TILE + x; x < TILE; x += 2, k += 2) { const v = P.data[k]; r += v & 255; g += (v >>> 8) & 255; b += (v >>> 16) & 255; }
    const n = (TILE * TILE) / 4; out[j * CHUNK + i] = pack([r / n, g / n, b / n]);
  }
  return out;
}
/** A guess at the same for a piece nobody has painted yet, from the map alone: done in no time. */
export function roughChunk(map: CityMap, cx: number, cy: number): Uint32Array {
  const out = new Uint32Array(CHUNK * CHUNK), clear = readable(map), seed = map.seed | 0, D = map.dive ? DEEP[map.dive.floor % 5] : null;
  for (let j = 0; j < CHUNK; j++) for (let i = 0; i < CHUNK; i++) {
    const x = cx * CHUNK + i, y = cy * CHUNK + j; if (x >= MAP_W || y >= MAP_H) continue;
    const d = map.district[idx(x, y)], t = groundOf(map, idx(x, y)), own = map.tiles[idx(x, y)], wx = x * TILE + 8, wy = y * TILE + 8, big = vn(wx, wy, 90, seed + 31); let c: RGB = [12, 12, 20], k = (vn(wx, wy, 37, seed) - 0.5) * 0.12;
    if (own === T.Canopy) { c = grassOf((p) => p[d] ?? p[0], 0.2); k -= 0.3; } else if (own === T.Cliff) c = STONE_GREY;
    else switch (t) {
      case T.Road: case T.Parking: c = ROAD[d] ?? ROAD[0]; break; case T.Sidewalk: c = WALK[d] ?? WALK[0]; k -= 0.12; break; case T.Plaza: c = FLAG[d] ?? FLAG[0]; k -= 0.14; break;
      case T.Alley: c = ALLEY; break; case T.Yard: c = YARD; break; case T.Quay: c = QUAY; break; case T.Bridge: c = WOOD; break; case T.Gravel: case T.Rail: c = GRAVEL; break; case T.Grass: c = grassOf((p) => p[d] ?? p[0], big); break;
      case T.Path: c = soilOf(d, DIRT); break; case T.Water: c = map.baked ? waterOf(map, wx, wy, seed) : WATER; break; case T.Snow: case T.Ice: case T.Sand: case T.Mud: case T.Litter: case T.Soil: { const [w, q] = wildGround(t, d, wx, wy, seed, 0.5, 0); c = w; k += q * 0.5; break; }
      case T.Tunnel: c = (D ?? DEEP[0]).slab; k -= 0.1; break; case T.Chamber: c = (D ?? DEEP[0]).slab; break; case T.Grate: c = IRON; k -= 0.3; break; case T.Sewage: c = (D ?? DEEP[0]).water; break; case T.Rock: c = WALLTOP; k = 0; break;
    }
    out[j * CHUNK + i] = clear ? liftFar(pack(tone(c, k)), t) : pack(tone(c, k));
  }
  for (const b of map.buildings) {
    const x0 = b.x - cx * CHUNK, y0 = b.y - cy * CHUNK; if (x0 >= CHUNK || y0 >= CHUNK || x0 + b.w <= 0 || y0 + b.h <= 0) continue; const L = lookOf(b, new Rng(b.seed)), roof = clear ? calmFar(pack(tone(L.roof, -0.05))) : pack(tone(L.roof, -0.05)), wall = pack(tone(L.wall, -0.2));
    for (let j = Math.max(0, y0); j < Math.min(CHUNK, y0 + b.h); j++) for (let i = Math.max(0, x0); i < Math.min(CHUNK, x0 + b.w); i++) out[j * CHUNK + i] = j - y0 < b.h - b.wall ? roof : wall;
  }
  return out;
}
const STONE_GREY: RGB = C("#4a4854");

export function buildingLights(map: CityMap) {
  const out: SignLight[] = [];
  for (const b of map.buildings) for (const l of frontLights(b)) out.push({ ...l, x: l.x + b.x * TILE, y: l.y + b.y * TILE });
  return out;
}

// --- Minimap -------------------------------------------------------------------------------------------------------
export function paintMinimap(map: CityMap) {
  const canvas = document.createElement("canvas");
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const c = pen(canvas);
  const img = c.createImageData(MAP_W, MAP_H);
  const colors: Record<number, number[]> = {
    // Houses are the darkest thing on it, whatever one can walk on is at least three times as bright.
    [T.Road]: [68, 72, 92], [T.Sidewalk]: [106, 110, 130], [T.Plaza]: [142, 118, 106], [T.Grass]: [60, 104, 74], [T.Path]: [122, 104, 90],
    [T.Water]: [26, 60, 98], [T.Bridge]: [156, 126, 96], [T.Gravel]: [96, 90, 84], [T.Rail]: [112, 98, 90], [T.Building]: [17, 16, 28],
    [T.Alley]: [88, 90, 108], [T.Parking]: [78, 82, 100], [T.Quay]: [118, 126, 144], [T.Yard]: [102, 108, 122], [T.Void]: [8, 8, 14],
    [T.Tunnel]: [70, 72, 74], [T.Sewage]: [40, 56, 36], [T.Rock]: [20, 18, 24], [T.Grate]: [96, 90, 86], [T.Chamber]: [116, 112, 96],
  };
  for (let i = 0; i < map.tiles.length; i++) {
    const col = colors[map.tiles[i]] ?? [0, 0, 0];
    img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return canvas;
}

export type { Prop };

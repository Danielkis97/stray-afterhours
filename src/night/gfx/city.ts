import { hash2, Rng } from "../core/rng";
import { Pix, darken, lighten, mix, type Color } from "./pixel";
import { text, textWidth } from "./font";
import { District, MAP_H, MAP_W, T, TILE, idx, type Building, type CityMap, type Prop } from "../world/map";

export const CHUNK = 32; // tiles per chunk side
const CHUNK_PX = CHUNK * TILE;

type Pal = { roof: Color[]; wall: Color[]; trim: Color; window: Color[]; sign: Color[] };
const PAL: Record<number, Pal> = {
  [District.Market]: { roof: ["#7a4b3f", "#4f6b5b", "#6d5a4c", "#5c4a55", "#80604a", "#4d5a62"], wall: ["#8a5547", "#6e4f45", "#7d6a55", "#5f4a52", "#8c6a4e", "#5a5f62"], trim: "#d8b384", window: ["#ffd48a", "#ffb870", "#ffe6a8"], sign: ["#ff7a5c", "#ffc35c", "#ff9eb5", "#8de0c0"] },
  [District.Neon]: { roof: ["#2e3043", "#353047", "#2a3644", "#3a3448", "#272b3b", "#33394d"], wall: ["#3d3655", "#2f3a52", "#46395a", "#2c3148", "#3b4258", "#4a3a4f"], trim: "#7f86a8", window: ["#a8e6ff", "#ff9ee6", "#c4b0ff"], sign: ["#ff4fd8", "#3ff0ff", "#b6ff5c", "#ff5c7a", "#ffe45c"] },
  [District.Park]: { roof: ["#4b5a4a", "#55504a", "#4a4f5c", "#5c5446", "#465545", "#50505a"], wall: ["#6b6252", "#5a5f55", "#6f5c4c", "#57584f", "#626a58", "#5e5550"], trim: "#c9c09a", window: ["#ffe2a0", "#ffd080"], sign: ["#ffd27a"] },
  [District.Spillway]: { roof: ["#3d5a5e", "#4a5559", "#385058", "#56605a", "#3f4d58", "#5a5a52"], wall: ["#4f6366", "#5b5a58", "#446069", "#6b5a4f", "#4c5865", "#5f6b62"], trim: "#9fc2b8", window: ["#b8f0d8", "#ffe2a0", "#8fd8e8"], sign: ["#7af0d0", "#ffd27a"] },
  [District.TrainYard]: { roof: ["#5a4a40", "#4a4a50", "#5e5446", "#504040", "#46484f", "#5c5048"], wall: ["#6b5045", "#5a5050", "#73604c", "#5c4844", "#545660", "#6a5a4a"], trim: "#d0a070", window: ["#ffcf80", "#ffb060"], sign: ["#ffb066"] },
};

const tileCache = new Map<string, HTMLCanvasElement>();
function tileArt(kind: number, variant: number, district: number): HTMLCanvasElement {
  const key = `${kind}:${variant}:${district}`;
  const hit = tileCache.get(key);
  if (hit) return hit;
  const p = new Pix(TILE, TILE);
  const r = new Rng(kind * 977 + variant * 31 + district * 7 + 1);
  const speckle = (n: number, colors: Color[]) => { for (let i = 0; i < n; i++) p.set(r.int(TILE), r.int(TILE), r.pick(colors)); };
  switch (kind) {
    case T.Road:
    case T.Parking: {
      p.rect(0, 0, 16, 16, "#2b2e3b");
      speckle(26, ["#323645", "#262834", "#363a49", "#24252f"]);
      if (variant === 1) { p.line(2, 12, 7, 9, "#20212b"); p.line(7, 9, 9, 11, "#20212b"); }
      if (variant === 2) { p.ellipse(9, 8, 4, 2, "#23242e"); p.ellipse(8, 8, 2, 1, "#2a2537"); }
      if (variant === 3) { p.rect(3, 3, 10, 10, "#22242e"); p.rect(4, 4, 8, 8, "#3a3d4a"); for (let i = 5; i < 12; i += 2) p.hline(4, i, 8, "#2a2c37"); }
      break;
    }
    case T.Sidewalk: {
      const base = ["#5d6170", "#585c6b", "#62667a"][variant % 3];
      p.rect(0, 0, 16, 16, base);
      p.hline(0, 7, 16, darken(base, 0.25)); p.hline(0, 15, 16, darken(base, 0.25));
      p.vline(variant % 2 ? 7 : 11, 0, 7, darken(base, 0.25)); p.vline(variant % 2 ? 3 : 5, 8, 7, darken(base, 0.25));
      p.hline(0, 0, 16, lighten(base, 0.08)); p.hline(0, 8, 16, lighten(base, 0.08));
      speckle(8, [darken(base, 0.12), lighten(base, 0.1)]);
      if (variant === 4) { p.ellipse(8, 11, 3, 1, "#4a4e5c"); }
      break;
    }
    case T.Plaza: {
      const base = district === District.Neon ? "#4b4458" : "#6a5b55";
      // Large square flagstones on a grid. The old staggered 3 px bricks read as roof shingles from above.
      p.rect(0, 0, 16, 16, darken(base, 0.35));
      for (const [x, y] of [[0, 0], [8, 0], [0, 8], [8, 8]]) {
        const c = mix(base, r.chance(0.5) ? "#7d6a60" : "#5a4e4d", r.next() * 0.35);
        p.rect(x, y, 7, 7, c);
        p.hline(x, y, 7, lighten(c, 0.1)); p.vline(x, y, 7, lighten(c, 0.06));
        if (r.chance(0.3)) p.set(x + 2 + r.int(4), y + 2 + r.int(4), darken(c, 0.15));
      }
      break;
    }
    case T.Alley:
    case T.Yard: {
      const base = kind === T.Yard ? "#4a4e57" : "#3a3c49";
      p.rect(0, 0, 16, 16, base);
      speckle(22, [darken(base, 0.15), lighten(base, 0.06), "#34364a"]);
      if (variant === 1) p.ellipse(8, 9, 5, 2, "#2c3446");
      if (variant === 2) { p.line(1, 3, 6, 5, darken(base, 0.3)); p.line(6, 5, 10, 4, darken(base, 0.3)); }
      if (kind === T.Yard && variant === 3) p.rect(0, 7, 16, 2, "#8a7a3a");
      break;
    }
    case T.Grass: {
      const base = ["#2f4a3b", "#2c4638", "#33503f"][variant % 3];
      p.rect(0, 0, 16, 16, base);
      speckle(18, ["#3a5c47", "#28402f", "#3f6449"]);
      for (let i = 0; i < 3; i++) { const x = r.int(14), y = 3 + r.int(12); p.vline(x, y - 2, 2, "#4a7255"); p.set(x + 1, y - 1, "#4a7255"); }
      if (variant === 4) { p.set(4, 5, "#d8a0c8"); p.set(11, 10, "#f0e0a0"); p.set(7, 13, "#a0c8f0"); }
      break;
    }
    case T.Path:
    case T.Gravel: {
      const base = kind === T.Path ? "#5a4c45" : "#4b4642";
      p.rect(0, 0, 16, 16, base);
      speckle(40, [darken(base, 0.18), lighten(base, 0.12), "#625650", "#3e3835"]);
      break;
    }
    case T.Rail: {
      p.rect(0, 0, 16, 16, "#4b4642");
      speckle(30, ["#3e3835", "#5a524c"]);
      for (let x = variant % 2; x < 16; x += 5) p.rect(x, 1, 3, 14, "#4e3b31");
      p.hline(0, 3, 16, "#8b919c"); p.hline(0, 12, 16, "#8b919c"); p.hline(0, 4, 16, "#4a4e58"); p.hline(0, 13, 16, "#4a4e58");
      break;
    }
    case T.Water: {
      p.rect(0, 0, 16, 16, "#18303f");
      speckle(14, ["#1d384a", "#14293a"]);
      for (let i = 0; i < 2; i++) { const x = r.int(12), y = 2 + r.int(12); p.hline(x, y, 3 + r.int(3), "#2a5068"); }
      break;
    }
    case T.Bridge: {
      p.rect(0, 0, 16, 16, "#594a42");
      for (let y = 0; y < 16; y += 4) { p.hline(0, y, 16, "#43372f"); p.hline(0, y + 1, 16, "#6a5a4f"); }
      break;
    }
    case T.Quay: {
      p.rect(0, 0, 16, 16, "#4d5362");
      for (let y = 0; y < 16; y += 5) { p.hline(0, y, 16, "#3a3f4c"); p.vline((y * 3) % 11 + 2, y, 5, "#3a3f4c"); }
      p.hline(0, 1, 16, "#68708a");
      break;
    }
    default:
      p.rect(0, 0, 16, 16, "#151726");
  }
  const c = p.canvas();
  tileCache.set(key, c);
  return c;
}

// --- Buildings -----------------------------------------------------------
const buildingCache = new Map<Building, HTMLCanvasElement>();
export type SignLight = { x: number; y: number; color: string; r: number };
export function buildingArt(b: Building, lights?: SignLight[]): HTMLCanvasElement {
  const hit = buildingCache.get(b);
  if (hit && !lights) return hit;
  const w = b.w * TILE, h = b.h * TILE, wallH = b.wall * TILE, roofH = h - wallH;
  const p = new Pix(w, h);
  const r = new Rng(b.seed);
  const pal = PAL[b.district];
  const roof = pal.roof[b.style % pal.roof.length], wall = pal.wall[(b.style + r.int(3)) % pal.wall.length];
  // Roof slab with parapet.
  p.rect(0, 0, w, roofH, darken(roof, 0.25));
  p.rect(2, 2, w - 4, roofH - 3, roof);
  for (let i = 0; i < (w * roofH) / 9; i++) p.set(2 + r.int(w - 4), 2 + r.int(roofH - 3), r.chance(0.5) ? lighten(roof, 0.06) : darken(roof, 0.08));
  p.hline(0, 0, w, lighten(roof, 0.25)); p.vline(0, 0, roofH, lighten(roof, 0.15)); p.vline(w - 1, 0, roofH, darken(roof, 0.4));
  p.hline(2, 2, w - 4, darken(roof, 0.35)); p.vline(2, 2, roofH - 3, darken(roof, 0.25));
  const tiled = b.district === District.Market && b.style % 3 === 1;
  if (tiled) for (let y = 4; y < roofH - 2; y += 3) p.hline(3, y, w - 6, darken(roof, 0.2));
  // Roof furniture.
  const furniture = Math.max(1, Math.floor((b.w * (b.h - b.wall)) / 22));
  for (let n = 0; n < furniture; n++) {
    const kind = r.int(7), fx = 5 + r.int(Math.max(1, w - 26)), fy = 5 + r.int(Math.max(1, roofH - 22));
    if (kind === 0 || kind === 1) { // AC unit with fan
      p.rect(fx, fy, 16, 13, "#20232f"); p.rect(fx + 1, fy, 14, 11, "#8a909c"); p.rect(fx + 1, fy, 14, 2, "#b4b8bf");
      p.disc(fx + 8, fy + 6, 4, "#3a3e4a"); p.line(fx + 5, fy + 6, fx + 11, fy + 6, "#6a707c"); p.line(fx + 8, fy + 3, fx + 8, fy + 9, "#6a707c");
    } else if (kind === 2) { // skylight
      p.rect(fx, fy, 18, 12, "#1c2232"); p.rect(fx + 1, fy + 1, 16, 10, "#2c4a64"); p.line(fx + 2, fy + 9, fx + 9, fy + 2, "#5d86a8"); p.vline(fx + 9, fy + 1, 10, "#1c2232");
    } else if (kind === 3 && roofH > 40) { // water tower
      p.rect(fx + 3, fy + 12, 2, 8, "#2a2420"); p.rect(fx + 13, fy + 12, 2, 8, "#2a2420");
      p.ellipse(fx + 9, fy + 9, 9, 9, "#3b2d26"); p.ellipse(fx + 9, fy + 8, 8, 8, "#6e5140"); p.ellipse(fx + 9, fy + 4, 7, 3, "#8a6750"); p.vline(fx + 5, fy + 6, 8, "#5a4234"); p.vline(fx + 12, fy + 6, 8, "#5a4234");
    } else if (kind === 4) { // vents
      for (let i = 0; i < 3; i++) { p.disc(fx + i * 6 + 3, fy + 4, 2, "#2a2d38"); p.disc(fx + i * 6 + 3, fy + 3, 2, "#7d828e"); p.set(fx + i * 6 + 3, fy + 3, "#2a2d38"); }
    } else if (kind === 5) { // solar panels
      for (let i = 0; i < 3; i++) { p.rect(fx + i * 7, fy, 6, 10, "#1b2a44"); p.hline(fx + i * 7, fy + 5, 6, "#3a5a88"); p.vline(fx + i * 7 + 3, fy, 10, "#2a3f66"); }
    } else { // rooftop garden or tarp
      if (b.district === District.Market) { p.rect(fx, fy, 14, 10, "#4a3a2c"); for (let i = 0; i < 6; i++) p.disc(fx + 2 + r.int(10), fy + 2 + r.int(6), 2, r.pick(["#4f7a4a", "#6a9a55", "#3f6a45"])); }
      else { p.rect(fx, fy, 14, 9, "#2e3448"); p.line(fx, fy, fx + 13, fy + 8, "#4a5470"); }
    }
  }
  if (b.district === District.Neon && r.chance(0.5)) { // rooftop billboard frame
    const bx = 4 + r.int(Math.max(1, w - 40)); p.rect(bx, roofH - 18, 34, 12, "#151826"); p.rect(bx + 1, roofH - 17, 32, 9, r.pick(pal.sign)); p.rect(bx + 3, roofH - 15, 28, 5, darken(r.pick(pal.sign), 0.5));
  }
  // Facade.
  const wy = roofH;
  p.rect(0, wy, w, wallH, wall);
  const brick = b.style % 2 === 0;
  if (brick) for (let y = wy + 2; y < h; y += 3) { p.hline(0, y, w, darken(wall, 0.15)); for (let x = (y % 6 ? 0 : 3); x < w; x += 6) p.set(x, y + 1, darken(wall, 0.15)); }
  else for (let x = 8; x < w; x += 16) p.vline(x, wy, wallH, darken(wall, 0.12));
  p.hline(0, wy, w, darken(roof, 0.5)); p.hline(0, wy + 1, w, lighten(wall, 0.25)); p.hline(0, wy + 2, w, pal.trim);
  p.vline(0, wy, wallH, darken(wall, 0.2)); p.vline(w - 1, wy, wallH, darken(wall, 0.45));
  // Upper floors: windows.
  const floors = Math.max(0, b.wall - 1);
  for (let f = 0; f < floors; f++) {
    const fy = wy + 5 + f * TILE;
    for (let x = 4; x < w - 8; x += 10) {
      const lit = r.chance(0.45);
      const glass = lit ? r.pick(pal.window) : "#1b2233";
      p.rect(x - 1, fy - 1, 8, 10, darken(wall, 0.45)); p.rect(x, fy, 6, 8, glass);
      if (lit) { p.rect(x, fy, 6, 2, lighten(glass, 0.3)); if (r.chance(0.4)) p.rect(x + (r.chance(0.5) ? 0 : 3), fy + 2, 3, 6, darken(glass, 0.25)); }
      else p.set(x + 1, fy + 1, "#3a4866");
      p.hline(x - 1, fy + 9, 8, lighten(wall, 0.2));
    }
  }
  // Fire escape on taller brick buildings.
  if (floors >= 2 && r.chance(0.45)) {
    const fx = 3 + r.int(Math.max(1, w - 24));
    for (let f = 0; f < floors; f++) { const fy = wy + 13 + f * TILE; p.rect(fx, fy, 20, 2, "#22252f"); p.line(fx + 2, fy, fx + 16, fy - 12, "#3a3e4a"); for (let x = fx; x < fx + 20; x += 3) p.vline(x, fy - 4, 4, "#2a2d38"); }
  }
  // Ground floor: shop front or doors.
  const gy = h - TILE;
  const shop = (b.district === District.Market || b.district === District.Neon || r.chance(0.3)) && w >= 48;
  if (shop) {
    const sx = 6, sw = w - 12;
    p.rect(sx - 1, gy + 1, sw + 2, 15, darken(wall, 0.5));
    p.rect(sx, gy + 2, sw, 14, r.pick(pal.window));
    for (let x = sx + 10; x < sx + sw; x += 12) p.vline(x, gy + 2, 14, darken(wall, 0.4));
    p.rect(sx, gy + 9, sw, 1, "#00000033");
    const door = sx + Math.floor(sw / 2) - 4; p.rect(door, gy + 4, 8, 12, "#1e2230"); p.rect(door + 1, gy + 5, 6, 10, "#2c3448"); p.set(door + 5, gy + 10, pal.trim);
    // Striped awning.
    const awn = r.pick(pal.sign);
    for (let x = sx - 2; x < sx + sw + 2; x++) { const c = Math.floor((x - sx) / 4) % 2 ? awn : "#e8dcc4"; p.vline(x, gy - 4, 5, c); p.set(x, gy + 1, darken(c, 0.35)); }
    p.hline(sx - 2, gy - 5, sw + 4, darken(awn, 0.4));
    // Sign board above the awning.
    if (b.sign) {
      const tw = textWidth(b.sign) + 6, tx = Math.max(2, Math.floor((w - tw) / 2)), ty = gy - 15;
      const sc = r.pick(pal.sign);
      p.rect(tx - 1, ty - 1, tw + 2, 11, "#0d0f1a"); p.rect(tx, ty, tw, 9, "#161a2a");
      text(p, b.sign, tx + 3, ty + 2, sc);
      lights?.push({ x: tx + tw / 2, y: ty + 4, color: sc, r: 44 });
    }
    lights?.push({ x: w / 2, y: gy + 10, color: pal.window[0], r: 40 });
  } else {
    for (let x = 6; x < w - 10; x += 22) { p.rect(x, gy + 3, 9, 13, darken(wall, 0.55)); p.rect(x + 1, gy + 4, 7, 12, "#2a2f3e"); p.hline(x - 1, gy + 2, 11, lighten(wall, 0.2)); }
    if (r.chance(0.5)) { p.rect(w - 26, gy + 4, 18, 12, "#3d404c"); for (let y = gy + 5; y < gy + 16; y += 2) p.hline(w - 25, y, 16, "#555a68"); }
  }
  // Graffiti tag.
  if (r.chance(0.35) && w > 40) {
    const gx = 4 + r.int(w - 36), gyy = h - 12, c = r.pick(["#ff5cae", "#5cf0ff", "#b6ff5c", "#ffd25c", "#ff7a5c"]);
    for (let i = 0; i < 26; i += 2) p.line(gx + i, gyy + Math.round(Math.sin(i * 0.9) * 3), gx + i + 2, gyy + Math.round(Math.sin((i + 2) * 0.9) * 3), c);
  }
  // Base shadow line.
  p.hline(0, h - 1, w, "#11131d");
  const canvas = p.canvas();
  buildingCache.set(b, canvas);
  return canvas;
}

// --- Chunks ----------------------------------------------------------------
export function paintChunk(map: CityMap, cx: number, cy: number): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = CHUNK_PX;
  canvas.height = CHUNK_PX;
  const c = canvas.getContext("2d")!;
  c.imageSmoothingEnabled = false;
  const tx0 = cx * CHUNK, ty0 = cy * CHUNK;
  const tAt = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : map.tiles[idx(x, y)]);
  for (let j = 0; j < CHUNK; j++)
    for (let i = 0; i < CHUNK; i++) {
      const x = tx0 + i, y = ty0 + j;
      if (x >= MAP_W || y >= MAP_H) continue;
      const t = tAt(x, y);
      if (t === T.Building) continue;
      const n = hash2(x, y, map.seed);
      const variant = n < 0.08 ? 1 : n < 0.13 ? 2 : n < 0.15 && t !== T.Sidewalk ? 3 : n < 0.3 ? 4 : 0;
      c.drawImage(tileArt(t, t === T.Sidewalk ? Math.floor(n * 5) : variant, map.district[idx(x, y)]), i * TILE, j * TILE);
    }
  // Edge treatments drawn with plain rects.
  const px = (x: number, y: number, w: number, h: number, color: string) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  for (let j = 0; j < CHUNK; j++)
    for (let i = 0; i < CHUNK; i++) {
      const x = tx0 + i, y = ty0 + j, t = tAt(x, y), ox = i * TILE, oy = j * TILE;
      if (t === T.Sidewalk || t === T.Plaza) {
        // Kerb stones where the walkway meets the road.
        if (tAt(x, y + 1) === T.Road) { px(ox, oy + 13, 16, 2, "#868b99"); px(ox, oy + 15, 16, 1, "#1d1f2a"); }
        if (tAt(x, y - 1) === T.Road) { px(ox, oy, 16, 2, "#7b8090"); }
        if (tAt(x + 1, y) === T.Road) { px(ox + 14, oy, 2, 16, "#7b8090"); }
        if (tAt(x - 1, y) === T.Road) { px(ox, oy, 2, 16, "#868b99"); }
      }
      if (t === T.Grass) {
        if (tAt(x, y - 1) !== T.Grass && tAt(x, y - 1) !== T.Path) px(ox, oy, 16, 2, "#22362b");
        if (tAt(x, y + 1) === T.Road || tAt(x, y + 1) === T.Sidewalk) px(ox, oy + 14, 16, 2, "#4a5a46");
      }
      if (t === T.Water) {
        const up = tAt(x, y - 1);
        if (up !== T.Water && up !== T.Bridge) { px(ox, oy, 16, 4, "#0e1a26"); px(ox, oy + 4, 16, 1, "#3a6a84"); }
        if (tAt(x - 1, y) !== T.Water && tAt(x - 1, y) !== T.Bridge) px(ox, oy, 2, 16, "#0e1a26");
        if (tAt(x + 1, y) !== T.Water && tAt(x + 1, y) !== T.Bridge) px(ox + 14, oy, 2, 16, "#0e1a26");
        if (tAt(x, y + 1) !== T.Water && tAt(x, y + 1) !== T.Bridge) px(ox, oy + 14, 16, 2, "#3a6a84");
      }
      if (t === T.Bridge) {
        if (tAt(x - 1, y) !== T.Bridge) { px(ox, oy, 3, 16, "#2c2420"); px(ox + 1, oy, 1, 16, "#8a7a6a"); }
        if (tAt(x + 1, y) !== T.Bridge) { px(ox + 13, oy, 3, 16, "#2c2420"); px(ox + 14, oy, 1, 16, "#8a7a6a"); }
      }
      if (t === T.Parking && x % 3 === 0) px(ox, oy, 1, 12, "#c9c7b5");
    }
  // Road markings: dashed centre lines and zebra crossings near junctions.
  const nearV = (x: number) => map.roadsV.some((r) => Math.abs(r - x) <= 2);
  const nearH = (y: number) => map.roadsH.some((r) => Math.abs(r - y) <= 2);
  for (let j = 0; j < CHUNK; j++)
    for (let i = 0; i < CHUNK; i++) {
      const x = tx0 + i, y = ty0 + j;
      if (tAt(x, y) !== T.Road) continue;
      const ox = i * TILE, oy = j * TILE, inV = nearV(x), inH = nearH(y);
      if (inV && !inH && map.roadsV.includes(x) && y % 2 === 0) px(ox + 7, oy + 2, 2, 10, "#c9b26a");
      if (inH && !inV && map.roadsH.includes(y) && x % 2 === 0) px(ox + 2, oy + 7, 10, 2, "#c9b26a");
      if (inV && !inH && (nearH(y - 3) || nearH(y + 3))) for (let k = 1; k < 16; k += 4) px(ox + k, oy + 3, 2, 10, "#b9b8ad");
      if (inH && !inV && (nearV(x - 3) || nearV(x + 3))) for (let k = 1; k < 16; k += 4) px(ox + 3, oy + k, 10, 2, "#b9b8ad");
    }
  // Buildings intersecting this chunk.
  const x0 = cx * CHUNK_PX, y0 = cy * CHUNK_PX;
  for (const b of map.buildings) {
    const bx = b.x * TILE - x0, by = b.y * TILE - y0;
    if (bx >= CHUNK_PX || by >= CHUNK_PX || bx + b.w * TILE <= 0 || by + b.h * TILE <= 0) continue;
    c.drawImage(buildingArt(b), bx, by);
  }
  // Soft ambient-occlusion shadow at the foot of every facade.
  c.fillStyle = "#0b0c1655";
  for (const b of map.buildings) {
    const bx = b.x * TILE - x0, by = (b.y + b.h) * TILE - y0;
    if (bx >= CHUNK_PX || by >= CHUNK_PX || bx + b.w * TILE <= 0 || by + 6 <= 0) continue;
    c.fillRect(bx, by, b.w * TILE, 4);
    c.fillRect(bx + 2, by + 4, b.w * TILE - 2, 2);
  }
  return canvas;
}

export function buildingLights(map: CityMap) {
  const out: SignLight[] = [];
  for (const b of map.buildings) {
    const local: SignLight[] = [];
    buildingCache.delete(b);
    buildingArt(b, local);
    for (const l of local) out.push({ ...l, x: l.x + b.x * TILE, y: l.y + b.y * TILE });
  }
  return out;
}

// --- Minimap ---------------------------------------------------------------
export function paintMinimap(map: CityMap) {
  const canvas = document.createElement("canvas");
  canvas.width = MAP_W;
  canvas.height = MAP_H;
  const c = canvas.getContext("2d")!;
  const img = c.createImageData(MAP_W, MAP_H);
  const colors: Record<number, number[]> = {
    [T.Road]: [40, 43, 56], [T.Sidewalk]: [74, 78, 92], [T.Plaza]: [110, 92, 84], [T.Grass]: [44, 76, 56], [T.Path]: [90, 76, 68],
    [T.Water]: [32, 70, 96], [T.Bridge]: [100, 84, 72], [T.Gravel]: [70, 66, 62], [T.Rail]: [90, 80, 74], [T.Building]: [24, 26, 38],
    [T.Alley]: [52, 54, 66], [T.Parking]: [46, 48, 60], [T.Quay]: [80, 86, 100], [T.Yard]: [72, 76, 86], [T.Void]: [10, 11, 18],
  };
  for (let i = 0; i < map.tiles.length; i++) {
    const col = colors[map.tiles[i]] ?? [0, 0, 0];
    img.data[i * 4] = col[0]; img.data[i * 4 + 1] = col[1]; img.data[i * 4 + 2] = col[2]; img.data[i * 4 + 3] = 255;
  }
  c.putImageData(img, 0, 0);
  return canvas;
}

export type { Prop };

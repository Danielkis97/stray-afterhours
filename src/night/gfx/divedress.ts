// How the rooms of The Depths are furnished: tents and crates in the camp, candles and bones in a den, treasure in the
// vault, brood in a nest, glowing mushrooms and dripping pipes everywhere. The things come out of Blender
// (art/street/depths.py). Dressing only: nothing is solid and nothing here touches the rules, so replays stay the same.
import { Rng } from "../core/rng";
import type { DiveMap, Room } from "../world/depths";
import { T, TILE, idx, MAP_W, MAP_H, type CityMap } from "../world/map";
import { atlasFrame, glowOf } from "./streetatlas";
import { blaze, flame } from "./vfx";
import { pen } from "./surface";

type Num = (v: number) => number;
type Ctx = CanvasRenderingContext2D;
type L = { x: number; y: number; r: number; color: string; a?: number };
type On = (x: number, y: number, m: number) => boolean;
type Piece = { name: string; v: number; x: number; y: number; flip: boolean; light?: [r: number, color: string, a: number, up: number]; fire?: 1 | 2; seed: number };

const SHROOM = ["#4af0e0", "#c07aff", "#a8ff5a"], FLOOR_SHROOM = [0, 2, 1, 0, 1];
const LIGHT: Record<string, (v: number) => Piece["light"]> = {
  d_shroom: (v) => [64, SHROOM[v], 0.8, 10], d_brazier: () => [104, "#ff9a4a", 0.95, 26], d_totem: () => [58, "#ffc070", 0.75, 8], d_gold: () => [54, "#ffd25c", 0.7, 6],
  d_crates: () => [70, "#ffd08a", 0.8, 18], d_tent: () => [62, "#ffb870", 0.75, 14], d_idol: (v) => (v ? undefined : [70, "#5affc8", 0.8, 34]), d_pipe: (v) => (v ? undefined : [40, "#a8ff5a", 0.55, -6]),
};
// The brood lies dark: only a nest that has to be broken glows.
/** How much room a thing needs around it, in tiles. */
const WIDE: Record<string, number> = { d_tent: 4, d_idol: 3, d_gold: 3, d_brood: 3, d_crates: 3, d_pipe: 2.4, d_totem: 2.4 };
/** What a room is furnished with: name, variants, how many against the back wall, how many elsewhere along the edges. */
type Theme = [name: string, variants: number[], back: number, edge: number][];
// Which of the ordinary furnishings a floor knows: hoards in the Warrens, pipes in the Mains, growth in the Outfall, camps on the platform.
const LIVED = [[0, 1, 2, 3], [1, 4, 4, 3], [0, 5, 5, 3], [0, 2, 6, 6], [1, 1, 2, 4]];
function theme(r: Room, floor: number, rng: Rng): Theme {
  const sh = FLOOR_SHROOM[floor % 5];
  switch (r.kind) {
    case "elite": return [["d_totem", [0, 1], 2, 0], ["d_brazier", [0], 1, 1], ["d_bones", [0, 1], 1, 4]];
    case "vault": return [["d_gold", [0, 1], 2, 4], ["d_brazier", [0], 2, 2], ["d_idol", [0], 1, 0]];
    case "nest": return [["d_brood", [0, 1], 2, 3], ["d_shroom", [2], 1, 2], ["d_bones", [0], 0, 2]];
    case "flood": return [["d_pipe", [0, 1], 3, 0], ["d_shroom", [0], 1, 3], ["d_rubble", [0, 1], 0, 2]];
    case "boss": return [["d_idol", [0, 1], 2, 0], ["d_brazier", [0], 2, 4], ["d_bones", [0, 1], 0, 4], ["d_rubble", [0, 1], 0, 2]];
    case "altar": return [["d_totem", [0, 1], 2, 2], ["d_shroom", [1], 1, 3], ["d_bones", [0, 1], 0, 2]];
    case "dark": return [["d_shroom", [sh], 1, 2], ["d_bones", [0, 1], 0, 4], ["d_rubble", [0, 1], 1, 2]];
    case "camp": return [];
    default: return ([
      [["d_pipe", [0, 1], 2, 0], ["d_shroom", [sh], 1, 3], ["d_rubble", [0, 1], 0, 2]],
      [["d_crates", [0, 1], 2, 1], ["d_bed", [0, 1, 2], 0, 1], ["d_bones", [0], 0, 2], ["d_shroom", [sh], 0, 1]],
      [["d_idol", [1], 1, 0], ["d_rubble", [0, 1], 1, 4], ["d_shroom", [sh], 1, 2]],
      [["d_brazier", [0], 2, 0], ["d_pipe", [1], 1, 0], ["d_bones", [0, 1], 0, 3]],
      [["d_crates", [0, 1], 3, 3], ["d_bones", [0, 1], 1, 3], ["d_bed", [0, 1, 2], 0, 3]],
      [["d_pipe", [0, 1], 4, 0], ["d_brazier", [0], 1, 1], ["d_rubble", [0, 1], 0, 2]],
      [["d_shroom", [sh], 2, 5], ["d_rubble", [0, 1], 1, 3], ["d_idol", [1], 1, 0]],
    ] as Theme[])[rng.pick(LIVED[floor % 5])];
  }
}

const done = new WeakMap<CityMap, Piece[]>();
function dress(map: CityMap): Piece[] {
  const hit = done.get(map);
  if (hit) return hit;
  const dive = map.dive as DiveMap, out: Piece[] = [], at = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Rock : map.tiles[idx(x, y)]);
  const dry = (x: number, y: number) => { const t = at(x, y); return t === T.Tunnel || t === T.Chamber; };
  for (const r of dive.rooms) {
    const rng = new Rng((map.seed ^ Math.imul(r.id + 1, 0x9e3779b1)) >>> 0), here: Piece[] = [];
    const put = (name: string, v: number, x: number, y: number, flip = rng.chance(0.5)) => { const p: Piece = { name, v, x: Math.round(x), y: Math.round(y), flip, light: LIGHT[name]?.(v), fire: name === "d_brazier" ? 1 : name === "d_fire" ? 2 : undefined, seed: rng.next() * 9 }; here.push(p); out.push(p); };
    if (r.kind === "camp") {
      // The camp is laid out by hand: tents in the corners, beds round the fire, stores at the wall. Lift and stall keep their place.
      const cx = (r.x + r.w / 2) * TILE, top = r.y * TILE, fy = (r.y + r.h * 0.5) * TILE + 6;
      put("d_fire", 0, cx - 44, fy, false); put("d_tent", 0, cx + 122, top + 62, false); put("d_tent", 1, cx - 62, top + 34, true);
      put("d_bed", 0, cx - 84, fy + 12, false); put("d_bed", 1, cx - 46, fy + 36, false); put("d_bed", 2, cx - 4, fy + 40, true);
      put("d_crates", 0, cx + 34, top + 18, false); put("d_crates", 1, cx + 162, top + 104, true); put("d_shroom", FLOOR_SHROOM[dive.floor % 5], cx - 168, top + 58, false); put("d_rubble", 0, cx + 164, top + 176, true);
      continue;
    }
    if (r.kind === "altar") put("d_idol", 0, (r.x + r.w / 2) * TILE, (r.y + r.h / 2) * TILE - 52, false);
    const clear = (name: string, x: number, y: number) => {
      const w = WIDE[name] ?? 2, tx = Math.floor(x / TILE), ty = Math.floor(y / TILE);
      for (let i = -1; i <= 1; i++) if (!dry(tx + i, ty)) return false;
      return !dive.gates.some((g) => Math.abs((g.x + 2) * TILE - x) < (3 + w) * TILE && Math.abs(g.y * TILE - y) < 5.5 * TILE) && !r.valves.some((q) => Math.hypot(q.x - x, q.y - y) < (w + 1) * TILE)
        && !dive.secrets.some((s) => Math.abs((s.gx + 0.5) * TILE - x) < 4 * TILE && Math.abs((s.gy + 1.5) * TILE - y) < 4 * TILE)
        && !(dive.nooks ?? []).some((n) => n.doors.some((d) => Math.abs((d.gx + 0.5) * TILE - x) < (3 + w) * TILE && y > (d.gy - 0.6) * TILE && y < (d.gy + 5) * TILE)) && !map.props.some((p) => Math.abs(p.x - x) < (w / 2 + 0.6) * TILE && Math.abs(p.y - y) < 2.3 * TILE)
        && !(r.fires ?? []).some((q) => Math.hypot(q.x - x, q.y - y) < (w + 2) * TILE) && !here.some((p) => Math.abs(p.x - x) < ((WIDE[p.name] ?? 2) + w) * TILE * 0.55 && Math.abs(p.y - y) < 2 * TILE);
    };
    for (const [name, vs, back, edge] of theme(r, dive.floor, rng)) {
      for (let k = 0, tries = 0; k < back && tries < 30; tries++) {
        const x = (r.x + 3 + rng.next() * (r.w - 6)) * TILE, y = r.y * TILE + (name === "d_pipe" ? 7 : 13);
        if (at(Math.floor(x / TILE), r.y - 1) === T.Rock && clear(name, x, y)) { put(name, vs[k % vs.length], x, y); k++; }
      }
      for (let k = 0, tries = 0; k < edge && tries < 40; tries++) {
        const side = rng.int(3), x = side === 0 ? (r.x + 1.6) * TILE : side === 1 ? (r.x + r.w - 1.6) * TILE : (r.x + 3 + rng.next() * (r.w - 6)) * TILE, y = side === 2 ? (r.y + r.h) * TILE - 7 : (r.y + 3 + rng.next() * (r.h - 5)) * TILE;
        if (clear(name, x, y)) { put(name, vs[(k + tries) % vs.length], x, y); k++; }
      }
    }
  }
  done.set(map, out);
  return out;
}

const mirrored = new Map<string, HTMLCanvasElement>();
function side(key: string, img: HTMLCanvasElement) {
  let c = mirrored.get(key);
  if (!c) { c = document.createElement("canvas"); c.width = img.width; c.height = img.height; const e = pen(c); e.translate(img.width, 0); e.scale(-1, 1); e.drawImage(img, 0, 0); mirrored.set(key, c); }
  return c;
}

/** True when the camp's fire comes with its own stones and logs. */
export const dressed = () => !!atlasFrame("d_fire");

export function dressObjects(list: (y: number, draw: () => void) => void, shine: (img: HTMLCanvasElement, x: number, y: number, a?: number, foot?: number) => void, c: Ctx, X: Num, Y: Num, map: CityMap, t: number, on: On) {
  if (!map.dive) return;
  for (const p of dress(map)) {
    if (!on(p.x, p.y - 20, 60)) continue;
    const f = atlasFrame(p.name, p.v);
    if (!f) continue;
    const key = `${p.name}:${p.v}`, ax = p.flip ? f.img.width - f.ax : f.ax, g = glowOf(f.img), x = X(p.x) - ax, y = Y(p.y) - f.ay;
    // Flat things lie under everybody's feet.
    list(p.name === "d_bed" || p.name === "d_fire" || p.name === "d_rubble" || p.name === "d_bones" ? p.y - 7 : p.y, () => {
      c.drawImage(p.flip ? side(key, f.img) : f.img, x, y);
      const n = Math.floor(t * 12 + p.seed * 5);
      if (p.fire === 1) { const q = flame(n); c.drawImage(q, X(p.x) - (q.width >> 1), Y(p.y) - 13 - q.height); }
      if (p.fire === 2) for (const [dx, k] of [[0, 2], [-5, 0], [5, 1]]) { const q = k === 2 ? blaze(n) : flame(n + k * 5); c.drawImage(q, X(p.x) + dx - (q.width >> 1), Y(p.y) - q.height + (k === 2 ? -1 : 2)); }
    });
    if (g && p.name !== "d_brood") shine(p.flip ? side(`g:${key}`, g) : g, x, y, 1, Y(p.y));
  }
}

/** The braziers of a dark room, cold or burning. */
export function fireObjects(list: (y: number, draw: () => void) => void, c: Ctx, X: Num, Y: Num, fires: { x: number; y: number; lit: boolean }[], t: number, on: On) {
  for (const p of fires) {
    const f = atlasFrame("d_brazier", 0);
    if (!f || !on(p.x, p.y - 20, 50)) continue;
    list(p.y, () => { c.drawImage(f.img, X(p.x) - f.ax, Y(p.y) - f.ay); if (p.lit) { const q = blaze(Math.floor(t * 12 + p.x)); c.drawImage(q, X(p.x) - (q.width >> 1), Y(p.y) - 12 - q.height); } });
  }
}

export function dressLights(lights: L[], map: CityMap, t: number, on: On) {
  if (!map.dive) return;
  for (const p of dress(map)) if (p.light && on(p.x, p.y, p.light[0] + 20)) {
    const [r, color, a, up] = p.light, k = p.fire ? Math.sin(t * 11 + p.seed) * 5 + Math.sin(t * 17 + p.seed * 3) * 4 : Math.sin(t * 1.6 + p.seed) * 3;
    lights.push({ x: p.x, y: p.y - up, r: r + k, color, a });
  }
}

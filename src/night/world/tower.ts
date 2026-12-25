// The Tower behind the right gate: the inside of the old city clock. Every floor is one round room, a dial lying on its
// back, and every map holds just that one room, so a floor is on screen as a whole. Seed and floor rebuild it.
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx, type CityMap, type Light } from "./map";

/** What a room asks for. boss and mirror have no bell that turns back time; minute is nowhere on the way up. */
export type Goal = "weights" | "swarm" | "winding" | "relay" | "twins" | "scales" | "flame" | "watch" | "boss" | "mirror" | "minute";
/** The extra works of a dial, as watchmakers call them: the hand cuts, a weight swings, two gears run on a track, or the
 *  clock runs the other way, and with it whoever you were. */
export type Works = "none" | "hand" | "pendulum" | "gears" | "counter";
export type Post = { x: number; y: number }; // columns: the middle of their foot, pixels
export type TowerMap = { floor: number; goal: Goal; cx: number; cy: number; rx: number; ry: number; posts: Post[] }; // pixels
export const TOWER_NAMES = ["THE WORKS", "THE BELFRY", "THE FOUR FACES", "THE LAST STROKE"];
/** Thirteen floors to a climb: three rooms and a keeper, three times over, and somebody at the very top. */
export const CLIMB = 13;
/** Half a room across and down, in tiles: the keepers and the mirror have a bigger one. */
export const roomSize = (goal: Goal) => (goal === "boss" || goal === "mirror" ? { rx: 19, ry: 16 } : { rx: 17, ry: 12 });
/** What waits on a floor whatever the stairs say, or null where they have a choice. */
export const fixedGoal = (floor: number): Goal | null => (floor % CLIMB === CLIMB - 1 ? "mirror" : (floor % CLIMB) % 4 === 3 ? "boss" : null);
const LAMP = ["#ffb45a", "#7af0d0", "#ffe8b0", "#a98cff"]; // brass, verdigris, ivory, midnight
export const quarterOf = (floor: number) => Math.min(3, Math.floor((floor % CLIMB) / 4));
/** Pixel on the dial: n is an hour (12 up, 6 down), f how far out. */
export const dialAt = (m: Pick<TowerMap, "cx" | "cy" | "rx" | "ry">, n: number, f: number) => {
  const a = (n / 12) * Math.PI * 2 - Math.PI / 2;
  return { x: m.cx + Math.cos(a) * m.rx * f, y: m.cy + Math.sin(a) * m.ry * f };
};

export function generateTower(seed: number, floor: number, goal: Goal): CityMap {
  const rng = new Rng((Math.imul(seed ^ 0x13be11, floor * 2 + 1) ^ (floor * 0x51ed270b)) >>> 0), q = quarterOf(floor);
  const tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Rock), district = new Uint8Array(MAP_W * MAP_H).fill(q);
  const big = goal === "boss" || goal === "mirror", { rx, ry } = roomSize(goal), mx = MAP_W / 2, my = MAP_H / 2;
  for (let y = my - ry; y < my + ry; y++) for (let x = mx - rx; x < mx + rx; x++)
    if (((x + 0.5 - mx) / rx) ** 2 + ((y + 0.5 - my) / ry) ** 2 <= 1) tiles[idx(x, y)] = T.Chamber;
  const dial: TowerMap = { floor, goal, cx: mx * TILE, cy: my * TILE, rx: rx * TILE, ry: ry * TILE, posts: [] };
  // Columns break the lines of fire. They stand on the inner ring, so every hour on the rim stays free.
  if (!big && floor > 0 && goal !== "minute") {
    const form = rng.int(4), at = form === 0 ? [] : form === 1 ? [2, 4, 8, 10] : form === 2 ? [3, 9] : [1, 5, 9];
    for (const n of at) {
      const p = dialAt(dial, n, 0.42), x = Math.round(p.x / TILE) - 1, y = Math.round(p.y / TILE) - 1;
      for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) tiles[idx(x + i, y + j)] = T.Rock;
      dial.posts.push({ x: (x + 1) * TILE, y: (y + 2) * TILE });
    }
  }
  const lights: Light[] = [];
  for (const n of [0, 2, 4, 8, 10]) { const p = dialAt(dial, n, 1.02); lights.push({ x: Math.round(p.x), y: Math.round(p.y) - (n === 0 || n === 2 || n === 10 ? 14 : 0), r: n ? 118 : 140, color: LAMP[q], flicker: rng.chance(0.3) ? rng.next() : undefined }); }
  return { seed: (seed + floor * 7919) | 0, tiles, district, buildings: [], props: [], lights, spawn: dialAt(dial, 6, 0.8), plazas: [], lots: [], roadsV: [], roadsH: [], stage: "tower", tower: dial };
}

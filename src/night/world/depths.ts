// The Depths (owner 22.12.: "eigener Modus, nicht an den Wellen-Lauf gekoppelt"): one floor of the dive. Rooms hang in
// six rows from the camp at the top down to the boss hall at the bottom; every room opens on one to three others, so
// the way down is a choice. Everything comes from the seed and the floor number, so replays and saves rebuild it.
import { Rng } from "../core/rng";
import { MAP_H, MAP_W, T, TILE, idx, type CityMap, type Light, type Prop, type PropKind } from "./map";
import { inTheWay, oddRooms, sideRooms } from "./nooks";

export type RoomKind = "camp" | "fight" | "elite" | "flood" | "nest" | "vault" | "altar" | "dark" | "boss" | "clock" | "tide" | "bells" | "steps" | "lodger";
export type Reward = "none" | "skill" | "arcana" | "gear" | "pearl" | "caps" | "heal";
/** Tiles. `from` is the room above it, `to` the one below; `exit` gates hang at the bottom of `from`, the others at the top of `to`. */
export type Gate = { x: number; y: number; w: number; h: number; from: number; to: number; exit: boolean };
export type Channel = { x: number; y: number; w: number; h: number; dx: number; dy: number };
export type Room = {
  id: number; row: number; col: number;
  x: number; y: number; w: number; h: number; // walkable floor, in tiles
  kind: RoomKind; reward: Reward; next: number[];
  channel?: Channel; valves: { x: number; y: number }[]; // valves in pixels
  fires?: { x: number; y: number }[]; // a dark room's four cold braziers, in pixels
  spots?: { x: number; y: number }[]; // what an odd room is built around: dry stones, bells, stepping stones (pixels)
};
/** A side room between two rooms of a row, or beside the outer one: no fight, no reward on the door, something to decide. `hollow` has no door. */
export type NookKind = "find" | "shop" | "hollow" | "lockers" | "toll" | "pump";
/** A doorway in the side wall of a room, one tile thick at `gx`, three tall from `gy`; `way` is the passage behind it. */
export type NookDoor = { room: number; side: 1 | -1; gx: number; gy: number; way: { x: number; y: number; w: number; h: number } };
export type Nook = { id: number; kind: NookKind; row: number; col: number; x: number; y: number; w: number; h: number; doors: NookDoor[] };
/** A walled-off cell beside a room: `x,y,w,h` its floor, the cracked piece of wall is one tile thick at `gx`, three tall from `gy`. */
export type Secret = { room: number; side: 1 | -1; x: number; y: number; w: number; h: number; gx: number; gy: number; loot: "stash" | "pearls" | "spring" };
export type DiveMap = { floor: number; rooms: Room[]; gates: Gate[]; secrets: Secret[]; nooks: Nook[] };

const GLOW = ["#ffb46a", "#9fe08a", "#8fd8ff", "#7af0d0", "#ff9a6a"]; // caged bulbs per floor: warm, sickly green, cold, teal, rust
const CELL_W = 48, CELL_H = 40, ORG = 8;
export const ROWS = 6;
const COLS: number[][] = [[2], [1, 3], [0, 2, 4], [0, 2, 4], [1, 3], [2]];

export function generateDepths(seed: number, floor = 0): CityMap {
  const rng = new Rng((Math.imul(seed ^ 0x9e3779b9, floor * 2 + 1) ^ (floor * 0x51ed270b)) >>> 0);
  const tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Rock);
  const district = new Uint8Array(MAP_W * MAP_H).fill(floor % 5);
  const props: Prop[] = [], lights: Light[] = [], glow = GLOW[floor % 5];
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H ? tiles[idx(x, y)] : T.Rock);
  const set = (x: number, y: number, t: T) => { if (x >= 2 && y >= 2 && x < MAP_W - 2 && y < MAP_H - 2) tiles[idx(x, y)] = t; };
  const fill = (x: number, y: number, w: number, h: number, t: T) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t); };
  const carve = (x: number, y: number, w: number, h: number) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) if (at(i, j) === T.Rock) set(i, j, T.Tunnel); };

  // ---- the rooms
  const rooms: Room[] = [], grid: Room[][] = [];
  let vault = false, altar = false;
  for (let row = 0; row < ROWS; row++) {
    const line: Room[] = [], used = new Set<Reward>();
    for (const col of COLS[row]) {
      const boss = row === ROWS - 1, camp = row === 0;
      const w = boss ? 40 : camp ? 24 : rng.between(13, 17) * 2, h = boss ? 30 : camp ? 14 : rng.between(17, 22);
      const cx = ORG + col * CELL_W + CELL_W / 2, cy = ORG + row * CELL_H + CELL_H / 2 - (boss ? -1 : 0);
      let kind: RoomKind = boss ? "boss" : camp ? "camp" : rng.weighted<RoomKind>([["fight", 4], ["flood", 2.2], ["elite", row > 1 ? 2 : 0], ["nest", row > 1 ? 2 : 0], ["vault", row > 1 && !vault ? 1.1 : 0], ["dark", 1.7], ["altar", row > 1 && !altar ? 1.2 : 0]]);
      if (kind === "vault") vault = true;
      if (kind === "altar") altar = true;
      // Two doors side by side should promise different things.
      let reward: Reward = "none";
      if (!boss && !camp && kind !== "vault" && kind !== "altar") {
        const pool = ([["skill", 3], ["gear", 2.4], ["pearl", 2], ["caps", 1.6], ["heal", 1.8], ["arcana", row > 1 ? 1 : 0]] as [Reward, number][]).filter(([r]) => !used.has(r));
        reward = rng.weighted(pool); used.add(reward);
      }
      if (kind === "vault") reward = "gear";
      const r: Room = { id: rooms.length, row, col, x: cx - w / 2, y: Math.round(cy - h / 2), w, h, kind, reward, next: [], valves: [] };
      rooms.push(r); line.push(r);
    }
    grid.push(line);
  }

  // ---- floors, with their corners cut, then what stands in them
  for (const r of rooms) {
    fill(r.x, r.y, r.w, r.h, T.Tunnel);
    const tiled = r.kind === "camp" || r.kind === "boss" || r.kind === "vault" || r.kind === "altar" || rng.chance(0.55);
    if (tiled) fill(r.x + 2, r.y + 2, r.w - 4, r.h - 4, T.Chamber);
    const cut = r.kind === "camp" ? 2 : rng.between(2, 4);
    for (let j = 0; j < cut; j++) for (let i = 0; i < cut - j; i++) for (const [x, y] of [[r.x + i, r.y + j], [r.x + r.w - 1 - i, r.y + j], [r.x + i, r.y + r.h - 1 - j], [r.x + r.w - 1 - i, r.y + r.h - 1 - j]]) set(x, y, T.Rock);
    const cx = r.x + r.w / 2, cy = r.y + (r.h >> 1);
    if (r.kind === "flood" || (r.kind === "fight" && rng.chance(0.45))) {
      // A channel through the room: across it (three walkable grates) or down one side of the middle (two).
      const across = rng.chance(0.6), dir = rng.chance(0.5) ? 1 : -1;
      if (across) {
        const y = cy - 1 + rng.between(-1, 1);
        fill(r.x, y, r.w, 3, T.Sewage);
        for (const gx of [r.x + 4, cx - 2, r.x + r.w - 8]) fill(gx, y, 4, 3, T.Grate);
        r.channel = { x: r.x, y, w: r.w, h: 3, dx: dir, dy: 0 };
        r.valves = [{ x: (r.x + 3) * TILE, y: (y - 3) * TILE + 8 }, { x: (r.x + r.w - 3) * TILE, y: (y + 6) * TILE }];
      } else {
        const x = Math.round(cx) + (rng.chance(0.5) ? 3 : -6);
        fill(x, r.y, 3, r.h, T.Sewage);
        for (const gy of [r.y + 3, r.y + r.h - 7]) fill(x, gy, 3, 4, T.Grate);
        r.channel = { x, y: r.y, w: 3, h: r.h, dx: 0, dy: dir };
        r.valves = [{ x: (x - 3) * TILE + 8, y: cy * TILE }, { x: (x + 6) * TILE, y: (cy + 1) * TILE }];
      }
    } else if (r.kind === "dark") {
      r.fires = [[5.5, 4.5], [r.w - 5.5, 4.5], [5.5, r.h - 4.5], [r.w - 5.5, r.h - 4.5]].map(([x, y]) => ({ x: (r.x + x) * TILE, y: (r.y + y) * TILE }));
      for (const x of [cx - 5, cx + 3]) fill(Math.round(x), cy - 1, 2, 3, T.Rock);
    } else if (r.kind !== "camp" && r.kind !== "boss" && r.kind !== "vault" && r.kind !== "altar") {
      // Pillars hold the vault up and break the lines of fire. Never in front of a door.
      const px = rng.between(5, 7), py = rng.between(4, 5), form = rng.int(3);
      const spots = form === 0 ? [[r.x + px, r.y + py], [r.x + r.w - px - 2, r.y + py], [r.x + px, r.y + r.h - py - 3], [r.x + r.w - px - 2, r.y + r.h - py - 3]]
        : form === 1 ? [[cx - 5, cy - 1], [cx + 3, cy - 1]] : [[r.x + px, cy - 1], [r.x + r.w - px - 2, cy - 1], [cx - 1, cy - 2]];
      for (const [x, y] of spots) fill(Math.round(x), y, 2, 3, T.Rock);
    }
    // Bulbs: two on the back wall between the doors, one low on either side.
    for (const off of r.w > 30 ? [-12.5, -4, 4, 12.5] : [-4, 4]) lights.push({ x: Math.round((r.x + r.w / 2 + off) * TILE), y: r.y * TILE - 6, r: 110, color: glow, flicker: rng.chance(0.25) ? rng.next() : undefined });
    for (const fx of [0.06, 0.94]) lights.push({ x: Math.round((r.x + r.w * fx) * TILE), y: (r.y + r.h * 0.72) * TILE, r: 84, color: rng.chance(0.5) ? glow : "#ffb46a", flicker: rng.chance(0.3) ? rng.next() : undefined });
  }

  // ---- the ways down. Neighbouring columns never cross: of each pair only one side gets the diagonal.
  const gates: Gate[] = [];
  const link = (a: Room, b: Room) => {
    a.next.push(b.id);
    const side = Math.sign(b.col - a.col), ax = a.x + a.w / 2 + side * 8, bx = b.x + b.w / 2 - side * 8;
    const ay = a.y + a.h, by = b.y - 1, my = Math.round((ay + by) / 2);
    carve(ax - 2, a.y + a.h - 4, 4, my - ay + 6); carve(bx - 2, my - 2, 4, by - my + 6);
    carve(Math.min(ax, bx) - 2, my - 2, Math.abs(bx - ax) + 4, 4);
    gates.push({ x: ax - 2, y: ay, w: 4, h: 1, from: a.id, to: b.id, exit: true }, { x: bx - 2, y: by, w: 4, h: 1, from: a.id, to: b.id, exit: false });
    lights.push({ x: bx * TILE, y: my * TILE, r: 60, color: glow, flicker: rng.next() });
  };
  for (let row = 0; row + 1 < ROWS; row++) {
    const A = grid[row], B = grid[row + 1];
    if (A.length === B.length) {
      for (const [i, a] of A.entries()) link(a, B[i]);
      for (let i = 0; i + 1 < A.length; i++) if (rng.chance(0.5)) link(A[i], B[i + 1]); else link(A[i + 1], B[i]);
    } else for (const a of A) for (const b of B) if (Math.abs(a.col - b.col) <= 1) link(a, b);
  }

  // ---- odd rooms, other pillars and side rooms, all with dice of their own (world/nooks)
  oddRooms(seed, floor, rooms, { at, set, fill });

  // ---- walled-off cells: about one room in four hides one behind a cracked piece of side wall, and every floor has one.
  // Dice of their own, so they never change the layout above.
  const secrets: Secret[] = [], dice = new Rng((seed ^ 0x5ec2e7) + floor * 9176), hosts = dice.shuffle(rooms.filter((r) => r.kind !== "camp" && r.kind !== "boss"));
  for (const [i, r] of hosts.entries()) {
    if (secrets.length && (i > 0 && !dice.chance(0.24))) continue;
    for (const side of dice.shuffle([1, -1] as (1 | -1)[])) {
      const gx = side < 0 ? r.x - 1 : r.x + r.w, x = side < 0 ? gx - 5 : gx + 1, gy = dice.between(r.y + 5, r.y + r.h - 9), y = gy - 1;
      let free = true;
      for (let j = y - 2; j < y + 7 && free; j++) for (let k = x - 1; k < x + 6 && free; k++) if (at(k, j) !== T.Rock) free = false;
      const door = side < 0 ? r.x : r.x + r.w - 1;
      for (let j = gy - 1; j < gy + 4; j++) for (const k of [door, door - side, door - side * 2]) { const t = at(k, j); if (t !== T.Tunnel && t !== T.Chamber) free = false; }
      if (!free || r.valves.some((v) => Math.abs(v.x / TILE - door) < 4 && Math.abs(v.y / TILE - gy - 1) < 4)) continue;
      // The tiles stay solid rock until someone breaks in (Dive.crack).
      secrets.push({ room: r.id, side, x, y, w: 5, h: 5, gx, gy, loot: dice.pick(["stash", "stash", "pearls", "spring"] as const) });
      break;
    }
  }

  const nooks = sideRooms(seed, floor, rooms, secrets, { at, set, fill }, lights, glow);

  // ---- breakable junk along the walls
  const kinds: [PropKind, number][] = [["barrel", 3], ["crate", 3], ["trash", 2]];
  for (const r of rooms) {
    if (r.kind === "camp") continue;
    const n = r.kind === "boss" ? 6 : rng.between(4, 8);
    for (let k = 0, tries = 0; k < n && tries < 60; tries++) {
      const edge = rng.chance(0.5), x = edge ? (rng.chance(0.5) ? r.x + 1 : r.x + r.w - 2) : rng.between(r.x + 2, r.x + r.w - 3), y = edge ? rng.between(r.y + 3, r.y + r.h - 4) : (rng.chance(0.5) ? r.y + 1 : r.y + r.h - 2);
      const t = at(x, y);
      if ((t !== T.Tunnel && t !== T.Chamber) || gates.some((g) => Math.abs(g.x + 2 - x) < 5 && Math.abs(g.y - y) < 5) || secrets.some((s) => Math.abs(s.gx - x) < 3 && Math.abs(s.gy + 1 - y) < 4) || r.valves.some((v) => Math.abs(v.x / TILE - x) < 2 && Math.abs(v.y / TILE - y) < 2)) continue;
      const kind = rng.weighted(kinds); k++;
      props.push({ kind, x: x * TILE + 8, y: y * TILE + 13, r: 5, variant: rng.int(6), hp: kind === "barrel" ? 30 : 18 });
    }
  }
  const camp = rooms[0], spawn = { x: (camp.x + camp.w / 2) * TILE, y: (camp.y + 6) * TILE };
  for (let i = props.length - 1; i >= 0; i--) if (inTheWay(props[i], nooks, rooms)) props.splice(i, 1);
  return { seed: (seed + floor * 7919) | 0, tiles, district, buildings: [], props, lights, spawn, plazas: [], lots: [], roadsV: [], roadsH: [], stage: "depths", dive: { floor, rooms, gates, secrets, nooks } };
}

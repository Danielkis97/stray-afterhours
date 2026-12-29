import { Rng } from "../core/rng";

export const TILE = 16;
export const MAP_W = 256;
export const MAP_H = 256;

export const enum T {
  Void,
  Road,
  Sidewalk,
  Plaza,
  Grass,
  Path,
  Water,
  Bridge,
  Gravel,
  Rail,
  Building,
  Alley,
  Parking,
  Quay,
  Yard,
  // The Depths (world/depths.ts)
  Tunnel,
  Sewage,
  Rock,
  Grate,
  Chamber,
  // The open world around the Undercity (world/hub.ts)
  Snow,
  Ice, // frozen water one can walk and slide on
  Sand,
  Mud,
  Litter, // forest floor: needles and leaves
  Soil, // tilled field
  Canopy, // solid: the closed roof of a wood, seen from above
  Cliff, // solid: rock
}
const SOLID = new Set<number>([T.Void, T.Water, T.Building, T.Sewage, T.Rock, T.Canopy, T.Cliff]);

export const enum District {
  Market,
  Neon,
  Park,
  Spillway,
  TrainYard,
  // The open world around the Undercity (world/biomes.ts); the night city never uses these.
  Frost,
  Springs,
  Graves,
  Woods,
  Heights,
  Meadow,
  Beach,
  Marsh,
}
export const DISTRICT_NAMES = ["LANTERN MARKET", "NEON ROW", "OLD PARK", "THE SPILLWAY", "LAST TRAIN YARD"];
// The same five zones under the city (The Depths).
export const DEPTHS_NAMES = ["THE CISTERN", "RAT WARRENS", "OLD MAINS", "THE OUTFALL", "LOST LINE"];
export type StageId = "city" | "depths" | "tower";

export type Building = {
  x: number; y: number; w: number; h: number;
  wall: number; // rows of front facade at the bottom of the footprint
  style: number;
  district: District;
  seed: number;
  sign?: string;
};

export type PropKind =
  | "lamp" | "tree" | "bush" | "bench" | "car" | "dumpster" | "trash" | "crate" | "barrel" | "hydrant"
  | "vending" | "cone" | "planter" | "stall" | "container" | "wagon" | "bollard" | "neon" | "pond_lily"
  | "lantern_string" | "phone_booth" | "billboard" | "manhole"
  | "portal" | "locker" | "mirror" | "board" | "workshop" | "statue" | "gate" | "fountain" | "merchant" | "shelter"
  | "m_gong" | "m_speaker" | "m_oak" | "m_sluice" | "m_crane" // the landmarks (game/landmarks)
  | `w_${string}`; // things of the open world (art/street/wild.py, things.py)
export type Prop = {
  kind: PropKind;
  x: number; y: number; // pixel position of the base
  r: number; // collision radius, 0 = walk-through
  w?: number; h?: number; // box collider in pixels (overrides r)
  variant: number;
  hp?: number; // breakable props
  light?: { color: string; radius: number; y: number };
};

export type Light = { x: number; y: number; r: number; /** how high it hangs over the ground */ h?: number; color: string; flicker?: number };

export type Motif = { kind: "paw" | "rose" | "scorch" | "mural" | "koi" | "moon" | "eye" | "waves"; x: number; y: number; r: number };
/** A boardwalk: the line it follows (pixels) and how wide it is. Its planks lie across that line (gfx/terrain). */
export type Deck = { pts: [number, number][]; w: number; x0: number; y0: number; x1: number; y1: number };
export type CityMap = {
  decks?: Deck[]; under?: Uint8Array; // under: what lies below the planks, 0 where nothing was noted
  seed: number;
  tiles: Uint8Array;
  district: Uint8Array;
  buildings: Building[];
  props: Prop[];
  lights: Light[];
  spawn: { x: number; y: number };
  plazas: { x: number; y: number; w: number; h: number; district: District }[];
  lots: { x: number; y: number; w: number; h: number; district: District }[];
  roadsV: number[];
  roadsH: number[];
  stage?: StageId; // "depths" for the sewers, "tower" for the clock; the city when missing
  dive?: import("./depths").DiveMap; // rooms and gates of a Depths floor
  tower?: import("./tower").TowerMap; // the one round room of a Tower floor
  skate?: SkateFeatures; // what a skateboard can do here (game/skate)
  motifs?: Motif[]; // pictures laid into the paving (gfx/terrain)
  plan?: import("./plan").CityPlan; // rules 4: which city this is tonight, its streets, squares and places (world/plan)
  baked?: { kind: PropKind; variant: number; x: number; y: number }[]; // trees deep in a wood: painted into the ground (world/land)
};
/** World pixels. A rail is a line at knee height; a ramp throws you up when you ride over its lip in its direction. */
export type SkateFeatures = { rails: { x0: number; y0: number; x1: number; y1: number }[]; ramps: { x: number; y: number; w: number; h: number; dir: "n" | "e" | "s" | "w" }[] };

export const idx = (x: number, y: number) => y * MAP_W + x;

export function districtAt(x: number, y: number): District {
  if (x < 66) return District.Park;
  if (y > 200) return District.TrainYard;
  if (x > 186) return District.Spillway;
  if (y < 64) return District.Neon;
  return District.Market;
}

export function generateCity(seed: number): CityMap {
  const rng = new Rng(seed);
  const tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Void);
  const district = new Uint8Array(MAP_W * MAP_H);
  const buildings: Building[] = [];
  const props: Prop[] = [];
  const lights: Light[] = [];
  const plazas: CityMap["plazas"] = [];
  const lots: CityMap["lots"] = [];
  const set = (x: number, y: number, t: T) => {
    if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) tiles[idx(x, y)] = t;
  };
  const fill = (x: number, y: number, w: number, h: number, t: T) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, t);
  };
  const at = (x: number, y: number) => (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H ? tiles[idx(x, y)] : T.Void);
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) district[idx(x, y)] = districtAt(x, y);

  // Street grid. Avenues are 5 tiles of asphalt with a sidewalk on each side.
  const jitter = () => rng.between(-3, 3);
  const vx = [12, 66, 104 + jitter(), 146 + jitter(), 186, 222 + jitter(), 244];
  const hy = [12, 64, 102 + jitter(), 140 + jitter(), 174 + jitter(), 200, 244];
  const ROAD = 5;
  const playable = { x0: 10, y0: 10, x1: 246, y1: 246 };
  fill(playable.x0, playable.y0, playable.x1 - playable.x0, playable.y1 - playable.y0, T.Sidewalk);
  for (const x of vx) fill(x - 2, playable.y0, ROAD, playable.y1 - playable.y0, T.Road);
  for (const y of hy) fill(playable.x0, y - 2, playable.x1 - playable.x0, ROAD, T.Road);

  // Blocks between roads, inset by one sidewalk tile.
  const blocks: { x: number; y: number; w: number; h: number }[] = [];
  for (let i = 0; i + 1 < vx.length; i++)
    for (let j = 0; j + 1 < hy.length; j++) {
      const x = vx[i] + 4, y = hy[j] + 4, w = vx[i + 1] - 3 - x - 1, h = hy[j + 1] - 3 - y - 1;
      if (w > 3 && h > 3) blocks.push({ x, y, w, h });
    }

  const centerBlock = blocks.reduce((best, b) => {
    const d = Math.hypot(b.x + b.w / 2 - 126, b.y + b.h / 2 - 121);
    const bd = Math.hypot(best.x + best.w / 2 - 126, best.y + best.h / 2 - 121);
    return d < bd ? b : best;
  });

  for (const b of blocks) {
    const d = districtAt(b.x + (b.w >> 1), b.y + (b.h >> 1));
    if (d === District.Park) continue;
    if (d === District.TrainYard) continue;
    if (b === centerBlock) {
      fill(b.x, b.y, b.w, b.h, T.Plaza);
      plazas.push({ ...b, district: d });
      continue;
    }
    const roll = rng.next();
    if (d === District.Market && roll < 0.22) {
      fill(b.x, b.y, b.w, b.h, T.Plaza);
      plazas.push({ ...b, district: d });
      continue;
    }
    if (roll > 0.86) {
      fill(b.x, b.y, b.w, b.h, T.Parking);
      lots.push({ ...b, district: d });
      continue;
    }
    if (d === District.Spillway && roll > 0.7) {
      fill(b.x, b.y, b.w, b.h, T.Yard);
      lots.push({ ...b, district: d });
      continue;
    }
    // Subdivide the block into building lots separated by alleys.
    fill(b.x, b.y, b.w, b.h, T.Alley);
    const rows = b.h > 22 ? 2 : 1;
    const rowH = Math.floor((b.h - (rows - 1) * 3) / rows);
    for (let r = 0; r < rows; r++) {
      const y = b.y + r * (rowH + 3);
      let x = b.x;
      while (x < b.x + b.w - 3) {
        const remaining = b.x + b.w - x;
        let w = Math.min(remaining, rng.between(7, 15));
        if (remaining - w < 6) w = remaining;
        const h = rowH - rng.between(0, 2);
        const wall = Math.min(4, Math.max(2, Math.floor(h / 3)));
        buildings.push({
          x, y: y + (rowH - h), w, h, wall, style: rng.int(6), district: d, seed: rng.int(1e9),
          sign: d === District.Neon || d === District.Market ? rng.pick(SIGNS[d]) : undefined,
        });
        fill(x, y + (rowH - h), w, h, T.Building);
        x += w + (rng.chance(0.45) ? 2 : 0);
      }
    }
  }

  // Old Park: one green zone west of the first avenue with paths and a pond.
  const park = { x: playable.x0, y: playable.y0, w: 66 - 3 - playable.x0, h: playable.y1 - playable.y0 };
  fill(park.x, park.y, park.w, park.h, T.Grass);
  for (const y of hy) fill(park.x, y - 2, park.w, ROAD, T.Road);
  const pondX = park.x + 14 + rng.int(14), pondY = 116 + rng.int(30), pondR = 9 + rng.int(4);
  for (let y = -pondR - 2; y <= pondR + 2; y++)
    for (let x = -pondR - 4; x <= pondR + 4; x++) {
      const d = Math.hypot(x / 1.3, y);
      if (d < pondR) set(pondX + x, pondY + y, T.Water);
      else if (d < pondR + 1.6 && at(pondX + x, pondY + y) === T.Grass) set(pondX + x, pondY + y, T.Path);
    }
  // Meandering gravel paths between the park's roads.
  for (let n = 0; n < 7; n++) {
    let x = park.x + 2 + rng.int(park.w - 4), y = park.y + 2;
    const dir = rng.chance(0.5);
    for (let s = 0; s < 260; s++) {
      for (let k = -1; k <= 1; k++) if (at(x + k, y) === T.Grass) set(x + k, y, T.Path);
      if (dir) { y += 1; x += rng.between(-1, 1); } else { x += rng.between(-1, 1); y += 1; }
      x = Math.max(park.x + 2, Math.min(park.x + park.w - 3, x));
      if (y >= park.y + park.h) break;
    }
  }

  // The Spillway canal runs north-south with stone quays and bridges at every road.
  const canalX = 188;
  for (let y = playable.y0; y < 200; y++) {
    const isRoad = hy.some((r) => Math.abs(r - y) <= 2);
    for (let x = canalX; x < canalX + 7; x++) set(x, y, isRoad ? T.Bridge : T.Water);
    if (!isRoad) { set(canalX - 1, y, T.Quay); set(canalX + 7, y, T.Quay); }
  }
  // Lots were laid out before the canal. Cut buildings back to the quays, or the roof art stays on top of
  // walkable quay and water (playtest 26.10.: "you can walk on some roofs"). Slivers become alley.
  for (let i = buildings.length - 1; i >= 0; i--) {
    const b = buildings[i], end = b.x + b.w;
    if (end <= canalX - 1 || b.x > canalX + 7) continue;
    if (b.x >= canalX - 1) { b.x = canalX + 8; b.w = end - b.x; } else b.w = canalX - 1 - b.x;
    if (b.w < 4) {
      for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + Math.max(0, b.w); x++) if (at(x, y) === T.Building) set(x, y, T.Alley);
      buildings.splice(i, 1);
    }
  }

  // Last Train Yard: a gravel field with tracks, wagons and containers.
  const yard = { x: 66 + 3, y: 200 + 3, w: playable.x1 - 69, h: 244 - 3 - 203 };
  fill(yard.x, yard.y, yard.w, yard.h, T.Gravel);
  const tracks: number[] = [];
  for (let y = yard.y + 3; y < yard.y + yard.h - 3; y += 6) {
    tracks.push(y);
    fill(yard.x, y, yard.w, 2, T.Rail);
  }
  // Breaks in the trains so the yard is never a wall.
  for (const ty of tracks) {
    let x = yard.x + rng.int(8);
    while (x < yard.x + yard.w - 10) {
      const cars = rng.between(1, 4);
      for (let c = 0; c < cars && x < yard.x + yard.w - 6; c++) {
        props.push({ kind: "wagon", x: (x + 3) * TILE, y: (ty + 2) * TILE, w: 6 * TILE - 4, h: 2 * TILE, r: 0, variant: rng.int(4) });
        x += 7;
      }
      x += rng.between(6, 14);
    }
  }

  // Outer boundary is a ring of tall buildings.
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (x < playable.x0 || y < playable.y0 || x >= playable.x1 || y >= playable.y1) set(x, y, T.Building);
  }
  const ring = (x: number, y: number, w: number, h: number) =>
    buildings.push({ x, y, w, h, wall: Math.min(3, h - 1), style: rng.int(6), district: districtAt(Math.min(240, Math.max(16, x)), Math.min(240, Math.max(16, y))), seed: rng.int(1e9) });
  for (let x = 0; x < MAP_W; x += 12) { ring(x, 0, Math.min(12, MAP_W - x), playable.y0); ring(x, playable.y1, Math.min(12, MAP_W - x), MAP_H - playable.y1); }
  for (let y = playable.y0; y < playable.y1; y += 14) { const h = Math.min(14, playable.y1 - y); ring(0, y, playable.x0, h); ring(playable.x1, y, MAP_W - playable.x1, h); }

  // Props and lights.
  const rect = (kind: PropKind, tx: number, ty: number, w: number, h: number, extra: Partial<Prop> = {}) =>
    props.push({ kind, x: tx * TILE + TILE / 2, y: ty * TILE + TILE, w, h, r: 0, variant: rng.int(4), ...extra });
  const circle = (kind: PropKind, tx: number, ty: number, r: number, extra: Partial<Prop> = {}) =>
    props.push({ kind, x: tx * TILE + TILE / 2, y: ty * TILE + TILE - 3, r, variant: rng.int(6), ...extra });
  const free = (x: number, y: number) => at(x, y) !== T.Building && at(x, y) !== T.Water && at(x, y) !== T.Void;

  // Street lamps along sidewalks, warm in the market, cold neon blue in Neon Row.
  for (const x of vx)
    for (let y = playable.y0 + 4; y < playable.y1 - 4; y += 9) {
      if (hy.some((r) => Math.abs(r - y) < 5)) continue;
      for (const side of [-3, 3]) {
        const tx = x + side, d = districtAt(tx, y);
        if (at(tx, y) !== T.Sidewalk) continue;
        const color = LAMP[d];
        circle("lamp", tx, y, 3, { light: { color, radius: 70, y: -38 } });
      }
    }
  for (const y of hy)
    for (let x = playable.x0 + 6; x < playable.x1 - 6; x += 11) {
      if (vx.some((r) => Math.abs(r - x) < 5)) continue;
      const ty = y - 3, d = districtAt(x, ty);
      if (at(x, ty) !== T.Sidewalk) continue;
      circle("lamp", x, ty, 3, { light: { color: LAMP[d], radius: 70, y: -38 } });
    }

  // Cars parked along road edges.
  for (const x of vx)
    for (let y = playable.y0 + 6; y < playable.y1 - 6; y += rng.between(5, 13)) {
      if (hy.some((r) => Math.abs(r - y) < 6) || rng.chance(0.45)) continue;
      const lane = rng.chance(0.5) ? -2 : 2;
      if (at(x + lane, y) !== T.Road) continue;
      props.push({ kind: "car", x: (x + lane) * TILE + TILE / 2, y: y * TILE + TILE * 1.3, w: 18, h: 26, r: 0, variant: rng.int(8) + 100 });
    }
  for (const y of hy)
    for (let x = playable.x0 + 6; x < playable.x1 - 6; x += rng.between(5, 13)) {
      if (vx.some((r) => Math.abs(r - x) < 6) || rng.chance(0.5)) continue;
      const lane = rng.chance(0.5) ? -2 : 2;
      if (at(x, y + lane) !== T.Road || x > 183 && x < 196) continue;
      props.push({ kind: "car", x: x * TILE + TILE, y: (y + lane) * TILE + TILE - 2, w: 30, h: 14, r: 0, variant: rng.int(8) });
    }

  // Alley clutter, plaza furniture and market stalls.
  for (let y = playable.y0; y < playable.y1; y++)
    for (let x = playable.x0; x < playable.x1; x++) {
      const t = at(x, y);
      if (t === T.Alley && rng.chance(0.05)) {
        const k = rng.weighted<PropKind>([["dumpster", 2], ["trash", 4], ["crate", 3], ["barrel", 2]]);
        if (k === "dumpster") rect(k, x, y, 24, 12);
        else circle(k, x, y, 5, k === "crate" || k === "barrel" || k === "trash" ? { hp: k === "barrel" ? 30 : 18 } : {});
      } else if (t === T.Sidewalk && rng.chance(0.012)) {
        const k = rng.weighted<PropKind>([["hydrant", 2], ["trash", 3], ["vending", 1], ["bench", 2], ["phone_booth", 0.4]]);
        if (k === "vending") rect(k, x, y, 14, 8, { light: { color: "#9fe3ff", radius: 34, y: -12 } });
        else if (k === "bench") rect(k, x, y, 22, 6);
        else if (k === "phone_booth") rect(k, x, y, 14, 8, { light: { color: "#ffd690", radius: 30, y: -20 } });
        else circle(k, x, y, 4, k === "trash" ? { hp: 18 } : {});
      } else if (t === T.Grass) {
        const roll = rng.next();
        if (roll < 0.03 && free(x, y + 1)) circle("tree", x, y, 7, { variant: rng.int(6) });
        else if (roll < 0.05) circle("bush", x, y, 0);
      } else if (t === T.Parking && rng.chance(0.07) && (x % 3 === 0)) {
        props.push({ kind: "car", x: x * TILE + TILE / 2, y: y * TILE + TILE, w: 18, h: 26, r: 0, variant: rng.int(8) + 100 });
      } else if (t === T.Yard && rng.chance(0.03)) {
        rng.chance(0.5) ? rect("container", x, y, 44, 18, { variant: rng.int(5) }) : circle("crate", x, y, 5, { hp: 18 });
      } else if (t === T.Gravel && rng.chance(0.012)) {
        rng.chance(0.4) ? rect("container", x, y, 44, 18, { variant: rng.int(5) }) : circle("barrel", x, y, 5, { hp: 30 });
      }
    }
  for (const p of plazas) {
    // Paper lantern strings across market plazas and a ring of stalls.
    for (let i = 0; i < 4; i++) {
      const sx = p.x + 2 + rng.int(Math.max(1, p.w - 4)), sy = p.y + 2 + rng.int(Math.max(1, p.h - 4));
      if (p.district === District.Market) rect("stall", sx, sy, 30, 10, { variant: rng.int(4), light: { color: "#ffbf73", radius: 46, y: -18 } });
      else rect("planter", sx, sy, 22, 10);
    }
    for (let x = p.x + 1; x < p.x + p.w - 1; x += 6) lights.push({ x: x * TILE, y: (p.y + 2) * TILE, r: 40, color: rng.chance(0.5) ? "#ff9f7a" : "#ffd27a", flicker: rng.next() });
    for (let x = p.x + 1; x < p.x + p.w - 1; x += 6) lights.push({ x: x * TILE, y: (p.y + p.h - 2) * TILE, r: 40, color: rng.chance(0.5) ? "#ff9f7a" : "#ffd27a", flicker: rng.next() });
  }

  const spawn = { x: (centerBlock.x + centerBlock.w / 2) * TILE, y: (centerBlock.y + centerBlock.h / 2) * TILE };
  // Keep the plaza's starting spot clear. Plaza stalls and planters are solid collision objects, so a
  // randomly placed one here could pin the player inside its footprint at the start of a run.
  const kept = props.filter((p) => {
    const tx = Math.floor(p.x / TILE), ty = Math.floor((p.y - 2) / TILE);
    if (!(free(tx, ty) || p.kind === "wagon")) return false;
    return Math.hypot(p.x - spawn.x, p.y - spawn.y) >= 40;
  });

  for (const p of kept) if (p.light) lights.push({ x: p.x, y: p.y + p.light.y, h: -p.light.y, r: p.light.radius, color: p.light.color, flicker: p.kind === "lamp" && rng.chance(0.08) ? rng.next() : undefined });

  return { seed, tiles, district, buildings, props: kept, lights, spawn, plazas, lots, roadsV: vx, roadsH: hy };
}

export const SIGNS: Record<number, string[]> = {
  [District.Market]: ["NOODLES", "BAO", "RAMEN", "TEA", "FISH", "BAR", "KARAOKE", "SUSHI", "PAWN", "24H", "DUMPLING", "LOTTO"],
  [District.Neon]: ["ARCADE", "CLUB", "MOTEL", "XXL", "VIDEO", "TATTOO", "DISCO", "PIZZA", "AWAKE", "LIVE", "HOTEL", "BAR"],
};
export const LAMP = ["#ffc278", "#9fd8ff", "#c7f0a0", "#8fe6d0", "#ffb066"];

export function solidAt(map: CityMap, px: number, py: number) {
  const tx = Math.floor(px / TILE), ty = Math.floor(py / TILE);
  if (tx < 0 || ty < 0 || tx >= MAP_W || ty >= MAP_H) return true;
  return SOLID.has(map.tiles[idx(tx, ty)]);
}
export const isSolidTile = (t: number) => SOLID.has(t);

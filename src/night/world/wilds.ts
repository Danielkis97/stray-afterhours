// The eight regions round the town. Each is one place with one picture in its middle and a reason for everything in it;
// between them lies quiet ground (docs/WORLD.md, "The first rule"). The water holds it together: it falls from the
// mountains into Blossom Springs, runs along the woods into the town's canal and out through the marsh to the sea.
import { District as D, MAP_H, MAP_W, T, idx, type PropKind } from "./map";
import { TOWN } from "./places";
import type { Land, Pt } from "./land";

const NATURAL = new Set<number>([T.Grass, T.Snow, T.Sand, T.Mud, T.Litter, T.Gravel, T.Soil, T.Ice]);
/** The surface of a trail in each region. */
const WAY: Partial<Record<number, T>> = { [D.Frost]: T.Path, [D.Springs]: T.Plaza, [D.Graves]: T.Gravel, [D.Woods]: T.Path, [D.Heights]: T.Road, [D.Meadow]: T.Path, [D.Beach]: T.Bridge, [D.Marsh]: T.Bridge };
const inTown = (x: number, y: number) => x >= TOWN.x && x < TOWN.x + TOWN.w && y >= TOWN.y && y < TOWN.y + TOWN.h;

// ---- which region a tile belongs to, and what lies on its ground before anything is built
export function regions(L: Land) {
  for (let y = 0; y < MAP_H; y++) for (let x = 0; x < MAP_W; x++) {
    if (inTown(x, y)) continue;
    // Borders wander, and close to them the two regions reach into each other in patches.
    const X = x + (L.n(x, y, 23, 1) - 0.5) * 40 + (L.n(x, y, 8, 2) - 0.5) * 16 + (L.n(x, y, 3, 14) - 0.5) * 5, Y = y + (L.n(x, y, 23, 3) - 0.5) * 40 + (L.n(x, y, 8, 4) - 0.5) * 16 + (L.n(x, y, 3, 15) - 0.5) * 5;
    let c = X < 65 ? 0 : X < 191 ? 1 : 2, r = Y < 80 ? 0 : Y < 175 ? 1 : 2;
    if (c === 1 && r === 1) { const a = x - TOWN.x, b = TOWN.x + TOWN.w - 1 - x, u = y - TOWN.y, v = TOWN.y + TOWN.h - 1 - y, m = Math.min(a, b, u, v); if (m === a) c = 0; else if (m === b) c = 2; else r = m === u ? 0 : 2; }
    const d = [[D.Frost, D.Springs, D.Graves], [D.Woods, D.Woods, D.Heights], [D.Meadow, D.Beach, D.Marsh]][r][c];
    const n = L.n(x, y, 19, 5), m = L.n(x, y, 8, 6);
    let t: T = T.Grass;
    if (d === D.Frost) t = T.Snow;
    else if (d === D.Woods) t = n * 0.7 + m * 0.3 > 0.6 ? T.Grass : T.Litter;
    else if (d === D.Heights) t = n > 0.62 ? T.Gravel : T.Grass;
    else if (d === D.Beach) t = y + (n - 0.5) * 16 + (m - 0.5) * 6 > 193 ? T.Sand : T.Grass;
    else if (d === D.Marsh) t = n * 0.6 + m * 0.4 > 0.55 ? T.Grass : T.Mud;
    // Old snow lies on in the hollows of whatever borders on the Frostworks.
    if (d !== D.Frost && t !== T.Sand && x < 80 && y < 98) { const X2 = X - 9, Y2 = Y - 9; if (X2 < 65 && Y2 < 80 && L.n(x, y, 4, 16) * 0.7 + n * 0.3 > 0.56) t = T.Snow; }
    L.set(x, y, t, d);
  }
}
/** How far the sea reaches at a column: a bay in the middle, a headland under the lighthouse, cliffs in the west. */
const shore = (L: Land, x: number) => 222 + (L.n(x, 7, 33, 8) - 0.5) * 9 + (L.n(x, 9, 9, 9) - 0.5) * 3 + Math.max(0, 64 - x) * 0.34 - 7 * Math.exp(-((x - 118) ** 2) / 500) + 15 * Math.exp(-((x - 172) ** 2) / 70) + Math.max(0, x - 192) * 0.28;

/** The hot pools: middle and half width, half height (tiles). game/ lets steam rise from them. */
export const HOT: [number, number, number, number][] = [[159.5, 33, 5.2, 3.2], [150, 38.6, 5, 3], [143.4, 46.6, 4.8, 3], [156.6, 46, 3.8, 2.4]];
/** Where the river comes down the mountain: middle, half width, and the rows of its three steps (tiles). */
export const FALL = { x: 111, w: 2.9, steps: [3, 8, 13], y1: 14 };
/** The mountain steps back in three terraces round the fall. */
function terrace(L: Land, x: number, y: number): T | null {
  const far = Math.abs(x + 0.5 - FALL.x), drop = Math.max(0, 1 - (far / 19) ** 2), wob = (L.n(x, 3, 5, 77) - 0.5) * 2.4 * Math.min(1, far / 4);
  if (drop <= 0.12) return null; for (const s of FALL.steps) { const low = Math.round(s * (0.4 + 0.6 * drop) + wob); if (y < low) return T.Cliff; if (y < low + (drop > 0.4 ? 2 : 1)) return far < FALL.w ? T.Water : T.Grass; } return null;
}
export function waters(L: Land) {
  // The river: from the fall in the north, past the bath house, along the edge of the woods into the canal.
  const river: Pt[] = [[FALL.x, FALL.y1], [112, 25], [107, 34], [110, 45], [104, 56], [90, 64], [76, 72], [66, 80], [62, 94], [59, 110], [61, 126], [59, 140], [63, 149], [69, 152]];
  L.trail(river, 5.4, T.Water, { margin: 0, rough: 1.1 });
  L.blob(FALL.x, FALL.y1 + 3.4, 7.4, 3.6, T.Water, { rough: 0.14, keep: true }); // the basin the fall has dug
  L.blob(113, 47, 11, 7.5, T.Water, { rough: 0.24 }); // the koi pond it rests in
  // Blossom Springs: four hot pools, one spilling into the next, down to the pond.
  for (const [x, y, rx, ry] of HOT) L.blob(x, y, rx, ry, T.Water, { rough: 0.12, keep: true });
  L.trail([[159, 33], [155, 37], [150, 39], [146, 44], [142, 48], [134, 52], [126, 51], [119, 50]], 2.3, T.Water, { margin: 1, rough: 0.3 });
  L.trail([[187, 152], [196, 154], [205, 162], [213, 174]], 6.4, T.Water, { margin: 0, rough: 1.2 });
  // A brook out of the woods.
  L.trail([[9, 140], [20, 136], [32, 141], [44, 138], [58, 142]], 2.6, T.Water, { margin: 0, rough: 0.7 });
  // The marsh: black pools between tongues of mud, all of them joined.
  L.each(188, 160, 251, 251, (x, y) => { if (L.dist(x, y) !== D.Marsh) return; const k = L.n(x, y, 13, 61) * 0.62 + L.n(x, y, 5, 62) * 0.38; if (k > 0.5 && x > 191) L.set(x, y, T.Water); });
  for (let x = 0; x < MAP_W; x++) { const s = shore(L, x); for (let y = Math.floor(s); y < MAP_H; y++) if (y >= s && !inTown(x, y)) L.set(x, y, T.Water, L.dist(x, y) === D.Meadow ? D.Beach : undefined); }
  // The lake of the Cold Store: what ran out of the broken pipe before it froze.
  L.blob(35, 43, 18, 12.5, T.Ice, { rough: 0.2 }); L.blob(24, 52, 8, 5, T.Ice, { rough: 0.3, k: 1 });
}

// ---- the ways between them
const surface = (L: Land) => (x: number, y: number): T | null => { const t = L.at(x, y); if (inTown(x, y)) return null; if (t === T.Water) return T.Bridge; if (t === T.Ice) return null; if (L.dist(x, y) === D.Beach && t === T.Grass && x < 100) return T.Path; return WAY[L.dist(x, y)] ?? T.Path; };
export function trails(L: Land) {
  const s = surface(L), go = (w: number, ...p: Pt[]) => L.trail(p, w, s);
  // North: from the Hall through the gate with the ears up to the bath house.
  go(4.6, [128, 88], [128, 76], [131, 66], [138, 58], [136, 49], [131, 40], [130, 33]);
  go(3.2, [131, 40], [141, 41], [152, 46], [161, 40], [166, 30]); // to the upper pools and the tea house
  go(3, [138, 58], [152, 62], [166, 60], [178, 56], [192, 50]); // on to the cemetery
  // North-west: over the river into the snow, round the lake to the factory.
  go(4, [70, 88], [64, 82], [57, 74], [55, 62], [56, 50], [52, 38], [44, 29], [36, 27]);
  go(2.8, [36, 27], [22, 29], [13, 37], [12, 50], [20, 61], [36, 62], [55, 62]);
  // North-east: the avenue of the cemetery.
  go(4.4, [184, 88], [192, 82], [201, 74], [208, 66], [216, 60], [221, 50], [221, 32]);
  // East: the long run down through Halfpipe Heights.
  go(5, [186, 128], [196, 127], [206, 122], [214, 112], [222, 104], [233, 100]);
  go(5, [206, 122], [212, 132], [222, 138], [232, 146], [230, 157], [220, 162], [212, 168]);
  go(4, [201, 74], [208, 84], [214, 94], [222, 104]);
  // South-east: into the marsh, where the way becomes planks.
  go(3, [184, 168], [193, 174], [199, 184], [207, 190], [212, 200], [222, 205], [229, 212], [231, 221]);
  go(2.6, [212, 168], [208, 178], [207, 190]);
  go(2.6, [207, 190], [199, 201], [201, 213], [210, 222]);
  // South: the promenade straight down to the sea, and the walk along the beach.
  go(4.6, [148, 170], [147, 181], [138, 192], [124, 203]);
  go(3, [124, 203], [140, 206], [154, 204], [165, 212], [172, 224]);
  go(3, [124, 203], [106, 205], [92, 201], [78, 199], [68, 194], [56, 190]);
  go(3, [165, 212], [178, 203], [188, 196], [199, 184]);
  // South-west: past the mill to the farm.
  go(3.8, [72, 170], [64, 178], [56, 190], [44, 195], [32, 199], [24, 205]);
  go(2.6, [44, 195], [46, 208], [41, 219], [30, 226]);
  go(2.4, [64, 178], [48, 174], [36, 168], [30, 158], [28, 146], [30, 134]); // through the woods
  // West: over the bridge under the trees to the hollow giant.
  go(3.4, [68, 128], [60, 128], [52, 124], [46, 116], [38, 117], [31, 124]);
  go(2.4, [46, 116], [50, 104], [42, 95], [30, 94], [20, 101], [17, 113], [24, 122]);
  go(2.4, [30, 94], [30, 84], [28, 74], [36, 62]); // up into the snow
}

// ---- cliffs and closed woods: where the world ends, and what frames its pictures
export function frame(L: Land) {
  const edge = (x: number, y: number) => Math.min(x, y, MAP_W - 1 - x);
  L.each(0, 0, MAP_W - 1, MAP_H - 1, (x, y) => {
    const t = L.at(x, y), d = L.dist(x, y); if (inTown(x, y) || L.keep[idx(x, y)] || t === T.Water || t === T.Bridge) return;
    if (d === D.Springs && y < 16) { const q = terrace(L, x, y); if (q !== null) { L.set(x, y, q); return; } }
    const e = edge(x, y), n = L.n(x, y, 15, 71), m = L.n(x, y, 6, 72), wall = 4.5 + n * 6 + m * 2;
    if (y < (d === D.Springs ? 5 + n * 5 : 4 + n * 7) + m * 2 && (d === D.Frost || d === D.Springs || d === D.Graves)) { L.set(x, y, T.Cliff); return; }
    if (d === D.Heights && 255 - x < 3 + n * 6 + m * 2) { L.set(x, y, T.Cliff); return; }
    if (d === D.Frost && x < 4 + n * 7) { L.set(x, y, T.Cliff); return; }
    if ((d === D.Graves || d === D.Marsh) && e < wall) { L.set(x, y, T.Canopy); return; }
    // The woods: closed everywhere but round the ways and clearings. The other regions have groves.
    const g = L.n(x, y, 17, 73) * 0.6 + L.n(x, y, 7, 74) * 0.4, on = (k: number) => { if (g > k && NATURAL.has(L.at(x, y)) && L.at(x, y) !== T.Ice) L.set(x, y, T.Canopy); };
    if (d === D.Woods) { if (e < wall) L.set(x, y, T.Canopy); else on(0.36); }
    else if (d === D.Frost) on(x > 58 ? 0.44 : y > 64 ? 0.5 : 0.66);
    else if (d === D.Springs) on(x < 92 || x > 172 ? 0.46 : y < 20 ? 0.5 : 0.7);
    else if (d === D.Graves) on(x < 196 || y > 72 ? 0.5 : x > 242 ? 0.45 : 0.75);
    else if (d === D.Heights) on(x < 194 && y < 112 ? 0.46 : y > 164 ? 0.5 : 0.78);
    else if (d === D.Meadow) { if (x < wall - 1) L.set(x, y, T.Canopy); else on(y < 182 && x < 46 ? 0.42 : 0.76); }
    else if (d === D.Beach) on(y < 190 && (x < 96 || x > 158) ? 0.5 : 0.8);
    else if (d === D.Marsh) on(0.68);
  });
  // No single trees that count as a wood, no holes of one tile in one.
  for (const [a, b] of [[T.Canopy, 0], [T.Cliff, 0]] as [T, number][]) { const out: number[] = []; void b; L.each(1, 1, MAP_W - 2, MAP_H - 2, (x, y) => { if (L.at(x, y) !== a) return; let n = 0; for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) if (L.at(x + u, y + v) === a) n++; if (n < 5) out.push(idx(x, y)); }); for (const i of out) { const d = L.district[i]; L.tiles[i] = d === D.Frost ? T.Snow : d === D.Woods ? T.Litter : d === D.Beach && Math.floor(i / MAP_W) > 194 ? T.Sand : d === D.Marsh ? T.Mud : T.Grass; } }
}
/** Which tree stands at a spot of closed wood. */
export function treeFor(L: Land) {
  return (x: number, y: number): PropKind | null => {
    const n = L.n(x, y, 21, 81), h = L.rng.next();
    switch (L.dist(x, y)) {
      case D.Frost: return h < 0.88 ? "w_snowfir" : "w_snowtree";
      case D.Springs: return n > 0.57 ? "w_bamboo" : n < 0.33 ? "w_maple" : h < 0.93 ? "w_cherry" : "w_oak";
      case D.Graves: return n > 0.5 ? (h < 0.8 ? "w_fir" : "w_dead") : h < 0.6 ? "w_dead" : "w_oak";
      case D.Woods: return n > 0.64 ? "w_birch" : n > 0.6 ? "w_maple" : n > 0.44 ? "w_oak" : h < 0.86 ? "w_fir" : "w_oak"; // birches, then a red seam, old oaks, and dark firs furthest in
      case D.Heights: return n > 0.5 ? "w_birch" : "w_oak";
      case D.Meadow: return n > 0.6 ? "w_birch" : n < 0.3 ? "w_maple" : "w_oak";
      case D.Beach: return y > 196 ? "w_palm" : h < 0.7 ? "w_oak" : "w_birch";
      case D.Marsh: return h < 0.5 ? "w_mangrove" : h < 0.82 ? "w_willow" : "w_dead";
      default: return h < 0.6 ? "w_oak" : "w_birch";
    }
  };
}

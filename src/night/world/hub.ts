import { District as D, T, TILE, type CityMap, type Prop, type PropKind } from "./map";
import { SPECIES_IDS, type SpeciesId } from "../gfx/species";
import type { Spot } from "./places";
import { Land, isTree, type Pt } from "./land";
import { frame, regions, trails, treeFor, waters } from "./wilds";
import { settle } from "./settle";

// The Undercity and the open world round it (docs/WORLD.md). The town lies in the middle of the 256 x 256 map and is
// built here by hand; world/wilds.ts shapes the eight regions, world/settle.ts furnishes them.
//   Hall of Strays (north)   an avenue with twelve species statues; walk up to one to play as it
//   Night Plaza (centre)     the Night Shift portal, the fountain, a cafe, the band stand, the Shelter garden
//   Lantern Market (west)    the merchant and the bank (your locker)
//   Workshop Row (east)      workshop, barber (avatar mirror), contract board
//   The Canal (south)        promenade, boats and the two sealed gates
export type StationId = "portal" | "locker" | "mirror" | "board" | "workshop" | "merchant" | "depths" | "arena" | "statue" | "shelter";
export type Station = { id: StationId; x: number; y: number; label: string; prompt: string; hint?: string; species?: SpeciesId; soon?: boolean; /** what the sign on a shut shop says (game/shutters) */ shut?: string };
export type Quarter = { name: string; x: number; y: number; w: number; h: number; color: string };

export const HUB_X0 = 68, HUB_Y0 = 84, HUB_W = 120, HUB_H = 88;
const X0 = HUB_X0, Y0 = HUB_Y0;

export const QUARTERS: Quarter[] = [
  { name: "HALL OF WAKERS", x: 0, y: 0, w: 120, h: 24, color: "#ffd25c" },
  { name: "NIGHT PLAZA", x: 40, y: 24, w: 40, h: 37, color: "#c39bff" },
  { name: "LANTERN MARKET", x: 0, y: 24, w: 40, h: 37, color: "#ff9a4a" },
  { name: "WORKSHOP ROW", x: 80, y: 24, w: 40, h: 37, color: "#5af0ff" },
  { name: "THE CANAL", x: 0, y: 61, w: 120, h: 27, color: "#6ab4ff" },
];

export type World = { map: CityMap; stations: Station[]; walk: { x: number; y: number }[]; spots: Spot[] };
let made: World | null = null;
export function generateHub(): World { return (made ??= build()); }

function build(): World {
  const L = new Land(77);
  regions(L); waters(L); trails(L);
  const { stations, walk } = town(L);
  settle(L);
  frame(L);
  L.grow(treeFor(L));
  const px = (tx: number) => (X0 + tx) * TILE + TILE / 2, py = (ty: number) => (Y0 + ty) * TILE + TILE;
  L.within(X0 + 60, Y0 + 40);
  const map = L.map({ x: px(60), y: py(40) });
  map.motifs = [{ kind: "paw", x: px(60), y: py(47), r: 150 }, { kind: "rose", x: px(60), y: py(16), r: 74 }, { kind: "scorch", x: px(61), y: py(84), r: 120 }, { kind: "scorch", x: px(97), y: py(84), r: 120 }, ...L.motifs];
  return { map, stations, walk, spots: L.spots };
}

function town(L: Land) {
  const { rng } = L;
  const px = (tx: number) => (X0 + tx) * TILE + TILE / 2, py = (ty: number) => (Y0 + ty) * TILE + TILE;
  // Which quarter a tile belongs to, and lawn under everything that is not built on.
  L.each(X0, Y0, X0 + HUB_W - 1, Y0 + HUB_H - 1, (x, y) => { const u = x - X0, v = y - Y0; L.set(x, y, T.Grass, v >= 61 ? D.Spillway : v < 24 ? (u < 26 || u > 93 ? D.Park : D.Neon) : u < 40 ? D.Market : u >= 80 ? D.TrainYard : D.Neon); L.keep[y * 256 + x] = 1; });
  const slab = (x: number, y: number, w: number, h: number, t: T, round = 4, rough = 1.2) => L.slab(X0 + x, Y0 + y, w, h, t, undefined, round, rough);
  const lane = (w: number, t: T, ...p: Pt[]) => L.trail(p.map(([x, y]) => [X0 + x, Y0 + y] as Pt), w, t, { rough: 0.5, margin: 0 });
  const house = (x: number, y: number, w: number, h: number, wall: number, d: D, sign?: string) => { L.fill(X0 + x, Y0 + y, w, h, T.Building); L.buildings.push({ x: X0 + x, y: Y0 + y, w, h, wall, style: rng.int(6), district: d, seed: rng.int(1e9), sign }); };
  const put = (kind: PropKind, x: number, y: number, v?: number, o: Partial<Prop> = {}) => L.put(kind, X0 + x + 0.5, Y0 + y + 1, v, o);

  // ---- ground
  // The Hall: a long avenue between two lawns, with a mirror of water on each side of the hologram.
  slab(27, 9, 66, 13, T.Plaza, 5, 0.8); slab(54, 0, 12, 30, T.Plaza, 3, 0.8); lane(4.6, T.Plaza, [60, 6], [60, -1]);
  L.blob(X0 + 42, Y0 + 16, 10, 1.9, T.Water, { rough: 0.05 }); L.blob(X0 + 78.5, Y0 + 16, 10, 1.9, T.Water, { rough: 0.05 });
  // The plaza: round, with a garden in each corner; ways run out of it on all sides.
  lane(5, T.Sidewalk, [70, 44], [90, 43.5]); lane(5, T.Sidewalk, [50, 44], [30, 43.5]); L.blob(X0 + 60, Y0 + 44, 17, 15.5, T.Plaza, { rough: 0.05 }); slab(50, 27, 21, 10, T.Plaza, 3, 0.6);
  L.blob(X0 + 47, Y0 + 55.4, 7, 5, T.Grass, { rough: 0.12 }); L.blob(X0 + 72, Y0 + 55.4, 8, 5.6, T.Grass, { rough: 0.12 }); lane(5.4, T.Plaza, [60, 50], [60, 64]);
  lane(2.4, T.Path, [70, 47], [74, 51], [72, 56], [66, 58], [60, 60]); lane(2.2, T.Path, [49, 50], [45, 54], [48, 59], [58, 61]); // garden paths
  // The market: cobbles, worn down to the earth where the most feet go.
  slab(2, 28, 34, 32, T.Alley, 6, 1.4); L.blob(X0 + 19, Y0 + 42, 9, 6, T.Path, { rough: 0.35 }); L.blob(X0 + 14, Y0 + 53, 6, 4, T.Path, { rough: 0.4, k: 2 });
  lane(3, T.Alley, [20.5, 30], [20.5, 18], [13, 12], [5, 7], [1, 3]);
  // Workshop Row: concrete and gravel, with a siding that no train uses any more.
  slab(85, 28, 33, 32, T.Yard, 5, 1.2); L.blob(X0 + 100, Y0 + 46, 10, 6.5, T.Gravel, { rough: 0.35 }); L.fill(X0 + 86, Y0 + 57, 34, 1, T.Rail); lane(3, T.Alley, [91.5, 30], [91.5, 18], [103, 12], [114, 7], [118, 3]);
  // The canal between its two promenades.
  L.fill(X0, Y0 + 61, HUB_W, 4, T.Quay); L.fill(X0, Y0 + 65, HUB_W, 6, T.Water); L.fill(X0, Y0 + 71, HUB_W, 5, T.Quay);
  for (const x of [18, 57, 96]) L.fill(X0 + x, Y0 + 65, 6, 6, T.Bridge);
  L.fill(X0 + 74, Y0 + 71, 12, 7, T.Water); L.fill(X0 + 72, Y0 + 78, 16, 2, T.Quay); L.fill(X0 + 72, Y0 + 71, 2, 9, T.Quay); L.fill(X0 + 86, Y0 + 71, 2, 9, T.Quay); // the boat basin
  slab(50, 73, 21, 15, T.Plaza, 6, 1.6); slab(88, 73, 20, 15, T.Plaza, 6, 1.6);
  lane(4.6, T.Sidewalk, [80, 79], [80, 88]); lane(3.4, T.Sidewalk, [8, 74], [5, 81], [4, 88]); lane(3.4, T.Sidewalk, [112, 74], [115, 80], [117, 87]);

  // ---- houses
  const signs = ["HALL OF WAKERS", "", "STATUES", "", "", "LEGENDS", "", ""]; let q = 0;
  for (const x of [15, 24, 34, 44]) house(x, -2, x === 15 ? 9 : 10, x < 24 ? 7 : 8, 4, D.Neon, signs[q++] || undefined); for (const x of [66, 76, 86, 96]) house(x, -2, 10, 8, 4, D.Neon, signs[q++] || undefined);
  for (const [x, w, sign] of [[0, 6, "BANK"], [6, 6, "MARKET"], [12, 7, "NOODLES"]] as [number, number, string][]) house(x, 20, w, 8, 4, D.Market, sign);
  house(23, 22, 9, 6, 4, D.Market, "TEA"); house(32, 22, 8, 6, 4, D.Market, "BAKERY"); house(40, 23, 10, 5, 4, D.Neon, "CAFE"); house(71, 23, 9, 5, 4, D.Neon, "RECORDS"); house(80, 22, 9, 6, 4, D.TrainYard, "TOOLS");
  for (const [x, w, sign] of [[94, 6, "WORKSHOP"], [100, 6, "BARBER"], [106, 7, "ARCADE"], [113, 7, ""]] as [number, number, string][]) house(x, 20, w, 8, 4, D.TrainYard, sign || undefined);
  house(36, 29, 5, 11, 4, D.Market); house(36, 49, 5, 11, 4, D.Market); house(79, 29, 5, 11, 4, D.TrainYard); house(79, 49, 5, 11, 4, D.TrainYard);
  house(-1, 30, 4, 10, 4, D.Market); house(-1, 49, 4, 11, 4, D.Market); house(117, 30, 4, 10, 4, D.TrainYard); house(117, 48, 4, 8, 4, D.TrainYard);
  house(9, 78, 12, 10, 4, D.Spillway, "ICE"); house(23, 78, 12, 10, 4, D.Spillway); house(37, 78, 12, 10, 4, D.Spillway, "BOATS"); house(108, 77, 5, 11, 4, D.Spillway);

  const stations: Station[] = [
    { id: "portal", x: px(60), y: py(33), label: "The Way Up", prompt: "Go up into the city", hint: "At the thirteenth stroke the city is ours. A night there is a run: fight, find gear, get out alive." },
    { id: "merchant", x: px(18), y: py(38), label: "Merchant", prompt: "Browse today's gear", hint: "Sells five pieces of gear, new ones every midnight." },
    { id: "locker", x: px(10), y: py(52), label: "Bank", prompt: "Open your locker", hint: "Everything you brought home lies here. Put it on before you go up." },
    { id: "board", x: px(90), y: py(38), label: "Contracts", prompt: "Read the contract board", hint: "Three jobs a day. Do them on your next run and collect the pay here." },
    { id: "workshop", x: px(104), y: py(38), label: "Workshop", prompt: "Upgrade, salvage and craft gear", hint: "Makes gear stronger, or takes it apart for materials." },
    { id: "mirror", x: px(106), y: py(52), label: "Barber", prompt: "Change your look", hint: "Changes how you look out here in the world." },
    { id: "shelter", x: px(72), y: py(55), label: "Shelter", prompt: "Visit the Lost Ones", hint: "The animals you freed live here. Good friends come along on a run." },
    { id: "depths", x: px(61), y: py(84), label: "Sealed Gate", prompt: "Sealed. Something stirs on the other side.", hint: "This gate stays shut for now. Put an ear to it, if you dare.", soon: true },
    { id: "arena", x: px(97), y: py(84), label: "Sealed Gate", prompt: "Sealed. The chains are still warm.", hint: "This gate stays shut for now. Whoever locked it left in a hurry.", soon: true },
  ];
  // Twelve statues in two rows along the avenue.
  SPECIES_IDS.forEach((sp, i) => stations.push({ id: "statue", species: sp, x: px(31 + (i % 6) * 11), y: py(i < 6 ? 12 : 20), label: sp, prompt: "Play as this Waker" }));
  for (const st of stations) L.props.push({
    kind: (st.id === "depths" || st.id === "arena" ? "gate" : st.id) as Prop["kind"], x: st.x, y: st.y, r: 0,
    w: st.id === "portal" ? 132 : st.id === "statue" ? 22 : st.id === "depths" || st.id === "arena" ? 96 : st.id === "shelter" ? 88 : 24, h: st.id === "portal" ? 14 : st.id === "shelter" ? 16 : 10,
    variant: st.id === "arena" ? 1 : st.id === "statue" ? SPECIES_IDS.indexOf(st.species!) : 0,
    light: { color: st.id === "portal" ? "#c39bff" : st.id === "statue" ? "#ffe8a0" : st.id === "mirror" ? "#9ae8ff" : st.soon ? "#6a7290" : "#ffd27a", radius: st.id === "portal" ? 120 : st.id === "statue" ? 44 : 64, y: -20 },
  });

  // ---- what stands around
  const lamp = (x: number, y: number, c = "#ffc890") => put("lamp", x, y, 0, { r: 3, light: { color: c, radius: 78, y: -38 } });
  const string = (x: number, y: number) => put("lantern_string", x, y, rng.int(5), { light: { color: "#ffbf73", radius: 42, y: -30 } });
  const stall = (x: number, y: number, v: number) => put("stall", x, y, v, { w: 30, h: 8, light: { color: "#ffbf73", radius: 52, y: -18 } });
  // Night Plaza: the fountain, the cafe under the oak (north-west), the band stand (north-east), the pond garden (south-west), the Shelter (south-east).
  put("fountain", 60, 48, 0, { w: 44, h: 18, light: { color: "#7ad8ff", radius: 96, y: -10 } });
  put("w_oak", 44.6, 33.4, 1); put("w_cafe", 47.6, 31, 2); put("w_cafe", 43, 36.8, 0); put("w_cafe", 47, 35.6, 3); put("w_cafe", 50.4, 33, 1); string(45.5, 30.4); string(50, 30); put("w_brazier", 49.6, 37.4); put("w_notice", 53.6, 30.8); put("planter", 42.4, 39.4, 1); put("w_flowerbed", 45.2, 39.6, 2);
  put("w_pavilion", 73.6, 35.4); put("bench", 69, 38.8, 0, { w: 22, h: 8 }); put("bench", 74.6, 39.8, 1, { w: 22, h: 8 }); put("w_birch", 77.6, 31.8, 0); put("w_shrub", 69.2, 33.6, 2); put("w_flowerbed", 77.2, 37.4, 1); put("phone_booth", 69.4, 30.6, 0, { r: 4 }); put("w_clock", 66.4, 38.4);
  L.blob(X0 + 47.6, Y0 + 55.4, 3.6, 2.2, T.Water, { rough: 0.25 }); put("w_willow", 43.8, 55, 0); put("w_reed", 50.2, 54.6, 1); put("w_reed", 44.6, 57, 2); put("w_lily", 47, 55.4, 3, { r: 0 }); put("w_lily", 48.8, 54.6, 1, { r: 0 }); put("bench", 50.6, 57.9, 2, { w: 22, h: 8 }); put("w_topiary", 43, 50.4, 0); put("w_flowers", 46, 51.6, 0); put("w_flowers", 51.4, 52, 3); put("w_shrub", 42.6, 59, 1); put("w_greenhouse", 45.6, 49.4 + 0.2);
  // The Shelter garden: fenced, with a gate to the plaza, and all the things a loved animal collects.
  L.fence("w_picket", [[X0 + 67, Y0 + 50], [X0 + 79, Y0 + 50], [X0 + 79, Y0 + 60], [X0 + 65, Y0 + 60]], [[X0 + 70, Y0 + 50], [X0 + 66, Y0 + 60]]);
  put("w_doghouse", 77, 53.4, 0); put("w_doghouse", 67.6, 53, 1); put("w_washing", 76, 58.6, 0); put("w_bowl", 69.6, 56.6, 0); put("w_bowl", 70.6, 56.8, 1); put("w_basket", 77.2, 56.2, 0); put("w_scratch", 67.8, 57.4); put("w_pool", 72.4, 59.2); put("w_apple", 78, 51.8, 0); put("w_blossom", 68.8, 51.4, 1); put("w_hoop", 74.8, 52.6);
  for (const [x, y] of [[41.6, 41.4], [78.6, 41.4], [55, 30], [65, 30], [54, 58.6], [65.6, 59], [51.6, 47.6], [68.4, 47.4]]) lamp(x, y);
  for (const [x, y, s] of [[52, 41, 1], [67.4, 43, 0]]) put("bench", x, y, s, { w: 22, h: 8 });
  put("w_cart", 54.2, 52.6, 1); put("w_bikes", 66.8, 30.9, 0); put("hydrant", 41.8, 47, 0, { r: 3 }); put("trash", 57, 37.6, 0, { r: 3 });
  // Hall: hedges and trees behind the statues, so that each legend stands in front of green.
  for (let x = 28; x <= 90; x += 2) if (Math.abs(x - 60) > 7) { if (x % 11 !== 9) put("w_hedgeh", x, 8, 0, { w: 32, h: 6, r: 0 }); }
  for (const [x, v] of [[25.4, 0], [36.4, 1], [47.4, 2], [72.4, 1], [83.6, 0], [94.6, 2]]) put("w_cherry", x, 7.6, v); for (const [x, v] of [[30, 0], [41.6, 2], [52.6, 3], [68, 1], [79, 0], [90, 2]]) put("w_topiary", x, 23.4 - 0.6, v);
  for (const x of [36.5, 47.5, 69.5, 80.5]) { put("w_flowerbed", x, 21.6, rng.int(5)); put("w_flowerbed", x, 12.4, rng.int(5)); } for (const x of [27, 53.6, 66.4, 93]) { lamp(x, 11, "#ffd890"); lamp(x, 20, "#ffd890"); } put("bench", 55, 14, 0, { w: 22, h: 8 }); put("bench", 65, 14, 1, { w: 22, h: 8 });
  // Cottages in the two northern corners, each with its garden.
  put("w_house", 6, 14.4, 0); put("w_house", 14.6, 18, 1); put("w_oak", 1.6, 10, 2); put("w_apple", 10.4, 7.4, 1); put("w_apple", 13.4, 6.2, 0); put("w_cabbage", 3, 18, 0); put("w_cabbage", 4.6, 18.4, 1); put("w_pumpkin", 6.4, 18.2, 2); put("w_barrow", 8.8, 18.2, 0); put("w_washing", 9.4, 10.6, 1); put("w_mailbox", 9.6, 15.4); put("w_shrub", 24.4, 14.6, 2); put("w_birch", 23.6, 18, 1); lamp(17.4, 13.6); lamp(4, 6.4);
  put("w_house", 100, 18, 2); put("w_house", 112.6, 14.8, 3); put("w_maple", 96.4, 12.6, 0); put("w_oak", 118, 11, 0); put("w_well", 106.4, 9, 0); put("w_flowers", 104.8, 18, 1); put("w_flowers", 108.4, 15.4, 4); put("w_ladder", 116, 14.9); put("w_goods", 106.4, 18.2, 4); put("w_shrub", 95.6, 18, 3); lamp(95, 14.6); lamp(114.6, 9.4);
  // Lantern Market: narrow ways between carts and stalls, lights overhead.
  for (const [x, y, v] of [[7, 33, 0], [12.4, 33.6, 1], [26, 34, 2], [31, 37, 3], [6, 41, 1], [29, 48, 0], [22, 52.6, 2], [29.6, 56, 1], [18.6, 58.4, 3]]) stall(x, y, v);
  for (const [x, y, v] of [[24.6, 39.8, 0], [12, 45.4, 3], [32.4, 42, 2]]) put("w_cart", x, y, v);
  for (const [x, y, v] of [[9.4, 34.4, 1], [14.8, 34.6, 0], [28.4, 35, 2], [33.4, 38, 3], [8.2, 42, 4], [21.4, 38.6, 5], [31.4, 49, 1], [24.6, 53.6, 0], [27.2, 57, 3], [15.6, 59, 2], [6.8, 47, 5], [32.8, 53.4, 4]]) put("w_goods", x, y, v);
  for (const [x, y] of [[7, 31], [12, 31], [17, 31.4], [23, 31], [28, 31.4], [9, 38.6], [27, 41.4], [32, 45.6], [16, 49], [21, 49.6], [27, 51.4], [8, 57]]) string(x, y);
  for (const [x, y] of [[4, 36], [34, 34], [4, 46], [34, 47.4], [14, 56], [34, 58.6]]) lamp(x, y, "#ffb870"); put("barrel", 5, 54.6, 1, { r: 5 }); put("barrel", 6, 55.2, 2, { r: 5 }); put("crate", 4.6, 38.4, 0, { r: 5 }); put("crate", 33.6, 31, 1, { r: 5 }); put("w_barrow", 24.8, 46.6, 1); put("vending", 13.4, 29.4, 0, { w: 14, h: 8, light: { color: "#9fe3ff", radius: 34, y: -12 } });
  // Workshop Row: things in the middle of being mended.
  put("wagon", 112, 57.2, 0); put("container", 90, 55.6, 0); put("w_tyres", 94.6, 55, 0); put("crate", 88.4, 33.4, 1, { r: 5 }); put("crate", 89.6, 34.2, 2, { r: 5 }); put("barrel", 100.4, 36, 0, { r: 5 }); put("barrel", 108.4, 36.4, 2, { r: 5 }); put("w_bikes", 97, 31, 1); put("w_ladder", 110.4, 30); put("w_boatmoored", 95.4, 47, 0, { w: 54, h: 12 }); put("w_goods", 100, 48.6, 4); put("w_brazier", 101.6, 44.6); put("w_logseat", 103.8, 46, 0); put("w_tyres", 114.4, 46, 1); put("vending", 86.4, 47.4, 1, { w: 14, h: 8, light: { color: "#9fe3ff", radius: 34, y: -12 } }); put("bench", 110.4, 53.6, 1, { w: 22, h: 8 }); put("neon", 100, 30, 2, { light: { color: "#5af0ff", radius: 60, y: -26 } }); put("w_birch", 87, 52, 2); put("container", 113, 41, 1);
  for (const [x, y] of [[86.6, 36.4], [98.4, 41], [114.6, 36], [87, 58.6], [108, 47], [115, 51.6]]) lamp(x, y, "#a8e4ff");
  // The canal: railings, moorings, trees along the promenade, boats that somebody lives on.
  for (let x = 0; x < 120; x += 2) { const b = [18, 57, 96].some((k) => x > k - 2 && x < k + 6); if (!b && x % 14 !== 4) put("w_railing", x + 0.5, 63.9, 0, { w: 32, h: 4, r: 0 }); }
  for (const [x, v] of [[9, 0], [36, 1], [46, 2], [70, 0], [89, 1], [110, 2]]) put("w_boatmoored", x, v === 2 ? 69.8 : 66.6, v, { r: 0, w: undefined, h: undefined }); put("w_boatmoored", 78, 74.6, 1, { r: 0, w: undefined, h: undefined }); put("w_boatmoored", 82, 77, 0, { r: 0, w: undefined, h: undefined }); put("w_puddleduck", 40.4, 68);
  for (const x of [6, 28, 48, 69, 88, 108]) lamp(x, 62.4, "#9ad8ff"); for (const x of [14, 30, 52, 70.4, 90, 104]) lamp(x, 73, "#9ad8ff"); for (const [x, v] of [[12, 0], [33, 1], [52, 0], [84, 1], [103, 0], [115, 1]]) put("w_willow", x, 61.8, v); for (const [x, v] of [[4.6, 63], [24.6, 62.6], [43, 62.6], [78, 62.8], [92, 62.6]]) put("bench", x, v, 0, { w: 22, h: 8 });
  for (const x of [2, 16.4, 25.6, 38, 55.4, 64.4, 72, 88.6, 94.4, 103, 116]) put("w_mooring", x, 71.6); put("crate", 12, 75.8, 0, { r: 5 }); put("crate", 13.2, 76.4, 2, { r: 5 }); put("barrel", 27, 76.4, 1, { r: 5 }); put("w_net", 32, 75.6, 0); put("w_net", 44, 75.8, 1); put("w_rowboat", 40, 75.6, 2); put("w_anchor", 73, 80.6); put("container", 91, 76, 2); put("w_cart", 83.6, 81.6, 3);
  for (const [x, y] of [[54, 78], [68, 78], [91, 82.6], [103, 78.6]]) put("w_dead", x, y, rng.int(3));
  void isTree;

  const walk = ([[50, 36], [70, 40], [54, 44], [66, 44], [54, 50], [60, 56], [16, 42], [22, 47], [30, 44], [10, 48], [92, 44], [104, 42], [98, 52], [36.5, 19], [60, 18.6], [85, 19], [20, 73], [60, 63], [100, 73], [40, 63], [84, 63], [45, 44], [75, 44]] as Pt[]).map(([x, y]) => ({ x: px(x), y: py(y) - 8 }));
  return { stations, walk };
}

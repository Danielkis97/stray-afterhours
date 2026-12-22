import { Rng } from "../core/rng";
import { District, MAP_H, MAP_W, T, TILE, idx, type Building, type CityMap, type Prop } from "./map";
import { SPECIES_IDS, type SpeciesId } from "../gfx/species";

// The Undercity: the persistent world between runs. One walkable town of six quarters built on
// the CityMap format, so the city renderer, lighting and collision work unchanged.
//   Hall of Strays (north)   twelve species statues; walk up to one to play as it
//   Night Plaza (centre)     the Night Shift portal and a fountain
//   Lantern Market (west)    the merchant and the bank (your locker)
//   Workshop Row (east)      workshop, barber (avatar mirror), contract board
//   The Canal (south)        the gates to future modes
export type StationId = "portal" | "locker" | "mirror" | "board" | "workshop" | "merchant" | "depths" | "arena" | "statue" | "shelter";
export type Station = { id: StationId; x: number; y: number; label: string; prompt: string; species?: SpeciesId; soon?: boolean };
export type Quarter = { name: string; x: number; y: number; w: number; h: number; color: string };

export const HUB_X0 = 68, HUB_Y0 = 84, HUB_W = 120, HUB_H = 88;
const X0 = HUB_X0, Y0 = HUB_Y0, W = HUB_W, H = HUB_H;

export const QUARTERS: Quarter[] = [
  { name: "HALL OF STRAYS", x: 26, y: 6, w: 68, h: 18, color: "#ffd25c" },
  { name: "NIGHT PLAZA", x: 40, y: 28, w: 40, h: 32, color: "#c39bff" },
  { name: "LANTERN MARKET", x: 4, y: 28, w: 34, h: 34, color: "#ff9a4a" },
  { name: "WORKSHOP ROW", x: 82, y: 28, w: 34, h: 34, color: "#5af0ff" },
  { name: "THE CANAL", x: 0, y: 64, w: 120, h: 24, color: "#6ab4ff" },
];

export function generateHub(): { map: CityMap; stations: Station[]; walk: { x: number; y: number }[] } {
  const rng = new Rng(77);
  const tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Building);
  const district = new Uint8Array(MAP_W * MAP_H).fill(District.Neon);
  const fill = (x: number, y: number, w: number, h: number, t: T, d?: District) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) { tiles[idx(X0 + i, Y0 + j)] = t; if (d !== undefined) district[idx(X0 + i, Y0 + j)] = d; }
  };
  // Ground: quarters, then the streets that join them.
  fill(26, 6, 68, 18, T.Plaza, District.Neon);
  fill(40, 28, 40, 32, T.Plaza, District.Neon);
  fill(4, 28, 34, 34, T.Sidewalk, District.Market);
  fill(8, 32, 26, 26, T.Path, District.Market);
  fill(82, 28, 34, 34, T.Sidewalk, District.TrainYard);
  fill(86, 32, 26, 26, T.Gravel, District.TrainYard);
  fill(55, 22, 10, 8, T.Sidewalk);
  fill(36, 40, 6, 8, T.Sidewalk);
  fill(78, 40, 6, 8, T.Sidewalk);
  fill(0, 62, 120, 3, T.Quay, District.Spillway);
  fill(0, 65, 120, 6, T.Water, District.Spillway);
  fill(0, 71, 120, 17, T.Quay, District.Spillway);
  fill(18, 65, 6, 6, T.Bridge); fill(57, 65, 6, 6, T.Bridge); fill(96, 65, 6, 6, T.Bridge);
  fill(57, 60, 6, 2, T.Sidewalk); fill(18, 60, 6, 2, T.Sidewalk); fill(96, 60, 6, 2, T.Sidewalk);
  // Park corner with grass beside the plaza fountain.
  fill(44, 52, 8, 6, T.Grass, District.Park); fill(66, 51, 12, 8, T.Grass, District.Park);

  // Facades: a ring of buildings with shop signs facing the streets.
  const buildings: Building[] = [];
  const add = (x: number, y: number, w: number, h: number, wall: number, d: District, sign?: string) => buildings.push({ x: X0 + x, y: Y0 + y, w, h, wall, style: rng.int(6), district: d, seed: rng.int(1e9), sign });
  const hallSigns = ["HALL OF STRAYS", "", "STATUES", "", "HALL OF STRAYS", "", "LEGENDS", ""];
  for (let i = 0, x = 22; x < 98; x += 10, i++) add(x, -2, 10, 8, 4, District.Neon, hallSigns[i % hallSigns.length] || undefined);
  // The Hall plaza covers columns 26-93 down to row 23, so these rows stop short of it; earlier they reached into
  // the plaza and their roofs could be walked on.
  for (const [x, sign] of [[0, "BANK"], [6, "MARKET"], [12, "NOODLES"], [18, ""]] as [number, string][]) add(x, 20, 6, 8, 4, District.Market, sign || undefined);
  for (const [x, sign] of [[94, "WORKSHOP"], [100, "BARBER"], [106, "ARCADE"], [112, ""]] as [number, string][]) add(x, 20, 6, 8, 4, District.TrainYard, sign || undefined);
  for (let y = 28; y < 60; y += 8) { add(-4, y, 4, 8, 2, District.Market); add(116, y, 4, 8, 2, District.TrainYard); }
  for (let x = -4; x < 124; x += 12) add(x, 88, 12, 8, 4, District.Spillway, undefined);

  const px = (tx: number) => (X0 + tx) * TILE + TILE / 2, py = (ty: number) => (Y0 + ty) * TILE + TILE;
  const stations: Station[] = [
    { id: "portal", x: px(60), y: py(33), label: "Night Shift", prompt: "Enter Night Shift" },
    { id: "merchant", x: px(18), y: py(38), label: "Merchant", prompt: "Browse today's gear" },
    { id: "locker", x: px(10), y: py(52), label: "Bank", prompt: "Open your locker" },
    { id: "board", x: px(90), y: py(38), label: "Contracts", prompt: "Read the contract board" },
    { id: "workshop", x: px(104), y: py(38), label: "Workshop", prompt: "Upgrade, salvage and craft gear" },
    { id: "mirror", x: px(106), y: py(52), label: "Barber", prompt: "Change your look" },
    { id: "shelter", x: px(72), y: py(55), label: "Shelter", prompt: "Visit the Lost Ones" },
    { id: "depths", x: px(61), y: py(84), label: "Sealed Gate", prompt: "Sealed. Something stirs on the other side.", soon: true },
    { id: "arena", x: px(97), y: py(84), label: "Sealed Gate", prompt: "Sealed. The chains are still warm.", soon: true },
  ];
  // Twelve statues in two rows along the hall.
  SPECIES_IDS.forEach((sp, i) => stations.push({ id: "statue", species: sp, x: px(31 + (i % 6) * 11), y: py(i < 6 ? 12 : 20), label: sp, prompt: "Play as this Stray" }));

  const props: Prop[] = stations.map((st) => ({
    kind: (st.id === "depths" || st.id === "arena" ? "gate" : st.id) as Prop["kind"], x: st.x, y: st.y, r: 0,
    w: st.id === "portal" ? 40 : st.id === "statue" ? 22 : st.id === "depths" || st.id === "arena" ? 96 : st.id === "shelter" ? 88 : 24, h: st.id === "portal" ? 12 : st.id === "shelter" ? 16 : 10,
    variant: st.id === "arena" ? 1 : st.id === "statue" ? SPECIES_IDS.indexOf(st.species!) : 0,
    light: { color: st.id === "portal" ? "#c39bff" : st.id === "statue" ? "#ffe8a0" : st.id === "mirror" ? "#9ae8ff" : st.soon ? "#6a7290" : "#ffd27a", radius: st.id === "portal" ? 120 : st.id === "statue" ? 44 : 64, y: -20 },
  }));
  // Fountain, market stalls, benches, trees, lamps and neon.
  props.push({ kind: "fountain", x: px(60), y: py(48), r: 0, w: 44, h: 18, variant: 0, light: { color: "#7ad8ff", radius: 90, y: -10 } });
  for (const [tx, ty] of [[14, 46], [24, 46], [28, 36], [12, 58], [26, 56]]) props.push({ kind: "stall", x: px(tx), y: py(ty), r: 0, w: 30, h: 8, variant: rng.int(4), light: { color: "#ffbf73", radius: 50, y: -18 } });
  for (const [tx, ty] of [[46, 40], [74, 40], [50, 58], [92, 56], [114, 44]]) props.push({ kind: "bench", x: px(tx), y: py(ty), r: 0, w: 22, h: 8, variant: rng.int(4) });
  for (const [tx, ty] of [[46, 54], [48, 56]]) props.push({ kind: "tree", x: px(tx), y: py(ty), r: 6, variant: rng.int(4) });
  for (const [tx, ty] of [[6, 34], [34, 34], [6, 60], [34, 60], [86, 34], [114, 34], [86, 60], [114, 60], [42, 30], [78, 30], [42, 58], [78, 58], [28, 8], [92, 8], [28, 22], [92, 22], [10, 74], [50, 74], [70, 74], [110, 74]])
    props.push({ kind: "lamp", x: px(tx), y: py(ty), r: 3, variant: 0, light: { color: ty > 62 ? "#7ad8ff" : "#ff9ee6", radius: 76, y: -38 } });
  for (const [tx, ty] of [[88, 46], [110, 58], [84, 52]]) props.push({ kind: "crate", x: px(tx), y: py(ty), r: 5, variant: rng.int(4) });
  for (const [tx, ty] of [[36, 50], [84, 44]]) props.push({ kind: "vending", x: px(tx), y: py(ty), r: 0, w: 14, h: 8, variant: rng.int(4), light: { color: "#9fe3ff", radius: 34, y: -12 } });

  // Dressing so every quarter feels lived in.
  const deco = (kind: Prop["kind"], tx: number, ty: number, r = 0, light?: Prop["light"]) => props.push({ kind, x: px(tx), y: py(ty), r, variant: rng.int(4), light });
  for (let tx = 44; tx <= 76; tx += 8) { deco("planter", tx, 30); deco("planter", tx, 60); }
  for (const tx of [45, 75]) for (let ty = 34; ty <= (tx > 60 ? 48 : 56); ty += 7) deco("planter", tx, ty);
  for (const [tx, ty] of [[50, 31], [70, 31]]) deco("neon", tx, ty, 0, { color: "#ff4fd8", radius: 60, y: -26 });
  deco("phone_booth", 77, 36, 4); deco("billboard", 43, 33); deco("hydrant", 52, 46, 3); deco("trash", 68, 46, 3);
  for (let tx = 8; tx <= 32; tx += 6) deco("lantern_string", tx, 32, 0, { color: "#ffbf73", radius: 40, y: -30 });
  for (let tx = 8; tx <= 32; tx += 8) deco("lantern_string", tx, 50, 0, { color: "#ffbf73", radius: 40, y: -30 });
  for (const [tx, ty] of [[6, 42], [32, 42], [20, 60], [8, 46], [30, 52]]) deco(ty % 2 ? "crate" : "barrel", tx, ty, 5);
  deco("dumpster", 36, 58, 0); deco("vending", 6, 38, 0, { color: "#9fe3ff", radius: 34, y: -12 });
  for (const [tx, ty] of [[88, 34], [112, 36], [96, 34], [108, 60], [88, 60]]) deco(tx % 2 ? "crate" : "barrel", tx, ty, 5);
  deco("container", 112, 50, 0); deco("neon", 100, 30, 0, { color: "#5af0ff", radius: 60, y: -26 }); deco("billboard", 84, 33);
  for (let tx = 30; tx <= 90; tx += 11) { deco("bush", tx + 5, 9); deco("bush", tx + 5, 23); }
  for (const tx of [28, 92]) deco("neon", tx, 15, 0, { color: "#ffd25c", radius: 70, y: -26 });
  for (let tx = 2; tx < 118; tx += 7) { deco("bollard", tx, 63, 2); deco("bollard", tx + 3, 71, 2); }
  for (const [tx, ty] of [[12, 80], [44, 82], [80, 80], [112, 82]]) deco("crate", tx, ty, 5);
  deco("container", 6, 84, 0); deco("wagon", 108, 76, 0);

  const lights = props.filter((p) => p.light).map((p) => ({ x: p.x, y: p.y + p.light!.y, r: p.light!.radius, color: p.light!.color }));
  for (let x = 42; x < 80; x += 6) lights.push({ x: (X0 + x) * TILE, y: (Y0 + 29) * TILE, r: 44, color: rng.chance(0.5) ? "#ff4fd8" : "#5af0ff" });
  for (let x = 4; x < 120; x += 10) lights.push({ x: (X0 + x) * TILE, y: (Y0 + 68) * TILE, r: 50, color: "#3a7ad8" });

  // Walk points for the townsfolk: plaza, market, workshop row, hall and quay.
  const walk: { x: number; y: number }[] = [];
  for (const [tx, ty] of [[50, 36], [70, 36], [54, 44], [66, 44], [48, 50], [72, 50], [16, 42], [22, 52], [30, 44], [94, 44], [102, 48], [96, 54], [40, 14], [60, 16], [80, 14], [20, 78], [60, 76], [100, 78], [40, 76]]) walk.push({ x: px(tx), y: py(ty) - 8 });

  const map: CityMap = {
    seed: 77, tiles, district, buildings, props, lights,
    spawn: { x: px(60), y: py(40) },
    plazas: [], lots: [], roadsV: [], roadsH: [],
  };
  return { map, stations, walk };
}

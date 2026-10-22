import { Rng } from "../core/rng";
import { District, MAP_H, MAP_W, T, TILE, idx, type Building, type CityMap, type Prop } from "./map";

// The Undercity: a small enclosed neon market. Built on the same CityMap format
// so the city renderer, lighting and collision work unchanged.
export type StationId = "portal" | "locker" | "mirror" | "board" | "workshop";
export type Station = { id: StationId; x: number; y: number; label: string; prompt: string };

const X0 = 104, Y0 = 104, W = 40, H = 28;

export function generateHub(): { map: CityMap; stations: Station[] } {
  const rng = new Rng(77);
  const tiles = new Uint8Array(MAP_W * MAP_H).fill(T.Building);
  const district = new Uint8Array(MAP_W * MAP_H).fill(District.Neon);
  const set = (x: number, y: number, t: T) => { tiles[idx(x, y)] = t; };
  for (let y = Y0; y < Y0 + H; y++) for (let x = X0; x < X0 + W; x++) set(x, y, T.Sidewalk);
  for (let y = Y0 + 4; y < Y0 + H - 4; y++) for (let x = X0 + 6; x < X0 + W - 6; x++) set(x, y, T.Plaza);
  // A canal along the bottom edge with a bridge in the middle.
  for (let x = X0; x < X0 + W; x++) for (let y = Y0 + H - 2; y < Y0 + H; y++) set(x, y, x >= X0 + 17 && x < X0 + 23 ? T.Bridge : T.Water);

  // Facades on every side; the north row carries shop signs.
  const buildings: Building[] = [];
  const signs = ["LOCKERS", "ARCADE", "NOODLES", "WORKSHOP", "TATTOO", "24H"];
  let s = 0;
  for (let x = X0 - 4; x < X0 + W + 4; x += 8) buildings.push({ x, y: Y0 - 12, w: 8, h: 12, wall: 4, style: rng.int(6), district: District.Neon, seed: rng.int(1e9), sign: signs[s++ % signs.length] });
  for (let y = Y0; y < Y0 + H; y += 7) {
    buildings.push({ x: X0 - 6, y, w: 6, h: 7, wall: 2, style: rng.int(6), district: District.Market, seed: rng.int(1e9) });
    buildings.push({ x: X0 + W, y, w: 6, h: 7, wall: 2, style: rng.int(6), district: District.Market, seed: rng.int(1e9) });
  }
  for (let x = X0 - 6; x < X0 + W + 6; x += 10) buildings.push({ x, y: Y0 + H, w: 10, h: 8, wall: 3, style: rng.int(6), district: District.Spillway, seed: rng.int(1e9) });

  const px = (tx: number) => tx * TILE + TILE / 2, py = (ty: number) => ty * TILE + TILE;
  const stations: Station[] = [
    { id: "portal", x: px(X0 + 20), y: py(Y0 + 6), label: "Night Shift", prompt: "Enter Night Shift" },
    { id: "locker", x: px(X0 + 4), y: py(Y0 + 2), label: "Locker", prompt: "Open your locker" },
    { id: "mirror", x: px(X0 + 35), y: py(Y0 + 2), label: "Mirror", prompt: "Change your look" },
    { id: "board", x: px(X0 + 9), y: py(Y0 + 18), label: "Class board", prompt: "Classes and unlocks" },
    { id: "workshop", x: px(X0 + 31), y: py(Y0 + 18), label: "Workshop", prompt: "Workshop (coming soon)" },
  ];
  const props: Prop[] = stations.map((st) => ({
    kind: st.id as Prop["kind"], x: st.x, y: st.y, r: 0, w: st.id === "portal" ? 40 : 24, h: st.id === "portal" ? 12 : 10, variant: 0,
    light: { color: st.id === "portal" ? "#c39bff" : st.id === "mirror" ? "#9ae8ff" : "#ffd27a", radius: st.id === "portal" ? 110 : 60, y: -20 },
  }));
  // Market dressing.
  for (const [tx, ty, kind] of [[X0 + 2, Y0 + 9, "stall"], [X0 + 37, Y0 + 9, "stall"], [X0 + 2, Y0 + 14, "vending"], [X0 + 37, Y0 + 14, "vending"], [X0 + 14, Y0 + 22, "bench"], [X0 + 25, Y0 + 22, "bench"], [X0 + 12, Y0 + 5, "planter"], [X0 + 28, Y0 + 5, "planter"]] as [number, number, Prop["kind"]][])
    props.push({ kind, x: px(tx), y: py(ty), r: 0, w: kind === "bench" ? 22 : kind === "stall" ? 30 : 14, h: 8, variant: rng.int(4), light: kind === "stall" ? { color: "#ffbf73", radius: 46, y: -18 } : kind === "vending" ? { color: "#9fe3ff", radius: 34, y: -12 } : undefined });
  for (const tx of [X0 + 1, X0 + 13, X0 + 26, X0 + 38]) for (const ty of [Y0 + 1, Y0 + 24]) props.push({ kind: "lamp", x: px(tx), y: py(ty), r: 3, variant: 0, light: { color: "#ff9ee6", radius: 70, y: -38 } });

  const lights = props.filter((p) => p.light).map((p) => ({ x: p.x, y: p.y + p.light!.y, r: p.light!.radius, color: p.light!.color }));
  for (let x = X0 + 6; x < X0 + W - 6; x += 5) lights.push({ x: x * TILE, y: (Y0 + 4) * TILE, r: 40, color: rng.chance(0.5) ? "#ff4fd8" : "#5af0ff" });
  const map: CityMap = {
    seed: 77, tiles, district, buildings, props, lights,
    spawn: { x: px(X0 + 20), y: py(Y0 + 11) },
    plazas: [], lots: [], roadsV: [], roadsH: [],
  };
  return { map, stations };
}

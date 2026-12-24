// The regions of the open world round the Undercity and the things in it a Stray can use. Data only: world/hub.ts puts
// them on the map, game/spots.ts brings them to life. Everything in here is cosmetic; nothing changes the Night Shift.
import { District, MAP_H, MAP_W, TILE, idx, type CityMap } from "./map";

export type RegionId = "hall" | "plaza" | "market" | "workshop" | "canal" | "frost" | "springs" | "graves" | "woods" | "heights" | "meadow" | "beach" | "marsh";
export type Region = { id: RegionId; name: string; line: string; color: string };
export const REGIONS: Record<RegionId, Region> = {
  hall: { id: "hall", name: "Hall of Wakers", line: "Twelve legends, and one empty plinth.", color: "#ffd25c" },
  plaza: { id: "plaza", name: "Night Plaza", line: "All ways out of the night begin here.", color: "#c39bff" },
  market: { id: "market", name: "Lantern Market", line: "Fresh at midnight, gone by one.", color: "#ff9a4a" },
  workshop: { id: "workshop", name: "Workshop Row", line: "If it rattles, it still works.", color: "#5af0ff" },
  canal: { id: "canal", name: "The Canal", line: "Two gates, and water that remembers.", color: "#6ab4ff" },
  frost: { id: "frost", name: "The Cold Store", line: "The old ice factory sprang a leak. Nobody turned it off.", color: "#a8e4ff" },
  springs: { id: "springs", name: "Blossom Springs", line: "Warm water, soft petals, no shoes.", color: "#ffa8d0" },
  graves: { id: "graves", name: "Nine Lives Cemetery", line: "Eight of them rest here.", color: "#9affc8" },
  woods: { id: "woods", name: "Whisper Woods", line: "The trees repeat what you tell them.", color: "#7ae08a" },
  heights: { id: "heights", name: "Halfpipe Heights", line: "No brakes above this line.", color: "#ff5a9a" },
  meadow: { id: "meadow", name: "Moon Meadow", line: "What grows here grows at night.", color: "#ffe28a" },
  beach: { id: "beach", name: "Glimmer Beach", line: "The sea glows when it is stepped on.", color: "#5affe0" },
  marsh: { id: "marsh", name: "Mirewood Marsh", line: "Follow the lights. Or better, do not.", color: "#b4ff5a" },
};
const BIOME: Partial<Record<number, RegionId>> = { [District.Frost]: "frost", [District.Springs]: "springs", [District.Graves]: "graves", [District.Woods]: "woods", [District.Heights]: "heights", [District.Meadow]: "meadow", [District.Beach]: "beach", [District.Marsh]: "marsh" };
/** The region under a point; the town is divided by its quarters (rough rectangles in tiles). */
export const TOWN = { x: 68, y: 84, w: 120, h: 88 };
export function regionAt(map: CityMap, x: number, y: number): Region {
  const tx = Math.max(0, Math.min(MAP_W - 1, Math.floor(x / TILE))), ty = Math.max(0, Math.min(MAP_H - 1, Math.floor(y / TILE))), b = BIOME[map.district[idx(tx, ty)]];
  if (b) return REGIONS[b];
  const u = tx - TOWN.x, v = ty - TOWN.y;
  return REGIONS[v < 26 ? "hall" : v >= 61 ? "canal" : u < 39 ? "market" : u >= 81 ? "workshop" : "plaza"];
}

export type SpotKind =
  | "stamp" // a post with a paw stamp: one per region, fills the passport
  | "toy" // a lost toy (n = which): found once, then it lies in the Shelter garden
  | "sit" // bench, log, towel, swing seat: sit down until you move
  | "read" // a sign, an epitaph, a note nailed to a tree (text)
  | "soak" // the hot springs
  | "lantern" // stone lanterns; all of them lit bring a storm of petals
  | "bell" // the bell of Nine Lives
  | "shroom" // mushrooms that sing when stepped on (n = note); no key needed
  | "telescope" | "campfire"
  | "tag" // a wall to spray your mark on
  | "snowman" // built in three rounds
  | "bottle" // a message from the sea
  | "food" // a cart: something warm to hold (n = which)
  | "beacon" // the lamp of the lighthouse
  | "cauldron" // stirs a colour for your trail
  | "fish" // a bucket and a rod at the water (n = which water, data/fish; game/fishing)
  | "boards"; // the rack with the skateboards (game/skate)
export type Spot = {
  id: string; kind: SpotKind; x: number; y: number; // feet, world pixels
  name: string; // shown over it: "Stone lantern"
  use: string; // what the key does: "Light it"
  hint: string; // one plain sentence, shown the first time and whenever one stands close
  region: RegionId; n?: number; text?: string; face?: -1 | 1;
  up?: number; // how high above the feet the marker floats (default 34)
};
/** Cosmetic progress in the open world, kept in the profile as `world`. */
export type WorldSave = { stamps: string[]; toys: string[]; seen: string[]; lit: string[]; tags: Record<string, number>; board?: string; boards?: string[]; best?: number; notes?: string[]; critters?: string[]; fish?: Record<string, [number, number]>; float?: string };
export const emptyWorld = (): WorldSave => ({ stamps: [], toys: [], seen: [], lit: [], tags: {} });

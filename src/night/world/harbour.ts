// Rope's End: the little harbour in front of Glimmer Beach, built out into the sea from the old jetty. Five places to fish
// (game/fishing), each over another kind of water: where the canal's leftovers drift in, behind the tide mill, at the deep
// end, at the weed bank and on an ice floe that ran aground. Positions are tiles.
import { T, TILE, type PropKind } from "./map";
import type { Land, Pt } from "./land";

/** Where the wheel of the tide mill turns: its middle, in pixels (drawn by game/fishing). */
export const WHEEL = { x: Math.round(68.2 * TILE), y: Math.round(238.4 * TILE) };
/** The hole in the floe. */
export const HOLE = { x: Math.round(105.4 * TILE), y: Math.round(245.4 * TILE) };
const float = { r: 0, w: undefined, h: undefined };

export function harbour(L: Land) {
  const planks = (pts: Pt[], w: number) => L.trail(pts, w, T.Bridge, { margin: 1, rough: 0 }), legs = (...at: Pt[]) => { for (const [x, y] of at) L.put("w_jetty", x, y); };
  // The ways: from the jetty to the harbour and on, a second way back to the beach, and one out to the deep end.
  planks([[122.6, 221.4], [114, 223], [104, 225.6], [96, 230]], 3); planks([[88.6, 232], [98, 232]], 6.4); planks([[98.4, 216.4], [98, 223], [96.4, 230]], 2.4);
  planks([[89.4, 233.4], [83, 236.6], [76, 238.6]], 2.4); planks([[71, 239.4], [77, 239.4]], 5);
  planks([[95, 234.4], [97, 239], [98.4, 243]], 2.4); planks([[124.6, 224.4], [134, 227], [143, 230.4], [151, 234.6]], 3); planks([[151, 236], [157, 236]], 5.4); planks([[150, 238], [146, 241.4], [139.6, 243]], 2.4);
  // The floe, and the bank where the marsh leaks out.
  L.blob(103.6, 245.2, 8, 4, T.Snow, { rough: 0.16, keep: true }); L.blob(133, 243.6, 7.6, 3.4, (x, y) => (L.at(x, y) === T.Bridge ? null : L.n(x, y, 4, 71) > 0.52 ? T.Grass : T.Mud), { rough: 0.2, keep: true });
  legs([106, 227], [112, 225.4], [118, 224], [130, 228], [138, 231], [146, 234], [85, 237.4], [80, 239.6], [94, 238]);

  // The harbour: an office on stilts, whatever the nets brought up, two boats and a light for whoever comes back late.
  L.put("w_stilthut", 95.4, 231.2, 1); L.many("w_crate2", [[90.4, 230.4], [92, 230], [91, 231.6]], (i) => i, { r: 0 }); L.put("w_net", 98.8, 234.4, 0, { r: 0 }); L.put("w_anchor", 100, 230.6, 0, { r: 0 });
  L.put("w_boatmoored", 92, 237.6, 2, float); L.put("w_rowboat", 101.6, 228.6, 2, float); L.put("w_barrelraft", 86, 227.4, 0, float); L.put("w_buoy", 82.4, 230.6, 0, { r: 0 }); L.put("w_buoy", 107, 235, 1, { r: 0 });
  L.many("w_tiki", [[99.4, 229.6], [88, 229.8], [116.6, 221.6], [104.6, 223.8], [135.4, 225.6], [145.6, 230], [150.6, 233.6]], (i) => i, { r: 0 });
  // The tide mill.
  L.put("w_stilthut", 74.4, 238.8, 0); L.put("w_goods", 77.6, 238.2, 0, { r: 0 }); L.put("w_tiki", 78.6, 237.4, 0, { r: 0 }); L.many("w_searock", [[66, 242.6], [63.4, 236]], (i) => i + 1, float);
  // The deep end: a bench for the one who waits, a parasol against the moon.
  L.put("w_parasol", 153.4, 235, 1, { r: 0 }); L.put("w_deckchair", 152.2, 236.4, 1, { r: 0 }); L.put("w_surf", 158, 234.6, 3, { r: 0 }); L.put("w_buoy", 168, 240, 0, { r: 0 }); L.put("w_searock", 163.6, 243.4, 2, float); L.put("w_rowboat", 156, 240.6, 0, float);
  // The floe has brought some of its own things along.
  L.put("w_iceshard", 98.6, 244.4, 1, { r: 0 }); L.put("w_iceshard", 109, 244, 2, { r: 0 }); L.put("w_snowfir", 101, 243.4, 1); L.put("w_snowpile", 108.4, 247, 1, { r: 0 }); L.put("w_sled", 100.6, 246.8, 0, { r: 0 }); L.put("w_iceblock", 107.2, 243.6, 1, { r: 0 });
  // The weed bank.
  L.put("w_canoe", 141, 246.4, 0, float); L.many("w_mangrove", [[137.4, 242.2], [129.6, 241.8]], (i) => i, { r: 0 }); L.put("w_bug", 134.4, 242.4, 0, { r: 0 }); L.put("w_mossrock", 131.4, 245.4, 1);
  for (const [x, y] of [[126, 241.6], [127.4, 246.6], [129, 247.2], [136, 247], [139.4, 245.6], [125, 245.8], [132.6, 240.4], [140.4, 241.8]]) L.put("w_reed", x, y, undefined, { r: 0 });
  for (const [x, y] of [[122.4, 240.4], [120.6, 246], [117, 242], [143.6, 244.6]]) L.put("w_lily", x, y, undefined, { r: 0 });

  // Five places to fish. n: which water (data/fish), face: where one throws.
  const fish = (x: number, y: number, face: -1 | 1, n: number, name: string, hint: string) => L.spot("fish", "beach", x, y, name, "Take the rod", hint, { n, face, up: 46 });
  fish(88.4, 232.4, -1, 0, "Harbour basin", "Throw at a shadow. Whatever the town drops into the canal ends up here."); fish(71.4, 240.2, -1, 1, "Tide mill", "Throw at a shadow. The wheel keeps the water busy."); fish(157.6, 236.6, 1, 2, "The deep end", "Throw at a shadow. It is a long way down from here.");
  fish(128.4, 244.2, -1, 3, "Weed bank", "Throw at a shadow. Some of them are looking back."); fish(103.4, 245.8, 1, 4, "Hole in the ice", "Somebody has kept it open. Let the line down and wait.");
  L.put("w_witchsign" as PropKind, 97.4, 217, 0, { r: 0 }); L.spot("read", "beach", 97.4, 217, "Harbour rules", "Read them", "The rules of Rope's End. There are four.", { text: "harbour" });
  L.spot("sit", "beach", 152.2, 236.6, "Deckchair at the deep end", "Sit down", "The reservation says Nobody, so it is yours.", { up: 30, face: 1, n: 5 });
}

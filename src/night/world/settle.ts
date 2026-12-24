// What people and animals made of the eight regions: one picture in the middle of each, a few smaller ones to find, and
// the traces of whoever lives there. Nothing is strewn; every line below has a reason. Positions are tiles.
import { District as D, MAP_H, MAP_W, T, idx, type PropKind } from "./map";
import type { Land, Pt } from "./land";
import { harbour } from "./harbour";

export function settle(L: Land) {
  frost(L); springs(L); graves(L); woods(L); heights(L); meadow(L); beach(L); marsh(L); townSpots(L); harbour(L);
}
const clear = (L: Land, x: number, y: number, rx: number, ry: number, t: T | null = null) => L.blob(x, y, rx, ry, (u, v) => { const way = L.keep[idx(u, v)] === 1; L.keep[idx(u, v)] = 1; const o = L.at(u, v); return t !== null && !way && o !== T.Water && o !== T.Bridge && o !== T.Ice ? t : null; }, { rough: 0.16 });
const is = (L: Land, d: number, ...ts: T[]) => (x: number, y: number) => L.dist(x, y) === d && ts.includes(L.at(x, y));

/** The Cold Store. A pipe burst years ago; what ran out made the lake. The watchman stayed. */
function frost(L: Land) {
  clear(L, 34, 23, 13, 6, T.Snow); clear(L, 36, 45, 23, 16.5); clear(L, 56, 32, 5, 4, T.Snow);
  L.put("w_icefactory", 34, 25.6, 0); L.put("w_frozenpipe", 47.4, 26.4, 0); L.put("w_iceshard", 27, 31.4, 0); L.put("w_iceshard", 40.6, 31, 1); L.put("w_iceshard", 43.4, 32.6, 2); L.put("w_iceshard", 24.6, 33, 3); L.put("w_icicles", 32.6, 31, 0);
  // Ice blocks, stacked for a delivery that never went out, and a sled half loaded.
  L.many("w_iceblock", [[22.4, 26.6], [24, 27.2], [20.8, 27.8], [22.8, 28.6], [45.4, 29.6]], (i) => i); L.put("w_sled", 18.8, 29.4, 0); L.put("crate", 26, 28, 1, { r: 5 });
  // The watchman's cabin on the east shore: heater, wood pile, his skis at the wall.
  L.put("w_cabin", 58.6, 33.4, 0); L.put("w_heater", 54.8, 35); L.put("w_skis", 62, 33.8); L.put("w_logseat", 53.2, 36.4, 0); L.put("w_log", 62.6, 36, 1); L.put("w_cart", 54.6, 41, 1);
  // Somebody camps out on the ice; somebody else has been building snowmen for them to look at.
  L.put("w_igloo", 23, 46.4); L.put("w_sled", 27, 47.6, 2); L.put("w_snowman", 48.8, 58.6, 2); L.put("w_snowman", 50.6, 59.8, 1);
  L.many("w_snowpile", [[56.8, 60], [17.2, 34.6], [47, 60.4]], (i) => i); L.many("w_snowrock", [[14.6, 44], [15.8, 46.4], [53.6, 52.6], [42, 60.6]], (i) => i); L.put("w_snowfir", 9.6, 66, 1); L.put("w_snowfir", 44, 74, 2);
  L.sow([5, 10, 68, 84], [["w_snowbush", 3], ["w_snowrock", 1.4], ["w_snowtree", 0.6]], 0.012, is(L, D.Frost, T.Snow), 11);
  L.spot("stamp", "frost", 52, 30.4, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 52, 30.4);
  L.spot("campfire", "frost", 54.8, 35.2, "Patio heater", "Warm your paws", "Sit down and listen for a while.", { up: 40 });
  L.spot("food", "frost", 54.6, 41.4, "Cocoa cart", "Take a cup", "Cocoa on the house. It is cold out here.", { n: 1, up: 58 });
  L.spot("snowman", "frost", 44.6, 58.8, "Snow", "Build a snowman", "Three rounds of rolling and it looks back at you.");
  L.spot("read", "frost", 41.4, 27.6, "Delivery note", "Read it", "Somebody left it frozen to the door.", { text: "delivery" });
  toys(L, "frost", [[21.2, 24.6], [8.6, 58]]);
}

/** Blossom Springs. The river falls out of the mountain, half of it hot. */
function springs(L: Land) {
  clear(L, 130, 28, 14, 7); clear(L, 150, 40, 14, 9, T.Grass); clear(L, 113, 47, 14, 10); clear(L, 128, 73, 8, 5); clear(L, 167, 29, 6, 5, T.Grass);
  L.put("w_bathhouse", 129.6, 30.4, 0); L.put("w_bucket", 137, 31.6, 0); L.put("w_bucket", 138.4, 32.2, 1); L.put("w_bathstool", 139.6, 33); L.put("w_teahouse", 167, 29.2); L.put("w_cafe", 162.6, 31.6, 1); L.put("w_windchime", 171, 32); L.put("w_eargate", 128.2, 75.4, 0, { r: 0, w: undefined, h: undefined });
  for (const x of [125.2, 131.2]) L.props.push({ kind: "w_mooring", x: Math.round(x * 16), y: Math.round(75.2 * 16), r: 5, variant: 0 }); // the feet of the gate block, its middle does not
  // Nine stone lanterns along the way up, all of them dark until somebody comes.
  const lanterns: Pt[] = [[124.6, 70.4], [133.8, 67], [135.4, 61], [141, 56.4], [133.6, 47.4], [128.4, 41], [139.6, 38.6], [152.4, 49.4], [161.4, 37.4]];
  lanterns.forEach(([x, y], i) => { L.put("w_stonelantern", x, y, 0); L.spot("lantern", "springs", x, y, "Stone lantern", "Light it", "Nine of these stand in the valley. Nobody has lit them all in a long time.", { n: i, up: 42 }); });
  // Cherry trees where the water runs, each leaning over it.
  L.many("w_cherry", [[103.6, 42], [101.8, 47.6], [108, 57], [119.6, 55.6], [125.4, 49.8], [141.4, 50.6], [158.6, 48.6], [160, 41], [146.4, 32.6], [120.6, 38.4], [137, 70.6], [120.8, 66.4], [171.6, 27], [115, 28]], (i) => i);
  L.many("w_lily", [[108.6, 45.4], [110, 49.8], [117.4, 44.8], [118.6, 49], [113.6, 51.6]], (i) => i, { r: 0 }); L.many("w_mossrock", [[106.4, 52.4], [121.4, 46.4], [148, 34.4], [152.8, 39.8], [159.8, 36.2], [139.6, 47.4], [115.6, 23]], (i) => i); L.many("w_reed", [[104, 50.6], [116.8, 54.4], [122.6, 52]], (i) => i);
  L.many("bench", [[118.6, 41.4], [143.6, 60.8]], 1, { w: 22, h: 8 }); L.fence("w_bfence", [[141, 31], [147, 31]]); L.fence("w_bfence", [[158, 48.6], [158, 53]]);
  L.sow([68, 8, 192, 84], [["w_flowers", 4], ["w_fern", 2], ["w_shrub", 1.5], ["w_blossom", 1.2], ["w_grassclump", 3]], 0.03, is(L, D.Springs, T.Grass), 13);
  L.spot("stamp", "springs", 132.8, 58.4, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 132.8, 58.4);
  L.spot("soak", "springs", 150, 42.2, "Hot spring", "Get in", "Warm water straight out of the mountain. Shoes off.", { up: 30 }); L.spot("soak", "springs", 143.4, 50.2, "Hot spring", "Get in", "Warm water straight out of the mountain. Shoes off.", { up: 30 });
  L.spot("sit", "springs", 118.6, 41.4, "Bench by the pond", "Sit down", "The koi come closer when you are still."); L.spot("read", "springs", 136.6, 34.4, "House rules", "Read them", "The rules of the bath house.", { text: "bath" }); L.put("w_signpost", 136.6, 34.4, 0);
  toys(L, "springs", [[172.6, 60.4], [106, 26.4]]);
}
type Pt4 = [number, number, number, number];

/** Nine Lives Cemetery. For every animal somebody loved; eight graves on the hill belong to the same cat. */
function graves(L: Land) {
  clear(L, 221, 42, 20, 22); clear(L, 221, 25, 9, 6); clear(L, 204, 64, 6, 5);
  L.trail([[221, 48], [212, 46], [206, 40], [208, 31], [216, 27]], 2.4, T.Gravel); L.trail([[221, 48], [230, 46], [236, 40], [234, 31], [226, 27]], 2.4, T.Gravel); L.trail([[236, 40], [241, 44], [242, 52]], 2.2, T.Gravel);
  L.put("w_crypt", 221, 26.6); L.put("w_catangel", 221, 40.6); L.put("w_chapel", 240.6, 57.4); L.put("w_belltower", 205.4, 62.4);
  // The graves lie in arcs round the stone cat, the oldest closest to her.
  const c: Pt = [221, 37]; let q = 0;
  for (const [R, a0, a1, n] of [[7.4, 0.35, 2.8, 5], [10.8, 0.15, 2.98, 8], [14.4, 0.1, 1.2, 5], [14.4, 1.94, 3.04, 5]] as [number, number, number, number][]) for (let i = 0; i < n; i++) {
    const a = a0 + ((a1 - a0) * i) / (n - 1), x = c[0] + Math.cos(a) * R * 1.12, y = c[1] + Math.sin(a) * R * 0.92 + 1; if (L.at(x, y) !== T.Grass) continue;
    const v = (q * 7) % 10; L.put("w_tomb", x, y, v); if (q % 3 === 0) L.put("w_candles", x + 1.1, y + 0.3, q); else if (q % 5 === 1) L.put("w_wreath", x - 0.9, y + 0.4, q);
    if (q % 2 === 0) L.spot("read", "graves", x, y + 0.3, "Headstone", "Read it", "Somebody still brings flowers.", { text: `grave-${q >> 1}`, up: 30 }); q++;
  }
  L.put("w_opengrave", 233.4, 52.6); L.put("w_telescope", 246, 30, 0, { variant: 0 }); L.props.pop();
  for (const [x, y] of [[214.8, 60.6], [218.4, 62.4], [217.4, 34], [224.8, 34], [211, 48.6], [231.6, 48.8], [238.4, 46.6]]) L.put("w_graveLamp", x, y);
  L.fence("w_iron", [[202, 57], [202, 22]]); L.fence("w_iron", [[203, 57], [213, 57]]); L.put("w_iron", 216, 58.4, 3, { r: 0, w: undefined, h: undefined }); L.fence("w_iron", [[219, 57], [235, 57]]);
  L.many("w_dead", [[205.6, 27], [237.6, 26.6], [207.8, 52.4], [246, 62], [199, 68.6], [229.6, 61]], (i) => i); L.put("bench", 226.8, 43.6, 2, { w: 22, h: 8 }); L.many("w_boulder", [[199, 40], [212.6, 21.4]], (i) => i);
  L.sow([188, 8, 250, 84], [["w_grassclump", 4], ["w_fern", 1], ["w_shrub", 0.5], ["w_rock", 0.7]], 0.02, is(L, D.Graves, T.Grass), 12);
  L.spot("stamp", "graves", 211.6, 60.2, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 211.6, 60.2);
  L.spot("bell", "graves", 205.4, 63, "The bell of Nine Lives", "Ring it", "Once for every life. Somebody always hears it.", { up: 80 }); L.spot("sit", "graves", 226.8, 43.6, "Bench", "Sit down", "The stone cat looks past you, up to the hill.");
  toys(L, "graves", [[243.6, 25], [198.6, 50.4]]);
}

/** Whisper Woods. Dark until the way opens and there it stands, with light in its windows. */
function woods(L: Land) {
  clear(L, 27, 121, 12, 9, T.Grass); clear(L, 50, 100, 6.4, 5, T.Litter); clear(L, 29, 150, 6, 4.4, T.Litter); clear(L, 48, 158, 7, 5, T.Grass); clear(L, 14, 104, 4, 3.4, T.Litter); clear(L, 42, 92, 4, 3, T.Litter);
  L.put("w_giant", 25, 121.6, 0); L.put("w_logseat", 33.4, 125.6, 0); L.put("w_stump", 31.4, 126.8, 1); L.put("w_signpost", 40.4, 114.8, 1); L.many("w_bigshroom", [[17, 122.4], [33.6, 119]], (i) => i); L.many("w_shroom", [[19.4, 124.4], [30.4, 121.8], [16.4, 119]], (i) => i);
  // A ring of mushrooms, each with its own note.
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 6.283 - 1.2, x = 50 + Math.cos(a) * 4.4, y = 100.4 + Math.sin(a) * 3.2; L.put("w_bigshroom", x, y, i, { r: 0 }); L.spot("shroom", "woods", x, y, "Singing mushroom", "Step on it", "It answers when you step on it.", { n: i, up: 44 }); }
  // Two friends camp by the brook every summer and never went home from the last one.
  L.put("w_campfire", 29, 150.4); L.put("w_tent", 25.4, 148.6, 0); L.put("w_tent", 33.4, 148.2, 2); L.put("w_logseat", 29.2, 153, 1); L.put("w_guitar", 31.4, 152.6); L.put("w_backpack", 26.4, 151.4); L.put("w_washing", 34.8, 153, 1);
  // Older than the wood: three stones nobody moved.
  L.many("w_standing", [[45.4, 157], [48.2, 155.4], [51, 157.2]], (i) => i); L.many("w_moonflower", [[46.8, 159.8], [49.6, 160.2], [48.2, 158.6]], (i) => i);
  L.put("w_cabin", 14, 103, 1); L.put("w_beehive", 17.4, 105.4, 0); L.put("w_log", 9.8, 105.6, 2); L.many("w_log", [[43.4, 121.4], [22.6, 97], [37.4, 142.6]], (i) => i); L.many("w_stump", [[41, 93.6], [43.4, 92.4], [42.6, 94.6]], (i) => i); L.put("w_barrow", 44.4, 94.4, 0);
  L.sow([5, 82, 68, 176], [["w_fern", 6], ["w_shrub", 1.2], ["w_mossrock", 0.7], ["w_shroom", 0.9], ["w_rock", 0.6], ["w_stump", 0.4]], 0.085, is(L, D.Woods, T.Litter, T.Grass), 8);
  L.spot("stamp", "woods", 38.6, 119.6, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 38.6, 119.6);
  L.spot("campfire", "woods", 29, 151.2, "Campfire", "Sit down", "There is always room for one more, and always another story."); L.spot("sit", "woods", 33.4, 125.6, "Log", "Sit down", "From here you can see all the windows of the old tree.");
  L.spot("read", "woods", 48.2, 156, "Standing stones", "Read them", "The marks are paw prints. They go round in a circle.", { text: "stones", up: 52 });
  toys(L, "woods", [[8.6, 126], [43.6, 90.4]]);
}

/** Halfpipe Heights. A tower block was planned here. The foundations turned out to be much better. */
function heights(L: Land) {
  clear(L, 224, 113, 20, 15); clear(L, 224, 138, 20, 12); clear(L, 202, 114, 8, 7);
  L.blob(224, 113, 18, 12.5, T.Yard, { rough: 0.12 }); L.blob(225, 138, 17, 10, T.Yard, { rough: 0.14 }); L.blob(202, 114.4, 6.4, 5, T.Sidewalk, { rough: 0.12 }); L.trail([[222, 104], [221, 116], [214, 124], [216, 134], [222, 138]], 6, T.Yard);
  L.motifs.push({ kind: "mural", x: 226 * 16, y: 139 * 16, r: 190 });
  L.put("w_halfpipe", 230, 109.4); L.put("w_flood", 219.4, 106.6); L.put("w_flood", 240.6, 108.4); L.put("w_skateshop", 201.4, 115); L.put("w_boardrack", 206.4, 116); L.put("w_boombox", 217, 119); L.put("w_bleacher", 234, 121.6); L.put("w_watertower", 243, 94); L.put("w_flood", 236.4, 131);
  const rail = (x: number, y: number, v: 0 | 1) => { L.put("w_grindrail", x, y, v, { r: 0, w: undefined, h: undefined }); const X = x * 16, Y = y * 16; L.skate.rails.push(v === 0 ? { x0: X - 34, y0: Y - 2, x1: X + 34, y1: Y - 2 } : { x0: X, y0: Y - 66, x1: X, y1: Y - 2 }); };
  const ramp = (x: number, y: number, v: 0 | 1) => { L.put("w_rampup", x, y, v, { r: 0, w: undefined, h: undefined }); L.skate.ramps.push({ x: x * 16 - 22, y: y * 16 - 22, w: 44, h: 24, dir: v ? "w" : "e" }); };
  ramp(212, 137.6, 0); rail(220, 137.1, 0); rail(224.25, 137.1, 0); rail(228.5, 137.1, 0); ramp(236.6, 137.6, 1); rail(228, 143, 0); L.put("w_funbox", 226, 134); rail(214.4, 128.6, 1); rail(222.4, 117.6, 0); L.skate.rails.push({ x0: 226 * 16 - 30, y0: 134 * 16 - 12, x1: 226 * 16 + 30, y1: 134 * 16 - 12 });
  L.put("w_quarter", 238.4, 144.6, 1); L.put("w_quarter", 219, 130.4, 0); L.put("w_stairset", 209.4, 108.4); L.many("w_tyres", [[211, 119.6], [240.4, 118]], (i) => i); L.many("w_barrier", [[212.6, 146.4], [215, 147.4], [241, 128.6]], (i) => i);
  // The wall at the back of the lower deck belongs to whoever got there last.
  L.many("w_tagwall", [[222.6, 126.8], [229.4, 126.8]], (i) => i); L.put("w_tagwall", 236.2, 126.8, 3); L.put("w_spraycans", 239.8, 127.4); L.many("w_tagwall", [[207.6, 101.4]], 2);
  L.many("container", [[197.4, 108.6], [198, 111.4]], (i) => i); L.put("wagon", 240, 152.4, 1); L.put("bench", 217.4, 121, 3, { w: 22, h: 8 }); L.put("vending", 197.4, 116.4, 2, { w: 14, h: 8, light: { color: "#9fe3ff", radius: 34, y: -12 } });
  for (const [x, y] of [[193, 124.4], [209, 126.6], [216.4, 109.8], [232.6, 147.6], [222.8, 160], [206.4, 82.6]]) L.put("lamp", x, y, 0, { r: 3, light: { color: "#ff9ec8", radius: 80, y: -38 } });
  L.sow([188, 82, 250, 172], [["w_grassclump", 4], ["w_shrub", 1], ["w_rock", 0.8], ["w_flowers", 0.8]], 0.02, is(L, D.Heights, T.Grass, T.Gravel), 10);
  L.spot("stamp", "heights", 207.4, 111.4, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 207.4, 111.4);
  L.spot("boards", "heights", 206.4, 116.6, "Board rack", "Pick a board", "Take any deck you have earned. Nobody pays up here.", { up: 50 }); L.spot("tag", "heights", 236.2, 127.4, "The free wall", "Spray your mark", "Whatever you leave here stays until you paint over it.", { up: 56 });
  L.spot("read", "heights", 209.6, 102, "Building notice", "Read it", "Half of it is painted over.", { text: "notice", up: 54 });
  toys(L, "heights", [[245, 98.6], [202, 166]]);
}

/** Moon Meadow. Everything here works at night, the flowers included. */
function meadow(L: Land) {
  clear(L, 30, 194, 21, 9, T.Grass); clear(L, 48, 219, 15, 12, T.Grass); clear(L, 20, 214, 14, 11, T.Grass); clear(L, 56, 204, 6, 5, T.Grass);
  L.blob(33, 197, 9, 4.4, T.Path, { rough: 0.2 }); // the yard
  L.put("w_barn", 25, 193.6); L.put("w_silo", 17.6, 193); L.put("w_farmhouse", 41.4, 192.4); L.put("w_well", 34.6, 199.4); L.put("w_churn", 45.8, 193.8); L.put("w_trough", 29.4, 197.8); L.many("w_hay", [[31.4, 193.6], [19.8, 197.4], [21.6, 198.2]], (i) => i); L.put("w_barrow", 37.6, 197.4, 0); L.put("w_crate2", 38, 193.6, 0); L.put("w_crate2", 36.6, 194.2, 1); L.put("w_washing", 48.6, 196.4, 0); L.put("w_mailbox", 48.6, 192.8);
  // Fields in strips, sown one after the other, each a little further along.
  const field = (x: number, y: number, w: number, h: number, kind: PropKind, sx: number, sy: number, n = 9) => { L.slab(x, y, w, h, T.Soil, D.Meadow, 2, 0.6); L.hold(x - 1, y - 1, w + 2, h + 2); let i = 0; for (let v = y + sy; v <= y + h; v += sy) for (let u = x + sx / 2 + ((i % 2) * sx) / 4; u < x + w; u += sx) { if (L.n(u, v, 4, 91) > 0.24) L.put(kind, u, v, i % n, { r: 0 }); i++; } };
  field(9, 203, 15, 6, "w_wheat", 2, 1.1); field(9, 211, 11, 5, "w_corn", 2.1, 1.7); field(22, 211, 8, 5, "w_pumpkin", 2.2, 1.6); field(9, 219, 9, 5, "w_cabbage", 1.6, 1.3); field(20, 219, 9, 5, "w_sunflower", 2, 1.7);
  L.put("w_scarecrow", 21.6, 210, 0); L.put("w_scarecrow", 18.8, 221.6, 1); L.fence("w_ranch", [[8, 201], [26, 201]], [[24, 201]]); L.fence("w_ranch", [[31, 210], [31, 226]], [[31, 216], [31, 217]]);
  // The mill on its rise, in a sea of moonflowers.
  L.put("w_windmill", 49, 214.6); for (let i = 0; i < 46; i++) { const a = i * 2.4, r = 3.4 + Math.sqrt(i) * 1.32, x = 49 + Math.cos(a) * r * 1.15, y = 217.4 + Math.sin(a) * r * 0.78; if (Math.abs(x - 49) < 2.6 && y < 216) continue; if (L.at(x, y) === T.Grass) L.put("w_moonflower", x, y, i, { r: 0, ...(i % 3 ? { light: undefined } : {}) }); }
  L.many("w_apple", [[52.4, 199.4], [56, 198.8], [59.4, 200], [53.6, 203.4], [57.6, 204], [61, 204.6]], (i) => i); L.many("w_beehive", [[60.8, 209.8], [62.4, 210.6]], (i) => i); L.put("w_ladder", 57.2, 199.2); L.put("w_crate2", 55, 201.4, 2);
  L.put("w_telescope", 28.4, 230.4); L.put("bench", 25.6, 231.4, 0, { w: 22, h: 8 }); L.many("w_hay", [[37, 229], [42.6, 232.4]], 1);
  L.sow([5, 174, 68, 246], [["w_flowers", 5], ["w_grassclump", 5], ["w_shrub", 0.8], ["w_rock", 0.4]], 0.035, is(L, D.Meadow, T.Grass), 14);
  L.spot("stamp", "meadow", 50.6, 188.8, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 50.6, 188.8);
  L.spot("telescope", "meadow", 28.4, 231, "Telescope", "Look up", "The farmer says there is a cat on the moon.", { up: 46 }); L.spot("sit", "meadow", 25.6, 231.4, "Bench", "Sit down", "The best place in the world for falling stars.");
  L.spot("read", "meadow", 48.6, 193.4, "Mailbox", "Read the card", "It has been sticking out for days.", { text: "card", up: 34 });
  toys(L, "meadow", [[18.8, 195], [62.6, 219]]);
}

/** Glimmer Beach. The lighthouse went dark years ago; the sea learned to shine by itself. */
function beach(L: Land) {
  clear(L, 124, 208, 26, 9, T.Sand); clear(L, 172, 226, 9, 8, T.Grass); clear(L, 90, 211, 14, 7, T.Sand); clear(L, 147, 180, 5, 4);
  L.trail([[172, 224], [173, 231]], 3, T.Path); L.put("w_lighthouse", 173, 230); L.many("w_searock", [[166.6, 230.4], [178.6, 229], [180.6, 232.6], [164.4, 226]], (i) => i, {}); L.put("bench", 168.6, 225, 0, { w: 22, h: 8 });
  L.put("w_wreck", 87, 219.4); L.many("w_driftwood", [[97, 217.4], [80, 214.6], [140, 215.4]], (i) => i); L.put("w_searock", 78, 218, 1); L.put("w_anchor", 94.6, 215.6);
  // Where the promenade ends: the bar, and the few who are still down here at this hour.
  L.put("w_beachbar", 118.4, 206.4); L.many("w_barstool", [[115.6, 207.6], [118, 207.8], [120.6, 207.6]], 0); L.many("w_tiki", [[113.4, 208.4], [123.6, 208.6], [130.4, 206.6]], (i) => i); L.put("w_surf", 124.8, 205.4, 0); L.put("w_surf", 126, 205.8, 2); L.put("w_lifeguard", 134.4, 211);
  for (const [x, y, v] of [[106.4, 211.4, 0], [111.6, 213.4, 1], [129.6, 213.8, 2], [142.6, 211.6, 3]]) { L.put("w_parasol", x, y, v); L.put("w_towel", x + 2.2, y + 0.7, v); if (v & 1) L.put("w_deckchair", x - 2, y + 0.4, v); }
  L.many("w_sandcastle", [[116, 211.8], [119.6, 212.4]], (i) => i); L.put("w_rowboat", 101.8, 212.6, 1); L.put("w_net", 98.4, 210.4, 0);
  L.many("w_palm", [[112.6, 203.4], [128.8, 201.8], [137, 205.4], [103.6, 206], [152.4, 209], [96, 205.6], [84.6, 204.4]], (i) => i);
  // A jetty out into the glow, with a buoy at the end.
  L.trail([[124, 203], [124, 212], [123.6, 230]], 3, T.Bridge, { margin: 1, rough: 0 }); for (const y of [217, 221, 225, 229]) { L.put("w_jetty", 122, y); L.put("w_jetty", 126, y); } L.put("w_buoy", 129, 230, 0, { r: 0 }); L.put("w_buoy", 108, 228, 1, { r: 0 }); L.put("w_rowboat", 127.4, 226, 0, { r: 0, w: undefined, h: undefined });
  L.each(68, 205, 190, 236, (x, y) => { if (L.dist(x, y) !== D.Beach || L.at(x, y) !== T.Sand || L.keep[idx(x, y)] && L.at(x, y + 3) !== T.Water) return; if (L.at(x, y + 2) === T.Water && L.rng.chance(0.2)) L.put(L.rng.pick(["w_shell", "w_shell", "w_starfish", "w_seaweed", "w_coral"] as PropKind[]), x + 0.5, y + 0.8, undefined, { r: 0 }); });
  L.sow([68, 174, 192, 214], [["w_grassclump", 6], ["w_shrub", 1], ["w_flowers", 1.6], ["w_rock", 0.4]], 0.03, is(L, D.Beach, T.Grass), 12);
  L.spot("stamp", "beach", 127.4, 198.4, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 127.4, 198.4);
  L.spot("beacon", "beach", 173, 231, "Lighthouse", "Light the lamp", "The switch is stiff. Nobody has used it in years.", { up: 60 }); L.spot("sit", "beach", 123.8, 229.4, "End of the jetty", "Sit down", "Dangle your feet and the water lights up.", { up: 26 });
  for (const [x, y] of [[103.4, 217.8], [151, 217]]) { L.put("w_bottle", x, y, 0, { r: 0 }); L.spot("bottle", "beach", x, y, "Bottle with a letter", "Open it", "The sea brings one now and then.", { up: 22 }); }
  L.spot("food", "beach", 120.6, 207.6, "Beach bar", "Take a coconut", "Always open. Nobody remembers who runs it.", { n: 3 }); L.spot("read", "beach", 91.4, 220, "Ship's log", "Read it", "The last page is dry.", { text: "log" });
  toys(L, "beach", [[76.4, 211], [182.4, 224]]);
}

/** Mirewood Marsh. The river ends here, and so do most plans. */
function marsh(L: Land) {
  for (const [x, y, rx, ry] of [[231, 222, 8, 5.4], [208, 190, 6, 4], [200, 212, 6, 4.4], [214, 222, 5, 3.6], [237, 198, 5, 3.6], [207, 177, 6, 3.6], [196, 184, 5, 3.4]] as Pt4[]) L.blob(x, y, rx, ry, (u, v) => { L.keep[idx(u, v)] = 1; return L.at(u, v) === T.Bridge ? null : L.n(u, v, 5, 93) > 0.56 ? T.Grass : T.Mud; }, { rough: 0.2, d: D.Marsh });
  L.trail([[222, 205], [230, 201], [236, 199]], 2.4, T.Bridge, { margin: 1, rough: 0.3 });
  L.put("w_witchhut", 232, 220.4); L.put("w_cauldron", 227.4, 223.6); L.put("w_witchsign", 226, 217.6); L.put("w_jars", 236.6, 222.6, 0); L.put("w_jars", 235, 224.6, 1); L.put("w_skullpole", 229.6, 215.6); L.put("w_bones", 238, 224.4, 0); L.put("w_pumpkin", 225, 224.8, 1);
  L.put("w_stilthut", 201, 211.4, 0); L.put("w_stilthut", 201.4, 188.2, 1); L.put("w_stilthut", 238, 197.6, 2); L.put("w_canoe", 211, 193, 0, { r: 0, w: undefined, h: undefined }); L.put("w_canoe", 204.6, 215, 1); L.put("w_barrelraft", 241.6, 203, 0, { r: 0, w: undefined, h: undefined }); L.put("w_net", 196.6, 213.6, 1); L.put("w_washing", 211.4, 189.4, 1); L.put("w_campfire", 214.4, 222.4); L.put("w_logseat", 211.8, 223, 1);
  for (const [x, y] of [[193.6, 172], [201.4, 187.4], [209.6, 197.4], [218, 201.6], [226.6, 208], [230, 213.4], [198, 203.4], [204, 217.6], [213.4, 170]]) L.put("w_bug", x, y); for (const [x, y] of [[196, 178.8], [205.6, 193.6], [214.4, 203.6], [224.6, 209.6], [200.6, 207]]) L.put("w_post", x, y);
  L.many("w_mangrove", [[219, 212], [241, 210.6], [224, 194], [193, 196], [218.6, 184]], (i) => i, { r: 0 }); L.many("w_willow", [[243, 220], [204, 181], [222.6, 226]], (i) => i); L.many("w_dead", [[228, 190], [195, 220], [244.6, 188]], (i) => i, { r: 0 });
  L.each(189, 166, 250, 244, (x, y) => { if (L.dist(x, y) !== D.Marsh || L.at(x, y) !== T.Water) return; const land = L.at(x, y - 1) !== T.Water && L.at(x, y - 1) !== T.Bridge, h = L.rng.next(), n = L.n(x, y, 7, 95); if (land && n > 0.4 && h < 0.5) L.put("w_reed", x + 0.5, y + 0.6, undefined, { r: 0 }); else if (n > 0.6 && h < 0.14) L.put("w_lily", x + 0.5, y + 0.7, undefined, { r: 0 }); });
  L.sow([188, 164, 250, 240], [["w_reed", 3], ["w_grassclump", 3], ["w_fern", 2], ["w_mossrock", 0.7], ["w_shroom", 1], ["w_log", 0.3]], 0.05, is(L, D.Marsh, T.Mud, T.Grass), 8);
  L.spot("stamp", "marsh", 206.4, 178.4, "Stamp post", "Stamp your passport", "Every region has one of these. Collect all thirteen in your passport."); L.put("w_stamp", 206.4, 178.4);
  L.spot("cauldron", "marsh", 227.4, 224.4, "Cauldron", "Stir it", "Whatever is in there gets on your paws.", { up: 40 }); L.spot("campfire", "marsh", 214.4, 223.2, "Reed cutter's fire", "Sit down", "Smoke keeps the midges off, and the stories go on for hours."); L.spot("read", "marsh", 226, 218.2, "Crooked sign", "Read it", "The paint is still wet.", { text: "witch", up: 38 });
  toys(L, "marsh", [[240.4, 197], [193.4, 182.6]]);
}

/** Two toys were lost in every region; where, only their owners knew. */
let toy = 0;
function toys(L: Land, region: Parameters<Land["spot"]>[1], at: Pt[]) { for (const [x, y] of at) { L.spot("toy", region, x, y, "Lost toy", "Pick it up", "Somebody in the Shelter misses this.", { n: toy++ % 16, up: 24 }); L.hold(Math.floor(x), Math.floor(y - 0.5), 1, 1); } }

function townSpots(L: Land) {
  const X = (u: number) => 68.5 + u, Y = (v: number) => 85 + v, post = "Every region has one of these. Collect all thirteen in your passport.", sit = (r: Parameters<Land["spot"]>[1], u: number, v: number, name: string, hint: string) => L.spot("sit", r, X(u), Y(v), name, "Sit down", hint);
  for (const [r, u, v] of [["hall", 56.6, 21.6], ["plaza", 55.8, 40.6], ["market", 22.4, 44], ["workshop", 93.4, 44.6], ["canal", 64.6, 62.4]] as [Parameters<Land["spot"]>[1], number, number][]) { L.put("w_stamp", X(u), Y(v)); L.spot("stamp", r, X(u), Y(v), "Stamp post", "Stamp your passport", post); }
  sit("plaza", 69, 38.8, "Bench at the band stand", "Somebody carved a heart into it. Two paws in it."); sit("plaza", 50.6, 57.9, "Bench by the pond", "Behind the willow it is almost quiet."); sit("hall", 55, 14, "Bench", "All the legends look your way from here."); sit("canal", 43, 62.6, "Canal bench", "Boats, lights, and nobody wants anything from you.");
  L.spot("food", "plaza", X(54.2), Y(53), "Cocoa cart", "Take a cup", "Cocoa on the house.", { n: 1, up: 58 }); L.spot("food", "market", X(12), Y(45.8), "Roasted nuts", "Take a bag", "Hot, salty, and gone too fast.", { n: 3, up: 58 }); L.spot("food", "market", X(24.6), Y(40.2), "Noodle cart", "Take a bowl", "Slurping is a compliment here.", { n: 0, up: 58 });
  L.spot("read", "plaza", X(53.6), Y(31.3), "Notice board", "Read the notes", "What the town is talking about tonight.", { text: "board", up: 48 }); L.spot("campfire", "workshop", X(101.6), Y(45), "Fire barrel", "Warm your paws", "The night shift of the workshop takes its breaks here.", { up: 36 });
  // Two more walls that nobody minds: behind Workshop Row, and on the quay between the two gates.
  L.put("w_tagwall", X(92.8), Y(60.2), 1); L.put("w_spraycans", X(95.8), Y(60.6)); L.spot("tag", "workshop", X(92.8), Y(60.8), "The back wall", "Spray your mark", "The workshop paints things grey all day. It would like to look at something else.", { up: 56 });
  L.put("w_tagwall", X(88.4), Y(78.6), 2); L.put("w_spraycans", X(91.4), Y(79)); L.spot("tag", "canal", X(88.4), Y(79.2), "The quay wall", "Spray your mark", "The water carries every colour past the two gates.", { up: 56 });
  void MAP_W; void MAP_H;
}

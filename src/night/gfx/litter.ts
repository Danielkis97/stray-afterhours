// What people and animals leave on the paving of the city: cans, papers, fruit from the stalls, cables taped to the floor,
// oil, chalk. Painted into the ground by gfx/dressing. Everything is flat and duller than any pickup, gathers at walls,
// kerbs and stalls, and is decided by world coordinates alone, so neighbouring pieces of ground fit together.
import { hash2 } from "../core/rng";
import { District, MAP_H, MAP_W, T, idx, type CityMap, type Prop } from "../world/map";
import { vn } from "./noise";

type RGB = [number, number, number];
export type Put = (x: number, y: number, c: RGB, a?: number) => void;
type Dim = (x: number, y: number, a: number) => void;
const C = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const PAL: Record<string, RGB> = {
  W: C("#d6d0c0"), w: C("#b4aea2"), g: C("#86828c"), d: C("#4a4652"), k: C("#24212c"), a: C("#b0483e"), A: C("#7a2e34"), o: C("#c8763a"), O: C("#dc9c58"), y: C("#c8a048"), Y: C("#dcc07a"),
  m: C("#4a7a4a"), M: C("#7ea65c"), n: C("#6e4e38"), N: C("#9a7450"), H: C("#b48e64"), s: C("#8c92a0"), S: C("#b4bac6"), e: C("#7a4a34"), E: C("#9c6440"), p: C("#b4527f"), P: C("#d088ac"), t: C("#3c8a86"), T: C("#6cb4a8"), b: C("#46669a"), B: C("#7898c0"), v: C("#6e54a0"),
};
/** What a letter turns into for the 2nd, 3rd ... version of a thing. */
const SWAP: Record<string, string>[] = [{}, { a: "b", A: "d", p: "t", P: "T" }, { a: "m", A: "d", p: "v", P: "P" }, { a: "y", A: "n", p: "o", P: "O" }];
const ART: Record<string, string[]> = {
  can: ["aaaaS", "PaaaS", "AAAAd"], cup: [".wWWk", "WaaWk", ".wWWk"], crushed: ["SaaS", "daAs"], bottle: ["mMmmmm..", "mMMMmmnn", "mmmmmm.."], butt: ["wwo"], butt2: ["w..", ".w.", "..o"], cap: ["Yy"], cap2: ["Ss"],
  leaflet: ["WWWWWw", "WkkkWw", "WWWWWw", "WaakWg", "gwwwwg"], news: ["wwwwwwwwwg", "wkkkkwkkwg", "wggggwggwg", "wddgwwggwg", "wddgwgggwg", "wggggwggwg", "ggggggggg."], news2: ["..wwwwww..", ".wkkwgggw.", "wwggwgggww", "wdggwwwwwg", ".ggggggg.."],
  ball: [".Ww.", "WWgw", "wgWg", ".gg."], bag: [".wS.S.", "SWwSws", "wSwWSg", "gwSwwg", ".ggsg."], box: ["nNNNNNNNNn", "NHHHHHHHHN", "NHyyHHHHHN", "NHyaHHHnHN", "NHHHHHHHHN", "nnnnnnnnnn"], peel: ["..y....", ".yYy.y.", "yY.yYyy", "...y..Y"],
  card: [".NNNNNNNN.", "NHHHHHHHHn", "NHHHNNHHHn", "NHHHHHHHn.", ".nnnnnnn.."], glove: [".s.s..", "ssSss.", "sSSsss", ".sss.."], orange: [".OO.", "oOOo", "oooe", ".ee."], apple: [".n..", "aPaA", "aaaA", ".AA."], lemon: [".YY.", "yYYy", ".yy."], cabbage: [".MM.M", "MmMMm", ".mMm."], sliced: ["aaaaa", ".PPP.", "..M.."],
  bone: ["S....SS", ".WWWW.S", "S....SS"], sticks: ["NNNNNNN.", "........", ".HHHHHHH"], paperbag: [".NNNN.", "NHHHHn", "NHnnHn", "NHHHHn", "NHHHHn", ".nnnn."], rope: ["..HH...", ".H..H..", "H....H.", ".H...N.", "....NN."], bowl: [".WWWW.", "WoOOoW", "wWWWWw", ".gwwg."],
  flyer: ["ppppp", "pWWWp", "pPPPp", "pWWpp", "ppppp"], stick: ["T....", "tT...", ".tT..", "..tT.", "...tT"], vinyl: [".kkkkk.", "kkdddkk", "kkdadkk", "kddkkkk", ".kkkkk."], tape: ["ddddddd", "dWWWWWd", "dkWWWkd", "dddkddd"], ticket: ["YYyY", "yYYY"], heel: ["p....", "ppp..", "k.ppp"],
  coil: [".yyyy.", "yYnnyy", "yn..ny", "yYnnyy", ".yyyy."], weed: ["m..M.", ".mm..", "..mMm", ".m..."], hub: [".sSs.", "sdkds", "skSks", "sdkds", ".sss."], mask: ["WWWWw", "wBBBw", ".www."], bolt: ["Ss", "ds"], spanner: ["SS......", "s.ssssS.", "SS....sS", "......SS"], plank: ["NNNNNNNNNN..", "nHnnNnnnNNnN", "..nnnnnnnn.."], coal: [".dk..", "kdkk.", "kkkd.", ".k.kk"], tin: [".SSs", "SaaS", "SWWs", ".ss."],
  toy: [".MM.", "MWMm", "MMWm", ".mm."], cone: ["PWP...", "PPPHN.", ".PPNHN", "...nNH"], acorn: ["nn.", "HN.", ".N."], feather: ["....S", "..SW.", ".WS..", "s...."], pencil: ["yyyyyk", "......"],
};
/** What lies about where: [name, weight]. */
type Mix = [string, number][];
const COMMON: Mix = [["butt", 9], ["butt2", 8], ["cap", 5], ["cap2", 5], ["can", 4], ["crushed", 3], ["cup", 4], ["ball", 5], ["leaflet", 4], ["news", 2], ["news2", 2], ["bag", 2], ["bottle", 2], ["feather", 2]];
const KIND: Record<number, Mix> = {
  [District.Market]: [["sticks", 5], ["bone", 3], ["paperbag", 3], ["rope", 2], ["cabbage", 3], ["bowl", 2], ["orange", 2], ["ticket", 2], ["card", 2]],
  [District.Neon]: [["flyer", 10], ["ticket", 6], ["stick", 4], ["vinyl", 2], ["tape", 2], ["heel", 1], ["cup", 4], ["mask", 2], ["box", 2]],
  [District.Park]: [["cone", 2], ["toy", 1], ["acorn", 6], ["feather", 4], ["pencil", 1], ["cup", 3]],
  [District.Spillway]: [["coil", 3], ["weed", 6], ["plank", 2], ["tin", 3], ["glove", 2], ["bolt", 4], ["bag", 3]],
  [District.TrainYard]: [["bolt", 9], ["coal", 8], ["spanner", 2], ["plank", 3], ["hub", 2], ["glove", 2], ["tin", 3], ["ticket", 2]],
};
const STALL: Mix = [["orange", 5], ["apple", 5], ["lemon", 4], ["cabbage", 5], ["sliced", 2], ["paperbag", 3], ["rope", 2], ["sticks", 4], ["bone", 3], ["card", 2]];
const draw = (M: Mix[], h: number) => { let n = 0; for (const m of M) for (const q of m) n += q[1]; n *= h; for (const m of M) for (const q of m) if ((n -= q[1]) < 0) return q[0]; return "butt"; };
const PAVED = new Set<number>([T.Sidewalk, T.Plaza, T.Alley, T.Yard, T.Quay]), HARD = new Set<number>([T.Road, T.Parking, T.Yard, T.Plaza, T.Sidewalk, T.Alley, T.Quay]);
const CHALK = [C("#c8c0b4"), C("#c89ab0"), C("#94b8cc"), C("#ccc07a")], NIGHT_OIL = C("#17151e"), RUST = C("#7a4a34"), SLIME = C("#54783e"), RUBBER = C("#15141c"), CABLE = [C("#1c1a24"), C("#7a3044"), C("#2c5a78")], TAPE = C("#b8a458"), HOSE = [C("#5c7a3c"), C("#a88438")];
const LEAFY = [C("#a88438"), C("#b06030"), C("#7c8a3c"), C("#8c4c34")];

export function* litter(map: CityMap, x0: number, y0: number, W: number, H: number, put: Put, dim: Dim, ground: (wx: number, wy: number) => number): Generator<void, void, void> {
  const seed = map.seed | 0, tAt = (x: number, y: number) => (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H ? T.Void : map.tiles[idx(x, y)]), dAt = (x: number, y: number) => map.district[idx(Math.max(0, Math.min(MAP_W - 1, x)), Math.max(0, Math.min(MAP_H - 1, y)))];
  const stamp = (name: string, x: number, y: number, h: number, a = 0.86) => {
    const art = ART[name], n = art[0].length, flip = h > 0.5, S = SWAP[Math.floor(h * 97) % 4];
    for (let j = 0; j < art.length; j++) for (let i = 0; i < n; i++) {
      const k = art[j][flip ? n - 1 - i : i]; if (!k || k === ".") continue; put(x + i, y + j, PAL[S[k] ?? k], a);
      const under = art[j + 1]?.[flip ? n - 1 - i : i]; if (!under || under === ".") dim(x + i, y + j + 1, 0.34);
    }
  };
  const near = (p: Prop, r: number) => p.x > x0 - r && p.y > y0 - r && p.x < x0 + W + r && p.y < y0 + H + r;
  const stalls = map.props.filter((p) => (p.kind === "stall" || p.kind === "merchant") && near(p, 90)), bins = map.props.filter((p) => (p.kind === "trash" || p.kind === "dumpster" || p.kind === "bench" || p.kind === "vending") && near(p, 70));
  const dist = (l: Prop[], x: number, y: number) => { let d = 1e9; for (const p of l) d = Math.min(d, Math.hypot(p.x - x, (p.y - y) * 1.3)); return d; };
  const line = (x: number, y: number, n: number, across: boolean, c: RGB, a: number, s: number) => { for (let q = 0; q < n; q++) { const X = across ? x + q : x, Y = across ? y : y + q; if (hash2(X, Y, s) > 0.24) put(X, Y, c, a * (0.7 + hash2(X, Y, s + 1) * 0.5)); } };

  // --- Traces first: they lie under everything else.
  for (let ty = (y0 >> 4) - 1; ty <= (y0 + H) >> 4; ty++) for (let tx = (x0 >> 4) - 1; tx <= (x0 + W) >> 4; tx++) {
    const t = tAt(tx, ty); if (!PAVED.has(t)) continue; const d = dAt(tx, ty), X = tx << 4, Y = ty << 4, a = hash2(tx, ty, seed + 701), up = tAt(tx, ty - 1) === T.Building;
    if (up && (d === District.Spillway ? a < 0.6 : a < 0.16)) { // what runs down the front of a house goes on over the pavement
      const c = d === District.Spillway ? (a < 0.3 ? RUST : SLIME) : NIGHT_OIL; for (let q = 0; q < 16; q++) { const n = Math.floor((vn(X + q, 9, 4, seed + 703) - 0.42) * 26); for (let k = 0; k < n; k++) put(X + q, Y + k, c, 0.5 * (1 - k / (n + 1))); }
    }
    if (hash2(tx, ty, seed + 705) < 0.5) for (let q = 0, n = 1 + Math.floor(a * 4); q < n; q++) { const gx = X + Math.floor(hash2(tx * 7 + q, ty, seed + 707) * 16), gy = Y + Math.floor(hash2(tx, ty * 7 + q, seed + 709) * 16); dim(gx, gy, 0.42); if (q & 1) dim(gx + 1, gy, 0.34); } // gum
    const cab = d === District.Neon || (d === District.Market && t === T.Plaza), hose = d === District.Spillway || d === District.TrainYard; // cables and hoses run along a row of tiles
    if ((cab || hose) && t !== T.Sidewalk && hash2(ty, 3, seed + 711) < (t === T.Plaza ? 0.09 : 0.2) && vn(X, Y, 180, seed + 713) > 0.46) {
      const col = cab ? CABLE[Math.floor(hash2(ty, 5, seed + 715) * 3)] : HOSE[Math.floor(hash2(ty, 5, seed + 715) * 2)], at = (wx: number) => Y + 8 + Math.round((vn(wx, ty * 91, 29, seed + 717) - 0.5) * 13);
      for (let q = 0; q < 16; q++) { const wx = X + q, y = at(wx), y1 = at(wx - 1), lo = Math.min(y, y1 + Math.sign(y - y1)), hi = Math.max(y, y1 + Math.sign(y - y1)); for (let v = lo; v <= hi; v++) { put(wx, v, col, 0.95); if (hose) put(wx, v - 1, [col[0] + 34, col[1] + 34, col[2] + 26], 0.9); } dim(wx, hi + 1, 0.42); if (cab && wx % 38 < 4) for (let v = -2; v <= 2; v++) put(wx, y + v, TAPE, 0.8); }
    }
    if (t === T.Yard || d === District.TrainYard) if (a > 0.86) { const r = 5 + a * 4, cx = X + 8, cy = Y + 8; for (let v = -6; v <= 6; v++) for (let u = -9; u <= 9; u++) { const k = (u * u) / (r * r) + (v * v) / (r * r * 0.4) + (vn(cx + u, cy + v, 5, seed + 719) - 0.5) * 1.1; if (k < 1) put(cx + u, cy + v, k < 0.4 && (u + v * 3) % 7 === 0 ? C("#4a4a6a") : NIGHT_OIL, 0.55); } }
  }
  yield;
  // Chalk: hopscotch, paws and hearts, wherever children (or cats) had the pavement to themselves.
  for (let gy = Math.floor((y0 - 120) / 176); gy <= Math.floor((y0 + H) / 176); gy++) for (let gx = Math.floor((x0 - 120) / 176); gx <= Math.floor((x0 + W) / 176); gx++) {
    const r = hash2(gx, gy, seed + 721), X = gx * 176 + Math.floor(hash2(gx, gy, seed + 723) * 150), Y = gy * 176 + Math.floor(hash2(gx, gy, seed + 725) * 120), t = tAt((X + 6) >> 4, (Y + 20) >> 4), d = dAt(X >> 4, Y >> 4); if (r > 0.62 || !(t === T.Sidewalk || t === T.Plaza || t === T.Alley || t === T.Path || t === T.Road) || d === District.TrainYard) continue;
    const c = CHALK[Math.floor(r * 997) % 4], a = 0.62, s = seed + gx * 31 + gy;
    if (r < 0.2) { let y = Y; for (let q = 0; q < 6; q++) { const two = q === 2 || q === 4, x = two ? X - 6 : X; for (let v = 0; v < (two ? 2 : 1); v++) { line(x + v * 11, y, 12, true, c, a, s); line(x + v * 11, y + 9, 12, true, c, a, s); line(x + v * 11, y, 10, false, c, a, s); line(x + v * 11 + 11, y, 10, false, c, a, s); put(x + v * 11 + 5, y + 3, c, a); put(x + v * 11 + 6, y + 4, c, a); put(x + v * 11 + 5, y + 6, c, a); } y += 9; } }
    else if (r < 0.42) { for (const [u, v, rr] of [[0, 0, 4], [-6, -5, 2], [-2, -8, 2], [3, -8, 2], [7, -5, 2]]) for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) { const e = Math.hypot(i, j * 1.2); if (e <= rr && (e > rr - 1.4 || hash2(X + i + u, Y + j + v, s) > 0.55)) put(X + u + i, Y + v + j, c, a); } }
    else { for (let q = 0; q < 64; q++) { const u = (q / 64) * 6.283, hx = 16 * Math.sin(u) ** 3, hy = 13 * Math.cos(u) - 5 * Math.cos(2 * u) - 2 * Math.cos(3 * u) - Math.cos(4 * u); if (hash2(q, gx, s) > 0.15) put(X + Math.round(hx * 0.6), Y - Math.round(hy * 0.55), c, a); } for (const [u, v] of [[-3, -2], [2, -2], [-2, 2], [-1, 3], [0, 2], [1, 3], [2, 2]]) put(X + u, Y + v, c, a); }
  }
  yield;
  // Roads: where somebody braked late, patches of newer tar, drops of oil.
  for (let gy = Math.floor((y0 - 200) / 160); gy <= Math.floor((y0 + H + 60) / 160); gy++) for (let gx = Math.floor((x0 - 200) / 160); gx <= Math.floor((x0 + W + 60) / 160); gx++) {
    const r = hash2(gx, gy, seed + 731), sx = gx * 160 + hash2(gx, gy, seed + 733) * 160, sy = gy * 160 + hash2(gx, gy, seed + 735) * 160, t = tAt(sx >> 4, sy >> 4); if (t !== T.Road && t !== T.Parking && t !== T.Yard) continue;
    const vert = map.plan ? upright(tAt, sx >> 4, sy >> 4) : map.roadsV.some((v) => Math.abs(v - (sx >> 4)) <= 2); let x = sx, y = sy, a = (vert ? 1.571 : 0) + (r - 0.5) * 0.5; const turn = (hash2(gx, gy, seed + 737) - 0.5) * 0.028, n = 60 + Math.floor(r * 120);
    if (r < 0.7) for (let q = 0; q < n; q++) { const nx = -Math.sin(a) * 6, ny = Math.cos(a) * 6, f = 0.5 * Math.min(1, q / 14, (n - q) / 30); for (const s of [-1, 1]) for (let w = 0; w < 3; w++) { const X = Math.round(x + nx * s + (vert ? w : 0)), Y = Math.round(y + ny * s + (vert ? 0 : w)); if (HARD.has(ground(X, Y)) && ground(X, Y) !== T.Sidewalk && hash2(X, Y, 7) > (w === 1 ? 0.45 : 0.2)) put(X, Y, RUBBER, f); } x += Math.cos(a); y += Math.sin(a); a += turn; }
    const px = Math.round(sx) + 40 - Math.floor(r * 70), py = Math.round(sy) - 30 + Math.floor(r * 50), pw = 16 + Math.floor(hash2(gx, gy, seed + 739) * 22), ph = 10 + Math.floor(hash2(gx, gy, seed + 741) * 12);
    if (hash2(gx, gy, seed + 743) < 0.7) for (let v = 0; v < ph; v++) for (let u = 0; u < pw; u++) { const X = px + u, Y = py + v, g = ground(X, Y); if (g !== T.Road && g !== T.Parking) continue; const rim = u < 2 || v < 2 || u > pw - 3 || v > ph - 3; if (rim) put(X, Y, RUBBER, 0.5 + hash2(X, Y, 9) * 0.2); else put(X, Y, r > 0.5 ? C("#3e3c48") : C("#22212c"), 0.45 + hash2(X, Y, 11) * 0.2); }
    for (let q = 0; q < 5; q++) { const X = Math.round(sx + (hash2(gx + q, gy, 13) - 0.5) * 60), Y = Math.round(sy + (hash2(gx, gy + q, 15) - 0.5) * 60); dim(X, Y, 0.5); dim(X + 1, Y, 0.4); if (q & 1) dim(X, Y + 1, 0.35); }
  }
  yield;
  // --- Things: thick at walls, kerbs, bins and stalls, thin in the open.
  for (let ty = (y0 >> 4) - 1; ty <= (y0 + H) >> 4; ty++) for (let tx = (x0 >> 4) - 1; tx <= (x0 + W) >> 4; tx++) {
    const t = tAt(tx, ty), d = dAt(tx, ty), paved = PAVED.has(t), road = t === T.Road || t === T.Parking, gravel = t === T.Gravel, path = t === T.Path && d === District.Park; if (!paved && !road && !gravel && !path) continue;
    const X = tx << 4, Y = ty << 4, wall = tAt(tx, ty - 1) === T.Building ? 2 : tAt(tx - 1, ty) === T.Building || tAt(tx + 1, ty) === T.Building || tAt(tx, ty + 1) === T.Building ? 1 : 0;
    const kerb = !road && [[-1, 0], [1, 0], [0, -1], [0, 1]].some(([i, j]) => tAt(tx + i, ty + j) === T.Road), sd = stalls.length ? dist(stalls, X + 8, Y + 8) : 1e9, bd = bins.length ? dist(bins, X + 8, Y + 8) : 1e9;
    const drift = Math.max(0, vn(X, Y, 74, seed + 751) - 0.36) * 1.5, dens = (road ? 0.02 + (raisedNext(tAt, tx, ty) ? 0.34 * drift : 0) : gravel ? 0.13 : path ? 0.08 : 0.05 + drift * 0.34 + (wall === 2 ? 0.42 : wall ? 0.24 : 0) * (0.35 + drift) + (kerb && t === T.Sidewalk ? 0.16 : 0)) + (sd < 58 ? 0.55 * (1 - sd / 70) : 0) + (bd < 40 ? 0.4 * (1 - bd / 50) : 0);
    for (let q = 0; q < 2; q++) {
      const h = hash2(tx * 3 + q, ty, seed + 753); if (h > dens * (q ? 0.5 : 1)) continue; const k = hash2(tx, ty * 3 + q, seed + 755), v = hash2(tx * 5 + q, ty * 3, seed + 757);
      const name = sd < 58 && k < 0.72 ? draw([STALL], k / 0.72) : road ? draw([COMMON], k) : draw([COMMON, KIND[d] ?? COMMON], k); let x = X + Math.floor(v * 15), y = Y + (wall === 2 && !q ? 1 + Math.floor(hash2(tx, ty, seed + 759) * 6) : Math.floor(hash2(tx, ty * 7 + q, seed + 761) * 14));
      if (tAt(x >> 4, y >> 4) === T.Building) { x = X + 2; y = Y + 6; } stamp(name, x, y, hash2(x, y, seed + 763));
    }
    // Leaves blow out of the park, petals and straw over the market, scraps of paper over Neon Row.
    const blow = vn(X, Y, 46, seed + 765), far = map.plan ? green(tAt, tx, ty) : Math.max(0, 1 - Math.max(0, tx - 63) / 14), petal = d === District.Market && t === T.Plaza, n = Math.floor((d === District.Park || far > 0 ? (blow - 0.4) * 16 * (d === District.Park ? 1 : far) : petal ? (blow - 0.52) * 13 : d === District.Neon ? (blow - 0.6) * 10 : 0) * (wall ? 1.5 : 1));
    for (let q = 0; q < n; q++) { const x = X + Math.floor(hash2(tx * 11 + q, ty, seed + 767) * 16), y = Y + Math.floor(hash2(tx, ty * 11 + q, seed + 769) * 16), z = hash2(x, y, seed + 771), c = d === District.Park || !petal && far > 0 ? LEAFY[Math.floor(z * 4)] : petal ? (z < 0.6 ? PAL.P : z < 0.8 ? PAL.Y : PAL.W) : z < 0.4 ? PAL.P : z < 0.75 ? PAL.T : PAL.Y; put(x, y, c, 0.72); if (z > 0.35) put(x + 1, y + (z > 0.7 ? 1 : 0), c, 0.55); dim(x, y + 1, 0.24); }
    // A drain set into the stones now and then.
    if (paved && !wall && t !== T.Sidewalk && hash2(tx, ty, seed + 773) > 0.9965) for (let v = 0; v < 9; v++) for (let u = 0; u < 13; u++) { const rim = !u || !v || u === 12 || v === 8; put(X + 1 + u, Y + 3 + v, rim ? (v && u ? PAL.k : PAL.s) : u % 3 === 0 ? PAL.d : PAL.k, rim ? 0.8 : 0.95); }
  }
}
/** Which way a street of a drawn city runs here: further up and down than to the sides? */
function upright(tAt: (x: number, y: number) => number, tx: number, ty: number) { let n = 0; for (let k = 1; k < 9; k++) n += (tAt(tx, ty - k) === T.Road ? 1 : 0) + (tAt(tx, ty + k) === T.Road ? 1 : 0) - (tAt(tx - k, ty) === T.Road ? 1 : 0) - (tAt(tx + k, ty) === T.Road ? 1 : 0); return n > 0; }
/** How near the next lawn is: 1 beside it, 0 from ten tiles on. */
function green(tAt: (x: number, y: number) => number, tx: number, ty: number) { for (let k = 1; k < 11; k += 3) for (const [i, j] of [[k, 0], [-k, 0], [0, k], [0, -k], [k, k], [-k, k], [k, -k], [-k, -k]]) if (tAt(tx + i, ty + j) === T.Grass) return 1 - (k - 1) / 10; return 0; }
/** The gutter: road with something raised beside it. */
function raisedNext(tAt: (x: number, y: number) => number, x: number, y: number) { const r = (t: number) => t === T.Sidewalk || t === T.Plaza || t === T.Quay; return r(tAt(x, y - 1)) || r(tAt(x - 1, y)) || r(tAt(x + 1, y)) || r(tAt(x, y + 1)); }

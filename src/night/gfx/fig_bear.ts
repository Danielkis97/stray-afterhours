// Ronin, the blademaster: a broad triangle. Massive shoulders in a red haori, a wide dark hakama over planted legs, a small head with
// a topknot, round ears, a short beard and one eye shut by an old scar. The straw kasa hangs on his back like a moon.
import { type Hero, type HPose, type Ctx, type Pt, tones, crescent, spark, hand, alpha, TAU } from "./hero";
import { BEAR as BEAR0 } from "./hero_bear";
import { poly, headAt, via, burn, calm, lying } from "./fig_cat";

const LOOP = TAU / 8;

export const BEAR: Hero = {
  ...BEAR0,
  build: { leg: 20, torso: 16.4, hip: 5.6, chest: 7, arm: 17, armR: 2.7, legR: 2.6, hrx: 7, hry: 7, neck: 2.6, shW: 8.6, hipW: 4, foot: 5, head: 1 },
  mats: (g) => {
    const m = BEAR0.mats(g), flesh = g.mat(tones("#d89464", "#54203c", "#ffe2bc", 0.75, 0.5)), robe = g.mat(tones("#d42c36", "#3a0830", "#ffa47c", 0.8, 0.5));
    return {
      ...m, flesh, hand: flesh, robe, arm: robe, fore: flesh, top: flesh, fuzz: g.mat(tones("#5c3224", "#180a1a", "#f0a870", 0.8, 0.5)), ear: g.mat(tones("#7c4a30", "#22102a", "#ffc890", 0.8, 0.5)),
      leg: g.mat(tones("#3c4070", "#0e0c26", "#a8b4f4", 0.8, 0.5)), shoe: g.mat(tones("#e8dcc8", "#4a4068", "#ffffff", 0.75, 0.5)), wrap: g.mat(tones("#f0e6d4", "#4a4068", "#ffffff", 0.72, 0.5)), strawL: g.mat(tones("#fff0b0", "#c08a40", "#fffbe0", 0.6, 0.6)), strawD: g.mat(tones("#b07c3a", "#4a2030", "#ffe8a0", 0.75, 0.5)), straw: g.mat(tones("#e6bc5c", "#6a3030", "#fff6c4", 0.75, 0.55)),
      steel: g.mat(tones("#aab8d8", "#28304c", "#ffffff", 0.8, 0.9)), saya: g.mat(tones("#6a1e30", "#14081a", "#f08a90", 0.8, 0.5)),
    };
  },
  stance: { ...BEAR0.stance, fx: -12, gx: 12, ax: 6, ay: 9, wa: 0.52, bx: -2, by: 9.6, bb: -1 },
  carry: (u) => ({ ax: 5 - 0.6 * Math.cos(u * TAU), ay: 8.6 + 0.4 * Math.sin(u * 2 * TAU), wa: 0.36 + 0.06 * Math.sin(u * TAU), bx: -2, by: 9 }),
  back: (c) => {
    const { g, M, p, N, P } = c, nx = Math.round(N[0]), ny = Math.round(N[1]), lie = 1 - 0.45 * lying(c), s = Math.max(0, p.cloth);
    // the scabbard, a long line out behind the hip
    g.begin(0.4); const a: Pt = [P[0] + 3, P[1] - 1], b: Pt = [P[0] - 27 * lie, P[1] + 6 - p.tail * 0.8]; g.limb(a[0], a[1], b[0], b[1], 1.6, 1.5, M.saya, 0.5); g.limb(b[0] + 3, b[1] - 0.7, b[0], b[1], 1.8, 1.7, M.gold, 0.5);
    // the kasa: rings of straw round a small cap
    g.begin(0.6); const l = lying(c), f = 1 - 0.7 * l, k: Pt = [nx - 13 + 4 * l, ny + 1 + Math.round(0.6 * Math.sin(p.tail))]; g.blob(k[0], k[1], 14.5 * f, 14.5, M.straw, 0, 0.35);
    for (const r of [10, 5.4]) for (let i = 0; i < r * 7; i++) { const w = (i / (r * 7)) * TAU; g.px(k[0] + Math.cos(w) * r * f, k[1] + Math.sin(w) * r, { mat: M.strawD, own: true }); }
    for (let i = 0; i < 90; i++) { const w = (i / 90) * TAU; g.px(k[0] + Math.cos(w) * 13.4 * f, k[1] + Math.sin(w) * 13.4, { mat: M.strawL, own: true }); }
    for (let i = 0; i < 12; i++) { const w = (i / 12) * TAU; for (const r of [11.4, 12.4]) g.px(k[0] + Math.cos(w) * r * f, k[1] + Math.sin(w) * r, { mat: M.strawD, own: true }); }
    // back of the haori between the legs
    g.begin(0.9); poly(c, [[P[0] - 7, P[1] - 4], [P[0] + 7, P[1] - 4], [P[0] + 9 - s * 3, P[1] + 7], [P[0] - 13 - s * 5, P[1] + 8 - s * 2]], M.robe, -2);
  },
  leg: (c, side) => {
    // half of the hakama: a wide trouser leg with pressed folds, a white sock and a straw sandal under it
    const { g, M, p } = c, h = side ? c.LB : c.LA, k = side ? c.KB : c.KA, f = side ? c.FB : c.FA, t = side ? p.ga : p.fa, d = side ? 1 : -1, sw = p.cloth * 1.4;
    const q = (x: number, y: number): Pt => [f[0] + x * Math.cos(t) - y * Math.sin(t), f[1] + 1.6 - Math.max(0, Math.sin(t)) * 5 + x * Math.sin(t) + y * Math.cos(t)];
    poly(c, via(q, -3, -5, 2, -5, 5.6, -2.6, 6, -1, -3, -1), M.shoe); poly(c, via(q, -3.4, -1, 6.6, -1, 6.6, 0.2, -3.4, 0.2), M.strawD);
    g.begin(side ? 1.7 : 2.6);
    const x0 = h[0] - d * 2, y1 = f[1] - 0.6, out = f[0] + d * 8 - sw, inn = f[0] - d * 5 - sw * 0.7;
    const P: Pt[] = [[x0 - 5, h[1] - 3], [x0 + 5, h[1] - 3], [k[0] + (d > 0 ? 6 : 4.4), k[1]], [Math.max(out, inn), y1], [Math.min(out, inn), y1], [k[0] - (d > 0 ? 4.4 : 6), k[1]]];
    poly(c, P, M.leg, side ? -1 : 0);
    for (const u of [0.24, 0.52, 0.8]) { const x = P[4][0] + (P[3][0] - P[4][0]) * u, xk = P[5][0] + (P[2][0] - P[5][0]) * u; poly(c, [[x0 - 4 + 8 * u, h[1]], [xk + 0.6, k[1]], [x + 1.4, y1], [x - 0.6, y1], [xk - 0.6, k[1]]], M.leg, u > 0.7 ? -2 : side ? 0 : 1); }
    burn(c, [k[0], k[1] - 4], [(out + inn) / 2, y1], 7);
    return true;
  },
  torso: (c) => {
    const { g, M, N, P, p } = c, X = Math.round(P[0]), Y = Math.round(P[1]), nx = Math.round(N[0]), ny = Math.round(N[1]), s = p.cloth;
    // the chest wrapped in bandages
    g.begin(3.3); poly(c, [[nx - 7, ny + 1], [nx + 8, ny + 1], [X + 7, Y - 1], [X - 6, Y - 1]], M.flesh); poly(c, [[nx - 6, ny + 6], [nx + 8, ny + 5], [X + 7, Y - 2], [X - 6, Y - 2]], M.wrap);
    for (const k of [0.36, 0.62, 0.88]) { const y = ny + 5 + (Y - ny - 6) * k; g.line(X - 5, y + 1, X + 7, y - 1, { mat: M.wrap, tone: -0.2, own: true }); }
    // the haori: two broad panels with a white edge, shoulders like a roof
    g.begin(3.6);
    poly(c, [[nx + 3, ny - 1], [nx + 12, ny - 1], [nx + 13, ny + 2], [X + 8, Y - 3], [X + 11 - s, Y + 7], [X + 6 - s, Y + 8], [X + 5, Y - 2], [nx + 7, ny + 7]], M.robe, -1); poly(c, [[nx + 3, ny - 1], [nx + 4, ny - 1], [nx + 8, ny + 7], [X + 6, Y - 2], [X + 5, Y - 2], [nx + 7, ny + 7]], M.wrap);
    g.begin(3.7);
    poly(c, [[nx - 1, ny - 1], [nx - 13, ny - 2], [nx - 12, ny + 4], [X - 9, Y - 3], [X - 14 - s * 2, Y + 5 - Math.max(0, s)], [X - 5 - s * 1.5, Y + 7 - Math.max(0, s)], [X - 3, Y - 2], [nx - 4, ny + 7]], M.robe); poly(c, [[nx - 1, ny - 1], [nx + 1, ny], [nx - 3, ny + 7], [X - 2, Y - 2], [X - 4, Y - 2], [nx - 5, ny + 7]], M.wrap);
    poly(c, [[X - 9, Y], [X - 4, Y], [X - 5 - s * 1.5, Y + 7 - Math.max(0, s)], [X - 9 - s * 1.7, Y + 6 - Math.max(0, s)]], M.robe, -1);
    // the obi with its knot
    g.begin(4); poly(c, [[X - 9, Y - 4], [X + 8, Y - 5], [X + 8, Y], [X - 9, Y + 1]], M.obi); poly(c, [[X - 9, Y - 3], [X + 8, Y - 4], [X + 8, Y - 3], [X - 9, Y - 2]], M.obi, 2); g.rect(X + 1, Y - 4, 3, 3, { mat: M.gold }); g.rect(X, Y - 1, 2, 3, { mat: M.gold }); g.rect(X + 3, Y - 1, 1, 4, { mat: M.gold });
    // the cord of the kasa across the chest
    g.line(nx - 9, ny - 1, X + 5, Y - 6, { mat: M.straw });
  },
  sleeve: (c, side) => {
    // wide sleeve with a white hem, the forearm bandaged
    const { g, M, p } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA, q = (t: number): Pt => [e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t], w = q(0.45), o = side ? -1 : 0, sw = p.cloth;
    calm(c, s, e, h, 2.8, 2.6, 2.3, M.wrap, 0.86); for (const t of [0.5, 0.7]) { const b = q(t); g.px(b[0], b[1], { tone: -0.2 }); g.px(b[0] + 1, b[1] + 1, { tone: -0.2 }); }
    if (!side) g.begin(5.6);
    const d = side ? 1 : -1; g.bias += o * 0.165;
    g.limb(s[0], s[1], e[0], e[1], 4.4, 4.2, M.robe, 0.45); g.limb(e[0], e[1], w[0], w[1], 4.2, 4, M.robe, 0.45);
    poly(c, [[e[0] - 4, e[1] - 1], [w[0] + 3, w[1]], [w[0] + 1 - sw, w[1] + 7], [e[0] - 4 - sw * 1.6, e[1] + 8]], M.robe, -1); poly(c, [[w[0] + 1 - sw, w[1] + 5.6], [w[0] + 1 - sw, w[1] + 7.4], [e[0] - 4 - sw * 1.6, e[1] + 8.4], [e[0] - 4 - sw * 1.5, e[1] + 6.6]], M.wrap);
    g.bias -= o * 0.165; void d;
  },
  head: (c) => {
    const { g, p, M } = c, h = headAt(c), sw = Math.max(-1.6, Math.min(2.4, p.cloth)), e = p.ear, L = c.look, lit = L && L.rank >= 2;
    // topknot: a brush tied with red, it swings late
    g.begin(4.6); const v = Math.max(0, sw), t = h(-13 - sw * 2, -15 + v * 4), u = h(-2, -10);
    poly(c, [h(0, -9), h(-3, -8), h(-8 - sw * 1.4, -12 + v * 2), t, h(-10 - sw * 1.4, -18 + v * 3), h(-5 - sw * 0.6, -19 + v * 2), h(-1, -16)], M.fuzz); poly(c, [h(-3, -8), h(-8 - sw * 1.4, -12 + v * 2), t, h(-6 - sw, -14 + v * 2)], M.fuzz, -1); poly(c, [h(-1, -14), h(-5 - sw * 0.6, -18 + v * 2), h(-9 - sw * 1.4, -17 + v * 3), h(-4, -15 + v)], M.fuzz, 1); burn(c, u, t, 5);
    g.begin(4.8); const fe = h(6, -7 - e * 0.6); g.blob(fe[0], fe[1], 2.8, 2.8, M.ear, 0, 0.4); g.px(fe[0], fe[1], { mat: M.tan });
    // face: short, square, a jaw like a box
    g.begin(5); poly(c, via(h, -6, -6, 7, -6, 8, 0, 7, 6, -3, 6, -6, 2), M.flesh); poly(c, via(h, -6, -6, -4, -6, -3, 2, -6, 2), M.flesh, -1);
    // short beard all round the jaw
    poly(c, via(h, -7, -2, -4, -1, -3, 3, 8, 3, 8, 0, 9, 3, 7, 8, 3, 10, -2, 9, -6, 5), M.fuzz); poly(c, via(h, 1, 3, 8, 3, 9, 3, 7, 8, 3, 10, 1, 9), M.fuzz, -1);
    const o = h(0, 0), key = { L: { em: "#1c0c18" }, w: { em: "#fff4e0" }, i: { em: lit ? L.cols[1] : "#f0a018" }, I: { em: lit ? L.cols[0] : "#ffd86a" }, k: { em: "#2a1008" }, b: { em: "#2c1216" }, S: { em: "#ffc0a0" }, s: { em: "#a8442e" }, n: { em: "#3a1620" }, N: { em: "#8a5648" }, m: { em: "#ffb890" }, t: { em: "#ffffff" }, r: { em: "#8a2030" } };
    const put = (dx: number, dy: number, rows: string[]) => g.stamp(Math.round(o[0]) + dx, Math.round(o[1]) + dy, rows, key), mood = p.eye === 2 ? 2 : p.blink > 0.5 ? 3 : p.eye === 3 ? 4 : p.eye;
    // the good eye under a heavy brow; the other is shut for ever, the scar runs from the brow to the cheek
    put(-3, -4, [["bbbb.", "....b", "LLLL.", ".wik."], ["bbb..", "bbbbb", "LLLLL", ".Iik."], ["", "bbbb.", "..LL.", "LL..."], ["bbbb.", "", "", "LLLL."], ["bbbb.", "", ".LLL.", "L...L"]][mood]);
    put(4, -4, [["bbb"], ["..b", "bbb"], ["", "bbb"], ["bbb"], ["bbb"]][mood]); put(4, -1, ["LLL"]);
    put(5, -6, ["S.", "S.", ".S", ".S", ".s", ".S", ".S", "..S"]);
    if (L) g.lights.push({ x: o[0] - 1, y: o[1] - 1, z: 8, c: L.cols[1], p: 0.08 * L.rank, r: 7 });
    put(2, 0, ["Nn", "nn"]);
    if (p.mo > 0.4) put(0, 4, ["tttt", "rrrr"]); else put(0, 4, [".mmm", "m..."]);
    // hair combed back hard
    g.begin(5.6); poly(c, via(h, -7, 0, -8, -5, -5, -9, 1, -10, 6, -8, 8, -4, 5, -5, -2, -5, -4, -2, -5, 1), M.fuzz); poly(c, via(h, -7, -5, -5, -9, 1, -10, 4, -9, -2, -7, -5, -4), M.fuzz, 1);
    poly(c, via(h, -4, -10, 1, -11, 1, -8, -4, -7), M.robe);
    g.begin(5.9); const ne = h(-7, -6 - e * 0.6); g.blob(ne[0], ne[1], 3.5, 3.5, M.ear, 0, 0.4); g.blob(ne[0] + 0.5, ne[1] + 0.5, 1.6, 1.6, M.flesh, 0, 0.3);
  },
  nearHand: (c) => {
    const { g, p, M, HA } = c, d: Pt = [Math.cos(p.wa), Math.sin(p.wa)], n: Pt = [d[1], -d[0]], at = (k: number, j = 0): Pt => [HA[0] + d[0] * k + n[0] * j, HA[1] + d[1] * k + n[1] * j];
    // wrapped grip, gold guard, a long blade: light on its back, dark on its edge
    const g0 = at(-5), g1 = at(3); g.limb(g0[0], g0[1], g1[0], g1[1], 1.3, 1.3, M.obi, 0.5); for (const k of [-4, -2, 0, 2]) { const q = at(k); g.px(q[0], q[1], { mat: M.wrap }); }
    g.begin(6.2);
    poly(c, [at(4, 1.4), at(16, 1.9), at(27, 3.4), at(24, 0.8), at(15, -0.8), at(4, -1.4)], M.steel, -1); poly(c, [at(4, 1.4), at(16, 1.9), at(27, 3.4), at(16, 0.6), at(4, 0)], M.steel, 2);
    poly(c, [at(3, 3), at(4.6, 3), at(4.6, -3), at(3, -3)], M.gold);
    g.begin(6.5); hand(c, 0, 2.5);
    if (p.fl > 0) { const q = at(4 + p.fl * 22, 0.5 + p.fl * 2.4); spark(c, Math.round(q[0]), Math.round(q[1]), 2, "#ffffff", "#bcd8ff"); }
    return true;
  },
  front: (c) => {
    // the cut: a pale crescent that rises from the hip to above the head
    const { p, SA } = c;
    if (p.e > 0) crescent(c, SA[0] + 5, SA[1] + 1, 31, 1.1, p.e2, 6.5, ["#ffffff", "#d8eaff", "#8ab8ff"], p.e);
  },
  attack: { n: 8, at: (i): HPose => { const a = BEAR0.attack.at(i); return { ...a, fx: -10 - i % 2, gx: (a.gx ?? 4) * 2.2, lean: (a.lean ?? 0) * 0.7 }; } },
  // the blade straight up beside the head, the light runs along it
  ult: (i): HPose => (i < 3 ? {} : { ax: -4.6, ay: -5, ab: 1, wa: -1.42, bx: 3.4, by: 4, bb: -1, fx: -7, gx: 7 }),
  motion: {
    victory: (i, p) => { const up = p.mo; return { ax: 5 - 10 * up, ay: 9 - 14 * up, ab: up > 0.3 ? 1 : 0.6, wa: 0.52 - 2.3 * up, bx: 0.5, by: 8 - 4 * up, bb: -1, fx: p.fx * 2.4, gx: p.gx * 2.2 }; },
    hurt: (i, p) => ({ fx: -10, gx: p.gx * 2.4 }), stop: (i, p) => ({ fx: p.fx * 2.6, gx: p.gx * 2 }), idle2: () => ({ bx: -1, by: 9 }),
    dash: (i, p) => ({ ax: 4, ay: 8.6, bx: -2, by: 8.4, wa: 0.2, fx: p.fx * 1.5, gx: p.gx * 1.5 }),
    // he falls on the kasa: the body lies higher by its thickness, the blade stays in his hand
    die: (i, p) => { const k = Math.min(1, i / 5); return { px: p.px + 6 * k, fx: -8 + 9 * k, gx: 9 + 4 * k, ax: p.ax * (1 - k) + 5 * k, ay: p.ay * (1 - k) + 7 * k, ab: 1, wa: 0.52 + 0.7 * k }; },
    // a heavy stride that hardly bobs
    run: (i, p) => ({ lean: 0.1, py: 0.6 + 0.4 * Math.cos((i / 8) * 2 * TAU + 0.5), fx: p.fx * 1.8, gx: p.gx * 1.8, fy: p.fy * 0.8, gy: p.gy * 0.8, hy: 0 }),
  },
  // Awakened: three spirit blades stand in the air around him; they go out when he falls (there is no room for them on the ground).
  wake: (c) => {
    if (lying(c) > 0.3) return;
    const { g, p, look } = c, [c0, c1, c2] = look!.cols;
    for (const [x, y, a] of [[-29, -8, -1.78], [-15, -20, -1.66], [15, -14, -1.3]]) {
      const ox = c.C[0] + x, oy = c.C[1] + y + Math.sin(p.t * LOOP + x) * 1.2, dx = Math.cos(a), dy = Math.sin(a);
      for (let k = -4; k < 21; k++) for (let s = -1; s <= 1; s++) { if (k > 17 && s) continue; if (k === 0 ? false : k < 0 && s) continue; g.px(ox + dx * k - dy * s, oy + dy * k + dx * s, { air: true, em: k < 0 ? c2 : k === 0 ? c0 : s ? alpha(c1, 0.7) : c0 }); }
      for (let s = -3; s <= 3; s++) g.px(ox - dy * s, oy + dx * s, { air: true, em: c1 });
    }
  },
};


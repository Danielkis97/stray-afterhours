// Underdog, the kid with the pack: big head, big sneakers and hardly anything between. A cap on backwards with a tuft in
// its gap, long ears that hang and swing, huge round eyes, freckles, a plaster on the nose; a letter jacket so large
// that the sleeves cover his hands, a tail that never stops, the nail bat dragging behind.
import { type Hero, type Ctx, type HPose, alpha, clamp, TAU } from "./hero";
import { DOG as DOG0 } from "./hero_dog";

const cel = (line: string, shade: string, base: string, light: string) => [line, shade, shade, base, base, light];
// From rank 2 on the ends of ears, tail and tuft burn in the colour of the build.
function burn(c: Ctx, x0: number, y0: number, x1: number, y1: number, r: number, from = 0.2, to = 1.3, k0 = 0, k1 = 1) {
  const L = c.look; if (!L || L.rank < 2) return;
  for (let u = from; u <= to; u += 0.08) { const k = k0 + ((u - from) / (to - from)) * (k1 - k0); for (let i = -r; i <= r; i += 0.8) for (let j = -r; j <= r; j += 0.8) if (i * i + j * j <= r * r) c.g.px(x0 + (x1 - x0) * u + i, y0 + (y1 - y0) * u + j, { own: true, em: alpha(k > 0.8 ? L.cols[0] : k > 0.4 ? L.cols[1] : L.cols[2], 0.2 + k * (L.rank > 2 ? 0.7 : 0.5)) }); }
}
// The tail: thick, with a pale brush; it wags from the root.
function wag(c: Ctx) {
  const { g, p, M } = c, t = c.tp(-5, 1), k = p.tail * 0.26, lie = Math.abs(Math.sin(p.rot)); let x = t[0], y = t[1], a = Math.PI * (1.02 - lie * 0.43) + k * 0.45; g.begin(5.2);
  for (let i = 0; i < 6; i++) {
    const r = 1.7 + Math.sin((i / 5) * 2.5) * 1.8, d = 3.8 - 1.5 * Math.abs(Math.sin(2 * p.rot)), nx = x + Math.cos(a) * d, ny = y + Math.sin(a) * d; g.limb(x, y, nx, ny, r, 1.7 + Math.sin(((i + 1) / 5) * 2.5) * 1.8, i > 3 ? M.cream : M.hair);
    if (i > 2) burn(c, x, y, nx, ny, 3, 0, i > 4 ? 1.4 : 1, (i - 3) / 3, (i - 2) / 3);
    x = nx; y = ny; a += 0.13 * (1 - lie) + k * 0.26;
  }
}
// One stride in shoes three sizes too big: high knees, flat landings.
function stride(u: number): [number, number, number] {
  u = ((u % 1) + 1) % 1; if (u < 0.45) { const k = u / 0.45; return [8 - 15 * k, 0, k > 0.7 ? (k - 0.7) * 2.6 : -0.25]; }
  const k = (u - 0.45) / 0.55; return [-7 + 15 * k * k * (3 - 2 * k), 6 * Math.sin(Math.PI * k), 0.9 - 1.3 * k];
}

export const DOG: Hero = {
  ...DOG0,
  build: { leg: 15, torso: 7.6, hip: 4.6, chest: 5, arm: 11.6, armR: 2.4, legR: 1.8, hrx: 10.4, hry: 8.6, neck: 5.2, shW: 4.6, hipW: 2.8, foot: 6, head: 1 },
  mats: (g) => {
    const m = DOG0.mats(g), skin = g.mat(cel("#5a2440", "#cc8262", "#f8c094", "#ffe2bc")), gold = g.mat(cel("#6a2c1c", "#d8872a", "#ffc83c", "#fff09a")), red = g.mat(cel("#4a0a2a", "#b01e3a", "#ee3c44", "#ff9a80")), navy = g.mat(cel("#0c0e3a", "#22318a", "#3a57cc", "#86acff"));
    const cream = g.mat(cel("#5a4660", "#c8b4a4", "#fff0d4", "#ffffff")); g.soften(cream, 0.6); g.soften(gold, 0.8);
    return { ...m, skin, gold, red, navy, top: navy, hips: navy, arm: gold, hand: red, hair: gold, leg: g.mat(cel("#0c0e30", "#1e2a62", "#334690", "#6a86d8")), shin: skin, ear: g.mat(cel("#3a1430", "#7a3c2c", "#ae6438", "#e8a864")), cream };
  },
  stance: { ax: -5.6, ay: 6.6, ab: 1, wa: 2.5, bx: 7.6, by: 3.6, bb: 1, fx: -5.6, gx: 5.8, py: 0.8 },
  back: (c) => wag(c),
  leg: (c, side) => {
    const { g, M, p } = c, h = side ? c.LB : c.LA, k = side ? c.KB : c.KA, a = side ? c.FB : c.FA, t = side ? p.ga : p.fa, co = Math.cos(t), si = Math.sin(t);
    g.limb(k[0], k[1], a[0], a[1] - 2, 1.8, 1.7, M.skin); g.limb(h[0], h[1], k[0], k[1], 2.9, 2.6, M.leg);
    // sneakers three sizes too big: red, pale cap and sole
    g.begin(side ? 1.9 : 2.7); const X = (d: number, e: number) => a[0] + co * d - si * e, Y = (d: number, e: number) => a[1] + si * d + co * e;
    g.limb(X(-1.6, -1.6), Y(-1.6, -1.6), X(4.2, -0.4), Y(4.2, -0.4), 2.7, 2.2, M.red);
    for (let d = -4; d <= 8; d += 0.5) for (const e of [0.7, 1.5]) g.px(X(d, e), Y(d, e), { em: "#f4e4d0", own: true });
    for (let d = 4.6; d <= 8; d += 0.5) for (let e = -3; e <= 0.5; e += 0.5) g.px(X(d, e), Y(d, e), { em: "#fff8e8", own: true });
    return true;
  },
  torso: (c) => {
    const { g, M, p } = c;
    // the jacket stands off him like a box: ribbed hem, open collar, a big letter
    g.begin(3.2); const a = c.tp(-0.4, 7.4), b = c.tp(0, 2.2); g.limb(a[0], a[1], b[0], b[1], 5.2, 6.4 + p.br * 0.2, M.navy, 0.8);
    g.begin(3.4); const h0 = c.tp(-5.2, -1.6), h1 = c.tp(5.2, -1.6); g.limb(h0[0], h0[1], h1[0], h1[1], 1.6, 1.6, M.red); g.line(h0[0], h0[1], h1[0], h1[1], { mat: M.cream });
    const l = c.tp(1.4, 5); g.stamp(l[0] - 2, l[1], ["ww.ww", "ww.ww", "ww.ww", "wwwww", ".www."], { w: { em: "#fff0d4" } });
  },
  // the cuffs hang over his hands
  sleeve: (c, side) => { const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA; g.limb(e[0], e[1], e[0] + (h[0] - e[0]) * 0.7, e[1] + (h[1] - e[1]) * 0.7, 2.6, 3, M.gold); },
  farHand: (c) => { const { g, M, HB, EB } = c, dx = HB[0] - EB[0], dy = HB[1] - EB[1], d = Math.hypot(dx, dy) || 1; g.limb(HB[0], HB[1], HB[0] + (dx / d) * 1.6, HB[1] + (dy / d) * 1.6 + 1.4, 2.8, 2.3, M.red); return true; },
  head: (c) => {
    const { g, p, M, H, N, hp } = c, tilt = p.tilt, o = hp(3.4, 1.6), X = Math.round(o[0]), Y = Math.round(o[1]), sw = clamp(p.cloth, -1.6, 2.2), lift = p.ear, L = c.look;
    g.begin(4.2); g.blob(N[0] + 0.6, N[1] + 0.6, 6, 2.4, M.red);
    const flop = (x: number, y: number, s: number, z: number, r: number) => { g.begin(z); const a = hp(x, y), b = hp(x + s * (4.6 + lift * 2.6) - sw * 1.2, y + 2.6 - lift * 8), e = hp(x + s * (6.4 + lift * 9) - sw * 2.8, y + 11.4 - lift * 17); g.limb(a[0], a[1], b[0], b[1], r * 0.7, r * 0.8, M.ear); g.limb(b[0], b[1], e[0], e[1], r * 0.8, r * 1.2, M.ear); burn(c, b[0], b[1], e[0], e[1], r * 1.1, 0.5); };
    flop(8.4, -6, 1, 4.5, 2.5);
    g.begin(5); g.blob(H[0], H[1], 10, 8.4, M.skin, tilt, 0.6); const j = hp(1.6, 3); g.blob(j[0], j[1], 8.6, 5.4, M.skin, tilt, 0.6);
    // cap on backwards: dome, peak behind, the gap over the brow with the tuft in it
    g.begin(5.6); const pk = 1 - Math.abs(Math.sin(p.rot)) * 0.5; g.slab([hp(-7, -11), hp(-19.6 * pk, -8), hp(-21 * pk, -4.6), hp(-8, -4)], M.navy, 1.2);
    g.begin(5.8); g.slab([-10.6, -10, -7.6, -4, 0, 3.8, 7.2, 9.2, 9.6].map((x, i) => hp(x, [-4, -8.2, -11.4, -13.3, -13.8, -13, -10.6, -7.8, -4.4][i])), M.red, 5);
    for (let x = -11; x <= 11; x += 0.5) { const q = hp(x, -5); g.px(q[0], q[1], { mat: M.navy, own: true }); }
    const bt = hp(-0.6, -14); g.px(bt[0], bt[1], { mat: M.cream, make: true });
    g.begin(6); for (const [x0, y0, x1, y1, r] of [[3, -6, 9, -12, 2.6], [5, -5, 14, -8, 2.8], [6, -5, 12.6, -2, 2]]) { const a = hp(x0, y0), b = hp(x1 - sw * 0.6, y1); g.limb(a[0], a[1], b[0], b[1], r, 0.5, M.hair); burn(c, a[0], a[1], b[0], b[1], 1.4, 0.6); }
    // the face: eyes as large as they will go
    const iris = L && L.rank >= 1 ? L.cols[1] : "#3a9cf4", key = { L: { em: "#23102c" }, w: { em: "#fffaf0" }, i: { em: iris }, d: { em: "#2a1a4a" }, s: { em: "#ffffff" }, f: { em: "#c46a48" }, P: { em: "#ffffff" }, q: { em: "#ffc4a8" }, m: { em: "#6a1c34" }, r: { em: "#ff7a86" }, t: { em: "#ffffff" }, h: { em: "#ff8a7a60" } };
    const eye = p.eye === 2 ? [["LL....", "..LL..", "LL...."], ["..LL", "LL..", "..LL"]] : p.blink > 0.5 ? [["......", "......", "......", "L....L", ".LLLL."], ["....", "....", "....", "L..L", ".LL."]] : p.eye === 3 ? [["......", ".LLLL.", "LL..LL", "L....L"], ["....", ".LL.", "LLLL", "L..L"]]
      : p.eye === 1 ? [["LL....", "LLLLL.", "LwdddL", "LwsdiL", ".wdii.", "..ii.."], ["...L", "LLLL", "wddL", "sdiL", "dii.", ".i.."]] : [[".LLLL.", "LwdddL", "LwssdL", "LwsddL", ".wddi.", ".wiii."], [".LLL", "Lddd", "Lssd", "Lsdd", ".ddi", ".iii"]];
    g.stamp(X - 9, Y - 4, eye[0], key); g.stamp(X + 1, Y - 4, eye[1], key);
    g.stamp(X - 10, Y + 3, [".f.f", "f.f."], key); g.stamp(X + 4, Y + 3, ["f.f", ".f."], key);
    g.stamp(X - 4, Y + 1, ["PPqPP", "PPqPP", ".fff."], key);
    if (p.mo > 0.4) g.stamp(X - 4, Y + 4, ["mttttm", "mmmmmm", ".mrrm.", "..mm.."], key); else g.stamp(X - 4, Y + 4, ["m....m", ".mttm.", "..mm.."], key);
    flop(-8.4, -6, -1, 6.3, 2.8);
  },
  motion: {
    // never still: on his toes twice a loop, ears a beat late, the tail going twice as fast
    idle: (i, p) => { const d = [1.6, 0.2, -0.6, 0.4][i % 4], up = [0, 0.4, 1, 0.5][i % 4]; return { py: d, air: up, fa: up * 0.3, ga: up * 0.3, hy: [0.6, 0, -0.4, 0][i % 4], ear: [0.98, 0.25, -0.15, 0.4][i % 4], tail: 2.6 * Math.sin((i / 8) * TAU * 2), cloth: 0, by: p.by - up * 0.6, tilt: i < 4 ? 0.03 : -0.03 }; },
    run: (i) => { const u = i / 8, n = stride(u), f = stride(u + 0.5), b = Math.cos(u * 2 * TAU + 0.6), s = Math.sin(u * 2 * TAU); return { fx: n[0], fy: n[1], fa: n[2], gx: f[0], gy: f[1], ga: f[2], py: 0.6 + b * 1.4, air: Math.max(0, -b) * 1.4, lean: 0.24, px: 0, hx: 1, hy: -0.4 + b * 0.8, ax: -8, ay: 5.4 + b * 0.5, ab: 1, wa: 2.62 + 0.08 * s, bx: 6 + 3 * Math.cos(u * TAU), by: 1.6 - 2 * Math.cos(u * TAU), ear: 0.45 - 0.45 * s, cloth: 1 + 0.3 * s, tail: 2.4 * Math.sin(u * TAU * 2), mo: 1 }; },
    stop: (i, p) => { const k = [1, 0.7, 0.35, 0.1][i]; return { fx: -4.6 + 2 * k, gx: 5.4 + 4 * k, ga: -0.5 * k, py: 0.8 + 2.4 * k, lean: -0.26 * k, by: p.by - 3 * k, ear: 0.5 * k, cloth: [-1.4, -1.2, -0.4, 0.2][i] }; },
    // slides into the base, feet first
    dash: (i) => ({ py: 6.4, px: -4, lean: -0.7, fx: 7, fy: 2.4 + (i % 2) * 0.6, fa: -0.4, gx: 14, gy: 0.6 + (i % 2) * 0.4, ga: -0.7, ax: -4, ay: 3.4, wa: 2.9 + (i % 2) * 0.1, bx: 3, by: -7 - (i % 2), bb: 1, hx: 2.4, hy: 0.6, tilt: -0.1, ear: 0.4 + (i % 2) * 0.3, cloth: 1.8, tail: 1, mo: 1 }),
    hurt: (i, p) => ({ fx: p.fx - 2, gx: p.gx + 2.4, wa: 2.4, cloth: -p.cloth, ear: [1.05, 0.7, 0.2, -0.1][i % 4] }),
    die: (i, p) => { const l = Math.sin(Math.min(1.57, -p.rot)); return { fx: p.fx - 2, gx: p.gx + 2, wa: 2.5 - 0.8 * l, air: p.air + 9 * l, ear: 0.4 * (1 - l), tail: 0 }; },
    ult: (i, p): HPose => { if (i > 2 && i < 9) return { fx: -6, gx: 6.4, ax: -10, ay: -3, ab: 1, wa: -2.1, bx: 9, by: -4, bb: 1, lean: -0.2, tilt: -0.2, hx: -0.6, ear: 0.6 + 0.2 * (i % 2), tail: 3 * Math.sin(i * 2) }; return { fx: p.fx - 2, gx: p.gx + 2, ax: -4, ay: 6, wa: 2.4 }; },
    victory: (i, p) => ({ fx: p.fx - 2, gx: p.gx + 2.4, ax: -6 - 4 * p.mo, ay: 6 - 9 * p.mo, ab: 1, wa: 2.9 + p.mo * 1.3, bx: 7 + 2 * p.mo, by: 3 - 8 * p.mo, ear: p.air > 5 ? 0.9 : p.air > 0 ? 0.3 : -0.2, tail: 3 * Math.sin(i * 1.6) }),
  },
  // A home-run swing: the bat comes up from the ground behind him, the hips turn, and it goes through flat and hard.
  attack: {
    n: 8,
    at: (i): HPose => { const K: HPose[] = [
      { ax: -7, ay: 2, wa: 3.4, bx: -1, by: 4, lean: -0.14, px: -1, fx: -5, gx: 5.4, gy: 1, eye: 1, ear: 0.4, tail: -1 },
      { ax: -6, ay: -3, wa: 3.9, bx: -3, by: 2, lean: -0.22, px: -1.6, py: 1.4, fx: -5.4, gx: 5, gy: 3, eye: 1, ear: 0.7, tail: -2, hx: -0.6 },
      { ax: 5, ay: -4, wa: -1.3, bx: 3, by: 4, lean: 0.08, px: 0.6, py: 1.4, fx: -5.6, gx: 7, eye: 1, mo: 1, ear: 0.2, e: 0.6, e2: -1.5, cloth: -0.6 },
      { ax: 11.4, ay: 2, wa: 0.2, bx: 5, by: 4.4, lean: 0.28, px: 2, py: 2, fx: -6.4, gx: 8.4, eye: 1, mo: 1, ear: 0.6, e: 1, e2: -1.3, fl: 1, cloth: -1.4, tail: 2 },
      { ax: 8.6, ay: 6.4, wa: 1, bx: 5, by: 5.4, lean: 0.3, px: 2.2, py: 2.2, fx: -6.4, gx: 8.4, eye: 1, mo: 1, ear: 0.3, e: 0.55, e2: -0.4, cloth: -0.8, tail: 2 },
      { ax: 1.6, ay: 7, wa: 2.4, bx: 5, by: 5, lean: 0.2, px: 1.4, py: 1.6, fx: -5.6, gx: 7, eye: 3, mo: 1, e: 0.2, e2: 0.4 },
      { ax: -3, ay: 6.8, wa: 2.5, bx: 7, by: 4, lean: 0.08, px: 0.6, eye: 3, mo: 1, tail: 2 },
      { ax: -5, ay: 6.8, wa: 2.5, eye: 3 },
    ]; return { ...K[i], t: i }; },
  },
  // Awakened: the spirit of the pack, a great wolf's head that rises behind him.
  wake: (c) => {
    const { g, p, C, look } = c, [c0, c1, c2] = look!.cols, y0 = Math.round(C[1] - 42 + Math.sin((p.t / 8) * TAU) * 0.9), x0 = Math.round(C[0] - 15);
    const W = ["......#..........#......", ".....##.........##......", "....#o#........#o#......", "....#oo#......#oo#......", "...#ooo########ooo#.....", "...#oooooooooooooo##....", "..#ooooooooooooooooo#...", "..#oo**oooooo**ooooo##..", ".#ooo***oooo***oooooo##.", ".#oooo**oooo**oooooooo##", "#ooooooooooooooooooooo##", "#oooooooooooooooooooooo#", ".#oooooooooooo##########", ".#ooooooooooo#.*.*.*.*..", "..#oooooooooo#..........", "..#oooooooooo#*.*.*.*...", "...#ooooooooo#########..", "...##ooooooooooooooo#...", "..#.#oooooooooooo###....", "....##ooooooooo##.......", "...#..#ooooooo#..#......", ".......#..#..#.........."];
    g.stamp(x0, y0, W, { "#": { air: true, em: alpha(c1, 0.75) }, o: { air: true, em: alpha(c2, 0.3) }, "*": { air: true, em: c0 } });
  },
};

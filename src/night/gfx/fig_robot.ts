// Rattlejack, the clown engineer: a porcelain jester android. White mask face with lens eyes and a red tear, a two-horned
// cap with bells, half orange and half black like the coat under it; thin steel limbs, boat-sized red shoes, the gatling
// for a forearm. His head sits on a spring and always arrives a moment after the rest of him.
import { type Hero, type Ctx, type HPose, tones, alpha, panel, glow, spark, TAU } from "./hero";
import { ROBOT as ROBOT0 } from "./hero_robot";
import { lock, sway, face } from "./anime";

const cel = (line: string, shade: string, base: string, light: string) => [line, shade, shade, base, base, light];

/** The spring between ruff and chin: its coils follow wherever the head has got to, bent like a bow. */
function spring(c: Ctx) {
  const { g, N } = c, x0 = N[0] + 0.6, y0 = N[1] + 0.4, q = c.hp(0.8, 6), dx = q[0] - x0, dy = q[1] - y0, n = Math.max(3, Math.round(Math.hypot(dx, dy)));
  g.begin(4);
  for (let k = 0; k <= n; k++) { const u = k / n, x = Math.round(x0 + dx * (u * u * 0.7 + u * 0.3)), y = Math.round(y0 + dy * u), on = k % 2 === 0; for (let i = -3; i <= 3; i++) g.px(x + i, y + (on && i > 1 ? -1 : 0), { make: true, em: on ? (i < -1 ? "#ffffff" : i > 1 ? "#8088b0" : "#d4daf0") : "#26264a" }); }
}

export const ROBOT: Hero = {
  ...ROBOT0,
  build: { leg: 15.4, torso: 10.2, hip: 3.6, chest: 4.6, arm: 12.2, armR: 1.3, legR: 1.3, hrx: 6.7, hry: 6.7, neck: 11.6, shW: 5, hipW: 2.4, foot: 5.4 },
  mats: (g) => {
    const m = ROBOT0.mats(g), porc = g.mat(cel("#4a4078", "#b0a8d0", "#f6f2fa", "#ffffff")), steel = g.mat(cel("#20203c", "#727a98", "#c4ccde", "#ffffff"), 3); const orange = g.mat(cel("#6a1a20", "#d05a18", "#ff8c24", "#ffc864")); g.soften(porc, 0.75); g.soften(orange, 0.75);
    return { ...m, porc, steel, hand: steel, coat: g.mat(cel("#0a0a20", "#24243e", "#3c3c5c", "#8086b8")), orange, ruff: g.mat(cel("#4a4078", "#b8b0d4", "#fbf6ff", "#ffffff")), shoe: g.mat(tones("#ee3c40", "#4a0a2c", "#ffc0b0", 0.8, 0.55), 2), leg: steel, shin: steel, arm: steel, hips: m.dark };
  },
  stance: { ax: 9, ay: 6.2, wa: 0.02, bx: 6.4, by: -3.4, bb: -1, fx: -5, gx: 6 },
  carry: (u) => ({ ax: 8.4, ay: 5.6 + 0.8 * Math.sin(u * 2 * TAU), wa: -0.06 + 0.08 * Math.sin(u * TAU) }),
  // The body moves like clockwork, the head comes after it: every hx, hy and tilt below is the body's move a beat later.
  motion: {
    idle: (i) => { const u = i / 8; return { py: 0.7 + 0.7 * Math.cos(u * TAU), hy: 1.5 * Math.cos((u - 0.2) * TAU), hx: 1.2 * Math.sin((u - 0.1) * TAU), tilt: 0.09 * Math.sin((u - 0.22) * TAU), ear: 0.9 * Math.sin((u - 0.35) * TAU), ax: 9 + 0.3 * Math.sin(u * TAU), ay: 6.2 + 0.4 * Math.cos(u * TAU), bx: 6.4 + 0.8 * Math.sin(u * 2 * TAU), by: -3.4 + 0.5 * Math.cos(u * 2 * TAU) }; },
    // high knees, toes up, a bounce on every step
    run: (i, p) => { const u = i / 8, w = u * 2 * TAU, b = Math.cos(w + 0.5); return { fx: p.fx * 1.5 - 0.6, gx: p.gx * 1.5 + 0.4, fy: p.fy * 1.7, gy: p.gy * 1.7, py: 0.6 + 1.3 * b, lean: 0.14, hx: -1.4 + 0.8 * Math.sin(w - 0.4), hy: 1.9 * Math.cos(w - 0.9), tilt: -0.1 + 0.08 * Math.sin(w - 0.6), ear: 1.2 * Math.sin(w - 1.2), bx: 2 + 4.4 * Math.cos(u * TAU), by: 3.4 - 1.6 * Math.abs(Math.cos(u * TAU)) }; },
    // the shoes stop, the body leans back, the head shoots on ahead and is pulled home
    stop: (i) => ({ hx: [4.6, 2.6, -2.4, 1][i], hy: [1.6, -0.8, -1.4, 0.6][i], tilt: [0.34, 0.16, -0.18, 0.08][i], ear: [1.6, -1.4, 1, -0.4][i], fx: [-6, -5.8, -5.4, -5][i], gx: [9, 8.4, 7, 6.2][i] }),
    dash: (i, p) => ({ lean: 0.4, hx: -3.2, hy: 1.4 + (i % 2) * 0.6, tilt: -0.3, fx: p.fx * 1.2, gx: p.gx * 1.2, ax: 9, ay: 4 + (i % 2) * 0.6, wa: -0.1, bx: -7, by: 3 }),
    hurt: (i) => ({ hx: [-4.4, 1.8, -1.6, 0.6][i % 4], hy: [1, -2, 0.8, -0.4][i % 4], tilt: [-0.4, 0.22, -0.16, 0.06][i % 4], ear: [-1.6, 1.4, -1, 0.4][i % 4], ax: [6, 7, 8, 8.6][i % 4], ay: 6.6, wa: [-0.5, -0.34, -0.2, -0.06][i % 4] }),
    die: (i, p) => ({ air: p.air + 7 * Math.sin(Math.min(1.57, -p.rot)), py: [1, 2.2, 3.4, 5, 8, 9, 9, 9, 9][i], hx: [-3, 2.4, -2, 1, 0, 0, 0, 0, 0][i], hy: [0, -2, 1, -1, 1, 4.4, 2.6, 3.6, 3.6][i], tilt: [-0.4, 0.3, -0.3, -0.2, 0.2, -0.2, 0.1, 0.02, 0.02][i], fx: -4, gx: 5, ax: 8, ay: 6 - i * 0.4, ab: 1, wa: [-0.6, -0.4, -0.3, -0.2, 0, 0.1, 0, 0, 0][i], bx: 3 - i * 0.5, by: 5 - i * 0.8 }),
    ult: (i, p): HPose => { if (p.air > 0) return { ax: -8.6, ay: -2, ab: 1, wa: -2.5, wk: i, bx: 9, by: -5, bb: -1, fx: -6, gx: 7, hy: -1.6 + 1.4 * Math.cos(i * 2.1), hx: 1.4 * Math.sin(i * 2.1), tilt: 0.12 * Math.sin(i * 2.1 - 0.6) }; return { ax: 8, ay: 7, ab: 1, wa: 0.2, wk: i, bx: 5, by: 6, fx: -6, gx: 7, hy: i === 9 ? -1.4 : 2 }; },
    // a star jump; the head goes on up when the rest has turned back
    victory: (i, p) => { const f = p.air > 0; return { fx: f ? -10 : -5.6, gx: f ? 11 : 6.6, fa: f ? 0.5 : 0, ga: f ? -0.4 : 0, ax: 9 + 1.6 * p.mo, ay: 6.2 - 3 * p.mo, ab: 1, wa: -0.62 * p.mo, wk: i, bx: 6.4 + 1.6 * p.mo, by: -3.4 - 4 * p.mo, bb: -1, hy: [1, 2.4, 1.6, -0.6, -2.8, -3.2, 2.6, -1.2][i], hx: 0, tilt: [0, 0.06, 0, -0.06, -0.12, 0.1, 0.12, -0.08][i], ear: [0, 0.6, 1.6, 1, -1, -1.6, -1.2, 0.8][i] }; },
  },
  // Plants his shoes, spins the barrels up and holds the trigger down; brass flies, the recoil shakes the head on its spring.
  attack: {
    n: 8,
    at: (i): HPose => {
      const brace: HPose = { py: 1.8, fx: -7, gx: 7.6, ax: 9, ay: 5.6, wa: 0, bx: 7, by: 5, bb: 1, lean: 0.1, eye: 1, t: i };
      if (i === 0) return { ...brace, py: 0.8, wk: 0, hy: 1.4, hx: -1 };
      if (i === 1) return { ...brace, py: 2.4, wk: 1, lean: 0.14, ax: 8, hy: 2, hx: 1.6, tilt: 0.1 };
      if (i <= 5) return { ...brace, wk: i, fl: i % 2 ? 0.8 : 1.15, px: -0.6 - (i % 2) * 0.9, lean: 0.02 - (i % 2) * 0.07, ax: 8.6 - (i % 2) * 1.4, wa: -0.03 - (i % 2) * 0.05, hx: i % 2 ? 1.6 : -1.8, hy: i % 2 ? -0.8 : 0.8, tilt: i % 2 ? 0.1 : -0.12, ear: i % 2 ? 1.4 : -1.4, mo: 1, t: i * 3.1 };
      if (i === 6) return { ...brace, wk: 0, e: 0.4, px: -0.6, lean: 0.04, hx: 2.2, hy: -1.4, tilt: 0.14, ear: 1, eye: 3 };
      return { ...brace, py: 0.8, wk: 1, e: 1, fx: -5.6, gx: 6.4, by: 1, bb: -1, hx: -1, hy: 0.6, ear: -0.6, eye: 3 };
    },
  },
  // Pulls his head up off his shoulders, lets go, and it swings itself out.
  idle2: {
    n: 9,
    at: (i): HPose => ({ ax: 9, ay: 6.2, bx: [6.4, 5.4, 4.8, 4.8, 6, 7, 7, 6.6, 6.4][i], by: [-3.4, -5, -7, -8.4, -6, -4, -3.4, -3.4, -3.4][i], bb: -1, wa: 0.02, wk: i, py: [0, 0.6, 1.2, 1.2, 0, 0.8, 0.2, 0.4, 0][i], hy: [0, 0.6, -2.4, -4, 3.2, -2.2, 1.6, -0.8, 0][i], hx: [0, 0, 0.4, 0.8, 0, -2, 1.6, -0.8, 0][i], tilt: [0, 0.04, 0.1, 0.16, 0, -0.18, 0.14, -0.06, 0][i], ear: [0, 0.4, -0.8, -1.2, 2, -1.6, 1.2, -0.6, 0][i], eye: i > 1 && i < 4 ? 0 : 3, mo: i === 4 || i === 5 ? 1 : 0, t: i }),
  },
  leg: (c, side) => {
    // puffed breeches in the two colours, a thin steel pin under them, a shoe like a boat
    const { g, M, p } = c, h = side ? c.LB : c.LA, k = side ? c.KB : c.KA, t = side ? p.ga : p.fa, co = Math.cos(t), si = Math.sin(t), f = side ? c.FB : c.FA, a = [f[0], f[1] - Math.max(0, si) * (p.air > 0 ? 0 : 4.2)]; // on tiptoe the long shoe lifts the heel
    g.limb(h[0], h[1], k[0], k[1], 2.4, 1.4, M.leg); g.limb(k[0], k[1], a[0], a[1] - 1, 1.3, 1.2, M.leg); g.limb(h[0], h[1], h[0] + (k[0] - h[0]) * 0.75, h[1] + (k[1] - h[1]) * 0.75, 2.8, 3.1, side ? M.coat : M.orange);
    g.begin(side ? 1.8 : 2.6); g.limb(a[0] - 1.4, a[1] - 0.2, a[0] + co * 3, a[1] - 0.4 + si * 3, 1.8, 2, M.shoe); g.blob(a[0] + co * 5 + si * 1.2, a[1] - 1 + si * 5, 2.9, 2.6, M.shoe);
    return true;
  },
  back: (c) => {
    // the key in his back, two swallowtails, one of each colour
    ROBOT0.back!(c); const { g, p, M, look } = c, f = p.cloth, wave = Math.sin(p.t * 0.8) * 0.5;
    for (const [x, ex, ey, m, z] of [[-1.6, -7, 11.5, M.coat, 0.6], [-3.4, -10.6, 9, M.orange, 0.8]] as number[][]) {
      const a = c.tp(x, 2), e = [a[0] + ex - f * 3.4 + wave, Math.min(-2, a[1] + ey - Math.max(0, f) * 2.6)]; g.begin(z); g.limb(a[0], a[1], (a[0] + e[0]) / 2 + 0.6, (a[1] + e[1]) / 2, 2.8, 2.7, m); g.limb((a[0] + e[0]) / 2 + 0.6, (a[1] + e[1]) / 2, e[0], e[1], 2.7, 0.5, m);
      if (look && look.rank >= 2) for (let u = 0.35; u <= 1.05; u += 0.06) for (let i = -2; i <= 2; i++) g.px(a[0] + (e[0] - a[0]) * u + i, a[1] + (e[1] - a[1]) * u, { own: true, em: alpha(u > 0.85 ? look.cols[0] : u > 0.6 ? look.cols[1] : look.cols[2], 0.2 + u * 0.65) });
    }
  },
  torso: (c) => {
    const { g, p, M, N } = c;
    // the coat is split like the cap, the core lit behind glass
    panel(c, M.orange, true, -9, 0.6); panel(c, M.coat, true, 0.6, 9);
    const co = c.tp(1, 6.2), k = 0.7 + 0.3 * Math.sin(p.t * 1.1); g.disc(co[0], co[1], 1.6, { mat: M.black }); g.px(co[0], co[1], { em: "#e8ffff" }); for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.px(co[0] + x, co[1] + y, { em: "#5af0ff" });
    glow(c, co[0], co[1], 3, "#5af0ff", 0.5 * k, 6);
    spring(c);
    // a stiff pleated ruff
    g.begin(4.2); for (let i = 0; i < 5; i++) g.blob(N[0] - 5.6 + i * 2.9, N[1] + 2 + (i % 2) * 0.8, 2.2, 2.4, M.ruff);
  },
  // puffed sleeves in the colours of the cap, bare steel below
  sleeve: (c, side) => { const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, m = side ? M.coat : M.orange; g.blob(s[0], s[1] + 0.4, 3, 2.8, m); g.limb(s[0], s[1], s[0] + (e[0] - s[0]) * 0.7, s[1] + (e[1] - s[1]) * 0.7, 2.2, 1.6, m); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    // the jester cap: two long horns of cloth with a bell each
    const horn = (x: number, x1: number, y1: number, x2: number, y2: number, mat: number, z: number) => { lock(c, [[x, -5.6], [x1, y1], [x2 - w * 0.8, y2]], 3, mat, 0.9, z); const q = c.hp(x2 - w * 0.8, y2 + 1); g.blob(q[0], q[1], 1.7, 1.7, M.gold); g.px(q[0], q[1] + 1, { tone: -0.3 }); };
    horn(2.4, 8.4, -10.6, 12.6, -5.4 + p.ear, M.coat, 4.4);
    g.begin(5); g.blob(c.H[0], c.H[1], 6.7, 6.7, M.porc, p.tilt, 0.7); const j = c.hp(1.4, 2); g.blob(j[0], j[1], 5, 4.4, M.porc, p.tilt, 0.7);
    // awakened, the lenses take the two deeper colours of the build: the palest one would drown in the white mask
    const Q = c.look && c.look.rank >= 2 ? [c.look.cols[2], c.look.cols[1]] : null, cyan = Q ?? (p.eye === 1 ? ["#ff3a3a", "#ffc0b0"] : ["#18c4f4", "#c8ffff"]), R = { em: "#ee2c40" };
    face(c, { skin: M.porc, iris: cyan[0], light: cyan[1], lash: "#1e1636", brow: "#1e1636", glow: cyan[0], at: [-7, -2, 1, -2], nose: ["RR", "RR"], noseAt: [-1, 2], mouthAt: [-4, 5],
      mouth: [["m......m", ".mmmmmm."], ["mmmmmmmm", "mttttttm", ".mmmmmm."]], key: { R, m: { em: "#c01c3a" }, i: { em: cyan[0] }, l: { em: cyan[1] } },
      eyes: { open: [[".LLLL", "LlliL", "LliiL", "LiiiL", ".LLL."], ["LLL.", "lliL", "liiL", "iiiL", "LLL."]], fierce: [["LL...", "LLLL.", "LliLL", "LiiiL", ".LLL."], ["..LL", ".LLL", "LLiL", "iiiL", "LLL."]], shut: [[".....", ".....", "LLLLL", ".LLL."], ["....", "....", "LLLL", ".LL."]], glad: [[".....", ".LLL.", "LLLLL", "L...L"], ["....", ".LL.", "LLLL", "L..L"]], pinch: [["L...L", ".L.L.", "..L..", ".L.L.", "L...L"], ["L..L", ".LL.", ".LL.", "L..L"]] } });
    // the painted tear
    const o = c.hp(2.5, 0.9); g.stamp(Math.round(o[0]) - 6, Math.round(o[1]) + 3, ["R", "R"], { R });
    g.begin(5.6); const a = c.hp(-0.6, -5); g.blob(a[0], a[1], 7.6, 3.6, M.orange, p.tilt - 0.06);
    for (let x = 0; x <= 7; x += 0.5) for (let y = -9; y <= -2; y += 0.5) { const q = c.hp(x + 0.6, y); g.px(q[0], q[1], { mat: M.coat, own: true }); }
    for (let k = -7; k <= 6; k += 0.6) { const q = c.hp(k, -2.6 - Math.abs(k) * 0.05); g.px(q[0], q[1], { mat: M.gold, own: true }); }
    horn(-3, -9, -11.4, -13.6, -4.4 - p.ear, M.orange, 6);
    if (Math.floor(p.t / 2) % 2 === 0) { const q = c.hp(-13.6 - w * 0.8, -3.4 - p.ear); glow(c, q[0], q[1], 2, "#ffd25c", 0.4, 8); }
  },
  // a white glove, open towards the crowd
  farHand: (c) => { const { g, M, HB, p } = c; g.blob(HB[0], HB[1], 2.5, 2.4, M.ruff); if (p.by < 3) for (const [x, y] of [[-1.6, -2.6], [0.6, -3.2], [2.8, -2]]) g.limb(HB[0], HB[1], HB[0] + x, HB[1] + y, 1, 0.8, M.ruff); return true; },
  nearHand: (c) => {
    const { g, p, M, HA } = c, d = [Math.cos(p.wa), Math.sin(p.wa)], n = [d[1], -d[0]], at = (k: number, j: number) => [HA[0] + d[0] * k + n[0] * j, HA[1] + d[1] * k + n[1] * j], spin = Math.floor(p.wk) % 3, mz = at(12, 0);
    // drum, three barrels that take turns on top, two rings
    g.begin(6.1); const b0 = at(-1.5, 0), b1 = at(2.4, 0); g.limb(b0[0], b0[1], b1[0], b1[1], 3.4, 3.4, M.dark);
    g.begin(6.3); for (const b of [0, 2, 1]) { const o = (b - 1) * 2, a = at(3, o), e = at(11.4, o); g.bias = b === spin ? 0.12 : -0.06; g.limb(a[0], a[1], e[0], e[1], 1.1, 1.1, M.steel); }
    g.bias = 0; for (const [k, r, m] of [[4.6, 3.4, M.orange], [10, 3.3, M.dark]]) { const a = at(k, r - 0.8), e = at(k, 0.8 - r); g.begin(6.5); g.limb(a[0], a[1], e[0], e[1], 0.9, 0.9, m); }
    if (p.fl > 0) {
      const r = Math.round(2 + p.fl * 2), f = (spin - 1);
      glow(c, mz[0] + d[0] * 2, mz[1] + d[1] * 2, r + 3, "#ffb03a", 0.95 * p.fl, 8);
      for (let k = 0; k < 4 + r * 2; k++) for (const w of [-1, 0, 1]) if (Math.abs(w) * 3 < 4 + r * 2 - k) g.px(mz[0] + d[0] * k + n[0] * w, mz[1] + d[1] * k + n[1] * w + f, { make: true, em: k < 2 + r ? "#fffbe0" : "#ffc23a" });
      spark(c, Math.round(mz[0] + d[0] * 2), Math.round(mz[1] + d[1] * 2 + f), r, "#ffffff", "#ffd25c");
      // spent brass tumbling out of the breech
      for (let k = 0; k < 3; k++) { const u = (p.t * 0.37 + k * 0.33) % 1; g.px(HA[0] - 1 - u * 6 - k, HA[1] - 4 - Math.sin(u * 3) * 6 + u * 4, { make: true, em: "#ffd25c" }); g.px(HA[0] - u * 6 - k, HA[1] - 4 - Math.sin(u * 3) * 6 + u * 4, { make: true, em: "#c0801c" }); }
    }
    if (p.e > 0) for (let k = 0; k < 8; k++) g.px(mz[0] + Math.sin(k * 1.4 + p.e * 5) * (1 + k * 0.3) - 1, mz[1] - 2 - p.e * (3 + k * 2.2), { air: true, em: alpha("#d8dcec", 0.5 - k * 0.05) });
    return true;
  },
  // Awakened: two gun pods unfold over the shoulders, cores hot.
  wake: (c) => {
    const { g, p, M, look } = c, [c0, c1] = look!.cols;
    for (const [a, b, z] of [[-14.5, 14.5, 0.6], [9, 18.5, 0.4]]) {
      const bob = Math.sin((p.t / 8) * TAU + a) * 0.8, q = c.tp(a, b), x = q[0], y = q[1] + bob, s = c.tp(-3, 8);
      g.begin(z - 0.2); g.limb(s[0], s[1], x, y, 0.8, 0.8, M.dark);
      g.begin(z); g.blob(x, y, 4, 2.9, M.orange); g.limb(x + 2, y - 0.8, x + 9, y - 1, 1, 1, M.steel); g.limb(x + 2, y + 1.2, x + 9, y + 1, 1, 1, M.steel);
      g.px(x - 1, y, { em: c0 }); g.px(x, y, { em: c0 }); g.px(x - 1, y - 1, { em: c1 }); g.px(x, y + 1, { em: c1 }); g.px(x + 9.6, y - 1, { em: c0, make: true }); g.px(x + 9.6, y + 1, { em: c0, make: true }); glow(c, x, y, 4, c1, 0.5, 6);
    }
  },
};

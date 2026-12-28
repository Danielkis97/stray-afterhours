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

/** The box he once jumped out of, now his magazine: red, with gold on every edge, the key still turning. Awakened, the lid stands open and what is inside glows. */
function box(c: Ctx) {
  const { g, p, M, look } = c, at = (x: number, y: number) => c.tp(-11 + x, 8.6 + y), k = at(-9.4, -1), turn = Math.sin(p.t * 0.8), edge = (x: number, y: number, m: number) => { const q = at(x, y); g.px(q[0], q[1], { mat: m, own: true }); };
  g.begin(0.9); g.limb(at(-6, -1)[0], at(-6, -1)[1], k[0], k[1], 1.1, 1.1, M.gold); for (const d of [2.4, -2.4]) g.blob(k[0] - 1, k[1] + turn * d, 1.8, 2.6 - Math.abs(turn), M.gold);
  g.begin(1.3); g.slab([at(-7.4, -7), at(7.4, -7), at(7.4, 7), at(-7.4, 7)], M.box, 1.4);
  for (let y = -4; y <= 4; y += 0.5) for (let x = -3.6; x <= 3.6; x += 0.5) if (Math.abs(x) / 3.4 + Math.abs(y) / 4 < 1) edge(x - 1.4, y, M.gold);
  for (let v = -7; v <= 7; v += 0.5) for (const d of [0, 1]) { edge(v, -6.8 + d, M.gold); edge(-7.2 + d, v, M.gold); edge(v, 6.8 - d, M.gold); }
  const open = look && look.rank >= 2, a = at(-7.4, 8), b = open ? at(-13, 16) : at(7.6, 8); g.begin(1.5); g.limb(a[0], a[1], b[0], b[1], 1.7, 1.7, M.box); g.limb(a[0], a[1] - 1, b[0], b[1] - 1, 0.8, 0.8, M.gold);
  if (open) { const q = at(0.4, 7.6); for (let i = -6; i <= 6; i++) for (let j = 0; j < 5 - Math.abs(i) * 0.5; j++) g.px(q[0] + i, q[1] - j, { make: true, em: alpha(look!.cols[Math.min(2, j >> 1)], 1 - j * 0.16) }); glow(c, q[0], q[1] - 2, 7, look!.cols[1], 0.6, 8); }
}
/** Brass, round after round, from the box to the gun: it hangs in a bow and jumps while he fires. */
function belt(c: Ctx, x1: number, y1: number) {
  const { g, p, M } = c, a = c.tp(-6, 1.4), sag = 5.4 + (p.fl > 0 ? Math.sin(p.t * 2.4) * 1.6 : 0), n = 12; g.begin(5.9);
  for (let k = 0; k <= n; k++) { const u = k / n, x = a[0] + (x1 - a[0]) * u, y = Math.min(-3, a[1] + (y1 - a[1]) * u + 4 * sag * u * (1 - u)), on = (k + (p.fl > 0 ? Math.floor(p.wk) : 0)) % 2 === 0; for (let j = -1; j <= 1; j++) for (const i of [0, 1]) g.px(x + i, y + j, { make: true, mat: on ? M.gold : M.dark }); }
}

export const ROBOT: Hero = {
  ...ROBOT0,
  build: { leg: 14.4, torso: 11, hip: 5.4, chest: 6.6, arm: 12.6, armR: 1.5, legR: 1.5, hrx: 8.2, hry: 7.8, neck: 12, shW: 6, hipW: 3.4, foot: 6 },
  mats: (g) => {
    const m = ROBOT0.mats(g), porc = g.mat(cel("#4a4078", "#b0a8d0", "#f6f2fa", "#ffffff")), steel = g.mat(cel("#20203c", "#727a98", "#c4ccde", "#ffffff"), 3); const orange = g.mat(cel("#6a1a20", "#d05a18", "#ff8c24", "#ffc864")); g.soften(porc, 0.75); g.soften(orange, 0.75);
    return { ...m, porc, steel, hand: steel, coat: g.mat(cel("#0a0a20", "#24243e", "#3c3c5c", "#8086b8")), orange, ruff: g.mat(cel("#4a4078", "#b8b0d4", "#fbf6ff", "#ffffff")), shoe: g.mat(tones("#ee3c40", "#4a0a2c", "#ffc0b0", 0.8, 0.55), 2), leg: steel, shin: steel, arm: steel, hips: m.dark, box: g.mat(cel("#4a0a2c", "#a81c34", "#e8383c", "#ff8a70")) };
  },
  stance: { ax: 6.6, ay: 8, wa: 0.02, bx: 8.4, by: -2.6, bb: -1, fx: -6, gx: 7 },
  carry: (u) => ({ ax: 6.2, ay: 7.6 + 0.8 * Math.sin(u * 2 * TAU), wa: -0.06 + 0.08 * Math.sin(u * TAU) }),
  // The body moves like clockwork, the head comes after it: every hx, hy and tilt below is the body's move a beat later.
  motion: {
    idle: (i) => { const u = i / 8; return { py: 0.7 + 0.7 * Math.cos(u * TAU), hy: 1.5 * Math.cos((u - 0.2) * TAU), hx: 1.2 * Math.sin((u - 0.1) * TAU), tilt: 0.09 * Math.sin((u - 0.22) * TAU), ear: 0.9 * Math.sin((u - 0.35) * TAU), ax: 6.6 + 0.3 * Math.sin(u * TAU), ay: 8 + 0.4 * Math.cos(u * TAU), bx: 8.4 + 0.8 * Math.sin(u * 2 * TAU), by: -2.6 + 0.5 * Math.cos(u * 2 * TAU) }; },
    // high knees, toes up, a bounce on every step
    run: (i, p) => { const u = i / 8, w = u * 2 * TAU, b = Math.cos(w + 0.5); return { fx: p.fx * 1.5 - 0.6, gx: p.gx * 1.5 + 0.4, fy: p.fy * 1.7, gy: p.gy * 1.7, py: 0.6 + 1.3 * b, lean: 0.14, hx: -1.4 + 0.8 * Math.sin(w - 0.4), hy: 1.9 * Math.cos(w - 0.9), tilt: -0.1 + 0.08 * Math.sin(w - 0.6), ear: 1.2 * Math.sin(w - 1.2), bx: 2 + 4.4 * Math.cos(u * TAU), by: 3.4 - 1.6 * Math.abs(Math.cos(u * TAU)) }; },
    // the shoes stop, the body leans back, the head shoots on ahead and is pulled home
    stop: (i) => ({ hx: [4.6, 2.6, -2.4, 1][i], hy: [1.6, -0.8, -1.4, 0.6][i], tilt: [0.34, 0.16, -0.18, 0.08][i], ear: [1.6, -1.4, 1, -0.4][i], fx: [-6, -5.8, -5.4, -5][i], gx: [9, 8.4, 7, 6.2][i] }),
    dash: (i, p) => ({ lean: 0.4, hx: -3.2, hy: 1.4 + (i % 2) * 0.6, tilt: -0.3, fx: p.fx * 1.2, gx: p.gx * 1.2, ax: 9, ay: 4 + (i % 2) * 0.6, wa: -0.1, bx: -7, by: 3 }),
    hurt: (i) => ({ hx: [-4.4, 1.8, -1.6, 0.6][i % 4], hy: [1, -2, 0.8, -0.4][i % 4], tilt: [-0.4, 0.22, -0.16, 0.06][i % 4], ear: [-1.6, 1.4, -1, 0.4][i % 4], ax: [6, 7, 8, 8.6][i % 4], ay: 6.6, wa: [-0.5, -0.34, -0.2, -0.06][i % 4] }),
    die: (i, p) => ({ air: p.air + 7 * Math.sin(Math.min(1.57, -p.rot)), py: [1, 2.2, 3.4, 5, 8, 9, 9, 9, 9][i], px: p.px + [0, 0, 0, 1, 3, 5, 5, 5, 5][i], hx: [-3, 2.4, -2, 1, 0, 0, 0, 0, 0][i], hy: [0, -2, 1, -1, 1, 4.4, 2.6, 3.6, 3.6][i], tilt: [-0.4, 0.3, -0.3, -0.2, 0.2, -0.2, 0.1, 0.02, 0.02][i], fx: -4, gx: 5, ax: 8, ay: 6 - i * 0.4, ab: 1, wa: [-0.6, -0.4, -0.3, -0.2, 0, 0.1, 0, 0, 0][i], bx: 3 - i * 0.5, by: 5 - i * 0.8 }),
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
    g.limb(h[0], h[1], k[0], k[1], 2.4, 1.4, M.leg); g.limb(k[0], k[1], a[0], a[1] - 1, 1.3, 1.2, M.leg); g.limb(h[0], h[1], h[0] + (k[0] - h[0]) * 0.8, h[1] + (k[1] - h[1]) * 0.8, 3.8, 4.4, side ? M.coat : M.orange); g.limb(k[0], k[1] + 0.6, k[0] + (a[0] - k[0]) * 0.16, k[1] + 0.6 + (a[1] - k[1]) * 0.16, 2.6, 2.4, M.ruff);
    g.begin(side ? 1.8 : 2.6); g.limb(a[0] - 1.4, a[1] - 0.2, a[0] + co * 3, a[1] - 0.6 + si * 3, 2.1, 2.4, M.shoe); g.blob(a[0] + co * 5.6 + si * 1.2, a[1] - 1.4 + si * 5.6, 3.5, 3.1, M.shoe);
    return true;
  },
  back: (c) => {
    // the box he once jumped out of, one swallowtail under it
    const { g, p, M, look } = c, f = p.cloth, wave = Math.sin(p.t * 0.8) * 0.5;
    box(c);
    for (const [x, ex, ey, m, z] of [[-2.4, -7.6, 10, M.orange, 0.8]] as number[][]) {
      const a = c.tp(x, 2), e = [a[0] + ex - f * 3.4 + wave, Math.min(-2, a[1] + ey - Math.max(0, f) * 2.6)]; g.begin(z); g.limb(a[0], a[1], (a[0] + e[0]) / 2 + 0.6, (a[1] + e[1]) / 2, 2.8, 2.7, m); g.limb((a[0] + e[0]) / 2 + 0.6, (a[1] + e[1]) / 2, e[0], e[1], 2.7, 0.5, m);
      if (look && look.rank >= 2) for (let u = 0.35; u <= 1.05; u += 0.06) for (let i = -2; i <= 2; i++) g.px(a[0] + (e[0] - a[0]) * u + i, a[1] + (e[1] - a[1]) * u, { own: true, em: alpha(u > 0.85 ? look.cols[0] : u > 0.6 ? look.cols[1] : look.cols[2], 0.2 + u * 0.65) });
    }
  },
  torso: (c) => {
    const { g, p, M, N } = c;
    // the coat is split like the cap, three gold buttons down the seam
    const bl = c.tp(1.2, 4.6); g.blob(bl[0], bl[1], 6.8, 6.2, M.orange, 0, 0.9); for (let y = -7; y <= 7; y += 0.5) for (let x = 0; x <= 8; x += 0.5) g.px(bl[0] + x, bl[1] + y, { mat: M.coat, own: true }); panel(c, M.orange, true, -10, 0.6); panel(c, M.coat, true, 0.6, 10); for (const b of [2, 5, 8]) { const q = c.tp(1.2, b); g.disc(q[0], q[1], 0.9, { mat: M.gold }); }
        spring(c);
    // a stiff pleated ruff
    g.begin(4.2); for (let i = 0; i < 6; i++) g.blob(N[0] - 8 + i * 3.2, N[1] + 2.2 + (i % 2) * 1.1, 2.7, 2.9, M.ruff);
  },
  // puffed sleeves in the colours of the cap, bare steel below
  sleeve: (c, side) => { const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, m = side ? M.coat : M.orange; g.blob(s[0], s[1] + 0.4, 4.2, 3.9, m); g.limb(s[0], s[1], s[0] + (e[0] - s[0]) * 0.8, s[1] + (e[1] - s[1]) * 0.8, 3, 2.4, m); g.limb(e[0], e[1], e[0], e[1] + 0.4, 2.2, 2.2, M.ruff); },
  head: (c) => {
    const { g, p, M } = c, w = sway(c);
    // the jester cap: two long horns of cloth with a bell each
    const horn = (x: number, x1: number, y1: number, x2: number, y2: number, mat: number, z: number) => { lock(c, [[x, -5.6], [x1, y1], [x2 - w * 0.8, y2]], 3.7, mat, 0.9, z); const q = c.hp(x2 - w * 0.8, y2 + 1); g.blob(q[0], q[1], 2.1, 2.1, M.gold); g.px(q[0], q[1] + 1, { tone: -0.3 }); };
    horn(3, 9.6, -12.4, 14.6, -5.4 + p.ear, M.coat, 4.4);
    g.begin(5); g.blob(c.H[0], c.H[1], 8.2, 7.6, M.porc, p.tilt, 0.7); const j = c.hp(1.6, 3); g.blob(j[0], j[1], 6.6, 5.4, M.porc, p.tilt, 0.7);
    // awakened, the lenses take the two deeper colours of the build: the palest one would drown in the white mask
    const Q = c.look && c.look.rank >= 2 ? [c.look.cols[2], c.look.cols[1]] : null, cyan = Q ?? (p.eye === 1 ? ["#ff3a3a", "#ffc0b0"] : ["#18c4f4", "#c8ffff"]), R = { em: "#ee2c40" };
    face(c, { skin: M.porc, iris: cyan[0], light: cyan[1], lash: "#1e1636", brow: "#1e1636", glow: cyan[0], at: [-7, -3, 2, -3], nose: [".RR.", "RRRR", "RRRR", ".RR."], noseAt: [-1, 1], mouthAt: [-5, 4],
      mouth: [["m..........m", "mm........mm", ".mttttttttm.", "..mmmmmmmm.."], ["m..........m", "mmmmmmmmmmmm", "mttktkttkttm", "mttktkttkttm", ".mkkkkkkkkm.", "..mmmmmmmm.."]], key: { R, m: { em: "#c01c3a" }, t: { em: "#fffbe8" }, k: { em: "#5a0a24" }, i: { em: cyan[0] }, l: { em: cyan[1] } },
      eyes: { open: [[".LLLL", "LlliL", "LliiL", "LiiiL", ".LLL."], ["LLL.", "lliL", "liiL", "iiiL", "LLL."]], fierce: [["LL...", "LLLL.", "LliLL", "LiiiL", ".LLL."], ["..LL", ".LLL", "LLiL", "iiiL", "LLL."]], shut: [[".....", ".....", "LLLLL", ".LLL."], ["....", "....", "LLLL", ".LL."]], glad: [[".....", ".LLL.", "LLLLL", "L...L"], ["....", ".LL.", "LLLL", "L..L"]], pinch: [["L...L", ".L.L.", "..L..", ".L.L.", "L...L"], ["L..L", ".LL.", ".LL.", "L..L"]] } });
    // the painted tear
    const o = c.hp(-4.6, 2.6); g.stamp(Math.round(o[0]), Math.round(o[1]), ["R", "R"], { R });
    g.begin(5.6); const a = c.hp(-0.6, -5); g.blob(a[0], a[1], 9, 4.2, M.orange, p.tilt - 0.06);
    for (let x = 0; x <= 9; x += 0.5) for (let y = -10; y <= -2; y += 0.5) { const q = c.hp(x + 0.6, y); g.px(q[0], q[1], { mat: M.coat, own: true }); }
    for (let k = -8.6; k <= 8; k += 0.5) for (const d of [0, 0.8]) { const q = c.hp(k, -3.6 + d - Math.abs(k) * 0.05); g.px(q[0], q[1], { mat: M.gold, own: true }); }
    horn(-3.4, -10, -13, -15.6, -4.4 - p.ear, M.orange, 6);
    if (Math.floor(p.t / 2) % 2 === 0) { const q = c.hp(-15.6 - w * 0.8, -3.4 - p.ear); glow(c, q[0], q[1], 2, "#ffd25c", 0.4, 8); }
  },
  // a white glove, open towards the crowd
  farHand: (c) => { const { g, M, HB, p } = c; g.blob(HB[0], HB[1], 2.5, 2.4, M.ruff); if (p.by < 3) for (const [x, y] of [[-1.6, -2.6], [0.6, -3.2], [2.8, -2]]) g.limb(HB[0], HB[1], HB[0] + x, HB[1] + y, 1, 0.8, M.ruff); return true; },
  nearHand: (c) => {
    const { g, p, M, HA } = c, d = [Math.cos(p.wa), Math.sin(p.wa)], n = [d[1], -d[0]], at = (k: number, j: number) => [HA[0] + d[0] * k + n[0] * j, HA[1] + d[1] * k + n[1] * j], spin = Math.floor(p.wk) % 4, mz = at(18, 0);
    // As long as he is wide: a drum, four barrels that take turns on top, two rings, a handle over it for the other hand, the belt from the box.
    const b0 = at(-4.4, 0), b1 = at(2.4, 0); belt(c, at(-1, -4)[0], at(-1, -4)[1]);
    g.begin(6.1); g.limb(b0[0], b0[1], b1[0], b1[1], 4.6, 5, M.dark); const cap = at(-5.4, 0); g.blob(cap[0], cap[1], 2.2, 3.4, M.orange, p.wa);
    const h0 = at(0.4, 4.6), h1 = at(1.4, 7.6), h2 = at(6.6, 7.6), h3 = at(7.4, 4.4); for (const [q, r] of [[h0, h1], [h1, h2], [h2, h3]]) g.limb(q[0], q[1], r[0], r[1], 0.9, 0.9, M.gold);
    g.begin(6.3); for (const b of [0, 3, 1, 2]) { const o = (b - 1.5) * 2.3, a = at(3.4, o), e = at(17.2, o); g.bias = b === spin ? 0.16 : b === 0 ? -0.2 : -0.05; g.limb(a[0], a[1], e[0], e[1], 1.35, 1.35, M.steel); }
    g.bias = 0; for (const [k, r, m, t] of [[5.6, 5.2, M.orange, 1.5], [11, 4.6, M.dark, 0.9], [15.4, 5, M.gold, 1.2]]) { const a = at(k, r - 1), e = at(k, 1 - r); g.begin(6.5); g.limb(a[0], a[1], e[0], e[1], t, t, m); }
    if (p.fl > 0) {
      const r = Math.round(3 + p.fl * 2), f = Math.round((spin - 1.5) * 1.2);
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

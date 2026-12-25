// Grave Shift, the necromancer: a question mark of a man. Tall, gaunt and bent over his own feet, a long stitched face
// under a crooked pointed hat, one eye big and burning, the other a pinprick, straight black hair down to the ribs. In
// front of him the crook with the soul lantern, its lower end still the spade it once was; behind him a coat in tatters.
import { type Hero, type Ctx, type HPose, type Pt, tones, glow, flame, alpha, TAU, clamp } from "./hero";
import { ZOMBIE as ZOMBIE0 } from "./hero_zombie";
import { art, lock, sway, type Ink } from "./anime";

const SOUL: [string, string, string] = ["#f0ffd8", "#8cf05a", "#3a9a4a"];
// The face: s skin, S its light, d the hollows, D the deepest, N the crooked nose, k mouth, x stitches.
const HEAD = [
  "..ddddddddd......",
  "..dddddddddd.....",
  "..sddddSSddds....",
  ".sddddddSdDDds...",
  ".dddddddSdDDds...",
  ".dddddddSSddSs...",
  ".dddddddSSSSSS...",
  ".sdddddSSSSNNNs..",
  ".ssdddSzSSSNNNNd.",
  "..sSSSzzzSSSNND..",
  "..sDDSSzSSSSDD...",
  "..sDDDSzzSSSs....",
  "..ssDDDkkkkkkk...",
  "...sDDkxkxkxkd...",
  "...sDDSSSSSSs....",
  "....ssSSSSSs.....",
  ".....sSSSSs......",
  ".....ssSSss......",
  "......ssss.......",
];
/** The big eye by mood; the small one is two pixels that only close with it. */
const EYE: Record<string, string[]> = {
  open: [".gggg.", "gGGGGg", "GWWppG", "GWWppG", "gGGGGg", ".gggg."], fierce: ["kkk...", "gGkkkk", "GWWppk", "GWWppG", "gGGGGg", ".gggg."], shut: ["......", "......", "......", "kkkkkk", ".kkkk.", "......"],
  glad: ["......", ".gggg.", "gGGGGg", "gg..gg", "......", "......"], pinch: ["......", "kkk...", "..kkk.", "....kk", "..kkk.", "kkk..."],
};
const LAMP = ["...iii...", "..iIIii..", ".iIIiiii.", ".iffFffi.", ".ifFFFfi.", ".ifFWFfi.", ".iFWWFfi.", ".ifFWFfi.", ".iffFffi.", ".iIIiiii.", "..iIIii.."];

/** Down is down for lantern and tatters, however he lies. */
const fall = (c: Ctx, a = 0): Pt => [Math.sin(c.p.rot + a), Math.cos(c.p.rot + a)];
/** The crook in his hand: foot, neck and the tip the lantern hangs from. It stands on the ground when he does (plant), else it tilts by wb. */
function crook(c: Ctx) {
  const { p, HA } = c, a = p.plant ? Math.atan2(HA[0] - 20, -HA[1]) : p.wb, u: Pt = [Math.sin(a), -Math.cos(a)], f: Pt = [Math.cos(a), Math.sin(a)], low = p.plant ? Math.hypot(HA[0] - 20, HA[1]) : 26;
  const at = (x: number, y: number): Pt => [HA[0] + f[0] * x + u[0] * y, HA[1] + f[1] * x + u[1] * y], tip = at(10, 21), d = fall(c, p.wa);
  return { at, low, tip, lamp: [tip[0] + d[0] * 8, tip[1] + d[1] * 8] as Pt };
}
function ghost(c: Ctx, x: number, y: number, k: number, flip: number) {
  // a small soul: round head, ragged tail, two dark eyes
  const { g } = c, a = Math.max(0.25, 1 - k * 0.6);
  for (let j = -2; j <= 3; j++) for (let i = -2; i <= 2; i++) {
    if ((j < 0 && Math.abs(i) + Math.abs(j) > 3) || (j === 3 && (i + 20) % 2 === 0)) continue;
    g.px(x + i, y + j, { air: true, em: alpha(j < 1 ? SOUL[0] : SOUL[1], a) });
  }
  g.px(x - 1 + flip, y - 1, { air: true, em: alpha("#1e4a2a", a) }); g.px(x + 1 + flip, y - 1, { air: true, em: alpha("#1e4a2a", a) });
  for (let t = 1; t < 4; t++) g.px(x - flip * t * 1.5, y + 3 + t, { air: true, em: alpha(SOUL[2], a * (0.8 - t * 0.2)) });
}
/** Strips of the torn coat hanging from the hips: [x at the hip, x at the hem, y of the tip, width]. They trail behind him and glow with the build. */
function rags(c: Ctx, z: number, mat: number, rows: number[][]) {
  const { g, p, P, look: L } = c, f = clamp(p.cloth, -1.4, 2.4);
  for (const [x0, x1, y1, w] of rows) {
    const a: Pt = [P[0] + x0, P[1] - 1], e: Pt = [P[0] + x1 - f * 4.2 + 0.7 * Math.sin(p.t * 0.8 + x1), y1 - Math.max(0, f) * 2.4], m: Pt = [(a[0] + e[0]) / 2 + 0.6 + f, a[1] + (e[1] - a[1]) * 0.56];
    g.begin(z); g.limb(a[0], a[1], m[0], m[1], w, w * 0.92, mat, 0.7); g.limb(m[0], m[1], e[0], e[1], w * 0.92, 0.5, mat, 0.7);
    if (L && L.rank >= 2) for (let t = 0; t <= (L.rank > 2 ? 0.8 : 0.55); t += 0.1) for (let s = -w; s <= w; s += 0.8) g.px(e[0] + (m[0] - e[0]) * t + s * t, e[1] + (m[1] - e[1]) * t, { own: true, em: alpha(t < 0.15 ? L.cols[0] : t < 0.4 ? L.cols[1] : L.cols[2], 0.8 - t * 0.8) });
  }
}

export const ZOMBIE: Hero = {
  ...ZOMBIE0,
  build: { leg: 21, torso: 17, hip: 4, chest: 5, arm: 26, armR: 1.7, legR: 1.7, hrx: 6, hry: 8, neck: 4.4, shW: 4, hipW: 1.8, stoop: 0.42, foot: 4.2, head: 1 },
  mats: (g) => {
    const m = ZOMBIE0.mats(g), coat = g.mat(tones("#3f5a4c", "#0a1222", "#c8f0b8", 0.8, 0.5)), cape = g.mat(tones("#2c3e3c", "#080c1a", "#a8e0b0", 0.8, 0.45)), leg = g.mat(tones("#3a3648", "#0a0816", "#a8a0c8", 0.8, 0.4));
    return { ...m, skin: 0, face: g.mat(tones("#bcd8a8", "#26305a", "#f8ffe0", 0.72, 0.55)), top: coat, arm: coat, fore: coat, coat, cape, inner: g.mat(tones("#54407a", "#120a2a", "#c0a8f0", 0.8, 0.45)), hair: g.mat(tones("#2a2540", "#06060f", "#8a90d0", 0.8, 0.5)), hat: g.mat(tones("#33483f", "#080c18", "#b8e8a8", 0.8, 0.45)), leg, hips: leg };
  },
  stance: { ax: 9, ay: 3.8, bx: 3.6, by: 7.6, bb: -1, px: -6, hx: 4, fx: -9, gx: -3, plant: 1 },
  carry: (u) => ({ ax: 8.2 + 0.6 * Math.cos(u * TAU), ay: 1.4, bx: 5 - 0.8 * Math.cos(u * TAU), by: 4.6, bb: 1, wb: 0.12 + 0.08 * Math.sin(u * TAU), wa: 0.4 * Math.sin(u * TAU), hx: 5, plant: 0 }),

  rim: "#4a9a7a",
  back: (c) => rags(c, 0.5, c.M.inner, [[-3, -13, -3, 3], [1, -7, -5, 3], [4, 3, -4, 2.6]]),
  // one boot is long gone: the near foot is bare and drags
  leg: (c, side) => {
    const { g, M } = c, hip = side ? c.LB : c.LA, k = side ? c.KB : c.KA, a = side ? c.FB : c.FA, pitch = side ? c.p.ga : c.p.fa, m = side ? M.shoe : M.face;
    g.limb(hip[0], hip[1], k[0], k[1], 2.2, 1.9, M.leg); g.limb(k[0], k[1], a[0], a[1] - 0.6, side ? 1.9 : 1.4, side ? 2 : 1.2, side ? M.leg : M.face);
    g.limb(a[0] - 0.8, a[1] + 0.2, a[0] + Math.cos(pitch) * 4.4, a[1] + 0.3 + Math.sin(pitch) * 4.4, side ? 1.9 : 1.4, side ? 1.6 : 1.2, m);
    return true;
  },
  torso: (c) => {
    const { g, M, N, P } = c;
    rags(c, 3, M.coat, [[4, 7, -7, 2.8], [-4, -15, -6, 3.2], [2, 2, -3, 3], [-1.4, -6, -2, 3.4]]);
    g.begin(3.3); g.blob(N[0] - 4.6, N[1] + 5, 7.4, 7, M.coat, 0.4, 0.9);
    // a rope for a belt
    const a = c.tp(-4.6, 2), b = c.tp(4.6, 2); g.begin(3.6); g.limb(a[0], a[1], b[0], b[1], 1.1, 1.1, M.wood); g.limb(b[0] - 2, b[1], b[0] - 1.4 - c.p.cloth, P[1] + 6, 0.9, 0.7, M.wood);
  },
  sleeve: (c, side) => {
    // a wide sleeve, torn at the wrist; the arm in it is only bone
    const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, d: Pt = [h[0] - e[0], h[1] - e[1]], q: Pt = [e[0] + d[0] * 0.62, e[1] + d[1] * 0.62], w = fall(c), m = side ? M.cape : M.coat;
    g.limb(q[0], q[1], h[0], h[1], 1.2, 1.2, M.face);
    g.limb(e[0], e[1], q[0], q[1], 2.4, 3, m, 0.8);
    for (const [t, l] of [[0.3, 6], [0.62, 8]]) g.limb(e[0] + d[0] * t, e[1] + d[1] * t, e[0] + d[0] * t + w[0] * l - c.p.cloth, e[1] + d[1] * t + w[1] * l, 2.6, 0.5, m, 0.8);
    if (side) return;
    // the crook, then the shoulder cape on top of the arm
    const { at, low } = crook(c), pole = (a: Pt, b: Pt, r = 1.1) => g.limb(a[0], a[1], b[0], b[1], r, r, M.wood);
    g.begin(5.6); pole(at(0, -low + 5), at(0, 19));
    for (const [a, b] of [[at(0, 19), at(1.4, 24)], [at(1.4, 24), at(5, 26.4)], [at(5, 26.4), at(8.6, 25)], [at(8.6, 25), at(10, 21.4)]]) pole(a, b, 1);
    { const s = c.SA; g.begin(5.8); g.blob(s[0] - 1.4, s[1] + 1, 6.4, 5.6, M.cape, 0.4, 0.8); for (const [x, y] of [[-5.4, 8.4], [-1, 9.6], [3.6, 8]]) g.limb(s[0] + x * 0.8, s[1] + 3, s[0] + x, s[1] + y, 2.6, 0.7, M.cape, 0.5); }
  },
  farHand: (c) => { claw(c, 1); return true; },

  head: (c) => {
    const { g, p, M, H } = c, w = sway(c, 0.8), rk = c.look && c.look.rank >= 1 ? c.look : null;
    // straight hair to the ribs, cut with the spade
    lock(c, [[-3, -4], [-6 - w * 0.3, 8], [-6.6 - w, 21 - Math.max(0, w)]], 4, M.hair, 1.2, 4.2);
    lock(c, [[5, -4], [6.4 - w * 0.2, 6], [6.6 - w * 0.6, 15 - Math.max(0, w)]], 2, M.hair, 0.8, 4.4);
    g.begin(5);
    const k = { s: [M.face, 3], S: [M.face, 4], d: [M.face, 2], N: [M.face, 5], D: "#7ea08a", k: "#2a1a30", x: "#e8ffd0", z: "#4a3a58" } as Record<string, Ink>;
    art(c, H[0], H[1], HEAD, k, 7, 8, p.tilt);
    const mood = p.eye === 2 ? "pinch" : p.blink > 0.5 ? "shut" : p.eye === 3 ? "glad" : p.eye === 1 ? "fierce" : "open", [c0, c1, c2] = rk ? rk.cols : SOUL, e = { g: c2, G: c1, W: c0, p: "#12301c", k: "#1c1430" };
    art(c, H[0], H[1], EYE[mood], e, 6, 6, p.tilt);
    if (mood === "open" || mood === "fierce") { art(c, H[0], H[1], ["DDD.", "DGWD", ".DD."], { ...e, D: "#5a7a72" }, -2, 5, p.tilt); const q = c.hp(-3, -3); glow(c, q[0], q[1], 5, c1, 0.35 + (p.eye === 1 ? 0.2 : 0) + (rk ? rk.rank * 0.08 : 0), 7); }
    if (p.mo > 0.4) art(c, H[0], H[1], ["kkkkkkk", "xkkxkkx", "kKKKKKk", ".kxkkxk"], { ...k, K: "#6a1a4a" }, 0, -4, p.tilt);
    lock(c, [[-8.4, -7], [-9.4 - w * 0.3, 5], [-9.4 - w * 0.8, 14 - Math.max(0, w)]], 2.6, M.hair, 0.8, 5.6);
    hat(c, w);
  },

  nearHand: (c) => {
    const { g, p, M } = c, { at, low, tip, lamp: l } = crook(c);
    g.begin(6.1); g.slab([at(-2.6, -low + 7), at(2.6, -low + 7), at(2.4, -low + 2.4), at(0, -low), at(-2.4, -low + 2.4)], M.steel, 1);
    const d = fall(c, p.wa); g.line(tip[0], tip[1], tip[0] + d[0] * 3, tip[1] + d[1] * 3, { mat: M.iron, make: true });
    g.begin(6.3);
    art(c, l[0], l[1], LAMP, { i: [M.iron, 2], I: [M.iron, 5], f: SOUL[2], F: SOUL[1], W: SOUL[0] }, 4, 5);
    if (p.wk > 0.4) flame(c, l[0], l[1] + 2, 0.8 + p.wk * 1.3, p.t, SOUL, 0, 0);
    glow(c, l[0], l[1], 6 + Math.round(p.wk * 2), SOUL[1], 0.55 + p.wk * 0.3 + 0.08 * Math.sin(p.t * 1.7), 8);
    g.begin(6.6); claw(c, 0);
    return true;
  },
  front: (c) => {
    // the souls climb out of the lantern and circle it
    const { p } = c, l = crook(c).lamp;
    if (p.e > 0) for (let k = 0; k < 3; k++) {
      const u = p.e - k * 0.18, a = k * 2.1 + u * 3.4; if (u <= 0) continue;
      ghost(c, Math.round(Math.min(36, l[0] - u * 3 + Math.cos(a) * (4 + u * 9))), Math.round(Math.max(-72, l[1] - 3 - u * 13 + Math.sin(a) * (2 + u * 5))), u, k % 2 ? -1 : 1);
    }
  },

  // Awakened: three skulls circle him, bound to the lantern.
  wake: (c) => skulls(c, false),
  wakeFront: (c) => skulls(c, true),

  // Hoists the lantern over his head; it flares, and the dead come out of it.
  attack: {
    n: 8,
    at: (i): HPose => ([
      { ax: 8.6, ay: 1.8, bx: 5, by: 5, hx: 4.4, wk: 0.3, eye: 1, wb: 0.06, plant: 0 },
      { ax: 8.4, ay: -1.6, bx: 6.4, by: 1.4, hx: 3.6, hy: -0.4, wk: 0.7, lean: -0.08, eye: 1, mo: 1, wb: -0.06, plant: 0, cloth: 0.4 },
      { ax: 7.8, ay: -4, bx: 7, by: -2.6, hx: 3, hy: -0.8, tilt: -0.12, wk: 1.6, lean: -0.16, eye: 1, mo: 1, e: 0.2, wa: 0.3, wb: 0.02, plant: 0, cloth: -0.8, py: -1 },
      { ax: 7.8, ay: -4.2, bx: 7.4, by: -3, hx: 3, hy: -0.8, tilt: -0.14, wk: 1.4, lean: -0.16, eye: 1, mo: 1, e: 0.45, wa: -0.3, wb: 0.06, plant: 0, cloth: -1, py: -1 },
      { ax: 7.9, ay: -3.6, bx: 7.2, by: -2.4, hx: 3.2, hy: -0.6, tilt: -0.1, wk: 1.1, lean: -0.13, eye: 1, mo: 1, e: 0.72, wa: 0.2, wb: 0.08, plant: 0, cloth: -0.6 },
      { ax: 8.4, ay: -1.6, bx: 6, by: 1, hx: 3.6, wk: 0.7, lean: -0.05, mo: 1, e: 1, wa: -0.1, wb: 0.06, plant: 0 },
      { ax: 8.6, ay: 2, bx: 4.6, by: 5, wk: 0.3, e: 1.3, wb: 0.03, plant: 0 },
      { ax: 9, ay: 3.8, plant: 1 },
    ][i] as HPose),
  },
  // His head drops back onto his shoulder; he pushes it up again with a groan.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI), up = k > 0.5 ? s : 0; return { tilt: -0.62 * s, hx: 4 - 3.4 * s, hy: 3.4 * s, bx: 3.6 - 1.4 * up, by: 7.6 - 11 * up, bb: up > 0.4 ? 1 : -1, mo: s > 0.5 ? 1 : 0, wa: 0.3 * Math.sin(k * TAU), t: i }; },
  },
  ult: (i) => { const up = [0, 0, 0.1, 0.8, 1, 1, 1, 1, 0.8, 0.3][i]; return { ax: 8.8 - 1 * up, ay: 3.8 - 7.8 * up, ab: 1, bx: 4 + 3 * up, by: 6 - 9 * up, bb: up > 0.5 ? 1 : -1, wk: 0.3 + 1.1 * up, wb: 0.05 * up, wa: 0.25 * Math.sin(i * 1.6) * up, plant: i > 1 && i < 9 ? 0 : 1, px: -6, hx: 4 - up, fx: -9, gx: -3 }; },

  motion: {
    // a candle in a draught: hips, chest, head and hat one after the other, the crook stands still
    idle: (i, p) => { const u = (i / 8) * TAU, s = Math.sin(u); return { lean: 0.045 * s, px: -6 - 0.5 * s, hx: 4 + 0.8 * Math.sin(u - 0.9), hy: 0.4 * Math.sin(u * 2), ax: 9 - 0.3 * s, tail: 1.4 * Math.sin(u - 1.7), wa: 0.12 * Math.sin(u - 1.2), bx: 3.6 + 0.4 * Math.sin(u - 1.4), by: p.by }; },
    // he limps: the good leg reaches, the bare foot is dragged after it
    run: (i, p) => { const u = (i / 8) * TAU, s = Math.sin(u + 0.6); return { fx: -9 + 5 * Math.cos(u), fy: Math.max(0, -Math.sin(u)) * 0.6, fa: 0.5 + 0.3 * Math.sin(u), gx: p.gx * 1.3 - 1, gy: p.gy * 1.2, py: 1.2 - 1.6 * s, lean: 0.12 - 0.07 * s, px: -6, hx: 5 + 0.8 * s, hy: 1.2 * Math.sin(u - 0.4) }; },
    stop: (i, p) => ({ fx: p.fx - 6, gx: p.gx - 5, px: p.px - 6, hx: 4 + p.hx, wb: 0, plant: i > 1 ? 1 : 0, wa: [0.6, -0.4, 0.3, -0.1][i] }),
    dash: (i, p) => ({ fx: p.fx - 6, gx: p.gx - 5, px: -6, hx: 6, lean: 0.4, ax: 7, ay: 1, bx: -5, by: 3, wb: 0.5, wa: -0.5, plant: 0 }),
    victory: (i, p) => { const up = [0, 0.1, 0.7, 1, 1, 0.9, 0.6, 0.3][i]; return { ax: 8.8 - 0.8 * up, ay: 3.8 - 4.8 * up, ab: 1, bx: 4 + 2.4 * up, by: 7 - 11 * up, bb: up > 0.5 ? 1 : -1, wk: up, wa: p.tail * 0.2, wb: 0.05, plant: 0, px: -6, hx: 4 - up, fx: p.fx - 6, gx: p.gx - 5 }; },
    // he lies further in than the others: he is longer. The hat slides over his face, the crook lies on his chest
    die: (i, p) => { const k = [0, 0, 0, 0.3, 0.7, 1, 1, 1, 1][i]; return { py: p.py + 12 * k, fy: p.fy - 12 * k, gy: p.gy - 10 * k, px: -6 + p.px + 11 * k, fx: -9 + 10 * k, gx: -4 + 12 * k, hx: 3 - 3 * k, lean: p.lean - 0.3 * k, ax: 7 - 3.4 * k, ay: 3 + k, ab: 1, bx: 4, by: 6 - 4 * k, bb: 1, wb: -0.1 + 0.25 * k, plant: 0, slip: k }; },
    hurt: (i, p) => ({ fx: -9, gx: -3 + p.gx - 3, px: -6 + p.px, hx: 3 + p.hx, wb: -0.1, plant: 0, ax: 6, ay: 2.4, wa: [0.8, -0.6, 0.4, -0.2][i] }),
  },
};

/** Bony fingers: round the crook, or hanging down long and limp. */
function claw(c: Ctx, side: number) {
  const { g, M } = c, h = side ? c.HB : c.HA, e = side ? c.EB : c.EA, l = Math.hypot(h[0] - e[0], h[1] - e[1]) || 1, d: Pt = [(h[0] - e[0]) / l, (h[1] - e[1]) / l];
  g.blob(h[0], h[1], 2, 1.9, M.face);
  if (side) for (const s of [-1.4, 0, 1.4]) g.limb(h[0] - d[1] * s, h[1] + d[0] * s, h[0] + d[0] * 4.6 - d[1] * s * 1.5, h[1] + d[1] * 4.6 + d[0] * s * 1.5, 0.8, 0.6, M.face);
  else for (const s of [-1.6, 0, 1.6]) g.px(h[0] + 1.4, h[1] + s, { em: "#26305a90" });
}
/** The hat (when he falls it slides over his face): a narrow brim, a tall crown that gave up half way, a glowing band, a patch and a finger bone on a thread. */
function hat(c: Ctx, w: number) {
  const { g, p, M } = c, rk = c.look && c.look.rank >= 1 ? c.look.cols[1] : SOUL[1], off = 9 * (p.slip ?? 0), at = (x: number, y: number) => c.hp(x + off * 0.4, y + off), S = (q: number[][], bevel = 1.2) => g.slab(q.map(([x, y]) => at(x, y)), M.hat, bevel);
  const t = -14 - w * 0.6, ty = -19.6 + w * 0.3, b = at(t + 0.6, ty), d = fall(c, -w * 0.1);
  g.begin(6.1); g.line(b[0], b[1], b[0] + d[0] * 3, b[1] + d[1] * 3, { mat: M.wood, make: true }); g.limb(b[0] + d[0] * 4, b[1] + d[1] * 4, b[0] + d[0] * 6, b[1] + d[1] * 6, 1.3, 1, M.bone);
  g.begin(6.2); S([[-13, -8.6], [-9, -11.4], [10, -12.6], [14, -11], [11, -8.6], [-6, -7]]);
  g.begin(6.5); S([[-7, -10], [7, -11.6], [3.4, -18.4], [-3.6, -17.8]]); S([[-3.8, -16.6], [3.6, -17.4], [3, -21], [-1.4, -24.6], [-5, -22]]); S([[-1.4, -24.8], [-3, -18.6], [t, ty]]);
  for (let k = -6.6; k <= 6.6; k += 0.6) for (const j of [0, 1]) { const q = at(k * (1 - j * 0.06), -12 - k * 0.11 - j); g.px(q[0], q[1], { em: j ? rk : SOUL[2], own: true }); }
}
// Three skulls on a slanted orbit; the front half is drawn over the figure, the back half behind it.
function skulls(c: Ctx, front: boolean) {
  const { g, p, C, look } = c, [c0, c1, c2] = look!.cols, X = C[0] + 4;
  if (front) g.begin(8);
  for (let k = 0; k < 3; k++) {
    const a = ((p.t / 8 + k) / 3) * TAU;
    if (Math.sin(a) > 0 !== front) continue;
    const x = Math.round(X + Math.cos(a) * 21), y = Math.round(C[1] - 3 + Math.sin(a) * 6);
    g.stamp(x - 2, y - 3, [".###.", "#####", "#o#o#", "#####", ".#.#."], { "#": { make: true, em: front ? c0 : c1 }, o: { make: true, em: "#10141e" } });
    for (let t = 1; t < 7; t++) { const b = a - t * 0.09; g.px(X + Math.cos(b) * 21, C[1] - 2 + Math.sin(b) * 6, { air: true, em: alpha(t < 3 ? c1 : c2, 0.8 - t * 0.1) }); }
  }
}

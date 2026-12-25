// Backdraft, the arsonist: an imp bent low on wide legs, long arms with open claws, a spade tail in an S above the back. His hair is
// a fire, one big flat flame in three tones; out of the ash-dark face look two huge burning eyes over a grin full of teeth.
// He wears the jacket of a fireman, far too large once, with its bright bands.
import { type Hero, type HPose, type Ctx, type Pt, tones, tri, chain, glow, flame, alpha, TAU } from "./hero";
import { bend } from "./rig";
import { DEVIL as DEVIL0 } from "./hero_devil";
import { poly, headAt, via, calm, lying } from "./fig_cat";

const LOOP = TAU / 8, FIRE: [string, string, string] = ["#fff0a0", "#ffa628", "#ee461c"];
const fires = (c: Ctx): [string, string, string] => (c.look && c.look.rank >= 2 ? c.look.cols : FIRE);
/** A stuff that burns by itself: one colour, only its outline is dark. */
const lit = (c: Ctx, col: string) => c.g.mat(["#4a1024", col, col, col, col, col]);

/** An open claw at the end of an arm: a palm and three long fingers with glowing nails, spread by k round the direction of the arm. */
function claw(c: Ctx, side: number, k = 1, turn = 0) {
  const { g, M } = c, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA, a = Math.atan2(h[1] - e[1], h[0] - e[0]) + turn;
  g.blob(h[0], h[1], 2.5, 2.4, M.burnt, 0, 0.5);
  for (const s of [-1, 0, 1]) { const b = a + s * 0.75 * k, x = h[0] + Math.cos(b) * 1.6, y = h[1] + Math.sin(b) * 1.6, x1 = x + Math.cos(b - s * 0.2) * 3.4, y1 = y + Math.sin(b - s * 0.2) * 3.4; g.limb(x, y, x1, y1, 1.1, 0.8, M.burnt, 0.5); g.px(x1, y1, { make: true, em: "#ffb84a" }); g.px(x1 + Math.cos(b), y1 + Math.sin(b), { make: true, em: "#ffe6a0" }); }
}

export const DEVIL: Hero = {
  ...DEVIL0,
  build: { leg: 13.4, torso: 13, hip: 4.4, chest: 5, arm: 18, armR: 1.9, legR: 2.2, hrx: 8, hry: 7, neck: 1.8, shW: 6, hipW: 3, foot: 4, head: 1, stoop: 0.68 },
  mats: (g) => {
    const m = DEVIL0.mats(g), ash = g.mat(tones("#7a4a54", "#1e0a1c", "#ffb884", 0.8, 0.55)), burnt = g.mat(tones("#4a2c38", "#12060f", "#ff9a5a", 0.8, 0.5)), jacket = g.mat(tones("#5a4f6c", "#100a1c", "#d8c0e8", 0.8, 0.5));
    return { ...m, ash, burnt, jacket, skin2: ash, hand: burnt, arm: jacket, fore: burnt, top: jacket, hips: jacket, leg: g.mat(tones("#4c3c58", "#0e0818", "#c0a4d8", 0.8, 0.45)), shoe: burnt, band: g.mat(tones("#ffe07a", "#a04020", "#fffbe0", 0.7, 0.6)), bandG: g.mat(tones("#c8d0d8", "#4a4868", "#ffffff", 0.7, 0.6)), horn: g.mat(tones("#7a3e42", "#260a18", "#ffd0a0", 0.8, 0.6)), tip: g.mat(tones("#fff0d0", "#8a4a40", "#ffffff", 0.7, 0.6)), tooth: g.mat(tones("#fff2d8")) };
  },
  stance: { ax: 7.6, ay: 7.6, ab: 1, bx: 8.8, by: -1.4, bb: 1, wk: 1, fx: -7, gx: 9 },
  carry: (u) => ({ ax: 5 + 5 * Math.cos(u * TAU + Math.PI), ay: 8 - 2 * Math.max(0, Math.sin(u * TAU)), wk: 0.35, wb: 1, bx: 6 + 5 * Math.cos(u * TAU), by: 7.6 - 2 * Math.max(0, -Math.sin(u * TAU)) }),
  back: (c) => {
    // the tail: an S that stands above the back, its spade as hot as the hair
    const { g, p, M } = c, l = (1 - 0.6 * lying(c)) * (1 - 0.07 * Math.max(0, p.cloth)), t = c.tp(-4, 0), pts = chain(c, t[0], t[1], Math.PI * 0.98 - 0.1 * p.cloth, 12, 2.7 * l, 1.5, 1.1, () => M.ash, (a) => (a < 0.5 ? 0.3 : -0.26) + 0.16 * Math.sin(p.tail * 1.1 + a * 4)), e = pts[12], q = pts[11], dx = e[0] - q[0], dy = e[1] - q[1], d = Math.hypot(dx, dy) || 1, ux = dx / d, uy = dy / d;
    g.begin(0.6); tri(c, [e[0] - uy * 4, e[1] + ux * 4], [e[0] + uy * 4, e[1] - ux * 4], [e[0] + ux * 7, e[1] + uy * 7], lit(c, fires(c)[2]), 0.01); tri(c, [e[0] - uy * 2, e[1] + ux * 2], [e[0] + uy * 2, e[1] - ux * 2], [e[0] + ux * 4, e[1] + uy * 4], lit(c, fires(c)[1]), 0.01);
  },
  leg: (c, side) => {
    // bent deep: a thick thigh in torn trousers, a thin shin, a bare foot with claws
    const { g, M, p } = c, a = side ? c.LB : c.LA, f = side ? c.FB : c.FA, t = side ? p.ga : p.fa, b = bend(a[0], a[1], f[0], f[1], 9.6, 9, !side && p.squat ? 1 : -1), k: Pt = [b[0], b[1]], q = (x: number, y: number): Pt => [f[0] + x * Math.cos(t) - y * Math.sin(t), f[1] + 1.6 - Math.max(0, Math.sin(t)) * 5 + x * Math.sin(t) + y * Math.cos(t)];
    calm(c, k, k, f, 2, 2, 1.7, M.burnt, 0.9); poly(c, via(q, -2.6, -3, 1, -3.4, 5, -1.8, 5.4, 0, -2.6, 0), M.burnt);
    for (const x of [3, 5, 6.6]) { const w = q(x, -0.8); g.px(w[0], w[1], { make: true, em: "#ffb84a" }); }
    g.limb(a[0], a[1], k[0], k[1], 3.4, 2.9, M.leg, 0.5); const d = Math.hypot(f[0] - k[0], f[1] - k[1]) || 1, dx = (f[0] - k[0]) / d, dy = (f[1] - k[1]) / d, w = (n: number, o: number): Pt => [k[0] + dx * n - dy * o, k[1] + dy * n + dx * o];
    g.limb(k[0], k[1], k[0] + dx * 3, k[1] + dy * 3, 2.9, 2.6, M.leg, 0.5); poly(c, [w(2, 3), w(4, 3), w(4, -3), w(2, -3)], M.band, side ? -1 : 0);
    return true;
  },
  torso: (c) => {
    const { g, M, p } = c, B = c.B.torso, t = (a: number, b: number): Pt => { const q = c.tp(a, b); return [Math.round(q[0]), Math.round(q[1])]; }, w = p.cloth;
    // the jacket: a hump at the back, open in front, two bright bands round it
    g.begin(3.4); poly(c, [t(-6, -3 - w), t(-6.6, 4), t(-7, B - 3), t(-4, B + 1), t(4, B + 1), t(6, B - 3), t(5, 4), t(6, -2)], M.jacket); poly(c, [t(1, -2), t(2, B), t(4, B + 1), t(6, B - 3), t(5, 4), t(6, -2)], M.jacket, -1); poly(c, [t(-5.4, 5), t(-6, B - 3), t(-3.6, B), t(-3, B - 2), t(-4.4, 5)], M.jacket, 1);
    poly(c, [t(-6.2, -1), t(-6.4, 1.4), t(5.4, 1.4), t(5.8, -1)], M.band); poly(c, [t(1, -1), t(1.4, 1.4), t(5.4, 1.4), t(5.8, -1)], M.band, -1);
    // the ember in his chest
    const s = t(3.4, 7), k = 0.75 + 0.25 * Math.sin(p.t * LOOP); for (const [x, y] of [[0, -1], [0, 0], [0, 1]]) g.px(s[0] + x, s[1] + y, { em: y ? "#ff7a2a" : "#ffe08a" }); glow(c, s[0], s[1], 2, fires(c)[1], 0.25 * k, 6);
  },
  sleeve: (c, side) => {
    // the sleeve is torn off at the elbow, the arm under it burnt black with fire in the cracks
    const { g, M, p } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA, q = (t: number): Pt => [e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t], u: Pt = [s[0] + (e[0] - s[0]) * 0.72, s[1] + (e[1] - s[1]) * 0.72];
    calm(c, s, e, h, 2.2, 1.9, 1.8, M.burnt); for (let k = 0; k < 2; k++) { const b = q(0.3 + k * 0.3); g.px(b[0], b[1], { em: (k + p.t) % 3 ? "#ff7a2a" : "#ffd25c" }); g.px(b[0] + 1, b[1] + 1, { em: "#e8501e" }); }
    g.limb(s[0], s[1], u[0], u[1], 3, 2.9, M.jacket, 0.5); const d = Math.hypot(e[0] - s[0], e[1] - s[1]) || 1, dx = (e[0] - s[0]) / d, dy = (e[1] - s[1]) / d, w = (k: number, o: number): Pt => [u[0] + dx * k - dy * o, u[1] + dy * k + dx * o]; poly(c, [w(0, 3), w(2, 3.2), w(2, -3.2), w(0, -3)], M.band, side ? -1 : 0);
  },
  farHand: (c) => { claw(c, 1, 1.1, -0.3); return true; },
  head: (c) => {
    const { g, p, M } = c, h = headAt(c), F = fires(c), sw = Math.max(-1.6, Math.min(2.4, p.cloth)), up = Math.max(0, sw), L = c.look, f = (n: number, a = 1.4) => a * Math.sin(p.t * LOOP * (1 + (n % 2)) + n * 2.1);
    // the hair: tongues that lean back, once in red, once in orange, once in light yellow
    const cut = (k: number, dy: number): Pt[] => { const X = 0, Y = -6, m = (x: number, y: number): Pt => h(X + (x - X) * k, Y + (y - Y) * k + dy); return [m(8, -4), m(10, -8), m(9 - sw * 0.4, -13), m(5 - sw * 1.6 + f(1), -21 + up * 4 + f(4)), m(2 - sw, -15.5 + up), m(-3 - sw * 1.2, -19 + up * 2), m(-9 - sw * 2.4 + f(2), -26 + up * 7 + f(5, 1)), m(-8.6 - sw, -18 + up * 2.4), m(-10 - sw, -13.6 + up * 1.4), m(-14 - sw * 1.4, -14 + up * 2), m(-21 - sw * 1.2 + f(3), -15 + up * 5 + f(6)), m(-16 - sw, -9 + up * 2), m(-12 - sw * 0.6, -6 + up), m(-19 - sw * 0.8 + f(7), 0 + up * 2 + f(8)), m(-9, 1), m(-9, 5 + f(9, 0.8)), m(-5, 2), m(0, -3)]; };
    const low = 1 - 0.36 * lying(c); // it burns down when he falls
    g.begin(4.5); poly(c, cut(low, 0), lit(c, F[2])); poly(c, cut(0.72 * low, 0.8), lit(c, F[1])); poly(c, cut(0.42 * low, 1), lit(c, F[0]));
    g.lights.push({ x: c.H[0] - 6, y: c.H[1] - 12, z: 9, c: F[1], p: 0.2, r: 26 });
    // far ear and far horn
    const e = p.ear * 1.4; g.begin(4.8); poly(c, via(h, 6, -4, 15, -7 - e, 13, -3 - e * 0.5, 8, 2), M.ash, -1); poly(c, via(h, 3, -5, 7, -5, 10, -8, 11, -12, 9, -16, 7.6, -12, 6, -8), M.horn, -1); poly(c, via(h, 7.8, -12.6, 11, -12, 9, -16), M.tip, -1);
    // the face: broad, cheeks out, chin to a point
    g.begin(5.1); poly(c, via(h, -6, -7, 7, -7, 9, -2, 8, 3, 4, 8, 0, 8, -6, 4, -8, 0), M.ash); poly(c, via(h, -8, 0, -5, 1, -3, 5, 1, 8, 0, 8, -6, 4), M.ash, -1); poly(c, via(h, -5, -7, 6, -7, 5, -5, -4, -5), M.ash, 1);
    const o = h(0, 0), hot = L && L.rank >= 2, key = { K: { em: "#1c0814" }, y: { em: hot ? L.cols[0] : "#ffe45a" }, w: { em: "#fffbe0" }, o: { em: hot ? L.cols[1] : "#ff8a1e" }, k: { em: "#3a0a14" }, t: { em: "#fff4dc" }, r: { em: "#c8302a" }, n: { em: "#2a0e1a" } };
    const put = (dx: number, dy: number, rows: string[]) => g.stamp(Math.round(o[0]) + dx, Math.round(o[1]) + dy, rows, key), mood = p.eye === 2 ? 2 : p.blink > 0.5 ? 3 : p.eye === 3 ? 4 : p.eye;
    // huge eyes under a brow like a V; they give light themselves
    put(-6, -5, [["KK....", "KKKK..", "KwyKKK", "KyykyK", "KoykoK", ".KKKK."], ["KKK...", "KKKKK.", ".KwyKK", ".KykyK", ".KoooK", "..KKK."], ["", "KK....", "..KKK.", "...KKK", ".KKK..", "KK...."], ["", "", "KKK...", "..KKKK", "......"], ["", "", ".KKKK.", "KK..KK", "K....K"]][mood]);
    put(2, -5, [["....KK", "..KKK.", "KKKwyK", "KyykyK", "KoykoK", ".KKKK."], ["...KKK", ".KKKK.", "KKwyK.", "KykyK.", "KoooK.", ".KKK.."], ["", "....KK", ".KKK..", "KKK...", "..KKK.", "....KK"], ["", "", "...KKK", "KKKK..", "......"], ["", "", ".KKKK.", "KK..KK", "K....K"]][mood]);
    if (mood < 2) glow(c, o[0] + 1, o[1] - 2, 4, hot ? L.cols[1] : "#ffb03a", 0.12 + (L ? L.rank * 0.05 : 0), 8);
    // the grin from ear to ear
    if (p.mo > 0.4) put(-4, 2, ["K..........K", "KtKtKttKtKtK", "KtrrrrrrrrtK", ".KrrrrrrrrK.", "..KtKttKtK..", "...KKKKKK..."]); else put(-4, 2, ["K..........K", "KtKttKttKttK", ".KttKttKttK.", "..KKKKKKKK.."]);
    // near ear and near horn stand before the fire
    g.begin(5.6); poly(c, via(h, -6, -4, -7, 2, -12, 1 - e * 0.5, -17, -4 - e, -11, -5 - e * 0.4), M.ash); poly(c, via(h, -7, -2, -8, 0, -14, -3 - e * 0.8), lit(c, F[2])); poly(c, via(h, -7, -5, -2, -5, -3, -8, -5, -11, -5, -14, -3, -18, -8, -16, -10, -12, -9, -8), M.horn); poly(c, via(h, -7, -5, -9, -8, -10, -12, -8, -16, -7, -13, -7, -9, -5.6, -5), M.horn, 1); poly(c, via(h, -8.8, -14.4, -5, -13.6, -3, -18, -8, -16), M.tip);
  },
  nearHand: (c) => {
    const { p, HA } = c; claw(c, 0, p.wk > 0 ? 1.1 : 0.7, p.wk > 0 ? -0.5 : 0);
    // the flame sits in the open palm; on the run it streams back
    if (p.wk > 0 && !(p.e > 0)) flame(c, HA[0] + 2, HA[1] - 2.4, 1.9 + p.wk * 1.2, p.t, fires(c), p.wb ? -0.45 : 0, 0.55);
    return true;
  },
  front: (c) => {
    // the fireball on its way, a comet with a tail of embers
    const { g, p, HA } = c, F = fires(c); if (!(p.e > 0)) return;
    const x = HA[0] + 5 + p.e * 8, y = HA[1] - 2 - Math.sin(p.e * 2.4) * 1.5, r = 4;
    for (let k = 1; k < 9; k++) { const tx = x - k * 2.2, ty = y + Math.sin(k * 1.3 + p.t) * (0.6 + k * 0.2); if (tx > HA[0]) for (let j = -1; j <= 1; j++) g.px(tx, ty + j * (1 - k / 9) * 2, { air: true, em: alpha(F[k < 3 ? 0 : k < 6 ? 1 : 2], 1 - k * 0.09) }); }
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) { const d = Math.hypot(i, j); if (d <= r) g.px(x + i, y + j, { make: true, em: d < 1.6 ? "#fffbe0" : d < 2.9 ? F[1] : F[2] }); }
    glow(c, x, y, 7, F[1], 0.7, 9);
  },
  attack: { n: 8, at: (i): HPose => { const a = DEVIL0.attack.at(i); return { ...a, lean: (a.lean ?? 0) * 0.6, ...[{ ax: 9.4, ay: 6 }, { ax: 9, ay: 5.4 }, { ax: -7, ay: -5.4, ab: 1 }, { ay: 2.8, hy: -2.4 }, { ay: 3.6, hy: -2 }, { ay: 4.4, bx: 5, by: 3, hy: -1 }, { bx: 7, by: 1 }, {}][i] }; } },
  // tosses the fire from claw to claw
  idle2: { n: 9, at: (i): HPose => { const a = DEVIL0.idle2!.at(i), s = Math.sin((i / 8) * Math.PI); return { ...a, ax: 7.6 - s, ay: 7.6 - 2.4 * s, bx: 8.8 - 2 * s, by: -1.4 + 4.4 * s }; } },
  // both claws thrown up, the fire in the near one
  ult: (i): HPose => (i < 3 ? { wk: 1.4 } : { ax: -7.4, ay: -5, ab: 1, bx: 7.6, by: -6.4, bb: 1, wk: 1.8 }),
  // Awakened: wings of open fire, spread clear of the body so that he stays readable; they go out when he falls.
  wake: (c) => {
    const { p, look } = c, r = c.tp(-2, 8), L = look!; if (lying(c) > 0.3) return;
    for (const [dx, dy, s] of [[-11, -10, 3], [-15.5, -11, 3.6], [-20, -7, 3.2], [-23, -1, 2.4], [13, -15, 2.6], [17, -10, 2.2]]) { c.g.begin(0.4); flame(c, r[0] + dx, r[1] + dy + 6, s, p.t * LOOP * 1.2 + dx, L.cols, dx < 0 ? -0.4 : 0.36, 0.12); }
  },
};
// Everything he does he does low: the body sits a little to the back so that head and arms have room in front.
const wide = (p: HPose, squat = 1): HPose => ({ squat, px: p.px - 3, fx: p.fx - 3, gx: p.gx - 1, ay: Math.min(p.ay, 7.8), by: Math.min(p.by, 5) });
DEVIL.motion = {
  idle: (i, p) => ({ ...wide(p), hx: i === 3 ? 1 : i === 4 ? -1 : 0, tilt: i === 3 ? 0.06 : i === 4 ? -0.05 : 0, ear: i === 3 || i === 5 ? 1 : 0, blink: i === 6 ? 1 : 0, ax: p.ax + 0.5 * Math.sin(i * LOOP), bx: p.bx + (i % 4 === 3 ? 0.8 : 0) }),
  run: (i, p) => ({ ...wide(p, 0), lean: 0.32, py: 1.4 + 1.2 * Math.cos((i / 8) * 2 * TAU), fx: p.fx * 1.7 - 3, gx: p.gx * 1.7 - 3, hy: -1.4, eye: 1 }),
  stop: (i, p) => ({ ...wide(p), fx: p.fx * 2 - 3, gx: p.gx * 1.6 }), dash: (i, p) => ({ ...wide(p, 0), px: -3, lean: 0.4, py: 1.6 }), hurt: (i, p) => ({ ...wide(p), fx: -9, gx: 7 }), attack: (i, p) => ({ ...wide(p), fx: -11, gx: 7 }), cast: (i, p) => ({ ...wide(p), fx: -11, gx: 7 }),
  victory: (i, p) => ({ ...wide(p), fx: p.fx * 2.4 - 3, gx: p.gx * 2 - 1, wk: 1 + p.mo * 0.6, ax: 7 - 14 * p.mo, ay: 7 - 12 * p.mo, ab: p.mo > 0.3 ? 1 : 0.5, bx: 7.6, by: 2 - 8 * p.mo, bb: 1 }), ult: (i, p) => ({ ...wide(p), fx: p.fx * 2 - 3, gx: p.gx * 1.6 }), idle2: (i, p) => ({ ...wide(p), tail: p.tail * 0.6 }),
  die: (i, p) => { const w = wide(p), k = 7 * Math.min(1, i / 5); return { ...w, px: w.px + k, fx: w.fx + k, gx: w.gx + k, wk: i < 4 ? 0.6 : 0 }; },
};

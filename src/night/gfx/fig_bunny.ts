// The Don: a tall narrow column. A night-blue coat worn over the shoulders like a cape, a pale fur collar, a violet suit, both ears
// high (one bent at the tip), white hair combed back over a long bored face with dark glasses and a cigar. On the shoulder sits the
// first of his ducks, in a hat of its own; the others come out of the coat and are thrown.
import { type Hero, type HPose, type Ctx, type Pt, tones, glow, spark, hand, alpha, TAU } from "./hero";
import { BUNNY as BUNNY0 } from "./hero_bunny";
import { poly, headAt, via, burn, calm, lying } from "./fig_cat";

const LOOP = TAU / 8, clear = (v: number) => Math.max(-1.6, Math.min(2.4, v));

/** A rubber duck sitting on (x, y), turned by rot, squeezed by sq; the one on the shoulder wears a hat. */
function duck(c: Ctx, x: number, y: number, rot = 0, sq = 0, fedora = false) {
  const { g, M } = c, co = Math.cos(rot), si = Math.sin(rot), w = 1 + sq * 0.22, l = 1 - sq * 0.3, q = (dx: number, dy: number): Pt => [x + dx * w * co - dy * l * si, y + dx * w * si + dy * l * co], hd = q(2, -6), e = q(2.6, -7);
  poly(c, via(q, -5, -5, -3, -4, 3, -5, 4.4, -2.4, 3, 0, -3, 0, -4.6, -2), M.duck); poly(c, via(q, -4.4, -2, 4, -2, 3, 0, -3, 0), M.duck, -1); poly(c, via(q, -2.4, -3.6, 1, -3.4, 0, -1.6, -2, -2), M.duck, -2);
  g.blob(hd[0], hd[1], 2.7, 2.6, M.duck, 0, 0.4); poly(c, via(q, 4, -7, 7.4, -6, 7, -4.8, 4, -4.8), M.beak); g.px(e[0], e[1], { em: "#1a1020" });
  if (fedora) { poly(c, via(q, -2, -9, 6, -9, 6, -7.8, -2, -7.8), M.hat, 1); poly(c, via(q, -0.4, -9, 0, -12, 4, -12, 4.4, -9), M.hat); poly(c, via(q, -0.4, -10, 4.4, -10, 4.4, -9, -0.4, -9), M.red); }
}

export const BUNNY: Hero = {
  ...BUNNY0,
  build: { leg: 20, torso: 15, hip: 4, chest: 4.8, arm: 16, armR: 1.9, legR: 2, hrx: 6, hry: 8, neck: 6, shW: 6, hipW: 2.4, foot: 4, head: 1 },
  mats: (g) => {
    const m = BUNNY0.mats(g), suit = g.mat(tones("#7448c0", "#1a0c3c", "#dcc0ff", 0.8, 0.5));
    return {
      ...m, suit, top: suit, arm: suit, hips: suit, leg: suit, flesh: g.mat(tones("#f0bcae", "#5e2c5c", "#fff4ec", 0.72, 0.55)), white: g.mat(tones("#e6e0f8", "#4c3c94", "#ffffff", 0.7, 0.75)), hand: g.mat(tones("#2a2138", "#08060e", "#b8a4e8", 0.8, 0.5)),
      coat: g.mat(tones("#3f3274", "#0c0824", "#b8a4ff", 0.8, 0.5)), lining: g.mat(tones("#a03a8c", "#2a0a34", "#ffa8e0", 0.8, 0.45)), furry: g.mat(tones("#b8a4e8", "#3c2870", "#ffffff", 0.75, 0.6)), shirt: g.mat(tones("#241838", "#08040e", "#a088d0", 0.8, 0.4)),
      shoe: g.mat(tones("#241c30", "#06040c", "#b0a0d8", 0.8, 0.5)), hat: g.mat(tones("#33245a", "#0c0818", "#b8a0ff", 0.8, 0.5)), duck: g.mat(tones("#ffce2e", "#a04a10", "#fffbd0", 0.7, 0.6)),
    };
  },
  stance: { ax: 4, ay: 9.6, ab: 1, bx: -3, by: 8, bb: -1, wb: 1, fx: -4, gx: 4 },
  carry: () => ({ ax: 4, ay: 9.6, bx: -3, by: 8, bb: -1, wb: 1 }),
  back: (c) => {
    // the inside of the coat behind the legs: straight down from square shoulders
    const { g, M, p, N, P } = c, s = Math.max(0, p.cloth), n = Math.max(0, -p.cloth), nx = Math.round(N[0]), ny = Math.round(N[1]), X = Math.round(P[0]);
    g.begin(0.6); poly(c, [[nx - 10, ny + 2], [nx + 11, ny + 2], [X + 9 - s * 3 + n * 4, -5 - n], [X - 9 - s * 4 - n * 4, -4 - s * 1.6 - n]], M.lining, -1);
  },
  leg: (c, side) => {
    // straight trousers with a pressed fold, white spats on black shoes
    const { g, M, p } = c, a = side ? c.LB : c.LA, k = side ? c.KB : c.KA, f = side ? c.FB : c.FA, t = side ? p.ga : p.fa, q = (x: number, y: number): Pt => [f[0] + x * Math.cos(t) - y * Math.sin(t), f[1] + 1.6 - Math.max(0, Math.sin(t)) * 5 + x * Math.sin(t) + y * Math.cos(t)];
    calm(c, a, k, f, 2.8, 2.6, 2.4, M.leg, 0.8); g.line(a[0], a[1], k[0], k[1], { tone: -0.16, own: true });
    poly(c, via(q, -2.6, -4, 2.4, -4, 3, -1.4, -2.6, -1.4), M.white); poly(c, via(q, 2.4, -2.8, 6, -1.6, 6.4, 0, -2.8, 0, -2.8, -1.4, 2.4, -1.4), M.shoe);
    return true;
  },
  torso: (c) => {
    const { g, M, N, P, p } = c, X = Math.round(P[0]), Y = Math.round(P[1]), nx = Math.round(N[0]), ny = Math.round(N[1]), s = Math.max(0, p.cloth), n = Math.max(0, -p.cloth), w = Math.sin(p.t * LOOP) * 0.6;
    // the suit: one clean front, dark shirt in the V, a gold chain, two buttons
    g.begin(3.3); poly(c, [[nx - 6, ny + 1], [nx + 7, ny + 1], [X + 6, Y + 2], [X - 5, Y + 2]], M.suit); poly(c, [[nx + 4, ny + 1], [nx + 7, ny + 1], [X + 6, Y + 2], [X + 3, Y + 2]], M.suit, -1);
    poly(c, [[nx - 2, ny - 3], [nx + 5, ny - 3], [nx + 5, ny + 2], [nx + 2, ny + 9], [nx - 2, ny + 2]], M.shirt); poly(c, [[nx - 3, ny + 1], [nx - 1, ny + 1], [nx + 2, ny + 9], [nx + 1, ny + 10]], M.suit, 2); poly(c, [[nx + 5, ny + 1], [nx + 7, ny + 1], [nx + 3, ny + 10], [nx + 2, ny + 9]], M.suit, 1);
    for (const [x, y] of [[-1, 2], [0, 4], [1, 5], [2, 5], [3, 4], [4, 2]]) g.px(nx + x, ny + y, { mat: M.gold }); g.rect(nx + 1, ny + 6, 2, 2, { mat: M.gold }); g.rect(X + 1, Y - 3, 2, 2, { mat: M.gold });
    // the far half of the coat, square at the shoulder, with a light edge all the way down
    const hr = X + 11 - s * 3 + n * 5 + w * 0.5, hy = -4 - n;
    g.begin(3.8); poly(c, [[nx + 6, ny], [nx + 12, ny], [nx + 12, ny + 3], [hr, hy], [hr - 6, hy + 1], [X + 6, Y]], M.coat, -1); poly(c, [[hr, hy], [hr - 6, hy + 1], [hr - 5.6, hy - 1], [hr, hy - 2]], M.furry, -1); poly(c, [[nx + 6, ny + 1], [nx + 7, ny + 1], [X + 7, Y], [hr - 5, hy + 1], [hr - 6, hy + 1], [X + 6, Y]], M.lining, 1);
    g.begin(4.1); poly(c, [[nx + 4, ny - 4], [nx + 8, ny - 3], [nx + 13, ny], [nx + 14, ny + 3], [nx + 11, ny + 5], [nx + 9, ny + 4], [nx + 7, ny + 7], [nx + 5, ny + 4]], M.furry); poly(c, [[nx + 14, ny + 3], [nx + 11, ny + 5], [nx + 9, ny + 4], [nx + 7, ny + 7], [nx + 5, ny + 4], [nx + 8, ny + 2]], M.furry, -1);
  },
  sleeve: (c, side) => {
    const { g, M, p, N, P } = c, a = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA, q = (t: number): Pt => [e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t];
    calm(c, a, e, h, 2.4, 2.4, 2.1, M.suit, 0.8); const u = q(0.74), v = q(0.88), r = p.wb > 0.5 ? 1.7 : 2.4; g.limb(u[0], u[1], v[0], v[1], r, r, M.white, 0.5);
    if (side) return;
    // the near half of the coat hangs over the arm: only the forearm comes out of it
    const nx = Math.round(N[0]), ny = Math.round(N[1]), X = Math.round(P[0]), Y = Math.round(P[1]), s = Math.max(0, p.cloth), n = Math.max(0, -p.cloth), w = Math.sin(p.t * LOOP) * 0.6, l = 1 - 0.1 * lying(c), hl = X - (11 + s * 4 + n * 5) * l + w, hy = -3 - s * 1.8 - n;
    g.begin(5.6); poly(c, [[nx - 4, ny], [nx - 12, ny], [nx - 12, ny + 3], [X - 11, Y], [hl, hy], [hl + 8, hy + 1], [X - 3, Y]], M.coat); poly(c, [[X - 6, Y - 6], [X - 3, Y], [hl + 8, hy + 1], [hl + 4.4, hy + 1]], M.coat, -1); poly(c, [[nx - 12, ny + 4], [X - 11, Y], [hl, hy], [hl + 2, hy], [X - 9, Y], [nx - 10, ny + 4]], M.coat, 1);
    poly(c, [[nx - 5, ny + 1], [nx - 4, ny + 1], [X - 3, Y], [hl + 9, hy + 1], [hl + 8, hy + 1], [X - 4, Y]], M.lining, 1); poly(c, [[hl, hy], [hl + 8, hy + 1], [hl + 8, hy - 1], [hl, hy - 2]], M.furry); burn(c, [X - 8, Y - 6], [hl + 4, hy], 8);
    g.begin(5.9); poly(c, [[nx - 4, ny - 4], [nx - 8, ny - 4], [nx - 13, ny - 1], [nx - 15, ny + 3], [nx - 12, ny + 6], [nx - 10, ny + 5], [nx - 7, ny + 8], [nx - 5, ny + 6], [nx - 2, ny + 8], [nx - 1, ny + 3]], M.furry); poly(c, [[nx - 14, ny + 4], [nx - 12, ny + 6], [nx - 10, ny + 5], [nx - 7, ny + 8], [nx - 5, ny + 6], [nx - 2, ny + 8], [nx - 1, ny + 4], [nx - 6, ny + 3]], M.furry, -1); poly(c, [[nx - 5, ny - 4], [nx - 8, ny - 4], [nx - 13, ny - 1], [nx - 12, ny + 1], [nx - 7, ny - 1]], M.furry, 1);
    // the first duck; when he falls it hops up and sits down on him
    const k = Math.max(0, Math.min(1, (Math.abs(p.rot) - 0.2) / 1.2)); g.begin(6.1);
    duck(c, nx - 13 + 19 * k, ny - 1 - Math.round(p.ear > 0.5 ? 1 : 0) + 12 * k - Math.sin(k * Math.PI) * 6, -p.rot, Math.max(0, p.br) * 0.2, true);
  },
  farHand: () => true,
  head: (c) => {
    const { g, p, M } = c, h = headAt(c), e = p.ear, sw = clear(p.cloth), L = c.look, lit = L && L.rank >= 2;
    // ears: the far one straight, the near one bent over at the tip
    g.begin(4.4); poly(c, via(h, 1, -8, 6, -7, 8 - sw, -17, 7 - sw * 1.4 + e, -26, 4 - sw * 1.2 + e, -25, 1 - sw * 0.6, -17), M.white, -1); poly(c, via(h, 3, -9, 5, -9, 6 - sw, -17, 5.6 - sw * 1.2 + e, -22, 3.4 - sw * 0.7, -17), M.pink); burn(c, h(3, -10), h(5.5 - sw + e, -26), 4);
    // (on the ground it lies folded closer, there is no room below him)
    g.begin(4.6); const t = Math.max(0, e) * 2, f = 6 * lying(c); poly(c, via(h, -7, -7, -1, -8, -1 - sw * 0.6, -16, -3 - sw, -22, -6 - sw + f * 0.5, -24, -11 - sw * 1.4 + f, -22 - t, -13 - sw * 1.6 + f, -17 - t, -11 - sw * 1.4 + f, -16 - t, -8 - sw + f * 0.5, -19, -7 - sw * 0.6 + f * 0.2, -15), M.white); poly(c, via(h, -5, -8, -3, -9, -3 - sw * 0.6, -16, -5 - sw, -20, -5.6 - sw * 0.7, -15), M.pink); poly(c, via(h, -8 - sw + f * 0.5, -19, -7 - sw + f * 0.5, -22, -11 - sw * 1.4 + f, -22 - t, -13 - sw * 1.6 + f, -17 - t, -11 - sw * 1.4 + f, -16 - t), M.white, -1); burn(c, h(-4, -9), h(-5 - sw, -23), 5);
    // a long face, hollow under the cheekbone
    g.begin(5); poly(c, via(h, -5, -7, 6, -7, 7, 0, 6, 5, 4, 9, 0, 9, -4, 5, -5, 0), M.flesh); poly(c, via(h, -5, 0, -3, 1, 1, 6, 1, 9, 0, 9, -4, 5), M.flesh, -1);
    // hair combed back flat, a kink at the neck
    g.begin(5.3); poly(c, via(h, 7, -6, 6, -9, 1, -11, -5, -11, -9, -7, -9, 0, -11 - sw * 0.6, 5, -6, 3, -5, 0, -4, -4, 1, -6), M.white); poly(c, via(h, 7, -6, 1, -8, -4, -6, -7, 0, -9 - sw * 0.4, 4, -6, 3, -5, 0, -4, -4, 1, -6), M.white, -1); burn(c, h(-6, -6), h(-10 - sw * 0.6, 5), 5);
    const o = h(0, 0), key = { K: { em: "#150d24" }, g: { em: "#b89cff" }, G: { em: "#ffffff" }, i: { em: lit ? L.cols[2] : L ? L.cols[1] : "#ff3a62" }, b: { em: "#8a70c0" }, L: { em: "#3a1a40" }, n: { em: "#e87a98" }, m: { em: "#7a2c50" }, t: { em: "#ffffff" }, r: { em: "#c03a5a" } };
    const put = (dx: number, dy: number, rows: string[]) => g.stamp(Math.round(o[0]) + dx, Math.round(o[1]) + dy, rows, key), slip = p.eye === 2 ? 2 : 0, hot = p.eye === 1 || lit;
    // brows and dark glasses. The light runs over the glass when he would blink; when he means it two red points burn behind it
    if (p.eye === 1) { put(-3, -5, ["bb...", ".bbbb"]); put(3, -5, ["..bb", "bb.."]); } else { put(-3, -5 - (p.eye === 3 ? 1 : 0), ["bbbb"]); put(3, -6, ["bbb"]); }
    if (slip) { put(-3, -3, ["LL..", "..LL"]); put(3, -3, [".LL", "L.."]); }
    put(-5, -3 + slip, ["KKKKKKKKKKKK", "KKKKKK.KKKKK", ".KKKKK.KKKK.", "..KKK...KK.."]);
    if (p.blink > 0.5) { put(-3, -3, ["..G", ".GG", "GG.", "G.."]); put(3, -3, [".G", "GG", "G."]); } else if (hot) { put(-2, -2, ["ii"]); put(4, -2, ["ii"]); } else { put(-3, -2 + slip, ["gg", "g."]); put(3, -2 + slip, ["g"]); }
    if (L) g.lights.push({ x: o[0] + 1, y: o[1] - 1, z: 8, c: L.cols[1], p: 0.08 * L.rank, r: 7 });
    put(4, 2, ["n"]); if (p.mo > 0.4) put(0, 5, ["mttt", ".mrm"]); else put(0, 5, [".mmmm", "m...."]);
    // the cigar, its smoke rises straight
    const c0 = h(4, 5.4), c1 = h(11, 4.4); g.begin(5.8); g.limb(c0[0], c0[1], c1[0], c1[1], 1.1, 1.2, M.cigar, 0.5); g.px(c0[0] + 2, c0[1] - 0.3, { mat: M.gold }); g.rect(c1[0], c1[1] - 1, 2, 2, { make: true, em: "#ff8a2a" }); g.px(c1[0], c1[1] - 1, { em: "#ffe08a" }); glow(c, c1[0] + 1, c1[1], 2, "#ff8a3a", 0.4);
    const cr = Math.cos(p.rot), sr = Math.sin(p.rot);
    for (let k = 0; k < 8; k++) { const x = Math.sin(p.t * LOOP + k * 0.9) * (0.4 + k * 0.3) - Math.max(0, p.cloth) * k * 0.6, y = -3 - k * 2; g.px(c1[0] + 1 + x * cr + y * sr, c1[1] - x * sr + y * cr, { air: true, em: alpha("#e8e2f4", 0.5 - k * 0.055) }); }
  },
  nearHand: (c) => {
    const { g, p, M, HA } = c;
    if (p.wb > 0.5) { for (let k = -3; k <= 3; k++) g.px(HA[0] + k, HA[1], { mat: M.suit, tone: 0.3 }); return true; } // in the pocket: only its edge
    hand(c, 0, 2.2); g.begin(6.4);
    if (!(p.e > 0)) duck(c, HA[0] + 1, HA[1] - 1, 0, p.wk);
    if (p.e2 > 0) for (let k = 0; k < 6; k++) { const a = k * (TAU / 6) + p.e2, r = 3 + p.e2 * 6; spark(c, Math.round(HA[0] + 1 + Math.cos(a) * r), Math.round(HA[1] - 5 + Math.sin(a) * r), 1, "#ffffff", "#bff0ff"); } // a new duck out of the sleeve
    if (p.wk > 0.6) for (const k of [-1, 0, 1]) g.px(HA[0] + 9 + Math.abs(k), HA[1] - 6 + k * 2, { air: true, em: "#ffffffb0" });
    return true;
  },
  front: (c) => {
    // the duck in the air, tumbling, frost glitter in its wake
    const { g, p, HA } = c;
    if (!(p.e > 0 && p.e < 1)) return;
    const at = (e: number): Pt => [HA[0] + 3 + e * 18, HA[1] - 5 - Math.sin(e * Math.PI * 0.85) * 9], [x, y] = at(p.e);
    for (let k = 1; k < 7; k++) { const e = p.e - k * 0.05; if (e > 0) { const q = at(e); g.px(q[0], q[1] - 1 + (k % 2) * 2, { air: true, em: alpha(k % 2 ? "#bff0ff" : "#ffffff", 0.9 - k * 0.12) }); } }
    glow(c, x, y, 5, "#8ad8ff", 0.5); duck(c, x, y + 3, p.e * TAU * 1.5);
  },
  attack: { n: 8, at: (i): HPose => ({ ...BUNNY0.attack.at(i), wb: 0, lean: (BUNNY0.attack.at(i).lean ?? 0) * 0.5, bx: -3, by: 8 }) },
  idle2: { n: 9, at: (i): HPose => ({ ...BUNNY0.idle2!.at(i), wb: 0 }) },
  ult: (i): HPose => (i < 3 ? { wb: 0 } : { wb: 0, ax: 10.4, ay: -1.4, ab: 1 }),
  motion: {
    // he does not run, he glides: no bob, short steps, the coat a little behind
    run: (i, p) => ({ lean: 0.03, py: 0, px: 0, hx: 0.3, hy: 0, fx: p.fx * 1.1, gx: p.gx * 1.1, fy: p.fy * 0.6, gy: p.gy * 0.6, cloth: p.cloth * 0.9 }),
    dash: () => ({ lean: 0.2, py: 0.6, ax: 5, ay: 8, wb: 1, eye: 0 }),
    // he is too tall for the picture when he lies: the whole body moves down to where the feet were
    die: (i, p) => { const k = [0, 0, 0, 0.15, 0.8, 1, 1, 1, 1][i], x = 4 * Math.min(1, i / 5); return { px: p.px + x, fx: p.fx + x, gx: p.gx + x, py: p.py + 16 * k, fy: p.fy - 16 * k, gy: p.gy - 16 * k, ax: 4, ay: 9 }; },
    victory: (i, p) => ({ air: p.air * 0.25, wb: 0, ax: 6 + 3 * p.mo, ay: 6 - 9 * p.mo, ab: 1, py: p.py * 0.4, tilt: 0, mo: 0 }),
  },
  // Awakened: the crown. Gold, five points, hovering between the ears.
  wakeFront: (c) => {
    const { g, p, M, look } = c, h = headAt(c), b = -10 + Math.round(Math.sin(p.t * LOOP));
    g.begin(8); poly(c, via(h, -7, b, 7, b, 8, b - 8, 4, b - 4, 0, b - 10, -4, b - 4, -8, b - 8), M.gold); poly(c, via(h, 1, b, 7, b, 8, b - 8, 4, b - 4, 1, b - 8), M.gold, -1); poly(c, via(h, -7, b - 2, 7, b - 2, 7, b - 3, -7, b - 3), M.gold, 2);
    for (const [x, y] of [[-8, -9], [0, -11], [7, -9], [-4, -1], [0, -1], [3, -1]]) { const q = h(x, b + y); g.px(q[0], q[1], { make: true, em: look!.cols[y < -2 ? 0 : 1] }); g.px(q[0], q[1] - 1, { make: true, em: look!.cols[1] }); }
    const q = h(0, b - 4); glow(c, q[0], q[1], 6, look!.cols[1], 0.3, 9);
  },
};


// Hotshot, the gunslinger: a thin tall "A". A flat wide-brimmed hat pulled low with both cat ears through it, a sharp face in its
// shade with sly slit eyes and one fang, a sand-coloured duster that flares to the ankles, a red scarf flying behind.
import { type Hero, type HPose, type Ctx, type Pt, tones, flame, chain, alpha, TAU } from "./hero";
import { CAT as CAT0 } from "./hero_cat";

// ---- Flat drawing, shared by cat, bear, bunny and devil: shapes with a clear outline in two or three tones instead of round lit lumps.
/** A flat shape of any outline (hollow corners too), `step` shades lighter or darker than its stuff. Points in figure space. */
export function poly(c: Ctx, pts: Pt[], mat: number, step = 0) {
  const { g } = c, was = g.bias, P = pts.slice(), side = (a: Pt, b: Pt, d: Pt) => (b[0] - a[0]) * (d[1] - a[1]) - (b[1] - a[1]) * (d[0] - a[0]);
  let area = 0; P.forEach((a, i) => { const b = P[(i + 1) % P.length]; area += a[0] * b[1] - b[0] * a[1]; });
  if (area < 0) P.reverse();
  g.bias = was + step * 0.165;
  const lay = (a: Pt, b: Pt, d: Pt) => { const x = (a[0] + b[0] + d[0]) / 3, y = (a[1] + b[1] + d[1]) / 3, o = (q: Pt): Pt => [q[0] + Math.sign(q[0] - x) * 0.01, q[1] + Math.sign(q[1] - y) * 0.01]; g.slab([o(a), o(b), o(d)], mat, 0.001); };
  while (P.length > 3) {
    let k = P.findIndex((b, i) => { const a = P[(i + P.length - 1) % P.length], d = P[(i + 1) % P.length]; return side(a, b, d) > 0 && !P.some((q) => q !== a && q !== b && q !== d && side(a, b, q) >= 0 && side(b, d, q) >= 0 && side(d, a, q) >= 0); });
    if (k < 0) k = 0;
    lay(P[(k + P.length - 1) % P.length], P[k], P[(k + 1) % P.length]); P.splice(k, 1);
  }
  if (P.length === 3) lay(P[0], P[1], P[2]);
  g.bias = was;
}
/** The head on whole pixels: a point dx to the front and dy down from its middle, turned with its tilt. Everything on it moves as one. */
export function headAt(c: Ctx, k = 1) {
  const X = Math.round(c.H[0]), Y = Math.round(c.H[1]), co = Math.cos(c.p.tilt) * k, si = Math.sin(c.p.tilt) * k;
  return (dx: number, dy: number): Pt => [X + dx * co - dy * si, Y + dx * si + dy * co];
}
/** Points given as a flat list x, y, x, y … through a frame of reference. */
export const via = (f: (x: number, y: number) => Pt, ...v: number[]): Pt[] => { const o: Pt[] = []; for (let i = 0; i < v.length; i += 2) o.push(f(v[i], v[i + 1])); return o; };
/** A band of cloth: flat links that turn one after the other, light where they rise and dark where they fall. Returns its spine. */
export function ribbon(c: Ctx, x: number, y: number, ang: number, n: number, seg: number, w0: number, w1: number, mat: number, turn: (i: number) => number): Pt[] {
  const pts: Pt[] = [[x, y]], w = (i: number) => w0 + (w1 - w0) * (i / n); let nx = -Math.sin(ang), ny = Math.cos(ang);
  for (let i = 0; i < n; i++) {
    ang += turn(i); const x1 = x + Math.cos(ang) * seg, y1 = y + Math.sin(ang) * seg, mx = -Math.sin(ang), my = Math.cos(ang), a = w(i), b = w(i + 1);
    poly(c, [[x + nx * a, y + ny * a], [x1 + mx * b, y1 + my * b], [x1 - mx * b, y1 - my * b], [x - nx * a, y - ny * a]], mat, Math.sin(ang) * Math.sign(-Math.cos(ang) || 1) < -0.2 ? 1 : Math.sin(ang) * Math.sign(-Math.cos(ang) || 1) > 0.3 ? -1 : 0);
    x = x1; y = y1; nx = mx; ny = my; pts.push([x, y]);
  }
  return pts;
}
/** From rank 2 on the far end of hair or cloth (a to b, w wide) burns in the colour of the build. Only on the part just painted. */
export function burn(c: Ctx, a: Pt, b: Pt, w: number) {
  const L = c.look; if (!L || L.rank < 2) return;
  const from = L.rank > 2 ? 0.25 : 0.5, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
  for (let t = from * l; t <= l + 1.5; t += 0.7) for (let s = -w; s <= w; s += 0.7) {
    const k = (t / l - from) / (1 - from) + 0.12 * Math.sin(s * 1.7 + c.p.t * 0.8);
    if (k > 0) c.g.px(a[0] + (dx / l) * t - (dy / l) * s, a[1] + (dy / l) * t + (dx / l) * s, { own: true, em: alpha(k > 0.8 ? L.cols[0] : k > 0.42 ? L.cols[1] : L.cols[2], 0.3 + Math.min(1, k) * 0.6) });
  }
}

/** An arm or a leg in two or three calm tones: laid over the shared round one, from joint to joint; the last piece ends at `to` of the way. */
export function calm(c: Ctx, a: Pt, b: Pt, d: Pt, r0: number, r1: number, r2: number, mat: number, to = 1, low = mat) {
  c.g.limb(a[0], a[1], b[0], b[1], r0, r1, mat, 0.5); c.g.limb(b[0], b[1], b[0] + (d[0] - b[0]) * to, b[1] + (d[1] - b[1]) * to, r1, r2, low, 0.5);
}
/** 0 while it stands, 1 while it lies on the ground: wide cloth is folded in so that it does not leave the picture. */
export const lying = (c: Ctx) => Math.abs(Math.sin(c.p.rot));

const LOOP = TAU / 8, GREEN = "#86e01a", LIME = "#eaff80";

/** The hat, in its own frame: it sits on the head, and comes to rest on the face when he falls. */
function hat(c: Ctx, h: (x: number, y: number) => Pt) {
  const { g, M } = c;
  g.begin(6.2);
  poly(c, via(h, -7, -7, -6, -15, -3, -17, 0, -15, 4, -17, 7, -14, 8, -7), M.felt);
  poly(c, via(h, 2, -7, 3, -16, 4, -17, 7, -14, 8, -7), M.felt, -1); poly(c, via(h, -6, -14, -3, -16.5, -2, -15, -4, -11, -6, -11), M.felt, 1);
  poly(c, via(h, -7, -11, 8, -10, 8, -7, -7, -8), M.red); poly(c, via(h, 2, -10.4, 8, -10, 8, -7, 2, -7.4), M.red, -1);
  g.begin(6.6);
  poly(c, via(h, -21, -11, -14, -8, 8, -8, 15, -7, 21, -3, 13, -4, 4, -4, -8, -5, -16, -7), M.felt);
  poly(c, via(h, -21, -11, -14, -8, 8, -8, 15, -7, 21, -3, 14, -6, 7, -7, -14, -7), M.felt, 2);
  poly(c, via(h, -14, -6.4, -8, -5, 4, -4, 13, -4, 5, -5, -7, -6), M.felt, -1);
}

export const CAT: Hero = {
  ...CAT0,
  build: { leg: 20, torso: 12, hip: 3.4, chest: 3.9, arm: 14, armR: 1.7, legR: 1.9, hrx: 6, hry: 6, neck: 4.8, shW: 3, hipW: 2, foot: 4, head: 1 },
  mats: (g) => {
    const m = CAT0.mats(g), coat = g.mat(tones("#cc985c", "#3a1c3c", "#fff0c8", 0.8, 0.55)), glove = g.mat(tones("#4a2c34", "#12081a", "#f0b890", 0.8, 0.5)), boot = g.mat(tones("#7a3c30", "#1a0a1c", "#ffb888", 0.8, 0.5));
    return {
      ...m, flesh: g.mat(tones("#f8c096", "#7a2c44", "#fff2e0", 0.72, 0.5)), mane: g.mat(tones("#f2821e", "#6a1430", "#ffe890", 0.8, 0.62)), coat, arm: coat, hand: glove, top: g.mat(tones("#3a2c40", "#0e0818", "#b098c8", 0.8, 0.4)),
      leg: g.mat(tones("#34304a", "#0a0818", "#9a90c8", 0.8, 0.42)), shin: boot, shoe: boot, lining: g.mat(tones("#a82434", "#3a0828", "#ff8a70", 0.8, 0.45)), red: g.mat(tones("#ea3038", "#5a0a30", "#ffb48c", 0.78, 0.5)), felt: g.mat(tones("#553036", "#160a1c", "#ffc088", 0.8, 0.5)),
    };
  },
  stance: { px: -1.6, lean: -0.07, hx: 0.6, ax: -3, ay: 10, bx: -3.4, by: 7, bb: -1, fx: -4.6, gx: 8, ga: -0.12, wk: 1, wa: 1.5 },
  back: (c) => {
    const { M, p, N, P, g } = c, s = Math.max(0, p.cloth), n = Math.max(0, -p.cloth), X = Math.round(P[0]), nx = Math.round(N[0]), ny = Math.round(N[1]), lie = 1 - 0.5 * lying(c);
    // the tail curls up beside the coat
    g.begin(0.4); chain(c, X - 4, P[1] + 3, Math.PI * 0.88, 10, 2.6 * lie, 1.6, 1.3, (i) => (i >= 8 ? M.cream : M.mane), (a) => 0.2 + 0.26 * Math.sin(p.tail * 1.1 + a * 3.4) + a * 0.16);
    // the scarf: two ends, one above the other
    for (const k of [1, 0]) { g.begin(0.7 + k * 0.05); const e = ribbon(c, nx - 3, ny + 1, Math.PI * (1.07 - k * 0.2) + Math.min(2, s) * 0.05, 7 - k, 3.4 * lie, 1.6, 2.2 - k * 0.5, M.red, (i) => 0.34 * Math.sin(p.tail + p.t * LOOP - i * 1.15 + k * 1.6)); burn(c, e[0], e[e.length - 1], 5); }
    // inside of the duster behind the legs
    g.begin(1);
    poly(c, [[nx - 4, ny + 3], [nx + 4, ny + 3], [X + 5, P[1]], [X + 16 - s * 5 + n * 3, -4 - s * 1.5 - n], [X - (17 + s * 5 + n * 2) * lie, -4 - s * 4 - n], [X - 5, P[1]]], M.lining, -1);
  },
  leg: (c, side) => {
    // tight dark trousers in tall boots, a light edge at the top of the boot
    const { g, M, p } = c, a = side ? c.LB : c.LA, k = side ? c.KB : c.KA, f = side ? c.FB : c.FA, t = side ? p.ga : p.fa, q = (x: number, y: number): Pt => [f[0] + x * Math.cos(t) - y * Math.sin(t), f[1] + 1.6 - Math.max(0, Math.sin(t)) * 5 + x * Math.sin(t) + y * Math.cos(t)];
    calm(c, a, k, f, 2.2, 1.9, 1.8, M.leg, 1, M.shoe); g.limb(k[0], k[1], k[0] + (f[0] - k[0]) * 0.18, k[1] + (f[1] - k[1]) * 0.18, 2.6, 2.4, M.shoe, 0.5);
    poly(c, via(q, -2.4, -4, 2, -4, 5.6, -2, 6, 0, -2.4, 0), M.shoe); poly(c, via(q, 2, -3.4, 5.6, -2, 5.6, -1, 2, -2), M.shoe, 1);
    return true;
  },
  torso: (c) => {
    const { g, M, N, P, p } = c, s = Math.max(0, p.cloth), n = Math.max(0, -p.cloth), X = Math.round(P[0]), Y = Math.round(P[1]), nx = Math.round(N[0]), ny = Math.round(N[1]), w = Math.sin(p.t * LOOP) * 0.7, lie = 1 - 0.4 * lying(c);
    // belt and buckle
    g.begin(3.3); poly(c, [[X - 4, Y - 2], [X + 5, Y - 1], [X + 5, Y + 1], [X - 4, Y]], M.belt); g.rect(X + 1, Y - 2, 3, 3, { mat: M.gold }); g.px(X + 2, Y - 1, { tone: -0.5 });
    // the duster: far front, near front swept back behind the holster
    const hl = X - (19 + s * 5 + n * 2) * lie + w, hy = -3 - s * 4 - n, hr = X + 18 - s * 5.6 + n * 2 + w * 0.6, ry = -3 - s * 1.5 - n;
    g.begin(3.6);
    poly(c, [[nx + 3, ny + 1], [nx + 4, ny + 2], [X + 4, Y - 4], [hr, ry - 1], [hr - 3, ry + 1], [hr - 8, ry], [X + 4, Y], [nx + 3, ny + 7]], M.coat, -1);
    poly(c, [[X + 4, Y - 2], [X + 5, Y - 2], [hr - 7, ry], [hr - 8, ry]], M.coat, 2);
    g.begin(3.7);
    poly(c, [[nx - 5, ny + 2], [nx - 3, ny], [nx, ny + 1], [X - 1, Y - 4], [X - 3, Y + 3], [hl + 11, hy + 1], [hl + 6, hy], [hl + 3, hy + 1], [hl, hy - 1], [X - 5, Y - 4]], M.coat);
    poly(c, [[X - 4, Y - 1], [X - 3, Y + 3], [hl + 11, hy + 1], [hl + 8, hy]], M.coat, -1);
    poly(c, [[X - 5, Y], [hl + 5, hy], [hl + 2, hy + 1]], M.coat, -1);
    poly(c, [[nx, ny + 1], [X - 1, Y - 4], [X - 2, Y - 4], [nx - 1, ny + 1]], M.coat, 2);
    burn(c, [X - 5, Y - 4], [hl + 5, hy], 8);
    // holster on the near hip, the grip sticks out of it while the hand is free
    g.begin(4); poly(c, [[X - 4, Y - 1], [X, Y], [X - 1, Y + 8], [X - 4, Y + 7]], M.belt); g.px(X - 3, Y + 1, { mat: M.gold });
    if (p.wk > 0.5) { poly(c, [[X - 5, Y - 4], [X - 2, Y - 4], [X - 1, Y], [X - 3, Y]], M.wood, 1); g.px(X - 2, Y - 1, { mat: M.steel }); g.px(X - 1, Y - 1, { mat: M.steel }); }
    // collar and the scarf round the neck
    g.begin(4.2); poly(c, [[nx - 6, ny - 2], [nx - 3, ny - 1], [nx - 2, ny + 4], [nx - 5, ny + 3]], M.coat, 1);
    g.begin(4.4); poly(c, [[nx - 5, ny - 3], [nx + 5, ny - 3], [nx + 6, ny], [nx + 3, ny + 3], [nx - 2, ny + 3], [nx - 5, ny]], M.red); poly(c, [[nx - 4, ny], [nx + 5, ny - 1], [nx + 3, ny + 3], [nx - 1, ny + 3]], M.red, -1);
  },
  sleeve: (c, side) => {
    const { g, M } = c, s = side ? c.SB : c.SA, e = side ? c.EB : c.EA, h = side ? c.HB : c.HA, q = (t: number): Pt => [e[0] + (h[0] - e[0]) * t, e[1] + (h[1] - e[1]) * t];
    calm(c, s, e, h, 2.2, 2, 2.4, M.coat, 0.66); const a = q(0.7), b = q(0.86); g.limb(a[0], a[1], b[0], b[1], 2.5, 2.4, M.lining, 0.5);
  },
  head: (c) => {
    const { g, p, M } = c, h = headAt(c), e = p.ear, sw = Math.max(-1.5, Math.min(2.4, p.cloth)), L = c.look, lit = L && L.rank >= 2;
    // hair at the nape and over the skull
    g.begin(4.6); poly(c, via(h, -6, -8, -2, -11, 4, -11, 8, -7, 0, 0, -3, 5, -5 - sw * 0.6, 8, -5 - sw * 0.6, 5, -9 - sw, 4, -7, 0), M.mane); poly(c, via(h, -4, 0, -6, 4, -4.6 - sw * 0.6, 7, -3, 5), M.mane, -1);
    burn(c, h(-4, 0), h(-8 - sw, 6), 5);
    // face: narrow, chin like a blade; the hat keeps the upper half in its shade
    g.begin(5); poly(c, via(h, -5, -7, 7, -7, 7, 1, 6, 4, 3, 8, 1, 8, -3, 4, -5, 0), M.flesh);
    poly(c, via(h, -5, -7, 7, -7, 7, -3, -5, -2), M.flesh, -2); poly(c, via(h, -5, 0, -3, 2, 0, 6, 3, 8, 1, 8, -3, 4), M.flesh, -1);
    const o = h(0, 0), key = { L: { em: "#1a0c20" }, g: { em: lit ? L.cols[2] : GREEN }, G: { em: lit ? L.cols[1] : LIME }, k: { em: "#142008" }, m: { em: "#6a1c34" }, t: { em: "#ffffff" }, n: { em: "#e0607a" }, r: { em: "#c03a50" }, s: { em: "#d87a4a" } };
    const put = (dx: number, dy: number, rows: string[]) => g.stamp(Math.round(o[0]) + dx, Math.round(o[1]) + dy, rows, key), mood = p.eye === 2 ? 2 : p.blink > 0.5 ? 3 : p.eye === 3 ? 4 : p.eye;
    // sly eyes: a heavy lid falling to the nose, all iris, a slit
    put(-3, -3, [["LLLL.", "LGgkL", ".Ggk."], ["LL...", "LLLL.", ".GgkL", "..g.."], ["LL...", "..LL.", "LL..."], ["", "LLLL.", "...L."], ["", ".LL..", "L..L."]][mood]);
    put(3, -3, [[".LLL", "LGkg", ".Gkg"], ["...L", ".LLL", "LGkg", "..g."], ["..LL", "LL..", "..LL"], ["", ".LLL", "L..."], ["", ".LL.", "L..L"]][mood]);
    if (L) for (const x of [-1, 5]) g.lights.push({ x: o[0] + x, y: o[1] - 1, z: 8, c: L.cols[1], p: 0.07 * L.rank, r: 7 });
    put(3, 1, ["n"]); put(-3, 1, ["ss"]); put(-2, 3, ["s"]);
    if (p.mo > 0.4) put(-1, 3, ["m....m", "mtrrtm", ".mrrm."]); else put(-1, 3, ["m....m", ".mmmm.", ".t...."]);
    // sideburn, and the one lock that never stays under the hat
    g.begin(5.4); poly(c, via(h, -7, -7, -4, -7, -4, -2, -5, 4, -7, 1), M.mane, -1); poly(c, via(h, 6, -7, 8, -6, 9.6 - sw * 0.4, -1, 7.4 - sw * 0.6, 4, 6.6, -1), M.mane, 1);
    g.begin(5.8); poly(c, via(h, 7, -7, 12, -7, 12 - e, -17), M.mane, -1); poly(c, via(h, 9, -7, 11, -7, 11.4 - e, -13), M.pink, -1);
    // when he falls the hat turns over and comes to rest on his face
    const k = Math.max(0, Math.min(1, (Math.abs(p.rot) - 0.2) / 1.2));
    if (!k) hat(c, h);
    const f = 5 * lying(c); g.begin(6.9); poly(c, via(h, -11 + f, -7, -5, -7, -5, -12, -10 - e + f, -19), M.mane); poly(c, via(h, -9.6 + f, -8, -6.4, -8, -6.4, -11, -9.4 - e + f, -15), M.pink);
    if (k) { const a = p.tilt + (Math.PI / 2 - p.tilt) * k, co = Math.cos(a), si = Math.sin(a), q = h(2, k * 2), up = Math.sin(k * Math.PI) * 9; hat(c, (x, y) => [q[0] + x * co - y * si + up, q[1] + x * si + y * co - up * 0.4]); }
  },
  nearHand: (c) => (c.p.wk > 0.5 ? false : CAT0.nearHand!(c)),
  attack: { n: 8, at: (i): HPose => { const a = CAT0.attack.at(i); return { px: -1, ...a, wk: 0, fx: -7, gx: 7.6, py: 1.4 }; } },
  idle2: { n: 9, at: (i): HPose => ({ ...CAT0.idle2!.at(i), wk: i === 0 || i === 8 ? 1 : 0 }) },
  // gathers over the gun, then stands in the light: gun to the sky, the other hand on the brim
  ult: (i): HPose => (i < 3 ? { wk: 0, wa: 0.6 } : { wk: 0, ax: 9.8, ay: -1.6, ab: 1, wa: -0.55, bx: 3.4, by: -9, bb: -1 }),
  motion: {
    run: (i, p) => ({ lean: 0.04, wk: 0, hx: 0.6, cloth: p.cloth + 0.5, fx: p.fx * 1.6, gx: p.gx * 1.6, fy: p.fy * 1.4, gy: p.gy * 1.4 }),
    dash: () => ({ bx: 4.6, by: -7.4, bb: -1, wk: 0, wa: 2.7 }),
    // the wide brim needs room when he lies: the whole body slides a little towards the feet and up
    die: (i, p) => { const k = [0, 0, 0, 0.2, 0.7, 1, 1, 1, 1][i], x = 3 * k; return { px: p.px + x, fx: p.fx + x, gx: p.gx + x, py: p.py + 6 * k, fy: p.fy - 6 * k, gy: p.gy - 6 * k }; },
    victory: (i, p) => { const up = p.mo; return { wk: 0, ax: -7 * up, ay: 8 - 15 * up, ab: 1, wa: -1.5 - up * 0.3, bx: 3.4, by: 7 - 15 * up, bb: -1 }; },
  },
  // Awakened: two more tails with a fire on each tip; the fires go out when he falls.
  wake: (c) => {
    const { M, p, look, P } = c, L = look!;
    for (const [a0, cu, n] of [[1.1, 0.1, 11], [0.95, 0.07, 11]]) { c.g.begin(0.3); const a = chain(c, P[0] - 4, P[1] + 1, Math.PI * a0, n, 2.8 * (1 - 0.7 * lying(c)), 1.8, 1.1, (i) => (i >= n - 3 ? M.cream : M.mane), (u) => cu + 0.12 * Math.sin(p.tail * 0.8 + u * 3.2) + u * 0.12), q = a[a.length - 1]; if (lying(c) < 0.8) flame(c, q[0], q[1] + 1, 2.4, p.t, L.cols); }
  },
};

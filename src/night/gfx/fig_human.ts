// Nightshade, the assassin: the thinnest of the twelve, one low line from the back heel to the front knee. A hood drawn
// out to a sharp peak, a white lock falling out of it, a mask up to the eyes, two scarf ends as long as she is.
import { type Hero, type Ctx, type HPose, type Pt, TAU, glow, alpha, band, clamp } from "./hero";
import { HUMAN as HUMAN0 } from "./hero_human";

const cel = (line: string, shade: string, base: string, light: string) => [line, shade, shade, base, base, light];
/**
 * A scarf end: a broad ribbon streaming back from the neck in one slow wave, its underside dark, slit at the tip. It is laid
 * out in the world, not on the body: when she falls it flutters up after her and comes to rest on the ground.
 */
function ribbon(c: Ctx, x: number, y: number, len: number, rise: number, ph: number, mat: number) {
  const { g, p } = c, wave = (p.t / 8) * TAU, fly = clamp(p.cloth, -1.5, 2.4), L = c.look && c.look.rank >= 2 ? c.look : null, co = Math.cos(p.rot), si = Math.sin(p.rot), lie = Math.abs(si), X0 = x * co - y * si, Y0 = x * si + y * co;
  const end = Math.min(Math.floor(X0 + (c.look && c.look.rank > 2 ? 32 : 39)), Math.round(len * (fly < 0 ? 1 + fly * 0.3 : 1) * (1 - lie * 0.32))); // never past the edge of the picture, nor of the shadows behind her
  const st = p.rot ? 0.5 : 1; // tipped over it is laid denser, so no holes open
  for (let k = 0; k <= end; k += st) {
    const u = k / end, at = (v: number) => v * len * (rise - fly * 0.05 + (fly < 0 ? -fly * 0.35 : 0) - lie * 0.3) + Math.sin(ph + wave - v * 5.4) * (0.6 + v * 3.6) * (1 - lie * 0.5), cy = Math.min(lie > 0.9 ? 3 : -2.5, Y0 + at(u)), up = at(u + 0.05) - at(u) < 0, w = 1.2 + Math.sin(Math.min(1, u * 1.15) * Math.PI) * 0.9 + u * 0.5, tip = Math.max(0, k - end + 5), y0 = Math.round(cy - w), y1 = Math.round(cy + w);
    for (let q = y0; q <= y1; q += st) {
      if (tip && Math.abs(q - cy) < tip * 0.5) continue; // the slit
      const X = X0 - k, bx = X * co + q * si, by = q * co - X * si;
      g.px(bx, by, { make: true, mat, tone: st < 1 ? 0 : (up ? 0 : -0.3) + (q === y0 && up ? 0.3 : q === y1 ? -0.3 : 0) });
      if (L && u > 0.3) { const f = (u - 0.3) / 0.7; g.px(bx, by, { own: true, em: alpha(f > 0.75 ? L.cols[0] : f > 0.35 ? L.cols[1] : L.cols[2], 0.3 + f * 0.65) }); }
    }
  }
}
// One stride: where a foot is at u (0..1), long and flat.
function stride(u: number, s: number, lift: number): [number, number, number] {
  u = ((u % 1) + 1) % 1;
  if (u < 0.42) { const k = u / 0.42; return [s * (1 - 2 * k), 0, k > 0.7 ? (k - 0.7) * 3 : -0.2]; }
  const k = (u - 0.42) / 0.58; return [-s + 2 * s * k * k * (3 - 2 * k), lift * Math.sin(Math.PI * k), 1 - 1.3 * k];
}

export const HUMAN: Hero = {
  ...HUMAN0,
  build: { leg: 20, torso: 11.4, hip: 2.8, chest: 3.5, arm: 13.4, armR: 1.5, legR: 1.75, hrx: 7, hry: 6.7, neck: 5.4, shW: 3.4, hipW: 1.4, foot: 3.4, head: 1 },
  mats: (g) => {
    const m = HUMAN0.mats(g), calm = (n: number) => (g.soften(n, 0.75), n), suit = g.mat(cel("#0a0820", "#2c2a5e", "#4a4892", "#8e8cde")), wrap = g.mat(cel("#2a2648", "#7a76a4", "#b4b0d4", "#eeeaff"));
    return { ...m, hood: g.mat(cel("#0c0a26", "#322c74", "#5048a8", "#a49cff")), hair: g.mat(cel("#4a4488", "#aaa4dc", "#f2f0ff", "#ffffff")), skin: g.mat(cel("#5a2c50", "#c08898", "#f6cdb8", "#fff0e2")), scarf: g.mat(cel("#30086a", "#7a1fd0", "#b34cff", "#f0b4ff")), mask: g.mat(cel("#0a0820", "#241e4a", "#362e6a", "#5c52a8")), void: g.mat(cel("#08061a", "#0e0a24", "#120e2c", "#1c163e")), top: calm(suit), arm: suit, fore: wrap, leg: suit, hips: suit, shin: wrap, shoe: g.mat(cel("#0a0820", "#1c1838", "#2c2654", "#5a5498")) };
  },
  stance: { ax: -9, ay: 5, ab: -1, wa: 2.6, bx: 9.4, by: 1.6, bb: 1, wb: -0.3, lean: 0.52, px: -3, py: 7, fx: -19.6, fy: 1.2, fa: 0.6, gx: 10, hx: 2.4, hy: 1.4 },
  back: (c) => { const { g, N, M } = c; g.begin(0.7); ribbon(c, N[0] - 1, N[1] + 0.6, 35, 0.12, 0.7, M.scarf); g.begin(1); ribbon(c, N[0] - 1, N[1] - 0.6, 39, -0.58, 0, M.scarf); },
  torso: (c) => {
    const { g, M, N } = c;
    band(c, 1.8, M.leather, 1.2, 0.2); const bk = c.tp(1.4, 1.8); g.rect(bk[0] - 1, bk[1] - 1, 2, 2, { mat: M.gold });
    // the short tail of the tunic over the hip
    g.begin(3.4); const h = c.tp(-2, 1); g.limb(h[0], h[1], h[0] - 3.6 - Math.max(0, c.p.cloth), h[1] + 5.4, 2.6, 1.2, M.hood);
    g.begin(4.2); g.blob(N[0] + 0.6, N[1] + 0.4, 4.8, 2.6, M.scarf, 0.3);
  },
  sleeve: () => {},
  head: (c) => {
    const { g, p, M, H, hp } = c, tilt = p.tilt, w = clamp(p.cloth, -1.5, 2) * 1.6 + p.tail * 0.5, o = hp(3, 0.8), X = Math.round(o[0]), Y = Math.round(o[1]);
    // the hood: a drop drawn out to a peak behind, a short beak over the brow
    g.begin(5);
    const lie = Math.abs(Math.sin(p.rot)), a = hp(-4, -4), b = hp((-10 - w * 0.4) * (1 - lie * 0.6), -9.4 + Math.max(0, w) * 0.7), e = hp((-17 - w) * (1 - lie * 0.9), -14 + Math.max(0, w) * 1.6 - lie * 5);
    g.limb(a[0], a[1], b[0], b[1], 7, 3.4, M.hood); g.limb(b[0], b[1], e[0], e[1], 3.4, 0.4, M.hood);
    g.blob(H[0], H[1], 8.4, 8.2, M.hood, tilt);
    g.slab([hp(-1, -8), hp(7, -7), hp(12, -1.6), hp(6, -2)], M.hood, 1.6);
    // the opening: a bright lining, the dark, a strip of face, the mask
    g.begin(5.2); const f = hp(3, 1.8); g.blob(f[0], f[1], 7.2, 6.8, M.scarf, tilt);
    g.begin(5.3); g.blob(f[0] + 0.8, f[1] + 0.4, 6.4, 6, M.skin, tilt);
    for (let y = 2.6; y <= 9; y += 0.5) for (let x = -5; x <= 11; x += 0.5) { const q = hp(x, y); g.px(q[0], q[1], { mat: M.mask, own: true }); }
    for (let x = -4; x <= 10; x += 0.5) { for (const y of [-5, -4, -3.4]) { const q = hp(x, y); g.px(q[0], q[1], { mat: M.void, own: true }); } }
    const br = hp(8, 3.4); g.line(br[0], br[1], br[0] - 1, br[1] + 3, { mat: M.mask, tone: 0.3, own: true });
    const L = c.look, iris = L ? L.cols[1] : "#b04cff", key = { L: { em: "#150c2a" }, v: { em: iris }, V: { em: L ? L.cols[0] : "#f4d8ff" } };
    const eye = p.eye === 2 ? [["LL...", "..LLL", "LL..."], ["..LL", "LL..", "..LL"]] : p.blink > 0.5 ? [[".....", ".....", "LLLLL"], ["....", "....", "LLLL"]] : p.eye === 3 ? [[".....", ".LLL.", "L...L"], ["....", ".LL.", "L..L"]] : [["LL...", ".LLLL", ".vVvL", "..vv."], ["...L", "LLL.", "LVv.", ".vv."]];
    g.stamp(X - 3, Y - 2, eye[0], key); g.stamp(X + 4, Y - 2, eye[1], key);
    if (p.blink < 0.5 && p.eye < 2) { glow(c, X - 1, Y - 1, 2, iris, 0.3 + (L ? L.rank * 0.1 : 0), 7); glow(c, X + 5, Y - 1, 2, iris, 0.25, 7); }
    // the white lock
    g.begin(5.8); const l = [hp(3.4, -5.4), hp(-2, -3.6), hp(-5 - w * 0.3, 2), hp(-4.4 - w * 0.9, 9.6)], r = [1.4, 2.2, 2, 0.4];
    for (let i = 0; i < 3; i++) g.limb(l[i][0], l[i][1], l[i + 1][0], l[i + 1][1], r[i], r[i + 1], M.hair);
  },
  motion: {
    // low and long, arms trailing: the ground flies by under her chin
    run: (i) => { const u = i / 8, n = stride(u, 14, 8), f = stride(u + 0.5, 14, 8), b = Math.cos(u * 2 * TAU + 0.5); return { fx: n[0], fy: n[1] + (n[2] > 0.5 ? 1 : 0), fa: n[2], gx: f[0], gy: f[1] + (f[2] > 0.5 ? 1 : 0), ga: f[2], py: 8 + b, px: -3, lean: 0.74, hx: 3, hy: 2.4 + b * 0.4, ax: -10, ay: 2.4 + b * 0.5, ab: -1, wa: 2.7, bx: -9, by: 4 - b * 0.5, bb: -1, wb: 2.6, cloth: 1.6 + 0.2 * b, tail: 0 }; },
    stop: (i) => { const k = [1, 0.7, 0.35, 0.1][i], e = 1 - k; return { py: 8 + 2 * k, px: -3 - 2 * k, lean: 0.42 - 0.5 * k, fx: -18 + 6 * k, fy: 1.2 * e, fa: 0.6 * e, gx: 8 + 6 * k, gy: 0, ga: -0.35 * k, ax: -9 + 2 * k, ay: 5 - 5 * k, bx: 8.6 + 1.6 * k, by: 2.6 - 4 * k, hx: 1.6 + k, hy: 1, cloth: [-1.4, -1, -0.4, 0.2][i] }; },
    // an arrow: one flat line from the knife to the heels
    dash: (i) => ({ air: 2 + (i % 2) * 0.6, py: 8, px: 1, lean: 1.12, fx: -18, fy: 6 + (i % 2), fa: 1.2, gx: -13, gy: 2 + (i % 2) * 1.5, ga: 1.1, ax: -9, ay: 1, ab: -1, wa: 3, bx: 10, by: 1 - (i % 2), wb: 0.1, hx: 3.4, hy: 3, cloth: 2.2, tail: 0 }),
    hurt: (i, p) => ({ py: 6 + p.py, fx: p.fx - 7, gx: p.gx + 5, bx: p.bx + 6, wa: 2, wb: -1 }),
    die: (i, p) => ({ air: p.air + 5 * Math.sin(Math.min(1.57, -p.rot)), py: [7, 8, 9, 7, 5, 4, 4, 4, 4][i], fx: p.fx - 5 + Math.min(5, i), gx: p.gx + 4, wa: 1.2, wb: -1.4 }),
    ult: (i, p): HPose => { if (i < 3 || i === 9) return { py: i === 9 ? 8 : 9 + p.py * 0.6, lean: 0.4, fx: -18, fy: 1.2, fa: 0.6, gx: 9, wa: 2.2, wb: -0.6 }; return { py: 1, lean: -0.06, fx: -5, fy: 2.4, fa: 1, gx: 5, gy: 5, ga: 0.9, ax: -9, ay: -4, ab: 1, wa: -2.4, bx: 9, by: -5, bb: -1, wb: -0.7, cloth: 0.8 }; },
    // a leap with the knees drawn up, and down again on one knee
    victory: (i, p) => ({ air: p.air * 1.3, py: p.air > 0 ? 4 : [8, 11, 0, 0, 0, 0, 11, 8][i], lean: p.air > 0 ? 0.1 : 0.4, fx: p.air > 0 ? -8 : -17, fy: p.air > 0 ? 4 : 1.2, gx: 7, gy: p.air > 0 ? 5 : 0, ax: -8, ay: 4 - 9 * p.mo, ab: 1, wa: -1.9, bx: 8.6, by: 2.6 - 4 * p.mo, wb: -0.8 }),
  },
  // Arms cross over the chest, the body coils, then both snap open and a knife leaves each hand.
  attack: {
    n: 8,
    at: (i): HPose => { const K: HPose[] = [
      { ax: 8, ay: 3.4, ab: 1, wa: -2.3, bx: -6, by: 3.4, wb: -0.9, py: 9, lean: 0.3, eye: 1, fx: -14, gx: 7 },
      { ax: 8.6, ay: 2.6, ab: 1, wa: -2.4, bx: -7, by: 3, wb: -0.8, py: 11, lean: 0.36, eye: 1, hy: 1.6, fl: 1, fx: -12, gx: 7, px: -4 },
      { ax: 10.6, ay: 0.6, ab: 1, wa: 0, bx: -10, by: 0.6, bb: -1, wb: Math.PI, py: 8, lean: 0.34, px: -2, eye: 1, e: 0.18, fx: -19, gx: 11, cloth: -0.8, tail: 2 },
      { ax: 10.6, ay: 0.4, ab: 1, wa: 0, bx: -10.4, by: 0.4, bb: -1, wb: Math.PI, py: 8.6, lean: 0.32, px: -2, eye: 1, e: 0.52, fx: -19.4, gx: 11.4, cloth: -1, tail: 1 },
      { ax: 10.4, ay: 1, ab: 1, wa: 0.1, bx: -9.6, by: 1.4, bb: -1, wb: 3, py: 8.4, lean: 0.3, px: -2.4, eye: 1, e: 0.86, fx: -19, gx: 11, cloth: -0.4 },
      { ax: 5, ay: 6, ab: 1, wa: 0.4, bx: -1, by: 6, wb: 1.6, lean: 0.34, e: 1, fx: -18.4, gx: 9.6 },
      { ax: -4, ay: 7.4, wa: 1.6, bx: 5.6, by: 4.6, wb: 0.2, fl: 1 },
      { ax: -8, ay: 5.6, wa: 2.4 },
    ]; return { ...K[i], t: i }; },
  },
  // Straightens up, flips the knife end over end and catches it without looking.
  idle2: {
    n: 9,
    at: (i): HPose => { const k = i / 8, s = Math.sin(k * Math.PI); return { py: 8 - 3 * s, lean: 0.42 - 0.24 * s, ax: -9 + 17 * s, ay: 5 - 3.6 * s, ab: s > 0.3 ? 1 : -1, wa: 2.6 - (i > 0 && i < 8 ? k * TAU * 2 : 0), bx: 8.6 - 9 * s, by: 2.6 + 4 * s, hx: 1.6 - 1.4 * s, tilt: -0.1 * s, fl: i === 7 ? 1 : 0, t: i }; },
  },
  // Awakened: her shadow steps out from behind her, twice.
  echo: [-7, -12],
};

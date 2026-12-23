// The wardrobe of the open world: tops, trousers, shoes, what goes round the neck. Clothes are wrapped round the body by
// angle and height (gfx/walker_rig), so a zip, a print or an open coat is drawn once and is right from every side. A jacket
// is a second skin over a shirt with a real gap in front, the skirt of a coat is a shell one can look into.
import type { Tex, V3 } from "./walker_rig";
import { type Ctx, add, arm, belt, chain, clamp, cuff, facing, leg, lerp, onBody, shoe } from "./walker_parts";

/** One layer over the trunk from height b0 to b1. X in the texture is the sideways distance from the middle of the chest, back: seen from behind. */
type Cloth = (X: number, b: number, back: boolean, a: number) => number;
function layer(c: Ctx, mat: number, grow: number, b0: number, b1: number, lift: number, tex?: (s: { tn: number; em: number }) => Cloth) {
  const { g, B } = c, f = tex?.(g.sf), T = B.torso;
  g.begin(lift);
  g.lathe(c.tp(0, b0, 0), c.tp(0, b1, 0), (b) => { const q = c.prof(b + b0); return q[0] > 0 ? [q[0] + grow, q[1] + grow] : q; }, c.yaw, c.yawTop, mat, f && ((a, y) => { const b = y + b0; return f(Math.sin(a) * 5 * B.w, b, Math.abs(a) > Math.PI / 2, a); }), b1 >= T ? 1.1 : 0);
}
type Sleeve = { up?: number; fore?: number; r?: number; rf?: number; tex?: (a: number, t: number) => number; cuff?: number; at?: number };
function sleeves(c: Ctx, o: Sleeve = {}) {
  const { M, B } = c, r = B.armR + (o.r ?? 0.35), rf = B.armR + (o.rf ?? o.r ?? 0.35) - 0.1;
  for (const s of [0, 1]) {
    arm(c, s, o.up ?? M.top, o.fore ?? o.up ?? M.top, r, o.tex, rf);
    if (o.cuff) cuff(c, s ? c.EB : c.EA, s ? c.HB : c.HA, (o.at ?? 0.8) - 0.12, o.at ?? 0.8, rf + 0.3, o.cuff, 0.45);
  }
}
const bareArms = (c: Ctx) => sleeves(c, { up: c.M.skin, r: -0.05, rf: -0.15 });
/** A stand-up collar: a ring round the neck, open in front by `gap`. */
function collar(c: Ctx, mat: number, o: { h?: number; r?: number; gap?: number; y?: number; lining?: number } = {}) {
  const { g, B } = c, T = B.torso, r = o.r ?? 3.5, h = o.h ?? 2.2, y = T - 0.6 + (o.y ?? 0);
  g.begin(0.9); g.shell(c.tp(0, y + h, -0.3), c.tp(0, y - 0.4, 0), r + 0.5, r * 0.86 + 0.4, r + 0.9, r * 0.9 + 0.5, c.yawTop, mat, o.lining ?? mat, { has: (a) => Math.abs(a) > (o.gap ?? 0.5), folds: 0, fold: 0, wave: 0 });
}
/** The skirt of a coat, from the waist to `len` pixels below it, blown by the run. */
export function skirt(c: Ctx, mat: number, inside: number, len: number, o: { b?: number; w?: number; open?: number; flare?: number; folds?: number; tex?: Tex; slit?: number; grow?: number; wave?: number } = {}) {
  const { g, p, w } = c, b = o.b ?? 1.4, q = c.prof(Math.max(0, b)), gr = o.grow ?? 0.7, top = c.tp(0, b, 0), sit = p.seat, L = sit ? Math.min(len, 6.5) : Math.min(len, -top[1] - 1.6), fl = o.flare ?? 2, open = o.open ?? 0, sl = o.slit ?? 0;
  const fw = c.dir(0, 0, sit ? 5.5 : 0), k = L / 12;
  g.begin(0.35);
  g.shell(top, [top[0] + w[0] * 3.3 * k + fw[0], top[1] + L + w[1] * 1.9 * k, top[2] + w[2] * 3.3 * k + fw[2]], q[0] + gr, q[1] + gr, q[0] + gr + fl, q[1] + gr + fl * 0.9, c.yaw, mat, inside,
    { has: open || sl ? (a, t) => { const A = Math.abs(a); return A > open * (0.55 + t * 0.75) && !(sl && t > 0.15 && Math.abs(A - Math.PI / 2) < sl * t); } : undefined, folds: o.folds ?? 6, fold: 0.5, phase: p.t * 0.785, wave: o.wave ?? 0.5, tex: o.tex });
}
/** A strap over the trunk from one place on it to another. */
export function strap(c: Ctx, a0: number, b0: number, a1: number, b1: number, mat: number, r = 0.75, stud?: number) {
  const { g } = c, n = 7; g.begin(0.8); let v = onBody(c, a0, b0, 0.3), f0 = facing(c, a0);
  for (let i = 1; i <= n; i++) { const t = i / n, a = a0 + (a1 - a0) * t, q = onBody(c, a, b0 + (b1 - b0) * t, 0.3), f = facing(c, a); if (f > -0.15 && f0 > -0.15) { g.limb(v, q, r, r, mat, undefined, 0.6); if (stud && i === Math.round(n * 0.45)) { const s = g.at(q); g.px(s[0], s[1], q[2] + 3, { mat: stud }); g.px(s[0] - 1, s[1], q[2] + 3, { mat: stud }); } } v = q; f0 = f; }
}
const dotOn = (c: Ctx, a: number, b: number, k: { mat?: number; em?: string; tone?: number }, out = 1) => { if (facing(c, a) > 0.15) { const q = onBody(c, a, b, out); c.g.dot([q[0], q[1], q[2] + 1.5], k); } };
/** The hood lying on the shoulders. */
function hoodDown(c: Ctx, mat: number, lining: number) {
  const { g, B } = c, T = B.torso; g.begin(0.7);
  g.ball(c.tp(0, T - 0.2, -3.1), 4.7, 3.2, 2.6, mat); g.limb(c.tp(-3.9, T + 0.2, -1.2), c.tp(-1.5, T - 1.8, 3.4), 1.7, 1, mat); g.limb(c.tp(3.9, T + 0.2, -1.2), c.tp(1.5, T - 1.8, 3.4), 1.7, 1, mat);
  g.begin(0.8); g.ball(c.tp(0, T + 1.6, -2), 3.4, 1.3, 2, lining);
}

type Item = { name: string; paint: (c: Ctx) => void };
const RIB = (s: { tn: number }, X: number) => { s.tn = Math.sin(X * 4.2) > 0.2 ? -0.12 : 0.02; };

export const TOPS: Record<string, Item> = {
  hoodie: { name: "Hoodie", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.top, 0.6, -1.4, T, 0.2, (s) => (X, b, back) => {
      if (b < 0.2) { RIB(s, X); return M.topd; }
      if (back) return 0;
      const ax = Math.abs(X); if (ax < 3.4 && b < 4.4 && b > 0.6) { s.tn = b > 3.4 || ax > 3.4 - Math.max(0, b - 1.6) * 0.5 ? -0.24 : 0.05; }
      return ax > 1 && ax < 2 && b > T - 5.4 + (X > 0 ? 1.2 : 0) && b < T - 1.6 ? M.white : 0;
    });
    hoodDown(c, M.top, M.topd); sleeves(c, { r: 0.45, rf: 0.55, cuff: M.topd, at: 0.86 });
  } },
  bomber: { name: "Bomber", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.white, 0, -0.6, T, 0.1, (s) => (_X, b) => { s.tn = b > T - 1.4 ? -0.1 : 0; return 0; });
    layer(c, M.top, 0.85, -0.4, T, 0.2, (s) => (X, b, back) => {
      const ax = Math.abs(X); if (!back && ax < 1.5 + Math.max(0, b - 7) * 0.3) return -1;
      if (b < 1.3) { RIB(s, X); return M.accd; } if (!back && ax < 2.5 + Math.max(0, b - 7) * 0.3) return M.acc;
      if (!back && b > 3 && b < 4 && ax > 2.6 && ax < 4.4) s.tn = -0.24; return 0;
    });
    collar(c, M.accd, { h: 1.2, gap: 0.7 }); sleeves(c, { r: 0.65, rf: 0.5, cuff: M.accd, at: 0.86, tex: (_a, t) => (t > 0.34 && t < 0.52 ? M.acc : 0) });
  } },
  tux: { name: "Tux", paint: (c) => {
    const { g, M, B } = c, T = B.torso;
    layer(c, M.white, 0, 0, T, 0.1, (s) => (X, b, back) => { if (!back && Math.abs(X) < 1 && Math.floor(b * 0.62) % 2 === 0 && X < 0) s.tn = -0.3; return 0; });
    layer(c, M.top, 0.5, -1, T, 0.2, (s) => (X, b, back) => {
      if (back) { if (Math.abs(X) < 0.6 && b < 6) s.tn = -0.2; return 0; }
      const ax = Math.abs(X), v = (b - 3.6) * 0.5; if (ax < v) return -1; if (b > 4.2 && ax < v + 1.4) { s.tn = ax > v + 0.6 ? 0.14 : 0; return M.topd; }
      if (b < 3.4 && b > 1 && X > -0.6 && X < 0.6) return Math.floor(b) % 2 ? M.gold : 0; if (X > 2.2 && X < 3.8 && b > 7.2 && b < 8) return M.acc; return 0;
    });
    skirt(c, M.top, M.topd, 6, { open: 1, b: 0.4, grow: 0.4, flare: 1.2 });
    if (facing(c, 0) > 0) { const q = onBody(c, 0, T - 1, 1.2); g.begin(1.4); g.plate([[q[0] - 2.6, q[1] - 1.4, q[2]], [q[0], q[1], q[2]], [q[0] - 2.6, q[1] + 1.4, q[2]]], M.acc, 0.6); g.plate([[q[0] + 2.6, q[1] - 1.4, q[2]], [q[0], q[1], q[2]], [q[0] + 2.6, q[1] + 1.4, q[2]]], M.acc, 0.6); g.dot([q[0], q[1], q[2] + 2], { mat: M.accd, make: true }); }
    sleeves(c, { r: 0.2, cuff: M.white, at: 0.92 });
  } },
  tee: { name: "Tee", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.top, 0.55, -1.8, T, 0.2, (s) => (X, b, back) => {
      if (b > T - 1.2 && !back && Math.abs(X) < 2.6) return M.topd; if (back) return 0;
      const ax = Math.abs(X); if (ax < 2.6 && b > 4 && b < 8) { const edge = ax > 1.6 || b < 5 || b > 7; s.tn = edge ? 0 : 0.2; return edge ? M.acc : M.white; } s.tn = b < -0.8 ? -0.1 : 0; return 0;
    });
    sleeves(c, { r: 0.55, rf: -0.15, tex: (_a, t) => (t > 0.78 ? M.skin : 0) }); for (const s of [0, 1]) cuff(c, s ? c.SB : c.SA, s ? c.EB : c.EA, 0.2, 0.68, B.armR + 0.85, M.top, 0.4);
  } },
  colorblock: { name: "Windbreaker", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.top, 0.7, -1.2, T, 0.2, (s) => (X, b, back) => {
      if (!back && X > -1 && X <= 0) return b > 7 ? M.white : M.steel; const y = b - Math.abs(X) * 0.45;
      if (b < 0) { RIB(s, X); return M.topd; } return y > 5.6 ? M.acc : y > 4.6 ? M.white : 0;
    });
    collar(c, M.acc, { h: 2, gap: 0.24, lining: M.white }); sleeves(c, { r: 0.6, rf: 0.5, up: M.acc, fore: M.top, cuff: M.topd, at: 0.88, tex: (_a, t) => (t > 0.86 && t < 1.1 ? M.white : 0) });
  } },
  longcoat: { name: "Long coat", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.white, 0, -0.4, T, 0.1, (s) => (X, b, back) => { if (!back && X > -1 && X <= 0 && Math.floor(b) % 2 === 0) s.tn = -0.3; return b < 0.9 ? M.lea3 : 0; });
    layer(c, M.top, 0.8, 0, T, 0.2, (s) => (X, b, back) => {
      const ax = Math.abs(X), o = 1.3 + Math.max(0, b - 4) * 0.22; if (back) { if (ax < 0.6 && b < 7) s.tn = -0.2; return b > 1.4 && b < 2.6 ? M.topd : 0; }
      if (ax < o) return -1; if (ax < o + 0.9) return b > 5 ? M.topd : M.acc; if (b > 1.4 && b < 2.6) return M.topd; return 0;
    });
    skirt(c, M.top, M.acc, 13.4, { open: 0.5, b: 0.8, flare: 2.6, tex: (a, t, s) => (s.dz > 0 && Math.abs(Math.abs(a) - 0.5 * (0.55 + t * 0.75)) < 0.12 ? M.acc : 0) });
    collar(c, M.top, { h: 3, r: 3.9, gap: 0.9, lining: M.acc }); sleeves(c, { r: 0.45, rf: 0.6, cuff: M.acc, at: 0.8 });
    dotOn(c, 0.62, 2, { mat: M.gold }); dotOn(c, -0.62, 2, { mat: M.gold }); for (const s of [0, 1]) { const q = s ? c.SB : c.SA; c.g.dot([q[0], q[1] - 1.6, q[2] + 3], { mat: M.gold }); }
  } },
  cloak: { name: "Cloak", paint: (c) => {
    const { g, M, B, p, w } = c, T = B.torso;
    layer(c, M.topd, 0.3, -1, T, 0.1, (s) => (X, b, back) => { if (!back && Math.abs(X + (b - 5) * 0.5) < 0.8) return M.lea2; s.tn = b < -0.2 ? -0.1 : 0; return 0; }); belt(c, 1.2, M.lea2, 0.9, { buckle: M.gold });
    sleeves(c, { up: M.topd, r: 0.2, cuff: M.lea2, at: 0.86 });
    const top = c.tp(0, T + 0.2, -0.4), L = p.seat ? 13 : Math.min(21, -top[1] - 2.4); g.begin(0.8);
    g.shell(top, [top[0] + w[0] * 3, top[1] + L + w[1] * 2, top[2] + w[2] * 3], 3.6, 3, 8.2, 6.6, c.yawTop, M.top, M.accd, { has: (a, t) => Math.abs(a) > 0.32 + t * 0.34, folds: 7, fold: 0.55, phase: p.t * 0.785, wave: 0.8, bell: 0.42, tex: (a, t, s) => (s.dz > 0 && (t > 0.9 || Math.abs(a) < 0.44 + t * 0.36) ? M.acc : 0) });
    hoodDown(c, M.top, M.accd); if (facing(c, 0) > 0) { const q = onBody(c, 0, T - 1.8, 2.4); g.begin(1.6); g.ball([q[0], q[1], q[2] + 1], 1.4, 1.4, 1, M.gold); }
  } },
  kimono: { name: "Haori", paint: (c) => {
    const { g, M, B } = c, T = B.torso;
    layer(c, M.top, 0.5, -0.8, T, 0.15, (s) => (X, b, back) => {
      if (back) { if (Math.hypot(X, b - 7) < 2.1 && Math.hypot(X, b - 7) > 1) return M.acc; s.tn = Math.abs(X) < 0.5 ? -0.12 : 0; return 0; }
      const y = b - 3.4, l = -y * 0.52 + 1, r = y * 0.52 - 1; if (b > 5.6 && X > l + 0.7 && X < r - 0.7) return M.skin; if (Math.abs(X - r) < 0.9 && b > 3) return M.white; if (Math.abs(X - l) < 0.9 && b > 3) return M.white; return 0;
    });
    belt(c, 1.9, M.acc, 1.5, { tex: (_a, y, s) => { s.tn = Math.abs(y) < 0.4 ? -0.22 : 0; return 0; } }); if (facing(c, 0.5) > 0.1) { const q = onBody(c, 0.5, 1.9, 0.9); g.begin(1); g.ball(q, 1.3, 1.2, 0.8, M.accd); }
    skirt(c, M.top, M.accd, 8, { open: 0.3, b: 0.6, flare: 1.7, slit: 0.3, tex: (_a, t, s) => (s.dz > 0 && t > 0.82 ? M.acc : 0) });
    for (const s of [0, 1]) { const S = s ? c.SB : c.SA, E = s ? c.EB : c.EA, H = s ? c.HB : c.HA; g.begin(0.3); g.limb(S, E, B.armR + 0.6, B.armR + 1, M.top); g.limb(E, H, B.armR * 0.8, B.armR * 0.7, M.skin); g.begin(0.45); const m = lerp(E, H, 0.62); g.limb(E, m, B.armR + 1, B.armR + 1.9, M.top); const dn: V3 = [m[0], m[1] + 2.4, m[2] - 0.4]; g.limb(m, dn, B.armR + 0.9, B.armR + 0.3, M.top, (_a, t) => (t > 0.86 ? M.acc : 0)); }
  } },
  tech: { name: "Techwear", paint: (c) => {
    const { g, M, B, C } = c, T = B.torso, glow = C.accent;
    layer(c, M.top, 0.6, -1.4, T, 0.2, (s) => (X, b, back) => {
      const d = X + (b - 5) * 0.34; if (!back && d > -0.9 && d < 0.1) { s.em = 0; return M.accm; } if (!back && d >= 0.1 && d < 1.1) return M.topd;
      if (b < 0.4 || Math.abs(X) > 4.3) return M.topd; if (Math.abs(b - 7.6) < 0.4) s.tn = -0.2; return back && Math.abs(X) < 2 && b > 4 && b < 7 ? M.topd : 0;
    });
    strap(c, -1.1, T - 1.6, 1.3, 2.6, M.lea3, 0.8, M.steel); strap(c, 2, T - 1.4, 4.4, 2.6, M.lea3, 0.8); strap(c, 1.1, T - 1.6, 1.2, 4, M.lea3, 0.65, M.steel); belt(c, 1.2, M.ink, 0.8, { buckle: M.steel });
    for (const a of [-1.3, 1.5]) if (facing(c, a) > -0.2) { const q = onBody(c, a, 0.2, 0.7); g.begin(0.9); g.ball(q, 1.5, 1.7, 1, M.lea3); }
    collar(c, M.topd, { h: 3, r: 3.7, gap: 0.3 }); sleeves(c, { r: 0.4, rf: 0.45, cuff: M.ink, at: 0.9, tex: (a, t) => (t > 0.3 && t < 0.42 ? M.lea3 : t > 1.2 && t < 1.32 ? M.accm : t > 0.9 && t < 1.12 ? M.topd : (void a, 0)) }); void glow;
  } },
  sweater: { name: "Knit sweater", paint: (c) => {
    const { g, M, B } = c, T = B.torso;
    layer(c, M.top, 1, -2, T, 0.2, (s) => (X, b) => {
      if (b < -0.6) { RIB(s, X); return 0; } const ax = Math.abs(X);
      if (ax < 1.6) { s.tn = Math.sin(b * 2.1) * (X > 0 ? 1 : -1) > 0.2 ? 0.14 : -0.12; return 0; } if (b > 6.4 && b < 8.4) { s.tn = 0; return (Math.floor(X) + Math.floor(b)) % 2 ? M.acc : M.white; } s.tn = Math.floor(b) % 2 ? -0.06 : 0.04; return 0;
    });
    g.begin(1); g.limb(c.tp(0, T - 1.2, 0.2), c.tp(0, T + 1.2, 0.2), 3.7, 3.4, M.top, (_a, t, s) => { s.tn = t > 0.6 ? 0.08 : -0.1; return 0; });
    sleeves(c, { r: 0.75, rf: 0.8, cuff: M.topd, at: 0.84 });
  } },
  wraps: { name: "Bandages and vest", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.skin, 0, -0.6, T, 0.1, (s) => (X, b, back) => { if (b > 3.4 && b < 8.4) { s.tn = (b + X * 0.16 + 10) % 1.7 < 0.6 ? -0.2 : 0; return M.white; } if (!back && b < 3.4 && Math.abs(X) < 0.6) s.tn = -0.12; return 0; });
    layer(c, M.top, 0.7, 0.4, T - 0.4, 0.2, (s) => (X, b, back) => { const ax = Math.abs(X); if (back) return Math.abs(X) < 1.6 && b > 4 && b < 7.4 ? M.acc : 0; if (ax < 2.4 + Math.max(0, b - 6) * 0.2) return -1; s.tn = ax < 3.2 ? 0.12 : 0; return b < 1.2 ? M.topd : 0; });
    bareArms(c); for (const s of [0, 1]) { const e = s ? c.EB : c.EA, h = s ? c.HB : c.HA; c.g.begin(0.4); c.g.limb(lerp(e, h, 0.16), lerp(e, h, 0.94), B.armR + 0.15, B.armR - 0.1, M.white, (_a, t, q) => { q.tn = (t * 5) % 1 < 0.34 ? -0.2 : 0; return 0; }); if (s) cuff(c, c.SB, c.EB, 0.45, 0.62, B.armR + 0.35, M.acc); }
    belt(c, 0.8, M.accd, 1.1);
  } },
  varsity: { name: "Varsity", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.top, 0.7, -1.2, T, 0.2, (s) => (X, b, back) => {
      if (b < 0.4) { return b > -0.7 && b < 0 ? M.white : M.accd; } if (back) { const q = Math.hypot(X, b - 6.4); return q < 2.6 && q > 1.4 ? M.white : 0; }
      if (X > -0.5 && X <= 0.5) return Math.floor(b * 0.7) % 2 ? M.white : (s.tn = -0.2, 0); const x = Math.floor(X - 1.4), y = Math.floor(b - 5.4); return x >= 0 && x < 3 && y >= 0 && y < 4 && (x === 0 || y === 0 || y === 3 || (y === 1 && x === 2)) ? M.acc : 0;
    });
    collar(c, M.accd, { h: 1.1, gap: 0.5, lining: M.white }); sleeves(c, { up: M.cream, r: 0.6, rf: 0.55, cuff: M.accd, at: 0.88, tex: (_a, t) => (t > 1.62 && t < 1.72 ? M.white : 0) });
  } },
  leather: { name: "Leather jacket", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.white, 0, -1.4, T, 0.1, () => (_X, b, back) => (!back && b > 5 && b < 7.4 && Math.abs(_X) < 1.4 ? M.acc : 0));
    layer(c, M.lea, 0.8, 0.8, T, 0.2, (s) => (X, b, back) => {
      const d = X - 0.4 + (b - 5) * 0.12, o = 1.4 + Math.max(0, b - 4) * 0.34; if (back) { if (Math.abs(b - 7) < 0.35) s.tn = -0.24; return b < 1.8 ? M.topd : 0; } if (Math.abs(d) < o) return -1;
      if (Math.abs(d) < o + 0.8) return M.steel; if (b > 5.6 && Math.abs(d) < o + 2) { s.tn = 0.12; return 0; } if (b > 2.6 && b < 3.4 && X < -2.4) return M.steel; return b < 1.8 ? M.topd : 0;
    });
    belt(c, -0.4, M.ink, 0.8, { buckle: M.steel }); collar(c, M.lea, { h: 2.6, r: 3.9, gap: 1 }); sleeves(c, { up: M.lea, r: 0.4, rf: 0.35, cuff: M.topd, at: 0.92, tex: (_a, t) => (t > 1.56 && t < 1.66 ? M.steel : 0) });
    for (const s of [0, 1]) { const q = s ? c.SB : c.SA; for (const k of [-1, 1]) c.g.dot([q[0] + k, q[1] - 1.4, q[2] + 3], { mat: M.steel }); }
  } },
  puffer: { name: "Puffer vest", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.puff, 1.3, -1.2, T - 0.4, 0.25, (s) => (X, b, back) => { const u = ((b + 1.2) % 2.5) / 2.5; s.tn = u < 0.18 ? -0.3 : u > 0.62 ? 0.14 : 0; if (!back && X > -1 && X <= 0) return M.acc; return 0; });
    collar(c, M.puff, { h: 2.4, r: 3.9, gap: 0.3, lining: M.acc }); sleeves(c, { up: M.topd, r: 0.35, rf: 0.45, cuff: M.acc, at: 0.88 }); for (const s of [0, 1]) { const q = s ? c.SB : c.SA; c.g.begin(0.4); c.g.ball(add(q, [0, 0.4, 0]), B.armR + 1.1, B.armR + 0.8, B.armR + 0.8, M.puff); }
  } },
  overalls: { name: "Overalls", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.top, 0.3, -0.6, T, 0.1, (s) => (_X, b) => { s.tn = Math.floor(b * 0.8) % 2 ? 0.1 : -0.06; return Math.floor(b * 0.8) % 2 ? M.topl : 0; });
    layer(c, M.pants, 0.7, -1.6, T, 0.2, (s) => (X, b, back) => { const ax = Math.abs(X); if (b < 2.4) { if (b > 1.6) s.tn = -0.18; return 0; } if (b < 7.4 && ax < 3) { if (!back && b > 4.4 && b < 5.2 && ax < 1.6) s.tn = -0.24; if (b > 6.6) s.tn = 0.14; return 0; } return ax > 1.7 && ax < 3.1 && b >= 7.4 ? 0 : -1; });
    for (const a of [-0.55, 0.55]) dotOn(c, a, 7, { mat: M.gold }); sleeves(c, { up: M.top, r: 0.5, rf: -0.1, tex: (_a, t) => (t > 1.16 ? M.skin : 0) }); for (const s of [0, 1]) cuff(c, s ? c.EB : c.EA, s ? c.HB : c.HA, 0, 0.14, B.armR + 0.6, M.topl);
  } },
  tank: { name: "Tank top", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.skin, 0, 0, T, 0.1, (s) => (X, b, back) => { if (!back && b > T - 2.2 && b < T - 1.4 && Math.abs(X) > 0.8 && Math.abs(X) < 3) s.tn = -0.12; return 0; });
    layer(c, M.top, 0.35, -1.6, T, 0.2, (s) => (X, b, back) => { const ax = Math.abs(X), top = back ? 8.4 : 7.4; if (b > top && (ax < 1.5 || ax > 3.1)) return -1; if (b > 6.6 && ax > 4) return -1; s.tn = b > top - 0.8 || b < -0.8 ? -0.14 : 0; return !back && b > 3.4 && b < 4.6 ? M.acc : 0; });
    if (facing(c, 0) > 0.2) { dotOn(c, 0.06, 5.6, { mat: M.steel }, 1.4); dotOn(c, 0.06, 6.4, { mat: M.steel }, 1.4); } bareArms(c); cuff(c, c.EB, c.HB, 0.7, 0.9, B.armR + 0.2, M.acc);
  } },
  flannel: { name: "Flannel shirt", paint: (c) => {
    const { M, B } = c, T = B.torso, plaid = (u: number, v: number) => { const a = ((u % 3) + 3) % 3 < 1, b = ((v % 3) + 3) % 3 < 1; return a && b ? M.accd : a || b ? M.topd : 0; };
    layer(c, M.white, 0, -0.8, T, 0.1); layer(c, M.top, 0.75, -2, T, 0.2, () => (X, b, back) => (!back && Math.abs(X) < 1.6 + Math.max(0, 2 - b) * 0.3 ? -1 : plaid(X, b)));
    collar(c, M.top, { h: 1, gap: 0.7 }); sleeves(c, { r: 0.55, rf: -0.1, tex: (a, t) => (t > 1.14 ? M.skin : plaid(a * 2, t * 6)) }); for (const s of [0, 1]) cuff(c, s ? c.EB : c.EA, s ? c.HB : c.HA, 0, 0.14, B.armR + 0.7, M.topd);
  } },
  dress: { name: "Swing dress", paint: (c) => {
    const { M, B } = c, T = B.torso;
    layer(c, M.top, 0.3, 0, T, 0.2, (s) => (X, b, back) => { const ax = Math.abs(X); if (b > T - 2.6) { if (!back || b > T - 1.6) return M.white; } if (!back && ax < 0.6) s.tn = -0.12; return 0; }); belt(c, 2.4, M.acc, 0.9);
    skirt(c, M.top, M.topd, 10.6, { b: 1.8, flare: 4.6, folds: 8, grow: 0.3, wave: 0.7, tex: (_a, t, s) => (t > 0.86 && s.dz > 0 ? M.acc : 0) }); if (facing(c, Math.PI) > 0) { const q = onBody(c, Math.PI, 2.4, 1); c.g.begin(1); c.g.ball([q[0] - 1.8, q[1], q[2]], 1.8, 1.3, 1, M.acc); c.g.ball([q[0] + 1.8, q[1], q[2]], 1.8, 1.3, 1, M.acc); }
    sleeves(c, { up: M.skin, r: -0.05, rf: -0.15 }); for (const s of [0, 1]) cuff(c, s ? c.SB : c.SA, s ? c.EB : c.EA, 0.05, 0.4, B.armR + 0.95, M.top);
  } },
  poncho: { name: "Poncho", paint: (c) => {
    const { g, M, B, p, w } = c, T = B.torso;
    layer(c, M.topd, 0.3, -1, T, 0.1); belt(c, 0.6, M.lea2, 0.9, { buckle: M.gold }); sleeves(c, { up: M.topd, r: 0.3, cuff: M.lea2, at: 0.88 });
    const top = c.tp(0, T + 0.4, -0.2); g.begin(0.8); g.shell(top, [top[0] + w[0] * 1.4, top[1] + 10.4 + w[1], top[2] + w[2] * 1.4], 3, 2.6, 8.4, 5.6, c.yawTop, M.top, M.topd, { folds: 6, fold: 0.45, phase: p.t * 0.785, wave: 1.1, bell: 0.5, tex: (a, t, s) => { if (s.dz < 0) return 0; const z = t * 10 + Math.abs(Math.sin(a * 6)) * 0.9; if (t > 0.93) return Math.sin(a * 40) > 0 ? M.acc : -1; return z > 5 && z < 6.2 ? M.white : z > 7 && z < 8.4 ? M.acc : 0; } });
    g.begin(1); g.limb(c.tp(0, T - 0.4, 0.2), c.tp(0, T + 0.8, 0.2), 3.9, 3.4, M.acc);
  } },
  ronin: { name: "Ronin plates", paint: (c) => {
    const { g, M, B } = c, T = B.torso;
    layer(c, M.topd, 0.3, -1, T, 0.1); layer(c, M.lea, 0.9, 1.6, T - 1.2, 0.2, (s) => (X, b) => { const u = (b % 2) / 2; s.tn = u < 0.3 ? -0.26 : 0.06; return u < 0.3 && Math.floor(X * 1.3 + 40) % 3 === 0 ? M.acc : 0; }); belt(c, 1, M.acc, 1.1);
    skirt(c, M.lea, M.topd, 7, { b: 0, flare: 2, slit: 0.34, folds: 0, tex: (a, t, s) => { s.tn = (t * 3) % 1 < 0.3 ? -0.26 : 0; return (t * 3) % 1 < 0.3 && Math.sin(a * 14) > 0.4 ? M.acc : 0; } });
    sleeves(c, { up: M.topd, fore: M.white, r: 0.3, rf: 0.1, tex: (_a, t) => (t > 1.3 && Math.floor(t * 9) % 2 ? M.lea3 : 0) }); for (const s of [0, 1]) { const q = s ? c.SB : c.SA, e = s ? c.EB : c.EA; g.begin(1); g.limb(add(q, [0, -0.4, 0]), lerp(q, e, 0.62), B.armR + 1.3, B.armR + 1.6, M.lea, (_a, t, f) => { f.tn = (t * 3.2) % 1 < 0.34 ? -0.28 : 0.04; return (t * 3.2) % 1 < 0.2 ? M.acc : 0; }); }
  } },
};

// ---------------------------------------------------------------- trousers
/** front and out: how far this place on the leg is from its front and from its outer side (0 right there). */
type LegTex = (front: number, out: number, t: number, s: { tn: number }) => number;
function legs(c: Ctx, up: number, shin: number, r: number, rk: number, ra: number, tex?: LegTex) {
  for (const s of [0, 1]) {
    const o = c.dir(s ? 1 : -1, 0, 0), f = c.dir(0, 0, 1), ao = Math.atan2(o[0], o[2]), af = Math.atan2(f[0], f[2]), d = (a: number, b: number) => { const x = Math.abs(a - b) % 6.2832; return x > Math.PI ? 6.2832 - x : x; };
    leg(c, s, up, shin, r, tex && ((a, t) => { c.g.sf.tn = 0; return tex(d(a, af), d(a, ao), t, c.g.sf); }), rk, ra);
  }
}
function seat(c: Ctx, mat: number, grow = 0.25) { const { g } = c, q = c.prof(0); g.begin(0.05); g.lathe(c.tp(0, -2.8, 0), c.tp(0, 1.4, 0), (b) => (b < 1.2 ? [q[0] * 0.94 + grow, q[1] * 0.94 + grow] : [q[0] + grow, q[1] + grow]), c.yaw, c.yaw, mat); }
const kneeOf = (c: Ctx, s: number) => (s ? c.KB : c.KA), hipOf = (c: Ctx, s: number) => (s ? c.LB : c.LA), footOf = (c: Ctx, s: number) => (s ? c.FB : c.FA);
export const PANTS: Record<string, Item> = {
  jeans: { name: "Jeans", paint: (c) => { const { M, B } = c, r = B.legR; seat(c, M.pants); legs(c, M.pants, M.pants, r, r - 0.05, r - 0.3, (f, o, t, s) => { s.tn = o < 0.3 ? -0.12 : f < 0.7 && t > 0.3 && t < 0.8 ? 0.1 : t > 0.9 && t < 1.1 ? -0.1 : 0; return t > 1.84 ? M.pantsl : 0; }); } },
  shorts: { name: "Shorts", paint: (c) => { const { g, M, B } = c, r = B.legR; seat(c, M.pants, 0.4); legs(c, M.skin, M.skin, r - 0.35, r - 0.45, r - 0.7, (_f, _o, t) => (t > 1.62 ? M.white : 0)); for (const s of [0, 1]) { g.begin(0.3); g.limb(hipOf(c, s), lerp(hipOf(c, s), kneeOf(c, s), 0.86), r + 0.7, r + 0.75, M.pants, (_a, t, q) => { q.tn = t > 0.86 ? -0.16 : 0; return 0; }); } } },
  track: { name: "Track pants", paint: (c) => { const { M, B } = c, r = B.legR; seat(c, M.pants); legs(c, M.pants, M.pants, r + 0.15, r + 0.15, r - 0.35, (_f, o, t, s) => { if (t > 1.86) return M.pantsd; s.tn = 0; return o < 0.62 ? (o < 0.24 ? M.white : M.acc) : 0; }); } },
  cargo: { name: "Cargo pants", paint: (c) => { const { g, M, B } = c, r = B.legR + 0.35; seat(c, M.pants, 0.45); legs(c, M.pants, M.pants, r, r + 0.15, r - 0.35, (f, _o, t, s) => { s.tn = f < 0.5 && t > 0.92 && t < 1.12 ? 0.12 : t > 1.7 ? -0.14 : 0; return t > 1.88 ? M.pantsd : 0; }); for (const s of [0, 1]) { const o = c.dir(s ? 1 : -1, 0, 0.2), m = lerp(hipOf(c, s), kneeOf(c, s), 0.62), q = add(m, o, r - 0.3); g.begin(0.6); g.ball(q, 1.5, 2, 1.2, M.pantsd, 0, (_x, y, f) => { f.tn = y < -0.3 ? 0.2 : 0; return 0; }); } belt(c, 0.4, M.lea3, 0.7, { buckle: M.steel }); } },
  joggers: { name: "Joggers", paint: (c) => { const { M, B } = c, r = B.legR; seat(c, M.pants, 0.35); legs(c, M.pants, M.pants, r + 0.3, r + 0.2, r - 0.5, (f, _o, t, s) => { if (t > 1.78) { s.tn = -0.05; return M.pantsd; } s.tn = f < 0.4 && t > 1 && t < 1.2 ? -0.12 : 0; return 0; }); if (facing(c, 0) > 0.2) for (const a of [-0.16, 0.2]) { const q = onBody(c, a, 0.2, 0.7), z = q[2] + 2; for (let i = 0; i < 3; i++) c.g.dot([q[0], q[1] + i, z], { mat: M.white }); } } },
  hakama: { name: "Hakama", paint: (c) => { const { g, M, B } = c, r = B.legR; seat(c, M.pants, 0.6); for (const s of [0, 1]) { const h = hipOf(c, s), k = kneeOf(c, s), f = footOf(c, s), e: V3 = [f[0] + c.w[0] * 0.8, f[1] - 1.8, f[2] + c.w[2] * 0.6]; g.begin(0.1); const pl = (_a: number, _t: number, q: { tn: number }) => { q.tn = Math.sin(_a * 5) > 0.4 ? -0.16 : 0; return 0; }; g.limb(h, k, r + 0.7, r + 1.2, M.pants, pl); g.limb(k, e, r + 1.2, r + 1.7, M.pants, (a, t, q) => { pl(a, t, q); return t > 0.94 ? M.pantsd : 0; }); } belt(c, 0.6, M.pantsl, 0.8); } },
  skirt: { name: "Pleated skirt", paint: (c) => { const { M, B } = c, r = B.legR; legs(c, M.skin, M.skin, r - 0.3, r - 0.4, r - 0.65, (_f, _o, t) => (t > 0.94 ? (t < 1.06 ? M.acc : M.dark) : 0)); seat(c, M.pantsd, 0.1); skirt(c, M.pants, M.pantsd, 7, { b: 1.2, flare: 3.6, folds: 10, grow: 0.4, wave: 0.4, tex: (_a, t, s) => (s.dz > 0 && t > 0.72 && t < 0.86 ? M.white : 0) }); } },
  ripped: { name: "Ripped jeans", paint: (c) => { const { M, B } = c, r = B.legR; seat(c, M.pants); legs(c, M.pants, M.pants, r - 0.05, r - 0.1, r - 0.4, (f, _o, t, s) => { const hole = f < 0.85 && ((t > 0.84 && t < 1.16) || (t > 0.44 && t < 0.56)); if (hole) return Math.floor(t * 26) % 3 === 0 ? M.pantsl : M.skin; s.tn = f < 0.6 ? 0.08 : 0; return t > 1.86 ? M.pantsl : 0; }); for (const a of [0.7, 1.1, 1.5]) if (facing(c, a) > 0) { const q = onBody(c, a, -0.6 - Math.sin((a - 0.7) * 3.9) * 1.6, 0.7); c.g.dot(q, { make: true, mat: M.steel }); } } },
  leather: { name: "Leather pants", paint: (c) => { const { M, B } = c, r = B.legR; seat(c, M.plea, 0.1); legs(c, M.plea, M.plea, r - 0.1, r - 0.15, r - 0.45, (_f, o, t, s) => { s.tn = t > 0.94 && t < 1.08 ? -0.16 : 0; return o < 0.28 && Math.floor(t * 8) % 2 ? M.steel : 0; }); belt(c, 0.4, M.ink, 0.7, { buckle: M.gold }); } },
  tech: { name: "Strapped pants", paint: (c) => { const { g, M, B } = c, r = B.legR; seat(c, M.pants, 0.3); legs(c, M.pants, M.pants, r + 0.2, r + 0.1, r - 0.4, (f, _o, t, s) => { if ((t > 0.36 && t < 0.48) || (t > 1.56 && t < 1.68)) return M.lea3; s.tn = 0; return f < 0.3 && t > 1.2 && t < 1.5 ? M.accm : t > 1.8 ? M.pantsd : 0; }); for (const s of [0, 1]) { const f = c.dir(0, 0, 1), q = add(kneeOf(c, s), f, r - 0.5); g.begin(0.7); g.ball(q, 1.7, 2, 1.3, M.dark, 0, (_x, y, e) => { e.tn = y < -0.2 ? 0.24 : 0; return 0; }); } } },
  flares: { name: "Flares", paint: (c) => { const { M, B } = c, r = B.legR; seat(c, M.pants, 0.1); legs(c, M.pants, M.pants, r, r - 0.2, r + 0.9, (_f, o, t, s) => { s.tn = o < 0.3 ? -0.14 : 0; return t > 1.8 ? M.acc : 0; }); } },
  armor: { name: "Shin guards", paint: (c) => { const { g, M, B } = c, r = B.legR; seat(c, M.pants, 0.3); legs(c, M.pants, M.pantsd, r + 0.3, r + 0.1, r - 0.4); for (const s of [0, 1]) { const k = kneeOf(c, s), f = footOf(c, s), d = c.dir(0, 0, 0.6); g.begin(0.6); g.limb(add(lerp(k, f, 0.1), d), add(lerp(k, f, 0.82), d), r + 0.25, r - 0.2, M.steel, (_a, t, q) => { q.tn = t < 0.12 ? 0.2 : Math.abs(_a) < 0.2 ? 0.12 : 0; return t > 0.44 && t < 0.56 ? M.lea3 : 0; }); g.begin(0.8); g.ball(add(k, d, 1.4), 1.7, 1.7, 1.2, M.accm); } } },
};

// ---------------------------------------------------------------- shoes
const shaft = (c: Ctx, s: number, from: number, r: number, mat: number, tex?: Tex, lift = 0.45) => { const k = kneeOf(c, s), f = footOf(c, s); c.g.begin(lift); c.g.limb(lerp(k, f, from), [f[0], f[1] - 0.2, f[2]], r, r - 0.15, mat, tex); };
export const SHOES: Record<string, Item> = {
  sneakers: { name: "Sneakers", paint: (c) => { const { M } = c; for (const s of [0, 1]) { shoe(c, s, { mat: M.shoe, sole: M.sole, tex: (_a, t, q) => (q.dy > 0.45 ? M.sole : t > 0.86 ? M.sole : t > 0.4 && t < 0.62 && q.dy < 0 ? M.acc : 0) }); } } },
  boots: { name: "Boots", paint: (c) => { const { M, B } = c; for (const s of [0, 1]) { shoe(c, s, { mat: M.shoe, sole: M.ink, r: 2, thick: 0.55 }); shaft(c, s, 0.42, B.legR + 0.15, M.shoe); cuff(c, kneeOf(c, s), footOf(c, s), 0.4, 0.54, B.legR + 0.5, M.shoed, 0.6); } } },
  slides: { name: "Slides", paint: (c) => { const { M } = c; for (const s of [0, 1]) { shaft(c, s, 0.72, 1.5, M.white); shoe(c, s, { mat: M.white, r: 1.6, tex: (_a, t, q) => (q.dy > 0.4 ? M.shoe : t > 0.36 && t < 0.78 ? M.shoe : t > 0.78 ? M.skin : 0) }); } } },
  hightops: { name: "High-tops", paint: (c) => { const { M, B } = c; for (const s of [0, 1]) { shoe(c, s, { mat: M.shoe, r: 2, tex: (_a, t, q) => (q.dy > 0.4 || t > 0.86 ? M.sole : t > 0.34 && t < 0.72 && q.dy < -0.1 ? M.white : 0) }); shaft(c, s, 0.64, B.legR - 0.05, M.shoe, (a, t) => (t < 0.24 ? M.acc : Math.abs(a) < 0.4 ? M.white : 0)); } } },
  combat: { name: "Buckle boots", paint: (c) => { const { M, B } = c; for (const s of [0, 1]) { shoe(c, s, { mat: M.shoe, r: 2.15, sole: M.ink, thick: 0.4 }); shaft(c, s, 0.16, B.legR + 0.25, M.shoe, (a, t, q) => { const b = (t * 3.4) % 1; if (b < 0.3) return Math.abs(a + 0.3) < 0.36 ? M.steel : M.ink; q.tn = 0; return 0; }); } } },
  runners: { name: "Glow runners", paint: (c) => { const { g, M, C } = c; for (const s of [0, 1]) { shoe(c, s, { mat: M.shoe, r: 1.9, tex: (_a, t, q) => (q.dy > 0.5 ? M.accm : t > 0.3 && t < 0.5 ? M.shoed : 0) }); const f = footOf(c, s), d = s ? c.toeB : c.toeA; for (let k = -1; k <= 4; k++) { const q = add(f, d, k); g.dot([q[0], q[1] + 1.7, q[2] + 3], { em: C.accent }); } } } },
  loafers: { name: "Polished shoes", paint: (c) => { const { M } = c; for (const s of [0, 1]) { shaft(c, s, 0.76, 1.55, M.white); shoe(c, s, { mat: M.shoe, r: 1.75, len: 3.9, toe: 0.8, tex: (_a, t, q) => (q.dy > 0.6 ? M.ink : t > 0.4 && t < 0.6 && q.dy < -0.2 ? M.gold : t > 0.8 && q.dy < 0 ? ((q.tn = 0.3), 0) : 0) }); } } },
  geta: { name: "Geta", paint: (c) => { const { g, M } = c; for (const s of [0, 1]) { const f = footOf(c, s), d = s ? c.toeB : c.toeA; shaft(c, s, 0.66, 1.6, M.white); g.begin(0.3); g.limb([f[0] - d[0], f[1] - 0.7, f[2] - d[2]], [f[0] + d[0] * 3.2, f[1] - 0.4 + d[1] * 3, f[2] + d[2] * 3.2], 1.5, 1.35, M.white, (_a, t) => (t > 0.5 && t < 0.66 ? M.shoe : 0)); g.begin(0.4); g.limb([f[0] - d[0] * 1.8, f[1] + 0.9, f[2] - d[2] * 1.8], [f[0] + d[0] * 4.2, f[1] + 0.9 + d[1] * 4, f[2] + d[2] * 4.2], 0.85, 0.85, M.wood, undefined, 0.5); for (const k of [0, 2.8]) { const q = add(f, d, k); g.limb([q[0], q[1] + 1, q[2]], [q[0], q[1] + 1.9, q[2]], 0.7, 0.7, M.wood, undefined, 0.4); } } } },
  rubber: { name: "Rubber boots", paint: (c) => { const { M, B } = c; for (const s of [0, 1]) { shoe(c, s, { mat: M.shoe, r: 2.1, tex: (_a, t, q) => { if (q.dy > 0.55) return M.sole; q.tn = t > 0.6 && q.dy < -0.3 ? 0.3 : 0; return 0; } }); shaft(c, s, 0.3, B.legR + 0.35, M.shoe, (a, t, q) => { q.tn = Math.abs(a + 0.5) < 0.22 ? 0.3 : 0; return t < 0.12 ? M.acc : 0; }); } } },
  bare: { name: "Bandaged paws", paint: (c) => { const { M, B } = c; for (const s of [0, 1]) { shaft(c, s, 0.4, B.legR - 0.4, M.white, (_a, t, q) => { q.tn = (t * 4) % 1 < 0.34 ? -0.2 : 0; return 0; }); shoe(c, s, { mat: M.white, r: 1.55, tex: (_a, t, q) => { q.tn = (t * 4) % 1 < 0.3 ? -0.16 : 0; return t > 0.62 ? M.skin : 0; } }); } } },
  skates: { name: "Roller skates", paint: (c) => { const { g, M, B } = c; for (const s of [0, 1]) { const f = footOf(c, s), d = s ? c.toeB : c.toeA; g.begin(0.3); g.limb([f[0] - d[0] * 0.8, f[1] - 0.8, f[2] - d[2]], [f[0] + d[0] * 3, f[1] - 0.6 + d[1] * 3, f[2] + d[2] * 3], 1.7, 1.55, M.shoe, (_a, t) => (t > 0.4 && t < 0.6 ? M.white : 0)); shaft(c, s, 0.6, B.legR - 0.05, M.shoe, (a, t) => (t < 0.2 ? M.acc : Math.abs(a) < 0.35 ? M.white : 0)); for (const k of [-1, 2.8]) { const q = add(f, d, k); g.begin(0.6); g.ball([q[0], q[1] + 1.1, q[2]], 1.15, 1.15, 1, M.acc); } } } },
};

// ---------------------------------------------------------------- round the neck
export const NECK: Record<string, Item> = {
  none: { name: "None", paint: () => {} },
  scarf: { name: "Scarf", paint: (c) => wound(c, c.M.acc, 5, 2.1) },
  longscarf: { name: "Streaming scarf", paint: (c) => wound(c, c.M.acc, 11, 2.5) },
  bandana: { name: "Neckerchief", paint: (c) => { const { g, M, B } = c, T = B.torso; ring(c, M.acc, 1.2); if (facing(c, 0) > 0) { const a = onBody(c, -0.75, T - 0.8, 1.2), b = onBody(c, 0.75, T - 0.8, 1.2), d = onBody(c, 0.05, T - 5, 1.4); g.begin(1.6); g.plate([[a[0], a[1], a[2] + 1], [b[0], b[1], b[2] + 1], [d[0], d[1], d[2] + 1]], M.acc, 1); g.dot([d[0], d[1] - 2, d[2] + 3], { mat: M.white }); } else { const q = onBody(c, Math.PI, T - 0.6, 1); g.begin(1.4); g.limb(q, add(q, [-1.6, 2.4, 0.4]), 1, 0.5, M.acc); g.limb(q, add(q, [1.6, 2.6, 0.4]), 1, 0.5, M.acc); } } },
  chain: { name: "Gold chain", paint: (c) => { const { g, M, B } = c, T = B.torso; for (let k = -6; k <= 6; k++) { const a = k * 0.13; if (facing(c, a) < 0.1) continue; const q = onBody(c, a, T - 1.4 - 2.6 * Math.cos((k / 6) * 1.5), 1.2); g.dot([q[0], q[1], q[2] + 1.2], { mat: M.gold }); } if (facing(c, 0) > 0.2) { const q = onBody(c, 0, T - 4.8, 1.4); g.begin(1.4); g.ball(q, 1.3, 1.4, 0.8, M.gold); } } },
  collar: { name: "Spiked collar", paint: (c) => { const { g, M, B } = c; ring(c, M.ink, 0.9); for (let k = 0; k < 8; k++) { const a = (k / 8) * 6.283; if (facing(c, a) < 0.2) continue; const q = c.tp(Math.sin(a) * 4, B.torso + 0.3, Math.cos(a) * 3.6), v = c.dir(Math.sin(a), 0, Math.cos(a)); g.dot([q[0], q[1], q[2] + 3], { mat: M.steel }); g.dot([q[0] + v[0], q[1], q[2] + 3], { make: true, mat: M.steel }); } } },
  tie: { name: "Loose tie", paint: (c) => { const { g, M, B } = c, T = B.torso; ring(c, M.accd, 0.7); if (facing(c, 0) > 0) { const a = onBody(c, 0, T - 1.6, 1.3), b = onBody(c, 0.1, 3.4, 1.4); g.begin(1.5); g.limb([a[0] + c.w[0] * 0.3, a[1], a[2] + 1], [b[0] + c.w[0], b[1], b[2] + 1], 0.8, 1.4, M.acc, (_a, t, s) => { s.tn = (t * 4) % 1 < 0.3 ? 0.24 : 0; return 0; }); g.ball([a[0], a[1] - 0.6, a[2] + 1.2], 1.1, 0.9, 0.7, M.accd); } } },
  phones: { name: "Headphones", paint: (c) => { const { g, M, B } = c, T = B.torso; ring(c, M.dark, 0.8); for (const s of [-1, 1]) { g.begin(1.8); const q = c.tp(s * 3, T - 0.8, 3); g.ball([q[0], q[1], q[2] + 1], 1.6, 1.9, 1, M.dark); g.begin(2); g.ball([q[0], q[1], q[2] + 2], 0.8, 1, 0.5, M.accm); } } },
  shawl: { name: "Shawl", paint: (c) => { const { g, M, B, p } = c, top = c.tp(0, B.torso + 0.4, -0.2); g.begin(1.1); g.shell(top, [top[0], top[1] + 6.6, top[2]], 3, 2.6, 6.8, 5, c.yawTop, M.acc, M.accd, { folds: 7, fold: 0.4, wave: 0.8, bell: 0.45, phase: p.t * 0.4, tex: (a, t, s) => { if (s.dz < 0) return 0; if (t > 0.92) return Math.sin(a * 36) > 0 ? M.white : -1; return Math.floor(t * 6 + Math.abs(a) * 1.4) % 3 === 0 ? M.white : 0; } }); if (facing(c, 0) > 0) { const q = onBody(c, 0, B.torso - 2, 1.8); g.dot([q[0], q[1], q[2] + 4], { mat: M.gold }); g.dot([q[0] - 1, q[1], q[2] + 4], { mat: M.gold }); } } },
  bow: { name: "Big bow", paint: (c) => { const { g, M, B } = c; ring(c, M.acc, 0.8); if (facing(c, 0) > 0) { const q = onBody(c, 0, B.torso - 1.4, 1.6); g.begin(1.8); g.ball([q[0] - 2.2, q[1], q[2] + 1], 2.1, 1.5, 1, M.acc, 0.25); g.ball([q[0] + 2.2, q[1], q[2] + 1], 2.1, 1.5, 1, M.acc, -0.25); g.limb([q[0], q[1], q[2] + 1], [q[0] - 1.4, q[1] + 3.6, q[2] + 1], 0.8, 0.9, M.acc); g.limb([q[0], q[1], q[2] + 1], [q[0] + 1.6, q[1] + 3.4, q[2] + 1], 0.8, 0.9, M.acc); g.begin(2); g.ball([q[0], q[1], q[2] + 1.4], 0.9, 0.9, 0.8, M.accd); } } },
};
function ring(c: Ctx, mat: number, r: number) { const { g, B } = c, T = B.torso; g.begin(1); for (let k = 0; k < 10; k++) { const a = (k / 10) * 6.283, b = ((k + 1) / 10) * 6.283; g.limb(c.tp(Math.sin(a) * 3.1, T + 0.2, Math.cos(a) * 2.8), c.tp(Math.sin(b) * 3.1, T + 0.2, Math.cos(b) * 2.8), r, r, mat); } }
/** A scarf wound twice round the neck; its ends hang down the back and stream out behind when one runs. */
function wound(c: Ctx, mat: number, n: number, seg: number) {
  const { g, B, p, w, M } = c, T = B.torso; ring(c, mat, 1.6); g.begin(1.3);
  if (facing(c, 0) > -0.2) g.limb(c.tp(-3, T + 0.9, 2.2), c.tp(3.2, T - 0.5, 2.6), 1.5, 1.5, mat, (_a, t, s) => { s.tn = (t * 4) % 1 < 0.26 ? -0.18 : 0; return 0; });
  const blown = clamp(Math.hypot(w[0], w[2]) / 1.4);
  for (const k of [0, 1]) {
    const from = k ? c.tp(2.4, T, -3) : c.tp(3.2, T - 0.4, -1.8), hang: V3 = c.dir(k ? 0.1 : 0.45, 1, k ? -0.45 : -0.15);
    const d: V3 = [hang[0] * (1 - blown) + w[0] * 0.8, hang[1] * (1 - blown) - 0.05 + blown * (0.1 + k * 0.22), hang[2] * (1 - blown) + w[2] * 0.7];
    g.begin(0.9); chain(c, from, d, n - k, seg, 1.6, 1.6, (i) => (i === n - k - 1 ? M.white : mat), (i) => [0.12 * Math.sin(p.t * 0.785 + i + k), (blown ? 0.3 * Math.sin(p.t * 0.785 + i * 1.1 + k * 1.7) : 0.1), 0]);
  }
}

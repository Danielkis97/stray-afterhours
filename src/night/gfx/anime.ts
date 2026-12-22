// The Strays as anime heroes (owner 22.12.: "epic anime roguelike characters" that fit the game better). They keep
// their skeleton, weapon and moves from the hero_*.ts files and get a new body: long legs, a smaller head with a drawn
// face, hair in locks, cloth that flies. The animal survives as an accent (ears, horns, a tail). This file holds what
// the twelve share; the figures themselves are in strays_a.ts, strays_b.ts and strays_c.ts.
import { type Ctx, type Pt, chain, glow, clamp, alpha } from "./hero";

/** A lock of hair (or a ribbon, a horn, a flap): a tapering strand through points given on the head. */
export function lock(c: Ctx, pts: Pt[], r: number, mat: number, tip = 0.35, z?: number) {
  if (z !== undefined) c.g.begin(z);
  const q = pts.map((p) => c.hp(p[0], p[1])), n = q.length - 1;
  for (let i = 0; i < n; i++) c.g.limb(q[i][0], q[i][1], q[i + 1][0], q[i + 1][1], r + (tip - r) * (i / n), r + (tip - r) * ((i + 1) / n), mat);
  // From rank 2 on the ends of the hair burn in the colour of the build.
  const L = c.look;
  if (L && L.rank >= 2 && mat === c.M.hair && n > 0 && r > 1) {
    const from = L.rank > 2 ? 0.3 : 0.45;
    for (let u = from; u <= 1; u += 0.06) {
      const f = u * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, x = q[i][0] + (q[i + 1][0] - q[i][0]) * t, y = q[i][1] + (q[i + 1][1] - q[i][1]) * t, k = (u - from) / (1 - from), w = (r + (tip - r) * u) * 0.9;
      for (let dx = -w; dx <= w; dx += 0.8) for (let dy = -w; dy <= w; dy += 0.8) c.g.px(x + dx, y + dy, { own: true, em: alpha(k > 0.75 ? L.cols[0] : k > 0.4 ? L.cols[1] : L.cols[2], 0.25 + k * 0.65) });
    }
  }
}
/** How far loose hair swings back: with the run, the dash and a breath of idle sway. */
export const sway = (c: Ctx, k = 1) => (clamp(c.p.cloth, -1.6, 2.4) * 1.3 + c.p.tail * 0.35) * k;

export type Face = { skin: number; iris: string; light: string; lash?: string; brow?: string; white?: string; mark?: string; fang?: boolean; half?: boolean; glow?: string };
/** Skull and jaw. */
export function skull(c: Ctx, skin: number) {
  const { g, H, B, p, hp } = c;
  g.begin(5);
  g.blob(H[0], H[1], B.hrx, B.hry, skin, p.tilt);
  const a = hp(1.6, 3), b = hp(3, B.hry - 0.6);
  g.limb(a[0], a[1], b[0], b[1], B.hrx * 0.66, 2.2, skin);
}
/**
 * The face, drawn pixel by pixel so it never smears: tall eyes with a heavy upper lash, a lit lower iris and one hard
 * glint, a short brow, a hint of a nose, a small mouth. Three-quarter view: the far eye is a pixel narrower.
 */
export function face(c: Ctx, f: Face) {
  const L = c.look, lit = L && L.rank >= 1 ? L : null;
  if (lit) f = { ...f, glow: lit.cols[1], ...(lit.rank >= 2 ? { iris: lit.cols[1], light: lit.cols[0] } : {}) };
  const { g, p, hp } = c, lash = f.lash ?? "#1a1226", white = f.white ?? "#fdf8f2", brow = f.brow ?? lash;
  for (const [ex, w] of [[-1.6, 3], [3.8, 2]] as [number, number][]) {
    const q = hp(ex, -0.6), x = Math.round(q[0]), y = Math.round(q[1]), far = w === 2;
    if (p.eye === 2) { for (let k = 0; k < w; k++) g.px(x + k, y + 1 + (k === (far ? 0 : w - 1) ? 1 : 0), { em: lash }); g.px(x + (far ? 1 : 0), y + 3, { em: lash }); continue; }
    if (p.blink > 0.5) { for (let k = 0; k < w; k++) g.px(x + k, y + 2, { em: lash }); continue; }
    if (p.eye === 3) { for (let k = 0; k < w; k++) g.px(x + k, y + (k === 0 || k === w - 1 ? 2 : 1), { em: lash }); if (far) g.px(x, y + 1, { em: lash }); continue; }
    // lash, then the iris: dark at the top, bright at the bottom
    for (let k = 0; k < w; k++) g.px(x + k, y, { em: lash });
    if (!far) { g.px(x - 1, y + 1, { em: lash }); g.px(x, y + 1, { em: white }); g.px(x, y + 2, { em: white }); }
    const i0 = far ? x : x + 1;
    g.px(i0, y + 1, { em: f.half ? lash : f.iris }); g.px(i0 + 1, y + 1, { em: f.half ? lash : "#14111f" });
    g.px(i0, y + 2, { em: f.iris }); g.px(i0 + 1, y + 2, { em: far ? f.iris : "#14111f" });
    g.px(i0, y + 3, { em: f.light }); g.px(i0 + 1, y + 3, { em: f.light });
    // brow: level at rest, pulled down to the middle of the face when the fight is on
    const fierce = p.eye === 1;
    for (let k = 0; k < w; k++) { const inner = far ? k === 0 : k === w - 1; g.px(x + k, y - 2 + (fierce && inner ? 1 : 0), { em: brow }); }
    if (f.glow) glow(c, i0 + 0.5, y + 2, 2, f.glow, (fierce ? 0.5 : 0.26) + (lit ? lit.rank * 0.12 : 0), 7);
  }
  if (lit && lit.rank >= 3) { // light trails off the far corner of the near eye
    const q = hp(-2.6, 0.4); for (let k = 0; k < 6; k++) g.px(q[0] - k, q[1] - k * 0.35 + Math.sin(p.t + k) * 0.5, { em: alpha(k < 2 ? lit.cols[0] : lit.cols[1], 0.9 - k * 0.12) });
  }
  const n = hp(3.4, 2.6); g.px(n[0], n[1], { tone: -0.2 });
  const m = hp(1.8, 4.6), x = Math.round(m[0]), y = Math.round(m[1]);
  if (p.mo > 0.4) { g.rect(x, y - 1, 3, 2, { em: "#7a1a2c" }); g.px(x, y - 1, { em: "#ffffff" }); g.px(x + 1, y - 1, { em: "#ffffff" }); if (f.fang) g.px(x + 2, y - 1, { em: "#ffffff" }); g.px(x + 1, y + 1, { em: "#d8566a" }); }
  else { g.px(x, y, { em: "#7a3040" }); g.px(x + 1, y, { em: "#7a3040" }); if (p.eye === 3 || f.half) g.px(x + 2, y - 1, { em: "#7a3040" }); if (f.fang) g.px(x + 1, y + 1, { em: "#ffffff" }); }
  if (f.mark) { const s = hp(-2.6, 3.4); g.px(s[0], s[1], { em: f.mark }); }
}
/** The hair on the skull: a full mass behind, a cap that stops above the eyes. Call before the fringe. */
export function cap(c: Ctx, mat: number, tone = 0.2) {
  const { g, p, hp } = c;
  g.begin(5.6);
  const a = hp(-1.6, -4.7), b = hp(-5, -1.4);
  g.blob(b[0], b[1], 3, 5, mat, p.tilt); g.blob(a[0], a[1], 7.3, 4, mat, p.tilt - 0.1);
  shine(c, -6.2, -5.6, 3.8, tone);
}
/** The fringe and side locks: rows of [x, y, tip x, tip y, thickness]. */
export function fringe(c: Ctx, mat: number, rows: number[][]) {
  const w = sway(c);
  for (const [x, y, x1, y1, r] of rows) lock(c, [[x, y], [(x + x1) / 2 + 0.5, (y + y1) / 2], [x1 - w * 0.2, y1]], r, mat, 0.3, 5.9);
}
/** The band of light that runs round shiny hair. */
export function shine(c: Ctx, y: number, x0: number, x1: number, tone = 0.2) {
  for (let k = x0; k <= x1; k += 0.6) { const q = c.hp(k, y + (k - (x0 + x1) / 2) ** 2 * 0.045); if (Math.floor(k * 1.3) % 4 !== 0) c.g.px(q[0], q[1], { tone, own: true }); }
}
/** An animal ear on top of the head: a pointed shell with a coloured inside. */
export function pointEar(c: Ctx, x: number, y: number, dx: number, len: number, mat: number, inner: number, r = 2.2) {
  const { g, p } = c, e = p.ear * 0.8, a = c.hp(x - r - 0.6, y + 1), b = c.hp(x + r + 0.6, y + 0.6), t = c.hp(x + dx - e, y - len);
  g.slab([a, b, t], mat, 1);
  const m = (q: Pt, k: number): Pt => { const cx = (a[0] + b[0] + t[0]) / 3 + 0.2, cy = (a[1] + b[1] + t[1]) / 3 + 0.6; return [cx + (q[0] - cx) * k, cy + (q[1] - cy) * k]; };
  g.slab([m(a, 0.5), m(b, 0.5), m(t, 0.55)], inner, 0.5);
}
/**
 * The tails of a long coat behind the legs. n tails from the hips, each a strand that ends near the ground and flies
 * back with the body; the last one shows the lining.
 */
export function coatTails(c: Ctx, mat: number, lining: number, o: { drop?: number; w?: number; n?: number; from?: number; z?: number; flare?: number } = {}) {
  const { g, p, P } = c, n = o.n ?? 3, drop = o.drop ?? 11, w = o.w ?? 2.9, fly = p.cloth;
  const wave = 0.6 * Math.sin(p.t * 0.8);
  g.bias = -0.13;
  for (let k = 0; k < n; k++) {
    const u = n === 1 ? 0.5 : k / (n - 1), a = c.tp(-4 + u * 7, o.from ?? 1.6), back = Math.max(0, fly) * (4.6 - u * 2.6) - Math.min(0, fly) * (u - 0.3) * 3;
    const mx = a[0] - 1.6 + u * 2.4 - back * 0.45, my = a[1] + drop * 0.52 - Math.max(0, fly) * 0.6, ex = a[0] - 3.4 - (o.flare ?? (drop > 16 ? 3.4 : 0.8)) * (1 - u) + u * 5 - back + wave * (1.4 - u), ey = Math.min(-1.4, a[1] + drop - Math.max(0, fly) * (2.6 - u * 1.4));
    g.begin((o.z ?? 0.6) + k * 0.12);
    const m = k === 1 && n > 2 ? lining : mat;
    g.limb(a[0], a[1], mx, my, w, w * 0.94, m, 0.8); g.limb(mx, my, ex, ey, w * 0.94, w * 0.62, m, 0.8);
    // a torn hem, and the glow of the build creeping up from it
    for (let s = -2; s <= 2; s++) if ((s + k + 6) % 2) g.px(ex + s * 0.9, ey + w * 0.62 + 0.4, { make: true, mat: m });
    const L = c.look;
    if (L && L.rank >= 2) for (let t = 0; t <= 1; t += 0.1) for (let s = -w; s <= w; s += 0.8) { const up = t * (L.rank > 2 ? 0.8 : 0.6), n = Math.sin(s * 2.1 + k * 3 + p.t * 0.8) * 0.12; if (up + n < (L.rank > 2 ? 0.66 : 0.46)) g.px(ex + (mx - ex) * up + s, ey + (my - ey) * up + 1.4, { own: true, em: alpha(up < 0.12 ? L.cols[0] : up < 0.3 ? L.cols[1] : L.cols[2], 0.75 - up * 0.9) }); }
  }
  g.bias = 0;
}
/** The front hems of an open coat, over the thighs. */
export function coatHems(c: Ctx, mat: number, drop = 7, w = 2.2, far = true) {
  const { g, p } = c, f = p.cloth;
  g.begin(3.5);
  for (const s of far ? [1, 0] : [0]) {
    const a = c.tp(s ? c.B.hip - 0.6 : -c.B.hip + 0.8, 1.8), ex = a[0] + (s ? 1.4 : -1.8) - f * (s ? 1 : 1.8), ey = a[1] + drop - Math.max(0, f) * 1.2;
    g.limb(a[0], a[1], ex, ey, w, w * 0.6, mat, 0.8);
  }
}
/** A scarf wound round the neck with tails that stream behind. */
export function scarf(c: Ctx, mat: number, n = 2, len = 7, seg = 2.4) {
  const { g, p, N } = c;
  g.begin(4.2);
  g.blob(N[0] + 0.5, N[1] + 0.9, 4.6, 2.2, mat);
  for (const k of [-2, 1.4]) g.px(N[0] + k, N[1] + 1.4, { tone: -0.18 });
  g.begin(1);
  for (let k = 0; k < n; k++) chain(c, N[0] - 3, N[1] + 0.4 + k * 1.4, Math.PI * (0.92 + k * -0.12) + clamp(p.cloth, 0, 2) * 0.12, len - k, seg, 1.6, 0.8, () => mat, (a, i) => 0.3 * Math.sin(p.tail * 1.2 + p.t * 0.5 + i * 1.1 + k * 1.7) * (0.5 + a));
}
/** A tail behind the body. */
export function tail(c: Ctx, n: number, seg: number, r0: number, r1: number, mat: (i: number) => number, a0 = 1.02, curl = 0.3) {
  const t = c.tp(-3.4, 0.6);
  return chain(c, t[0], t[1], Math.PI * a0, n, seg, r0, r1, mat, (a) => curl + 0.24 * Math.sin(c.p.tail * 1.1 + a * 3.2) + a * 0.12);
}
/** Knee-high boots: a cuff below the knee. */
export function cuffs(c: Ctx, mat: number, r = 2.5) {
  for (const s of [1, 0]) { const k = s ? c.KB : c.KA, a = s ? c.FB : c.FA; c.g.begin(s ? 1.7 : 2.5); c.g.limb(k[0] + (a[0] - k[0]) * 0.2, k[1] + (a[1] - k[1]) * 0.2, k[0] + (a[0] - k[0]) * 0.36, k[1] + (a[1] - k[1]) * 0.36, r, r, mat, 0.8); }
}

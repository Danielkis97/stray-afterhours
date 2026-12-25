// The Strays as anime heroes (owner 22.12.: "epic anime roguelike characters" that fit the game better). They keep
// their skeleton, weapon and moves from the hero_*.ts files and get a new body: long legs, a smaller head with a drawn
// face, hair in locks, cloth that flies. The animal survives as an accent (ears, horns, a tail). This file holds what
// the twelve share; the figures themselves are in fig_<name>.ts, one file each.
import { mix, rgba } from "./pixel";
import { type Ctx, type Pt, chain, glow, clamp, alpha } from "./hero";

/** A letter of hand-set art: a colour as it is, or a material and the step of its ramp (0 dark to 5 light). */
export type Ink = string | [number, number];
/**
 * Hand-set pixels for heads. They replace what is there (Rig.px only recolours it) and stay whole when the figure tips over:
 * the picture is asked for each pixel instead of being thrown at the frame. (ax, ay) of the rows lies on (x, y); small tilts
 * only move it, so that nothing smears, from 0.2 on it turns by a.
 */
export function art(c: Ctx, x: number, y: number, rows: string[], key: Record<string, Ink>, ax: number, ay: number, a = 0) {
  const { g, p } = c, all = p.rot + (Math.abs(a) < 0.2 ? 0 : a), co = Math.cos(all), si = Math.sin(all), cr = Math.cos(p.rot), sr = Math.sin(p.rot);
  const X = Math.round(x * cr - y * sr + g.ox), Y = Math.round(x * sr + y * cr + g.oy), R = Math.ceil(Math.hypot(Math.max(ax, rows[0].length - ax), Math.max(ay, rows.length - ay)));
  for (let v = -R; v <= R; v++) for (let u = -R; u <= R; u++) {
    const b = key[rows[Math.round(-u * si + v * co) + ay]?.[Math.round(u * co + v * si) + ax]], i = (Y + v) * g.w + X + u;
    if (!b || X + u < 0 || X + u >= g.w || Y + v < 0 || Y + v >= g.h) continue;
    g["put"](X + u, Y + v, typeof b === "string" ? c.M.top : b[0], 0, 0, 1);
    if (typeof b === "string") g["em"][i] = rgba(b); else g["adj"][i] += (b[1] - 3) * 0.158 - 0.012;
  }
}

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

export type Face = { skin: number; iris: string; light: string; lash?: string; brow?: string; white?: string; mark?: string; fang?: boolean; half?: boolean; glow?: string; masked?: boolean;
  /** Eyes of its own: [near, far] rows for the moods it draws itself; the others stay shared. at: where the near and the far eye start. */
  eyes?: Partial<Record<Mood, string[][]>>; at?: [number, number, number, number];
  /** A mouth and a nose of its own (rows, and where they start); mouth[1] is the open one. */
  mouth?: [string[], string[]]; mouthAt?: [number, number]; nose?: string[]; noseAt?: [number, number];
  /** More colours for the rows above: one letter each. */
  key?: Record<string, { em?: string; tone?: number }> };
export type Mood = "open" | "half" | "fierce" | "shut" | "glad" | "pinch";
/** Skull and jaw. */
export function skull(c: Ctx, skin: number) {
  const { g, H, B, p, hp } = c;
  g.begin(5);
  g.blob(H[0], H[1], B.hrx, B.hry, skin, p.tilt);
  const a = hp(1.2, 1.6), b = hp(1.9, B.hry - 3.4);
  g.limb(a[0], a[1], b[0], b[1], B.hrx * 0.8, 3.7, skin);
}
/** Eyes as in the open world (gfx/walker_face), three-quarter view: near and far. L lash, w white, d the dark upper part of the iris, i iris, l its lit lower edge. */
const EYE: Record<Mood, string[][]> = { open: [["LLLLL", "Lwddw", ".wdiw", ".wiiw", "..ll."], ["LLL", "ddw", "diw", "iiw", "ll."]], half: [[".....", "LLLLL", ".wdiw", ".wiiw", "..ll."], ["...", "LLL", "diw", "iiw", "ll."]], fierce: [["LL...", ".LLLL", ".wdiw", ".wiiw", "..ll."], ["..L", "LLL", "diw", "iiw", "ll."]], shut: [[".....", ".....", "L...L", ".LLL."], ["...", "...", "..L", "LL."]], glad: [[".....", ".LLL.", "LL.LL"], ["...", "LL.", ".LL"]], pinch: [[".....", "..LL.", ".LL..", "..LL."], ["...", "LL.", ".LL", "LL."]] };
/**
 * The face, set pixel by pixel so it never smears: a clean cheek, eyes with a heavy upper lash, dark at the top and bright
 * at the bottom, a brow, the shade of a nose, a small mouth. It moves with the head and is never turned or scaled.
 */
export function face(c: Ctx, f: Face) {
  const L = c.look, lit = L && L.rank >= 1 ? L : null;
  if (lit) f = { ...f, glow: lit.cols[1], ...(lit.rank >= 2 ? { iris: lit.cols[1], light: lit.cols[0] } : {}) };
  const { g, p, hp } = c, lash = f.lash ?? "#1a1226", o = hp(2.5, 0.9), X = Math.round(o[0]), Y = Math.round(o[1]), fierce = p.eye === 1;
  const key = { L: { em: lash }, w: { em: f.white ?? "#fdf8f2" }, i: { em: f.iris }, d: { em: mix(f.iris, "#120a24", 0.62) }, l: { em: f.light }, s: { em: "#ffffff" }, b: { em: f.brow ?? lash }, n: { tone: -0.24 }, N: { tone: -0.44 }, h: { em: "#ff5a6a40" }, m: { em: "#6a2438" }, o: { em: "#7a1a2c" }, t: { em: "#ffffff" }, r: { em: "#d8566a" }, ...f.key };
  const put = (dx: number, dy: number, rows: string[]) => g.stamp(X + dx, Y + dy, rows, key);
  const mood: Mood = p.eye === 2 ? "pinch" : p.blink > 0.5 ? "shut" : p.eye === 3 ? "glad" : fierce ? "fierce" : f.half ? "half" : "open", art = f.eyes?.[mood] ?? EYE[mood], [nx, ny, fx, fy] = f.at ?? [-6, -2, 1, -2];
  put(-7, 3, ["hh"]); put(2, 3, ["hh"]); put(nx, ny, art[0]); put(fx, fy, art[1]);
  if (art === EYE.open) { put(-4, -1, ["s"]); put(1, -1, ["s"]); }
  if (fierce) { put(-6, -5, ["bb...", "..bbb"]); put(1, -4, [".bb", "b.."]); } else { const up = p.eye === 3 ? 1 : 0; put(-5, -4 - up, ["bbbb"]); put(1, -4 - up, ["bbb"]); }
  if (!f.masked) put(...(f.noseAt ?? [0, 2]) as [number, number], f.nose ?? ["nN"]);
  if (f.masked) { /* cloth over nose and mouth */ }
  else if (f.mouth) put(...(f.mouthAt ?? [-2, 4]) as [number, number], f.mouth[p.mo > 0.4 ? 1 : 0]);
  else if (p.mo > 0.4) put(-2, 4, f.fang ? ["mttm", "mrrm", ".mm."] : ["mmmm", "mrrm", ".mm."]);
  else if (f.half || p.eye === 3) put(-2, 4, ["...m", "mmm."]); else put(-1, 5, ["mm"]);
  if (f.fang && p.mo <= 0.4 && !f.masked) put(0, 6, ["t"]);
  if (f.mark) put(-6, 4, ["x"].map(() => "b")), g.px(X - 6, Y + 4, { em: f.mark });
  if (f.glow && mood !== "shut") for (const ex of [-3.5, 1.5]) glow(c, X + ex, Y, 2, f.glow, (fierce ? 0.42 : 0.2) + (lit ? lit.rank * 0.12 : 0), 7);
  if (lit && lit.rank >= 3) for (let k = 0; k < 7; k++) g.px(X - 7 - k, Y - k * 0.35 + Math.sin(p.t + k) * 0.5, { em: alpha(k < 2 ? lit.cols[0] : lit.cols[1], 0.9 - k * 0.12) }); // light trails off the corner of the near eye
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

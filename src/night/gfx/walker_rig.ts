// The painter behind the figures of the open world (gfx/walker). Same light and the same look as the fighters' painter
// (gfx/rig): surfaces with a material, a normal and a depth, a warm key light from the upper left, a cool back light,
// shadows the parts throw on each other, everything quantised to six-step ramps. Two things are different, because a
// Stray in town is seen from the front, the side and the back: every pixel keeps its real depth, so parts sort themselves
// whichever way the body turns, and cloth is wrapped round the body by angle, so a zip, a print or an open coat is drawn
// once and sits right in all three views. One painter is reused for every picture: nothing is allocated per frame.
import { Pix, rgba } from "./pixel";
import { crisp, harder, lineOf } from "./crisp";
import { NOTHING, SHINY, UNKNOWN, code } from "./form";

export type V3 = [number, number, number]; // x to the right, y down, z towards the viewer; the soles stand on y 0
/** calm: how much of the light and shadow it takes on, 1 all of it. A face is one clean surface, not a ball with six rings. */
export type Mat = { ramp: number[]; spec: number; calm?: number };
export type Brush = { mat?: number; tone?: number; em?: string; make?: boolean; air?: boolean };
/** What a surface shows at a place: a material (0 keeps its own, -1 leaves a hole). It may set `tn`, an extra tone. */
export type Tex = (a: number, b: number, s: Surf) => number;
export type Surf = { tn: number; em: number; x: number; y: number; dx: number; dy: number; dz: number };

/** The camera looks down a little: what is nearer to it stands lower in the picture. */
export const PITCH = 0.26;
const norm = (x: number, y: number, z: number): V3 => { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; };
const KEY = norm(-0.52, -0.66, 0.56), HALF = norm(KEY[0], KEY[1], KEY[2] + 1);

export class Lit {
  ox = 0; oy = 0;
  mats: Mat[] = [];
  /** Added to the tone of everything painted from now on. */
  bias = 0;
  ink = 0.2;
  lights: { x: number; y: number; z: number; v: number; p: number; r: number }[] = [];
  readonly sf: Surf = { tn: 0, em: 0, x: 0, y: 0, dx: 0, dy: 0, dz: 0 };
  private rc = 1; private rs = 0; private rot = 0;
  /** Picture pixels per pixel of the figure: a bust is painted larger, not scaled up. bc and bs lead from the picture back to the figure. */
  zoom = 1; private bc = 1; private bs = 0;
  private lift = 0; private cur = 0;
  /** While it is set, everything painted is lit as if it were part of one large round body (a head of hair): k of its own shape goes into that. */
  mass: { x: number; y: number; r: number; k: number } | null = null;
  private m: Uint8Array; private nx: Float32Array; private ny: Float32Array; private nz: Float32Array;
  private z: Float32Array; private part: Uint16Array; private adj: Float32Array; private em: Uint32Array; private step: Int8Array; private dark: Uint8Array;
  constructor(readonly w: number, readonly h: number) {
    const n = w * h;
    this.m = new Uint8Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.nz = new Float32Array(n);
    this.z = new Float32Array(n); this.part = new Uint16Array(n); this.adj = new Float32Array(n); this.em = new Uint32Array(n); this.step = new Int8Array(n); this.dark = new Uint8Array(n);
  }
  reset(ox: number, oy: number, mats: Mat[], zoom = 1) {
    this.zoom = zoom;
    this.ox = ox; this.oy = oy; this.mats = mats; this.bias = 0; this.cur = 0; this.lift = 0; this.lights.length = 0; this.lo = 0; this.hi = 1e9; this.mass = null; this.turn(0);
    this.m.fill(0); this.em.fill(0); this.adj.fill(0); this.part.fill(0); this.z.fill(-999);
  }
  /** Tips the whole figure over in the picture (lying on the street, a fall). */
  turn(a: number) { this.rot = a; this.rc = Math.cos(a); this.rs = Math.sin(a); this.bc = this.rc / this.zoom; this.bs = this.rs / this.zoom; }
  /** A new part. `lift` pushes it towards the viewer without moving it: cloth over a body, a hand over a sleeve. */
  begin(lift = 0) { this.cur++; this.lift = lift; }
  get partNow() { return this.cur; }

  private X(x: number, y: number) { return (x * this.rc - y * this.rs) * this.zoom + this.ox; }
  private Y(x: number, y: number) { return (x * this.rs + y * this.rc) * this.zoom + this.oy; }
  /** Picture pixel of a point (not rounded). */
  at(p: V3): [number, number] { const y = p[1] + p[2] * PITCH; return [this.X(p[0], y), this.Y(p[0], y)]; }

  private put(x: number, y: number, z: number, mat: number, nx: number, ny: number, nz: number, tn = 0, em = 0) {
    const i = y * this.w + x; z += this.lift;
    if (z <= this.z[i]) return;
    const M = this.mass; if (M) {
      const u = x + 0.5 - this.ox, v = y + 0.5 - this.oy; let a = (u * this.bc + v * this.bs - M.x) / M.r, b = (-u * this.bs + v * this.bc - M.y) / M.r; const l = Math.hypot(a, b), k = M.k; if (l > 0.92) { a *= 0.92 / l; b *= 0.92 / l; }
      nx = nx * (1 - k) + a * k; ny = ny * (1 - k) + b * k; nz = nz * (1 - k) + Math.sqrt(1 - Math.min(0.85, a * a + b * b)) * k; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
    }
    this.z[i] = z; this.m[i] = mat; this.part[i] = this.cur; this.adj[i] = this.bias + tn; this.em[i] = em;
    if (this.rot) { this.nx[i] = nx * this.rc - ny * this.rs; this.ny[i] = nx * this.rs + ny * this.rc; } else { this.nx[i] = nx; this.ny[i] = ny; }
    this.nz[i] = nz;
  }
  private box(xs: number, ys: number, xe: number, ye: number): [number, number, number, number] {
    // the bounding box of a box that may be tipped over
    const k = this.zoom; if (!this.rot) return [Math.max(0, Math.floor(xs * k + this.ox)), Math.max(0, Math.floor(ys * k + this.oy)), Math.min(this.w - 1, Math.ceil(xe * k + this.ox)), Math.min(this.h - 1, Math.ceil(ye * k + this.oy))];
    const X = [this.X(xs, ys), this.X(xe, ys), this.X(xs, ye), this.X(xe, ye)], Y = [this.Y(xs, ys), this.Y(xe, ys), this.Y(xs, ye), this.Y(xe, ye)];
    return [Math.max(0, Math.floor(Math.min(...X))), Math.max(0, Math.floor(Math.min(...Y))), Math.min(this.w - 1, Math.ceil(Math.max(...X))), Math.min(this.h - 1, Math.ceil(Math.max(...Y)))];
  }

  /** A tube between two joints with round ends (cut: how far they may stand out, for the straight edge of a cuff). tex: a is the angle round it (0 towards the viewer), b runs 0..1 along it. */
  limb(p: V3, q: V3, r0: number, r1: number, mat: number, tex?: Tex, round = 0.95, cut = 99) {
    const x0 = p[0], y0 = p[1] + p[2] * PITCH, x1 = q[0], y1 = q[1] + q[2] * PITCH, R = Math.max(r0, r1) + 1;
    const vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1e-6, s = this.sf, { bc: rc, bs: rs, ox, oy } = this;
    const [bx, by, ex, ey] = this.box(Math.min(x0, x1) - R, Math.min(y0, y1) - R, Math.max(x0, x1) + R, Math.max(y0, y1) + R);
    // Seen end on, the nearer end is what one sees.
    const flat = L2 < 0.5, near = q[2] >= p[2] ? 1 : 0;
    for (let y = by; y <= ey; y++) for (let x = bx; x <= ex; x++) {
      const u = x + 0.5 - ox, v = y + 0.5 - oy, lx = u * rc + v * rs, ly = -u * rs + v * rc;
      let t = flat ? near : ((lx - x0) * vx + (ly - y0) * vy) / L2; if (cut < 9 && (t < 0 ? t * t * L2 : t > 1 ? (t - 1) * (t - 1) * L2 : 0) > cut * cut) continue; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const r = r0 + (r1 - r0) * t, dx = lx - (x0 + vx * t), dy = ly - (y0 + vy * t), d2 = dx * dx + dy * dy;
      if (d2 > r * r) continue;
      const ax = (dx / r) * round, ay = (dy / r) * round, az = Math.sqrt(Math.max(0.02, 1 - ax * ax - ay * ay));
      let mt = mat; s.tn = 0; s.em = 0;
      if (tex) { s.x = lx; s.y = ly; s.dx = ax; s.dy = ay; s.dz = az; const k = tex(Math.atan2((dx * vy - dy * vx) / Math.sqrt(L2) / r, az), t, s); if (k < 0) continue; if (k) mt = k; }
      this.put(x, y, p[2] + (q[2] - p[2]) * t + az * r, mt, ax, ay, az, s.tn, s.em);
    }
  }
  /** An egg. tex gets a and b as the direction on it: a to the right -1..1, b down -1..1. */
  ball(c: V3, rx: number, ry: number, rz: number, mat: number, rot = 0, tex?: Tex) {
    const cx = c[0], cy = c[1] + c[2] * PITCH, R = Math.max(rx, ry) + 1, co = Math.cos(rot), si = Math.sin(rot), s = this.sf, { bc: rc, bs: rs, ox, oy } = this;
    const [bx, by, ex, ey] = this.box(cx - R, cy - R, cx + R, cy + R);
    for (let y = by; y <= ey; y++) for (let x = bx; x <= ex; x++) {
      const u = x + 0.5 - ox, v = y + 0.5 - oy, dx = u * rc + v * rs - cx, dy = -u * rs + v * rc - cy;
      const lx = (dx * co + dy * si) / rx, ly = (-dx * si + dy * co) / ry, d = lx * lx + ly * ly;
      if (d > 1) continue;
      const az = Math.sqrt(Math.max(0.02, 1 - d));
      let mt = mat; s.tn = 0; s.em = 0;
      if (tex) { s.x = dx; s.y = dy; s.dx = lx; s.dy = ly; s.dz = az; const k = tex(lx, ly, s); if (k < 0) continue; if (k) mt = k; }
      this.put(x, y, c[2] + az * rz, mt, lx * co - ly * si, lx * si + ly * co, az, s.tn, s.em);
    }
  }
  /**
   * A body turned on a lathe round an axis from p (bottom) to q (top): at height b (pixels over p) it is an ellipse, prof
   * gives [half width, half depth]. It is turned by `yaw`, at the top by `yaw1`. tex: a is the angle on the body, 0 is the
   * front, +90 degrees its x side; b the height.
   */
  lathe(p: V3, q: V3, prof: (b: number) => [number, number], yaw: number, yaw1: number, mat: number, tex?: Tex, over = 0, under = 0) {
    const x0 = p[0], y0 = p[1] + p[2] * PITCH, vx = q[0] - x0, vy = q[1] + q[2] * PITCH - y0, len = Math.hypot(vx, vy) || 1e-3, ux = vx / len, uy = vy / len;
    const real = Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]), R = 9 + over, s = this.sf, { bc: rc, bs: rs, ox, oy } = this;
    const [bx, by, ex, ey] = this.box(Math.min(x0, x0 + vx) - R, Math.min(y0, y0 + vy) - R, Math.max(x0, x0 + vx) + R, Math.max(y0, y0 + vy) + R);
    for (let y = by; y <= ey; y++) for (let x = bx; x <= ex; x++) {
      const pu = x + 0.5 - ox, pv = y + 0.5 - oy, dx = pu * rc + pv * rs - x0, dy = -pu * rs + pv * rc - y0;
      const t = dx * ux + dy * uy; if (t < -under || t > len + over) continue;
      const b = (t / len) * real, side = dx * -uy + dy * ux, k = Math.max(0, Math.min(1, t / len)), ph = yaw + (yaw1 - yaw) * k;
      const [w, d] = prof(b); if (w <= 0) continue;
      const cf = Math.cos(ph), sf = Math.sin(ph), A = w * cf, B = d * sf, W = Math.hypot(A, B), n = side / W;
      if (n < -1 || n > 1) continue;
      const as = Math.asin(n), dl = Math.atan2(B, A);
      let a = as - dl, z = -w * Math.sin(a) * sf + d * Math.cos(a) * cf;
      const a2 = Math.PI - as - dl, z2 = -w * Math.sin(a2) * sf + d * Math.cos(a2) * cf;
      if (z2 > z) { a = a2; z = z2; }
      const sa = Math.sin(a) / w, ca = Math.cos(a) / d, sx = sa * cf + ca * sf, sz = -sa * sf + ca * cf, l = Math.hypot(sx, sz) || 1;
      // Where the outline narrows towards the top the cloth looks up, below it looks down.
      const w2 = prof(b + 0.8), slope = Math.max(-0.7, Math.min(0.7, (w2[0] + w2[1] - w - d) / 1.6)), nl = Math.hypot(1, slope), nn = (sx / l) / nl, nzv = Math.max(0.05, (sz / l) / nl), nyv = -slope / nl;
      let mt = mat; s.tn = 0; s.em = 0;
      if (tex) { a = Math.atan2(Math.sin(a), Math.cos(a)); s.x = side; s.y = b; s.dx = nn; s.dy = nyv; s.dz = nzv; const g = tex(a, b, s); if (g < 0) continue; if (g) mt = g; }
      this.put(x, y, p[2] + (q[2] - p[2]) * k + z, mt, nn * -uy + nyv * ux, nn * ux + nyv * uy, nzv, s.tn, s.em);
    }
  }
  /**
   * Hanging cloth: the skirt of a coat, a cape, a skirt. It hangs from the ellipse (w0, d0) round p to the ellipse (w1, d1)
   * round q. open: does the cloth exist at angle a and height b (0 top .. 1 hem)? Through a gap one sees its inside.
   */
  shell(p: V3, q: V3, w0: number, d0: number, w1: number, d1: number, yaw: number, mat: number, inside: number, o: { has?: (a: number, b: number) => boolean; folds?: number; fold?: number; phase?: number; wave?: number; tex?: Tex; bell?: number } = {}) {
    const x0 = p[0], y0 = p[1] + p[2] * PITCH, x1 = q[0], y1 = q[1] + q[2] * PITCH, len = y1 - y0 || 1e-3, s = this.sf, { bc: rc, bs: rs, ox, oy } = this;
    const R = Math.max(w0, w1, d0, d1) + 2, [bx, by, ex, ey] = this.box(Math.min(x0, x1) - R, Math.min(y0, y1) - 3, Math.max(x0, x1) + R, Math.max(y0, y1) + 4);
    const cf = Math.cos(yaw), sf = Math.sin(yaw), nf = o.folds ?? 7, amp = o.fold ?? 0.35, ph = o.phase ?? 0, wave = o.wave ?? 0.6, bell = o.bell ?? 1;
    for (let y = by; y <= ey; y++) for (let x = bx; x <= ex; x++) {
      const pu = x + 0.5 - ox, pv = y + 0.5 - oy, lx = pu * rc + pv * rs, ly = -pu * rs + pv * rc;
      for (const back of [0, 1]) {
        // The rings are seen a little from above: the far side of a ring stands higher than the near one.
        let t = (ly - y0) / len, a = 0, z = 0, ok = false;
        for (let it = 0; it < 2; it++) {
          const c = t < 0 ? 0 : t > 1.1 ? 1.1 : t, e = Math.pow(c, bell), w = w0 + (w1 - w0) * e, d = d0 + (d1 - d0) * e, cx = x0 + (x1 - x0) * c * c * 0.5 + (x1 - x0) * c * 0.5;
          const A = w * cf, B = d * sf, W = Math.hypot(A, B), n = (lx - cx) / W; if (n < -1 || n > 1) { ok = false; break; }
          const as = Math.asin(n), dl = Math.atan2(B, A), aa = as - dl, ab = Math.PI - as - dl, za = -w * Math.sin(aa) * sf + d * Math.cos(aa) * cf, zb = -w * Math.sin(ab) * sf + d * Math.cos(ab) * cf, first = za >= zb;
          a = (first ? !back : back) ? aa : ab; z = back ? Math.min(za, zb) : Math.max(za, zb); ok = true;
          t = (ly - y0 - z * PITCH) / len;
        }
        if (!ok || t < 0) continue;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        const hem = 1 + (wave * Math.sin(a * nf + ph)) / Math.abs(len);
        if (t > hem || (o.has && !o.has(a, t))) continue;
        const e = Math.pow(Math.min(1, t), bell), w = w0 + (w1 - w0) * e, d = d0 + (d1 - d0) * e;
        const f = a + amp * t * Math.sin(a * nf + ph), sa = Math.sin(f) / w, ca = Math.cos(f) / d, sx = sa * cf + ca * sf, sz = -sa * sf + ca * cf, l = Math.hypot(sx, sz) || 1;
        let mt = back ? inside : mat; s.tn = back ? -0.22 : 0; s.em = 0;
        const nx = back ? -sx / l : sx / l, nz = Math.max(0.08, Math.abs(sz / l));
        if (o.tex) { s.x = lx; s.y = ly; s.dx = nx; s.dy = 0; s.dz = back ? -1 : 1; const g = o.tex(a, t, s); if (g < 0) continue; if (g) mt = g; }
        this.put(x, y, p[2] + (q[2] - p[2]) * t + z, mt, nx, 0.05, nz, s.tn, s.em);
      }
    }
  }
  /** A flat plate with a bevelled edge (convex outline). */
  plate(pts: V3[], mat: number, bevel = 1, tone = 0) {
    const P = pts.map((p) => this.at(p)), n = P.length; let area = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, zm = 0;
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n]; area += a[0] * b[1] - b[0] * a[1]; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); zm += pts[i][2] / n; }
    if (Math.abs(area) < 0.4) return;
    const sg = area > 0 ? 1 : -1;
    for (let y = Math.max(0, Math.floor(y0)); y <= Math.min(this.h - 1, y1); y++) for (let x = Math.max(0, Math.floor(x0)); x <= Math.min(this.w - 1, x1); x++) {
      const px = x + 0.5, py = y + 0.5; let dm = 1e9, ex = 0, ey = 0, inside = true, zw = 0, zs = 0;
      for (let i = 0; i < n && inside; i++) {
        const a = P[i], b = P[(i + 1) % n], vx = b[0] - a[0], vy = b[1] - a[1], l = Math.hypot(vx, vy) || 1, d = (((px - a[0]) * vy - (py - a[1]) * vx) / l) * -sg;
        if (d < 0) inside = false; else if (d < dm) { dm = d; ex = (vy / l) * sg; ey = (-vx / l) * sg; }
        const g = 1 / (0.3 + (px - a[0]) ** 2 + (py - a[1]) ** 2); zw += g; zs += g * pts[i][2];
      }
      if (!inside) continue;
      const k = dm < bevel ? (1 - dm / bevel) * 0.75 : 0;
      this.put(x, y, zw ? zs / zw : zm, mat, ex * k, ey * k, Math.sqrt(1 - k * k), tone);
    }
  }

  // ---- single pixels on top of what is there
  /** Stamps only land on parts from lo to hi: a face shows through the strands of the fringe, but never through a scarf or a hand. */
  lo = 0; hi = 1e9;
  px(x: number, y: number, z: number, b: Brush) {
    const X = Math.round(x), Y = Math.round(y); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) return;
    const i = Y * this.w + X;
    if (this.m[i] && (this.part[i] < this.lo || this.part[i] > this.hi)) return;
    if (!this.m[i]) {
      if (b.air && b.em) { this.em[i] = rgba(b.em); return; }
      if (!b.make) return;
      this.put(X, Y, z, b.mat ?? 1, 0, 0, 1);
    } else if (b.air && !b.make) { if (z < this.z[i]) return; }
    else if (z + this.lift < this.z[i] - 0.01) return;
    if (b.make && b.mat) { this.z[i] = Math.max(this.z[i], z + this.lift); this.part[i] = this.cur; this.nx[i] = 0; this.ny[i] = -0.2; this.nz[i] = 0.98; this.adj[i] = this.bias; this.em[i] = 0; }
    if (b.mat) this.m[i] = b.mat;
    if (b.tone) this.adj[i] += b.tone;
    if (b.em) this.em[i] = rgba(b.em);
  }
  /** One pixel at a point of the figure. */
  dot(p: V3, b: Brush, dx = 0, dy = 0) { const q = this.at(p); this.px(q[0] + dx, q[1] + dy, p[2], b); }
  line(p: V3, q: V3, b: Brush) {
    const a = this.at(p), c = this.at(q), n = Math.max(1, Math.ceil(Math.max(Math.abs(c[0] - a[0]), Math.abs(c[1] - a[1]))));
    for (let i = 0; i <= n; i++) { const t = i / n; this.px(a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t, p[2] + (q[2] - p[2]) * t, b); }
  }
  /** Hand-set pixels: one character each. The picture stays upright and is never scaled, so faces stay as they were drawn. */
  stamp(p: V3, rows: string[], key: Record<string, Brush>, ax = 0, ay = 0) {
    const q = this.at(p), X = Math.round(q[0]) - ax, Y = Math.round(q[1]) - ay, qt = Math.round(this.rot / (Math.PI / 2)) & 3;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) {
      const b = key[rows[j][i]]; if (!b) continue;
      if (!qt) this.px(X + i, Y + j, p[2], b);
      else { const u = i - ax, v = j - ay, x = qt === 1 ? -v : qt === 2 ? -u : v, y = qt === 1 ? u : qt === 2 ? -v : -u; this.px(Math.round(q[0]) + x, Math.round(q[1]) + y, p[2], b); }
    }
  }
  light(p: V3, col: string, power: number, r: number) { const q = this.at(p); this.lights.push({ x: q[0], y: q[1], z: p[2] + 5, v: rgba(col), p: power, r }); }
  /** A soft glow in the air round a point, and its light on the figure. */
  glow(p: V3, r: number, col: string, power: number) {
    if (power <= 0) return;
    this.light(p, col, power, r * 3.2);
    const q = this.at(p), base = col.slice(0, 7);
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
      const d = Math.hypot(i, j) / r; if (d > 1) continue;
      const X = Math.round(q[0] + i), Y = Math.round(q[1] + j); if (X < 0 || Y < 0 || X >= this.w || Y >= this.h) continue;
      const k = Y * this.w + X; if (this.m[k] || this.em[k]) continue;
      this.em[k] = rgba(base + Math.round(Math.min(0.5, (1 - d) * 0.7 * power + 0.05) * 255).toString(16).padStart(2, "0"));
    }
  }
  solid(i: number) { return this.m[i] > 0; }

  render(rim: string, rimK: number, outline = "#14111f"): Pix {
    const { w, h, m, nx, ny, nz, z, part, adj, em } = this, out = new Pix(w, h), rv = rgba(rim), L = this.lights, O = out.data, zk = 0.95 / this.zoom;
    const rr = rv & 255, rg = (rv >>> 8) & 255, rb = (rv >>> 16) & 255, step = this.step, dark = this.dark, form = (out.form = new Uint8Array(w * h).fill(UNKNOWN));
    for (let i = 0; i < form.length; i++) if (m[i]) form[i] = code(nx[i], ny[i], nz[i]) | (this.mats[m[i] - 1].spec > 2 ? SHINY : 0); else if (em[i]) form[i] = NOTHING;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mi = m[i];
      if (!mi) continue;
      const mat = this.mats[mi - 1], n = mat.ramp.length - 1, a = nx[i], b = ny[i], c = nz[i], zi = z[i], pi = part[i];
      let tone = 0.12 + 0.94 * Math.max(0, a * KEY[0] + b * KEY[1] + c * KEY[2]) + adj[i], shade = false; if (mat.calm) tone = 0.68 + (tone - 0.68) * mat.calm;
      for (let k = 1; k <= 5 && !shade; k++) {
        const qx = Math.round(x - k * 0.8), qy = Math.round(y - k); if (qx < 0 || qy < 0) break;
        const q = qy * w + qx; if (m[q] && part[q] !== pi && z[q] - zi >= k * zk + 0.4) shade = true;
      }
      const l = x > 0 ? i - 1 : -1, u = y > 0 ? i - w : -1, r = x < w - 1 ? i + 1 : -1, d = y < h - 1 ? i + w : -1;
      if (shade) tone = tone * 0.6;
      else if (l < 0 || !m[l] || u < 0 || !m[u]) tone += 0.13; // the lit edge that lifts dark clothes off a dark street
      else {
        if ((l >= 0 && m[l] && part[l] !== pi && z[l] < zi - 0.5) || (u >= 0 && m[u] && part[u] !== pi && z[u] < zi - 0.5)) tone += 0.09;
        else if ((r >= 0 && m[r] && part[r] !== pi && z[r] < zi - 0.5) || (d >= 0 && m[d] && part[d] !== pi && z[d] < zi - 0.5)) tone -= 0.1;
      }
      if (this.ink && ((r >= 0 && m[r] && part[r] !== pi && z[r] - zi >= 1) || (d >= 0 && m[d] && part[d] !== pi && z[d] - zi >= 1) || (l >= 0 && m[l] && part[l] !== pi && z[l] - zi >= 1) || (u >= 0 && m[u] && part[u] !== pi && z[u] - zi >= 1))) tone -= this.ink;
      step[i] = Math.max(0, Math.min(n, Math.round(harder(tone) * (n + 0.2) - 0.1))); dark[i] = shade ? 1 : 0;
    }
    const line = crisp({ w, h, m, part, z, em, step, top: (k) => this.mats[k - 1].ramp.length - 1 }, 0.7 * this.zoom ** -0.5, 1.3, true);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mi = m[i];
      if (!mi) continue;
      const mat = this.mats[mi - 1], n = mat.ramp.length - 1, a = nx[i], b = ny[i], c = nz[i], zi = z[i], r = x < w - 1 ? i + 1 : -1, shade = dark[i] > 0;
      if (line[i] === 1 && !em[i]) { const [lr, lg, lb] = lineOf(mat.ramp[0]); O[i] = ((255 << 24) | (lb << 16) | (lg << 8) | lr) >>> 0; continue; }
      let v = mat.ramp[step[i]], cr = v & 255, cg = (v >>> 8) & 255, cb = (v >>> 16) & 255;
      if (mat.spec > 0 && !shade) {
        const s = Math.max(0, a * HALF[0] + b * HALF[1] + c * HALF[2]);
        if (s > 1 - 0.035 * mat.spec) { v = mat.ramp[n]; cr = (cr + (v & 255) * 2) / 3; cg = (cg + ((v >>> 8) & 255) * 2) / 3; cb = (cb + ((v >>> 16) & 255) * 2) / 3; }
      }
      const g = a * 0.86 + b * 0.12 - c * 0.42;
      // the cool light only runs along the edge of the figure, never between two strands inside it
      if (g > 0.1 && rimK > 0 && (r < 0 || !m[r] || z[r] < zi - 4 || (x < w - 2 && !m[i + 2]))) { const k = Math.min(1, (g - 0.1) * 2.2) * rimK * (mat.calm ? 0.3 : 1); cr += rr * k; cg += rg * k; cb += rb * k; }
      for (const li of L) {
        const dx = li.x - x, dy = li.y - y, dz = li.z - zi, dist = Math.hypot(dx, dy, dz); if (dist >= li.r) continue;
        const f = 1 - dist / li.r, k = li.p * f * f * (0.2 + 0.8 * Math.max(0, (a * dx + b * dy + c * dz) / (dist || 1)));
        cr += (li.v & 255) * k; cg += ((li.v >>> 8) & 255) * k; cb += ((li.v >>> 16) & 255) * k;
      }
      const e = em[i];
      if (e) { const ea = (e >>> 24) / 255; cr = cr * (1 - ea) + (e & 255) * ea; cg = cg * (1 - ea) + ((e >>> 8) & 255) * ea; cb = cb * (1 - ea) + ((e >>> 16) & 255) * ea; }
      O[i] = ((255 << 24) | (Math.min(255, cb | 0) << 16) | (Math.min(255, cg | 0) << 8) | Math.min(255, cr | 0)) >>> 0;
    }
    out.outline(outline);
    // Light has no outline: glowing air goes round the finished figure.
    for (let i = 0; i < O.length; i++) if (!m[i] && em[i] && !O[i]) O[i] = em[i];
    return out;
  }
}

/** Two bones from a to b with the joint towards `pole`. Returns the joint and the end that can really be reached. */
export function reach(a: V3, b: V3, l1: number, l2: number, pole: V3): [V3, V3] {
  let dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], d = Math.hypot(dx, dy, dz) || 1e-3;
  const max = l1 + l2 - 0.15, min = Math.abs(l1 - l2) + 0.4, k = d > max ? max / d : d < min ? min / d : 1;
  dx *= k; dy *= k; dz *= k; d *= k;
  const ux = dx / d, uy = dy / d, uz = dz / d, m = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - m * m));
  const pd = pole[0] * ux + pole[1] * uy + pole[2] * uz; let px = pole[0] - ux * pd, py = pole[1] - uy * pd, pz = pole[2] - uz * pd; const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
  return [[a[0] + ux * m + px * hh, a[1] + uy * m + py * hh, a[2] + uz * m + pz * hh], [a[0] + dx, a[1] + dy, a[2] + dz]];
}

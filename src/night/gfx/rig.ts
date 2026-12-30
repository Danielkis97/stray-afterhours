// A small lit-sprite painter for the bosses (owner 11.11.: "as high quality as pixel bosses can get, with shading").
// Shapes are not painted in colours but as surfaces: every pixel remembers its material, which way it faces and how
// far it stands out. One lighting pass then turns that into pixels: a warm key light from the upper left, a coloured
// back light on the far side, shadows that the parts cast on each other and extra lights (a muzzle flash, a siren)
// that really fall across the figure. The result is quantised to hand-picked colour ramps, so it stays pixel art.
import { Pix, rgba } from "./pixel";
import { crisp, harder, lineOf, nightCloth } from "./crisp";
import { FLAT, NOTHING, SHINY, UNKNOWN, code } from "./form";

export type Light = { x: number; y: number; z: number; c: string; p: number; r: number };
export type Brush = { mat?: number; tone?: number; em?: string; make?: boolean; air?: boolean; own?: boolean; empty?: boolean }; // own: only on the part being painted; empty: only where nothing is // air: a bare glowing pixel where nothing is
type Mat = { ramp: number[]; spec: number; calm?: number };

const KEY = norm(-0.55, -0.66, 0.52);
const LEAN = [0, 1, 2, 3, 3, 4]; // k steps up towards the light are this many to the left: k times 0.85, in whole pixels
const HALF = norm(KEY[0], KEY[1], KEY[2] + 1);
function norm(x: number, y: number, z: number): [number, number, number] { const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }

export class Rig {
  readonly w: number;
  readonly h: number;
  ox = 0;
  oy = 0;
  lights: Light[] = [];
  /** Tone added to everything painted from now on (a far arm or leg sits a step darker). */
  bias = 0;
  /** Darkens a part where a part standing further out borders it: an inked line between limb and body. */
  ink = 0;
  /** Drawn lines between the parts and clean surfaces (gfx/crisp): for the figures one looks at closely. */
  crisp = false;
  /** Thickness of everything painted from now on: 1.3 while a large head is painted whose points are spread out just as much. */
  fat = 1;
  /** This stuff is lit as if all of it were one large round body (a head of hair) round (x, y): k of the shape of a single lock goes into that. */
  mass: { mat: number; x: number; y: number; r: number; k: number } | null = null;
  private ra = 0;
  private rc = 1;
  private rs = 0;
  private m: Uint8Array;
  private nx: Float32Array;
  private ny: Float32Array;
  private nz: Float32Array;
  private z: Float32Array;
  private part: Uint16Array;
  private adj: Float32Array;
  private em: Uint32Array;
  private mats: Mat[] = [];
  private cur = 0;
  private zc = 0;
  constructor(w: number, h: number) {
    this.w = w; this.h = h;
    const n = w * h;
    this.m = new Uint8Array(n); this.nx = new Float32Array(n); this.ny = new Float32Array(n); this.nz = new Float32Array(n);
    this.z = new Float32Array(n); this.part = new Uint16Array(n); this.adj = new Float32Array(n); this.em = new Uint32Array(n);
  }
  // A colour ramp from deepest shadow to highlight. spec > 0 adds a hard glint (metal, leather, glass).
  mat(ramp: string[], spec = 0) { const r = ramp.map(rgba); this.mats.push({ ramp: this.crisp ? nightCloth(r) : r, spec }); return this.mats.length; }
  /** A clean surface: this stuff takes on only k of the light and shadow (skin). */
  soften(mat: number, k: number) { const m = this.mats[mat - 1]; if (m) m.calm = k; }
  // Start a new part that stands z pixels out of the picture: higher parts shade the lower ones.
  begin(z: number) { this.cur++; this.zc = z; }
  // Turn everything painted from now on around the origin (ox, oy): a figure tipping over, a somersault.
  turn(a: number) { this.ra = a; this.rc = Math.cos(a); this.rs = Math.sin(a); }
  private T(x: number, y: number): [number, number] { return this.ra ? [x * this.rc - y * this.rs + this.ox, x * this.rs + y * this.rc + this.oy] : [x + this.ox, y + this.oy]; }

  private put(x: number, y: number, mat: number, nx: number, ny: number, nz: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x, M = this.mass;
    if (M && M.mat === mat) {
      const mx = this.ra ? M.x * this.rc - M.y * this.rs + this.ox : M.x + this.ox, my = this.ra ? M.x * this.rs + M.y * this.rc + this.oy : M.y + this.oy;
      let a = (x + 0.5 - mx) / M.r, b = (y + 0.5 - my) / M.r; const k = M.k; if (a * a + b * b > 0.846) { const l = Math.hypot(a, b); if (l > 0.92) { a *= 0.92 / l; b *= 0.92 / l; } }
      nx = nx * (1 - k) + a * k; ny = ny * (1 - k) + b * k; nz = nz * (1 - k) + Math.sqrt(1 - Math.min(0.85, a * a + b * b)) * k; const q = Math.hypot(nx, ny, nz) || 1; nx /= q; ny /= q; nz /= q;
    }
    this.m[i] = mat; this.nx[i] = nx; this.ny[i] = ny; this.nz[i] = nz; this.z[i] = this.zc; this.part[i] = this.cur; this.adj[i] = this.bias; this.em[i] = 0;
  }
  // A rounded lump. round < 1 flattens it (cloth over a belly instead of a ball).
  blob(cx: number, cy: number, rx: number, ry: number, mat: number, rot = 0, round = 1) {
    [cx, cy] = this.T(cx, cy); rot += this.ra; rx *= this.fat; ry *= this.fat;
    const R = Math.max(rx, ry) + 1, co = Math.cos(rot), si = Math.sin(rot);
    for (let y = Math.floor(cy - R); y <= cy + R; y++) for (let x = Math.floor(cx - R); x <= cx + R; x++) {
      const dx = x + 0.5 - cx, dy = y + 0.5 - cy, lx = (dx * co + dy * si) / rx, ly = (-dx * si + dy * co) / ry, d = lx * lx + ly * ly;
      if (d > 1) continue;
      const ax = (lx * co - ly * si) * round, ay = (lx * si + ly * co) * round;
      this.put(x, y, mat, ax, ay, Math.sqrt(Math.max(0.02, 1 - ax * ax - ay * ay)));
    }
  }
  // A limb: a tube from one joint to the next, r0 thick at the start and r1 at the end, with round ends.
  limb(x0: number, y0: number, x1: number, y1: number, r0: number, r1: number, mat: number, round = 1) {
    [x0, y0] = this.T(x0, y0); [x1, y1] = this.T(x1, y1); r0 *= this.fat; r1 *= this.fat;
    const R = Math.max(r0, r1) + 1, vx = x1 - x0, vy = y1 - y0, L2 = vx * vx + vy * vy || 1;
    for (let y = Math.floor(Math.min(y0, y1) - R); y <= Math.max(y0, y1) + R; y++) for (let x = Math.floor(Math.min(x0, x1) - R); x <= Math.max(x0, x1) + R; x++) {
      const px = x + 0.5, py = y + 0.5, t = Math.max(0, Math.min(1, ((px - x0) * vx + (py - y0) * vy) / L2));
      const r = r0 + (r1 - r0) * t, dx = px - (x0 + vx * t), dy = py - (y0 + vy * t), q = dx * dx + dy * dy, rr = r * r;
      if (q > rr * 1.000001 || ((q > rr * 0.999999 || r <= 0) && Math.hypot(dx, dy) > r)) continue; // the root only where it decides
      const ax = (dx / r) * round, ay = (dy / r) * round;
      this.put(x, y, mat, ax, ay, Math.sqrt(Math.max(0.02, 1 - ax * ax - ay * ay)));
    }
  }
  // A flat plate with a bevelled edge (convex outline).
  slab(pts: number[][], mat: number, bevel = 2) {
    const P = pts.map(([x, y]) => this.T(x, y));
    let area = 0, x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    const n = P.length, E: number[] = []; // every edge once: where it starts, which way it runs, how long it is
    for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], vx = b[0] - a[0], vy = b[1] - a[1]; area += a[0] * b[1] - b[0] * a[1]; x0 = Math.min(x0, a[0]); x1 = Math.max(x1, a[0]); y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); E.push(a[0], a[1], vx, vy, Math.hypot(vx, vy) || 1); }
    const sg = area > 0 ? 1 : -1, end = E.length;
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0), been = false; x <= x1; x++) {
      const px = x + 0.5, py = y + 0.5;
      let dm = 1e9, at = -1, inside = true;
      for (let i = 0; i < end; i += 5) {
        const d = (((px - E[i]) * E[i + 3] - (py - E[i + 1]) * E[i + 2]) / E[i + 4]) * -sg; // distance inside this edge
        if (d < 0) { inside = false; break; }
        if (d < dm) { dm = d; at = i; }
      }
      if (!inside) { if (been) break; continue; } // a plate has no dents: once out of it, the row is done
      been = true;
      const k = dm < bevel ? (1 - dm / bevel) * 0.8 : 0, ex = at < 0 ? 0 : (E[at + 3] / E[at + 4]) * sg, ey = at < 0 ? 0 : (-E[at + 2] / E[at + 4]) * sg;
      this.put(x, y, mat, ex * k, ey * k, Math.sqrt(1 - k * k));
    }
  }

  // ---- Detail on top of what is there: change the material, nudge the tone (folds, seams) or make it glow.
  // A brush with make: true also paints on empty pixels (flat, facing the viewer).
  px(x: number, y: number, b: Brush) {
    [x, y] = this.T(x, y); x = Math.round(x); y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const i = y * this.w + x;
    if (!this.m[i]) {
      if (b.air && b.em) { this.em[i] = rgba(b.em); return; }
      if (!b.make) return;
      this.put(x, y, b.mat ?? 1, 0, 0, 1);
    }
    if (b.empty) return;
    if (b.own && this.part[i] !== this.cur) return;
    if (b.mat) this.m[i] = b.mat;
    if (b.tone) this.adj[i] += b.tone;
    if (b.em) this.em[i] = rgba(b.em);
  }
  // Hand-drawn pixel art on top of the shapes: one character per pixel, `key` maps a character to a brush, anything
  // else is skipped. Faces are drawn this way (owner 17.11.: faces built up from shapes "never look good"): they move
  // with the head but never turn or scale, so every pixel stays where the artist put it.
  stamp(x: number, y: number, rows: string[], key: Record<string, Brush>) {
    x = Math.round(x); y = Math.round(y);
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < rows[j].length; i++) { const b = key[rows[j][i]]; if (b) this.px(x + i, y + j, b); }
  }
  rect(x: number, y: number, w: number, h: number, b: Brush) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, b); }
  disc(cx: number, cy: number, r: number, b: Brush) {
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 <= (r + 0.25) ** 2) this.px(x, y, b);
  }
  line(x0: number, y0: number, x1: number, y1: number, b: Brush, thick = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (thick === 1) this.px(x0, y0, b); else this.rect(x0 - (thick >> 1), y0 - (thick >> 1), thick, thick, b);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }

  /** The number of the part being painted; hand it to contour() to light up everything painted since. */
  get partNow() { return this.cur; }
  /** Is there a body at this pixel (not just glowing air)? */
  solid(i: number) { return this.m[i] > 0; }
  /** Energy running along the outline of the parts from `from` on: every pixel that borders air or a deeper part. */
  contour(from: number, col: string, inner?: string) {
    const { w, h, m, z, part, em } = this, hit: number[] = [];
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (!m[i] || part[i] < from || em[i]) continue;
      for (const q of [i - 1, i + 1, i - w, i + w]) if (!m[q] || (part[q] < from && z[i] - z[q] > 0.5)) { hit.push(i); break; }
    }
    for (const i of hit) em[i] = rgba(m[i - w] ? col : inner ?? col);
  }

  // The glowing pixels alone, as an emission map the renderer adds after the night (null if nothing glows).
  emission(): Pix | null {
    let any = false;
    const p = new Pix(this.w, this.h);
    for (let i = 0; i < this.em.length; i++) if (this.em[i]) { p.data[i] = this.em[i]; any = true; }
    return any ? p : null;
  }
  // The lighting pass. rim: colour of the back light on the far side, rimK its strength.
  render(rim = "#5a8cff", rimK = 0.5): Pix {
    const { w, h, m, nx, ny, nz, z, part, adj, em } = this, out = new Pix(w, h), rv = rgba(rim);
    const L = this.lights.map((l) => ({ x: this.T(l.x, l.y)[0], y: this.T(l.x, l.y)[1], z: l.z, v: rgba(l.c), p: l.p, r: l.r }));
    const step = new Int8Array(w * h), dark = new Uint8Array(w * h), form = (out.form = new Uint8Array(w * h).fill(UNKNOWN)); // the surfaces know which way they face (gfx/form)
    for (let i = 0; i < form.length; i++) if (m[i]) form[i] = (nz[i] > 0.995 ? FLAT : code(nx[i], ny[i], nz[i])) | (this.mats[m[i] - 1].spec > 2 ? SHINY : 0); else if (em[i]) form[i] = NOTHING;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mi = m[i]; if (!mi) continue;
      const mat = this.mats[mi - 1], n = mat.ramp.length - 1, a = nx[i], b = ny[i], c = nz[i];
      let tone = 0.1 + 0.95 * Math.max(0, a * KEY[0] + b * KEY[1] + c * KEY[2]) + adj[i];
      // Shadow cast by a part that stands further out, up and to the left (towards the light).
      let shade = false; const pi = part[i];
      for (let k = 1; k <= 5; k++) {
        const qx = x - LEAN[k], qy = y - k;
        if (qx < 0 || qy < 0) break;
        const q = qy * w + qx;
        if (part[q] !== pi && m[q] && z[q] - z[i] >= k * 0.9) { shade = true; break; }
      }
      if (shade) tone *= 0.55;
      else if (x === 0 || y === 0 || x === w - 1 || y === h - 1 || part[i - 1] !== pi || part[i + 1] !== pi || part[i - w] !== pi || part[i + w] !== pi) { // in the middle of a part there is no edge
        // Inner contours: a lit edge where a part rises above its neighbour, a dark one where it turns away.
        const l = x > 0 ? i - 1 : -1, u = y > 0 ? i - w : -1, r = x < w - 1 ? i + 1 : -1, d = y < h - 1 ? i + w : -1;
        if ((l >= 0 && m[l] && part[l] !== part[i] && z[l] < z[i]) || (u >= 0 && m[u] && part[u] !== part[i] && z[u] < z[i])) tone += 0.1;
        else if ((r >= 0 && m[r] && part[r] !== part[i] && z[r] < z[i]) || (d >= 0 && m[d] && part[d] !== part[i] && z[d] < z[i])) tone -= 0.14;
        if (this.ink && ((r >= 0 && m[r] && z[r] - z[i] >= 1) || (d >= 0 && m[d] && z[d] - z[i] >= 1) || (l >= 0 && m[l] && z[l] - z[i] >= 1) || (u >= 0 && m[u] && z[u] - z[i] >= 1))) tone -= this.ink;
      }
      if (mat.calm) tone = 0.68 + (tone - 0.68) * mat.calm;
      if (this.crisp) tone = harder(tone);
      step[i] = Math.max(0, Math.min(n, Math.round(tone * (n + 0.2) - 0.1))); dark[i] = shade ? 1 : 0;
    }
    const line = this.crisp ? crisp({ w, h, m, part, z, em, step, top: (k) => this.mats[k - 1].ramp.length - 1 }, 0.35, 0.8, true) : null;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, mi = m[i];
      if (!mi) { if (em[i]) out.data[i] = em[i]; continue; }
      const mat = this.mats[mi - 1], n = mat.ramp.length - 1, a = nx[i], b = ny[i], c = nz[i], shade = dark[i] > 0;
      if (line && line[i] === 1 && !em[i]) { const [r, g, b] = lineOf(mat.ramp[0]); out.data[i] = ((255 << 24) | (b << 16) | (g << 8) | r) >>> 0; continue; }
      let v = mat.ramp[step[i]];
      let cr = v & 255, cg = (v >>> 8) & 255, cb = (v >>> 16) & 255;
      if (mat.spec > 0 && !shade) {
        const s = Math.max(0, a * HALF[0] + b * HALF[1] + c * HALF[2]);
        if (s > 1 - 0.035 * mat.spec) { v = mat.ramp[n]; cr = (cr + (v & 255) * 2) / 3; cg = (cg + ((v >>> 8) & 255) * 2) / 3; cb = (cb + ((v >>> 16) & 255) * 2) / 3; }
      }
      // Back light: grazes the far side of every rounded form.
      const g = a * 0.86 + b * 0.12 - c * 0.42;
      if (g > 0.22 && rimK > 0) { const k = Math.min(1, (g - 0.22) * 2.2) * rimK * (mat.calm ? 0.3 : 1); cr += (rv & 255) * k; cg += ((rv >>> 8) & 255) * k; cb += ((rv >>> 16) & 255) * k; }
      for (const li of L) {
        const dx = li.x - x, dy = li.y - y, dz = li.z - z[i], dist = Math.hypot(dx, dy, dz);
        if (dist >= li.r) continue;
        const f = 1 - dist / li.r, k = li.p * f * f * (0.2 + 0.8 * Math.max(0, (a * dx + b * dy + c * dz) / (dist || 1)));
        cr += (li.v & 255) * k; cg += ((li.v >>> 8) & 255) * k; cb += ((li.v >>> 16) & 255) * k;
      }
      const e = em[i];
      if (e) { const ea = (e >>> 24) / 255; cr = cr * (1 - ea) + (e & 255) * ea; cg = cg * (1 - ea) + ((e >>> 8) & 255) * ea; cb = cb * (1 - ea) + ((e >>> 16) & 255) * ea; }
      out.data[i] = ((255 << 24) | (Math.min(255, cb | 0) << 16) | (Math.min(255, cg | 0) << 8) | Math.min(255, cr | 0)) >>> 0;
    }
    return out;
  }
}

// Two-bone reach: where the elbow or knee sits between a joint and its target. dir picks the side it bends to.
export function bend(ax: number, ay: number, bx: number, by: number, l1: number, l2: number, dir: number): [number, number, number, number] {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 0.001;
  const max = l1 + l2 - 0.5;
  if (d > max) { dx *= max / d; dy *= max / d; d = max; bx = ax + dx; by = ay + dy; }
  const k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), hgt = Math.sqrt(Math.max(0, l1 * l1 - k * k));
  return [ax + (dx / d) * k - (dy / d) * hgt * dir, ay + (dy / d) * k + (dx / d) * hgt * dir, bx, by];
}

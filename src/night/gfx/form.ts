// Which way every pixel of a body faces, hidden in the lowest bits of its colour (the contract: docs/FORM.md).
// The shader (gfx/gpu) reads it back from the finished picture, so nothing is drawn twice and every way to draw a sprite
// stays as it is. The painters that build a figure from surfaces (gfx/rig, gfx/walker_rig) know the directions, the
// Blender sheets bring theirs as a second picture (*.n.webp), and for everything drawn by hand `guess` works them out.
// Drawing only, no page needed: works in a worker and in a test.

/** What is needed of a Pix (gfx/pixel). */
export type Body = { w: number; h: number; data: Uint32Array; form: Uint8Array | null };

/** The 32 directions: x to the right, y DOWN, z towards the viewer. */
export const DIRS: readonly (readonly [number, number, number])[] = (() => {
  const out: [number, number, number][] = [[0, 0, 1]], rad = Math.PI / 180;
  for (const [n, polar] of [[6, 28], [11, 54], [14, 80]]) for (let k = 0; k < n; k++) { const a = (k / n) * Math.PI * 2, s = Math.sin(polar * rad); out.push([s * Math.cos(a), s * Math.sin(a), Math.cos(polar * rad)]); }
  return out;
})();
export const SHINY = 32;
/** In a list of directions: not known here, take what stands beside it (the dark edge). */
export const UNKNOWN = 255;
/** In a list of directions: cut out of paper. The painter gave it no curve, so the shape of the whole figure decides (64, or 96 if it shines). */
export const FLAT = 64;
/** In a list of directions: a spark, a beam, light. It carries nothing. */
export const NOTHING = 254;

// The light that is painted into the rendered pictures: how much brighter a direction is there than the mean, in the values as they stand in the
// picture (sRGB; to the power of 2.2 for linear light). Fitted by art/figures/forms_pack.py fit: neighbours of the same stuff that face different ways,
// least absolute error over all pairs of all sheets. The blue rim shows as light from the right (18, 30), its colour is too faint to stand apart.
export const BAKED_FIG: readonly number[] = [1.00, 0.92, 0.91, 0.94, 1.06, 1.15, 1.11, 0.92, 0.69, 0.67, 0.70, 0.93, 1.01, 1.12, 1.17, 1.15, 1.16, 1.15, 1.33, 0.93, 0.70, 0.70, 0.70, 0.70, 1.18, 1.11, 1.17, 1.18, 1.18, 1.20, 1.36, 1.15];
export const BAKED_PROP: readonly number[] = [1.09, 0.95, 0.95, 1.07, 1.14, 1.10, 1.08, 0.79, 0.73, 0.72, 0.84, 1.03, 1.08, 1.08, 1.09, 1.09, 1.07, 0.97, 0.79, 0.69, 0.56, 0.75, 0.76, 0.85, 1.01, 1.00, 0.95, 0.89, 0.92, 0.90, 0.85, 0.82];

const N = 128; let near: Uint8Array | null = null;
function table() {
  const t = new Uint8Array(N * N), D = new Float64Array(96); DIRS.forEach((d, i) => D.set(d, i * 3));
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    let x = ((i + 0.5) / N) * 2 - 1, y = ((j + 0.5) / N) * 2 - 1; const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; }
    const z = Math.sqrt(Math.max(0, 1 - x * x - y * y)); let best = -9, at = 0;
    for (let k = 0; k < 32; k++) { const q = x * D[k * 3] + y * D[k * 3 + 1] + z * D[k * 3 + 2]; if (q > best) { best = q; at = k; } }
    t[j * N + i] = at;
  }
  return (near = t);
}
/** The nearest of the 32 directions; what faces away counts as seen edge on. */
export function code(x: number, y: number, z: number): number {
  const t = near ?? table(), l = z > 0 ? Math.sqrt(x * x + y * y + z * z) : Math.sqrt(x * x + y * y); if (!(l > 0)) return 0;
  const i = ((x / l + 1) * (N / 2)) | 0, j = ((y / l + 1) * (N / 2)) | 0;
  return t[(j > N - 1 ? N - 1 : j) * N + (i > N - 1 ? N - 1 : i)];
}

// The value nearest to the old one that has the wanted low bits.
const closest = (bits: number) => { const m = 1 << bits, t = new Uint8Array(m * 256); for (let b = 0; b < m; b++) for (let c = 0; c < 256; c++) { let v = c - (c & (m - 1)) + b; if (v - c > m / 2 && v >= m) v -= m; else if (c - v > m / 2 && v + m < 256) v += m; t[b * 256 + c] = v; } return t; };
const TWO = closest(2), FOUR = closest(4);

/** Writes direction and column mark into every opaque pixel, in place. dirs: v per pixel (or UNKNOWN, NOTHING); null: `guess`. */
export function carry(p: Body, dirs: Uint8Array | null = p.form) {
  const { w, h, data } = p, form = dirs ? whole(p, dirs) : guess(p);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0, m = 0; x < w; x++, i++, m = m === 2 ? 0 : m + 1) {
    const c = data[i]; if (c < 0xff000000) continue; const v = form[i];
    if (v === NOTHING) data[i] = ((c & 0xff00ffff) | (TWO[768 + ((c >>> 16) & 255)] << 16)) >>> 0;
    else data[i] = (0xff000000 | (FOUR[((((v >> 4) & 3) << 2) | m) * 256 + ((c >>> 16) & 255)] << 16) | (TWO[((v >> 2) & 3) * 256 + ((c >>> 8) & 255)] << 8) | TWO[(v & 3) * 256 + (c & 255)]) >>> 0;
  }
}
/** What a pixel carries, without looking at its neighbours: v, and the column mark (3: nothing). */
export const read = (c: number): [v: number, mark: number] => [(c & 3) | (((c >>> 8) & 3) << 2) | (((c >>> 18) & 3) << 4), (c >>> 16) & 3];

/** All directions known: the dark edge takes them from the pixel beside it, what lies further off is guessed. */
function whole(p: Body, dirs: Uint8Array): Uint8Array {
  const { w, h, data } = p, n = w * h; let miss: number[] = [], paper = false, g: Uint8Array | null = null;
  for (let i = 0; i < n; i++) if (dirs[i] > 63 && data[i] >= 0xff000000) { if (dirs[i] === UNKNOWN) miss.push(i); else if (dirs[i] !== NOTHING) paper = true; }
  if (!miss.length && !paper) return dirs;
  const out = dirs.slice(), first = miss.length;
  if (paper) { g = guess(p); for (let i = 0; i < n; i++) if ((dirs[i] & 0xdf) === FLAT) out[i] = g[i] < 32 ? g[i] | (dirs[i] & SHINY) : 0; specks(p, out); }
  for (let round = 0; round < 3 && miss.length; round++) {
    const got: number[] = [], rest: number[] = [];
    for (const i of miss) {
      const x = i % w; let v = UNKNOWN;
      for (let k = 0; k < 8 && v === UNKNOWN; k++) { const u = x + NX[k], q = i + NX[k] + NY[k] * w; if (u >= 0 && u < w && q >= 0 && q < n && out[q] < 64 && data[q] >= 0xff000000) v = out[q]; }
      if (v === UNKNOWN) rest.push(i); else got.push(i, v);
    }
    for (let k = 0; k < got.length; k += 2) out[got[k]] = got[k + 1];
    if (!got.length) { miss = rest; break; } miss = rest;
  }
  if (miss.length) { if (miss.length > 12 || miss.length === first) g ??= guess(p); for (const i of miss) out[i] = g ? g[i] : 0; }
  return out;
}
/** A pixel that faces another way than all four beside it would be a dot in every light: it goes with them. */
function specks(p: Body, out: Uint8Array) {
  const { w, h } = p, K = (kin ??= Uint8Array.from({ length: 1024 }, (_, i) => { const a = DIRS[i >> 5], b = DIRS[i & 31]; return a[0] * b[0] + a[1] * b[1] + a[2] * b[2] > 0.72 ? 1 : 0; }));
  for (let y = 1; y < h - 1; y++) for (let x = 1, i = y * w + 1; x < w - 1; x++, i++) {
    const v = out[i]; if (v > 63) continue; const a = out[i - w], b = out[i + w], c = out[i - 1], d = out[i + 1], q = (v & 31) << 5;
    if (a > 63 || b > 63 || c > 63 || d > 63 || K[q | (a & 31)] || K[q | (b & 31)] || K[q | (c & 31)] || K[q | (d & 31)]) continue; out[i] = (K[((c & 31) << 5) | (d & 31)] ? c : a) & 31 | (v & SHINY);
  }
}
let kin: Uint8Array | null = null;
const NX = [0, 0, -1, 1, -1, 1, -1, 1], NY = [-1, 1, 0, 0, -1, -1, 1, 1];

// ---------------------------------------------------------------- directions for what was painted by hand
let room = 0, far: Uint8Array[] = [], seam: Uint8Array[] = [], kind = new Uint8Array(0), lum = new Uint8Array(0), gx = new Float32Array(0), gy = new Float32Array(0);
function roomFor(n: number) {
  if (n <= room) return; room = n; far = Array.from({ length: 8 }, () => new Uint8Array(n)); seam = Array.from({ length: 8 }, () => new Uint8Array(n));
  kind = new Uint8Array(n); lum = new Uint8Array(n); gx = new Float32Array(n); gy = new Float32Array(n);
}
// Eight ways to look for the next edge, first the four that one row from the top down can answer.
const LX = [-1, -1, 0, 1, 1, 1, 0, -1], LY = [0, -1, -1, -1, 0, 1, 1, 1], S = Math.SQRT1_2, UX = LX.map((x, k) => (LY[k] ? x * S : x)), UY = LY.map((y, k) => (LX[k] ? y * S : y));
const OUT = 0, IN = 1, LINE = 2, RIM = 3;
/**
 * Directions for a painted sprite. The silhouette is blown up: a wide plateau that faces the viewer and leans a little
 * upwards, sides that turn away over a few pixels. Drawn dark lines inside split it into parts that are round on their
 * own (an arm on a chest, a head on a collar). Light and shade inside one colour count as folds. Nothing is shiny.
 */
export function guess(p: Body): Uint8Array {
  const { w, h, data } = p, n = w * h, form = new Uint8Array(n).fill(UNKNOWN); roomFor(n + w); kind.fill(OUT, n, n + w); let area = 0;
  for (let i = 0; i < n; i++) { const c = data[i]; if (c >>> 24 > 200) { area++; kind[i] = IN; lum[i] = ((c & 255) * 77 + ((c >>> 8) & 255) * 150 + ((c >>> 16) & 255) * 29) >> 8; } else { kind[i] = OUT; lum[i] = 0; } }
  if (!area) return form;
  // The ink round the outside, and the dark lines inside: darker than what lies on both sides of them.
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
    if (kind[i] === OUT) continue; const v = lum[i];
    if (v < 54 && (x === 0 || kind[i - 1] === OUT || x === w - 1 || kind[i + 1] === OUT || y === 0 || kind[i - w] === OUT || y === h - 1 || kind[i + w] === OUT)) { kind[i] = RIM; continue; }
    if (v > 60 || x < 2 || y < 2 || x > w - 3 || y > h - 3) continue; const lim = v + 24;
    if ((dark(i - 1, i - 2, lim) && dark(i + 1, i + 2, lim)) || (dark(i - w, i - 2 * w, lim) && dark(i + w, i + 2 * w, lim))) kind[i] = LINE;
  }
  // A dark spot in the fur is no line: a line goes on, on two sides.
  for (let i = w + 1; i < n - w - 1; i++) if (kind[i] === LINE) { let m = 0; for (let k = 0; k < 8; k++) if (kind[i + LX[k] + LY[k] * w] >= LINE) m++; if (m < 2) kind[i] = IN; }
  // How far it is to the edge of the figure and to the next line, eight ways: each answer comes from the pixel before.
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) if (kind[i] === IN || kind[i] === LINE) for (let k = 0; k < 4; k++) step(k, x, y, i, w, h);
  for (let y = h - 1, i = n - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--, i--) if (kind[i] === IN || kind[i] === LINE) for (let k = 4; k < 8; k++) step(k, x, y, i, w, h);
  const R = Math.max(2.6, Math.min(6, Math.sqrt(area) * 0.13 + 0.6)), fall = curve(R, 1), soft = curve(Math.min(3.2, R * 0.7), 0.62);
  for (let i = 0; i < n; i++) {
    if (kind[i] !== IN) continue; let a = 0, b = 0;
    for (let k = 0; k < 8; k++) { const q = (k & 1) << 4, f = fall[q + far[k][i]], s = soft[q + seam[k][i]], v = f > s ? f : s; a += UX[k] * v; b += UY[k] * v; }
    // A fold: brighter on one side than on the other, but still the same stuff. Light comes from above on the left.
    const l = lum[i - 1], r = lum[i + 1], u = lum[i - w], d = lum[i + w];
    if (kind[i - 1] === IN && kind[i + 1] === IN) { const q = l - r; if ((q > 18 || q < -18) && q < 76 && q > -76 && alike(data[i - 1], data[i + 1])) a += q * 0.01; }
    if (kind[i - w] === IN && kind[i + w] === IN) { const q = u - d; if ((q > 18 || q < -18) && q < 76 && q > -76 && alike(data[i - w], data[i + w])) b += q * 0.01; }
    gx[i] = a; gy[i] = b;
  }
  for (let i = 0; i < n; i++) {
    if (kind[i] !== IN) continue; let a = gx[i] * 2, b = gy[i] * 2, m = 2;
    if (kind[i - 1] === IN) { a += gx[i - 1]; b += gy[i - 1]; m++; } if (kind[i + 1] === IN) { a += gx[i + 1]; b += gy[i + 1]; m++; }
    if (kind[i - w] === IN) { a += gx[i - w]; b += gy[i - w]; m++; } if (kind[i + w] === IN) { a += gx[i + w]; b += gy[i + w]; m++; }
    a = (a / m) * 0.54; b = (b / m) * 0.54 - 0.1; const l = a * a + b * b; if (l > 0.95) { const q = Math.sqrt(0.95 / l); a *= q; b *= q; form[i] = code(a, b, 0.224); } else form[i] = code(a, b, Math.sqrt(1 - l));
  }
  edge(p, form); return form;
}
/** The nearer or the second pixel is lighter: a line may be two pixels wide. */
const dark = (a: number, b: number, lim: number) => (kind[a] !== OUT && lum[a] > lim) || (kind[b] !== OUT && lum[b] > lim && kind[a] !== OUT);
function step(k: number, x: number, y: number, i: number, w: number, h: number) {
  const u = x + LX[k], v = y + LY[k], q = v * w + u, F = far[k], L = seam[k];
  if (u < 0 || v < 0 || u >= w || v >= h || kind[q] === OUT || kind[q] === RIM) { F[i] = 1; L[i] = 15; return; }
  const f = F[q] + 1; F[i] = f > 15 ? 15 : f; if (kind[q] === LINE) L[i] = 1; else { const l = L[q] + 1; L[i] = l > 15 ? 15 : l; }
}
/** How much an edge t steps away bends the surface; the second half is for the slanting ways, whose steps are longer. */
function curve(R: number, k: number) { const t = new Float32Array(32); for (let i = 1; i < 15; i++) for (const q of [0, 1]) { const d = 1 - ((q ? i * 1.4142 : i) - 1) / R; t[q * 16 + i] = d > 0 ? k * d * (0.35 + 0.65 * d) : 0; } return t; }
/** The same stuff in other light: the shares of red, green and blue stay about the same. */
function alike(a: number, b: number) {
  const r = a & 255, g = (a >>> 8) & 255, l = (a >>> 16) & 255, R = b & 255, G = (b >>> 8) & 255, B = (b >>> 16) & 255, s = r + g + l + 24, t = R + G + B + 24;
  return Math.abs(r * t - R * s) + Math.abs(g * t - G * s) + Math.abs(l * t - B * s) < s * t * 0.16;
}
/** Lines and the dark edge take the direction of the nearest pixel inside. */
function edge(p: Body, form: Uint8Array) {
  const { w, h } = p, n = w * h;
  for (let round = 0; round < 4; round++) {
    const got: number[] = []; let open = 0;
    for (let i = 0; i < n; i++) {
      if (form[i] !== UNKNOWN || kind[i] === OUT) continue; const x = i % w; let v = UNKNOWN;
      for (let k = 0; k < 8 && v === UNKNOWN; k++) { const u = x + NX[k], q = i + NX[k] + NY[k] * w; if (u >= 0 && u < w && q >= 0 && q < n && form[q] !== UNKNOWN) v = form[q]; }
      if (v === UNKNOWN) open++; else got.push(i, v);
    }
    for (let k = 0; k < got.length; k += 2) form[got[k]] = got[k + 1]; if (!open) return; if (!got.length) break;
  }
  for (let i = 0; i < n; i++) if (form[i] === UNKNOWN && kind[i] !== OUT) form[i] = 0;
}

/** A body painted by hand: from here on it carries directions, guessed if nobody knows them. */
export function solid<T extends Body>(p: T): T { p.form ??= guess(p); return p; }
/** What a move throws over a figure (sparks, beams) is light, not a body. */
export function light<T extends Body>(p: T): T { p.form = new Uint8Array(p.data.length).fill(NOTHING); return p; }
/** What a finished picture carries, to paint on it and `carry` it again. */
export function carried(data: Uint32Array): Uint8Array { const out = new Uint8Array(data.length).fill(UNKNOWN); for (let i = 0; i < out.length; i++) if (data[i] >= 0xff000000) { const [v, m] = read(data[i]); out[i] = m === 3 ? NOTHING : v; } return out; }
/** Directions from a sheet (*.n.webp): red is four times v, 255 where nothing was rendered. */
export const sheetForm = (px: Uint32Array): Uint8Array => { const out = new Uint8Array(px.length); for (let i = 0; i < out.length; i++) { const r = px[i] & 255; out[i] = r === 255 ? UNKNOWN : r >> 2; } return out; };
/** The same pixels seen in a mirror: the direction that lies nearest to the mirrored one. */
let mirror: Uint8Array | null = null;
export const mirrored = (v: number) => (v > 63 ? v : (mirror ??= Uint8Array.from({ length: 64 }, (_, i) => { const [x, y, z] = DIRS[i & 31]; return code(-x, y, z) | (i & 32); }))[v]);

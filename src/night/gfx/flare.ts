import { hash2 } from "../core/rng";
import { ramp } from "./fxbook";
import { pen, pixelsOf, surface } from "./surface";

// Light that goes off, and what stays behind of somebody who was just there. Two flipbooks, baked once and laid down in
// whole pixels:
//
//   flareFx    a burst of light as a lens sees it: a hot heart, a breath of halo, needles of different length that let go
//              of the middle and fly out, a long streak across, a thin two-coloured ring and a handful of sparks.
//   echoFx     the figure itself in the shades of one colour (its drawing stays readable), eaten away pixel by pixel from
//              the feet up, the last crumbs drifting off with a bright edge.

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
// Bright steps meet in a narrow seam; the faint ones at the rim thin out grain by grain, so no light ends in an edge.
const seam = (v: number, x: number, y: number) => { const i = Math.floor(v), t = v < 2 ? v - i : (v - i - 0.5) / 0.42 + 0.5; return t > (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16 ? i + 1 : i; };
const abgr = (hex: string, a: number) => { const n = parseInt(hex.slice(1), 16); return ((Math.round(a * 255) << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const canvasOf = (d: Uint32Array, w: number, h: number) => { const cv = surface(w, h), c = pen(cv), im = c.createImageData(w, h); new Uint32Array(im.data.buffer).set(d); c.putImageData(im, 0, 0); return cv; };
const out = (k: number) => 1 - (1 - k) * (1 - k) * (1 - k);

/** A white flash is cold at its edges, like the one on a camera. */
const COLD = ["#ffffff", "#f2f8ff", "#c4dcff", "#86a8ff", "#5a62e0", "#34309a"];
const shades = (pal: string) => (/^#fff/i.test(pal) ? COLD : ramp(pal));
const STEPS = [22, 32, 46, 64, 90, 124];
const flares = new Map<string, HTMLCanvasElement[]>();
const HEART = [0.82, 0.62, 0.36, 0.16, 0.06, 0, 0, 0], HALO = [0.5, 0.62, 0.52, 0.4, 0.27, 0.16, 0.08, 0.03], NEEDLE = [0.7, 1, 0.95, 0.82, 0.66, 0.48, 0.3, 0.14], STREAK = [1, 1, 0.8, 0.58, 0.4, 0.24, 0.12, 0.04], RING = [0, 0.5, 0.62, 0.55, 0.42, 0.3, 0.18, 0.08];
/** How bright every pixel of the eight pictures is, 0 to 7: the same for every colour, painted once for each size. */
type Levels = { W: number; H: number; at: (Uint8Array | undefined)[]; bake: (f: number) => Uint8Array };
const levels = new Map<number, Levels>();
function levelsOf(R: number): Levels {
  const hit = levels.get(R); if (hit) return hit;
  const W = Math.ceil(R * 1.5) * 2 + 1, H = Math.ceil(R * 1.04) * 2 + 1, cx = W >> 1, cy = H >> 1, n = BURST;
  // The needles, sorted into a table of directions: every pixel only asks the one it could belong to.
  const N = 13 + Math.round(R / 9), T = 720, needle = Array.from({ length: N }, (_, i) => { const h = hash2(i, R, 11), q = hash2(i, R, 23); return { a: ((i + 0.15 + hash2(i, R, 5) * 0.7) / N) * Math.PI * 2, l: R * (0.38 + 0.62 * h * h), w: 0.7 + q * (R > 40 ? 1.5 : 0.9), d: hash2(i, R, 31) * 0.22 }; });
  const near = new Int16Array(T); for (let i = 0; i < T; i++) { const a = (i / T) * Math.PI * 2; let b = 9; needle.forEach((q, j) => { const d = Math.abs(Math.atan2(Math.sin(a - q.a), Math.cos(a - q.a))); if (d < b) { b = d; near[i] = j; } }); }
  const sparks = Array.from({ length: 8 + Math.round(R / 6) }, (_, i) => ({ a: hash2(i, R, 41) * Math.PI * 2, v: 0.35 + hash2(i, R, 43) * 0.75, s: hash2(i, R, 47) > 0.72 ? 2 : 1, d: hash2(i, R, 53) * 0.35 }));
  const L: Levels = { W, H, at: new Array(n), bake: (f) => {
    const done = L.at[f]; if (done) return done;
    const k = f / (n - 1), d = new Uint8Array(W * H), heart = R * (0.44 - k * 0.14), far = R * (0.9 + k * 0.1), ring = R * (0.24 + 0.74 * out(k)), half = R * 1.46 * (0.55 + 0.45 * out(Math.min(1, k * 1.6)));
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const dx = x - cx, dy = y - cy, q = Math.sqrt(dx * dx + dy * dy); let v = 0;
      if (q < heart) { const g = 1 - q / heart; v += HEART[f] * 1.5 * g * Math.sqrt(g); }
      if (q < far) { const g = 1 - q / far; v += HALO[f] * g * g * g * (0.75 + 0.5 * hash2(Math.round(Math.atan2(dy, dx) * 7), 1, R)); }
      if (q > 1 && q < R) {
        const e = needle[near[Math.floor(((Math.atan2(dy, dx) + Math.PI * 2) / (Math.PI * 2)) * T) % T]], t = Math.max(0, Math.min(1, (k - e.d * 0.5) * 1.25)), from = e.l * out(t) * 0.8, to = e.l * (0.5 + 0.5 * out(Math.min(1, t * 2.4 + 0.25)));
        if (q >= from && q <= to) { const u = (q - from) / Math.max(1, to - from), side = Math.abs(dx * Math.sin(e.a) - dy * Math.cos(e.a)), w = e.w * (1 - u * 0.75) * (1 - k * 0.35) + 0.25; if (side < w) v += NEEDLE[f] * (side < w * 0.55 ? 0.95 : 0.5) * (1 - u * 0.45); }
        const o = Math.abs(q - ring); if (o < 0.75) v += RING[f] * (hash2(Math.round(Math.atan2(dy, dx) * 9), f, 7) < k * 0.75 ? 0 : 0.8);
      }
      const s = Math.abs(dx) / half; if (s < 1 && Math.abs(dy) <= 1) v += STREAK[f] * (1 - s) * (dy === 0 ? 1.15 : (1 - s) * 0.55 - k * 0.2);
      const l = Math.min(7, seam(v * 6, x, y)); if (l > 0) d[y * W + x] = l;
    }
    for (const q of sparks) { const t = k - q.d * 0.4; if (t <= 0 || t > 0.98 - q.d * 0.3) continue; const e = out(t) * q.v * R, x = Math.round(cx + Math.cos(q.a) * e), y = Math.round(cy + Math.sin(q.a) * e * 0.9 + t * t * R * 0.12), c = t < 0.4 ? 7 : t < 0.75 ? 5 : 4; for (let j = 0; j < q.s; j++) for (let i = 0; i < q.s; i++) if (x + i > 0 && x + i < W && y + j > 0 && y + j < H) d[(y + j) * W + x + i] = c; }
    return (L.at[f] = d);
  } };
  levels.set(R, L); return L;
}
const BURST = 8;
/** Paints the brightness of all sizes ahead of the night, one picture at a time; the colours are quick after that. */
export function* warmFlares(): Generator<void, void, void> { for (const R of STEPS) for (let f = 0; f < BURST; f++) { levelsOf(R).bake(f); yield; } }
export function flareFx(pal: string, r: number): HTMLCanvasElement[] {
  const R = STEPS.find((s) => r <= s) ?? STEPS[STEPS.length - 1], key = `${pal}:${R}`, hit = flares.get(key); if (hit) return hit;
  const P = shades(pal), { W, H, bake } = levelsOf(R);
  const lut = [0, abgr(P[3], 0.13), abgr(P[3], 0.27), abgr(P[3], 0.5), abgr(P[2], 0.72), abgr(P[1], 0.86), abgr(P[0], 0.95), abgr(P[0], 1)];
  const frames = Array.from({ length: BURST }, (_, f) => { const l = bake(f), d = new Uint32Array(W * H); for (let i = 0; i < d.length; i++) if (l[i]) d[i] = lut[l[i]]; return canvasOf(d, W, H); });
  flares.set(key, frames); return frames;
}

export const ECHO = 8, ECHO_UP = 10;
const echoes = new WeakMap<HTMLCanvasElement, Map<string, HTMLCanvasElement[]>>();
/** The figure `img` in the shades of `pal`, falling apart in ECHO steps. The pictures are ECHO_UP pixels higher than it. */
export function echoFx(img: HTMLCanvasElement, pal: string): HTMLCanvasElement[] {
  let m = echoes.get(img); if (!m) echoes.set(img, (m = new Map())); const hit = m.get(pal); if (hit) return hit;
  const P = shades(pal), src = pixelsOf(img), w = img.width, h = img.height, H = h + ECHO_UP, ink = [P[5], P[4], P[3], P[3], P[2], P[1]].map((c) => abgr(c, 1)), hot = abgr(P[0], 1), warm = abgr(P[1], 0.9);
  let top = h, foot = 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (src[y * w + x] >>> 24 > 40) { if (y < top) top = y; foot = y; }
  const frames: HTMLCanvasElement[] = [];
  for (let f = 0; f < ECHO; f++) {
    const d = new Uint32Array(w * H), gone = f / (ECHO - 1) * 1.55 - 0.12;
    for (let y = top; y <= foot; y++) for (let x = 0; x < w; x++) {
      const v = src[y * w + x]; if (v >>> 24 <= 40) continue;
      // Small clumps let go first, from the feet up.
      const age = gone - (1 - (y - top) / Math.max(1, foot - top)) * 0.55 - hash2(x >> 1, y >> 1, 3) * 0.6 - hash2(x, y, 9) * 0.16;
      if (age < 0) { const lum = (0.3 * (v & 255) + 0.59 * ((v >> 8) & 255) + 0.11 * ((v >> 16) & 255)) / 255; d[(y + ECHO_UP) * w + x] = age > -0.09 && f > 0 ? hot : ink[Math.min(5, Math.floor(lum * 6.6))]; }
      else if (age < 0.34 && hash2(x, y, 17) > 0.72) { const up = Math.round(age * 26), sx = x + Math.round((hash2(x, y, 19) - 0.5) * age * 14), sy = y + ECHO_UP - up; if (sx >= 0 && sx < w && sy >= 0) d[sy * w + sx] = age < 0.16 ? hot : warm; }
    }
    frames.push(canvasOf(d, w, H));
  }
  m.set(pal, frames); return frames;
}

/** The corners of a viewfinder closing around something, w by h pixels; `k` 0..1 over its life. */
export function finder(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, k: number) {
  const open = Math.round(9 * (1 - out(Math.min(1, k * 4)))), L = 6, a = k < 0.6 ? 1 : (1 - k) / 0.4; w += open * 2; h += open * 2; x -= open; y -= open; c.globalAlpha = Math.max(0, a);
  for (const [px, py, sx, sy] of [[x, y, 1, 1], [x + w, y, -1, 1], [x, y + h, 1, -1], [x + w, y + h, -1, -1]]) {
    const bar = (i: number, j: number, bw: number, bh: number) => c.fillRect(sx > 0 ? px + i : px - i - bw, sy > 0 ? py + j : py - j - bh, bw, bh);
    c.fillStyle = "#0d0a16"; bar(-1, -1, L + 2, 3); bar(-1, -1, 3, L + 2); c.fillStyle = "#ffffff"; bar(0, 0, L, 1); bar(0, 0, 1, L);
  }
  if (k < 0.5) { c.fillStyle = "#0d0a16"; c.fillRect(x + 4, y + 4, 4, 4); c.fillStyle = "#ff3a4a"; c.fillRect(x + 5, y + 5, 2, 2); }
  c.globalAlpha = 1;
}

import { hash2 } from "../core/rng";
import { flareFx } from "./flare";
import { ramp } from "./fxbook";
import { pen, pixelsOf, surface } from "./surface";

// The banner of an ultimate: a slanted band that rips across the picture with the fighter's face large in it. Everything
// is painted in the pixels of the world (two of the screen); nothing is stretched, tilted or blurred by the browser.

/** Two colours of a figure that belong together, so that a slope between them may be drawn finer. */
export const near = (a: number, b: number) => a === b || (!!(a >>> 24) === !!(b >>> 24) && Math.abs((a & 255) - (b & 255)) + Math.abs(((a >>> 8) & 255) - ((b >>> 8) & 255)) + Math.abs(((a >>> 16) & 255) - ((b >>> 16) & 255)) < 44);
/** Twice the size with the steps of every slope drawn finer; no colour is added. */
export function twice(src: Uint32Array, w: number, h: number): Uint32Array {
  const out = new Uint32Array(w * h * 4), at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : src[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = at(x, y), b = at(x, y - 1), d = at(x - 1, y), f = at(x + 1, y), v = at(x, y + 1), o = (y * w * 2 + x) * 2;
    const cut = (p: number, q: number, r: number, s: number) => near(p, q) && !near(p, r) && !near(q, s) && !near(p, e);
    out[o] = cut(d, b, f, v) ? d : e; out[o + 1] = cut(b, f, d, v) ? f : e;
    out[o + w * 2] = cut(d, v, f, b) ? d : e; out[o + w * 2 + 1] = cut(v, f, d, b) ? f : e;
  }
  return out;
}
/** Head and chest of a figure, four times as fine: what the band shows; axis: where the middle of the body is in it (a scarf or a wing may reach far to one side). */
type Bust = { cv: HTMLCanvasElement; axis: number };
function* bust(img: HTMLCanvasElement): Generator<void, Bust, void> {
  const W = img.width, H = img.height, src = new Uint32Array(img.getContext("2d", { willReadFrequently: true })!.getImageData(0, 0, W, H).data.buffer);
  let y0 = H, y1 = 0, x0 = W, x1 = 0; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (src[y * W + x] >>> 24 > 128) { y0 = Math.min(y0, y); y1 = y; break; }
  const high = Math.min(42, Math.round((y1 - y0) * 0.74)); // the short ones down to the belt as well, not to the knees
  for (let y = y0; y < Math.min(H, y0 + high); y++) for (let x = 0; x < W; x++) if (src[y * W + x] >>> 24 > 128) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); }
  const w = x1 - x0 + 3, h = high + 1; let px = new Uint32Array(w * h);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x0 - 1 + x, Y = y0 - 1 + y, v = X >= 0 && X < W && Y >= 0 && Y < H ? src[Y * W + X] : 0; px[y * w + x] = v >>> 24 > 128 ? (v | 0xff000000) >>> 0 : 0; }
  // An awakened figure carries light around it: only the figure itself stands on the band.
  const seen = new Uint16Array(w * h), size = [0]; for (let i = 0; i < px.length; i++) if (px[i] && !seen[i]) { const id = size.length, todo = [i]; size.push(0); seen[i] = id; for (let q; (q = todo.pop()) !== undefined;) { size[id]++; for (const k of [q - 1, q + 1, q - w, q + w]) if (px[k] && !seen[k]) { seen[k] = id; todo.push(k); } } }
  const main = size.indexOf(Math.max(...size)); for (let i = 0; i < px.length; i++) if (seen[i] !== main) px[i] = 0;
  yield; const half = twice(px, w, h); yield; px = twice(half, w * 2, h * 2) as Uint32Array<ArrayBuffer>; yield;
  const cv = Object.assign(document.createElement("canvas"), { width: w * 4, height: h * 4 }); cv.getContext("2d")!.putImageData(new ImageData(new Uint8ClampedArray(px.buffer as ArrayBuffer), w * 4, h * 4), 0, 0); return { cv, axis: (W / 2 - x0 + 1) * 4 };
}

// ---------------------------------------------------------------- the band
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], SLOPE = 0.105, INK = "#07060d";
const abgr = (hex: string) => { const n = parseInt(hex.slice(1), 16); return (0xff000000 | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0; };
const out = (k: number) => 1 - (1 - k) ** 3, part = (t: number, a: number, b: number) => Math.max(0, Math.min(1, (t - a) / (b - a)));
/** The cloth of the band before it is tilted: deep at its ends and edges, a grid of printed dots, tones that meet grain by grain. */
function cloth(P: number[], W: number, h: number, hot: number): HTMLCanvasElement {
  const cv = surface(W, h), c = pen(cv), im = c.createImageData(W, h), px = new Uint32Array(im.data.buffer);
  for (let y = 0; y < h; y++) for (let x = 0; x < W; x++) {
    const e = Math.abs((y + 0.5) / h - 0.5) * 2, far = Math.abs(x / W - hot) / Math.max(hot, 1 - hot); let v = 0.7 + far * far * 2.6 + e * e * 0.7;
    const r = (y / 6) | 0, gx = ((x + (r & 1) * 3) % 6) - 2.5, gy = (y % 6) - 2.5; if (gx * gx + gy * gy < (e * 1.15 + far * 0.6) ** 2 * 5) v += 0.8;
    px[y * W + x] = P[Math.max(0, Math.min(P.length - 1, Math.floor(v + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16)))];
  }
  c.putImageData(im, 0, 0); return cv;
}
/** The figure with a pale edge like a sticker and a dark one round that, the same figure in full light, and its bare shape. */
type Sticker = { full: HTMLCanvasElement; lit: HTMLCanvasElement; bare: HTMLCanvasElement; w: number; h: number; ax: number };
function* sticker({ cv: b, axis }: Bust, pale: number, tone: number): Generator<void, Sticker, void> {
  const p = 6, w = b.width + p * 2, h = b.height + p, src = new Uint32Array(w * h), from = pixelsOf(b); for (let y = 0; y < b.height; y++) src.set(from.subarray(y * b.width, (y + 1) * b.width), (y + p) * w + p);
  const at = (x: number, y: number) => x >= 0 && y >= 0 && x < w && (y >= h ? src[(h - 1) * w + x] : src[y * w + x]) > 0, ring: [number, number, number][] = [];
  for (let y = -5; y <= 5; y++) for (let x = -5; x <= 5; x++) { const d = x * x + y * y; if (d && d <= 27) ring.push([x, y, d <= 10 ? 1 : 2]); } ring.sort((q, r) => q[2] - r[2]);
  const full = src.slice(), lit = new Uint32Array(w * h), bare = new Uint32Array(w * h), ink = abgr(INK);
  for (let y = 0, i = 0; y < h; y++) { if (y % 6 === 5) yield; for (let x = 0; x < w; x++, i++) {
    const v = src[i]; if (v) { const up = (s: number) => { const q = (v >>> s) & 255; return Math.round(q + (255 - q) * 0.62); }; lit[i] = (0xff000000 | (up(16) << 16) | (up(8) << 8) | up(0)) >>> 0; bare[i] = tone; continue; }
    for (const [dx, dy, k] of ring) if (at(x + dx, y + dy)) { full[i] = k === 1 ? pale : ink; break; }
  } }
  const cv = (d: Uint32Array) => { const q = surface(w, h), c = pen(q), im = c.createImageData(w, h); new Uint32Array(im.data.buffer).set(d); c.putImageData(im, 0, 0); return q; };
  const a = cv(full); yield; const l = cv(lit); yield; return { full: a, lit: l, bare: cv(bare), w, h, ax: axis + p };
}
const stickers = new Map<string, Sticker>(), begun = new Map<string, Generator<void, Sticker, void>>();
function* figure(img: () => HTMLCanvasElement, color: string): Generator<void, Sticker, void> { const from = img(); yield; const b = yield* bust(from); return yield* sticker(b, abgr("#fff6e4"), tones(color)[4]); }
/** Paints what a banner will need a little further, as long as `ms` allows; true once it is there. */
export function cutAhead(key: string, img: () => HTMLCanvasElement, color: string, ms: number): boolean {
  const k = `${key}:${color}`; if (stickers.has(k)) return true;
  let it = begun.get(k); if (!it) { begun.clear(); begun.set(k, (it = figure(img, color))); }
  for (const t0 = performance.now(); ;) { const q = it.next(); if (q.done) { if (stickers.size > 5) stickers.clear(); stickers.set(k, q.value); begun.delete(k); return true; } if (performance.now() - t0 >= ms) return false; }
}
/** The figure of a banner, now: whatever has not been painted ahead is painted here. */
export function cutFigure(key: string, img: () => HTMLCanvasElement, color: string): Sticker { cutAhead(key, img, color, Infinity); return stickers.get(`${key}:${color}`)!; }
/** Five shades of a colour that stay a colour: yellow falls to amber and cream to sand, never to khaki. Then ink. */
function tones(color: string): number[] {
  const n = parseInt(color.slice(1, 7), 16), q = [n >> 16, (n >> 8) & 255, n & 255].map((v) => v / 255), hi = Math.max(...q), lo = Math.min(...q), l = (hi + lo) / 2, d = hi - lo;
  let s = d ? d / (1 - Math.abs(2 * l - 1)) : 0, h = d ? (hi === q[0] ? ((q[1] - q[2]) / d + 6) % 6 : hi === q[1] ? (q[2] - q[0]) / d + 2 : (q[0] - q[1]) / d + 4) * 60 : 40; if (l > 0.84) s *= 0.42;
  const top = Math.min(l, l > 0.84 ? 0.78 : 0.7), to = (k: number, turn: number) => { const H = h > 30 && h < 75 ? h - turn : h, L = top * k, C = (1 - Math.abs(2 * L - 1)) * s, f = (i: number) => { const w = (i + H / 30) % 12; return Math.round(255 * (L - (C / 2) * Math.max(-1, Math.min(w - 3, 9 - w, 1)))); }; return (0xff000000 | (f(4) << 16) | (f(8) << 8) | f(0)) >>> 0; };
  return [to(1, 0), to(0.84, 6), to(0.62, 13), to(0.4, 18), to(0.2, 20), abgr(INK)];
}

export type CutIn = { draw(t: number): void; /** middle of the band where the words begin, in screen pixels */ x: number; y: number; high: number; wide: number };
/** One banner on its canvas. `figure` is the fighter's portrait, or null when something else stands there (the icon of an evolution). */
export function cutIn(cv: HTMLCanvasElement, sw: number, sh: number, ms: number, color: string, figure: Sticker | null): CutIn {
  const low = Math.min(sw, sh), s = low < 620 ? 1 : low < 1200 ? 2 : low < 1700 ? 3 : 4, W = Math.ceil(sw / s), H = Math.ceil(sh / s), tall = H > W, h = tall ? 66 : 84;
  cv.width = W; cv.height = H; cv.style.width = `${W * s}px`; cv.style.height = `${H * s}px`;
  const c = cv.getContext("2d")!, r = ramp(color), fx = Math.round(W * (tall ? 0.2 : 0.235)), mid = Math.round(H * (tall ? 0.38 : 0.43)), base = cloth(tones(color), W, h, fx / W + 0.12), flat = surface(W, h), f = pen(flat), slip = (x: number) => Math.round((W / 2 - x) * SLOPE), burst = flareFx(color, tall ? 64 : 124);
  // Racing lines in three depths: the near ones long, bright and fast.
  const lines = Array.from({ length: 34 }, (_, i) => { const d = i % 3, q = hash2(i, 3, 71); return { y: Math.round(hash2(i, 5, 73) * (h - 8)) + 4, l: 26 + d * 44 + q * 60, w: d === 2 && q > 0.45 ? 2 : 1, v: 0.45 + d * 0.42 + q * 0.3, x: hash2(i, 7, 79) * 2, c: d === 2 ? r[1] : d ? r[2] : INK }; });
  // Every step of the slope is one strip; the whole band is drawn strip by strip and stays on whole pixels.
  const strips: [number, number, number][] = []; for (let x = 0, a = 0; x <= W; x++) if (x === W || slip(x) !== slip(a)) { strips.push([a, x - a, slip(a)]); a = x; }
  const body = figure && surface(figure.w, figure.h), front = figure ? Math.min(figure.w - figure.ax, 128) : 60;
  const show = (img: HTMLCanvasElement, x: number, open: number) => { // the figure on the band, cut off where the band ends
    const b = pen(body!), w = figure!.w, hgt = figure!.h, foot = mid + open + slip(x); b.globalCompositeOperation = "copy"; b.drawImage(img, 0, 0); b.globalCompositeOperation = "source-over";
    for (let q = 0; q < w; q += 3) { const cut = slip(x) - slip(x + q); if (cut > 0) b.clearRect(q, hgt - cut, 3, cut); } c.drawImage(body!, x, foot - hgt); return foot - hgt;
  };
  return {
    x: (fx + front + (tall ? 4 : 18)) * s, y: (mid + slip(fx + front)) * s, high: h * s, wide: (W * 0.94 - fx - front) * s,
    draw(t) {
      c.imageSmoothingEnabled = false; c.globalAlpha = 1; c.clearRect(0, 0, W, H); if (t >= ms) return;
      const back = part(t, ms - 300, ms - 40), gone = back * back, k = t < 60 ? 0.03 : Math.min(out(part(t, 60, 230)), 1 - gone), open = Math.max(1, Math.round((h / 2) * k));
      c.fillStyle = INK; c.globalAlpha = 0.42 * Math.min(part(t, 0, 120), 1 - back); c.fillRect(0, 0, W, H); c.globalAlpha = 1;
      if (t < 60 || k < 0.05) { // a cut of light from edge to edge before the band opens, and after it has closed
        const a = t < 60 ? 0 : Math.round(W * back), b = t < 60 ? Math.round(W * out(t / 60)) : W; c.fillStyle = r[0]; for (const [x, w, y] of strips) if (x + w > a && x < b) c.fillRect(Math.max(a, x), mid + y - 1, Math.min(b, x + w) - Math.max(a, x), 2); return;
      }
      f.drawImage(base, 0, 0);
      for (const q of lines) { const l = Math.round(q.l), x = Math.round(((q.x * W + t * q.v * 0.9) % (W + l * 2)) - l); f.fillStyle = q.c; f.fillRect(x, q.y, l, q.w); f.fillRect(x + (l >> 2), q.y - 1, l >> 1, q.w + (q.w > 1 ? 2 : 0)); }
      for (const [x, w, y] of strips) {
        const top = mid + y - open; c.fillStyle = INK; c.fillRect(x, top - 5, w, open * 2 + 10); c.drawImage(flat, x, (h >> 1) - open, w, open * 2, x, top, w, open * 2);
        c.fillStyle = r[1]; c.fillRect(x, top - 3, w, 2); c.fillRect(x, top + open * 2 + 1, w, 2);
      }
      if (t > 90 && t < 560) { const i = Math.min(burst.length - 1, Math.floor((t - 90) / 58)), img = burst[i]; c.drawImage(img, fx - (img.width >> 1), mid + slip(fx) - (img.height >> 1) - (figure ? 22 : 0)); }
      if (!figure) return;
      // In from the left past its place and back a little, then a slow drift; at the end it is torn away to the right.
      const e = part(t, 90, 260), come = e < 1 ? out(e) * 1.07 : 1.07 - 0.07 * out(part(t, 260, 380)), x = Math.round(-figure.w + (fx - figure.ax + figure.w) * come + t * 0.007 + gone * W), quick = e < 1 || back > 0;
      for (const [d, a] of quick ? [[54, 0.35], [30, 0.6], [14, 0.85]] : [[16, 0.5], [8, 0.8]]) { c.globalAlpha = a; show(figure.bare, x - d, open); } c.globalAlpha = 1;
      const y0 = show(figure.full, x, open), sweep = part(t, 420, 760);
      if (sweep > 0 && sweep < 1) for (let y = 0; y < figure.h; y += 3) for (const [dx, n] of [[0, 7], [10, 3]]) { const q = Math.round(sweep * (figure.w + 110)) - 50 - Math.round(y * 0.4) + 34 + dx, a = Math.max(0, q), b = Math.min(figure.w, q + n), lim = figure.h - (slip(x) - slip(x + a)) - 13 * SLOPE; if (b > a && y + 3 < lim) c.drawImage(figure.lit, a, y, b - a, 3, x + a, y0 + y, b - a, 3); }
    },
  };
}

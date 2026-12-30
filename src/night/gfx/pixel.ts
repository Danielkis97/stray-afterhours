// A tiny pixel-painting library. Everything is painted into an RGBA buffer
// without anti-aliasing so sprites stay crisp when the low-res frame is scaled.
import { pen, surface } from "./surface";
import { UNKNOWN, carry, mirrored } from "./form";

export type Color = string;

const parsed = new Map<string, number>();
let lastC = "", lastV = 0; // a painter asks for the same colour many times in a row
export function rgba(color: Color): number {
  if (color === lastC) return lastV;
  let v = parsed.get(color);
  if (v !== undefined) { lastC = color; lastV = v; return v; }
  let s = color.replace("#", "");
  if (s.length === 3) s = s.split("").map((c) => c + c).join("");
  const r = parseInt(s.slice(0, 2), 16), g = parseInt(s.slice(2, 4), 16), b = parseInt(s.slice(4, 6), 16);
  const a = s.length >= 8 ? parseInt(s.slice(6, 8), 16) : 255;
  v = ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
  parsed.set(color, v);
  return v;
}

export function mix(a: Color, b: Color, t: number): Color {
  const x = rgba(a), y = rgba(b);
  const ch = (v: number, s: number) => (v >>> s) & 255;
  const m = (s: number) => Math.round(ch(x, s) + (ch(y, s) - ch(x, s)) * t).toString(16).padStart(2, "0");
  return `#${m(0)}${m(8)}${m(16)}`;
}
export const darken = (c: Color, t = 0.35) => mix(c, "#0d0f1c", t);
export const lighten = (c: Color, t = 0.3) => mix(c, "#fff6df", t);

export class Pix {
  readonly w: number;
  readonly h: number;
  readonly data: Uint32Array;
  ox = 0;
  oy = 0;
  /** Which way every pixel of a body faces (gfx/form), null: not a body, or nobody has said so. */
  form: Uint8Array | null = null;
  constructor(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.data = new Uint32Array(w * h);
  }
  set(x: number, y: number, c: Color) {
    x = Math.round(x + this.ox);
    y = Math.round(y + this.oy);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    const v = rgba(c);
    const a = v >>> 24;
    if (a === 255) this.data[y * this.w + x] = v;
    else if (a > 0) this.data[y * this.w + x] = blend(this.data[y * this.w + x], v);
  }
  get(x: number, y: number) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return 0;
    return this.data[y * this.w + x];
  }
  solid(x: number, y: number) {
    return this.get(x, y) >>> 24 > 0;
  }
  rect(x: number, y: number, w: number, h: number, c: Color) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  hline(x: number, y: number, w: number, c: Color) {
    for (let i = 0; i < w; i++) this.set(x + i, y, c);
  }
  vline(x: number, y: number, h: number, c: Color) {
    for (let j = 0; j < h; j++) this.set(x, y + j, c);
  }
  ellipse(cx: number, cy: number, rx: number, ry: number, c: Color) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / (rx + 0.25), dy = (y + 0.5 - cy) / (ry + 0.25);
        if (dx * dx + dy * dy <= 1) this.set(x, y, c);
      }
  }
  disc(cx: number, cy: number, r: number, c: Color) {
    this.ellipse(cx, cy, r, r, c);
  }
  // Ellipse lit from the top-left like a sphere: highlight, base, core shadow.
  ball(cx: number, cy: number, rx: number, ry: number, base: Color, light: Color, shade: Color) {
    const x0 = Math.floor(cx - rx), x1 = Math.ceil(cx + rx), y0 = Math.floor(cy - ry), y1 = Math.ceil(cy + ry);
    for (let y = y0; y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const dx = (x + 0.5 - cx) / (rx + 0.25), dy = (y + 0.5 - cy) / (ry + 0.25);
        const d = dx * dx + dy * dy;
        if (d > 1) continue;
        const lit = -dx * 0.55 - dy * 0.8;
        this.set(x, y, lit > 0.45 && d < 0.75 ? light : lit < -0.35 && d > 0.45 ? shade : base);
      }
  }
  line(x0: number, y0: number, x1: number, y1: number, c: Color, thick = 1) {
    x0 = Math.round(x0); y0 = Math.round(y0); x1 = Math.round(x1); y1 = Math.round(y1);
    const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    for (;;) {
      if (thick === 1) this.set(x0, y0, c);
      else this.rect(x0 - (thick >> 1), y0 - (thick >> 1), thick, thick, c);
      if (x0 === x1 && y0 === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; x0 += sx; }
      if (e2 <= dx) { err += dx; y0 += sy; }
    }
  }
  poly(points: number[][], c: Color) {
    let minY = Infinity, maxY = -Infinity;
    for (const [, y] of points) { minY = Math.min(minY, y); maxY = Math.max(maxY, y); }
    for (let y = Math.floor(minY); y <= Math.ceil(maxY); y++) {
      const xs: number[] = [];
      const sy = y + 0.5;
      for (let i = 0; i < points.length; i++) {
        const [ax, ay] = points[i], [bx, by] = points[(i + 1) % points.length];
        if ((ay <= sy && by > sy) || (by <= sy && ay > sy)) xs.push(ax + ((sy - ay) / (by - ay)) * (bx - ax));
      }
      xs.sort((a, b) => a - b);
      for (let k = 0; k + 1 < xs.length; k += 2)
        for (let x = Math.round(xs[k]); x < Math.round(xs[k + 1]); x++) this.set(x, y, c);
    }
  }
  // Wrap every opaque pixel with an ink outline that takes the neighbour's hue.
  outline(ink: Color = "#14111f", tinted = true) {
    const src = this.data.slice();
    const inkV = rgba(ink);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (src[i] >>> 24) continue;
        let n = 0;
        if (x > 0 && src[i - 1] >>> 24 > 128) n = src[i - 1];
        else if (x < this.w - 1 && src[i + 1] >>> 24 > 128) n = src[i + 1];
        else if (y > 0 && src[i - this.w] >>> 24 > 128) n = src[i - this.w];
        else if (y < this.h - 1 && src[i + this.w] >>> 24 > 128) n = src[i + this.w];
        if (!n) continue;
        this.data[i] = tinted ? mixV(inkV, n, 0.22) : inkV;
      }
  }
  // Selective outline (owner 28.10.: "cleaner, cooler characters"): instead of one flat ink line all round, the line
  // takes on the colour it borders where light falls (top and left), stays near-black underneath and on the far side,
  // so a figure reads as lit and grounded. Stray single pixels are dropped first.
  selout(ink: Color = "#14111f", lit = 0.45, side = 0.2) {
    const W = this.w, H = this.h, d = this.data;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (!(d[i] >>> 24)) continue;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.solid(x + dx, y + dy)) n++;
      if (!n) d[i] = 0;
    }
    const src = d.slice(), inkV = rgba(ink);
    const at = (x: number, y: number) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : src[y * W + x] >>> 24 > 128 ? src[y * W + x] : 0);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = y * W + x;
      if (src[i] >>> 24) continue;
      const below = at(x, y + 1), right = at(x + 1, y), left = at(x - 1, y), above = at(x, y - 1);
      if (below) d[i] = mixV(inkV, below, lit);
      else if (right) d[i] = mixV(inkV, right, lit * 0.8);
      else if (left) d[i] = mixV(inkV, left, side);
      else if (above) d[i] = inkV;
    }
  }
  // Recolour a 1px rim on the light-facing side and a shade on the far side.
  rim(light: Color, shade: Color, lightAlpha = 0.5, shadeAlpha = 0.4) {
    const src = this.data.slice();
    const lv = rgba(light), sv = rgba(shade);
    for (let y = 0; y < this.h; y++)
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (src[i] >>> 24 < 200) continue;
        const up = y === 0 || src[i - this.w] >>> 24 < 200;
        const left = x === 0 || src[i - 1] >>> 24 < 200;
        const down = y === this.h - 1 || src[i + this.w] >>> 24 < 200;
        const right = x === this.w - 1 || src[i + 1] >>> 24 < 200;
        if (up || left) this.data[i] = mixV(src[i], lv, lightAlpha);
        else if (down || right) this.data[i] = mixV(src[i], sv, shadeAlpha);
      }
  }
  // Paint the whole silhouette with one colour (hit flash, spawn ghost).
  silhouette(c: Color) {
    const v = rgba(c);
    for (let i = 0; i < this.data.length; i++) if (this.data[i] >>> 24) this.data[i] = v;
    this.form = null;
  }
  draw(other: Pix, x: number, y: number, flip = false) {
    const from = other.form; if (from && !this.form) this.form = new Uint8Array(this.data.length).fill(UNKNOWN); const to = this.form;
    for (let j = 0; j < other.h; j++)
      for (let i = 0; i < other.w; i++) {
        const v = other.data[j * other.w + (flip ? other.w - 1 - i : i)];
        if (!(v >>> 24)) continue;
        const tx = x + i, ty = y + j;
        if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
        this.data[ty * this.w + tx] = v >>> 24 === 255 ? v : blend(this.data[ty * this.w + tx], v);
        if (to && v >>> 24 === 255) { const f = from ? from[j * other.w + (flip ? other.w - 1 - i : i)] : UNKNOWN; to[ty * this.w + tx] = flip ? mirrored(f) : f; }
      }
  }
  /** As a picture address for the interface. Painted in main memory: reading a canvas back from a busy graphics card
   *  can stall the game for a quarter of a second. */
  url(): string { return this.canvas().toDataURL(); }
  canvas(): HTMLCanvasElement {
    if (this.form) carry(this);
    const c = surface(this.w, this.h), ctx = pen(c);
    const img = ctx.createImageData(this.w, this.h);
    new Uint32Array(img.data.buffer).set(this.data);
    ctx.putImageData(img, 0, 0);
    return c;
  }
}

function mixV(a: number, b: number, t: number) {
  const r = ((a & 255) * (1 - t) + (b & 255) * t) | 0;
  const g = (((a >>> 8) & 255) * (1 - t) + ((b >>> 8) & 255) * t) | 0;
  const bl = (((a >>> 16) & 255) * (1 - t) + ((b >>> 16) & 255) * t) | 0;
  return ((255 << 24) | (bl << 16) | (g << 8) | r) >>> 0;
}
function blend(dst: number, src: number) {
  const a = (src >>> 24) / 255;
  const da = dst >>> 24;
  if (!da) return src;
  const r = ((src & 255) * a + (dst & 255) * (1 - a)) | 0;
  const g = (((src >>> 8) & 255) * a + ((dst >>> 8) & 255) * (1 - a)) | 0;
  const b = (((src >>> 16) & 255) * a + ((dst >>> 16) & 255) * (1 - a)) | 0;
  const outA = Math.min(255, da + (src >>> 24));
  return ((outA << 24) | (b << 16) | (g << 8) | r) >>> 0;
}

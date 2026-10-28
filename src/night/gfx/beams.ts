import { Pix } from "./pixel";
import { hash2 } from "../core/rng";
import { ramp } from "./fxbook";

// Pixel beams (owner 28.10.: "no cheap vectors, more depth and detail on lasers"). A beam is a strip baked once per
// style, colour, width and frame, tileable along its length, and laid down rotated between two points. Lasers burn
// white in the middle, step out through their ramp to a dark rim and a dithered halo with sparks drifting in it;
// bright energy pulses run down the core. Water is lit from above, darker underneath, foamy and full of bubbles,
// with a ragged edge and drops breaking off. Both animate in 4 frames.
export type BeamStyle = "laser" | "water";
const L = 48; // strip length, one full period of every pattern
const cache = new Map<string, HTMLCanvasElement>();
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
const TAU = Math.PI * 2;
// Periodic wobble along the strip so the tiles join without a seam.
const wave = (x: number, f: number, a: number, b: number) => a * Math.sin((x / L) * TAU * 3 + f * 1.57) + b * Math.sin((x / L) * TAU * 7 - f * 2.1);
const WATER = ["#ffffff", "#e8faff", "#a8e8ff", "#5ac0f0", "#2a84d8", "#1e4a9a", "#14285a", "#0e1a3a"];

export function beamStrip(style: BeamStyle, pal: string, w: number, frame: number): HTMLCanvasElement {
  const W = Math.max(2, Math.min(14, Math.round(w))), f = frame & 3, key = `${style}:${pal}:${W}:${f}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const halo = style === "laser" ? Math.round(W * 0.6) + 2 : 4, H = W * 2 + halo * 2 + 2, cy = H / 2;
  const p = new Pix(L, H);
  if (style === "laser") {
    const P = ramp(pal);
    for (let x = 0; x < L; x++) {
      // Solid stepped bands, no dither (it turns into a maze pattern once the beam is rotated): white-hot core, two
      // tints, the colour, a deep shade and a dark rim, then a ragged glow band in the colour and a fainter one outside.
      const edge = 1 + wave(x, f, 0.08, 0.05), glow = 1 + wave(x + 9, f + 1, 0.2, 0.12) + 0.12 * Math.sin((x / L) * TAU * 11 + f);
      for (let y = 0; y < H; y++) {
        const d = Math.abs(y + 0.5 - cy) / (W * 0.5);
        const k = d / edge;
        if (k < 0.3) p.set(x, y, P[0]);
        else if (k < 0.52) p.set(x, y, P[1]);
        else if (k < 0.74) p.set(x, y, P[2]);
        else if (k < 0.9) p.set(x, y, P[3]);
        else if (k < 1.02) p.set(x, y, P[4]);
        else if (k < 1.12) p.set(x, y, P[5]);
        else if (d < 1.12 + (halo / W) * 0.9 * glow) p.set(x, y, P[4]);
        else if (d < 1.12 + (halo / W) * 1.6 * glow) p.set(x, y, P[5]);
      }
      // Energy pulses running down the core: long bright slugs that swell the beam where they pass.
      for (let i = 0; i < 2; i++) {
        const at = ((i * L) / 2 + f * (L / 8)) % L, dx = Math.min(Math.abs(x - at), L - Math.abs(x - at));
        if (dx > 8) continue;
        const half = Math.max(1, Math.round((W * 0.5 + 1) * (1 - dx / 9)));
        for (let y = Math.floor(cy - half); y < cy + half; y++) p.set(x, y, Math.abs(y + 0.5 - cy) < half * 0.55 ? P[0] : P[1]);
      }
    }
    // A few sparks flying off the beam.
    for (let i = 0; i < 4; i++) {
      const sx = Math.floor((hash2(i, W, 3) * L + f * 7) % L), side = i & 1 ? 1 : -1, sy = Math.round(cy + side * (W * 0.5 + halo * (1.1 + hash2(i, f, 9) * 0.6)));
      if (sy > 0 && sy < H - 1) { p.set(sx, sy, P[0]); p.set(sx - 1, sy, P[2]); p.set(sx + 1, sy, P[2]); p.set(sx, sy - 1, P[2]); p.set(sx, sy + 1, P[2]); }
    }
  } else {
    const P = WATER;
    for (let x = 0; x < L; x++) {
      const top = 1 + wave(x, f, 0.16, 0.1), bot = 1 + wave(x + 17, f + 2, 0.14, 0.1);
      for (let y = 0; y < H; y++) {
        const off = (y + 0.5 - cy) / (W * 0.5), d = off < 0 ? -off / top : off / bot;
        if (d > 1) continue;
        // Lit from above: pale crest, a deep blue body, a shadowed underside and a dark lip at the very bottom.
        const o = off < 0 ? -d : d;
        const i = o < -0.62 ? 2 : o < -0.15 ? 3 : o < 0.4 ? ((x + y + f) % 5 === 0 ? 3 : 4) : o < 0.8 ? 5 : 6;
        p.set(x, y, P[i]);
      }
      // A glossy highlight line and a foam streak riding the crest, both broken into dashes.
      const crest = Math.round(cy - W * 0.3), gloss = Math.round(cy - W * 0.08);
      if (hash2(Math.floor((x + f * 6) / 3), 1, W) > 0.35) p.set(x, crest, P[0]);
      if (hash2(Math.floor((x + f * 6) / 5), 2, W) > 0.5) p.set(x, gloss, P[2]);
    }
    // Bubbles carried along: tiny rings with a glint.
    for (let i = 0; i < 4; i++) {
      const bx = Math.floor((hash2(i, W, 5) * L + f * 6) % L), by = Math.round(cy + (hash2(i, W, 6) - 0.3) * W * 0.5), br = W > 6 ? 2 : 1;
      p.set(bx - br, by, P[1]); p.set(bx + br, by, P[1]); p.set(bx, by - br, P[1]); p.set(bx, by + br, P[2]); p.set(bx - 1, by - 1, P[0]);
    }
    // Drops breaking off above and below.
    for (let i = 0; i < 5; i++) {
      const dx = Math.floor((hash2(i, f, 11) * L) % L), side = i & 1 ? 1 : -1, dy = Math.round(cy + side * (W * 0.5 + 1 + hash2(i, f, 12) * 3));
      if (dy >= 1 && dy < H - 1) { p.set(dx, dy, P[2]); p.set(dx, dy + side, P[4]); }
    }
    p.outline("#14111f", false);
  }
  const cv = p.canvas();
  cache.set(key, cv);
  return cv;
}

// Lay a beam from (x0, y0) to (x1, y1) in screen pixels. The strip tiles are joined unrotated on a scratch canvas
// first and the whole beam is turned once, so no seams open between tiles. The pattern scrolls along (water flows,
// pulses run); grow (0..1) is how far it has reached yet.
let scratch: HTMLCanvasElement | null = null;
export function drawBeam(c: CanvasRenderingContext2D, style: BeamStyle, pal: string, w: number, x0: number, y0: number, x1: number, y1: number, t: number, alpha = 1, grow = 1) {
  const len = Math.round(Math.hypot(x1 - x0, y1 - y0) * Math.max(0, Math.min(1, grow)));
  if (len < 2) return;
  const strip = beamStrip(style, pal, w, Math.floor(t * (style === "water" ? 14 : 18))), H = strip.height;
  const scroll = Math.floor((t * (style === "water" ? 120 : 200)) % L);
  scratch ??= document.createElement("canvas");
  if (scratch.width < len || scratch.height < H) { scratch.width = Math.max(scratch.width, len + 64); scratch.height = Math.max(scratch.height, H); }
  const s = scratch.getContext("2d")!;
  s.clearRect(0, 0, len, H);
  for (let at = -scroll; at < len; at += L) s.drawImage(strip, at, 0);
  c.save();
  c.translate(Math.round(x0), Math.round(y0));
  c.rotate(Math.atan2(y1 - y0, x1 - x0));
  c.globalAlpha = alpha;
  c.drawImage(scratch, 0, 0, len, H, 0, -Math.floor(H / 2), len, H);
  c.restore();
  c.globalAlpha = 1;
}

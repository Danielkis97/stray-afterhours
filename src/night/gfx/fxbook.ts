import { Pix, rgba } from "./pixel";
import { hash2 } from "../core/rng";
import { volumeBook } from "./fxsheet";
import { lazily } from "./lazy";

// Hand-painted pixel flipbooks for hit effects (owner 27.10.: "much better, detailed, hand-painted effects").
// Built the way pixel artists animate effects frame by frame in top roguelites: a 1-2 frame white flash, a body
// shaded with a short colour ramp lit from the upper left, hard clean bands instead of gradients,
// and a dissipation where holes eat in, the colours cool and the shape breaks into flecks. Everything is baked
// once per size bucket and drawn 1:1 in world pixels, so it stays as crisp as the sprites.

// Ramps run light to dark: 0 white-hot, 1 pale, 2 bright, 3 mid, 4 deep, 5 darkest; 6-7 smoke.
export const RAMP: Record<string, string[]> = {
  fire: ["#ffffff", "#fff3b0", "#ffd04a", "#ff8a24", "#e0441a", "#8a1e1a", "#5a3a40", "#2e2230"],
  frost: ["#ffffff", "#e8fbff", "#a8ecff", "#5ac8ff", "#2a84d8", "#1e3e8a", "#3a4a68", "#22283e"],
  volt: ["#ffffff", "#f4ecff", "#d4b8ff", "#a77cff", "#6a3ae0", "#341c8a", "#3a3060", "#201a36"],
  toxic: ["#ffffff", "#efffc0", "#b8f45a", "#6ad83a", "#2e9a30", "#165a28", "#2e4a34", "#1a2a20"],
  shadow: ["#ffffff", "#f0d8ff", "#c88aff", "#8a3ad8", "#541c9a", "#26104a", "#2a1a3e", "#140c22"],
  blade: ["#ffffff", "#f4faff", "#c8e4ff", "#8ab4e0", "#4a6a9a", "#26324e", "#3a4058", "#1e2230"],
  bone: ["#ffffff", "#fbf4e2", "#eadcb8", "#c8b488", "#8a7658", "#4a3e30", "#4a4440", "#26221e"],
  dust: ["#fff4e0", "#e8d4b0", "#c8a87a", "#9a7a54", "#6a5038", "#3e2e22", "#5a4e48", "#2e2622"],
  laser: ["#ffffff", "#ffe0e0", "#ff8a8a", "#ff3a4a", "#c01a32", "#600c1e", "#3a2030", "#20101a"],
  cosmic: ["#ffffff", "#e0fdff", "#8af4ff", "#3ad0f0", "#2a7ad8", "#1e3a8a", "#2a3a5a", "#161e34"],
  none: ["#ffffff", "#fffaf0", "#ffe8b8", "#f0c88a", "#c8945a", "#7a5232", "#4a4658", "#26222e"],
};
const INK = "#140e18";
// Any hex colour can serve as a ramp: white, two tints, the colour itself, two shades, two smoke tones.
const derived = new Map<string, string[]>();
function mix(a: string, b: string, t: number) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const ch = (s: number) => Math.round(((pa >> s) & 255) * (1 - t) + ((pb >> s) & 255) * t);
  return "#" + ((1 << 24) | (ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).slice(1);
}
export function ramp(pal: string): string[] {
  if (RAMP[pal]) return RAMP[pal];
  // CASH (the 5th element) has no ramp of its own: its gold, the coin colour of its icon (review 09.11.: it fell to
  // the neutral cream ramp).
  if (pal === "cash") return ramp("#f0b028");
  if (!/^#[0-9a-f]{6}$/i.test(pal)) return RAMP.none;
  let r = derived.get(pal);
  if (!r) {
    const n = parseInt(pal.slice(1), 16), lum = (0.3 * (n >> 16) + 0.59 * ((n >> 8) & 255) + 0.11 * (n & 255)) / 255;
    // Pale colours (cream, ice, bone) would give a flat ramp: their shades fall away toward a cool steel instead.
    r = lum > 0.78
      ? ["#ffffff", mix(pal, "#ffffff", 0.4), pal, mix(pal, "#8a94b8", 0.45), mix(pal, "#3a4064", 0.6), mix(pal, "#1a1830", 0.75), "#4a4658", "#26222e"]
      : ["#ffffff", mix(pal, "#ffffff", 0.65), mix(pal, "#ffffff", 0.3), pal, mix(pal, "#140e18", 0.35), mix(pal, "#140e18", 0.65), "#4a4658", "#26222e"];
    derived.set(pal, r);
  }
  return r;
}
const cache = new Map<string, HTMLCanvasElement[]>();

// Smooth value noise in 0..1 for organic edges (bilinear between hashed lattice points).
// Whoever paints pixel by pixel stays in one square of the lattice for a while: its corners are kept.
function noise(x: number, y: number, seed: number) {
  const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi;
  const sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy);
  if (xi !== sqX || yi !== sqY || seed !== sqS) { sqX = xi; sqY = yi; sqS = seed; sqA = hash2(xi, yi, seed); sqB = hash2(xi + 1, yi, seed); sqC = hash2(xi, yi + 1, seed); sqD = hash2(xi + 1, yi + 1, seed); }
  return sqA + (sqB - sqA) * sx + (sqC - sqA) * sy + (sqA - sqB - sqC + sqD) * sx * sy;
}
let sqX = NaN, sqY = 0, sqS = 0, sqA = 0, sqB = 0, sqC = 0, sqD = 0;
// 4x4 Bayer threshold for the dither seam between two bands.
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const dith = (x: number, y: number) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
// Pick a ramp index from a continuous value with a hard seam (v in 0..n-1, lower is brighter).
function band(v: number, x: number, y: number, n: number) {
  // Hard steps, one flat tone beside the next: a pattern in the seams reads as dirt once a hundred of them are on screen (26.12.).
  void x; void y; return Math.max(0, Math.min(n - 1, Math.round(v)));
}
function bake(key: string, n: number, size: number, paint: (p: Pix, k: number, f: number, c: number) => void, outline = true) {
  const hit = cache.get(key);
  if (hit) return hit;
  const frames = lazily(n, (f) => {
    const p = new Pix(size, size);
    paint(p, f / (n - 1), f, size / 2);
    if (outline) p.outline(INK, false);
    return p.canvas();
  });
  cache.set(key, frames);
  return frames;
}
const bucket = (r: number, steps: number[]) => steps.find((s) => r <= s) ?? steps[steps.length - 1];

// ---------------------------------------------------------------- impact star
// The classic hit spark: a white diamond pops, eight spikes shoot out (long on the axes, short on the diagonals),
// tear away from the core and fly apart as flecks. 6 frames.
export function sparkFx(pal: string, r: number) {
  const R = bucket(r, [8, 14, 22, 32]);
  const P = ramp(pal);
  return bake(`spark:${pal}:${R}`, 6, R * 2 + 8, (p, k, f, c) => {
    const core = R * (f === 0 ? 0.45 : f === 1 ? 0.35 : Math.max(0, 0.3 - k * 0.4));
    if (core > 0.8) { diamond(p, c, c, core, P[0]); diamond(p, c, c, core * 0.6, P[0]); }
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + (hash2(i, R, 5) - 0.5) * 0.25, long = i % 2 === 0;
      const reach = R * (long ? 1 : 0.62) * (0.55 + k * 0.6), gap = f < 2 ? core * 0.6 : R * (k * 0.75);
      const len = (long ? R * 0.7 : R * 0.4) * (f < 3 ? 1 : 1.4 - k);
      if (len < 1) continue;
      const x0 = c + Math.cos(a) * gap, y0 = c + Math.sin(a) * gap, x1 = c + Math.cos(a) * Math.max(gap + 1, reach), y1 = c + Math.sin(a) * Math.max(gap + 1, reach);
      if (f >= 4) { p.set(x1, y1, f === 4 ? P[2] : P[3]); continue; }
      // Tapered spike: thick bright base, thin coloured tip.
      p.line(x0, y0, (x0 + x1) / 2, (y0 + y1) / 2, f === 0 ? P[0] : P[1], long && R > 10 ? 2 : 1);
      p.line((x0 + x1) / 2, (y0 + y1) / 2, x1, y1, long ? P[2] : P[3]);
    }
  });
}
function diamond(p: Pix, cx: number, cy: number, r: number, col: string) {
  for (let y = -Math.ceil(r); y <= r; y++) for (let x = -Math.ceil(r); x <= r; x++) if (Math.abs(x) + Math.abs(y) <= r) p.set(cx + x, cy + y, col);
}

// ---------------------------------------------------------------- stepped flash
// A flash in hard concentric bands with clean seams instead of a soft radial gradient. 4 frames.
// The outline of an anime burst: long and short spikes of uneven length around a small core, 0.3 to 1 of the radius.
function burst(a: number, seed: number, n = 11) {
  const u = (a / (Math.PI * 2) + 1) * n + hash2(seed, 3, 7), i = Math.floor(u), t = Math.abs(u - i - 0.5) * 2;
  return 0.32 + (0.3 + hash2(i % n, seed, 5) * 0.38) * Math.pow(1 - t, 1.5);
}
export function flashFx(pal: string, r: number) {
  const R = bucket(r, [8, 14, 22, 32, 46, 64]);
  const P = ramp(pal);
  return bake(`flash:${pal}:${R}`, 4, R * 2 + 4, (p, k, f, c) => {
    const rad = R * (0.75 + k * 0.35);
    for (let y = 0; y < c * 2; y++) for (let x = 0; x < c * 2; x++) {
      const dx = x + 0.5 - c, dy = (y + 0.5 - c) * 1.15, d = Math.hypot(dx, dy) / rad;
      const edge = burst(Math.atan2(dy, dx), R + (f >> 1));
      if (d > edge) continue;
      // Later frames hollow out from the centre and drop to darker bands.
      if (f >= 2 && d < (f - 1.3) * 0.5) continue;
      const v = (d / edge) * 3.4 + f * 0.7;
      if (v > 4.4) continue;
      p.set(x, y, P[band(v, x, y, 5)]);
    }
  }, false);
}

// ---------------------------------------------------------------- shockwave ring
// A front that swells and thins on its way round like a brush stroke, with a bright leading edge and streaks dragged
// along behind it; it breaks into pieces as it widens. 6 frames.
export function ringFx(pal: string, r: number) {
  const R = bucket(r, [12, 20, 30, 44, 62, 90, 130]);
  const P = ramp(pal);
  return bake(`ring:${pal}:${R}`, 6, R * 2 + 6, (p, k, f, c) => {
    const rad = R * (0.45 + k * 0.55), full = (R > 40 ? 4.6 : 3.4) * (1 - k * 0.55), n = Math.max(32, Math.round(rad * 7)), rays = Math.max(7, Math.round(R / 4));
    const swell = (a: number) => 0.52 + 0.3 * Math.sin(a * 3 + R) + 0.2 * Math.sin(a * 7 + R * 2) + 0.12 * Math.sin(a * 13 + 4);
    if (R > 16) for (let i = 0; i < rays; i++) {
      const a = ((i + hash2(i, R, 61) * 0.7) / rays) * Math.PI * 2, from = rad - full - 1.5, len = R * (0.08 + 0.2 * hash2(i, R, 67)) * (1 - k * 0.4);
      for (let t = 0; t < len; t++) if (t < len * 0.6 || t % 2 < 1) p.set(c + Math.cos(a) * (from - t), c + Math.sin(a) * (from - t) * 0.72, t < len * 0.35 ? P[2] : P[3]);
    }
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2, s = swell(a); if (s < k * 0.62 - 0.02) continue;
      const th = Math.max(1, Math.round(full * (0.3 + s * 0.9) * (Math.sin(a) < 0 ? 0.75 : 1)));
      for (let t = th - 1; t >= 0; t--) p.set(c + Math.cos(a) * (rad - t), c + Math.sin(a) * (rad - t) * 0.72, t === 0 ? P[f < 2 || s > 0.6 ? 0 : 1] : t === 1 ? P[2] : P[3]);
    }
  }, false);
}

// ---------------------------------------------------------------- smoke puff
// Three to four overlapping balls, cel-shaded from the upper left with an ink outline, that rise, swell and are
// eaten by holes while their colour drops a band. 8 frames.
export function puffFx(pal: string, r: number, dark = false) {
  const R = bucket(r, [5, 8, 12, 18, 26]);
  const P = ramp(pal);
  const lit = dark ? [P[6], P[7], INK] : [P[2], P[3], P[4]];
  return bake(`puff:${pal}:${R}:${dark ? 1 : 0}`, 8, R * 3 + 6, (p, k, f, c) => {
    const balls = [[0, 0, 1], [-0.7, 0.25, 0.7], [0.65, 0.3, 0.75], [0.1, -0.55, 0.62]];
    const rise = k * R * 0.7, grow = 0.7 + k * 0.5;
    for (const [bx, by, bs] of balls) {
      const cx = c + bx * R * grow, cy = c + by * R * grow - rise + R * 0.3, rr = R * bs * grow * (1 - k * 0.25);
      for (let y = Math.floor(cy - rr); y <= cy + rr; y++) for (let x = Math.floor(cx - rr); x <= cx + rr; x++) {
        const dx = x + 0.5 - cx, dy = y + 0.5 - cy, d = Math.hypot(dx, dy) / rr;
        if (d > 1) continue;
        if (k > 0.35 && noise(x * 0.35, y * 0.35, R + 7) < (k - 0.35) * 1.5 * (0.5 + d * 0.8)) continue;
        const light = (dx + dy) / (rr * 1.6) + d * 0.35 + k * 0.9;
        p.set(x, y, lit[band(light * 1.6 + 0.2, x, y, 3)]);
      }
    }
  });
}

// ---------------------------------------------------------------- explosion
// Cauliflower fireball: a flash frame, then billows lit from the upper left that cool from white through the ramp
// into a smoke cap which rises and breaks apart; embers streak out. Drawn at the exact radius (no scaling). 12 frames.
export function blastFx(pal: string, r: number) {
  const R = bucket(r, [10, 14, 20, 28, 38, 50, 66, 86]);
  const P = ramp(pal);
  const lobes = Array.from({ length: 9 }, (_, i) => ({ a: (i / 9) * Math.PI * 2 + hash2(i, R, 1) * 0.7, d: 0.3 + hash2(i, R, 2) * 0.35, s: 0.4 + hash2(i, R, 3) * 0.25 }));
  return bake(`blast:${pal}:${R}`, 12, R * 2 + 14, (p, k, f, c) => {
    if (f === 0) {
      // The bang: a hot ball with a ragged rim, and needles of light of every length thrown clear of it.
      const N = 10 + Math.round(R / 5);
      for (let i = 0; i < N; i++) {
        const a = ((i + hash2(i, R, 71) * 0.8) / N) * Math.PI * 2, h = hash2(i, R, 73), l = R * (0.62 + 0.44 * h * h), w = 1 + hash2(i, R, 79) * (R > 30 ? 2.2 : 1.2), cos = Math.cos(a), sin = Math.sin(a);
        for (let t = R * 0.3; t < l; t += 0.7) { const q = Math.max(0, w * (1 - t / l)); for (let o = -q; o <= q; o += 0.7) p.set(c + cos * t - sin * o, c + (sin * t + cos * o) * 0.92, P[t < l * 0.7 ? 0 : t < l * 0.88 ? 1 : 2]); }
      }
      for (let y = 0; y < c * 2; y++) for (let x = 0; x < c * 2; x++) { const dx = x + 0.5 - c, dy = (y + 0.5 - c) * 1.08; if (dx * dx + dy * dy > R * R * 0.57) continue; const d = Math.hypot(dx, dy) / (R * 0.66 * (0.86 + 0.28 * noise(x * 0.35, y * 0.35, R))); if (d < 1) p.set(x, y, P[band(Math.max(0, d * d * 4.2 - 0.6), x, y, 4)]); }
      return;
    }
    const grow = Math.min(1, 0.5 + k * 1.5), rise = Math.max(0, k - 0.45) * R * 0.6, cool = Math.max(0, (k - 0.38) / 0.62);
    // From the last ball to the first: whoever comes later covers the ones before, so a pixel is worked out once.
    const W = p.w, H = p.h, V = P.map(rgba);
    for (let n = lobes.length - 1; n >= 0; n--) {
      const L = lobes[n], lx = c + Math.cos(L.a) * R * L.d * grow, ly = c + Math.sin(L.a) * R * L.d * grow * 0.85 - rise * (0.5 + L.d);
      const lr = R * L.s * grow * (1 - cool * 0.3);
      for (let y = Math.floor(ly - lr); y <= ly + lr; y++) for (let x = Math.floor(lx - lr); x <= lx + lr; x++) {
        if (x < 0 || y < 0 || x >= W || y >= H || p.data[y * W + x]) continue;
        const dx = x + 0.5 - lx, dy = y + 0.5 - ly, dd = dx * dx + dy * dy; if (dd > lr * lr * 1.3226) continue; // outside even where the rim reaches furthest
        const d = Math.hypot(dx, dy) / lr;
        if (d > 0.8499 && d > 1 - (noise(x * 0.4, y * 0.4, R) - 0.5) * 0.3) continue;
        if (cool > 0.45 && noise(x * 0.3, y * 0.3, R + f) < (cool - 0.45) * 1.7 * (0.5 + d)) continue;
        const lit = (-dx - dy) / (lr * 1.5), heat = 1 - Math.hypot(x - c, y - c + rise) / (R * 1.05);
        const v = 5.6 - (heat * 5 + lit * 1.8) + cool * 4.6;
        p.data[y * W + x] = V[band(Math.max(0, v), x, y, 8)];
      }
    }
    // Embers: short two-pixel streaks thrown clear of the cloud, falling as they cool.
    if (k > 0.05 && k < 0.7) for (let i = 0; i < 8; i++) {
      const a = hash2(i, R, 3) * Math.PI * 2, dist = R * (0.75 + k * 0.9) * (0.8 + hash2(i, R, 9) * 0.4);
      const x1 = c + Math.cos(a) * dist, y1 = c + Math.sin(a) * dist * 0.85 + k * k * R * 0.6;
      p.line(x1 - Math.cos(a) * 1.5, y1 - Math.sin(a) * 1.5, x1, y1, k < 0.35 ? P[1] : P[3]);
    }
  });
}

// ---------------------------------------------------------------- crescent slash
// A smear arc: it sweeps open over two frames with a white leading edge and a tapered coloured tail, holds, then
// thins and breaks into flecks. Baked in 16 directions so it never has to be rotated. 6 frames.
export function slashFx(pal: string, r: number, angle: number) {
  const R = bucket(r, [10, 16, 24, 34, 48]);
  const dir = ((Math.round((angle / (Math.PI * 2)) * 16) % 16) + 16) % 16;
  const P = ramp(pal);
  return bake(`slash:${pal}:${R}:${dir}`, 6, R * 2 + 8, (p, k, f, c) => {
    const base = (dir / 16) * Math.PI * 2, span = Math.PI * (f === 0 ? 0.45 : f === 1 ? 0.85 : 1.05);
    const thick = R * (f < 3 ? 0.32 : f === 3 ? 0.2 : 0.1);
    const n = Math.round(R * 6);
    for (let i = 0; i <= n; i++) {
      const u = i / n, a = base - span / 2 + u * span;
      // Thick in the middle of the arc, tapering to points at both ends; the leading end is brighter.
      const w = thick * Math.sin(Math.PI * Math.pow(u, 1.5));
      if (f >= 4 && hash2(i, f, R) < 0.55) continue;
      for (let t = 0; t <= w; t += 0.5) {
        if (t > 1 && noise(u * span * 2.4, t * 0.8, R + dir) < (0.75 - u) * 0.7) continue; // dry brush behind the tip
        const rr = R - t, x = c + Math.cos(a) * rr, y = c + Math.sin(a) * rr * 0.8;
        const lead = u > 0.6 ? 0 : 1;
        const idx = t < 1 ? lead : t < w * 0.5 ? 1 + lead : 3;
        p.set(x, y, P[Math.min(5, idx + (f >= 3 ? 1 : 0))]);
      }
    }
  }, false);
}

// ---------------------------------------------------------------- ice shatter
// A crystal burst: faceted shards stab outward (light facet / dark facet), crack, and tumble away under gravity
// while a frost mist settles. 8 frames.
export function shatterFx(r: number) {
  const R = bucket(r, [10, 16, 24, 34, 48]);
  const P = RAMP.frost;
  const shards = Array.from({ length: 7 }, (_, i) => ({ a: (i / 7) * Math.PI * 2 + hash2(i, R, 4) * 0.5, l: 0.6 + hash2(i, R, 5) * 0.45, w: 0.14 + hash2(i, R, 6) * 0.08 }));
  return bake(`shatter:${R}`, 8, R * 2 + 12, (p, k, f, c) => {
    if (f === 0) { diamond(p, c, c, R * 0.4, P[0]); diamond(p, c, c, R * 0.25, P[1]); return; }
    const burst = Math.min(1, f / 2), fly = Math.max(0, k - 0.35);
    for (const s of shards) {
      const ox = Math.cos(s.a) * fly * R * 0.9, oy = Math.sin(s.a) * fly * R * 0.7 + fly * fly * R * 1.2;
      const tip = R * s.l * burst, half = R * s.w * (1 - fly * 0.6);
      if (half < 0.6 || hash2(f, s.a * 100, 2) < fly * 0.5) continue;
      const ca = Math.cos(s.a), sa = Math.sin(s.a), nx = -sa, ny = ca;
      const bx = c + ox + ca * R * 0.15, by = c + oy + sa * R * 0.12;
      const tx = bx + ca * tip, ty = by + sa * tip * 0.8, mx = bx + ca * tip * 0.45, my = by + sa * tip * 0.36;
      p.poly([[bx, by], [mx + nx * half, my + ny * half], [tx, ty]], P[f < 4 ? 1 : 2]);
      p.poly([[bx, by], [mx - nx * half, my - ny * half], [tx, ty]], P[f < 4 ? 3 : 4]);
      p.line(bx, by, tx, ty, P[0]);
    }
    if (k > 0.25) for (let i = 0; i < 10; i++) {
      const x = c + (hash2(i, R, 7) - 0.5) * R * 1.8, y = c + R * 0.3 + (hash2(i, R, 8) - 0.5) * R * 0.5 - k * R * 0.3;
      if (hash2(i, f, 9) < k * 0.7) continue;
      p.set(x, y, P[i % 3 === 0 ? 0 : 2]);
    }
  });
}

// ---------------------------------------------------------------- toxic splash
// A goo blob hits, throws a crown of droplets that arc up and fall, and leaves a bubbling puddle that pops away.
// 8 frames.
export function splashFx(pal: string, r: number) {
  const R = bucket(r, [10, 16, 24, 34, 48]);
  const P = ramp(pal);
  return bake(`splash:${pal}:${R}`, 8, R * 2 + 14, (p, k, f, c) => {
    const cy = c + R * 0.35;
    // Puddle: a flattened ellipse lit from the top, a glossy highlight and a darker rim.
    const pw = R * (0.5 + Math.min(1, k * 2.2) * 0.5) * (1 - Math.max(0, k - 0.72) * 1.6);
    if (pw > 1) for (let y = Math.floor(cy - pw * 0.45); y <= cy + pw * 0.45; y++) for (let x = Math.floor(c - pw); x <= c + pw; x++) {
      const dx = (x + 0.5 - c) / pw, dy = (y + 0.5 - cy) / (pw * 0.4), d = Math.hypot(dx, dy);
      if (d > 1 - (noise(x * 0.3, y * 0.3, R) - 0.5) * 0.14) continue;
      const v = 1.6 + d * 1.6 + dy * 0.7 + (k > 0.55 ? 0.8 : 0);
      p.set(x, y, P[band(v, x, y, 6)]);
      if (dx > -0.55 && dx < -0.15 && dy > -0.6 && dy < -0.15) p.set(x, y, P[1]);
    }
    if (f === 0) { for (let y = -R * 0.45; y <= R * 0.45; y++) for (let x = -R * 0.45; x <= R * 0.45; x++) if (Math.hypot(x, y) < R * 0.45) p.set(c + x, cy - R * 0.4 + y, P[Math.hypot(x + 2, y + 2) < R * 0.2 ? 1 : 3]); return; }
    // Droplet crown: thrown up and out, falling back.
    for (let i = 0; i < 8; i++) {
      const side = i < 4 ? -1 : 1, sp = 0.55 + hash2(i, R, 3) * 0.6, t = k * 1.5;
      const x = c + side * R * sp * (0.25 + t * 0.9), y = cy - R * sp * 1.5 * t + t * t * R * 1.7;
      if (y > cy + 1 || t > 1.3) continue;
      const s = R > 14 ? 2 : 1;
      p.disc(x, y, s, P[3]); p.set(x - 0.6, y - 0.6, P[1]);
    }
    // Bubbles that swell and pop.
    for (let i = 0; i < 4; i++) {
      const life = (k * 3 + hash2(i, R, 6) * 1.5) % 1.5;
      if (life > 1 || k < 0.2) continue;
      const bx = c + (hash2(i, R, 7) - 0.5) * pw * 1.4, by = cy - life * 2;
      const br = life < 0.8 ? 1 + life * 2 : 0;
      if (br) { p.disc(bx, by, br, P[3]); p.set(bx - br * 0.4, by - br * 0.4, P[1]); } else { p.set(bx - 2, by, P[2]); p.set(bx + 2, by, P[2]); p.set(bx, by - 2, P[2]); }
    }
  });
}

// ---------------------------------------------------------------- electric burst
// A hot white core with forked bolts that change shape every frame (a flicker, as hand-animated lightning does),
// a ring of sparks, then a fading afterglow. 6 frames.
export function zapFx(pal: string, r: number) {
  const R = bucket(r, [10, 16, 24, 34, 48]);
  const P = ramp(pal);
  return bake(`zap:${pal}:${R}`, 6, R * 2 + 10, (p, k, f, c) => {
    const core = R * (f < 2 ? 0.35 : 0.22 * (1 - k));
    if (core > 0.8) { p.disc(c, c, core, P[1]); p.disc(c, c, core * 0.55, P[0]); }
    if (f >= 5) return;
    const bolts = f < 2 ? 6 : 4;
    for (let i = 0; i < bolts; i++) {
      let a = (i / bolts) * Math.PI * 2 + hash2(i, f, R) * 0.9, x0 = c, y0 = c;
      const steps = 4 + (f < 2 ? 2 : 0), len = (R * (0.8 + k * 0.4)) / steps;
      for (let s = 0; s < steps; s++) {
        a += (hash2(i * 7 + s, f, R + 1) - 0.5) * 1.3;
        const x1 = x0 + Math.cos(a) * len, y1 = y0 + Math.sin(a) * len * 0.8;
        p.line(x0, y0, x1, y1, P[3], s < 3 && R > 12 ? 3 : 2);
        p.line(x0, y0, x1, y1, s < steps - 1 ? P[0] : P[1]);
        // Side forks.
        if (hash2(s, i, f + 3) < 0.35) { const fa = a + (hash2(s, f, i) < 0.5 ? 0.9 : -0.9); p.line(x1, y1, x1 + Math.cos(fa) * len * 0.6, y1 + Math.sin(fa) * len * 0.5, P[2]); }
        x0 = x1; y0 = y1;
      }
    }
  });
}

// ---------------------------------------------------------------- ground dust
// A blunt hit kicks up a low dust cloud that rolls out sideways, with rubble chips, then settles. 8 frames.
export function dustFx(r: number) {
  const R = bucket(r, [10, 16, 24, 34, 48, 66, 90]);
  const P = RAMP.dust;
  const vol = volumeBook("dust", "ring0", Math.round(R * 2.9), { ramp: P, smoke: [P[1], P[2], P[4]], ink: P[5] });
  if (vol) return vol;
  return bake(`dust:${R}`, 8, R * 2 + 16, (p, k, f, c) => {
    const spread = R * (0.55 + k * 0.75), cy = c + R * 0.4;
    // Two rows of billows: five along the ground, three stacked on top, rolling outward and thinning.
    // A low, wide bank of billows that rolls outward along the ground (no tall stack: dust hugs the floor).
    const balls = [[-2.4, 0.1, 0.22], [-1.5, 0, 0.27], [-0.6, -0.15, 0.3], [0.4, -0.1, 0.3], [1.3, 0, 0.27], [2.3, 0.1, 0.22], [-0.1, -0.7, 0.2]];
    for (const [bxk, byk, bs] of balls) {
      const bx = c + bxk * spread * 0.4 * (0.8 + k * 0.5), by = cy + byk * R * 0.3 - k * R * 0.1;
      const br = R * bs * (0.85 + k * 0.45) * (1 - Math.max(0, k - 0.62) * 1.4);
      if (br < 1) continue;
      for (let y = Math.floor(by - br); y <= by + br; y++) for (let x = Math.floor(bx - br); x <= bx + br; x++) {
        const dx = x + 0.5 - bx, dy = y + 0.5 - by, d = Math.hypot(dx, dy) / br;
        if (d > 1) continue;
        if (k > 0.35 && noise(x * 0.35, y * 0.35, R) < (k - 0.35) * 1.4 * (0.5 + d)) continue;
        p.set(x, y, P[band((dx + dy) / br * 0.8 + d * 0.6 + 0.4 + k * 1.6, x, y, 5)]);
      }
    }
    if (k < 0.7) for (let i = 0; i < 6; i++) {
      const side = hash2(i, R, 2) < 0.5 ? -1 : 1, t = k * 1.4;
      const x = c + side * R * (0.3 + hash2(i, R, 3) * 0.6) * t * 1.5, y = cy - R * 0.9 * t * (1 + hash2(i, R, 4)) + t * t * R * 1.4;
      p.rect(Math.round(x), Math.round(y), 2, 2, P[i % 2 ? 4 : 3]);
    }
  });
}

// ---------------------------------------------------------------- magic burst
// Shadow and cosmic hits: a rune ring of dots spins out from a dark star while wisps curl outward. 8 frames.
export function magicFx(pal: string, r: number) {
  const R = bucket(r, [10, 16, 24, 34, 48]);
  const P = ramp(pal);
  return bake(`magic:${pal}:${R}`, 8, R * 2 + 10, (p, k, f, c) => {
    const rad = R * (0.35 + k * 0.6), spin = k * 2.4;
    if (f < 3) { diamond(p, c, c, R * (0.4 - f * 0.1), P[3]); diamond(p, c, c, R * (0.25 - f * 0.07), P[0]); }
    const n = 12;
    for (let i = 0; i < n; i++) {
      if (f >= 5 && hash2(i, f, R) < (f - 4) * 0.3) continue;
      const a = (i / n) * Math.PI * 2 + spin, x = c + Math.cos(a) * rad, y = c + Math.sin(a) * rad * 0.75;
      if (i % 3 === 0) { diamond(p, x, y, R > 16 ? 3 : 2, P[f < 4 ? 2 : 3]); diamond(p, x, y, R > 16 ? 1 : 0, P[0]); } else diamond(p, x, y, 1, P[f < 5 ? 2 : 3]);
    }
    for (let w = 0; w < 4; w++) {
      const a0 = (w / 4) * Math.PI * 2 - spin * 0.6;
      for (let s = 0; s < 8; s++) {
        const u = s / 8, a = a0 + u * 1.4, rr = rad * (0.3 + u * 0.9);
        if (u > 1 - k * 0.6) continue;
        const tx = c + Math.cos(a) * rr, ty = c + Math.sin(a) * rr * 0.75;
        p.set(tx, ty, P[u < 0.4 ? 1 : 3]); p.set(tx + 1, ty, P[u < 0.4 ? 2 : 4]);
      }
    }
  }, false);
}

// One entry point for the renderer: p.text names the book, p.el the ramp, p.size the radius, p.angle the slash direction.
export type FxBook = "spark" | "flash" | "ring" | "puff" | "smoke" | "blast" | "slash" | "shatter" | "splash" | "zap" | "dust" | "magic";
export function fxFrames(book: string, pal: string, r: number, angle = 0): HTMLCanvasElement[] {
  switch (book as FxBook) {
    case "spark": return sparkFx(pal, r);
    case "flash": return flashFx(pal, r);
    case "ring": return ringFx(pal, r);
    case "puff": return puffFx(pal, r);
    case "smoke": return puffFx(pal, r, true);
    case "blast": return blastFx(pal, r);
    case "slash": return slashFx(pal, r, angle);
    case "shatter": return shatterFx(r);
    case "splash": return splashFx(pal, r);
    case "zap": return zapFx(pal, r);
    case "dust": return dustFx(r);
    case "magic": return magicFx(pal, r);
  }
  return sparkFx(pal, r);
}

// ---------------------------------------------------------------- weapon sweep
// Big melee swings (katana, tail swipe, spin attacks): a crescent that opens over the first frames with a white
// cutting edge on the outside, a colour band, a dim afterimage trailing behind, then thins and frays. 6 frames.
// Quantised to 32 directions and 0.2 rad of arc. A swing at full reach is half a thousand pixels wide, so only eight
// directions are painted: the others are the same picture in exact quarter turns, which move every pixel onto a pixel
// (a full circle needs one direction only). Each frame is painted when it is first shown, no larger than its own part of
// the circle, and the ones not seen for longest make room.
type Sweep = { img: HTMLCanvasElement; x: number; y: number }; // x, y: where its corner lies from the centre
const sweeps = new Map<string, Sweep>(), SWEEP_ROOM = 60 << 20, TAU = Math.PI * 2;
/** For tests and measuring: bytes kept, pictures painted. */
export const sweepBook = { bytes: 0, painted: 0 };
/** Draws the swing around (x, y), whole pixels; k: 0 to 1 through its life. */
export function drawSweep(c: CanvasRenderingContext2D, x: number, y: number, col: string, r: number, angle: number, arc: number, k: number) {
  const R = bucket(r, [12, 18, 26, 36, 50, 70, 96, 130, 180, 240]), A = Math.min(TAU, Math.max(0.2, Math.round(arc * 5) / 5));
  const dir = ((Math.round((angle / TAU) * 32) % 32) + 32) % 32, turn = dir >> 3, f = Math.max(0, Math.min(5, Math.floor(k * 6)));
  const s = sweep(col, R, A >= TAU ? 0 : dir & 7, A, f);
  if (!turn) { c.drawImage(s.img, x + s.x, y + s.y); return; }
  c.save(); c.translate(x, y); if (turn === 1) c.transform(0, 1, -1, 0, 0, 0); else if (turn === 2) c.transform(-1, 0, 0, -1, 0, 0); else c.transform(0, -1, 1, 0, 0, 0);
  c.drawImage(s.img, s.x, s.y); c.restore();
}
type SweepJob = [col: string, R: number, dir: number, A: number, f: number];
const seen = new Set<string>(), queue: SweepJob[] = []; let making: { key: string; it: Generator<void, Sweep, void> } | null = null;
function sweep(...job: SweepJob): Sweep {
  const key = job.join(":"), hit = sweeps.get(key);
  if (hit) { sweeps.delete(key); sweeps.set(key, hit); return hit; } // the last in the row is the one seen last
  // The first swing of a kind: its other directions will be wanted soon.
  const [col, R, , A] = job, kind = `${col}:${R}:${A}`;
  if (R > 60 && !seen.has(kind)) { seen.add(kind); for (let dir = 0; dir < (A >= TAU ? 1 : 8); dir++) for (let f = 0; f < 6; f++) queue.push([col, R, dir, A, f]); }
  const it = making?.key === key ? making.it : paintSweep(key, ...job); if (making?.key === key) making = null;
  let r = it.next(); while (!r.done) r = it.next();
  return r.value;
}
/** Paints what the swings of this night will show next, for some milliseconds of a frame. */
export function sweepsAhead(ms: number) {
  for (const t0 = performance.now(); performance.now() - t0 < ms;) {
    if (!making) { const job = queue.shift(); if (!job) return; const key = job.join(":"); if (sweeps.has(key)) continue; making = { key, it: paintSweep(key, ...job) }; }
    if (making.it.next().done) making = null;
  }
}
// How full the blade is along its length: sin and two powers for each pixel. Nearly always it is enough to know between which two values it lies.
const FULL = 512, fullOf = (u: number) => Math.pow(Math.sin(Math.PI * Math.pow(u, 1.5)), 0.7);
let least: Float64Array | null = null, most = new Float64Array(0);
function fullness() {
  least = new Float64Array(FULL + 1); most = new Float64Array(FULL + 1); const top = Math.pow(0.5, 1 / 1.5);
  for (let i = 0; i <= FULL; i++) { const u0 = i / FULL, u1 = Math.min(1, (i + 1) / FULL), a = fullOf(u0) || 0, b = u1 >= 1 ? 0 : fullOf(u1); least[i] = Math.min(a, b) * 0.999999; most[i] = top >= u0 && top <= u1 ? 1.000001 : Math.max(a, b) * 1.000001; }
  return least;
}
// Distance and direction from the centre are the same for all 48 pictures of a size: worked out once for each pixel, the
// first time one of them needs it. The last two sizes are kept.
type Round = { R: number; d: Float64Array; a: Float64Array }; const rounds: Round[] = [];
function roundOf(R: number, n: number): Round {
  const i = rounds.findIndex((q) => q.R === R), it = i < 0 ? { R, d: new Float64Array(n), a: new Float64Array(n) } : rounds[i];
  if (i) { if (i > 0) rounds.splice(i, 1); rounds.unshift(it); rounds.length = Math.min(2, rounds.length); }
  return it;
}
function* paintSweep(key: string, col: string, R: number, dir: number, A: number, f: number): Generator<void, Sweep, void> {
  const P = ramp(col), c = R + 3, a0 = (dir / 32) * TAU - A / 2, open = A * Math.min(1, (f + 1) / 2.4);
  const thick = Math.min(0.45, 0.24 + R / 700) * (f >= 4 ? 0.55 : 1), rim = R * (1 - thick) - 1;
  // The part of the square this frame can touch: the ends of the arc, the sides of the circle it passes, and the sparks.
  let x0 = 0, y0 = 0, x1 = 0, y1 = 0, first = true;
  const take = (a: number, d: number) => { const x = Math.cos(a) * d, y = Math.sin(a) * d; if (first) { x0 = x1 = x; y0 = y1 = y; first = false; } x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); };
  for (const a of [a0, a0 + open]) for (const d of [rim, R]) take(a, d);
  for (let q = Math.ceil(a0 / (TAU / 4)); q * (TAU / 4) <= a0 + open; q++) take(q * (TAU / 4), R);
  if (f < 3) for (const a of [a0 + open, a0 + open + 0.08]) take(a, R * 1.06);
  const bx = Math.max(0, Math.floor(x0 + c) - 3), by = Math.max(0, Math.floor(y0 + c) - 3), bw = Math.min(c * 2, Math.ceil(x1 + c) + 4) - bx, bh = Math.min(c * 2, Math.ceil(y1 + c) + 4) - by;
  const p = new Pix(bw, bh); p.ox = -bx; p.oy = -by; const V = P.map(rgba), lo = least ?? fullness(), hi = most, wide = Math.ceil(c * 2) + 4, far = R * R * 1.000001, near = rim > 0 ? rim * rim * 0.999999 : -1, { d: D, a: G } = roundOf(R, wide * wide);
  for (let y = by; y < by + bh; y++) {
    if ((y & 15) === 15) yield;
    const dy = y + 0.5 - c, out = Math.sqrt(Math.max(0, R * R - dy * dy)), hole = rim > 0 && Math.abs(dy) < rim ? Math.sqrt(rim * rim - dy * dy) : 0;
    for (let x = Math.max(bx, Math.floor(c - out) - 1), end = Math.min(bx + bw, Math.ceil(c + out) + 1); x < end; x++) {
      const dx = x + 0.5 - c; if (dx > -hole + 1 && dx < hole - 1) { x = Math.floor(c + hole - 1.5); continue; } // over the empty middle in one step
      const dd = dx * dx + dy * dy; if (dd > far || dd < near) continue;
      const at = y * wide + x; let d = D[at]; if (d === 0) { d = D[at] = Math.hypot(dx, dy); G[at] = Math.atan2(dy, dx); }
      if (d > R || d < rim) continue;
      let rel = G[at] - a0;
      rel = ((rel % TAU) + TAU) % TAU;
      if (rel > open) continue;
      const u = rel / Math.max(0.01, open);
      // The blade is fullest close to its tip and runs out into brush strokes behind it, like an inked anime cut.
      const depth = R - d, body = R * thick, i = (Math.min(1, Math.max(0, u)) * FULL) | 0, w0 = body * lo[i], w1 = body * hi[i];
      if (depth > w1) continue; let w = -1; // -1: between w0 and w1, and nobody has asked for more yet
      if (depth > w0) { w = body * fullOf(Math.min(1, Math.max(0, u))); if (depth > w) continue; }
      const stroke = noise(u * A * 2.2 + dir, depth * (R > 60 ? 0.42 : 0.75), R + 5), dry = Math.max(0, 0.78 - u) * 0.75 + (f >= 3 ? (f - 2) * 0.12 : 0);
      if (depth > 1.5 && stroke < dry) continue;
      if (f >= 4 && noise(x * 0.3, y * 0.3, R + f) < (f - 3) * 0.35) continue;
      // Bands run across the blade: white edge, bright, colour, deep inner rim; the trailing third sits one band darker.
      const tail = u < 0.35 ? 1 : 0;
      if (w < 0 && depth >= 1.2 && ((depth >= w0 * 0.45 && depth < w1 * 0.45) || (depth >= w0 * 0.8 && depth < w1 * 0.8))) w = body * fullOf(Math.min(1, Math.max(0, u))); const wd = w < 0 ? w0 : w;
      const idx = depth < 1.2 ? (f < 3 ? 0 : 1) : depth < wd * 0.45 ? 1 + tail : depth < wd * 0.8 ? 2 + tail : 4;
      p.data[(y - by) * bw + x - bx] = V[Math.min(5, idx + (f >= 3 ? 1 : 0))];
    }
  }
  // Sparks off the leading tip while it is still sweeping.
  if (f < 3) { const tip = a0 + open; for (let i = 0; i < 3; i++) { const dd = R * (0.86 + i * 0.1); p.rect(Math.round(c + Math.cos(tip + i * 0.04) * dd), Math.round(c + Math.sin(tip + i * 0.04) * dd), 2, 2, i ? P[2] : P[0]); } }
  p.outline(INK, false);
  const s = { img: p.canvas(), x: bx - c, y: by - c }; sweeps.set(key, s); sweepBook.bytes += bw * bh * 4; sweepBook.painted++;
  for (const [old, o] of sweeps) { if (sweepBook.bytes <= SWEEP_ROOM || o === s) break; sweeps.delete(old); sweepBook.bytes -= o.img.width * o.img.height * 4; }
  return s;
}

// ---------------------------------------------------------------- cut mark
// The mark left on a struck enemy: a tapered stroke, white core and coloured edges, that lengthens and fades. 5 frames.
export function cutFx(col: string, len: number, angle: number) {
  const L = bucket(len, [8, 12, 18, 26, 36]);
  const dir = ((Math.round((angle / Math.PI) * 16) % 16) + 16) % 16; // a cut has no head: 16 steps over half a turn
  const P = ramp(col);
  return bake(`cut:${col}:${L}:${dir}`, 5, L * 2 + 6, (p, k, f, c) => {
    const a = (dir / 16) * Math.PI, ca = Math.cos(a), sa = Math.sin(a), half = L * (0.7 + k * 0.4);
    for (let t = -half; t <= half; t += 0.5) {
      const u = 1 - Math.abs(t) / half, w = (f < 3 ? 1.6 : 0.8) * Math.pow(u, 0.6);
      if (f >= 3 && hash2(Math.round(t * 2), f, L) < 0.3 * (f - 2)) continue;
      const x = c + ca * t, y = c + sa * t;
      for (let s = -w; s <= w; s += 0.5) p.set(x - sa * s, y + ca * s, Math.abs(s) < 0.6 ? P[f < 2 ? 0 : 1] : P[2]);
    }
  });
}

// ---------------------------------------------------------------- twinkle
// A tiny pixel glint for floating motes (embers in the air, magic dust): white heart, coloured cross, dim corners.
// Replaces the soft gradient blob. 4 sizes of the same shape as it fades.
export function twinkle(col: string) {
  const P = ramp(col);
  return bake(`twinkle:${col}`, 4, 7, (p, k, f, c) => {
    const arm = 3 - f;
    for (let i = 1; i <= arm; i++) { const cl = i === 1 ? P[1] : P[3]; p.set(c + i - 0.5, c - 0.5, cl); p.set(c - i - 0.5, c - 0.5, cl); p.set(c - 0.5, c + i - 0.5, cl); p.set(c - 0.5, c - i - 0.5, cl); }
    if (f < 2) { p.set(c + 0.5, c + 0.5, P[3]); p.set(c - 1.5, c - 1.5, P[3]); p.set(c + 0.5, c - 1.5, P[3]); p.set(c - 1.5, c + 0.5, P[3]); }
    p.set(c - 0.5, c - 0.5, f < 3 ? P[0] : P[2]);
  }, false);
}

// ---------------------------------------------------------------- pixel ring (static)
// One flat pixel ellipse ring for waves that grow continuously (bass waves, the fire ring skill): an outer band in
// the colour, a one-pixel white edge on the leading side and a darker inner rim. Baked per 3 px of radius; a wave that grows
// asks for a new one every other picture, so only the band itself is looked at, and the ones not seen for longest make room.
const ringCache = new Map<string, HTMLCanvasElement>(), RING_ROOM = 6 << 20; let ringDots = 0;
export function pixelRing(col: string, rad: number, width: number, squash = 0.72) {
  const R = Math.max(4, Math.round(rad / 3) * 3), W = Math.max(1, Math.min(14, Math.round(width)));
  const key = `${col}:${R}:${W}:${squash}`;
  const hit = ringCache.get(key);
  if (hit) { ringCache.delete(key); ringCache.set(key, hit); return hit; }
  const P = ramp(col), size = R * 2 + 4, c = size / 2, p = new Pix(size, Math.ceil(R * 2 * squash) + 4), cy = p.h / 2;
  for (let y = 0; y < p.h; y++) for (let x = 0, up = (y + 0.5 - cy) / squash, in2 = (R - W - 1) ** 2 - up * up, hole = R - W > 1 && in2 > 0 ? Math.sqrt(in2) : 0; x < size; x++) {
    const dx = x + 0.5 - c, dy = up; if (dx > -hole && dx < hole) { x = Math.max(x, Math.floor(c + hole - 1.5)); continue; } // over the empty middle in one step
    const d = Math.hypot(dx, dy), depth = R - d;
    if (depth < 0 || depth > W) continue;
    // Thinner on the far (top) side, as a ring seen at an angle.
    const far = dy < 0 ? 1 - Math.min(1, -dy / R) * 0.35 : 1;
    if (depth > W * far) continue;
    p.set(x, y, depth < 1 ? (dy > 0 ? P[0] : P[1]) : depth < W * 0.5 ? P[2] : depth < W * 0.8 ? P[3] : P[4]);
  }
  const cv = p.canvas(); ringDots += cv.width * cv.height;
  for (const [k, q] of ringCache) { if (ringDots <= RING_ROOM) break; ringCache.delete(k); ringDots -= q.width * q.height; }
  ringCache.set(key, cv);
  return cv;
}

// ---------------------------------------------------------------- ice sheet
// The frozen puddle of Ice Rink and friends: a lobed sheet in three blues with a dark rim, white cracks radiating
// from the centre, a broad glossy highlight on the upper left and a few glints. Baked per 4 px of radius.
const sheetCache = new Map<string, HTMLCanvasElement>();
export function iceSheet(rad: number) {
  const R = Math.max(6, Math.round(rad / 4) * 4);
  const hit = sheetCache.get(`${R}`);
  if (hit) return hit;
  const P = RAMP.frost, w = R * 2 + 4, h = Math.ceil(R * 1.5) + 4, p = new Pix(w, h), cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / (R * 0.7), d = Math.hypot(dx, dy);
    const edge = 1 - (noise(Math.atan2(dy, dx) * 2.2 + 5, 1, R) - 0.5) * 0.22;
    if (d > edge) continue;
    // Deep blue rim, then mid and pale ice toward the centre; light falls from the upper left.
    const v = (d / edge) * 2.4 + (dx + dy) * 0.5 + 0.6;
    p.set(x, y, P[band(Math.max(1, Math.min(4.4, v + 0.4)), x, y, 5)]);
  }
  // Glossy highlight band.
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - cx) / R + 0.25, dy = (y + 0.5 - cy) / (R * 0.7) + 0.3, d = Math.hypot(dx * 1.1, dy * 1.8);
    if (d > 0.42 && d < 0.55 && dx < 0.15 && p.get(x, y)) p.set(x, y, P[0]);
  }
  // Cracks: jagged white lines from near the centre.
  for (let i = 0; i < 7; i++) {
    let a = (i / 7) * Math.PI * 2 + hash2(i, R, 1) * 0.6, x0 = cx + Math.cos(a) * R * 0.08, y0 = cy + Math.sin(a) * R * 0.06;
    const steps = 3 + (i % 2);
    for (let s = 0; s < steps; s++) {
      a += (hash2(i, s, R) - 0.5) * 0.9;
      const l = R * (0.18 + hash2(s, i, 3) * 0.12), x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l * 0.7;
      p.line(x0, y0, x1, y1, s < 2 ? P[0] : P[1]);
      x0 = x1; y0 = y1;
    }
  }
  for (let i = 0; i < 4; i++) { const gx = cx + (hash2(i, R, 8) - 0.6) * R, gy = cy + (hash2(i, R, 9) - 0.6) * R * 0.6; if (p.get(Math.round(gx), Math.round(gy))) { p.set(gx, gy, P[0]); p.set(gx + 1, gy, P[0]); p.set(gx, gy - 1, P[0]); } }
  p.outline("#1a2a5a", false);
  const cv = p.canvas();
  sheetCache.set(`${R}`, cv);
  return cv;
}

// ---------------------------------------------------------------- scorch decal
// The mark a blast leaves on the street: a splat of scorched ground (or burnt goo, or cracked dust) with radial
// streaks and a few embers still glowing, fading over a few seconds. One image per 4 px of radius and kind.
const scorchCache = new Map<string, HTMLCanvasElement>();
export function scorch(r: number, kind: "fire" | "toxic" | "dust" | "frost" = "fire") {
  const R = Math.max(6, Math.round(r / 4) * 4), key = `${kind}:${R}`;
  const hit = scorchCache.get(key);
  if (hit) return hit;
  const cols = kind === "toxic" ? ["#0e1a0e", "#1e3a1a", "#3a7a2a", "#8cf05a"] : kind === "dust" ? ["#1a1612", "#3a3026", "#5a4a3a", "#c8a87a"] : kind === "frost" ? ["#101a2a", "#1e3a5a", "#4a7ab0", "#d8f6ff"] : ["#120c0c", "#2a1a14", "#4a2a1a", "#ffb04a"];
  const w = R * 2 + 4, h = Math.ceil(R * 1.4) + 4, p = new Pix(w, h), cx = w / 2, cy = h / 2;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const dx = (x + 0.5 - cx) / R, dy = (y + 0.5 - cy) / (R * 0.7), d = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
    // Splat edge: noisy, with streaks shooting out along a few angles.
    const streak = Math.pow(Math.max(0, Math.cos(a * 7 + hash2(R, 1, 3) * 6)), 8) * 0.35;
    const edge = 0.72 + streak + (noise(a * 3 + 9, 2, R) - 0.5) * 0.3;
    if (d > edge) continue;
    // Thinner toward the rim: dithered so the decal frays into the floor.
    if (d > edge * 0.7 && dith(x, y) < (d - edge * 0.7) / (edge * 0.3)) continue;
    p.set(x, y, d < 0.3 ? cols[0] : d < edge * 0.75 ? cols[1] : cols[2]);
  }
  for (let i = 0; i < Math.round(R / 3); i++) { const ex = cx + (hash2(i, R, 5) - 0.5) * R * 1.2, ey = cy + (hash2(i, R, 6) - 0.5) * R * 0.7; if (p.get(Math.round(ex), Math.round(ey))) p.set(ex, ey, cols[3]); }
  const cv = p.canvas();
  scorchCache.set(key, cv);
  return cv;
}
